// 12 梵高《星月夜》（1889，致敬构图法与笔法，画面自绘）
// 灵魂梗：星空漩涡的旋转角与脚踏相位绑定——漩涡角 = k × 累计脚踏圈数（第2小节倍速），
// 另叠加 0.13·sin(crankA) 的"每蹬一下"摆动与旋臂缠绕度脉动 → 静态帧上旋臂角度必不同。
// 厚涂短笔触：全部由数百条确定性短弧/短线构成（impasto dash），不是色块糊面。
// 普鲁士蓝+钴蓝夜空、铬黄星月光晕、丝柏黑焰、村庄直尖顶、乡间土路。
// 铁律：纯函数——只依赖 (local/global, seed)，无 Math.random / 时间 API / 跨帧状态。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

// ---------- 后印象派色板 ----------
const SKY_DEEP = '#0b1f4a';    // 普鲁士深蓝
const SKY_MID  = '#173a75';    // 钴蓝
const SKY_HI   = '#2f63a8';    // 亮钴
const SKY_TEAL = '#3e7fa6';    // 青蓝
const SKY_PALE = '#7fa6cf';    // 淡天蓝
const YELL1    = '#f4d24a';    // 铬黄
const YELL2    = '#ffee9a';    // 浅铬黄
const YELL3    = '#d9a92e';    // 深铬
const HALO     = '#cdd8ee';    // 星晕（淡蓝白）
const VILL_DK  = '#131c33';    // 村庄暗部
const VILL_WALL= '#39476b';
const VILL_ROOF= '#1b2742';
const WINDOW   = '#eec55a';    // 亮窗
const HILL     = '#223d55';
const HILL2    = '#2c4f63';
const CYPRESS  = '#0c1712';    // 丝柏黑焰
const CYPRESS2 = '#1d2f22';
const GROUND   = '#1d2b24';
const PATH1    = '#6f6c4c';    // 土路
const PATH2    = '#8b8258';
const CRIMSON  = '#7a3b2c';

const rnd = (i) => K.hash1(i * 3.117 + 17.7);

// ---------- 脚踏相位 → 漩涡角（本格灵魂） ----------
// 脚踏一圈 = 1 秒（cadence=1）；累计圈数在第2小节（local 2–4）按 2 倍速累加。
function crankRevs(local) {
  const L = K.clamp(local, 0, 6);
  return L <= 2 ? L : 2 + 2 * (L - 2);        // 圈数（第2小节起翻倍累加）
}
// 漩涡主旋角：绑定累计脚踏圈数（k=0.22 圈/蹬圈）+ 每蹬一次的摆动
function swirlAngle(local) {
  const st = pose(local);                     // crankA = local·TAU，与全局 rig 的相位同余
  return K.TAU * 0.22 * crankRevs(local) + 0.13 * Math.sin(st.crankA);
}

