// ROAD_T 乱序确定性测试：同一 t 在不同渲染顺序下应得到相同帧
import puppeteer from 'puppeteer-core';
import { serve } from './http.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';

const { server, url } = await serve(process.cwd(), 0, {});
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 300000, args: ['--no-sandbox','--use-angle=metal'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
const errs = [];
page.on('pageerror', e => errs.push(String(e)));
await page.goto(url('/index.html?render=1'), { waitUntil: 'load' });
await page.waitForFunction('window.__ready && window.__ready()', { timeout: 60000 });

const TEST_T = [2.5, 8.0, 43.0, 56.0, 92.0, 110.0, 122.0, 130.0];  // Intro/各版块/Outro
async function seekShot(t) {
  await page.evaluate(async (tt) => { await window.__seek(tt); }, t);
  return await page.screenshot({ type: 'jpeg', quality: 90 });
}
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex').slice(0, 10);

// 1) 冷启动直接渲染（每个 t 独立首次渲染）
const cold = {};
for (const t of TEST_T) cold[t] = md5(await seekShot(t));
// 2) 顺序渲染
const seq = {};
for (const t of TEST_T) seq[t] = md5(await seekShot(t));
// 3) 乱序跳转
const order = [110.0, 2.5, 92.0, 43.0, 130.0, 8.0, 56.0, 122.0];
const rnd = {};
for (const t of order) rnd[t] = md5(await seekShot(t));
// 4) 跨场景往返（先渲远处再回来）
await seekShot(122.0); await seekShot(8.0); await seekShot(122.0);
const back = md5(await seekShot(122.0));

let fails = 0;
for (const t of TEST_T) {
  const same = cold[t] === seq[t] && cold[t] === rnd[t];
  if (!same) { fails++; console.log('  FAIL t=' + t, 'cold=' + cold[t], 'seq=' + seq[t], 'rnd=' + rnd[t]); }
}
console.log('冷启动==顺序==乱序:', fails === 0 ? 'ALL PASS' : fails + ' FAIL');
console.log('跨场景往返 t=122:', back === cold[122.0] ? 'PASS' : 'FAIL (' + back + ' vs ' + cold[122.0] + ')');
console.log('pageerrors:', errs.length);
await browser.close(); server.close();
process.exit(fails === 0 ? 0 : 1);
