import puppeteer from 'puppeteer-core';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { serve } from './http.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [html, flag, out] = process.argv.slice(2);
const { server, url } = await serve(root);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox','--enable-unsafe-swiftshader'] });
const page = await b.newPage();
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.setViewport({ width: 1920, height: 1080 });
await page.goto(url('/' + html));
await page.waitForFunction(`window.${flag} && window.${flag}.done`, { timeout: 30000 });
// 把 p5 主画布全量转成 img 显示在 body 上，再截全屏
await page.evaluate(() => {
  const cv = document.querySelector('#h canvas');
  const im = document.createElement('img');
  im.src = cv.toDataURL();
  im.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:9';
  document.body.appendChild(im);
});
await new Promise(r => setTimeout(r, 200));
const png = await page.screenshot({ type: 'png' });
fs.writeFileSync(path.join(root, out), png);
console.log('saved', out);
await b.close(); server.close(); process.exit(0);
