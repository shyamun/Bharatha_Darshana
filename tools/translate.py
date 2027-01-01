#!/usr/bin/env python3
"""Turns a content file into another language without touching anything but its words.

    python3 tools/translate.py show kn events/1/quit-india          writes the English lines, numbered, to look at
    python3 tools/translate.py put  kn events/1/quit-india FILE     makes content/events/1/quit-india.kn.json from FILE
    python3 tools/translate.py lines kn events/1/quit-india         the translation as it stands, numbered the same way
    python3 tools/translate.py again kn events/1/quit-india FILE    after the English has changed: writes the lines that stayed the
                                                                    same into FILE, with their translation, and shows the new ones
    python3 tools/translate.py left kn                              what is not translated yet

FILE has one line for every line that "show" printed: its number, a bar, and the translation.

    12| ಕಾಂಗ್ರೆಸ್ ನಿರ್ಣಯವನ್ನು ಅಂಗೀಕರಿಸಿತು.

After "again" add the translation of the lines it shows to FILE, then "put" as always.

"show" leaves out what a program can do: dates, plain numbers, and names that have been translated somewhere else already.
They stand at the end as "known", so that a translator sees them. A line with the number of a known text replaces it.
A translation that is right although "put" complains about it ends with " ##".
"put" copies everything else (sources, ids, places on the map) from the English file, keeps the English words of quotes and
newspaper reports beside the translation (o), and refuses a translation that lost a link, a number or a quotation mark.
"""
import hashlib
import json
import re
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"

# What is not text for a reader, in any file
CODES = {"s", "id", "chapter", "state", "touches", "start", "people", "camp", "kind", "side", "url", "src", "license", "credit", "u", "k!", "from!",
         "events", "states!", "cast", "later", "code", "pin", "read", "faces!", "front", "at", "o", "of", "paper", "noPage", "sure", "full", "again", "thin", "long", "e",
         "icon", "in", "none", "find", "group"}
LINK = re.compile(r"\{(#?)([a-z0-9-]+)\|([^{}|]+)\}")


def is_code(kind, path):
    """Is the string at this path an id, an address or a mark, and not something to read?"""
    keys = [k for k in path if isinstance(k, str)]
    last = keys[-1] if keys else ""
    if any(k in CODES for k in keys if k not in ("people", "states") and not (kind == "groups" and k == "events")):
        return True
    if last in ("people", "states") and isinstance(path[-1], int):        # a list of ids
        return True
    if last == "p" and not isinstance(path[-1], int):                     # who said it: a person's id
        return True
    if kind == "lives" and last in ("from", "k"):
        return True
    if kind == "chapters" and last == "v" and "cells" in keys:            # yes, no, mixed
        return True
    if last == "faces" and path[-1] == 0:
        return True
    return False


def kind_of(name):
    return name.split("/")[0]


def strings(kind, x, path=()):
    """Every text of a file in the order of the file: (path, text)."""
    if isinstance(x, str):
        if x.strip() and not is_code(kind, path):
            yield path, x
    elif isinstance(x, list):
        for i, y in enumerate(x):
            yield from strings(kind, y, path + (i,))
    elif isinstance(x, dict):
        for k, y in x.items():
            yield from strings(kind, y, path + (k,))


def replaced(x, new, path=()):
    if isinstance(x, str):
        return new.get(path, x)
    if isinstance(x, list):
        return [replaced(y, new, path + (i,)) for i, y in enumerate(x)]
    if isinstance(x, dict):
        return {k: replaced(y, new, path + (k,)) for k, y in x.items()}
    return x


def at(path):
    return ".".join(map(str, path))


