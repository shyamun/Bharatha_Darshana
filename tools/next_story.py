#!/usr/bin/env python3
"""Which story is told in full next, and what is needed to write it. The rules are in EXPAND_THE_STORY.md.

    python3 tools/next_story.py                  how much is done, who works on what, and the next events and people
    python3 tools/next_story.py claim PIECE      takes a piece: makes its work file and says so at the top of the guide
    python3 tools/next_story.py show PIECE       its story of today, its sources, and what the other pages say about it
    python3 tools/next_story.py done PIECE       marks it as finished in both languages and takes its work file away
    python3 tools/next_story.py read PIECE       the story as plain text with its links and sources, to read it outside the site

A PIECE is an event (1/quit-india), a person (pc-joshi), the part of a group in one chapter (group-muslim-league/1; its
beginning and its end belong to its first part) or the page of a chapter (chapter-1). Two sessions write side by side, one the
events and the pages of the chapters, one the people and the groups. So each kind has its own order and its own part in the guide.
Which people are told in full, and in which order, stands in the guide between "<!-- people" and "<!-- end of people -->".

What is finished stands in the files themselves: "full" with the day. "again" beside it is the day on which the owner asked for
a longer version: the piece counts as open until "done" takes that mark away. What is being worked on stands in work/, one file for
each piece. Its first line is the piece, the second the day, the branch and the word that says how far it is. Everything
else here, and the part "Where it stands now" of the guide, is made from the two. tools/make_lists.py writes that part too.
"""
import json
import re
import subprocess
import sys
from datetime import date
from functools import lru_cache

import make_lists
from make_lists import CONTENT, ROOT, read

GUIDE = ROOT / "EXPAND_THE_STORY.md"
WORK = ROOT / "work"
GROUPS = json.loads((ROOT / "tools" / "groups.json").read_text(encoding="utf-8"))["groups"]
LINK = re.compile(r"\{(#?)([a-z0-9-]+)\|([^{}|]+)\}")
STEPS = {"facts": "collecting the facts", "english": "writing the English", "kannada": "writing the Kannada"}

# words of the whole story, from and to, and its parts, from and to
CENTRE, STATE, CHAPTER = (1800, 3200, 8, 14), (1600, 2800, 7, 13), (2500, 3500, 8, 12)     # about 1,800 words are enough for an event, more where it has more to tell
BEFORE = {"centre": (1200, 1800, 6, 10), "state": (900, 1500, 5, 8)}     # until 1 January 2027. They count while a page still says "again"
LONG = (3600, 16)                                         # an event or a person may go up to here when the file says in "long" why they matter so much
LIVES = [(10, (1500, 2200, 6, 10)), (4, (900, 1400, 5, 8)), (0, (500, 900, 3, 6))]      # by the number of event pages of a person
GROUP, GROUP_EVENT = (800, 1500, 3, 12), (40, 100)        # a group itself, without its events, and what it says about each of them


def life_size(pages):
    return next(size for least, size in LIVES if pages >= least)


# ---- the pieces ----
def ready():
    return [c for c in read("index.json")["chapters"] if c["ready"]]


def plain(text):
    return LINK.sub(r"\3", text)


def told(story):
    return [b for part in story for b in part["p"]]


@lru_cache(maxsize=None)
def listed():
    return json.loads(make_lists.build_list())


def event_pages(pid):
    return [key for key, e in listed()["events"].items() if pid in e["people"]]


@lru_cache(maxsize=None)
def acts_in(gid, n):
    """The events of a chapter whose story or days name a group. "from" is the first chapter in which there can be anything about it."""
    if n < GROUPS[gid].get("from", 1):
        return []
    ch, find = read(f"chapters/{n}.json"), re.compile(GROUPS[gid]["find"])
    evs = [(eid, read(f"events/{n}/{eid}.json")) for eid in ch["events"] + ch["states"]]
    return [eid for eid, ev in evs if any(find.search(plain(b["t"])) for b in told(ev["story"]) + ev["facts"]["steps"])]


