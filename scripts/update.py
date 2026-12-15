#!/usr/bin/env python3
"""Check or apply skill updates from GitHub through mirrors (no extra deps).

Usage (first turn of a new conversation, see SKILL.md):
    python scripts/update.py --check --quiet
    python scripts/update.py --apply --quiet
    python scripts/update.py --auto --quiet

The update manifest (`file-manifest.json`) lists every file with sha256.
Raw files are fetched from mirror templates in order; any stale mirror response
fails the hash check and falls through to the next mirror. A GitHub archive is
used as a fallback when individual files cannot be fetched. Local `.git`,
untracked user files, and ignored runtime folders are never touched.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

DEFAULT_REPO = "neko233-com/skill233-code2video"
DEFAULT_BRANCH = "main"
MANIFEST = "file-manifest.json"
LOCAL_MANIFEST = ".skill-manifest.json"
IGNORED_DIRS = {".git", ".work", "node_modules", ".venv", "__pycache__", ".ruff_cache"}
RAW_TEMPLATES = [
    "https://ghproxy.net/https://raw.githubusercontent.com/{repo}/{branch}/{path}",
    "https://gh-proxy.com/https://raw.githubusercontent.com/{repo}/{branch}/{path}",
    "https://cdn.jsdelivr.net/gh/{repo}@{branch}/{path}",
    "https://raw.gitmirror.com/{repo}/{branch}/{path}",
    "https://raw.githubusercontent.com/{repo}/{branch}/{path}",
]
ARCHIVE_TEMPLATES = [
    "https://ghproxy.net/https://github.com/{repo}/archive/refs/heads/{branch}.zip",
    "https://gh-proxy.com/https://github.com/{repo}/archive/refs/heads/{branch}.zip",
    "https://github.com/{repo}/archive/refs/heads/{branch}.zip",
    "https://codeload.github.com/{repo}/zip/refs/heads/{branch}",
]
USER_AGENT = "skill233-code2video-updater/2.0"


def version_key(value: str) -> tuple:
    nums = [int(x) for x in re.findall(r"\d+", str(value))[:4]]
    return tuple((nums + [0, 0, 0, 0])[:4])


def read_version(root: Path) -> str:
    path = root / "VERSION"
    if path.exists():
        text = path.read_text(encoding="utf-8-sig").strip().splitlines()
        if text:
            return text[0].strip()
    local = root / LOCAL_MANIFEST
    if local.exists():
        try:
            return str(json.loads(local.read_text(encoding="utf-8")).get("version", "0.0.0"))
        except Exception:
            pass
    return "0.0.0"


def raw_templates() -> list[str]:
    templates: list[str] = []
    extra = os.environ.get("C2V_SKILL_MIRROR", "")
    for item in re.split(r"[,;\n]", extra):
        item = item.strip()
        if not item:
            continue
        if "{" in item and "{path}" in item:
            templates.append(item)
        else:
            templates.append(item.rstrip("/") + "/https://raw.githubusercontent.com/{repo}/{branch}/{path}")
    for item in RAW_TEMPLATES:
        if item not in templates:
            templates.append(item)
    return templates


def fetch(url: str, timeout: float) -> bytes:
    request = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "*/*", "Cache-Control": "no-cache"},
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def bust(url: str) -> str:
    """Bypass mirror/branch caches so a just-published manifest is visible."""
    sep = "&" if "?" in url else "?"
    return f"{url}{sep}cb={int(time.time() * 1000)}"


def safe_rel(path: str) -> Path:
    rel = Path(path.replace("\\", "/"))
    if rel.is_absolute() or any(part in ("..", "") for part in rel.parts):
        raise ValueError(f"Unsafe manifest path: {path}")
    if rel.parts and rel.parts[0] in IGNORED_DIRS:
        raise ValueError(f"Manifest path targets ignored folder: {path}")
    return rel


def valid_manifest(data: dict) -> bool:
    if not isinstance(data, dict) or not data.get("version") or not isinstance(data.get("files"), list):
        return False
    for item in data["files"]:
        if not isinstance(item, dict):
            return False
        for key in ("path", "sha256", "size"):
            if key not in item:
                return False
        if not re.fullmatch(r"[0-9a-f]{64}", str(item["sha256"])):
            return False
    return len(data["files"]) > 0


def fetch_manifest(repo: str, branch: str, timeout: float) -> tuple[dict, str]:
    candidates: dict[str, tuple[dict, str]] = {}
    errors: list[str] = []
    for template in raw_templates():
        url = bust(template.format(repo=repo, branch=branch, path=MANIFEST))
        try:
            data = json.loads(fetch(url, timeout).decode("utf-8-sig"))
            if valid_manifest(data):
                key = version_key(data["version"])
                if key not in candidates:
                    candidates[key] = (data, url)
            else:
                errors.append(f"{url}: invalid manifest")
        except Exception as exc:  # noqa: BLE001 - report every mirror failure
            errors.append(f"{url}: {exc}")
    if not candidates:
        raise RuntimeError("; ".join(errors[:3]) or "no mirror returned the manifest")
    newest = max(candidates)
    return candidates[newest]


def download_one(repo: str, branch: str, path: str, entry: dict, timeout: float) -> tuple[str, bytes]:
    rel = safe_rel(path)
    last_error = ""
    for template in raw_templates():
        url = bust(template.format(repo=repo, branch=branch, path=rel.as_posix()))
        try:
            data = fetch(url, timeout)
            if len(data) != int(entry["size"]):
                last_error = f"size mismatch ({len(data)} != {entry['size']})"
                continue
            if hashlib.sha256(data).hexdigest() != entry["sha256"]:
                last_error = "sha256 mismatch (stale mirror or tampered file)"
                continue
            return rel.as_posix(), data
        except Exception as exc:  # noqa: BLE001
            last_error = str(exc)
    raise RuntimeError(f"{path}: {last_error}")


def fetch_files(repo: str, branch: str, manifest: dict, timeout: float) -> tuple[dict[str, bytes], list[dict]]:
    files: dict[str, bytes] = {}
    failed: list[dict] = []
    entries = manifest["files"]
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = {
            pool.submit(download_one, repo, branch, e["path"], e, timeout): e for e in entries
        }
        for future in as_completed(futures):
            entry = futures[future]
            try:
                name, data = future.result()
                files[name] = data
            except Exception as exc:  # noqa: BLE001
                failed.append({"entry": entry, "error": str(exc)})
    return files, failed


def fetch_archive(repo: str, branch: str, entries: list[dict], timeout: float) -> dict[str, bytes]:
    import io
    import zipfile

    last = "archive fallback failed"
    for template in ARCHIVE_TEMPLATES:
        url = bust(template.format(repo=repo, branch=branch))
        try:
            data = fetch(url, timeout * 2)
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                roots = {name.split("/", 1)[0] for name in archive.namelist() if "/" in name}
                prefix = next(iter(roots)) + "/"
                out: dict[str, bytes] = {}
                for entry in entries:
                    name = prefix + entry["path"]
                    try:
                        blob = archive.read(name)
                    except KeyError:
                        raise RuntimeError(f"archive missing {entry['path']}")
                    if hashlib.sha256(blob).hexdigest() != entry["sha256"]:
                        raise RuntimeError(f"archive hash mismatch {entry['path']}")
                    out[entry["path"]] = blob
                return out
        except Exception as exc:  # noqa: BLE001
            last = f"{url}: {exc}"
    raise RuntimeError(last)


def apply_update(root: Path, manifest: dict, files: dict[str, bytes]) -> None:
    root = root.resolve()
    old_manifest: dict = {}
    local_path = root / LOCAL_MANIFEST
    if local_path.exists():
        try:
            old_manifest = json.loads(local_path.read_text(encoding="utf-8"))
        except Exception:
            old_manifest = {}
    old_paths = set()
    for item in old_manifest.get("files", []):
        try:
            old_paths.add(safe_rel(item["path"]).as_posix())
        except Exception:
            pass
    new_paths = set(files)
    with tempfile.TemporaryDirectory(prefix=".c2v-update-", dir=root.parent) as temp:
        backup = Path(temp) / "backup"
        backup.mkdir(parents=True)
        touched = sorted((new_paths | old_paths) - {LOCAL_MANIFEST})
        existed: set[str] = set()
        for rel in touched:
            target = root / rel
            if target.is_file():
                dest = backup / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(target, dest)
                existed.add(rel)
        try:
            for rel in sorted(new_paths):
                if rel in (LOCAL_MANIFEST, MANIFEST):
                    continue
                target = root / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                tmp = target.with_name(target.name + ".c2v-tmp")
                tmp.write_bytes(files[rel])
                os.replace(tmp, target)
            for rel in sorted(old_paths - new_paths - {LOCAL_MANIFEST, MANIFEST}):
                target = root / rel
                if target.is_file():
                    target.unlink()
                    parent = target.parent
                    while parent != root and parent.is_dir() and not any(parent.iterdir()):
                        parent.rmdir()
                        parent = parent.parent
            (root / "VERSION").write_text(str(manifest["version"]) + "\n", encoding="utf-8")
            local_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        except Exception:
            for rel in existed:
                src = backup / rel
                target = root / rel
                try:
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(src, target)
                except Exception:
                    pass
            for rel in new_paths - existed:
                try:
                    (root / rel).unlink(missing_ok=True)
                except Exception:
                    pass
            raise


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="only report available versions")
    parser.add_argument("--apply", action="store_true", help="download and install newest version")
    parser.add_argument("--auto", action="store_true", help="check, then apply only if newer")
    parser.add_argument("--quiet", action="store_true", help="print only actionable result lines")
    parser.add_argument("--strict", action="store_true", help="non-zero exit when check fails")
    parser.add_argument("--force", action="store_true", help="reinstall the newest manifest even if equal")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1], help="skill root")
    parser.add_argument("--repo", default=DEFAULT_REPO)
    parser.add_argument("--branch", default=DEFAULT_BRANCH)
    parser.add_argument("--timeout", type=float, default=15.0)
    args = parser.parse_args()
    if os.environ.get("C2V_SKIP_UPDATE", "").lower() in ("1", "true", "yes") and not (args.apply or args.force):
        if not args.quiet:
            print("UPDATE_CHECK_SKIPPED C2V_SKIP_UPDATE")
        return 0
    root: Path = args.root.resolve()
    local = read_version(root)
    quiet = args.quiet
    try:
        manifest, source = fetch_manifest(args.repo, args.branch, args.timeout)
    except Exception as exc:  # noqa: BLE001
        if not quiet:
            print(f"UPDATE_CHECK_FAILED {exc}")
        return 1 if args.strict else 0
    latest = str(manifest["version"])
    newer = version_key(latest) > version_key(local)
    if not quiet:
        print(f"LOCAL {local}")
        print(f"LATEST {latest} ({source.split('/https://')[0] if '/https://' in source else source})")
    if args.check or (not args.apply and not args.auto):
        if newer:
            print(f"UPDATE_AVAILABLE {latest} (current {local})")
        else:
            print(f"UP_TO_DATE {local}")
        return 0
    if not newer and not args.force:
        if not quiet:
            print(f"UP_TO_DATE {local}")
        return 0
    try:
        files, failed = fetch_files(args.repo, args.branch, manifest, args.timeout)
        if failed:
            entries = [item["entry"] for item in failed]
            if not quiet:
                print(f"FALLBACK_ARCHIVE {len(entries)} file(s) failed via raw mirrors")
            files.update(fetch_archive(args.repo, args.branch, entries, args.timeout))
        apply_update(root, manifest, files)
    except Exception as exc:  # noqa: BLE001
        print(f"UPDATE_FAILED {exc}")
        return 1
    print(f"UPDATED {local} -> {latest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
