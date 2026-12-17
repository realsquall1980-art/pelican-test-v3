// 04 唐代白描（约750，吴带当风）
// 纯墨线白描、全格不施一色：宣纸底 + 云气 + 宝相花边饰淡描 + 芦苇 + 两位合掌供养人。
// 前景鹈鹕（rig 钩子）= 衣体式白描骑行，身上绕一条极长飘带，当风翻卷成数个回旋。
// 梗：第2小节末端（local≈3.6–4.0）飘带尾梢恰好缠住旁边一朵祥云 → 鹈鹕被拽得前倾
//     （rig 整体偏移，峰值落在强拍 4.0），4.5 那一拍挣脱继续骑。
// 飘带/云/浪全部由 (u, local) 的确定性函数生成（noise2/hash1），无累积状态、无 Math.random。
import * as K from '../kit/index.js';
import { SCENES_START, SCENE_DUR } from '../beat/timeline.js';

const INKC = '#33291b';        // 唯一墨色（白描：只有墨与纸）
const IDX = 3;                 // 本模块固定渲染为第 4 版块（index 3）

// ---------- 采样小工具：一律返回 {x,y} 点列，交给 K.inkStroke 画 ----------
const P = (x, y) => ({ x, y });
function q2(a, c, b, n = 14) { // 二次贝塞尔采样
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(P(u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      u * u * a.y + 2 * u * t * c.y + t * t * b.y));
  }
  return out;
}
function circ(cx, cy, r, n = 28, a0 = 0, a1 = K.TAU) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = K.lerp(a0, a1, i / n);
    out.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return out;
}
function smooth(pts, per = 6) { // Catmull-Rom 平滑穿过控制点（含端点）
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 1; j <= per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push(P(0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)));
    }
  }
  return out;
}
function stroke(ctx, pts, w, opt = {}) {
  K.inkStroke(ctx, pts, { w, color: INKC, vary: 0.3, ...opt });
}

// 唐式祥云：底部飘线 + 三重弧顶 + 内卷螺尾（纯勾线）
function cloud(ctx, x, y, s, seed, alpha = 1, lw = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const base = [P(-78, 8), P(-56, -12), P(-24, 2), P(2, -14), P(30, 0), P(52, -8)];
  stroke(ctx, smooth(base), 2.2 * lw, { alpha, taper: false });
  for (const [bx, br] of [[-44, 22], [-4, 30], [38, 18]]) {
    stroke(ctx, circ(bx, -br * 0.35, br, 16, Math.PI * 1.02, Math.PI * 2.1), 2.1 * lw, { alpha });
  }
  const spiral = [];
  for (let i = 0; i <= 26; i++) {
    const a = i / 26 * Math.PI * 2.1;
    const r = 15 - i * 0.42;
    spiral.push(P(66 + Math.cos(a) * r, -6 + Math.sin(a) * r));
  }
  stroke(ctx, spiral, 2.0 * lw, { alpha });
  stroke(ctx, smooth([P(-78, 8), P(-60, 14), P(-30, 10), P(4, 12), P(34, 8)]), 1.6 * lw, { alpha: alpha * 0.8 });
  ctx.restore();
}

// 宝相花团（边饰淡描：一个圆轮 + 八瓣）
function rounder(ctx, x, y, r, alpha) {
  stroke(ctx, circ(x, y, r, 30), 1.8, { alpha, taper: false });
  stroke(ctx, circ(x, y, r * 0.34, 16), 1.5, { alpha, taper: false });
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * K.TAU;
    const c1 = P(x + Math.cos(a - 0.35) * r * 0.55, y + Math.sin(a - 0.35) * r * 0.55);
    const tip = P(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
    const c2 = P(x + Math.cos(a + 0.35) * r * 0.55, y + Math.sin(a + 0.35) * r * 0.55);
    stroke(ctx, q2(c1, tip, c2, 10), 1.4, { alpha, taper: false });
  }
}

