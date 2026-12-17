// 15 示波器矢量图（1950s）：整屏接管 = 一块圆形磷光屏 + 深色仪器面板。
// 鹈鹕与自行车由发光细线构成（同形多层描边模拟辉光，禁大 shadowBlur）；
// 余辉 = 同一造型在更早时刻（local/global 各减一个延迟）重绘、透明度递减（纯函数）。
// 梗：2.3 一只手从屏外伸入转错旋钮 → 2.35–2.9 鹈鹕扭成李萨如图形 → 3.05 弹回原形。
// 转场：local 0–0.5 绿色"通电影子"（14 的鹈鹕影子通电）从亮淡出，屏面与网格在其后浮现。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

const GREEN = '#3dff8b';        // 磷光绿主线
const CORE = '#dafff0';         // 辉光白芯
const MID = '#0e1512';          // 仪器面板
const DEEP = '#060c09';         // 屏外黑

// ---------- 小工具：几何采样（rig 1000 空间） ----------
function circlePts(cx, cy, r, n) {
  const a = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * K.TAU; a.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return a;
}
function ellipsePts(cx, cy, rx, ry, rot, n) {
  const a = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * K.TAU, x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    a.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return a;
}
function quadPts(a, c, b, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, iv = 1 - u;
    out.push([iv * iv * a[0] + 2 * iv * u * c[0] + u * u * b[0], iv * iv * a[1] + 2 * iv * u * c[1] + u * u * b[1]]);
  }
  return out;
}
function segPts(a, b, n) { return quadPts([a[0], a[1]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [b[0], b[1]], n); }

// ---------- 鹈鹕+自行车 = 一组多段线（rig 空间），供辉光描边 / 李萨如变形 ----------
function pelicanPolys(g) {
  const p = pose(g);
  const bodyCx = p.hip.x + 8, bodyCy = p.hip.y - 34;
  const polys = [];
  polys.push({ pts: circlePts(p.wheelRear.x, p.wheelRear.y, p.wheelRear.r, 26), closed: true });
  polys.push({ pts: circlePts(p.wheelFront.x, p.wheelFront.y, p.wheelFront.r, 26), closed: true });
  for (const [a, b] of p.frame) polys.push({ pts: segPts([a.x, a.y], [b.x, b.y], 6), closed: false });
  polys.push({ pts: ellipsePts(bodyCx, bodyCy, 74, 46, -0.12, 26), closed: true });
  polys.push({ pts: [[p.hip.x, p.hip.y], [p.kneeR.x, p.kneeR.y], [p.pedalR.x, p.pedalR.y]], closed: false });
  polys.push({ pts: [[p.hip.x, p.hip.y], [p.kneeL.x, p.kneeL.y], [p.pedalL.x, p.pedalL.y]], closed: false });
  polys.push({ pts: [[p.pedalL.x, p.pedalL.y], [p.crank.x, p.crank.y], [p.pedalR.x, p.pedalR.y]], closed: false });
  polys.push({ pts: quadPts([bodyCx + 30, bodyCy - 26], [p.neck.x - 16, p.neck.y + 24], [p.head.x - 8, p.head.y + 4], 12), closed: false });
  polys.push({ pts: circlePts(p.head.x, p.head.y, 14, 12), closed: true });
  polys.push({ pts: [[p.head.x + 8, p.head.y - 6], [p.bill.x, p.bill.y]], closed: false });
  polys.push({ pts: quadPts([p.bill.x, p.bill.y], [p.throat.x + 16, p.throat.y + 16], [p.head.x + 2, p.head.y + 14], 10), closed: false });
  polys.push({ pts: quadPts([bodyCx + 18, bodyCy - 8], [p.wingTip.x - 26, p.wingTip.y + 14], [p.bars.x, p.bars.y], 10), closed: false });
  polys.push({ pts: [[p.tail.x, p.tail.y], [p.tail.x - 30, p.tail.y - 10], [p.tail.x, p.tail.y + 6], [p.tail.x - 32, p.tail.y + 2]], closed: false });
  return polys;
}

// 同形多层描边模拟辉光：宽+低透明 → 窄+高亮（禁 shadowBlur）
function glowStroke(ctx, pts, closed, alpha, wScale = 1, color = GREEN, core = CORE) {
  if (pts.length < 2 || alpha <= 0.004) return;
  const trace = () => {
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    if (closed) ctx.closePath();
  };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color; ctx.lineWidth = 9 * wScale; trace(); ctx.globalAlpha *= 0.14; ctx.stroke();
  ctx.globalAlpha /= 0.14;
  ctx.lineWidth = 3.6 * wScale; ctx.globalAlpha *= 0.30; trace(); ctx.stroke();
  ctx.globalAlpha /= 0.30;
  ctx.strokeStyle = core; ctx.lineWidth = 1.5 * wScale; ctx.globalAlpha *= 0.95; trace(); ctx.stroke();
  ctx.restore();
}

// ---------- 位置 / 梗时间线（全部只依赖 local、global） ----------
// 2026-12-07：gpt-6.1-sol 复核要求圆形屏完整运动范围安全验证。
// 原 sc=1.25 + traceX=165 角点越界 7px（被 clip 裁切，视觉可接受但不够稳）。
// 修正：sc=1.3（比原版大，满足"放大"）+ traceX 165→110（造型更居中）
// → 角点距离 421 ≤ R-margin=450，圆内安全且裁切更少。
const tracePos = (local, cx, cy) => ({
  x: cx + Math.sin(local * 0.5 + 0.7) * 110,
  y: cy + Math.sin(local * 1.1) * 20,
});

// 李萨如变形权重：2.3 转错旋钮 → 2.35–2.9 扭成李萨如 → 2.9–3.05 弹回
function twistW(local) {
  if (local < 2.3 || local >= 3.05) return 0;
  if (local < 2.35) return K.easeInOut((local - 2.3) / 0.05);
  if (local < 2.9) return 1;
  return 1 - K.easeInOut((local - 2.9) / 0.15);
}
// 弹回瞬间的弹性回弹缩放
function snapScale(local) {
  if (local <= 3.05 || local > 3.7) return 1;
  return 1 + 0.05 * Math.sin((local - 3.05) * 28) * Math.exp(-(local - 3.05) * 7);
}

// 李萨如目标点：x=A·sin(3θ+δ), y=B·sin(2θ)，τ=global*1.5 连续时间（图形持续呼吸）
// 2026-12-07：幅度 330/250→300/230（角点距离 414→378，圆内余量更大；
// gpt-6.1-sol 要求完整运动范围安全，变形中间态也不溢出圆屏）。
function lissPt(k, total, tau, cx, cy) {
  const th = (k / total) * K.TAU * 2 + tau;
  return {
    x: cx + 300 * Math.sin(3 * th + 0.9 + 0.6 * Math.sin(tau * 0.53)),
    y: cy + 230 * Math.sin(2 * th),
  };
}

// 画一条"迹线"（鹈鹕造型；w=李萨如混合权重）。余辉 = 用 (local-d, global-d) 重画同一造型。
// 2026-12-07：示波屏内造型放大 1.25→1.5（用户报障"鹈鹕占画面太小"；圆形屏 R≈462 容得下）
function drawTrace(ctx, local, global, cx, cy, w, alpha, sc) {
  const polys = pelicanPolys(global);
  const total = polys.reduce((s, o) => s + o.pts.length, 0);
  const pos = tracePos(local, cx, cy);
  const tau = global * 1.5;
  let k = 0;
  for (const pl of polys) {
    const pts = [];
    for (const [rx, ry] of pl.pts) {
      let x = pos.x + (rx - 500) * sc, y = pos.y + (ry - 560) * sc;
      if (w > 0) {
        // 逐点错峰变形：靠后的点多等一点，读起来像"被拧过去"
        const wp = K.clamp(w * 1.4 - (k / total) * 0.4, 0, 1);
        if (wp > 0) {
          const L = lissPt(k, total, tau, cx, cy);
          x = K.lerp(x, L.x, wp); y = K.lerp(y, L.y, wp);
        }
      }
      pts.push({ x, y }); k++;
    }
    if (alpha > 0.004) glowStroke(ctx, pts, pl.closed, alpha);
  }
}

// 带回弹缩放的迹线（主线用）
function drawMainTrace(ctx, local, global, cx, cy, alpha) {
  const w = twistW(local), sk = snapScale(local);
  if (Math.abs(sk - 1) > 1e-4 && w === 0) {
    const pos = tracePos(local, cx, cy);
    ctx.save();
    ctx.translate(pos.x, pos.y); ctx.scale(sk, 2 - sk); ctx.translate(-pos.x, -pos.y);
    drawTrace(ctx, local, global, cx, cy, w, alpha, 1.3);
    ctx.restore();
  } else {
    drawTrace(ctx, local, global, cx, cy, w, alpha, 1.3);
  }
}

// ---------- 仪器面板（屏外区域：虚构铭牌 + 三个旋钮） ----------
const KNOBS = [
  { x: 1598, y: 330, r: 54, ang: 0.7, label: 'INTENSITY' },
  { x: 1598, y: 560, r: 62, ang: -0.9, label: 'TIME/DIV' },   // 被转错的那颗
  { x: 1598, y: 795, r: 54, ang: 2.1, label: 'VOLT/DIV' },
];

function knob(ctx, x, y, r, ang, lit) {
  ctx.save();
  ctx.fillStyle = '#1b211d'; ctx.strokeStyle = '#39443c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, K.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#10150f';
  ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = lit ? GREEN : '#5d6a5f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r * 0.2, y + Math.sin(ang) * r * 0.2);
  ctx.lineTo(x + Math.cos(ang) * r * 0.62, y + Math.sin(ang) * r * 0.62); ctx.stroke();
  if (lit) glowStroke(ctx, [{ x: x + Math.cos(ang) * r * 0.2, y: y + Math.sin(ang) * r * 0.2 },
    { x: x + Math.cos(ang) * r * 0.62, y: y + Math.sin(ang) * r * 0.62 }], false, 0.5, 0.8);
  ctx.restore();
}

function drawPanel(ctx, local, global, VW, VH, cx, cy, R) {
  ctx.fillStyle = MID; ctx.fillRect(0, 0, VW, VH);
  // 金属拉丝（确定性）
  ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#171d19'; ctx.lineWidth = 2;
  for (let y = 8; y < VH; y += 13) {
    ctx.beginPath(); ctx.moveTo(0, y + K.noise2(y * 0.7, 3) * 4); ctx.lineTo(VW, y + K.noise2(y * 0.7, 9) * 4); ctx.stroke();
  }
  ctx.restore();
  // 左侧：电源灯 + 散热缝
  ctx.fillStyle = '#0a0f0c';
  for (let i = 0; i < 8; i++) ctx.fillRect(90, 760 + i * 26, 150, 12);
  const ledOn = 0.8 + 0.2 * K.noise2(global * 9, 1);
  glowStroke(ctx, [{ x: 165, y: 680 }, { x: 165.5, y: 680 }], false, ledOn, 1.2);
  ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(165, 680, 5, 0, K.TAU); ctx.fill();
  K.text(ctx, 'PWR', 195, 688, { size: 20, fam: K.F.mono, color: '#7d8a80' });
  // 右上：虚构铭牌
  ctx.save();
  ctx.fillStyle = '#141a16'; ctx.strokeStyle = '#455046'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(1352, 84, 500, 128, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
  K.text(ctx, 'OSCILLOSCOPE 型 NO.1', 1372, 136, { size: 30, fam: K.F.mono, weight: 700, color: '#b9c7ba' });
  K.text(ctx, '鹈鹕仪器公司 · SER. 0427', 1372, 182, { size: 22, fam: K.F.mono, color: '#79867b' });
  // 旋钮（第二颗在 2.3 被转错，之后保持错位）
  const twist = K.easeInOut(K.clamp((local - 2.3) / 0.25, 0, 1));
  KNOBS.forEach((kb, i) => {
    const ang = i === 1 ? kb.ang + 2.6 * twist : kb.ang;
    knob(ctx, kb.x, kb.y, kb.r, ang, i === 1 && twist > 0.02 && twist < 0.98);
    K.text(ctx, kb.label, kb.x, kb.y + kb.r + 34, { size: 20, fam: K.F.mono, color: '#7d8a80', align: 'center' });
  });
  // 屏体外壳边框（圆环 + 螺钉）
  ctx.strokeStyle = '#2c342c'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(cx, cy, R + 16, 0, K.TAU); ctx.stroke();
  ctx.strokeStyle = '#48524a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, R + 30, 0, K.TAU); ctx.stroke();
  ctx.fillStyle = '#232a23';
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * K.TAU;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (R + 30), cy + Math.sin(a) * (R + 30), 7, 0, K.TAU); ctx.fill();
  }
}