# ---- what a program can translate: dates and numbers ----
MONTHS = "January February March April May June July August September October November December".split()
WORDS = {
    "kn": {
        "months": "ಜನವರಿ ಫೆಬ್ರವರಿ ಮಾರ್ಚ್ ಏಪ್ರಿಲ್ ಮೇ ಜೂನ್ ಜುಲೈ ಆಗಸ್ಟ್ ಸೆಪ್ಟೆಂಬರ್ ಅಕ್ಟೋಬರ್ ನವೆಂಬರ್ ಡಿಸೆಂಬರ್".split(),
        "and": "ಮತ್ತು", "born": "ಜನನ", "died": "ನಿಧನ", "since": "{}ರಿಂದ",
    },
}


def dated(text, lang):
    """14 to 21 February 1983 -> 14–21 ಫೆಬ್ರವರಿ 1983. None when the text is more than a date."""
    w = WORDS.get(lang)
    if not w:
        return None
    born = re.fullmatch(r"([Bb]orn|[Dd]ied) (\d{4})", text)
    if born:
        return f"{w[born[1].lower()]} {born[2]}"
    rest = re.sub(rf"\b({'|'.join(MONTHS)})\b", "", text)
    if not re.search(r"\d", text) or not re.fullmatch(r"(?:\d+|to|and|[,–\- ])*", rest):
        return None
    out = re.sub(rf"\b({'|'.join(MONTHS)})\b", lambda m: w["months"][MONTHS.index(m[1])], text)
    out = re.sub(r"(\d+) to (\d+)(?= \D)", r"\1–\2", out)                 # days of one month
    out = re.sub(r" to ", " – ", out)
    return re.sub(r"\band\b", w["and"], out)


def by_program(text, lang):
    if re.fullmatch(r"[\d.,–\- %:/+₹]+", text):
        return text
    return dated(text, lang)


# ---- what has been translated before: names, places, papers, offices ----
SAME = {"who", "n", "place", "role", "name", "from", "cols", "k", "v", "d", "when", "w", "h", "note", "years"}      # short texts that come back


@lru_cache(maxsize=None)
def known(lang):
    """English -> translation for the short texts of all files that are translated, and for the names in the word list."""
    found = {}
    names = ROOT / "tools" / f"words.{lang}.json"
    for path in sorted(CONTENT.rglob(f"*.{lang}.json")):
        name = path.relative_to(CONTENT).as_posix()[:-len(f".{lang}.json")]
        if name.split("/")[0] in ("i18n", "search", "list"):
            continue
        try:
            english, translation = read(name), json.loads(path.read_text(encoding="utf-8"))
        except (FileNotFoundError, json.JSONDecodeError):
            continue
        if translation.get("of") != digest(kind_of(name), english):       # behind the English: its lines do not belong together any more
            continue
        there = dict(strings(kind_of(name), translation))
        for where, text in strings(kind_of(name), english):
            last = [k for k in where if isinstance(k, str)][-1]
            if last in SAME and "news" not in where and len(text) < 60 and there.get(where, text) != text:
                found.setdefault(text, there[where])
    if names.exists():
        found.update(json.loads(names.read_text(encoding="utf-8")))
    return found


def together(text, lang):
    """Brinda Karat, CPI(M) or R. Jagannathan in Swarajya, when both halves are known."""
    words = known(lang)
    for mark in (", ", " of the ", " in "):
        a, found, b = text.rpartition(mark)
        if found and a in words and b in words:
            return f"{words[a]}, {words[b]}"
    return None


@lru_cache(maxsize=None)
def read(name):
    return json.loads((CONTENT / f"{name}.json").read_text(encoding="utf-8"))


def originals(kind, english):
    """Words somebody really said or printed. They stay readable beside the translation."""
    if kind != "events":
        return {}
    keep = {("news", i): {k: x[k] for k in ("from", "h", "sub", "t") if x.get(k)} for i, x in enumerate(english.get("news", []))}
    keep.update({("voices", s, i): v["text"] for s in ("left", "right") for i, v in enumerate(english["voices"][s])})
    return keep


