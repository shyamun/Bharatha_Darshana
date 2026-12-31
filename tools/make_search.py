#!/usr/bin/env python3
"""Makes the index for the search bars (content/search/). tools/make_lists.py runs this, so nobody has to call it.

The search looks through what the pages say, not only through their titles. So that a phone does not have to load
every page for that, the words are collected here:

pages.json   every page with its tabs, and the place of each of its passages in its file ("story.2.p.0").
             The passages of all pages are numbered one after the other, in this order. Each page begins with
             two that have no place of their own: its title, and what stands beside it (date, place, role).
<a>.json     the words that begin with a: for each the numbers of the passages that have it. Each number is written
             as the distance from the one before, in base 36. A letter with very many words is divided: its
             biggest second letters have a file of their own (co.json), the rest stays in c.json.

assets/js/search.js reads them. It cuts a text into words in exactly the same way: words() here and there are twins,
and tools/test_search.mjs compares the two over the whole site.
"""
import functools
import json
import re
import unicodedata
from pathlib import Path

LIMIT = 90_000        # characters in one file of words, before a letter is divided
OWN = 8_000           # and in the file of a second letter
TABS = "cespga"       # chapters, events, states, people, parties and groups, about
# words that are on nearly every page and say nothing. search.js has the same list
STOP = set("a an and are as at be been but by for from had has have he her his in is it its not of on or she that the their there they this to was were which who will with".split()
           + "ಮತ್ತು ಈ ಆ ಅದು ಇದು ಅವು ಇವು ಒಂದು ಅವರು ಅವರ ಅವರನ್ನು ಹಾಗೂ ಅಥವಾ ಆದರೆ ಎಂದು ಎಂಬ ಅದರ ಇದರ ಇದೆ ಇತ್ತು ತಮ್ಮ ಕೂಡ ಎಂದರು".split())
# What a passage says, in the order in which the page shows it. The rest of a file (sources, ids, places) is not text.
FIELDS = ("d", "h", "sub", "from", "who", "role", "when", "q", "k", "v", "t", "a", "text", "note")
LINK = re.compile(r"\{#?[a-z0-9-]+\|([^{}|]+)\}")
L = "A-Za-zÀ-ɏḀ-ỿ"
K = "\u0c80-\u0ce5\u0cf1-\u0cf3\u200c\u200d"        # Kannada: letters, vowel signs, and the two marks without a shape
# initials (V. P.), a number (1,10,806 or 4.5), a word
WORD = re.compile(rf"(?:[{L}]\.[ \u00a0]?){{2,}}|(?:[{K}]{{1,4}}\.){{2,}}|[{K}]+|[0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?(?![{L}0-9])|[{L}0-9]+(?:[’'][{L}]+)*")


def words(text):
    """The words of a text as the search knows them: V. P. Singh’s 1,10,806 -> vp, singh, 110806"""
    found = []
    for piece in WORD.findall(LINK.sub(r"\1", text)):
        if "\u0c80" <= piece[0] <= "\u0cff":
            word = re.sub(r"[.\u200c\u200d]", "", unicodedata.normalize("NFC", piece))
            if len(word) > 1 and word not in STOP:
                found.append(word)
            continue
        word = "".join(c for c in unicodedata.normalize("NFD", piece.lower()) if not unicodedata.combining(c))
        word = re.sub(r"[’']s$", "", word)
        word = re.sub(r"[’',\s]" if word[0].isdigit() else r"[’'.\s]", "", word)
        if len(word) > 1 and word not in STOP:
            found.append(word)
    return found


def said(x):
    """The text of a passage: a sentence, a list, or a block with several fields."""
    if isinstance(x, str):
        return x
    if isinstance(x, list):
        return " ".join(said(y) for y in x)
    return " ".join(said(x[k]) for k in FIELDS if x.get(k)) if isinstance(x, dict) else ""


def rows(name, items):
    return [(f"{name}.{i}", x) for i, x in enumerate(items or [])]


def story(name, parts):
    return [y for at, part in rows(name, parts) for y in [(at, {k: part[k] for k in ("d", "h") if k in part})] + rows(f"{at}.p", part["p"])]


def synopses(read, n):
    """What happened in each event of a chapter, in three sentences: id -> text."""
    return {eid: text for year in read(f"synopses/{n}.json")["years"].values() for eid, text in year.items()}


def of_event(ev, synopsis):
    both = ("left", "right")
    return ([("oneLine", ev["oneLine"])] + ([("care", ev["care"])] if ev.get("care") else []) + story("story", ev["story"]) + rows("news", ev.get("news"))
            + rows("facts.numbers", ev["facts"]["numbers"]) + rows("facts.steps", ev["facts"]["steps"]) + rows("disputed", ev.get("disputed")) + rows("agree", ev.get("agree"))
            + [(f"{k}.{s}", ev[k][s]) for k in ("headline", "speakers") for s in both]
            + [y for at, row in rows("tellings", ev["tellings"]) for y in [(at, row["q"])] + [(f"{at}.{s}", row[s]) for s in both]]
            + [y for k in ("voices", "hard") for s in both for y in rows(f"{k}.{s}", ev[k][s])] + rows("outside", ev.get("outside"))
            + [("synopsis", synopsis)])


def of_chapter(ch):
    return (rows("lead", ch["lead"]) + story("story", ch["story"]) + rows("numbers", ch["numbers"]) + rows("before", ch["before"]) + rows("agree", ch["agree"])
            + [y for s in ("left", "right") for y in rows(f"telling.{s}", ch["telling"][s])] + [(f"who.{k}", ch["who"][k]) for k in ("centre", "left", "right", "outside")]
            + [y for at, r in rows("stands.rows", ch["stands"]["rows"]) for y in [(at, r["who"])] + [(f"{at}.cells.{j}.t", c["t"]) for j, c in enumerate(r["cells"])]])


