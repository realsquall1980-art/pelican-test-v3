// 03 汉画像石拓片（约100）：黑底白线的碑拓质感。
// 石面出行队列自右向左行进：骑吏、轺车两乘、步行属吏两员；队列中段混进一辆
// 「鹈鹕自行车」，与车马等比、照常蹬行。第2小节仪仗感推到最盛（华盖张开、
// 骑吏齐举节），并在 2.5–3.5 沿队列扫过一道新鲜扑墨痕（像正在被拓出来）。
// 铁律：只用黑白与拓痕（无灰阶渐变、无外部素材）；同 local 必同像素。
import * as K from '../kit/index.js';
import * as MO from '../ink/index.js';
import { pose } from '../rig/pelican.js';
import { SCENES } from '../beat/timeline.js';

const INK = '#f3efe3';        // 拓白（纸色）
const BLACK = '#06060a';      // 拓黑（石面底色）
const PAPER = '#e7dfc9';      // 残角露出的纸
const H = 700;                // 地面线（与 GROUND_Y 一致）

const rnd = (i) => K.hash1(i * 7.13 + 3.7);
// 队列行进：自右向左缓慢平移；前 2 秒补一段"入场推程"（缓出）。
// 位移刻意放慢，保证 0–6s 全程画面都被队列填满（元素横向铺到 1240，右侧会陆续进画）。
const off = (local) => -34 * local + 90 * (1 - K.easeOut(K.clamp(local / 2, 0, 1)));
// 仪仗峰值：2.0–4.0 之间张满（落在强拍 2.0 上张开）
const raise = (local) => K.easeInOut(K.clamp((local - 1.5) / 0.5, 0, 1)) * (1 - K.easeInOut(K.clamp((local - 4.0) / 0.5, 0, 1)));
// 新鲜扑墨：2.5–3.5 扫过
const fresh = (local) => K.easeInOut(K.clamp((local - 2.5) / 1.0, 0, 1));

// 黑斑飞白：扑墨未到处（只在当前剪裁区域内部生效）
function speckles(ctx, x0, y0, x1, y1, seed, n, maxS, color = BLACK) {
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd(seed * 97 + i * 3.71) * (x1 - x0);
    const y = y0 + rnd(seed * 57 + i * 5.37) * (y1 - y0);
    const s = 1 + rnd(i * 3.1 + seed * 5) * maxS;
    ctx.fillRect(x, y, s, s * (0.5 + rnd(i * 1.7 + seed) * 0.9));
  }
  ctx.restore();
}

