// 10 爪哇皮影戏 Wayang Kulit（约1800）
// 一块"灯屏"（kelir）：米黄屏布 + 中央 gunungan 树纹山形 + 油灯光晕。
// 皮影鹈鹕与皮影自行车 = 镂空皮革偶（铆钉关节、花纹透孔）+ 两根竹操纵杆 + 一根中央支柱，
// 旁边一份淡褐投影副本。车把小灯的暖光晕随"通电"轻微呼吸。
// 梗：第2小节（local 2.0–3.9）油灯被风吹晃——火焰歪、光晕变暗变橙、皮影与投影同时大幅摆动。
// 本格时间量化到 8fps：const q = Math.floor(local*8)/8，之后所有画面状态只用 q（复古顿挫）。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';
import { SCENES_START, SCENE_DUR } from '../beat/timeline.js';

const IDX = 9;                                  // scene10 = 第 10 版块（index 9）
const SCENE_START = SCENES_START + IDX * SCENE_DUR;   // = 59

// ---------- 8fps 量化（硬约束：画面状态只依赖 q；镜头由主调度控制，不受影响） ----------
export const Q8 = (local) => Math.floor(local * 8) / 8;

// ---------- 调色 ----------
const SCR = { base: '#e9d7a8', mottle: '#d8bf8a', grain: '#7a5f33' };   // 屏布米黄
const LED = '#3b2410';                          // 皮革深棕（主偶）
const LED2 = 'rgba(64,40,18,0.92)';
const HOLE = 'rgba(249,224,156,0.9)';           // 透孔里的灯光
const RIVET = '#8a5a26';                        // 铜铆钉
const WOOD = '#6d4a20';                         // 竹竿/支柱
const PROJ = 'rgba(107,72,36,';                 // 投影前缀（淡褐剪影）
const GUNU = 'rgba(122,86,44,';                 // gunungan 纹样

const rnd = (i) => K.hash1(i * 4.27 + 2.11);

// ---------- 风吹窗口（落在第2小节；3.875 后严格归零 → 6.0 干净退出） ----------
// 频率刻意取非整/非半整数：在 8fps 网格上永不重相位 → 摆动的"顿挫感"看得见。
function blow(q) {
  if (q < 2.0 || q >= 3.875) return 0;
  const u = (q - 2.0) / 1.875;
  return Math.sin(Math.PI * Math.pow(u, 0.85));  // 0→1→0 阵风包络
}
const tiltOf = (q) => blow(q) * 0.115 * Math.sin(K.TAU * 2.13 * (q - 2));   // 偶体摆角
const flickOf = (q) => blow(q) * Math.sin(K.TAU * 3.37 * (q - 2) + 1.1);    // 光晕乱闪量

