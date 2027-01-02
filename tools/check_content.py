#!/usr/bin/env python3
"""Checks every content file. Run it before each commit:

    python3 tools/check_content.py

It fails (exit code 1) when a file is broken, a source or link is missing, a
newspaper report has no date or page, a story is too short, too long or takes a side, an answer does not say who holds
that view, or the Left and the Right are not treated equally. Warnings do not fail.
"""
import json
import re
import sys
from pathlib import Path

import make_lists
import next_story
import translate

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
SIDES = ("left", "right")
MAX_GAP = 0.15        # the two sides may differ by at most 15% in total words
MAX_ROW_GAP = 0.35    # and by at most 35% in any single question
MIN_ROW, MAX_ROW = 45, 110
TELLINGS = 4          # questions on a page about the Centre
STATE_TELLINGS = 3    # a story from a state may have three
MIN_STORY, MAX_STORY = 230, 450   # words of a story, and it has three to six parts
MIN_NEWS, MAX_NEWS = 10, 100      # words quoted from one newspaper report
MIN_LIFE, MAX_LIFE = 200, 550     # words of a whole life, and it has three to six parts
# A page that is told in full has "full" with the day on which it was finished. Its lengths stand in tools/next_story.py, the
# rules in EXPAND_THE_STORY.md. "thin" says what was looked for and not found, and allows a shorter story with fewer sources.
# "again" is the day on which the owner asked for a longer version: until it is written, the lengths of before count.
# "long" says why an event or a person matters so much that the story may be longer.
SPARE = 0.1                       # a tenth more or less is fine
THIN = {"event": 500, "life": 300}
MAX_PARAGRAPH = 130
SOURCES = {"event": (5, 3), "life": (3, 1), "group": (3, 1)}       # pages behind a full story, and how many of them not Wikipedia
LINK = re.compile(r"\{(#?)([a-z0-9-]+)\|([^{}|]+)\}")   # {person-id|their name} or {#address|words}
CAMPS = re.compile(r"\b[Tt]he (Left|Right)\b|\b(both|two) camps\b|\bthis side\b|\b[Bb]oth sides (agree|say|claim)\b")
NAMES = re.compile(r"\b[Tt]he (?=Left (Front|Democratic Front)\b|Right to Information\b)")     # a party and a law. In a life these may be named
MIN_SYNOPSIS, MAX_SYNOPSIS = 150, 280   # letters of the three sentences in the tab Events: three lines on a laptop
END = re.compile(r"(?<!\b[A-Z])[.?!]”?(?= |$)")          # the end of a sentence, not of an initial (V. P. Singh)
KNOW = {"evidence", "tradition", "debated"}

errors, warnings = [], []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def warn(where, msg):
    warnings.append(f"{where}: {msg}")


def once(pairs):
    """An object of a file as a dictionary. A name that stands in it twice would hide what stands under the first."""
    keys = [k for k, _ in pairs]
    if len(set(keys)) < len(keys):
        err("a file", f"has these names twice in one object: {', '.join(sorted({k for k in keys if keys.count(k) > 1}))}")
    return dict(pairs)


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=once)
    except FileNotFoundError:
        err(path.relative_to(ROOT), "file is missing")
    except json.JSONDecodeError as e:
        err(path.relative_to(ROOT), f"not valid JSON (line {e.lineno}: {e.msg})")
    return None


def english(*folder):
    """The files of a folder, without the translations: quit-india.json, not quit-india.kn.json."""
    return sorted(p for p in CONTENT.joinpath(*folder).glob("*.json") if "." not in p.stem)


def words(text):
    return len(re.findall(r"\S+", text or ""))


def gap(a, b):
    return abs(a - b) / max(a, b, 1)


sources = (load(CONTENT / "sources.json") or {}).get("sources", {})
people = (load(CONTENT / "people.json") or {}).get("people", {})
index = load(CONTENT / "index.json") or {}
places = load(CONTENT / "states.json") or {}
states = places.get("states", {})
papers = index.get("papers", {})
used = set()
speaking = {}         # person -> how many answers name them


def check_sources(where, ids, need=True):
    if need and not ids:
        err(where, "no source given")
    for i in ids or []:
        used.add(i)
        if i not in sources:
            err(where, f"unknown source '{i}'")


def check_text(where, text):
    """Rules for every sentence a reader sees."""
    if not text or not text.strip():
        err(where, "empty text")
        return
    if '"' in text or "'" in text:
        err(where, f"use curly quotes, not straight ones: {text[:50]}")
    if "  " in text:
        err(where, f"double space: {text[:50]}")
    if re.search(r"\b(TODO|TBD|FIXME|XXX)\b", text):
        err(where, "unfinished text")
    if re.search(r"[{}|]", text):
        err(where, f"broken link, or a link where the page shows none: {re.search(r'.{0,30}[{}|].{0,30}', text)[0]}")


