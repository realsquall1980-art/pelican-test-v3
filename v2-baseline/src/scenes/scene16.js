// 16 8-bit 像素游戏（1980s）：整屏接管。
// 横版过关画面：≤16 色有限调色板、≥32px 像素网格、整数对齐矩形绘制（无缩放平滑）。
// HUD：SCORE / 生命 / 关卡名「PELICAN STAGE 1-1」（全虚构，无马里奥/水管/蘑菇）。
// 梗：①跳坑（local 1.6 一次、2.6/3.2 两次，抛物线）②≈2.0 吃金币（金币消失+分数跳）
//     ③强拍 2.5 白字「1UP」弹出上移淡出（一次）。
// 时间量化 10fps（一切动画只依赖 q）；CRT 圆角边框 + 扫描线；视差两层背景。
import * as K from '../kit/index.js';

// ---------- 调色板（全画面只用这 11 色，≤16） ----------
export const PALETTE = [
  '#000000', // 0 黑（描边/文字/缝隙）
  '#ffffff', // 1 白（鹈鹕/云/HUD底/1UP）
  '#d82800', // 2 红（车座/生命心）
  '#6888ff', // 3 天蓝
  '#0058f8', // 4 远山深蓝
  '#00a800', // 5 山绿
  '#b53120', // 6 砖红（地面砖）
  '#7c1f0e', // 7 砖暗（砖缝/描边）
  '#fcfc00', // 8 黄（车轮/金币/问号砖）
  '#f87800', // 9 橙（鹈鹕嘴/脚）
  '#00c8c8', // 10 青（车架/点缀）
];
const [C_BLK, C_WHT, C_RED, C_SKY, C_HILL, C_GRN, C_BRK, C_DK, C_YLW, C_ORG, C_CYN] = PALETTE;

// ---------- 像素网格 ----------
const PX = 32;                          // 像素块尺寸（整数对齐，≥32px）
const COLS = Math.ceil(1920 / PX);      // 60
const ROWS = Math.ceil(1080 / PX);      // 34（末行被裁剪）
const GT = 24;                          // 地面顶行号（y=768，≈契约 GROUND_Y 0.72）

// 坑洞（世界列区间，左闭右开）——按相机曲线对齐跳落点
const PITS = [[21, 28], [36, 40], [42, 44]];
// 浮空砖（世界列区间，行号）+ 问号砖
const BRICKS = [[24, 28, 15], [33, 36, 15], [46, 50, 15]];
const QBLOCKS = [[34, 15]];
// 金币：世界列 31 行 13（正好在第一次跳坑的抛物线顶点嘴边），1.9–2.0 被吃掉
const COIN = { col: 31, row: 13, t0: 1.9, t1: 2.0 };

// ---------- 确定性工具 ----------
const frac = (v) => v - Math.floor(v);
function h1(n) { return frac(K.hash1(n) * 9973.13 + 1.7); }   // 稳定打散 [0,1)
const ease3 = K.easeInOut;

// 相机：0–4.5s 缓行，4.6–6s 加速（鹈鹕在 5.5s 左右从右缘骑出）
function cam(q) {
  return 30 * ease3(K.clamp(q / 4.5, 0, 1))
       + 20 * Math.pow(K.clamp((q - 4.6) / 1.4, 0, 1), 2);
}
const worldCol = (q) => 14 + cam(q);
const round2 = (v) => Math.round(v * 100) / 100;

// 三段跳坑（世界坐标对齐坑沿）：1.6–2.25 / 2.6–3.1 / 3.2–3.95，抛物线
const JUMPS = [[1.6, 2.25, 5.2], [2.6, 3.1, 4.6], [3.2, 3.95, 6.0]];
function jumpH(q) {
  let h = 0;
  for (const [a, b, hh] of JUMPS) {
    if (q >= a && q <= b) { const u = (q - a) / (b - a); h = Math.max(h, hh * 4 * u * (1 - u)); }
  }
  return h;
}
const scoreAt = (q) => (q >= 1.9 ? 150 : 0) + (q >= 2.5 ? 50 : 0);
const livesAt = (q) => 3 - (q >= 1.9 ? 1 : 0) + (q >= 2.5 ? 1 : 0);
const hudY = (q) => (Math.floor(q * 2) % 2 === 0 ? 0 : 2);   // HUD 30fps 弹跳（量化）
const spinA = (q) => Math.round((q * 180 / Math.PI) / 45) * (Math.PI / 45);  // 轮旋量化 45°

