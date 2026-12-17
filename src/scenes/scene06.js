// 06 清明上河图（约1100，水墨淡彩·界画）
// 散点长卷：一座编木拱「虹桥」占中右部，桥下漕船过洞、岸边铺子柳树、桥上市井密集。
// 界画用直线笔 + 细墨（结构准确），淡彩以赭墨为主、略施花青。
// 梗：local 2.0–3.2 桥上行人按 hash 次序「陆续回头」（不是整格硬切），
//     2.4 起挑担者收步、3.4 把担子放到桥面上。
// 合规：构图自绘，不复制传世原画的具体船与人。纯函数：同 local 同像素。
import * as K from '../kit/index.js';
import * as MO from '../ink/index.js';
import { pose } from '../rig/pelican.js';

// ---------- 色板（绢本淡彩） ----------
const PAPER = '#e8dcbe';
const INK = { dark: '#2c2418', mid: '#4d3f2b', soft: '#776446', faint: '#a3937360' };
const WOOD = '#6b4a2a';
const BLUE = '#4f6b85';          // 花青
const BLUE2 = '#7b95a8';
const OCH = '#a06a30';           // 赭石
const RED = '#a63f2c';           // 淡朱
const LEAF = '#5c7048';

function rnd(i) { return K.hash1(i * 7.13 + 21.7); }

// ---------- 桥几何（单跨编木拱：桥面上拱、下弦中垂） ----------
const B = { x0: 250, x1: 800, land: 566, crown: 446, gap: 76 };
function uX(x) { return (x - B.x0) / (B.x1 - B.x0); }
function deckY(x) {
  const u = K.clamp(uX(x), 0, 1);
  return B.land - (B.land - B.crown) * Math.pow(Math.sin(Math.PI * u), 0.72);
}
function chordY(x) {            // 下弦（拱骨下缘，中间下垂）
  const u = K.clamp(uX(x), 0, 1);
  return B.land - (B.land - B.crown - B.gap) * Math.pow(Math.sin(Math.PI * u), 1.5);
}
function railY(x) { return deckY(x) - 27; }
function rampY(x) { return 664 - (K.clamp(x, 0, 268) / 268) * 112; }   // 左岸引道面
function groundY(x) { return x < B.x0 ? rampY(x) : deckY(x); }

// 沿弧取点
function arc(x0, x1, yf, n = 40) {
  const p = [];
  for (let i = 0; i <= n; i++) { const x = K.lerp(x0, x1, i / n); p.push({ x, y: yf(x) }); }
  return p;
}
function poly(ctx, pts, close = false) {
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  if (close) ctx.closePath();
}

