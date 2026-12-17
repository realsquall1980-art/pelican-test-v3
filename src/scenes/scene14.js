// 14 《诺斯费拉图》（1922，德国表现主义默片）——全片唯一的黑白灰版块
// 构成：尖顶山墙老宅外墙 + 斜向贯穿的室外楼梯 + 月光冷灰 + 圆形强暗角 + 密集胶片颗粒。
// 梗：路上没有实体鹈鹕（hideRig=true），只有墙上一道被拉长的影子在骑车；
//     第2小节起影子自己缓缓骑上楼梯；5.4–6.0 影子停在楼梯中段，轮廓微微"通电"发白亮描边
//     （给 14→15「影子变示波器绿线」的转场接光）。
// 铁律：纯函数、纯灰阶（r=g=b）、无外部素材、闪烁用 hash1(floor(t*8)) 且幅度 ≤3%。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

// —— 纯灰阶调色板（不加任何彩色）——
const C = {
  skyTop: '#1a1a1a', skyBot: '#333333',
  moon: '#efefef', moonHalo: 'rgba(235,235,235,',
  wall: '#7a7a7a', wallLit: '#9b9b9b', wallDark: '#3f3f3f',
  roof: '#1f1f1f', timber: '#2b2b2b', timberHi: '#a8a8a8',
  win: '#0c0c0c', winFrame: '#5c5c5c', winLit: '#c9c9c9',
  stair: '#4d4d4d', stairTread: '#a0a0a0', rail: '#242424',
  street: '#161616', streetHi: '#2e2e2e',
  shade: '#000000', door: '#101010',
};

// —— 室外楼梯（斜向贯穿画面，影子沿它往上骑）——
const STAIR = { x0: 286, y0: 742, x1: 800, y1: 300 };
const stairPt = (q) => ({ x: K.lerp(STAIR.x0, STAIR.x1, q), y: K.lerp(STAIR.y0, STAIR.y1, q) });
const STAIR_ANG = Math.atan2(STAIR.y1 - STAIR.y0, STAIR.x1 - STAIR.x0); // 负角=右上
const rnd = (i) => K.hash1(i * 2.13 + 17.7);

// —— 影子沿墙的行进轨迹：0–2 街面（骑进来），2–5.4 缓爬楼梯到中段，之后停住 ——
// 相位用 local 的分段闭式积分（纯函数、无跨帧状态）：踩踏由快转极慢=爬楼吃力。
function crankPhase(local) {
  const seg = (a, b, v) => v * K.clamp(local - a, 0, b - a);
  return 0.35 + seg(0, 2, 1.05) + seg(2, 5.4, 0.30) + seg(5.4, 6.0, 0.05);
}
function shadowState(local) {
  if (local < 2.0) {                                    // 街面骑行
    const u = K.easeInOut(K.clamp(local / 2, 0, 1));
    return { x: K.lerp(-190, STAIR.x0, u), y: STAIR.y0, ang: 0, stretch: 1.30, lean: -0.34 };
  }
  const q = 0.50 * K.easeInOut(K.clamp((local - 2) / 3.4, 0, 1));  // 缓爬至楼梯中段
  const pt = stairPt(q);
  const blend = K.easeInOut(K.clamp((local - 2) / 0.45, 0, 1));
  return {
    x: pt.x, y: pt.y,
    ang: STAIR_ANG * blend,
    // 越往上，影子被月光拉得越长
    stretch: K.lerp(1.30, 1.62, q * 2),
    lean: K.lerp(-0.34, -0.56, q * 2),
  };
}

