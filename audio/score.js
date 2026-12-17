// 配乐总谱：把主题旋律按每个版块的配器排进 AudioContext。
// 实时页（AudioContext）与离线渲染（OfflineAudioContext）走同一条代码，
// 保证"实时版和离线版都要对拍"是同一份调度。t 均为全片绝对秒（timeline 同源）。
import { BPM, BEAT, BAR, INTRO_END, SCENE_DUR, OUTRO_START, TOTAL, SCENES } from '../src/beat/timeline.js';
import { themeNotesAt, chordAt, mtof } from '../src/beat/theme.js';
import * as I from './instruments.js';

const beat = (t) => t / BEAT;

// 每版块配器：lead=主旋律乐器, perc=节奏, pad=持续层。函数签名统一
// (ctx, dest, notes, t0, local) —— notes 已换算到本版块时间窗。
const ARR = {
  0: { // 撒哈拉：手鼓 + 人声吟唱（B5：共振峰元音，a/o 交替）
    lead: (ctx, d, n, t0) => { let k = 0; for (const [p, t, dur] of n) { const a = (k++ % 4) < 2; I.chant(ctx, d, t, p - 12, { dur: dur * BEAT * 0.95, vel: 0.30, f1: a ? 640 : 480, f2: a ? 1150 : 860 }); I.flute(ctx, d, t, p, { dur: dur * BEAT * 0.8, vel: 0.10, breath: 0.06, vibHz: 5.2 }); } },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) { const t = t0 + b * BEAT; I.perc(ctx, d, t, { f: b % 4 === 0 ? 96 : 70, dur: 0.22, vel: b % 4 === 0 ? 0.5 : 0.3, slide: 0.5 }); if (b % 2 === 1) I.noiseHit(ctx, d, t + BEAT / 2, { dur: 0.08, vel: 0.12, freq: 3400 }); } },
  },
  1: { // 埃及：竖琴拨奏 + 拍掌
    lead: (ctx, d, n, t0) => { for (const [p, t, dur] of n) { I.pluck(ctx, d, t, p, { dur: 0.9, vel: 0.34, type: 'triangle', cutoff: 1800 }); I.pluck(ctx, d, t + 0.01, p + 12, { dur: 0.5, vel: 0.1, type: 'triangle', cutoff: 2400 }); } },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b += 2) I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.09, vel: 0.22, freq: 1500, q: 0.6 }); },
  },
  2: { // 汉：编钟 + 石磬
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.bell(ctx, d, t, p - 12, { dur: 2.4, vel: 0.3, ratios: [1, 2.0, 2.98, 4.2], am: 3 }); },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b += 4) I.bell(ctx, d, t0 + b * BEAT, 84, { dur: 1.2, vel: 0.12, ratios: [1, 2.4, 4.1] }); },
  },
  3: { // 唐：琵琶轮指 + 板鼓
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) { I.pluck(ctx, d, t, p, { dur: 0.7, vel: 0.36, cutoff: 3000, q: 2 }); for (let k = 1; k < 4; k++) I.pluck(ctx, d, t + k * 0.07, p, { dur: 0.3, vel: 0.12, cutoff: 2600 }); } },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b += 2) I.perc(ctx, d, t0 + b * BEAT, { f: 320, dur: 0.08, vel: 0.2, slide: 0.9, type: 'square' }); },
  },
  4: { // 宋：古琴散泛音 + 无鼓（山水留白）
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) { I.pluck(ctx, d, t, p - 12, { dur: 2.6, vel: 0.3, type: 'sine', cutoff: 900 }); I.pluck(ctx, d, t + 0.02, p + 5, { dur: 1.6, vel: 0.07, type: 'sine', cutoff: 1400 }); } },
  },
  5: { // 清明上河图：笛子 + 锣鼓点
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.flute(ctx, d, t, p, { dur: dur * BEAT * 0.9, vel: 0.3, breath: 0.04 }); },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) { const m = b % 4; if (m === 0) I.perc(ctx, d, t0 + b * BEAT, { f: 150, dur: 0.3, vel: 0.34, slide: 0.4 }); I.noiseHit(ctx, d, t0 + b * BEAT + (m === 2 ? BEAT / 2 : 0), { dur: 0.06, vel: 0.14, freq: 4200 }); } },
  },
  6: { // 玛雅：陶笛 + 木鼓
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.flute(ctx, d, t, p, { dur: dur * BEAT * 0.85, vel: 0.26, breath: 0.14, type: 'sine' }); },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) { if (b % 2 === 0) I.perc(ctx, d, t0 + b * BEAT, { f: 180, dur: 0.16, vel: 0.36, slide: 0.75, type: 'triangle' }); if (b % 4 === 3) I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.05, vel: 0.1, freq: 900 }); } },
  },
  7: { // 莫卧儿：西塔琴（buzz）+ 塔布拉
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) { I.pluck(ctx, d, t, p, { dur: 1.8, vel: 0.3, cutoff: 3200, q: 3, buzz: 1 }); I.pluck(ctx, d, t + 0.04, p - 12, { dur: 1.6, vel: 0.14, type: 'square', cutoff: 1400, buzz: 1 }); } },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) { I.perc(ctx, d, t0 + b * BEAT, { f: b % 4 === 0 ? 110 : 220, dur: 0.12, vel: 0.26, slide: 0.55 }); if (b % 4 === 2) I.noiseHit(ctx, d, t0 + b * BEAT + 0.25, { dur: 0.04, vel: 0.08, freq: 3000 }); } },
  },
  8: { // 八大山人：箫独奏，大留白（保留全部旋律音；留白由箫的长音收尾自然形成）
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.flute(ctx, d, t, p - 12, { dur: dur * BEAT * 1.4, vel: 0.24, breath: 0.09 }); },
  },
  9: { // 皮影：甘美兰（金属感非谐列）
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) { I.bell(ctx, d, t, p + 12, { dur: 1.6, vel: 0.22, ratios: [1, 2.07, 2.86, 4.1], am: 6 }); I.bell(ctx, d, t + 0.03, p + 12.4, { dur: 1.5, vel: 0.14, ratios: [1, 2.07, 2.86], am: 7 }); } },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b += 3) I.perc(ctx, d, t0 + b * BEAT, { f: 240, dur: 0.14, vel: 0.2, slide: 0.85, type: 'square' }); },
  },
  10: { // 浮世绘：三味线
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.pluck(ctx, d, t, p, { dur: 0.8, vel: 0.4, type: 'sawtooth', cutoff: 2000, q: 2.5, buzz: 0.6 }); },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b += 4) I.perc(ctx, d, t0 + b * BEAT, { f: 90, dur: 0.35, vel: 0.32, slide: 0.5 }); },
  },
  11: { // 星月夜：弦乐组（厚）
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.bowed(ctx, d, t, p, { dur: dur * BEAT * 0.98, vel: 0.16 }); },
    pad: null,
  },
  12: { // 呐喊：弦乐 → 2.2s 起走调尖叫
    lead: (ctx, d, n, t0) => {
      for (const [p, t, dur] of n) {
        const scare = t >= t0 + 2.0 && t <= t0 + 4.2;
        I.bowed(ctx, d, t, p, { dur: dur * BEAT, vel: scare ? 0.26 : 0.15, startPitchOffsetCents: scare ? 42 : 0, vibHz: scare ? 8 : 5, vibCents: scare ? 45 : 12 });
      }
    },
    perc: (ctx, d, t0) => { I.noiseHit(ctx, d, t0 + 2.2, { dur: 0.5, vel: 0.3, freq: 900, q: 0.5, type: 'highpass' }); },
  },
  13: { // 诺斯费拉图：默片钢琴（右手旋律轻微错位）+ 管风琴持续
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) { I.piano(ctx, d, t, p, { dur: 1.1, vel: 0.34 }); I.piano(ctx, d, t + 0.03, p - 24, { dur: 1.3, vel: 0.14 }); } },
    pad: (ctx, d, t0) => { I.organ(ctx, d, t0, 45, { dur: 6, vel: 0.1 }); I.organ(ctx, d, t0 + 4, 52, { dur: 2, vel: 0.08 }); },
  },
  14: { // 示波器：正弦蜂鸣 + 电子管嗡嗡；旋钮梗 2.3–3.0 音高扭曲
    lead: (ctx, d, n, t0) => { for (const [p, t, dur] of n) { const wobble = t > t0 + 2.2 && t < t0 + 3.1; I.sineBuzz(ctx, d, t, p + 12, { dur: dur * BEAT * 0.7, vel: 0.24, bend: wobble ? 0.28 : 0 }); } },
    pad: (ctx, d, t0) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 50; const g = ctx.createGain(); g.gain.value = 0.028; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; o.connect(lp).connect(g).connect(d); o.start(t0); o.stop(t0 + 6); },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.02, vel: 0.05, freq: 6500, q: 3 }); I.sineBuzz(ctx, d, t0 + 2.3, 69, { dur: 0.7, vel: 0.3, bend: 0.5 }); },
  },
  15: { // 8-bit：方波旋律 + 三角贝斯 + 噪声鼓；2.5 吃金币音效
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.chip(ctx, d, t, p + 12, { dur: dur * BEAT * 0.55, vel: 0.18 }); },
    harm: (ctx, d, n) => { let k = 0; for (const [p, t, dur] of n) { I.chip(ctx, d, t, p + 7, { dur: BEAT * 0.22, vel: 0.075 }); if (k++ % 2 === 0) I.chip(ctx, d, t + BEAT * 0.25, p + 19, { dur: BEAT * 0.12, vel: 0.05 }); } },   // A5：第二方波（低五度脉冲 + 八度回声）
    pad: null,
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) { if (b % 4 === 0) I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.09, vel: 0.2, freq: 220, q: 0.7, type: 'lowpass' }); else I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.03, vel: 0.07, freq: 5200 }); } I.chip(ctx, d, t0 + 2.5, 88, { dur: 0.07, vel: 0.3 }); I.chip(ctx, d, t0 + 2.6, 93, { dur: 0.12, vel: 0.3 }); },
  },
  16: { // 聊天窗口：MIDI 铃声风（FM 铃）+ 消息提示音打击
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.fm(ctx, d, t, p + 12, { dur: 0.5, vel: 0.2, ratio: 3.5, index: 1.4 }); },
    // 每拍都加轻 hi-hat（原来只加在双数拍，强拍窗会塌成静音）
    perc: (ctx, d, t0) => { const ding = (t, m) => { I.fm(ctx, d, t, m, { dur: 0.4, vel: 0.26, ratio: 2, index: 2 }); }; ding(t0 + 2.0, 84); ding(t0 + 2.5, 81); ding(t0 + 4.5, 84); for (let b = 0; b < 12; b++) I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.03, vel: b % 2 ? 0.06 : 0.09, freq: 7000 }); },
  },
  17: { // 蒸汽波：素材由 tape.js 单独生成（这里只留门限鼓点提示）
    lead: null, perc: null,
  },
  18: { // 短视频：短促流行节拍（sidechain 感的四踩 + clap）
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.fm(ctx, d, t, p + 12, { dur: dur * BEAT * 0.5, vel: 0.16, ratio: 1.5, index: 0.8 }); },
    perc: (ctx, d, t0) => { for (let b = 0; b < 12; b++) { I.perc(ctx, d, t0 + b * BEAT, { f: 120, dur: 0.13, vel: b % 2 ? 0.26 : 0.4, slide: 0.35 }); if (b % 4 === 2) I.noiseHit(ctx, d, t0 + b * BEAT, { dur: 0.1, vel: 0.24, freq: 1700, q: 0.8 }); } },
  },
  19: { // 代码美学：干净钢琴 + pad 合成器
    lead: (ctx, d, n) => { for (const [p, t, dur] of n) I.piano(ctx, d, t, p, { dur: 1.8, vel: 0.32, cents: 2 }); },
    pad: (ctx, d, t0) => { for (let bar = 0; bar < 3; bar++) { const c = chordAt(bar); const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(c - 12); const g = ctx.createGain(); g.gain.value = 0.05; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; o.connect(lp).connect(g).connect(d); o.start(t0 + bar * BAR); o.stop(t0 + bar * BAR + BAR); } },
  },
};
// 11 星月夜的 pad 占位修正（弦乐持续根音）
ARR[11].pad = (ctx, d, t0) => { for (let bar = 0; bar < 3; bar++) { const c = chordAt(bar); I.bowed(ctx, d, t0 + bar * BAR, c - 12, { dur: BAR * 0.95, vel: 0.1, voices: 2 }); } };
// 15 8-bit 三角波贝斯
ARR[15].pad = (ctx, d, t0) => { for (let b = 0; b < 12; b += 2) { const c = chordAt(((b / 4) | 0)); I.chip(ctx, d, t0 + b * BEAT, c - 12, { dur: BEAT * 1.8, vel: 0.16, type: 'triangle' }); } };