def check_block(where, block, keys=("t",), need=True, links=False):
    """links: the page shows the links in this text."""
    for k in keys:
        check_text(f"{where}.{k}", unlinked(f"{where}.{k}", block.get(k)) if links else block.get(k))
    check_sources(where, block.get("s"), need)


def opens(address):
    """Does #address open a page?"""
    kind, _, rest = address.partition("-")
    if kind.isdigit():
        chapter = next((c for c in index.get("chapters", []) if c["n"] == int(kind) and c.get("ready")), None)
        return bool(chapter) and (CONTENT / "events" / kind / f"{rest}.json").exists()
    return {"chapter": any(str(c["n"]) == rest and c.get("ready") for c in index.get("chapters", [])),
            "state": rest in states, "person": rest in people, "group": (CONTENT / "groups" / f"{rest}.json").exists()}.get(kind, address in ("home", "events", "states", "people", "about"))


def check_neutral(where, text):
    """The first half of a page belongs to every reader. The two camps are not mentioned there."""
    said = CAMPS.search(text or "")
    if said:
        err(where, f"the story comes before the two sides, but this says '{said[0]}'")


def unlinked(where, text):
    """The text as a reader sees it. Every link in it has to open a page."""
    for hash_, target, _ in LINK.findall(text or ""):
        if hash_ and not opens(target):
            err(where, f"link to an unknown page '#{target}'")
        if not hash_ and target not in people:
            err(where, f"link to an unknown person '{target}'")
    return LINK.sub(r"\3", text or "")


def check_told(where, block, names=False):
    """A paragraph of a story: its text, its links and its sources. Returns the number of words."""
    plain = unlinked(where, block.get("t"))
    check_block(where, {**block, "t": plain})
    check_neutral(where, NAMES.sub("", plain) if names else plain)
    return words(plain)


def check_full(where, data, story, size, kind):
    """What a story that is told in full must have: its day, its length, short paragraphs, enough sources."""
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(data["full"])):
        err(where, "full is the day on which it was finished, like 2026-12-30")
    thin = data.get("thin")
    if thin is not None:
        check_text(f"{where}.thin", thin)
        if kind not in THIN:
            err(where, "only an event or a person can be thin")
    low, high, least, most = size
    if data.get("long") is not None:
        check_text(f"{where}.long", data["long"])
        if kind not in THIN or thin:
            err(where, "only an event or a person can be long, and nothing that is thin")
        high, most = next_story.LONG
    if thin:
        low, least = THIN.get(kind, low), 3
    blocks = [b for part in story for b in part.get("p", [])]
    n = sum(words(LINK.sub(r"\3", b.get("t") or "")) for b in blocks)
    if not low * (1 - SPARE) <= n <= high * (1 + SPARE):
        err(where, f"{n} words, should be {low} to {high}" + ("" if thin or kind not in THIN else ". If nothing more can be found, say so in thin" if n < low else ". If it matters so much, say why in long" if high < next_story.LONG[0] else ""))
    if not least <= len(story) <= most:
        err(where, f"needs {least} to {most} parts, has {len(story)}")
    for i, part in enumerate(story):
        for j, b in enumerate(part.get("p", [])):
            if words(LINK.sub(r"\3", b.get("t") or "")) > MAX_PARAGRAPH:
                err(f"{where}[{i}].p[{j}]", f"{words(LINK.sub(chr(92) + '3', b['t']))} words in one paragraph, should be 50 to 120")
    if kind in SOURCES and not thin:
        check_enough(where, [i for b in blocks for i in b.get("s", [])], *SOURCES[kind])
    return n


def check_enough(where, ids, pages, others):
    there = set(ids) & set(sources)
    own = {i for i in there if "wikipedia.org" not in sources[i].get("u", "")}
    if len(there) < pages or len(own) < others:
        err(where, f"rests on {len(there)} pages, {len(own)} of them not Wikipedia. Should be {pages} and {others}")


def check_story(where, data, size, kind, needs_people=True):
    """What happened, told once for everybody. It stands before the two sides. size counts when the story is told in full."""
    parts = data.get("story") or []
    if "full" not in data and not 3 <= len(parts) <= 6:
        err(where, f"needs three to six parts, has {len(parts)}")
    n = 0
    for i, part in enumerate(parts):
        check_text(f"{where}[{i}].h", part.get("h"))
        check_neutral(f"{where}[{i}].h", part.get("h"))
        if "d" in part:
            check_text(f"{where}[{i}].d", part["d"])
        if not part.get("p"):
            err(f"{where}[{i}]", "has no text")
        n += sum(check_told(f"{where}[{i}].p[{j}]", b) for j, b in enumerate(part.get("p", [])))
    if "full" in data:
        check_full(where, data, parts, size, kind)
    elif not MIN_STORY <= n <= MAX_STORY:
        err(where, f"{n} words, should be {MIN_STORY} to {MAX_STORY}")
    if needs_people and not any(not h for part in parts for b in part.get("p", []) for h, _, _ in LINK.findall(b.get("t") or "")):
        err(where, "names nobody. Who is who would be empty")
    return n


