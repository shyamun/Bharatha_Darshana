#!/usr/bin/env python3
"""Lists every file the reader needs, for offline reading (offline-files.js, used by sw.js).

    python3 tools/make_offline_list.py

Run it before each commit. The version is made from the files themselves, so readers get the new
copy as soon as anything changes.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEEP = {".html", ".js", ".css", ".json", ".webmanifest", ".woff2", ".svg", ".png", ".webp"}
SKIP = {"sw.js", "offline-files.js"}

files = [p for p in sorted(ROOT.rglob("*")) if p.is_file() and p.suffix in KEEP and p.name not in SKIP
         and p.relative_to(ROOT).parts[0] in {"assets", "content", "data", "index.html", "manifest.webmanifest"}]
digest = hashlib.sha256()
for p in files:
    digest.update(p.relative_to(ROOT).as_posix().encode() + p.read_bytes())
names = ["./"] + [p.relative_to(ROOT).as_posix() for p in files]
size = sum(p.stat().st_size for p in files)
(ROOT / "offline-files.js").write_text(
    "// Made by tools/make_offline_list.py. Do not edit by hand.\n"
    f"self.VERSION = '{digest.hexdigest()[:12]}';\n"
    f"self.FILES = {json.dumps(names, indent=1)};\n", encoding="utf-8")
print(f"{len(names)} files, {size / 1024:.0f} KB")