// ---------- 汉代画像石元素（侧视剪影，面朝左行进）----------
function horse(ctx, x, g, seed, r) {                 // 鞍马 + 骑吏（r=举节度）
  ctx.save(); ctx.translate(x, g);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.beginPath();                                   // 躯干（画像石马：细腰高腹、长腿）
  ctx.moveTo(-46, -62);
  ctx.bezierCurveTo(-60, -86, -16, -98, 26, -92);
  ctx.bezierCurveTo(52, -88, 60, -74, 56, -58);
  ctx.bezierCurveTo(52, -44, 36, -40, 8, -42);
  ctx.bezierCurveTo(-16, -44, -36, -50, -42, -54);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip(); speckles(ctx, -60, -96, 60, -44, seed, 4, 2.6); ctx.restore();
  ctx.lineWidth = 13;                                // S 形颈
  ctx.beginPath(); ctx.moveTo(-44, -56); ctx.quadraticCurveTo(-70, -84, -84, -112); ctx.stroke();
  ctx.beginPath();                                   // 头（棱角）
  ctx.moveTo(-76, -116); ctx.lineTo(-108, -126); ctx.lineTo(-110, -116); ctx.lineTo(-80, -104);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3.5;                               // 耳
  ctx.beginPath(); ctx.moveTo(-86, -118); ctx.lineTo(-90, -132); ctx.stroke();
  ctx.lineWidth = 7;                                 // 腿（定格行走相，拓片不动）
  for (const [lx, ph] of [[-34, 0.3], [-14, 2.4], [24, 1.3], [46, 3.6]]) {
    const sw = Math.sin(ph) * 13;
    ctx.beginPath(); ctx.moveTo(lx, -30); ctx.lineTo(lx + sw, -14); ctx.lineTo(lx + sw * 1.3, 0); ctx.stroke();
  }
  ctx.lineWidth = 5;                                 // 尾（扬起）
  ctx.beginPath(); ctx.moveTo(58, -72); ctx.quadraticCurveTo(84, -80, 90, -104); ctx.stroke();
  if (r >= 0) {                                      // 骑吏
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-6, -92); ctx.lineTo(-2, -128); ctx.stroke();        // 躯
    ctx.beginPath(); ctx.arc(0, -140, 10, 0, K.TAU); ctx.fill();                     // 头
    ctx.fillRect(-9, -156, 18, 7);                                                   // 冠
    ctx.beginPath(); ctx.moveTo(-2, -122); ctx.lineTo(-22, -108); ctx.stroke();      // 执辔手
    ctx.beginPath(); ctx.moveTo(-2, -122); ctx.lineTo(8, -102); ctx.stroke();        // 腿
    const ry = K.lerp(-150, -188, r);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6, -124); ctx.lineTo(10, ry); ctx.stroke();
    ctx.beginPath();                                 // 节（旄缨小旗）
    ctx.moveTo(10, ry); ctx.quadraticCurveTo(32, ry + 8, 26, ry + 28);
    ctx.quadraticCurveTo(16, ry + 16, 10, ry + 14); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(12 + i * 4, ry + 3); ctx.lineTo(16 + i * 4, ry - 7); ctx.stroke(); }
  }
  ctx.restore();
}

// 轺车：乘轮、舆、双辕、御者、华盖（r=华盖张开度 0–1）
function carriage(ctx, x, g, seed, r) {
  ctx.save(); ctx.translate(x, g);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 6;                                 // 轮（双环 + 辐）
  ctx.beginPath(); ctx.arc(0, -70, 70, 0, K.TAU); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -70, 57, 0, K.TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * K.TAU + rnd(seed) * 0.4;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, -70 + Math.sin(a) * 9);
    ctx.lineTo(Math.cos(a) * 55, -70 + Math.sin(a) * 55); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, -70, 9, 0, K.TAU); ctx.fill();
  ctx.lineWidth = 6;                                 // 舆（厢）
  ctx.beginPath(); ctx.moveTo(-58, -140); ctx.lineTo(-64, -104); ctx.lineTo(58, -104); ctx.lineTo(64, -140); ctx.stroke();
  ctx.lineWidth = 4;                                 // 轼
  ctx.beginPath(); ctx.moveTo(-58, -152); ctx.lineTo(-28, -152); ctx.stroke();
  ctx.lineWidth = 6;                                 // 双辕（前伸）
  ctx.beginPath(); ctx.moveTo(-58, -112); ctx.lineTo(-158, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-46, -96); ctx.lineTo(-152, -84); ctx.stroke();
  ctx.lineWidth = 6;                                 // 御者（跽坐）
  ctx.beginPath(); ctx.moveTo(8, -142); ctx.lineTo(4, -170); ctx.stroke();
  ctx.beginPath(); ctx.arc(2, -180, 9, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5, -166); ctx.lineTo(-26, -154); ctx.stroke();
  const gy = -208 - 28 * r;                          // 华盖
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(6, -182); ctx.lineTo(10, gy + 8); ctx.stroke();        // 柱
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-42 - 20 * r, gy); ctx.quadraticCurveTo(10, gy - 24 - 16 * r, 62 + 20 * r, gy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, gy - 7); ctx.lineTo(34, gy - 7); ctx.stroke();    // 盖斗
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {                                                      // 繐
    const fx = -40 - 20 * r + i * ((102 + 40 * r) / 4), fl = 9 + 15 * r;
    ctx.beginPath(); ctx.moveTo(fx, gy + 2); ctx.lineTo(fx, gy + 2 + fl); ctx.stroke();
  }
  if (r > 0.55) { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-62 - 20 * r, gy); ctx.quadraticCurveTo(-92 - 20 * r, gy - 26, -86 - 20 * r, gy - 50); ctx.stroke(); } // 荷拱
  ctx.restore();
}

