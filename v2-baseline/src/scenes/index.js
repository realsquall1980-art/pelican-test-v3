// 场景注册表（阶段3）：版块 id = 序号-1 → src/scenes/sceneNN.js。
// 契约（全部可选，缺省用占位/默认，详见 briefs/CONTRACT.md）：
//   draw(ctx, local, global, meta, env)   面板 1000×1000 内作画（必需）
//   rig(ctx, t, st)                       前景鹈鹕的该风格画法
//   hideRig = true                        前景骨骼隐藏（鹈鹕画在面板内部）
//   zoom(local) → {z, fx, fy, w}          特写镜头
//   title(ctx, i, local, sx0, sw, a)      该时代的标题卡
//   takeover(ctx, local, global, env)     整屏接管；env={VW,VH}
//   roadTint                              该版块路面色
import { draw as drawPlaceholder } from './placeholder.js';
import * as scene01 from './scene01.js';
import * as scene02 from './scene02.js';
import * as scene03 from './scene03.js';
import * as scene04 from './scene04.js';
import * as scene05 from './scene05.js';
import * as scene06 from './scene06.js';
import * as scene07 from './scene07.js';
import * as scene08 from './scene08.js';
import * as scene09 from './scene09.js';
import * as scene10 from './scene10.js';
import * as scene11 from './scene11.js';
import * as scene12 from './scene12.js';
import * as scene13 from './scene13.js';
import * as scene14 from './scene14.js';
import * as scene15 from './scene15.js';
import * as scene16 from './scene16.js';
import * as scene17 from './scene17.js';
import * as scene18 from './scene18.js';
import * as scene19 from './scene19.js';
import * as scene20 from './scene20.js';

const MODS = {
  0: scene01, 1: scene02, 2: scene03, 3: scene04, 4: scene05, 5: scene06,
  6: scene07, 7: scene08, 8: scene09, 9: scene10, 10: scene11, 11: scene12,
  12: scene13, 13: scene14, 14: scene15, 15: scene16, 16: scene17, 17: scene18,
  18: scene19, 19: scene20,
};
export function getMod(i) { return MODS[i] || { draw: drawPlaceholder }; }
export function registerScene(i, mod) { MODS[i] = mod; }
