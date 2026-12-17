// 02 埃及壁画（约前1300，底比斯墓室壁画）
// 石灰墙 + 打格底稿（画师辅助线，隐约可见）+ 剥落斑块；矿物色平涂，绝不用渐变。
// 平面正身律：人头侧视、肩正面、腿侧视；人物成排，脚踩 Registers 横线。
// 梗（第2小节 local 2.4–3.6，强拍落在 2.4/2.9/3.4）：鹈鹕定格摆壁画标准姿势，
// 象形文字椭框（cartouche）内写「鹈鹕测试」，围观者同时立正，墙面轻微提亮=画师上色完成。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';
import { SCENES_START, segment } from '../beat/timeline.js';

// 矿物颜料（平涂）
const C = {
  lime: '#dcc79c', limeHi: '#eadcb8', limeLo: '#bfa470',
  red: '#a53a24', redDark: '#7c2816',
  blue: '#2f6d94', teal: '#2e7d6b',
  ink: '#241c12', kilt: '#efe6cf',
  grid: 'rgba(122,84,38,0.13)', gridDark: 'rgba(90,60,26,0.20)',
};
const FREEZE_A = 2.4, FREEZE_B = 3.6;   // 定格窗口（强拍 2.4 起）

function rnd(i) { return K.hash1(i * 5.17 + 41.3); }

// 本模块视角的 local 秒（0..6）。review 时 global 可能落在别处 → clamp，保证纯函数。
function localOf(g) {
  const seg = segment(g);
  if (seg.kind === 'scene' && seg.index === 1) return seg.local;
  return K.clamp(g - (SCENES_START + 6), 0, 6);
}
// 定格强度：2.4 强拍上锁，3.6 解除
const freezeAmp = (l) => K.window01(l, FREEZE_A - 0.08, FREEZE_B + 0.08, 0.06, 0.06);
// 围观者立正强度（先于鹈鹕半拍进入，视线引导）
const onlookAmp = (l) => K.window01(l, FREEZE_A - 0.25, FREEZE_B + 0.05, 0.10, 0.05);

