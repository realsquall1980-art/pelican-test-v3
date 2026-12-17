// 20 代码美学（2020s，大模型时代·全片最精致答卷）：整屏接管。
// 深色编辑器「PelicanIDE」（虚构，配色自建，无真实 logo）：行号、语法高亮、
// 右侧 SVG 预览分屏、光标闪烁、底部状态栏。
// 梗：第 2 小节行尾浮现灰色 AI 补全建议（虚构「✦ AI 补全 · Tab 接受」），闪两下后被接受
//     （Tab 键帽高亮一拍），补全文字落为正文、预览线流畅补齐；第 3 小节进度条走满，
//     「✓ 编译完成」亮起，全片最精致的一版完整呈现。
// 技术：鹈鹕路径离散成点集，按 local 比例确定性截取绘制（连续渐进，不是一格一格）；
//       代码行逐行浮现（每行 0.18s 淡入+右移），行号同步；时间量化不破坏（60fps 连续）。
import * as K from '../kit/index.js';
import { pose, GROUND_Y, WHEEL_R } from '../rig/pelican.js';

const VW = 1920, VH = 1080;

// ---------- 配色（自建深色编辑器，不照搬任何真实产品） ----------
const C = {
  bg: '#101418',        // 编辑器底
  gutter: '#0b0e11',    // 行号槽
  line: '#1a2129',      // 当前行高亮
  text: '#d7dee6',      // 正文
  dim: '#5b6a76',       // 行号/注释
  kw: '#c792ea',        // 关键字紫
  str: '#a3d98a',       // 字符串绿
  num: '#f7a45b',       // 数字橙
  fn: '#6fb8e8',        // 函数蓝
  cmt: '#4d5a66',       // 注释灰绿
  accent: '#5eead4',    // 强调青
  cursor: '#e8f4f0',
  previewBg: '#0c1013', // 预览面板底
  grid: '#161d23',
  ghost: '#93a3b0',     // AI 补全 ghost 灰字（比注释亮，确保可读）
};

// ---------- 鹈鹕自行车的 SVG 路径（离散点集，逐笔绘制用） ----------
// 设计空间：1000×1000，地面 y=700（与 rig 一致）。
// 每条路径 = { pts:[{x,y}...], color, width, t0, t1 }（t0..t1 = local 秒的绘制窗口）
function buildPaths() {
  const P = pose(0);   // 静态姿态点（逐笔绘制用固定姿势，车轮相位交给镜头时间）
  const paths = [];
  const add = (pts, color, width, t0, t1) => paths.push({ pts, color, width, t0, t1 });

  // 1) 后轮（圆，离散 48 点）0.4–1.2s
  const circle = (cx, cy, r, n = 48) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * K.TAU - Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
  };
  add(circle(P.wheelRear.x, P.wheelRear.y, P.wheelRear.r), C.fn, 3.2, 0.4, 1.2);
  // 2) 前轮 0.9–1.7s
  add(circle(P.wheelFront.x, P.wheelFront.y, P.wheelFront.r), C.fn, 3.2, 0.9, 1.7);
  // 3) 车架钻石 1.5–2.2s
  const framePts = [];
  for (const [a, b] of P.frame) { framePts.push(a, b); }
  add(framePts, C.str, 3.6, 1.5, 2.2);
  // 4) 曲柄+脚踏 2.0–2.5s
  add([P.pedalL, P.crank, P.pedalR], C.num, 3.2, 2.0, 2.5);
  // 5) 身体轮廓（椭圆离散）2.3–3.1s
  const bodyPts = [];
  const bx = P.hip.x + 8, by = P.hip.y - 34;
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * K.TAU;
    bodyPts.push({ x: bx + Math.cos(a) * 76, y: by + Math.sin(a) * 48 });
  }
  add(bodyPts, C.text, 3.4, 2.3, 3.1);
  // 6) 颈+头 2.9–3.6s
  add([
    { x: P.hip.x + 30, y: P.hip.y - 30 },
    { x: P.neck.x - 18, y: P.neck.y + 22 },
    { x: P.neck.x, y: P.neck.y },
    { x: P.head.x - 8, y: P.head.y + 4 },
  ], C.text, 3.4, 2.9, 3.6);
  // 7) 头圆 3.4–3.9s
  add(circle(P.head.x, P.head.y, 16, 32), C.text, 3.2, 3.4, 3.9);
  // 8) 大嘴+喉囊（鹈鹕标志）3.7–4.4s
  add([
    { x: P.head.x + 10, y: P.head.y - 8 },
    { x: P.bill.x, y: P.bill.y },
    { x: P.throat.x + 18, y: P.throat.y + 20 },
    { x: P.head.x + 2, y: P.head.y + 15 },
    { x: P.head.x + 10, y: P.head.y - 8 },
  ], C.num, 3.4, 3.7, 4.4);
  // 9) 腿（髋→膝→脚踏）4.2–4.8s
  add([P.hip, P.kneeR, P.pedalR], C.text, 3.0, 4.2, 4.8);
  add([P.hip, P.kneeL, P.pedalL], C.dim, 2.6, 4.4, 4.9);
  // 10) 翅膀扶把 4.7–5.2s
  add([
    { x: P.hip.x + 18, y: P.hip.y - 10 },
    { x: P.wingTip.x - 28, y: P.wingTip.y + 16 },
    P.bars,
  ], C.text, 3.0, 4.7, 5.2);
  // 11) 尾羽 5.0–5.5s
  add([
    { x: P.hip.x - 20, y: P.hip.y - 20 },
    P.tail,
    { x: P.tail.x + 18, y: P.tail.y + 14 },
  ], C.dim, 2.6, 5.0, 5.5);
  return paths;
}
const PATHS = buildPaths();

