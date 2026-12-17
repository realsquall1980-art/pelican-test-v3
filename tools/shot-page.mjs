// 截图式取帧（参考项目同款）：page.screenshot 走合成器，能拿到 WEBGL 内容。
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { serve } from './http.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [html, flag, out] = process.argv.slice(2);
const { server, url } = await serve(root);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const page = await b.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e)));
await page.setViewport({ width: 1920, height: 1080 });
await page.goto(url('/' + html));
await page.waitForFunction(`window.${flag} && window.${flag}.done`, { timeout: 30000 });
fs.writeFileSync(path.join(root, out), await page.screenshot({ type: 'png' }));
console.log('saved', out);
await b.close(); server.close(); process.exit(0);
