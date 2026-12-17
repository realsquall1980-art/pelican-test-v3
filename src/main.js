// 主调度：Intro / 20 版块穿框长卷 / Outro。三层合成：
//   #bg  2D：墙 + 面板内容 + Intro 纸底（最下）
//   #gl  WEBGL(p5.brush)：笔触层（Intro 素描、场景 pigment 笔触）——中间
//   #fg  2D：路面、鹈鹕、标题卡、字幕、Outro（最上）
// 场景钩子（src/scenes/index.js 契约）：draw / brush / rig / hideRig / zoom / title / takeover。
// 画面入口：renderBack(ctx,t)、renderBrush(p,t)、renderFront(ctx,t)，每帧都只依赖 t。
import {
  BPM, BEAT, BAR, INTRO_END, SCENE_DUR, SCENES_START, OUTRO_START, OUTRO_DUR, TOTAL,
  SCENES, N, segment,
} from './beat/timeline.js';
import * as K from './kit/index.js';
import { pose, drawSkel } from './rig/pelican.js';
import { getMod } from './scenes/index.js';
import * as EraTitle from './titles.js';

export const VW = 1920, VH = 1080;
const PANEL = 1000;
const SCALE = VH / PANEL;        // 1000 → 1080
const PITCH = PANEL + 520;       // 面板间距（520 = 画框立柱宽）
const ROAD_H = 258;
const ROAD_Y = VH - ROAD_H;

// ---------- 相机 ----------
// 2026-12-07 修复用户报障"版块跟着鹈鹕跑"：面板不再随 local 全程平移。
// 面板 85% 时间固定居中；只在版块边界 0.45s 滑入 / 0.45s 滑出，
// 保留"穿过画框"的空间感（边界处新旧两框同屏 + 过框推近 bump + 车铃）。
//
// gpt-6.1-sol 复核抓到的回归：slide 幅度若 ≠ PITCH/2，相机在版块交界会跳变
// （ΔcamX = PITCH - 2A）。原版长卷 camX 交界连续（跳变=0），必须保持。
// 解：A = PITCH/2 = 760（世界单位）→ ΔcamX = 0，相机全程连续。
// 代价：面板滑入起点在画面外右侧（中心 1780）——与原版行为一致（原版 local=0
// 面板中心 2040 也在画面外），"从画面外滑入"是用户已接受的穿框语义。
// 移动感另由路面虚线滚动（drawRoad 用全片时间驱动）表达。
const SLIDE = 0.45;                                   // 进/出框滑动时长（秒）
const SLIDE_A = PITCH / 2;                            // 滑入/滑出的相机位移（世界单位）= PITCH/2 → 交界连续
function camX(i, local) {
  const C = i * PITCH + PANEL / 2;                    // 面板居中时的相机位置
  // camX 越小面板越靠右：滑入=从右侧滑到居中；滑出=向左侧滑走
  if (local < SLIDE) return C - SLIDE_A * (1 - K.easeOut(local / SLIDE));
  // GAP A4：14《诺斯费拉图》末拍不滑出——影子在墙中央「通电」变绿，强拍硬切进 15 示波器（无缝）
  if (i === 13) return C;
  if (local > SCENE_DUR - SLIDE) return C + SLIDE_A * K.easeInOut((local - (SCENE_DUR - SLIDE)) / SLIDE);
  return C;
}