function clerk(ctx, x, g, seed, r) {                 // 步行属吏（执戟，r=齐举度）
  ctx.save(); ctx.translate(x, g);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(-2, -44); ctx.stroke();            // 深衣
  ctx.beginPath(); ctx.moveTo(-2, -44); ctx.lineTo(-13, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -44); ctx.lineTo(10, -2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -104, 9, 0, K.TAU); ctx.fill();
  ctx.fillRect(-8, -121, 16, 8);                                                     // 冠
  const hy = K.lerp(-68, -118, r);
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-1, -80); ctx.lineTo(-16, hy); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-16, hy + 22); ctx.lineTo(-18, hy - 26); ctx.stroke();   // 戟杆
  ctx.beginPath(); ctx.moveTo(-18, hy - 26); ctx.quadraticCurveTo(-32, hy - 18, -18, hy - 6); ctx.stroke(); // 戟枝
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-1, -80); ctx.lineTo(12, -62); ctx.stroke();
  ctx.restore();
}

// 队列中的鹈鹕自行车（拓片剪影；p=pose，foot=脚下点，s=缩放）
function rubbingPelican(ctx, p, foot, s) {
  ctx.save(); ctx.translate(foot.x, foot.y); ctx.scale(s, s); ctx.translate(-500, -700);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const w of [p.wheelRear, p.wheelFront]) {     // 轮：黑地留白环
    ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 4, 0, K.TAU); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w.x, w.y, w.r * 0.56, 0, K.TAU); ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = p.wheelA + (i / 4) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x + Math.cos(a) * 8, w.y + Math.sin(a) * 8);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 8), w.y + Math.sin(a) * (w.r - 8)); ctx.stroke();
    }
  }
  ctx.lineWidth = 7;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p.hip.x + 6, p.hip.y - 34, 70, 42, -0.1, 0, K.TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(p.hip.x + 6, p.hip.y - 34, 70, 42, -0.1, 0, K.TAU); ctx.clip();
  speckles(ctx, p.hip.x - 60, p.hip.y - 72, p.hip.x + 70, p.hip.y + 4, 71, 6, 3); ctx.restore();
  ctx.lineWidth = 6;
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 34, p.hip.y - 46);
  ctx.quadraticCurveTo(p.neck.x - 14, p.neck.y + 24, p.head.x - 6, p.head.y + 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 14, 0, K.TAU); ctx.fill();
  ctx.lineWidth = 6;                                 // 长嘴 + 喉囊剪影
  ctx.beginPath(); ctx.moveTo(p.head.x + 8, p.head.y - 6); ctx.lineTo(p.bill.x, p.bill.y);
  ctx.quadraticCurveTo(p.throat.x + 14, p.throat.y + 16, p.head.x + 2, p.head.y + 14);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.tail.x, p.tail.y);
  ctx.quadraticCurveTo(p.tail.x - 24, p.tail.y - 16, p.tail.x - 34, p.tail.y - 34); ctx.stroke();
  ctx.restore();
}