// ---------- 厚涂短笔触原语 ----------
function dashArc(ctx, cx, cy, r, a0, a1, w, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color;
  ctx.lineCap = 'round'; ctx.lineWidth = w;
  ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
  ctx.restore();
}
function dashLine(ctx, x0, y0, x1, y1, w, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color;
  ctx.lineCap = 'round'; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.restore();
}
// 沿折线铺短笔触（毛糙边缘：每条带确定性横向抖动）
function dashChain(ctx, pts, w, color, seed, alpha = 1, gap = 0.25) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const n = Math.max(1, Math.round(L / 16));
    for (let k = 0; k < n; k++) {
      const t0 = (k + gap * rnd(seed + i * 7 + k)) / n;
      const t1 = (k + 1 - gap * rnd(seed + i * 13 + k * 3)) / n;
      const off = (rnd(seed + i * 31 + k * 11) - 0.5) * w * 0.9;
      ctx.lineWidth = w * (0.7 + rnd(seed + i * 17 + k * 5) * 0.6);
      ctx.beginPath();
      ctx.moveTo(a[0] + dx * t0 + nx * off, a[1] + dy * t0 + ny * off);
      ctx.lineTo(a[0] + dx * t1 + nx * off, a[1] + dy * t1 + ny * off);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- 星与月 ----------
const STARS = [
  [140, 192, 9], [246, 96, 7], [352, 252, 8], [432, 138, 6], [586, 82, 8],
  [672, 192, 7], [752, 332, 8], [252, 372, 12], [642, 382, 7], [872, 432, 6], [96, 428, 7],
];
const MOON = { x: 858, y: 142, r: 33 };

function haloRings(ctx, x, y, r, glow, stretch, seed) {
  // 同心短笔触光晕：2–3 环，铬黄→淡蓝白，第2小节沿环向拉长（stretch>1）
  ctx.save(); ctx.translate(x, y); ctx.scale(stretch, 1 / Math.sqrt(stretch));
  const rings = [[r * 1.55, 9, YELL1, 0.85], [r * 2.15, 11, YELL3, 0.55], [r * 2.8, 12, HALO, 0.32]];
  for (let ri = 0; ri < rings.length; ri++) {
    const [rr, n, col, al] = rings[ri];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * K.TAU + ri * 0.7 + rnd(seed + i * 3 + ri * 17) * 0.25;
      const span = (K.TAU / n) * (0.5 + glow * 0.45);
      dashArc(ctx, 0, 0, rr, a0, a0 + span, 3.4 + rnd(seed + i) * 2.2, col, al);
    }
  }
  // 核心：铬黄实心 + 浅黄短弧收边
  ctx.fillStyle = YELL1; ctx.beginPath(); ctx.arc(0, 0, r * (0.8 + glow * 0.25), 0, K.TAU); ctx.fill();
  ctx.fillStyle = YELL2; ctx.beginPath(); ctx.arc(-r * 0.18, -r * 0.18, r * 0.45, 0, K.TAU); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a0 = (i / 7) * K.TAU + rnd(seed + i * 9);
    dashArc(ctx, 0, 0, r * 1.02, a0, a0 + 0.5, 2.8, YELL2, 0.7);
  }
  ctx.restore();
}
function moon(ctx, glow) {
  const { x, y, r } = MOON;
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + glow * 0.18, 1);
  // 光晕（短弧环）
  for (const [rr, n, col, al] of [[r * 1.5, 12, YELL1, 0.7], [r * 2.0, 14, YELL3, 0.45], [r * 2.6, 15, HALO, 0.22]]) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * K.TAU + rnd(rr + i) * 0.3;
      dashArc(ctx, 0, 0, rr, a0, a0 + (K.TAU / n) * 0.6, 3.6, col, al);
    }
  }
  // 月牙：铬黄盘 + 夜色盘遮出弯月 + 短笔触边
  ctx.fillStyle = YELL1; ctx.beginPath(); ctx.arc(0, 0, r, 0, K.TAU); ctx.fill();
  ctx.fillStyle = SKY_DEEP; ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.18, r * 0.92, 0, K.TAU); ctx.fill();
  for (let i = 0; i < 10; i++) {
    const a0 = (i / 10) * K.TAU;
    dashArc(ctx, 0, 0, r, a0, a0 + 0.34, 2.6, YELL2, 0.6);
  }
  ctx.restore();
}

// ---------- 中央大漩涡（cometary swirl，随轮转） ----------
function swirl(ctx, cx, cy, R, base, curl, arms, seed, cols, speedGlow) {
  for (let arm = 0; arm < arms; arm++) {
    const N = 34;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      const r = 10 + t * (R - 10);
      const ang = base + arm * Math.PI + t * curl * K.TAU;
      // 笔触沿螺旋切向；越靠外越长（彗尾感），随"转速"略微拉长
      const len = (12 + t * 22) * (1 + speedGlow * 0.45);
      const span = Math.min(1.1, len / r);
      const col = cols[Math.floor(rnd(seed + i * 7 + arm * 91) * cols.length) % cols.length];
      dashArc(ctx, cx, cy, r, ang, ang + span, 3 + rnd(seed + i * 3) * 3.4, col, 0.92);
      // 毛糙副笔（后印象派厚涂的堆叠感）
      dashArc(ctx, cx, cy, r + (rnd(seed + i) - 0.5) * 6, ang + 0.12, ang + span * 0.7,
        2 + rnd(seed + i * 11) * 2, SKY_MID, 0.4);
    }
    // 彗头：臂端亮点（静态帧上像指针，直接读出旋向）
    const ta = base + arm * Math.PI + curl * K.TAU;
    const hx = cx + Math.cos(ta) * R, hy = cy + Math.sin(ta) * R;
    ctx.save(); ctx.fillStyle = SKY_PALE; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(hx, hy, 5, 0, K.TAU); ctx.fill(); ctx.restore();
    for (let k = 0; k < 5; k++) {
      const a0 = ta + 0.25 + k * 0.5;
      dashArc(ctx, hx, hy, 8 + k * 2, a0, a0 + 0.35, 2.6, SKY_TEAL, 0.5);
    }
  }
}

