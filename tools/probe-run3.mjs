import puppeteer from 'puppeteer-core';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { serve } from './http.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [html, flag, out] = process.argv.slice(2);
const { server, url } = await serve(root);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 640, height: 360 });
const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.goto(url('/' + html));
try { await page.waitForFunction(`window.${flag} && window.${flag}.done`, { timeout: 30000 }); } catch {}
const probe = await page.evaluate(`window.${flag}`);
console.log(JSON.stringify({ probe, pageerrors: errs }));
if (out) { const png = await page.screenshot({ type: 'png' }); fs.writeFileSync(path.join(root, out), png); }
await browser.close(); server.close(); process.exit(0);
