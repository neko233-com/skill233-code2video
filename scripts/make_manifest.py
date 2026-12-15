#!/usr/bin/env python3
"""Regenerate file-manifest.json (version + sha256 of every distributed file).

Run from the skill repository root after changing files:
    python scripts/make_manifest.py
The self-updater (scripts/update.py) reads this manifest from GitHub mirrors.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "file-manifest.json"
IGNORED_DIRS = {".git", ".work", "node_modules", ".venv", "__pycache__", ".ruff_cache", "output"}
IGNORED_FILES = {"file-manifest.json", ".skill-manifest.json", "Thumbs.db", ".DS_Store"}
IGNORED_SUFFIXES = (".log", ".wav", ".mp4", ".mov", ".qc.json", ".sheet.jpg", ".pyc", ".pyo")


def skipped(rel: Path) -> bool:
    if any(part in IGNORED_DIRS or part.startswith(".c2v-") for part in rel.parts[:-1]):
        return True
    name = rel.name
    if name in IGNORED_FILES or name.startswith(".env") or name.startswith(".c2v-"):
        return True
    if name.endswith(IGNORED_SUFFIXES):
        return True
    return False


def main() -> int:
    version = (ROOT / "VERSION").read_text(encoding="utf-8-sig").strip().splitlines()[0].strip()
    files = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT)
        if skipped(rel):
            continue
        data = path.read_bytes()
        # The repository normalizes text files to LF; hash the normalized bytes so
        # raw GitHub downloads match on Windows checkouts too.
        try:
            text = data.decode("utf-8")
            if "\r\n" in text:
                data = text.replace("\r\n", "\n").encode("utf-8")
        except UnicodeDecodeError:
            pass
        files.append(
            {
                "path": rel.as_posix(),
                "size": len(data),
                "sha256": hashlib.sha256(data).hexdigest(),
            }
        )
    manifest = {"version": version, "files": files}
    OUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total = sum(item["size"] for item in files)
    print(f"Wrote {OUT.name}: {len(files)} files, {total / 1024 / 1024:.2f} MB, version {version}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
