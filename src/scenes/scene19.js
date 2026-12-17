// 19 竖屏短视频（2020s）：整屏接管。
// 画面突然收窄成 9:16 竖屏，两侧黑边；虚构 App「拍拍短视频」；
// 点赞红心与评论弹幕上飘；右侧竖排功能按钮；底部进度条走完正好过画框（换出）。
// 梗：UI 一本正经，内容就是鹈鹕骑车，点赞数在强拍跳一下。
import * as K from '../kit/index.js';
import { pose } from '../rig/pelican.js';

const V_W = Math.round(1080 * 9 / 16);   // 607
const V_X = (1920 - V_W) / 2;

// 有限"信息流"配色（内容用高饱和，UI 用白/灰）
function rnd(i) { return K.hash1(i * 5.17 + 3.3); }

function feedVideo(ctx, local, global) {
  // 竖屏内容区：明亮扁平的"实拍感"合成画面：天空渐变+草地+路+鹈鹕（卡通但 2020s 手机调色）
  const x = V_X, y = 0, w = V_W, h = 1080;
  const g = ctx.createLinearGradient(0, 0, 0, 700);
  g.addColorStop(0, '#59b7ff'); g.addColorStop(0.7, '#bfe6ff'); g.addColorStop(1, '#7ec96b');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // 云
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = x + ((local * 18 + i * 230) % (w + 160)) - 80, cy = 130 + i * 90;
    ctx.beginPath(); ctx.ellipse(cx, cy, 52, 18, 0, 0, K.TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 30, cy - 10, 34, 14, 0, 0, K.TAU); ctx.fill();
  }
  // 小路
  ctx.fillStyle = '#c9b184';
  ctx.beginPath(); ctx.moveTo(x + w * 0.32, h); ctx.lineTo(x + w * 0.46, 640); ctx.lineTo(x + w * 0.56, 640); ctx.lineTo(x + w * 0.74, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([14, 16]); ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, h); ctx.lineTo(x + w * 0.51, 648); ctx.stroke(); ctx.setLineDash([]);
  // 鹈鹕（卡通但更"数码平涂"：亮青羽+橙嘴，大描边）
  const sc = 0.52, p = pose(global);
  ctx.save();
  ctx.translate(x + w / 2 + Math.sin(local * 2.2) * 18, 880); ctx.scale(sc, sc); ctx.translate(-500, -700);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const outline = '#18324a', body = '#e8f4ff', beak = '#ff9a2e';
  for (const wl of [p.wheelRear, p.wheelFront]) {
    ctx.strokeStyle = outline; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(wl.x, wl.y, wl.r, 0, K.TAU); ctx.stroke();
    ctx.strokeStyle = '#9fc9ff'; ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * K.TAU + p.wheelA;
      ctx.beginPath(); ctx.moveTo(wl.x, wl.y); ctx.lineTo(wl.x + Math.cos(a) * (wl.r - 8), wl.y + Math.sin(a) * (wl.r - 8)); ctx.stroke();
    }
  }
  ctx.strokeStyle = outline; ctx.lineWidth = 10;
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(p.hip.x + 8, p.hip.y - 34, 78, 50, -0.1, 0, K.TAU);
  ctx.fillStyle = body; ctx.fill(); ctx.lineWidth = 8; ctx.stroke();
  ctx.lineWidth = 7;
  for (const [ped, knee] of [[p.pedalR, p.kneeR], [p.pedalL, p.kneeL]]) {
    ctx.beginPath(); ctx.moveTo(p.hip.x, p.hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(ped.x, ped.y); ctx.stroke();
  }
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(p.hip.x + 34, p.hip.y - 58);
  ctx.quadraticCurveTo(p.neck.x - 12, p.neck.y + 20, p.head.x - 8, p.head.y + 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 17, 0, K.TAU); ctx.fillStyle = body; ctx.fill(); ctx.lineWidth = 7; ctx.stroke();
  // 大嘴（张嘴笑）
  ctx.fillStyle = beak;
  ctx.beginPath(); ctx.moveTo(p.head.x + 10, p.head.y - 8);
  ctx.quadraticCurveTo(p.head.x + 66, p.head.y - 4, p.head.x + 88, p.head.y + 8);
  ctx.quadraticCurveTo(p.head.x + 60, p.head.y + 12, p.head.x + 8, p.head.y + 6);
  ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
  // 眼 + 腮红
  ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(p.head.x + 4, p.head.y - 4, 3.4, 0, K.TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,120,0.6)'; ctx.beginPath(); ctx.arc(p.head.x - 12, p.head.y + 6, 6, 0, K.TAU); ctx.fill();
  ctx.restore();
}

