// 01 撒哈拉岩画（约前4000，塔西里风格）
// 赭石颜料画在岩壁上：岩面起伏+裂隙+剥落，牧人与牛群停下来围观。
// 岩画鹈鹕自行车 = 粗赭红剪影+凿刻感；第2小节=全崖定格（颜料"呼吸"减到最低）。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

const ROCK = { base: '#8a5a36', hi: '#a9764a', lo: '#5f3c22', crack: '#3c2413' };
const OCHRE = '#9c3b1e', OCHRE2 = '#7a2d16';

function rnd(i) { return K.hash1(i * 7.31 + 13.7); }

function rockFace(ctx, local) {
  // 底色 + 低频起伏
  K.ground(ctx, 1000, 1000, { base: ROCK.base, mottle: ROCK.hi, mottleA: 0.5, grain: ROCK.lo, grainA: 0.16, seed: 11 });
  // 岩层条带
  ctx.save(); ctx.globalAlpha = 0.16;
  for (let i = 0; i < 7; i++) {
    const y0 = rnd(i * 3 + 1) * 1000;
    ctx.fillStyle = i % 2 ? ROCK.hi : ROCK.lo;
    ctx.beginPath(); ctx.moveTo(0, y0);
    for (let x = 0; x <= 1000; x += 50) ctx.lineTo(x, y0 + Math.sin(x * 0.01 + i * 2.1) * 26 + (rnd(x + i) - 0.5) * 18);
    ctx.lineTo(1000, y0 + 40 + rnd(i + 9) * 40); ctx.lineTo(0, y0 + 34); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // 裂隙（凿在画面之上，确定性）
  ctx.save(); ctx.strokeStyle = ROCK.crack; ctx.lineCap = 'round';
  for (let c = 0; c < 5; c++) {
    const x0 = rnd(c * 17 + 5) * 1000, y0 = rnd(c * 29 + 7) * 1000;
    ctx.globalAlpha = 0.35 + rnd(c + 2) * 0.3;
    ctx.lineWidth = 1.2 + rnd(c + 30) * 2.4;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    let x = x0, y = y0;
    for (let s2 = 0; s2 < 8; s2++) {
      x += (rnd(c * 50 + s2) - 0.4) * 60; y += (rnd(c * 70 + s2) - 0.2) * 55;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // 剥落斑点（露出浅色岩体）
  ctx.save(); ctx.fillStyle = 'rgba(206,170,128,0.30)';
  for (let i = 0; i < 26; i++) {
    const x = rnd(i * 13 + 1) * 1000, y = rnd(i * 23 + 3) * 1000, r = 4 + rnd(i + 50) * 16;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, rnd(i) * Math.PI, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
}

// 岩画动物/人 = 实心剪影 + 边缘凿刻毛刺
function silhouette(ctx, pts, color, scale = 1, seed = 0) {
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x * scale, y * scale) : ctx.moveTo(x * scale, y * scale));
  ctx.closePath(); ctx.fill();
  // 凿刻毛刺
  ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4;
  for (let i = 0; i < 10; i++) {
    const a = rnd(seed * 13 + i * 3.3) * K.TAU;
    const p = pts[Math.floor(rnd(seed + i) * pts.length)];
    const x = p[0] * scale + Math.cos(a) * 8, y = p[1] * scale + Math.sin(a) * 8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (3 + rnd(i) * 5), y + Math.sin(a) * (3 + rnd(i) * 5)); ctx.stroke();
  }
  ctx.restore();
}

function cow(ctx, x, y, s, flip, seed, still) {
  // 塔西里风格牛：大弯角、圆润背线、细腿（岩画经典形）
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  ctx.fillStyle = OCHRE2; ctx.strokeStyle = OCHRE2; ctx.lineCap = 'round';
  const A = still ? 0 : Math.sin(K.TAU * (0.5 + Math.sin(seed))) * 0.02;  // 几乎不动，偶尔甩尾
  ctx.beginPath();
  ctx.moveTo(-60, 0);
  ctx.bezierCurveTo(-52, -34, 18, -44, 42, -22);   // 背
  ctx.lineTo(58, -26); ctx.lineTo(56, -12);        // 颈/头基
  ctx.bezierCurveTo(74, -14, 78, -2, 62, 2);       // 头
  ctx.lineTo(40, 8); ctx.bezierCurveTo(16, 16, -34, 14, -52, 6); ctx.closePath();
  ctx.fill();
  // 角（标志性大弯角）
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(66, -8); ctx.bezierCurveTo(84, -26, 96, -18, 92, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(64, -6); ctx.bezierCurveTo(78, -30, 62, -38, 74, -46); ctx.stroke();
  // 腿（行走相）
  ctx.lineWidth = 6;
  const g = still ? 0 : Math.sin(K.TAU * (0.5 + Math.sin(seed * 2.7))) * 6;
  for (const [lx, ph] of [[-34, 0], [-18, 2], [24, 1], [40, 3]]) {
    ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(lx + Math.sin(ph) * g * 0.4, 44); ctx.stroke();
  }
  // 尾
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, -2); ctx.quadraticCurveTo(-76, 6 + A * 300, -70, 26); ctx.stroke();
  ctx.restore();
}

function herder(ctx, x, y, s, seed, still) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = OCHRE2; ctx.fillStyle = OCHRE2; ctx.lineCap = 'round'; ctx.lineWidth = 6;
  const sway = still ? 0 : Math.sin(seed * 9.4) * 2;
  ctx.beginPath(); ctx.arc(0, -64, 9, 0, K.TAU); ctx.fill();     // 头（带小冠饰）
  ctx.fillRect(-3, -76, 6, 8);
  ctx.beginPath(); ctx.moveTo(0, -55); ctx.lineTo(sway, -16); ctx.stroke();  // 身
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-22, -30 + sway); ctx.stroke();  // 张臂
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(20, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sway, -16); ctx.lineTo(-14, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sway, -16); ctx.lineTo(16, 20); ctx.stroke();
  ctx.restore();
}

