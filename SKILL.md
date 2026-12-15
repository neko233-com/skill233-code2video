---
name: skill233-code2video
description: 用代码直接创作和渲染视频（Code2Video）：按模型分流（GPT/Codex、DeepSeek）与维度（2D/2.5D/3D）编写原创 Canvas/Three.js 场景，使用 16 系列 64 套动态风格及对应提示词，自绘素材、建模、编排多镜头时间线、转场、特效与配乐，按指定分辨率和整数或分数 FPS 输出 MP4/透明 PNG/可重渲染工程并验片；每个视频工程化产出到 output/{标题}/；首次对话可经 GitHub 镜像检查并自更新技能。单纯写脚本、看视频或剪辑已有录像时无需使用。
---

# Code2Video 233

由当前模型担任导演、画师和程序作者，在用户作品目录写绘图、建模、动画、声音代码，完成本地成片与可编辑源码。技能不切换宿主模型，不需要视频生成 API。区分实际运行的工具和模型配置。

## 首次对话：检查并自更新技能

本条仅在新会话第一次使用本技能时执行一次，用户要求更新时也执行。更新走 GitHub raw 镜像（ghproxy.net / gh-proxy.com / jsDelivr / raw.gitmirror.com / 直连）并用 sha256 校验，失败自动换镜像与 zip 回退；不碰用户工作区，也不修改 `.git` 或未追踪文件。

```powershell
python "$SKILL/scripts/update.py" --check --quiet   # 输出 UP_TO_DATE <版本> 或 UPDATE_AVAILABLE <版本>
python "$SKILL/scripts/update.py" --apply --quiet   # 有新版则下载覆盖并输出 UPDATED old -> new
```

- `UPDATE_AVAILABLE` 时立即 `--apply --quiet`，成功后重新读取本文件，按新版说明继续。
- `UPDATE_CHECK_FAILED` / `UPDATE_FAILED` 时不要阻塞创作：忽略并继续，不要猜测镜像内容。
- 环境变量：`C2V_SKIP_UPDATE=1` 跳过检查；`C2V_SKILL_MIRROR=<url前缀或含{path}模板>` 自定义镜像优先。
- 只检查或只更新时用 `--check` / `--apply`，需要一次完成用 `--auto --quiet`。版本记录在 `VERSION` 与本地 `.skill-manifest.json`。

## 输出目录规范（硬规则）

每个视频一个独立目录，一律放在用户工作区的 `output/{视频标题}/`，禁止散落到根目录：

```powershell
python "$SKILL/scripts/create.py" --title "月下归鲤" --style moon-gate --dimension 2.5d --model gpt --setup
# 创建 output/月下归鲤/ ：config.json scene.js score.mjs fx.js parallax.js media/ README.md PROMPT.md plan.md
```

- 同一需求做多个视频 = 多个 `output/{标题}/` 目录，各自完整可重渲染、可单独交付。
- 非视频的临时探索（关键帧、草稿）放对应项目内 `previews/` 或工作区 `.work/`，不要污染根目录。
- 已存在的工程直接进入，不覆盖用户文件；`create.py` 拒绝非空目录与非 `output/` 路径。
- 每支视频的交付件留在自己的目录：`video.mp4`、`cover.png`、`video.sheet.jpg`、`video.qc.json`、`README.md`、`PROMPT.md`、`plan.md`。

## 模型分流与维度

- 先读 [模型分流](references/model-routing.md)：GPT/Codex 可一次写大场景、直接上 2.5D/3D 与多层特效；DeepSeek 结构扁平、显式数学、小步迭代、静态背景离屏缓存。两者共享 `scene.js` 契约（导出 `create(o)`，返回 `({t,p,i}) => void`）。
- 再按 [维度指南](references/dimension.md) 选 `2d`（平面 Canvas2D 图形/字体/像素/数学生成）、`2.5d`（多层 Canvas2D 视差 + 虚拟相机，模板见 `parallax.js`）、`3d` / `hybrid`（Three.js 真几何与灯光，参考 `koi.js`）。
- 用 `python scripts/prompt.py --style <ID> --model <gpt|deepseek|generic>` 取该风格的创意简报、实现要点、运动规则与避坑；`--list [--dimension 2.5d] [--family landscape]` 查 64 个风格 ID。完整手册见 [风格提示词](references/style-prompts.md) 与 `references/style-prompts.json`。
- 风格族默认维度：2D = fields, print, type, pixels, loom, instrument, light；2.5D = landscape, tide, metro, cosmos, botanic, architecture；3D = matter, kinetics, sculpt。可覆盖，但需保证 `mode` 与场景实现一致。

