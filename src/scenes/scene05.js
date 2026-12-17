// 05 宋代山水（约1000，致敬《溪山行旅图》的构图法）
// 巨嶂式：上部主峰、中部云带、下部近景岗峦。鹈鹕小到几乎看不见，第2小节镜头推近才找到它。
// 本版块隐藏全局前景骨骼（hideRig），鹈鹕作为画面里的一个"点景"由场景自己画。
import * as K from '../kit/index.js';
import * as MO from '../ink/index.js';
import { pose } from '../rig/pelican.js';

const INK = { far: '#8b8d88', mid: '#5c5f5a', near: '#33362f', paper: '#e9e3d2', dark: '#24241f' };

function rnd(i) { return K.hash1(i * 3.71 + 9.13); }

// 山脊线（确定性锯齿 + 平滑）
function ridge(ctx, seed, x0, x1, yBase, amp, jag) {
  const pts = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i / n);
    let y = yBase - Math.max(0, Math.sin((i / n) * Math.PI)) * amp;
    y += (K.noise2(i * 0.55 + seed, seed * 1.7) - 0.5) * jag;
    if (i > 0 && i < n) y += (K.noise2(i * 1.9 + seed * 3, 5) - 0.5) * jag * 0.6;
    pts.push([x, y]);
  }
  return pts;
}
function fillRidge(ctx, pts, yBottom, color, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(pts[0][0], yBottom);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], yBottom); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// 皴：短促的确定性墨笔（简化斧劈+披麻混合）
function texture(ctx, seed, pts, color, count, len, alpha) {
  ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const t = rnd(seed * 100 + i) * (pts.length - 2);
    const ti = Math.floor(t);
    const ax = pts[ti][0] + (pts[ti + 1][0] - pts[ti][0]) * (t - ti);
    const ay = pts[ti][1] + (pts[ti + 1][1] - pts[ti][1]) * (t - ti);
    const y0 = ay + 12 + rnd(i * 7 + seed) * (680 - ay) * 0.8;
    if (y0 > 680) continue;
    const dir = rnd(i + seed * 3) > 0.5 ? 1 : -1;
    const L = len * (0.5 + rnd(i * 3.7));
    ctx.lineWidth = 1 + rnd(i * 1.3) * 2.2;
    ctx.beginPath(); ctx.moveTo(ax + dir * 8, y0);
    ctx.quadraticCurveTo(ax + dir * 16, y0 + L * 0.55, ax + dir * 6, y0 + L);
    ctx.stroke();
  }
  ctx.restore();
}

function tree(ctx, x, y, s, seed) {
  // 寒林枯枝：关仝风格简笔
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = INK.dark; ctx.lineCap = 'round'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -26, 0, -46); ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const yy = -20 - i * 6, dir = i % 2 ? 1 : -1, l2 = 12 + rnd(seed + i) * 14;
    ctx.beginPath(); ctx.moveTo(0, yy);
    ctx.quadraticCurveTo(dir * l2 * 0.5, yy - 4, dir * l2, yy - 12 - rnd(i + seed) * 6); ctx.stroke();
  }
  ctx.restore();
}

