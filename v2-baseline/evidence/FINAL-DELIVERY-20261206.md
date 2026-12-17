# 《鹈鹕测试》成片交付记录（2026-12-06）

## 交付物
- 成片：`out/pelican-test-final.mp4` → upload 目录 `pelican-review-20261206/pelican-test-final-60fps.mp4`
  - 1920×1080 / 60fps / H.264 yuv420p+faststart / AAC 48kHz 立体声
  - 时长 137.0s = 2:17；8220 帧（ffprobe -count_frames 核对）；72.5 MB
  - 全量解码验证通过（ffmpeg -f null - 零错误）；无头 Chrome 播放自检通过（t>0.5、未暂停、readyState=4、无 error）
- 配乐：`audio/out/film_mix.wav`（OfflineAudioContext 离线渲染，与实时页同一份 score.js）

## 本轮完成（续做 pelican-test-reboot，A1+B1 拍板后）
1. 批次D 三格验收修复入库（commit 见 git log）：
   - scene16 8-bit：鹈鹕精灵重画（加车轮+车架+车座，修"只有踏板"的骑车语义），AI 审图 8/10
   - scene17 聊天窗口：验收通过 8/10（此前"顶部方框"确诊为接触表工具 Menlo 字体缺 CJK，修 sheet.py 字体回退链）
   - scene18 蒸汽波：胸像双眼改对称、鹈鹕放大 0.50→0.62（全幅裁切复核长喙/喉囊可读）
2. scene20 代码美学（最后一格）新做入库：深色编辑器分屏、代码逐行浮现、SVG 预览鹈鹕逐笔渐进、
   AI 补全梗（ghost 灰字闪两下→Tab 接受→落正文）、编译完成徽标；AI 审图 9/10
   - 修复：drawAIHint 移到 drawPreview 之后（Tab 键帽曾被预览面板覆盖，像素级取证定位）
3. 标题卡修复：整屏接管格（16/17/18/20）补统一三件套标题卡（main.js renderFront takeover 分支叠加）；
   06/11 复核为误报（标题卡实际存在且可读）
4. 全量体检：20 格接触表 errors=0、风格可辨、无破图（vision 审图逐格确认）
5. 音乐收口（audio/score.js）：
   - 版块9 八大山人：去掉 dur>=1.5 过滤（原造成 0.6s 静音窗）
   - 版块17 聊天窗口：hi-hat 双数拍改每拍（原强拍窗 -68dBFS）
   - 每版块末拍轻车铃（贯穿打击乐锚点）
   - Outro：主题 12 音全奏，车铃前 2s 留白=刻意呼吸
   - 验收：峰值 -2.3dBFS 无削波；中位 RMS 0.1225；20 版块 RMS 0.067–0.185；
     全片静音窗仅剩 Outro 刻意留白（133–135s）
6. 全片渲染：8221 帧 @60fps，6 路并行，342s（24.0 帧/s），errors=0，缺帧 0，无异常小文件
7. 编码合成：libx264 crf18 + AAC，yuv420p+faststart，-shortest 对齐

## 确定性
- dcheck 同帧两渲 md5 一致：16/17/18/20 通过（全 20 格在 earlier 轮次已验）

## 已知限制（诚实标注）
- 关键帧送审图为 1x 渲染缩至 1280×720（社区分享级 2x 真渲染未做，需要可补）
- 版块18 蒸汽波配乐 RMS 0.067 为全片最低（磁带慢放质感本身偏暗，属风格选择）
- Outro 133–135s 留白为刻意设计（车铃前呼吸），非缺陷
