#!/usr/bin/env python3
"""Checks every content file. Run it before each commit:

    python3 tools/check_content.py

It fails (exit code 1) when a file is broken, a source or link is missing, or
when the Left and the Right are not treated equally. Warnings do not fail.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
SIDES = ("left", "right")
MAX_GAP = 0.15        # the two sides may differ by at most 15% in total words
MAX_ROW_GAP = 0.35    # and by at most 35% in any single question
MIN_ROW, MAX_ROW = 45, 110
TELLINGS = 4

errors, warnings = [], []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def warn(where, msg):
    warnings.append(f"{where}: {msg}")


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        err(path.relative_to(ROOT), "file is missing")
    except json.JSONDecodeError as e:
        err(path.relative_to(ROOT), f"not valid JSON (line {e.lineno}: {e.msg})")
    return None


def words(text):
    return len(re.findall(r"\S+", text or ""))


def gap(a, b):
    return abs(a - b) / max(a, b, 1)


sources = (load(CONTENT / "sources.json") or {}).get("sources", {})
people = (load(CONTENT / "people.json") or {}).get("people", {})
index = load(CONTENT / "index.json") or {}
used = set()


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


def check_block(where, block, keys=("t",), need=True):
    for k in keys:
        check_text(f"{where}.{k}", block.get(k))
    check_sources(where, block.get("s"), need)


def check_pair(where, left, right, max_gap):
    lw, rw = words(left), words(right)
    if gap(lw, rw) > max_gap:
        err(where, f"unequal length: left {lw} words, right {rw} words")
    return lw, rw


def check_event(path, chapter):
    ev = load(path)
    if ev is None:
        return None
    w = ev.get("id", path.stem)
    if ev.get("id") != path.stem:
        err(w, f"id does not match the file name {path.stem}")
    if ev.get("chapter") != chapter:
        err(w, f"chapter should be {chapter}")
    for k in ("when", "place", "title", "oneLine"):
        check_text(f"{w}.{k}", ev.get(k))
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", ev.get("start", "")):
        err(w, "start must look like 1942-08-08")

    for i, step in enumerate(ev["facts"]["steps"]):
        check_block(f"{w}.facts.steps[{i}]", step, ("d", "t"))
    for i, num in enumerate(ev["facts"].get("numbers", [])):
        check_block(f"{w}.facts.numbers[{i}]", num, ("k", "v"))
    for i, a in enumerate(ev.get("agree", [])):
        check_block(f"{w}.agree[{i}]", a)

    total = {s: 0 for s in SIDES}
    cites = {s: 0 for s in SIDES}
    for s in SIDES:
        check_text(f"{w}.headline.{s}", ev["headline"].get(s))
        check_text(f"{w}.speakers.{s}", ev["speakers"].get(s))
    check_pair(f"{w}.speakers", ev["speakers"]["left"], ev["speakers"]["right"], 0.5)

    if len(ev["tellings"]) != TELLINGS:
        err(w, f"needs {TELLINGS} questions, has {len(ev['tellings'])}")
    for i, row in enumerate(ev["tellings"]):
        at = f"{w}.tellings[{i}]"
        check_text(f"{at}.q", row.get("q"))
        for s in SIDES:
            check_block(f"{at}.{s}", row[s])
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
                check_block(f"{w}.{group}.{s}[{i}]", item, keys)
    lh = sum(words(h["a"]) for h in ev["hard"]["left"])
    rh = sum(words(h["a"]) for h in ev["hard"]["right"])
    if gap(lh, rh) > 0.3:
        err(w, f"hard questions unequal: left {lh} words, right {rh} words")

    if gap(total["left"], total["right"]) > MAX_GAP:
        err(w, f"tellings unequal: left {total['left']}, right {total['right']} words")
    if gap(cites["left"], cites["right"]) > 0.4:
        warn(w, f"citations uneven: left {cites['left']}, right {cites['right']}")

    for i, o in enumerate(ev.get("outside", [])):
        check_block(f"{w}.outside[{i}]", o, ("who", "t"))
    for i, d in enumerate(ev.get("disputed", [])):
        check_block(f"{w}.disputed[{i}]", d, ("q", "t"))
    if not ev.get("disputed"):
        err(w, "say what is still disputed")
    for pid in ev.get("people", []):
        if pid not in people:
            err(w, f"unknown person '{pid}'")
    return {"id": w, "left": total["left"], "right": total["right"],
            "cl": cites["left"], "cr": cites["right"], "hl": lh, "hr": rh, "n": ev.get("n")}


def check_chapter(meta):
    n = meta["n"]
    ch = load(CONTENT / "chapters" / f"{n}.json")
    if ch is None:
        return
    w = f"chapter {n}"
    for i, p in enumerate(ch.get("lead", [])):
        check_block(f"{w}.lead[{i}]", p)
    for i, b in enumerate(ch.get("before", [])):
        check_block(f"{w}.before[{i}]", b, ("d", "t"))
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

    rows = []
    files = {p.stem for p in (CONTENT / "events" / str(n)).glob("*.json")}
    listed = ch.get("events", [])
    for missing in files - set(listed):
        err(w, f"event file {missing} is not listed in the chapter")
    for eid in listed:
        rows.append(check_event(CONTENT / "events" / str(n) / f"{eid}.json", n))
    rows = [r for r in rows if r]
    for pos, r in enumerate(rows, 1):
        if r["n"] != pos:
            err(r["id"], f"n is {r['n']}, but it is event {pos} in the chapter")
    print(f"\nChapter {n}: {meta['title']}")
    print(f"  {'event':28} {'left':>5} {'right':>5}  {'gap':>4}   sources   hard questions")
    print(f"  {'(chapter page)':28} {lw:5} {rw:5}  {gap(lw, rw):4.0%}")
    for r in rows:
        print(f"  {r['id']:28} {r['left']:5} {r['right']:5}  {gap(r['left'], r['right']):4.0%}"
              f"   {r['cl']:3}/{r['cr']:<3}   {r['hl']:3}/{r['hr']:<3}")


for meta in index.get("chapters", []):
    check_text(f"index.chapter {meta.get('n')}", meta.get("title"))
    if meta.get("ready"):
        check_chapter(meta)

wall = index.get("wall", {})
wall_event = load(CONTENT / "events" / f"{wall.get('event')}.json") or {}
for s in SIDES:
    if wall.get(s) != wall_event.get("headline", {}).get(s):
        err("index.wall", f"the {s} line differs from the headline of {wall.get('event')}")

for pid, p in people.items():
    w = f"person {pid}"
    for k in ("name", "role"):
        check_text(f"{w}.{k}", p.get(k))
    check_block(f"{w}.bio", p.get("bio", {}))
    for s in SIDES:
        check_block(f"{w}.{s}", p.get(s, {}))
    check_pair(w, p["left"]["t"], p["right"]["t"], 0.35)
    img = p.get("img")
    if img:
        if not (ROOT / img["src"]).exists():
            err(w, f"picture missing: {img['src']}")
        for k in ("credit", "license", "url"):
            if not img.get(k):
                err(w, f"picture has no {k}")

KINDS = {"fact", "primary", "study", "left", "right"}
for sid, s in sources.items():
    if s.get("k") not in KINDS:
        err(f"source {sid}", f"unknown kind {s.get('k')}")
    if not str(s.get("u", "")).startswith("https://"):
        err(f"source {sid}", "address must start with https://")
    for k in ("t", "by"):
        check_text(f"source {sid}.{k}", s.get(k))
for sid in sorted(set(sources) - used):
    warn(f"source {sid}", "listed but never used")

print(f"\n{len(sources)} sources, {len(people)} people")
for x in warnings:
    print("warning:", x)
for x in errors:
    print("ERROR:", x)
print(f"\n{len(errors)} errors, {len(warnings)} warnings")
sys.exit(1 if errors else 0)
