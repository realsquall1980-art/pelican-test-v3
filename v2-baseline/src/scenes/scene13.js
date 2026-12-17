// 13 蒙克《呐喊》（1893）—— 表现主义
// 强对角线斜桥 + 血橙波状天空 + 深蓝峡湾；桥上两个黑衣人背影。
// 梗：呐喊者 = 被骑车鹈鹕吓到的路人——倒退一步、双手掰头、卵形张口；
//     惊愕在 2.2–3.2 发生（峰值平台 2.5–3.3，4 起回落，4.6 归零），
//     天空波纹振幅与惊愕同步加剧后回落。
// 技术：draw + rig（拉长抖动轮廓，inkStroke 高 vary）+ zoom 1.15 轻推向路人。
import * as K from '../kit/index.js';

const SKY_BANDS = ['#d8541a', '#f09a2e', '#f7cf4a', '#b83a12', '#8c2a1a', '#e06a1e', '#f2b13c', '#5e2a35'];
const WATER_BANDS = ['#0e2438', '#16354f', '#1d4767', '#12293f', '#1a3f5d'];
const BRIDGE = { face: '#2e2126', edge: '#171012', post: '#241a1c', hi: '#5a4148' };
const FIGURE = '#1c1a22';
const FACE = '#e6d5ae', MOUTH = '#23161a';

// 惊愕曲线：2.15 起惊，2.5–3.3 峰值=1（覆盖 2.2–3.2 的梗窗口与 3.0 强拍），
// 第 3 小节回落，4.6 归零 → 6.0 帧干净退出。
export function fearOf(local) {
  return K.window01(local, 2.15, 4.6, 0.16, 0.62);
}
// 天空/水波纹振幅：基础微呼吸 + 惊愕同步加剧
function waveAmp(local, fear) {
  return 9 + 3 * Math.sin(local * 1.6) + fear * 24;
}

// ---------- 天空与峡湾（正弦扰动的确定性波浪带） ----------
function waveCurve(ctx, yc, amp, ph, extra) {
  ctx.moveTo(-20, yc + amp * Math.sin(extra * 0.011 + ph));
  for (let x = -20; x <= 1020; x += 22) {
    const y = yc + amp * Math.sin(x * 0.009 + ph)
      + amp * 0.45 * Math.sin(x * 0.021 + ph * 1.7 + 1.3)
      + K.jit(x * 0.8 + ph * 40, yc, amp * 0.16);
    ctx.lineTo(x, y);
  }
}
function drawSky(ctx, local, fear) {
  const HZ = 424; // 天际线
  const g = ctx.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, '#6e2412'); g.addColorStop(0.55, '#c2490f'); g.addColorStop(1, '#e8892b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, HZ + 10);
  const amp = waveAmp(local, fear);
  // 血橙 / 黄交替的波状色带
  for (let i = 0; i < SKY_BANDS.length; i++) {
    const ph = K.hash1(i * 31 + 4) * K.TAU;
    const yc = 36 + i * 50;
    ctx.save(); ctx.globalAlpha = 0.82; ctx.fillStyle = SKY_BANDS[i];
    ctx.beginPath();
    waveCurve(ctx, yc, amp * (0.7 + 0.3 * K.hash1(i + 9)), ph, i);
    waveCurveDown(ctx, yc + 50, amp * (0.7 + 0.3 * K.hash1(i + 9)), ph, i);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // 表现主义暗色描边（拉长抖动的火线）
    const pts = [];
    for (let x = -20; x <= 1020; x += 40) {
      const y = yc + amp * (0.7 + 0.3 * K.hash1(i + 9)) * Math.sin(x * 0.009 + ph)
        + amp * 0.45 * Math.sin(x * 0.021 + ph * 1.7 + 1.3) * 0.5;
      pts.push({ x, y });
    }
    K.inkStroke(ctx, pts, { w: 3.4 + fear * 2.2, color: '#38140e', vary: 0.55, alpha: 0.75, taper: false });
  }
}
function waveCurveDown(ctx, yc, amp, ph, extra) {
  // 反向描一条线（closePath 前）
  for (let x = 1020; x >= -20; x -= 22) {
    const y = yc + amp * Math.sin(x * 0.009 + ph + 0.6)
      + amp * 0.4 * Math.sin(x * 0.019 + ph * 1.4)
      + K.jit(x * 0.8 + ph * 40, yc, amp * 0.14);
    ctx.lineTo(x, y);
  }
}
function deckY(x) { return K.lerp(1032, 448, (x + 60) / 1100); } // 斜桥对角线：左下→右中

