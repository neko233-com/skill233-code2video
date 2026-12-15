# 渲染工作流

## 初始化和复用

`scripts/create.py --title "标题"` 在 `output/标题/` 创建工程（也接受 `output/...` 路径；不允许散落根目录），并写入 README/PROMPT/plan；传 `--dimension`、`--style`、`--model`、`--size`、`--duration`、`--fps`、`--music` 会写入配置与提示词。传 `--setup` 立即安装，也可在项目中执行 `python render.py setup`。默认由 npm ci 读取锁文件，由 playwright-core 安装匹配的独立 Chromium headless shell。已有兼容浏览器可设置 C2V_BROWSER 为独立可执行文件路径。不要连接用户日常浏览会话。初次安装需要可用的包源和浏览器下载源或本地缓存。

FFmpeg 按 FFMPEG 环境变量、imageio-ffmpeg、PATH 的顺序查找。ffprobe 按 FFPROBE、PATH、项目 npm 包查找。Windows 缺 FFmpeg 时可用以下命令，后续将 python 换成该解释器。

```powershell
python -m venv .venv
./.venv/Scripts/python.exe -m pip install imageio-ffmpeg
./.venv/Scripts/python.exe render.py setup
```

生成的项目不依赖原技能路径。命令的相对素材、配置和输出路径均以 render.py 所在目录为基准。config.json 设定默认值，--config 选择另一份完整配置，命令行覆盖单项。输出已存在时另取文件名，确认重渲染自己的产物才传 --replace。

## 风格渲染

运行 `python render.py styles` 查询 ID。单场景用 `--style chrome`，多镜头用 `--sequence reel.json --duration 15`。标题、配色、速度、转场和七种配乐见 [风格与镜头](styles.md)。配置中若已设置 style 或 sequence，改用独立场景前先移除它。

## 格式与时间

| 参数 | 实际行为 |
|---|---|
| --size 1080x1920 | 画面像素宽高。也可用 1080x1080、1440x1080、2560x1080、3840x2160 或任意自定义宽高。每个比例重新布局。 |
| --fps 60 | 正整数、小数或分数。29.97 是精确十进制 29.97，需要 NTSC 时使用 30000/1001 或 60000/1001。 |
| --duration 6 | 以秒为单位，帧数取最接近的整数，恰好半帧向上。实际秒数是帧数除以 fps。在命令行可改用 --frames 180 锁定帧数。 |
| --frame 30 | 提取单帧 PNG，帧索引从 0 至 N−1。--alpha 请求透明背景，场景绘制函数需要自行跳过背景。 |
| --mode 2d、2.5d、3d、hybrid | 2d 平面绘制；2.5d 多层 Canvas2D 视差（模板 parallax.js）；3d 立体模型；hybrid 三维与二维合成。自定义模块要显式读取 mode 决定画法。 |
| --scene signal.js | 选择独立 ES 模块。可以在配置中加任意场景参数，create 收到配置对象。 |
| --quality draft、final、master | 草稿使用 JPEG 中间帧，成片和高质量版使用 PNG 中间帧。H.264 的 CRF 分别为 21、16、12。master 仍有损。需要无损或透明中间件时用 PNG 帧序列或另配编码器。 |
| --scale 1.5 | 内部空间超采样。从真实目标画布绘制并降采样。运行成本大致随倍率平方增长。 |
| --samples 4 --shutter 0.5 | 在每帧时间点前后半个快门区间取四个样本平均。默认每帧一次。需要硬切时防止取样跨切点，字幕可单独在合成后画。 |
| --seed 233 | 提供可重现的随机种子。自定义作者需使用该种子。 |
| --silent | 明确输出无音轨视频。 |

默认 MP4 是 H.264、BT.709 标记、方形像素，带音频时为 48 kHz 双声道 AAC。偶数宽高编码 yuv420p，奇数维度保留原尺寸用 yuv444p，注意目标端兼容性。无法整帧表达的时长需报告实际结果。高分、极端帧率和长片受 Canvas、WebGL 最大纹理、CPU/GPU、编码器以及播放器限制。不能无声降规。

## 多轨声音

在 config.json 中替换 audio 段。下面的示例依赖自行放入 media 的素材。时间为秒，gain 是线性振幅。先对齐，再调电平。

```json
{
  "audio": {
    "synth": true,
    "gain": 0.65,
    "duck": true,
    "tracks": [
      {"file":"media/voice.wav","role":"voice","at":0.24,"trim":0.06,"duration":2.4,"gain":0.9,"fadeIn":0.01,"fadeOut":0.06},
      {"file":"media/room.wav","role":"music","at":0,"gain":0.2},
      {"file":"media/hit.wav","role":"sfx","at":2.72,"gain":0.54}
    ]
  }
}
```

- synth 生成 score.mjs 的音乐和音效。改写旋律、节奏、包络及 cue 以匹配作品。只用文件时设为 false。内置合成器不生成自然人声。无对白来源时可用文字表演和声效，用户要求配音则采用可用且获授权的录音或语音服务。
- trim 是源音频起点，at 是进入成片的时刻，duration 指截取长度，默认取片长。需要淡出时指定有效时长。较短的文件不会自动循环。音乐、声音和音效分别合并，有语音时可自动压低音乐。总线有限幅。实际听感按对白清晰、层次和冲击点调整。
- 对热点事件统一维护一个时间表，在场景和配乐中共用，避免独立改帧引起偏移。适合手机收听的内容可以先试约 −14 至 −16 LUFS，听完再调，保留峰值余量。极短片的积分响度可能无有效读数。

## 质量与排障

- 每次视频完成前 ffprobe 核验流，FFmpeg 完整解码并比较相邻缩略帧、汇总暗帧与音频响度。每片产生 .qc.json 和 .sheet.jpg。对独立成片用 `python render.py verify path.mp4` 检查。自动统计不代替人工抽看。
- 先测最重镜头和最高规格。浏览器崩溃时先检查可用内存、临时目录与磁盘，减少同时运行的浏览器，降低额外采样、按镜头分段或分块离屏绘制。模板默认串行流式管道，渲染时间长不代表死锁。已有 Remotion 工程可先把并发降到 2 或 1，保留目标规格。
- 画布一片黑或有断层时检查 WebGL 上下文、近远裁切、透明预乘和资源加载。语言缺字时使用项目可分发字体并等待 document.fonts.ready。网页渲染器只代理工程目录内的本地文件，外部 URL 不会自动获取。
- 有确定的故障先复现和修复。无从满足指定规格时保留已验证产物，说明具体限制与失败参数。
