// 11 浮世绘（1830s，广重《东海道》风格致敬，构图自绘、不复制具体原版面）
// 木版套色：平涂色块 + 墨线。蓝灰天空横带、切纸式平涂云、远处山、斜向纵深驿道、
// 驿站木标柱 + 松、旅人队列（斗笠/行筐）。
// 梗：第2小节鹈鹕（全局 rig）超越整列旅人，领头旅人回头、笠帽被风掀起一角。
// 标题卡：「东海道 鹈鹕宿」式虚构地名木标（title 钩子）。
// 铁律：纯函数——只依赖 (local/global, seed)，无 Math.random / 时间 API / 跨帧状态。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

// ---------- 木版套色板 ----------
const INK = '#23252e';           // 版木墨线
const SKY1 = '#93b3c6';          // 蓝灰天空（平涂横带，不渐变）
const SKY2 = '#b9d0da';
const CLOUD = '#eef2ec';         // 切纸式平涂云
const MTN = '#5e7f92';           // 远山（绿松灰蓝）
const MTN2 = '#7d9aa8';
const GRASS = '#7d9c7c';         // 绿松原野
const GRASS2 = '#68896a';
const EARTH = '#cfa36a';         // 赭地
const EARTH2 = '#b78853';
const ROAD = '#e8d7b0';          // 驿道土路（平涂亮赭）
const ROAD2 = '#d5bd8e';
const PINE = '#4c6b4a';
const PINE2 = '#3b5740';
const TRUNK = '#5d4a33';
const WOOD = '#8a6a45';          // 标柱木色
const WOOD2 = '#63513a';
const PAPER = '#f4efe0';
const VERM = '#b03a2e';          // 朱
const TURQ = '#3f8b8b';          // 绿松
const INDIGO = '#2f4f6f';        // 旅人绛/blue
const HAT = '#d9c191';           // 斗笠
const SKIN = '#e8d5b5';

const rnd = (i) => K.hash1(i * 5.17 + 21.3);

// ---------- 天空：蓝→白平涂横带（无渐变） ----------
function sky(ctx) {
  const bands = [
    [0, 118, '#83a5ba'], [118, 236, SKY1], [236, 352, '#a4c0d0'],
    [352, 452, SKY2], [452, 512, '#cfdde0'],
  ];
  for (const [y0, y1, c] of bands) { ctx.fillStyle = c; ctx.fillRect(0, y0, 1000, y1 - y0); }
  // 版印横向纹理：淡印规线（baren 痕，极淡）+ 两道清晰版缝（套色版常见）
  ctx.save(); ctx.globalAlpha = 0.04; ctx.strokeStyle = '#5c7d92'; ctx.lineWidth = 1;
  for (let y = 26; y < 500; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = '#5d7f94'; ctx.lineWidth = 2;
  for (const y of [180, 420]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); }
  ctx.restore();
}

// ---------- 远景：山（一层平涂 + 墨脊线） ----------
function mountain(ctx) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-20, 512);
  ctx.lineTo(60, 486); ctx.lineTo(130, 462); ctx.lineTo(185, 404); ctx.lineTo(235, 352);
  ctx.lineTo(268, 330);                                   // 主峰
  ctx.lineTo(305, 366); ctx.lineTo(350, 402); ctx.lineTo(408, 436); ctx.lineTo(470, 462);
  ctx.lineTo(560, 486); ctx.lineTo(680, 498); ctx.lineTo(1000, 505);
  ctx.lineTo(1000, 530); ctx.lineTo(-20, 530); ctx.closePath();
  ctx.fillStyle = MTN; ctx.fill();
  // 雪顶平涂小块
  ctx.beginPath();
  ctx.moveTo(235, 352); ctx.lineTo(268, 330); ctx.lineTo(300, 362); ctx.lineTo(272, 372);
  ctx.lineTo(252, 366); ctx.closePath();
  ctx.fillStyle = CLOUD; ctx.fill();
  // 墨脊线
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 512);
  ctx.lineTo(60, 486); ctx.lineTo(130, 462); ctx.lineTo(185, 404); ctx.lineTo(235, 352);
  ctx.lineTo(268, 330); ctx.lineTo(305, 366); ctx.lineTo(350, 402); ctx.lineTo(408, 436);
  ctx.lineTo(470, 462); ctx.lineTo(560, 486); ctx.lineTo(680, 498); ctx.lineTo(1000, 505);
  ctx.stroke();
  ctx.restore();
}

