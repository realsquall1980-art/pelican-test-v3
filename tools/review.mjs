// 一格体检：node tools/review.mjs 03   → out/review_s03.jpg（进场/梗/退场三帧）
// 时间自动按时间轴对齐（该版块 local 1.5 / 3.0 / 5.5）。可选 --extra 1.0,5.9 加帧。
import { execFileSync } from 'node:child_process';
import { SCENES, SCENES_START } from '../src/beat/timeline.js';

const nn = Number(process.argv[2]);
if (!Number.isFinite(nn)) { console.error('用法: node tools/review.mjs 03 [--extra 1.0,5.9]'); process.exit(2); }
const idx = nn - 1;
if (idx < 0 || idx >= SCENES.length) { console.error('版块号须在 1–20，收到 ' + nn); process.exit(2); }
const start = SCENES_START + idx * 6;
let times = [start + 1.5, start + 3.0, start + 5.5];
const ex = process.argv.indexOf('--extra');
if (ex > 0) times = times.concat(process.argv[ex + 1].split(',').map(Number));
times = times.filter((t) => Number.isFinite(t)).sort((a, b) => a - b);

const cmd = ['tools/contact-sheet.mjs', '--times', times.map((t) => t.toFixed(2)).join(','),
  '--cols', String(times.length), '--cell', '480', '--out', `out/review_s${String(nn).padStart(2, '0')}.jpg`,
  '--label', `${nn} ${SCENES[idx].zh}`];
const ij = process.argv.indexOf('--inject');
if (ij > 0) cmd.push('--inject', `${idx}=${process.argv[ij + 1]}`);
console.error('times=' + times.map((t) => t.toFixed(2)).join(','));
execFileSync('node', cmd, { stdio: 'inherit' });
