// 全片连续播放验收：无头 Chrome 1× 速度真实播放，分段截图记录
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const VIDEO = 'file://' + path.resolve('out/preview_film.mp4');
const OUT = 'out/watch';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540 });
const errs = [];
page.on('pageerror', e => errs.push(String(e)));

// 用 HTML 包裹（file:// 直接打开 mp4 是下载行为）
const html = `<!DOCTYPE html><html><body style="margin:0;background:#000">
<video id=v src="${VIDEO}" muted style="width:960px;display:block"></video>
<script>const v=document.getElementById('v');v.load();</script></body></html>`;
fs.writeFileSync('/tmp/watch.html', html);
await page.goto('file:///tmp/watch.html', { waitUntil: 'load', timeout: 30000 });
// 轮询等待 metadata
let dur = 0;
for (let i = 0; i < 60; i++) {
  dur = await page.evaluate(() => document.getElementById('v').duration || 0);
  if (dur > 0) break;
  await new Promise(r => setTimeout(r, 500));
}
console.log('视频时长:', dur.toFixed(1), 's');
if (dur <= 0) { console.log('FAIL: 视频未加载'); await browser.close(); process.exit(1); }

await page.evaluate(() => { const v = document.getElementById('v'); v.currentTime = 0; v.play(); });
const startT = Date.now();
let lastShot = -1, lastT = -1, maxT = 0;
const shots = [];
while (true) {
  const st = await page.evaluate(() => {
    const v = document.getElementById('v');
    return { t: v.currentTime, paused: v.paused, rs: v.readyState, err: v.error ? v.error.code : null, ended: v.ended };
  });
  if (st.err) { console.log('视频错误 code=' + st.err + ' @ t=' + st.t.toFixed(2)); break; }
  if (st.ended) { console.log('播放结束 @ t=' + st.t.toFixed(2)); break; }
  maxT = Math.max(maxT, st.t);
  if (Math.floor(st.t / 2) !== lastShot && st.t >= lastShot * 2) {
    lastShot = Math.floor(st.t / 2);
    const buf = await page.screenshot({ type: 'jpeg', quality: 80 });
    fs.writeFileSync(path.join(OUT, `w_${String(lastShot * 2).padStart(3, '0')}.jpg`), buf);
    shots.push(lastShot * 2);
  }
  if (Date.now() - startT > 220000) { console.log('超时 @ maxT=' + maxT.toFixed(1)); break; }
  await new Promise(r => setTimeout(r, 200));
}
console.log('截图数:', shots.length, '最大播放到:', maxT.toFixed(1), 's');
console.log('pageerrors:', errs.length);
await browser.close();
