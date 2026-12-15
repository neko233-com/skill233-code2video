# 选风格、编排镜头与改写画面

先根据题材选一套主体造型和一套辅助图形。用配色、运动方向、共同轮廓连接镜头。用户提供了品牌或角色时，以其特征为准。需要叙事表演就写独立 JS 场景，避免用预设拼接代替故事。

| 系列 | ID | 导演提示 |
|---|---|---|
| 山水绘卷 | `mist-peaks` `jade-river` `moon-gate` `crane-dawn` | 留出云层间的负空间，远山缓移，近景枝叶加速。 |
| 海域光影 | `great-wave` `deep-blue` `coral` `iceberg` | 跟着浪峰推进，切到水下后收高频、拉长动作。 |
| 未来城市 | `rain-city` `sunset-grid` `tower-block` `mono-street` | 远景做低对比，沿楼群透视方向安排主体。 |
| 天体观测 | `saturn` `eclipse` `binary` `comet` | 以轨道、遮挡或高光运动交接两个主体。 |
| 花植插画 | `lotus` `ginkgo` `sakura` `fern` | 固定一枝为焦点，让散落花瓣给出空间纵深。 |
| 数学生成 | `aurora` `contour` `silk-flow` `lissajous` | 先压低线密度，在音乐重拍推向峰值。 |
| 海报印刷 | `bauhaus` `risograph` `memphis` `suprematism` | 尽量只留一组主形与一处强调色，保留纸张颗粒。 |
| 动态字体 | `swiss` `brutal` `editorial` `kinetic` | 主标题用两至六个汉字，逐字检查字形、边距、可读时长。 |
| 像素世界 | `pixel-forest` `arcade-run` `handheld` `voxel-town` | 动作对齐像素网格，保留硬边，关掉多重时间采样。 |
| 手工纹样 | `guilloche` `weave` `kaleido` `stained-glass` | 对齐纹样的旋转中心，转场沿几何对称轴展开。 |
| 科幻仪表 | `radar` `blueprint` `hud` `oscilloscope` | 用扫描角度或脉冲触发事件，避免伪造真实测量数据。 |
| 空间建筑 | `arcade-arch` `stairs` `desert` `tunnel` | 保留消失点和光源，利用前景拱门、柱体遮幅。 |
| 光学实验 | `prism` `bokeh` `vinyl` `halftone` | 控制高光面积，检查手机压缩后渐变带状伪影。 |
| 三维雕塑 | `porcelain` `chrome` `crystal` `candy` | 材质展示优先调整环境光反射、相机和高光轮廓。 |
| 三维机械 | `orrery` `helix` `wave-cubes` `gyroscope` | 让自转、公转与次级零件保持可辨的速差。 |
| 三维实验 | `torus-pulse` `paper-fan` `atom` `monolith` | 让轮廓先读清，再露出背面、空隙与遮挡关系。 |

## 单个风格

```powershell
python render.py styles
python ../scripts/prompt.py --style rain-city --model deepseek   # 风格简报 + 实现要点 + 模型提示词
python render.py key.png --frame 36 --size 540x960 --style moon-gate --title "归山" --subtitle "山色入夜"
python render.py intro.mp4 --style contour --palette "0b132b,1c2541,3a506b,5bc0be,e3fff7" --speed 1.3 --music drift --duration 5
```

- `--palette` 从背景到点缀给出五个 RGB 色值，带或不带 # 均可。个别场景有固定的光影颜色，改色后重查对比度。`--speed` 只乘画面运动时间，不改变镜头切点、片长或音高。
- `--title`、`--subtitle` 为单行。动态字体系列将文字融入构图，其他场景在画面下部叠字。长文案手工分镜。字体取自渲染机，非拉丁文字请确认字库覆盖。需要精确排版时在自定义场景通过 FontFace 加载本地授权字体。
- 所有风格自带背景。透明 PNG 走自定义场景或默认锦鲤。`--mode` 控制锦鲤示例，风格的维度由具体场景决定。
- `--music` 可选 tide 海潮与弦音、ambient 空间铺底、drift 慢拍、pluck 拨弦、pulse 四拍、arcade 电子琶音、breakbeat 切分鼓。开启 audio.synth 后生效。主题旋律与动作重音可在 score.mjs 改写。

## 时间线

项目内建 `reel.json` 是 15 秒演示。另存以下内容为 `shots.json` 后执行 `python render.py film.mp4 --sequence shots.json --duration 8 --music ambient`。

```json
[
  {"at":0,"style":"mist-peaks","speed":0.8},
  {"at":2.4,"style":"moon-gate","transition":"iris","blend":0.55},
  {"at":5.6,"style":"crane-dawn","transition":"fade","blend":0.4,"title":"云归处","subtitle":"向光而行"}
]
```

`at` 为绝对秒数，从零严格递增。末镜一直拍到指定片长。第一镜硬切。后续可取 `cut`、`fade`、`wipe`、`iris`。过渡从新镜头的起点开始，旧镜头继续运动，`blend` 默认 0.35 秒，不能超过当前镜头。每镜可用独立的 title、subtitle、palette、speed。整片共享一条配乐，默认来自首镜。换音乐用多轨配置。`--style`、`--sequence` 与显式 `--scene` 分开使用。

## 扩展画面

`styles/catalog.json` 保存名字、家族、变体、五色和默认配乐。`styles/index.js` 统一短边为 1000 设计单位，构图使用实际 W、H。`worlds.js` 绘制风景，`design.js` 生成平面图形，`spatial.js` 创建 Three.js 几何、灯光和材质。新增变体要改对应绘制分支，验证不同时间和比例，别只改目录里的数字。自定义场景可直接合成以下背景。

```js
import {create as createStyle} from './styles/index.js'
export async function create(o) {
  const catalog = await (await fetch('./styles/catalog.json')).json()
  const background = await createStyle({...o, preset: catalog['rain-city'], speed: 0.72})
  return frame => {
    background(frame)
    // 在这里按同一时间绘制原创主体、前景、光效和字幕。
  }
}
```
