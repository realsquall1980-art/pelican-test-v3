// 08 莫卧儿细密画（约1600）
// 金边缠枝框内的宫廷花园：中央水池（四角喷水）、柏树与花丛、右上殿宇（格窗后有人探身）、
// 五位宾客分处池畔四角——同一时刻五种不同反应（惊掉头巾/举袖遮面/俯身细看/吹号/记录），
// 「多角度围观」的视觉笑点落在第2小节（local 2.0 起，逐拍错峰、3.0 前后同时到峰）。
// 铁律：纯函数（同 local 同像素）、只用 canvas 绘制、平坦高饱和矿物色 + 细描线（金边允许渐变）。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

// ---------- 矿物色板 ----------
const INK = '#3a2410';                 // 细密画描线
const GOLD = '#c99a2e', GOLD_LT = '#f2d98a', GOLD_DK = '#8a6420';
const LAPIS = '#1c5090', LAPIS_LT = '#3f78c0';
const VERM = '#c03324', VERM_DK = '#8f2418';
const MALA = '#1f6a4a', MALA_DK = '#12452f';
const CREAM = '#f4e4bc', SAF = '#e8a13c';
const PINK = '#e58aa4', WHITE = '#f8f2e2';
// 画心内边（金边框之内）
const IX = 104, IY = 104, IW = 1000 - 208, IH = 1000 - 208;
const TERRACE_Y = 302;                 // 殿宇台明顶线 = 天空/草坪分界
const PATH_Y = 566;                    // 小径中心线
const rnd = (i) => K.hash1(i * 7.31 + 8.17);

// 第2小节：五种反应的错峰起势（都在 2.0–3.0 强拍上依次发动，3.0–4.0 同框保持）
const react = (local, onset) =>
  K.easeInOut(K.clamp((local - onset) / 0.5, 0, 1)) *
  (1 - K.easeInOut(K.clamp((local - 4.2) / 0.35, 0, 1)));

