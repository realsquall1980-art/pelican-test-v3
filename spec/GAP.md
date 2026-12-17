# G1 Gap 清单 —— v2 基线 vs 你的原文（2026-12-17）

> 基准：`spec/SOURCE.md`（原文）· `spec/spec.json`（20 条机器可读）
> 基线：`v2-baseline/`（= `projects/pelican-test-reboot` 源码拷贝，已拷为 `src/ tools/ vendor/ audio/ briefs/ index.html package.json`）
> 验证器：`tools/verify.mjs`（本轮 `node tools/verify.mjs --det` → **TOTAL 14, PASS 12, FAIL 0, SOFT 0, INFO 2**）

## 0. 已核实通过（不用动）

| 原文约束 | 实测证据 |
|---|---|
| 20 个版块名+年代+顺序逐条一致 | verify spec-diff：20/20（名字/年代/英文名全对） |
| 120 BPM；Intro 5s；每块 3 小节 6s；Outro 12s；全片 137s | timeline.js 常数实测一致 |
| 结构 src/kit + src/beat + src/rig + src/scenes/*（每块一文件）+ tools/ + audio/ | 20 文件全在、全注册 |
| p5.js 2.3.4 + p5.brush 已 vendor 并接入 index.html（含许可） | vendor 4 文件 + index.html 双 script |
| 骨架木偶 pose()/drawSkel()；14 格有自己 rig 画法，5/9/14 隐骨骼自画，15–20 整屏接管 | 逐文件 grep |
| 脚踏一圈 = 两拍（crank 1 rev/s） | rig/pelican.js: crankA = 2π·t |
| 时间量化 8–12 次/秒：皮影 8Hz ✓、8-bit 10Hz ✓、聊天窗口 8Hz ✓ | scene10 Q8 / scene16 floor(local*10) / scene17 floor(local*8) |
| 无 Math.random / Date.now / 外链 / 位图音频引用 / 真实品牌名 | verify 四项卫生全 PASS |
| 同帧两次渲染 sha256 相同（t=8.5 / 39.0 / 128.0） | verify --det PASS |
| 浏览器预览页：播放/暂停、进度拖动、当前版块名、实时 Web Audio | index.html 读码 ✓ |
| 片头：纸底、衬线、素描、图注、两条字幕（第二条在 4.0s 强拍）、出处小字、低音弦乐 | 帧检查 ✓（素描质量问题见 F1） |
| 片尾：7×3 展墙 90% 宽、21 格空席位（6 麦+席卡「鹈鹕（本人）」+空椅）、闪光 4 次、最后掠过 | 帧检查 ✓（细节问题见 G2/G3） |
| 蒸汽波：151.2 BPM 素材 + 0.7937 + 3.5s 混响 + 4kHz 低通 + 0.5Hz 抖带 + 底噪 + 减速进场 + 0.5s×4 跳针 | audio/tape.js 逐项读码 ✓（离场目标 1.06 见 D3） |

## A. 硬约束缺口（原文点名、v2 没做到 —— G2 必修）

| # | 原文 | v2 现状（证据） | 修法 |
|---|---|---|---|
| A1 | 「每个版块有一张**符合该时代风格**的标题卡（中文名+英文名+年代）」 | 只有 汉画像石(scene03) 与 浮世绘(scene11) 有专属 title()；其余 18 格用同一张羊皮纸卡（src/main.js:267-284 默认分支） | 20 格各自写 title()：时代纹样/底色/字体/边框（拓片、朱印、线框、像素 HUD、聊天窗条、示波器读数、编辑器行号…） |
| A2 | 「文字在 1080p 下必须清晰可读」 | 默认卡英文/年代 17px→屏幕 ≈18px、编号 13px→≈14px（out/g1/title_6.4_crop.png） | 中文 ≥30、英文/年代 ≥22、编号 ≥16（面板 1000 单位内），逐格 1:1 复核 |
| A3 | 「水墨版块（3、4、5、6、9）**共用一套水墨渲染**：宣纸纹理、墨色浓淡、飞白和晕染，各自不同笔法」 | 只有 K.inkStroke(飞白) 与 K.paperGrain 是共用的；纸底、晕染、墨阶 3/4/5/6/9 各写各的 | 新增 `src/ink/`（或 kit 内 ink 模块）：宣纸底 + 墨阶(5 级) + wash 晕染 + 飞白 + 朱印 的共用入口，5 格改调它、各自保留笔法参数 |
| A4 | 「14→15 过画框的强拍上，诺斯费拉图墙上的鹈鹕影子“通电”，轮廓变成示波器的绿色发光线条（带余辉），**无缝**进入示波器版块」 | 现在 14 末影子发白、15 自己开场绿影；但 89.0 前后是 0.45s 滑动，**同屏出现 14 墙面 + 15 绿圆并列**（out/g1/t14_15.jpg 第 3~4 格），不是“影子变绿线” | main.js 加 14→15 专用转场：强拍瞬间以影子轮廓为桥（白描→绿色→余辉），15 直接接管不带滑动；其余 19 个边界保留滑框 |
| A5 | 8-bit「**两个方波**、一个三角波、一个噪声通道的四声道芯片音乐」 | ARR[15] = 方波 lead + 三角 pad + 噪声 perc = **3 路**（audio/score.js） | 加第二条方波（和声/琶音，低音量脉冲），四路各自通道增益 |
| A6 | Outro「**所有年代的乐器**齐奏主旋律，推镜时渐弱，结尾只剩一声车铃」 | scheduleOutro 的 tutti 只有 bowed+flute+piano+bell 4 件（audio/score.js scheduleOutro） | 改成按 20 个时代的 lead 乐器各奏一段（或分声部轮奏再齐奏），仍按小节 fade 渐弱 |

## B. 质量/精致度缺口（“精致的答卷”—— G2 修）

| # | 问题 | 证据 | 修法 |
|---|---|---|---|
| B1 | **片头素描插图认不出鹈鹕**：只有两个圆 + 三角 + 小圆圈嘴（main.js introSketchBrush 用 pose 的 6 条线） | out/g1/intro_crop.png | 重画：用 brush 素描出鹈鹕身体/翅/喉囊/腿+车架/车把/坐垫（20~30 笔），保留“摹本”笔意；图注 21→28px |
| B2 | **面板 2D 层量化 20Hz**：main.js:85 `Math.round(local*20)` → 1–14 格的面板动画只有 20fps（60fps 成片里细看顿） | main.js:85 | 提到 60Hz；皮影/8-bit/聊天三格靠场景内部 8–12Hz 量化保持顿挫 |
| B3 | 片尾 21 格席位偏简：椅子是两条竖线+方框，麦克风 6 支同形 | out/g1/intro_outro.jpg 131.6s | 椅子（靠背+坐面+腿）、话筒架/海绵罩分层、桌布阴影 |
| B4 | 片尾字幕 2 在 4.6s 出现，而推镜 4.2→8.8s 未停（原文「**停住后**」） | main.js:303/354 | 推镜缩到 4.2→7.2；字幕 2 改 7.3→9.9；掠过 10.2→11.5、车铃 10.5 |
| B5 | 撒哈拉「人声吟唱」是锯齿波 flute 低八度模拟，没有元音共振峰 | score.js ARR[0] | 加两个带通共振峰（formant）包络，听感更像吟唱 |
| B6 | 蒸汽波离场 ramp 到 1.06（原文「回原速」=1.0） | tape.js `linearRampToValueAtTime(1.06, t0+5.9)` | 改 1.0 |
| B7 | 5 宋、9 八大、14 诺斯费拉图 hideRig 后前景鹈鹕改由面板内画 —— 过框后“同一条路上骑”的连续性要抽帧确认（9 的白眼、8 的宾客多视角、19 的弹幕上飘、7 的点横计数同步） | — | G2 逐格抽 3 帧（进场/高光/出框）过一遍，缺的补 |

## C. 交付物（G4/G5）

- C1 v3 尚无 out 成片：`out/` 为空（v2 的 8220 帧/5.5GB 不拷贝），G4 全片 60fps 重渲 + 编码 + `verify --strict`。
- C2 v3 无 README/docs 更新（v2 README 还是“重启版”）；G5 改写成 v3、补 spec 对账表链接、THIRD_PARTY_NOTICES 保留 p5.js(LGPL-2.1)/p5.brush(MIT) 声明。
- C3 GitHub：错版仓库 `realsquall1980-art/pelican-test` 的处置（归档/替换）待用户 G5 拍板。

## G2 修复记录（2026-12-17，本轮已改并自测）

| 项 | 状态 | 改动落点 | 自测证据 |
|---|---|---|---|
| A1 20 格时代风标题卡 | 已修 | 新增 `src/titles.js`（20 条配方：岩片手印/埃及彩带檐/拓片白框/素纸朱印/米色题签/绢签双框/树皮符带+点横/金花角花/墨线留白/皮影山形点边/木名牌/星河漩涡/橙红波浪抖边/默片字幕卡/示波器绿读数+CH1/像素HUD+心/聊天窗标题栏/粉紫青渐变网格/黑圆角红条/编辑器标签页），`main.js drawTitleCard` 接入 | out/g2/titles_sheet.jpg（20 张 1:1 拼图） |
| A2 字号可读 | 已修 | 中文 36 / 英文 20 / 年代+编号 19（v2 默认 30/17/13）；岩画+八大加暗/亮衬底，皮影 CH1 移到卡内 | out/g2/titles_zoom.jpg |
| A3 水墨共用渲染 | 已修 | 新增 `src/ink/index.js`：`xuan()` 宣纸底（斑驳+纤维+帘纹）、`LEVEL` 墨分五色、`wash()` 晕染、`ink()` 飞白、`splash()`、`seal()`；3/4/5/6/9 全部改调 `MO.xuan`，04 线走 `MO.ink`，05/06/09 加 `MO.wash` | out/g2/ink5.jpg；verify A3 PASS |
| A4 14→15 通电转场 | 已修 | scene14 末拍描边改磷光绿（两层绿晕）；main.js `camX` 14 末拍不滑出、15 takeover 不淡入（硬切）；scene15 `drawPowerOnShadow` 从 14 影子屏幕位姿出发 0.5s 内滑入屏心（含斜切/拉长/脚踏相位 3.50 接续） | out/g2/t14_15.jpg（6 帧） |
| A5 8-bit 第二方波 | 已修 | `ARR[15].harm`：低五度脉冲方波 + 隔音八度回声；主循环 `if (a.harm)` | verify A5 PASS；film_mix 8-bit RMS 0.096 |
| A6 Outro 全年代齐奏 | 已修 | `scheduleOutro` 改 `LEADS=[0..16,18,19]` 19 件 lead 逐音齐奏 + 低音弦乐托底，6 小节 fade；17 蒸汽波磁带不入齐奏 | verify A6 PASS；outro RMS 0.173→0.12→0.011（留白+车铃） |
| B1 片头素描 | 已修 | `introSketchBrush` 重写：轮圈+轮毂+辐条、车架/车把/坐垫/曲柄、身体椭圆、尾羽、双线长颈、头+眼+长喙+喉囊、翅、双腿、地面线与排线；图注 21→26 | out/g2/intro.jpg |
| B2 面板 20Hz | 已修 | `panelLayer` 20→60Hz（q/60） | verify B2 PASS |
| B3 片尾第 21 格 | 已修 | `pressCell` 重写：墙裙线、圆角靠背空椅（背+坐+腿）、桌面+前挡板+桌腿、5 支无标话筒（底座+杆+胶囊+网罩带、高低差）、席卡 13.5px「鹈鹕（本人）」 | out/g2/outro.jpg、outro_pass.jpg |
| B4 片尾字幕时机 | 已修 | 推镜 4.2→7.2 停住；字幕 2 改 7.3–10.1；掠过 10.3–11.55 | out/g2/outro.jpg、outro_pass.jpg |
| B5 撒哈拉吟唱 | 已修 | `instruments.js` 新增 `chant()`（锯齿+620/1150 或 480/860 带通共振峰+揉弦）；`ARR[0].lead` 改 chant(a/o 交替)+笛泛音 | film_mix RMS 0.087，无削波 |
| B6 蒸汽波离场 | 已修 | tape.js ramp 1.06→1.0（两处） | verify B6 PASS |
| B7 逐格抽帧 | 已查 | 7 点横计数/8 宾客/19 弹幕/9 进场/20 代码进度 9 格抽查 | out/g2/spot.jpg |

**G2 验证**：`node tools/verify.mjs --det` → TOTAL 19, PASS 18, FAIL 0, SOFT 0, INFO 1（成片待 G4）；配乐 `audio/out/film_mix.wav` 137.000s / 44.1kHz / 立体声 / peak 0.791 / 0 削波。

## G4 成片记录（2026-12-17）

- 渲染：`node tools/render-parallel.mjs --fps 60 --jobs 6 --range 0:136.9833334 --out out/final_frames` → **8220 帧**，337.8 s（24.3 帧/s），errors=0
- 编码：`bash tools/encode.sh` → `out/pelican-test-v3.mp4`：1920×1080 / 60 fps / h264 High / yuv420p / AAC 48 kHz 立体声 / **137.000 s** / 70,921,002 B（4.14 Mbps）
- 验证：`node tools/verify.mjs --strict --det` → **TOTAL 21 · PASS 21 · FAIL 0 · SOFT 0 · INFO 0**，含全片解码零错误、spec-diff 20/20、确定性 3 帧 sha256 一致
- 成片抽帧复核：out/g4_88.98.jpg（14 末拍绿影）/ out/g4_89.02.jpg（15 屏内接续）/ out/contact-sheet.jpg（每 4 s 共 35 格）
- 本地 git：`2976bdb`（源码 + 文档 + 成片 + 配乐 + 接触表；out/final_frames 不入库）