// ---------- 矩形/精灵 ----------
function R(ctx, col, row, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(col * PX), Math.round(row * PX), Math.round(w * PX), Math.round(h * PX));
}
function Rpx(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function RpxA(ctx, x, y, w, h, color, a) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  ctx.restore();
}
// 网格精灵：rows 字符串，键映射 PALETTE；(ax,row) 左上角，整数对齐
function sprite(ctx, ax, ay, rows, key, unit = PX) {
  for (let r = 0; r < rows.length; r++) {
    const rowStr = rows[r];
    let c = 0;
    while (c < rowStr.length) {
      const col = key[rowStr[c]];
      if (col) {
        let n = 1;
        while (c + n < rowStr.length && key[rowStr[c + n]] === col) n++;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(ax + c * unit), Math.round(ay + r * unit), Math.round(n * unit), unit);
        c += n;
      } else c++;
    }
  }
}
const KEY = { '.': null, B: C_BLK, W: C_WHT, R: C_RED, Y: C_YLW, O: C_ORG, C: C_CYN };

// 鹈鹕骑车精灵：18 列 × 18 行，锚点在底部中心偏左（col9,row18 = 两轮落地点之间）
function pelicanSprite(pedalF, wing) {
  // 车轮 5×5（黄圈+黑芯），后轮 c2-6、前轮 c12-16，圆心行 13-17
  const wheel = ['.YYY.', 'Y...Y', 'Y.B.Y', 'Y...Y', '.YYY.'];
  const body = [
    '..........B...........',
    '.........BWB..........',
    '........BWWBW.........',
    '.......BWWWWB.........',
    '......BWWWWWO.........',
    '.....BWWWWWWOO........',
    '..B.BWWWWWBOOOOO......',
    '..BBBBBBBBBOOOO.......',
    '..BWWWWWWWWBO.........',
    '..BWWWWWWWB...........',
    wing ? '.BWWWWWWWWWO........' : '.BWWWWWWWB..........',
    '.BWWWWWWWWWWB.........',
    '.BWWWWWWWWWWB.........',
    '..BWWWWWWWWWWB........',
    '...BBBBBBBBBBB........',
    '........O..O..........',
    pedalF ? '.......OO..O........' : '........O..OO.......',
    '.......CCC.CCC........',
  ];
  const rows = [];
  const grid = body.map((s) => s.split(''));
  const put = (r, c, ch) => { if (grid[r] && grid[r][c] !== undefined) grid[r][c] = ch; };
  const wl = wheel;
  // 轮子贴到第 13–17 行：后轮列 2–6，前轮列 12–16
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (wl[r][c] === 'Y') { put(13 + r, 2 + c, 'Y'); put(13 + r, 12 + c, 'Y'); }
    }
  }
  // 车架：青管连两轮心与座管（行 13 横管 + 斜管）
  for (let c = 5; c <= 13; c++) put(14, c, 'C');
  put(13, 9, 'C'); put(12, 9, 'C');            // 座管
  put(13, 7, 'C'); put(13, 11, 'C');           // 斜管补强
  // 车座红块（行 11 顶）
  put(11, 8, 'R'); put(11, 9, 'R');
  for (const s of grid) rows.push(s.join(''));
  return rows;
}