// ---------- 风的流动带（短笔触横贯夜空，虚线相位随漩涡角平移 = 一起转） ----------
function windBand(ctx, yBase, amp, kF, theta, seed) {
  const cols = [SKY_HI, SKY_TEAL, SKY_PALE];
  const step = 46;
  const off = ((theta * 60) % step + step) % step;
  for (let x = -60 - off; x < 1060; x += step) {
    const y = (xx) => yBase + Math.sin(xx * kF + theta * 0.6) * amp;
    const dy = (xx) => Math.cos(xx * kF + theta * 0.6) * amp * kF;
    const a = Math.atan2(dy(x + 18), 18);
    const col = cols[Math.floor(rnd(seed + (x + off) * 0.7)) % cols.length] || SKY_HI;
    dashLine(ctx, x, y(x), x + 30 * Math.cos(a), y(x) + 30 * Math.sin(a),
      3 + rnd(seed + x) * 3, col, 0.55);
  }
}

// ---------- 夜空厚涂底（数百条蓝系短弧，进场时"一笔笔画出来"） ----------
function skyImpasto(ctx, reveal) {
  const cols = [SKY_DEEP, SKY_MID, SKY_MID, SKY_HI, SKY_TEAL, '#1c4a8a'];
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 320; i++) {
    if (rnd(i * 7.1) > reveal) continue;
    const x = rnd(i * 1.3) * 1040 - 20, y = rnd(i * 2.7) * 600 - 20;
    const a = rnd(i * 5.9) * K.TAU;
    const col = cols[Math.floor(rnd(i * 9.2) * cols.length) % cols.length];
    dashLine(ctx, x, y, x + Math.cos(a) * (10 + rnd(i) * 12), y + Math.sin(a) * (6 + rnd(i * 3) * 8),
      3 + rnd(i * 11) * 4, col, 0.42);
  }
  ctx.restore();
}