// 合掌供养人（白描小人物，朝右上方仰望）
function donor(ctx, x, y, s, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const flap = Math.sin(seed * 9 + K.noise2(seed, 3) * 5) * 4;
  stroke(ctx, circ(0, -150, 15), 2.2);                       // 头
  stroke(ctx, smooth([P(-2, -134), P(0, -100), P(4, -70), P(2, -34)]), 2.2);  // 背脊线
  stroke(ctx, smooth([P(-2, -134), P(6, -110), P(14, -88)]), 2.0);            // 脸→颌
  stroke(ctx, smooth([P(14, -88), P(24, -92), P(34, -98)]), 2.0);             // 合掌双臂
  stroke(ctx, circ(38, -102, 5, 10), 1.6);                                    // 掌尖
  stroke(ctx, smooth([P(-2, -100), P(-16, -70), P(-22, -30), P(-20, 0)]), 2.2); // 后襟
  stroke(ctx, smooth([P(14, -88), P(12, -50), P(16, 0)]), 1.8);               // 前摆
  stroke(ctx, smooth([P(-20, 0), P(-2, 6), P(18, 2), P(30, 0)]), 2.0);        // 裙裾
  stroke(ctx, q2(P(-8, -80), P(-26, -58 - flap), P(-16, -30 - flap), 10), 1.6, { alpha: 0.85 }); // 当风绶带
  for (const [ax, ay] of [[-2, -122], [2, -118]]) stroke(ctx, [P(ax, ay), P(ax - 5, ay + 2)], 1.2); // 眉目两笔
  ctx.restore();
}

// 芦苇一丛（茎 + 柳叶，风朝右）
function reeds(ctx, x, y, s, seed, local) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 7; i++) {
    const h = K.hash1(seed * 13 + i * 7);
    const top = -120 - h * 120;
    const lean = 26 + h * 34 + Math.sin(local * 1.6 + seed * 2 + i) * 9; // 当风右倾
    const base = [P((i - 3) * 6, 0), P((i - 3) * 8 + lean * 0.3, top * 0.5), P((i - 3) * 8 + lean, top)];
    stroke(ctx, smooth(base), 1.8, { alpha: 0.9 });
    const L = 34 + h * 26;
    const la = -0.5 - h * 0.7 + Math.sin(local * 1.6 + i) * 0.12;
    stroke(ctx, q2(base[1], P(base[1].x + Math.cos(la) * L * 0.6, base[1].y + Math.sin(la) * L * 0.75),
      P(base[1].x + Math.cos(la) * L, base[1].y + Math.sin(la) * L), 10), 1.5);
    if (i % 3 === 0) stroke(ctx, circ(base[2].x + 3, base[2].y - 10, 6, 12), 1.4); // 芦蓬
  }
  ctx.restore();
}

// ---------- 面板内容：1000×1000，地面 y=700 ----------
export function draw(ctx, local, global, meta, env = {}) {
  K.ground(ctx, 1000, 1000, { base: '#efe6d0', mottle: '#dfd2b2', mottleA: 0.4, grain: '#7a6c4e', grainA: 0.05, seed: 21 });
  K.paperGrain(ctx, 1000, 1000, 0.05, 4, true, 1800);

  // 顶部宝相花边饰带（淡描）
  for (let i = 0; i < 7; i++) rounder(ctx, 90 + i * 138, 62, 30, 0.34);

  // 云气：左上大朵 + 右上小朵（定稿后飘带另有可缠之云在前景）
  cloud(ctx, 208, 208, 1.12, 2, 0.92);
  cloud(ctx, 742, 236, 0.72, 5, 0.8);
  cloud(ctx, 505, 132, 0.52, 9, 0.55);

  // 远岸坡线（右端淡淡几笔）
  stroke(ctx, smooth([P(760, 668), P(838, 640), P(918, 652), P(988, 634)]), 1.6, { alpha: 0.5 });

  // 地面线 + 草坡短笔
  const gpts = [];
  for (let i = 0; i <= 22; i++) gpts.push(P(i * 1000 / 22, 700 + (K.noise2(i * 0.6, 4.2) - 0.5) * 5));
  stroke(ctx, gpts, 2.6, { alpha: 0.95, taper: false });
  for (let i = 0; i < 24; i++) {
    const x = 30 + K.hash1(i * 7 + 3) * 940, g = 10 + K.hash1(i + 40) * 12;
    stroke(ctx, q2(P(x, 700), P(x + 3, 700 - g * 0.6), P(x + 7, 700 - g), 6), 1.2, { alpha: 0.55 });
  }

  // 两位供养人（左下，仰望骑行方向）
  donor(ctx, 218, 686, 1.0, 3);
  donor(ctx, 322, 690, 0.82, 8);

  // 芦苇（右下 + 左缘一丛）
  reeds(ctx, 830, 692, 1.0, 6, local);
  reeds(ctx, 962, 696, 0.72, 12, local);
  reeds(ctx, 56, 690, 0.62, 17, local);

  K.vignette(ctx, 1000, 1000, 0.16, 'rgba(60,45,25,');
}