// ---------- 底：绢本 ----------
function silk(ctx) {
  MO.xuan(ctx, 1000, 1000, { base: PAPER, mottle: '#d6c49c', mottleA: 0.22, seed: 27, fiber: 0.05 });        // A3：共用宣纸底+纤维
  // 卷面旧色（上部略深）
  const g = ctx.createLinearGradient(0, 0, 0, 1000);
  g.addColorStop(0, 'rgba(120,96,58,0.10)'); g.addColorStop(0.5, 'rgba(150,120,70,0.02)');
  g.addColorStop(1, 'rgba(110,88,52,0.10)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 1000);
  // A3：共用晕染——河面潮气与远景云气（极淡，不抢界画直线）
  for (let i = 0; i < 6; i++) MO.wash(ctx, 90 + i * 170, 372 + (i % 2) * 250, 160, 44, { color: '#8a7a58', alpha: 0.07 });
}

// ---------- 远景：淡墨远堞 + 花青远岫 ----------
function farBank(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.30; ctx.fillStyle = BLUE2;
  ctx.beginPath(); ctx.moveTo(0, 300);
  for (let x = 0; x <= 1000; x += 40) ctx.lineTo(x, 296 + Math.sin(x * 0.006 + 1.1) * 9 + (rnd(x) - 0.5) * 7);
  ctx.lineTo(1000, 340); ctx.lineTo(0, 340); ctx.closePath(); ctx.fill();
  ctx.restore();
  // 远处城楼 + 屋宇（简笔淡墨剪影）
  ctx.save(); ctx.globalAlpha = 0.26; ctx.strokeStyle = INK.mid; ctx.fillStyle = 'rgba(120,100,72,0.22)'; ctx.lineWidth = 1.6;
  const sh = (x, y, w, h) => { ctx.fillRect(x, y - h, w, h); ctx.strokeRect(x, y - h, w, h); };
  // 城墙
  ctx.fillRect(30, 322, 190, 20); ctx.strokeRect(30, 322, 190, 20);
  for (let i = 0; i < 7; i++) { ctx.fillRect(36 + i * 27, 314, 12, 8); }
  sh(64, 322, 46, 30); sh(150, 322, 34, 22);
  for (const [dx, dw, dh] of [[260, 40, 20], [330, 52, 26], [420, 34, 16], [520, 46, 22], [640, 30, 14], [700, 54, 24], [830, 40, 18]]) {
    sh(dx, 336, dw, dh);
    ctx.beginPath(); ctx.moveTo(dx - 5, 336 - dh); ctx.lineTo(dx + dw / 2, 336 - dh - 9); ctx.lineTo(dx + dw + 5, 336 - dh); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 10; i++) { const dx = 290 + i * 62 + rnd(i + 3) * 20; ctx.fillRect(dx, 322, 1.8, 16); ctx.beginPath(); ctx.arc(dx + 0.9, 318, 5, 0, K.TAU); ctx.fill(); }
  // 远处柳行
  ctx.globalAlpha = 0.20;
  for (let i = 0; i < 12; i++) { const x = 250 + i * 56 + rnd(i) * 14; ctx.fillRect(x, 320, 1.6, 20); }
  ctx.restore();
  // 岸线
  K.inkStroke(ctx, [{ x: 0, y: 344 }, { x: 430, y: 350 }, { x: 1000, y: 342 }], { w: 2.2, color: INK.soft, vary: 0.25, taper: false });
}

// ---------- 水面：淡花青 + 平行水纹 ----------
function river(ctx, local) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 540, 0, 1000);
  g.addColorStop(0, 'rgba(150,172,182,0.16)'); g.addColorStop(1, 'rgba(96,120,136,0.30)');
  ctx.fillStyle = g; ctx.fillRect(0, 548, 1000, 452);
  ctx.restore();
  // 水纹（长横细线 + 桥洞下急流纹）
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const y = 566 + i * 14 + rnd(i * 3) * 5;
    const x0 = rnd(i) * 520 - 40, len = 110 + rnd(i * 5 + 1) * 260;
    ctx.strokeStyle = `rgba(70,96,112,${0.10 + rnd(i * 7) * 0.16})`;
    ctx.lineWidth = 1 + rnd(i * 11) * 1.3;
    ctx.beginPath();
    for (let s = 0; s <= 8; s++) {
      const x = x0 + (len / 8) * s;
      const yy = y + Math.sin(x * 0.028 + i * 1.7) * (2.2 + rnd(i) * 2.4);
      s ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }
  // 桥洞下急流（短回纹）
  ctx.strokeStyle = 'rgba(60,88,106,0.34)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const x = 300 + rnd(i * 13 + 2) * 440, y = 596 + rnd(i * 17 + 5) * 130;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 14, y + 5, x + 30, y - 1);
    ctx.quadraticCurveTo(x + 40, y + 6, x + 52, y + 1);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- 界画：虹桥（编木拱） ----------