// ---------- 墙面 ----------
function wall(ctx) {
  K.ground(ctx, 1000, 1000, {
    base: C.lime, mottle: C.limeHi, mottleA: 0.5, grain: C.limeLo, grainA: 0.14, seed: 17,
  });
  // 剥落斑块（露出浅色灰泥底，画在网格之前=格子爬过补块）
  ctx.save(); ctx.fillStyle = 'rgba(236,224,196,0.45)';
  for (let i = 0; i < 14; i++) {
    const x = rnd(i * 11 + 3) * 1000, y = rnd(i * 19 + 7) * 1000, r = 10 + rnd(i + 60) * 26;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.5 + rnd(i) * 0.4), rnd(i * 3) * Math.PI, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
  ctx.save(); ctx.fillStyle = 'rgba(120,88,44,0.22)';
  for (let i = 0; i < 24; i++) {
    const x = rnd(i * 29 + 13) * 1000, y = rnd(i * 37 + 11) * 1000;
    ctx.fillRect(x, y, 1.6 + rnd(i) * 2, 1.6 + rnd(i + 2) * 2);
  }
  ctx.restore();
}
// 打格底稿：画师辅助线，隐约可见不挣眼
function grid(ctx) {
  ctx.save(); ctx.fillStyle = C.grid;
  for (let gy = 315; gy <= 702; gy += 45) ctx.fillRect(0, gy, 1000, 1.2);
  for (let gx = 22; gx < 1000; gx += 45) ctx.fillRect(gx, 315, 1.2, 390);
  ctx.globalAlpha = 1.4; ctx.fillStyle = C.gridDark;
  ctx.fillRect(0, 558, 1000, 1.3); ctx.fillRect(0, 699, 1000, 1.3);   // 两条站位横线略实
  ctx.restore();
}
// 顶边莲花-羽毛饰带（面板上缘，主画面外/缩略图里可见）
function frieze(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(36,28,18,0.30)'; ctx.fillRect(0, 118, 1000, 3);
  for (let i = 0; i < 14; i++) {
    const x = 36 + i * 72;
    ctx.fillStyle = i % 2 ? C.teal : C.red; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(x, 196, 36, Math.PI, K.TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.limeHi; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(x, 196, 20, Math.PI, K.TAU); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 0.5; ctx.fillStyle = C.ink; ctx.fillRect(0, 200, 1000, 4);
  ctx.restore();
}

// ---------- 象形符号（一律虚构笔画，公有领域形制） ----------
function glyphAnkh(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, -22, 10, 14, 0, 0, K.TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(14, 2); ctx.stroke();
  ctx.restore();
}
function glyphBird(ctx, x, y, s, color) {   // 拟鹮：曲颈长喙鸟
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, 22); ctx.quadraticCurveTo(-2, 6, -6, -14);          // 身到尾、上颈
  ctx.quadraticCurveTo(-6, -24, 4, -24); ctx.lineTo(24, -18);          // 头+长喙
  ctx.lineTo(4, -14); ctx.quadraticCurveTo(2, -4, 8, 8);
  ctx.quadraticCurveTo(10, 18, 4, 22); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, 22); ctx.lineTo(-14, 30); ctx.moveTo(2, 22); ctx.lineTo(6, 30); ctx.stroke();
  ctx.restore();
}
function glyphEye(ctx, x, y, s, color) {    // 荷鲁斯眼（简化虚构）
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(0, -16, 20, 0);
  ctx.quadraticCurveTo(0, 12, -20, 0); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -1, 4.5, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, 10); ctx.lineTo(-6, 22); ctx.moveTo(8, 8); ctx.quadraticCurveTo(18, 14, 24, 10); ctx.stroke();
  ctx.restore();
}
function glyphWater(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const px = -22 + i * 8.8, py = k * 12 + (i % 2 ? -5 : 0);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function glyphRow(ctx, cx, cy, gap, items) {
  items.forEach((fn, i) => fn(ctx, cx + (i - (items.length - 1) / 2) * gap, cy, 1, C.ink));
}

// 象形文字椭框 cartouche：a=出现强度（定格时亮起）
function cartouche(ctx, cx, cy, a) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(240,231,206,0.96)';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(cx, cy, 150, 80, 0, 0, K.TAU); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(cx, cy, 138, 68, 0, 0, K.TAU); ctx.stroke();
  ctx.fillRect(cx - 60, cy + 84, 120, 10); ctx.strokeRect(cx - 60, cy + 84, 120, 10);  // 收口横杠
  glyphRow(ctx, cx, cy - 28, 58, [glyphAnkh, glyphBird, glyphWater, glyphEye]);
  K.text(ctx, '鹈鹕测试', cx, cy + 42, { size: 34, fam: K.F.serif, weight: 700, color: C.ink, align: 'center' });
  ctx.restore();
}
// 侧边铭牌竖栏（虚构符号竖排，墓室标配）
function inscription(ctx, x, top, a) {
  const h = 216;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(238,229,203,0.9)';
  ctx.fillRect(x, top, 64, h);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.strokeRect(x, top, 64, h);
  const gl = [glyphAnkh, glyphBird, glyphEye, glyphWater];
  gl.forEach((fn, i) => fn(ctx, x + 32, top + 34 + i * 50, 0.9, C.redDark));
  ctx.restore();
}