// —— 鹈鹕+自行车的剪影（grow>0 时同一套几何放大一圈 → 用作白亮描边）——
function figure(ctx, p, color, lw, grow = 0) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 两轮
  ctx.lineWidth = lw + grow * 1.7;
  for (const w of [p.wheelRear, p.wheelFront]) {
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r + grow * 0.8, 0, K.TAU); ctx.stroke();
  }
  // 车架
  ctx.beginPath();
  for (const [a, b] of p.frame) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
  ctx.stroke();
  // 曲柄+脚踏+双腿
  ctx.lineWidth = (lw + grow * 1.7) * 0.8;
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  // 身+尾
  ctx.beginPath(); ctx.ellipse(p.hip.x + 8, p.hip.y - 34, 78 + grow, 50 + grow * 0.7, -0.12, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(p.tail.x - 4, p.tail.y - 6);
  ctx.lineTo(p.tail.x - 46 - grow, p.tail.y - 20 - grow); ctx.lineTo(p.tail.x - 52 - grow, p.tail.y + 10 + grow);
  ctx.closePath(); ctx.fill();
  // 颈
  ctx.lineWidth = (lw + grow * 1.7) * 1.15;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 32, p.hip.y - 56);
  ctx.quadraticCurveTo(p.neck.x - 14, p.neck.y + 26, p.head.x - 6, p.head.y + 2); ctx.stroke();
  // 头 + 长嘴喉囊（默片影子里最"诺斯费拉图"的一笔）
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 15 + grow, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(p.head.x + 4, p.head.y - 12 - grow);
  ctx.lineTo(p.bill.x + 22 + grow * 1.6, p.bill.y + 4);
  ctx.quadraticCurveTo(p.throat.x + 12, p.throat.y + 40 + grow, p.head.x - 2, p.head.y + 16 + grow);
  ctx.closePath(); ctx.fill();
  // 翅膀手扶把
  ctx.lineWidth = (lw + grow * 1.7) * 0.7;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 48, p.hip.y - 46);
  ctx.quadraticCurveTo(p.wingTip.x - 30, p.wingTip.y + 20, p.bars.x, p.bars.y); ctx.stroke();
  ctx.restore();
}

// —— 墙上那道拉长的影子（含 5.4s 起的"通电"白亮描边）——
function wallShadow(ctx, local) {
  const st = shadowState(local);
  const p = pose(crankPhase(local), { cadence: 1 });
  // 末拍"通电"：轮廓微微发亮（下一格示波器开场接绿线）
  const glow = K.window01(local, 5.4, 6.0, 0.42, 0.0);
  const wob = K.jit(local * 3, 11, 0.02);                       // 极轻微投影摆动
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.ang);
  ctx.transform(1, 0, st.lean + wob, 1, 0, 0);                  // 斜切=墙上投影
  ctx.scale(0.60, 0.60 * st.stretch);
  ctx.translate(-500, -700);
  // 1) 软边黑影（大扩散=月光远、边缘虚）
  ctx.save();
  try { ctx.filter = 'blur(7px)'; } catch (e) { /* 不支持就少一层虚 */ }
  ctx.globalAlpha = 0.62;
  figure(ctx, p, C.shade, 20, 6);
  ctx.restore();
  // 2) 影子本体（实core，稍小，读得出骑行）
  ctx.globalAlpha = 0.86;
  figure(ctx, p, C.shade, 13, 0);
  // 3) 通电描边：白亮外描边 + 光晕，逐拍增强到版块末
  if (glow > 0.01) {
    // 2026-12-17（GAP A4）：末拍「通电」从白亮改成磷光绿——与下一格示波器同色，强拍硬切即无缝
    ctx.save();
    ctx.globalAlpha = 0.9 * glow;
    try { ctx.shadowColor = 'rgba(61,255,139,0.98)'; ctx.shadowBlur = 30 * glow; } catch (e) { /* 无光晕仍可读 */ }
    figure(ctx, p, 'rgba(150,255,196,0.95)', 9, 3.5 * glow);
    ctx.restore();
    ctx.save();                                             // 外圈绿晕（第二层，同形）
    ctx.globalAlpha = 0.42 * glow;
    try { ctx.shadowColor = 'rgba(61,255,139,0.9)'; ctx.shadowBlur = 16 * glow; } catch (e) { /* */ }
    figure(ctx, p, 'rgba(61,255,139,0.85)', 6, 10 * glow);
    ctx.restore();
    ctx.save();                                             // 再压一层深芯=描边变细环
    ctx.globalAlpha = 0.8 * glow;
    figure(ctx, p, C.shade, 13, 0);
    ctx.restore();
  }
  ctx.restore();
}