// 2.3 转错旋钮的手：2.05 从屏外右侧伸入 → 拧 → 2.95 撤出
function drawHand(ctx, local) {
  const aIn = K.clamp((local - 2.05) / 0.2, 0, 1);
  const aOut = K.easeInOut(K.clamp((local - 2.95) / 0.28, 0, 1));
  if (aIn <= 0 || aOut >= 1) return;
  const kb = KNOBS[1];
  const gx = K.lerp(VW_X_OFF, kb.x + 42, K.easeOut(aIn));   // 手掌落点（旋钮右侧）
  const hx = K.lerp(gx, VW_X_OFF + 120, aOut);
  const hy = K.lerp(700, kb.y + 46, K.easeOut(aIn));
  const alpha = K.window01(local, 2.0, 3.3, 0.06, 0.12);
  ctx.save(); ctx.globalAlpha = alpha;
  // 小臂（自屏外）
  ctx.strokeStyle = '#2a322c'; ctx.lineWidth = 74; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1990, 780); ctx.lineTo(hx + 78, hy + 34); ctx.stroke();
  ctx.strokeStyle = '#3a443c'; ctx.lineWidth = 62;
  ctx.beginPath(); ctx.moveTo(1990, 780); ctx.lineTo(hx + 78, hy + 34); ctx.stroke();
  // 掌 + 握旋钮的手指
  ctx.fillStyle = '#465248';
  ctx.beginPath(); ctx.ellipse(hx, hy, 46, 36, -0.35, 0, K.TAU); ctx.fill();
  ctx.fillStyle = '#526054';
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.translate(hx - 6, hy - 6); ctx.rotate(-1.15 + i * 0.42 + 0.35 * K.easeOut(aIn));
    ctx.beginPath(); ctx.roundRect(-8, -52, 17, 46, 8); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.translate(hx - 10, hy + 14); ctx.rotate(1.5);
  ctx.beginPath(); ctx.roundRect(-7, -40, 15, 34, 7); ctx.fill(); ctx.restore();
  // 屏幕一侧的磷光轮廓光
  ctx.strokeStyle = 'rgba(61,255,139,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(hx, hy, 47, 37, -0.35, Math.PI * 0.55, Math.PI * 1.55); ctx.stroke();
  ctx.restore();
}
const VW_X_OFF = 2040;

