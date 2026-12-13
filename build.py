#!/usr/bin/env python3
"""构建脚本：把 src/ 下的分模块源码合成单文件 公交驾驶模拟器.html（发布用）。

用法： python3 build.py
产物： dist/公交驾驶模拟器.html（单文件、无本地依赖，可直接上传/发布；dist/ 不进版本库）
"""
import base64
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT_DIR = ROOT / "dist"
OUT = OUT_DIR / "公交驾驶模拟器.html"
VENDOR_THREE = ROOT / "vendor" / "three.module.js"

# 源文件顺序即拼接顺序，必须保持依赖自底向上（被依赖的模块在前）
MODULES = [
    "00-boot.js",        # three.js 动态导入
    "10-utils.js",       # 数学/随机工具
    "20-renderer.js",    # 渲染器、场景、相机、灯光
    "30-textures.js",    # 程序化贴图（沥青、草地、站牌字）
    "40-materials.js",   # 材质与几何缓存
    "50-ground.js",      # 天空与固定地面
    "60-bus.js",         # 公交车模型（车厢、车门、雨刮、仪表内屏）
    "70-city.js",        # 道路网格、街区、建筑、行道树、路灯
    "71-traffic.js",     # NPC 公交：同向/逆向车道、路口转向、停车鸣笛、碰撞箱
    "72-peds.js",        # 人行道行人：行走、被撞倒地、起身回到人行道
    "80-state.js",       # 全局状态
    "90-audio.js",       # Web Audio 程序化音效
    "91-input.js",       # 触摸/按键输入（方向盘、挡把、踏板、按钮）
    "92-physics.js",     # 车辆物理与碰撞
    "93-route-stops.js", # 线路生成、站点状态机、导航
    "94-camera.js",      # 第一人称视角与抖动
    "95-cluster.js",     # 仪表盘绘制
    "96-layout.js",      # 横屏适配与尺寸
    "97-main.js",        # HUD 刷新、主循环、全局事件
]


def build() -> pathlib.Path:
    shell = (SRC / "index.html").read_text(encoding="utf-8")
    css = (SRC / "style.css").read_text(encoding="utf-8").rstrip()
    parts = []
    for name in MODULES:
        body = (SRC / "js" / name).read_text(encoding="utf-8").rstrip()
        parts.append(body)
    js = "\n\n".join(parts)

    # three.js 以 base64 内嵌 → 产物完全离线可用（约 1.7MB）
    if VENDOR_THREE.exists():
        b64 = base64.b64encode(VENDOR_THREE.read_bytes()).decode("ascii")
        js = js.replace("__THREE_B64__", b64)

    assert "{{STYLE}}" in shell and "{{SCRIPT}}" in shell, "index.html 缺少占位符"
    assert "__THREE_B64__" not in js, "three.js 内嵌失败"
    out = shell.replace("{{STYLE}}", css).replace("{{SCRIPT}}", js)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    OUT.write_text(out, encoding="utf-8")
    return OUT


if __name__ == "__main__":
    p = build()
    print(f"built {p} ({p.stat().st_size} bytes)")
