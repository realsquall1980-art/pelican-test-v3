# 鹈鹕测试（重启版）· The Pelican Test (Reboot)

一只鹈鹕骑着自行车，沿一条贯穿全片的路，依次穿过 20 个不同时代、地域与艺术风格的版块。
每过一道画框换一种画风；每个时代交出自己的答卷，笑点来自各版块里一本正经的小梗。

- 片长 **2:17**（137.0 s），120 BPM，一小节 2 s
- Intro 5 s（2.5 小节）→ 20 版块 × 6 s（每版块 3 小节）→ Outro 12 s（6 小节）
- 画面 1920×1080；帧率阶段 2 用 30/60 实测对比后定（当前 30）
- 配乐全部程序合成（阶段 4），不用外部音频素材

## 怎么跑

```bash
npm install                                   # p5 + p5.brush + puppeteer-core
node tools/render.mjs --still 1.5             # 单帧 → out/still_1.50.jpg
node tools/render.mjs --range 5:17 --fps 30 --out out/demo_frames --prefix f
node tools/contact-sheet.mjs --times 1.5,6.2,12.5 --cols 3 --out out/sheet.jpg
python3 tools/sheet.py ...                    # 接触表拼图（由 contact-sheet 调用）
```

浏览器打开 `index.html` 实时预览（拖时间轴、显示当前版块名）。
逐帧渲染用 `http://127.0.0.1:PORT/index.html?render=1&t=秒` 由 puppeteer 驱动。

## 结构

```
src/kit/         共用绘图工具包（确定性随机、噪点纹理、手绘抖动线、文字、字体表）
src/beat/timeline.js  唯一时间源：BPM/小节/版块起止/标题（画面与配乐只读这一份）
src/rig/pelican.js    参数化鹈鹕+自行车骨骼：pose(t) 只出点位，drawSkel 只管笔法
src/scenes/           一个版块一个文件（当前为占位渲染器）
src/main.js      调度、穿框转场、镜头、Intro/Outro、字幕
tools/           逐帧渲染（整页截图）、接触表拼图、静态服务器
briefs/ audio/   美术简报与配乐（阶段 3/4 填入）
```

**为什么是纯函数**：每帧只依赖 t。同一 t 永远出同一帧（实测同一命令两次渲同帧 md5 一致），
所以可以并行分段渲染、只重渲某一段、随时定格对比。

**骨骼与风格分离**：`pose(t)` 只算点位（车轮/脚踏相位、腿部 IK、颈摆动），各版块拿同一套
点位自己决定怎么画 —— 换画风动作连续，造型随风格变（诺斯费拉图只画影子、8-bit 只画像素块）。

## 渲染管线（实测结论，踩坑记录）

- 页面双层：`#base` 2D 主画面 + 顶层 p5 **WEBGL** 画布画 p5.brush 笔触；brush 是全局单例，
  **全页只能有一个 p5 实例**（多实例会互相抢绑定 → 笔触落空，实测）。
- 取帧 = puppeteer **整页元素截图**。WEBGL 画布 `toDataURL/drawImage` 读回为空
  （合成器才拿得到内容，实测）；这同时意味着帧内容 = 屏幕所见。
- p5 2.3.4 的 graphics 层 `randomSeed` 内部损坏（`_lcgSetSeed` 缺失），主画布每次 draw
  重新 `randomSeed/noiseSeed` → 笔触只依赖 t，逐帧可复现（实测 md5 一致）。
- p5.brush 会吞页面第一帧（库惰性初始化）→ seek 先热身一帧再取帧（参考项目同款注记）。
- Chrome 启动参数用 `--use-angle=metal`（真 GPU，SwiftShader 下 1920 WEBGL 出图异常慢）。

## 版权

- 代码与配乐（阶段 4 起）MIT（见 `LICENSE`）；第三方组件见 `THIRD_PARTY_NOTICES.md`。
- 只致敬公有领域作品；聊天软件/短视频平台/游戏/媒体机构全部为虚构界面与名字。
- 未使用、未改编、未取用参考片《67：一部藝術史》的任何画面/声音/文案/笑点；未 fork 该仓库
  （对照用只读 clone 在本目录之外：`/tmp/meme67-readonly`）。