def check_life(pid, life):
    """The whole life of a person. It comes before the two sides as well."""
    w = f"life {pid}"
    if pid not in people:
        err(w, "belongs to nobody in people.json")
        return
    parts = life.get("story") or []
    if "full" not in life and not 3 <= len(parts) <= 6:
        err(w, f"needs three to six parts, has {len(parts)}")
    for i, part in enumerate(parts):
        check_text(f"{w}[{i}].h", part.get("h"))
        if "d" in part:
            check_text(f"{w}[{i}].d", part["d"])
        if not part.get("p"):
            err(f"{w}[{i}]", "has no text")
    told = [(f"{w}[{i}].p[{j}]", b) for i, part in enumerate(parts) for j, b in enumerate(part.get("p", []))]
    after = [(f"{w}.remains[{j}]", b) for j, b in enumerate(life.get("remains") or [])]
    if not after:
        err(w, "does not say what remains")
    for where, b in told + after:
        plain = unlinked(where, b.get("t"))
        check_block(where, {**b, "t": plain})
        check_neutral(where, NAMES.sub("", plain))
    n = sum(words(LINK.sub(r"\3", b.get("t") or "")) for _, b in told)
    if "full" in life:
        # The pages that name somebody grow in number while other stories are written. So a life that was long enough stays right.
        size, least = next_story.life_size(len(next_story.event_pages(pid))), next_story.LIVES[-1][1]
        check_full(w, life, parts, (least[0], size[1], least[2], next_story.LIVES[0][1][3]), "life")
        if n < size[0] * (1 - SPARE) and not life.get("thin"):
            warn(w, f"{n} words. By now this person stands on so many event pages that it should be {size[0]} to {size[1]}")
        if "from" in life:
            err(w, "is told in full here, so it is no longer the life from Itihāsa. Take out from")
    elif not MIN_LIFE <= n <= MAX_LIFE:
        err(w, f"{n} words, should be {MIN_LIFE} to {MAX_LIFE}")
    if not life.get("know"):
        err(w, "does not say how we know it")
    for i, k in enumerate(life.get("know") or []):
        if k.get("k") not in KNOW:
            err(f"{w}.know[{i}]", f"unknown kind '{k.get('k')}'")
        plain = unlinked(f"{w}.know[{i}]", k.get("t"))
        check_text(f"{w}.know[{i}]", plain)
        check_neutral(f"{w}.know[{i}]", NAMES.sub("", plain))
    for i, r in enumerate(life.get("read") or []):
        check_text(f"{w}.read[{i}]", r.get("t"))
        if not str(r.get("u", "")).startswith("https://"):
            err(f"{w}.read[{i}]", "address must start with https://")


def check_group(gid, group):
    """A party or an organisation: how it began, what it did in each chapter told so far, where it stands."""
    w = f"group {gid}"
    if gid not in next_story.GROUPS:
        err(w, "is not in tools/groups.json. Only the owner adds a group")
        return
    if group.get("id") != gid:
        err(w, "id does not match the file name")
    for k in ("name", "life", "role"):
        check_text(f"{w}.{k}", group.get(k))
    check_block(f"{w}.bio", group.get("bio", {}))
    for s in SIDES:
        check_block(f"{w}.{s}", group.get(s, {}))
    check_pair(w, group.get("left", {}).get("t"), group.get("right", {}).get("t"), MAX_GAP)
    told = [int(n) for n in group.get("chapters", {})]
    if not told or told != sorted(told) or not all(any(c["n"] == n and c.get("ready") for c in index.get("chapters", [])) for n in told):
        err(w, "needs at least one chapter, and its chapters in their order")
        return
    parts = {"begin": group.get("begin") or [], "end": group.get("end") or [], **{f"chapters.{n}": group["chapters"][str(n)].get("story") or [] for n in told}}
    for name, story in parts.items():
        for i, part in enumerate(story):
            check_text(f"{w}.{name}[{i}].h", part.get("h"))
            check_neutral(f"{w}.{name}[{i}].h", part.get("h"))
            if "d" in part:
                check_text(f"{w}.{name}[{i}].d", part["d"])
            for j, b in enumerate(part.get("p", [])):
                if check_told(f"{w}.{name}[{i}].p[{j}]", b, names=True) > MAX_PARAGRAPH:
                    err(f"{w}.{name}[{i}].p[{j}]", f"has more than {MAX_PARAGRAPH} words")
        if not story:
            err(f"{w}.{name}", "has no text")
    first = group["chapters"][str(told[0])]
    check_full(w, {"full": first.get("full")}, parts["begin"] + parts["end"], next_story.GROUP, "group")
    for n in told:
        at, chapter = f"{w}.chapters.{n}", group["chapters"][str(n)]
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(chapter.get("full"))):
            err(at, "full is the day on which this part was finished, like 2026-12-30")
        more = chapter.get("events", [])
        size = sum(words(LINK.sub(r"\3", b["t"])) for part in parts[f"chapters.{n}"] for b in part["p"])
        for i, x in enumerate(more):
            if not re.match(r"\d", x.get("e", "")) or not opens(x["e"]):
                err(f"{at}.events[{i}]", f"unknown event '{x.get('e')}'")
            size += check_told(f"{at}.events[{i}]", x, names=True)
        there = {x["e"] for x in more} | {to for part in parts[f"chapters.{n}"] for b in part["p"] for h, to, _ in LINK.findall(b["t"]) if h}
        left_out = [eid for eid in next_story.acts_in(gid, n) if f"{n}-{eid}" not in there]
        if left_out:
            warn(at, f"says nothing about {', '.join(left_out)}, where the group is named")
        events, (low, high) = len([x for x in there if x.startswith(f"{n}-")]), next_story.GROUP_EVENT
        if not low * (1 - SPARE) * events <= size <= high * (1 + SPARE) * max(events, 3):
            err(at, f"{size} words for {events} events, should be {low} to {high} for each")
        check_enough(at, [i for part in parts[f"chapters.{n}"] for b in part["p"] for i in b.get("s", [])], *SOURCES["group"])


