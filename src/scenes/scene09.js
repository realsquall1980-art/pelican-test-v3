// 09 八大山人写意（约1690）
// 极简写意 + 大片留白：纸上只有一块奇石（带一枝倾斜枯木）与一枚虚构朱印、一行"八大山人 摹"小字。
// 鹈鹕＝路上骑行的写意枯笔版（rig，不 hideRig），造型减到七八笔，标志性的"白眼向人"。
// 梗：第2小节（local 2.5–3.5）停蹬、扭头翻白眼瞪观众，zoom 轻推向白眼；随后继续骑。
// 元素总数 ≤4：纸底 / 奇石+枯木 / 孤鸟鹈鹕 / 朱印+题字。留白是主角，宁少勿多。
import * as K from '../kit/index.js';
import * as MO from '../ink/index.js';
import { pose } from '../rig/pelican.js';
import { SCENES_START, SCENE_DUR } from '../beat/timeline.js';

const IDX = 8;                       // scene09 = 第 9 版块（index 8）
const SCENE_START = SCENES_START + IDX * SCENE_DUR;   // local = global - 53

const PAPER = { base: '#efe9d9', mottle: '#e4dabf', grain: '#8a7a58' };
const INK = { dark: '#26221b', mid: '#3d372d', dry: '#57503f' };

// 本版块固定种子下的确定性小随机
function rnd(i) { return K.hash1(i * 5.17 + 3.31); }

// ---------- 时间映射：停蹬（纯函数，无跨帧状态） ----------
// local∈[2.0,2.5] 减速 → [2.5,3.5] 完全静止（tv 恒=2.5，轮子/双腿定格）→ [3.5,4.0] 加速恢复。
function virtT(local) {
  if (local <= 2.0) return local;
  if (local <= 2.5) return 2.0 + 0.5 * K.easeOut((local - 2.0) / 0.5);
  if (local <= 3.5) return 2.5;
  if (local <= 4.0) return 2.5 + 0.5 * K.easeInOut((local - 3.5) / 0.5);
  return 3.0 + (local - 4.0);
}
// 瞪观众窗口：2.5 强拍开始成形，3.6 起收回（全程落在强拍网格上）
function stare(local) {
  return K.window01(local, 2.3, 3.9, 0.12, 0.3);
}

// ---------- 白眼向人 ----------
// 眼眶开口向上、浓墨上睑，眼珠点在眼眶最上方——八大山人禽鸟的标志神色。
function whiteEye(ctx, ex, ey, r, ht) {
  ctx.save();
  ctx.strokeStyle = INK.dark; ctx.fillStyle = INK.dark; ctx.lineCap = 'round';
  const rr = r * (1 + ht * 0.9);            // 瞪视时眼放大
  // 眼眶：下缘淡弧（开口在上方）
  ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(1.2, rr * 0.22);
  ctx.beginPath(); ctx.arc(ex, ey, rr, K.TAU * 0.08, K.TAU * 0.92); ctx.stroke();
  // 上睑：浓墨横眉压顶（瞪视时更粗重）
  ctx.globalAlpha = 1; ctx.lineWidth = Math.max(1.8, rr * (0.32 + 0.28 * ht));
  ctx.beginPath(); ctx.moveTo(ex - rr * 1.05, ey - rr * 0.82);
  ctx.quadraticCurveTo(ex, ey - rr * 1.38, ex + rr * 1.12, ey - rr * 0.72); ctx.stroke();
  // 眼珠：点在眼眶最上方（白眼向人的"梗"本体）
  ctx.beginPath(); ctx.arc(ex + rr * 0.06, ey - rr * 0.5, Math.max(1.6, rr * 0.42 + ht * 1.2), 0, K.TAU); ctx.fill();
  ctx.restore();
}