CHOSEN = re.compile(r"<!-- people[^>]*-->\n(.*?)\n<!-- end of people -->", re.S)


@lru_cache(maxsize=None)
def chosen():
    """The people whom the owner wants told in full, from their list in the guide: {heading: [person]}."""
    ids = {p["name"]: pid for pid, p in read("people.json")["people"].items()}
    found, seen = {}, set()
    for line in CHOSEN.search(GUIDE.read_text(encoding="utf-8"))[1].splitlines():
        head, names = re.fullmatch(r"- \*\*(.+?):\*\* (.+?)\.?", line).groups()
        names = names.split(", ")
        wrong = [x for x in names if x not in ids or x in seen] + [x for x in names if names.count(x) > 1]
        if wrong:
            sys.exit(f"{GUIDE.name}, the list of the people: not in content/people.json by this name, or there twice: {', '.join(wrong)}")
        seen.update(names)
        found[head] = [ids[x] for x in names]
    return found


def data_of(piece):
    """The file of a piece, and the part of it that is meant. None when it does not exist yet."""
    group = re.fullmatch(r"group-([a-z-]+)/(\d+)", piece)
    path = (f"groups/{group[1]}.json" if group else f"events/{piece}.json" if "/" in piece
            else f"chapters/{piece[8:]}.json" if re.fullmatch(r"chapter-\d+", piece) else f"lives/{piece}.json")
    data = read(path) if (CONTENT / path).exists() else None
    return path, data["chapters"].get(group[2]) if group and data else data


def full(piece):
    """The day on which a piece was finished. A piece that is to be told again at more length is not finished."""
    data = data_of(piece)[1] or {}
    return None if data.get("again") else data.get("full")


def short(piece):
    """Is it told in full, but still at the shorter length of before?"""
    return bool((data_of(piece)[1] or {}).get("again"))


def exists(piece):
    group = re.fullmatch(r"group-([a-z-]+)/(\d+)", piece)
    if group:
        return group[1] in GROUPS and (CONTENT / f"chapters/{group[2]}.json").exists()
    return piece in listed()["people"] or data_of(piece)[1] is not None


def title(piece, chapter=True):
    group = re.fullmatch(r"group-([a-z-]+)/(\d+)", piece)
    of = lambda n: next(c for c in ready() if c["n"] == int(n))
    if group:
        return f"the part of *{GROUPS[group[1]]['name']}* for {of(group[2])['years']}"
    if piece.startswith("chapter-"):
        return f"the page of Chapter {piece[8:]}, *{of(piece[8:])['title']}*"
    if "/" in piece:
        ev = read(f"events/{piece}.json")
        where = f"Chapter {ev['chapter']}" if not ev.get("state") else f"Chapter {ev['chapter']}, {read('states.json')['states'][ev['state']]['name']}"
        return f"the event *{ev['title']}*" + (f" ({where})" if chapter else "")
    return f"the life of *{read('people.json')['people'][piece]['name']}*"


# ---- where it stands ----
KINDS = {"events": "Events", "chapters": "Pages of the chapters", "people": "People", "groups": "Parties and groups"}


def kind_of(piece):
    return "groups" if piece.startswith("group-") else "chapters" if piece.startswith("chapter-") else "events" if "/" in piece else "people"


@lru_cache(maxsize=None)
def pieces(kind):
    """All pieces of a kind in their order: {the chapter, the group or the heading they stand under: its pieces}."""
    if kind == "people":
        return chosen()
    if kind == "groups":
        return {g["name"]: [f"group-{gid}/{c['n']}" for c in ready() if acts_in(gid, c["n"])] for gid, g in GROUPS.items()}
    if kind == "chapters":
        return {f"Chapter {c['n']}": [f"chapter-{c['n']}"] for c in ready()}
    chapters = [(c["n"], read(f"chapters/{c['n']}.json")) for c in ready()]
    return {f"Chapter {n}": [f"{n}/{eid}" for eid in ch["events"] + ch["states"]] for n, ch in chapters}