def check_parties():
    """The list of the parties and groups: what each is, and its election symbol or the reason why it has none."""
    parties = (load(CONTENT / "parties.json") or {}).get("parties", {})
    drawn = set(re.findall(r"^  (\w+): '", (ROOT / "assets" / "js" / "symbols.js").read_text(encoding="utf-8"), re.M))
    pictures = (load(CONTENT / "symbols.json") or {}).get("symbols", {})
    for name, pic in pictures.items():
        if not (ROOT / pic.get("src", "-")).is_file():
            err(f"symbols.{name}", f"picture missing: {pic.get('src')}")
        for k in ("w", "h", "credit", "license", "url"):
            if not pic.get(k):
                err(f"symbols.{name}", f"picture has no {k}")
    used = {x.get("icon") for p in parties.values() for x in [*p.get("symbols", []), p.get("mark", {})]}
    for name in sorted(set(pictures) - used):
        err(f"symbols.{name}", "is the picture of no party in parties.json")
    for pid, p in parties.items():
        w = f"parties.{pid}"
        check_text(f"{w}.name", p.get("name"))
        if p.get("in") not in ("country", "state", "past", "other"):
            err(w, "in says where it belongs: country, state, past or other")
        if p.get("in") == "state" and "state" not in p or p.get("state", "kerala") not in states:
            err(w, "needs the state in which it stands")
        if "group" in p and p["group"] not in next_story.GROUPS or "find" not in p and "group" not in p:
            err(w, "group is a name of tools/groups.json. Without one the party needs find, the words by which a program finds it in an event")
        if bool(p.get("symbols")) == (p.get("none") in ("other", "before", "unknown")):
            err(w, "needs its symbols, or none with other (stands in no election), before (older than the symbols) or unknown")
        for i, x in enumerate(p.get("symbols", [])):
            check_block(f"{w}.symbols[{i}]", x, ("k",))
            if x.get("icon") not in drawn | set(pictures):
                err(f"{w}.symbols[{i}]", f"content/symbols.json has no picture {x.get('icon')}")
        if "mark" in p:          # the flag, the emblem or a photograph of a group without a symbol, and a sentence that says what it is
            check_text(f"{w}.mark", p["mark"].get("k"))
            if p.get("symbols") or p["mark"].get("icon") not in pictures:
                err(f"{w}.mark", "is for a party without symbols, and its icon is a picture of content/symbols.json")
        check_told(f"{w}.text", p.get("text", {}), names=True)
    if (CONTENT / "named.json").read_text(encoding="utf-8") != make_lists.build_named():
        err("content/named.json", "is old. Run python3 tools/make_lists.py")


def check_numbers(where, numbers, low, high):
    if not low <= len(numbers) <= high:
        err(where, f"needs {low} to {high} numbers, has {len(numbers)}")
    for i, num in enumerate(numbers):
        check_block(f"{where}[{i}]", num, ("k", "v"))
        if (num.get("v") or " ")[0].islower():
            err(f"{where}[{i}].v", "begin with a capital letter")
        for k in ("k", "note"):
            check_neutral(f"{where}[{i}].{k}", num.get(k))


