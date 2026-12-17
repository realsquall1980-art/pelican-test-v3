// 逐帧/单帧渲染：无头 Chrome 打开 index.html（双层：2D base + WEBGL brush 叠层），
// 取帧=整页元素截图（WEBGL 内容只能走合成器读回，参考项目同款做法）。
//   node tools/render.mjs --still 8.5               → out/still_8.50.jpg（单帧）
//   node tools/render.mjs --range 5:125 --fps 30 --out out/frames --prefix f  → 逐帧
// 帧号是唯一切分单位：帧 n ↔ t = n/fps，杜绝秒→帧浮点错位。
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { serve } from './http.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const argv = process.argv.slice(2);
const args = {};
for (let i = 0; i < argv.length; i++) {
  let a = argv[i];
  if (!a.startsWith('--')) continue;
  a = a.replace(/^--/, '');
  if (a.includes('=')) { const [k, v] = a.split('='); args[k] = v; }
  else if (argv[i + 1] && !argv[i + 1].startsWith('--')) { args[a] = argv[++i]; }
  else args[a] = '1';
}

function parseKV(s) { const [a, b] = s.split(':'); return [parseFloat(a), parseFloat(b)]; }

const { server, port, url } = await serve(root);
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--no-sandbox', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--allow-file-access-from-files', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await page.goto(url('/index.html?render=1'), { waitUntil: 'load' });
await page.waitForFunction('window.__ready && window.__ready()', { timeout: 60000 });

// 取帧=整页截图（render 模式下整屏恰为 1920×1080 画面；WEBGL 层只能走合成器读回）
async function shot(t) {
  await page.evaluate(async (tt) => { await window.__seek(tt); }, t);
  return page.screenshot({ type: 'jpeg', quality: 93, captureBeyondViewport: false });
}

if (args.still !== undefined) {
  const t = parseFloat(args.still);
  const out = args.out || path.join(root, `out/still_${t.toFixed(2)}.jpg`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, await shot(t));
  console.log('wrote', out, `(t=${t}s, errors=${errors.length})`);
} else if (args.range) {
  const fps = parseInt(args.fps || '30', 10);
  const [t0, t1] = parseKV(args.range);
  const n0 = Math.round(t0 * fps), n1 = Math.round(t1 * fps);
  const outDir = args.out || path.join(root, 'out/frames');
  fs.mkdirSync(outDir, { recursive: true });
  const t1rel = Date.now();
  for (let n = n0; n <= n1; n++) {
    const buf = await shot(n / fps, parseFloat(args.quality || '0.93'));
    fs.writeFileSync(path.join(outDir, `${args.prefix || 'f'}_${String(n).padStart(5, '0')}.jpg`), buf);
    if ((n - n0) % 100 === 0) console.log(`  ${n}/${n1} (${((n - n0) / (n1 - n0) * 100).toFixed(1)}%)`);
  }
  console.log(`frames ${n0}..${n1} → ${outDir}  用时 ${((Date.now() - t1rel) / 1000).toFixed(1)}s  errors=${errors.length}`);
}
if (errors.length) console.log('ERRORS:', errors.slice(0, 5));
await browser.close();
server.close();
