# 公交驾驶模拟器 3D

手机横屏（自动转屏）的第一人称公交车驾驶模拟器，纯前端单文件运行，three.js 由 CDN 动态加载。

## 目录结构

```
src/
  index.html          页面外壳（HUD 结构、按钮、占位符 {{STYLE}} / {{SCRIPT}}）
  style.css           全部样式（HUD、方向盘、挡把、踏板、按键）
  js/
    00-boot.js        three.js 动态导入（jsDelivr，失败回退 cdnjs）
    10-utils.js       clamp / mulberry32 随机数
    20-renderer.js    渲染器、场景、相机、灯光
    30-textures.js    程序化贴图（沥青、草地、站牌字、停车光标）
    40-materials.js   材质与共享几何体缓存
    50-ground.js      天空与固定地面（不随车移动）
    60-bus.js         公交车身建模（车厢、横移车门、雨刮、车内屏）
    70-city.js        网格化城市：道路、车道线、人行道、路口、楼群、行道树、路灯、碰撞箱
    80-state.js       全局 state（速度、挡位、车门、雨刮、里程等）
    90-audio.js       Web Audio 程序化音效（引擎、路噪、车门、到站铃、撞击）
    91-input.js       输入层：方向盘拖动、挡把摇杆、踏板、开关门/雨刮/声音按钮
    92-physics.js     物理：加速、换挡、转向、碰撞（车身外壳多点采样）
    93-route-stops.js 线路生成、站点状态机、导航箭头与重新规划
    94-camera.js      第一人称视角、车身起伏与抖动
    95-cluster.js     仪表盘绘制（速度 / 油量 / 水温）
    96-layout.js      横屏适配、界面 180° 翻转、尺寸计算
    97-main.js        HUD 刷新、主循环、全局事件屏蔽
vendor/three.module.js  three.js 0.160.0 本地副本（构建时内嵌）
build.py              把 src/ 合成单文件产物
dist/                 构建输出目录（不进版本库）：公交驾驶模拟器.html
```

## 开发约定

- **改源码改 `src/`，不要直接改 `公交驾驶模拟器.html`**（它会被构建覆盖）。
- 模块顺序由 `build.py` 的 `MODULES` 列表决定，拼接进同一个 `<script type="module">` 作用域，因此各文件之间不需要 import/export；新增模块时按依赖顺序插入列表。
- 禁止使用 `importmap` 裸包名（发布器会当成缺失本地文件告警），three.js 只能走完整 URL 动态 import。

## 构建

```bash
python3 build.py          # 生成 dist/公交驾驶模拟器.html
```

产物输出到 `dist/`（已在 `.gitignore` 中，不提交）。它是**完全自包含**的单文件（three.js 以 base64 内嵌，约 1.7MB）：双击用浏览器打开即可玩，不需要联网、不需要起服务器。也可用 `lark-cli apps +deploy` 直接发布。

## 操作

| 区域 | 功能 |
| --- | --- |
| 左下方向盘 | 拖动转向 |
| 右下挡把 | 上下摇到 D / N / R，随时可换挡 |
| 右下踏板 | 油门、刹车 |
| 右下按钮 | 开关车门、雨刮、音效 |
| 画面拖动 | 环视（松开自动回正） |

玩法：按导航箭头沿路行驶，遇到绿色停车光标处停稳、开门上客（上客时不能关门），关好门继续开往下一站。最高时速 120 km/h。
