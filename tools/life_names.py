#!/usr/bin/env python3
"""Brings the names and the counts of the whole lives up to date: docs/LIFE_STORIES.md, README.md and PENDING_WORK.md.

    python3 tools/life_names.py

Run it after a life is finished. A life with "from" was copied from Itihāsa, one without it is written here.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def change(path, pattern, new):
    """Replaces exactly one place, so that a changed sentence is noticed and not passed over."""
    text = (ROOT / path).read_text(encoding="utf-8")
    text, n = re.subn(pattern, lambda m: new, text, count=1, flags=re.S)
    if n != 1:
        raise SystemExit(f"{path}: found no '{pattern}'")
    (ROOT / path).write_text(text, encoding="utf-8")


def main():
    people = json.loads((ROOT / "content/people.json").read_text(encoding="utf-8"))["people"]
    copied, here, none = [], [], []
    for pid, person in people.items():
        f = ROOT / f"content/lives/{pid}.json"
        where = none if not f.exists() else copied if "from" in json.loads(f.read_text(encoding="utf-8")) else here
        where.append(person["name"])
    for names in (copied, here, none):
        names.sort()
    lives, doc = len(copied) + len(here), "docs/LIFE_STORIES.md"
    change(doc, r"\d+ of the \d+ people on this site have their whole life on their page\. \d+ of these lives", f"{lives} of the {len(people)} people on this site have their whole life on their page. {len(copied)} of these lives")
    change(doc, r"## With a whole life from Itihāsa \(\d+\)\n\n[^\n]*\n", f"## With a whole life from Itihāsa ({len(copied)})\n\n{', '.join(copied)}.\n")
    change(doc, r"## Written here \(\d+\)\n\n[^\n]*\n", f"## Written here ({len(here)})\n\n{', '.join(here)}.\n")
    change(doc, r"## Still without one \(\d+\)", f"## Still without one ({len(none)})")
    change("README.md", r"\*\*\d+ of them have their whole life\*\*, \d+ copied", f"**{lives} of them have their whole life**, {len(copied)} copied")
    change("PENDING_WORK.md", r"\d+ of the \d+ people have their whole life on their page\. The names of the other \d+", f"{lives} of the {len(people)} people have their whole life on their page. The names of the other {len(none)}")
    text = (ROOT / doc).read_text(encoding="utf-8")

    def shorter(m):
        left = [name for name in m[2].split(", ") if name not in here]
        return f"**{m[1]} ({len(left)}):** {', '.join(left)}.\n" if left else ""

    text = re.sub(r"^\*\*([^*\n]+?) \(\d+\):\*\* ([^\n]+)\.\n", shorter, text, flags=re.M)
    (ROOT / doc).write_text(text, encoding="utf-8")
    print(f"{len(copied)} from Itihāsa, {len(here)} written here, {len(none)} without a whole life")


if __name__ == "__main__":
    main()