// tapeP = makeTapeBuffer() 的 Promise（调用方可先渲好传入；不传则本函数内部渲）
export function scheduleFilm(ctx, dest, t0Global = 0, tapeP = null) {
  if (!tapeP) tapeP = TAPE.makeTapeBuffer().catch((e) => { console.warn('tape render fail', e); return null; });
  const now = (t) => t0Global + t;
  // Intro：低音弦乐长音铺底 + 两声字幕重音
  I.bowed(ctx, dest, now(0.1), 45, { dur: 4.6, vel: 0.14, voices: 4, vibHz: 4 });
  I.bowed(ctx, dest, now(0.1), 52, { dur: 4.6, vel: 0.07, voices: 2 });
  I.perc(ctx, dest, now(2.9), { f: 70, dur: 0.5, vel: 0.5, slide: 0.5 });   // 第二条字幕强拍
  I.bellBike(ctx, dest, now(4.9), 0.5);                                      // 入 1 版块前车铃
  // 20 版块。TRIMS=第一版逐格响度对平（数据源：test_mix 各格 RMS，目标≈0.12）
  const TRIMS = [0.85, 1.25, 0.7, 1.55, 0.75, 0.75, 0.7, 1.0, 0.95, 0.85, 1.2, 1.0, 0.9, 0.85, 1.45, 1.7, 1.65, 2.4, 1.85, 1.0];
  for (let i = 0; i < SCENES.length; i++) {
    const t0 = now(INTRO_END + i * SCENE_DUR);
    const a = ARR[i] || {};
    const g = ctx.createGain(); g.gain.value = TRIMS[i] ?? 1; g.connect(dest);
    const phase = (i * 6) % 32;
    const notes = themeNotesAt(t0, 12, phase).map(([p, t, dur]) => [p, t, dur]);
    if (a.lead) a.lead(ctx, g, notes, t0);
    if (a.harm) a.harm(ctx, g, notes, t0);
    if (a.pad) a.pad(ctx, g, t0);
    if (a.perc) a.perc(ctx, g, t0);
    if (i === 17 && tapeP) tapeP.then((buf) => scheduleTapeRun(ctx, g, t0, buf));
    // 过框车铃+链条节拍（第3小节骑向下一框）
    I.chainTick(ctx, g, t0 + 4 * BEAT, 0.05); I.chainTick(ctx, g, t0 + 4.5 * BEAT, 0.04);
    I.chainTick(ctx, g, t0 + 5 * BEAT, 0.05); I.chainTick(ctx, g, t0 + 5.5 * BEAT, 0.04);
    // 每版块末拍轻车铃（贯穿全片的打击乐锚点；蒸汽波/TRIM 大的格不加，避免抢戏）
    if (![3, 15, 16, 17].includes(i)) I.bellBike(ctx, g, t0 + 5.75 * BEAT, 0.12);
    if (i === 13) I.bellBike(ctx, dest, now(INTRO_END + 14 * SCENE_DUR) - 0.05, 0.35); // 14→15 通电转场车铃
  }
  // Outro：全乐器齐奏主题（两次），推镜渐弱，结尾一声车铃
  scheduleOutro(ctx, dest, now(OUTRO_START));
}