// ---------- 远山 · 村庄 · 丝柏 · 地面土路 ----------
function hills(ctx) {
  for (const [seed, yBase, amp, col] of [[5, 622, 46, HILL], [9, 656, 34, HILL2]]) {
    const pts = [];
    for (let x = -20; x <= 1020; x += 40) {
      pts.push([x, yBase - Math.max(0, Math.sin((x / 1000) * Math.PI + seed)) * amp
        + (rnd(x + seed) - 0.5) * 16]);
    }
    ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-20, 720);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(1020, 720); ctx.closePath(); ctx.fill(); ctx.restore();
    dashChain(ctx, pts, 4, col === HILL ? '#2d4a63' : '#3a5f72', seed * 3, 0.6);
  }
}
function house(ctx, x, y, w, h, seed) {
  // 直壁 + 陡顶（村庄尖顶群），暗部平涂 + 短笔触
  ctx.save(); ctx.fillStyle = VILL_WALL; ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = VILL_ROOF;
  ctx.beginPath(); ctx.moveTo(x - 4, y - h); ctx.lineTo(x + w / 2, y - h - 16 - rnd(seed) * 10); ctx.lineTo(x + w + 4, y - h); ctx.closePath(); ctx.fill();
  dashChain(ctx, [[x, y - h + 4], [x + w, y - h + 4]], 3.4, '#2c3a5c', seed, 0.55);
  dashChain(ctx, [[x - 4, y - h], [x + w / 2, y - h - 18], [x + w + 4, y - h]], 3.6, VILL_DK, seed + 3, 0.7);
  // 亮窗（铬黄小点，夜空下的村庄呼吸）
  const nw = 1 + Math.floor(rnd(seed + 1) * 2);
  ctx.fillStyle = WINDOW;
  for (let i = 0; i < nw; i++) {
    const wx = x + 6 + rnd(seed + i * 7) * (w - 14), wy = y - h + 8 + rnd(seed + i * 3) * (h - 18);
    ctx.globalAlpha = 0.85; ctx.fillRect(wx, wy, 5, 7);
    dashArc(ctx, wx + 2.5, wy + 3.5, 6, 0, K.TAU, 1.8, WINDOW, 0.3);
  }
  ctx.restore();
}
function church(ctx, x, base) {
  // 教堂：塔身 + 直尖顶（本风格标志物之一）
  const tw = 46, th = 118;
  ctx.save();
  ctx.fillStyle = VILL_WALL; ctx.fillRect(x - tw / 2, base - th, tw, th);
  ctx.fillStyle = VILL_ROOF;
  ctx.beginPath(); ctx.moveTo(x - tw / 2 - 6, base - th); ctx.lineTo(x, base - th - 92); ctx.lineTo(x + tw / 2 + 6, base - th); ctx.closePath(); ctx.fill();
  dashChain(ctx, [[x - tw / 2 - 6, base - th], [x, base - th - 92], [x + tw / 2 + 6, base - th]], 4, '#0d1426', 21, 0.8);
  dashChain(ctx, [[x - tw / 2 + 2, base - 6], [x - tw / 2 + 2, base - th + 6], [x + tw / 2 - 2, base - th + 6], [x + tw / 2 - 2, base - 6]], 3.6, VILL_DK, 23, 0.65);
  // 塔身玫瑰窗 + 亮窗
  ctx.fillStyle = WINDOW; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(x, base - th + 34, 8, 0, K.TAU); ctx.fill();
  dashArc(ctx, x, base - th + 34, 13, 0.3, K.TAU - 0.3, 2.6, WINDOW, 0.4);
  ctx.fillRect(x - 5, base - 58, 10, 20);
  ctx.restore();
}
function cypress(ctx, local) {
  // 左侧丝柏 = 一团黑色火焰：波浪主茎 + 沿焰形铺暗短笔触
  const fx = (u) => 128 + Math.sin(u * 7 + 0.4) * (16 - u * 10) + u * 6;
  const top = 250, bot = 700;
  ctx.save();
  ctx.fillStyle = CYPRESS;
  ctx.beginPath(); ctx.moveTo(fx(0) - 34, bot);
  for (let i = 0; i <= 24; i++) { const u = i / 24; ctx.lineTo(fx(u * 0.5) - 30 * (1 - u * 0.85), bot - (bot - top) * u * 0.55); }
  for (let i = 24; i >= 0; i--) { const u = i / 24; ctx.lineTo(fx(0.5 + u * 0.5) + 28 * (1 - u * 0.85), bot - (bot - top) * (0.55 + u * 0.45)); }
  ctx.closePath(); ctx.fill();
  // 焰舌短笔触（火苗向上卷，卷向与漩涡同角速度 → 呼应"整片天在转"）
  const th = swirlAngle(local) * 0.5;
  for (let i = 0; i < 46; i++) {
    const u = rnd(i * 3.3);
    const y = bot - u * (bot - top), x = fx(u) + (rnd(i) - 0.5) * 34 * (1 - u * 0.7);
    const a = -Math.PI / 2 + Math.sin(th + i) * 0.45;
    dashLine(ctx, x, y, x + Math.cos(a) * (12 + rnd(i * 7) * 14), y + Math.sin(a) * (18 + rnd(i * 5) * 20),
      2.6 + rnd(i * 13) * 3, i % 3 ? CYPRESS : CYPRESS2, 0.75);
  }
  ctx.restore();
}
function groundStrip(ctx) {
  ctx.save();
  ctx.fillStyle = GROUND; ctx.fillRect(0, 668, 1000, 332);
  // 土路：从左下蜿蜒到村口（亮赭短笔触铺面）
  const path = [];
  for (let i = 0; i <= 22; i++) {
    const u = i / 22;
    path.push([K.lerp(210, 700, u) + Math.sin(u * Math.PI * 1.4) * 90, K.lerp(1000, 676, u * u * 0.6 + u * 0.4)]);
  }
  ctx.strokeStyle = PATH1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(path[0][0], path[0][1]);
  for (const [x, y] of path) ctx.lineTo(x, y);
  ctx.lineWidth = 74; ctx.stroke();
  dashChain(ctx, path, 12, PATH2, 41, 0.5);
  dashChain(ctx, path, 6, '#9a9068', 47, 0.4);
  // 麦田/草甸短笔触（深绿+赭，稀疏不糊面）
  for (let i = 0; i < 150; i++) {
    const x = rnd(i * 1.7) * 1000, y = 686 + rnd(i * 2.9) * 300;
    const a = Math.PI / 2 + (rnd(i) - 0.5) * 1.2;
    dashLine(ctx, x, y, x + Math.cos(a) * 10, y + Math.sin(a) * 14,
      2.6 + rnd(i * 3) * 3, [GROUND, '#28392e', '#3a4526', PATH1, '#233327'][Math.floor(rnd(i * 5) * 5) % 5], 0.6);
  }
  ctx.restore();
}