// —— 尖顶山墙老宅（表现主义不对称、半木构）——
function house(ctx) {
  // 墙体
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(118, 742); ctx.lineTo(118, 372); ctx.lineTo(408, 96); ctx.lineTo(742, 344); ctx.lineTo(742, 742);
  ctx.closePath();
  const g = ctx.createLinearGradient(118, 0, 742, 0);
  g.addColorStop(0, C.wallDark); g.addColorStop(0.42, C.wall); g.addColorStop(0.86, C.wallLit); g.addColorStop(1, C.wall);
  ctx.fillStyle = g; ctx.fill();
  ctx.clip();
  // 月光在墙面的斜向扫光
  const mg = ctx.createLinearGradient(742, 180, 220, 742);
  mg.addColorStop(0, 'rgba(240,240,240,0.24)'); mg.addColorStop(0.5, 'rgba(240,240,240,0.05)'); mg.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = mg; ctx.fillRect(100, 80, 680, 700);
  // 半木构横梁＋斜撑（表现主义的墙面线条）
  ctx.strokeStyle = C.timber; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (const y of [372, 470, 566, 662]) { ctx.beginPath(); ctx.moveTo(112, y); ctx.lineTo(750, y); ctx.stroke(); }
  ctx.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    const x = 150 + i * 128;
    ctx.beginPath(); ctx.moveTo(x, 372); ctx.lineTo(x + 96, 470); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 96, 372); ctx.lineTo(x, 470); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 566); ctx.lineTo(x, 662); ctx.stroke();
  }
  // 受光面的高光棱
  ctx.strokeStyle = 'rgba(225,225,225,0.30)'; ctx.lineWidth = 3;
  for (const y of [371, 469, 565, 661]) { ctx.beginPath(); ctx.moveTo(112, y); ctx.lineTo(750, y); ctx.stroke(); }
  ctx.restore();

  // 陡峭屋顶（厚黑檐）＋山墙尖
  ctx.save();
  ctx.strokeStyle = C.roof; ctx.lineWidth = 26; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(92, 392); ctx.lineTo(408, 84); ctx.lineTo(768, 356); ctx.stroke();
  ctx.strokeStyle = 'rgba(215,215,215,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(104, 378); ctx.lineTo(408, 78); ctx.lineTo(756, 348); ctx.stroke();
  ctx.restore();

  // 窗：下部两扇拱窗（全黑）、山墙上一扇圆窗（透出一点月光）
  archedWindow(ctx, 214, 596, 96, 128);
  archedWindow(ctx, 470, 600, 84, 112);
  archedWindow(ctx, 300, 412, 74, 96);
  ctx.save();
  ctx.fillStyle = C.door; ctx.beginPath(); ctx.arc(566, 452, 44, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = C.winFrame; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(566, 452, 44, 0, K.TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,20,20,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(566, 408); ctx.lineTo(566, 496); ctx.moveTo(522, 452); ctx.lineTo(610, 452); ctx.stroke();
  ctx.fillStyle = 'rgba(230,230,230,0.16)'; ctx.beginPath(); ctx.arc(554, 440, 18, 0, K.TAU); ctx.fill();  // 月反光
  ctx.restore();

  // 大门（左下，黑洞）
  ctx.save(); ctx.fillStyle = C.door;
  ctx.beginPath(); ctx.moveTo(150, 742); ctx.lineTo(150, 664);
  ctx.quadraticCurveTo(188, 616, 226, 664); ctx.lineTo(226, 742); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.winFrame; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
}
function archedWindow(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = C.win;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y + h / 2); ctx.lineTo(x - w / 2, y - h / 2);
  ctx.quadraticCurveTo(x, y - h / 2 - w * 0.62, x + w / 2, y - h / 2); ctx.lineTo(x + w / 2, y + h / 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.winFrame; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(30,30,30,0.85)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y - h / 2 - w * 0.3); ctx.lineTo(x, y + h / 2);
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  ctx.restore();
}

