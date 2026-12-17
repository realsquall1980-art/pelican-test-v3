// 07 玛雅抄本（约1200）
// 树皮纸（amatl）折页抄本摊开的一页：土黄底、黑红分格（cartouche）、神兽/羽蛇/脚符号。
// 梗：右格用玛雅点横数字记"踏板圈数"——第2小节每拍加一条横（13→18→23→28→33，全落强拍），
//     红色手形符号每拍"记录"一下；3.75–4.25 记满溢出（33 的数字格顶破分格线）。
// 铁律自查：只用 hash1/mulberry32 播种，无 Math.random / 时间 API / 跨帧闭包状态。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

const INK = '#241a12';            // 抄本墨黑
const RED = '#a72c1d';            // 玛雅赭红
const RED_DARK = '#7e1f14';

const rnd = (i) => K.hash1(i * 13.73 + 4.21);

// ---------- 抄本页底与折页 ----------
function amatl(ctx, open, local) {
  // 树皮纸底：土黄 + 低频斑驳 + 纤维
  K.ground(ctx, 1000, 1000, {
    base: '#c9a468', mottle: '#b28a4e', mottleA: 0.30,
    grain: '#6b5030', grainA: 0.10, seed: 21,
  });
  const L = K.lerp(320, 84, open), R = 946, T = 72, B = 730;
  // 纤维：横向为主 + 少量纵向（树皮捶打纹）
  ctx.save(); ctx.strokeStyle = '#8a6836'; ctx.lineWidth = 1.4;
  const n = K.mulberry32(77);
  for (let i = 0; i < 150; i++) {
    const x = L + n() * (R - L), y = T + n() * (B - T), len = 24 + n() * 80;
    ctx.globalAlpha = 0.05 + n() * 0.07;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (n() - 0.5) * 5); ctx.stroke();
  }
  for (let i = 0; i < 44; i++) {
    const x = L + n() * (R - L), y = T + n() * (B - T), len = 14 + n() * 40;
    ctx.globalAlpha = 0.04 + n() * 0.05;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (n() - 0.5) * 5, y + len); ctx.stroke();
  }
  ctx.restore();
  // 页面边缘（手撕感）
  K.penPath(ctx, [[L, T], [R, T - 4], [R + 3, B], [L, B + 2]], { color: '#7a5a2e', width: 3, amp: 2.4, seed: 31, passes: 1 });
  // 撕掉的薄层残迹（横向淡痕）
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#e6cd9a';
  for (let i = 0; i < 6; i++) {
    const y = T + rnd(i * 17 + 3) * (B - T);
    ctx.fillRect(L + 10, y, (R - L) * (0.16 + rnd(i) * 0.3), 3 + rnd(i + 9) * 4);
  }
  ctx.restore();

  // 左缘折页层叠：风琴折随 open 展平，露出的背后各页
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const w0 = L - (2 + i) * 20 * open;      // 每层向左叠
    const x0 = Math.max(2 + i * 10, w0 - 18);
    ctx.fillStyle = i % 2 ? 'rgba(96,66,32,0.55)' : 'rgba(150,112,58,0.75)';
    ctx.beginPath();
    ctx.moveTo(x0, T + 16 + i * 10); ctx.lineTo(L - i * 3, T + 4 + i * 8);
    ctx.lineTo(L - i * 3, B - 2 - i * 8); ctx.lineTo(x0, B - 18 - i * 10);
    ctx.closePath(); ctx.fill();
    K.penLine(ctx, x0, T + 16 + i * 10, x0, B - 18 - i * 10, { color: '#3a2814', width: 2, amp: 1.2, seed: 40 + i, passes: 1 });
  }
  // 折脊高光 + 页底投影
  ctx.globalAlpha = 0.35; ctx.strokeStyle = '#e8d3a4'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(L - 2, T + 6); ctx.lineTo(L - 2, B - 4); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(40,26,12,0.25)';
  ctx.fillRect(L, 0, 16, 1000);
  K.vignette(ctx, 1000, 1000, 0.30, 'rgba(50,30,12,');
}

