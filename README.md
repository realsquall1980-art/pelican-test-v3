# 《鹈鹕测试》v3 · The Pelican Test

一只鹈鹕骑着自行车，沿一条路穿过 **20 个时代 / 地域 / 艺术风格**的版块，每穿过一道画框换一种画风；
每个版块交出一份自己的答卷，笑点来自一本正经的小梗。全部画面与配乐由代码生成（0 图片 / 0 音频采样）。

- 片长 **137.0 s（2:17）**：Intro 5 s（2.5 小节）→ 20 版块 × 6 s（每块 3 小节）→ Outro 12 s（6 小节）；120 BPM
- 画面 **1920×1080 @ 60 fps**，8220 帧；H.264 High / yuv420p + AAC 立体声
- 技术路线（与需求原文一致）：**p5.js 2.3.4 + p5.brush 2.2.3**（已 vendor，含许可）做笔触层；2D Canvas 做底/前景；`renderBack/renderBrush/renderFront` 每帧只依赖 t，可拖动、可逐帧导出
- 配乐：Web Audio 程序合成（`audio/score.js` 实时页与 `tools/render-audio.mjs` 的 OfflineAudioContext 共用同一份调度），20 种时代配器 + 蒸汽波磁带链

## v3 相对 v2（重启版）修了什么

需求原文的 20 个版块 v2 名字/顺序已 20/20 对上；v3 修的是「原文点名但 v2 没做到」的缺口，
逐项见 `spec/GAP.md`，原文基准在 `spec/SOURCE.md`（逐字）与 `spec/spec.json`（机器可读）：

| 项 | 内容 |
|---|---|
| A1/A2 | 20 格**时代风标题卡**（`src/titles.js` 20 条配方：岩片手印 / 埃及彩带檐 / 拓片白框朱印 / 素纸签 / 米色题签 / 绢签双框 / 树皮彩符+点横 / 金花角花 / 八大墨线 + 朱印 / 皮影山形点边 / 木名牌 / 星河漩涡 / 橙红抖边 / 默片字幕卡 / 示波器绿读数 / 像素 HUD / 聊天窗标题栏 / 粉紫青网格 / 黑圆角红条 / 编辑器标签页）；字号 36/20/19 |
| A3 | **水墨共用渲染** `src/ink/index.js`：宣纸底（斑驳+纤维+帘纹）、墨分五色 `LEVEL`、晕染 `wash()`、飞白 `ink()`、朱印；水墨 5 格（3/4/5/6/9）共用它，各自保留拓片 / 白描 / 山水 / 界画 / 写意笔法 |
| A4 | **14→15 通电转场**：14《诺斯费拉图》末拍影子轮廓变磷光绿 → 89.0 强拍硬切（14 不滑出、15 不淡入）→ 15 开场绿影从 14 影子的屏幕位姿/斜切/拉长出发，0.5 s 滑进示波器屏心，脚踏相位接续 |
| A5 | 8-bit 四声道：主旋律方波 + **第二方波**（低五度脉冲+八度回声）+ 三角波贝斯 + 噪声鼓，吃金币原创音效 |
| A6 | Outro **19 件时代 lead 乐器齐奏**主题（17 蒸汽波磁带不入齐奏）+ 低音弦乐托底，6 小节 fade，末拍只留车铃 |
| B1 | 片头素描重画为可辨认的鹈鹕骑行图（轮圈/辐条/车架/车把/坐垫/曲柄/身体/尾羽/双线长颈/眼+长喙+喉囊/翅/双腿） |
| B2 | 面板 2D 层 20 Hz → 60 Hz（皮影 8 Hz / 8-bit 10 Hz / 聊天窗 8 Hz 的量化顿挫由场景内部负责） |
| B3/B4 | 片尾第 21 格：空椅 + 桌 + 5 支无标话筒 + 席卡「鹈鹕（本人）」；推镜 4.2→7.2 s 停住后才出第二条字幕，掠过 10.3–11.55 s |
| B5/B6 | 撒哈拉「人声吟唱」改为共振峰元音 `chant()`；蒸汽波离场 ramp 1.06→1.0 |

