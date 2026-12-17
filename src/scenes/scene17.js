// 17 早期聊天窗口（2000s）：整屏接管。
// Win2000/XP 时代桌面聊天软件「拍拍泡泡 2004」（虚构）：渐变标题栏、3D 凸起边框、
// 绿色在线小人、系统宋体消息。窗口外是模糊桌面壁纸 + 任务栏（虚构）。
// 梗（全部踩强拍）：1.0 收到「在吗」；2.0 收到鹈鹕骑车动图（pose 骨骼，8fps 量化
// + 256 色抖点 + 放大锯齿）；2.5 我这边「发送中」转圈；3.0–4.0 顶部「对方正在输入…」
// 闪烁（省略号逐拍跳）；2.5 与 4.5 整窗「抖一抖」确定性位移两下。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

// ---------- 布局常量（1920×1080 屏幕空间） ----------
const WX = 250, WY = 64, WW = 1420, WH = 886;   // 主窗口
const TB = 42;                                   // 标题栏高
const LEFT_W = 300;                              // 联系人列表宽
const TOOL_H = 36, INPUT_H = 92, STAT_H = 26;    // 工具条 / 输入区 / 状态栏
const BODY_Y = WY + TB, BODY_H = WH - TB - TOOL_H - INPUT_H - STAT_H;

const FACE = '#d6d3ca';        // Win2000 灰白窗面
const TXT = K.F.serif;         // 系统宋体（Songti ≈ SimSun）
const UI = K.F.sans;

// ---------- 确定性窗口抖动：2.5 / 4.5 各抖一下 ----------
function shakeXY(local) {
  let dx = 0, dy = 0;
  for (const t0 of [2.5, 4.5]) {
    const u = local - t0;
    if (u >= 0 && u < 0.5) {
      const k = Math.floor(u * 12);                 // 12Hz 量化抖动
      const amp = 16 * (1 - u / 0.5);               // 衰减
      dx += (K.hash1(t0 * 997 + k) * 2 - 1) * amp;
      dy += (K.hash1(t0 * 997 + k + 61) * 2 - 1) * amp * 0.55;
    }
  }
  return [dx, dy];
}

// ---------- 3D 凸起边框（亮/暗描边两遍） ----------
function raisedRect(ctx, x, y, w, h, light = '#ffffff', dark = '#6d6a60') {
  ctx.fillStyle = FACE; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = light; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 1, y + h - 2); ctx.lineTo(x + 1, y + 1); ctx.lineTo(x + w - 2, y + 1); ctx.stroke();
  ctx.strokeStyle = dark;
  ctx.beginPath(); ctx.moveTo(x + 2, y + h - 2); ctx.lineTo(x + w - 2, y + h - 2); ctx.lineTo(x + w - 2, y + 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,116,106,0.8)'; ctx.lineWidth = 1;
  ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
}
// 凹陷边框（输入框/消息区）
function sunkenRect(ctx, x, y, w, h, fillC = '#ffffff') {
  ctx.fillStyle = fillC; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#7f7c72'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 1, y + h - 1); ctx.lineTo(x + 1, y + 1); ctx.lineTo(x + w - 1, y + 1); ctx.stroke();
  ctx.strokeStyle = '#f4f3ee';
  ctx.beginPath(); ctx.moveTo(x + 2, y + h - 2); ctx.lineTo(x + w - 2, y + h - 2); ctx.lineTo(x + w - 2, y + 2); ctx.stroke();
}

// 绿色在线小人（像素画，3px 单位）
function onlineDude(ctx, x, y, s, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x + s, y, s, s);            // 头
  ctx.fillRect(x, y + s * 1.5, s * 3, s);  // 肩
  ctx.fillRect(x + s * 0.5, y + s * 2.5, s * 2, s);
}

