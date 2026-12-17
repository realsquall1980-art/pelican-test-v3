// 续播 95~137s（Outro 段），补齐连续观看记录
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const VIDEO = 'file://' + path.resolve('out/preview_film.mp4');
const OUT = 'out/watch';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540 });
const html = `<!DOCTYPE html><html><body style="margin:0;background:#000"><video id=v src="${VIDEO}" muted style="width:960px"></video><script>document.getElementById('v').load();</script></body></html>`;
fs.writeFileSync('/tmp/watch2.html', html);
await page.goto('file:///tmp/watch2.html', { waitUntil: 'load', timeout: 30000 });
let dur = 0;
for (let i = 0; i < 40; i++) { dur = await page.evaluate(() => document.getElementById('v').duration || 0); if (dur > 0) break; await new Promise(r => setTimeout(r, 500)); }
// 从 95s 开始播
await page.evaluate(() => { const v = document.getElementById('v'); v.currentTime = 95; v.play(); });
const startT = Date.now();
let lastShot = 94, maxT = 95;
const shots = [];
while (true) {
  const st = await page.evaluate(() => { const v = document.getElementById('v'); return { t: v.currentTime, ended: v.ended, err: v.error ? v.error.code : null }; });
  if (st.err) { console.log('错误 @ ' + st.t.toFixed(1)); break; }
  if (st.ended) { console.log('结束 @ ' + st.t.toFixed(1)); break; }
  maxT = Math.max(maxT, st.t);
  if (Math.floor(st.t / 2) !== lastShot && st.t >= lastShot * 2) {
    lastShot = Math.floor(st.t / 2);
    fs.writeFileSync(path.join(OUT, `w_${String(lastShot * 2).padStart(3, '0')}.jpg`), await page.screenshot({ type: 'jpeg', quality: 80 }));
    shots.push(lastShot * 2);
  }
  if (Date.now() - startT > 120000) break;
  await new Promise(r => setTimeout(r, 200));
}
console.log('尾段截图:', shots.length, '最大:', maxT.toFixed(1));
await browser.close();
