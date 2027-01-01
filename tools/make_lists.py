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
content/list.<language>.json, content/search/<language>/, content/i18n/<language>.done.json
                    the same for every other language, and which files are translated.
content/sources/    the sources of content/sources.json once more, in pieces: one file for each chapter with its events,
                    one for the states, one for people and groups. A page loads only its own.
EXPAND_THE_STORY.md the part "Where it stands now" (see tools/next_story.py).
assets/js/version.js   the same version for the pages. By it the service worker sees that what a
                    reader saved on an earlier visit is out of date.

Run it before each commit, after changing any text, picture or code.
"""
import hashlib
import json
import re
from datetime import date
from functools import lru_cache
from pathlib import Path

import make_search

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
KEEP = {".html", ".js", ".css", ".json", ".webmanifest", ".woff2", ".svg", ".png", ".webp"}
SKIP = {"sw.js", "offline-files.js", "version.js"}
WHOLE = "content/sources.json"     # for the programs only. The pages read content/sources/
SIDES = ("left", "right")
VERSION_FILE = "assets/js/version.js"


SCRIPT = {"kn": "kannada"}         # how the files of its typefaces end
LANGUAGES = {"kn": "ಅಧ್ಯಾಯ"}      # every language beside English, and its word for a chapter


@lru_cache(maxsize=None)
def read(path):
    return json.loads((CONTENT / path).read_text(encoding="utf-8"))


def reader(lang):
    """Reads a file in a language, and in English when it is not translated."""
    def one(path):
        own = f"{path[:-5]}.{lang}.json"
        return read(own if lang != "en" and (CONTENT / own).exists() else path)
    return one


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


def cited(data):
    """Every source id anywhere in a file."""
    if isinstance(data, list):
        return [i for x in data for i in cited(x)]
    if isinstance(data, dict):
        return [i for k, x in data.items() for i in (x if k == "s" and isinstance(x, list) else cited(x))]
    return []


def english(folder):
    """The files of a folder without their translations: name -> content."""
    return {p.stem: read(p.relative_to(CONTENT).as_posix()) for p in sorted((CONTENT / folder).glob("*.json")) if "." not in p.stem}


def build_sources():
    """The sources that a page needs, by the kind of page: name of the file -> its text."""
    every, papers = read("sources.json")["sources"], read("index.json")["papers"]
    need = {"states": cited(list(english("states").values())),
            "people": cited([read("people.json"), list(english("lives").values()), list(english("groups").values())]),
            "parties": cited(read("parties.json"))}
    for c in read("index.json")["chapters"]:
        if c["ready"]:
            events = list(english(f"events/{c['n']}").values())
            told = {issue(x["s"][0])[0] for ev in events for x in ev.get("news", [])}       # and what we know about the papers
            need[str(c["n"])] = cited([read(f"chapters/{c['n']}.json"), events, [papers[k] for k in sorted(told)]])
    return {f"{name}.json": '{"sources": {\n' + ",\n".join(f"{json.dumps(sid)}: {json.dumps(every[sid], ensure_ascii=False)}" for sid in sorted(set(ids) & set(every))) + "\n}}\n"
            for name, ids in need.items()}


def build_named():
    """In which events the story or the days name a party: id -> the events in their order, for the tab with the parties."""
    groups = json.loads((ROOT / "tools" / "groups.json").read_text(encoding="utf-8"))["groups"]
    find = {pid: re.compile(p.get("find") or groups[p["group"]]["find"]) for pid, p in read("parties.json")["parties"].items()}
    named = {pid: [] for pid in find}
    for c in read("index.json")["chapters"]:
        if c["ready"]:
            ch = read(f"chapters/{c['n']}.json")
            for eid in ch["events"] + ch["states"]:
                ev = read(f"events/{c['n']}/{eid}.json")
                text = [make_search.LINK.sub(r"\1", b["t"]) for b in [b for part in ev["story"] for b in part["p"]] + ev["facts"]["steps"]]
                for pid in find:
                    if any(map(find[pid].search, text)):
                        named[pid].append(f"{c['n']}-{eid}")
    return '{"events": {\n' + ",\n".join(f"{json.dumps(pid)}: {json.dumps(keys)}" for pid, keys in named.items()) + "\n}}\n"


def build_list(lang="en"):
    """The words come from the language, who belongs where from the English files: they are the same in both."""
    told = reader(lang)
    events, people, chapters, first = {}, {}, {}, {}
    papers = read("sources.json")["sources"]
    for meta in read("index.json")["chapters"]:
        if not meta["ready"]:
            continue
        n = meta["n"]
        chapter, words = read(f"chapters/{n}.json"), told(f"chapters/{n}.json")
        front = []                               # the headlines of the time, for the page of the chapter
        chapters[n] = {"lead": [p["t"] for p in words["lead"]],
                       "numbers": [{k: x[k] for k in ("k", "v", "note") if x.get(k)} for x in words["numbers"][:3]]}
        acting = list(chapter["cast"])
        for eid in chapter["events"] + chapter["states"]:
            ev, own = read(f"events/{n}/{eid}.json"), told(f"events/{n}/{eid}.json")
            line = {"c": n, **{k: own[k] for k in ("state", "touches", "when", "title", "oneLine", "pins") if ev.get(k)}}
            num = own["facts"]["numbers"][ev["facts"].get("key", 0)]
            events[f"{n}-{eid}"] = {**line, "num": {k: num[k] for k in ("k", "v")}, "people": everyone(ev)}
            acting += in_story(ev["story"])
            front += [(date, {"e": eid, "d": x["paper"][1] if "paper" in x else papers[x["s"][0]]["d"].split(", ")[0], **{k: x[k] for k in ("h", "sub") if x.get(k)}, "paper": paper, **({"home": True} if x["front"] == 2 else {})})
                      for x in own.get("news", []) if x.get("front") for paper, date in [issue(x["s"][0])]]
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
                 for pid, p in told("people.json")["people"].items()}
    import next_story                            # here, because it needs this file itself
    groups = {}                                  # only those that have a page already, in the order of tools/groups.json
    for gid, g in json.loads((ROOT / "tools" / "groups.json").read_text(encoding="utf-8"))["groups"].items():
        if (CONTENT / "groups" / f"{gid}.json").exists():
            groups[gid] = {**{k: told(f"groups/{gid}.json")[k] for k in ("name", "role")}, "camp": g["camp"]}
            page = read(f"groups/{gid}.json")["chapters"]
            if any(c["ready"] and str(c["n"]) not in page and next_story.acts_in(gid, c["n"]) for c in read("index.json")["chapters"]):
                groups[gid]["open"] = 1          # a chapter that names it is not told yet
    return f'{{"chapters": {{\n{lines(chapters)}\n}}, "events": {{\n{lines(events)}\n}}, "people": {{\n{lines(everybody)}\n}}, "groups": {{\n{lines(groups)}\n}}}}\n'


def build_search(lang="en"):
    """The index for the search bars: name of the file -> its text."""
    there = lambda path: (CONTENT / path).exists()
    return make_search.build(read, there) if lang == "en" else make_search.build(reader(lang), there, read, LANGUAGES[lang])


def build_done(lang):
    """Which files exist in a language, so that the pages do not have to try."""
    names = sorted(p.relative_to(CONTENT).as_posix()[:-len(f".{lang}.json")] for p in CONTENT.rglob(f"*.{lang}.json"))
    return json.dumps({"files": [x for x in names if not x.startswith("search/")]}, indent=0) + "\n"


def build_version():
    """Every file that a reader needs, and a version made from what is in them."""
    drafts = [x for c in read("index.json")["chapters"] if not c["ready"] for x in (f"content/events/{c['n']}/", f"content/chapters/{c['n']}.json", f"content/synopses/{c['n']}.json")]
    files = [p for p in sorted(ROOT.rglob("*")) if p.is_file() and p.suffix in KEEP and p.name not in SKIP and p.relative_to(ROOT).as_posix() != WHOLE
             and p.relative_to(ROOT).parts[0] in {"assets", "content", "data", "index.html", "manifest.webmanifest"}
             and not p.relative_to(ROOT).as_posix().startswith(tuple(drafts))]
    digest = hashlib.sha256()
    for p in files:
        digest.update(p.relative_to(ROOT).as_posix().encode() + p.read_bytes())
    names = ["./"] + [p.relative_to(ROOT).as_posix() for p in sorted([*files, ROOT / VERSION_FILE])]
    # English is saved on every device, another language only for its readers
    tongues = {lang: [x for x in names if re.search(rf"\.{lang}\.json$|/i18n/{lang}\.|/search/{lang}/|-{SCRIPT[lang]}\.woff2$", x)] for lang in LANGUAGES}
    own = {x for some in tongues.values() for x in some}
    return ([x for x in names if x not in own], tongues), digest.hexdigest()[:12], sum(p.stat().st_size for p in files)


def write_folder(folder, files):
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.json"):
        if old.name not in files:
            old.unlink()
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8")


def main():
    write_folder(CONTENT / "sources", build_sources())
    (CONTENT / "named.json").write_text(build_named(), encoding="utf-8")
    for lang in ("en", *LANGUAGES):
        write_folder(CONTENT / "search" / ("" if lang == "en" else lang), build_search(lang))
        (CONTENT / ("list.json" if lang == "en" else f"list.{lang}.json")).write_text(build_list(lang), encoding="utf-8")
        if lang != "en":
            (CONTENT / "i18n" / f"{lang}.done.json").write_text(build_done(lang), encoding="utf-8")
    (names, tongues), version, size = build_version()
    note = "// Made by tools/make_lists.py. Do not edit by hand.\n"
    (ROOT / "offline-files.js").write_text(
        f"{note}self.VERSION = '{version}';\nself.FILES = {json.dumps(names, indent=1)};\nself.TONGUES = {json.dumps(tongues, indent=1)};\n", encoding="utf-8")
    (ROOT / VERSION_FILE).write_text(f"{note}export const VERSION = '{version}';\n", encoding="utf-8")
    import next_story                           # here, because it reads with this file
    next_story.write_guide()
    print(f"{len(names)} files, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
