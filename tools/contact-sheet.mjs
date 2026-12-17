// 接触表：给定一组时刻，渲成 JPEG 后拼成一张带编号的宫格图，用于逐帧检查。
//   node tools/contact-sheet.mjs --times 1.5,8.5,31.8,... --cols 5 --out out/contact-sheet.jpg
// 也支持 --each 0.5 --range 5:125 自动生成时刻。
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
  let a = argv[i]; if (!a.startsWith('--')) continue; a = a.replace(/^--/, '');
  if (a.includes('=')) { const [k, v] = a.split('='); args[k] = v; }
  else if (argv[i + 1] && !argv[i + 1].startsWith('--')) { args[a] = argv[++i]; }
  else args[a] = '1';
}

let times;
if (args.times) times = args.times.split(',').map(parseFloat);
else if (args.range) {
  const [t0, t1] = args.range.split(':').map(parseFloat);
  const step = parseFloat(args.each || '2');
  times = []; for (let t = t0; t < t1; t += step) times.push(+t.toFixed(3));
} else throw new Error('需要 --times 或 --range');

const cell = parseInt(args.cell || '384', 10);
const cols = parseInt(args.cols || '5', 10);
const header = 34;

// 子代理并行自检：--inject 4=./src/scenes/scene05.js 动态替换注册表（不改共享文件、不抢写）
let intercept = null;
if (args.inject) {
  const idx = Number(String(args.inject).split('=')[0]);
  let mod = String(args.inject).split('=').slice(1).join('=');
  // 注入页在 /src/scenes/ 下，路径统一归一到站点根
  if (mod.startsWith('./src/')) mod = '/' + mod.slice(2);
  else if (mod.startsWith('./')) mod = '/src/scenes/' + mod.slice(2);
  else if (!mod.startsWith('/')) mod = '/' + mod;
  intercept = (u) => u === '/src/scenes/index.js'
    ? `import { draw as drawPlaceholder } from './placeholder.js';\nimport * as __s from '${mod}';\nconst MODS = { ${idx}: __s };\nexport function getMod(i) { return MODS[i] || { draw: drawPlaceholder }; }\nexport function registerScene(i, mod) { MODS[i] = mod; }\n`
    : null;
}

const { server, url } = await serve(root, 0, { intercept });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  protocolTimeout: 300000,
  args: ['--no-sandbox', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url('/index.html?render=1'), { waitUntil: 'load' });
await page.waitForFunction('window.__ready && window.__ready()', { timeout: 60000 });
const meta = await page.evaluate(() => ({ SCENES: window.__SCENES, TOTAL: window.__TOTAL }));

const shots = [];
for (const t of times) {
  await page.evaluate(async (tt) => { await window.__seek(tt); }, t);
  shots.push({ t, buf: await page.screenshot({ type: 'jpeg', quality: 90 }) });
}
await browser.close(); server.close();

// 拼图改用 Python PIL（浏览器内拼图在大 dataURL 下不稳）。
import { execFileSync } from 'node:child_process';
const out = args.out || path.join(root, 'out/contact-sheet.jpg');
const tmp = path.join(root, 'out/_cs_frames');
fs.mkdirSync(tmp, { recursive: true });
shots.forEach((s, i) => fs.writeFileSync(path.join(tmp, `s${String(i).padStart(2, '0')}.jpg`), s.buf));
const labels = shots.map((s) => {
  const seg = s.t < 5 ? 'Intro' : s.t >= meta.TOTAL - 12.5 ? 'Outro'
    : `${String(Math.floor((s.t - 5) / 6) + 1).padStart(2, '0')} ${meta.SCENES[Math.floor((s.t - 5) / 6)].zh}`;
  return `${s.t.toFixed(1)}s ${seg}`;
});
execFileSync('python3', [path.join(root, 'tools/sheet.py'), tmp, String(shots.length),
  String(cols), String(cell), labels.join('|'), out]);
console.log('wrote', out, `${shots.length} 格`, errors.length ? 'ERRORS:' + errors.slice(0, 3) : 'errors=0');
process.exit(0);