// ---------- 底与框 ----------
function goldBand(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, GOLD_DK); g.addColorStop(0.35, GOLD_LT);
  g.addColorStop(0.62, GOLD); g.addColorStop(1, GOLD_DK);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function rosette(ctx, x, y, r, petal, a = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = petal;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.30, r * 0.60, 0, 0, K.TAU); ctx.fill();
  }
  ctx.fillStyle = GOLD_LT; ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.6, r * 0.07); ctx.stroke();
  ctx.restore();
}
// 金边缠枝框：朱红外带 + 描金渐变带 + 卷草（交替半圆绕圈、确定性）+ 角花
function vineBorder(ctx) {
  // 只填环带、绝不 clearRect（画心已先画好，不能被擦掉）
  const ring = (ax0, ay0, ax1, ay1, bx0, by0, bx1, by1, paint) => {
    ctx.save(); ctx.beginPath();
    ctx.rect(ax0, ay0, ax1 - ax0, ay1 - ay0); ctx.rect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.clip('evenodd'); paint(ctx); ctx.restore();
  };
  ring(0, 0, 1000, 1000, 26, 26, 974, 974, (c) => { c.fillStyle = VERM; c.fillRect(0, 0, 1000, 1000); });
  ring(26, 26, 974, 974, 84, 84, 916, 916, (c) => goldBand(c, 0, 0, 1000, 1000));
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(27, 27, 946, 946);
  ctx.strokeRect(83, 83, 834, 834);
  // 朱红内衬线 + 画心金细线
  ctx.strokeStyle = VERM; ctx.lineWidth = 5; ctx.strokeRect(91.5, 91.5, 817, 817);
  ctx.strokeStyle = GOLD_LT; ctx.lineWidth = 2; ctx.strokeRect(97, 97, 906, 906);
  // 卷草：沿框中线走一圈，交替半圆 + 金叶 + 小白花
  const C = 55, half = 26;
  ctx.lineCap = 'round';
  const along = (i, s) => { // 第 i 段（沿边长 s 归一化到四条边）
    const e = Math.floor(i / s), k = i % s, t = (k + 0.5) / s;
    if (e === 0) return { x: 26 + t * 948, y: C, rot: 0 };
    if (e === 1) return { x: 1000 - C, y: 26 + t * 948, rot: Math.PI / 2 };
    if (e === 2) return { x: 974 - t * 948, y: 1000 - C, rot: Math.PI };
    return { x: C, y: 974 - t * 948, rot: -Math.PI / 2 };
  };
  const counts = new Array(4).fill(Math.floor(948 / (half * 2)));
  ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 2.2;
  for (let e = 0; e < 4; e++) {
    for (let k = 0; k < counts[e]; k++) {
      const i = e * counts[e] + k, p = along(i, counts[e]);
      const up = k % 2 === 0;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.arc(0, 0, half, Math.PI, up ? 2 * Math.PI : 0, !up); ctx.stroke();
      // 藤蔓端头的小叶
      ctx.fillStyle = MALA;
      ctx.save(); ctx.translate(half * (up ? 1 : -1), 0); ctx.rotate(up ? -0.6 : 0.6);
      ctx.beginPath(); ctx.ellipse(6, 0, 8, 3.4, 0, 0, K.TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore();
      if (k % 3 === 0) {
        ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(0, up ? -half * 0.55 : half * 0.55, 3.1, 0, K.TAU); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }
  // 四角大团花
  for (const [cx, cy] of [[55, 55], [945, 55], [55, 945], [945, 945]]) {
    ctx.fillStyle = GOLD_LT; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    rosette(ctx, cx, cy, 24, VERM, 0.3);
  }
}

// ---------- 画心元素 ----------
function skyBand(ctx) {
  const g = ctx.createLinearGradient(0, IY, 0, TERRACE_Y);
  g.addColorStop(0, '#123a70'); g.addColorStop(1, LAPIS);
  ctx.fillStyle = g; ctx.fillRect(IX, IY, IW, TERRACE_Y - IY);
  // 细密金点天
  ctx.save(); ctx.fillStyle = GOLD_LT; ctx.globalAlpha = 0.5;
  for (let i = 0; i < 130; i++) {
    const x = IX + rnd(i * 3.3) * IW, y = IY + rnd(i * 5.1 + 2) * (TERRACE_Y - IY - 8);
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
  // 莫卧儿卷云（金线花瓣弧）
  const cloud = (x, y, s, a = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a;
    ctx.strokeStyle = GOLD_LT; ctx.lineWidth = 2.6 / s; ctx.fillStyle = 'rgba(244,228,188,0.16)';
    ctx.beginPath(); ctx.moveTo(-60, 0);
    for (let i = 0; i < 5; i++) ctx.arc(-48 + i * 24, -8, 13, Math.PI * 0.9, -0.1);
    ctx.lineTo(62, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  cloud(210, 152, 1); cloud(760, 138, 0.8); cloud(430, 120, 0.55, 0.7);
  // 小鸟
  ctx.strokeStyle = GOLD_LT; ctx.lineWidth = 1.4;
  for (const [bx, by] of [[330, 178], [352, 168], [640, 160]]) {
    ctx.beginPath(); ctx.moveTo(bx - 5, by); ctx.quadraticCurveTo(bx, by - 4, bx + 5, by); ctx.stroke();
  }
}

// 殿宇（右上）：台明、三拱一顶、格窗后有侍从探身
function pavilion(ctx, local, zoomed) {
  const L = 392, R = 920, T = 74, B = TERRACE_Y;
  // 台明（三层台阶）
  ctx.fillStyle = CREAM; ctx.fillRect(372, B - 26, 560, 26);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(372, B - 26, 560, 26);
  ctx.fillStyle = WHITE; ctx.fillRect(388, B - 14, 528, 14);
  ctx.strokeRect(388, B - 14, 528, 14);
  // 墙体
  ctx.fillStyle = CREAM; ctx.fillRect(L + 8, T + 40, R - L - 16, B - 26 - (T + 40));
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.strokeRect(L + 8, T + 40, R - L - 16, B - 26 - (T + 40));
  // 三个开间
  const bay = (x0, x1, open) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, B - 26); ctx.lineTo(x0, T + 92);
    ctx.quadraticCurveTo((x0 + x1) / 2, T + 40, x1, T + 92); ctx.lineTo(x1, B - 26); ctx.closePath();
    ctx.fillStyle = open ? '#0e2547' : LAPIS; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.save(); ctx.clip();
    if (open) {
      // 格窗（jali）：金格
      ctx.strokeStyle = 'rgba(201,154,46,0.85)'; ctx.lineWidth = 1.1;
      for (let gx = x0 + 8; gx < x1; gx += 14) { ctx.beginPath(); ctx.moveTo(gx, T + 60); ctx.lineTo(gx, B - 30); ctx.stroke(); }
      for (let gy = T + 66; gy < B - 26; gy += 14) { ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke(); }
      // 探身的侍从（第6个围观者，从窗口后）
      const r0 = react(local, 2.5), lean = r0 * 9;
      const hx = (x0 + x1) / 2 + lean, hy = T + 118 - lean * 0.4;
      ctx.fillStyle = SAF; ctx.beginPath(); ctx.rect(x0 + 14, hy + 16, x1 - x0 - 28, B - 28 - (hy + 16)); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#d9a06b'; ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, K.TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = WHITE;                                   // 白头巾
      ctx.beginPath(); ctx.ellipse(hx, hy - 7, 11.5, 6.5, -0.2, Math.PI, K.TAU); ctx.fill(); ctx.stroke();
      if (!zoomed) {                                           // 手扶窗格
        ctx.strokeStyle = '#d9a06b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(hx - 10, hy + 20); ctx.lineTo(hx - 20, hy + 8); ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(201,154,46,0.14)'; ctx.fillRect(x0, T + 60, x1 - x0, B - T - 90); // 金帘
      ctx.strokeStyle = 'rgba(201,154,46,0.7)'; ctx.lineWidth = 1;
      for (let gx = x0 + 6; gx < x1; gx += 12) { ctx.beginPath(); ctx.moveTo(gx, T + 70); ctx.lineTo(gx, B - 30); ctx.stroke(); }
    }
    ctx.restore();
  };
  bay(428, 512, false); bay(798, 882, false);
  bay(560, 756, true);
  // 朱红立柱
  ctx.fillStyle = VERM;
  for (const cxp of [410, 538, 780, 900]) { ctx.fillRect(cxp - 7, T + 66, 14, B - 26 - (T + 66)); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(cxp - 7, T + 66, 14, B - 26 - (T + 66)); }
  // 莲瓣穹顶 + 金顶饰 + 两侧小亭阁
  const dome = (cx, baseY, w, h) => {
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, baseY);
    ctx.bezierCurveTo(cx - w * 0.42, baseY - h * 0.9, cx - w * 0.1, baseY - h, cx, baseY - h - 6);
    ctx.bezierCurveTo(cx + w * 0.1, baseY - h, cx + w * 0.42, baseY - h * 0.9, cx + w / 2, baseY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - w * 0.22, baseY); ctx.quadraticCurveTo(cx - w * 0.16, baseY - h * 0.7, cx - w * 0.05, baseY - h * 0.95); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + w * 0.22, baseY); ctx.quadraticCurveTo(cx + w * 0.16, baseY - h * 0.7, cx + w * 0.05, baseY - h * 0.95); ctx.stroke();
    ctx.fillStyle = GOLD_LT; ctx.beginPath(); ctx.arc(cx, baseY - h - 9, 3.4, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke();
  };
  dome(470, T + 44, 96, 34); dome(840, T + 44, 96, 34);
  dome(658, T + 42, 210, 66);
  // 两侧小尖塔
  ctx.fillStyle = VERM;
  for (const tx of [401, 911]) { ctx.beginPath(); ctx.moveTo(tx - 5, T + 44); ctx.lineTo(tx, T + 6); ctx.lineTo(tx + 5, T + 44); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); }
}

function lawnBand(ctx) {
  ctx.fillStyle = MALA; ctx.fillRect(IX, TERRACE_Y, IW, 1000 - IY - TERRACE_Y);
  // 细密草地花点（确定性 hash 重复）
  ctx.save();
  for (let i = 0; i < 520; i++) {
    const x = IX + rnd(i * 1.7 + 5) * IW, y = TERRACE_Y + 6 + rnd(i * 2.9 + 1) * (940 - TERRACE_Y);
    const c = rnd(i * 3.7);
    ctx.fillStyle = c < 0.55 ? MALA_DK : c < 0.8 ? '#2f7f58' : 'rgba(244,228,188,0.5)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.restore();
}
function pathBand(ctx) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 64;
  ctx.beginPath(); ctx.moveTo(IX - 10, 598); ctx.quadraticCurveTo(330, 508, 560, 568);
  ctx.quadraticCurveTo(800, 622, 904, 545); ctx.stroke();
  ctx.strokeStyle = CREAM; ctx.lineWidth = 56;
  ctx.beginPath(); ctx.moveTo(IX - 10, 598); ctx.quadraticCurveTo(330, 508, 560, 568);
  ctx.quadraticCurveTo(800, 622, 904, 545); ctx.stroke();
  ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([7, 16]);
  ctx.beginPath(); ctx.moveTo(IX - 10, 598); ctx.quadraticCurveTo(330, 508, 560, 568);
  ctx.quadraticCurveTo(800, 622, 904, 545); ctx.stroke(); ctx.restore();
}
// 远景：拱桥 + 极小的骑鹈鹕（未放大时才画——避免与大鹈鹕重复）
function farBridge(ctx, local, zoomed) {
  // 桥下的溪水（让拱有理由存在）
  ctx.fillStyle = LAPIS; ctx.fillRect(IX, 406, 168, 26);
  ctx.strokeStyle = LAPIS_LT; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = IX; x <= IX + 160; x += 8) ctx.lineTo(x, 412 + i * 7 + Math.sin(x * 0.1 + i) * 1.6);
    ctx.stroke();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.fillStyle = CREAM;
  ctx.beginPath(); ctx.moveTo(IX - 4, 400); ctx.lineTo(IX + 154, 400); ctx.lineTo(IX + 154, 412);
  ctx.lineTo(IX + 134, 412); ctx.arc(IX + 72, 412, 31, 0, Math.PI, true);
  ctx.lineTo(IX - 4, 412); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (zoomed) return;
  const u = K.clamp(local / 6, 0, 1);
  const x = 520 - u * 350, y = 396 - Math.sin(u * Math.PI) * 20;
  ctx.save(); ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(x, y, 5, 3, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 3, y - 1); ctx.quadraticCurveTo(x + 6, y - 6, x + 8, y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, y - 6); ctx.lineTo(x + 13, y - 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(58,36,16,0.8)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(x - 3, y + 3, 2.2, 0, K.TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 5, y + 3, 2.2, 0, K.TAU); ctx.stroke();
  ctx.restore();
}

function cypress(ctx, x, baseY, h) {
  const w = h * 0.24;
  ctx.fillStyle = INK; ctx.fillRect(x - 2.5, baseY - 10, 5, 12);
  ctx.fillStyle = MALA_DK;
  ctx.beginPath(); ctx.moveTo(x, baseY - h);
  ctx.bezierCurveTo(x + w, baseY - h * 0.62, x + w * 0.8, baseY - h * 0.16, x, baseY - 8);
  ctx.bezierCurveTo(x - w * 0.8, baseY - h * 0.16, x - w, baseY - h * 0.62, x, baseY - h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(47,127,88,0.9)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const yy = baseY - 10 - (h - 18) * (i / 6), ww = w * Math.sin(Math.PI * (i / 6)) * 0.9;
    ctx.beginPath(); ctx.arc(x, yy + 6, ww, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
}

function flowerBed(ctx, x, y, w, h, seed) {
  ctx.save();
  ctx.fillStyle = '#1a4430';
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
  const n = Math.round(w * h / 320);
  for (let i = 0; i < n; i++) {
    const bx = x + (rnd(seed * 13 + i * 2.1) - 0.5) * (w - 16);
    const by = y + (rnd(seed * 7 + i * 3.3) - 0.5) * (h - 12);
    ctx.strokeStyle = MALA_DK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx, by + 6); ctx.lineTo(bx, by - 4); ctx.stroke();
    const c = rnd(seed + i * 5.7);
    const fc = c < 0.4 ? WHITE : c < 0.7 ? PINK : GOLD_LT;
    ctx.fillStyle = fc;
    for (let pk = 0; pk < 5; pk++) {
      const a = (pk / 5) * K.TAU;
      ctx.beginPath(); ctx.arc(bx + Math.cos(a) * 2.4, by - 5 + Math.sin(a) * 2.4, 1.7, 0, K.TAU); ctx.fill();
    }
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(bx, by - 5, 1.2, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
}

function pool(ctx, local) {
  const cx = 505, cy = 408, rx = 158, ry = 62;
  ctx.fillStyle = GOLD;                                   // 金砌沿
  ctx.beginPath(); ctx.ellipse(cx, cy, rx + 11, ry + 9, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = LAPIS;                                  // 水面
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, K.TAU); ctx.clip();
  ctx.strokeStyle = LAPIS_LT; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const yy = cy - ry + 20 + i * 26;
    ctx.beginPath();
    for (let x = cx - rx; x <= cx + rx; x += 10) ctx.lineTo(x, yy + Math.sin(x * 0.09 + i * 2.2) * 3.2);
    ctx.stroke();
  }
  // 睡莲与莲花
  for (let i = 0; i < 7; i++) {
    const px = cx + (rnd(i * 9.1) - 0.5) * rx * 1.6, py = cy + (rnd(i * 6.7 + 3) - 0.5) * ry * 1.3;
    ctx.fillStyle = MALA_DK; ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(px, py, 9, 4.6, 0, 0, K.TAU); ctx.fill(); ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = PINK;
      for (let pk = 0; pk < 6; pk++) {
        const a = (pk / 6) * K.TAU;
        ctx.beginPath(); ctx.ellipse(px + Math.cos(a) * 4, py - 4 + Math.sin(a) * 2.4, 3.2, 1.8, a, 0, K.TAU); ctx.fill();
      }
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(px, py - 4, 1.8, 0, K.TAU); ctx.fill();
    }
  }
  // 中央大喷泉 + 四角小喷泉（阿库巴德花园水池）
  const r0 = react(local, 2.2);
  const jet = (jx, jy, dir, amp) => {
    ctx.strokeStyle = 'rgba(244,228,188,0.9)'; ctx.lineWidth = 2;
    for (const s of dir === 0 ? [1, -1] : [dir]) {
      ctx.beginPath(); ctx.moveTo(jx, jy);
      ctx.quadraticCurveTo(jx + s * 26 * amp, jy - 26 * amp, jx + s * 44 * amp, jy - 2); ctx.stroke();
    }
  };
  // 金色喷泉盆（双层碗）+ 水柱落入池中
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.ellipse(cx, cy + 8, 26, 10, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = GOLD_LT; ctx.beginPath(); ctx.ellipse(cx, cy - 8, 14, 5.4, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy - 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(250,244,228,0.95)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(cx, cy - 10);
  ctx.quadraticCurveTo(cx + 3, cy - 42 - 22 * r0, cx, cy - 56 - 30 * r0); ctx.stroke();
  ctx.strokeStyle = 'rgba(250,244,228,0.75)'; ctx.lineWidth = 1.4;
  for (const sd of [1, -1]) {
    ctx.beginPath(); ctx.moveTo(cx, cy - 50 - 26 * r0);
    ctx.quadraticCurveTo(cx + sd * 13, cy - 40 - 22 * r0, cx + sd * 17, cy - 4); ctx.stroke();
  }
  jet(cx - 118, cy - 24, 0, 0.55 + 0.45 * r0); jet(cx + 118, cy + 18, 0, 0.5 + 0.4 * r0);
  ctx.fillStyle = WHITE;
  for (let i = 0; i < 6; i++) ctx.fillRect(cx - 4 + rnd(i * 7 + 11) * 8, cy - 60 - 30 * r0 - rnd(i) * 9, 2, 2);
  ctx.restore();
}

// ---------- 宾客（细密画小人，正面/侧面混合视角）----------
// pose: 'turban' 惊掉头巾 | 'sleeve' 举袖遮面 | 'peer' 俯身细看 | 'horn' 吹号 | 'scribe' 席地记录
function turbanAt(ctx, x, y, r, s, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 11.5, 0.18, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(58,36,16,0.75)'; ctx.lineWidth = 1.1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(-14, i * 4.5); ctx.quadraticCurveTo(0, i * 4.5 - 6, 14, i * 4.5 - 1); ctx.stroke();
  }
  if (r > 0.25) {                                           // 垂落的巾尾
    ctx.strokeStyle = WHITE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 4);
    ctx.quadraticCurveTo(10 + 8 * r, 14, 6 + 14 * r, 24 * r); ctx.stroke();
  }
  if (r > 0.5) {                                            // 惊叫的汗点
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const a = -1.9 + i * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24 - 4);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32 - 4); ctx.stroke();
    }
  }
  ctx.restore();
}
function guest(ctx, x, y, s, poseName, r, col) {
  const lean = poseName === 'peer' ? 0.55 : poseName === 'scribe' ? 0.28 : 0.12;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const faceX = 8, faceY = poseName === 'scribe' ? -82 : -94;
  // 腿/脚（席地者不画）
  if (poseName !== 'scribe') {
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    const st = poseName === 'turban' ? 14 : poseName === 'peer' ? 12 : 6;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-8 - st, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(8 + st, 0); ctx.stroke();
    ctx.fillStyle = '#5a3a20';
    ctx.beginPath(); ctx.ellipse(-10 - st, 0, 4.5, 2.2, 0, 0, K.TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10 + st, 0, 4.5, 2.2, 0, 0, K.TAU); ctx.fill();
  }
  // 长袍 jama（下摆扇形 + 褶线）
  ctx.fillStyle = col;
  ctx.beginPath();
  if (poseName === 'scribe') ctx.moveTo(-16, -58);
  else ctx.moveTo(-10, -58);
  ctx.quadraticCurveTo(-30, -30, -22, -4);
  ctx.lineTo(26, -4);
  ctx.quadraticCurveTo(32, -30, 12, -58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(58,36,16,0.45)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-4, -50); ctx.quadraticCurveTo(-8, -28, -10, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -50); ctx.quadraticCurveTo(12, -28, 14, -6); ctx.stroke();
  ctx.fillStyle = GOLD;                                     // 腰带
  ctx.fillRect(-14, -60, 28, 5);
  ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.strokeRect(-14, -60, 28, 5);
  // 后臂
  ctx.strokeStyle = col; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-6, -80); ctx.quadraticCurveTo(-20, -60, -14, -44); ctx.stroke();
  // 头（侧面：白巾下露额、鼻、须）
  ctx.fillStyle = '#d9a06b';
  ctx.beginPath(); ctx.arc(faceX, faceY, 10.5, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(faceX + 9, faceY - 1); ctx.lineTo(faceX + 13, faceY + 2.4); ctx.lineTo(faceX + 9, faceY + 4); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(faceX + 4.5, faceY - 2.5, 1.3, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(faceX + 8, faceY + 6, 4.2, -0.2, 1.2); ctx.closePath(); ctx.fill();  // 胡须
  if (poseName === 'turban') { ctx.strokeStyle = WHITE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(faceX, faceY - 5, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); } // 发箍
  // 前臂（按姿态）
  ctx.strokeStyle = col; ctx.fillStyle = col;
  const skin = '#d9a06b';
  if (poseName === 'turban') {                               // 双臂高举惊呼
    for (const s2 of [-1, 1]) {
      const sh = s2 < 0 ? { x: -8, y: -80 } : { x: 12, y: -80 };
      const hx = sh.x + s2 * 16 - (s2 > 0 ? 26 : -2), hy = sh.y - 24 - 8 * r;
      ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.quadraticCurveTo(sh.x + s2 * 16, sh.y - 8, hx, hy); ctx.stroke();
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, K.TAU); ctx.fill(); ctx.fillStyle = col;
    }
    ctx.fillStyle = INK;                                     // 张开的嘴
    ctx.beginPath(); ctx.ellipse(faceX + 8, faceY + 7.5, 2.4, 3, 0, 0, K.TAU); ctx.fill();
  } else if (poseName === 'sleeve') {                        // 举袖遮面
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(10, -80); ctx.quadraticCurveTo(26, -86, 18, -102); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(17, -104, 3, 0, K.TAU); ctx.fill();
    ctx.fillStyle = col;                                     // 垂袖
    ctx.beginPath(); ctx.moveTo(8, -102); ctx.quadraticCurveTo(20, -106, 22, -96);
    ctx.quadraticCurveTo(18, -72, 4, -70); ctx.quadraticCurveTo(0, -88, 8, -102); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(5, -71); ctx.quadraticCurveTo(16, -74, 21.5, -94); ctx.stroke();
  } else if (poseName === 'peer') {                          // 俯身细看 + 指点的手
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(10, -78); ctx.quadraticCurveTo(30, -76, 44, -70); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(46, -69, 3.2, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = skin; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(48, -70); ctx.lineTo(57, -72); ctx.stroke();
  } else if (poseName === 'horn') {                          // 吹号：双臂前举
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(10, -80); ctx.quadraticCurveTo(26, -84, 34, -90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -78); ctx.quadraticCurveTo(18, -78, 28, -84); ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(35, -91, 3, 0, K.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(29, -85, 3, 0, K.TAU); ctx.fill();
  } else if (poseName === 'scribe') {                        // 前臂托本
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(8, -70); ctx.quadraticCurveTo(22, -58, 30, -52); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(31, -51, 3, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
  // —— 不随身体倾斜的附件（世界坐标）——
  if (poseName === 'turban') {                               // 头巾飞起的抛物线
    const rr0 = K.clamp(r, 0, 1);
    const px = x + s * (12 + 86 * rr0), py = y + s * (-104 - 122 * rr0);
    turbanAt(ctx, px, py, r, s * 0.92, -0.4 - 3.4 * rr0);
  } else {                                                   // 头顶的头巾（随身体倾斜）
    const hd = poseName === 'scribe' ? 82 : 94;
    const hx = x + s * (8 * Math.cos(lean) + hd * Math.sin(lean));
    const hy = y + s * (8 * Math.sin(lean) - hd * Math.cos(lean));
    turbanAt(ctx, hx, hy - 12 * s, r, s, lean + 0.15);
  }
  if (r > 0.02 && r < 0.995) {                               // 头顶金火花（同时性提示）
    const hd = poseName === 'scribe' ? 82 : 94;
    const sxp = x + s * (8 * Math.cos(lean) + hd * Math.sin(lean));
    const syp = y + s * (8 * Math.sin(lean) - hd * Math.cos(lean)) - (poseName === 'turban' ? 60 * s : 26 * s);
    ctx.save(); ctx.translate(sxp, syp); ctx.rotate(0.5);
    ctx.strokeStyle = `rgba(242,217,138,${(1 - r) * 0.95})`; ctx.lineWidth = 2.2 * s;
    const rad = (12 + r * 20) * s;
    for (let i = 0; i < 6; i++) { ctx.rotate(K.TAU / 6); ctx.beginPath(); ctx.moveTo(rad * 0.45, 0); ctx.lineTo(rad, 0); ctx.stroke(); }
    ctx.restore();
  }
  if (poseName === 'peer') {                                 // 佩刀
    ctx.save(); ctx.translate(x - 16 * s, y - 52 * s); ctx.rotate(-0.5 + lean);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8 * s, 14 * s, -4 * s, 26 * s); ctx.stroke();
    ctx.restore();
  }
  if (poseName === 'horn') {                                 // 金色长号 + 扩散声波
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(lean);
    const mx = faceX2(), my = -92;
    ctx.strokeStyle = GOLD; ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + 22, my - 4, mx + 34, my - 10); ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(mx + 30, my - 16); ctx.lineTo(mx + 44, my - 22);
    ctx.lineTo(mx + 42, my - 4); ctx.lineTo(mx + 30, my - 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
    if (r > 0.15) {
      ctx.strokeStyle = 'rgba(242,217,138,0.9)';
      for (let i = 0; i < 3; i++) {
        const rr = 8 + ((localPhase(r) + i / 3) % 1) * 26, a2 = 1 - ((localPhase(r) + i / 3) % 1);
        ctx.globalAlpha = a2 * r; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(mx + 44, my - 12, rr, -0.9, 0.9); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  if (poseName === 'scribe') {                               // 笔记本 + 书写的手
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(lean);
    ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;   // 金封底
    ctx.fillRect(20, -66, 40, 30); ctx.strokeRect(20, -66, 40, 30);
    ctx.fillStyle = WHITE; ctx.fillRect(24, -63, 32, 24); ctx.strokeRect(24, -63, 32, 24);
    ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    const nl = Math.floor(r * 6);
    for (let i = 0; i < nl; i++) {
      const ly = -59 + i * 4;
      ctx.beginPath(); ctx.moveTo(27, ly); ctx.lineTo(27 + 8 + rnd(i * 3.3) * 14, ly); ctx.stroke();
    }
    const wig = Math.sin(r * 26) * 2.5;                      // 笔尖抖动
    ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(50, -54); ctx.lineTo(38 + wig, -46 + Math.abs(wig) * 0.5); ctx.stroke();
    ctx.fillStyle = skin0(); ctx.beginPath(); ctx.arc(52, -55, 3, 0, K.TAU); ctx.fill();
    ctx.restore();
  }
}
const faceX2 = () => 18;      // 头部前缘（含倾斜近似的补偿）
const skin0 = () => '#d9a06b';
const localPhase = (r) => (r * 2.5) % 1;

// ---------- 主画面 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const zoomed = ((env && env.zoomW) || 0) > 0.3;   // env 不带时按未放大画满细节
  K.ground(ctx, 1000, 1000, { base: CREAM, mottle: '#e6d2a4', mottleA: 0.3, grain: GOLD_DK, grainA: 0.1, seed: 808 });
  skyBand(ctx);
  lawnBand(ctx);
  pathBand(ctx);
  farBridge(ctx, local, zoomed);
  pool(ctx, local);
  // 柏树与花丛（天空带与草地边缘）
  cypress(ctx, 160, TERRACE_Y + 8, 190);
  cypress(ctx, 320, TERRACE_Y + 6, 150);
  cypress(ctx, 850, 690, 120);
  flowerBed(ctx, 230, 330, 96, 34, 3);
  flowerBed(ctx, 760, 336, 110, 36, 5);
  flowerBed(ctx, 500, 318, 80, 28, 7);
  flowerBed(ctx, 140, 690, 120, 40, 9);
  flowerBed(ctx, 640, 680, 120, 40, 11);
  flowerBed(ctx, 868, 424, 76, 26, 13);
  flowerBed(ctx, 150, 460, 80, 30, 15);
  flowerBed(ctx, 420, 775, 120, 40, 17);
  flowerBed(ctx, 700, 806, 110, 38, 19);
  // 下部小鸟（确定性小剪影）
  ctx.save(); ctx.fillStyle = '#0e2c1e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
  for (const [bx, by] of [[560, 742], [300, 812]]) {
    ctx.beginPath(); ctx.ellipse(bx, by, 6, 4, 0, 0, K.TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx + 6, by - 5, 2.4, 0, K.TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 8, by - 5); ctx.lineTo(bx + 12, by - 4.4); ctx.stroke();
  }
  ctx.restore();
  pavilion(ctx, local, zoomed);

  // —— 五位宾客：同一时刻五种反应（第2小节）——
  // 阴影（细密画的小椭圆影）
  ctx.save(); ctx.fillStyle = 'rgba(20,30,20,0.3)';
  for (const [gx, gy, gs] of [[185, 352, 1.15], [790, 352, 1.1], [330, 452, 1.3], [755, 520, 1.35], [170, 540, 1.0]]) {
    ctx.beginPath(); ctx.ellipse(gx, gy + 2, 26 * gs, 5 * gs, 0, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
  guest(ctx, 185, 352, 1.15, 'sleeve', react(local, 2.0), LAPIS);      // 举袖遮面
  guest(ctx, 790, 352, 1.1, 'horn', react(local, 2.5), VERM);          // 吹号
  guest(ctx, 330, 452, 1.3, 'turban', react(local, 2.0), SAF);         // 惊掉头巾
  guest(ctx, 755, 520, 1.35, 'peer', react(local, 3.0), MALA_DK);      // 俯身细看
  // 地毯（书记座下）
  ctx.save(); ctx.fillStyle = VERM_DK;
  ctx.beginPath(); ctx.ellipse(170, 543, 46, 12, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = GOLD; for (let i = 0; i < 8; i++) ctx.fillRect(132 + i * 10, 541, 3, 3);
  ctx.restore();
  guest(ctx, 170, 540, 1.0, 'scribe', react(local, 3.5), '#9c2f4f');   // 席地记录（在地毯之上）

  // 画心金细线 + 框（框最后压边）
  vineBorder(ctx);
  K.paperGrain(ctx, 1000, 1000, 0.04, 88, true, 1500);
  K.paperGrain(ctx, 1000, 1000, 0.03, 12, false, 900);
  K.vignette(ctx, 1000, 1000, 0.14, 'rgba(40,22,8,');
}

// ---------- 路上鹈鹕：细密画笔法（白石、朱轮、金辐、孔雀蓝翎）----------
export function rig(ctx, t, p) {
  const st = p;                        // st = pose(t)，由主调度给好，只改笔法不改点位
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 影
  ctx.fillStyle = 'rgba(15,20,15,0.35)';
  ctx.beginPath(); ctx.ellipse(500, 702, 150, 13, 0, 0, K.TAU); ctx.fill();
  // 轮：朱红环 + 金辐
  for (const w of [st.wheelRear, st.wheelFront]) {
    ctx.strokeStyle = VERM; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, K.TAU); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r + 4, 0, K.TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 4.4, 0, K.TAU); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
    for (let i = 0; i < 6; i++) {
      const a = w.a + (i / 6) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x - Math.cos(a) * (w.r - 5), w.y - Math.sin(a) * (w.r - 5));
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 5), w.y + Math.sin(a) * (w.r - 5)); ctx.stroke();
    }
    ctx.fillStyle = GOLD_LT; ctx.beginPath(); ctx.arc(w.x, w.y, 6, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // 车架：细金线
  ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 4.5;
  for (const [a, b] of st.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
  for (const [a, b] of st.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.strokeStyle = GOLD_DK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(st.pedalL.x, st.pedalL.y); ctx.lineTo(st.crank.x, st.crank.y); ctx.lineTo(st.pedalR.x, st.pedalR.y); ctx.stroke();
  ctx.fillStyle = VERM;
  for (const pd of [st.pedalL, st.pedalR]) ctx.fillRect(pd.x - 6, pd.y - 2, 12, 5);
  // 腿
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  for (const [ped, knee] of [[st.pedalR, st.kneeR], [st.pedalL, st.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(st.hip.x, st.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  // 白石之身 + 金描线 + 翎纹
  const bx = st.hip.x + 8, by = st.hip.y - 34;
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(bx, by, 74, 46, -0.12, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.strokeStyle = 'rgba(58,36,16,0.55)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(bx - 18 + i * 22, by + 8, 20, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }
  // 金尾羽
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(st.tail.x, st.tail.y); ctx.quadraticCurveTo(st.tail.x - 26, st.tail.y - 16, st.tail.x - 40, st.tail.y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(st.tail.x, st.tail.y + 6); ctx.quadraticCurveTo(st.tail.x - 28, st.tail.y + 4, st.tail.x - 42, st.tail.y + 12); ctx.stroke();
  // 颈与头
  ctx.strokeStyle = WHITE; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(bx + 30, by - 26);
  ctx.quadraticCurveTo(st.neck.x - 14, st.neck.y + 22, st.head.x - 8, st.head.y + 4); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx + 22, by - 34);
  ctx.quadraticCurveTo(st.neck.x - 22, st.neck.y + 12, st.head.x - 12, st.head.y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + 38, by - 14);
  ctx.quadraticCurveTo(st.neck.x - 4, st.neck.y + 30, st.head.x - 2, st.head.y + 10); ctx.stroke();
  ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(st.head.x, st.head.y, 14, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // 冠羽
  ctx.strokeStyle = LAPIS; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(st.head.x - 2, st.head.y - 13); ctx.quadraticCurveTo(st.head.x - 10, st.head.y - 24, st.head.x - 4, st.head.y - 28); ctx.stroke();
  // 大嘴与喉囊（朱 + 橙）
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.fillStyle = SAF;
  ctx.beginPath(); ctx.moveTo(st.head.x + 8, st.head.y - 6);
  ctx.lineTo(st.bill.x, st.bill.y);
  ctx.quadraticCurveTo(st.throat.x + 18, st.throat.y + 18, st.head.x + 2, st.head.y + 14);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = VERM; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(st.head.x + 8, st.head.y - 6); ctx.lineTo(st.bill.x, st.bill.y); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(st.head.x + 3, st.head.y - 3, 2.4, 0, K.TAU); ctx.fill();
  // 翅手扶把（孔雀蓝翎）
  ctx.strokeStyle = LAPIS; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(bx + 18, by - 8);
  ctx.quadraticCurveTo(st.wingTip.x - 26, st.wingTip.y + 14, st.bars.x, st.bars.y); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(bx + 14, by - 14);
  ctx.quadraticCurveTo(st.wingTip.x - 28, st.wingTip.y + 6, st.bars.x - 4, st.bars.y - 4); ctx.stroke();
  ctx.restore();
}
// 特写：第2小节缓推向花园中央（五种反应同框），退场前完全拉回
export function zoom(local) {
  const w = K.window01(local, 1.5, 5.6, 0.5, 0.4);
  return { z: 1 + 0.38 * K.easeInOut(w), fx: 500, fy: 435, w: w * 0.9 };
}

// brush 笔触层：极淡的天青晕染（失败不拖垮主画面）
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(3);
  brush.wash('rgba(28,80,144,0.10)');
  brush.circle(0, -330, 640);
  brush.noWash();
}

export const title = null;