// ---------- 神符分格（cartouche） ----------
function cartouche(ctx, x, y, w, h, seed, { rad = 14 } = {}) {
  ctx.save();
  ctx.fillStyle = 'rgba(167,44,29,0.07)';
  ctx.beginPath(); ctx.roundRect(x + 7, y + 7, w - 14, h - 14, Math.max(2, rad - 6)); ctx.fill();
  const opt = { color: INK, width: 6, amp: 1.5, seed, passes: 2 };
  K.penLine(ctx, x, y, x + w, y, opt);
  K.penLine(ctx, x + w, y, x + w, y + h, { ...opt, seed: seed + 3 });
  K.penLine(ctx, x + w, y + h, x, y + h, { ...opt, seed: seed + 6 });
  K.penLine(ctx, x, y + h, x, y, { ...opt, seed: seed + 9 });
  ctx.strokeStyle = RED; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.85;
  K.penLine(ctx, x + 10, y + 10, x + w - 10, y + 10, { color: RED, width: 2.4, amp: 1.2, seed: seed + 12, passes: 1 });
  K.penLine(ctx, x + w - 10, y + 10, x + w - 10, y + h - 10, { color: RED, width: 2.4, amp: 1.2, seed: seed + 13, passes: 1 });
  K.penLine(ctx, x + w - 10, y + h - 10, x + 10, y + h - 10, { color: RED, width: 2.4, amp: 1.2, seed: seed + 14, passes: 1 });
  K.penLine(ctx, x + 10, y + h - 10, x + 10, y + 10, { color: RED, width: 2.4, amp: 1.2, seed: seed + 15, passes: 1 });
  ctx.globalAlpha = 1; ctx.fillStyle = INK;
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) ctx.fillRect(cx - 5, cy - 5, 10, 10);
  ctx.restore();
}

// ---------- 分格内容（红色线条的神符） ----------
function spiral(ctx, cx, cy, r0, turns, dir = 1) {
  ctx.beginPath();
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const a = dir * (i / N) * turns * K.TAU;
    const r = r0 * (1 - i / N * 0.82);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
}

