# 第三方组件声明（THIRD_PARTY_NOTICES）

| 组件 | 版本 | 协议 | 用途 | 归属声明 |
|---|---|---|---|---|
| p5.js | 2.3.4 | LGPL-2.1 | 主画布与 WEBGL 笔触层运行时 | 以文件形式内置引用（`vendor/p5.min.js`），协议全文随附 `vendor/p5-license.txt`；可换版本/自研替换 |
| p5.brush | 2.2.3 | MIT | 自然笔触（铅笔/炭笔/水彩等），WEBGL | 内置引用 `vendor/p5.brush.js`，协议全文 `vendor/p5.brush-LICENSE.md`，© 2023-2026 Alejandro Campos Uribe |
| puppeteer-core | 24.x | Apache-2.0 | 无头 Chrome 逐帧渲染（开发工具，不随片分发） | npm 安装，未内置 |
| ffmpeg | 7.1.1 | LGPL/GPL（本机安装，未打包） | 帧序列 → 视频编码 | 仅本机调用 |
| Google Chrome | — | 闭源浏览器 | puppeteer 驱动目标 | 用户系统组件 |

- 协议核验来源：p5.brush 上游 `package.json`（license: MIT）与仓库 `LICENSE.md`（2026-10-23 读取）；
  p5.js 上游 `license.txt`（LGPL-2.1）。两份许可证文本已随仓库存档（`vendor/`）。
- **未复制参考仓库《67：一部藝術史》的任何代码**（其代码 MIT；若将来复用其片段，将在此登记原作者 MIT 声明）。
  其影片/封面/渲染帧/音频保留所有权利，本项目未使用（见其 `LICENSE-MEDIA.md`）。
- 系统字体（Songti SC、PingFang SC 等）为 macOS 内置，未打包进仓库。