function drawWater(ctx, local, fear) {
  const HZ = 424;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, HZ - 4, 1000, 620); ctx.clip();
  ctx.fillStyle = '#0f2a42'; ctx.fillRect(0, HZ - 4, 1000, 620);
  const amp = 5 + 1.5 * Math.sin(local * 1.3) + fear * 12;
  for (let i = 0; i < WATER_BANDS.length; i++) {
    const ph = K.hash1(i * 53 + 17) * K.TAU;
    const yc = HZ + 26 + i * 44;
    ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = WATER_BANDS[i];
    ctx.beginPath();
    waveCurve(ctx, yc, amp, ph, i + 30);
    waveCurveDown(ctx, yc + 46, amp, ph, i + 30);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    const pts = [];
    for (let x = -20; x <= 1020; x += 46) {
      pts.push({ x, y: yc + amp * Math.sin(x * 0.011 + ph) });
    }
    K.inkStroke(ctx, pts, { w: 2.6, color: '#081523', vary: 0.6, alpha: 0.8, taper: false });
  }
  ctx.restore();
}

// ---------- 斜桥：强对角线 ----------
function drawBridge(ctx) {
  // 桥体（对角线以下整块暗色）
  ctx.beginPath(); ctx.moveTo(-10, 1010); ctx.lineTo(-10, deckY(-10));
  for (let x = -10; x <= 1010; x += 25) ctx.lineTo(x, deckY(x) + K.jit(x, 7, 2.4));
  ctx.lineTo(1010, 1010); ctx.closePath();
  ctx.fillStyle = BRIDGE.face; ctx.fill();
  // 桥面高光沿口
  const pts = [];
  for (let x = -10; x <= 1010; x += 34) pts.push({ x, y: deckY(x) + K.jit(x, 7, 2.4) });
  K.inkStroke(ctx, pts, { w: 15, color: BRIDGE.edge, vary: 0.5, taper: false });
  K.inkStroke(ctx, pts.map((p) => ({ x: p.x, y: p.y - 8 })), { w: 2.6, color: BRIDGE.hi, vary: 0.6, alpha: 0.7, taper: false });
  // 栏杆：高度随透视递减，立柱 + 顶轨
  const top = (x) => deckY(x) - K.lerp(96, 26, K.clamp((x + 60) / 1100, 0, 1));
  const rail = [];
  for (let x = 40; x <= 1000; x += 46) rail.push({ x, y: top(x) });
  K.inkStroke(ctx, rail, { w: 7, color: BRIDGE.edge, vary: 0.45, taper: false });
  ctx.save(); ctx.strokeStyle = BRIDGE.post; ctx.lineCap = 'round';
  for (let x = 30; x <= 1000; x += 62) {
    ctx.lineWidth = K.lerp(7, 2.4, x / 1000);
    ctx.beginPath(); ctx.moveTo(x + K.jit(x, 2, 1.6), deckY(x)); ctx.lineTo(x + K.jit(x, 5, 1.6), top(x)); ctx.stroke();
  }
  ctx.restore();
}