// ---------- 通用小件 ----------
function rivet(ctx, x, y, r, color = RIVET) {
  ctx.save();
  ctx.fillStyle = '#241105';
  ctx.beginPath(); ctx.arc(x, y, r, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, r * 0.55);
  ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, K.TAU); ctx.stroke();
  ctx.restore();
}
// 针孔纹（cethik）：沿折线等距小孔
function cethik(ctx, pts, step, r, color) {
  ctx.save(); ctx.fillStyle = color;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    const L = Math.hypot(dx, dy);
    const n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) {
      const f = (acc + (k + 0.5) * (L / n));
      const u = L > 0 ? (acc + (k + 0.5) * (L / n)) : 0;
      const x = pts[i - 1][0] + dx * (u / L), y = pts[i - 1][1] + dy * (u / L);
      ctx.beginPath(); ctx.arc(x, y, r, 0, K.TAU); ctx.fill();
    }
    acc += L;
  }
  ctx.restore();
}
// 菱形透孔（皮革花纹单位）
function lozenge(ctx, x, y, w, h, color) {
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// ---------- 皮影自行车（镂空轮 + 铆钉枢纽） ----------
// mode: 'leather' 屏内主偶 / 'proj' 投影 / 'road' 路上（被油灯照亮的暖褐皮革）
function pal(mode) {
  if (mode === 'proj') return { body: PROJ + '0.85)', far: PROJ + '0.6)', hole: 'rgba(232,206,150,0.55)', rivet: 'rgba(120,86,44,0.6)', line: PROJ + '0.85)' };
  if (mode === 'road') return { body: 'rgba(122,74,26,0.96)', far: 'rgba(96,58,22,0.7)', hole: 'rgba(255,206,120,0.95)', rivet: '#c8892f', line: 'rgba(122,74,26,0.96)' };
  return { body: LED2, far: 'rgba(64,40,18,0.55)', hole: HOLE, rivet: RIVET, line: LED2 };
}
function bike(ctx, st, mode) {
  const C = pal(mode);
  ctx.save();
  ctx.lineCap = 'round';
  const body = C.body;
  for (const w of [st.wheelRear, st.wheelFront]) {
    ctx.strokeStyle = body; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, K.TAU); ctx.stroke();
    ctx.lineWidth = 5;                              // 车条=皮革辐条，缝里透光
    for (let i = 0; i < 8; i++) {
      const a = w.a + (i / 8) * K.TAU;
      ctx.beginPath();
      ctx.moveTo(w.x + Math.cos(a) * 9, w.y + Math.sin(a) * 9);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 5), w.y + Math.sin(a) * (w.r - 5));
      ctx.stroke();
    }
    if (mode !== 'proj') {                          // 轮心铆钉 + 缝间透孔
      for (let i = 0; i < 8; i++) {
        const a = w.a + ((i + 0.5) / 8) * K.TAU;
        ctx.fillStyle = C.hole;
        ctx.beginPath(); ctx.arc(w.x + Math.cos(a) * (w.r * 0.62), w.y + Math.sin(a) * (w.r * 0.62), 3, 0, K.TAU); ctx.fill();
      }
      rivet(ctx, w.x, w.y, 6, C.rivet);
    }
  }
  ctx.strokeStyle = body; ctx.lineWidth = 8;
  for (const [a, b] of st.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.lineWidth = 7;                                // 曲柄+脚踏
  ctx.beginPath(); ctx.moveTo(st.pedalL.x, st.pedalL.y); ctx.lineTo(st.crank.x, st.crank.y); ctx.lineTo(st.pedalR.x, st.pedalR.y); ctx.stroke();
  if (mode !== 'proj') {
    rivet(ctx, st.crank.x, st.crank.y, 6, C.rivet); // 五通铆钉
    rivet(ctx, st.seat.x, st.seat.y, 5, C.rivet);
    rivet(ctx, st.bars.x, st.bars.y, 5, C.rivet);   // 车头铆钉
    rivet(ctx, st.pedalL.x, st.pedalL.y, 3.6, C.rivet); rivet(ctx, st.pedalR.x, st.pedalR.y, 3.6, C.rivet);
  }
  ctx.restore();
}