// —— 室外楼梯：斜向贯穿，台阶 + 栏杆 ——
function staircase(ctx) {
  const dx = STAIR.x1 - STAIR.x0, dy = STAIR.y1 - STAIR.y0;
  const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;            // 法向（左下）
  const T = 46;                       // 梯身厚
  ctx.save();
  // 梯身
  ctx.beginPath();
  ctx.moveTo(STAIR.x0 + nx * 4, STAIR.y0 + ny * 4);
  ctx.lineTo(STAIR.x1 + nx * 4, STAIR.y1 + ny * 4);
  ctx.lineTo(STAIR.x1 + nx * (4 + T), STAIR.y1 + ny * (4 + T));
  ctx.lineTo(STAIR.x0 + nx * (4 + T), STAIR.y0 + ny * (4 + T));
  ctx.closePath();
  const g = ctx.createLinearGradient(STAIR.x0, STAIR.y0, STAIR.x1, STAIR.y1);
  g.addColorStop(0, '#3a3a3a'); g.addColorStop(1, '#5f5f5f');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = 4; ctx.stroke();
  // 台阶面（受光的水平踏面）
  const steps = 18;
  for (let i = 0; i < steps; i++) {
    const a = i / steps, b = (i + 0.72) / steps;
    const p0 = { x: STAIR.x0 + dx * a, y: STAIR.y0 + dy * a };
    const p1 = { x: STAIR.x0 + dx * b, y: STAIR.y0 + dy * b };
    ctx.beginPath();
    ctx.moveTo(p0.x + nx * 4, p0.y + ny * 4);
    ctx.lineTo(p1.x + nx * 4, p1.y + ny * 4);
    ctx.lineTo(p1.x + nx * 15, p1.y + ny * 15);
    ctx.lineTo(p0.x + nx * 15, p0.y + ny * 15);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#8e8e8e' : C.stairTread; ctx.fill();
    ctx.strokeStyle = 'rgba(15,15,15,0.75)'; ctx.lineWidth = 2.2; ctx.stroke();
  }
  // 栏杆（影子爬梯时的骨架参照）
  const railTop = 108;
  ctx.strokeStyle = C.rail; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(STAIR.x0 + nx * 12, STAIR.y0 + ny * 12 - railTop);
  ctx.lineTo(STAIR.x1 + nx * 12, STAIR.y1 + ny * 12 - railTop);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i <= 12; i++) {
    const a = i / 12;
    const bx = STAIR.x0 + dx * a + nx * 12, by = STAIR.y0 + dy * a + ny * 12;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - railTop); ctx.stroke();
  }
  // 梯下投影
  ctx.globalAlpha = 0.42; ctx.fillStyle = '#0a0a0a';
  ctx.beginPath();
  ctx.moveTo(STAIR.x0 + nx * (4 + T), STAIR.y0 + ny * (4 + T));
  ctx.lineTo(STAIR.x1 + nx * (4 + T), STAIR.y1 + ny * (4 + T));
  ctx.lineTo(STAIR.x1 + nx * (4 + T) - 26, STAIR.y1 + ny * (4 + T) + 40);
  ctx.lineTo(STAIR.x0 + nx * (4 + T) - 26, 742);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function moon(ctx, local) {
  const x = 884, y = 128, r = 62;
  const fl = (K.hash1(Math.floor(local * 8)) - 0.5) * 0.05;   // 极轻微
  ctx.save();
  const hg = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4.6);
  hg.addColorStop(0, C.moonHalo + (0.30 + fl) + ')');
  hg.addColorStop(0.45, C.moonHalo + '0.10)');
  hg.addColorStop(1, C.moonHalo + '0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, r * 4.6, 0, K.TAU); ctx.fill();
  ctx.fillStyle = C.moon; ctx.beginPath(); ctx.arc(x, y, r, 0, K.TAU); ctx.fill();
  ctx.fillStyle = 'rgba(150,150,150,0.35)';                    // 月面斑
  for (let i = 0; i < 7; i++) {
    const a = rnd(i + 3) * K.TAU, rr = rnd(i * 7) * r * 0.62;
    ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 5 + rnd(i) * 11, 4 + rnd(i * 3) * 8, a, 0, K.TAU); ctx.fill();
  }
  // 两只蝙蝠（默片常用点缀，确定性扇翼）
  for (let i = 0; i < 2; i++) {
    const bx = x - 210 - i * 96 + Math.sin(local * 1.3 + i * 2.1) * 22;
    const by = y + 96 + i * 52 + Math.sin(local * 0.9 + i) * 12;
    const sp = 0.55 + 0.45 * Math.sin(local * 6 + i * 1.7);
    ctx.strokeStyle = '#0d0d0d'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - 17, by);
    ctx.quadraticCurveTo(bx - 8, by - 13 * sp, bx, by);
    ctx.quadraticCurveTo(bx + 8, by - 13 * sp, bx + 17, by); ctx.stroke();
  }
  ctx.restore();
}