// 按 local 比例截取路径前 N 点（连续渐进）
function drawPathPartial(ctx, path, local) {
  const u = K.clamp((local - path.t0) / (path.t1 - path.t0), 0, 1);
  if (u <= 0) return;
  const n = Math.max(2, Math.ceil(path.pts.length * u));
  ctx.beginPath();
  ctx.moveTo(path.pts[0].x, path.pts[0].y);
  for (let i = 1; i < n; i++) ctx.lineTo(path.pts[i].x, path.pts[i].y);
  ctx.strokeStyle = path.color;
  ctx.lineWidth = path.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}
// 填充型路径（身体/头/嘴）：按 u 渐进填色（alpha 随进度），避免半截穿帮
function fillWhenDone(ctx, path, local, fill) {
  const u = K.clamp((local - path.t0) / (path.t1 - path.t0), 0, 1);
  if (u <= 0) return;
  ctx.save();
  ctx.globalAlpha = u;
  ctx.beginPath();
  ctx.moveTo(path.pts[0].x, path.pts[0].y);
  for (let i = 1; i < path.pts.length; i++) ctx.lineTo(path.pts[i].x, path.pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

// ---------- 代码文本（真实 SVG 路径代码，语法高亮分词） ----------
const CODE_LINES = [
  { toks: [['<svg', 'kw'], [' viewBox=', 'fn'], ['"0 0 1000 1000"', 'str'], ['>', 'kw']], t: 0.3 },
  { toks: [['  <g', 'kw'], [' id=', 'fn'], ['"pelican"', 'str'], ['>', 'kw']], t: 0.5 },
  { toks: [['    <circle', 'kw'], [' cx=', 'fn'], ['"382"', 'num'], [' cy=', 'fn'], ['"622"', 'num'], [' r=', 'fn'], ['"78"', 'num'], [' />', 'kw']], t: 0.7 },
  { toks: [['    <circle', 'kw'], [' cx=', 'fn'], ['"618"', 'num'], [' cy=', 'fn'], ['"622"', 'num'], [' r=', 'fn'], ['"78"', 'num'], [' />', 'kw']], t: 0.9 },
  { toks: [['    <path', 'kw'], [' d=', 'fn'], ['"M382 622 L500 700 L618 622"', 'str'], [' />', 'kw']], t: 1.1 },
  { toks: [['    <path', 'kw'], [' d=', 'fn'], ['"M500 708 L466 742 L534 742 Z"', 'str'], [' />', 'kw']], t: 1.3 },
  { toks: [['    <ellipse', 'kw'], [' cx=', 'fn'], ['"482"', 'num'], [' cy=', 'fn'], ['"560"', 'num'], [' rx=', 'fn'], ['"76"', 'num'], [' ry=', 'fn'], ['"48"', 'num'], [' />', 'kw']], t: 1.5 },
  { toks: [['    <path', 'kw'], [' d=', 'fn'], ['"M512 530 Q560 480 592 452"', 'str'], [' />', 'kw']], t: 1.7 },
  { toks: [['    <circle', 'kw'], [' cx=', 'fn'], ['"592"', 'num'], [' cy=', 'fn'], ['"452"', 'num'], [' r=', 'fn'], ['"16"', 'num'], [' />', 'kw']], t: 1.9 },
  { toks: [['    <path', 'kw'], [' d=', 'fn'], ['"M602 444 L676 458 L622 486 Z"', 'str'], [' fill=', 'fn'], ['"#f7a45b"', 'str'], [' />', 'kw']], t: 2.1 },
  { toks: [['    <path', 'kw'], [' d=', 'fn'], ['"M470 570 L496 640 L534 660"', 'str'], [' />', 'kw']], t: 2.3 },
  { toks: [['    <path', 'kw'], [' d=', 'fn'], ['"M452 588 L422 552 L440 566"', 'str'], [' />', 'kw']], t: 2.5 },
  { toks: [['  </g>', 'kw']], t: 2.7 },
  { toks: [['</svg>', 'kw']], t: 2.9 },
  { toks: [['<!-- 鹈鹕测试 · 第 20 份答卷 -->', 'cmt']], t: 3.1 },
];
// AI 补全建议行（第 2 小节浮现，闪两下后被 Tab 接受落为正文）
// 注意：这些行不进 CODE_LINES（否则 drawGutterAndLines 会在 ghost 位置画正文，盖掉灰字）；
// drawAIHint 自己负责"ghost 灰字 → 被接受后落正文"的完整演出。
const AI_LINES = [
  { toks: [['    <animateTransform', 'kw'], [' attributeName=', 'fn'], ['"transform"', 'str'], [' type=', 'fn'], ['"rotate"', 'str']], t: 3.4, ai: true },
  { toks: [['      dur=', 'fn'], ['"1s"', 'str'], [' repeatCount=', 'fn'], ['"indefinite"', 'str'], [' />', 'kw']], t: 3.7, ai: true },
];
// ghost 文本（与 AI_LINES 第一行一致，供"被接受前"的灰字预览）
const AI_GHOST = '    <animateTransform attributeName="transform" type="rotate" dur="1s" />';
const LINE_H = 34, CODE_X = 120, CODE_Y = 150;

function drawCodeLine(ctx, toks, x, y, alpha, dx = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(dx, 0);
  ctx.font = `400 22px ${K.F.mono}`;
  ctx.textBaseline = 'middle';
  let cx = x;
  for (const [s, kind] of toks) {
    ctx.fillStyle = C[kind] || C.text;
    ctx.fillText(s, cx, y);
    cx += ctx.measureText(s).width;
  }
  ctx.restore();
}

// ---------- 编辑器框架 ----------
function drawEditor(ctx, local) {
  // 底
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, VW, VH);
  // 标题栏
  ctx.fillStyle = '#0d1114'; ctx.fillRect(0, 0, VW, 52);
  ctx.fillStyle = C.dim;
  ctx.font = `400 20px ${K.F.sans}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('PelicanIDE — pelican.svg', 24, 27);
  // 虚构标签页
  ctx.fillStyle = C.bg; ctx.fillRect(240, 12, 220, 40);
  ctx.fillStyle = C.text; ctx.font = `400 19px ${K.F.sans}`;
  ctx.fillText('pelican.svg', 262, 32);
  ctx.fillStyle = C.accent; ctx.fillRect(240, 48, 220, 3);
  // 窗口按钮（虚构：圆点，无真实 logo）
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#3a4650', '#3a4650', '#3a4650'][i];
    ctx.beginPath(); ctx.arc(VW - 40 - i * 30, 26, 7, 0, K.TAU); ctx.fill();
  }
  // 行号槽
  ctx.fillStyle = C.gutter; ctx.fillRect(0, 52, 96, VH - 52);
  // 分屏分隔
  ctx.fillStyle = '#232c34'; ctx.fillRect(1080, 52, 2, VH - 52);
  // 底部状态栏
  ctx.fillStyle = '#0d1114'; ctx.fillRect(0, VH - 40, VW, 40);
  const done = local >= 5.2;
  ctx.fillStyle = done ? C.accent : C.dim;
  ctx.font = `400 18px ${K.F.mono}`;
  ctx.fillText(done ? '✓ 编译完成 · 0 errors · 0 warnings' : `渲染中… ${Math.min(99, Math.round(local / 5.4 * 100))}%`, 24, VH - 20);
  ctx.fillStyle = C.dim;
  ctx.fillText('UTF-8   SVG 1.1   Ln 16, Col 42', 560, VH - 20);
  ctx.fillText('鹈鹕测试 · 2020s', VW - 260, VH - 20);
  // 进度条（底部状态栏上沿）
  const pw = VW * K.clamp(local / 5.4, 0, 1);
  ctx.fillStyle = done ? C.accent : '#2c3a44';
  ctx.fillRect(0, VH - 43, pw, 3);
}

function drawGutterAndLines(ctx, local) {
  const all = CODE_LINES;
  ctx.font = `400 22px ${K.F.mono}`;
  ctx.textBaseline = 'middle';
  for (let i = 0; i < all.length; i++) {
    const ln = all[i];
    const y = CODE_Y + i * LINE_H;
    if (y > VH - 60) break;
    // 行号
    const showLine = local >= ln.t - 0.15;
    if (showLine) {
      ctx.fillStyle = C.dim;
      ctx.textAlign = 'right';
      ctx.fillText(String(i + 1).padStart(2, ' '), 80, y);
      ctx.textAlign = 'left';
    }
    // 正文：每行 0.18s 淡入+右移
    const u = K.clamp((local - ln.t) / 0.18, 0, 1);
    if (u > 0) {
      const dx = (1 - K.easeOut(u)) * 14;
      drawCodeLine(ctx, ln.toks, CODE_X + dx, y, u);
    }
    // 当前行高亮（跟着最后出现的行）
    if (local >= ln.t && (i === all.length - 1 || local < all[i + 1].t)) {
      ctx.fillStyle = 'rgba(94,234,212,0.05)';
      ctx.fillRect(96, y - LINE_H / 2, 984, LINE_H);
    }
  }
  // 光标（最后一行末尾闪烁，0.5s 周期，确定性）
  const lastIdx = all.findIndex((l) => local < l.t) - 1;
  if (lastIdx >= 0 && local < 5.4) {
    const y = CODE_Y + lastIdx * LINE_H;
    const ln = all[lastIdx];
    let w = 0;
    ctx.font = `400 22px ${K.F.mono}`;
    for (const [s] of ln.toks) w += ctx.measureText(s).width;
    const blink = Math.floor(local * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = C.cursor;
      ctx.fillRect(CODE_X + w + 4, y - 12, 3, 24);
    }
  }
}

// AI 补全提示（第 2 小节：3.3s 在空出的第 16 行浮现灰字 ghost，闪两下，
// 4.25s 被 Tab 接受 → ghost 落为正文色并补出第二行 dur/repeatCount）
function drawAIHint(ctx, local) {
  if (local < 3.2 || local > 5.9) return;
  const y1 = CODE_Y + CODE_LINES.length * LINE_H;        // 第 16 行
  const y2 = y1 + LINE_H;                                 // 第 17 行
  const appear = K.window01(local, 3.3, 5.9, 0.1, 0.01);
  // 闪两下：3.5–3.65 与 3.8–3.95 亮，其余暗（确定性窗口；暗态 0.62 保证可读）
  const flash = (local >= 3.5 && local <= 3.65) || (local >= 3.8 && local <= 3.95) ? 1 : 0.62;
  const accepted = local >= 4.25;
  ctx.save();
  ctx.font = `italic 400 23px ${K.F.mono}`;
  ctx.textBaseline = 'middle';
  if (!accepted) {
    // ghost 灰字（闪烁）
    ctx.globalAlpha = appear * flash;
    ctx.fillStyle = C.ghost;
    ctx.fillText(AI_GHOST, CODE_X, y1);
    const tw = ctx.measureText(AI_GHOST).width;
    // Tab 键帽（虚构）
    ctx.globalAlpha = appear;
    ctx.fillStyle = '#1c262e';
    ctx.fillRect(CODE_X + tw + 20, y1 - 15, 70, 30);
    ctx.strokeStyle = '#4a5a66'; ctx.lineWidth = 1.5;
    ctx.strokeRect(CODE_X + tw + 20, y1 - 15, 70, 30);
    ctx.fillStyle = C.accent;
    ctx.font = `700 18px ${K.F.mono}`;
    ctx.fillText('Tab', CODE_X + tw + 38, y1 + 1);
    // ✦ AI 补全 标签
    ctx.fillStyle = '#8fa3b0';
    ctx.font = `600 19px ${K.F.sans}`;
    ctx.fillText('✦ AI 补全', CODE_X + tw + 104, y1 + 1);
  } else {
    // 被接受：ghost 落为正文色（高亮色），第二行 0.15s 后补出
    ctx.globalAlpha = appear;
    ctx.fillStyle = C.str;   // 字符串绿=已落正文
    ctx.fillText(AI_GHOST, CODE_X, y1);
    const u2 = K.clamp((local - 4.4) / 0.15, 0, 1);
    if (u2 > 0) {
      ctx.globalAlpha = appear * u2;
      ctx.fillStyle = C.fn;
      ctx.font = `400 22px ${K.F.mono}`;
      ctx.fillText('      dur="1s" repeatCount="indefinite" />', CODE_X, y2);
    }
    // Tab 键帽亮一拍（4.25–4.45）
    const ta = K.window01(local, 4.25, 4.45, 0.04, 0.1);
    if (ta > 0.01) {
      const tw = ctx.measureText(AI_GHOST).width;
      ctx.globalAlpha = ta;
      ctx.fillStyle = C.accent;
      ctx.fillRect(CODE_X + tw + 20, y1 - 15, 70, 30);
      ctx.fillStyle = '#0d1114';
      ctx.font = `700 18px ${K.F.mono}`;
      ctx.fillText('Tab', CODE_X + tw + 38, y1 + 1);
    }
  }
  ctx.restore();
}

// ---------- 预览面板（右侧） ----------
function drawPreview(ctx, local, global) {
  const PX = 1100, PY = 70, PW = VW - PX - 40, PH = VH - PY - 60;
  ctx.fillStyle = C.previewBg; ctx.fillRect(PX, PY, PW, PH);
  // 面板标题
  ctx.fillStyle = C.dim;
  ctx.font = `400 17px ${K.F.mono}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('预览 · SVG 实时渲染', PX + 16, PY + 22);
  // 点阵网格（精致感）
  ctx.fillStyle = C.grid;
  for (let gx = PX + 20; gx < PX + PW - 10; gx += 28) {
    for (let gy = PY + 44; gy < PY + PH - 10; gy += 28) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  // 预览内容：鹈鹕逐笔（与代码进度联动：代码行 t → 路径窗口已编码在 PATHS 里）
  ctx.save();
  const s = Math.min(PW / 1000, (PH - 60) / 1000) * 0.92;
  ctx.translate(PX + PW / 2, PY + 40 + (PH - 60) / 2);
  ctx.scale(s, s);
  ctx.translate(-500, -500);
  // 先填色层（身体/头/嘴，画完后才填，避免半截穿帮）
  fillWhenDone(ctx, PATHS[4], local, 'rgba(215,222,230,0.16)');   // 身体
  fillWhenDone(ctx, PATHS[6], local, 'rgba(215,222,230,0.16)');   // 头
  fillWhenDone(ctx, PATHS[7], local, 'rgba(247,164,91,0.30)');    // 嘴（橙）
  for (const p of PATHS) drawPathPartial(ctx, p, local);
  // 完成后：车轮开始转（编译完成的"活"感，用 global 时间，确定性）
  if (local >= 5.2) {
    const pw = pose(global);
    ctx.strokeStyle = C.fn; ctx.lineWidth = 2.4;
    for (const wl of [pw.wheelRear, pw.wheelFront]) {
      for (let i = 0; i < 6; i++) {
        const a = wl.a + (i / 6) * K.TAU;
        ctx.beginPath();
        ctx.moveTo(wl.x + Math.cos(a) * 12, wl.y + Math.sin(a) * 12);
        ctx.lineTo(wl.x + Math.cos(a) * (wl.r - 8), wl.y + Math.sin(a) * (wl.r - 8));
        ctx.stroke();
      }
    }
    // 完成徽标
    ctx.fillStyle = 'rgba(94,234,212,0.12)';
    ctx.beginPath(); ctx.roundRect(330, 780, 340, 56, 12); ctx.fill();
    ctx.fillStyle = C.accent;
    ctx.font = `600 26px ${K.F.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓ pelican.svg 已编译', 500, 810);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  // 面板边框
  ctx.strokeStyle = '#232c34'; ctx.lineWidth = 2;
  ctx.strokeRect(PX, PY, PW, PH);
}

// ---------- takeover 主钩子 ----------
export function takeover(ctx, local, global, env) {
  ctx.save();
  ctx.scale(env.VW / VW, env.VH / VH);
  drawEditor(ctx, local);
  drawGutterAndLines(ctx, local);
  drawPreview(ctx, local, global);
  drawAIHint(ctx, local);   // AI 补全最后画：Tab 键帽在代码区右端，不能被预览面板盖住
  ctx.restore();
}

// ---------- Outro 缩略（1000×1000 面板） ----------
export function draw(ctx, local, global, meta, env = {}) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 1000, 1000);
  ctx.fillStyle = C.gutter; ctx.fillRect(0, 0, 70, 1000);
  ctx.fillStyle = '#232c34'; ctx.fillRect(620, 0, 2, 1000);
  // 迷你代码行
  ctx.font = `400 17px ${K.F.mono}`;
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const y = 90 + i * 40;
    ctx.fillStyle = C.dim;
    ctx.textAlign = 'right';
    ctx.fillText(String(i + 1).padStart(2, ' '), 52, y);
    ctx.textAlign = 'left';
    const w = 120 + K.hash1(i * 7.3) * 300;
    ctx.fillStyle = i % 3 === 0 ? C.kw : i % 3 === 1 ? C.str : C.num;
    ctx.fillRect(90, y - 7, w, 14);
  }
  // 迷你预览：完整鹈鹕
  ctx.save();
  ctx.translate(810, 500); ctx.scale(0.30, 0.30); ctx.translate(-500, -500);
  fillWhenDone(ctx, PATHS[4], 99, 'rgba(215,222,230,0.16)');
  fillWhenDone(ctx, PATHS[6], 99, 'rgba(215,222,230,0.16)');
  fillWhenDone(ctx, PATHS[7], 99, 'rgba(247,164,91,0.30)');
  for (const p of PATHS) drawPathPartial(ctx, p, 99);
  ctx.restore();
  ctx.fillStyle = C.accent;
  ctx.font = `600 30px ${K.F.mono}`;
  ctx.fillText('✓ 20/20', 700, 940);
}

// ---------- 标题卡（统一三件套：中文名+英文名+年代，主调度在 takeover 之上叠加） ----------
export const title = null;