// 返回 {z, fx, fy, w}：z 总缩放；(fx,fy) 基准屏幕坐标焦点；w=场景特写强度 0..1（前景淡出权重）
function camAt(t) {
  const seg = segment(t);
  let z = 1, w = 0, fx = VW / 2, fy = VH / 2;
  if (seg.kind === 'scene') {
    // 过框推近：峰值精确在强拍
    let d = seg.local;
    if (seg.index + 1 < N) d = Math.min(d, seg.local - SCENE_DUR);
    const bump = (x) => (x < -0.4 || x > 0.7) ? 0 : (x < 0 ? K.easeOut(1 + x / 0.4) : K.easeOut(1 - x / 0.7));
    z = 1 + 0.055 * bump(d);
    const mod = getMod(seg.index);
    if (mod.zoom) {
      const zz = mod.zoom(seg.local);
      if (zz && zz.z > 1.001) {
        w = K.clamp(zz.w ?? (zz.z - 1) / 4, 0, 1);
        const bx = (seg.index * PITCH + (zz.fx ?? 500) - camX(seg.index, seg.local)) * SCALE + VW / 2;
        const by = (zz.fy ?? 500) * SCALE;
        fx = K.lerp(VW / 2, bx, w); fy = K.lerp(VH / 2, by, w);
        z *= zz.z;
      }
    }
  }
  return { z, fx, fy, w };
}
function applyCam(ctx, cam) {
  ctx.translate(VW / 2, VH / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.fx, -cam.fy);
}
// p5 WEBGL 的原点在画布中心。与 2D 链路 T(VW/2,VH/2)·S(z)·T(-fx,-fy) 等价的 WEBGL 矩阵
// 是 S(z)·T(-fx,-fy)（差一个恒定中心平移，由调用方以"面板左上= (sx0−VW/2? no)…"处理）：
// 实测口径：q=(0,0) 经 S(z)·T(-fx,-fy)·T(sx0,0)·S(SCALE)·T(500,500) → z=1 时正好落面板中心。
function applyCamGL(p, cam) {
  p.scale(cam.z); p.translate(-cam.fx, -cam.fy);
}
function panelBaseX(i, t) {   // z=1 时面板左缘的屏幕 x（标题卡锚点用）
  const seg = segment(t);
  const cx = camX(i, seg.kind === 'scene' ? seg.local : SCENE_DUR);
  return (i * PITCH - cx) * SCALE + VW / 2;
}

// ---------- 面板缓存（2D 部分） ----------
const panelCache = new Map();
function panelLayer(i, local) {
  const q = Math.round(local * 60);            // B2：面板 2D 层 20Hz → 60Hz（复古顿挫由场景内部 8–12Hz 量化负责）
  const key = `${i}:${q}`;
  let c = panelCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = PANEL; c.height = PANEL;
    const ctx = c.getContext('2d');
    const meta = { i, ...SCENES[i] };
    try { getMod(i).draw(ctx, q / 60, SCENES_START + i * SCENE_DUR + q / 60, meta, { thumb: false }); }
    catch (e) {
      ctx.fillStyle = SCENES[i].color; ctx.fillRect(0, 0, PANEL, PANEL);
      ctx.fillStyle = '#fff'; ctx.font = '28px monospace'; ctx.fillText(String(e), 20, 60);
    }
    panelCache.set(key, c);
    if (panelCache.size > 900) {
      const half = Math.floor(panelCache.size / 2);
      let n = 0; for (const k of panelCache.keys()) { panelCache.delete(k); if (++n >= half) break; }
    }
  }
  return c;
}

// ---------- 背景层 ----------
export function renderBack(ctx, t) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, VW, VH);
  const seg = segment(t);
  if (seg.kind === 'intro') { drawIntroBack(ctx, seg.local); ctx.restore(); return; }
  if (seg.kind === 'outro') { ctx.fillStyle = '#141110'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); return; }
  if (getMod(seg.index).takeover) return void ctx.restore();  // 整屏接管：背景不用画
  const cam = camAt(t);
  applyCam(ctx, cam);
  const world = camX(seg.index, seg.local);
  drawWall(ctx);
  drawFrames(ctx, world, t);
  ctx.restore();
}

