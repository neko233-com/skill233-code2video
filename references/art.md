# 在缺少素材时直接创作

## 可复用的编程接口

新建如 shots.js 的 ES 模块。页面以工程目录为根，只访问本地资源。用 `python render.py clip.mp4 --scene shots.js`。下面的最小场景展示静态绘图、运动和声音事件如何对齐。成片应按创意扩展。

```js
import {cue, burst, trail} from './fx.js'
export async function create({ctx:c,w,h,seed,canvas,alpha,mode}) {
  const unit=Math.min(w,h)
  const point=t=>[w*(.2+.6*cue(t,0,1.5).smooth),h*.5-unit*.2*Math.sin(Math.PI*Math.min(t/1.5,1))]
  return ({t,p,i})=>{
    if(!alpha){c.fillStyle='#101525';c.fillRect(0,0,w,h)}
    trail(c,t,point,{width:unit*.02})
    const [x,y]=point(t)
    c.beginPath();c.arc(x,y,.05*unit,0,2*Math.PI);c.fillStyle='#ffc65c';c.fill()
    burst(c,t-1.5,x,y,{speed:unit*.45,gravity:unit*.8,seed})
  }
}
```

- create 在每个渲染进程调用一次，创建静态纹理、模型、字体、声音事件数据和缓存。canvas(w,h) 创建离屏画布。width/height 是最终像素，w/h 是实际绘制像素。ctx 在每次绘制前重置。绘制函数可异步，需等资源和渲染完成。
- i 为输出帧索引，t 为含快门偏移的秒，p=t/seconds，dt 为一帧的秒数，subsample 为采样序号。片尾没有 p=1 的额外帧。动画用时间函数求值，避免调用次数决定位置。物理动画先固定步长求解并缓存，再按 t 插值。骨骼运动也要能从任意帧重建。
- fx.js 提供 cue 时间段、noise 确定性随机、shake 衰减震动、burst 弹道飞溅、trail 时域拖尾、bloom 亮层柔光、inkClip 笔刷揭示。参照 signal.js。用 save/restore 隔离裁切、滤镜和混合方式。使用透明目标时避免整屏发光底色。
- 当前帧可直接保存为独立 PNG。若需复用自绘道具，写 props.js，单独返回对象透明底。运行 `python render.py media/prop.png --scene props.js --size 1024x1024 --frame 0 --alpha`。其他镜头以 `const img=new Image(); img.src='./media/prop.png'; await img.decode()` 读取。在 WebGL 中也能直接把离屏画布当作纹理。

## 创作取舍

**2D**　按形体拆成前后肢、关节、面部、毛发、衣料、投影层。路径描述外形和转折，笔触、排线、色块和高光跟随曲面。复杂物体分层用局部坐标和父子矩阵，末端约束到手、工具或足底。已有 Spine 时优先匹配导出版本，复用项目授权的骨架、图集和动画；按骨骼世界坐标绑定接点。不要把含项目资产的工程写进通用技能。

**3D**　使用 Three.js 的真实网格、材质和相机。koi.js 演示参数曲面、顶点颜色、游动相位与实时法线。按需要用曲线放样、LatheGeometry、TubeGeometry、BufferGeometry、InstancedMesh、CanvasTexture 等建模。先验证剪影，再修正拓扑、法线、厚度、材质粗糙度和接触阴影。相机视角与画幅匹配，视差、遮挡和投影来自同一场景。角色动作按身体结构考虑惯性、重量、关节限制和道具碰撞，避免整张图平移变形代替表演。

**2.5D**　用多层 Canvas2D 平面（天空/远山/中景/主体/前景）配合虚拟相机平移、缩放与轻微旋转做出纵深。模板 `parallax.js` 提供 `parallax(c, {t,w,h,layers,camera})`：每层带 `depth`，可叠雾、景深模糊、暗角与光斑。每层预留 10%-20% 出血，镜头位移不超过出血；远层低对比偏冷，近层高对比高饱和。`--mode 2.5d` 会启用 parallaxDemo，新工程替换为自己的层即可。

```js
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
// 在 create 内执行，模型及贴图放入项目 media。
const {scene:model,animations}=await new GLTFLoader().loadAsync('./media/model.glb')
const mixer=new THREE.AnimationMixer(model)
if(animations.length) mixer.clipAction(animations[0]).play()
// 在每帧调用 mixer.setTime(t)，设置机位后 render，最后 ctx.drawImage。
```

模型使用压缩扩展时在本地提供所需解码器。镜面产品使用环境光照与反射卡，留一条勾边分离背景。写实重场景可选已有 Blender/Cycles 管线，按相同帧序和采样逻辑渲染，再合成。模板本身采用 WebGL，并未内置 Blender。

**声音与动作**　预备动作、出力、碰撞、余振分别有时间点。先让角色本体、视线和受力点清楚，再叠粒子、发光或镜头震动。速度线跟运动方向，飞溅跟接触法线。只让高亮独立层泛光。环境、远近、冲击与旋律分开设计，空拍和静默也可构成节奏。

**变画幅**　先定焦点和观看距离。短边可作为笔画、字号和模型高度的单位。横版可用左右叙事，竖版改为纵深或上下分层，方版重点检查文字与主体交叠。根据真实平台预览调整遮挡区，不把任何固定百分比宣称为平台标准。