// ---------- 模糊桌面 + 任务栏（虚构） ----------
function desktop(ctx, VW, VH) {
  ctx.save();
  ctx.filter = 'blur(16px)';
  // 天空渐变壁纸（虚构「XP 式绿色山丘」）
  const g = ctx.createLinearGradient(0, -40, 0, VH);
  g.addColorStop(0, '#1d5fc0'); g.addColorStop(0.55, '#7cc0f2'); g.addColorStop(0.75, '#a8d878'); g.addColorStop(1, '#3e7d2c');
  ctx.fillStyle = g; ctx.fillRect(-40, -40, VW + 80, VH + 80);
  // 太阳
  ctx.fillStyle = '#ffe9a0';
  ctx.beginPath(); ctx.arc(VW * 0.8, VH * 0.2, 90, 0, K.TAU); ctx.fill();
  // 山丘
  ctx.fillStyle = '#5ba23e';
  ctx.beginPath(); ctx.ellipse(VW * 0.3, VH * 1.05, VW * 0.9, VH * 0.42, 0, Math.PI, K.TAU); ctx.fill();
  ctx.fillStyle = '#4c8f33';
  ctx.beginPath(); ctx.ellipse(VW * 0.78, VH * 1.12, VW * 0.7, VH * 0.34, 0, Math.PI, K.TAU); ctx.fill();
  // 左上角桌面对象（虚构「我的电脑」像素机 + 回收站）
  const icons = [[70, 80, '#c8d4dc', '我的电脑'], [70, 210, '#b8d8b0', '回收站'], [70, 340, '#d8c8a8', '拍拍泡泡']];
  for (const [ix, iy, ic, il] of icons) {
    ctx.fillStyle = ic; ctx.fillRect(ix, iy, 46, 36);
    ctx.fillStyle = '#28405c'; ctx.fillRect(ix + 5, iy + 5, 36, 22);
    K.text(ctx, il, ix - 4, iy + 66, { size: 26, fam: UI, color: '#f2f6ff' });
  }
  ctx.restore();
  // 任务栏（轻微模糊，虚构）
  ctx.save();
  ctx.filter = 'blur(2.5px)';
  const tbY = VH - 46;
  const tg = ctx.createLinearGradient(0, tbY, 0, VH);
  tg.addColorStop(0, '#3f8cf3'); tg.addColorStop(0.12, '#2468de'); tg.addColorStop(1, '#1941a8');
  ctx.fillStyle = tg; ctx.fillRect(-20, tbY, VW + 40, 60);
  // 开始按钮（虚构绿色药丸「开」）
  ctx.fillStyle = '#38a94a';
  ctx.beginPath(); ctx.roundRect(10, tbY + 6, 122, 34, 16); ctx.fill();
  K.text(ctx, '开 始', 42, tbY + 31, { size: 22, fam: UI, weight: 700, color: '#ffffff' });
  // 任务按钮 + 时钟
  raisedRect(ctx, 152, tbY + 6, 230, 34);
  K.text(ctx, '拍拍泡泡 2004', 168, tbY + 30, { size: 20, fam: UI, color: '#22303f' });
  K.text(ctx, '10:24', VW - 92, tbY + 31, { size: 21, fam: UI, color: '#f2f6ff' });
  ctx.restore();
}