function deityMask(ctx, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineJoin = 'round';
  // 神面轮廓（圆角方框）
  ctx.fillStyle = 'rgba(167,44,29,0.16)'; ctx.strokeStyle = RED_DARK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-64, -64, 128, 128, 26); ctx.fill(); ctx.stroke();
  // 头冠：三条卷羽
  ctx.strokeStyle = RED; ctx.lineWidth = 4.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-36 + i * 36, -64);
    ctx.quadraticCurveTo(-30 + i * 36, -104 - i * 6, -6 + i * 36, -96);
    ctx.stroke();
    spiral(ctx, -4 + i * 36, -96, 9, 1.4, i % 2 ? 1 : -1);
  }
  // 眼：涡卷
  for (const ex of [-30, 26]) {
    ctx.beginPath(); ctx.moveTo(ex - 16, -22); ctx.quadraticCurveTo(ex, -40, ex + 16, -22);
    ctx.quadraticCurveTo(ex, -8, ex - 16, -22); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex, -23, 5, 0, K.TAU); ctx.fill();
  }
  // 鼻钩
  ctx.strokeStyle = RED; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-2, -16); ctx.quadraticCurveTo(14, 2, -2, 10); ctx.stroke();
  // 蟠虺纹嘴 + 两枚方牙
  ctx.beginPath(); ctx.moveTo(-44, 30); ctx.lineTo(44, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-44, 44); ctx.quadraticCurveTo(0, 58, 44, 44); ctx.stroke();
  ctx.fillStyle = '#efe0c2'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  for (const tx of [-30, -8, 14, 32]) { ctx.beginPath(); ctx.rect(tx, 31, 12, 11); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

function featherSerpent(ctx, x0, x1, cy, amp, seed) {
  ctx.save(); ctx.lineCap = 'round';
  const w = x1 - x0, N = 40;
  const px = (u) => x0 + u * w;
  const py = (u) => cy + Math.sin(u * K.TAU * 1.35 + seed) * amp;
  // 蛇身（双线：墨 + 红）
  for (const [col, lw, oy] of [[INK, 5, -6], [RED, 5, 6]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i <= N; i++) { const u = i / N; i ? ctx.lineTo(px(u), py(u) + oy) : ctx.moveTo(px(u), py(u) + oy); }
    ctx.stroke();
  }
  // 鳞节横档
  ctx.strokeStyle = 'rgba(36,26,18,0.7)'; ctx.lineWidth = 2.6;
  for (let k = 2; k < N - 4; k += 4) {
    const u = k / N; ctx.beginPath(); ctx.moveTo(px(u), py(u) - 5); ctx.lineTo(px(u), py(u) + 5); ctx.stroke();
  }
  // 羽冠簇
  for (let k = 3; k < N - 6; k += 6) {
    const u = k / N, fx2 = px(u), fy2 = py(u) - 6;
    ctx.strokeStyle = RED; ctx.lineWidth = 3.4;
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath(); ctx.moveTo(fx2, fy2);
      ctx.quadraticCurveTo(fx2 + f * 10 - 8, fy2 - 22, fx2 + f * 16 - 10, fy2 - 34); ctx.stroke();
    }
  }
  // 头（张口吐信的蛇头）
  const hx = x1 - 26, hy = py(1) + 0;
  ctx.fillStyle = 'rgba(167,44,29,0.2)'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hx - 22, hy - 18); ctx.quadraticCurveTo(hx + 26, hy - 26, hx + 34, hy - 2);
  ctx.quadraticCurveTo(hx + 16, hy + 2, hx - 4, hy + 14); ctx.quadraticCurveTo(hx - 24, hy + 8, hx - 22, hy - 18);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx + 4, hy - 10, 4, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx + 20, hy + 2); ctx.lineTo(hx + 44, hy + 10); ctx.lineTo(hx + 36, hy + 16); ctx.stroke();
  ctx.restore();
}