def check_news(ev):
    """What a paper printed at the time: the exact words, inside the part of the story they belong to."""
    w, news, front = ev["id"], ev.get("news", []), 0
    if not news:
        warn(w, "no newspaper report of the time yet")
    before = (0, "")
    for i, item in enumerate(news):
        at = f"{w}.news[{i}]"
        sid = (item.get("s") or [""])[0]
        issue = re.fullmatch(r"n-([a-z]+)-(\d{4}-\d{2}-\d{2})(-p\d+)?", sid)
        if len(item.get("s", [])) != 1 or not issue:
            err(at, "needs exactly one source, the issue of the paper, like n-bc-1942-08-10 (a second page of it: n-bc-1942-08-10-p5)")
            continue
        check_sources(at, item["s"])
        if issue[1] not in papers:
            err(at, f"index.json does not say which paper '{issue[1]}' is and where it stood")
        said, printed = sources.get(sid, {}).get("d", ""), make_lists.day(issue[2])
        if papers.get(issue[1], {}).get("noPage"):       # an archive that gives the text but not the page
            if said != printed:
                err(at, f"source {sid} needs its date, like '{printed}'")
        elif not said.startswith((f"{printed}, ", f"{printed[2:]}, ") if printed.startswith("1 ") else f"{printed}, "):   # a monthly has no day
            err(at, f"source {sid} needs its date and page, like '{printed}, front page'")
        if sources.get(sid, {}).get("k") != "news":
            err(at, f"source {sid} needs the mark news")
        if not 1 <= item.get("at", 0) <= len(ev.get("story") or []):
            err(at, f"stands in part {item.get('at')}, which is not there")
        if (item.get("at", 0), issue[2]) < before:
            err(at, "is out of order. First by part of the story, then by date")
        before = (item.get("at", 0), issue[2])
        for k in ("h", "sub", "from"):
            if k == "h" or k in item:
                check_text(f"{at}.{k}", item.get(k))
        for text in item.get("t") or [""]:
            check_text(f"{at}.t", text)
            if text.count("[") != text.count("]"):
                err(at, "a square bracket is not closed. Our own words stand in [brackets]")
        n = sum(words(text) for text in item.get("t", []))
        if not MIN_NEWS <= n <= MAX_NEWS:
            err(at, f"{n} words, should be {MIN_NEWS} to {MAX_NEWS}")
        if "note" in item:
            check_block(f"{at}.note", item["note"])
            check_neutral(f"{at}.note", item["note"].get("t"))
        if item.get("front") not in (None, 1, 2):
            err(at, "front is 1 (page of the chapter) or 2 (start page as well)")
        front += bool(item.get("front"))
    if front > 1:
        err(w, "only one report of an event can stand on the page of the chapter")


def check_by(where, by, side):
    """Every answer names the leaders or writers who hold that view, and when they said it."""
    if not by:
        err(where, "say who holds this view (by)")
    for b in by or []:
        if ("p" in b) == ("n" in b):
            err(where, "a speaker needs either p (a person) or n (a name without a page)")
        if "p" in b and b["p"] not in people:
            err(where, f"unknown person '{b['p']}'")
        if "p" in b:
            speaking.setdefault(b["p"], {"left": 0, "right": 0})[side] += 1
        check_text(f"{where}.by", b.get("w"))
        if "n" in b:
            check_text(f"{where}.by", b["n"])


def check_pair(where, left, right, max_gap):
    lw, rw = words(left), words(right)
    if gap(lw, rw) > max_gap:
        err(where, f"unequal length: left {lw} words, right {rw} words")
    return lw, rw