// ---------- 切纸式平涂云（低平云带 + 远山横云） ----------
function clouds(ctx) {
  ctx.save(); ctx.fillStyle = CLOUD;
  // 低平横云带（地平线上），边缘带轻微刀切台阶
  const band = (y, h, x0, x1, steps) => {
    ctx.beginPath(); ctx.moveTo(x0, y + h);
    let x = x0;
    for (let i = 0; i < steps; i++) {
      const w = (x1 - x0) / steps;
      const dy = (rnd(x0 + i * 13.7) - 0.5) * h * 0.7;
      ctx.lineTo(x, y + dy); x += w; ctx.lineTo(x, y + dy);
    }
    ctx.lineTo(x1, y + h); ctx.closePath(); ctx.fill();
  };
  band(452, 22, 380, 1000, 7);
  band(430, 16, 60, 430, 5);
  band(300, 14, 470, 720, 4);           // 缠山腰的一缕
  ctx.restore();
  // 云的细墨描边（版线）
  ctx.save(); ctx.strokeStyle = INK; ctx.globalAlpha = 0.5; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(470, 300); ctx.lineTo(720, 302); ctx.stroke();
  ctx.restore();
}

// ---------- 原野与赭地 ----------
function groundBands(ctx) {
  ctx.fillStyle = GRASS; ctx.fillRect(0, 505, 1000, 120);      // 绿松原野带
  ctx.fillStyle = GRASS2;
  ctx.save(); ctx.globalAlpha = 0.5;
  for (let i = 0; i < 5; i++) {                                 // 原野浅丘平涂块
    const x = 60 + i * 210, y = 520 + rnd(i * 9) * 40;
    ctx.beginPath(); ctx.ellipse(x, y, 150, 22, 0, Math.PI, K.TAU); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = EARTH; ctx.fillRect(0, 610, 1000, 390);       // 赭地
  // 地平线墨线
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, 505); ctx.lineTo(1000, 505); ctx.stroke();
}

// ---------- 驿道：斜向纵深（左下→上方偏右消失，恰好穿过鹈鹕行进带） ----------
const ROAD_T = (y) => K.clamp((y - 520) / 480, 0, 1);
const roadL = (y) => K.lerp(380, 0, ROAD_T(y));      // 左缘
const roadR = (y) => K.lerp(470, 500, ROAD_T(y));    // 右缘
function road(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 1000); ctx.lineTo(380, 505); ctx.lineTo(470, 505); ctx.lineTo(500, 1000);
  ctx.closePath();
  ctx.fillStyle = ROAD; ctx.fill();
  // 车辙两道（随纵深收细）
  ctx.strokeStyle = ROAD2; ctx.lineCap = 'round';
  for (const f of [0.33, 0.66]) {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(K.lerp(0, 500, f), 1000); ctx.lineTo(K.lerp(380, 470, f), 507);
    ctx.stroke();
  }
  // 路缘墨线
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, 1000); ctx.lineTo(380, 505); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(500, 1000); ctx.lineTo(470, 505); ctx.stroke();
  ctx.restore();
  // 细石子点（确定性撒布在路带内）
  ctx.save(); ctx.fillStyle = INK;
  for (let i = 0; i < 70; i++) {
    const yy = 530 + rnd(i * 3.1) * 460;
    const lx = roadL(yy), rx = roadR(yy);
    const xx = lx + rnd(i * 7.7) * (rx - lx);
    const t = ROAD_T(yy);
    const s = 1 + t * 2.2;
    ctx.globalAlpha = 0.25 + rnd(i + 5) * 0.3;
    ctx.fillRect(xx, yy, s, s * 0.8);
  }
  ctx.restore();
}