// ---------- 圆形荧光屏：磷光底 + 刻度网格 + 扫描线 ----------
function drawScreen(ctx, local, global, cx, cy, R) {
  // 磷光底
  const g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#0d2418'); g.addColorStop(0.75, '#081510'); g.addColorStop(1, '#030907');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, K.TAU); ctx.fill();
  // 刻度网格（10×10 格）
  const half = R * 0.94, step = (half * 2) / 10;
  ctx.save(); ctx.lineCap = 'butt';
  for (let i = -5; i <= 5; i++) {
    const major = i === 0;
    ctx.strokeStyle = 'rgba(61,255,139,' + (major ? 0.22 : 0.09) + ')';
    ctx.lineWidth = major ? 1.6 : 1;
    ctx.beginPath(); ctx.moveTo(cx + i * step, cy - half); ctx.lineTo(cx + i * step, cy + half); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - half, cy + i * step); ctx.lineTo(cx + half, cy + i * step); ctx.stroke();
    if (!major) { // 短刻度
      ctx.strokeStyle = 'rgba(61,255,139,0.28)'; ctx.lineWidth = 1;
      for (const d of [0.5]) {
        ctx.beginPath(); ctx.moveTo(cx + i * step, cy - half + 0); ctx.lineTo(cx + i * step, cy - half); ctx.stroke();
      }
    }
  }
  ctx.restore();
  // 扫描线闪烁（确定性下扫带）
  const sw = ((global * 240) % (R * 2 + 90)) - 45;
  const sg = ctx.createLinearGradient(0, cy - R + sw - 30, 0, cy - R + sw + 30);
  sg.addColorStop(0, 'rgba(61,255,139,0)'); sg.addColorStop(0.5, 'rgba(120,255,180,0.07)'); sg.addColorStop(1, 'rgba(61,255,139,0)');
  ctx.fillStyle = sg; ctx.fillRect(cx - R, cy - R + sw - 30, R * 2, 60);
  // 噪声毛刺线
  ctx.save(); ctx.strokeStyle = 'rgba(150,255,190,0.10)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    const yy = cy - half + K.noise2(Math.floor(global * 24) * 1.7 + i * 11, 5.3) * half * 2;
    const x0 = cx - half + K.noise2(Math.floor(global * 24) * 2.3 + i * 7, 2.1) * half;
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + 60 + K.noise2(i, global) * 120, yy); ctx.stroke();
  }
  ctx.restore();
}

