// 程序合成乐器库：每个函数把"一个音"排进给定 AudioContext（实时或离线通用）。
// 全部 oscillator + noise + envelope 搭建，零外部采样。参数 t=起始秒，dur=秒，
// vel=0..1。目标节点 dest 由调用方给（总线/分轨）。
import { mtof } from '../src/beat/theme.js';

const G = (ctx, dest, t, v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };

// 基础打击：正弦+指数衰减（鼓/木鼓/锣的核）
export function perc(ctx, dest, t, { f = 120, dur = 0.25, vel = 0.5, decay = 8, type = 'sine', slide = 0.6 } = {}) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
}
// 噪声打击（沙锤/拍手/镲）：带通白噪（确定性 LCG，保证离线渲染逐字节可复现）
let _nr = 0x9e3779b9;
const nrand = () => { _nr ^= _nr << 13; _nr ^= _nr >>> 17; _nr ^= _nr << 5; return ((_nr >>> 0) % 100000) / 100000; };
export function resetNoise() { _nr = 0x9e3779b9; }
export function noiseHit(ctx, dest, t, { dur = 0.12, vel = 0.3, freq = 2000, q = 1, type = 'bandpass' } = {}) {
  const len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (nrand() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = freq; bp.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vel;
  src.connect(bp).connect(g).connect(dest); src.start(t);
}
// 拨弦（琵琶/竖琴/三味线/西塔琴共用底子）：锯齿/三角 + 低通包络
export function pluck(ctx, dest, t, midi, { dur = 0.6, vel = 0.4, type = 'sawtooth', cutoff = 2600, q = 1, detune = 0, buzz = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi); o.detune.value = detune;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q;
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.18), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f).connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  if (buzz > 0) { // 西塔琴蜂鸣：微分音方波伴音
    const b = ctx.createOscillator(); b.type = 'square'; b.frequency.value = mtof(midi) * (1 + buzz * 0.004);
    const bg = ctx.createGain(); bg.gain.setValueAtTime(vel * 0.12, t); bg.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.7);
    b.connect(bg).connect(dest); b.start(t); b.stop(t + dur);
  }
}
// 长音弓弦（弦乐组）：多锯齿 detune + 慢起振 + 揉音
export function bowed(ctx, dest, t, midi, { dur = 1.5, vel = 0.22, voices = 3, vibHz = 5.2, vibCents = 12, startPitchOffsetCents = 0 } = {}) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + Math.min(0.25, dur * 0.25));
  g.gain.setValueAtTime(vel, t + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  lp.connect(g).connect(dest);
  for (let v = 0; v < voices; v++) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.value = mtof(midi) * Math.pow(2, (startPitchOffsetCents + (v - (voices - 1) / 2) * 6) / 1200);
    const lfo = ctx.createOscillator(); lfo.frequency.value = vibHz + v * 0.3;
    const la = ctx.createGain(); la.gain.value = mtof(midi) * (vibCents / 1200);
    lfo.connect(la).connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
    o.connect(lp); o.start(t); o.stop(t + dur + 0.02);
  }
}
// 气鸣长音（笛/箫/竖琴持续/吟唱感）：三角 + 轻微气声噪
export function flute(ctx, dest, t, midi, { dur = 1, vel = 0.3, breath = 0.06, vibHz = 4.5, type = 'triangle' } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi);
  const lfo = ctx.createOscillator(); lfo.frequency.value = vibHz;
  const la = ctx.createGain(); la.gain.value = mtof(midi) * 0.004;
  lfo.connect(la).connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.08);
  g.gain.setValueAtTime(vel, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  if (breath > 0) noiseHit(ctx, dest, t, { dur, vel: breath, freq: mtof(midi) * 2.5, q: 0.7 });
}
// 钟/磬（编钟、甘美兰、锣）：非谐泛音列 + 长衰减
export function bell(ctx, dest, t, midi, { dur = 2.2, vel = 0.3, ratios = [1, 2.0, 2.98, 4.2, 5.4], am = 0 } = {}) {
  const f0 = mtof(midi);
  ratios.forEach((r, i) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * r;
    const g = ctx.createGain();
    const v = vel * Math.pow(0.55, i);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur * (1 - i * 0.12));
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    if (am && i === 0) {
      const l = ctx.createOscillator(); l.frequency.value = am;
      const lg = ctx.createGain(); lg.gain.value = v * 0.4;
      l.connect(lg).connect(g.gain); l.start(t); l.stop(t + dur);
    }
  });
}
// 钢琴（默片/代码美学）：失谐正弦对 + 快衰减
export function piano(ctx, dest, t, midi, { dur = 1.4, vel = 0.4, cents = 4 } = {}) {
  [-cents, cents].forEach((c) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(midi) * Math.pow(2, c / 1200);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  });
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(midi) * 2;
  const g2 = ctx.createGain(); g2.gain.setValueAtTime(vel * 0.16, t); g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.4);
  o2.connect(g2).connect(dest); o2.start(t); o2.stop(t + dur * 0.5);
}
// 管风琴（诺斯费拉图）：持续正弦+八度+五度，attack/release 慢
export function organ(ctx, dest, t, midi, { dur = 1.5, vel = 0.16 } = {}) {
  [1, 2, 3].forEach((h, i) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(midi) * h;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * [1, 0.5, 0.28][i], t + 0.12);
    g.gain.setValueAtTime(vel * [1, 0.5, 0.28][i], t + dur - 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  });
}
// 芯片音（8-bit）：纯方波/三角/噪声，无滤波器（保 NES 味）
export function chip(ctx, dest, t, midi, { dur = 0.22, vel = 0.2, type = 'square', dutyEnv = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t);
  if (dutyEnv) g.gain.setValueAtTime(vel, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.01);
}
// 正弦蜂鸣（示波器）+ 可选频移扭曲（李萨如时刻）
export function sineBuzz(ctx, dest, t, midi, { dur = 0.3, vel = 0.25, bend = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(midi);
  if (bend) {
    o.frequency.setValueAtTime(mtof(midi), t);
    o.frequency.linearRampToValueAtTime(mtof(midi) * (1 + bend), t + dur * 0.5);
    o.frequency.linearRampToValueAtTime(mtof(midi), t + dur);
  }
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.01);
}
// FM 电钢/萨克斯（蒸汽波）：carrier/modulator
export function fm(ctx, dest, t, midi, { dur = 1.2, vel = 0.3, ratio = 2, index = 3, type = 'sine' } = {}) {
  const car = ctx.createOscillator(); car.type = type; car.frequency.value = mtof(midi);
  const mod = ctx.createOscillator(); mod.frequency.value = mtof(midi) * ratio;
  const mg = ctx.createGain();
  mg.gain.setValueAtTime(mtof(midi) * index * 0.4, t);
  mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.8);
  mod.connect(mg).connect(car.frequency); mod.start(t); mod.stop(t + dur + 0.02);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  car.connect(g).connect(dest); car.start(t); car.stop(t + dur + 0.02);
}
// 车铃（贯穿打击乐 / 结尾一声）
export function bellBike(ctx, dest, t, vel = 0.4) {
  bell(ctx, dest, t, 92, { dur: 0.9, vel: vel * 0.5, ratios: [1, 2.76, 5.4, 8.9], am: 18 });
  bell(ctx, dest, t + 0.07, 97, { dur: 0.7, vel: vel * 0.35, ratios: [1, 2.76, 5.4], am: 15 });
}
// 链条节拍（极低电平的节奏织体，16 分律动）
export function chainTick(ctx, dest, t, vel = 0.05) {
  noiseHit(ctx, dest, t, { dur: 0.03, vel, freq: 5200, q: 2 });
}

// 人声吟唱（撒哈拉：元音共振峰）——锯齿基音过两个带通（约 620/1150 Hz，随元音可调）+ 缓起振 + 揉弦
export function chant(ctx, dest, t, midi, { dur = 1, vel = 0.26, f1 = 620, f2 = 1150, vibHz = 5.4 } = {}) {
  const f0 = mtof(midi);
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f0;
  const lfo = ctx.createOscillator(); lfo.frequency.value = vibHz;
  const la = ctx.createGain(); la.gain.value = f0 * 0.010;
  lfo.connect(la).connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.14);
  g.gain.setValueAtTime(vel, t + dur * 0.72);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  for (const [f, q, gain, type] of [[f1, 5.5, 1.0, 'bandpass'], [f2, 7, 0.5, 'bandpass'], [f0 * 0.5, 0.7, 0.28, 'lowpass']]) {
    const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
    const bg = ctx.createGain(); bg.gain.value = gain;
    o.connect(bp).connect(bg).connect(g);
  }
  g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}
