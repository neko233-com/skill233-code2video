"""Create a standalone, editable code2video project. Never merge over a prior project."""

import argparse, shutil, subprocess, sys
from pathlib import Path

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("project", type=Path)
p.add_argument(
    "--setup",
    action="store_true",
    help="install locked npm deps and Chromium headless shell",
)
a = p.parse_args()
dest = a.project.resolve()
if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):
    p.error(f"Choose an empty folder. Existing files left untouched: {dest}")
source = Path(__file__).resolve().parents[1] / "assets" / "project"
shutil.copytree(
    source,
    dest,
    dirs_exist_ok=True,
    ignore=shutil.ignore_patterns("node_modules", "__pycache__"),
)
(dest / "media").mkdir(exist_ok=True)
print("Created", dest, flush=True)
if a.setup:
    subprocess.run([sys.executable, "render.py", "setup"], cwd=dest, check=True)