// ---------- 场景各层（只用 q） ----------
function skyBand(ctx) {
  Rpx(ctx, 0, 0, 1920, 1080, C_SKY);
  // 山丘带行 18–21
  Rpx(ctx, 0, 18 * PX, 1920, 4 * PX, C_HILL);
}
function drawHills(ctx, q) {
  // 视差两层：远山（慢）行 15–17，近山（快）行 14–17，量化滚动
  const offFar = Math.round(q * 12);        // px/帧步进
  const offNear = Math.round(q * 28);
  Rpx(ctx, 0, 15 * PX, 1920, 3 * PX, C_HILL);
  for (let c = -1; c <= COLS; c++) {
    const wf = c * PX + offFar;
    const x = ((wf % (COLS * PX)) + COLS * PX) % (COLS * PX) - PX;
    const k = c + Math.floor(q * 12 / PX);
    const hh = 1 + Math.floor(h1(k * 3.1) * 3);      // 远山高 1–3 格（行 15-hh..17）
    Rpx(ctx, x, (15 - hh + 1) * PX, PX, (hh) * PX + 3 * PX, C_HILL);
  }
  Rpx(ctx, 0, 14 * PX, 1920, 4 * PX, C_GRN);
  for (let c = -1; c <= COLS; c++) {
    const x = ((c * PX + offNear) % (COLS * PX) + COLS * PX) % (COLS * PX) - PX;
    const k = c + Math.floor(q * 28 / PX);
    const hh = 1 + Math.floor(h1(k * 7.7 + 40) * 3);  // 近山高 1–3 格（行 14-hh..）
    Rpx(ctx, x, (14 - hh) * PX, PX, hh * PX, C_GRN);
    Rpx(ctx, x, (14 - hh) * PX - PX * 0, PX, PX, C_GRN);
  }
  // 近山山脚压一条黑线（像素分层感）
  Rpx(ctx, 0, 18 * PX, 1920, 4, C_BLK);
}
function drawClouds(ctx, q) {
  // 云行 5（第三层最慢视差，量化 6px/帧）
  const off = Math.round(q * 6);
  const CLOUD = ['..WW..', '.WWWW.', 'WWWWWW'];
  for (let c = 0; c < COLS + 6; c++) {
    const k = c + Math.floor(q * 6 / PX);
    if (h1(k * 11.3 + 5) < 0.62) continue;
    const x = ((c * 3 * PX + off) % ((COLS + 6) * PX) + (COLS + 6) * PX) % ((COLS + 6) * PX) - 3 * PX;
    sprite(ctx, x, 5 * PX, CLOUD, KEY);
  }
}
function drawGround(ctx, q) {
  const camPx = worldCol(q) * PX;
  for (let sc = -2; sc < COLS + 2; sc++) {
    const wcf = sc + camPx / PX;
    const k = Math.floor(wcf + 0.5);
    let inPit = false;
    for (const [a, b] of PITS) if (k >= a && k < b) { inPit = true; break; }
    if (inPit) continue;                         // 坑洞：露出天蓝
    // 砖面 2×2 棋盘 + 黑缝（缝宽 PX/4，整数）
    R(ctx, sc - (wcf - k), GT, 1, 1, (k % 2 === 0) ? C_BRK : C_DK);
    Rpx(ctx, Math.round((sc - (wcf - k)) * PX), GT * PX, PX, 8, C_WHT);   // 砖顶高光
    for (let r = GT + 1; r < ROWS; r++) {
      Rpx(ctx, Math.round((sc - (wcf - k)) * PX), r * PX, PX, PX, ((k + r) % 2 === 0) ? C_BRK : C_DK);
    }
  }
  // 浮空砖 + 问号砖（世界列，随相机走）
  for (const [a, b, row] of BRICKS) {
    for (let c = a; c < b; c++) {
      const sc = c - camPx / PX;
      R(ctx, sc, row, 1, 1, C_BRK);
      Rpx(ctx, Math.round(sc * PX), row * PX, PX, 8, C_WHT);
      Rpx(ctx, Math.round(sc * PX), row * PX, 6, PX, C_BLK);
      Rpx(ctx, Math.round(sc * PX) + PX - 6, row * PX, 6, PX, C_BLK);
    }
  }
  for (const [qc, row] of QBLOCKS) {
    const sc = qc - camPx / PX;
    R(ctx, sc, row, 1, 1, C_YLW);
    Rpx(ctx, Math.round(sc * PX), row * PX, PX, 6, C_BLK);
    Rpx(ctx, Math.round(sc * PX), (row + 1) * PX - 6, PX, 6, C_BLK);
    Rpx(ctx, Math.round(sc * PX), row * PX, 6, PX, C_BLK);
    Rpx(ctx, Math.round(sc * PX) + PX - 6, row * PX, 6, PX, C_BLK);
    Rpx(ctx, Math.round(sc * PX) + 11, row * PX + 8, 10, 6, C_BLK);      // 问号
    Rpx(ctx, Math.round(sc * PX) + 17, row * PX + 13, 6, 6, C_BLK);
    Rpx(ctx, Math.round(sc * PX) + 13, row * PX + 18, 6, 6, C_BLK);
  }
}
function drawCoin(ctx, q) {
  if (q >= COIN.t1) return;                       // 被吃掉
  const camPx = worldCol(q) * PX;
  const x = COIN.col * PX - camPx;
  const blink = Math.floor(q * 4) % 2;            // 闪动（量化）
  const COIN_S = blink ? ['.YYY.', 'YYYYY', 'YYYYY', 'YYYYY', '.YYY.'] : ['.Y.Y.', '..Y..', '..Y..', '..Y..', '.Y.Y.'];
  const w = blink ? 5 : 5;
  const yb = Math.round(Math.sin(q * 4) * 4) * 2; // 悬浮微动（±8px 量化）
  sprite(ctx, x, COIN.row * PX + yb, COIN_S, KEY);
  if (q >= COIN.t0) {                             // 入口帧：星屑爆闪
    Rpx(ctx, Math.round(x - 18), COIN.row * PX - 14, 12, 12, C_WHT);
    Rpx(ctx, Math.round(x + w * PX + 8), COIN.row * PX + 40, 12, 12, C_WHT);
    Rpx(ctx, Math.round(x + 70), COIN.row * PX - 22, 8, 8, C_WHT);
  }
}
function drawPelican(ctx, q) {
  const x = Math.round(worldCol(q) * PX);
  const lift = Math.round(jumpH(q) * PX);
  const baseY = (GT + 2) * PX - lift;             // 脚踩地面行
  const pedalF = Math.floor(q * 2) % 2 === 0;     // 脚踏 2 帧
  const wing = Math.floor(q) % 2 === 0;
  const rows = pelicanSprite(pedalF, wing);
  const SPR_W = 20 * PX, SPR_H = 18 * PX;
  if (lift > 0) {                                  // 空中落影
    RpxA(ctx, x - 9 * PX, GT * PX, 12 * PX, 16, 'rgba(0,0,0,0.35)', 1);
    RpxA(ctx, x - 8 * PX, GT * PX + 16, 10 * PX, 8, 'rgba(0,0,0,0.35)', 1);
  }
  sprite(ctx, x - 9 * PX, baseY - SPR_H, rows, KEY);
  return { x, baseY, top: baseY - SPR_H };
}
function drawHUD(ctx, q) {
  const yb = hudY(q);
  Rpx(ctx, 0, 0, 1920, 100, C_WHT);               // 浅色 HUD 条
  Rpx(ctx, 0, 100 - 6, 1920, 6, C_BLK);
  ctx.save();
  ctx.translate(0, yb);
  ctx.font = '700 34px "Courier New",monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = C_BLK;
  ctx.fillText('SCORE', 64, 44);
  ctx.fillStyle = C_CYN;
  ctx.fillText(String(scoreAt(q)).padStart(6, '0'), 64 + ctx.measureText('SCORE').width + 24, 44);
  ctx.textAlign = 'center';
  ctx.fillStyle = C_BLK;
  ctx.fillText('PELICAN STAGE 1-1', 960, 44);
  // 生命像素心（数量随吃币/1UP 变化）
  ctx.textAlign = 'left';
  ctx.fillStyle = C_BLK;
  ctx.fillText('LIVES', 1540, 44);
  const HEART = ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'];
  const lv = livesAt(q);
  for (let i = 0; i < lv; i++) sprite(ctx, 1640 + i * 72, 24, HEART, KEY, 12);
  ctx.restore();
}
function drawOneUp(ctx, q) {
  // 强拍 2.5 起，2.5–2.9：白字 1UP 上移淡出（一次，量化）
  const win = K.window01(q, 2.5, 2.95, 0.15, 0.35);
  if (win <= 0.003) return;
  const step = Math.floor(K.clamp((q - 2.5) / 0.45, 0, 1) * 4);   // 上移 4 档
  const alpha = 1 - step * 0.22;
  ctx.save();
  ctx.globalAlpha = K.clamp(alpha, 0, 1);
  ctx.font = '700 56px "Courier New",monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = C_BLK;
  ctx.fillText('1UP', 960 + 6, 560 - step * 28 + 6);
  ctx.fillStyle = C_WHT;
  ctx.fillText('1UP', 960, 560 - step * 28);
  ctx.restore();
}
function drawCRT(ctx) {
  // 扫描线（每 64px 一条）+ 轻微暗角 + 四周黑边
  ctx.save();
  ctx.globalAlpha = 0.16; ctx.fillStyle = C_BLK;
  for (let y = 0; y < 1080; y += 64) ctx.fillRect(0, y, 1920, 26);
  ctx.globalAlpha = 0.25;
  const g = ctx.createRadialGradient(960, 540, 420, 960, 540, 1150);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
  ctx.restore();
  ctx.fillStyle = C_BLK;
  ctx.fillRect(0, 0, 1920, 16); ctx.fillRect(0, 1064, 1920, 16);
  ctx.fillRect(0, 0, 16, 1080); ctx.fillRect(1904, 0, 16, 1080);
}