function bridge(ctx) {
  // 1) 拱骨结构带（淡彩填色）
  ctx.save();
  const band = arc(B.x0, B.x1, deckY, 44).concat(arc(B.x1, B.x0, chordY, 44));
  poly(ctx, band, true); ctx.fillStyle = 'rgba(150,104,58,0.34)'; ctx.fill();
  ctx.restore();

  // 2) 交叉斜撑（编木拱的视觉特征）
  ctx.save(); ctx.strokeStyle = 'rgba(74,52,28,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const x = B.x0 + 8 + i * 23;
    if (x + 46 > B.x1) continue;
    ctx.beginPath(); ctx.moveTo(x, deckY(x) + 4); ctx.lineTo(x + 46, chordY(x + 46) - 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 46, deckY(x + 46) + 4); ctx.lineTo(x, chordY(x) - 3); ctx.stroke();
  }
  // 竖向短柱
  ctx.lineWidth = 1.8;
  for (let x = B.x0 + 12; x < B.x1 - 8; x += 19) {
    ctx.beginPath(); ctx.moveTo(x, deckY(x) + 2); ctx.lineTo(x, chordY(x) - 1); ctx.stroke();
  }
  ctx.restore();

  // 3) 下弦 + 上弦（粗墨界画笔）
  K.inkStroke(ctx, arc(B.x0, B.x1, chordY, 40), { w: 6.5, color: INK.dark, vary: 0.14, taper: false });
  K.inkStroke(ctx, arc(B.x0, B.x1, (x) => deckY(x) + 5, 40), { w: 4.2, color: INK.mid, vary: 0.12, taper: false });

  // 4) 桥面（厚板）+ 栏杆望柱
  K.inkStroke(ctx, arc(B.x0, B.x1, deckY, 40), { w: 3.0, color: INK.dark, vary: 0.1, taper: false });
  ctx.save();
  for (let x = B.x0 + 4; x <= B.x1 - 4; x += 18) {
    ctx.strokeStyle = 'rgba(60,42,24,0.85)'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(x, deckY(x) - 3); ctx.lineTo(x, railY(x) + 2); ctx.stroke();
    ctx.fillStyle = INK.dark; ctx.fillRect(x - 1.7, railY(x) - 3.4, 3.6, 4);   // 望柱头
  }
  ctx.restore();
  K.inkStroke(ctx, arc(B.x0, B.x1, railY, 40), { w: 2.6, color: INK.dark, vary: 0.1, taper: false });

  // 5) 桥头：木华表 + 石券台
  for (const bx of [B.x0 + 2, B.x1 - 2]) {
    const by = deckY(bx);
    ctx.save(); ctx.strokeStyle = INK.dark; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 8, by - 52); ctx.lineTo(bx + 8, by0(bx, -52)); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(90,84,70,0.55)';
    ctx.fillRect(bx - 16, B.land - 6, 32, 34);
    ctx.strokeStyle = 'rgba(50,44,32,0.7)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(bx - 16, B.land - 6, 32, 34);
    ctx.beginPath(); ctx.moveTo(bx - 16, B.land + 10); ctx.lineTo(bx + 16, B.land + 10); ctx.stroke();
  }
}
function by0(x, dy) { return deckY(x) + dy; }

