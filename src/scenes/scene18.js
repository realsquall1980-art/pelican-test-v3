// 18 蒸汽波（2010s）：整屏接管。
// 三件套：①透视网格地面——横向网线滚动量 = pose().crankA/TAU，即"脚踏蹬一圈、网格走一格"，
//   与轮速/脚踏相位严格绑定；②横纹切片落日；③低多边形棕榈 ×2。前景：大理石胸像（侧头旁观，
//   眼珠在第 2 小节转向鹈鹕）。梗：2.0–4.0 每 0.5s 一次"磁带跳针"——时间轴回卷 0.17s 再弹回，
//   共 4 次（确定性），网格/落日/鹈鹕一起回弹，3.75 之后恢复平滑推进。色调随 local 极缓慢变冷。
// 合规：假名「ペリカン テスト」为自造，无真实品牌/专辑封面。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

const VW = 1920, VH = 1080;
const HORIZON = 418;                      // 地平线：居中偏上
const VP = { x: 960, y: HORIZON };        // 网格消隐点
const SUN = { x: 1215, y: HORIZON - 6, r: 186 };
const BUST = { x: 318, y: 648 };          // 胸像头部中心
const TAU = K.TAU;

// ---------- 颜色工具（纯函数，禁外部素材） ----------
function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function mix(a, b, u) {
  const A = hex(a), B = hex(b);
  return `rgb(${Math.round(K.lerp(A[0], B[0], u))},${Math.round(K.lerp(A[1], B[1], u))},${Math.round(K.lerp(A[2], B[2], u))})`;
}
function rgba(c, a) { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

// ---------- 磁带跳针：时间轴回卷量 dt(local)，确定性，只在 2.0–4.0 生效 ----------
const STUTTER_A = 0.22;                   // 最大回卷秒数
function pulse(u) {                       // u∈[0,1) 单次跳针包络
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.35) return -STUTTER_A * K.easeOut(u / 0.35);       // 快速回退
  if (u < 0.62) return -STUTTER_A;                             // 卡在半路（跳针感）
  const v = (u - 0.62) / 0.38;                                // 弹回并轻微过冲
  return K.lerp(-STUTTER_A, 0, K.easeInOut(v)) + STUTTER_A * 0.32 * Math.sin(Math.PI * v);
}
function stutter(local) {
  let dt = 0, gain = 0;
  for (let k = 0; k < 4; k++) {                               // 4 次，间隔 0.5s
    const d = (local - (2.0 + k * 0.5)) / 0.25;
    const p = pulse(d);
    if (p) { dt += p * (k % 2 ? 0.85 : 1); gain = Math.max(gain, K.clamp(Math.abs(p) / STUTTER_A, 0, 1)); }
  }
  return { dt, gain };
}