// ---------- 奇石 + 一枝枯木（本格唯一道具，三五笔枯墨皴成 + 浓墨点苔） ----------
// 用"生长进度"g∈[0,1] 让笔墨在 0–2s 内一笔画出（进场）。
function rock(ctx, g) {
  const pts = (arr) => arr.map(([x, y]) => ({ x, y }));
  // 石的轮廓：瘦长、方折、带孔漏的太湖石形（八大式怪石，忌圆润如土豆）
  // 左缘一笔：起顿、内折、再外撑（方折用短段急转）
  K.inkStroke(ctx, pts([[214, 548], [172, 500], [186, 452], [156, 396], [178, 340], [166, 296], [204, 262], [252, 244]]),
    { w: 12, color: INK.mid, vary: 0.9, alpha: K.clamp(g * 2, 0, 1) });
  // 右缘一笔：出锋收，中间留断口（"漏"）
  K.inkStroke(ctx, pts([[252, 244], [300, 258], [322, 300], [310, 344]]),
    { w: 10, color: INK.mid, vary: 0.9, alpha: K.clamp(g * 2 - 0.3, 0, 1) });
  K.inkStroke(ctx, pts([[316, 372], [334, 420], [316, 468], [330, 506], [288, 542], [214, 548]]),
    { w: 9, color: INK.mid, vary: 0.9, alpha: K.clamp(g * 2 - 0.5, 0, 1) });
  // 石孔（透漏）：以纸色挖两个小眼 + 一圈浓墨
  ctx.save(); ctx.fillStyle = PAPER.base;
  for (const [hx, hy, hr] of [[238, 330, 14], [268, 452, 10]]) {
    ctx.globalAlpha = K.clamp(g * 2 - 0.9, 0, 1);
    ctx.beginPath(); ctx.ellipse(hx, hy, hr, hr * 0.78, 0.3, 0, K.TAU); ctx.fill();
    ctx.save(); ctx.strokeStyle = INK.dark; ctx.lineWidth = 2.6; ctx.globalAlpha *= 0.8;
    ctx.beginPath(); ctx.arc(hx, hy, hr * 0.9, -0.4, 4.1); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  // 石面皴笔：两笔淡枯墨（飞白即是石的阴阳向背）
  K.inkStroke(ctx, pts([[196, 480], [230, 448], [240, 410]]),
    { w: 6, color: INK.dry, vary: 0.95, alpha: K.clamp(g * 2 - 0.8, 0, 0.8) });
  K.inkStroke(ctx, pts([[296, 500], [308, 452], [292, 412]]),
    { w: 5, color: INK.dry, vary: 0.95, alpha: K.clamp(g * 2 - 1.0, 0, 0.7) });
  // 浓墨点苔（石之醒笔）
  ctx.save(); ctx.fillStyle = INK.dark;
  for (let i = 0; i < 8; i++) {
    const a = K.clamp(g * 3 - 1.2, 0, 1);
    if (a <= 0) break;
    ctx.globalAlpha = a * 0.92;
    const x = 178 + rnd(i * 3 + 1) * 148, y = 300 + rnd(i * 7 + 2) * 220;
    ctx.beginPath(); ctx.ellipse(x, y, 2.6 + rnd(i) * 2.6, 2.0 + rnd(i + 40) * 2.0, rnd(i + 9) * Math.PI, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
  // 一枝倾斜枯木：自石顶向右上方斜出，无叶（八大式冷枝）
  K.inkStroke(ctx, pts([[280, 246], [348, 210], [432, 180], [516, 166]]),
    { w: 7.5, color: INK.mid, vary: 0.9, alpha: K.clamp(g * 2 - 1.2, 0, 1) });
  K.inkStroke(ctx, pts([[414, 184], [452, 150], [470, 122]]),
    { w: 4, color: INK.mid, vary: 0.9, alpha: K.clamp(g * 2 - 1.5, 0, 1) });
  K.inkStroke(ctx, pts([[470, 172], [522, 148]]),
    { w: 3, color: INK.dry, vary: 0.95, alpha: K.clamp(g * 2 - 1.7, 0, 0.9) });
}

// ---------- 题字 + 虚构朱印（右上角，压住留白的对角） ----------
function sealAndScript(ctx, g) {
  const a = K.clamp(g * 2 - 0.9, 0, 1);
  if (a <= 0) return;
  // 竖排小字「八大山人 摹」（风格致敬，不冒用真实印文）
  const chars = ['八', '大', '山', '人', '摹'];
  chars.forEach((c, i) => K.text(ctx, c, 880, 122 + i * 40, { size: 30, fam: K.F.serif, weight: 600, color: INK.mid, alpha: a * 0.9 }));
  // 虚构朱文印「鹈鹕测试」——题款下压印，位置固定（退出干净）
  K.sealStamp(ctx, 858, 352, 56, '鹈鹕测试', { alpha: a * 0.92 });
  K.text(ctx, '戏笔拟意·风格致敬', 858, 432, { size: 13, fam: K.F.serif, color: INK.dry, alpha: a * 0.65 });
}

// ---------- 面板内容：几乎全空白，只有纸、石、印 ----------
export function draw(ctx, local, global, meta, env = {}) {
  // 1. 纸底（宣纸）——斑驳极淡，纸必须是"空"的
  MO.xuan(ctx, 1000, 1000, { base: PAPER.base, mottle: PAPER.mottle, mottleA: 0.12, seed: 41, fiber: 0.035 });   // A3：共用宣纸底+纤维
  // 2+4. 笔墨 0–2s 内生长出来（进场即"作画"），之后保持定格（留白是主角）
  MO.wash(ctx, 330, 730, 230, 150, { color: '#cfc4aa', alpha: 0.10 });   // A3：共用晕染（一笔极淡气韵，留白仍是主角）
  const g = K.clamp(local / 1.9, 0, 1);
  rock(ctx, g);
  sealAndScript(ctx, g);
  // 不加地面线、不加暗角——空纸即天地。
}

// ---------- rig：路上鹈鹕 = 写意枯笔版（hideRig 不启用） ----------
export function rig(ctx, t, _st) {
  const local = t - SCENE_START;
  const st = pose(virtT(local));            // 停蹬由 virtT 定格
  const ht = stare(local);                  // 瞪视强度 0–1
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pt = (v) => ({ x: v.x, y: v.y });

  // 车轮：两笔"写意破轮"——枯笔弧线故意不闭合（zen 圈），淡墨
  for (const w of [st.wheelRear, st.wheelFront]) {
    const circ = [];
    const gap = 0.30 + rnd(w.x) * 0.18;
    for (let i = 0; i <= 26; i++) {
      const a = -0.25 * Math.PI + (i / 26) * (K.TAU - gap) + w.a * 0.06;
      circ.push({ x: w.x + Math.cos(a) * w.r, y: w.y + Math.sin(a) * w.r });
    }
    K.inkStroke(ctx, circ, { w: 6.5, color: INK.mid, vary: 0.9, alpha: 0.85 });
    // 辐条只留两笔（减到七八笔的精神）
    for (let i = 0; i < 2; i++) {
      const a = w.a + i * Math.PI;
      K.inkStroke(ctx, [{ x: w.x + Math.cos(a) * 8, y: w.y + Math.sin(a) * 8 },
                        { x: w.x + Math.cos(a) * (w.r - 8), y: w.y + Math.sin(a) * (w.r - 8) }],
        { w: 2.2, color: INK.dry, vary: 0.95, alpha: 0.6, taper: false });
    }
  }
  // 车架：一笔淡枯墨连写
  K.inkStroke(ctx, [pt(st.wheelRear), pt(st.seat), pt(st.crank), pt(st.bars), pt(st.wheelFront)],
    { w: 3.4, color: INK.dry, vary: 0.9, alpha: 0.7, taper: false });
  // 曲柄脚踏：一点
  ctx.fillStyle = INK.mid; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.arc(st.crank.x, st.crank.y, 3.4, 0, K.TAU); ctx.fill();
  ctx.globalAlpha = 1;

  // —— 孤鸟：七八笔 ——
  // 1. 身体一笔（背线起笔、绕胸回勾，枯笔大扫）
  K.inkStroke(ctx, [
    { x: st.tail.x + 6, y: st.tail.y - 6 },
    { x: st.hip.x + 6, y: st.hip.y - 68 },
    { x: st.hip.x + 62, y: st.hip.y - 62 },
    { x: st.hip.x + 78, y: st.hip.y - 30 },
    { x: st.hip.x + 40, y: st.hip.y - 2 },
    { x: st.hip.x - 12, y: st.hip.y - 6 },
    { x: st.tail.x + 4, y: st.tail.y - 2 },
  ], { w: 13, color: INK.dark, vary: 0.9, alpha: 0.95 });
  // 2. 尾羽：两笔
  K.inkStroke(ctx, [pt(st.tail), { x: st.tail.x - 34, y: st.tail.y - 14 }], { w: 5, color: INK.dark, vary: 0.9, alpha: 0.85 });
  K.inkStroke(ctx, [{ x: st.tail.x, y: st.tail.y + 6 }, { x: st.tail.x - 30, y: st.tail.y + 4 }], { w: 4, color: INK.dark, vary: 0.95, alpha: 0.7 });
  // 3. 翅：一笔浓墨压背
  K.inkStroke(ctx, [
    { x: st.hip.x + 4, y: st.hip.y - 58 }, { x: st.hip.x + 40, y: st.hip.y - 50 }, { x: st.hip.x + 58, y: st.hip.y - 28 },
  ], { w: 8, color: INK.dark, vary: 0.7, alpha: 0.9 });
  // 4. 腿（踩踏板；停蹬时定格）
  for (const [ped, knee] of [[st.pedalR, st.kneeR], [st.pedalL, st.kneeL]]) {
    K.inkStroke(ctx, [{ x: st.hip.x + 6, y: st.hip.y - 8 }, pt(knee), pt(ped)],
      { w: 3, color: INK.mid, vary: 0.8, alpha: 0.85, taper: false });
  }
  // 5. 颈：一笔长弧线；瞪视时头回拧（颈线加粗、头加一圈毛涩）
  K.inkStroke(ctx, [
    { x: st.hip.x + 44, y: st.hip.y - 60 },
    { x: st.neck.x - 12, y: st.neck.y + 22 },
    { x: st.head.x - 7, y: st.head.y + 7 },
  ], { w: 6 + ht * 2, color: INK.dark, vary: 0.85, alpha: 0.95 });

  // 6. 头：一勾成廓（瞪视时朝观众偏转：轮廓加满、嘴 foreshorten）
  ctx.save(); ctx.translate(st.head.x, st.head.y); ctx.rotate(-0.35 * ht);
  const hr = 12 + ht * 3.5;
  K.inkStroke(ctx, [...Array(17)].map((_, i) => {
    const a = -Math.PI * 0.35 + (i / 16) * (K.TAU * 0.88);
    return { x: Math.cos(a) * hr, y: Math.sin(a) * hr };
  }), { w: 3.6, color: INK.dark, vary: 0.6, alpha: 0.95 });
  // 7. 嘴：大嘴两笔（上喙 + 喉囊），瞪视时缩短=转向观众
  const bl = 1 - 0.38 * ht;
  K.inkStroke(ctx, [{ x: 9, y: -6 }, { x: 9 + 84 * bl, y: -2 + 10 * ht }, { x: 9 + 96 * bl, y: 6 + 8 * ht }],
    { w: 5, color: INK.dark, vary: 0.7, alpha: 0.95 });
  K.inkStroke(ctx, [{ x: 9 + 96 * bl, y: 6 + 8 * ht }, { x: 9 + 44 * bl, y: 30 + 10 * ht }, { x: 6, y: 14 }],
    { w: 3.4, color: INK.mid, vary: 0.85, alpha: 0.8 });
  ctx.restore();

  // 8. 白眼向人：眼珠点在最上方；瞪视时特写级放大一点
  const c = Math.cos(-0.35 * ht), s2 = Math.sin(-0.35 * ht);
  const ex = st.head.x + (2 * c - (-4) * s2), ey = st.head.y + (2 * s2 + (-4) * c);
  whiteEye(ctx, ex, ey, 6.2, ht);

  ctx.restore();
}

// ---------- zoom：第2小节轻推向白眼（瞪完收回） ----------
// 2026-12-07：相机几何与 main.js camX 完全同步（面板固定居中 + 边界 0.45s 滑动）。
// 此前用"面板居中"常数换算，滑入/滑出期焦点会偏——现在按同一分段函数算面板位置。
const SCALE_ = 1.08, VW_ = 1920, ROAD_Y_ = 1080 - 258;
const SLIDE_ = 0.45, SLIDE_A_ = 760, PITCH_ = 1520, PANEL_ = 1000, SCENE_DUR_ = 6;  // SLIDE_A_=PITCH/2（与 main.js 同步，交界连续）
function camX_(local) {
  const C = 8 * PITCH_ + PANEL_ / 2;                  // 八大山人 i=8
  if (local < SLIDE_) return C - SLIDE_A_ * (1 - K.easeOut(local / SLIDE_));
  if (local > SCENE_DUR_ - SLIDE_) return C + SLIDE_A_ * K.easeInOut((local - (SCENE_DUR_ - SLIDE_)) / SLIDE_);
  return C;
}
function headPanelPos(local) {
  const st = pose(virtT(local));
  const enter = K.easeOut(K.clamp(local / 1.2, 0, 1));
  const exit = K.easeInOut(K.clamp((local - 4.4) / 1.6, 0, 1));
  // 前景鹈鹕头部屏幕坐标（与 main.js drawPelican 同步：sc=0.85，锚点 ROAD_Y+66）
  const sx = K.lerp(VW_ * 0.30, VW_ * 0.45, enter) + exit * VW_ * 0.32 + (st.head.x - 500) * 0.85;
  const sy = ROAD_Y_ + 66 + (st.head.y - 700) * 0.85;
  // 面板左缘屏幕 x（与 main.js panelBaseX 同式）→ 换算回面板局部坐标
  const sx0 = (8 * PITCH_ - camX_(local)) * SCALE_ + VW_ / 2;
  return { fx: (sx - sx0) / SCALE_, fy: sy / SCALE_ };
}
export function zoom(local) {
  const w = K.window01(local, 2.2, 4.3, 0.3, 0.6);
  if (w <= 0.004) return null;
  const p = headPanelPos(local);
  // 2026-12-07：瞪眼特写要读得出来——z 峰值 1.55、w 0.45（推近更跟头）；
  // 仍低于用户报障的裁切阈值，且 <1.6 不触发面板高分辨率直绘路径的性能顾虑。
  return { z: 1 + 0.55 * K.easeInOut(w), fx: p.fx, fy: p.fy, w: 0.45 * K.easeInOut(w) };
}

export const title = null;
