// 版块占位渲染器（阶段1用；阶段2/3 会被各版块自己的场景文件替换）
import * as K from '../kit/index.js';

export function draw(ctx, local, global, meta) {
  const { color, zh, year } = meta;
  const rnd = K.mulberry32(meta.i * 101 + 7);
  // 底色（在各自色相内做低对比斑驳）
  K.ground(ctx, 1000, 1000, {
    base: color, mottle: 'rgba(255,255,255,0.10)', mottleA: 0.5,
    grain: 'rgba(0,0,0,0.5)', grainA: 0.06, seed: meta.i * 13 + 2,
  });
  // 地面带
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 700, 1000, 300);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 700); ctx.lineTo(1000, 700); ctx.stroke();
  // 淡淡的年代水印
  ctx.save(); ctx.globalAlpha = 0.16;
  K.text(ctx, year, 500, 380, { size: 150, fam: K.F.latin, color: '#000', align: 'center' });
  K.text(ctx, zh, 500, 500, { size: 84, fam: K.F.serif, weight: 700, color: '#000', align: 'center' });
  ctx.restore();
  // 三个小记号 = 三小节进度
  for (let b = 0; b < 3; b++) {
    const lit = local > (b * 2) ? 1 : 0.25;
    ctx.globalAlpha = lit;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(920, 60 + b * 34, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
