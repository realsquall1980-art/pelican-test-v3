// 主题旋律：全片唯一的一段原创主旋律，各版块只换配器与奏法，音高不变。
// 调性 A 小调五声（A C D E G）——同一组音在非洲手鼓、中国五声、教会调式、
// 芯片音乐里都成立，这正是"一段旋律贯穿 20 个时代"能成立的前提。
// 事件用 MIDI 音高（整数）+ 拍位（beat，从主题起点算）+ 时长（拍）。

export const KEY_ROOT = 57;          // A3 作为参照八度
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 旋律 A 段（4 小节 = 16 拍），每拍 0.5s
// [pitch(midi, 相对 A3=57), startBeat, durBeats]
export const THEME_A = [
  [69, 0, 1], [72, 1, 1], [74, 2, 2],
  [76, 4, 1], [74, 5, 1], [72, 6, 2],
  [69, 8, 1], [72, 9, 1], [76, 10, 2],
  [74, 12, 1], [72, 13, 1], [69, 14, 2],
];
// 旋律 B 段（对比，4 小节）：抬到高音区后回落收束
export const THEME_B = [
  [81, 16, 1], [76, 17, 1], [74, 18, 2],
  [72, 20, 1], [74, 21, 1], [76, 22, 2],
  [69, 24, 2], [72, 26, 1], [74, 27, 1],
  [69, 28, 4],
];
export const THEME = [...THEME_A, ...THEME_B];   // 32 拍 = 16 s，可循环
export const THEME_BEATS = 32;

// 和声进行（每小节一个和弦根音，midi）：Am – F – C – G（vi–IV–I–V of C）
export const CHORDS = [57, 53, 48, 55];
export const chordAt = (bar) => CHORDS[((bar % CHORDS.length) + CHORDS.length) % CHORDS.length];

// 主题在时间轴上的落点：Intro 起，每版块取其一段（按小节对齐），Outro 齐奏。
// 规则：版块 i 的主题起点 = SCENE_START(i)（local 0 处进入），一个版块用满 3 小节=6 拍，
// 因此每个版块取主题的连续 6 拍片段（循环取），保证"同一段旋律"从头贯穿到尾。
export function themeNotesAt(t0, beats = 6, phase = 0) {
  const out = [];
  for (const [p, s, d] of THEME) {
    const start = s + phase;
    const rel = ((start % THEME_BEATS) + THEME_BEATS) % THEME_BEATS;
    if (rel < beats) out.push([p, t0 + rel * 0.5, d]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
