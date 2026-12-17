// 20 个时代各自的标题卡（原文：「每个版块有一张符合该时代风格的标题卡（中文名 + 英文名 + 年代），文字在 1080p 下必须清晰可读」）
// 统一内容三件套：中文名 / 英文名 / 年代 + 编号；每格用该时代的载体与纹样重画。
// 坐标：屏幕像素（1920×1080）。sx0 = 面板左缘屏幕 x，sw = 面板宽（1080）。
import * as K from './kit/index.js';
import { SCENES } from './beat/timeline.js';

const KAI = '"Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
const SANS = '"PingFang SC","Hiragino Sans GB",sans-serif';
const SERIF = K.F.serif;
const LATIN = K.F.latin;
const MONO = K.F.mono;
const ROAD_Y = 1080 - 258;      // 822（与 main.js 一致）

const T = {
  // 1 撒哈拉岩画：赭石岩片 + 手印 + 日轮（无框）
  0: { pos: 'bl', bg: null, scrim: 'rgba(22,12,4,0.46)', text: { fam: SERIF, weight: 700, color: '#f6e6c6' }, en: { fam: LATIN, color: '#e8cda2' }, yr: '#d9b98a', accent: '#c8552a',
    deco: (c, x, y, w, h) => { // 手印 3 枚 + 日轮
      for (let k = 0; k < 3; k++) { const px = x + 26 + k * 34, py = y + 30 + (k % 2) * 8; c.fillStyle = 'rgba(180,70,30,0.85)'; c.beginPath(); c.ellipse(px, py, 9, 12, 0.2, 0, 7); c.fill(); for (let f = 0; f < 5; f++) { c.beginPath(); c.ellipse(px - 8 + f * 4, py - 15, 1.7, 6, 0, 0, 7); c.fill(); } }
      c.strokeStyle = 'rgba(220,120,60,0.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x + w - 36, y + 34, 13, 0, 7); c.stroke(); c.beginPath(); c.arc(x + w - 36, y + 34, 5, 0, 7); c.stroke();
    }, padL: 126 },
  // 2 埃及壁画：砂岩板 + 彩带檐 + 双线框
  1: { pos: 'bl', bg: '#efe0bb', frame: '#2b2a3a', text: { fam: SERIF, weight: 700, color: '#1b2434' }, en: { fam: LATIN, color: '#4a3c26' }, yr: '#4a3c26', accent: '#1e5f8a',
    deco: (c, x, y, w, h) => { const cols = ['#1e5f8a', '#b23a2a', '#2f7a4a', '#c9962c', '#1b2434', '#b23a2a', '#2f7a4a', '#c9962c', '#1e5f8a', '#c9962c']; for (let k = 0; k < 22; k++) { c.fillStyle = cols[k % cols.length]; c.fillRect(x + 6 + k * ((w - 12) / 22), y + 6, (w - 12) / 22 - 1, 9); } } },
  // 3 汉画像石拓片：黑底白线双框 + 朱印（顶部位置，拓片在上）
  2: { pos: 'tl', bg: 'rgba(14,13,10,0.9)', frame: '#f2eee2', text: { fam: SERIF, weight: 700, color: '#f5f1e5' }, en: { fam: LATIN, color: '#d8d2c2' }, yr: '#c9c2b0', accent: '#b5342a', seal: '拓' },
  // 4 唐代白描：素纸签 + 细墨线 + 朱印
  3: { pos: 'bl', bg: '#f4ecd8', frame: '#2a2620', lw: 1.6, text: { fam: KAI, weight: 700, color: '#1d1a15' }, en: { fam: LATIN, color: '#5a5145' }, yr: '#5a5145', accent: '#b5342a', seal: '白描' },
  // 5 宋代山水：米色题签 + 细墨框 + 朱印
  4: { pos: 'bl', bg: '#ece4cd', frame: '#4a4132', lw: 1.4, text: { fam: KAI, weight: 700, color: '#241f17' }, en: { fam: LATIN, color: '#5f5646' }, yr: '#5f5646', accent: '#b5342a', seal: '宋' },
  // 6 清明上河图：淡彩绢签 + 褐线双框 + 云角
  5: { pos: 'bl', bg: '#e9dcba', frame: '#6a4a2a', lw: 2.2, text: { fam: KAI, weight: 700, color: '#2c1f12' }, en: { fam: LATIN, color: '#6a4a2a' }, yr: '#6a4a2a', accent: '#9a3b22', seal: '清', doubleFrame: true },
  // 7 玛雅抄本：树皮纸 + 粗黑框 + 彩符带 + 点横数字
  6: { pos: 'bl', bg: '#d9c28d', frame: '#241708', lw: 4, text: { fam: SERIF, weight: 700, color: '#231609' }, en: { fam: LATIN, color: '#4a3218' }, yr: '#4a3218', accent: '#a22a1c',
    deco: (c, x, y, w, h) => { const g = ['#a22a1c', '#1f6f6a', '#d1a02c', '#3a2a14']; for (let k = 0; k < 14; k++) { c.fillStyle = g[k % 4]; c.fillRect(x + 8 + k * 14, y + 7, 11, 11); c.fillStyle = '#d9c28d'; c.fillRect(x + 11 + k * 14, y + 10, 5, 5); }
      // 点横数字：7 = 一横 + 两点
      c.fillStyle = '#231609'; c.fillRect(x + w - 46, y + 36, 22, 4); for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(x + w - 42 + k * 12, y + 26, 3.6, 0, 7); c.fill(); } } },
  // 8 莫卧儿细密画：金花边框 + 角花 + 顶拱
  7: { pos: 'bl', bg: '#f7eed6', frame: '#b8892c', lw: 3, frame2: '#1f7a6a', text: { fam: SERIF, weight: 700, color: '#243a2c' }, en: { fam: LATIN, color: '#8a6420' }, yr: '#8a6420', accent: '#1f7a6a',
    deco: (c, x, y, w, h) => { for (const [cx, cy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) { c.fillStyle = '#c99a34'; c.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 5 : 11, a = k * Math.PI / 4; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = '#1f7a6a'; c.beginPath(); c.arc(cx, cy, 3, 0, 7); c.fill(); } } },
  // 9 八大山人写意：无框、留白、墨线一道 + 朱印
  8: { pos: 'bl', bg: null, text: { fam: KAI, weight: 700, color: '#14110c' }, en: { fam: LATIN, color: '#4a4238' }, yr: '#4a4238', accent: '#b5342a', seal: '八大山人', sealTR: true,
    deco: (c, x, y, w, h) => { c.strokeStyle = 'rgba(20,17,12,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 20, y + h + 3); c.quadraticCurveTo(x + 120, y + h - 5, x + w - 10, y + h + 1); c.stroke(); } },
  // 10 爪哇皮影戏：黑褐底 + 金色镂空点边 + 山形（gunungan）
  9: { pos: 'bl', bg: 'rgba(20,13,6,0.86)', frame: '#c8902c', lw: 2, text: { fam: SERIF, weight: 700, color: '#f2d596' }, en: { fam: LATIN, color: '#c9a25e' }, yr: '#c9a25e', accent: '#c8902c', padL: 96,
    deco: (c, x, y, w, h) => { c.save(); c.strokeStyle = '#c8902c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 44, y + h - 14); c.quadraticCurveTo(x + 44, y + h * 0.5, x + 40, y + 18); c.quadraticCurveTo(x + 62, y + h * 0.42, x + 76, y + h - 14); c.closePath(); c.stroke(); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 50 + (k % 2) * 14, y + 34 + k * 16, 1.8, 0, 7); c.fillStyle = '#c8902c'; c.fill(); } c.restore(); c.setLineDash([3, 5]); c.strokeStyle = 'rgba(200,144,44,0.8)'; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.setLineDash([]); } },
  // 11 浮世绘：木名牌（双墨框 + 朱印）
  10: { pos: 'bl', bg: '#f1e6c8', frame: '#2a2318', lw: 3.4, text: { fam: SERIF, weight: 700, color: '#1e1a14' }, en: { fam: LATIN, color: '#3a2f22' }, yr: '#3a2f22', accent: '#c0392b', seal: '東海道', doubleFrame: true },
  // 12 星月夜：深蓝牌 + 金星框 + 漩涡
  11: { pos: 'bl', bg: 'rgba(16,28,68,0.9)', frame: '#d9b24a', lw: 2.2, text: { fam: SERIF, weight: 700, color: '#f6e7a8' }, en: { fam: LATIN, color: '#cbd6ea' }, yr: '#cbd6ea', accent: '#e8c860',
    deco: (c, x, y, w, h) => { c.save(); c.translate(x + w - 34, y + 34); c.strokeStyle = 'rgba(232,200,96,0.85)'; c.lineWidth = 2; for (let r = 6; r <= 20; r += 6) { c.beginPath(); for (let a = 0; a < 6.6; a += 0.2) { const rr = r + a * 1.1; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); } c.fillStyle = '#f6e7a8'; c.beginPath(); c.arc(0, 0, 3.6, 0, 7); c.fill(); c.restore(); } },
  // 13 呐喊：橙红渐变波浪 + 手抖边框
  12: { pos: 'bl', bg: null, grad: ['#d0743a', '#7a2d1e'], text: { fam: SERIF, weight: 700, color: '#1c0e08' }, en: { fam: LATIN, color: '#30140c' }, yr: '#30140c', accent: '#1c0e08', wobbly: true },
  // 14 诺斯费拉图：默片字幕卡（黑底白双框）
  13: { pos: 'bl', bg: 'rgba(8,8,9,0.93)', frame: '#e9e3d5', lw: 2, text: { fam: SERIF, weight: 700, color: '#efe9dc' }, en: { fam: LATIN, color: '#b9b2a4' }, yr: '#b9b2a4', accent: '#e9e3d5', doubleFrame: true },
  // 15 示波器：绿字读数 + 角标 + CH1
  14: { pos: 'bl', bg: 'rgba(3,14,9,0.9)', frame: '#3fe07a', lw: 1.6, text: { fam: MONO, weight: 700, color: '#8dffbb' }, en: { fam: MONO, color: '#3fbf6a' }, yr: '#3fbf6a', accent: '#3fe07a', cornerTicks: true, ch1: true },
  // 16 8-bit：像素 HUD 框
  15: { pos: 'bl', bg: 'rgba(8,8,20,0.94)', frame: '#ffffff', lw: 4, square: true, text: { fam: MONO, weight: 700, color: '#ffffff' }, en: { fam: MONO, color: '#ffd24a' }, yr: '#ffd24a', accent: '#e04040', hearts: true },
  // 17 聊天窗口：窗口标题栏 + 白底
  16: { pos: 'bl', bg: '#f6f8fb', frame: '#8b9bb4', lw: 1.5, bar: '#3f7fd8', barH: 30, barTitle: '鹈鹕测试 · 群聊（3 人）', text: { fam: SANS, weight: 700, color: '#16202c' }, en: { fam: MONO, color: '#4a5f7a' }, yr: '#4a5f7a', accent: '#3f7fd8', rounded: 8 },
  // 18 蒸汽波：粉紫青渐变 + 白描边 + 网格
  17: { pos: 'bl', bg: null, grad: ['#ff71ce', '#8b5cf6', '#01cdfe'], text: { fam: SERIF, weight: 700, color: '#ffffff' }, en: { fam: MONO, color: '#f4f4ff' }, yr: '#f4f4ff', accent: '#ffffff', vapor: true },
  // 19 竖屏短视频：黑底圆角 + 红条 + 白字
  18: { pos: 'bl', bg: 'rgba(14,14,18,0.86)', frame: null, lw: 0, rounded: 14, barL: '#ff2d55', text: { fam: SANS, weight: 700, color: '#ffffff' }, en: { fam: SANS, color: '#c9c9d2' }, yr: '#c9c9d2', accent: '#ff2d55' },
  // 20 代码美学：深色编辑器标签页
  19: { pos: 'bl', bg: 'rgba(13,17,23,0.96)', frame: '#2c3542', lw: 1.5, tab: 'pelican.svg', text: { fam: SERIF, weight: 700, color: '#e6edf3' }, en: { fam: MONO, color: '#8b98a8' }, yr: '#8b98a8', accent: '#7ee0a0' },
};

function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function seal(c, x, y, str, color = '#b5342a', size = 26) {
  const w = Math.max(26, str.length * size * 0.92 + 10);
  c.save(); c.fillStyle = color; c.fillRect(x, y - size * 0.92, w, size * 1.16);
  K.text(c, str, x + w / 2, y, { size: size * 0.8, fam: SERIF, weight: 700, color: '#f6ecd4', align: 'center' });
  c.restore(); return w;
}

export function drawEraTitle(ctx, i, local, sx0, sw, a) {
  const cfg = T[i]; if (!cfg || a <= 0.004) return;
  const meta = SCENES[i] || {};
  const w = cfg.w || 486, h = cfg.h || (cfg.bar ? 150 : 134);
  const x = cfg.pos === 'tl' ? sx0 + (sw - w) / 2 : sx0 + 30;
  const y = cfg.pos === 'tl' ? 34 : ROAD_Y - h - 26;
  const padL = cfg.padL || 0;
  ctx.save(); ctx.globalAlpha = a;

  // 底
  if (cfg.grad) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    cfg.grad.forEach((c, k) => g.addColorStop(k / (cfg.grad.length - 1), c));
    ctx.fillStyle = g; if (cfg.rounded) rr(ctx, x, y, w, h, cfg.rounded); else ctx.rect(x, y, w, h); ctx.fill();
    ctx.globalAlpha = a * 0.9;
  } else if (cfg.bg) {
    ctx.fillStyle = cfg.bg; if (cfg.rounded) rr(ctx, x, y, w, h, cfg.rounded); else ctx.rect(x, y, w, h); ctx.fill();
  }
  if (cfg.scrim) { ctx.fillStyle = cfg.scrim; ctx.fillRect(x, y, w, h); }
  if (cfg.vapor) { // 透视网格线
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x + k * w / 6, y); ctx.lineTo(x + k * w /6, y + h); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke(); ctx.restore();
  }
  if (cfg.bar) { // 聊天窗口标题栏
    ctx.save(); rr(ctx, x, y, w, h, cfg.rounded || 6); ctx.clip();
    ctx.fillStyle = cfg.bar; ctx.fillRect(x, y, w, cfg.barH);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 16 + k * 15, y + cfg.barH / 2, 4.5, 0, 7); ctx.fill(); });
    K.text(ctx, cfg.barTitle, x + 66, y + cfg.barH / 2 + 5.5, { size: 15, fam: SANS, weight: 700, color: '#ffffff' });
    ctx.restore(); ctx.globalAlpha = a;
  }
  if (cfg.tab) { // 编辑器文件标签
    ctx.save(); ctx.fillStyle = '#161b22'; ctx.fillRect(x, y, w, 28);
    ctx.fillStyle = '#0d1117'; ctx.fillRect(x, y + 28, 150, 3);
    ctx.fillStyle = '#7ee0a0'; ctx.beginPath(); ctx.arc(x + 20, y + 14, 4, 0, 7); ctx.fill();
    K.text(ctx, cfg.tab, x + 32, y + 20, { size: 15, fam: MONO, color: '#c9d1d9' });
    K.text(ctx, '● pelican.svg', x + w - 132, y + 20, { size: 14, fam: MONO, color: '#6e7681' });
    ctx.restore(); ctx.globalAlpha = a;
  }
  if (cfg.hearts) { // 8-bit 生命心
    for (let k = 0; k < 3; k++) { const hx = x + w - 86 + k * 22, hy = y - 20; ctx.fillStyle = '#e04040'; ctx.fillRect(hx + 4, hy, 8, 4); ctx.fillRect(hx, hy + 4, 16, 6); ctx.fillRect(hx + 2, hy + 10, 12, 3); ctx.fillRect(hx + 5, hy + 13, 6, 3); }
  }
  if (cfg.ch1) { K.text(ctx, 'CH1 500mV', x + w - 132, y + h - 12, { size: 14, fam: MONO, color: '#3fe07a' }); }

  // 框
  if (cfg.wobbly) {
    ctx.strokeStyle = 'rgba(28,14,8,0.85)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const u = k / 40, px = x + u * w, py = y + Math.sin(u * 22 + i) * 2.2; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    for (let k = 1; k <= 20; k++) ctx.lineTo(x + w + Math.sin(k * 0.9) * 2, y + k * h / 20);
    for (let k = 1; k <= 40; k++) ctx.lineTo(x + w - k * w / 40, y + h + Math.sin(k * 0.55) * 2.2);
    for (let k = 1; k <= 20; k++) ctx.lineTo(x - Math.sin(k * 0.9) * 2, y + h - k * h / 20);
    ctx.closePath(); ctx.stroke();
  } else if (cfg.frame) {
    ctx.strokeStyle = cfg.frame; ctx.lineWidth = cfg.lw || 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (cfg.doubleFrame) { ctx.lineWidth = Math.max(1, (cfg.lw || 2) * 0.5); ctx.strokeRect(x + 7, y + 7, w - 14, h - 14); }
    if (cfg.frame2) { ctx.strokeStyle = cfg.frame2; ctx.lineWidth = 1; ctx.strokeRect(x + 8, y + 8, w - 16, h - 16); }
    if (cfg.cornerTicks) { ctx.lineWidth = 2.6; const L = 14; for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.beginPath(); ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L); ctx.stroke(); } }
    if (cfg.square) { ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.strokeRect(x + 8, y + 8, w - 16, h - 16); }
  }
  if (cfg.rounded && cfg.rounded > 6) { ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5; rr(ctx, x + 1, y + 1, w - 2, h - 2, cfg.rounded); ctx.stroke(); }
  if (cfg.barL) { ctx.fillStyle = cfg.barL; ctx.fillRect(x + 14, y + 22, 5, h - 44); }
  if (cfg.deco) { ctx.save(); ctx.globalAlpha = a * 0.95; cfg.deco(ctx, x, y, w, h); ctx.restore(); ctx.globalAlpha = a; }

  // 文：中文名 / 英文名 / 年代+编号（1080p 可读：34 / 20 / 19）
  const tx = x + 22 + padL + (cfg.barL ? 10 : 0);
  const ty0 = y + (cfg.bar ? cfg.barH : 0) + (cfg.tab ? 28 : 0);
  const avail = y + h - ty0;
  const zhY = ty0 + (cfg.deco ? 62 : avail * 0.44);
  const zhOpt = { size: 36, fam: cfg.text.fam, weight: cfg.text.weight, color: cfg.text.color };
  if (!cfg.bg && !cfg.grad) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 9; K.text(ctx, meta.zh, tx, zhY, zhOpt); ctx.restore(); }
  else K.text(ctx, meta.zh, tx, zhY, zhOpt);
  K.text(ctx, String(meta.en || '').toUpperCase(), tx + 1, zhY + 32, { size: 20, fam: cfg.en.fam, color: cfg.en.color });
  K.text(ctx, `${meta.year}  ·  ${String(i + 1).padStart(2, '0')} / 20`, tx + 1, zhY + 60, { size: 19, fam: cfg.en.fam, color: cfg.yr });
  if (cfg.seal) { if (cfg.sealTR) { const sw2 = Math.max(26, cfg.seal.length * 22 * 0.92 + 10); seal(ctx, x + w - sw2 - 16, y + 40, cfg.seal, cfg.accent, 22); } else seal(ctx, tx + (cfg.seal.length > 2 ? 300 : 312), zhY - 6, cfg.seal, cfg.accent, cfg.seal.length > 2 ? 22 : 24); }
  ctx.restore();
}