def check_event(path, chapter, local=False):
    ev = load(path)
    if ev is None:
        return None
    w = ev.get("id", path.stem)
    if local != bool(ev.get("state")):
        err(w, "a story from a state needs 'state', an event at the Centre must not have it")
    for sid in [ev.get("state")] * local + ev.get("touches", []):
        if sid not in states:
            err(w, f"unknown state '{sid}'")
    if ev.get("id") != path.stem:
        err(w, f"id does not match the file name {path.stem}")
    if ev.get("chapter") != chapter:
        err(w, f"chapter should be {chapter}")
    for k in ("when", "place", "title", "oneLine"):
        check_text(f"{w}.{k}", ev.get(k))
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", ev.get("start", "")):
        err(w, "start must look like 1942-08-08")

    check_neutral(f"{w}.oneLine", ev.get("oneLine"))
    size = next_story.STATE if local else next_story.CENTRE
    if "again" in ev:
        before = next_story.BEFORE["state" if local else "centre"]
        size = (before[0], size[1], before[2], size[3])
    told = check_story(f"{w}.story", ev, size, "event")
    check_news(ev)
    for i, step in enumerate(ev["facts"]["steps"]):
        check_block(f"{w}.facts.steps[{i}]", step, ("d", "t"))
        check_neutral(f"{w}.facts.steps[{i}]", step.get("t"))
    check_numbers(f"{w}.facts.numbers", ev["facts"].get("numbers", []), 1, 6)
    if not 0 <= ev["facts"].get("key", 0) < len(ev["facts"].get("numbers", [])):
        err(w, "facts.key names a number that is not there")
    for i, a in enumerate(ev.get("agree", [])):
        check_block(f"{w}.agree[{i}]", a, links=True)

    total = {s: 0 for s in SIDES}
    cites = {s: 0 for s in SIDES}
    for s in SIDES:
        check_text(f"{w}.headline.{s}", ev["headline"].get(s))
        check_text(f"{w}.speakers.{s}", ev["speakers"].get(s))
    check_pair(f"{w}.speakers", ev["speakers"]["left"], ev["speakers"]["right"], 0.5)

    enough = (STATE_TELLINGS, TELLINGS) if local else (TELLINGS,)
    if len(ev["tellings"]) not in enough:
        err(w, f"needs {' or '.join(map(str, enough))} questions, has {len(ev['tellings'])}")
    for i, row in enumerate(ev["tellings"]):
        at = f"{w}.tellings[{i}]"
        check_text(f"{at}.q", row.get("q"))
        for s in SIDES:
            check_block(f"{at}.{s}", row[s], links=True)
            check_by(f"{at}.{s}", row[s].get("by"), s)
            n = words(row[s]["t"])
            total[s] += n
            cites[s] += len(row[s].get("s", []))
            if not MIN_ROW <= n <= MAX_ROW:
                err(f"{at}.{s}", f"{n} words, should be {MIN_ROW} to {MAX_ROW}")
        check_pair(at, row["left"]["t"], row["right"]["t"], MAX_ROW_GAP)

    for group, keys in (("voices", ("who", "role", "when", "text")), ("hard", ("q", "a"))):
        a, b = ev[group]["left"], ev[group]["right"]
        if len(a) != len(b):
            err(w, f"{group}: left has {len(a)}, right has {len(b)}")
        for s in SIDES:
            for i, item in enumerate(ev[group][s]):
                check_block(f"{w}.{group}.{s}[{i}]", item, keys, links=group == "hard")
                if "p" in item and item["p"] not in people:
                    err(f"{w}.{group}.{s}[{i}]", f"unknown person '{item['p']}'")
    lh = sum(words(h["a"]) for h in ev["hard"]["left"])
    rh = sum(words(h["a"]) for h in ev["hard"]["right"])
    if gap(lh, rh) > 0.3:
        err(w, f"hard questions unequal: left {lh} words, right {rh} words")

    if gap(total["left"], total["right"]) > MAX_GAP:
        err(w, f"tellings unequal: left {total['left']}, right {total['right']} words")
    if gap(cites["left"], cites["right"]) > 0.4:
        warn(w, f"citations uneven: left {cites['left']}, right {cites['right']}")

    for i, o in enumerate(ev.get("outside", [])):
        check_block(f"{w}.outside[{i}]", o, ("who", "t"), links=True)
    for i, d in enumerate(ev.get("disputed", [])):
        check_block(f"{w}.disputed[{i}]", d, ("q", "t"), links=True)
    if not ev.get("disputed"):
        err(w, "say what is still disputed")
    for pid in ev.get("people", []):
        if pid not in people:
            err(w, f"unknown person '{pid}'")
    return {"id": w, "story": told, "left": total["left"], "right": total["right"],
            "cl": cites["left"], "cr": cites["right"], "hl": lh, "hr": rh, "n": ev.get("n")}


def check_chapter(meta):
    n = meta["n"]
    ch = load(CONTENT / "chapters" / f"{n}.json")
    if ch is None:
        return
    w = f"chapter {n}"
    lead = sum(check_told(f"{w}.lead[{i}]", p) for i, p in enumerate(ch.get("lead", [])))
    if not 50 <= lead <= 130:
        err(f"{w}.lead", f"{lead} words, should be 50 to 130")
    told = check_story(f"{w}.story", ch, next_story.CHAPTER, "chapter", needs_people=False)
    check_numbers(f"{w}.numbers", ch.get("numbers", []), 4, 6)
    for i, b in enumerate(ch.get("before", [])):
        check_block(f"{w}.before[{i}]", b, ("d", "t"))
        check_neutral(f"{w}.before[{i}]", b.get("t"))
    for s in SIDES:
        check_block(f"{w}.who.{s}", ch["who"][s])
        for i, p in enumerate(ch["telling"][s]):
            check_block(f"{w}.telling.{s}[{i}]", p)
    for k in ("centre", "outside"):
        check_block(f"{w}.who.{k}", ch["who"][k])
    lw = sum(words(p["t"]) for p in ch["telling"]["left"])
    rw = sum(words(p["t"]) for p in ch["telling"]["right"])
    if gap(lw, rw) > MAX_GAP:
        err(w, f"chapter telling unequal: left {lw}, right {rw} words")
    check_pair(f"{w}.who", ch["who"]["left"]["t"], ch["who"]["right"]["t"], 0.3)
    for i, a in enumerate(ch.get("agree", [])):
        check_block(f"{w}.agree[{i}]", a)
    for r in ch.get("stands", {}).get("rows", []):
        check_text(f"{w}.stands.{r.get('who')}", r.get("who"))
        if len(r["cells"]) != len(ch["stands"]["cols"]):
            err(f"{w}.stands.{r['who']}", "wrong number of cells")
        for c in r["cells"]:
            check_block(f"{w}.stands.{r['who']}", c, need=c.get("v") != "none")
            if c.get("v") == "none":
                warn(f"{w}.stands.{r['who']}", "one cell is not checked yet")

    for k in ("cast", "later"):
        for pid in ch.get(k, []):
            if pid not in people:
                err(f"{w}.{k}", f"unknown person '{pid}'")
    for pid in set(ch["cast"]) & set(ch["later"]):
        err(w, f"{pid} is in both cast and later")

    files = {p.stem for p in english("events", str(n))}
    listed = ch["events"] + ch["states"]
    for missing in files - set(listed):
        err(w, f"event file {missing} is not listed in the chapter")
    if len(set(listed)) != len(listed):
        err(w, "an event is listed twice")
    rows = []
    for group in ("events", "states"):
        for pos, eid in enumerate(ch[group], 1):
            r = check_event(CONTENT / "events" / str(n) / f"{eid}.json", n, group == "states")
            if r and r["n"] != pos:
                err(r["id"], f"n is {r['n']}, but it is number {pos} in its list")
            rows += [r] if r else []
    front = [x for eid in listed for x in (load(CONTENT / "events" / str(n) / f"{eid}.json") or {}).get("news", []) if x.get("front")]
    if len(front) not in (0, 3, 6, 9) or sum(x["front"] == 2 for x in front) not in (0, 3):
        err(w, f"needs 3, 6 or 9 headlines of the time (front), three of them for the start page. Has {len(front)}")
    print(f"\nChapter {n}: {meta['title']}")
    print(f"  {'event':28} {'story':>5} {'left':>5} {'right':>5}  {'gap':>4}   sources   hard questions")
    print(f"  {'(chapter page)':28} {told:5} {lw:5} {rw:5}  {gap(lw, rw):4.0%}")
    for r in rows:
        print(f"  {r['id']:28} {r['story']:5} {r['left']:5} {r['right']:5}  {gap(r['left'], r['right']):4.0%}"
              f"   {r['cl']:3}/{r['cr']:<3}   {r['hl']:3}/{r['hr']:<3}")