// ---------- 松树（套色版：平涂叶簇 + 墨线勾边） ----------
function pine(ctx, x, y, s, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // 干：弯曲墨线
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -60, 4, -116); ctx.stroke();
  ctx.strokeStyle = TRUNK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -60, 4, -116); ctx.stroke();
  // 枝
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-4, -78); ctx.lineTo(-52, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -100); ctx.lineTo(48, -118); ctx.stroke();
  // 叶簇：平涂团 + 墨齿边
  const tufts = [[-58, -104, 34], [6, -136, 44], [54, -124, 30], [-20, -118, 26]];
  for (const [tx, ty, tr] of tufts) {
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * K.TAU;
      const rr = tr * (1 + 0.16 * Math.sin(a * 5 + seed));
      const px = tx + Math.cos(a) * rr, py = ty + Math.sin(a) * rr * 0.62;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = PINE; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.restore();
}

// ---------- 路边茶屋（赭顶平涂 + 朱檐，远景小体量） ----------
function teahouse(ctx) {
  ctx.save();
  const x = 858, y = 528;                       // 坐落在路右上侧
  // 墙
  ctx.fillStyle = PAPER; ctx.fillRect(x, y - 34, 96, 34);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(x, y - 34, 96, 34);
  // 屋顶（平涂赭 + 墨线）
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 34); ctx.lineTo(x + 26, y - 66); ctx.lineTo(x + 72, y - 66); ctx.lineTo(x + 108, y - 34);
  ctx.closePath();
  ctx.fillStyle = EARTH2; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  // 朱色檐条
  ctx.fillStyle = VERM; ctx.fillRect(x - 12, y - 36, 120, 5);
  // 暖帘小方块
  ctx.fillStyle = INDIGO; ctx.fillRect(x + 30, y - 30, 14, 18); ctx.fillRect(x + 50, y - 30, 14, 18);
  // 屋前小旗杆
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 6, y - 66); ctx.lineTo(x + 6, y - 92); ctx.stroke();
  ctx.fillStyle = TURQ; ctx.fillRect(x + 6, y - 92, 20, 12);
  ctx.restore();
}

// ---------- 驿站木标柱（里程/站标：木柱 + 名札 + 朱印点） ----------
function postSign(ctx, x, y, s, label) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // 柱
  ctx.fillStyle = WOOD; ctx.fillRect(-9, -190, 18, 190);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-9, -190, 18, 190);
  ctx.fillStyle = WOOD2; ctx.fillRect(-9, -190, 6, 190);          // 柱侧暗条
  // 横札（白地墨框）
  ctx.fillStyle = PAPER; ctx.fillRect(-44, -196, 88, 52);
  ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.strokeRect(-44, -196, 88, 52);
  K.text(ctx, label, 0, -159, { size: 26, fam: K.F.serif, weight: 700, color: INK, align: 'center' });
  // 柱头木环（朱）
  ctx.fillStyle = VERM; ctx.fillRect(-12, -186, 24, 7);
  ctx.restore();
}