function drawWall(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#2e2720'); g.addColorStop(1, '#191510');
  ctx.fillStyle = g; ctx.fillRect(-VW, -VH, VW * 3, VH * 3);
}
function drawFrames(ctx, world, t) {
  const half = (VW / 2) / SCALE * 1.6;
  const i0 = Math.max(0, Math.floor((world - half - PANEL) / PITCH)), i1 = Math.min(N - 1, Math.ceil((world + half) / PITCH));
  const seg = segment(t);
  const cur = seg.kind === 'scene' ? seg.index : -1;
  for (let i = i0; i <= i1; i++) {
    const sx0 = (i * PITCH - world) * SCALE + VW / 2, sw = PANEL * SCALE;
    const local = K.clamp(t - (SCENES_START + i * SCENE_DUR), 0, SCENE_DUR);
    ctx.save();
    ctx.beginPath(); ctx.rect(sx0, 0, sw, VH); ctx.clip();
    // 特写版块（相机在放大当前面板）：直接高分辨率绘制，避免 1080px 缓存放大发糊
    if (i === cur && camAt(t).w > 0.02) {
      ctx.translate(sx0, 0); ctx.scale(SCALE, SCALE);
      try { getMod(i).draw(ctx, local, t, { i, ...SCENES[i] }, { thumb: false }); } catch (e) { /* 保留剪裁 */ }
    } else {
      ctx.drawImage(panelLayer(i, local), sx0, 0, sw, VH);
    }
    ctx.restore();
    ctx.save();
    ctx.lineWidth = 26; ctx.strokeStyle = '#4a3623';
    ctx.strokeRect(sx0 - 13, -13, sw + 26, VH + 39);
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(214,178,120,0.5)';
    ctx.strokeRect(sx0 - 4, -4, sw + 8, VH + 8);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx0 + sw + 16, 8, 26, VH);
    ctx.restore();
  }
}