// ---------- 皮影鹈鹕（侧身夸张：长颈、大嘴带喉囊、极长细臂、铆钉关节、头冠） ----------
function pelican(ctx, st, mode) {
  const C = pal(mode);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const bodyCx = st.hip.x + 8, bodyCy = st.hip.y - 34;
  const body = C.body;
  // 远侧臂（皮影侧身：后臂淡一档）
  ctx.strokeStyle = C.far; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bodyCx + 10, bodyCy - 4);
  ctx.lineTo(bodyCx + 46, bodyCy + 16); ctx.lineTo(st.bars.x - 4, st.bars.y + 5); ctx.stroke();
  // 腿：髋→膝→脚踏（膝/踝铆钉）
  ctx.strokeStyle = body; ctx.lineWidth = 6.5;
  for (const [ped, knee] of [[st.pedalR, st.kneeR], [st.pedalL, st.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(st.hip.x, st.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
    if (mode !== 'proj') rivet(ctx, knee.x, knee.y, 4.6, C.rivet);
  }
  // 尾羽
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(st.tail.x, st.tail.y); ctx.lineTo(st.tail.x - 34, st.tail.y - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(st.tail.x, st.tail.y + 7); ctx.lineTo(st.tail.x - 36, st.tail.y + 3); ctx.stroke();
  // 颈 + 头 + 大嘴（皮影侧身：上喙长直、喉囊与喙合成一枚实心皮革楔，缝里透光）
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(bodyCx + 30, bodyCy - 26);
  ctx.quadraticCurveTo(st.neck.x - 16, st.neck.y + 24, st.head.x - 8, st.head.y + 4); ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(st.head.x, st.head.y, 14, 0, K.TAU); ctx.fill();
  // 嘴+喉囊：实心楔（不是开口环 → 不再读成马头）
  ctx.beginPath();
  ctx.moveTo(st.head.x + 6, st.head.y - 9);
  ctx.quadraticCurveTo(st.head.x + 56, st.head.y - 8, st.bill.x + 8, st.bill.y - 3);   // 上喙（长、微下垂）
  ctx.quadraticCurveTo(st.throat.x + 6, st.throat.y + 8, st.head.x + 4, st.head.y + 16); // 喉囊下缘
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = body; ctx.lineWidth = 4;                                            // 喙缝（闭合的深色线）
  ctx.beginPath(); ctx.moveTo(st.head.x + 8, st.head.y - 2);
  ctx.quadraticCurveTo(st.head.x + 56, st.head.y + 1, st.bill.x + 6, st.bill.y - 2); ctx.stroke();
  if (mode !== 'proj') {                                          // 喉囊透孔（镂空证据）
    for (let i = 0; i < 4; i++) lozenge(ctx, st.head.x + 22 + i * 16, st.head.y + 13 + Math.sin(i * 0.9) * 3, 2.6, 4.4, C.hole);
  }
  // 头冠（wayang 细尖冠：小而直，向后收）
  ctx.beginPath();
  ctx.moveTo(st.head.x - 5, st.head.y - 11);
  ctx.quadraticCurveTo(st.head.x - 17, st.head.y - 21, st.head.x - 13, st.head.y - 31);
  ctx.quadraticCurveTo(st.head.x - 9, st.head.y - 19, st.head.x + 2, st.head.y - 13);
  ctx.closePath(); ctx.fill();
  // 身体（皮革块 + 内圈镂空花纹）
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(bodyCx, bodyCy, 74, 46, -0.12, 0, K.TAU); ctx.fill();
  if (mode !== 'proj') {
    ctx.strokeStyle = mode === 'road' ? 'rgba(70,40,12,0.9)' : 'rgba(36,20,8,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(bodyCx, bodyCy, 63, 36, -0.12, 0, K.TAU); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(bodyCx, bodyCy, 60, 33, -0.12, 0, K.TAU); ctx.clip();
    for (let ry = -1; ry <= 1; ry++)                                  // 菱形透孔网格
      for (let rx = -3; rx <= 3; rx++)
        lozenge(ctx, bodyCx + rx * 18 + (ry % 2) * 9, bodyCy + ry * 17, 4.6, 7.4, C.hole);
    ctx.restore();
    // 翅（一片皮革翅，羽缝透光 + 针孔纹）
    ctx.fillStyle = mode === 'road' ? 'rgba(104,62,22,0.95)' : 'rgba(52,32,14,0.95)';
    ctx.beginPath(); ctx.ellipse(bodyCx - 6, bodyCy - 6, 44, 24, -0.35, 0, K.TAU); ctx.fill();
    cethik(ctx, [[bodyCx - 44, bodyCy - 12], [bodyCx - 10, bodyCy - 22], [bodyCx + 30, bodyCy - 14]], 9, 2.2, C.hole);
    // 近侧臂：肩→肘→腕（皮影的极长细臂），肘腕铆钉
    ctx.strokeStyle = body; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(bodyCx + 18, bodyCy - 8);
    ctx.lineTo(bodyCx + 52, bodyCy + 22); ctx.lineTo(st.wingTip.x, st.wingTip.y); ctx.stroke();
    rivet(ctx, bodyCx + 18, bodyCy - 8, 5.4, C.rivet);
    rivet(ctx, bodyCx + 52, bodyCy + 22, 4.8, C.rivet);
    rivet(ctx, st.wingTip.x, st.wingTip.y, 4, C.rivet);
    // 眼：皮影的"眼"=一个透光针孔
    ctx.fillStyle = C.hole;
    ctx.beginPath(); ctx.arc(st.head.x + 2, st.head.y - 3, 2.6, 0, K.TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- 操纵杆（tuding：细竹竿，铰接于手与颈/胸，随风摆角旋转） ----------
function rods(ctx, st, tilt, wood = WOOD) {
  const lean = -0.05 + tilt * 1.2;               // 静止时本就有自然斜度
  function rod(bx, by, a0, L0) {
    const a = a0 + lean;
    const dx = Math.cos(a), dy = Math.sin(a);
    let L = L0;                                   // 裁到屏内（不穿出底沿）
    if (dy > 0.05) L = Math.min(L, (692 - by) / dy);
    if (dx > 0.05) L = Math.min(L, (994 - bx) / dx);
    L = Math.max(46, L);
    K.penLine(ctx, bx - dx * 8, by - dy * 8, bx + dx * L, by + dy * L, { color: WOOD, width: 3.6, amp: 0.9, seed: bx + by, passes: 1 });
    for (let t = 26; t < L - 8; t += 34)          // 竹节
      K.penLine(ctx, bx + dx * t - dy * 3.4, by + dy * t + dx * 3.4, bx + dx * t + dy * 3.4, by + dy * t - dx * 3.4,
        { color: '#4c3112', width: 1.6, amp: 0.4, seed: t, passes: 1 });
    rivet(ctx, bx, by, 3.4, '#5d3f1b');           // 铰接点
  }
  const bodyCx = st.hip.x + 8, bodyCy = st.hip.y - 34;
  rod(st.wingTip.x, st.wingTip.y, 1.12, 215);                       // 手杆
  rod(st.neck.x - 26, st.neck.y + 30, 1.32, 205);                   // 颈/胸杆
}

// ---------- gunungan（树纹山形：对称尖叶 + 扇贝边 + 中央山门 + 针孔边饰） ----------
function gunungan(ctx, a) {
  if (a <= 0.01) return;
  const CX = 500, apex = 118, base = 688;
  // 叶形宽度：中腰鼓、上下收尖；沿边加扇贝凸（wayang 轮廓的锯齿火焰边）
  const halfW = (y, scallop) => {
    const t = (y - apex) / (base - apex);
    const w = 106 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.9);
    return w + (scallop ? 5.5 * Math.abs(Math.sin(y * 0.105)) * Math.sin(Math.PI * t) : 0);
  };
  const side = (sgn, scallop) => {
    const pts = [];
    for (let i = 0; i <= 44; i++) {
      const y = apex + (base - apex) * (i / 44);
      pts.push([CX + sgn * halfW(y, scallop), y]);
    }
    return pts;
  };
  ctx.save(); ctx.globalAlpha = a;
  const trace = (scallop) => {
    ctx.beginPath();
    const R = side(1, scallop), L = side(-1, scallop);
    R.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = L.length - 1; i >= 0; i--) ctx.lineTo(L[i][0], L[i][1]);
    ctx.closePath();
  };
  trace(false);
  ctx.fillStyle = GUNU + '0.16)'; ctx.fill();
  ctx.strokeStyle = GUNU + '0.55)'; ctx.lineWidth = 3; trace(true); ctx.stroke();
  // 内圈双描线（剪贴簿感）
  ctx.save(); ctx.strokeStyle = GUNU + '0.35)'; ctx.lineWidth = 1.6;
  ctx.save(); ctx.translate(CX, 0); ctx.scale(0.9, 0.93); ctx.translate(-CX, 42); trace(false); ctx.stroke(); ctx.restore();
  ctx.clip();
  // 边饰针孔双排（沿扇贝边内侧）
  const edgeL = side(-1, false).filter((_, i) => i % 2 === 0);
  const edgeR = side(1, false).filter((_, i) => i % 2 === 0);
  ctx.fillStyle = GUNU + '0.5)';
  for (const [x, y] of edgeL.concat(edgeR)) { ctx.beginPath(); ctx.arc(x + (x < CX ? 8 : -8), y, 2.6, 0, K.TAU); ctx.fill(); }
  // 树身 + 对称枝纹
  ctx.strokeStyle = GUNU + '0.45)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(CX, 200); ctx.lineTo(CX, 596); ctx.stroke();
  ctx.lineWidth = 2.6;
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y0 = 272 + i * 76;
      ctx.beginPath(); ctx.moveTo(CX, y0);
      ctx.quadraticCurveTo(CX + sgn * (46 + i * 8), y0 - 26, CX + sgn * (70 + i * 10), y0 + 6);
      ctx.stroke();
    }
  }
  // 中央山门（gapura）
  ctx.strokeStyle = GUNU + '0.6)'; ctx.lineWidth = 4;
  ctx.strokeRect(CX - 46, 464, 92, 140);
  ctx.beginPath(); ctx.moveTo(CX - 30, 604); ctx.lineTo(CX - 30, 516);
  ctx.quadraticCurveTo(CX, 482, CX + 30, 516); ctx.lineTo(CX + 30, 604); ctx.stroke();
  // 叶内散点花纹
  for (let i = 0; i < 30; i++) {
    const x = CX + (rnd(i) - 0.5) * 300, y = 220 + rnd(i * 3 + 1) * 380;
    if (Math.abs(x - CX) < 56 && y > 448) continue;
    lozenge(ctx, x, y, 3.4, 5.6, GUNU + '0.32)');
  }
  ctx.restore();
  ctx.restore();
}

// ---------- 油灯（pelita：黄铜灯盏 + 火焰，第2小节被风吹晃） ----------
function oilLamp(ctx, q) {
  const b = blow(q), fl = flickOf(q);
  const lx = 872, ly = 640;
  ctx.save();
  // 灯盏
  ctx.fillStyle = '#4a3212';
  ctx.beginPath(); ctx.ellipse(lx, ly, 30, 12, 0, 0, K.TAU); ctx.fill();
  ctx.fillRect(lx - 5, ly + 8, 10, 22);
  ctx.beginPath(); ctx.ellipse(lx, ly + 34, 20, 7, 0, 0, K.TAU); ctx.fill();
  // 火焰：随风歪 + 8fps 抖动变矮
  const tilt = -tiltOf(q) * 1.6 + fl * 0.12;
  const hgt = 44 * (1 - 0.3 * b + 0.06 * Math.sin(K.TAU * 5.1 * q));
  ctx.translate(lx, ly - 8); ctx.rotate(tilt);
  const fg = ctx.createLinearGradient(0, 0, 0, -hgt);
  fg.addColorStop(0, b > 0.3 ? 'rgba(255,150,40,0.95)' : 'rgba(255,206,110,0.95)');
  fg.addColorStop(1, 'rgba(255,120,20,0.12)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-9, -hgt * 0.72, 0, -hgt);
  ctx.quadraticCurveTo(9, -hgt * 0.7, 11, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,200,0.9)';
  ctx.beginPath(); ctx.ellipse(0, -hgt * 0.28, 4.5, hgt * 0.24, 0, 0, K.TAU); ctx.fill();
  ctx.restore();
  return { fx: lx + Math.sin(tilt) * -hgt * 0.7, fy: ly - 8 - Math.cos(tilt) * hgt * 0.7, b };
}

// ---------- 舞台（鹈鹕+车+投影+杆；摆角/投影随 q） ----------
const STAGE_S = 1.24;                          // 面板里的戏台偶比路上骨骼大一档（皮影近屏显大）
function stage(ctx, st, q, mode, opt = {}) {
  const b = blow(q);
  const tilt = tiltOf(q) * (mode === 'proj' ? 1.45 : 1);   // 投影摆得比本偶大（光源在晃）
  // 光在右下 → 投影朝左上分离（偏移不够大就会被读成"第二辆车"）
  const ox = mode === 'proj' ? -(46 + b * 30) : 0;
  const oy = mode === 'proj' ? -(26 + b * 14) : 0;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.translate(500, 698); ctx.scale(STAGE_S, STAGE_S); ctx.rotate(tilt); ctx.translate(-500, -698);   // 放大 + 以轮底为支点摆
  if (mode === 'proj') ctx.globalAlpha = 0.30;
  bike(ctx, st, mode);
  pelican(ctx, st, mode);
  if (mode === 'leather' && !opt.noRods) rods(ctx, st, tilt);
  ctx.restore();
}

// ---------- 面板：灯屏 ----------
export function draw(ctx, local, global, meta, env = {}) {
  const q = Q8(local);                                  // ★ 8fps 量化：之后状态全用 q
  const b = blow(q);
  const enter = K.easeOut(K.clamp(q / 1.6, 0, 1));      // 0–2：布景+偶升起（dalang 摆场）

  // 屏布底
  K.ground(ctx, 1000, 1000, { base: SCR.base, mottle: SCR.mottle, mottleA: 0.30, grain: SCR.grain, grainA: 0.05, seed: 61 });
  // 织纹（横竖布丝）
  ctx.save(); ctx.strokeStyle = 'rgba(150,116,60,0.10)'; ctx.lineWidth = 1;
  for (let y = 20; y < 1000; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); }
  ctx.restore();

  const st = pose(SCENE_START + q);
  const lamp = oilLampGlowPos(q);

  // 油灯光晕（在偶之后 → 透孔才亮）；风吹时变暗变橙
  const glow = ctx.createRadialGradient(lamp.fx, lamp.fy, 40, lamp.fx, lamp.fy, 640);
  const ga = (0.42 + 0.05 * Math.sin(K.TAU * 1.7 * q)) * (1 - 0.45 * b);
  glow.addColorStop(0, b > 0.25 ? `rgba(255,170,60,${ga})` : `rgba(255,214,130,${ga})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 1000, 1000);

  // gunungan + 台沿 + 边饰
  gunungan(ctx, enter);
  ctx.fillStyle = 'rgba(58,38,16,0.8)'; ctx.fillRect(0, 700, 1000, 16);          // 蕉木台沿
  cethik(ctx, [[8, 708], [992, 708]], 20, 2.6, HOLE);
  ctx.save(); ctx.globalAlpha = 0.5;
  cethik(ctx, [[70, 40], [930, 40]], 26, 3, GUNU + '0.5)');
  ctx.restore();

  // 支柱（debog：偶立于中央硬杆，随摆；与戏台偶同一缩放）
  ctx.save();
  ctx.translate(500, 698); ctx.scale(STAGE_S, STAGE_S); ctx.rotate(tiltOf(q)); ctx.translate(-500, -698);
  ctx.globalAlpha = enter;
  K.penLine(ctx, st.cx, 440, st.cx, 702, { color: WOOD, width: 6, amp: 1, seed: 5, passes: 1 });
  ctx.restore();

  // 投影副本（淡褐剪影，偏移+摆幅更大），再画皮革主偶
  ctx.save(); ctx.globalAlpha = enter; stage(ctx, st, q, 'proj'); ctx.restore();
  ctx.save(); ctx.globalAlpha = enter; stage(ctx, st, q, 'leather'); ctx.restore();

  // 车把小灯："通电"暖光晕轻微呼吸（8fps 量化呼吸）
  const lampP = handleLamp(st);
  const ba = 0.30 + 0.10 * Math.sin(K.TAU * 1.25 * q) - 0.12 * b;
  const bg = ctx.createRadialGradient(lampP.x, lampP.y, 2, lampP.x, lampP.y, 96);
  bg.addColorStop(0, `rgba(255,230,160,${Math.max(0.05, ba)})`); bg.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.save(); ctx.globalAlpha = enter; ctx.fillStyle = bg;
  ctx.fillRect(lampP.x - 96, lampP.y - 96, 192, 192);
  ctx.fillStyle = '#3a2408';
  ctx.beginPath(); ctx.arc(lampP.x, lampP.y, 7, 0, K.TAU); ctx.fill();
  ctx.fillStyle = `rgba(255,240,190,${0.75 - 0.2 * b})`;
  ctx.beginPath(); ctx.arc(lampP.x, lampP.y, 4, 0, K.TAU); ctx.fill();
  ctx.restore();

  // 灯本身（右下，偶之后）
  ctx.save(); ctx.globalAlpha = enter; oilLamp(ctx, q); ctx.restore();

  // 风：几缕横扫的风纹（只在吹的窗口里）
  if (b > 0.02) {
    ctx.save(); ctx.globalAlpha = 0.22 * b; ctx.strokeStyle = '#8a5f2e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x0 = 130 + i * 190 + ((q * (170 + i * 46)) % 1200) - 220;
      const y0 = 180 + i * 150;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + 60, y0 - 12, x0 + 120, y0 - 2); ctx.stroke();
    }
    ctx.restore();
  }

  // 起风整屏压暗 + 偏橙
  if (b > 0.01) {
    ctx.fillStyle = `rgba(214,120,30,${0.10 * b})`; ctx.fillRect(0, 0, 1000, 1000);
    ctx.fillStyle = `rgba(46,24,6,${0.12 * b})`; ctx.fillRect(0, 0, 1000, 1000);
  }

  // 屏面做旧 + 暖暗角
  K.paperGrain(ctx, 1000, 1000, 0.05, 71, true, 2200);
  K.vignette(ctx, 1000, 1000, 0.34, 'rgba(74,44,10,');
  if (env.thumb) { ctx.fillStyle = 'rgba(30,15,8,0.12)'; ctx.fillRect(0, 0, 1000, 1000); }
}
// 光晕中心 = 火焰尖（与 oilLamp 同一确定性公式，供 draw 取焦点用）
function oilLampGlowPos(q) {
  const b = blow(q), fl = flickOf(q);
  const lx = 872, ly = 640;
  const tilt = -tiltOf(q) * 1.6 + fl * 0.12;
  const hgt = 44 * (1 - 0.3 * b + 0.06 * Math.sin(K.TAU * 5.1 * q));
  return { fx: lx - Math.sin(tilt) * hgt * 0.7, fy: ly - 8 - Math.cos(tilt) * hgt * 0.7 };
}
function handleLamp(st) { return { x: st.bars.x + 10, y: st.bars.y - 24 }; }

// ---------- rig：路上鹈鹕 = 皮影剪影（同一 8fps 量化；支柱拖在身后=被挑着的偶） ----------
export function rig(ctx, t, _st) {
  const local = t - SCENE_START;
  const q = Q8(local);                                  // 同款 8fps 量化
  const st = pose(SCENE_START + q);
  ctx.save();
  ctx.translate(500, 698); ctx.rotate(tiltOf(q)); ctx.translate(-500, -698);
  const bodyCx = st.hip.x + 8;
  K.penLine(ctx, bodyCx, st.hip.y - 20, bodyCx, 700, { color: 'rgba(196,140,66,0.85)', width: 5, amp: 1, seed: 9, passes: 1 }); // 身后支柱
  bike(ctx, st, 'road');
  pelican(ctx, st, 'road');
  rods(ctx, st, tiltOf(q), 'rgba(196,140,66,0.9)');
  ctx.restore();
}

export const title = null;