// ---------- 两个黑衣人背影（无动于衷，原画构图） ----------
function blackFigure(ctx, footX, footY, h, seed) {
  const w = h * 0.22;
  ctx.save();
  ctx.fillStyle = FIGURE;
  ctx.beginPath();
  ctx.moveTo(footX - w * 0.6, footY);
  ctx.quadraticCurveTo(footX - w * (0.9 + K.jit(seed, 1, 0.1)), footY - h * 0.55, footX - w * 0.4, footY - h * 0.86);
  ctx.quadraticCurveTo(footX, footY - h * 0.98, footX + w * 0.4, footY - h * 0.86);
  ctx.quadraticCurveTo(footX + w * 0.9, footY - h * 0.55, footX + w * 0.6, footY);
  ctx.closePath(); ctx.fill();
  // 小礼帽背影头部
  const hy = footY - h * 0.93;
  ctx.beginPath(); ctx.ellipse(footX + h * 0.05, hy - h * 0.06, h * 0.062, h * 0.075, 0.1, 0, K.TAU); ctx.fill();
  ctx.fillRect(footX + h * 0.05 - h * 0.10, hy - h * 0.028, h * 0.20, h * 0.022);
  // 拉长抖动轮廓
  const pts = [];
  for (let k = 0; k <= 8; k++) {
    const u = k / 8;
    pts.push({ x: footX - w * 0.75 + K.jit(k * 9 + seed, seed, 2.6), y: footY - h * u });
  }
  K.inkStroke(ctx, pts, { w: 2.4, color: '#000000', vary: 0.7, alpha: 0.55, taper: false });
  ctx.restore();
}