def issue_of(lang, sid):
    """The paper, the day and the page of a report, in this language."""
    x = read("sources")["sources"][sid]
    day, _, page = x["d"].partition(", ")
    page = PAGES[lang](page) if page else ""
    return [known(lang).get(x["t"], x["t"]), dated(day, lang) or day, *([page] if page else [])]


PAGES = {"kn": lambda page: re.sub(r"\bpages? ", "ಪುಟ ", re.sub(r"(\d) to (\d)", r"\1–\2", re.sub(r"\band\b", "ಮತ್ತು", page.replace("front page", "ಮುಖಪುಟ"))).replace(" of the news section", ", ಸುದ್ದಿ ವಿಭಾಗ"))}


def digest(kind, english):
    """Changes when a word of the English file changes. The translation keeps it (of), so that it can be seen when it is behind."""
    return hashlib.sha256("\n".join(text for _, text in strings(kind, english)).encode()).hexdigest()[:10]


def build(lang, name, texts):
    """The file of a translation: everything from the English one, the words from texts (path -> text)."""
    kind, english = kind_of(name), read(name)
    made = replaced(english, texts)
    for path, words in originals(kind, english).items():
        x = made
        for k in path:
            x = x[k]
        x["o"] = words
    for x in made.get("news", []) if kind == "events" else []:
        x["paper"] = issue_of(lang, x["s"][0])
    return {**made, "of": digest(kind, english)}


# ---- is the translation whole? ----
TIMES = {"kn": {"ಸಾವಿರ": 1e3, "ಲಕ್ಷ": 1e5, "ಕೋಟಿ": 1e7, "ಮಿಲಿಯನ್": 1e6, "ಬಿಲಿಯನ್": 1e9, "ಶತಕೋಟಿ": 1e9, "ಲಕ್ಷ ಕೋಟಿ": 1e12, "ಸಾವಿರ ಕೋಟಿ": 1e10},
         "en": {"thousand": 1e3, "lakh": 1e5, "crore": 1e7, "million": 1e6, "billion": 1e9, "trillion": 1e12, "lakh crore": 1e12, "thousand crore": 1e10}}


def numbers(text, lang):
    """The numbers of a text by their value: 1.9 million and 19 ಲಕ್ಷ are the same."""
    units = TIMES.get(lang, {})
    unit = "|".join(sorted(units, key=len, reverse=True))
    found = set()
    for m in re.finditer(rf"(\d[\d,]*(?:\.\d+)?)(?:( (?:to|or|and|–|ರಿಂದ|ಅಥವಾ|ಮತ್ತು) |–|ರಿಂದ )(\d[\d,]*(?:\.\d+)?))?(?:[ -]?({unit}))?" if units else r"(\d[\d,]*(?:\.\d+)?)()()()", text):
        for one in (m[1], m[3]):
            if one:
                value = float(one.replace(",", ""))
                found.add(value)
                if m[4]:
                    found.discard(value)
                    found.add(round(value * units[m[4]], 3))
    return found


def loose(text, lang):
    """All values that the digits of a text could mean, with and without the word behind them."""
    plain = {float(x.replace(",", "")) for x in re.findall(r"\d[\d,]*(?:\.\d+)?", text) if x.strip(",")}
    return numbers(text, lang) | plain


