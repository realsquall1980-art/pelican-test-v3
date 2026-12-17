// 共用绘图工具包：确定性随机、噪点纹理、手绘抖动线、文字、p5.brush 离屏笔触层。
// 铁律：一切输出只依赖 (t, seed)，禁止 Math.random / Date.now —— 同一 t 渲两次必须出同一帧。

// ---------- 确定性随机 ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const TAU = Math.PI * 2;
export function hash1(n) { // 整数 → [0,1)
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function noise2(x, y) { // 平滑值噪声 [0,1)
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const s = (a) => a * a * (3 - 2 * a);
  const h = (a, b) => hash1(a * 157.31 + b * 113.97);
  const v00 = h(xi, yi), v10 = h(xi + 1, yi), v01 = h(xi, yi + 1), v11 = h(xi + 1, yi + 1);
  const u = s(xf), v = s(yf);
  return v00 * (1 - u) * (1 - v) + v10 * u * (1 - v) + v01 * (1 - u) * v + v11 * u * v;
}
// 确定性抖动：给 (x,y) 一个稳定小偏移
export const jit = (x, y, amp, s = 0) => (noise2(x * 0.37 + s * 7.7, y * 0.41 + s * 3.3) - 0.5) * 2 * amp;

export const lerp = (a, b, u) => a + (b - a) * u;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
// 0..1 淡入再淡出的窗口
export const window01 = (v, a, b, fa = 0.15, fb = 0.15) => {
  if (v <= a || v >= b) return 0;
  const w = b - a;
  if (v < a + fa * w) return (v - a) / (fa * w);
  if (v > b - fb * w) return (b - v) / (fb * w);
  return 1;
};

// ---------- 字体 ----------
export const F = {
  serif: '"Songti SC","STSong","Songti TC","Noto Serif CJK SC",serif',
  sans: '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',
  latin: '"Times New Roman","Songti SC",serif',
  mono: '"SF Mono","Menlo","Courier New",monospace',
};

// ---------- 文字 ----------
export function text(ctx, str, x, y, { size = 40, fam = F.serif, weight = 400, color = '#1c1a17',
  align = 'left', alpha = 1, spacing = 0 } = {}) {
  if (alpha <= 0.003) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${fam}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  if (spacing) ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = spacing && align === 'center' ? 'left' : align;
  let dx = x;
  if (spacing && align === 'center') {
    const w = ctx.measureText(str).width + spacing * Math.max(0, str.length - 1);
    dx = x - w / 2;
  }
  ctx.fillText(str, dx, y);
  ctx.restore();
}

// ---------- 纹理底 ----------
// 纸/岩底：基色 + 低频斑驳 + 细颗粒（确定性）
export function ground(ctx, w, h, { base = '#efe6d3', mottle = '#d9cbae', mottleA = 0.28,
  grain = '#5a4a33', grainA = 0.10, seed = 1 } = {}) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  const rnd = mulberry32(seed);
  // 低频斑驳：大块半透明椭圆
  ctx.save(); ctx.globalAlpha = mottleA;
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w, y = rnd() * h, r = 60 + rnd() * (w * 0.22);
    ctx.fillStyle = mottle;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.4 + rnd() * 0.6), rnd() * Math.PI, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // 细颗粒
  ctx.save(); ctx.globalAlpha = grainA; ctx.fillStyle = grain;
  for (let i = 0; i < Math.floor(w * h / 900); i++) {
    const x = rnd() * w, y = rnd() * h, s = 0.6 + rnd() * 1.6;
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();
}

// 暗角
export function vignette(ctx, w, h, a = 0.32, color = 'rgba(10,8,6,') {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, color + '0)'); g.addColorStop(1, color + a + ')');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

// ---------- 手绘抖动线 ----------
// 用确定性噪声把直线/圆画成"有呼吸感"的铅笔线（与 p5.brush 同一美学，纯函数可复现）
export function penLine(ctx, x1, y1, x2, y2, { color = '#2c2620', width = 2, amp = 1.6, seed = 0, passes = 2 } = {}) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const n = Math.max(4, Math.floor(len / 14));
  const nx = -dy / len, ny = dx / len; // 法向
  ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let p = 0; p < passes; p++) {
    ctx.globalAlpha = p === 0 ? 1 : 0.35;
    ctx.lineWidth = p === 0 ? width : width * 0.6;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const off = jit(u * len + seed * 13 + p * 101, seed + p * 7, amp);
      const x = x1 + dx * u + nx * off, y = y1 + dy * u + ny * off;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function penCircle(ctx, cx, cy, r, { color = '#2c2620', width = 2, amp = 1.4, seed = 0, from = 0, to = TAU } = {}) {
  const n = Math.max(10, Math.floor(r * (to - from) / 6));
  ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = from + (to - from) * (i / n);
    const off = jit(i * 3.7 + seed * 31, seed, amp);
    const x = cx + Math.cos(a) * (r + off), y = cy + Math.sin(a) * (r + off);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke(); ctx.restore();
}

// 折线（手绘感）
export function penPath(ctx, pts, { closed = false, ...opt } = {}) {
  const P = pts.slice();
  if (closed) P.push(pts[0]);
  for (let i = 0; i < P.length - 1; i++) penLine(ctx, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], { ...opt, seed: (opt.seed || 0) + i * 17 });
}