## 从创意到画面

1. 确定场景、受众、时长、画幅、帧率、语言、风格、维度、交付件。用户已定参数优先。未指定时横版从 1920×1080、30 fps 起步，竖屏从 1080×1920、30 fps 起步。
2. 先用几行定下每个镜头的时间、观众注意点、动作因果、声音落点与切出方式，写进 `plan.md`。投放、多题材、节奏与分镜见 [创作与审片](references/direction.md)。
3. 盘点授权素材与缺口。角色按既有轮廓、比例、色板、光向、笔触表演；缺背景、道具、纹理、角色、模型、特效、音乐就用代码补齐。真实商标、指定人物原声或准确产品外观无来源时说明缺口，不虚构。详见 [自绘、自建模与特效](references/art.md)。
4. 样片锦鲤与 SIGNAL 只展示技术。新委托按主题重写镜头、美术、声音与节奏；多个视频必须在母题、维度、色板、配乐、剪辑节奏上明显不同，不要给演示片换标题交差。
5. 可按 [风格目录与时间线](references/styles.md) 选背景/整片风格或 `reel.json` 多镜头；需要精确表演、定制镜头调度或原创世界时直接写 `scene.js`（可拆分 `layers.js` 等模块）。

## 本地执行

以下命令中 SKILL 是本文件所在目录。建项前解析作品目录为可写路径。

```powershell
python "$SKILL/scripts/create.py" --title "标题" --dimension 2.5d --setup
Set-Location "./output/标题"
python render.py --help
```

依赖 Python 3.10+、Node.js 20+、npm、FFmpeg。初始化在项目安装锁定 Node 依赖并准备独立无头 Chromium。没有 FFmpeg 时优先在项目虚拟环境安装 `imageio-ffmpeg`。详见 [渲染、音轨与故障恢复](references/render.md)。

- 编辑 `config.json`：size、fps、duration、mode、seed、music、audio 等。编辑 `scene.js` 或新建独立场景模块；运行时按 w×h 渲染，输出宽高由内部采样倍率缩放。用 `t` 秒与 `p` 归一化时间驱动，每帧从 t 重算（支持随机 seek）。
- 独立图像/贴图/透明角色可先写 js 模块输出 PNG 到 `media/`；立体旋转、透视、遮挡用真实几何。音频合成编辑 `score.mjs`（模板按 `config.music` 选曲：tide/ambient/pulse/drift/pluck/arcade/breakbeat），可混入已有旁白、音乐、环境声、音效。
- 先渲关键帧与片段的低成本版本，检查前后景、构图、字幕、节奏、穿插、声画同步、响度；修正后再按目标规格输出。帧号从零开始：

```powershell
python render.py look.png --style great-wave --frame 24 --size 540x960
python render.py parallax.png --mode 2.5d --frame 18 --size 960x540
python render.py video.mp4 --mode 2d --quality draft --duration 4
python render.py video.mp4 --mode 2.5d --quality final
python render.py video.mp4 --mode 3d --size 1080x1080 --fps 30 --quality final
python render.py cover.png --frame 24 --silent
python render.py verify video.mp4
```

## 交付与验收

核对实际宽高、帧数、帧率、时长、音轨；查看 `video.sheet.jpg` 和关键 PNG，听对白与冲击点。黑帧、静止帧、响度是排查提示，要结合镜头目的判断。修复不达需求的部分后再交付。输出 MP4、要求素材与可重渲染工程，给出本地链接并注明验证边界（投放成效、平台挂载、真机兼容需实测）。分享工程只纳入所需源码、锁文件、配置、字体与可分发素材，排除 node_modules、缓存与凭据。

## 维护与发布（修改技能后）

```powershell
python scripts/make_prompts.py   # 改了 catalog 或风格模板后重新生成 style-prompts
python scripts/make_manifest.py  # 写入 file-manifest.json（版本 + 每文件 sha256）
# 更新 VERSION（语义化版本）→ git commit → git push
python scripts/update.py --check --quiet
```

每次发布前先更新 `VERSION` 与 `CHANGELOG.md`，再生成 manifest 并推送；自更新依赖 `file-manifest.json`、`VERSION` 与原始文件在 GitHub 上可访问。`scripts/prompt.py`、`scripts/make_prompts.py`、`tests/smoke.py` 用来验证 64 风格与检索可用。