export function draw(ctx, local, global, meta, env = {}) {
  // 宣纸底
  MO.xuan(ctx, 1000, 1000, { base: INK.paper, mottle: '#ddd4bd', mottleA: 0.45, seed: 21, fiber: 0.05 });   // A3：共用宣纸底+纤维

  // —— 上部：巨峰（占画面 55%~，圆头厚体）——
  const main = ridge(ctx, 3, -40, 1040, 380, 330, 40);
  fillRidge(ctx, main, 1000, INK.mid, 0.55);
  texture(ctx, 31, main, INK.dark, 90, 60, 0.10);
  // 主峰顶部的密林点叶
  ctx.save(); ctx.fillStyle = INK.dark; ctx.globalAlpha = 0.5;
  for (let i = 0; i < 46; i++) {
    const t = rnd(i + 77); const ti = Math.floor(t * (main.length - 1));
    const x = main[ti][0] + (rnd(i * 13) - 0.5) * 26, y = main[ti][1] - 4 - rnd(i * 17) * 16;
    ctx.beginPath(); ctx.ellipse(x, y, 7 + rnd(i) * 8, 3.6, 0, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
  // 山麓流瀑一道
  ctx.save(); ctx.strokeStyle = 'rgba(233,227,210,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(676, 176); ctx.quadraticCurveTo(686, 260, 676, 352); ctx.stroke();
  ctx.lineWidth = 2.6; ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.moveTo(677, 352); ctx.quadraticCurveTo(672, 392, 677, 428); ctx.stroke();
  ctx.restore();

  // —— 中部：云带（共用晕染洗出云气 + 纸色横带压住主峰脚）——
  for (let i = 0; i < 8; i++) MO.wash(ctx, 40 + i * 130, 400 + (i % 3) * 16, 120, 40, { color: '#cfc8b6', alpha: 0.09 + (i % 2) * 0.05 });
  ctx.save();
  const cg = ctx.createLinearGradient(0, 352, 0, 470);
  cg.addColorStop(0, 'rgba(233,227,210,0)'); cg.addColorStop(0.25, 'rgba(233,227,210,0.95)');
  cg.addColorStop(0.75, 'rgba(233,227,210,0.95)'); cg.addColorStop(1, 'rgba(233,227,210,0)');
  ctx.fillStyle = cg; ctx.fillRect(0, 352, 1000, 118);
  ctx.restore();

  // —— 下部：近景岗峦（浓墨重笔）——
  const midR = ridge(ctx, 8, -40, 1040, 700, 120, 34);
  fillRidge(ctx, midR, 1000, INK.mid, 0.8);
  texture(ctx, 82, midR, INK.dark, 70, 44, 0.16);
  const near = ridge(ctx, 5, -40, 560, 1000, 210, 26);
  const near2 = ridge(ctx, 6, 420, 1040, 1000, 160, 30);
  fillRidge(ctx, near, 1010, INK.near, 0.92);
  fillRidge(ctx, near2, 1010, INK.near, 0.85);
  texture(ctx, 53, near, INK.dark, 60, 50, 0.2);
  // 近岗寒林
  for (let i = 0; i < 7; i++) tree(ctx, 120 + i * 52 + rnd(i) * 20, 800 + rnd(i * 3) * 26, 0.9 + rnd(i) * 0.5, i * 9 + 3);
  tree(ctx, 340, 812, 1.6, 99); tree(ctx, 385, 806, 1.1, 55); tree(ctx, 300, 820, 0.9, 33);
  // 山径（浅色 S 形小路走中景岗脊；鹈鹕在路上=点景）
  const PATH = (u) => ({ x: K.lerp(330, 760, u), y: 662 - Math.sin(u * Math.PI) * 22 });
  ctx.save(); ctx.strokeStyle = 'rgba(233,227,210,0.55)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) { const q = PATH(i / 30); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
  ctx.stroke(); ctx.restore();

  // —— 点景： tiny 鹈鹕骑行（第1小节骑上山径，第2小节特写跟拍）——
  const u = K.clamp((local - 0.5) / 4.9, 0, 1);
  const pp = PATH(u);
  drawTiny(ctx, global - 0.6 + Math.abs(Math.sin(u * 5)) * 1.4, pp.x, pp.y, 0.085);
}

// 微缩版骨骼鹈鹕（淡墨剪影）
function drawTiny(ctx, t, x, y, s) {
  const p = pose(t);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-500, -700);
  ctx.strokeStyle = INK.dark; ctx.fillStyle = INK.dark; ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  for (const w of [p.wheelRear, p.wheelFront]) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, K.TAU); ctx.stroke(); }
  ctx.lineWidth = 8;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(p.hip.x + 8, p.hip.y - 34, 74, 46, -0.12, 0, K.TAU); ctx.fill();
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 30, p.hip.y - 60);
  ctx.quadraticCurveTo(p.neck.x - 16, p.neck.y + 24, p.head.x - 8, p.head.y + 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 14, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(p.head.x + 8, p.head.y - 6); ctx.lineTo(p.bill.x, p.bill.y); ctx.stroke();
  ctx.restore();
}

// 特写镜头：第2小节缓推至点景鹈鹕所在的山径（焦点跟随它移动 = 跟拍）
export function zoom(local) {
  const w = K.window01(local, 1.4, 5.9, 0.35, 0.0);   // 推到最大保持到版块末
  const u = K.clamp((local - 0.5) / 4.9, 0, 1);
  const fx = K.lerp(330, 760, u), fy = 662 - Math.sin(u * Math.PI) * 22;
  return { z: 1 + 3.6 * K.easeInOut(w), fx, fy, w };
}

// 本版块自己画点景，隐藏全局前景骨骼
export const hideRig = true;

// brush 笔触层：极淡的远山渲染一笔（可选）
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noField();
  brush.wash('rgba(90,92,86,0.10)');
  brush.polygon(0, 0, [[-500, -100], [-300, -320], [-100, -180], [100, -350], [320, -160], [500, -280], [500, 120], [-500, 120]], 'center', 'corners');
  brush.noWash();
}

export const title = null;
