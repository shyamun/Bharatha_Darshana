#!/usr/bin/env python3
"""Opens the address of every source and picture and lists the ones that do not answer.

    python3 tools/check_links.py

Needs the internet. Wikipedia and Wikimedia pages are asked for in lists of 50 through their public
interface, one list after the other, because they refuse programs that open many pages quickly. Some
other sites refuse programs but open in a browser: those are listed apart, so open them by hand
before changing anything.
"""
import json
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CONTENT = Path(__file__).resolve().parent.parent / "content"
sources = json.loads((CONTENT / "sources.json").read_text(encoding="utf-8"))["sources"]
people = json.loads((CONTENT / "people.json").read_text(encoding="utf-8"))["people"]
links = [(sid, s["u"]) for sid, s in sources.items()]
links += [(f"picture of {pid}", p["img"]["url"]) for pid, p in people.items() if p.get("img")]
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; link-check/1.0)", "Accept": "*/*"}
WIKIS = ("https://en.wikipedia.org/wiki/", "https://commons.wikimedia.org/wiki/")


def fetch(url, limit=2048):
    safe = urllib.parse.quote(url, safe=":/?#[]@!$&'()*+,;=%~")      # letters such as – must be written as %E2%80%93
    with urllib.request.urlopen(urllib.request.Request(safe, headers=AGENT), timeout=20, context=ssl.create_default_context()) as page:
        return page.status, page.read(limit)


def answer(item):
    name, url = item
    for _ in range(2):
        try:
            return name, url, fetch(url)[0]
        except urllib.error.HTTPError as error:
            result = error.code
            if error.code not in (429, 500, 502, 503, 504):
                break
        except Exception as error:  # no answer, wrong certificate, too slow
            result = type(error).__name__
    return name, url, result


def ask_wiki(wiki, items):
    """Which of these pages exist? One question for up to 50 pages, and a wait if the site asks for one."""
    out = []
    for i in range(0, len(items), 50):
        part = items[i:i + 50]
        titles = {url: urllib.parse.unquote(url[len(wiki):].split("#")[0]).replace("_", " ") for _, url in part}
        question = urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": 2, "redirects": 1, "titles": "|".join(dict.fromkeys(titles.values()))})
        code, found = "no answer", None
        for _ in range(3):
            try:
                data = json.loads(fetch(f"{wiki[:-5]}w/api.php?{question}", 4_000_000)[1])["query"]
                found = {p["title"]: 404 if p.get("missing") else 200 for p in data["pages"]}
                moved = {m["from"]: m["to"] for k in ("normalized", "redirects") for m in data.get(k, [])}
                break
            except urllib.error.HTTPError as error:
                code = error.code
                if error.code != 429:
                    break
                time.sleep(min(int(error.headers.get("Retry-After") or 30), 90))
            except Exception as error:
                code = type(error).__name__
        for name, url in part:
            title = titles[url]
            for _ in range(3):
                title = (moved if found else {}).get(title, title)
            out.append((name, url, found.get(title, "unclear") if found else code))
    return out


groups = {w: [x for x in links if x[1].startswith(w)] for w in WIKIS}
rest = [x for x in links if not x[1].startswith(WIKIS)]
with ThreadPoolExecutor(10) as pool:
    wikis = pool.submit(lambda: [r for w in WIKIS for r in ask_wiki(w, groups[w])])
    results = list(pool.map(answer, rest)) + wikis.result()
gone = [r for r in results if r[2] in (404, 410)]
unsure = [r for r in results if r[2] != 200 and r not in gone]
for title, rows in (("NOT FOUND", gone), ("Could not be opened by a program, check by hand", unsure)):
    if rows:
        print(f"\n{title}")
        for name, url, code in rows:
            print(f"  {code}  {name}  {url}")
print(f"\n{len(results)} addresses, {len(results) - len(gone) - len(unsure)} open, {len(gone)} not found, {len(unsure)} to check by hand")
sys.exit(1 if gone else 0)
