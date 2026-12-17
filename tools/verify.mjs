#!/usr/bin/env node
// 《鹈鹕测试》v3 交付验证器 —— 基准是用户原文（spec/spec.json），不是自己的产出。
//
// 用法:
//   node tools/verify.mjs            # 静态检查 + spec-diff + 交付物检查（有就查）
//   node tools/verify.mjs --strict   # 交付物（成片/配乐/接触表）缺失也判 FAIL（交付门用）
//   node tools/verify.mjs --det      # 额外做同帧两次渲染 md5 一致性检查（需 Chrome，~1 分钟）
//
// 输出: out/verify.txt + out/verify.json；退出码 0=全 PASS，1=有 FAIL。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const STRICT = argv.includes('--strict');
const DET = argv.includes('--det');

const rows = [];
function add(level, name, ok, detail) {
  rows.push({ level, name, ok, detail: detail || '' });
  const tag = level === 'INFO' ? 'INFO' : (ok ? 'PASS' : 'FAIL');
  console.log(`[${tag}] ${name}${detail ? ' — ' + detail : ''}`);
}
const ok = (name, detail) => add('HARD', name, true, detail);
const fail = (name, detail) => add('HARD', name, false, detail);
const soft = (name, okv, detail) => add('SOFT', name, okv, detail);
const info = (name, detail) => add('INFO', name, true, detail);

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

// ───────────────────────── 1. spec-diff（硬检查） ─────────────────────────
let spec = null;
try {
  spec = JSON.parse(read('spec/spec.json'));
  if (Array.isArray(spec.eras) && spec.eras.length === 20) ok('spec: spec.json 可读，20 条原文', `${spec.eras.length} 条；基准 spec/SOURCE.md ${exists('spec/SOURCE.md') ? fs.statSync(path.join(ROOT, 'spec/SOURCE.md')).size + ' B' : '缺失'}`);
  else fail('spec: spec.json 条数', `期望 20，实得 ${spec && spec.eras ? spec.eras.length : 'null'}`);
} catch (e) { fail('spec: spec.json 可读', String(e)); }

const tl = await import(pathToFileURL(path.join(ROOT, 'src/beat/timeline.js')).href);
const SCENES = tl.SCENES || [];

if (spec && SCENES.length) {
  // 名字：SCENES[i].zh 与原文第 i 条完全一致，或是原文名的子串（简称，如 梵高《星月夜》→星月夜）
  // 年代：SCENES[i].year 必须是原文括号内年代的子串，且不能把年代抄错。
  const bad = [];
  for (let i = 0; i < 20; i++) {
    const e = spec.eras[i], s = SCENES[i];
    if (!s) { bad.push(`#${i + 1} 缺 SCENES 项`); continue; }
    const nameOk = s.zh === e.name || e.name.includes(s.zh);
    const yearOk = e.tag.includes(s.year);
    if (!nameOk) bad.push(`#${i + 1} 名不符: 原文「${e.name}」/ 实现「${s.zh}」`);
    if (!yearOk) bad.push(`#${i + 1} 年代不符: 原文「${e.tag}」/ 实现「${s.year}」`);
    if (!s.en || !s.en.trim()) bad.push(`#${i + 1} 缺英文名`);
  }
  if (bad.length === 0) ok('spec-diff: 20 个版块名+年代与原文逐条一致（顺序一致）', '20/20');
  else fail('spec-diff: 20 个版块名+年代与原文逐条一致', bad.join('; '));
} else {
  fail('spec-diff: 20 个版块名+年代与原文逐条一致', 'SCENES 读不到');
}

