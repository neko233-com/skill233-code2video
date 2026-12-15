# skill233-code2video

**用代码画出第一帧，再让它动起来。** 一个可安装到 Codex 的视频创作技能，也是一套可独立运行的本地渲染工程。

**64 animated scenes · 16 visual families · 7 synthesized scores · 2D / 2.5D / 3D · GPT & DeepSeek routing**

> **v2.0**：每个视频工程化产出到 `output/<标题>/`（`create.py --title` 强制）；`prompt.py` 提供 64 风格提示词并按 GPT/DeepSeek 分流；`render.py --mode 2.5d` 支持多层视差；首次对话可用 `scripts/update.py` 经 GitHub 镜像自更新（见 SKILL.md 与 CHANGELOG.md）。

<p align="center"><img src="docs/reel.gif" width="640" alt="十镜实渲预览，浪潮、落樱、雨城、星环、金属、波动方阵与动态排版"></p>

Write scenes in JavaScript, render individual frames or full films locally, and inspect the encoded result. The preview above comes from [a 15-second timeline](assets/project/reel.json). No hosted video generation API or API key is needed.

[风格图鉴](#风格图鉴) · [模型分流](references/model-routing.md) · [维度指南](references/dimension.md) · [风格提示词](references/style-prompts.md) · [镜头与转场](references/styles.md) · [自绘与建模](references/art.md) · [音轨与输出](references/render.md) · [分镜与审片](references/direction.md)

## 第一支片

准备 Python 3.10+、Node.js 20+ 和 npm。以下命令在新目录运行。建议使用 Python 虚拟环境。已有支持 libx264 的新版 FFmpeg 可跳过 pip 安装。首次 setup 需要能下载依赖和 Chromium，之后可在本地渲染。

```sh
git clone https://github.com/neko233-com/skill233-code2video.git
cd skill233-code2video
python -m pip install imageio-ffmpeg
python scripts/prompt.py --style great-wave --model gpt   # 查询风格提示词
python scripts/create.py --title "潮生" --style great-wave --dimension 2.5d --model gpt --setup
cd output/潮生
python render.py cover.png --style great-wave --size 540x960 --frame 30 --title "潮生"
python render.py reel.mp4 --sequence reel.json --duration 15 --size 1280x720 --fps 30 --music pulse
```

检查 `reel.mp4`、`reel.sheet.jpg` 和 `reel.qc.json`。成片使用 H.264 和 48 kHz 双声道 AAC。检查报告包含尺寸、帧率、实际帧数、音频响度、近黑帧和重复缩略帧统计。输出默认防覆盖。独立工程可移走，依赖通过锁文件恢复。

### 作为 Codex 技能

将仓库克隆到技能目录。如果已有同名目录，先核对本地修改。以下命令在 PowerShell 或 Bash 中运行。

```sh
git clone https://github.com/neko233-com/skill233-code2video.git "$HOME/.codex/skills/skill233-code2video"
```

在新会话中调用，举例来说

> $skill233-code2video 做一支 12 秒、1080×1920、30 fps 的东方奇幻短片。木刻巨浪里钻出一尾自绘白鲤，鱼尾甩出的水珠变成月门。最后两秒落「潮生」。用弦音衔接破水声，交付 MP4、封面和可编辑工程。

技能由当前会话模型编写镜头和资产代码，不会切换模型。也可以完全通过 CLI 使用。运行前请审阅来自他人的 JS、Python 脚本与工程依赖。

## 风格图鉴

下面每个标签都可直接传给 `--style`。横竖画面分别渲染。查看 [完整风格表和创作建议](references/styles.md)。

### 01　山水绘卷 · 海域光影 · 未来城市 · 天体观测
![实渲横版风景和宇宙](docs/styles-1.jpg)

### 02　花植插画 · 数学生成 · 海报印刷 · 动态字体
![实渲花植与平面设计](docs/styles-2.jpg)

### 03　像素世界 · 手工纹样 · 科幻仪表 · 空间建筑
![实渲街机与建筑](docs/styles-3.jpg)

### 04　光学实验 · 三维雕塑 · 三维机械 · 三维实验
![实渲棱镜、陶瓷、金属与机械](docs/styles-4.jpg)

### 05　竖屏选集
![同一批场景重新布局到竖屏](docs/styles-vertical.jpg)

## 从预设走向原创

```sh
python render.py styles
python render.py motion.mp4 --style kinetic --title "SHIFT" --subtitle "IN MOTION" --music breakbeat --size 1080x1920 --duration 4 --fps 60
python render.py line.mp4 --style contour --palette "10172a,254455,338d93,ff9660,ffe4bc" --speed 1.5 --fps 30000/1001 --frames 90
python render.py koi.png --mode 3d --alpha --size 1024x1024 --frame 20
python render.py signal.mp4 --scene signal.js --samples 3 --shutter 0.5
python render.py verify reel.mp4
```

| 想调整的部分 | 从这里开始 |
|---|---|
| 镜头节奏 | [reel.json](assets/project/reel.json) 里的起始秒数、速度、标题、转场。支持硬切、交叉淡化、斜向擦除、圆形揭幕。 |
| 原创美术 | [scene.js](assets/project/scene.js) 和 [koi.js](assets/project/koi.js) 展示手绘曲线、网格建模、游动和水面合成。 |
| 特效 | [fx.js](assets/project/fx.js) 提供拖尾、弹道粒子、柔光、笔刷揭示、衰减震动与确定性噪声。 |
| 声音 | [score.mjs](assets/project/score.mjs) 合成音乐。另可按秒裁切、混入旁白与音效、对白压低音乐。自然人声需自行提供。 |
| 输出 | [config.json](assets/project/config.json) 设置画幅、帧率、采样、随机种子和音轨。分辨率、帧率受内存、WebGL、编码器和目标播放器限制。 |

## 本地验收

从仓库根目录执行以下命令。请使用未修改的测试工程。`--write` 会更新五张图鉴，省略即可只做测试。

```sh
python -m pip install "Pillow>=10.1" imageio-ffmpeg
python scripts/create.py output/_test --setup
python tests/smoke.py output/_test
python tests/gallery.py output/_test --write
```

测试覆盖 64 套风格在两个画幅各三个时间点的绘制、非空与运动检查，以及七种配乐、分数帧率、透明 PNG、转场、多重采样、错误参数与防覆盖。字体、GPU 和系统差异可能影响像素。实际交付前仍需检查主体动作、字幕和混音。