function footGlyph(ctx, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.strokeStyle = RED_DARK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(167,44,29,0.18)';
  ctx.beginPath();                                  // 脚底轮廓
  ctx.moveTo(-52, 26); ctx.quadraticCurveTo(-60, -6, -34, -22);
  ctx.quadraticCurveTo(4, -38, 44, -24); ctx.quadraticCurveTo(60, -14, 52, 4);
  ctx.quadraticCurveTo(30, 26, -52, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = RED;                              // 五趾
  const toes = [[50, -18, 7], [34, -28, 6], [16, -32, 5.4], [0, -32, 4.6], [-14, -30, 4]];
  for (const [tx, ty, tr] of toes) { ctx.beginPath(); ctx.arc(tx, ty, tr, 0, K.TAU); ctx.fill(); }
  spiral(ctx, -26, 2, 13, 1.5, 1);                  // 脚跟涡纹
  ctx.restore();
}

// ---------- 点横数字（点=1、横=5，竖排） ----------
function drawNumberBar(ctx, x, y, w, h, g) {
  const ww = w * g;
  ctx.save();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x - ww / 2, y - h / 2, ww, h, 5); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.roundRect(x - ww / 2, y - h / 2, ww, h, 5); ctx.stroke();
  ctx.restore();
}
function drawNumberDot(ctx, x, y, r, g) {
  ctx.save(); ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x, y, r * g, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(167,44,29,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r * g + 3.2, 0, K.TAU); ctx.stroke();
  ctx.restore();
}
// 计数：2.0–4.0 每拍 +5（跳一条横，全落强拍）；3.5 起=33，数字溢出分格（记满）
function countValue(local) {
  if (local < 2) return 13;
  return 13 + 5 * K.clamp(Math.floor((local - 2) / 0.5 + 1e-6), 0, 4);
}
function countCell(ctx, local, x, y, w, h) {
  const cx = x + w * 0.58;
  // 题签：竖排（玛雅字形列风），放左上，给数字溢出留顶边
  K.text(ctx, '踏', x + 36, y + 46, { size: 26, fam: K.F.serif, weight: 700, color: RED_DARK, align: 'center' });
  K.text(ctx, '板', x + 36, y + 86, { size: 26, fam: K.F.serif, weight: 700, color: RED_DARK, align: 'center' });
  K.text(ctx, '圈', x + 36, y + 126, { size: 26, fam: K.F.serif, weight: 700, color: RED_DARK, align: 'center' });
  K.text(ctx, '数', x + 36, y + 166, { size: 26, fam: K.F.serif, weight: 700, color: RED_DARK, align: 'center' });

  const bars = countValue(local) / 5 | 0, dots = countValue(local) % 5;
  const barW = 132, barH = 20, gap = 10, dotR = 10, dotGap = 24;
  const baseY = y + h - 26;                         // 最底一条横的中心
  const overTop = y + 6;                            // 分格上沿（溢出判定线）

  // 横：j=0,1 初始；j>=2 的出生时刻=强拍 2.0+(j-2)*0.5
  for (let j = 0; j < bars; j++) {
    const birth = j < 2 ? 0 : 2 + (j - 2) * 0.5;
    const g = j < 2 ? 1 : 0.4 + 0.6 * K.easeOut(K.clamp((local - birth) / 0.3, 0, 1));
    drawNumberBar(ctx, cx, baseY - j * (barH + gap), barW, barH, g);
  }
  // 点：恒为 3
  const dotsY = baseY - bars * (barH + gap) - 8;
  for (let d = 0; d < dots; d++) drawNumberDot(ctx, cx, dotsY - d * dotGap, dotR, 1);

  // 记满溢出：顶部越线 + 墨迹溅点
  const topY = dotsY - (dots - 1) * dotGap - dotR;
  const overflow = K.clamp((overTop - topY) / 34, 0, 1);
  if (overflow > 0.02) {
    ctx.save(); ctx.fillStyle = RED; ctx.globalAlpha = 0.5 + 0.5 * overflow;
    for (let i = 0; i < 9; i++) {
      const sx = cx - 70 + rnd(i * 3 + 1) * 140, sy = y - 4 - rnd(i * 7 + 2) * 26;
      ctx.beginPath(); ctx.arc(sx, sy, 1.6 + rnd(i + 40) * 2.6, 0, K.TAU); ctx.fill();
    }
    ctx.restore();
  }
  return { stackX: cx, stackRight: cx + barW / 2 };
}