def of_person(p, life):
    whole = story("life.story", life["story"]) + rows("life.remains", life["remains"]) + [(f"{at}.t", k["t"]) for at, k in rows("life.know", life["know"])] if life else []
    return [("bio", p["bio"])] + whole + [(s, p[s]) for s in ("left", "right") if s in p]


def of_group(g):
    years = [y for n, c in g["chapters"].items() for y in story(f"chapters.{n}.story", c["story"]) + rows(f"chapters.{n}.events", c.get("events"))]
    return [("bio", g["bio"])] + story("begin", g["begin"]) + years + story("end", g["end"]) + [(s, g[s]) for s in ("left", "right")]


def pages(read, exists, english=None, chapter="Chapter"):
    """Every page: its address, its tabs, its title and what stands beside it (date, place, role), and its passages.

    english reads the English files. In another language the English name belongs to the title too, so that Nehru finds ನೆಹರೂ.
    """
    also = lambda path, *keys: " " + functools.reduce(lambda x, k: x[k], keys, english(path)) if english else ""
    states = read("states.json")["states"]
    found = []
    for meta in read("index.json")["chapters"]:
        if not meta["ready"]:
            continue
        n, ch = meta["n"], read(f"chapters/{meta['n']}.json")
        found.append((f"chapter-{n}", "c", [ch["title"] + also(f"chapters/{n}.json", "title"), ch["years"], f"{chapter} {n}"], of_chapter(ch)))
        short = synopses(read, n)
        for eid in ch["events"] + ch["states"]:
            ev = read(f"events/{n}/{eid}.json")
            home = [states[ev["state"]]["name"]] if ev.get("state") else []
            found.append((f"{n}-{eid}", "ces" if home else "ce", [ev["title"] + also(f"events/{n}/{eid}.json", "title"), ev["when"], ev["place"], *home], of_event(ev, short[eid])))
    for sid in read("states.json")["states"]:
        page, st = read(f"states/{sid}.json"), states[sid]
        facts = [y for n, items in page["chapters"].items() for y in rows(f"chapters.{n}", items)]
        found.append((f"state-{sid}", "s", [st["name"] + also("states.json", "states", sid, "name"), st["was"], st["since"]], [("lead", page["lead"])] + facts))
    for pid, p in read("people.json")["people"].items():
        life = read(f"lives/{pid}.json") if exists(f"lives/{pid}.json") else None
        found.append((f"person-{pid}", "p", [p["name"] + also("people.json", "people", pid, "name"), p["role"], p["life"]], of_person(p, life)))
    for gid in json.loads((Path(__file__).parent / "groups.json").read_text(encoding="utf-8"))["groups"]:
        if exists(f"groups/{gid}.json"):
            g = read(f"groups/{gid}.json")
            found.append((f"group-{gid}", "g", [g["name"] + also(f"groups/{gid}.json", "name"), g["role"], g["life"]], of_group(g)))
    for key, p in read("parties.json")["parties"].items():
        home = [states[p["state"]]["name"]] if "state" in p else []
        head = [p["name"] + also("parties.json", "parties", key, "name"), p.get("short", ""), *home, p["life"]]
        found.append(("parties", "g", head, [(f"parties.{key}", ""), (f"parties.{key}.text", p["text"])] + rows(f"parties.{key}.symbols", p.get("symbols"))))
    for i, part in enumerate(read("about.json")["sections"]):
        body = [y for at, x in rows(f"sections.{i}.body", part["body"]) for y in (rows(at, x) if isinstance(x, list) else [(at, x)])]
        found.append(("about", "a", [part["title"]], [(f"sections.{i}", "")] + body))
    return found


def file_of(start):
    """The name of a file has only plain letters: ಕಾ is c95cbe."""
    return "".join(f"{ord(c):x}" if c > "\u0c7f" else c for c in start)


def build(read, exists, english=None, chapter="Chapter"):
    """The files of the index: name -> text."""
    index, listed, n = {}, [], 0
    for address, tabs, head, passages in pages(read, exists, english, chapter):
        listed.append([address, tabs, " ".join(at for at, _ in passages)])
        for text in [head[0], " ".join(head[1:])] + [said(x) for _, x in passages]:
            for word in set(words(text)):
                index.setdefault(word, []).append(n)
            n += 1
    base36 = lambda x: (base36(x // 36) if x > 35 else "") + "0123456789abcdefghijklmnopqrstuvwxyz"[x % 36]
    lines = {}
    for word, at in sorted(index.items()):
        line = f'{json.dumps(word, ensure_ascii=False)}: "{" ".join(base36(b - a) for a, b in zip([0] + at, at))}"'
        lines.setdefault(word[0], []).append((word, line))
    files = {}
    for first, group in lines.items():
        if sum(len(line) for _, line in group) <= LIMIT:
            files[file_of(first)] = [line for _, line in group]
        else:
            size = {}
            for word, line in group:
                size[word[:2]] = size.get(word[:2], 0) + len(line)
            for word, line in group:
                files.setdefault(file_of(word[:2] if size[word[:2]] > OWN else first), []).append(line)
    text = {f"{name}.json": "{\n" + ",\n".join(group) + "\n}\n" for name, group in sorted(files.items())}
    text["pages.json"] = f'{{"files": {json.dumps(" ".join(sorted(files)))}, "pages": [\n' + ",\n".join(json.dumps(p) for p in listed) + "\n]}\n"
    return text
