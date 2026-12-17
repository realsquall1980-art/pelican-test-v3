// 蒸汽波磁带链（规格 18）：
// 1) 在 151.2 BPM、主调+4 半音上合成一段原创 smooth-jazz 素材（FM 电钢大七/小九、
//    无品贝斯、FM 萨克斯变奏、门限混响鼓）——用 OfflineAudioContext 渲成 AudioBuffer；
// 2) playbackRate=0.7937（2^(-4/12)）同时降速降调 4 个半音 → 120 BPM 落回主调；
// 3) 3.5s 长混响（高湿）+ 4kHz 低通 + 0.5Hz LFO 抖带 + 轻磁带底噪；
// 4) 进场"磁带减速"滑落到 0.79，离开在强拍"加速"回 1.0；
// 5) 第 2 小节跳针：截 0.5s 素材循环 3 次再接正常。
import { BEAT } from '../src/beat/timeline.js';
import { mtof } from '../src/beat/theme.js';

const TAPE_RATE = Math.pow(2, -4 / 12);        // 0.7937
const SRC_BPM = 151.2;                          // 素材原速：151.2 × 0.7937 ≈ 120
const SRC_BEAT = 60 / SRC_BPM;
const SRC_SEC = 8 * 4 * SRC_BEAT;               // 8 小节素材（约 12.7s → 慢放后 ≈16s，够 6s 版块用）

// 素材和声（原调 = 主调 A 小调 +4 = C# 小调听感；用 midi 绝对值即可）：
// Fm9 – Bb7#11 – Ebmaj9 – Ab maj9（II–V–I 的慵懒循环，大七/小九齐备）
const CHORD9 = [
  [53, 57, 60, 64, 67],  // Fm9
  [58, 62, 65, 69, 72],  // Bb13sus-ish
  [51, 55, 58, 62, 65],  // Ebmaj9
  [56, 60, 63, 67, 70],  // Abmaj9
];
// 萨克斯变奏（对主题 B 段的慵懒 paraphrase，原调记谱）
const HORN = [
  [76, 0, 1.5], [75, 1.5, 0.5], [72, 2, 2],
  [74, 4, 1], [75, 5, 1], [76, 6, 2],
  [80, 8, 1.5], [79, 9.5, 0.5], [76, 10, 2],
  [74, 12, 1], [72, 13, 1], [71, 14, 2],
];

export async function makeTapeBuffer() {
  const SR = 44100;
  const off = new OfflineAudioContext(2, Math.ceil(SRC_SEC * SR), SR);
  const master = off.createGain(); master.gain.value = 0.5; master.connect(off.destination);

  // 门限混响鼓（简式：噪声+门控增益）
  for (let b = 0; b < 32; b++) {
    const t = b * SRC_BEAT;
    if (b % 8 === 4 || b % 8 === 7) { // 军鼓位
      const len = Math.ceil(SR * 0.5), buf = off.createBuffer(1, len, SR), d = buf.getChannelData(0);
      let s = 12345 + b; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
      const src = off.createBufferSource(); src.buffer = buf;
      const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
      const g = off.createGain();
      g.gain.setValueAtTime(0.5, t); g.gain.setValueAtTime(0.5, t + 0.09);
      g.gain.setValueAtTime(0.0001, t + 0.095);   // 门限硬切=80年代 gated reverb 的干侧；湿侧靠下面 convolver
      src.connect(hp).connect(g).connect(master); src.start(t);
    }
    if (b % 2 === 0) { // kick
      const o = off.createOscillator(); o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const g = off.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.2);
    }
  }
  // FM 电钢（大七/小九铺底）+ 无品贝斯 + FM 萨克斯
  const fmNote = (t, midi, dur, vel, ratio, idx, type) => {
    const car = off.createOscillator(); car.type = type; car.frequency.value = mtof(midi);
    const mod = off.createOscillator(); mod.frequency.value = mtof(midi) * ratio;
    const mg = off.createGain(); mg.gain.setValueAtTime(mtof(midi) * idx, t);
    mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.9);
    mod.connect(mg).connect(car.frequency); mod.start(t); mod.stop(t + dur + 0.02);
    const g = off.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    car.connect(g).connect(master); car.start(t); car.stop(t + dur + 0.02);
  };
  for (let bar = 0; bar < 8; bar++) {
    const ch = CHORD9[bar % 4], t0 = bar * 4 * SRC_BEAT;
    ch.forEach((m, i) => fmNote(t0 + i * 0.012, m - 12, 4 * SRC_BEAT * 0.95, 0.09, 1.5, 0.6, 'sine')); // 电钢
    fmNote(t0, ch[0] - 24, 2 * SRC_BEAT, 0.16, 0.5, 0.1, 'sine');                 // 无品贝斯（正弦近）
    fmNote(t0 + 2 * SRC_BEAT, ch[0] - 24, 2 * SRC_BEAT, 0.14, 0.5, 0.1, 'sine');
  }
  for (const [m, s, d] of HORN) fmNote(s * SRC_BEAT, m, d * SRC_BEAT * 0.9, 0.16, 2.01, 2.2, 'sine'); // 萨克斯
  return off.startRendering();
}

