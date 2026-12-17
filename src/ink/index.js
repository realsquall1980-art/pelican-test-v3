// 水墨共用渲染（原文：「水墨版块（3、4、5、6、9）共用一套水墨渲染：宣纸纹理、墨色浓淡、飞白和晕染，
// 但各自保持拓片、白描、山水、界画、写意的不同笔法」）。
//
// 这一层只管「材质与墨」：宣纸底（斑驳 + 纤维 + 帘纹颗粒）、墨分五色、晕染、飞白线、朱印。
// 笔法（拓片扑墨 / 白描细线 / 山水皴笔 / 界画直尺 / 写意枯笔）仍由各 scene 自己决定。
import * as K from '../kit/index.js';

// 墨分五色：焦、浓、重、淡、清
export const LEVEL = {
  jiao: '#18140f',   // 焦墨
  nong: '#2a2318',   // 浓墨
  zhong: '#493d2d',  // 重墨
  dan: '#6f624c',    // 淡墨
  qing: '#9a8c72',   // 清墨
};

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

// 宣纸/绢底：底色（可空）→ 吸墨不匀的斑驳晕 → 纤维颗粒（暗点 + 亮点）
export function xuan(ctx, w, h, { base = '#efe6d0', mottle = '#ddd2b4', mottleA = 0.30, seed = 1, fiber = 0.05, invert = false } = {}) {
  if (base) { ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); }
  const rnd = K.mulberry32(seed * 977 + 13);
  ctx.save();
  // 低频斑驳：纸浆吸墨不匀处（暗纸用亮斑）
  const m = hexToRgb(invert ? '#fffaf0' : mottle);
  for (let i = 0; i < 16; i++) {
    const x = rnd() * w, y = rnd() * h, rx = 70 + rnd() * 230, ry = 36 + rnd() * 130;
    const a = (mottleA * (0.25 + rnd() * 0.55)) * (invert ? 0.16 : 1);
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, `rgba(${m[0]},${m[1]},${m[2]},${a})`);
    g.addColorStop(0.7, `rgba(${m[0]},${m[1]},${m[2]},${a * 0.45})`);
    g.addColorStop(1, `rgba(${m[0]},${m[1]},${m[2]},0)`);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, K.TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  // 纤维：暗点（吸墨纤维）+ 亮点（纸白纤维）
  K.paperGrain(ctx, w, h, fiber, seed, !invert, Math.round(w * h / 380));
  K.paperGrain(ctx, w, h, fiber * 0.6, seed + 7, invert, Math.round(w * h / 700));
  // 细帘纹：极淡的水平抄纸纹（5–7 条，每 90~150 单位一条）
  ctx.save();
  ctx.globalAlpha = invert ? 0.035 : 0.045;
  ctx.strokeStyle = invert ? '#f5ecd8' : '#6f6249';
  ctx.lineWidth = 1.2;
  const n = 6 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const y = (i + 0.4 + rnd() * 0.3) * h / n;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 40) { const yy = y + Math.sin((x * 0.011) + i * 1.7 + seed) * 3.5; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke();
  }
  ctx.restore();
}

// 晕染：墨落纸上向外化开的软边（三层同心渐淡 + 略偏心）
export function wash(ctx, x, y, rx, ry, { color = LEVEL.zhong, alpha = 0.22, rot = 0 } = {}) {
  if (alpha <= 0.002 || rx <= 0.5) return;
  const [r, g, b] = hexToRgb(color);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, ry / rx);
  for (let k = 0; k < 3; k++) {
    const s = 1 - k * 0.2, a = alpha * (0.45 + k * 0.28);
    const gr = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx * s);
    gr.addColorStop(0, `rgba(${r},${g},${b},${a})`);
    gr.addColorStop(0.58, `rgba(${r},${g},${b},${a * 0.5})`);
    gr.addColorStop(0.86, `rgba(${r},${g},${b},${a * 0.14})`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc((k - 1) * rx * 0.05, (1 - k) * rx * 0.03, rx * s, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
}

// 飞白线：共用笔（起收笔锥形 + 中段留丝）——各版块只换粗细/浓度/枯润
export function ink(ctx, pts, { w = 5, color = LEVEL.nong, vary = 0.3, alpha = 1, taper = true } = {}) {
  K.inkStroke(ctx, pts, { w, color, vary, alpha, taper });
}

// 泼墨点：大小不等的墨点（飞溅/点苔）
export function splash(ctx, x, y, r, { color = LEVEL.nong, count = 7, alpha = 0.8, seed = 1 } = {}) {
  const rnd = K.mulberry32(seed * 131 + 7);
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = rnd() * K.TAU, d = rnd() * r, rr = Math.max(0.5, (1 - d / r) * r * 0.22 * (0.4 + rnd()));
    ctx.globalAlpha = alpha * (0.35 + rnd() * 0.65);
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
}

// 朱印
export function seal(ctx, x, y, size, str, opt) { K.sealStamp(ctx, x, y, size, str, opt); }
