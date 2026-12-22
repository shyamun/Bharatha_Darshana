#!/usr/bin/env python3
"""Opens the address of every source and picture and lists the ones that do not answer.

    python3 tools/check_links.py

Needs the internet. Some sites refuse programs but open in a browser: those are listed apart, so
open them by hand before changing anything.
"""
import json
import ssl
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CONTENT = Path(__file__).resolve().parent.parent / "content"
sources = json.loads((CONTENT / "sources.json").read_text(encoding="utf-8"))["sources"]
people = json.loads((CONTENT / "people.json").read_text(encoding="utf-8"))["people"]
links = [(sid, s["u"]) for sid, s in sources.items()]
links += [(f"picture of {pid}", p["img"]["url"]) for pid, p in people.items() if p.get("img")]
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; link-check/1.0)", "Accept": "*/*"}


def answer(item):
    name, url = item
    for _ in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=20, context=ssl.create_default_context()) as page:
                page.read(2048)
                return name, url, page.status
        except urllib.error.HTTPError as error:
            result = error.code
            if error.code not in (429, 500, 502, 503, 504):
                break
        except Exception as error:  # no answer, wrong certificate, too slow
            result = type(error).__name__
    return name, url, result


with ThreadPoolExecutor(10) as pool:
    results = list(pool.map(answer, links))
gone = [r for r in results if r[2] in (404, 410)]
unsure = [r for r in results if r[2] != 200 and r not in gone]
for title, rows in (("NOT FOUND", gone), ("Could not be opened by a program, check by hand", unsure)):
    if rows:
        print(f"\n{title}")
        for name, url, code in rows:
            print(f"  {code}  {name}  {url}")
print(f"\n{len(results)} addresses, {len(results) - len(gone) - len(unsure)} open, {len(gone)} not found, {len(unsure)} to check by hand")
sys.exit(1 if gone else 0)