// ---------- 被吓到的路人（呐喊者位）：倒退 + 双手掰头 + 卵形张口 ----------
function screamer(ctx, local, fear) {
  const bx = 662, by = deckY(662);           // 脚点（站在斜桥上）
  const dx = fear * 26;                       // 倒退一步（向身后=右）
  const sway = 1.5 * Math.sin(local * 2.2) * (1 - fear * 0.6);
  ctx.save();
  ctx.translate(bx + dx + sway, by);
  ctx.rotate(0.13 * fear);                    // 上身后仰
  const HH = 196;                             // 身高
  const headR = 26, headY = -HH + headR;
  // 长袍身形（扭曲、拉长）
  ctx.fillStyle = '#2b3140';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(-16 - 6 * fear, -HH * 0.42, -13, -HH * 0.78);
  ctx.quadraticCurveTo(0, -HH * 0.9 - 5 * fear, 13, -HH * 0.78);
  ctx.quadraticCurveTo(17 + 5 * fear, -HH * 0.42, 24, 0);
  ctx.quadraticCurveTo(0, 10, -24, 0);
  ctx.closePath(); ctx.fill();
  // 描边（表现主义抖动轮廓）
  const lp = [];
  for (let k = 0; k <= 9; k++) { const u = k / 9; lp.push({ x: -24 + 11 * u, y: -HH * u + K.jit(k * 11, 3, 3) }); }
  K.inkStroke(ctx, lp, { w: 3, color: '#0d0f16', vary: 0.8, alpha: 0.9, taper: false });
  const rp = lp.map((p, k) => ({ x: -p.x, y: p.y + K.jit(k * 7, 9, 2) }));
  K.inkStroke(ctx, rp, { w: 3, color: '#0d0f16', vary: 0.8, alpha: 0.9, taper: false });
  // 双臂上举掰头：肩→肘外张→手按太阳穴
  const handPull = 1 - 0.32 * fear;            // 惊得越狠手越抠进头侧
  for (const s of [-1, 1]) {
    const sh = { x: s * 11, y: -HH * 0.78 };
    const el = { x: s * (30 + 14 * fear), y: -HH * 0.92 };
    const hd = { x: s * (headR - 2) * handPull, y: headY + 4 };
    K.inkStroke(ctx, [sh, el, hd], { w: 8, color: '#2b3140', vary: 0.5, taper: false });
    // 手掌 + 张开的指头
    ctx.save(); ctx.fillStyle = FACE;
    ctx.beginPath(); ctx.ellipse(hd.x, hd.y, 7.4, 9.6, s * 0.3, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = FACE; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let f = 0; f < 4; f++) {
      const a = s * (1.05 + f * 0.30) - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(hd.x, hd.y);
      ctx.lineTo(hd.x + Math.cos(a) * (9 + f), hd.y + Math.sin(a) * (9 + f)); ctx.stroke();
    }
    ctx.restore();
  }
  // 骷髅状椭圆脸
  ctx.fillStyle = FACE;
  ctx.beginPath(); ctx.ellipse(0, headY, headR * 0.82, headR * 1.12, 0.05, 0, K.TAU); ctx.fill();
  K.penCircle(ctx, 0, headY, headR * 1.02, { color: '#171119', width: 2.6, amp: 2.6, seed: 5 });
  // 头发（暗色蓬乱）
  ctx.fillStyle = '#171119';
  ctx.beginPath(); ctx.ellipse(0, headY - headR * 0.78, headR * 0.9, headR * 0.42, 0.06, Math.PI, K.TAU); ctx.fill();
  // 大椭圆眼（瞳孔朝左下 = 看冲过来的鹈鹕）
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#171119';
    ctx.beginPath(); ctx.ellipse(s * 10, headY - 4, 5.6, 8, 0, 0, K.TAU); ctx.fill();
    ctx.fillStyle = '#efe6d0';
    ctx.beginPath(); ctx.arc(s * 10 - 2 - 1.6 * fear, headY - 6 - 1.4 * fear, 1.7, 0, K.TAU); ctx.fill();
  }
  // 卵形张口：随惊愕张开
  const mw = 10 + 6 * fear, mh = 7 + 30 * fear;
  ctx.fillStyle = MOUTH;
  ctx.beginPath(); ctx.ellipse(-1, headY + 14, mw * 0.62, mh * 0.5 + 4, 0, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-1, headY + 14, mw * 0.5, mh * 0.5, 0, 0, K.TAU); ctx.fill();
  ctx.restore();
  // 惊愕光晕：绕头的抖动放射线（峰值在 3.0 强拍）
  if (fear > 0.05) {
    const cx2 = bx + dx, cy2 = by - HH + headR;
    ctx.save(); ctx.strokeStyle = '#f7cf4a'; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = K.TAU * (i / 9) + 0.35 + K.jit(i, 11, 0.18);
      const r0 = headR + 16 + K.jit(i, 3, 3), r1 = r0 + 12 + 16 * fear;
      ctx.globalAlpha = fear * (0.45 + 0.35 * K.hash1(i * 7 + 1));
      ctx.lineWidth = 2 + 2 * fear;
      ctx.beginPath();
      ctx.moveTo(cx2 + Math.cos(a) * r0, cy2 + Math.sin(a) * r0 * 1.1);
      ctx.lineTo(cx2 + Math.cos(a) * r1, cy2 + Math.sin(a) * r1 * 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------- 主绘制 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const fear = fearOf(local);
  ctx.fillStyle = '#101418'; ctx.fillRect(0, 0, 1000, 1000);
  drawSky(ctx, local, fear);
  drawWater(ctx, local, fear);
  drawBridge(ctx);
  // 桥上两个黑衣人背影（远处，无动于衷）
  blackFigure(ctx, 872, deckY(872), 128, 3);
  blackFigure(ctx, 942, deckY(942), 112, 8);
  // 呐喊者 = 被吓到的路人（中景）
  screamer(ctx, local, fear);
  // 质感
  K.paperGrain(ctx, 1000, 1000, 0.05, 13, false, 2200);
  K.vignette(ctx, 1000, 1000, 0.30, 'rgba(18,8,14,');
  if (env.thumb) { ctx.fillStyle = 'rgba(20,10,8,0.10)'; ctx.fillRect(0, 0, 1000, 1000); }
}

// ---------- 路上鹈鹕：表现主义笔法（拉长、抖动轮廓、高 vary） ----------
export function rig(ctx, t, p) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const jitterLine = (a, b, w, color, seed, alpha = 1) => {
    const pts = [];
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      pts.push({
        x: K.lerp(a.x, b.x, u) + K.jit(i * 13 + seed, seed, 3.4),
        y: K.lerp(a.y, b.y, u) + K.jit(i * 17 + seed, seed + 3, 3.4),
      });
    }
    K.inkStroke(ctx, pts, { w, color, vary: 0.6, alpha, taper: false });
  };
  // 车轮：抖动的暗环
  for (const w of [p.wheelRear, p.wheelFront]) {
    K.penCircle(ctx, w.x, w.y, w.r, { color: '#141018', width: 8, amp: 5, seed: Math.round(w.x) });
    ctx.save(); ctx.strokeStyle = '#141018'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
    for (let i = 0; i < 5; i++) {
      const a = w.a + (i / 5) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 8), w.y + Math.sin(a) * (w.r - 8)); ctx.stroke();
    }
    ctx.restore();
  }
  // 车架
  for (const [a, b] of p.frame) jitterLine(a, b, 7, '#221a2c', Math.round(a.x + b.y));
  // 身躯：拉长的幽灵形块（蒙克式扭曲）
  ctx.fillStyle = '#e6d5ae';
  ctx.beginPath();
  ctx.ellipse(p.hip.x + 6, p.hip.y - 36, 74, 44, -0.16 + 0.05 * Math.sin(p.crankA), 0, K.TAU); ctx.fill();
  ctx.strokeStyle = '#171119'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * K.TAU;
    const rr = 1 + K.jit(i * 7, 21, 0.06);
    const px = p.hip.x + 6 + Math.cos(a) * 74 * rr, py = p.hip.y - 36 + Math.sin(a) * 44 * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.stroke();
  // 腿
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    jitterLine(p.hip, knee, 8, '#26202e', Math.round(ped.x), 1);
    jitterLine(knee, ped, 8, '#26202e', Math.round(ped.y), 1);
  }
  // 长颈（S 形抖动）
  const neck = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    neck.push({
      x: K.lerp(p.hip.x + 34, p.head.x - 8, u) + Math.sin(u * Math.PI) * 14 + K.jit(i * 9, 4, 2.4),
      y: K.lerp(p.hip.y - 52, p.head.y + 6, u) - Math.sin(u * Math.PI) * 10,
    });
  }
  K.inkStroke(ctx, neck, { w: 12, color: '#e6d5ae', vary: 0.4, taper: false });
  K.inkStroke(ctx, neck, { w: 3, color: '#171119', vary: 0.7, alpha: 0.85, taper: false });
  // 头 + 标志性大嘴（喉囊张开）
  ctx.fillStyle = '#e6d5ae';
  ctx.beginPath(); ctx.ellipse(p.head.x, p.head.y, 16, 18, 0.1, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = '#171119'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(p.head.x, p.head.y, 16, 18, 0.1, 0, K.TAU); ctx.stroke();
  ctx.fillStyle = '#171119';
  ctx.beginPath(); ctx.arc(p.head.x + 4, p.head.y - 4, 2.6, 0, K.TAU); ctx.fill();
  ctx.fillStyle = '#d8942a';
  ctx.beginPath();
  ctx.moveTo(p.head.x + 10, p.head.y - 7);
  ctx.quadraticCurveTo(p.head.x + 66, p.head.y - 4, p.bill.x + 8, p.bill.y + 2);
  ctx.quadraticCurveTo(p.head.x + 44, p.head.y + 8, p.head.x + 12, p.head.y + 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5c3510'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#e0a63a';
  ctx.beginPath();
  ctx.moveTo(p.head.x + 12, p.head.y + 6);
  ctx.quadraticCurveTo(p.head.x + 46, p.head.y + 30, p.head.x + 6, p.head.y + 16);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------- 特写：第 2 小节轻推向路人（z=1.15，前景鹈鹕保留 65% 可见） ----------
export function zoom(local) {
  const wgt = K.window01(local, 2.2, 5.7, 0.45, 0.45);
  return { z: 1 + 0.15 * wgt, fx: 668, fy: 520, w: 0.35 * wgt };
}

// ---------- brush 笔触层：天空浸染（可失败层，要少不能崩） ----------
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(3);
  brush.wash('rgba(214,90,26,0.16)');
  brush.circle(-240, -320, 380);
  brush.circle(300, -380, 300);
  brush.wash('rgba(14,40,66,0.14)');
  brush.circle(-340, -40, 260);
  brush.noWash();
}

export const roadTint = '#2a2028';
export const title = null;
