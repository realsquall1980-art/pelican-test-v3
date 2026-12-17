// 唯一时间源：BPM、小节、每个版块的起止、标题文案。
// 画面、镜头、字幕、配乐都只从这里取时间——任何一处手写秒数都是音画错位的种子。
// 120 BPM → 一拍 0.5 s，一小节(4拍) 2 s。脚踏一圈 = 两拍 = 1 s。

export const BPM = 120;
export const BEAT = 60 / BPM;        // 0.5 s
export const BAR = BEAT * 4;         // 2 s
export const FPS_DEFAULT = 60;       // 阶段2 实测对比（evidence/INDEX.md R3）后定稿 60；如需 30 改这里即可

export const INTRO_START = 0;
export const INTRO_END = BAR * 2.5;  // 5 s（2.5 小节）
export const SCENE_DUR = BAR * 3;    // 每版块 3 小节 = 6 s
export const SCENES_START = INTRO_END;
export const OUTRO_START = SCENES_START + SCENE_DUR * 20;   // 125 s
export const OUTRO_DUR = BAR * 6;                           // 12 s
export const TOTAL = OUTRO_START + OUTRO_DUR;               // 137 s = 2:17

// 20 个版块：中文名 + 英文名 + 年代 + 占位底色（阶段2/3 会被真实场景替换）
export const SCENES = [
  { zh: '撒哈拉岩画',   en: 'Saharan Rock Art',      year: '约前4000', color: '#8a4a2b' },
  { zh: '埃及壁画',     en: 'Egyptian Mural',        year: '约前1300', color: '#b8923f' },
  { zh: '汉画像石拓片', en: 'Han Stone Rubbing',     year: '约100',    color: '#26241f' },
  { zh: '唐代白描',     en: 'Tang Line Drawing',     year: '约750',    color: '#d8cbb2' },
  { zh: '宋代山水',     en: 'Song Landscape',        year: '约1000',   color: '#a9a291' },
  { zh: '清明上河图',   en: 'Qingming Scroll',       year: '约1100',   color: '#c2b192' },
  { zh: '玛雅抄本',     en: 'Maya Codex',            year: '约1200',   color: '#c8a26a' },
  { zh: '莫卧儿细密画', en: 'Mughal Miniature',      year: '约1600',   color: '#3f6d8e' },
  { zh: '八大山人写意', en: 'Bada Shanren Ink',      year: '约1690',   color: '#ded8c8' },
  { zh: '爪哇皮影戏',   en: 'Javanese Wayang Kulit', year: '约1800',   color: '#6d5330' },
  { zh: '浮世绘',       en: 'Ukiyo-e',               year: '1830s',    color: '#7fa8bf' },
  { zh: '星月夜',       en: 'The Starry Night',      year: '1889',     color: '#2b4a8a' },
  { zh: '呐喊',         en: 'The Scream',            year: '1893',     color: '#b06a3a' },
  { zh: '诺斯费拉图',   en: 'Nosferatu',             year: '1922',     color: '#3a3a3e' },
  { zh: '示波器矢量图', en: 'Oscilloscope',          year: '1950s',    color: '#0c120e' },
  { zh: '8-bit 像素游戏', en: '8-bit Game',          year: '1980s',    color: '#3a2a6a' },
  { zh: '早期聊天窗口', en: 'Chat Window',           year: '2000s',    color: '#8fb6d6' },
  { zh: '蒸汽波',       en: 'Vaporwave',             year: '2010s',    color: '#c877c8' },
  { zh: '竖屏短视频',   en: 'Vertical Short Video',  year: '2020s',    color: '#1a1a1e' },
  { zh: '代码美学',     en: 'Code Aesthetics',       year: '2020s',    color: '#161a22' },
];

export const N = SCENES.length; // 20

// t → 段落信息。kind: 'intro' | 'scene' | 'outro'
export function segment(t) {
  if (t < INTRO_END) return { kind: 'intro', index: -1, local: t, global: t };
  if (t >= OUTRO_START) {
    const local = t - OUTRO_START;
    return { kind: 'outro', index: -1, local, global: t };
  }
  const idx = Math.min(N - 1, Math.floor((t - SCENES_START) / SCENE_DUR));
  const local = t - (SCENES_START + idx * SCENE_DUR);
  return { kind: 'scene', index: idx, local, global: t };
}

// 强拍判定（小节第 1 拍）与拍号，供转场踩点与音乐对位
export const beatIndex = (t) => Math.floor(t / BEAT);
export const onBeat = (t, eps = 0.02) => Math.abs(t / BEAT - Math.round(t / BEAT)) < eps;
export const barPhase = (t) => (t / BAR) % 1;       // 0..1 在小节内的相位
export const beatPhase = (t) => (t / BEAT) % 1;     // 0..1 在拍内的相位

// 版块第 2 小节中点 = 梗/高光时刻（关键帧取帧时刻）
export const highlightTime = (i) => SCENES_START + i * SCENE_DUR + SCENE_DUR / 2;