// ---------- 鹈鹕骑车动图：低分辨率离屏 + 8fps 量化 + 抖点，放大出锯齿 ----------
function gifTile(ctx, gx, gy, gw, gh, global) {
  const PX = 4;                                  // 放大倍率 → 明显锯齿
  const sw = Math.ceil(gw / PX), sh = Math.ceil(gh / PX);
  const tq = Math.floor(global * 8) / 8;         // 量化到 8fps
  const seedT = Math.floor(tq * 8);
  let cv;
  try { cv = document.createElement('canvas'); cv.width = sw; cv.height = sh; }
  catch (e) { cv = null; }
  const drawBody = (g, w, h) => {
    // 256 色板内的扁平底色（灰紫网页底）
    g.fillStyle = '#cfc8bc'; g.fillRect(0, 0, w, h);
    // 地面条
    g.fillStyle = '#8f8878'; g.fillRect(0, Math.floor(h * 0.82), w, h);
    // 骨骼鹈鹕（pose 点位，块状描边）
    const p = pose(tq);
    const k = Math.min(w / 440, h / 320) * 0.92;
    g.save();
    g.translate(w * 0.5 - 500 * k, h * 0.62 - 620 * k); g.scale(k, k);
    g.strokeStyle = '#22262c'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const wl of [p.wheelRear, p.wheelFront]) {
      g.beginPath(); g.arc(wl.x, wl.y, wl.r, 0, K.TAU); g.stroke();
      g.save(); g.lineWidth = 5;
      for (let i = 0; i < 4; i++) {              // 4 根辐条：低色深感
        const a = wl.a + (i / 4) * K.TAU;
        g.beginPath(); g.moveTo(wl.x, wl.y); g.lineTo(wl.x + Math.cos(a) * (wl.r - 6), wl.y + Math.sin(a) * (wl.r - 6)); g.stroke();
      }
      g.restore();
    }
    for (const [a, b] of p.frame) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    g.beginPath(); g.moveTo(p.pedalL.x, p.pedalL.y); g.lineTo(p.crank.x, p.crank.y); g.lineTo(p.pedalR.x, p.pedalR.y); g.stroke();
    g.fillStyle = '#dfe6ec';
    g.beginPath(); g.ellipse(p.hip.x + 8, p.hip.y - 30, 70, 42, -0.12, 0, K.TAU); g.fill(); g.stroke();
    g.lineWidth = 7;
    for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
      g.beginPath(); g.moveTo(p.hip.x, p.hip.y); g.lineTo(knee.x, knee.y); g.lineTo(ped.x, ped.y); g.stroke();
    }
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(p.hip.x + 40, p.hip.y - 50);
    g.quadraticCurveTo(p.neck.x - 14, p.neck.y + 22, p.head.x - 6, p.head.y + 4); g.stroke();
    g.beginPath(); g.arc(p.head.x, p.head.y, 15, 0, K.TAU); g.fill(); g.stroke();
    g.fillStyle = '#d99a20';                     // 大嘴+喉囊
    g.beginPath(); g.moveTo(p.head.x + 8, p.head.y - 6); g.lineTo(p.bill.x, p.bill.y);
    g.quadraticCurveTo(p.throat.x + 16, p.throat.y + 16, p.head.x + 2, p.head.y + 14);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#22262c'; g.beginPath(); g.arc(p.head.x + 2, p.head.y - 3, 3, 0, K.TAU); g.fill();
    g.restore();
    // 256 色抖动噪点：逐像素确定性稀疏洒点 + 隔行暗线
    for (let yy = 0; yy < sh; yy++) {
      for (let xx = 0; xx < sw; xx++) {
        const hv = K.hash1(xx * 127.1 + yy * 311.7 + seedT * 17.3);
        if (hv > 0.85) { g.fillStyle = 'rgba(24,22,30,0.20)'; g.fillRect(xx, yy, 1, 1); }
        else if (hv < 0.05) { g.fillStyle = 'rgba(255,252,240,0.16)'; g.fillRect(xx, yy, 1, 1); }
      }
    }
    g.fillStyle = 'rgba(30,28,40,0.10)';
    for (let yy = 0; yy < sh; yy += 2) g.fillRect(0, yy, w, 1);
  };
  if (cv) {
    drawBody(cv.getContext('2d'), sw, sh);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, 0, 0, sw, sh, gx, gy, sw * PX, sh * PX);
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(gx, gy); ctx.scale(1 / PX, 1 / PX);
    drawBody(ctx, sw, sh); ctx.restore();
  }
  // GIF 内凹边框 + 体积标注（2000s 表情包既视感）
  ctx.strokeStyle = '#8b877c'; ctx.lineWidth = 2; ctx.strokeRect(gx - 1, gy - 1, sw * PX + 2, sh * PX + 2);
}

// 头像：虚构「鹈鹕本湖」小图标
function avatar(ctx, x, y, r) {
  ctx.fillStyle = '#7fb2e0'; ctx.beginPath(); ctx.arc(x, y, r, 0, K.TAU); ctx.fill();
  ctx.strokeStyle = '#3a5e86'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f2f4f6';
  ctx.beginPath(); ctx.ellipse(x - r * 0.15, y + r * 0.1, r * 0.55, r * 0.42, -0.2, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.35, r * 0.22, 0, K.TAU); ctx.fill();
  ctx.fillStyle = '#d99a20';
  ctx.beginPath(); ctx.moveTo(x + r * 0.45, y - r * 0.42); ctx.lineTo(x + r * 0.95, y - r * 0.22);
  ctx.lineTo(x + r * 0.42, y - r * 0.12); ctx.closePath(); ctx.fill();
}

function bubble(ctx, x, y, w, h) {   // 消息气泡：浅灰白 + 细边 + 小尖角
  ctx.fillStyle = '#fbfaf6';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = '#b9b5a8'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fbfaf6';
  ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x - 8, y + 20); ctx.lineTo(x, y + 28); ctx.closePath(); ctx.fill();
}