def faults(lang, english, translation):
    """What was lost between the two."""
    found = []
    if not translation.strip():
        return ["is empty"]
    if sorted(m[0] + m[1] for m in LINK.findall(english)) != sorted(m[0] + m[1] for m in LINK.findall(translation)):
        found.append("has other links")
    plain_en, plain = LINK.sub(r"\3", english), LINK.sub(r"\3", translation)
    if re.search(r"[{}|]", plain):
        found.append("has a broken link")
    if '"' in plain or "'" in plain:
        found.append("has straight quotes")
    if "  " in translation:
        found.append("has a double space")
    if plain_en.count("“") != plain.count("“") or plain.count("“") != plain.count("”"):
        found.append(f"has {plain.count('“')} quotes, the English {plain_en.count('“')}")
    lost = {x for x in numbers(plain_en, "en") if x not in loose(plain, lang)}
    if lost:
        found.append("lost the number " + ", ".join(f"{x:.12g}" for x in sorted(lost)))
    if lang == "kn" and re.search(r"[A-Za-z]{2,}", re.sub(r"https?://\S+|\b[\w.-]+\.(?:com|in|org)\b", "", plain)):
        found.append(f"still has Latin letters: {re.search(r'[A-Za-z][A-Za-z .-]+', plain)[0]}")
    n, m = len(plain_en), len(plain)
    if n > 80 and not 0.55 <= m / n <= 1.75:
        found.append(f"is {m / n:.1f} times as long as the English")
    return found


def numbered(name, lang):
    """All texts with their numbers, split into those for a translator and those that are known."""
    kind, english = kind_of(name), read(name)
    ask, have, first = [], [], {}
    for i, (path, text) in enumerate(strings(kind, english), 1):
        done = by_program(text, lang) or known(lang).get(text) or together(text, lang)
        if text in first:
            have.append((i, path, text, f"={first[text]}"))
        elif done:
            have.append((i, path, text, done))
        else:
            ask.append((i, path, text))
            if len(text) < 60:
                first[text] = i
    return english, ask, have


def show(lang, name):
    _, ask, have = numbered(name, lang)
    for i, path, text in ask:
        print(f"{i} [{at(path)}] {text}")
    print("\nknown:")
    for i, path, text, done in have:
        if not re.fullmatch(r"[\d.,–\- %:/+₹]+", text):
            print(f"{i} [{at(path)}] {text} = {done}")