// ---------- 埃及人物（正身律：头侧、肩正、腿侧；粗黑轮廓+矿物平涂） ----------
function egyptFigure(ctx, x, yFoot, s, face, skin, kilt, seed, frz) {
  ctx.save(); ctx.translate(x, yFoot); ctx.scale(face * s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  const sway = frz > 0.5 ? 0 : Math.sin(seed * 12.9) * 0.10;
  // 后臂（前伸指向鹈鹕：立正时手臂抬平伸直）
  const hx = K.lerp(38, 74, frz), hy = K.lerp(-96, -114, frz);
  ctx.beginPath(); ctx.moveTo(13, -122);
  ctx.quadraticCurveTo(30, -112 + sway * 30, hx - 12, hy + 8); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.beginPath(); ctx.arc(hx + 4, hy - 1, 5.5, 0, K.TAU); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
  // 双腿：侧视一前一后，立正时收拢并立
  const fx1 = K.lerp(30, 8, frz), bx1 = K.lerp(-22, -4, frz);
  for (const [tx, col] of [[fx1, skin], [bx1, K.lerp ? skin : skin]]) {
    ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(tx * 0.55, -32); ctx.lineTo(tx, -3); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(tx + 5, 0, 11, 4, 0, 0, K.TAU); ctx.fillStyle = skin; ctx.fill();
  }
  // 白色褶裙（腰带）
  ctx.fillStyle = kilt;
  ctx.beginPath(); ctx.moveTo(-16, -62); ctx.lineTo(18, -62); ctx.lineTo(15, -26); ctx.lineTo(-13, -26); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.globalAlpha = 0.4; ctx.lineWidth = 1.4;
  for (let i = -10; i <= 14; i += 6) { ctx.beginPath(); ctx.moveTo(i, -60); ctx.lineTo(i * 0.85, -28); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.lineWidth = 5;
  // 躯干：正面平肩（正身律）
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.moveTo(-26, -126); ctx.lineTo(26, -126); ctx.lineTo(17, -58); ctx.lineTo(-17, -58); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // 项圈
  ctx.strokeStyle = C.blue; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, -126, 20, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -126, 26, 0.35, Math.PI - 0.35); ctx.stroke();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  // 前臂（叉腰）
  ctx.beginPath(); ctx.moveTo(-14, -120); ctx.quadraticCurveTo(-34, -100, -19, -72); ctx.stroke();
  // 头：侧视（埃及侧面像：眉线+长下颌），立正时微微扬起看向鹈鹕
  ctx.save(); ctx.translate(2, -143); ctx.rotate(-0.1 * frz);
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, K.TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 6); ctx.quadraticCurveTo(24, 6, 26, -3); ctx.quadraticCurveTo(22, -9, 12, -8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-15, -8); ctx.quadraticCurveTo(-24, 2, -17, 11); ctx.stroke();  // 后脑线
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.ellipse(9, -2, 3, 2.4, 0, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(4, -6.5); ctx.lineTo(15, -6); ctx.stroke();                     // 眉线
  // 短发（墨色）
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(-2, -3, 15, Math.PI * 0.6, Math.PI * 1.75); ctx.lineTo(-13, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ---------- 壁画笔法的鹈鹕自行车（正身律：肩正面一块、头侧视） ----------
function muralPelican(ctx, p, frz) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 车轮：双环+辐条（黑轮廓、赭红轮圈）
  for (const w of [p.wheelRear, p.wheelFront]) {
    ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 3, 0, K.TAU); ctx.lineWidth = 9; ctx.strokeStyle = C.red; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = C.ink;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, K.TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 12, 0, K.TAU); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = p.wheelA + (i / 6) * K.TAU;
      ctx.beginPath(); ctx.moveTo(w.x + Math.cos(a) * 7, w.y + Math.sin(a) * 7);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 12), w.y + Math.sin(a) * (w.r - 12)); ctx.stroke();
    }
    ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(w.x, w.y, 7, 0, K.TAU); ctx.fill(); ctx.stroke();
  }
  // 车架
  ctx.strokeStyle = C.redDark; ctx.lineWidth = 9;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3.4;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  for (const pd of [p.pedalL, p.pedalR]) { ctx.fillStyle = C.ink; ctx.fillRect(pd.x - 9, pd.y - 3, 18, 6); }
  // 腿（侧视：髋→膝→脚踏）
  ctx.lineWidth = 8; ctx.strokeStyle = C.ink;
  ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y - 6); ctx.lineTo(p.kneeR.x, p.kneeR.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y - 6); ctx.lineTo(p.kneeL.x, p.kneeL.y); ctx.lineTo(p.pedalL.x, p.pedalL.y); ctx.stroke();
  // 身体（侧面躯干卵形）
  const bx = p.hip.x + 8, by = p.hip.y - 36;
  ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(bx, by, 74, 46, -0.1, 0, K.TAU); ctx.fill(); ctx.stroke();
  // 正面肩块（正身律：躯干正面平涂横带）
  ctx.fillStyle = C.teal;
  ctx.beginPath(); ctx.roundRect(bx + 4, by - 44, 58, 26, 6); ctx.fill(); ctx.stroke();
  // 尾羽
  ctx.fillStyle = C.redDark; ctx.strokeStyle = C.ink;
  ctx.beginPath(); ctx.moveTo(bx - 66, by - 6); ctx.lineTo(bx - 104, by - 20); ctx.lineTo(bx - 96, by + 2);
  ctx.lineTo(bx - 108, by + 12); ctx.lineTo(bx - 62, by + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 扶把翅（近臂）
  ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(bx + 34, by - 10);
  ctx.quadraticCurveTo(p.bars.x - 36, p.bars.y - 16, p.bars.x + 2, p.bars.y - 2);
  ctx.quadraticCurveTo(p.bars.x - 28, p.bars.y + 10, bx + 30, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 另一翅：骑行时垂在体侧，定格时伸直前摆（壁画标准姿势之一）
  const wx = K.lerp(bx + 20, p.bars.x + 150, frz), wy = K.lerp(by + 22, by - 16, frz);
  ctx.beginPath(); ctx.moveTo(bx + 12, by - 18);
  ctx.quadraticCurveTo((bx + wx) / 2, by - 26 + frz * 8, wx, wy);
  ctx.quadraticCurveTo((bx + wx) / 2, by + 6, bx + 6, by); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 颈：侧视长曲颈
  ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx + 26, by - 34);
  ctx.quadraticCurveTo(p.neck.x - 22, p.neck.y + 26, p.head.x - 12, p.head.y + 2);
  ctx.lineTo(p.head.x - 2, p.head.y - 12);
  ctx.quadraticCurveTo(p.neck.x - 2, p.neck.y + 14, bx + 44, by - 24);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 头（侧视）+ 长喙与喉囊
  ctx.fillStyle = C.red;
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 15, 0, K.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c98a2e';
  ctx.beginPath();
  ctx.moveTo(p.head.x + 8, p.head.y - 8);
  ctx.quadraticCurveTo(p.head.x + 56, p.head.y - 6, p.bill.x + 10, p.bill.y + 6);
  ctx.quadraticCurveTo(p.head.x + 52, p.head.y + 16, p.throat.x + 6, p.head.y + 22);
  ctx.quadraticCurveTo(p.head.x + 26, p.head.y + 30, p.head.x + 2, p.head.y + 12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.arc(p.head.x + 2, p.head.y - 3, 3, 0, K.TAU); ctx.fill();
  ctx.restore();
}

// 定格姿势：骑行骨架 → 壁画式立正（双腿并拢落地、头颈端正、前翅平伸），
// 车保持水平不歪——"时间停了"，不是"车倒了"。
function freezePose(t) {
  const p = pose(t);
  const q = pose(FREEZE_A);
  const L = (a, b) => ({ ...a, x: K.lerp(a.x, b.x, 0.88), y: K.lerp(a.y, b.y, 0.88) });
  const out = {};
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (Array.isArray(v)) out[k] = v;
    else if (v && typeof v === 'object') out[k] = L(v, q[k] || v);
    else out[k] = v;
  }
  const cx = p.cx, gy = 700;
  out.pedalL = { x: cx + 15, y: gy - 5 }; out.pedalR = { x: cx - 13, y: gy - 4 };
  out.kneeL = { x: cx + 18, y: gy - 52 }; out.kneeR = { x: cx - 8, y: gy - 54 };
  out.hip = { x: cx - 26, y: gy - 100 }; out.seat = { ...out.hip };
  out.bars = { x: cx + 96, y: gy - 190 }; out.fork = { x: cx + 118, y: gy - 78 };
  out.wingTip = { x: out.bars.x + 4, y: out.bars.y - 6 };
  out.neck = { x: cx + 40, y: gy - 250 }; out.head = { x: cx + 96, y: gy - 292 };
  out.bill = { x: out.head.x + 82, y: out.head.y + 6 }; out.throat = { x: out.head.x + 30, y: out.head.y + 32 };
  out.tail = { x: out.hip.x - 62, y: out.hip.y - 24 };
  out.wheelA = q.wheelA; out.crankA = q.crankA;   // 定格=轮子也停转（blendPose 会插值角度）
  out.frame = [
    [out.wheelRear, out.seat], [out.wheelRear, out.crank], [out.seat, out.crank],
    [out.seat, out.bars], [out.bars, out.fork], [out.crank, out.bars], [out.wheelFront, out.fork],
  ];
  return out;
}
function blendPose(p, f, frz) {
  if (frz < 0.002) return p;
  const q = freezePose(f);
  const L = (a, b) => ({ ...a, x: K.lerp(a.x, b.x, frz), y: K.lerp(a.y, b.y, frz),
    ...(typeof a.r === 'number' ? { r: a.r } : {}),
    ...(typeof a.a === 'number' ? { a: K.lerp(a.a, b.a ?? a.a, frz) } : {}) });
  const out = {};
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (Array.isArray(v)) out[k] = v.map((e, i2) => (e && typeof e.x === 'number' ? L(e, q[k][i2]) : e));
    else if (v && typeof v === 'object') out[k] = L(v, q[k]);
    else out[k] = (typeof v === 'number') ? K.lerp(v, q[k], frz) : v;
  }
  return out;
}

