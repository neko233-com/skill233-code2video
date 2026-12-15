#!/usr/bin/env python3
"""Regenerate style-prompts.json / style-prompts.md from the 64-style catalog.

    python scripts/make_prompts.py

Each style gets: a natural-language brief, an implementation hint, a motion
rule and a common pitfall. Models read these through scripts/prompt.py.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "assets" / "project" / "styles" / "catalog.json"
JSON_OUT = ROOT / "references" / "style-prompts.json"
MD_OUT = ROOT / "references" / "style-prompts.md"
VERSION_FILE = ROOT / "VERSION"

FAMILIES = {
    "landscape": {
        "cn": "山水绘卷",
        "brief": "以东方山水为骨架：层叠山脊、雾气、水面与留白组织纵深，主体比例克制；笔触、金箔或木刻质感由具体风格名决定。",
        "impl": "Canvas2D 分层视差：天空/远山/中景/近景/前景雾各一层，山脊用叠加正弦与噪声折线（不要逐像素采样）；相机横向平移 8%-20% 画幅宽并带轻微呼吸缩放。",
        "motion": "云雾缓漂、水面细波、一叶舟/飞鹤/光点作点睛运动；最大位移不超过画幅的 20%。",
        "pitfall": "山脊忌完全对称；留白处不要堆元素；远山对比度必须低于近景。",
    },
    "tide": {
        "cn": "海域光影",
        "brief": "以海浪、潮汐、海面反光为核心的海洋场景，用连续的波形与冷暖反光塑造体积；可加入鲸、礁石、冰山等母题。",
        "impl": "Canvas2D 绘制多层波浪（每层 2-3 个正弦叠加），高光用细线或斑点；水面反射用半透明渐变与倒影波形，避免逐像素渲染。",
        "motion": "波浪相位缓慢相反运动、浪尖高光闪烁、镜头轻微起伏；转场用横向浪涌而不是硬切。",
        "pitfall": "波浪线不要等距平行；反光别用纯白大块；暖色只点缀 5%-10% 面积。",
    },
    "metro": {
        "cn": "都市霓虹",
        "brief": "都市夜景/合成器公路/黑色电影街道：用建筑轮廓、霓虹招牌、车流光轨与雨雾制造强烈纵深与电影感。",
        "impl": "Canvas2D 透视街道或楼群剪影 + 霓虹色发光文字/线条；视差层分层前中后景，雾用径向或线性渐变叠放；光晕用 shadowBlur 或离屏模糊。",
        "motion": "车灯/光轨横移、霓虹轻微闪烁、镜头推进或横摇；人物保持剪影。",
        "pitfall": "霓虹色不超过三主色；文字招牌要可读但不抢主体；避免全屏噪点。",
    },
    "cosmos": {
        "cn": "天体奇观",
        "brief": "以行星、星环、日食、流星群为核心的天文场景，强调宏大尺度、黑底上的高对比光体与轨道运动。",
        "impl": "Canvas2D 径向渐变画光晕 + 椭圆环与粒子；星点用确定性随机；必要时用离屏画布做模糊与粒子拖尾。",
        "motion": "轨道旋转、环带前后遮挡、镜头缓慢横移；日月食用阴影圆弧推进。",
        "pitfall": "黑底上避免大面积低对比灰；光晕别过曝成纯白块；轨道需有透视压扁。",
    },
    "botanic": {
        "cn": "花植图谱",
        "brief": "以花叶、盆栽、庭院为主题的自然插画：纸感底色、精细叶脉/花瓣与留白，带博物图谱或东方手札气质。",
        "impl": "Canvas2D 用贝塞尔描叶形、细线画叶脉；用径向渐变叠两到三层染色；纸纹用低透明度噪声或点阵。",
        "motion": "枝叶随风摆动（相位沿茎传播）、花瓣缓落；镜头极缓推近。",
        "pitfall": "花瓣别画成规则圆；叶脉数量适中；背景纸纹不能压过主体。",
    },
    "fields": {
        "cn": "数学生成",
        "brief": "以流场、极光、等高线、丝绸等数学生成图案为主的抽象动态图形，强调线条密度、色彩渐变与连续变化。",
        "impl": "Canvas2D 粒子/等值线/正弦场；每帧从 t 重新求值保证 seek 一致；路径批次控制在几百到几千段，避免逐像素 ImageData。",
        "motion": "场参数随 t 连续变化，粒子沿场流动或等高线缓慢迁移；结尾收束成主体形状。",
        "pitfall": "避免每帧重建巨大数组；颜色不要超过五色；线条要减少重叠糊成块。",
    },
    "print": {
        "cn": "平面构成",
        "brief": "包豪斯/孔版叠印/孟菲斯/构成主义海报：几何形状、强网格、有限色板与套印错位质感。",
        "impl": "Canvas2D 用基础几何与硬边色块，叠加 1-3 个错位色层模拟套印；用噪声点阵做纸感。",
        "motion": "几何块按照节拍平移/旋转/缩放，文字逐字入场；保持网格纪律。",
        "pitfall": "色块过多会失焦；避免柔和渐变破坏硬边语言；文字与图形层级清晰。",
    },
    "type": {
        "cn": "字体排印",
        "brief": "以大字、排印网格、字体运动为核心的动态排版：瑞士/粗野/时装刊物/动力字阵，文字本身是主角。",
        "impl": "Canvas2D 精确设置 font/textAlign/textBaseline，使用系统安全字体（中文思源/宋体、英文 Arial/Helvetica）；按字符或单词拆分绘制以实现逐字动画。",
        "motion": "字块滑入、遮罩显现、行距与字距随节奏变化；镜头随文字方向移动。",
        "pitfall": "字不要出安全区；避免过多字体族（≤2）；中文字体缺失时回退要好。",
    },
    "pixels": {
        "cn": "像素复古",
        "brief": "像素密林/街机飞行/掌机四阶/等距小镇：低分辨率网格、有限调色板、按像素块绘制，强调 8-bit/16-bit 手感。",
        "impl": "在 320x180 左右低分辨率离屏画布上绘制后放大（imageSmoothingEnabled=false），所有坐标取整；调色板≤16 色。",
        "motion": "角色逐帧步进、云/树视差滚动、闪烁与抖动；转场用像素溶解。",
        "pitfall": "不要用抗锯齿或半透明渐变破坏像素感；缩放必须为整数倍。",
    },
    "loom": {
        "cn": "纹样装饰",
        "brief": "玑镂/织物格纹/万花镜/彩窗镶嵌：以重复纹样、对称与几何花饰填满构图，强调手工感与华丽度。",
        "impl": "Canvas2D 先写一个绘制单元，再用旋转/镜像/平铺复用；对称用旋转循环生成；彩色玻璃用多边形分割+高光描边。",
        "motion": "纹样旋转缩放、镜像扇区依次点亮；镜头围绕中心缓慢旋转。",
        "pitfall": "重复单元别太大导致看不出纹样；对称中心要稳；避免色彩过饱和。",
    },
    "instrument": {
        "cn": "仪器界面",
        "brief": "雷达/蓝图/锁定视野/示波器：科技仪表盘视觉，细线、刻度、坐标网格与实时数据感。",
        "impl": "Canvas2D 线条与刻度程序化绘制；数字用等宽字体；扫描线/网格用低透明度；波形由 t 决定。",
        "motion": "扫描线旋转、波形推进、数据条跳动、锁定框收缩；UI 元素按顺序出现。",
        "pitfall": "线条别糊成一片；刻度密度适中；绿色/青色为主但保留一个警示色。",
    },
    "architecture": {
        "cn": "建筑空间",
        "brief": "拱廊/阶梯/孤塔/隧道：以建筑结构、透视和光影为核心的空间场景，强调引导线与消失点。",
        "impl": "Canvas2D 透视网格/重复构件（拱门、阶梯、柱子）向消失点缩放；光影用渐变叠色；可配多层视差。",
        "motion": "镜头沿中轴前进或横移、光线扫过构件；构件按节奏依次点亮。",
        "pitfall": "消失点必须唯一；近大远小比例要正确；避免过多细线产生摩尔纹。",
    },
    "light": {
        "cn": "光学光影",
        "brief": "棱镜折射/散景/黑胶音轨/波普网点：以光、折射、散景与网点为主角的抽象光影图形。",
        "impl": "Canvas2D 复合模式 lighter/screen 叠加光斑；径向渐变做散景；棱镜用多边形+色散描边；波普用圆点网格。",
        "motion": "光斑漂移、色散角度变化、网点大小随节拍呼吸。",
        "pitfall": "屏幕叠加别过曝；黑底需要留出暗部；颜色过渡自然。",
    },
    "matter": {
        "cn": "3D 材质雕塑",
        "brief": "瓷器/铬金/晶体/软糖胶囊：以真实 3D 几何、材质与灯光为主角的物体雕塑动画。",
        "impl": "Three.js（import * as T from 'three' 或经由 koi.js 示例）：BufferGeometry/LatheGeometry 建模，MeshStandardMaterial 配 metalness/roughness，三点布光 + 环境光；离屏 canvas 渲染后绘制到 2D ctx。",
        "motion": "物体缓慢自转与浮动、相机环绕、灯光扫过；材质高光随角度变化。",
        "pitfall": "避免多边形数过高；透明/高光材质要有对比；渲染器 canvas 尺寸需与 w,h 一致。",
    },
    "kinetics": {
        "cn": "3D 机械结构",
        "brief": "黄铜星仪/双螺旋/方阵波浪/霓虹陀螺：以齿轮、轨道环、连杆为核心的精密机械 3D 动态结构。",
        "impl": "Three.js 程序化生成环、齿轮、连杆与连接体，设置自转/公转角度；用 MeshStandardMaterial 金属材质与暖色灯光。",
        "motion": "差速自转、轨道进动、整体缓慢旋转；节奏与配乐重拍对齐。",
        "pitfall": "齿轮牙齿用少量 box 或环形阵列；避免每帧重建几何；相机固定或缓慢环绕。",
    },
    "sculpt": {
        "cn": "3D 抽象实验",
        "brief": "扭转圆环/折纸风轮/原子轨道/悬浮方碑：抽象 3D 形体与空间构成，强调几何美感与实验性。",
        "impl": "Three.js 程序化几何（TorusKnot、平面折叠、实例化球体、方碑），轻雾/地面反射；相机与形体都做缓慢运动。",
        "motion": "形体扭转/展开/爆炸重组，相机缓慢推拉；每 2-4 秒一个姿态变化。",
        "pitfall": "几何变形要平滑（按 t 连续计算）；避免每帧 new Geometry；控制实例数量。",
    },
}

DIMENSIONS = {
    "2d": "平面 Canvas2D：分层平涂/图形/字体/像素，镜头以平移、缩放、旋转与遮罩为主；性能友好，四端一致。",
    "2.5d": "多层 Canvas2D 视差：前景/中景/背景分平面，用虚拟相机（平移、缩放、轻微旋转）+ 雾/美颜光/景深模糊制造纵深；不需要 WebGL。",
    "3d": "Three.js 真三维：透视相机、真实几何、材质与灯光；渲染到离屏 canvas 后交给 2D 合成；可用 hybrid 叠加 2D 特效。",
}


def main() -> int:
    version = VERSION_FILE.read_text(encoding="utf-8-sig").strip().splitlines()[0].strip()
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    styles = {}
    for slug, info in catalog.items():
        family = info["family"]
        meta = FAMILIES[family]
        styles[slug] = {
            "name": info["name"],
            "series": info["series"],
            "family": family,
            "family_cn": meta["cn"],
            "dimension": info.get("dimension", "2d"),
            "music": info["music"],
            "palette": info["palette"],
            "brief": f"{info['series']}·{info['name']}（{meta['cn']}）：{meta['brief']} 以「{info['name']}」为核心母题，配色按给定五色板分配主色/辅色/强调色。",
            "implementation": meta["impl"],
            "motion": meta["motion"],
            "pitfall": meta["pitfall"],
        }
    data = {"version": version, "dimensions": DIMENSIONS, "families": {k: v for k, v in FAMILIES.items()}, "styles": styles}
    JSON_OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    lines = [
        "# 64 套风格提示词手册",
        "",
        f"版本 {version}。由 `scripts/make_prompts.py` 从 catalog 生成；查询用 `python scripts/prompt.py --style <ID> --model <gpt|deepseek|generic>`。",
        "",
        "## 维度",
        "",
    ]
    for key, value in DIMENSIONS.items():
        lines.append(f"- **{key}**：{value}")
    lines += ["", "| 风格 ID | 名称 | 系列 | 维度 | 音乐 |", "| --- | --- | --- | --- | --- |"]
    for slug, item in styles.items():
        lines.append(f"| {slug} | {item['name']} | {item['series']} | {item['dimension']} | {item['music']} |")
    lines += ["", "## 逐风格提示词", ""]
    for slug, item in styles.items():
        lines += [
            f"### {slug} · {item['name']}",
            "",
            f"- 维度：{item['dimension']} · 配乐：{item['music']} · 色板：{', '.join(item['palette'])}",
            f"- 创意：{item['brief']}",
            f"- 实现：{item['implementation']}",
            f"- 运动：{item['motion']}",
            f"- 避坑：{item['pitfall']}",
            "",
        ]
    MD_OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {JSON_OUT.name} ({len(styles)} styles) and {MD_OUT.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