// ---------- 笔触层（WEBGL / p5.brush） ----------
const SKETCH_RECT = { x: VW - 660, y: 30, w: 580, h: 580 };
export function renderBrush(p, t) {
  p.clear();
  const seg = segment(t);
  try {
    if (seg.kind === 'intro') { introSketchBrush(p, seg.local); return; }
    if (seg.kind !== 'scene') return;
    const mod = getMod(seg.index);
    if (!mod.brush) return;
    const cam = camAt(t);
    p.push();
    applyCam(p, cam);
    const world = camX(seg.index, seg.local);
    const sx0 = (seg.index * PITCH - world) * SCALE + VW / 2;
    p.translate(sx0, 0); p.scale(SCALE);
    p.translate(500, 500);                    // 面板局部坐标（中心原点）→ brush 习惯
    mod.brush(p, seg.local, t);
    p.pop();
  } catch (e) { /* 笔触层失败不拖垮主画面；2D 层已自成一体 */ }
}
function introSketchBrush(p, local) {
  const a = K.window01(local, 0.3, 5.2, 0.2, 0.15);
  if (a <= 0.01) return;
  const s = pose(1.2);
  p.push();
  p.translate(SKETCH_RECT.x + SKETCH_RECT.w / 2 - VW / 2, SKETCH_RECT.y + SKETCH_RECT.h / 2 - VH / 2);
  p.scale(SKETCH_RECT.w / 900);
  p.translate(-500, -430);
  brush.instance(p);
  brush.noFill(); brush.noHatch(); brush.noWash(); brush.noField();
  brush.scaleBrushes(1);
  const Q = (a0, c0, b0, n) => { const o = []; for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; o.push({ x: v * v * a0.x + 2 * v * u * c0.x + u * u * b0.x, y: v * v * a0.y + 2 * v * u * c0.y + u * u * b0.y }); } return o; };
  const E = (cx, cy, rx, ry, n, rot = 0) => { const o = []; for (let k = 0; k <= n; k++) { const t = (k / n) * K.TAU, x = Math.cos(t) * rx, y = Math.sin(t) * ry; o.push({ x: cx + x * Math.cos(rot) - y * Math.sin(rot), y: cy + x * Math.sin(rot) + y * Math.cos(rot) }); } return o; };
  const poly = (pts) => { for (let k = 1; k < pts.length; k++) brush.line(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y); };
  // 主结构（HB 铅笔，粗）
  brush.set('HB', '#4a3a26', 3.0);
  // 车轮：外圈 + 轮毂 + 三根辐条
  for (const w of [s.wheelRear, s.wheelFront]) {
    poly(E(w.x, w.y, w.r, w.r, 28));
    brush.circle(w.x, w.y, 10);
    for (let k = 0; k < 3; k++) { const a0 = w.a * 0.35 + k * 1.05; brush.line(w.x + Math.cos(a0) * 9, w.y + Math.sin(a0) * 9, w.x + Math.cos(a0) * (w.r - 3), w.y + Math.sin(a0) * (w.r - 3)); }
  }
  // 车架 / 车把 / 坐垫 / 曲柄
  for (const [q, r2] of s.frame) brush.line(q.x, q.y, r2.x, r2.y);
  brush.line(s.pedalL.x, s.pedalL.y, s.crank.x, s.crank.y); brush.line(s.crank.x, s.crank.y, s.pedalR.x, s.pedalR.y);
  brush.circle(s.crank.x, s.crank.y, 12);
  brush.line(s.bars.x - 26, s.bars.y - 6, s.bars.x + 14, s.bars.y - 14);     // 车把横管
  brush.line(s.bars.x, s.bars.y, s.bars.x, s.bars.y + 26);                    // 立管
  brush.line(s.seat.x - 34, s.seat.y + 4, s.seat.x + 26, s.seat.y - 4);       // 坐垫
  // 车身：大椭圆（背 + 腹）+ 尾羽三笔
  poly(E(s.hip.x + 8, s.hip.y - 34, 78, 50, 30, -0.12));
  for (const dy of [-18, -4, 10]) brush.line(s.tail.x - 4, s.tail.y - 6 + dy * 0.2, s.tail.x - 52, s.tail.y + dy);
  // 长颈（双线）+ 头 + 喙 + 大喉囊
  const nk = Q({ x: s.hip.x + 30, y: s.hip.y - 58 }, { x: s.neck.x - 16, y: s.neck.y + 26 }, { x: s.head.x - 8, y: s.head.y + 2 }, 10);
  poly(nk);
  poly(nk.map((q) => ({ x: q.x - 15, y: q.y + 2 })));
  poly(E(s.head.x, s.head.y, 17, 15, 16));
  poly(E(s.head.x + 5, s.head.y - 3, 3.4, 3.4, 8));                           // 眼
  brush.line(s.head.x + 10, s.head.y - 7, s.bill.x, s.bill.y);
  brush.line(s.head.x + 6, s.head.y - 14, s.bill.x, s.bill.y - 2);
  poly(Q({ x: s.bill.x, y: s.bill.y + 3 }, { x: s.throat.x + 16, y: s.throat.y + 40 }, { x: s.head.x + 2, y: s.head.y + 16 }, 12)); // 喉囊
  // 翅（翼尖扶把）+ 双腿
  poly(Q({ x: s.hip.x + 22, y: s.hip.y - 66 }, { x: s.wingTip.x - 34, y: s.wingTip.y + 14 }, { x: s.wingTip.x, y: s.wingTip.y }, 10));
  poly([s.hip, s.kneeR, s.pedalR]); poly([s.hip, s.kneeL, s.pedalL]);
  // 地面一笔 + 排线阴影（HB 淡）
  brush.set('HB', '#6a563a', 2.0);
  brush.line(s.wheelRear.x - 60, s.wheelRear.y + s.wheelRear.r + 8, s.wheelFront.x + 70, s.wheelFront.y + s.wheelFront.r + 8);
  for (let k = 0; k < 9; k++) { const x = s.wheelRear.x + 4 + k * 16; brush.line(x, s.wheelRear.y + s.wheelRear.r + 12, x + 26, s.wheelRear.y + s.wheelRear.r + 26), brush.line(x + 26, s.wheelRear.y + s.wheelRear.r + 26, x + 30, s.wheelRear.y + s.wheelRear.r + 26); }
  p.pop();
}