// 岩画版鹈鹕自行车：供 rig()（前景骨骼）与面板复用。p=pose，坐标为场景坐标（地面 y=700）
function rockPelican(ctx, p, still) {
  ctx.save();
  ctx.strokeStyle = OCHRE; ctx.fillStyle = OCHRE; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 车轮：粗环（岩画的"圆"故意不圆）
  for (const w of [p.wheelRear, p.wheelFront]) {
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = (i / 22) * K.TAU;
      const rr = w.r + Math.sin(a * 3 + w.x) * 4;
      const px = w.x + Math.cos(a) * rr, py = w.y + Math.sin(a) * rr;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * K.TAU + p.wheelA;
      ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + Math.cos(a) * (w.r - 6), w.y + Math.sin(a) * (w.r - 6)); ctx.stroke();
    }
  }
  ctx.lineWidth = 8;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  // 身体大剪影（岩画动物式实心块）
  ctx.beginPath();
  ctx.ellipse(p.hip.x + 8, p.hip.y - 34, 76, 47, -0.12, 0, K.TAU); ctx.fill();
  // 腿
  ctx.lineWidth = 7;
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  // 长颈 + 头 + 标志性大嘴
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(p.hip.x + 38, p.hip.y - 52);
  ctx.quadraticCurveTo(p.neck.x - 10, p.neck.y + 20, p.head.x - 8, p.head.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 15, 0, K.TAU); ctx.fill();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(p.head.x + 10, p.head.y - 6);
  ctx.quadraticCurveTo(p.head.x + 60, p.head.y - 2, p.bill.x + 12, p.bill.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.head.x + 12, p.head.y + 8); ctx.quadraticCurveTo(p.head.x + 52, p.head.y + 26, p.head.x + 4, p.head.y + 14); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 26, p.hip.y - 40); ctx.quadraticCurveTo(p.bars.x - 30, p.bars.y - 24, p.bars.x, p.bars.y); ctx.stroke();
  ctx.restore();
}

// 负型手掌印（喷印模板：点画光晕 + 负形掌）
function handStencil(ctx, x, y, s, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(226,196,160,0.5)';
  for (let i = 0; i < 160; i++) {
    const a = rnd(seed * 31 + i) * K.TAU, rr = 40 + rnd(i + seed) * 34;
    ctx.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 2.4, 2.4);
  }
  ctx.fillStyle = ROCK.hi; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.ellipse(0, 10, 22, 26, 0, 0, K.TAU); ctx.fill();     // 掌
  for (let i = 0; i < 4; i++) {                                             // 四指
    const a = -1.75 + i * 0.30;
    ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-4.5, -52, 9, 44, 4.5); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.rotate(1.25); ctx.beginPath(); ctx.roundRect(-5, -46, 10, 38, 5); ctx.fill(); ctx.restore(); // 拇指
  ctx.restore();
}

export function draw(ctx, local, global, meta, env = {}) {
  const still = local > 2.0 && local < 4.4;      // 第2小节：颜料定格（围观者停步）
  rockFace(ctx, local);
  // 围观者（牧人+牛群，朝画框外路上张望）
  cow(ctx, 150, 600, 1.0, false, 1, still);
  cow(ctx, 80, 640, 0.8, true, 2, still);
  herder(ctx, 240, 640, 1.0, 3, still);
  herder(ctx, 300, 630, 0.85, 4, still);
  // 手掌印（远古证据）
  handStencil(ctx, 760, 180, 1.0, 5);
  handStencil(ctx, 875, 560, 0.7, 6);
  // 地面阴影带
  ctx.fillStyle = 'rgba(40,20,10,0.25)';
  ctx.fillRect(0, 690, 1000, 310);
  // 颜料随时间轻微褪色呼吸
  const breathe = 0.06 + 0.03 * Math.sin(local * 1.8);
  ctx.fillStyle = `rgba(190,150,110,${breathe * 0.4})`;
  ctx.fillRect(0, 0, 1000, 1000);
  if (env.thumb) { ctx.fillStyle = 'rgba(30,15,8,0.12)'; ctx.fillRect(0, 0, 1000, 1000); }
}

// 前景鹈鹕 = 岩画剪影（本版块内的"它"就是那幅画活过来）
export function rig(ctx, t, p) { rockPelican(ctx, p, false); }

// brush 笔触层：岩面上的矿物浸染（wash=填充类，渲染可靠）
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(3);
  brush.wash('rgba(120,45,20,0.16)');
  brush.circle(-260, -180, 320);
  brush.circle(120, -330, 220);
  brush.noWash();
}

export const title = null;