// ---------- draw（面板主函数） ----------
export function draw(ctx, local, global, meta, env = {}) {
  const st = pose(local);                     // 与全局 rig 同相（版块起点为整秒，mod TAU 同余）
  const theta = swirlAngle(local);
  const speedGlow = K.window01(local, 2.0, 4.0, 0.2, 0.2);   // 第2小节：转得猛、星晕拉长
  const reveal = K.clamp(local / 1.5, 0, 1);  // 进场：夜空笔触一笔笔画出来

  // 夜空底 + 地平线色
  const g = ctx.createLinearGradient(0, 0, 0, 700);
  g.addColorStop(0, SKY_DEEP); g.addColorStop(0.55, SKY_MID); g.addColorStop(1, '#1e4b83');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 700);
  skyImpasto(ctx, reveal);

  // 风的流动带（横贯夜空；虚线相位随 theta 平移 → 与轮速联动）
  windBand(ctx, 150, 26, 1 / 130, theta, 61);
  windBand(ctx, 430, 30, 1 / 110, -theta * 0.7, 77);

  // 十一星 + 月（同心短笔触光晕；第2小节晕被拉得稍长）
  const stretch = 1 + 0.55 * speedGlow;
  for (let i = 0; i < STARS.length; i++) {
    const [x, y, r] = STARS[i];
    haloRings(ctx, x, y, r, 0.5 + speedGlow * 0.5, stretch, i * 31 + 5);
  }
  moon(ctx, speedGlow);

  // 中央大漩涡 + 子漩涡（旋角 = 脚踏相位函数）
  const curl = 1.55 + 0.18 * Math.sin(st.crankA);            // 每蹬一下，旋臂缠紧/松开
  swirl(ctx, 520, 292, 158, theta, curl, 2, 7, [SKY_HI, SKY_TEAL, SKY_PALE, SKY_MID], speedGlow);
  swirl(ctx, 318, 300, 62, -theta * 1.15 + 1, 1.2, 1, 17, [SKY_MID, SKY_HI, SKY_TEAL], speedGlow);

  // 地面世界
  hills(ctx);
  // 村庄（沿地平线的直尖顶群 + 教堂）
  const hs = [[520, 78, 40], [592, 66, 46], [662, 86, 40], [726, 70, 50], [796, 92, 44], [870, 72, 40], [936, 84, 46], [180, 70, 44], [250, 84, 40], [318, 66, 46]];
  for (let i = 0; i < hs.length; i++) house(ctx, hs[i][0], 676, hs[i][2], hs[i][1], i * 13 + 3);
  church(ctx, 430, 676);
  groundStrip(ctx);
  cypress(ctx, local);

  // 厚涂肌理提亮 + 暗角（画布感）
  K.paperGrain(ctx, 1000, 1000, 0.05, 12, false, 1400);
  K.vignette(ctx, 1000, 1000, 0.30, 'rgba(5,8,24,');
}

