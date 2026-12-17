import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const VIDEO = 'file://' + path.resolve('out/preview_film.mp4');
const OUT = 'out/watch';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540 });
const html = `<!DOCTYPE html><html><body style="margin:0;background:#000"><video id=v src="${VIDEO}" muted style="width:960px"></video><script>document.getElementById('v').load();</script></body></html>`;
fs.writeFileSync('/tmp/watch3.html', html);
await page.goto('file:///tmp/watch3.html', { waitUntil: 'load', timeout: 30000 });
for (let i = 0; i < 40; i++) { const d = await page.evaluate(() => document.getElementById('v').duration || 0); if (d > 0) break; await new Promise(r => setTimeout(r, 500)); }
// 逐秒 seek 截图 96~137（覆盖 Outro 全段）
for (let t = 96; t <= 137; t += 2) {
  await page.evaluate((tt) => { const v = document.getElementById('v'); v.currentTime = tt; }, t);
  await new Promise(r => setTimeout(r, 350));
  fs.writeFileSync(path.join(OUT, `w_${String(t).padStart(3, '0')}.jpg`), await page.screenshot({ type: 'jpeg', quality: 80 }));
}
console.log('Outro 段截图完成 96~137');
await browser.close();
