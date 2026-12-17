// 全片并行逐帧渲染：把帧区间切成 N 段，每段一个 headless Chrome，各自写盘。
//   node tools/render-parallel.mjs --fps 60 --jobs 4 --out out/final_frames [--range 0:137]
// 完成后打印总帧数；断点续跑：已存在的帧自动跳过（配合 --only-missing，默认开）。
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { serve } from './http.mjs';
import { TOTAL } from '../src/beat/timeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const FPS = Number(arg('fps', '60'));
const JOBS = Number(arg('jobs', '4'));
const outDir = arg('out', 'out/final_frames');
const [R0, R1] = arg('range', `0:${TOTAL}`).split(':').map(Number);
const prefix = arg('prefix', 'f');
fs.mkdirSync(outDir, { recursive: true });

const f0 = Math.round(R0 * FPS), f1 = Math.round(R1 * FPS);
const all = [];
for (let i = f0; i <= f1; i++) if (!fs.existsSync(path.join(outDir, `${prefix}_${String(i).padStart(5, '0')}.jpg`))) all.push(i);
console.log(`帧 ${f0}..${f1} @${FPS}fps 待渲 ${all.length}（已存在 ${f1 - f0 + 1 - all.length}）jobs=${JOBS}`);

const { server, url } = await serve(root);
const t0 = Date.now();
let done = 0, errsAll = [];

async function worker(id) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 600000,
    args: ['--no-sandbox', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--font-render-hinting=none'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url('/index.html?render=1'), { waitUntil: 'load' });
  await page.waitForFunction('window.__ready && window.__ready()', { timeout: 120000 });
  for (let k = id; k < all.length; k += JOBS) {
    const i = all[k];
    const fp = path.join(outDir, `${prefix}_${String(i).padStart(5, '0')}.jpg`);
    await page.evaluate(async (tt) => { await window.__seek(tt); }, i / FPS);
    fs.writeFileSync(fp, await page.screenshot({ type: 'jpeg', quality: 93, captureBeyondViewport: false }));
    if ((++done) % 300 === 0) {
      const sp = done / ((Date.now() - t0) / 1000);
      console.log(`  ${done}/${all.length}  ${sp.toFixed(1)}帧/s  剩 ${(all.length - done) / sp / 60 | 0}分`);
    }
  }
  await browser.close();
  errsAll = errsAll.concat(errs);
}
await Promise.all(Array.from({ length: JOBS }, (_, id) => worker(id)));
server.close();
const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`完成 ${done} 帧 → ${outDir}  用时 ${secs}s（${(done / (secs)).toFixed(1)}帧/s） errors=${errsAll.length}`);
if (errsAll.length) console.log(errsAll.slice(0, 5).join('\n'));