def claims():
    """What is being worked on: (piece or words, day, branch, how far)."""
    found = []
    for path in sorted(WORK.glob("*.md")) if WORK.exists() else []:
        head, line, *_ = path.read_text(encoding="utf-8").splitlines() + ["", ""]
        day, branch, *how = line.split(" ") + ["", ""]
        found.append((head.lstrip("# ").strip(), day, branch, " ".join(how).strip()))
    return found


def order(kind):
    """What is not finished and not taken, in its order. The page of a chapter waits for the events of that chapter."""
    held = {piece for piece, *_ in claims()}
    waits = {n for n, evs in pieces("events").items() if kind == "chapters" and not all(map(full, evs))}
    return [x for n, some in pieces(kind).items() if n not in waits for x in some if x not in held and not full(x)]


def day(iso):
    return make_lists.day(iso) if re.fullmatch(r"\d{4}-\d\d-\d\d", iso) else iso


upper = lambda text: text[0].upper() + text[1:]


def progress_of(kind):
    """How far the pieces of one kind are. Each has its own lines, so that two branches never change the same ones."""
    now = [f"{title(piece)}, on the branch `{branch}`, since {day(since)}{f' ({STEPS[how]})' if how in STEPS else ''}"
           for piece, since, branch, how in claims() if kind_of(piece) == kind]
    done = sorted(((full(x), x) for some in pieces(kind).values() for x in some if full(x)), key=lambda x: x[0], reverse=True)
    new = [x for d, x in done if d == done[0][0]]
    last = f"{', '.join(title(x) for x in new[:5])}{f' and {len(new) - 5} more' if len(new) > 5 else ''}, on {day(done[0][0])}" if done else "none yet"
    todo = order(kind)
    longer = lambda some: f", and {k} told that will be made longer" if (k := sum(map(short, some))) else ""
    counts = [f"{n}: {sum(1 for x in some if full(x))} of {len(some)}{longer(some)}." for n, some in pieces(kind).items()
              if any(full(x) or short(x) for x in some)] if kind != "chapters" else []
    lines = [f"**Being worked on:** {upper('; '.join(now) or 'nothing at the moment')}.", f"**Finished last:** {upper(last)}."]
    if todo:
        lines += ["**Next:**", "\n".join(f"{i}. {upper(title(x))}." for i, x in enumerate(todo[:5], 1))]
    elif len(done) < sum(map(len, pieces(kind).values())):
        lines.append("**Next:** They wait until the events of a chapter are told in full.")
    return "\n\n".join([f"### {KINDS[kind]}", *lines, " ".join([f"**How far:** {len(done)} of {sum(map(len, pieces(kind).values()))}.", *counts])])


def progress():
    """The part "Where it stands now" of the guide."""
    return "\n\n".join(map(progress_of, KINDS))


MARKS = re.compile(r"(<!-- progress[^>]*-->\n).*?(\n<!-- end of progress -->)", re.S)


def guide():
    """The whole guide with this part made anew."""
    return MARKS.sub(lambda m: m[1] + progress() + m[2], GUIDE.read_text(encoding="utf-8"))


def write_guide():
    GUIDE.write_text(guide(), encoding="utf-8")


# ---- what the commands print ----
def overview():
    print(re.sub(r"[*`]|^#+ ", "", progress(), flags=re.M))
    print("\nNext, by the names for the other commands")
    for kind, name in KINDS.items():
        print(f"{name}: {', '.join(order(kind)[:8]) or 'none'}")


