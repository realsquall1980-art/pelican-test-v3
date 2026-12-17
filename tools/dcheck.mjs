// 纯函数确定性抽查：同一时刻渲两次比 md5。注册新格后跑一遍。
//   node tools/dcheck.mjs 12 13 14   （缺省查所有已注册非占位格）
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { SCENES_START } from '../src/beat/timeline.js';
import { getMod } from '../src/scenes/index.js';
import { draw as drawPlaceholder } from '../src/scenes/placeholder.js';

const ids = process.argv.slice(2).map(Number).filter(Number.isFinite);
const targets = (ids.length ? ids : Array.from({ length: 20 }, (_, i) => i + 1))
  .filter((n) => { const m = getMod(n - 1); return m.draw && m.draw !== drawPlaceholder; });
let fails = 0;
for (const n of targets) {
  const t = (SCENES_START + (n - 1) * 6 + 3.0).toFixed(2);
  const outs = [`/tmp/dc_${n}_a.jpg`, `/tmp/dc_${n}_b.jpg`];
  for (const o of outs) execFileSync('node', ['tools/render.mjs', '--still', t, '--out', o], { stdio: 'pipe' });
  const h = outs.map((o) => crypto.createHash('md5').update(fs.readFileSync(o)).digest('hex').slice(0, 8));
  const ok = h[0] === h[1];
  if (!ok) fails++;
  console.log(`s${String(n).padStart(2, '0')} t=${t} ${ok ? 'OK   ' : 'DIFF '} ${h.join(' ')}`);
}
console.log(fails ? `FAIL x${fails}` : 'ALL DETERMINISTIC');
process.exit(fails ? 1 : 0);