// ---------- 旅人（斗笠 + 背负行筐；步行相位由外部给定） ----------
function traveler(ctx, x, y, s, opts = {}) {
  const { seed = 0, cloth = INDIGO, walk = 0, hatLift = 0, lookBack = false } = opts;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 腿（迈步抬脚）
  const sw = Math.sin(walk * K.TAU) * 13;
  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-2, -34); ctx.lineTo(-6 - sw * 0.5, -16 - Math.max(0, sw) * 0.35); ctx.lineTo(-9 - sw, 0 - Math.max(0, sw) * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -34); ctx.lineTo(6 + sw * 0.5, -16 - Math.max(0, -sw) * 0.35); ctx.lineTo(9 + sw, 0 - Math.max(0, -sw) * 0.5); ctx.stroke();
  // 草鞋点
  ctx.fillStyle = INK;
  ctx.fillRect(-13 - sw, -2 - Math.max(0, sw) * 0.5, 8, 3);
  ctx.fillRect(5 + sw, -2 - Math.max(0, -sw) * 0.5, 8, 3);
  // 身体（和服长袍：平涂 + 墨线）
  ctx.beginPath();
  ctx.moveTo(-13, -80); ctx.lineTo(13, -80); ctx.lineTo(16, -30); ctx.lineTo(-16, -30); ctx.closePath();
  ctx.fillStyle = cloth; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  // 腰带
  ctx.fillStyle = (seed % 2) ? VERM : TURQ; ctx.fillRect(-14, -52, 28, 7);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(-14, -52, 28, 7);
  // 背负行筐（肩后斜筐 + 捆扎线）
  ctx.save(); ctx.translate(-16, -62); ctx.rotate(-0.22);
  ctx.fillStyle = '#b99a63'; ctx.fillRect(-13, -17, 26, 30);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-13, -17, 26, 30);
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-13, -7); ctx.lineTo(13, -7); ctx.moveTo(-13, 3); ctx.lineTo(13, 3); ctx.stroke();
  ctx.restore();
  // 绑腿背包带
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -78); ctx.lineTo(-13, -50); ctx.stroke();
  // 头 + 发髻
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(lookBack ? -3 : 3, -92, 9, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(lookBack ? -5 : 1, -98, 4.2, 0, K.TAU); ctx.fill();     // 发髻
  if (lookBack) {                                                                   // 回头：脸上一只眼 + 朝左
    ctx.fillStyle = INK; ctx.fillRect(-7, -94, 2.4, 2.4);
  }
  // 斗笠（被风掀起一角 → 绕后缘旋转）
  ctx.save();
  ctx.translate(lookBack ? -3 : 3, -98);
  ctx.rotate(hatLift);
  ctx.beginPath(); ctx.moveTo(-21, 0); ctx.quadraticCurveTo(0, -17, 21, 0); ctx.closePath();
  ctx.fillStyle = HAT; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,70,30,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-14, -2.5); ctx.quadraticCurveTo(0, -11, 14, -2.5); ctx.stroke();
  ctx.restore();
  // 风掀起的衣摆（与帽同相）
  if (hatLift > 0.02) {
    ctx.fillStyle = cloth;
    ctx.beginPath(); ctx.moveTo(14, -34); ctx.lineTo(14 + hatLift * 34, -40); ctx.lineTo(15, -44); ctx.closePath();
    ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.restore();
}

// ---------- 面板 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const beat = local * 2;                                   // 强拍每 0.5s
  sky(ctx);
  mountain(ctx);
  clouds(ctx);
  groundBands(ctx);
  road(ctx);
  teahouse(ctx);
  // 远景小小队（路上两三个小黑点，增强纵深；静止=版画质点景）
  traveler(ctx, 522, 545, 0.20, { seed: 9, cloth: EARTH2 });
  traveler(ctx, 546, 538, 0.17, { seed: 3, cloth: GRASS2 });
  traveler(ctx, 560, 556, 0.22, { seed: 6, cloth: WOOD2 });
  // 近景旅人队列 4 人（纵列朝右上行进）；步行相位错开
  const walkA = (local * 1.1) % 1;                          // 稳定步频
  // 帽被风掀：第2小节强拍对位（local≈2.0–3.5 之间两次阵风，落在拍上）
  const gust1 = K.window01(beat, 4.6, 7.4, 0.12, 0.12);     // local 2.3–3.7
  const gust2 = K.window01(beat, 8.6, 10.2, 0.12, 0.12) * 0.6;
  const flutter = 1 + 0.18 * Math.sin(local * 24);          // 高频颤动（纯 local）
  const lift = (gust1 + gust2) * 0.30 * flutter;
  traveler(ctx, 662, 664, 0.92, { seed: 1, cloth: INDIGO, walk: walkA, hatLift: lift, lookBack: lift > 0.05 });
  traveler(ctx, 726, 642, 0.78, { seed: 2, cloth: TURQ, walk: (walkA + 0.5) % 1 });
  traveler(ctx, 780, 628, 0.66, { seed: 4, cloth: WOOD, walk: (walkA + 0.25) % 1 });
  traveler(ctx, 828, 615, 0.56, { seed: 7, cloth: EARTH2, walk: (walkA + 0.75) % 1 });
  // 近景：驿站木标柱 + 松树（框住左下）
  postSign(ctx, 172, 902, 1.05, '宿');
  pine(ctx, 96, 1000, 1.25, 2);
  pine(ctx, 402, 512, 0.42, 5);                             // 地平线上小松（远）
  // 低平地气（贴地平的一条淡雾，切纸感）
  ctx.save(); ctx.fillStyle = 'rgba(248,244,232,0.5)'; ctx.fillRect(0, 496, 1000, 14); ctx.restore();
  // 和纸纤维 + 版印轻噪（全场统一纸感，量小）
  K.paperGrain(ctx, 1000, 1000, 0.045, 42, true, 1700);
  K.paperGrain(ctx, 1000, 1000, 0.03, 7, false, 900);
  if (env.thumb) { ctx.fillStyle = 'rgba(244,236,216,0.08)'; ctx.fillRect(0, 0, 1000, 1000); }
}