// ---------- 石面拓底 / 边带 / 石阙 / 残角 ----------
function stoneField(ctx) {
  ctx.fillStyle = BLACK; ctx.fillRect(0, 0, 1000, 1000);
  ctx.save(); ctx.fillStyle = INK; ctx.globalAlpha = 0.05;                           // 石花（极淡白斑）
  for (let i = 0; i < 20; i++) {
    const x = rnd(i * 11 + 1) * 1000, y = rnd(i * 23 + 5) * 1000, r2 = 12 + rnd(i * 3 + 40) * 40;
    ctx.beginPath(); ctx.ellipse(x, y, r2, r2 * (0.35 + rnd(i) * 0.5), rnd(i * 7) * Math.PI, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
  MO.xuan(ctx, 1000, 1000, { base: null, invert: true, seed: 31, fiber: 0.05 });       // A3：共用宣纸纤维（拓片黑底白纤维）
}

function band(ctx, y, hgt, seed) {                                                    // 绹纹 + 锯齿纹边带
  ctx.save(); ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, y + hgt); ctx.lineTo(1000, y + hgt); ctx.stroke();
  ctx.lineWidth = 3;
  const a = hgt * 0.3;
  ctx.beginPath();
  for (let x = 0; x <= 1000; x += 8) ctx.lineTo(x, y + hgt * 0.35 + Math.sin(x * 0.082 + seed) * a);
  ctx.stroke();
  ctx.beginPath();
  for (let x = 0; x <= 1000; x += 8) ctx.lineTo(x, y + hgt * 0.65 + Math.sin(x * 0.082 + seed + Math.PI) * a);
  ctx.stroke();
  ctx.lineWidth = 3.5;                                                               // 扑打未及：上缘留豁口
  const m = 9;
  for (let x = 0; x < 1000; x += m) {
    if (rnd(x * 0.13 + seed) > 0.14) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + m * 0.72, y); ctx.stroke(); }
  }
  ctx.restore();
}

function friezeBand(ctx) {                                                           // 楣石：瓦楞 + 三角垂饰
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 170); ctx.lineTo(1000, 170); ctx.stroke();
  for (let x = 0; x < 1000; x += 50) {
    ctx.beginPath(); ctx.moveTo(x, 206); ctx.lineTo(x, 184); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 174); ctx.lineTo(x + 25, 204); ctx.lineTo(x + 50, 174); ctx.closePath(); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 208); ctx.lineTo(1000, 208); ctx.stroke();
  ctx.restore();
}

function que(ctx, x, mirror, s) {                                                     // 石阙（顶部角饰，立在楣带上缘）
  ctx.save(); ctx.translate(x, 168); ctx.scale(mirror * s, s); ctx.scale(1, -1);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.fillRect(-26, 0, 52, 118);                                                     // 阙身
  for (let i = 0; i < 3; i++) {                                                      // 层叠出檐
    const w2 = 46 + i * 16, y = 118 + i * 22;
    ctx.beginPath();
    ctx.moveTo(-w2, y); ctx.quadraticCurveTo(-w2 * 0.4, y + 9, 0, y + 11);
    ctx.quadraticCurveTo(w2 * 0.4, y + 9, w2, y); ctx.lineTo(w2 - 7, y - 14);
    ctx.quadraticCurveTo(0, y - 22, -w2 + 7, y - 14); ctx.closePath(); ctx.fill();
  }
  ctx.fillRect(-14, 190, 28, 18);                                                    // 脊饰
  ctx.restore();
}

function crack(ctx, x0, y0, ang, len, seed) {
  ctx.save(); ctx.strokeStyle = INK; ctx.globalAlpha = 0.28; ctx.lineWidth = 2; ctx.lineCap = 'round';
  let x = x0, y = y0; ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i < 7; i++) {
    ang += (rnd(seed * 31 + i) - 0.5) * 0.9;
    x += Math.cos(ang) * (len / 7); y += Math.sin(ang) * (len / 7);
    ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.restore();
}