// ---------- 主钩子 ----------
export function takeover(ctx, local, global, env) {
  const q = Math.floor(local * 10) / 10;           // 画面内时间量化 10fps
  ctx.fillStyle = '#000'; ctx.fillRect(0, env.VW ? -60 : -60, env.VW + 120, env.VH + 120); // 边带兜底
  ctx.save();
  ctx.beginPath(); ctx.roundRect(16, 16, env.VW - 32, env.VH - 32, 56); ctx.clip();  // CRT 圆角屏
  skyBand(ctx);
  drawClouds(ctx, q);
  drawHills(ctx, q);
  drawGround(ctx, q);
  drawCoin(ctx, q);
  drawPelican(ctx, q);
  drawOneUp(ctx, q);
  drawHUD(ctx, q);
  drawCRT(ctx);
  ctx.restore();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, env.VW, 16); ctx.fillRect(0, env.VH - 16, env.VW, 16);   // 圆角外黑角
  ctx.fillRect(0, 0, 16, env.VH); ctx.fillRect(env.VW - 16, 0, 16, env.VH);
}

// Outro 缩略图：1000×1000 迷你关卡
export function draw(ctx, local, global, meta, env = {}) {
  const q = Math.floor(local * 10) / 10;
  ctx.fillStyle = C_SKY; ctx.fillRect(0, 0, 1000, 1000);
  ctx.fillStyle = C_GRN; ctx.fillRect(0, 520, 1000, 60);
  ctx.fillStyle = C_BRK; ctx.fillRect(0, 580, 1000, 60);
  ctx.fillStyle = C_DK; ctx.fillRect(0, 640, 1000, 360);
  ctx.fillStyle = C_BLK; ctx.fillRect(300, 580, 120, 420);   // 坑
  ctx.fillStyle = C_SKY; ctx.fillRect(310, 590, 100, 410);
  const rows = pelicanSprite(Math.floor(q * 2) % 2 === 0, false);
  sprite(ctx, 430, 300, rows, KEY, 26);
  const HEART = ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'];
  sprite(ctx, 60, 60, HEART, KEY, 22);
  ctx.font = '700 58px "Courier New",monospace'; ctx.fillStyle = C_WHT;
  ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  ctx.fillText('8-BIT', 940, 48);
  ctx.textAlign = 'left';
}

// ---------- 标题卡（统一三件套：中文名+英文名+年代，主调度在 takeover 之上叠加） ----------
// 16/17/18/20 为整屏接管版块，画面本身不带标题卡，由 main.js drawTitleCard 统一叠加。
export const title = null;
