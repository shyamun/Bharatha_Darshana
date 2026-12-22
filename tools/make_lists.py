#!/usr/bin/env python3
"""Makes the two lists that nobody has to write by hand:

    python3 tools/make_lists.py

content/list.json   a short line for every event, state story and person, so that a page can show
                    them without loading every file, and knows where each person appears.
offline-files.js    every file the reader needs, for offline reading (used by sw.js). Its version is
                    made from the files themselves, so readers get the new copy as soon as anything
                    changes.

Run it before each commit, after changing any text, picture or code.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
KEEP = {".html", ".js", ".css", ".json", ".webmanifest", ".woff2", ".svg", ".png", ".webp"}
SKIP = {"sw.js", "offline-files.js"}
SIDES = ("left", "right")


def read(path):
    return json.loads((CONTENT / path).read_text(encoding="utf-8"))


def everyone(ev):
    """The people of an event: those listed, then anyone else it names as a speaker."""
    ids = list(ev["people"])
    ids += [b["p"] for row in ev["tellings"] for s in SIDES for b in row[s].get("by", []) if "p" in b]
    ids += [v["p"] for s in SIDES for v in ev["voices"][s] if "p" in v]
    return list(dict.fromkeys(ids))


def build_list():
    events, people = {}, {}
    for meta in read("index.json")["chapters"]:
        if not meta["ready"]:
            continue
        n = meta["n"]
        chapter = read(f"chapters/{n}.json")
        for eid in chapter["events"] + chapter["states"]:
            ev = read(f"events/{n}/{eid}.json")
            line = {"c": n, **{k: ev[k] for k in ("state", "touches", "when", "title", "oneLine", "headline", "pins") if ev.get(k)}}
            events[f"{n}-{eid}"] = {**line, "people": everyone(ev)}
    for pid, p in read("people.json")["people"].items():
        people[pid] = {**{k: p[k] for k in ("name", "role", "camp")}, **({"img": {"src": p["img"]["src"]}} if p.get("img") else {})}
    for sid in read("states.json")["states"]:
        for pid in read(f"states/{sid}.json")["people"]:
            people[pid].setdefault("places", []).append(sid)
    lines = lambda d: ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in d.items())
    return f'{{"events": {{\n{lines(events)}\n}}, "people": {{\n{lines(people)}\n}}}}\n'


def main():
    (CONTENT / "list.json").write_text(build_list(), encoding="utf-8")
    files = [p for p in sorted(ROOT.rglob("*")) if p.is_file() and p.suffix in KEEP and p.name not in SKIP
             and p.relative_to(ROOT).parts[0] in {"assets", "content", "data", "index.html", "manifest.webmanifest"}]
    digest = hashlib.sha256()
    for p in files:
        digest.update(p.relative_to(ROOT).as_posix().encode() + p.read_bytes())
    names = ["./"] + [p.relative_to(ROOT).as_posix() for p in files]
    size = sum(p.stat().st_size for p in files)
    (ROOT / "offline-files.js").write_text(
        "// Made by tools/make_lists.py. Do not edit by hand.\n"
        f"self.VERSION = '{digest.hexdigest()[:12]}';\n"
        f"self.FILES = {json.dumps(names, indent=1)};\n", encoding="utf-8")
    print(f"{len(names)} files, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