// ---------- p5.brush 笔触层（全页唯一 p5 实例；实测约束） ----------
// 唯一可靠结构（probe2 验证）：主画布 = p5 2D 实例（连续循环），笔触层 = 它的
// createGraphics(WEBGL)。brush 是全局单例，多个 p5 实例会互相抢绑定（实测：
// 三实例页面里 brush 绑定被搅乱、层内容为空）。每帧 draw 内先 brush.instance(g)
// 再画、随即 drawImage(g.elt) 合成，同一帧内成立。
let _surface = null;
// 书法笔：折线 + 起收笔锥形 + 飞白（确定性）。pts=[{x,y},...]
export function inkStroke(ctx, pts, { w = 6, color = '#1a1712', vary = 0.3, alpha = 1, taper = true } = {}) {
  if (!pts || pts.length < 2) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.strokeStyle = color;
  let total = 0; const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segs.push(d); total += d;
  }
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const u = total > 0 ? acc / total : 0;
    const v = total > 0 ? (acc + segs[i - 1]) / total : 1;
    acc += segs[i - 1];
    // 锥形：起笔 0.45 → 中段 1 → 收笔 0.25
    const prof = (k) => taper ? 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (k > 0.75 ? (1 - k) / 0.25 * 0.7 + 0.3 : 1) : 1;
    const wA = w * prof(u), wB = w * prof(v);
    const dx = b.x - a.x, dy = b.y - a.y, L = segs[i - 1] || 1;
    const nx = -dy / L, ny = dx / L;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * wA / 2, a.y + ny * wA / 2);
    ctx.lineTo(b.x + nx * wB / 2, b.y + ny * wB / 2);
    ctx.lineTo(b.x - nx * wB / 2, b.y - ny * wB / 2);
    ctx.lineTo(a.x - nx * wA / 2, a.y - ny * wA / 2);
    ctx.closePath(); ctx.fill();
    // 飞白：中段高浓处随机留出细缝
    if (vary > 0) {
      const n = Math.max(1, Math.round(L / 9));
      for (let k = 0; k < n; k++) {
        const f = (k + hash1(i * 131 + k * 7)) / n;
        if (hash1(i * 977 + k * 31) > 1 - vary * 0.5) continue;
        const px = a.x + dx * f, py = a.y + dy * f, ww = lerp(wA, wB, f);
        ctx.save(); ctx.globalAlpha = alpha * 0.55; ctx.strokeStyle = 'rgba(240,232,215,0.9)';
        ctx.lineWidth = Math.max(0.4, ww * 0.16);
        ctx.beginPath(); ctx.moveTo(px + nx * ww * 0.22, py + ny * ww * 0.22);
        ctx.lineTo(px + dx / n * 0.8 + nx * ww * 0.22, py + dy / n * 0.8 + ny * ww * 0.22); ctx.stroke(); ctx.restore();
      }
    }
  }
  ctx.restore();
}
// 纸/墙颗粒（dark=true 做暗点，false 做亮点）
export function paperGrain(ctx, w, h, amount = 0.05, seed = 1, dark = true, n = 2600) {
  const rnd = mulberry32(seed);
  ctx.save(); ctx.globalAlpha = amount;
  ctx.fillStyle = dark ? '#2b241a' : '#fff8e8';
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, s = rnd() < 0.9 ? 1 : 2;
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();
}
// 朱印（虚构印章：白文方印，字用现代中文亦可）
export function sealStamp(ctx, x, y, size, str, { alpha = 0.9, bg = '#a2231d' } = {}) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = bg; ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(255,240,225,0.55)'; ctx.lineWidth = Math.max(1, size * 0.045);
  ctx.strokeRect(x + size * 0.07, y + size * 0.07, size * 0.86, size * 0.86);
  const chars = [...String(str)].slice(0, 4);
  const cols = chars.length > 1 ? 2 : 1, rows = Math.ceil(chars.length / cols);
  ctx.fillStyle = '#f7eee2'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.font = `700 ${size * 0.36}px ${F.serif}`;
  chars.forEach((c, i) => {
    const cc = i % cols, rr = (i / cols) | 0;
    ctx.fillText(c, x + size * (cc + 0.5) / cols, y + size * (rr + 0.5) / rows);
  });
  ctx.restore();
}

export function initBrushSurface(P, opts = {}) {
  if (_surface) return _surface;
  const st = { g: null, p: null, ctx: null, cv: null, frame: 0 };
  new P((p) => {
    p.setup = () => {
      p.createCanvas(opts.w || 1920, opts.h || 1080);
      p.pixelDensity(1);
      const g = p.createGraphics(opts.size || 1000, opts.size || 1000, p.WEBGL);
      g.pixelDensity(1);
      brush.instance(g);
      brush.load();
      st.g = g; st.p = p; st.cv = p.canvas; st.ctx = p.drawingContext;
      window.__brushReady = true;
      if (opts.onReady) opts.onReady();
    };
    p.draw = () => {
      st.frame = p.frameCount;
      if (opts.onFrame) opts.onFrame(st.ctx, p);
    };
  }, opts.holder);
  _surface = {
    get ready() { return !!window.__brushReady && !!st.g; },
    get ctx() { return st.ctx; },
    get canvas() { return st.cv; },
    frameNo() { return st.frame; },
    // 等下一帧 draw 完成（用于 seek 后取帧）
    nextFrame() {
      return new Promise((res) => {
        const start = st.frame;
        const chk = () => (st.frame !== start ? res(st.frame) : requestAnimationFrame(chk));
        requestAnimationFrame(chk);
      });
    },
    // 只能在 onFrame（draw 内）调用。job(g, brush) 用 WEBGL 中心原点坐标。
    // 注意：不要在 g 上调 randomSeed——p5 2.3.4 的 graphics 层该方法内部损坏（_lcgSetSeed 缺失）。
    // 可复现性由"每帧调用序列固定"保证（实测两次渲同帧 md5 一致）。
    paint(seed, job) {
      const g = st.g;
      g.clear();
      brush.instance(g);   // 顺序敏感：probe2 实测 = clear → instance → 画 → 同帧合成
      job(g, brush);
      return g.elt;
    },
  };
  return _surface;
}
export const surface = () => _surface;