def check_synopses(meta):
    """The tab Events: every event of the chapter once, under the year in which it began (start), in the order of the days."""
    n, w = meta["n"], f"synopses {meta['n']}"
    ch, years = load(CONTENT / "chapters" / f"{n}.json"), (load(CONTENT / "synopses" / f"{n}.json") or {}).get("years", {})
    start = {eid: (load(CONTENT / "events" / str(n) / f"{eid}.json") or {}).get("start", "") for eid in ch["events"] + ch["states"]}
    there = [(year, eid) for year, items in years.items() for eid in items]
    if [eid for _, eid in there] != sorted(start, key=start.get):
        lost = sorted(set(start) ^ {eid for _, eid in there})
        err(w, f"is about other events than the chapter: {', '.join(lost)}" if lost else "is not in the order of the days (start)")
    for year, eid in there:
        text = years[year][eid]
        at = f"{w}.{eid}"
        if eid in start and start[eid][:4] != year:
            err(at, f"stands under {year}, but begins on {start[eid]}")
        check_text(at, text)
        check_neutral(at, text)
        if len(END.findall(text)) != 3:
            err(at, f"has {len(END.findall(text))} sentences, should be three")
        if not MIN_SYNOPSIS <= len(text) <= MAX_SYNOPSIS:
            err(at, f"{len(text)} letters, should be {MIN_SYNOPSIS} to {MAX_SYNOPSIS}")


for meta in index.get("chapters", []):
    check_text(f"index.chapter {meta.get('n')}", meta.get("title"))
    if meta.get("ready"):
        check_chapter(meta)
        check_synopses(meta)
        continue
    drafts = english("events", str(meta.get("n")))      # not shown to readers yet
    for path in drafts:
        check_sources(f"draft {path.stem}", make_lists.cited(load(path)))
    if drafts:
        print(f"\nChapter {meta['n']}: {meta['title']}, {len(drafts)} events in draft, not checked and not shown yet")

for sid, st in states.items():
    w = f"state {sid}"
    for k in ("name", "code", "was", "since"):
        check_text(f"{w}.{k}", st.get(k))
    if st.get("kind") not in ("state", "ut"):
        err(w, "kind must be state or ut")
    page = load(CONTENT / "states" / f"{sid}.json")
    if page is None:
        continue
    if page.get("id") != sid or not page.get("pins"):
        err(w, "needs its own id and at least one pin")
    check_block(f"{w}.lead", page.get("lead", {}))
    for pid in page.get("people", []):
        if pid not in people:
            err(w, f"unknown person '{pid}'")
    for meta in index.get("chapters", []):
        facts = page["chapters"].get(str(meta["n"]))
        if meta.get("ready") and not facts:
            err(w, f"says nothing about chapter {meta['n']}")
        for i, x in enumerate(facts or []):
            check_block(f"{w}.{meta['n']}[{i}]", x, ("d", "t"))
for p in english("states"):
    if p.stem not in states:
        err(f"state {p.stem}", "is not listed in states.json")