// ---------- 船 / 屋 / 树 ----------
function boat(ctx, x, y, s, opts = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const hull = [[-150, -12], [-128, 24], [104, 30], [162, 2], [140, -12]];
  ctx.beginPath();
  hull.forEach(([hx, hy], i) => (i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(120,86,52,0.55)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK.dark; ctx.stroke();
  // 舷板
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(44,36,24,0.6)';
  ctx.beginPath(); ctx.moveTo(-140, 4); ctx.lineTo(150, 8); ctx.stroke();
  // 桅（可倒）
  const lean = opts.lean || 0;
  ctx.save(); ctx.translate(20, -12); ctx.rotate(lean);
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -250); ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-34, -92); ctx.lineTo(34, -92); ctx.stroke();   // 横杆
  // 卷起的篷
  ctx.fillStyle = 'rgba(150,124,84,0.75)'; ctx.strokeStyle = INK.mid; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(-30, -88, 60, 15, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-26, -70, 52, 11, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
  // 棚（船楼）
  ctx.save(); ctx.translate(-74, -12);
  ctx.fillStyle = 'rgba(228,214,182,0.92)'; ctx.strokeStyle = INK.dark; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(-40, -46, 80, 46, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(70,56,36,0.35)';
  for (let i = 0; i < 3; i++) ctx.fillRect(-32 + i * 24, -38, 14, 24);       // 窗
  ctx.restore();
  // 橹
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-140, -20); ctx.quadraticCurveTo(-176, 6, -186, 34); ctx.stroke();
  ctx.restore();
}

function shop(ctx, x, y, w, h, { flag = false, seed = 1 } = {}) {
  ctx.save();
  // 屋身（界画直线）
  ctx.fillStyle = 'rgba(232,220,190,0.92)'; ctx.strokeStyle = INK.dark; ctx.lineWidth = 2.2;
  ctx.fillRect(x, y - h, w, h); ctx.strokeRect(x, y - h, w, h);
  // 柱 + 格子
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(60,44,26,0.7)';
  for (let i = 1; i < 4; i++) { const px = x + (w / 4) * i; ctx.beginPath(); ctx.moveTo(px, y - h + 6); ctx.lineTo(px, y - 2); ctx.stroke(); }
  ctx.strokeRect(x + 8, y - h * 0.62, w * 0.28, h * 0.5);
  // 屋顶（歇山简笔：坡 + 翘角）
  const ry = y - h;
  ctx.fillStyle = 'rgba(86,84,78,0.85)'; ctx.strokeStyle = INK.dark; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 14, ry + 2);
  ctx.quadraticCurveTo(x + w * 0.5, ry - 26, x + w + 14, ry + 2);
  ctx.quadraticCurveTo(x + w * 0.5, ry - 8, x - 14, ry + 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 瓦垄
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(230,224,208,0.5)';
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    ctx.beginPath(); ctx.moveTo(x - 14 + (w + 28) * t, ry + 2 - Math.sin(Math.PI * t) * 3);
    ctx.lineTo(x - 14 + (w + 28) * t, ry - 20 * Math.sin(Math.PI * t) - 2); ctx.stroke();
  }
  if (flag) {   // 酒旗
    const fx = x + w * 0.5, fy = ry - 22;
    ctx.strokeStyle = INK.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 52); ctx.stroke();
    ctx.fillStyle = rnd(seed) > 0.5 ? 'rgba(166,63,44,0.8)' : 'rgba(79,107,133,0.75)';
    ctx.beginPath(); ctx.moveTo(fx, fy - 52); ctx.lineTo(fx + 26, fy - 46); ctx.lineTo(fx, fy - 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(44,36,24,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.restore();
}

function willow(ctx, x, y, s, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -40, -2, -74); ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-1, -52); ctx.quadraticCurveTo(-22, -66, -34, -74); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-1, -62); ctx.quadraticCurveTo(20, -74, 32, -80); ctx.stroke();
  // 垂条
  ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(92,112,72,0.85)';
  for (let i = 0; i < 16; i++) {
    const t = rnd(seed * 17 + i);
    const ox = (t - 0.5) * 74, oy = -70 - rnd(i + seed) * 14;
    const L = 34 + rnd(seed + i * 3) * 44;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + (rnd(i) - 0.5) * 12, oy + L * 0.6, ox + (rnd(i * 5) - 0.5) * 16, oy + L); ctx.stroke();
  }
  // 嫩叶点
  ctx.fillStyle = 'rgba(104,126,74,0.5)';
  for (let i = 0; i < 26; i++) {
    const ox = (rnd(seed * 7 + i) - 0.5) * 84, oy = -66 - rnd(i * 3 + seed) * 40 + rnd(i) * 26;
    ctx.beginPath(); ctx.ellipse(ox, oy, 2.6, 1.3, rnd(i) * 3, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- 点景人（小而清晰：圆头 + 色帽 + 实心袍） ----------
// mode: walk / porter（挑担） / stand；turn∈[0,1] 注意力；dir 转头方向（±1）
function person(ctx, x, y, s, o = {}) {
  const { hat = OCH, robe = '#3c3327', mode = 'walk', seed = 0, turn = 0, dir = -1, phase = 0, arm = 0, crouch = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const lean = turn * 0.05 * -dir;
  ctx.save(); ctx.rotate(lean);
  if (crouch > 0.01) ctx.scale(1, 1 - 0.16 * crouch);   // 屈膝下蹲（脚不离地）
  // 腿（步行=交叉相；站立/放下担子=并立）
  const step = mode === 'walk' ? Math.sin(phase) * 4.6 * (1 - turn * 0.75) : 0;
  ctx.strokeStyle = '#322b20'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(-2.4 - step * 0.6, -5.5); ctx.lineTo(-3.6 - step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(2.4 + step * 0.6, -5.5); ctx.lineTo(3.6 + step, 0); ctx.stroke();
  // 袍（实心，与腿分离 → 缩小不成糊点）
  ctx.fillStyle = robe; ctx.strokeStyle = 'rgba(26,20,12,0.9)'; ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-3.6, -33); ctx.lineTo(3.9, -33); ctx.lineTo(6.8, -13.5); ctx.lineTo(-6.8, -13.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 肩线
  ctx.strokeStyle = 'rgba(240,232,214,0.45)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-3.6, -31); ctx.lineTo(3.9, -31); ctx.stroke();
  // 手臂（远侧，先画）
  ctx.strokeStyle = robe; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-2.6, -30); ctx.lineTo(-5.4, -23.5); ctx.lineTo(-4.2, -17.5); ctx.stroke();
  // 近侧手：扶担 / 抬手指点 / 自然下垂
  ctx.strokeStyle = robe; ctx.lineWidth = 2.3;
  if (mode === 'porter' && crouch < 0.85) { ctx.beginPath(); ctx.moveTo(2.6, -30); ctx.lineTo(6.2, -34.5); ctx.stroke(); }
  else if (arm > 0.02) {   // 抬手指点（回头到七成后）
    ctx.beginPath(); ctx.moveTo(2.2, -30); ctx.lineTo(2.2 + dir * 5, -31);
    ctx.lineTo(2.2 + dir * (5 + 11 * arm), -30 - 8 * arm); ctx.stroke();
  } else { ctx.beginPath(); ctx.moveTo(2.6, -30); ctx.lineTo(5.2, -23); ctx.lineTo(4.2, -17); ctx.stroke(); }
  // 头：平时朝行进方向(+右)微偏，回头时整体平移到目标侧并露脸点目
  const hx = K.lerp(1.7, dir * 3.8, turn);
  ctx.fillStyle = '#efe3ca';
  ctx.beginPath(); ctx.arc(hx, -39, 4.1, 0, K.TAU); ctx.fill();
  if (turn > 0.15) {          // 脸朝目标一侧
    const fd = K.lerp(1, dir, turn);
    ctx.fillStyle = 'rgba(44,36,24,0.9)';
    ctx.fillRect(hx + fd * 1.6 - 0.8, -40.6, 1.7, 1.7);
  }
  // 帽／巾（高对比，缩小后仍可辨）
  ctx.fillStyle = hat;
  if (rnd(seed) > 0.62) { ctx.fillRect(hx - 4.8, -45.4, 9.6, 2.7); ctx.fillRect(hx - 3.1, -46.8, 6.2, 3.4); }
  else { ctx.beginPath(); ctx.arc(hx, -41.6, 4.1, Math.PI, K.TAU); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // 挑担：扁担 + 两筐（u=0 在肩上，u=1 落在桥面）
  if (mode === 'porter') {
    const down = K.clamp(o.pdown ?? 0, 0, 1);
    const py = K.lerp(-42, -15, down);
    ctx.strokeStyle = '#4c3517'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-24, py + (1 - down) * 1.5); ctx.quadraticCurveTo(0, py - 3.4, 24, py + (1 - down) * 1.5); ctx.stroke();
    for (const ex of [-23, 23]) {
      const ey = py + (1 - down) * 1.5;
      ctx.strokeStyle = '#5a4423'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex, ey + 7); ctx.stroke();
      ctx.fillStyle = 'rgba(178,140,86,0.95)'; ctx.strokeStyle = INK.dark; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ex - 8, ey + 7); ctx.lineTo(ex + 8, ey + 7); ctx.lineTo(ex + 5.4, ey + 17); ctx.lineTo(ex - 5.4, ey + 17);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,44,22,0.6)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(ex - 6.6, ey + 12); ctx.lineTo(ex + 6.6, ey + 12); ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- 人群（位置/帽色/回头次序全由 hash 决定） ----------
const HATS = [OCH, '#3f5a72', '#7d6a44', RED, '#4a5f4a', '#94836a', '#5d4a34', '#2f2a20'];
const ROBES = ['#3c3327', '#4a4030', '#313a44', '#544636', '#3e4a3f', '#5a4a3c', '#2b2b26'];

// 回头次序：order∈[0,1)， onset∈[2.0,3.0]，0.45s 完成转头
function onset(i) { return 2.0 + 1.0 * K.hash1(i * 3.77 + 5.13); }
function attn(i, local) { return K.easeInOut(K.clamp((local - onset(i)) / 0.45, 0, 1)); }

function crowd(ctx, local, targetX) {
  // 桥上人群（沿弧排列，2 排纵深）
  for (let i = 0; i < 19; i++) {
    const back = i % 3 === 2;
    const x = 276 + (i * 26.5 + rnd(i * 3 + 1) * 13) % 500;
    const s = back ? 0.76 : 1.04;
    const y = deckY(x) - (back ? 11 : 1);
    const t = attn(i, local);
    const dir = x > targetX ? -1 : 1;
    person(ctx, x, y, s, {
      hat: HATS[Math.floor(rnd(i * 13 + 2) * HATS.length)],
      robe: ROBES[Math.floor(rnd(i * 29 + 3) * ROBES.length)],
      mode: 'walk', seed: i, turn: t, dir,
      phase: rnd(i * 41) * K.TAU + local * 3.2 * (1 - t),
      arm: t > 0.72 && rnd(i * 61) > 0.6 ? (t - 0.72) / 0.28 : 0,
    });
  }
  // 挑担者（梗：停下、把担子放下）—— 在桥顶偏左，最靠近鹈鹕入画处
  const pt = K.easeInOut(K.clamp((local - 2.4) / 1.0, 0, 1));       // 收步
  const down = K.easeInOut(K.clamp((local - 2.7) / 0.7, 0, 1));     // 落担
  const px = 452, py = deckY(px) - 1;
  person(ctx, px, py, 1.22, {
    hat: RED, robe: '#33302a', mode: 'porter', seed: 90,
    turn: pt, dir: px > targetX ? -1 : 1, pdown: down, crouch: down * 0.9,
    phase: 0,
  });
  // 岸上人群（左岸桥头引道 + 右岸市集）
  for (let i = 0; i < 8; i++) {
    const x = 96 + i * 20 + rnd(i * 7 + 40) * 12;
    const y = rampY(x) + 2;
    const t = attn(i + 40, local);
    person(ctx, x, y, 0.94, {
      hat: HATS[Math.floor(rnd(i * 17 + 5) * HATS.length)],
      robe: ROBES[Math.floor(rnd(i * 23 + 6) * ROBES.length)],
      mode: i % 3 === 0 ? 'stand' : 'walk', seed: i + 40,
      turn: t, dir: x > targetX ? -1 : 1, phase: rnd(i * 19) * K.TAU + local * 2.6 * (1 - t),
    });
  }
  for (let i = 0; i < 6; i++) {
    const x = 828 + i * 26 + rnd(i * 11 + 70) * 12;
    const y = 600 + rnd(i * 5 + 71) * 40;
    const t = attn(i + 60, local);
    person(ctx, x, y, 0.92, {
      hat: HATS[Math.floor(rnd(i * 31 + 9) * HATS.length)],
      robe: ROBES[Math.floor(rnd(i * 37 + 4) * ROBES.length)],
      mode: i % 2 ? 'stand' : 'walk', seed: i + 60, turn: t, dir: -1,
      phase: rnd(i * 23) * K.TAU + local * 2.2 * (1 - t),
    });
  }
}

// ---------- 面板里的点景鹈鹕（骑上桥面） ----------
function deckPose(local) {
  const u = K.easeInOut(K.clamp((local - 0.25) / 5.2, 0, 1));
  const x = K.lerp(60, 872, u);
  return { x, y: groundY(x), s: 0.30 };
}
function pelicanInk(ctx, p, { scale = 1, x = 0, y = 0, alpha = 1, anchor = true } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  if (anchor) ctx.translate(-500, -700);   // rig() 调用时主调度已定位 → anchor=false
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 车身（淡彩两层：赭墨轮 + 淡朱体）
  for (const w of [p.wheelRear, p.wheelFront]) {
    ctx.strokeStyle = INK.dark; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, K.TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,46,28,0.75)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = w.a + (i / 8) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x + Math.cos(a) * 9, w.y + Math.sin(a) * 9);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 4), w.y + Math.sin(a) * (w.r - 4)); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(160,106,48,0.5)'; ctx.beginPath(); ctx.arc(w.x, w.y, 6, 0, K.TAU); ctx.fill();
  }
  ctx.strokeStyle = INK.mid; ctx.lineWidth = 4.4;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  // 腿（髋→膝→脚踏）
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 4.6;
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  // 身体（淡赭染 + 墨线）
  const bx = p.hip.x + 8, by = p.hip.y - 34;
  ctx.beginPath(); ctx.ellipse(bx, by, 74, 46, -0.12, 0, K.TAU);
  ctx.fillStyle = 'rgba(238,228,205,0.95)'; ctx.fill();
  ctx.fillStyle = 'rgba(178,140,86,0.28)'; ctx.fill();
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 3.6; ctx.stroke();
  // 翼（覆于体侧，指向车把）
  ctx.beginPath();
  ctx.moveTo(bx - 30, by - 6); ctx.quadraticCurveTo(bx + 24, by - 30, p.bars.x - 14, p.bars.y - 4);
  ctx.quadraticCurveTo(bx + 18, by + 12, bx - 30, by - 6);
  ctx.fillStyle = 'rgba(140,120,86,0.42)'; ctx.fill();
  ctx.strokeStyle = 'rgba(44,36,24,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  // 尾羽
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.tail.x, p.tail.y); ctx.lineTo(p.tail.x - 32, p.tail.y - 12);
  ctx.moveTo(p.tail.x, p.tail.y + 6); ctx.lineTo(p.tail.x - 34, p.tail.y + 2); ctx.stroke();
  // 长颈 + 头 + 大嘴（含喉囊，淡花青一抹）
  ctx.strokeStyle = INK.dark; ctx.lineWidth = 6.4;
  ctx.beginPath(); ctx.moveTo(bx + 30, by - 26);
  ctx.quadraticCurveTo(p.neck.x - 16, p.neck.y + 24, p.head.x - 8, p.head.y + 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 14, 0, K.TAU);
  ctx.fillStyle = 'rgba(238,228,205,0.95)'; ctx.fill(); ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(p.head.x + 8, p.head.y - 7); ctx.lineTo(p.bill.x, p.bill.y);
  ctx.quadraticCurveTo(p.throat.x + 18, p.throat.y + 18, p.head.x + 2, p.head.y + 15); ctx.stroke();
  ctx.fillStyle = 'rgba(120,140,158,0.42)';
  ctx.beginPath(); ctx.moveTo(p.head.x + 10, p.head.y + 4); ctx.quadraticCurveTo(p.throat.x + 14, p.throat.y + 12, p.head.x + 4, p.head.y + 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK.dark; ctx.beginPath(); ctx.arc(p.head.x + 2, p.head.y - 3, 2.2, 0, K.TAU); ctx.fill();
  ctx.restore();
}