// ---------- 主窗口 ----------
function chatWindow(ctx, local, global) {
  // 投影
  ctx.fillStyle = 'rgba(8,10,18,0.35)'; ctx.fillRect(WX + 10, WY + 12, WW, WH);
  // 窗面 + 3D 凸起边框
  raisedRect(ctx, WX, WY, WW, WH, '#f2f0ea', '#4f4c44');
  ctx.strokeStyle = '#3a5ea6'; ctx.lineWidth = 3; ctx.strokeRect(WX + 4.5, WY + 4.5, WW - 9, WH - 9);

  // —— 渐变标题栏（WinXP 蓝） ——
  const tg = ctx.createLinearGradient(0, WY, 0, WY + TB);
  tg.addColorStop(0, '#7db4f7'); tg.addColorStop(0.1, '#2f7de4'); tg.addColorStop(0.55, '#1a5cc8'); tg.addColorStop(1, '#0e40a0');
  ctx.fillStyle = tg; ctx.fillRect(WX + 5, WY + 5, WW - 10, TB);
  // 标题左侧小聊天气泡图标（虚构）
  const ix = WX + 22, iy = WY + TB / 2 + 4;
  ctx.fillStyle = '#eaf3ff';
  ctx.beginPath(); ctx.roundRect(ix, iy - 13, 22, 16, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ix + 4, iy + 2); ctx.lineTo(ix + 3, iy + 10); ctx.lineTo(ix + 12, iy + 3); ctx.closePath(); ctx.fill();
  K.text(ctx, '拍拍泡泡 2004', ix + 34, iy + 7, { size: 26, fam: UI, weight: 700, color: '#ffffff' });
  // 三个按钮（虚构，方框+符号）
  const btns = ['—', '□', '✕'];
  for (let i = 0; i < 3; i++) {
    const bx = WX + WW - 30 - (3 - i) * 34;
    raisedRect(ctx, bx, WY + 9, 26, 24, '#cfe0f8', '#3c5a8c');
    K.text(ctx, btns[i], bx + 13, WY + 27, { size: 16, fam: UI, color: '#1c2a3c', align: 'center' });
  }

  // —— 左：联系人列表 ——
  sunkenRect(ctx, WX + 10, BODY_Y + 8, LEFT_W, BODY_H - 12, '#f7f5ef');
  K.text(ctx, '我的好友(12)', WX + 22, BODY_Y + 34, { size: 20, fam: UI, color: '#5b574c' });
  const contacts = [
    ['鹈鹕本湖', true, true], ['骑车减肥', true, false], ['摸鱼小王子', true, false],
    ['隔壁的鹅', false, false], ['链条油', false, false],
  ];
  contacts.forEach(([nm, online, sel], i) => {
    const ry = BODY_Y + 52 + i * 46;
    if (sel) { ctx.fillStyle = '#316ac5'; ctx.fillRect(WX + 14, ry, LEFT_W - 10, 38); }
    onlineDude(ctx, WX + 26, ry + 9, 4, online ? '#2fae3f' : '#9a978c');
    K.text(ctx, nm, WX + 52, ry + 27, { size: 22, fam: UI, color: sel ? '#ffffff' : '#2c2a24' });
  });
  K.text(ctx, '陌生人(5)', WX + 22, BODY_Y + 308, { size: 20, fam: UI, color: '#5b574c' });
  onlineDude(ctx, WX + 26, BODY_Y + 324, 4, '#2fae3f');
  K.text(ctx, '路过的鹈鹕', WX + 52, BODY_Y + 342, { size: 22, fam: UI, color: '#2c2a24' });

  // —— 右：消息区 ——
  const MX = WX + LEFT_W + 20, MW = WW - LEFT_W - 40;
  sunkenRect(ctx, MX, BODY_Y + 8, MW, BODY_H - 12, '#ffffff');
  // 顶栏：聊天对象 + 「对方正在输入…」（3.0–4.0，省略号逐拍跳）
  ctx.fillStyle = '#eef3fa'; ctx.fillRect(MX + 2, BODY_Y + 10, MW - 4, 34);
  ctx.strokeStyle = '#c8d4e4'; ctx.lineWidth = 1; ctx.strokeRect(MX + 2.5, BODY_Y + 10.5, MW - 5, 34);
  K.text(ctx, '鹈鹕本湖  [在线]', MX + 14, BODY_Y + 33, { size: 21, fam: UI, weight: 600, color: '#1c4680' });
  if (local >= 3.0 && local < 4.0) {
    const dots = '.'.repeat(1 + (Math.floor((local - 3.0) * 2) % 3));   // 每 0.5s 跳一格
    K.text(ctx, '对方正在输入' + dots, MX + MW - 220, BODY_Y + 33, { size: 21, fam: UI, color: '#2a7d3a' });
  }

  // 消息 1：1.0 收到「在吗」
  const m1 = K.window01(local, 1.0, 1.2, 1, 0.05);
  if (local >= 1.0) {
    ctx.save(); ctx.globalAlpha *= K.clamp(m1 + (local > 1.2 ? 1 - m1 : 0), 0, 1);
    const my = BODY_Y + 70;
    avatar(ctx, MX + 34, my + 24, 20);
    K.text(ctx, '鹈鹕本湖  10:24', MX + 66, my - 2, { size: 17, fam: UI, color: '#8a8578' });
    bubble(ctx, MX + 64, my + 8, 150, 58);
    K.text(ctx, '在吗', MX + 84, my + 52, { size: 30, fam: TXT, color: '#1e1c18' });
    ctx.restore();
  }
  // 消息 2：2.0 收到鹈鹕骑车动图（8fps 量化 GIF 既视感）
  if (local >= 2.0) {
    const a2 = K.clamp((local - 2.0) / 0.2, 0, 1);
    ctx.save(); ctx.globalAlpha *= a2;
    const my = BODY_Y + 160;
    avatar(ctx, MX + 34, my + 24, 20);
    K.text(ctx, '鹈鹕本湖  10:25', MX + 66, my - 2, { size: 17, fam: UI, color: '#8a8578' });
    bubble(ctx, MX + 64, my + 8, 300, 262);
    gifTile(ctx, MX + 82, my + 22, 264, 204, global);
    K.text(ctx, '鹈鹕骑车.gif  (23 KB)', MX + 82, my + 252, { size: 17, fam: UI, color: '#8a8578' });
    ctx.restore();
  }
  // 我方 2.5：「在的！」发送中转圈 → 3.0 已送达
  if (local >= 2.5) {
    ctx.save(); ctx.globalAlpha *= K.clamp((local - 2.5) / 0.15, 0, 1);
    const my = BODY_Y + 452;
    const bw = 210;
    const bx = MX + MW - 64 - bw;
    ctx.fillStyle = '#dceafd';
    ctx.beginPath(); ctx.roundRect(bx, my, bw, 54, 6); ctx.fill();
    ctx.strokeStyle = '#9db9dd'; ctx.lineWidth = 1.5; ctx.stroke();
    K.text(ctx, '在的！', bx + 20, my + 39, { size: 28, fam: TXT, color: '#182838' });
    avatar(ctx, MX + MW - 34, my + 24, 20);
    if (local < 3.0) {
      // 「发送中」小转圈：8 辐条，每 1/8s 转一格（与 GIF 同量化）
      const qi = Math.floor(local * 8) % 8;
      const cx0 = bx - 34, cy0 = my + 27;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * K.TAU;
        ctx.strokeStyle = `rgba(70,110,160,${0.15 + 0.1 * i})`;
        ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx0 + Math.cos(a + qi) * 4, cy0 + Math.sin(a + qi) * 4);
        ctx.lineTo(cx0 + Math.cos(a + qi) * 11, cy0 + Math.sin(a + qi) * 11);
        ctx.stroke();
      }
      K.text(ctx, '发送中…', bx - 108, my + 33, { size: 16, fam: UI, color: '#8a8578' });
    } else {
      K.text(ctx, '已送达 10:26', bx - 150, my + 33, { size: 16, fam: UI, color: '#8a8578' });
    }
    ctx.restore();
  }

  // —— 工具条（表情贴图 / 图片 / 抖窗——2000s 功能三件套） ——
  const toolY = BODY_Y + BODY_H + 4;
  const tbs = [['表情', (x) => { ctx.fillStyle = '#f5d442'; ctx.beginPath(); ctx.arc(x + 11, 18, 9, 0, K.TAU); ctx.fill(); ctx.fillStyle = '#5a4500'; ctx.fillRect(x + 7, 15, 2, 2); ctx.fillRect(x + 13, 15, 2, 2); ctx.fillRect(x + 8, 21, 6, 2); }],
    ['图片', (x) => { ctx.strokeStyle = '#4a6a8a'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, 10, 18, 14); ctx.fillStyle = '#4a6a8a'; ctx.beginPath(); ctx.arc(x + 7, 15, 2, 0, K.TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 3, 23); ctx.lineTo(x + 9, 17); ctx.lineTo(x + 14, 22); ctx.lineTo(x + 17, 19); ctx.lineTo(x + 19, 23); ctx.closePath(); ctx.fill(); }],
    ['抖一抖', (x) => { ctx.strokeStyle = '#b0552a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + 4, 24); ctx.lineTo(x + 11, 10); ctx.lineTo(x + 18, 24); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 1, 12); ctx.lineTo(x + 5, 8); ctx.moveTo(x + 21, 12); ctx.lineTo(x + 17, 8); ctx.stroke(); }]];
  tbs.forEach(([lb, ic], i) => {
    const bx = MX + 6 + i * 96;
    raisedRect(ctx, bx, toolY, 88, 30, '#f4f2ec', '#8b877c');
    ic(ctx, bx + 8);
    K.text(ctx, lb, bx + 34, toolY + 21, { size: 18, fam: UI, color: '#3a372f' });
  });

  // —— 输入区 ——
  const inY = toolY + TOOL_H;
  sunkenRect(ctx, MX + 6, inY + 8, MW - 122, INPUT_H - 22, '#ffffff');
  K.text(ctx, '在的在的！', MX + 18, inY + 38, { size: 22, fam: TXT, color: '#4a463c' });
  raisedRect(ctx, MX + MW - 108, inY + 8, 96, INPUT_H - 22);
  K.text(ctx, '发送(S)', MX + MW - 60, inY + 50, { size: 20, fam: UI, color: '#2c2a24', align: 'center' });

  // —— 状态栏：4.5 起显示「对方已读」 ——
  const stY = WY + WH - STAT_H - 6;
  ctx.fillStyle = '#e8e5dc'; ctx.fillRect(WX + 6, stY, WW - 12, STAT_H);
  ctx.strokeStyle = '#8b877c'; ctx.lineWidth = 1.5; ctx.strokeRect(WX + 6.5, stY + 0.5, WW - 13, STAT_H - 1);
  if (local >= 4.5) {
    onlineDude(ctx, WX + 16, stY + 6, 4, '#2fae3f');
    K.text(ctx, '对方已读', WX + 38, stY + 20, { size: 18, fam: UI, color: '#1e4c28' });
  } else {
    K.text(ctx, '消息已发送到服务器', WX + 20, stY + 20, { size: 18, fam: UI, color: '#6a665a' });
  }
  K.text(ctx, '拍拍泡泡 2004 · 我在线上', WX + WW - 26, stY + 20, { size: 18, fam: UI, color: '#6a665a', align: 'right' });
}

// ---------- takeover ----------
export function takeover(ctx, local, global, env) {
  const { VW, VH } = env;
  ctx.fillStyle = '#1d5fc0'; ctx.fillRect(0, 0, VW, VH);
  desktop(ctx, VW, VH);
  const [dx, dy] = shakeXY(local);
  ctx.save();
  ctx.translate(dx, dy);
  chatWindow(ctx, local, global);
  ctx.restore();
}

// ---------- 面板缩略（Outro 画廊用）：同构图缩到 1000×1000 ----------
export function draw(ctx, local, global, meta, env = {}) {
  ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, 1000, 1000);
  ctx.save();
  ctx.translate(0, (1000 - 1080 * (1000 / 1920)) / 2);
  ctx.scale(1000 / 1920, 1000 / 1920);
  ctx.fillStyle = '#1d5fc0'; ctx.fillRect(0, 0, 1920, 1080);
  desktop(ctx, 1920, 1080);
  chatWindow(ctx, Math.max(local, 3.0), global);
  ctx.restore();
}

// ---------- 标题卡（统一三件套：中文名+英文名+年代，主调度在 takeover 之上叠加） ----------
export const title = null;