def claim(piece):
    if not exists(piece):
        sys.exit(f"There is no piece {piece}")
    path = WORK / f"{piece.replace('/', '-')}.md"
    if path.exists() or full(piece):
        sys.exit(f"{piece} is {'finished' if full(piece) else 'taken already: ' + path.read_text(encoding='utf-8').splitlines()[1]}")
    branch = subprocess.run(["git", "branch", "--show-current"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    WORK.mkdir(exist_ok=True)
    path.write_text(f"# {piece}\n{date.today().isoformat()} {branch} facts\n\n", encoding="utf-8")
    write_guide()
    print(f"{path.relative_to(ROOT)} is made. Commit it together with the guide and push.")


def done(piece):
    path, data = data_of(piece)
    if data is None:
        sys.exit(f"{piece} has no text yet")
    group = re.fullmatch(r"group-([a-z-]+)/(\d+)", piece)
    for name in [path, *(f"{path[:-5]}.{lang}.json" for lang in make_lists.LANGUAGES)]:
        whole = json.loads((CONTENT / name).read_text(encoding="utf-8"))
        part = whole["chapters"][group[2]] if group else whole
        if part.pop("again", None):
            part["full"] = date.today().isoformat()
        part.setdefault("full", date.today().isoformat())
        if part is whole and "id" in whole:                        # beside the id, where a reader of the file sees it
            whole = {"id": whole["id"], "full": whole.pop("full"), **{k: v for k, v in whole.items() if k != "id"}}
        (CONTENT / name).write_text(json.dumps(whole, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (WORK / f"{piece.replace('/', '-')}.md").unlink(missing_ok=True)
    print(f"{piece} is marked. Now run tools/make_lists.py and the checks.")


def show_sources(ids):
    known = read("sources.json")["sources"]
    print("\nSOURCES")
    for sid in dict.fromkeys(ids):
        s = known[sid]
        print(f"{sid} [{s['k']}] {s['t']}, {s['by']}{', ' + s['d'] if s.get('d') else ''}: {s['u']}")


def show_story(story, marks=True):
    for i, part in enumerate(story, 1):
        print(f"\n{i}. {part['h']} ({part.get('d', 'no date')})")
        for b in part["p"]:
            print(b["t"] + (f" [{' '.join(b['s'])}]" if marks else ""))


def passages(word, keys, pid=None):
    """What the events say about somebody: each paragraph and each day that has the word, and what a person says in the answers."""
    seen, ids = re.compile(word), []
    for key in keys:
        n, eid = key.split("-", 1)
        ev = read(f"events/{n}/{eid}.json")
        said = [b for b in told(ev["story"]) + ev["facts"]["steps"] if seen.search(b["t"])]
        own = [{**row[side], "d": f"answer of the {side}, “{row['q']}”:"} for row in ev["tellings"] for side in ("left", "right") if pid and any(b.get("p") == pid for b in row[side].get("by", []))]
        own += [{**v, "d": f"quoted, {v['when']}:", "t": f"“{v['text']}”"} for side in ("left", "right") for v in ev["voices"][side] if pid and v.get("p") == pid]
        print(f"\n#{key} {ev['title']} ({ev['when']}){' FULL' if ev.get('full') else ''}" + ("" if said + own else ": only in the list of its people"))
        for b in said + own:
            print(f"- {b.get('d', '')} {b['t']} [{' '.join(b['s'])}]".replace("-  ", "- "))
            ids += b["s"]
    return ids


def show(piece):
    path, data = data_of(piece)
    group = re.fullmatch(r"group-([a-z-]+)/(\d+)", piece)
    if group:
        gid, n = group[1], int(group[2])
        whole = read(path) if (CONTENT / path).exists() else {}
        if data:
            show_story(data["story"])
        print(f"{GROUPS[gid]['name']} in Chapter {n}. {'Its page tells ' + ', '.join(whole['chapters']) if whole else 'It has no page yet'}.")
        show_sources(passages(GROUPS[gid]["find"], [f"{n}-{eid}" for eid in acts_in(gid, n)]))
    elif piece.startswith("chapter-"):
        show_story(data["story"])
        n = int(piece[8:])
        print("\nITS EVENTS")
        for eid in data["events"] + data["states"]:
            ev = read(f"events/{n}/{eid}.json")
            print(f"#{n}-{eid} {'FULL' if ev.get('full') else 'short'} {ev['title']} ({ev['when']}): " + "; ".join(p["h"] for p in ev["story"]))
        show_sources(b for x in told(data["story"]) for b in x["s"])
    elif "/" in piece:
        n, eid = piece.split("/")
        print(f"{data['title']} ({data['when']}, {data['place']})\n{data['oneLine']}")
        show_story(data["story"])
        print("\nDAYS")
        for s in data["facts"]["steps"]:
            print(f"- {s['d']}: {s['t']} [{' '.join(s['s'])}]")
        print("\nNUMBERS\n" + "\n".join(f"- {x['k']}: {x['v']}{'. ' + x['note'] if x.get('note') else ''} [{' '.join(x['s'])}]" for x in data["facts"]["numbers"]))
        if data.get("news"):
            print("\nREPORTS OF THE TIME\n" + "\n".join(f"- part {x['at']}, {x['s'][0]}: {x['h']}" for x in data["news"]))
        print("\nDISPUTED\n" + "\n".join(f"- {x['q']} {x['t']} [{' '.join(x['s'])}]" for x in data["disputed"]))
        links = [f"#{key}" for key, e in listed()["events"].items() if f"{{#{n}-{eid}|" in json.dumps(read(f"events/{key.replace('-', '/', 1)}.json"), ensure_ascii=False)]
        print(f"\nPEOPLE {', '.join(listed()['events'][f'{n}-{eid}']['people'])}\nPAGES THAT LEAD HERE {', '.join(links) or 'none but the lists'}")
        show_sources(make_lists.cited(data))
    else:
        p = read("people.json")["people"][piece]
        pages = event_pages(piece)
        size = life_size(len(pages))
        print(f"{p['name']}, {p['role']} ({p['life']}). On {len(pages)} event pages: {size[0]} to {size[1]} words in {size[2]} to {size[3]} parts.\n{p['bio']['t']} [{' '.join(p['bio']['s'])}]")
        if data:
            show_story(data["story"])
        ids = passages(rf"\{{{piece}\||\b{re.escape(p['name'])}\b", pages, piece)
        for sid, x in [(sid, x) for sid in read("states.json")["states"] for items in read(f"states/{sid}.json")["chapters"].values() for x in items]:
            if p["name"] in x["t"]:
                print(f"- state-{sid}, {x['d']}: {x['t']} [{' '.join(x['s'])}]")
        show_sources(p["bio"]["s"] + (make_lists.cited(data) if data else []) + ids)


def as_text(piece):
    """A piece as Markdown, for a reader who is not on the site: names bold at their first link, sources as numbered notes."""
    path, data = data_of(piece)
    known, order_ = read("sources.json")["sources"], {}
    group = re.fullmatch(r"group-([a-z-]+)/(\d+)", piece)
    whole = read(path)

    def paragraph(b):
        for sid in b["s"]:
            order_.setdefault(sid, len(order_) + 1)
        return f"{plain(b['t'])} <sup>{', '.join(str(x) for x in sorted(order_[sid] for sid in b['s']))}</sup>"

    def parts(story, level="###"):
        return [x for part in story for x in [f"{level} {part['h']}" + (f" ({part['d']})" if part.get("d") else "")] + [paragraph(b) for b in part["p"]]]

    out = []
    if group:
        n = group[2]
        years = next(c["years"] for c in ready() if c["n"] == int(n))
        if n == next(iter(whole["chapters"])):
            out += parts(whole["begin"])
        out += [f"## {years}", *parts(data["story"])]
        out += [f"- {listed()['events'][x['e']]['title']}: {paragraph(x)}" for x in data.get("events", [])]
        if n == list(whole["chapters"])[-1]:
            out += parts(whole["end"])
    else:
        out += parts(data["story"])
        if data.get("remains"):
            out += ["### What remains"] + [paragraph(b) for b in data["remains"]]
    notes = [f"{i}. [{known[sid]['t']}]({known[sid]['u']}), {known[sid]['by']}{', ' + known[sid]['d'] if known[sid].get('d') else ''}" for sid, i in order_.items()]
    print("\n\n".join(out) + "\n\n<details><summary>Sources</summary>\n\n" + "\n".join(notes) + "\n\n</details>")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        overview()
    elif len(sys.argv) == 3 and sys.argv[1] in ("claim", "show", "done", "read"):
        {"claim": claim, "show": show, "done": done, "read": as_text}[sys.argv[1]](sys.argv[2])
    else:
        sys.exit(__doc__)