// ---------- 天空 / 落日 ----------
function skyGrad(ctx, cool) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  const warm = ['#160c3a', '#5e2b93', '#c150b0', '#ff87ae', '#ffcf88'];
  const cold = ['#0f1140', '#3a3a90', '#7a6fc4', '#a9c8ea', '#dff3ff'];
  for (let i = 0; i < warm.length; i++) g.addColorStop(i / (warm.length - 1), mix(warm[i], cold[i], cool));
  return g;
}
function drawSun(ctx, sky, r0) {
  ctx.save();
  ctx.beginPath(); ctx.arc(SUN.x, SUN.y, r0, 0, TAU); ctx.clip();
  const g = ctx.createLinearGradient(0, SUN.y - r0, 0, SUN.y + r0);
  g.addColorStop(0, '#fff3a8'); g.addColorStop(0.45, '#ffb14e'); g.addColorStop(1, '#ff3f8e');
  ctx.fillStyle = g; ctx.fillRect(SUN.x - r0, SUN.y - r0, r0 * 2, r0 * 2);
  // 横纹切片：用同一条天空渐变填"缝隙" → 切口与天空完全同色
  ctx.fillStyle = sky;
  let y = SUN.y - r0 * 0.05, th = 3, gap = 26;
  while (y < SUN.y + r0) { ctx.fillRect(SUN.x - r0, y, r0 * 2, th); y += gap; th *= 1.55; gap *= 0.88; }
  ctx.restore();
  // 辉光
  const gg = ctx.createRadialGradient(SUN.x, SUN.y, r0 * 0.6, SUN.x, SUN.y, r0 * 2.1);
  gg.addColorStop(0, 'rgba(255,120,170,0.32)'); gg.addColorStop(1, 'rgba(255,120,170,0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(SUN.x, SUN.y, r0 * 2.1, 0, TAU); ctx.fill();
}

// ---------- 透视网格地面（横向线滚动 = 脚踏相位） ----------
function drawGrid(ctx, scroll, cool, glitch) {
  const H = VH - HORIZON;
  const g = ctx.createLinearGradient(0, HORIZON, 0, VH);
  g.addColorStop(0, mix('#3a1560', '#1d2a6e', cool));
  g.addColorStop(0.35, mix('#25094a', '#131a4d', cool));
  g.addColorStop(1, mix('#0d0322', '#070a28', cool));
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, VW, H);
  ctx.save(); ctx.beginPath(); ctx.rect(0, HORIZON, VW, H); ctx.clip();
  const lineA = mix('#ff5fd2', '#7fd8ff', cool * 0.8);
  const lineB = mix('#5ff3e6', '#9fb8ff', cool * 0.8);
  // 竖向：全部收敛到消隐点 VP
  ctx.lineWidth = 2.2;
  for (let i = -14; i <= 14; i++) {
    const bx = VP.x + i * 210 + i * i * 6;
    ctx.strokeStyle = i % 4 === 0 ? rgba(lineB, 0.55) : rgba(lineA, 0.5);
    ctx.beginPath(); ctx.moveTo(VP.x, VP.y); ctx.lineTo(bx, VH); ctx.stroke();
  }
  // 横向：等比深度循环 → 近疏远密；scroll 随脚踏相位单调增大 = 网线向观众滚来
  const NL = 16;
  for (let i = 0; i < NL; i++) {
    const d = ((i + scroll) % NL) / NL;
    const y = HORIZON + H * Math.pow(d, 2.25);
    const t = K.clamp(0.7 * d + 0.25, 0.25, 1);
    ctx.lineWidth = 1 + 2.4 * d;
    ctx.strokeStyle = rgba(lineA, 0.85 * t);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke();
    if (i % 4 === 0) {                                       // 青色副线
      ctx.lineWidth = 1 + 1.6 * d; ctx.strokeStyle = rgba(lineB, 0.5 * t);
      ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(VW, y + 3); ctx.stroke();
    }
  }
  // 跳针时地面额外横向错动（与画面回弹同时）
  if (glitch > 0.01) {
    ctx.fillStyle = rgba('#5ff3e6', 0.22 * glitch);
    for (let i = 0; i < 3; i++) {
      const yy = HORIZON + 60 + i * 190;
      ctx.fillRect((i % 2 ? -1 : 1) * 26 * glitch, yy, VW, 5 + i * 3);
    }
  }
  // 地平线亮边
  ctx.fillStyle = rgba('#ffe6f7', 0.75); ctx.fillRect(0, HORIZON - 2, VW, 3);
  ctx.restore();
}