// ---------- rig：后印象派厚涂版路上鹈鹕（笔触边缘毛糙） ----------
export function rig(ctx, t, p) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 夜色投影
  ctx.fillStyle = 'rgba(8,12,30,0.45)';
  ctx.beginPath(); ctx.ellipse(p.cx, 704, 140, 10, 0, 0, K.TAU); ctx.fill();
  // 车轮：铬黄厚涂圈（短弧堆叠，轮辐随 wheelA 转）
  for (const w of [p.wheelRear, p.wheelFront]) {
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * K.TAU;
      dashArc(ctx, w.x, w.y, w.r, a0, a0 + 0.28, 5 + rnd(i + w.x) * 3, i % 4 ? YELL3 : YELL1, 0.9);
    }
    for (let i = 0; i < 6; i++) {
      const a = p.wheelA + (i / 6) * K.TAU;
      dashLine(ctx, w.x + Math.cos(a) * 8, w.y + Math.sin(a) * 8,
        w.x + Math.cos(a) * (w.r - 7), w.y + Math.sin(a) * (w.r - 7), 3.2, '#c9b060', 0.75);
    }
    ctx.fillStyle = YELL1; ctx.beginPath(); ctx.arc(w.x, w.y, 6, 0, K.TAU); ctx.fill();
  }
  // 车架 + 曲柄：深钴蓝粗笔触 + 亮钴高光副笔
  for (const [a, b] of p.frame) {
    dashLine(ctx, a.x, a.y, b.x, b.y, 9, SKY_DEEP, 1);
    dashLine(ctx, a.x + 2, a.y - 2, b.x + 2, b.y - 2, 3.4, SKY_HI, 0.65);
  }
  dashLine(ctx, p.pedalL.x, p.pedalL.y, p.crank.x, p.crank.y, 7, SKY_DEEP, 1);
  dashLine(ctx, p.crank.x, p.crank.y, p.pedalR.x, p.pedalR.y, 7, SKY_DEEP, 1);
  for (const ped of [p.pedalL, p.pedalR]) { ctx.fillStyle = YELL1; ctx.fillRect(ped.x - 6, ped.y - 3, 12, 6); }
  // 腿
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    dashLine(ctx, p.hip.x, p.hip.y, knee.x, knee.y, 7, SKY_DEEP, 1);
    dashLine(ctx, knee.x, knee.y, ped.x, ped.y, 6.4, SKY_DEEP, 1);
  }
  // 身体：奶白羽色的短弧堆叠（厚涂，边缘毛糙）
  const bx = p.hip.x + 8, by = p.hip.y - 34;
  for (let i = 0; i < 30; i++) {
    const a0 = (i / 30) * K.TAU;
    dashArc(ctx, bx, by, 52 + rnd(i) * 14, a0, a0 + 0.24, 8 + rnd(i * 3) * 7,
      i % 5 === 0 ? '#cfd6e4' : '#ece5d2', 0.85);
  }
  dashArc(ctx, bx, by, 62, 0, K.TAU, 3.6, SKY_DEEP, 0.6);
  // 翅：一道钴蓝短笔触
  for (let i = 0; i < 7; i++) dashArc(ctx, bx - 4, by + 2, 34, 0.2 + i * 0.16, 0.2 + i * 0.16 + 0.1, 6, SKY_MID, 0.8);
  // 颈 + 头 + 大嘴（奶白厚涂）
  const neck = [[p.hip.x + 38, p.hip.y - 52], [(p.neck.x + p.head.x) / 2 - 4, p.neck.y + 14], [p.head.x - 6, p.head.y + 2]];
  dashChain(ctx, neck, 13, '#ece5d2', 91, 1, 0.1);
  dashChain(ctx, neck, 5, SKY_DEEP, 93, 0.35);
  ctx.fillStyle = '#ece5d2'; ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 14, 0, K.TAU); ctx.fill();
  dashArc(ctx, p.head.x, p.head.y, 15, 0, K.TAU, 3, SKY_DEEP, 0.55);
  dashLine(ctx, p.head.x + 8, p.head.y - 5, p.bill.x + 10, p.bill.y + 3, 8, YELL3, 1);
  dashLine(ctx, p.head.x + 10, p.head.y + 8, p.head.x + 6, p.head.y + 13, 5, YELL3, 0.9);
  ctx.fillStyle = SKY_DEEP; ctx.beginPath(); ctx.arc(p.head.x + 3, p.head.y - 3, 2.4, 0, K.TAU); ctx.fill();
  // 尾羽
  dashLine(ctx, p.tail.x, p.tail.y, p.tail.x - 30, p.tail.y - 12, 6, '#ece5d2', 0.9);
  dashLine(ctx, p.tail.x, p.tail.y + 6, p.tail.x - 32, p.tail.y + 2, 5, '#cfd6e4', 0.8);
  ctx.restore();
}

// ---------- zoom：第2小节轻推向中央漩涡（brief：1.1） ----------
export function zoom(local) {
  const w = K.window01(local, 2.2, 5.6, 0.35, 0.15);
  return { z: 1 + 0.1 * w, fx: 520, fy: 300, w };
}

// ---------- brush：铬黄光晕的极淡洗染（p5.brush 层；失败不拖垮画面） ----------
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.wash('rgba(244,210,74,0.10)');
  brush.circle(858 - 500, 142 - 500, 260);                 // 月光晕
  brush.circle(252 - 500, 372 - 500, 150);                 // 大星
  brush.noWash();
  brush.wash('rgba(63,127,166,0.08)');
  brush.circle(20, -208, 420);                             // 中央漩涡外的青色呼吸
  brush.noWash();
}

export const title = null;
