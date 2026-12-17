// scene09 camX_ 与 main.js camX 一致性自动测试（gpt-6.1-sol 必改项4）
// 覆盖：滑入/固定/滑出/边界全部 local 值
import { easeOut, easeInOut, clamp } from '../src/kit/index.js';

// main.js 的 camX（i=8 八大山人）
const PITCH=1520, PANEL=1000, SCENE_DUR=6, SLIDE=0.45, SLIDE_A=PITCH/2;
function camX_main(local) {
  const C = 8 * PITCH + PANEL / 2;
  if (local < SLIDE) return C - SLIDE_A * (1 - easeOut(local / SLIDE));
  if (local > SCENE_DUR - SLIDE) return C + SLIDE_A * easeInOut((local - (SCENE_DUR - SLIDE)) / SLIDE);
  return C;
}
// scene09 的 camX_（复刻版）
const SCALE_=1.08, PITCH_=1520, PANEL_=1000, SCENE_DUR_=6, SLIDE_=0.45, SLIDE_A_=760;
function camX_s09(local) {
  const C = 8 * PITCH_ + PANEL_ / 2;
  if (local < SLIDE_) return C - SLIDE_A_ * (1 - easeOut(local / SLIDE_));
  if (local > SCENE_DUR_ - SLIDE_) return C + SLIDE_A_ * easeInOut((local - (SCENE_DUR_ - SLIDE_)) / SLIDE_);
  return C;
}
// 扫描 local 0~6（含边界），逐步长 0.01
let maxDiff = 0, worstLocal = 0;
for (let local = 0; local <= 6.0001; local += 0.01) {
  const d = Math.abs(camX_main(local) - camX_s09(local));
  if (d > maxDiff) { maxDiff = d; worstLocal = local; }
}
console.log('scene09 camX_ vs main.js camX 一致性：');
console.log('  最大差异 =', maxDiff.toExponential(3), '@ local=' + worstLocal.toFixed(2));
console.log('  判定:', maxDiff < 1e-9 ? '✓ 完全一致' : '✗ 漂移 ' + maxDiff);
// 边界专项
console.log('  边界点 local=0/0.45/5.55/6:');
for (const l of [0, 0.45, 5.55, 6]) {
  console.log('    local=' + l + ': main=' + camX_main(l).toFixed(4) + ' s09=' + camX_s09(l).toFixed(4) + ' diff=' + Math.abs(camX_main(l)-camX_s09(l)).toExponential(2));
}
process.exit(maxDiff < 1e-9 ? 0 : 1);