function heart(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-12, -6, -6, -16, 0, -8);
  ctx.bezierCurveTo(6, -16, 12, -6, 0, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

const COMMENTS = ['鹈鹕：？', '链条油蹭我腿上了', '这构图致敬了19次', '前排', '所以到底为什么骑车', '尾巴是特效吗', '这个鸟眼神好疲惫'];

export function takeover(ctx, local, global, env) {
  ctx.fillStyle = '#0a0a0c'; ctx.fillRect(0, 0, env.VW, env.VH);   // 两侧黑边
  ctx.save();
  // 进场硬切（规格：画面"突然"收窄成竖屏）；片尾 0.15s 黑场收束 → 下一版块在强拍弹回画廊
  const a = local > 5.85 ? (6 - local) / 0.15 : 1;
  ctx.globalAlpha = K.clamp(a, 0, 1);
  ctx.beginPath(); ctx.rect(V_X, 0, V_W, 1080); ctx.clip();
  feedVideo(ctx, local, global);
  // —— UI 覆盖层 ——
  // 顶部：频道头像 + 关注 + 搜索
  ctx.fillStyle = 'rgba(20,20,24,0.55)'; ctx.fillRect(V_X, 0, V_W, 64);
  ctx.fillStyle = '#fff'; ctx.font = '600 26px "PingFang SC",sans-serif';
  ctx.fillText('拍拍短视频', V_X + 20, 42);
  ctx.font = '400 20px "PingFang SC",sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('推荐 · 热门 · 骑行', V_X + 190, 42);
  // 左下：账号与标题
  ctx.fillStyle = '#fff'; ctx.font = '700 27px "PingFang SC",sans-serif';
  ctx.fillText('@鹈鹕本湖', V_X + 24, 952);
  ctx.font = '400 23px "PingFang SC",sans-serif';
  ctx.fillText('挑战用20种画风骑车｜第19种', V_X + 24, 986);
  ctx.font = '400 20px "PingFang SC",sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('#鹈鹕骑行 #创意编程 #变装挑战', V_X + 24, 1016);
  // 右侧功能列：点赞/评论/收藏/转发（图标全绘制，无真实平台标识）
  const rx = V_X + V_W - 66;
  const likes = 20437 + Math.floor(K.clamp((local - 1.0) / 0.5, 0, 1)) * 3313 + Math.floor(K.clamp((local - 3.0) / 0.5, 0, 1)) * 5526;
  const items = [['❤', String(likes).replace(/\B(?=(\d{3})+$)/g, ',')], ['💬', '1.2万'], ['★', '3408'], ['➤', '分享']];
  // 用绘图替代 emoji（跨平台稳）：红心/气泡/星/箭头
  ctx.textAlign = 'center';
  let ry = 640;
  // 心
  const beat = 1 + 0.5 * Math.exp(-Math.pow((local - 3.0) / 0.22, 2));
  heart(ctx, rx, ry, 3.4 * beat, '#ff4d6d'); ry += 96;
  // 气泡
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(rx, ry, 26, 22, 0, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(rx - 10, ry + 18); ctx.lineTo(rx - 2, ry + 30); ctx.lineTo(rx + 6, ry + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a0a0c'; ctx.font = '700 20px sans-serif'; ctx.fillText('1.2万', rx, ry + 7); ry += 100;
  // 星
  ctx.fillStyle = '#ffd75e';
  ctx.save(); ctx.translate(rx, ry);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 26, a = -Math.PI / 2 + (i / 10) * K.TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.restore(); ry += 92;
  ctx.font = '400 19px "PingFang SC",sans-serif'; ctx.fillStyle = '#fff';
  ry -= 88; ctx.fillText('收藏', rx, ry + 40);
  // 进度条（底部，走完正好过画框）
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(V_X + 16, 1058, V_W - 32, 6);
  ctx.fillStyle = '#fff'; ctx.fillRect(V_X + 16, 1058, (V_W - 32) * K.clamp(local / 6, 0, 1), 6);
  // 弹幕（从右往左飘过评论区小气泡）
  for (let i = 0; i < 3; i++) {
    const t0 = 0.6 + i * 1.5;
    const u = (local - t0) / 3.4;
    if (u < 0 || u > 1) continue;
    const txt = COMMENTS[i % COMMENTS.length];
    ctx.globalAlpha = Math.sin(u * Math.PI);
    ctx.fillStyle = 'rgba(20,20,26,0.65)';
    const bx = V_X + V_W - 20 - u * (V_W - 32), by = 760 + i * 58;
    const tw = txt.length * 21 + 24;
    ctx.beginPath(); ctx.roundRect(bx - tw, by - 24, tw, 38, 19); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '400 21px "PingFang SC",sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(txt, bx - tw + 12, by + 2);
    ctx.globalAlpha = 1; ctx.textAlign = 'center';
  }
  ctx.textAlign = 'left';
  // 底部评论输入框
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(V_X + 120, 1044, V_W - 260, 0, 0); ctx.fill();
  ctx.restore();
}

// 面板内容（Outro 缩略图用）：在 1000×1000 里画一块迷你竖屏
export function draw(ctx, local, global, meta, env = {}) {
  ctx.fillStyle = '#0a0a0c'; ctx.fillRect(0, 0, 1000, 1000);
  ctx.save();
  ctx.translate(500, 500); ctx.scale(0.5, 0.5); ctx.translate(-V_W / 2, -540);
  const g = ctx.createLinearGradient(0, 0, 0, 700);
  g.addColorStop(0, '#59b7ff'); g.addColorStop(0.7, '#bfe6ff'); g.addColorStop(1, '#7ec96b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, V_W, 1080);
  ctx.fillStyle = '#c9b184';
  ctx.beginPath(); ctx.moveTo(V_W * 0.32, 1080); ctx.lineTo(V_W * 0.46, 640); ctx.lineTo(V_W * 0.56, 640); ctx.lineTo(V_W * 0.74, 1080); ctx.closePath(); ctx.fill();
  const p = pose(global);
  ctx.save(); ctx.translate(V_W / 2, 880); ctx.scale(0.3, 0.3); ctx.translate(-500, -700);
  ctx.strokeStyle = '#18324a'; ctx.fillStyle = '#e8f4ff'; ctx.lineWidth = 12;
  for (const wl of [p.wheelRear, p.wheelFront]) { ctx.beginPath(); ctx.arc(wl.x, wl.y, wl.r, 0, K.TAU); ctx.stroke(); }
  for (const [a, b] of p.frame) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(p.hip.x + 8, p.hip.y - 34, 78, 50, -0.1, 0, K.TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.head.x, p.head.y, 17, 0, K.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff9a2e';
  ctx.beginPath(); ctx.moveTo(p.head.x + 10, p.head.y - 8); ctx.lineTo(p.head.x + 88, p.head.y + 8); ctx.lineTo(p.head.x + 8, p.head.y + 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = '700 44px "PingFang SC",sans-serif';
  ctx.fillText('@鹈鹕本湖', 30, 1020);
  ctx.restore();
}

// 版块标题做成"视频封面贴纸"风格？为保持画廊一致性，仍用默认标签卡
export const title = null;