function street(ctx) {
  const g = ctx.createLinearGradient(0, 700, 0, 1000);
  g.addColorStop(0, C.streetHi); g.addColorStop(0.35, C.street); g.addColorStop(1, '#0a0a0a');
  ctx.fillStyle = g; ctx.fillRect(0, 700, 1000, 300);
  // 石板缝（确定性）
  ctx.save(); ctx.strokeStyle = 'rgba(200,200,200,0.10)'; ctx.lineWidth = 2;
  for (let i = 0; i < 13; i++) {
    const y = 712 + i * 21 + rnd(i) * 6;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y + (rnd(i * 5) - 0.5) * 8); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,200,200,0.07)';
  for (let i = 0; i < 22; i++) {
    const x = i * 47 + rnd(i * 11) * 30;
    ctx.beginPath(); ctx.moveTo(x, 704); ctx.lineTo(x - 40, 1000); ctx.stroke();
  }
  ctx.restore();
}

export function draw(ctx, local, global, meta, env = {}) {
  // 夜空（纯灰阶）
  const sky = ctx.createLinearGradient(0, 0, 0, 1000);
  sky.addColorStop(0, C.skyTop); sky.addColorStop(0.55, '#242424'); sky.addColorStop(1, C.skyBot);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 1000);

  moon(ctx, local);
  street(ctx);
  house(ctx);
  staircase(ctx);
  wallShadow(ctx, local);            // 唯一动的东西：墙上的影子（路上没有实体鹈鹕）

  // 远处邻宅剪影（压黑两侧，收成默片景深）
  ctx.save(); ctx.fillStyle = '#0e0e0e';
  ctx.beginPath(); ctx.moveTo(0, 1000); ctx.lineTo(0, 470); ctx.lineTo(58, 400); ctx.lineTo(112, 470); ctx.lineTo(112, 1000); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1000, 1000); ctx.lineTo(1000, 520); ctx.lineTo(944, 452); ctx.lineTo(886, 520); ctx.lineTo(886, 1000); ctx.closePath(); ctx.fill();
  ctx.restore();

  // —— 默片质感：闪烁（≤3%）+ 密集颗粒 + 圆形强暗角 ——
  const fstep = Math.floor(global * 8);
  const fl = (K.hash1(fstep) * 2 - 1) * 0.03;                 // 按 floor(t*8) 分档，极轻微
  ctx.fillStyle = fl > 0 ? `rgba(255,255,255,${fl})` : `rgba(0,0,0,${-fl})`;
  ctx.fillRect(0, 0, 1000, 1000);
  for (let i = 0; i < 3; i++) {                               // 胶片竖划/脏点（每档换位置）
    const h = K.hash1(fstep * 13.7 + i * 91);
    if (h > 0.72) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + (h - 0.72) * 0.12})`;
      ctx.fillRect(h * 1000, 0, 1.6, 1000);
    }
    const h2 = K.hash1(fstep * 7.3 + i * 55 + 11);
    if (h2 > 0.86) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(h2 * 1000, h2 * 500, 3, 3); }
  }
  K.paperGrain(ctx, 1000, 1000, 0.15, 14, true, 5600);
  K.paperGrain(ctx, 1000, 1000, 0.10, 41, false, 4200);
  K.vignette(ctx, 1000, 1000, 0.72, 'rgba(0,0,0,');
  K.vignette(ctx, 1000, 1000, 0.46, 'rgba(0,0,0,');
  if (env.thumb) { ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(0, 0, 1000, 1000); }
}

// 路上不出现实体鹈鹕：本版块格内自画影子
export const hideRig = true;

export const title = null;