// 玛雅风红手形"记录"符号（fingers 指向 stack，press = 向左按下的位移）
function handMark(ctx, x, y, s, press, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2 - 0.1); ctx.scale(s, s);
  ctx.globalAlpha *= K.clamp(alpha, 0, 1);
  ctx.translate(0, -press);   // 局部 -y = 页面左（stack 方向）：按下时朝数字压过去
  ctx.fillStyle = 'rgba(167,44,29,0.85)'; ctx.strokeStyle = RED_DARK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-20, -6, 42, 40, 10); ctx.fill(); ctx.stroke();   // 掌
  for (let i = 0; i < 4; i++) {                                                    // 四指
    ctx.save(); ctx.rotate((i - 1.5) * 0.1);
    ctx.beginPath(); ctx.roundRect(-6, -52 + Math.abs(i - 1.5) * 5, 12, 48, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.save(); ctx.rotate(-1.15);                                                   // 拇指
  ctx.beginPath(); ctx.roundRect(-4, -40, 11, 34, 5.5); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
}

// ---------- 面板中央格：玛雅线描鹈鹕骑车（格内自画的神符版） ----------
function mayaLines(ctx, st, { bodyFill = true, glyph = false } = {}) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 车轮：墨环 + 红内环 + 红辐条
  for (const w of [st.wheelRear, st.wheelFront]) {
    K.penCircle(ctx, w.x, w.y, w.r, { color: INK, width: 9, amp: 1.6, seed: 5 + w.x });
    K.penCircle(ctx, w.x, w.y, w.r - 13, { color: RED, width: 3.5, amp: 1.2, seed: 9 + w.x });
    ctx.strokeStyle = RED; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = w.a + (i / 4) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + Math.cos(a) * (w.r - 8), w.y + Math.sin(a) * (w.r - 8)); ctx.stroke();
    }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(w.x, w.y, 6, 0, K.TAU); ctx.fill();
  }
  // 车架 + 曲柄（墨线）
  ctx.strokeStyle = INK; ctx.lineWidth = 8;
  for (const [a, b] of st.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(st.pedalL.x, st.pedalL.y); ctx.lineTo(st.crank.x, st.crank.y); ctx.lineTo(st.pedalR.x, st.pedalR.y); ctx.stroke();
  // 腿（髋→膝→踏）
  ctx.lineWidth = 7;
  for (const [ped, knee] of [[st.pedalR, st.kneeR], [st.pedalL, st.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(st.hip.x, st.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  // 身体：轮廓 + 赭红填色 + 背部涡卷
  const bx = st.hip.x + 8, by = st.hip.y - 34;
  ctx.beginPath(); ctx.ellipse(bx, by, 74, 46, -0.12, 0, K.TAU);
  if (bodyFill) { ctx.fillStyle = 'rgba(167,44,29,0.30)'; ctx.fill(); }
  ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
  ctx.strokeStyle = RED; ctx.lineWidth = 4;
  spiral(ctx, bx - 30, by - 18, 20, 1.6, -1);
  ctx.beginPath(); ctx.moveTo(bx - 46, by + 10); ctx.quadraticCurveTo(bx, by + 24, bx + 44, by + 8); ctx.stroke();
  // 颈 + 头 + 鹈鹕大嘴（喉囊带红线纹）
  ctx.strokeStyle = INK; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(bx + 30, by - 26);
  ctx.quadraticCurveTo(st.neck.x - 16, st.neck.y + 24, st.head.x - 8, st.head.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(st.head.x, st.head.y, 15, 0, K.TAU);
  if (bodyFill) { ctx.fillStyle = 'rgba(167,44,29,0.25)'; ctx.fill(); }
  ctx.lineWidth = 6; ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(st.head.x + 8, st.head.y - 7);
  ctx.lineTo(st.bill.x, st.bill.y);
  ctx.quadraticCurveTo(st.throat.x + 16, st.throat.y + (glyph ? 20 : 16), st.head.x + 2, st.head.y + 14);
  ctx.stroke();
  ctx.strokeStyle = RED; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(st.head.x + 12, st.head.y + 12);
  ctx.quadraticCurveTo(st.throat.x, st.throat.y + (glyph ? 12 : 8), st.bill.x - 8, st.bill.y + 2); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(st.head.x + 2, st.head.y - 4, 2.8, 0, K.TAU); ctx.fill();
  // 头顶神符卷须
  ctx.strokeStyle = RED; ctx.lineWidth = 4;
  spiral(ctx, st.head.x - 12, st.head.y - 16, 12, 1.4, -1);
  // 翼扶把
  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bx + 18, by - 6);
  ctx.quadraticCurveTo(st.wingTip.x - 26, st.wingTip.y + 14, st.bars.x, st.bars.y); ctx.stroke();
  // 尾羽
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(st.tail.x, st.tail.y); ctx.lineTo(st.tail.x - 30, st.tail.y - 10);
  ctx.moveTo(st.tail.x, st.tail.y + 6); ctx.lineTo(st.tail.x - 32, st.tail.y + 2); ctx.stroke();
  ctx.restore();
}

// ---------- 主绘制 ----------
const CELLS = {
  deity:   { x: 112, y: 104, w: 258, h: 168 },
  serpent: { x: 396, y: 104, w: 522, h: 168 },
  peli:    { x: 112, y: 300, w: 486, h: 262 },
  count:   { x: 624, y: 300, w: 294, h: 262 },
  foot:    { x: 112, y: 590, w: 258, h: 110 },
  date:    { x: 396, y: 590, w: 258, h: 110 },
  row:     { x: 680, y: 590, w: 238, h: 110 },
};

export function draw(ctx, local, global, meta, env = {}) {
  const open = K.easeOut(K.clamp(local / 1.2, 0, 1));       // 折页展开（进场）
  amatl(ctx, open, local);

  const cellA = (k) => K.clamp((local - 0.25 - k * 0.28) / 0.5, 0, 1);   // 分格依次浮现

  // 分格框（依次出现）
  const cells = [CELLS.deity, CELLS.serpent, CELLS.peli, CELLS.count, CELLS.foot, CELLS.date, CELLS.row];
  cells.forEach((c, i) => {
    const a = cellA(i + 1);
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    cartouche(ctx, c.x, c.y, c.w, c.h, 100 + i * 17);
    ctx.restore();
  });

  ctx.save(); ctx.globalAlpha = cellA(1);
  deityMask(ctx, CELLS.deity.x + CELLS.deity.w / 2, CELLS.deity.y + CELLS.deity.h / 2 + 8, 0.92);
  ctx.restore();

  ctx.save(); ctx.globalAlpha = cellA(2);
  featherSerpent(ctx, CELLS.serpent.x + 26, CELLS.serpent.x + CELLS.serpent.w - 18, CELLS.serpent.y + 96, 30, 1.2);
  ctx.restore();

  // 中格：玛雅线条鹈鹕骑车（缩微，踩拍）
  ctx.save(); ctx.globalAlpha = cellA(3);
  const pc = { x: CELLS.peli.x + CELLS.peli.w / 2, y: CELLS.peli.y + CELLS.peli.h / 2 };
  // 神符地线：鹈鹕脚下的红带（抄本里的"地面"）
  ctx.fillStyle = 'rgba(167,44,29,0.22)';
  ctx.fillRect(CELLS.peli.x + 22, pc.y + 118, CELLS.peli.w - 44, 12);
  ctx.translate(pc.x, pc.y); ctx.scale(0.66, 0.66); ctx.translate(-500, -550);
  const pSt = pose(K.clamp(local, 0, 6));
  mayaLines(ctx, pSt, { glyph: true });
  ctx.restore();
  // 神符底：鹈鹕头顶一个红涡卷（日符号，格内坐标）+ 右下小涡纹
  ctx.save(); ctx.globalAlpha = cellA(3);
  ctx.strokeStyle = RED; ctx.lineWidth = 5; ctx.lineCap = 'round';
  spiral(ctx, CELLS.peli.x + 60, CELLS.peli.y + 56, 24, 1.6, 1);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(CELLS.peli.x + 60, CELLS.peli.y + 56, 4.5, 0, K.TAU); ctx.fill();
  spiral(ctx, CELLS.peli.x + CELLS.peli.w - 52, CELLS.peli.y + CELLS.peli.h - 38, 16, 1.4, -1);
  ctx.restore();

  // 计数格
  ctx.save(); ctx.globalAlpha = cellA(4);
  const cc = CELLS.count;
  const info = countCell(ctx, local, cc.x, cc.y, cc.w, cc.h);
  // 手形：进场悬停；2.0–4.25 每拍按下去记录；4.5 后静止（6.0 干净退出）
  let press = 0;
  if (local >= 2) {
    const b = Math.min(4, Math.floor((local - 2) / 0.5));
    const bt = 2 + b * 0.5;
    const u = K.clamp((local - bt) / 0.42, 0, 1);
    press = Math.sin(Math.PI * u) * 42;
  }
  const handIn = K.window01(local, 1.1, 5.95, 0.18, 0.06);
  handMark(ctx, info.stackRight + 46, cc.y + cc.h - 58, 0.72, press, handIn * cellA(4));
  ctx.restore();

  ctx.save(); ctx.globalAlpha = cellA(5);
  footGlyph(ctx, CELLS.foot.x + 130, CELLS.foot.y + 56, 0.78);
  ctx.restore();

  // 日期符小格：三个圆框日符
  ctx.save(); ctx.globalAlpha = cellA(6);
  for (let i = 0; i < 3; i++) {
    const gx = CELLS.date.x + 62 + i * 66, gy = CELLS.date.y + 55;
    K.penCircle(ctx, gx, gy, 26, { color: INK, width: 5, amp: 1.3, seed: 200 + i });
    ctx.fillStyle = RED; ctx.globalAlpha = cellA(6) * 0.9;
    for (let d = 0; d < (i + 2); d++) {
      ctx.beginPath(); ctx.arc(gx - 8 + (d % 2) * 16, gy - 6 + ((d / 2) | 0) * 14, 4.2, 0, K.TAU); ctx.fill();
    }
    ctx.globalAlpha = cellA(6);
    ctx.strokeStyle = RED; ctx.lineWidth = 3;
    spiral(ctx, gx, gy + 14, 10, 1.2, i % 2 ? 1 : -1);
  }
  ctx.restore();

  // 装饰数字行：横5、点3、横10 —— 点横词汇在画面里再出现一次
  ctx.save(); ctx.globalAlpha = cellA(7);
  const rx = CELLS.row.x;
  drawNumberBar(ctx, rx + 62, CELLS.row.y + 40, 84, 12, 1);
  drawNumberBar(ctx, rx + 62, CELLS.row.y + 58, 84, 12, 1);
  for (let d = 0; d < 3; d++) drawNumberDot(ctx, rx + 158 + d * 24, CELLS.row.y + 44, 8, 1);
  drawNumberBar(ctx, rx + 158 + 24, CELLS.row.y + 72, 48, 10, 1);
  ctx.restore();

  // 抄本"呼吸"（极轻）；6.0 时退干净
  const breathe = K.window01(local, 1.6, 4.6, 0.3, 0.45) * 0.045;
  if (breathe > 0.002) { ctx.fillStyle = `rgba(226,196,140,${breathe})`; ctx.fillRect(0, 0, 1000, 1000); }
  if (env.thumb) { ctx.fillStyle = 'rgba(30,20,10,0.10)'; ctx.fillRect(0, 0, 1000, 1000); }
}

// 路上鹈鹕：玛雅抄本线描风（用骨骼点位，不改坐标）
export function rig(ctx, t, st) { mayaLines(ctx, st, {}); }

// 特写：第2小节缓推计数格，让点横数字可读（不淡前景，保留骑车↔计数对应）
// 2026-12-07：z 峰值 1.72→1.28——用户报障"只显示中间一部分画面"，降低放大避免裁切过度。
export function zoom(local) {
  const w = K.window01(local, 2.0, 4.55, 0.5, 0.4);
  if (w <= 0.01) return null;
  return { z: 1 + 0.28 * K.easeInOut(w), fx: 755, fy: 432, w: 0.08 * w };
}

// brush 层：树皮纸斑纹（画在抄本页上）；失败不拖垮画面
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(3);
  brush.wash('rgba(120,80,38,0.10)');
  brush.circle(-230, -190, 340);
  brush.circle(150, 60, 300);
  brush.wash('rgba(150,60,26,0.07)');
  brush.circle(-330, 240, 260);
  brush.noWash();
}

export const title = null;
