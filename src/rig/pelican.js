// 鹈鹕 + 自行车骨骼木偶：pose(t) 只算点位，不画任何东西。
// 各版块拿同一套点位自己决定笔法 → 换画风时动作连续，造型随风格变。
// 约定：场景坐标 1000×1000，地面 y=700，鹈鹕朝右行进。

export const WHEEL_R = 78;
export const GROUND_Y = 700;
export const CRANK_R = 34;
export const PEDAL_CIRC = 2 * Math.PI * WHEEL_R * 2.4; // 视觉齿比：一圈蹬 ≈ 2 拍，轮子滚得好看

// t 秒 → 骨架。wheelPhase: 脚踏相位（两拍一圈）。
export function pose(t, opts = {}) {
  const cadence = opts.cadence ?? 1;          // 脚踏一圈 = 1 秒（两拍）
  const s = t * cadence;
  const crankA = s * Math.PI * 2;             // 脚踏角
  const wheelA = s * Math.PI * 2 * 2.4;       // 车轮角（更快）
  const cx = 500, cy = GROUND_Y - WHEEL_R;    // 车架中心（画面里固定，位移交给镜头）

  const wheelRear = { x: cx - 118, y: cy, r: WHEEL_R, a: wheelA };
  const wheelFront = { x: cx + 118, y: cy, r: WHEEL_R, a: wheelA };
  const crank = { x: cx, y: cy + 8 };

  // 双脚（脚踏）：圆轨迹，前后错开半圈
  const pedalL = { x: crank.x + Math.cos(crankA) * CRANK_R, y: crank.y + Math.sin(crankA) * CRANK_R };
  const pedalR = { x: crank.x - Math.cos(crankA) * CRANK_R, y: crank.y - Math.sin(crankA) * CRANK_R };

  // 髋点：坐在车座上小幅起伏（每半拍一次，踩出节奏感）
  const bounce = Math.abs(Math.sin(crankA)) * 3;
  const seat = { x: cx - 26, y: cy - 92 - bounce };
  const hip = { x: seat.x, y: seat.y };

  // 颈/头：鹈鹕长颈随踩踏轻轻前探回弹（二次曲线，周期=一圈）
  const sway = Math.sin(crankA * 2) * 6;
  const neck = { x: cx + 34 + sway, y: cy - 168 - bounce };
  const head = { x: cx + 92 + sway * 1.6, y: cy - 208 - bounce * 0.6 };
  const bill = { x: head.x + 84, y: head.y + 6 };     // 大嘴前端（含喉囊）
  const throat = { x: head.x + 30, y: head.y + 34 };  // 喉囊下垂点

  // 车把与前叉
  const bars = { x: cx + 96, y: cy - 118 };
  const fork = { x: wheelFront.x, y: wheelFront.y };

  // 翅膀手：扶把，随起伏微动
  const wingTip = { x: bars.x + Math.cos(crankA + 0.4) * 4, y: bars.y - 8 + Math.sin(crankA) * 2 };

  // 双腿：髋→膝→脚踏（简易 IK：膝朝前弯）
  const kneeFor = (pedal) => ({
    x: (hip.x + pedal.x) / 2 + 26,
    y: (hip.y + pedal.y) / 2 + 6,
  });
  const kneeL = kneeFor(pedalL), kneeR = kneeFor(pedalR);

  // 尾羽点（风格化用）
  const tail = { x: hip.x - 60, y: seat.y - 22 + Math.sin(crankA * 2) * 3 };

  return {
    t, s, crankA, wheelA, cx, cy,
    wheelRear, wheelFront, crank, pedalL, pedalR,
    seat, hip, neck, head, bill, throat, bars, fork, wingTip,
    kneeL, kneeR, tail,
    frame: [ // 车架（钻石型）
      [wheelRear, seat], [wheelRear, crank], [seat, crank], [seat, bars],
      [bars, fork], [crank, bars], [wheelFront, fork],
    ],
  };
}

// 通用绘制：拿 pose 画一只"示意鹈鹕"（占位用；各版块会自己重写画法）
export function drawSkel(ctx, st, { outline = '#1c1a17', fill = null, width = 4, style = 'cartoon', spokeColor = null } = {}) {
  const s = pose(st);
  ctx.save();
  const wheel = (w) => {
    ctx.strokeStyle = outline; ctx.lineWidth = width;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.strokeStyle = spokeColor || outline; ctx.globalAlpha *= 0.75; ctx.lineWidth = Math.max(1, width * 0.45);
    for (let i = 0; i < 8; i++) {
      const a = w.a + (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w.x + Math.cos(a) * 8, w.y + Math.sin(a) * 8);
      ctx.lineTo(w.x + Math.cos(a) * (w.r - 4), w.y + Math.sin(a) * (w.r - 4));
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(w.x, w.y, 6, 0, Math.PI * 2); ctx.stroke();
  };
  wheel(s.wheelRear); wheel(s.wheelFront);

  // 车架
  ctx.strokeStyle = outline; ctx.lineWidth = width; ctx.lineCap = 'round';
  for (const [a, b] of s.frame) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // 曲柄+脚踏
  ctx.lineWidth = width * 0.9;
  ctx.beginPath(); ctx.moveTo(s.pedalL.x, s.pedalL.y); ctx.lineTo(s.crank.x, s.crank.y); ctx.lineTo(s.pedalR.x, s.pedalR.y); ctx.stroke();

  // 身体（椭球）
  const bodyCx = s.hip.x + 8, bodyCy = s.hip.y - 34;
  ctx.beginPath(); ctx.ellipse(bodyCx, bodyCy, 74, 46, -0.12, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.stroke();

  // 腿（髋→膝→脚踏）
  ctx.lineWidth = Math.max(2, width * 0.7);
  for (const [ped, knee] of [[s.pedalR, s.kneeR], [s.pedalL, s.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(s.hip.x, s.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }

  // 颈 + 头 + 大嘴（鹈鹕特征：长嘴+喉囊）
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(bodyCx + 30, bodyCy - 26);
  ctx.quadraticCurveTo(s.neck.x - 16, s.neck.y + 24, s.head.x - 8, s.head.y + 4);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(s.head.x, s.head.y, 14, 0, Math.PI * 2);
  if (fill) ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s.head.x + 8, s.head.y - 6);
  ctx.lineTo(s.bill.x, s.bill.y);
  ctx.quadraticCurveTo(s.throat.x + 16, s.throat.y + 16, s.head.x + 2, s.head.y + 14);
  ctx.stroke();
  // 眼
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(s.head.x + 2, s.head.y - 3, 2.4, 0, Math.PI * 2); ctx.fill();

  // 翅膀手 → 车把
  ctx.beginPath();
  ctx.moveTo(bodyCx + 18, bodyCy - 8);
  ctx.quadraticCurveTo(s.wingTip.x - 26, s.wingTip.y + 14, s.bars.x, s.bars.y);
  ctx.stroke();

  // 尾羽
  ctx.beginPath();
  ctx.moveTo(s.tail.x, s.tail.y); ctx.lineTo(s.tail.x - 30, s.tail.y - 10);
  ctx.moveTo(s.tail.x, s.tail.y + 6); ctx.lineTo(s.tail.x - 32, s.tail.y + 2);
  ctx.stroke();

  ctx.restore();
  return s;
}