// ---------- 面板 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const l = localOf(global);
  const frz = freezeAmp(l), onl = onlookAmp(l);
  wall(ctx);
  grid(ctx);
  frieze(ctx);
  // 铭牌竖栏 + 象形文字椭框（定格时亮起；椭框放左上留白带，正对定格鹈鹕一侧，不压人头）
  inscription(ctx, 64, 352, 0.5 + 0.5 * onl);
  cartouche(ctx, 400, 320, 0.10 + 0.9 * frz);
  // 后排围观者（站在上方 register 线上）
  const back = [{ x: 210, f: 1, sk: C.red, k: 0 }, { x: 330, f: 1, sk: C.redDark, k: 1 },
    { x: 452, f: 1, sk: C.red, k: 0 }, { x: 640, f: -1, sk: C.redDark, k: 0 },
    { x: 762, f: -1, sk: C.red, k: 1 }, { x: 902, f: -1, sk: C.redDark, k: 0 }];
  back.forEach((g, i) => egyptFigure(ctx, g.x, 556, 0.72, g.f, g.sk, g.k ? C.blue : C.kilt, i + 2, onl));
  // 前排两端（脚踩地面线，围观路过的鹈鹕）
  egyptFigure(ctx, 150, 700, 1.0, 1, C.red, C.kilt, 11, onl);
  egyptFigure(ctx, 856, 700, 1.0, -1, C.redDark, C.kilt, 12, onl);
  // 地面线与站位线
  ctx.save(); ctx.strokeStyle = C.ink; ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 561); ctx.lineTo(1000, 561); ctx.stroke();
  ctx.globalAlpha = 0.7; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 700); ctx.lineTo(1000, 700); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(60,36,14,0.14)'; ctx.fillRect(0, 702, 1000, 298);   // 地面投影带（平涂）
  // 定格完成感：矿物颜料刚上完色 → 轻微提亮 + 描线回神
  if (frz > 0.01) {
    ctx.fillStyle = `rgba(255,246,220,${(0.09 * frz).toFixed(3)})`;
    ctx.fillRect(0, 0, 1000, 1000);
  }
  // 颜料随时间极轻的呼吸（退潮=旧墙，定格=刚画完）
  const breathe = 0.05 + 0.02 * Math.sin(l * 1.6);
  ctx.fillStyle = `rgba(150,118,72,${(breathe * (1 - 0.7 * frz)).toFixed(3)})`;
  ctx.fillRect(0, 0, 1000, 1000);
  if (env.thumb) { ctx.fillStyle = 'rgba(40,26,10,0.10)'; ctx.fillRect(0, 0, 1000, 1000); }
}

// ---------- 路上鹈鹕：壁画笔法（粗黑轮廓+平面填色） ----------
export function rig(ctx, t) {
  const l = localOf(t);
  const frz = freezeAmp(l);
  const p = blendPose(pose(t), l, frz);
  muralPelican(ctx, p, frz);
}

// ---------- brush 层：沙黄矿物浮尘（宁可少，不可崩） ----------
export function brush(p, local) {
  brush.instance(p);
  brush.noStroke(); brush.noHatch(); brush.noField();
  brush.scaleBrushes(3);
  brush.wash('rgba(196,156,88,0.10)');
  brush.circle(-300, 240, 420);
  brush.circle(260, -240, 340);
  brush.noWash();
}

export const hideRig = false;
export const zoom = null;
export const title = null;