// ---------- 低多边形棕榈（剪影） ----------
function palm(ctx, bx, by, h, flip, rim) {
  ctx.save(); ctx.translate(bx, by); ctx.scale(flip, 1);
  const seg = 5, tw = h * 0.055;
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    pts.push({ x: u * u * h * 0.30, y: -u * h, w: tw * (1 - 0.45 * u) });
  }
  ctx.fillStyle = '#25093c';
  ctx.beginPath();
  ctx.moveTo(pts[0].x - pts[0].w, 0);
  for (const p of pts) ctx.lineTo(p.x + p.w, p.y);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x - pts[i].w, pts[i].y);
  ctx.closePath(); ctx.fill();
  const top = pts[seg];
  // 叶：低多边形三角扇（6 片，无曲线）
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI * (0.06 + k * 0.145);
    const L = h * (0.44 + 0.14 * K.hash1(k * 3.1 + bx * 0.01));
    const mx = top.x + Math.cos(a) * L * 0.6, my = top.y + Math.sin(a) * L * 0.6 - h * 0.06;
    const ex = top.x + Math.cos(a + 0.30) * L, ey = top.y + Math.sin(a + 0.30) * L;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y); ctx.lineTo(mx, my - h * 0.035); ctx.lineTo(ex, ey);
    ctx.lineTo(mx, my + h * 0.03); ctx.closePath();
    ctx.fillStyle = k % 2 ? '#2c0c46' : '#1d0630'; ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.fillStyle = '#1d0630';
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(top.x + 10 + k * 13, top.y + 14, 7, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ---------- 大理石胸像（明暗几块面，非照片感） ----------
function bust(ctx, gaze, lookAt) {
  const { x, y } = BUST;
  ctx.save();
  // 基座
  ctx.fillStyle = '#3b2a52';
  ctx.beginPath(); ctx.moveTo(x - 178, VH); ctx.lineTo(x - 150, 905); ctx.lineTo(x + 150, 905); ctx.lineTo(x + 178, VH); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#553f70'; ctx.fillRect(x - 162, 886, 324, 22);
  ctx.fillStyle = '#2a1d3c'; ctx.fillRect(x - 162, 908, 324, 6);
  // 肩 / 胸（三块面）
  ctx.fillStyle = '#cfc3dd';
  ctx.beginPath(); ctx.moveTo(x - 156, 900); ctx.quadraticCurveTo(x - 150, 782, x - 52, 742);
  ctx.lineTo(x + 58, 742); ctx.quadraticCurveTo(x + 152, 782, x + 158, 900); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a898bd';
  ctx.beginPath(); ctx.moveTo(x + 16, 742); ctx.lineTo(x + 58, 742);
  ctx.quadraticCurveTo(x + 152, 782, x + 158, 900); ctx.lineTo(x + 44, 900); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eee7f6';
  ctx.beginPath(); ctx.moveTo(x - 150, 880); ctx.quadraticCurveTo(x - 96, 800, x - 24, 786);
  ctx.quadraticCurveTo(x - 60, 860, x - 66, 896); ctx.closePath(); ctx.fill();
  // 颈
  ctx.fillStyle = '#ddd2e9'; ctx.beginPath(); ctx.moveTo(x - 40, 752); ctx.lineTo(x + 44, 752); ctx.lineTo(x + 40, 672); ctx.lineTo(x - 38, 672); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b3a2c6'; ctx.beginPath(); ctx.moveTo(x + 14, 752); ctx.lineTo(x + 44, 752); ctx.lineTo(x + 40, 672); ctx.lineTo(x + 12, 672); ctx.closePath(); ctx.fill();
  // 头（随 gaze 微微侧头）
  ctx.translate(x, y); ctx.rotate(-0.055 * gaze);
  const HY = 108, HX = 84;
  ctx.fillStyle = '#ece5f5';
  ctx.beginPath(); ctx.ellipse(0, 0, HX, HY, 0, 0, TAU); ctx.fill();               // 亮面
  ctx.fillStyle = '#c6b8d6';
  ctx.beginPath(); ctx.ellipse(26, 8, HX * 0.62, HY * 0.94, 0, 0, TAU); ctx.fill();  // 暗面
  ctx.fillStyle = '#a190b8';
  ctx.beginPath(); ctx.moveTo(46, -30); ctx.lineTo(78, -6); ctx.lineTo(52, 60); ctx.lineTo(30, 40); ctx.closePath(); ctx.fill();
  // 头发：低多边形卷发块
  ctx.fillStyle = '#6d5b88';
  ctx.beginPath(); ctx.moveTo(-HX + 6, -30); ctx.quadraticCurveTo(-HX + 4, -HY - 22, 0, -HY - 20);
  ctx.quadraticCurveTo(HX - 4, -HY - 22, HX - 6, -26);
  ctx.lineTo(HX - 26, -46); ctx.lineTo(40, -70); ctx.lineTo(6, -56); ctx.lineTo(-34, -74); ctx.lineTo(-62, -44); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.16 + i * 0.17);
    ctx.beginPath(); ctx.arc(Math.cos(a) * (HX - 16), -HY * 0.62 + Math.sin(a) * 22, 15, 0, TAU); ctx.fill();
  }
  // 鼻（一个亮面 + 一个侧影面）
  ctx.fillStyle = '#f4eefb';
  ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(10, 26); ctx.lineTo(-14, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9d8ab2';
  ctx.beginPath(); ctx.moveTo(10, 26); ctx.lineTo(26, 30); ctx.lineTo(-2, 38); ctx.lineTo(-14, 30); ctx.closePath(); ctx.fill();
  // 嘴（古典雕塑：一条缝）
  ctx.strokeStyle = '#8a76a2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 56); ctx.quadraticCurveTo(-4, 62, 24, 54); ctx.stroke();
  // 眼：眼眶 + 眼球 + 瞳孔朝 lookAt 转向（左右眼完全对称，避免被读成错位）
  const dx = lookAt.x - (x + BUST_OFF), dy = lookAt.y - y;
  const len = Math.hypot(dx, dy) || 1;
  const px = (dx / len) * 15 * gaze, py = (dy / len) * 9 * gaze;
  for (const s of [-1, 1]) {
    const ex = s * 34, ey = -8;
    ctx.fillStyle = '#f7f3fb';
    ctx.beginPath(); ctx.ellipse(ex, ey, 19, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6f5f86';
    ctx.beginPath(); ctx.arc(ex + px, ey + py, 8.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#efe9f6';
    ctx.beginPath(); ctx.arc(ex + px - 3, ey + py - 3, 2.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8e7ba6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ex, ey, 19, 11, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex - 20, ey - 8); ctx.quadraticCurveTo(ex, ey - 17, ex + 20, ey - 8); ctx.stroke();
  }
  // 边缘冷光（蒸汽波打光）
  ctx.strokeStyle = 'rgba(255,110,205,0.55)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(0, 0, HX, HY, 0, Math.PI * 0.52, Math.PI * 1.05); ctx.stroke();
  ctx.strokeStyle = 'rgba(95,243,230,0.45)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(0, 0, HX + 5, HY + 5, 0, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
}
const BUST_OFF = 0;   // 眼珠视线起点的水平补偿（保留常量便于调参）

// ---------- 鹈鹕：霓虹描边 + 平涂 ----------
function pelican(ctx, local, pg, cool) {
  const p = pose(pg);
  const enter = K.easeOut(K.clamp(local / 1.3, 0, 1));
  const exit = K.easeInOut(K.clamp((local - 4.5) / 1.4, 0, 1));
  const x = K.lerp(VW * 0.10, VW * 0.545, enter) + exit * VW * 0.62;
  const y = 946;
  // 2026-12-07：用户报障"鹈鹕占画面太小"——0.62→0.80（蒸汽波全景构图留白多，0.80 已够突出）
  const sc = 0.80;
  ctx.save();
  // 地面上的接触椭圆影（蒸汽波：品红辉光而非黑灰）
  ctx.fillStyle = 'rgba(20,2,40,0.5)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 150 * sc, 26 * sc, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,95,210,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 200 * sc, 34 * sc, 0, 0, TAU); ctx.fill();
  ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-500, -700);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const neon = mix('#ff4fd8', '#6fd6ff', cool * 0.7);
  const bodyA = '#f2fbff', bodyB = mix('#7fe3ff', '#9fb2ff', cool);
  const drawAll = (w, col, alpha) => {
    ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.fillStyle = 'transparent';
    for (const wl of [p.wheelRear, p.wheelFront]) {
      ctx.beginPath(); ctx.arc(wl.x, wl.y, wl.r, 0, TAU); ctx.stroke();
      ctx.save(); ctx.lineWidth = w * 0.42;
      for (let i = 0; i < 8; i++) {
        const a = wl.a + (i / 8) * TAU;
        ctx.beginPath(); ctx.moveTo(wl.x + Math.cos(a) * 10, wl.y + Math.sin(a) * 10);
        ctx.lineTo(wl.x + Math.cos(a) * (wl.r - 6), wl.y + Math.sin(a) * (wl.r - 6)); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.lineWidth = w;
    for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(p.pedalL.x, p.pedalL.y); ctx.lineTo(p.crank.x, p.crank.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(p.kneeR.x, p.kneeR.y); ctx.lineTo(p.pedalR.x, p.pedalR.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(p.kneeL.x, p.kneeL.y); ctx.lineTo(p.pedalL.x, p.pedalL.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.hip.x + 30, p.hip.y - 30);
    ctx.quadraticCurveTo(p.neck.x - 18, p.neck.y + 22, p.head.x - 8, p.head.y + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.hip.x + 18, p.hip.y - 10);
    ctx.quadraticCurveTo(p.wingTip.x - 28, p.wingTip.y + 16, p.bars.x, p.bars.y); ctx.stroke();
    ctx.globalAlpha = 1;
  };
  drawAll(26, neon, 0.16);            // 辉光层
  drawAll(11, neon, 1);               // 霓虹描边
  // 身体平涂
  const bg = ctx.createLinearGradient(0, p.hip.y - 90, 0, p.hip.y + 20);
  bg.addColorStop(0, bodyA); bg.addColorStop(1, bodyB);
  ctx.beginPath(); ctx.ellipse(p.hip.x + 8, p.hip.y - 34, 76, 48, -0.12, 0, TAU);
  ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = neon; ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 16, 0, TAU); ctx.fillStyle = bodyA; ctx.fill(); ctx.stroke();
  // 大嘴（铬色渐变，蒸汽波质感）
  const mg = ctx.createLinearGradient(p.head.x, p.head.y - 10, p.bill.x, p.throat.y + 16);
  mg.addColorStop(0, '#fdfdff'); mg.addColorStop(0.5, '#c9b8ff'); mg.addColorStop(1, '#ff8ec8');
  ctx.beginPath(); ctx.moveTo(p.head.x + 10, p.head.y - 8); ctx.lineTo(p.bill.x, p.bill.y);
  ctx.quadraticCurveTo(p.throat.x + 18, p.throat.y + 20, p.head.x + 2, p.head.y + 15); ctx.closePath();
  ctx.fillStyle = mg; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#20103a'; ctx.beginPath(); ctx.arc(p.head.x + 4, p.head.y - 4, 3.6, 0, TAU); ctx.fill();
  ctx.restore();
  return { x, y: y - 190 * sc };      // 交给胸像当视线目标
}

// ---------- 假名点缀 ----------
const JP_FONT = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic","PingFang SC",sans-serif';
function drawKana(ctx, cool) {
  const s = 'ペリカン テスト';
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = `700 74px ${JP_FONT}`;
  ctx.fillStyle = rgba('#5ff3e6', 0.85); ctx.fillText(s, 126 + 6, 138 + 5);   // 青错位=色差
  ctx.fillStyle = rgba(mix('#ff7ad9', '#bfe6ff', cool * 0.5), 0.96); ctx.fillText(s, 126, 138);
  ctx.font = `600 27px ${K.F.mono}`;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText('V A P O R W A V E', 130, 182);
  ctx.strokeStyle = 'rgba(255,120,214,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(130, 200); ctx.lineTo(560, 200); ctx.stroke();
  ctx.restore();
}

// ---------- 主体：把整幅画在 1920×1080 设计空间里画一遍 ----------
function paintWorld(ctx, local, global) {
  const { dt, gain } = stutter(local);
  const pg = global + dt;                       // 跳针 = 时间轴回卷（网格/轮子/鹈鹕一起退）
  const cool = K.clamp(local / 6, 0, 1) * 0.42; // 色调极缓慢变冷
  ctx.save();
  ctx.translate(dt * 78, dt * 105);             // 画面整体回弹位移（跳针可见）
  // 天空 + 落日
  const sky = skyGrad(ctx, cool);
  ctx.fillStyle = sky; ctx.fillRect(-40, -40, VW + 80, HORIZON + 40);
  drawSun(ctx, sky, SUN.r);
  // 远处云带（细横条，蒸汽波常见）
  ctx.fillStyle = rgba('#ffd7f0', 0.22);
  for (let i = 0; i < 4; i++) ctx.fillRect(0, 120 + i * 46 + dt * 20, VW, 4 + i * 2);
  // 透视网格（绑脚踏相位）
  const scroll = (pose(pg).crankA / TAU) * 1.0 + 0.0;
  drawGrid(ctx, scroll, cool, gain);
  // 左右两棵低多边形棕榈
  palm(ctx, 470, 830, 330, 1, 'rgba(255,120,214,0.55)');
  palm(ctx, 1706, 800, 300, -1, 'rgba(95,243,230,0.5)');
  // 鹈鹕
  const look = pelican(ctx, local, pg, cool);
  // 前景胸像（眼珠第 2 小节转向鹈鹕）
  const gaze = K.easeInOut(K.clamp((local - 2.0) / 0.8, 0, 1));
  bust(ctx, gaze, look);
  ctx.restore();
  drawKana(ctx, cool);
  // 扫描线 + 暗角（复古磁带/CRT 质感）
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#1b0630';
  for (let y = 0; y < VH; y += 4) ctx.fillRect(0, y, VW, 1.4);
  ctx.restore();
  if (gain > 0.01) {                             // 跳针瞬间的色差横带
    ctx.save(); ctx.globalAlpha = 0.3 * gain; ctx.fillStyle = '#5ff3e6';
    ctx.fillRect(-18 * gain, 300, VW, 8); ctx.fillRect(14 * gain, 612, VW, 6);
    ctx.globalAlpha = 0.16 * gain; ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(20 * gain, 452, VW, 10); ctx.restore();
  }
  K.vignette(ctx, VW, VH, 0.46, 'rgba(14,2,26,');
  // 6.0 干净退出：整幅压黑（主调度另有 0.04 淡出）
  const aout = K.clamp((local - 5.6) / 0.4, 0, 1);
  if (aout > 0) { ctx.fillStyle = `rgba(10,0,20,${aout * 0.9})`; ctx.fillRect(0, 0, VW, VH); }
}

export function takeover(ctx, local, global, env) {
  const W = env && env.VW ? env.VW : VW, H = env && env.VH ? env.VH : VH;
  ctx.save();
  ctx.fillStyle = '#0b0420'; ctx.fillRect(0, 0, W, H);
  ctx.scale(W / VW, H / VH);          // 设计空间 1920×1080 → 实际全屏
  paintWorld(ctx, local, global);
  ctx.restore();
}

// 面板内容（画廊缩略图 / Outro 用）：同一幅画等比放进 1000×1000
export function draw(ctx, local, global) {
  ctx.save();
  ctx.fillStyle = '#0b0420'; ctx.fillRect(0, 0, 1000, 1000);
  const s = 1000 / VW;
  ctx.translate(0, 500 - (VH * s) / 2); ctx.scale(s, s);
  paintWorld(ctx, local, global);
  ctx.restore();
}

// ---------- 标题卡（统一三件套：中文名+英文名+年代，主调度在 takeover 之上叠加） ----------
export const title = null;