// ---------- 开场通电影子（14→15 跨格衔接）：亮→淡出，屏面在其后浮现 ----------
function drawPowerOnShadow(ctx, local, global, cx, cy) {
  const t = K.clamp(local / 0.5, 0, 1);
  const a = (1 - t) * (0.72 + 0.28 * K.noise2(local * 40, 1));
  if (a <= 0.01) return;
  // GAP A4：开场绿影从 14 墙面影子在 89.0 的屏幕位置/斜切/拉长出发（硬切零位移），
  // 0.5s 内「吸」进示波器屏中央并回正 —— 轮廓连续，颜色连续（磷光绿）。
  const u = K.easeOut(t);
  const A = { x: 420 + 543 * 1.08, y: 521 * 1.08, ang: -Math.atan2(442, 514), shear: -0.56, sx: 0.60 * 1.08, sy: 0.60 * 1.08 * 1.62 };
  const B = { x: cx + 140, y: cy + 95, ang: 0, shear: 0, sx: 0.95, sy: 0.95 };
  const mix = (k) => K.lerp(A[k], B[k], u);
  ctx.save();
  ctx.translate(mix('x'), mix('y')); ctx.rotate(mix('ang'));
  ctx.transform(1, 0, mix('shear'), 1, 0, 0);
  ctx.scale(mix('sx'), mix('sy')); ctx.translate(-500, -700);
  const phase = K.lerp(3.50 + 0.05 * (global - 89.0), global, u);   // 脚踏相位：14 末拍 3.50 起，0.5s 内接回 global
  const polys = pelicanPolys(phase);
  for (const pl of polys) glowStroke(ctx, pl.pts.map(([rx, ry]) => ({ x: rx, y: ry })), pl.closed, a, 1.15);
  ctx.restore();
}
// ---------- 接管主入口（圆形屏参数按 env 取比例：1920×1080 下 ≈ 820,540,462） ----------
export function takeover(ctx, local, global, env) {
  const { VW, VH } = env;
  const cx = VW * 0.427, cy = VH / 2, R = Math.min(VW, VH) * 0.427; // ≈820,540,462
  ctx.fillStyle = DEEP; ctx.fillRect(0, 0, VW, VH);
  drawPanel(ctx, local, global, VW, VH, cx, cy, R);

  // 屏面 0.1–0.5 浮现（通电影子在其上淡出 → 0.5 后完全正常）
  const sa = K.clamp((local - 0.1) / 0.4, 0, 1);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, K.TAU); ctx.clip();
  ctx.save(); ctx.globalAlpha = sa;
  drawScreen(ctx, local, global, cx, cy, R);
  ctx.restore();
  // 余辉：同一造型在 3 个更早时刻重绘、透明度递减（纯函数，不靠画布累积）
  const flick = 0.92 + 0.08 * K.noise2(global * 30, 7);
  const TRACE_A = sa * flick;
  if (TRACE_A > 0.01) {
    drawTrace(ctx, local - 0.30, global - 0.30, cx, cy, twistW(local - 0.30), TRACE_A * 0.10, 1.3);
    drawTrace(ctx, local - 0.18, global - 0.18, cx, cy, twistW(local - 0.18), TRACE_A * 0.20, 1.3);
    drawTrace(ctx, local - 0.09, global - 0.09, cx, cy, twistW(local - 0.09), TRACE_A * 0.34, 1.3);
    drawMainTrace(ctx, local, global, cx, cy, TRACE_A);
  }
  // 开场通电影子（画在屏内最上）
  drawPowerOnShadow(ctx, local, global, cx, cy);
  // 屏缘暗角
  const v = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,2,0.55)');
  ctx.fillStyle = v; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  // 玻璃高光弧
  ctx.strokeStyle = 'rgba(200,255,220,0.10)'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.88, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  ctx.restore();

  // 手在屏外面板上转旋钮
  drawHand(ctx, local);
}