// ---------- 前景层 ----------
export function renderFront(ctx, t) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, VW, VH);
  const seg = segment(t);
  if (seg.kind === 'intro') { drawIntroFront(ctx, seg.local); ctx.restore(); return; }
  if (seg.kind === 'outro') { drawOutro(ctx, seg.local); ctx.restore(); return; }
  const mod = getMod(seg.index);
  if (mod.takeover) {
    // GAP A4：15 示波器进场不淡入（14 的影子已通电变绿，强拍硬切进来，由 15 内部开场绿影接续）
    ctx.globalAlpha = seg.index === 14 ? K.window01(seg.local, -1, 6, 0.001, 0.04) : K.window01(seg.local, 0, 6, 0.04, 0.04);
    mod.takeover(ctx, seg.local, t, { VW, VH });
    ctx.restore();
    drawTitleCard(ctx, seg.index, seg.local, t);   // 整屏接管也要叠加统一标题卡（三件套）
    return;
  }
  const cam = camAt(t);
  ROAD_T = t;   // 虚线滚动用全片时间
  applyCam(ctx, cam);
  if (cam.w < 0.99) { ctx.save(); ctx.globalAlpha = 1 - cam.w; drawRoad(ctx, camX(seg.index, seg.local), mod.roadTint); ctx.restore(); }
  const rigA = 1 - cam.w;
  if (!mod.hideRig && rigA > 0.01) {
    ctx.save(); ctx.globalAlpha = rigA;
    drawPelican(ctx, t, seg.index, seg.local);
    ctx.restore();
  }
  ctx.restore();
  drawTitleCard(ctx, seg.index, seg.local, t);
}

function drawRoad(ctx, worldX, tint = '#3a352e') {
  ctx.save();
  ctx.fillStyle = '#221f1b'; ctx.fillRect(-VW, ROAD_Y, VW * 3, 10);
  const g = ctx.createLinearGradient(0, ROAD_Y + 10, 0, VH);
  g.addColorStop(0, tint); g.addColorStop(1, '#171512');
  ctx.fillStyle = g; ctx.fillRect(-VW, ROAD_Y + 10, VW * 3, ROAD_H);
  ctx.fillStyle = 'rgba(230,210,160,0.5)';
  const dash = 90, gap = 70, y = ROAD_Y + 96;
  // 2026-12-07：camX 改为面板固定后 worldX 在版块内不再变化（虚线会冻结）。
  // 虚线偏移改用全片时间驱动，保留"路在脚下滚动"的移动感。
  const off = ((worldX * SCALE + ROAD_T * 240) % (dash + gap) + (dash + gap)) % (dash + gap);
  for (let x = -off - dash; x < VW + dash; x += dash + gap) ctx.fillRect(x, y, dash, 7);
  ctx.fillStyle = 'rgba(255,240,200,0.10)'; ctx.fillRect(-VW, ROAD_Y + 10, VW * 3, 3);
  const rnd = K.mulberry32(9);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 220; i++) ctx.fillRect(rnd() * VW, ROAD_Y + 14 + rnd() * (ROAD_H - 20), 1.5, 1.5);
  ctx.restore();
}
// 全片时间（秒）——drawRoad 虚线滚动用；由 renderFront 每帧写入
let ROAD_T = 0;

function drawPelican(ctx, t, i, local) {
  const enter = K.easeOut(K.clamp(local / 1.2, 0, 1));
  const exit = K.easeInOut(K.clamp((local - 4.4) / 1.6, 0, 1));
  const x = K.lerp(VW * 0.30, VW * 0.45, enter) + exit * VW * 0.32;
  // 2026-12-07：用户报障"鹈鹕占画面太小"——0.62→0.85（占画面宽 12.7%→17.4%）
  const sc = 0.85;
  ctx.save();
  ctx.translate(x, ROAD_Y + 66);
  ctx.scale(sc, sc);
  ctx.translate(-500, -700);
  const mod = getMod(i);
  if (mod.rig) mod.rig(ctx, t, pose(t));
  else drawSkel(ctx, t, SCENE_STYLE[i] || SCENE_STYLE[-1]);
  ctx.restore();
}
const SCENE_STYLE = { [-1]: { outline: '#1c1a17', width: 6 } };

