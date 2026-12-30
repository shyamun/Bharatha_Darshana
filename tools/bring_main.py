#!/usr/bin/env python3
"""Brings the newest main into this branch. Two sessions write at the same time, and what one of them has brought to the live
site has to come into the branch of the other before that one can go live too.

    python3 tools/bring_main.py

Commit your own work first. The files that tools/make_lists.py makes never stop it: they are made again from what both have
written. In content/sources.json it keeps the additions of both. Whatever a person has to settle is named at the end.
A page belongs to the session whose kind it is: an event to the events session, a life to the people session.
"""
import json
import subprocess
import sys

import make_lists
from make_lists import CONTENT, LANGUAGES, ROOT

MADE = ("content/list", "content/named.json", "content/search/", "content/sources/", "offline-files.js", make_lists.VERSION_FILE, *(f"content/i18n/{x}.done.json" for x in LANGUAGES))
SOURCES = "content/sources.json"
GUIDE = "EXPAND_THE_STORY.md"      # its part "Where it stands now" is made too, the rest of it is not


def git(*words, may_fail=False):
    done = subprocess.run(["git", *words], cwd=ROOT, capture_output=True, text=True)
    if done.returncode and not may_fail:
        sys.exit(f"git {' '.join(words)}\n{done.stdout}{done.stderr}")
    return done.stdout


def unsettled():
    return git("diff", "--name-only", "--diff-filter=U").split()


def join_sources():
    """The sources of both, ours first. The same id for two different sources has to be settled by a person."""
    ours, theirs = (json.loads(git("show", f"{side}:{SOURCES}")) for side in ("HEAD", "MERGE_HEAD"))
    before = json.loads(git("show", f"{git('merge-base', 'HEAD', 'MERGE_HEAD').strip()}:{SOURCES}"))["sources"]
    mine, other = ours["sources"], theirs["sources"]
    twice = [sid for sid, s in other.items() if sid in mine and s != mine[sid] and mine[sid] != before.get(sid) and s != before.get(sid)]
    gone = {sid for sid in before if sid not in mine or sid not in other}                                     # one of the two has taken it away
    # what only the other session has changed or added comes from there
    whole = {sid: other[sid] if sid in other and mine[sid] == before.get(sid) else mine[sid] for sid in mine} | {sid: s for sid, s in other.items() if sid not in mine}
    ours["checked"] = max(ours["checked"], theirs["checked"])
    ours["sources"] = {sid: s for sid, s in whole.items() if sid not in gone}
    (CONTENT / "sources.json").write_text(json.dumps(ours, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    git("add", SOURCES)
    return twice


def main():
    if git("status", "--porcelain"):
        sys.exit("Commit your own work first.")
    git("fetch", "origin", "main")
    if not git("rev-list", "HEAD..origin/main"):
        sys.exit("Nothing new on main.")
    git("merge", "--no-commit", "--no-ff", "origin/main", may_fail=True)
    twice = join_sources()
    left = [path for path in unsettled() if not path.startswith(MADE)]
    if left == [GUIDE]:
        import next_story
        if "<<<<<<<" not in next_story.guide():
            left = []
    if left or twice:
        print("\n".join(["Settle by hand:", *left, *(f"{SOURCES}: {sid} stands for two different sources" for sid in twice)]))
        sys.exit("Then run python3 tools/make_lists.py and the checks, git add -A, git commit.")
    make_lists.main()
    git("add", "-A")
    git("commit", "-m", "Bring the newest main in")
    print("main is in. Now run the checks and push.")


if __name__ == "__main__":
    main()