// ---------- 路上鹈鹕：套色版画版（粗墨轮廓 + 白羽平涂 + 朱喙） ----------
export function rig(ctx, t, p) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 墨影（贴地，浮世绘人物脚下常见）
  ctx.fillStyle = 'rgba(35,37,46,0.32)';
  ctx.beginPath(); ctx.ellipse(p.cx, 704, 138, 11, 0, 0, K.TAU); ctx.fill();
  // 车轮：平涂暗青轮面 + 轮辐 + 粗墨环
  for (const w of [p.wheelRear, p.wheelFront]) {
    ctx.fillStyle = '#cfd8d4';
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 2, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(35,37,46,0.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = w.a + (i / 8) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x + Math.cos(a) * 8, w.y + Math.sin(a) * 8);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 8), w.y + Math.sin(a) * (w.r - 8)); ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, K.TAU); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(w.x, w.y, 6, 0, K.TAU); ctx.fill();
  }
  // 车架 + 曲柄：朱色木框墨边
  ctx.strokeStyle = INK; ctx.lineWidth = 9;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.strokeStyle = VERM; ctx.lineWidth = 4.6;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  // 腿（墨线）
  ctx.lineWidth = 6.5;
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  // 身体：白羽平涂 + 粗墨轮廓（浮世绘鸟獣画手法）
  const bx = p.hip.x + 8, by = p.hip.y - 34;
  ctx.beginPath(); ctx.ellipse(bx, by, 76, 47, -0.12, 0, K.TAU);
  ctx.fillStyle = '#f2eee2'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  // 翅上覆羽一道平涂 + 墨弧
  ctx.beginPath(); ctx.ellipse(bx - 6, by + 4, 46, 24, -0.18, 0, Math.PI);
  ctx.fillStyle = '#d8d2c0'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(bx - 6, by + 4, 46, 24, -0.18, 0.1, Math.PI - 0.1); ctx.stroke();
  // 尾羽（墨笔三撇）
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.tail.x, p.tail.y); ctx.lineTo(p.tail.x - 32, p.tail.y - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.tail.x, p.tail.y + 5); ctx.lineTo(p.tail.x - 34, p.tail.y + 1); ctx.stroke();
  // 长颈（白羽墨边）
  ctx.lineWidth = 15; ctx.strokeStyle = '#f2eee2';
  ctx.beginPath(); ctx.moveTo(bx + 34, by - 26);
  ctx.quadraticCurveTo(p.neck.x - 10, p.neck.y + 20, p.head.x - 6, p.head.y + 2); ctx.stroke();
  ctx.lineWidth = 5.5; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(bx + 42, by - 34);
  ctx.quadraticCurveTo(p.neck.x - 14, p.neck.y + 14, p.head.x - 10, p.head.y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + 26, by - 16);
  ctx.quadraticCurveTo(p.neck.x - 22, p.neck.y + 26, p.head.x - 12, p.head.y + 8); ctx.stroke();
  // 头
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 15, 0, K.TAU);
  ctx.fillStyle = '#f2eee2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  // 大嘴 + 喉囊：朱平涂 + 墨线（鹈鹕标志）
  ctx.beginPath();
  ctx.moveTo(p.head.x + 10, p.head.y - 7);
  ctx.lineTo(p.bill.x + 6, p.bill.y - 2);
  ctx.quadraticCurveTo(p.throat.x + 34, p.throat.y + 20, p.head.x + 2, p.head.y + 15);
  ctx.closePath();
  ctx.fillStyle = '#dd6b3f'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.stroke();
  // 嘴缝
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(p.head.x + 12, p.head.y + 2); ctx.lineTo(p.bill.x + 2, p.bill.y + 1); ctx.stroke();
  // 眼
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.head.x + 2, p.head.y - 4, 2.6, 0, K.TAU); ctx.fill();
  // 翅手 → 车把
  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bx + 24, by - 6);
  ctx.quadraticCurveTo(p.wingTip.x - 30, p.wingTip.y + 16, p.bars.x, p.bars.y); ctx.stroke();
  // 头顶一点笠檐色小羽冠（呼应旅人斗笠）
  ctx.fillStyle = HAT;
  ctx.beginPath(); ctx.ellipse(p.head.x - 2, p.head.y - 15, 12, 4.5, -0.25, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// ---------- 标题卡：「东海道 鹈鹕宿」式虚构地名木标（screen 空间，1920×1080） ----------
export function title(ctx, i, local, sx0, sw, a) {
  if (a <= 0.004) return;
  ctx.save(); ctx.globalAlpha = a;
  const cx = sx0 + 210;                       // 立柱中心（左下，避开右侧队列）
  const top = 470, boardH = 200;
  // 立土坡
  ctx.fillStyle = EARTH2;
  ctx.beginPath(); ctx.ellipse(cx, 872, 54, 12, 0, 0, K.TAU); ctx.fill();
  // 木柱
  ctx.fillStyle = WOOD; ctx.fillRect(cx - 10, top + boardH - 8, 20, 884 - (top + boardH));
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(cx - 10, top + boardH - 8, 20, 884 - (top + boardH));
  // 名札（白地双框，竖书右起）
  ctx.fillStyle = PAPER; ctx.fillRect(cx - 66, top, 132, boardH);
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(cx - 66, top, 132, boardH);
  ctx.lineWidth = 2; ctx.strokeRect(cx - 58, top + 8, 116, boardH - 16);
  // 右栏：東海道
  const chars1 = ['东', '海', '道'];
  chars1.forEach((c, k) =>
    K.text(ctx, c, cx + 28, top + 62 + k * 52, { size: 40, fam: K.F.serif, weight: 700, color: INK, align: 'center' }));
  // 左栏：鹈鹕宿
  const chars2 = ['鹈', '鹕', '宿'];
  chars2.forEach((c, k) =>
    K.text(ctx, c, cx - 28, top + 62 + k * 52, { size: 40, fam: K.F.serif, weight: 700, color: '#2a2a34', align: 'center' }));
  // 朱印角标
  ctx.fillStyle = VERM; ctx.fillRect(cx + 30, top + boardH - 34, 22, 22);
  K.text(ctx, '鹈', cx + 41, top + boardH - 18, { size: 15, fam: K.F.serif, weight: 700, color: PAPER, align: 'center' });
  // 虚构注记（小字横排，1080p 可读）
  K.text(ctx, 'Pelicano-juku · 虚构驿站 · 1830s', cx, top + boardH + 34,
    { size: 20, fam: K.F.latin, color: '#f0e8d4', align: 'center' });
  ctx.restore();
}

// ---------- brush 纹理层：极淡纸色晕（允许失败，不拖垮画面） ----------
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(2);
  brush.wash('rgba(246,240,224,0.09)');
  brush.circle(-230, -250, 430);
  brush.circle(240, -160, 300);
  brush.noWash();
}