// 在版块时间窗 t0（绝对秒）挂上整条磁带链。tapeBuf 需先 makeTapeBuffer() 渲好。
export function scheduleTape(ctx, dest, t0, tapeBuf, tapeOut) {
  const _play = (buf, when, rate, dur, offset = 0) => {
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    src.connect(tapeOut); src.start(when, offset); src.stop(when + dur + 0.05);
    return src;
  };
  // 带处理链：低通(4kHz) → 混响并联湿声 → dest；LFO 抖带接 playbackRate；底噪
  const dry = ctx.createGain(); dry.gain.value = 0.55;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4000;
  const wet = ctx.createGain(); wet.gain.value = 0.5;
  const conv = ctx.createConvolver();
  { // 3.5s 合成混响 IR（确定性噪声指数衰减）
    const SR = ctx.sampleRate, n = Math.ceil(3.5 * SR), ir = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 777 + c * 13;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / n, 2.2); }
    conv.buffer = ir;
  }
  tapeOut = tapeOut || ctx.createGain();
  tapeOut.connect(lp); lp.connect(dry).connect(dest); lp.connect(conv).connect(wet).connect(dest);
  const wobble = ctx.createOscillator(); wobble.frequency.value = 0.5;
  const wAmt = ctx.createGain(); wAmt.gain.value = 6; // cents 等效：0.35% 深度
  wobble.connect(wAmt); wobble.start(t0); wobble.stop(t0 + 6.2);
  // 底噪
  {
    const SR = ctx.sampleRate, n = Math.ceil(1.0 * SR), nb = ctx.createBuffer(1, n, SR), d = nb.getChannelData(0);
    let s = 99; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0.012;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 800;
    src.connect(hp).connect(g).connect(dest); src.start(t0); src.stop(t0 + 6);
  }
  const L = 6;
  if (!tapeBuf) { console.warn('tape: 缺 buffer'); return; }
  // 正常走带（含进/出场变速）：0–0.7s 从 1.0 滑到 0.7937（进场"磁带减速"）；
  // 5.5s 强拍起 0.4s 加速回 1.0 后离场。跳针：local 2.0–4.0 间用 0.5s 片段×4 次循环。
  const src = ctx.createBufferSource(); src.buffer = tapeBuf; src.loop = true;
  src.playbackRate.setValueAtTime(1.0, t0);
  src.playbackRate.linearRampToValueAtTime(TAPE_RATE, t0 + 0.7);
  src.playbackRate.setValueAtTime(TAPE_RATE, t0 + 5.5);
  src.playbackRate.linearRampToValueAtTime(1.06, t0 + 5.9);
  wAmt.connect(src.playbackRate); // 抖带（加法微扰，rate 单位=倍率；6 cents≈0.00035 由下面缩放）
  wAmt.gain.value = TAPE_RATE * (Math.pow(2, 6 / 1200) - 1) / 2;
  src.connect(tapeOut); src.start(t0, 1.0); src.stop(t0 + 2.0);        // 减速进位段
  // 2.0–4.0：跳针——同一 0.5s 素材循环 4 次
  for (let k = 0; k < 4; k++) {
    const seg = ctx.createBufferSource(); seg.buffer = tapeBuf; seg.loop = false;
    seg.playbackRate.value = TAPE_RATE; wAmt.connect(seg.playbackRate);
    seg.connect(tapeOut); seg.start(t0 + 2.0 + k * 0.5, 4.0, 0.5 / TAPE_RATE + 0.02);
  }
  const tail = ctx.createBufferSource(); tail.buffer = tapeBuf; tail.loop = true;
  tail.playbackRate.setValueAtTime(TAPE_RATE, t0); tail.playbackRate.setValueAtTime(TAPE_RATE, t0 + 5.5);
  tail.playbackRate.linearRampToValueAtTime(1.06, t0 + 5.9);
  wAmt.connect(tail.playbackRate); tail.connect(tapeOut);
  tail.start(t0 + 4.0, 6.5); tail.stop(t0 + L + 0.05);
}