function drawTitleCard(ctx, i, local, t) {
  const a = K.window01(local, 0.25, 2.3, 0.22, 0.3) * (1 - camAt(t).w);
  if (a <= 0.004) return;
  const sx0 = panelBaseX(i, t), sw = PANEL * SCALE;
  if (EraTitle) { EraTitle.drawEraTitle(ctx, i, local, sx0, sw, a); return; }   // A1/A2：20 格时代风标题卡
  const mod = getMod(i);
  if (mod.title) { mod.title(ctx, i, local, sx0, sw, a); return; }
  const meta = SCENES[i];
  const w = Math.min(470, sw * 0.62), h = 118;
  const x = sx0 + 34, y = ROAD_Y - h - 34;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(244,236,216,0.94)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(58,44,28,0.4)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  K.text(ctx, meta.zh, x + 22, y + 44, { size: 30, fam: K.F.serif, weight: 700, color: '#241c12' });
  K.text(ctx, `${meta.en} · ${meta.year}`, x + 22, y + 78, { size: 17, fam: K.F.latin, color: '#5d4c35' });
  K.text(ctx, `${String(i + 1).padStart(2, '0')} / ${N}`, x + 22, y + 102, { size: 13, fam: K.F.latin, color: '#8a7454' });
  ctx.restore();
}

// ---------- Intro ----------
function drawIntroBack(ctx, t) {
  K.ground(ctx, VW, VH, { base: '#efe4cc', mottle: '#ddcaa0', mottleA: 0.4, grain: '#6b5636', grainA: 0.08, seed: 3 });
  K.vignette(ctx, VW, VH, 0.22);
  K.text(ctx, '图一 鹈鹕骑行图（摹本）', SKETCH_RECT.x + 40, SKETCH_RECT.y + SKETCH_RECT.h + 28, { size: 26, fam: K.F.serif, weight: 600, color: '#4a3c28' });
}
function drawIntroFront(ctx, t) {
  const a1 = K.window01(t, 1.0, 6.0, 0.12, 0.1);
  const a2 = K.window01(t, 4.0, 6.0, 0.05, 0.1);
  K.text(ctx, '人类自古以来就痴迷于画鹈鹕骑自行车。', 150, 640, { size: 56, fam: K.F.serif, weight: 700, color: '#231c12', alpha: a1 });
  K.text(ctx, '——早在自行车被发明之前。', 178, 730, { size: 46, fam: K.F.serif, weight: 600, color: '#33291a', alpha: a2 });
  K.text(ctx, '——《鹈鹕骑行艺术通史》，卷一', 178, 800, { size: 24, fam: K.F.serif, color: '#7a684a', alpha: a2 * 0.9 });
}