// ---------- 前景白描鹈鹕（吴带当风）+ 当风飘带 + 缠云梗 ----------
// rig 的坐标 = pose 空间（地面 y=700，鹈鹕朝右）。主调度把它叠在路面上，
// 鹈鹕上半身会压到面板纸底、下半身在暗路面上 → 每条线先走一遍纸色光晕、再走墨线，
// 两种底色都能读到手绘墨线（仍是无彩色的白描）。
const HALO = 'rgba(240,232,214,0.92)';

function line(ctx, pts, w, opt = {}) {
  K.inkStroke(ctx, pts, { w: w * 2.0, color: HALO, vary: 0, taper: opt.taper !== false, alpha: (opt.alpha ?? 1) * 0.95 });
  stroke(ctx, pts, w, opt);
}

export function rig(ctx, t, p) {
  const local = t - (SCENES_START + IDX * SCENE_DUR);
  // 梗：飘带尾梢在 3.6 前后缠上身后那朵祥云 → 刹车感 → 鹈鹕前倾（峰值精确落 4.0 强拍），
  //     4.5 那一拍挣脱、继续骑。
  const appear = K.window01(local, 2.2, 4.85, 0.25, 0.12);
  const grab = K.window01(local, 3.55, 4.5, 0.42, 0.42);
  const lean = 46 * grab;
  const dip = 10 * grab;
  const wob = grab * Math.sin((local - 4.0) * 24) * 2.5;

  const CX = 205 + wob, CY = 248;   // 被缠的祥云（带路正上方，飘带尾梢直接卷上）
  const wind = Math.sin(local * 1.6);

  // —— 飘带：一条确定性长曲线（root 系在身上，尾梢缠进云）——
  function spine() {
    const pts = [];
    const n = 150;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const att = 1 - K.clamp((u - 0.05) / 0.5, 0, 1);   // 前倾只作用到带根一段
      let x = K.lerp(468, CX + 44, u) + 30 * Math.sin(u * 4.4 + 0.3 + local * 2.0) * Math.pow(u, 0.7) + lean * att;
      let y = K.lerp(500, CY + 18, u) - 84 * Math.sin(u * Math.PI)
        + 78 * Math.sin(u * 3.1 + 0.9 + local * 1.6) * Math.pow(u, 0.6)
        + (K.noise2(u * 3.6, local * 0.6) - 0.5) * 46 * u - dip * att;
      const th = u * 8.4 - 0.8 + local * 1.5;             // 沿带翻卷的回旋
      const R = 40 * Math.max(0, u - 0.15);
      x += Math.cos(th) * R; y += Math.sin(th) * R * 0.62;
      if (appear > 0.01) {                                 // 尾梢卷向云（参数化，非轨迹）
        const tail = K.clamp((u - 0.6) / 0.4, 0, 1);
        const ang = K.TAU * 0.5 + tail * K.TAU * 1.12;
        const rr = 70 - 14 * tail;
        x = K.lerp(x, CX + Math.cos(ang) * rr, K.easeInOut(tail) * appear);
        y = K.lerp(y, CY + Math.sin(ang) * rr * 0.74, K.easeInOut(tail) * appear);
      }
      pts.push(P(x, y));
    }
    return pts;
  }
  function band(sp) {
    const up = [], dn = [];
    for (let i = 0; i < sp.length; i++) {
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const w = K.lerp(11, 4, Math.pow(i / (sp.length - 1), 0.75)) * 0.5;
      up.push(P(sp[i].x - dy / len * w, sp[i].y + dx / len * w));
      dn.push(P(sp[i].x + dy / len * w, sp[i].y - dx / len * w));
    }
    return [up, dn];
  }

  ctx.save();
  // 1) 祥云 + 飘带远层（含缠绕段）——云在带后
  if (appear > 0.01) cloud(ctx, CX, CY, 1.25, 31, 0.95 * appear, 4.5);
  const sp = spine();
  const [eUp, eDn] = band(sp);
  const wrapFrom = Math.floor(sp.length * 0.6);
  const seg = (arr, a, b, al, w) => { if (b - a > 2) line(ctx, arr.slice(a, b + 1), w, { alpha: al }); };
  seg(eUp, wrapFrom, sp.length - 1, appear * 0.95, 1.6);
  seg(eDn, wrapFrom, sp.length - 1, appear * 0.95, 1.6);
  if (appear > 0.01) stroke(ctx, circ(CX - 30, CY + 18, 26, 14, Math.PI * 1.05, Math.PI * 2.0), 3.0, { alpha: 0.85 * appear });

  // 2) 鹈鹕本体（白描衣体式；被拽时前倾 + 重心下沉）
  ctx.save();
  ctx.translate(lean, dip);
  ctx.translate(p.hip.x, p.hip.y); ctx.rotate(0.13 * grab); ctx.translate(-p.hip.x, -p.hip.y);

  const wheel = (w) => {
    line(ctx, circ(w.x, w.y, w.r, 44), 4.2, { taper: false });
    line(ctx, circ(w.x, w.y, w.r - 9, 40), 2.0, { alpha: 0.8, taper: false });
    line(ctx, circ(w.x, w.y, 5, 12), 2.6, { taper: false });
    for (let k = 0; k < 8; k++) {
      const a = w.a + k / 8 * K.TAU;
      line(ctx, [P(w.x + Math.cos(a) * 6, w.y + Math.sin(a) * 6),
        P(w.x + Math.cos(a) * (w.r - 8), w.y + Math.sin(a) * (w.r - 8))], 1.8, { alpha: 0.85, taper: false });
    }
  };
  wheel(p.wheelRear); wheel(p.wheelFront);
  for (const [a, b] of p.frame) line(ctx, [P(a.x, a.y), P(b.x, b.y)], 3.0, { taper: false });
  line(ctx, [P(p.pedalL.x, p.pedalL.y), P(p.crank.x, p.crank.y), P(p.pedalR.x, p.pedalR.y)], 1.7, { taper: false });
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    line(ctx, smooth([P(p.hip.x, p.hip.y), P(knee.x, knee.y), P(ped.x, ped.y - 4)]), 2.1);
    line(ctx, circ(ped.x, ped.y + 3, 7, 10, Math.PI, K.TAU), 1.5, { taper: false });
  }

  // 衣体式身体（前襟、后裾、肩线、三条衣纹；全程无填色）
  const bcx = p.hip.x + 8, bcy = p.hip.y - 34;
  line(ctx, smooth([P(bcx + 54, bcy - 40), P(bcx + 72, bcy - 2), P(bcx + 42, bcy + 34), P(bcx - 18, bcy + 42)]), 2.5);
  line(ctx, smooth([P(bcx - 52, bcy - 40), P(bcx - 74, bcy + 4), P(bcx - 44, bcy + 38), P(bcx - 18, bcy + 42)]), 2.5);
  line(ctx, smooth([P(bcx - 46, bcy - 36), P(bcx - 4, bcy - 54), P(bcx + 52, bcy - 34)]), 2.3);
  for (const [a, c, b] of [
    [P(bcx - 40, bcy - 6), P(bcx - 18, bcy + 18), P(bcx - 30, bcy + 36)],
    [P(bcx - 6, bcy + 2), P(bcx + 10, bcy + 22), P(bcx - 2, bcy + 40)],
    [P(bcx + 30, bcy - 8), P(bcx + 46, bcy + 14), P(bcx + 32, bcy + 32)]]) {
    line(ctx, q2(a, c, b, 10), 1.4, { alpha: 0.85 });
  }
  // 尾裾当风（向后飘的三笔）
  for (let k = 0; k < 3; k++) {
    const fy = bcy - 28 + k * 15;
    const fl = 44 + k * 14 + wind * 9;
    line(ctx, q2(P(bcx - 54, fy), P(bcx - 54 - fl * 0.62, fy - 8 - k * 4), P(bcx - 54 - fl, fy + 5), 10), 1.7);
  }

  // 长颈、头、大嘴喉囊（白描：连眼睛也只是一圈细线）
  line(ctx, smooth([P(bcx + 34, bcy - 46), P(p.neck.x - 12, p.neck.y + 26), P(p.head.x - 8, p.head.y + 6)]), 2.2);
  line(ctx, smooth([P(bcx + 46, bcy - 40), P(p.neck.x + 14, p.neck.y + 18), P(p.head.x - 2, p.head.y + 12)]), 2.2);
  line(ctx, circ(p.head.x, p.head.y, 15, 24), 2.1, { taper: false });
  line(ctx, smooth([P(p.head.x + 8, p.head.y - 7), P(p.bill.x + 12, p.bill.y - 3), P(p.bill.x + 22, p.bill.y + 6)]), 2.1);
  line(ctx, smooth([P(p.bill.x + 22, p.bill.y + 6), P(p.throat.x + 14, p.throat.y + 20), P(p.head.x - 1, p.head.y + 14)]), 1.9);
  line(ctx, circ(p.head.x + 3, p.head.y - 3, 3.4, 12), 2.0, { taper: false });
  line(ctx, q2(P(p.head.x - 7, p.head.y - 13), P(p.head.x + 3, p.head.y - 25), P(p.head.x + 14, p.head.y - 21), 8), 1.6);
  // 翅膀手 → 车把（宽袖当风）
  line(ctx, q2(P(bcx + 22, bcy - 16), P(p.bars.x - 34, p.bars.y - 28), P(p.bars.x, p.bars.y), 12), 2.2);
  line(ctx, q2(P(bcx + 26, bcy - 2), P(p.bars.x - 24, p.bars.y + 4), P(p.bars.x - 2, p.bars.y + 9), 12), 3.2, { alpha: 0.9 });
  line(ctx, q2(P(bcx + 40, bcy - 22), P(bcx + 34, bcy - 4), P(bcx + 20, bcy + 2), 8), 2.2, { alpha: 0.8 }); // 袖口垂纹
  ctx.restore();

  // 3) 飘带近层：带根→回旋段压在鹈鹕之上；缠云段只把「近侧」补回（绕云一周的错觉）
  seg(eUp, 0, wrapFrom, 1, 3.0); seg(eDn, 0, wrapFrom, 1, 3.0);
  // 近层盖过后重描身体轮廓 → 飘带读作“绕在身上”，轮廓不被切断
  ctx.save();
  ctx.translate(lean, dip);
  ctx.translate(p.hip.x, p.hip.y); ctx.rotate(0.13 * grab); ctx.translate(-p.hip.x, -p.hip.y);
  line(ctx, smooth([P(bcx + 54, bcy - 40), P(bcx + 72, bcy - 2), P(bcx + 42, bcy + 34), P(bcx - 18, bcy + 42)]), 4.4);
  line(ctx, smooth([P(bcx - 52, bcy - 40), P(bcx - 74, bcy + 4), P(bcx - 44, bcy + 38), P(bcx - 18, bcy + 42)]), 4.4);
  line(ctx, smooth([P(bcx - 46, bcy - 36), P(bcx - 4, bcy - 54), P(bcx + 52, bcy - 34)]), 4.2);
  line(ctx, smooth([P(bcx + 34, bcy - 46), P(p.neck.x - 12, p.neck.y + 26), P(p.head.x - 8, p.head.y + 6)]), 4.2);
  line(ctx, smooth([P(bcx + 46, bcy - 40), P(p.neck.x + 14, p.neck.y + 18), P(p.head.x - 2, p.head.y + 12)]), 4.2);
  ctx.restore();
  if (appear > 0.01) {
    const near = [];
    for (let i = wrapFrom; i < sp.length; i++) {
      const ang = K.TAU * 0.5 + ((i - wrapFrom) / (sp.length - 1 - wrapFrom)) * K.TAU * 1.12;
      if (Math.sin(ang) > 0.15) near.push(i);
    }
    const runs = [];
    near.forEach((i, j) => {
      if (j === 0 || i !== near[j - 1] + 1) runs.push([i, i]);
      else runs[runs.length - 1][1] = i;
    });
    runs.forEach(([a, b]) => { seg(eUp, a, b, appear, 3.0); seg(eDn, a, b, appear, 3.0); });
  }
  // 带根结（系在腰后的绦带）
  line(ctx, q2(P(474 + lean, 498 - dip), P(450 + lean * 0.8, 488 - dip), P(434 + lean * 0.6, 506 - dip * 0.6), 8), 3.4);
  ctx.restore();
}

// 本版块路面淡成绢色，墨线在前景也读得清（主调度读 mod.roadTint）
export const roadTint = '#8c7c5e';

export const title = null;
