#!/usr/bin/env python3
"""Makes the files that nobody has to write by hand:

    python3 tools/make_lists.py

content/list.json   a short line for every chapter, event, state story and person, so that a page can
                    show them without loading every file, and knows where each person appears and who has
                    a whole life in content/lives/. For a chapter also the headlines of the time that are
                    marked "front".
content/search/     the words of all pages, for the search bars (see tools/make_search.py).
offline-files.js    every file the reader needs, for offline reading (used by sw.js). Its version is
                    made from the files themselves, so readers get the new copy as soon as anything
                    changes. Drafts of a chapter that is not ready yet are left out.
assets/js/version.js   the same version for the pages. By it the service worker sees that what a
                    reader saved on an earlier visit is out of date.

Run it before each commit, after changing any text, picture or code.
"""
import hashlib
import json
import re
from datetime import date
from pathlib import Path

import make_search

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
KEEP = {".html", ".js", ".css", ".json", ".webmanifest", ".woff2", ".svg", ".png", ".webp"}
SKIP = {"sw.js", "offline-files.js", "version.js"}
SIDES = ("left", "right")
VERSION_FILE = "assets/js/version.js"


def read(path):
    return json.loads((CONTENT / path).read_text(encoding="utf-8"))


def issue(sid):
    """The paper and the day of a report: n-bc-1942-08-10 is The Bombay Chronicle of that day. A second page of one issue ends in -p5."""
    return re.fullmatch(r"n-([a-z]+)-(\d{4}-\d{2}-\d{2})(?:-p\d+)?", sid).groups()


def day(iso):
    """1942-08-10 -> 10 August 1942"""
    d = date.fromisoformat(iso)
    return f"{d.day} {d:%B %Y}"


def in_story(parts):
    """The people whose names are links in a story: {person-id|their name}."""
    return re.findall(r"\{([a-z0-9-]+)\|", " ".join(b["t"] for part in parts for b in part["p"]))


def everyone(ev):
    """The people of an event: those listed or named in the story, then anyone else who speaks about it."""
    ids = list(ev["people"]) + in_story(ev["story"])
    ids += [b["p"] for row in ev["tellings"] for s in SIDES for b in row[s].get("by", []) if "p" in b]
    ids += [v["p"] for s in SIDES for v in ev["voices"][s] if "p" in v]
    return list(dict.fromkeys(ids))


def build_list():
    events, people, chapters, first = {}, {}, {}, {}
    papers = read("sources.json")["sources"]
    for meta in read("index.json")["chapters"]:
        if not meta["ready"]:
            continue
        n = meta["n"]
        chapter = read(f"chapters/{n}.json")
        front = []                               # the headlines of the time, for the page of the chapter
        chapters[n] = {"lead": [p["t"] for p in chapter["lead"]],
                       "numbers": [{k: x[k] for k in ("k", "v", "note") if x.get(k)} for x in chapter["numbers"][:3]]}
        acting = list(chapter["cast"])
        for eid in chapter["events"] + chapter["states"]:
            ev = read(f"events/{n}/{eid}.json")
            line = {"c": n, **{k: ev[k] for k in ("state", "touches", "when", "title", "oneLine", "pins") if ev.get(k)}}
            num = ev["facts"]["numbers"][ev["facts"].get("key", 0)]
            events[f"{n}-{eid}"] = {**line, "num": {k: num[k] for k in ("k", "v")}, "people": everyone(ev)}
            acting += in_story(ev["story"])
            front += [(date, {"e": eid, "d": papers[x["s"][0]]["d"].split(", ")[0], **{k: x[k] for k in ("h", "sub") if x.get(k)}, "paper": paper, **({"home": True} if x["front"] == 2 else {})})
                      for x in ev.get("news", []) if x.get("front") for paper, date in [issue(x["s"][0])]]
        chapters[n]["front"] = [line for _, line in sorted(front, key=lambda x: x[0])]
        for pid in acting:                       # the chapter in which the story first meets a person
            if pid not in chapter["later"]:      # but not somebody who only looks back from later years
                first.setdefault(pid, n)
    names = {pid: p["name"].split()[-1] for pid, p in read("people.json")["people"].items()}
    for sid in read("states.json")["states"]:
        page = read(f"states/{sid}.json")
        for pid in page["people"]:
            people.setdefault(pid, {}).setdefault("places", []).append(sid)
            for n in sorted(map(int, page["chapters"])):     # or the facts of the person's own state
                if names[pid] in " ".join(x["t"] for x in page["chapters"][str(n)]):
                    first.setdefault(pid, n)
    lines = lambda d: ",\n".join(f"{json.dumps(str(k))}: {json.dumps(v, ensure_ascii=False)}" for k, v in d.items())
    everybody = {pid: {**{k: p[k] for k in ("name", "role", "camp")}, **({"img": {"src": p["img"]["src"]}} if p.get("img") else {}),
                       **({"first": first[pid]} if pid in first else {}), **people.get(pid, {}),
                       **({"life": 1} if (CONTENT / "lives" / f"{pid}.json").exists() else {})}
                 for pid, p in read("people.json")["people"].items()}
    return f'{{"chapters": {{\n{lines(chapters)}\n}}, "events": {{\n{lines(events)}\n}}, "people": {{\n{lines(everybody)}\n}}}}\n'


def build_search():
    """The index for the search bars: name of the file -> its text."""
    return make_search.build(read, lambda path: (CONTENT / path).exists())


def build_version():
    """Every file that a reader needs, and a version made from what is in them."""
    drafts = [x for c in read("index.json")["chapters"] if not c["ready"] for x in (f"content/events/{c['n']}/", f"content/chapters/{c['n']}.json")]
    files = [p for p in sorted(ROOT.rglob("*")) if p.is_file() and p.suffix in KEEP and p.name not in SKIP
             and p.relative_to(ROOT).parts[0] in {"assets", "content", "data", "index.html", "manifest.webmanifest"}
             and not p.relative_to(ROOT).as_posix().startswith(tuple(drafts))]
    digest = hashlib.sha256()
    for p in files:
        digest.update(p.relative_to(ROOT).as_posix().encode() + p.read_bytes())
    names = ["./"] + [p.relative_to(ROOT).as_posix() for p in sorted([*files, ROOT / VERSION_FILE])]
    return names, digest.hexdigest()[:12], sum(p.stat().st_size for p in files)


def main():
    (CONTENT / "search").mkdir(exist_ok=True)
    index = build_search()
    for old in (CONTENT / "search").glob("*.json"):
        if old.name not in index:
            old.unlink()
    for name, text in index.items():
        (CONTENT / "search" / name).write_text(text, encoding="utf-8")
    (CONTENT / "list.json").write_text(build_list(), encoding="utf-8")
    names, version, size = build_version()
    note = "// Made by tools/make_lists.py. Do not edit by hand.\n"
    (ROOT / "offline-files.js").write_text(
        f"{note}self.VERSION = '{version}';\nself.FILES = {json.dumps(names, indent=1)};\n", encoding="utf-8")
    (ROOT / VERSION_FILE).write_text(f"{note}export const VERSION = '{version}';\n", encoding="utf-8")
    print(f"{len(names)} files, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
