# 场景模块合约（子代理必读，只读不改）

工程根：`/Volumes/Hermes扩展盘/QuantOS2/projects/pelican-test-reboot`

## 你要交什么
`src/scenes/sceneNN.js`，导出一个对象：
```js
export const sceneNN = {   // 用 `export function xxx` 逐个导出也行
  draw(ctx, local, global, meta, env) {},        // 面板内容（必需），local∈[0,6]
  brush(p, local, global) {},                     // 可选：p5.brush 纹理层（主 WEBGL 层）
  rig(ctx, t, st) {},                             // 可选：本风格的"路上鹈鹕"画法
  hideRig: false,                                 // true = 不画全局鹈鹕（格内自画时用）
  zoom(local) { return null; },                   // 可选：{z,fx,fy,w} 局部特写
  takeover(ctx, local, global, env) {},           // 可选：整屏接管（env={VW,VH}）
  title(ctx, i, local, sx0, sw, a) {},            // 可选：自定义标题卡
};
```
写完**只交 `src/scenes/sceneNN.js` 这一个文件**。注册进 `src/scenes/index.js` 由主代理统一做（多个子代理同时改一个文件会互相覆盖）——如果你想本地看效果，可临时改 index.js 验证，但**交付前必须还原**，`git status` 里只允许出现你的 scene 文件。**不要改 main.js / kit / beat / rig / tools。**

## 坐标与节奏（硬约束）
- 单位空间 1000×1000，**y=700 是地面线**（`GROUND_Y`），画面视觉中心约 (500, 400)。ctx 已 translate 到 (-100,-350) 并缩放过。
- `draw(ctx, local, global, meta, env)`：`local`∈[0,6] 秒；`global`=全片秒；`meta`=SCENES[i]（含 zh/en/year/color）；`env={sx0,sw}`（面板在屏幕上的左边界与宽，需要屏幕对齐时用，一般不用）。
- 节奏：0–2 进场、2–4 本格的梗/高光、4–6 骑向下一框；强拍每 0.5 秒（`beat = local*2`）。梗要落在强拍上。6.0 那帧必须能干净退出。
- 路上鹈鹕：`rig(ctx, t, st)` 里 `st = pose(t)` 已给好骨骼点（`st.wheelRear/wheelFront/frame/crank/pedalL/pedalR/hip/kneeL/kneeR/head/bill/neck/tail/wing`，以及 `st.crankRad`、`st.crankR`）。**用本风格笔法画这些点**，别改坐标。参考 `src/scenes/scene01.js:176`（岩画剪影画法）。
- 特写：`zoom(local)` 返回 `{ z, fx, fy, w }` 或 `null`（z=放大倍率，fx/fy=面板内焦点，w=可选手动权重 0–1）。见 `src/scenes/scene05.js:140`。
- 接管：`takeover(ctx, local, global, env)`，`env={VW,VH}`（=1920×1080），你自己铺满全屏，主调度不画画框/路/鹈鹕。见 `src/scenes/scene19.js:83`。

## kit 可用工具（`src/kit/index.js`，import * as K from '../kit/index.js'；别自己造）
真实导出清单（以文件为准）：
- 常量：`TAU`、`F.serif` / `F.sans` / `F.mono`、`from '../rig/pelican.js'` 的 `GROUND_Y` / `WHEEL_R`
- 确定性随机：`mulberry32(seed)`、`hash1(n)`→[0,1)、`noise2(x,y)`→[0,1)、`jit(x,y,amp,s=0)`（注意参数顺序是 x,y,amp）
- 数学/节奏：`lerp`、`clamp`、`easeInOut`、`easeOut`、`window01(v,a,b,fadeA,fadeB)`（a..b 之间为 1，两端淡入淡出）
- 笔法：`inkStroke(ctx, pts, {w,color,vary,alpha,taper})` 书法笔（锥形+飞白，pts=[{x,y},…]）、
  `penLine` / `penCircle` / `penPath`（抖动的钢笔线，适合素描/岩画勾线）
- 质感：`ground(ctx,w,h,{base,mottle,mottleA,…})` 纸/地表底、`paperGrain(ctx,w,h,amount,seed,dark,n)` 颗粒（dark=false 是亮点）、`vignette(ctx,w,h,a,color前缀)`
- 文字/印章：`text(ctx,str,x,y,{size,fam,weight,color,alpha,align,baseline,maxW,letter})`、`sealStamp(ctx,x,y,size,'鹈鹕测试')` 朱文印
- `brush(p, local)` 钩子里 **p 就是主 WEBGL 层的 p5 实例**，可直接 `brush.instance(p); brush.set('HB','#3a2a1a',3); brush.line(...)`；坐标系已平移到"面板中心为原点"（主调度做过 translate(500,500) 的反向处理，见 main.js:154）。**这一层失败不会拖垮画面**，纹理要能少不能崩。

## 铁律
1. **纯函数**：同 `local` 同像素。禁 `Math.random()`、禁 `performance.now()`、禁闭包状态跨帧（用 `seed` 播种的确定性函数）。
2. 禁外部素材：只用 canvas 绘制与文字。
3. 版权：只致敬**公有领域**作品；界面/品牌/角色一律虚构，禁真实 logo、吉祥物、游戏关卡、专辑封面。
4. 1080p 下文字要清晰可读（这是硬验收）。
5. **自检闭环（并行安全，不碰共享文件）**：写完必须
   `node tools/review.mjs NN --inject ./src/scenes/sceneNN.js`
   （自动渲该版块 进场/梗/退场 三帧 → `out/review_sNN.jpg`；NN=版块号 1–20，可 `--extra 2.4,4.9` 加帧）
   再用 vision_analyze 审该接触表（构图/风格辨识度/梗是否读出/有无破图），**不足 7/10 就改，最多两轮**。
6. 出错先查 `pageerrors`（渲染器会打印），不要靠猜。

## 交付回执（给主代理的格式）
- 文件路径、实现的梗与落点秒数、用了哪些钩子、contact sheet 路径、AI 审图分数与修复记录、已知弱项。