// 时间轴常数（原文：120 BPM；Intro 2 小节半≈5s；每版块 3 小节；Outro 6 小节；全片约 2:17）
const want = { BPM: 120, INTRO_END: 5, SCENE_DUR: 6, OUTRO_START: 125, OUTRO_DUR: 12, TOTAL: 137, N: 20 };
const got = { BPM: tl.BPM, INTRO_END: tl.INTRO_END, SCENE_DUR: tl.SCENE_DUR, OUTRO_START: tl.OUTRO_START, OUTRO_DUR: tl.OUTRO_DUR, TOTAL: tl.TOTAL, N: tl.N };
const dTimeline = Object.keys(want).filter((k) => Math.abs((got[k] ?? NaN) - want[k]) > 1e-9);
if (dTimeline.length === 0) ok('spec-diff: 时间轴常数（120BPM / 5+20×6+12=137s / 20 块）', JSON.stringify(got));
else fail('spec-diff: 时间轴常数', `不符: ${dTimeline.map((k) => `${k}=${got[k]}(期望${want[k]})`).join(', ')}`);

// ───────────────────────── 2. 结构与技术路线 ─────────────────────────
const needDirs = ['src/kit', 'src/beat', 'src/rig', 'src/scenes', 'vendor', 'audio', 'briefs'];
const missDirs = needDirs.filter((d) => !fs.existsSync(path.join(ROOT, d)));
if (!missDirs.length) ok('结构: src/kit, src/beat, src/rig, src/scenes/*, vendor, audio, briefs 齐全');
else fail('结构: 目录缺失', missDirs.join(', '));

const missScene = [];
for (let i = 1; i <= 20; i++) {
  const f = `src/scenes/scene${String(i).padStart(2, '0')}.js`;
  if (!exists(f)) missScene.push(f);
}
const regSrc = exists('src/scenes/index.js') ? read('src/scenes/index.js') : '';
const missReg = [];
for (let i = 0; i < 20; i++) if (!new RegExp(`\\b${i}\\s*:\\s*scene${String(i + 1).padStart(2, '0')}`).test(regSrc)) missReg.push(i + 1);
if (!missScene.length && !missReg.length) ok('结构: 20 个场景文件存在且在 src/scenes/index.js 注册（每版块一个文件）');
else fail('结构: 场景文件/注册', [missScene.join(','), missReg.length ? '未注册: ' + missReg.join(',') : ''].filter(Boolean).join(' | '));

// 技术方向：p5.js + p5.brush（原文指定）
const vendOk = ['vendor/p5.min.js', 'vendor/p5.brush.js', 'vendor/p5-license.txt', 'vendor/p5.brush-LICENSE.md'].every(exists);
const idxHtml = exists('index.html') ? read('index.html') : '';
const scriptRef = /vendor\/p5\.min\.js/.test(idxHtml) && /vendor\/p5\.brush\.js/.test(idxHtml);
if (vendOk && scriptRef) ok('技术路线: p5.js + p5.brush 已 vendor 并接入 index.html（含许可文件）');
else fail('技术路线: p5.js + p5.brush', `vendor 文件=${vendOk} index 引用=${scriptRef}`);

const rigSrc = exists('src/rig/pelican.js') ? read('src/rig/pelican.js') : '';
if (/export function pose/.test(rigSrc) && /export function drawSkel/.test(rigSrc)) ok('结构: 骨架木偶 pose()/drawSkel() 在 src/rig/pelican.js（同一套姿势交给各风格画）');
else fail('结构: 骨架木偶 pose()/drawSkel()', 'src/rig/pelican.js 未找到导出');

// ───────────────────────── 3. 素材与确定性卫生 ─────────────────────────
function walk(dir, out = []) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name);
    if (n.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const srcFiles = walk(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
const codeLines = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l));
const randHits = srcFiles.flatMap((f) => codeLines(f).map((l, i) => (/Math\.random|Date\.now|performance\.now/.test(l) ? `${path.relative(ROOT, f)}:${i + 1}` : null)).filter(Boolean));
if (randHits.length === 0) ok('确定性卫生: src 无 Math.random / Date.now / performance.now（纯函数 t 渲染）', `${srcFiles.length} 个文件`);
else fail('确定性卫生: 发现非确定时间/随机源', randHits.slice(0, 5).join(', '));

