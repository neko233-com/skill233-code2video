# Changelog

## 2.0.1 — 2026-12-15

- 修复 `capture.mjs`（模板 `assets/project/capture.mjs`）：当 `node_modules` 是指向工程外的 Junction/符号链接时，仅对 `/node_modules/` 请求追加真实路径基址校验，其余路径仍限制在工程根内；解决 `npm install` + Junction 场景下 Three.js 场景加载时报 `Failed to fetch dynamically imported module` 的问题。

## 2.0.0 — 2026-12-15

- 工程化输出：`scripts/create.py --title` 强制 `output/<标题>/`，自动生成 README / PROMPT / plan，支持 `--style`、`--dimension`、`--model`、`--size`、`--duration`、`--fps`、`--music`。
- 模型分流：新增 `references/model-routing.md`，`scripts/prompt.py --model gpt|deepseek|generic` 给出不同施工方式与提示词。
- 2D → 2.5D → 3D：`render.py` 新增 `2.5d` 模式；模板新增 `parallax.js` 多层视差与演示；`scene.js` 支持 `--mode 2.5d`；目录新增 `dimension` 元数据（28 × 2D、24 × 2.5D、12 × 3D）。
- 风格提示词：`scripts/make_prompts.py` 为 64 套风格生成 `references/style-prompts.json` 与 `references/style-prompts.md`。
- GitHub 镜像自更新：`scripts/update.py`（多镜像 raw + sha256 校验 + zip 回退 + 原子替换/回滚，状态写入 `.skill-manifest.json`），`scripts/make_manifest.py` 生成 `file-manifest.json`，`VERSION` = 2.0.0。
- SKILL.md 重写：首次对话自更新检查、输出目录硬规则、模型分流、维度选择、提示词查询与维护发布流程。
