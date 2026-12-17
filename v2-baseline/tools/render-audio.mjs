// 离线渲染全片配乐 → WAV（137s, 44.1kHz, stereo）。
// 在 headless Chrome 里用 OfflineAudioContext 跑与实时页同一份 score.js，
// 渲完把 PCM 编码成 WAV base64 传出。用法：node tools/render-audio.mjs [--out audio/out/film_mix.wav]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './http.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const outArg = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'audio/out/film_mix.wav';
const SR = 44100, TOTAL = 137.0;

const { server, url } = await serve(root);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 600000,
  args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('PAGEERROR', String(e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
await page.goto(url('/index.html?render=1'), { waitUntil: 'load' });

const t0 = Date.now();
const b64 = await page.evaluate(async (SR, TOTAL) => {
  const [{ scheduleFilm, makeTape }, { TOTAL: TT }] = await Promise.all([
    import('/audio/score.js'), import('/src/beat/timeline.js'),
  ]);
  const tapeP = makeTape().catch(() => null);
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * TT), SR);
  const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 3;
  comp.attack.value = 0.004; comp.release.value = 0.25;
  master.connect(comp).connect(ctx.destination);
  scheduleFilm(ctx, master, 0, tapeP);
  const buf = await ctx.startRendering();
  // 导出 stereo PCM16
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  const pcm = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    pcm[i * 2] = Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767)));
    pcm[i * 2 + 1] = Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767)));
  }
  let bin = ''; const bytes = new Uint8Array(pcm.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}, SR, TOTAL);
const secs = ((Date.now() - t0) / 1000).toFixed(1);
await browser.close(); server.close();

// WAV 封装
const pcm = Buffer.from(b64, 'base64');
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVE', 8);
hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
const outPath = path.join(root, outArg);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, Buffer.concat([hdr, pcm]));
const dur = (pcm.length / (SR * 4)).toFixed(3);
console.log(`wrote ${outArg}  ${dur}s  ${b64.length}B-b64  用时 ${secs}s`);