const urlHits = srcFiles.flatMap((f) => codeLines(f).map((l, i) => (/https?:\/\//.test(l) ? `${path.relative(ROOT, f)}:${i + 1}` : null)).filter(Boolean));
if (urlHits.length === 0) ok('卫生: src 无外链 URL（0 外部素材）');
else fail('卫生: src 出现外链', urlHits.slice(0, 5).join(', '));

const imgRefs = srcFiles.flatMap((f) => codeLines(f).map((l, i) => (/(<img|\.png['\"]|\.jpg['\"]|\.webp['\"]|\.mp3['\"]|\.ogg['\"])/.test(l) ? `${path.relative(ROOT, f)}:${i + 1}` : null)).filter(Boolean));
if (imgRefs.length === 0) ok('卫生: src 不引用位图/音频素材（0 图片 / 0 音频采样）');
else soft('卫生: src 不引用位图/音频素材', false, imgRefs.slice(0, 5).join(', '));

const BANNED = ['instagram', 'tiktok', 'douyin', '抖音', '微信', 'wechat', 'weixin', 'youtube', 'twitter', 'facebook', 'discord', 'whatsapp', 'snapchat', 'reddit', 'netflix', 'spotify', 'bilibili', '小红书', '微博', '快手', 'nintendo', 'mario', 'sonic', 'pokemon', '皮卡丘'];
const sceneFilesAll = walk(path.join(ROOT, 'src/scenes')).filter((f) => f.endsWith('.js'));
const banHits = [];
for (const f of sceneFilesAll) {
  const t = fs.readFileSync(f, 'utf8').toLowerCase();
  for (const b of BANNED) if (t.includes(b)) banHits.push(`${path.basename(f)}:${b}`);
}
if (banHits.length === 0) ok('版权卫生: 场景源码无真实平台/品牌/受保护角色名（虚构界面）', '扫描 ' + BANNED.length + ' 个词');
else fail('版权卫生: 场景源码出现真实品牌名', banHits.slice(0, 8).join(', '));

// ───────────────────────── 3b. 原文硬约束的实现痕迹（A1–A6 / B 项） ─────────────────────────
{
  const rd = (f) => (exists(f) ? read(f) : '');
  const mainS = rd('src/main.js'), titleS = rd('src/titles.js'), scoreS = rd('audio/score.js'), instS = rd('audio/instruments.js');
  // A1/A2：20 格各自标题卡
  const nTitle = (titleS.match(/pos: '(?:bl|tl)'/g) || []).length;
  if (/export function drawEraTitle/.test(titleS) && nTitle === 20 && /EraTitle\.drawEraTitle/.test(mainS)) ok('A1/A2: 20 格时代风标题卡集中在 src/titles.js 并接入主调度', `${nTitle} 条配方；字号 36/20/19`);
  else fail('A1/A2: 20 格标题卡', `drawEraTitle=${/drawEraTitle/.test(titleS)} 配方数=${nTitle} 接入=${/EraTitle\.drawEraTitle/.test(mainS)}`);
  // A3：水墨共用模块被 3/4/5/6/9 引用
  const inkUsers = ['scene03', 'scene04', 'scene05', 'scene06', 'scene09'].filter((n) => /ink\/index\.js/.test(rd(`src/scenes/${n}.js`)) && /MO\.xuan\(/.test(rd(`src/scenes/${n}.js`)));
  const inkApi = exists('src/ink/index.js') && ['xuan', 'wash', 'ink', 'LEVEL', 'splash', 'seal'].every((k) => new RegExp(`export (function|const) ${k}\\b`).test(rd('src/ink/index.js')));
  if (inkUsers.length === 5 && inkApi) ok('A3: 水墨共用渲染 src/ink（宣纸底/墨阶/晕染/飞白/朱印）被 3/4/5/6/9 全部引用');
  else fail('A3: 水墨共用渲染', `引用 ${inkUsers.length}/5；API=${inkApi}`);
  // A4：14→15 通电硬切 + 绿影
  const a4ok = /if \(i === 13\) return C/.test(mainS) && /61,255,139/.test(rd('src/scenes/scene14.js')) && /seg\.index === 14 \?/.test(mainS);
  if (a4ok) ok('A4: 14→15 通电转场（14 末拍不滑出 + 影子轮廓磷光绿 + 15 不淡入硬切接续）');
  else fail('A4: 14→15 通电转场', `camX=${/i === 13\) return C/.test(mainS)} green=${/61,255,139/.test(rd('src/scenes/scene14.js'))} 硬切=${/seg\.index === 14 \?/.test(mainS)}`);
  // A5：8-bit 第二方波
  const a5 = /harm: \(ctx, d, n\)/.test(scoreS) && /if \(a\.harm\) a\.harm\(/.test(scoreS) && /A5：第二方波/.test(scoreS);
  if (a5) ok('A5: 8-bit 第二方波（harm 通道：低五度脉冲 + 八度回声）已排程');
  else fail('A5: 8-bit 第二方波', '未找到 harm 通道');
  // A6：Outro 齐奏全部时代 lead
  const mLead = scoreS.match(/const LEADS = \[([^\]]+)\]/);
  const nLead = mLead ? mLead[1].split(',').filter((x) => x.trim() !== '').length : 0;
  if (nLead >= 19 && /for \(const ei of LEADS\)/.test(scoreS)) ok('A6: Outro 齐奏调用 19 个时代的 lead 乐器（除 17 蒸汽波磁带）', `${nLead} 件`);
  else fail('A6: Outro 齐奏', `LEADS=${nLead}`);
  // B2：面板 60Hz / B5：吟唱 / B6：磁带 1.0
  const b2 = /Math\.round\(local \* 60\)/.test(mainS) && /q \/ 60/.test(mainS);
  const b5 = /export function chant\(/.test(instS) && /I\.chant\(/.test(scoreS);
  const b6 = /linearRampToValueAtTime\(1\.0, t0 \+ 5\.9\)/.test(rd('audio/tape.js')) && !/1\.06/.test(rd('audio/tape.js'));
  if (b2 && b5 && b6) ok('B2/B5/B6: 面板 60Hz、撒哈拉吟唱共振峰 chant()、蒸汽波离场回 1.0');
  else fail('B2/B5/B6: 精致度修项', `60Hz=${b2} chant=${b5} tape1.0=${b6}`);
}

// ───────────────────────── 4. 交付物（有就查；--strict 下缺失=FAIL） ─────────────────────────
function ffprobeJson(args) { try { return JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', ...args], { encoding: 'utf8' })); } catch { return null; } }
const MP4_CANDIDATES = ['out/pelican-test-v3.mp4', 'out/film/pelican-test-v3.mp4'].filter(exists);
if (MP4_CANDIDATES.length) {
  const mp4 = MP4_CANDIDATES[0];
  const j = ffprobeJson(['-show_format', '-show_streams', mp4]);
  if (!j) fail('成片: ffprobe 可读', mp4);
  else {
    const v = j.streams.find((s) => s.codec_type === 'video');
    const a = j.streams.find((s) => s.codec_type === 'audio');
    const dur = parseFloat(j.format.duration);
    const good = v && v.codec_name === 'h264' && v.width === 1920 && v.height === 1080 && v.pix_fmt === 'yuv420p' && v.r_frame_rate === '60/1' && a && a.codec_name === 'aac' && Math.abs(dur - 137) < 0.05;
    const detail = `${mp4}: ${v && v.codec_name} ${v && v.width}x${v && v.height} ${v && v.r_frame_rate} ${v && v.pix_fmt} / ${a && a.codec_name} ${a && a.sample_rate}Hz / ${dur.toFixed(3)}s / ${(j.format.size / 1048576).toFixed(2)}MB`;
    if (good) ok('成片: 1920×1080 60fps h264 yuv420p + AAC + 137.0s', detail); else fail('成片规格不符', detail);
    // 全片解码
    try { execFileSync('ffmpeg', ['-v', 'error', '-i', mp4, '-f', 'null', '-'], { stdio: 'pipe' }); ok('成片: 全片解码零错误'); } catch (e) { fail('成片: 全片解码报错', String(e).slice(0, 200)); }
  }
} else if (STRICT) fail('成片: 存在 out/pelican-test-v3.mp4', '缺失（--strict）'); else info('成片: 尚未渲染（G4）', '缺失，非本阶段项');

const wav = ['audio/out/film_mix.wav'].find(exists);
if (wav) {
  const p = ffprobeJson(['-show_streams', wav]);
  const s = p && p.streams.find((x) => x.codec_type === 'audio');
  if (s && [44100, 48000].includes(+s.sample_rate) && s.channels === 2) ok('配乐: audio/out/film_mix.wav 立体声 44.1/48kHz（原文未限采样率）', `${s.codec_name} ${s.sample_rate}Hz ${s.channels}ch`);
  else fail('配乐: film_mix.wav 规格', JSON.stringify(s && { sr: s.sample_rate, ch: s.channels }));
} else if (STRICT) fail('配乐: audio/out/film_mix.wav 存在', '缺失'); else info('配乐: 待 G3 重渲染', 'v2 的 film_mix.wav 未拷入');

// ───────────────────────── 5. 确定性（--det） ─────────────────────────
if (DET) {
  const tmp = path.join(ROOT, 'out', '_det');
  fs.mkdirSync(tmp, { recursive: true });
  const hashes = [];
  for (const t of [8.5, 39.0, 128.0]) {
    for (let k = 0; k < 2; k++) {
      const outFile = path.join(tmp, `still_${t}.jpg`);
      fs.rmSync(outFile, { force: true });
      execFileSync(process.execPath, ['tools/render.mjs', '--still', String(t), '--out', outFile], { cwd: ROOT, stdio: 'pipe' });
      hashes.push([t, crypto.createHash('sha256').update(fs.readFileSync(outFile)).digest('hex').slice(0, 16)]);
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const bad = [];
  for (let i = 0; i < hashes.length; i += 2) if (hashes[i][1] !== hashes[i + 1][1]) bad.push(`t=${hashes[i][0]}: ${hashes[i][1]} ≠ ${hashes[i + 1][1]}`);
  if (!bad.length) ok('确定性: 3 个时刻同帧两次渲染 sha256 相同', hashes.filter((_, i) => i % 2 === 0).map((h) => `t=${h[0]}:${h[1]}`).join(' '));
  else fail('确定性: 同帧两次渲染不一致', bad.join('; '));
}

// ───────────────────────── 汇总 ─────────────────────────
const hard = rows.filter((r) => r.level === 'HARD');
const softs = rows.filter((r) => r.level === 'SOFT');
const infos = rows.filter((r) => r.level === 'INFO');
const nFail = hard.filter((r) => !r.ok).length;
const nSoftFail = softs.filter((r) => !r.ok).length;
const summary = `TOTAL ${rows.length}  PASS ${hard.filter((r) => r.ok).length}  FAIL ${nFail}  SOFT-WARN ${nSoftFail}  INFO ${infos.length}`;
console.log('\n' + summary);

fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
const txt = rows.map((r) => `[${r.level}${r.ok ? '' : ' FAIL'}] ${r.name}${r.detail ? ' — ' + r.detail : ''}`).join('\n') + '\n\n' + summary + '\n';
fs.writeFileSync(path.join(ROOT, 'out/verify.txt'), txt);
fs.writeFileSync(path.join(ROOT, 'out/verify.json'), JSON.stringify({ at: new Date().toISOString(), strict: STRICT, det: DET, summary: { total: rows.length, pass: hard.filter((r) => r.ok).length, fail: nFail, softWarn: nSoftFail, info: infos.length }, rows }, null, 1));
process.exit(nFail ? 1 : 0);
