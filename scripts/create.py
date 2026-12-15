"""Create a standalone code2video project under output/<title>/. Never merge over a prior project."""

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MUSIC = ("tide", "ambient", "pulse", "drift", "pluck", "arcade", "breakbeat")


def safe_name(title: str) -> str:
    name = re.sub(r'[\\/:*?"<>|\r\n]+', "_", title).strip().strip(".")
    if not name or name in (".", ".."):
        raise SystemExit("Invalid title for a folder name")
    return name


def write_readme(dest: Path, title: str, style: str | None, dimension: str, model: str) -> None:
    text = f"""# {title}

- 风格：{style or '自定义'}
- 维度：{dimension}
- 模型：{model}
- 工程目录：`output/{dest.name}/`

## 文件

- `config.json`：画幅、帧率、时长、模式、配乐
- `scene.js`：原创画面（可再拆分模块，如 `layers.js` / `koi.js`）
- `score.mjs`：本地合成配乐与音效（模板按 `config.music` 选曲，可改）
- `PROMPT.md`：本片创意简报与模型提示词
- `plan.md`：分镜与声画落点
- `media/`：授权素材 / 生成贴图

## 命令（在本目录执行）

```powershell
python render.py video.mp4 --quality final
python render.py cover.png --frame 24 --silent
python render.py verify video.mp4
```

交付件保持在 `output/{dest.name}/`：`video.mp4`、`cover.png`、`video.sheet.jpg`、`video.qc.json`、`README.md`、`PROMPT.md`、`plan.md`。
"""
    (dest / "README.md").write_text(text, encoding="utf-8")


def write_plan(dest: Path, title: str) -> None:
    (dest / "plan.md").write_text(
        f"""# {title} · 分镜计划

| 时间 | 画面 / 主体动作 | 镜头 | 声画落点 |
| --- | --- | --- | --- |
| 0.0- |  |  |  |

## 风格与约束

- 原创母题、原创动作编舞；不复用其他视频的角色、版式和节奏。
- 每帧只依赖 t / p，支持随机 seek。
- 先关键帧，再草稿，再目标规格。
""",
        encoding="utf-8",
    )


def write_prompt(dest: Path, title: str, args) -> None:
    lines = [f"# {title} · 创作提示词", ""]
    if args.style:
        cmd = [
            sys.executable,
            str(ROOT / "scripts" / "prompt.py"),
            "--style",
            args.style,
            "--model",
            args.model,
        ]
        if args.dimension:
            cmd += ["--dimension", args.dimension]
        result = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if result.returncode == 0:
            lines.append("```text")
            lines.append(result.stdout.strip())
            lines.append("```")
        else:
            lines.append(f"风格查询失败：{result.stderr.strip()}")
    else:
        lines += [
            "- 先定母题、观众、画幅、时长与交付件。",
            "- 自绘角色/场景/材质，写清镜头运动、光影、声音落点。",
            "- 先渲关键帧检查构图，再渲染草稿与成片。",
        ]
    (dest / "PROMPT.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("project", nargs="?", type=Path, help="project folder under output/<title>")
parser.add_argument("--title", help="video title; project becomes output/<title>/")
parser.add_argument("--output-root", default="output", help="output root relative to cwd (default: output)")
parser.add_argument("--style", help="style slug from scripts/prompt.py --list")
parser.add_argument("--dimension", choices=["2d", "2.5d", "3d"], help="render mode / dimensionality")
parser.add_argument("--model", choices=["gpt", "deepseek", "generic"], default="generic")
parser.add_argument("--size", help="e.g. 1920x1080 or 1080x1920")
parser.add_argument("--duration", help="seconds")
parser.add_argument("--fps", help="frame rate, integer or rational")
parser.add_argument("--music", choices=MUSIC)
parser.add_argument(
    "--setup",
    action="store_true",
    help="install locked npm deps and Chromium headless shell",
)
args = parser.parse_args()

cwd = Path.cwd().resolve()
if args.title and args.project:
    parser.error("use --title or a project path, not both")
if args.title:
    dest = (cwd / args.output_root / safe_name(args.title)).resolve()
elif args.project:
    dest = args.project.resolve()
    output_root = (cwd / args.output_root).resolve()
    try:
        dest.relative_to(output_root)
    except ValueError:
        parser.error(f"Videos must live under {output_root}/<title>/; use --title or pass an output/... path")
else:
    parser.error("provide --title or a project path")

if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):
    parser.error(f"Choose an empty folder. Existing files left untouched: {dest}")

source = ROOT / "assets" / "project"
shutil.copytree(
    source,
    dest,
    dirs_exist_ok=True,
    ignore=shutil.ignore_patterns("node_modules", "__pycache__"),
)
(dest / "media").mkdir(exist_ok=True)

config_path = dest / "config.json"
cfg = json.loads(config_path.read_text(encoding="utf-8-sig"))
if args.title:
    cfg["title"] = args.title
if args.dimension:
    cfg["mode"] = args.dimension
if args.size:
    cfg["size"] = args.size
if args.duration:
    cfg["duration"] = args.duration
if args.fps:
    cfg["fps"] = args.fps
if args.music:
    cfg["music"] = args.music
config_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

title = args.title or dest.name
write_readme(dest, title, args.style, cfg.get("mode", "hybrid"), args.model)
write_plan(dest, title)
write_prompt(dest, title, args)
print("Created", dest, flush=True)
if args.setup:
    subprocess.run([sys.executable, "render.py", "setup"], cwd=dest, check=True)