function chippedCorner(ctx) {                                                         // 右上残缺一角（露纸色）
  const pts = [[852, 0]];
  for (let i = 1; i <= 9; i++) pts.push([1000 - (76 - i * 8) - rnd(i * 13) * 24, i * 17 - 6 + rnd(i * 7) * 9]);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(1000, 0); ctx.lineTo(852, 0);
  pts.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.lineTo(1000, 0); ctx.closePath();
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.clip(); speckles(ctx, 840, 0, 1000, 170, 41, 30, 6, BLACK); ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = BLACK;                         // 断口阴影（仍在残角内）
  ctx.beginPath(); ctx.moveTo(1000, 0); ctx.lineTo(852, 0);
  pts.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.lineTo(1000, 0); ctx.closePath(); ctx.clip();
  speckles(ctx, 850, 0, 1000, 165, 43, 14, 4, BLACK); ctx.restore();
}

// 白文收藏印（拓片上的黑石留白印，不破坏黑白质感）
function whiteSeal(ctx, x, y, size, str) {
  ctx.save();
  ctx.fillStyle = BLACK; ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, size * 0.07);
  ctx.strokeRect(x + size * 0.1, y + size * 0.1, size * 0.8, size * 0.8);
  const chars = [...String(str)];
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${size * 0.34}px ${K.F.serif}`;
  chars.forEach((c, i) => ctx.fillText(c, x + size * (i + 0.5) / chars.length, y + size * 0.52));
  ctx.restore();
}

// ---------- 主面板 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const o = off(local), r = raise(local), fr = fresh(local);
  stoneField(ctx);
  friezeBand(ctx);
  band(ctx, 236, 34, 3);
  band(ctx, H + 12, 34, 7);
  que(ctx, 128, 1, 0.62); que(ctx, 872, -1, 0.56);
  crack(ctx, 150, 300, 1.2, 240, 2); crack(ctx, 620, 90, 2.1, 150, 5); crack(ctx, 300, 640, -1.3, 130, 9);

  // 出行队列（自右向左）：骑吏马 → 轺车一(驾马) → 属吏 → 鹈鹕自行车 → 属吏 → 轺车二(驾马)
  // 共两轺车、三马、两属吏；自行车与车马等比混编在队列中段。
  const p = pose(global);
  horse(ctx, 150 + o, H, 3, r);
  horse(ctx, 258 + o, H, 4, -1);
  carriage(ctx, 408 + o, H, 5, r);
  clerk(ctx, 566 + o, H, 7, r);
  rubbingPelican(ctx, p, { x: 692 + o, y: H }, 0.85);
  clerk(ctx, 806 + o, H, 11, r);
  horse(ctx, 916 + o, H, 12, -1);
  carriage(ctx, 1066 + o, H, 13, r);

  // 新鲜扑墨痕：2.5–3.5 沿队列扫过（椭圆扑区，边缘渐稀的白扑点 + 一道湿边）
  if (fr > 0.01) {
    const cx0 = K.lerp(220, 820, fr);
    ctx.save(); ctx.fillStyle = INK;
    for (let i = 0; i < 900; i++) {
      const dx = (rnd(i * 3.31) - 0.5) * 440, dy = 430 + (rnd(i * 5.73) - 0.5) * 330;
      const q = Math.hypot(dx / 240, dy / 200);
      if (q > 1) continue;
      const x = cx0 + dx, y = dy;
      ctx.globalAlpha = 0.42 * Math.pow(1 - q, 0.55) * K.clamp(fr * 3, 0, 1);
      const s2 = 1.2 + rnd(i * 7.1) * 2.2;
      ctx.fillRect(x, y, s2, s2 * 0.62);
    }
    // 扑包湿边：右缘一道弧形疏点，强调"正在被拓出来"
    for (let i = 0; i < 80; i++) {
      const t2 = rnd(i * 11.3) * K.TAU;
      const x = cx0 + 118 + Math.cos(t2) * 52, y = 430 + Math.sin(t2) * 190;
      ctx.globalAlpha = 0.34 * K.clamp(fr * 3, 0, 1) * (0.5 + rnd(i * 2.9) * 0.5);
      ctx.fillRect(x, y, 2, 1.5);
    }
    ctx.restore();
  }

  // 题记 + 白文印（都在黑底留白区，队列扫不到的楣下沿）
  K.text(ctx, '鹈 鹕 出 行 图', 500, 318, { size: 34, fam: K.F.serif, weight: 700, color: INK, align: 'center', alpha: 0.95 });
  K.text(ctx, '汉 画像石 拓本', 500, 352, { size: 18, fam: K.F.serif, color: INK, align: 'center', alpha: 0.6 });
  whiteSeal(ctx, 700, 292, 46, '鹈鹕');

  chippedCorner(ctx);
}

// ---------- 路上鹈鹕：白剪影版（拓片笔法）----------
export function rig(ctx, t, p) {
  ctx.save();
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const w of [p.wheelRear, p.wheelFront]) {
    ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 4, 0, K.TAU); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(w.x, w.y, w.r * 0.55, 0, K.TAU); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = p.wheelA + (i / 6) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x + Math.cos(a) * 8, w.y + Math.sin(a) * 8);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 8), w.y + Math.sin(a) * (w.r - 8)); ctx.stroke();
    }
  }
  ctx.lineWidth = 8;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p.hip.x + 6, p.hip.y - 34, 72, 44, -0.1, 0, K.TAU); ctx.fill();
  ctx.lineWidth = 7;
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 34, p.hip.y - 48);
  ctx.quadraticCurveTo(p.neck.x - 14, p.neck.y + 24, p.head.x - 6, p.head.y + 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 15, 0, K.TAU); ctx.fill();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(p.head.x + 8, p.head.y - 6); ctx.lineTo(p.bill.x, p.bill.y);
  ctx.quadraticCurveTo(p.throat.x + 14, p.throat.y + 16, p.head.x + 2, p.head.y + 14);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.tail.x, p.tail.y);
  ctx.quadraticCurveTo(p.tail.x - 24, p.tail.y - 16, p.tail.x - 34, p.tail.y - 34); ctx.stroke();
  // 拓痕：身上几点透黑（扑墨透处）
  ctx.fillStyle = BLACK; ctx.globalAlpha = 0.5;
  for (let i = 0; i < 7; i++) {
    const x = p.hip.x - 40 + rnd(i * 13.7) * 100, y = p.hip.y - 64 + rnd(i * 7.3) * 46;
    ctx.fillRect(x, y, 3 + rnd(i) * 4, 2 + rnd(i * 3) * 3);
  }
  ctx.restore();
}

// ---------- 特写：第2小节缓推向队列里的自行车（跟拍它漂移）----------
// 2026-12-07：z 峰值 2.0→1.45——用户报障"只显示中间一部分画面"，降低放大避免裁切过度。
export function zoom(local) {
  const w = K.window01(local, 2.2, 4.6, 0.4, 0.4);
  if (w <= 0.001) return null;
  const fx = 692 + off(local) + 6, fy = 540;
  return { z: 1 + 0.45 * w, fx, fy, w };
}

// ---------- 标题卡：黑石白字（贴在拓面上方）----------
export function title(ctx, i, local, sx0, sw, a) {
  const meta = SCENES[i] || {};
  K.text(ctx, meta.zh || '汉画像石拓片', sx0 + 40, 92, { size: 38, fam: K.F.serif, weight: 700, color: '#f3efe3', alpha: a * 0.96 });
  K.text(ctx, `${meta.en} · ${meta.year}`, sx0 + 42, 124, { size: 17, fam: K.F.latin, color: 'rgba(243,239,227,0.78)', alpha: a * 0.9 });
  ctx.save(); ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#f3efe3'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx0 + 40, 138); ctx.lineTo(sx0 + 40 + Math.min(sw * 0.5, 420), 138); ctx.stroke();
  ctx.restore();
}

export const hideRig = false;