// —— 蒸汽波磁带（规格：151.2 BPM 素材 → 0.7937 倍速回放 + 混响 + 低通 + 抖动 + 底噪）
import * as TAPE from './tape.js';
export const makeTape = () => TAPE.makeTapeBuffer();
function scheduleTapeRun(ctx, dest, t0, buf) { try { TAPE.scheduleTape(ctx, dest, t0, buf); } catch (e) { console.warn('tape fail', e); } }

function scheduleOutro(ctx, dest, t0) {
  // A6（原文：「Outro：所有年代的乐器齐奏主旋律，推镜时渐弱，结尾只剩一声车铃」）
  // 20 个时代各自的 lead 乐器全部上阵齐奏同一个音（17 蒸汽波是磁带声，不入齐奏），
  // 另加低音弦乐托底；推镜 6 小节按 fade 渐弱，第 6 小节末拍后只留车铃。
  const fade = (bar) => [1, 0.86, 0.72, 0.58, 0.44, 0.30][bar] ?? 0.30;
  const LEADS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19];
  const notes = themeNotesAt(t0, 16, 0);
  for (const [p, t, dur] of notes) {
    const bar = Math.min(5, Math.max(0, ((t - t0) / BAR) | 0));
    const gN = ctx.createGain(); gN.gain.value = 0.16 * fade(bar); gN.connect(dest);
    for (const ei of LEADS) {
      const a = ARR[ei] || {};
      if (a.lead) { try { a.lead(ctx, gN, [[p, t, dur]], t0); } catch (e) { /* 单件失败不拖垮齐奏 */ } }
    }
    I.bowed(ctx, gN, t, p - 12, { dur: dur * BEAT, vel: 0.12 });   // 低音弦乐托底
  }
  I.perc(ctx, dest, t0 + 4.5, { f: 60, dur: 0.4, vel: 0.4, slide: 0.4 });          // 闪光灯①
  I.noiseHit(ctx, dest, t0 + 4.5, { dur: 0.12, vel: 0.3, freq: 6000 });
  I.perc(ctx, dest, t0 + 6.5, { f: 60, dur: 0.4, vel: 0.35, slide: 0.4 });         // 闪光灯②
  I.noiseHit(ctx, dest, t0 + 6.5, { dur: 0.12, vel: 0.26, freq: 6000 });
  I.perc(ctx, dest, t0 + 7.0, { f: 60, dur: 0.4, vel: 0.3, slide: 0.4 });          // ③
  I.bellBike(ctx, dest, t0 + 10.5, 0.6);                                           // 结尾唯一一声车铃
}
export { ARR };