// ---------- 面板内容（缩略图用）：1000×1000 里一块迷你示波器 ----------
export function draw(ctx, local, global, meta, env = {}) {
  ctx.fillStyle = MID; ctx.fillRect(0, 0, 1000, 1000);
  ctx.save();
  ctx.beginPath(); ctx.arc(430, 500, 380, 0, K.TAU); ctx.clip();
  const g = ctx.createRadialGradient(430, 500, 40, 430, 500, 380);
  g.addColorStop(0, '#0d2418'); g.addColorStop(1, '#030907');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 1000);
  ctx.strokeStyle = 'rgba(61,255,139,0.12)'; ctx.lineWidth = 1;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath(); ctx.moveTo(430 + i * 70, 500 - 350); ctx.lineTo(430 + i * 70, 500 + 350); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(430 - 350, 500 + i * 70); ctx.lineTo(430 + 350, 500 + i * 70); ctx.stroke();
  }
  for (const [d, a] of [[0.25, 0.16], [0.12, 0.3], [0, 0.95]]) {
    const polys = pelicanPolys(global - d), pos = tracePos(local - d, 430, 500);
    for (const pl of polys) {
      const pts = pl.pts.map(([rx, ry]) => ({ x: pos.x + (rx - 500) * 0.62, y: pos.y + (ry - 560) * 0.62 }));
      glowStroke(ctx, pts, pl.closed, a, 0.75);
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#48524a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(430, 500, 384, 0, K.TAU); ctx.stroke();
  knob(ctx, 830, 380, 44, 0.4 + twistW(local) * 2.6, false);
  knob(ctx, 830, 560, 44, -0.7, false);
  K.text(ctx, 'OSCILLOSCOPE 型 NO.1', 640, 220, { size: 26, fam: K.F.mono, weight: 700, color: '#b9c7ba' });
}

export const title = null;