for key, paper in papers.items():
    check_block(f"index.papers.{key}", paper, ("name", "t"))
    check_neutral(f"index.papers.{key}", paper.get("t"))

for pid, name in index.get("faces", []):
    check_text("index.faces", name)
    if not people.get(pid, {}).get("img"):
        err("index.faces", f"'{pid}' has no page or no picture")

for pid, p in people.items():
    w = f"person {pid}"
    for k in ("name", "role"):
        check_text(f"{w}.{k}", p.get(k))
    check_block(f"{w}.bio", p.get("bio", {}))
    for s in SIDES:
        if s in p:
            check_block(f"{w}.{s}", p[s])
    if all(s in p for s in SIDES):
        check_pair(w, p["left"]["t"], p["right"]["t"], 0.35)
    img = p.get("img")
    if img:
        if not (ROOT / img["src"]).exists():
            err(w, f"picture missing: {img['src']}")
        for k in ("credit", "license", "url"):
            if not img.get(k):
                err(w, f"picture has no {k}")

lives = english("lives")
for path in lives:
    check_life(path.stem, load(path) or {})
groups = english("groups")
for path in groups:
    check_group(path.stem, load(path) or {})

check_parties()

if {p.name: p.read_text(encoding="utf-8") for p in (CONTENT / "sources").glob("*.json")} != make_lists.build_sources():
    err("content/sources", "is old. Run python3 tools/make_lists.py")
try:
    if next_story.GUIDE.read_text(encoding="utf-8") != next_story.guide():
        err("EXPAND_THE_STORY.md", "“Where it stands now” is old. Run python3 tools/make_lists.py")
except (KeyError, IndexError, StopIteration) as e:
    err("EXPAND_THE_STORY.md", f"“Where it stands now” cannot be made: {e!r}")

for lang in ("en", *make_lists.LANGUAGES):
    own, folder = ("list.json", "search") if lang == "en" else (f"list.{lang}.json", f"search/{lang}")
    try:
        if not (CONTENT / own).exists() or (CONTENT / own).read_text(encoding="utf-8") != make_lists.build_list(lang):
            err(own, "is old. Run python3 tools/make_lists.py")
        if {p.name: p.read_text(encoding="utf-8") for p in (CONTENT / folder).glob("*.json")} != make_lists.build_search(lang):
            err(folder, "the index of the search is old. Run python3 tools/make_lists.py")
    except (KeyError, FileNotFoundError) as e:
        err(own, f"cannot be made: {e!r}")
    if lang == "en":
        continue
    if (CONTENT / "i18n" / f"{lang}.done.json").read_text(encoding="utf-8") != make_lists.build_done(lang):
        err(f"i18n/{lang}.done.json", "is old. Run python3 tools/make_lists.py")
    ours, theirs = load(CONTENT / "i18n" / "en.json"), load(CONTENT / "i18n" / f"{lang}.json")
    for key in ours.keys() ^ theirs.keys():
        err(f"i18n/{lang}.json", f"'{key}' is only in one of the two files of words")
    for key in ours.keys() & theirs.keys():
        if sorted(re.findall(r"\{\w+\}", ours[key])) != sorted(re.findall(r"\{\w+\}", theirs[key])):
            err(f"i18n/{lang}.json", f"'{key}' has other places to fill than the English")
    for name, fault, how in translate.check(lang):
        (err if how == "error" else warn)(f"{name}.{lang}", fault)
    print(f"\n{lang}: {sum((CONTENT / f'{x}.{lang}.json').exists() for x in translate.names())} of {len(translate.names())} files are translated")

# Readers who come back see an update only when the version has changed with it.
version = make_lists.build_version()[1]
for name in ("offline-files.js", make_lists.VERSION_FILE):
    if f"VERSION = '{version}'" not in (make_lists.ROOT / name).read_text(encoding="utf-8"):
        err(name, "is old, so readers who were here before would not see the changes. Run python3 tools/make_lists.py")

KINDS = {"fact", "news", "primary", "study", "left", "right"}
for sid, s in sources.items():
    if s.get("k") not in KINDS:
        err(f"source {sid}", f"unknown kind {s.get('k')}")
    if not str(s.get("u", "")).startswith("https://"):
        err(f"source {sid}", "address must start with https://")
    for k in ("t", "by"):
        check_text(f"source {sid}.{k}", s.get(k))
for sid in sorted(set(sources) - used):
    warn(f"source {sid}", "listed but never used")

print(f"\n{len(sources)} sources, {len(people)} people, {len(lives)} of them with a whole life, {len(groups)} groups, {len(states)} states and territories")
print("Most quoted:", ", ".join(f"{people[p]['name']} {sum(c.values())}" for p, c in sorted(speaking.items(), key=lambda x: -sum(x[1].values()))[:12] if p in people))
for x in warnings:
    print("warning:", x)
for x in errors:
    print("ERROR:", x)
print(f"\n{len(errors)} errors, {len(warnings)} warnings")
sys.exit(1 if errors else 0)