## 怎么跑

依赖：Node 20+、Google Chrome、ffmpeg；`npm install`（p5/p5.brush 已在 `vendor/`，仅 puppeteer-core 需装）。

```bash
node tools/render.mjs --still 8.5                 # 单帧 → out/still_8.50.jpg
node tools/render-parallel.mjs --fps 60 --jobs 6 --out out/final_frames   # 全片 8220 帧（约 6 分钟）
node tools/render-audio.mjs                       # 配乐 OfflineAudioContext → audio/out/film_mix.wav
bash tools/encode.sh                              # 帧 + WAV → out/pelican-test-v3.mp4
node tools/verify.mjs --strict --det              # 对原文的 20 条 spec-diff + 卫生 + 成片规格 + 确定性
node tools/contact-sheet.mjs --range 0:137 --each 4 --cols 6 --out out/contact-sheet.jpg
python3 -m http.server 8080                       # 实时预览页 → http://localhost:8080/index.html
```

预览页 `index.html`：底部播放控制条（播放/暂停、进度拖动、当前版块名），实时 Web Audio。

## 结构

```
spec/        SOURCE.md（用户原文 4250 字逐字）· spec.json（20 条机器可读）· GAP.md · GATE-*.json
src/beat/    timeline.js 唯一时间源（BPM/小节/版块起止/标题）；theme.js 主题旋律
src/kit/     共用绘图工具包（确定性随机、纹理、手绘线、文字、p5.brush 笔触层）
src/ink/     水墨共用渲染（宣纸底/墨阶/晕染/飞白/朱印）— 3/4/5/6/9 共用
src/rig/     pelican.js 参数化鹈鹕+自行车骨骼：pose(t) 只出点位，各风格决定怎么画
src/titles.js 20 格时代风标题卡
src/scenes/  一版块一个文件（scene01..20.js）+ index.js 注册表；钩子：draw/brush/rig/hideRig/zoom/title/takeover/roadTint
src/main.js  调度、穿框转场（14→15 专用硬切）、镜头、Intro/Outro、字幕
audio/       instruments.js · score.js · tape.js（蒸汽波磁带链）
tools/       render · render-parallel · render-audio · encode.sh · contact-sheet · verify
briefs/      各版块美术简报 + CONTRACT.md（场景钩子契约）
vendor/      p5.min.js · p5.brush.js · 许可文本
v2-baseline/ v2（重启版）源码原件，仅作对照，不参与构建
```

## 时间轴

```
0–5      片头：纸底、衬线标题、素描「图一 鹈鹕骑行图（摹本）」、两条字幕（第二条 4.0s 强拍）、出处小字
5–125    20 个版块 × 6 s：第 1 小节进场 / 第 2 小节梗或高光（可放慢定格）/ 第 3 小节骑向下一画框
125–137  片尾《新闻发布会》：7×3 展墙（20 格 + 第 21 格空席位）→ 推镜 4.2–7.2 → 闪光灯 4.5/5.0/5.5/6.0 → 字幕 → 掠过 + 车铃
```

## 版权与致谢

- 代码与配乐 MIT（`LICENSE`）；第三方组件见 `THIRD_PARTY_NOTICES.md`（p5.js LGPL-2.1、p5.brush MIT © Alejandro Campos Uribe、puppeteer-core / ffmpeg 仅工具）。
- 只致敬已进入公有领域的作品与风格；聊天窗口、短视频 App、游戏均为虚构界面与名字。
- 未使用、未改编、未取用参考片《67：一部藝術史》（`Tunai-0511/meme67-art-history`）的任何影片/封面/帧/音频/文案/构图/笑点；未 fork；对照用只读 clone 在项目目录之外。
- 系统字体（宋体-简、楷体-简、苹方-简、Menlo 等）为 macOS 内置，未打包。
- v2 基线由 Maya（deepseek-v4.1-flash-1017）于 2026-10-22 开工、12-06/07 收口；v3 的 G1–G4 整改与出片 2026-12-17。
