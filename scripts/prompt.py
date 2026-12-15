#!/usr/bin/env python3
"""Query style prompts and model-specific authoring hints for code2video.

Examples:
    python scripts/prompt.py --list
    python scripts/prompt.py --list --dimension 2.5d --family landscape
    python scripts/prompt.py --style rain-city --model gpt
    python scripts/prompt.py --style rain-city --model deepseek --json
    python scripts/prompt.py --style chrome --dimension 2.5d --model gpt
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "references" / "style-prompts.json"

MODEL_HINTS = {
    "gpt": {
        "label": "GPT / Codex",
        "style": "单文件、长链路、一次成型：可以先写 3 行分镜，再直接写 250-500 行的 scene.js；优先真实纵深、材质与多层特效，允许较强的一次性复杂度。",
        "workflow": "先读 SKILL.md、references/dimension.md 和 references/art.md；先渲 1-2 张关键帧核对构图和镜头，再渲整段；遇到错误先缩小画幅排查。",
        "guard": "仍然每帧从 t 重算（支持随机 seek），不依赖上一帧状态；不要只给演示片换标题。",
    },
    "deepseek": {
        "label": "DeepSeek",
        "style": "结构扁平、显式数学：把常量提到顶部并命名，每个图层/物体一个独立小函数，避免长闭包链与隐式状态；每帧运算控制在 O(像素 + 元素数) 级别，优先离屏 canvas 缓存静态背景。",
        "workflow": "先读 SKILL.md、references/dimension.md 和 references/art.md；写一版最小可运行场景，渲染关键帧；再按 3-5 个镜头小步加入动作，每步渲染 3 秒草稿验证；最后再渲染目标规格。",
        "guard": "不要依赖未验证的字体/外部资源；保存/恢复 canvas 状态成对出现；随机量使用确定性种子函数。",
    },
    "generic": {
        "label": "通用",
        "style": "按接口 docs 写清楚的 scene.js 即可：导出 create(o)，返回 ({t,p,i}) => void，每帧从 t 重算。",
        "workflow": "先渲关键帧，再渲 3 秒草稿，最后整段。",
        "guard": "每帧状态一致、随机可复现、无外部网络素材。",
    },
}


def load():
    return json.loads(DATA.read_text(encoding="utf-8"))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list", action="store_true", help="list styles")
    parser.add_argument("--style", help="style slug")
    parser.add_argument("--family", help="filter family")
    parser.add_argument("--dimension", choices=["2d", "2.5d", "3d"], help="override or filter dimension")
    parser.add_argument("--model", choices=["gpt", "deepseek", "generic"], default="generic")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    data = load()
    styles = data["styles"]
    if args.list:
        rows = []
        for slug, item in styles.items():
            if args.family and item["family"] != args.family:
                continue
            if args.dimension and item["dimension"] != args.dimension:
                continue
            dim = args.dimension or item["dimension"]
            rows.append(
                f"{slug:18} {item['family']:13} {dim:5} {item['music']:10} {item['series']} / {item['name']}"
            )
        print("\n".join(rows))
        return 0
    if not args.style:
        parser.error("use --style or --list")
    if args.style not in styles:
        print(f"Unknown style {args.style}", file=sys.stderr)
        return 1
    item = dict(styles[args.style])
    dimension = args.dimension or item["dimension"]
    model = MODEL_HINTS[args.model]
    prompt = (
        f"用 Code2Video 风格 {args.style}（{item['name']}，{item['family_cn']}，维度 {dimension}，"
        f"配乐 {item['music']}，色板 {', '.join(item['palette'])}）做一支原创短片。"
        f"创意：{item['brief']} 实现：{item['implementation']} 运动：{item['motion']} 避坑：{item['pitfall']}"
    )
    payload = {
        "style": args.style,
        "name": item["name"],
        "family": item["family"],
        "dimension": dimension,
        "music": item["music"],
        "palette": item["palette"],
        "brief": item["brief"],
        "implementation": item["implementation"],
        "motion": item["motion"],
        "pitfall": item["pitfall"],
        "model": args.model,
        "model_label": model["label"],
        "model_style": model["style"],
        "workflow": model["workflow"],
        "guard": model["guard"],
        "prompt": prompt,
    }
    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0
    print(f"STYLE {args.style} · {item['name']} | {item['series']} / {item['family_cn']}")
    print(f"DIMENSION {dimension} | MUSIC {item['music']} | PALETTE {', '.join(item['palette'])}")
    print("")
    print("[风格简报]", item["brief"])
    print("[实现要点]", item["implementation"])
    print("[运动规则]", item["motion"])
    print("[避坑]", item["pitfall"])
    print("")
    print(f"[{model['label']} 写法] {model['style']}")
    print(f"[{model['label']} 流程] {model['workflow']}")
    print(f"[必须遵守] {model['guard']}")
    print("")
    print("[一段式提示词]")
    print(prompt)
    return 0


if __name__ == "__main__":
    sys.exit(main())
