# 2D → 2.5D → 3D 维度指南

`render.py --mode` 与 `config.json` 的 `mode` 支持 `2d` / `2.5d` / `3d` / `hybrid`。

| 模式 | 本质 | 渲染链 | 适用风格族 |
| --- | --- | --- | --- |
| `2d` | 平面 Canvas2D 图形、字体、像素、纹理 | Canvas2D → FFmpeg | fields, print, type, pixels, loom, instrument, light |
| `2.5d` | 多层 Canvas2D 平面 + 虚拟相机视差（平移、缩放、轻微旋转），可叠雾/景深模糊/暗角 | Canvas2D → FFmpeg，无需 WebGL | landscape, tide, metro, cosmos, botanic, architecture |
| `3d` | Three.js 真实几何、透视相机、PBR 材质与三点布光 | Three.js 离屏 canvas → 2D 合成 | matter, kinetics, sculpt |
| `hybrid` | Three.js 3D + 2D bloom/特效叠加 | 同上，`scene.js` 里做 2D 后期 | 3D 主体需要 2D 光效时 |

## 2.5D 做法

1. 用 `parallax.js` 的 `parallax(c, { t, w, h, layers, camera })`：每层 `{ depth, draw, alpha?, filter?, blend? }`，`draw(k, t, w, h)` 只画本层；`camera` 可以是 `{x,y,zoom,roll}` 或 `t => ({...})`。
2. 层数与深度：背景 0.15-0.3（天空/远山/星空），中景 0.4-0.7，主体 0.8-1.1，前景装饰 0.9-1.4（可加 `filter: 'blur(2px)'` 做景深）。
3. 每一层都按全画面绘制，**预留画幅 10%-20% 出血**，相机平移不超过出血，避免穿帮。
4. 需要真实空间感时：近层高对比/高饱和，远层低对比/偏冷，叠加雾渐变、暗角与体积光；滚动时层间位移不同即可产生纵深。
5. 默认模板：`--mode 2.5d` 会走 `scene.js` 里的 `parallaxDemo`（`parallax.js`）。新工程替换为自己的层。

## 2D 做法

- 平涂/字体/像素/数学生成/纹样/仪器/光学；镜头靠 translate/scale/rotate、遮罩与硬切完成。
- 像素风必须先在低分辨率离屏画布（如 320x180）绘制，关闭平滑再整数倍放大。
- 字体用系统安全字体（中文：思源黑体/宋体/微软雅黑；英文：Arial/Helvetica/Georgia），不要依赖未打包的自定义字体。

## 3D 做法

- 参考 `koi.js`：`import * as T from 'three';` 创建 `WebGLRenderer({ canvas: surface, alpha: true, preserveDrawingBuffer: true })`，`setSize(w, h, false)`，再用 `PerspectiveCamera`、`Scene`、`MeshStandardMaterial`、`DirectionalLight/HemisphereLight` 布光。
- 每帧在返回的 `callback({t,p})` 里更新旋转/位置并 `renderer.render(scene, camera)`，再把 `surface` 画到 2D 上下文。
- 性能：几何只建一次，每帧只改变换/属性；实例数量控制在几百以内；相机用 `lookAt` 稳定构图。
- `hybrid` 再在 2D 上下文叠 `bloom`/粒子/字幕。

## 维度选择建议

- 做品牌图鉴/纹样/字体/像素/数据艺术 → 2D。
- 做山水/海/城市/太空/建筑/植物这类有空间纵深的场景 → 2.5D（性价比最高，稳定、可复用现成分层思路）。
- 做材质雕塑、机械、抽象形体 → 3D。
- 同一支片可以跨维度：如 2.5D 背景 + 3D 主体（用离屏 canvas 把 3D 渲染结果贴进 2D 合成层），但必须在 `mode` 里写清并以实际渲染为准。