// ---------- 题跋 + 印 ----------
function colophon(ctx) {
  const s = 21, x = 62;
  const str = '汴水虹桥';
  for (let i = 0; i < str.length; i++) {
    K.text(ctx, str[i], x, 122 + i * (s + 8), { size: s, fam: K.F.serif, weight: 600, color: 'rgba(44,34,20,0.82)', align: 'center' });
  }
  K.sealStamp(ctx, x - 13, 122 + str.length * (s + 8) + 4, 26, '鹈鹕测试', { alpha: 0.88 });
}

// ---------- 主绘制 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const dp = deckPose(local);
  const targetX = dp.x;
  silk(ctx);
  farBank(ctx);
  river(ctx, local);

  // 左岸引道（通往桥头）
  ctx.save();
  ctx.fillStyle = 'rgba(196,176,132,0.72)';
  ctx.beginPath(); ctx.moveTo(0, 664); ctx.lineTo(0, 700); ctx.lineTo(268, 578); ctx.lineTo(268, 552); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,54,34,0.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, 664); ctx.lineTo(268, 552); ctx.stroke();
  ctx.restore();

  // 右岸市集
  ctx.save();
  ctx.fillStyle = 'rgba(198,180,138,0.8)';
  ctx.beginPath(); ctx.moveTo(792, 560); ctx.lineTo(1000, 590); ctx.lineTo(1000, 1000); ctx.lineTo(792, 1000); ctx.closePath(); ctx.fill();
  ctx.restore();
  shop(ctx, 838, 566, 96, 74, { seed: 3 });
  shop(ctx, 940, 588, 62, 58, { flag: true, seed: 7 });
  willow(ctx, 812, 596, 1.15, 5);
  willow(ctx, 1006, 622, 1.0, 9);
  // 左岸柳与渡屋
  willow(ctx, 46, 654, 1.35, 13);
  willow(ctx, 168, 604, 0.85, 17);
  shop(ctx, 26, 641, 68, 42, { seed: 11 });

  // 桥下漕船（过洞：桅已放倒，逆水上）
  const bu = K.clamp((local - 0.2) / 5.4, 0, 1);
  const bx = K.lerp(268, 742, bu);
  const byy = 636 + Math.sin(bx * 0.02) * 3;
  boat(ctx, bx, byy, 0.72, { lean: -1.12 + 0.1 * Math.sin(local * 1.6) });
  // 远处两条船桅（汴河水道）
  ctx.save(); ctx.strokeStyle = 'rgba(60,48,30,0.55)'; ctx.lineWidth = 2.4;
  for (const [mx, my, h] of [[168, 588, 92], [918, 616, 78]]) {
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my - h); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx - 16, my - h * 0.55); ctx.lineTo(mx + 16, my - h * 0.55); ctx.stroke();
    ctx.lineWidth = 2.4;
  }
  ctx.restore();

  bridge(ctx);
  crowd(ctx, local, targetX);
  // 面板内的点景鹈鹕（骑上桥面，人群回头看它）
  const p = pose(global - 0.6);
  pelicanInk(ctx, p, { scale: dp.s, x: dp.x, y: dp.y });
  colophon(ctx);
  K.vignette(ctx, 1000, 1000, 0.22, 'rgba(58,40,18,');
}

// 前景路上鹈鹕 = 淡彩水墨版
export function rig(ctx, t, st) {
  pelicanInk(ctx, st, { scale: 1, anchor: false, alpha: 0.95 });
}

// 特写：第2小节轻推桥面人群（幅度 1.2）
export function zoom(local) {
  const w = K.window01(local, 1.4, 5.8, 0.35, 0.12);
  const dp = deckPose(local);
  return { z: 1 + 0.20 * K.easeInOut(w), fx: K.lerp(dp.x, 520, 0.42), fy: deckY(520) - 44, w: 0.62 * w };
}

// brush 层：绢面淡染（远岫花青 + 桥下水面），失败不拖垮主画面
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(3);
  brush.wash('rgba(79,107,133,0.09)');
  brush.circle(-180, -300, 520);
  brush.circle(240, 220, 460);
  brush.noWash();
}

export const title = null;