def put(lang, name, file):
    english, ask, have = numbered(name, lang)
    given = {}
    for line in Path(file).read_text(encoding="utf-8").splitlines():
        if line.strip():
            m = re.match(r"\s*(\d+)\s*\|\s?(.*\S)\s*$", line)
            if not m:
                sys.exit(f"{file}: not a line with a number and a bar: {line[:60]}")
            given[int(m[1])] = m[2]
    new, wrong, certain, texts = {}, [], [], {i: (p, t) for i, p, t in ask} | {i: (p, t) for i, p, t, _ in have}
    for i, (path, text) in sorted(texts.items()):
        done = given.get(i) or next((d for j, _, _, d in have if j == i), None)
        if done and done.startswith("="):
            done = given.get(int(done[1:]))
        if not done:
            wrong.append(f"{i} [{at(path)}] is missing: {text[:60]}")
            continue
        sure = done.endswith(" ##")           # the translator looked at the complaint, and the line is right as it is
        done = done.removesuffix(" ##")
        new[path] = done
        if sure:
            certain.append(at(path))
        else:
            wrong += [f"{i} [{at(path)}] {f}" for f in faults(lang, text, done)]
    wrong += [f"{i} is not a number of this file" for i in given if i not in texts]
    for x in wrong:
        print(x)
    if any(" is missing" in x or "links" in x or "broken" in x or "not a number" in x for x in wrong):
        sys.exit(f"{name}: not written")
    made = build(lang, name, new) | ({"sure": certain} if certain else {})
    (CONTENT / f"{name}.{lang}.json").write_text(json.dumps(made, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{name}.{lang}.json written, {len(wrong)} things to look at")


def first_text(lang, name):
    """The English text from which a translation was made, out of the history of the file. The mark "of" says which one it is."""
    mark = json.loads((CONTENT / f"{name}.{lang}.json").read_text(encoding="utf-8")).get("of")
    git = lambda *what: subprocess.run(["git", *what], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True).stdout
    path = f"content/{name}.json"
    for commit in git("log", "--format=%H", "--", path).split():
        english = json.loads(git("show", f"{commit}:{path}"))
        if digest(kind_of(name), english) == mark:
            return english
    sys.exit(f"{name}: the English text of this translation is not in the history here. In a clone with a short history: git fetch --unshallow")


def again(lang, name, file):
    """Every line of the English that has not changed keeps its translation."""
    kind, then = kind_of(name), first_text(lang, name)
    old = json.loads((CONTENT / f"{name}.{lang}.json").read_text(encoding="utf-8"))
    ours, sure, by_text = dict(strings(kind, old)), set(old.get("sure", [])), {}
    for path, text in strings(kind, then):
        by_text.setdefault(text, []).append((path, ours[path] + (" ##" if at(path) in sure else "")))
    _, ask, have = numbered(name, lang)
    kept, new, asked = [], [], {i for i, *_ in ask}
    for i, path, text in sorted([x[:3] for x in ask + have]):
        if text in by_text:
            kept.append(f"{i}| {dict(by_text[text]).get(path, by_text[text][0][1])}")
        elif i in asked:
            new.append(f"{i} [{at(path)}] {text}")
    Path(file).write_text("\n".join(kept) + "\n", encoding="utf-8")
    print("\n".join(new))
    print("\nknown:")
    for i, path, text, done in have:
        if text not in by_text and not re.fullmatch(r"[\d.,–\- %:/+₹]+", text):
            print(f"{i} [{at(path)}] {text} = {done}")
    print(f"\n{len(kept)} lines stay and are in {file}, {len(new)} are new")


def check(lang):
    """For tools/check_content.py: (file, what is wrong, how bad)."""
    for name in names():
        path = CONTENT / f"{name}.{lang}.json"
        if not path.exists():
            continue
        there, kind, english = json.loads(path.read_text(encoding="utf-8")), kind_of(name), read(name)
        texts = dict(strings(kind, there))
        if there.get("of") != digest(kind, english):
            yield name, "the English text has changed since it was translated. Look at it again (tools/translate.py)", "warning"
        if {**build(lang, name, texts), "of": 0, "sure": 0} != {**there, "of": 0, "sure": 0}:
            yield name, "is not built like the English file, or its originals differ. Make it again with tools/translate.py", "error"
        for where, text in strings(kind, english):
            if where not in texts:
                yield name, f"{at(where)} is missing", "error"
                continue
            for fault in faults(lang, text, texts[where]) if at(where) not in there.get("sure", []) else []:
                yield name, f"{at(where)} {fault}", "error" if re.search("empty|links|link|straight|double", fault) else "warning"


def names():
    """Every file with text for readers, without .json, in the order of the site."""
    index = read("index")
    found = ["index", "states", "about", "people", "parties"]
    found += [f"{folder}/{p.stem}" for folder in ("lives", "groups") for p in sorted((CONTENT / folder).glob("*.json")) if "." not in p.stem]
    found += [f"chapters/{c['n']}" for c in index["chapters"] if c["ready"]]
    found += [f"synopses/{c['n']}" for c in index["chapters"] if c["ready"]]
    found += [f"states/{sid}" for sid in read("states")["states"]]
    for c in index["chapters"]:
        if c["ready"]:
            ch = read(f"chapters/{c['n']}")
            found += [f"events/{c['n']}/{eid}" for eid in ch["events"] + ch["states"]]
    return found


def left(lang):
    todo = [x for x in names() if not (CONTENT / f"{x}.{lang}.json").exists()]
    print("\n".join(todo))
    print(f"{len(todo)} of {len(names())} files are not translated yet")


def lines(lang, name):
    there = dict(strings(kind_of(name), json.loads((CONTENT / f"{name}.{lang}.json").read_text(encoding="utf-8"))))
    for i, (path, _) in enumerate(strings(kind_of(name), read(name)), 1):
        print(f"{i}| {there[path]}")


if __name__ == "__main__":
    todo, lang, *more = sys.argv[1:] or sys.exit(__doc__)
    {"show": show, "put": put, "again": again, "left": left, "lines": lines}[todo](lang, *more)