// ---------- Outro ----------
const OUTRO_TEXTS = [
  { at: 0.4, until: 4.4, s: '截至目前，人类共提交了 20 份答卷。' },
  { at: 7.3, until: 10.1, s: '鹈鹕本人对此尚未发表评论。' },
];
const FLASHES = [5.0, 5.5, 6.0, 6.5];
const GRID = { cols: 7, rows: 3, cell: 208, gap: 14 };
const GW = GRID.cols * GRID.cell + (GRID.cols - 1) * GRID.gap;
const GH = GRID.rows * GRID.cell + (GRID.rows - 1) * GRID.gap;
function GRID_X() { return (VW - GW) / 2; }
function GRID_Y() { return (VH - GH) / 2 - 30; }
function cellRect(i) {
  const c = i % GRID.cols, r = Math.floor(i / GRID.cols);
  return { x: GRID_X() + c * (GRID.cell + GRID.gap), y: GRID_Y() + r * (GRID.cell + GRID.gap), w: GRID.cell, h: GRID.cell };
}
const thumbs = new Map();
function thumb(i) {
  let c = thumbs.get(i);
  if (!c) {
    c = document.createElement('canvas'); c.width = GRID.cell; c.height = GRID.cell;
    const ctx = c.getContext('2d');
    ctx.save(); ctx.scale(GRID.cell / PANEL, GRID.cell / PANEL);
    const meta = { i, ...SCENES[i] };
    try { getMod(i).draw(ctx, SCENE_DUR / 2, SCENES_START + i * SCENE_DUR + SCENE_DUR / 2, meta, { thumb: true }); } catch (e) { /* 占位 */ }
    ctx.restore();
    thumbs.set(i, c);
  }
  return c;
}
function pressCell(ctx, x, y, w, h) {
  // 新闻发布会空席位：墙 + 空椅 + 桌 + 5 支无标志话筒 + 席卡「鹈鹕（本人）」
  ctx.save();
  // 墙面（略亮于展厅，读得出格子是一间发布厅）
  const wg = ctx.createLinearGradient(0, y, 0, y + h);
  wg.addColorStop(0, '#3a332b'); wg.addColorStop(0.6, '#2a241e'); wg.addColorStop(1, '#1c1814');
  ctx.fillStyle = wg; ctx.fillRect(x, y, w, h);
  // 一条墙裙线
  ctx.fillStyle = 'rgba(255,235,200,0.06)'; ctx.fillRect(x, y + h * 0.44, w, 2);
  // 空椅子（靠背圆角 + 坐面 + 两条腿）——空着
  ctx.strokeStyle = '#7a6a52'; ctx.fillStyle = 'rgba(60,48,34,0.55)'; ctx.lineWidth = 3;
  const bx = x + w * 0.355, bw = w * 0.29;
  ctx.beginPath(); ctx.moveTo(bx + 8, y + h * 0.15); ctx.lineTo(bx + bw - 8, y + h * 0.15); ctx.quadraticCurveTo(bx + bw, y + h * 0.15, bx + bw, y + h * 0.15 + 8); ctx.lineTo(bx + bw, y + h * 0.42); ctx.lineTo(bx, y + h * 0.42); ctx.lineTo(bx, y + h * 0.15 + 8); ctx.quadraticCurveTo(bx, y + h * 0.15, bx + 8, y + h * 0.15); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#3d3020'; ctx.fillRect(bx - 4, y + h * 0.42, bw + 8, y + h * 0.045);
  ctx.strokeStyle = '#8b7a5e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx + 2, y + h * 0.465); ctx.lineTo(bx + 2, y + h * 0.70); ctx.moveTo(bx + bw - 2, y + h * 0.465); ctx.lineTo(bx + bw - 2, y + h * 0.70); ctx.stroke();
  // 桌子：台面 + 前挡板 + 两条桌腿
  const tx0 = x + w * 0.09, tx1 = x + w * 0.91, ty = y + h * 0.62;
  ctx.fillStyle = '#5a4429'; ctx.fillRect(tx0, ty, tx1 - tx0, 5);
  ctx.fillStyle = '#4d3b28'; ctx.fillRect(tx0 + 4, ty + 5, tx1 - tx0 - 8, h * 0.20);
  ctx.fillStyle = 'rgba(255,235,200,0.10)'; ctx.fillRect(tx0 + 4, ty + 5, tx1 - tx0 - 8, 3);
  ctx.fillStyle = '#33271a'; ctx.fillRect(tx0 + 10, ty + 5 + h * 0.20, 7, h * 0.14); ctx.fillRect(tx1 - 17, ty + 5 + h * 0.20, 7, h * 0.14);
  // 5 支话筒（无任何台标）：底座 + 杆 + 胶囊头（带网罩暗带），高低略有差
  const hs = [0.115, 0.145, 0.125, 0.150, 0.110];
  for (let m = 0; m < 5; m++) {
    const mx = x + w * 0.20 + m * (w * 0.60) / 4, top = ty - h * hs[m];
    ctx.fillStyle = '#22201d'; ctx.beginPath(); ctx.ellipse(mx, ty, 7, 2.6, 0, 0, 7); ctx.fill();          // 底座
    ctx.strokeStyle = '#8b8378'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(mx, ty); ctx.lineTo(mx, top + 9); ctx.stroke();
    ctx.fillStyle = '#b8b0a2'; rrSmall(ctx, mx - 4.2, top, 8.4, 12, 4); ctx.fill();
    ctx.fillStyle = '#57514a'; ctx.fillRect(mx - 4.2, top + 4.5, 8.4, 3);
  }
  // 席卡「鹈鹕（本人）」
  const pw = w * 0.50, px = x + (w - pw) / 2, py = ty + 8;
  ctx.fillStyle = '#efe6d0'; ctx.fillRect(px, py, pw, 17);
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.2; ctx.strokeRect(px, py, pw, 17);
  K.text(ctx, '鹈鹕（本人）', x + w / 2, py + 13, { size: 13.5, fam: K.F.serif, weight: 700, color: '#222', align: 'center' });
  ctx.restore();
}
function rrSmall(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawOutro(ctx, local) {
  const pull = 1 - K.easeOut(K.clamp(local / 1.8, 0, 1));
  const push = K.easeInOut(K.clamp((local - 4.2) / 3.0, 0, 1));   // B4：推到第 21 格 7.2s 停住（原文「停住后」再出第二条字幕）
  const scale0 = (VW * 0.9) / GW;
  const px = GRID_X() + 6 * (GRID.cell + GRID.gap) + GRID.cell / 2;
  const py = GRID_Y() + 2 * (GRID.cell + GRID.gap) + GRID.cell / 2;
  const scale = scale0 * (1 + pull * 1.6 + push * 3.2);
  const cx = K.lerp(VW / 2, px, push), cy = K.lerp(GRID_Y() + GH / 2, py, push);
  ctx.save();
  ctx.translate(VW / 2, VH / 2); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
  const wg = ctx.createLinearGradient(0, 0, 0, GH);
  wg.addColorStop(0, '#2c2620'); wg.addColorStop(1, '#1a1613');
  ctx.fillStyle = wg; ctx.fillRect(GRID_X() - 60, GRID_Y() - 60, GW + 120, GH + 120);
  for (let i = 0; i < 20; i++) {
    const r = cellRect(i);
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    ctx.drawImage(thumb(i), r.x, r.y, r.w, r.h);
    ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = '#4a3623'; ctx.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
  }
  const r21 = cellRect(20);
  pressCell(ctx, r21.x, r21.y, r21.w, r21.h);
  ctx.lineWidth = 6; ctx.strokeStyle = '#5a4426'; ctx.strokeRect(r21.x - 3, r21.y - 3, r21.w + 6, r21.h + 6);
  if (local > 10.3) {
    const u = K.clamp((local - 10.3) / 1.25, 0, 1);
    const px2 = r21.x - 80 + u * (r21.w + 160);
    const py2 = r21.y + r21.h * 0.34;
    ctx.save();
    ctx.beginPath(); ctx.rect(r21.x, r21.y, r21.w, r21.h * 0.5); ctx.clip();
    ctx.translate(px2, py2); ctx.scale(0.16, 0.16); ctx.translate(-500, -640);
    drawSkel(ctx, local, { outline: '#d8cdb8', width: 7 });
    ctx.restore();
  }
  ctx.restore();
  for (const f of FLASHES) {
    const a = K.window01(local, f - 0.04, f + 0.22, 0.15, 0.85);
    if (a > 0.01) { ctx.fillStyle = `rgba(255,252,240,${0.85 * a})`; ctx.fillRect(0, 0, VW, VH); }
  }
  for (const tx of OUTRO_TEXTS) {
    const a = K.window01(local, tx.at, tx.until, 0.25, 0.25);
    if (a > 0.01) K.text(ctx, tx.s, VW / 2, VH - 88, { size: 46, fam: K.F.serif, weight: 600, color: '#efe6d2', align: 'center', alpha: a });
  }
}

// ---------- 兼容旧接口 ----------
export function renderAt(ctx, t) { renderBack(ctx, t); renderFront(ctx, t); }
export { SCENES, TOTAL, segment };
