'use strict';
/* ═══ filmkit/rig2.js — universal character rig v2.0.2 ═══════════════════════════════════════
   Deterministic and dependency-free (canvas 2D only). A frame is a pure function of
   (character, t, motion), so stills, renders and QA probes always agree.

   v2.0.1  gait phase undoes sin(yaw) foreshortening (3/4-view walks slid by 1 − sin yaw);
           motion() rejects walks with changing yaw or yaw within 20° of front/back;
           selfTest walks at yaw 55 and walks left.
   v2.0.2  arm FK is projected by view like the feet (forward × sin yaw, sideways × cos yaw), so
           forward reaches no longer swing across the body in front views; new abN/abF channels
           (sideways raise, default 7°); wave and shrug re-authored with them; attach points and
           elbow hints keep each hand on its own side in back views; the `ear` hint can no longer
           tie, so the elbow cannot flip across the face; selfTest checks faces, sides and pops.

   v2.1.0  look.style: 'lamp' (opt-in; without it every drawing is unchanged): one light direction for the whole
           figure, tinted thin outlines, a jaw, smaller eyes, hands with fingers. Give the light to draw():
             R.draw(ctx, hero, t, M, { light: { x, y, warm: '#ffb862', amb: 0.5 } })   // canvas px
           motion({ hold: { N: { draw(ctx, hr, u, flat) } } }) puts a tool between palm and fingers (hand frame: +y along the
           forearm, x across the palm; hr = hand radius; hold.N.ang bends the wrist in degrees; flat = the shadow colour when only a silhouette is wanted, u = local units per metre when heightM is given).
           R.wallShadow() throws the figure's shadow; R.cycle() loops a pose; proportions documentary, teen, child.

   const R = require('../../rig2.js');
   const hero = R.character({ id: 'plotter', outfit: 'waaf1940' });
   const M = R.motion({
     x: [[0, 620], [2.4, 900]], y: 880, k: 1, yaw: R.VIEWS.threeQuarter, walk: true,
     pose: [[0, 'stand'], [2.4, 'stand'], [2.8, 'listen'], [4.2, 'listen']],
     face: [[0, 'neutral'], [2.6, 'focus'], [3.8, 'pleased']],
     lookAt: [1200, 560] });
   const A = R.draw(ctx, hero, st.lt, M);   // t = shot-local seconds; A = anchors in canvas px

   Local frame: origin on the floor under the pelvis, +x = the way the character faces, +y = down.
   Limb angles are degrees from straight down, + = forward; abN/abF raise an arm sideways. Pose distances are in leg lengths (L),
   so every preset works at every proportion. yaw: 90 side, 55 three-quarter, 0 front, 180 back.
   "N" = near limbs, "F" = far limbs. Figure height = 300 × k px (top of skull).
   Walking: hold yaw constant while walk is on, and keep it at least 20° from front or back.
   ═════════════════════════════════════════════════════════════════════════════════════════ */
const VERSION = '2.1.0';
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, s) => [a[0] * s, a[1] * s];
const mix = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const up = (a, len) => [len * Math.sin(a), -len * Math.cos(a)];      // along a spine tilted a (rad), + = toward +x
const polar = (a, len) => [len * Math.sin(a), len * Math.cos(a)];    // along a limb hanging a (rad) from straight down
const ease = {
  linear: x => clamp(x, 0, 1),
  inOut: x => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
  out: x => 1 - Math.pow(1 - clamp(x, 0, 1), 3),
  in: x => Math.pow(clamp(x, 0, 1), 3),
  outBack: (x, s = 1.70158) => { x = clamp(x, 0, 1) - 1; return 1 + (s + 1) * x * x * x + s * x * x; },
};
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hashStr = str => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 997; };
function noise(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; }
function shade(hex, f) {                                             // hex colours only; anything else passes through
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
  const n = parseInt(m[1], 16), c = v => clamp(Math.round(v * f), 0, 255);
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// ── keyframes ────────────────────────────────────────────────────────────────────────────────
function kfStep(kf, t, def) { if (!kf || !kf.length) return def; let v = kf[0][1]; for (const k of kf) { if (t >= k[0]) v = k[1]; else break; } return v; }
// monotone cubic Hermite: continuous velocity, never overshoots, starts and ends at rest (slow in, slow out)
function kfSmooth(kf, t, def) {
  if (!kf || !kf.length) return def;
  const n = kf.length;
  if (n === 1 || t <= kf[0][0]) return kf[0][1];
  if (t >= kf[n - 1][0]) return kf[n - 1][1];
  const sec = [];
  for (let j = 1; j < n; j++) sec.push((kf[j][1] - kf[j - 1][1]) / Math.max(1e-6, kf[j][0] - kf[j - 1][0]));
  const m = new Array(n); m[0] = 0; m[n - 1] = 0;
  for (let j = 1; j < n - 1; j++) m[j] = sec[j - 1] * sec[j] <= 0 ? 0 : 2 / (1 / sec[j - 1] + 1 / sec[j]);
  let i = 1; while (i < n - 1 && t > kf[i][0]) i++;
  const a = kf[i - 1], b = kf[i], h = Math.max(1e-6, b[0] - a[0]);
  const p = clamp((t - a[0]) / h, 0, 1), p2 = p * p, p3 = p2 * p;
  return (2 * p3 - 3 * p2 + 1) * a[1] + (p3 - 2 * p2 + p) * h * m[i - 1] + (-2 * p3 + 3 * p2) * b[1] + (p3 - p2) * h * m[i];
}
// second-order follower (frequency f Hz, damping z) for drag, overshoot and settle on loose parts.
// Re-simulated over a trailing window at a fixed 60 Hz on every call: random-access and deterministic.
function follow(sample, t, o = {}) {
  const f = o.f != null ? o.f : 1.6, z = o.z != null ? o.z : 0.35, win = o.window != null ? o.window : 1.4;
  const w = TAU * f, t0 = Math.max(o.t0 != null ? o.t0 : -Infinity, t - win);
  let y = sample(t0), v = 0;
  if (!(t > t0)) return y;
  const h = 1 / 60, n = Math.floor((t - t0) / h);
  const step = (tt, dt) => { v += dt * (w * w * (sample(tt) - y) - 2 * z * w * v); y += dt * v; };
  for (let i = 1; i <= n; i++) step(t0 + i * h, h);
  step(t, t - (t0 + n * h));
  return y;
}
// two-bone IK by the law of cosines; `hint` chooses which side the middle joint bends toward
function ik2(root, target, l1, l2, hint) {
  let dx = target[0] - root[0], dy = target[1] - root[1], D = Math.hypot(dx, dy);
  if (D < 1e-6) { dx = 0; dy = 1; D = 1e-6; }
  const ux = dx / D, uy = dy / D, maxD = (l1 + l2) * 0.9995, minD = Math.abs(l1 - l2) * 1.0005 + 1e-6;
  const short = Math.max(0, D - maxD, minD - D), Dc = clamp(D, minD, maxD);
  const a = (l1 * l1 + Dc * Dc - l2 * l2) / (2 * Dc), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const m = [root[0] + ux * a, root[1] + uy * a];
  const e1 = [m[0] - uy * h, m[1] + ux * h], e2 = [m[0] + uy * h, m[1] - ux * h];
  const dot = e => (e[0] - root[0]) * hint[0] + (e[1] - root[1]) * hint[1];
  return { mid: dot(e1) >= dot(e2) ? e1 : e2, end: [root[0] + ux * Dc, root[1] + uy * Dc], short };
}

// ── proportions and builds (model sheet: 300 local units from floor to top of skull) ─────────
const PROPORTIONS = { chibi: 3.6, explainer: 4.5, mature: 5.6, documentary: 6.3, teen: 5.7, child: 5.0 };   // heads tall
const BUILDS = {
  slim: { w: 0.86, hip: 1, belly: 0.9, limb: 0.88 }, average: { w: 1, hip: 1, belly: 1, limb: 1 },
  stocky: { w: 1.18, hip: 1.05, belly: 1.25, limb: 1.15 }, curvy: { w: 1, hip: 1.18, belly: 0.95, limb: 1 },
};
function dims(heads, build) {
  const H = 300, D = H / heads, rem = H - D, b = BUILDS[build] || BUILDS.average;
  return { H, r: D / 2, rem, neck: 0.035 * rem, torso: 0.36 * rem, thigh: 0.30 * rem, shin: 0.28 * rem, ankle: 0.025 * rem,
    upper: 0.25 * rem, fore: 0.22 * rem, hand: 0.045 * rem, foot: 0.12 * rem,
    shoulderHalf: 0.14 * rem * b.w, hipHalf: 0.10 * rem * b.w * b.hip, chestD: 0.20 * rem * b.w,
    waistD: 0.16 * rem * b.w * b.belly, hipD: 0.18 * rem * b.w * b.hip,
    armW: 0.055 * rem * b.limb, legW: 0.07 * rem * b.limb, neckW: 0.05 * rem * b.limb };
}

// ── looks and outfits ────────────────────────────────────────────────────────────────────────
// Outfit colours and details are approximations. Check each against period photographs before use:
// a costume on screen is a claim like any other.
const LOOK = {
  skin: '#e0b48e', hair: '#3a2a20', hairStyle: 'short', facialHair: 'none', brow: null, eyes: '#2b2a33', blush: '#e48a80',
  hat: 'none', hatColor: '#4a5a78', top: '#7a8aa6', sleeveColor: null, sleeves: 'long', shirt: '#ece8de', collar: 'none',
  tie: null, vest: null, buttons: null, buckle: '#c9a64a', belt: null, badge: null, apron: null, jacket: 0,
  bottom: 'trousers', bottomColor: '#3c4658', skirtLen: 0.55, legs: null, shoes: '#2a221c', crest: null,
  mic: false, headsetColor: '#2b2e36', accessories: [], ink: '#1d1b22', line: 1, headK: 1, cheat: 15,
};
const OUTFITS = {
  waaf1940: { top: '#5b6f94', collar: 'shirt', shirt: '#cdd8ea', tie: '#1f2430', buttons: '#d4b45a', belt: '#4f6286', jacket: 0.1,
    bottom: 'skirt', bottomColor: '#5b6f94', skirtLen: 0.56, legs: '#b5967c', shoes: '#1d1916', hatColor: '#5b6f94',
    hairStyle: 'nape', hair: '#4a3224', skin: '#e6bf9c' },
  raf1940: { top: '#5b6f94', collar: 'shirt', shirt: '#cdd8ea', tie: '#1f2430', buttons: '#d4b45a', belt: '#4f6286', jacket: 0.12,
    bottomColor: '#56698d', shoes: '#151311', hat: 'peaked', hatColor: '#4c5e82', hairStyle: 'sidepart', hair: '#2e231c' },
  clerk1900: { top: '#ece7da', sleeves: 'garter', vest: '#3a332e', collar: 'high', shirt: '#f4f1ea', tie: '#25252c',
    bottomColor: '#38363a', shoes: '#1c1a18', hat: 'visor', hatColor: '#2f6b47', hairStyle: 'sidepart', hair: '#3b2c22',
    facialHair: 'moustache', accessories: ['glasses'] },
  worker1880: { top: '#8c6f4f', sleeves: 'rolled', vest: '#45403a', bottomColor: '#4a4b55', shoes: '#2b221b', hat: 'flatcap',
    hatColor: '#5d544a', hairStyle: 'short', hair: '#3a2a1e', facialHair: 'stubble' },
  operator1920: { top: '#efe9dc', collar: 'shirt', shirt: '#f6f2e8', tie: '#3a4a6a', bottom: 'skirt', bottomColor: '#2e2f38',
    skirtLen: 0.82, legs: '#3a3a42', shoes: '#1b1a1d', hairStyle: 'bob', hair: '#5a3a26', accessories: ['headset'], mic: true },
  nurse1915: { top: '#8fa7c4', collar: 'shirt', shirt: '#f6f4ee', apron: '#f7f5ef', bottom: 'skirt', bottomColor: '#8fa7c4',
    skirtLen: 0.84, legs: '#2e2a2a', shoes: '#1b1918', hat: 'nurse', hatColor: '#f7f5ef', hairStyle: 'nape', hair: '#4a3020' },
  legionary: { top: '#a8432f', sleeves: 'short', bottom: 'robe', bottomColor: '#a8432f', skirtLen: 0.42, belt: '#5a3a22',
    shoes: '#6b4a2e', hat: 'helmet', hatColor: '#9c9a94', crest: '#b8342a', hairStyle: 'short', hair: '#2a2018' },
  suit1940: { top: '#5d5a54', collar: 'shirt', shirt: '#eeeae0', tie: '#6a2c2c', buttons: '#2a2826', jacket: 0.16,
    bottomColor: '#55524c', shoes: '#1a1715', hat: 'bowler', hatColor: '#2a2624', hairStyle: 'sidepart', hair: '#2a211b' },
  officer1912: { top: '#1e2a44', buttons: '#c9a64a', jacket: 0.14, bottomColor: '#1e2a44', shoes: '#141210', hat: 'peaked',
    hatColor: '#1e2a44', hairStyle: 'short', hair: '#3a2a1e', facialHair: 'beard' },
};
const SKINS = ['#f1cfb0', '#e6bf9c', '#d6a47c', '#b9825a', '#8d5a3b', '#5e3b27'];
// hairline heights in head radii: `side` = where the hair ends at the sides and back, `front` = forehead
const HAIR = {
  short: { side: 0.08, front: -0.46 }, sidepart: { side: 0.0, front: -0.5, part: true }, bob: { side: 0.68, front: -0.38 },
  bun: { side: 0.08, front: -0.44, bun: 'top' }, nape: { side: 0.18, front: -0.44, bun: 'nape' },
  long: { side: 1.45, front: -0.42, long: true }, ponytail: { side: 0.08, front: -0.48, tail: true },
  curly: { side: 0.3, front: -0.5, curly: true }, bald: { none: true }, veil: { side: 1.1, front: -0.55 },
};
const VIEWS = { side: 90, threeQuarter: 55, front: 0, back: 180 };

// ── poses (authored in side view; angles in degrees, distances in leg lengths) ─────────────
const POSE0 = { lean: 0, chest: 0, neck: 0, headTilt: 0, headTurn: 0, shrug: 0,
  shN: 5, elN: 10, wrN: 0, abN: 7, shF: -3, elF: 12, wrF: 0, abF: 7, handN: 'open', handF: 'open', toN: null, toF: null,
  pelvisX: 0, drop: 0, footN: 0.07, footF: -0.07, liftN: 0, liftF: 0,
  legN: 'ground', legF: 'ground', thN: 0, knN: 0, thF: 0, knF: 0, sit: 0, idle: 1 };
const NUM_CH = Object.keys(POSE0).filter(c => typeof POSE0[c] === 'number');
const STR_CH = ['handN', 'handF', 'legN', 'legF'];
// toN/toF = attach points the hand reaches by IK: chin mouth ear brow chest heart hip back lap
const POSES = {
  stand: {},
  relaxed: { shN: 3, elN: 8, shF: -2, elF: 8, footN: 0.05, footF: -0.06 },
  attention: { lean: -1, chest: -3, shN: 0, elN: 2, shF: 0, elF: 2, footN: 0.02, footF: -0.02, handN: 'flat', handF: 'flat' },
  handsBehind: { toN: 'back', toF: 'back', chest: -2 },
  handsOnHips: { toN: 'hip', toF: 'hip', handN: 'fist', handF: 'fist', chest: -4, footN: 0.1, footF: -0.1 },
  point: { shN: 82, elN: 4, handN: 'point', lean: 2 },
  present: { shN: 48, elN: 32, handN: 'flat', lean: 1 },
  reach: { shN: 70, elN: 12, lean: 6, footN: 0.12 },
  think: { toN: 'chin', handN: 'fist', shF: 30, elF: 75, headTilt: 7, neck: 4 },
  listen: { toN: 'ear', handN: 'flat', headTilt: -6, neck: -2 },
  salute: { toN: 'brow', handN: 'flat', chest: -3, lean: -1, footN: 0.02, footF: -0.02 },
  shrug: { shN: -8, elN: 78, shF: -8, elF: 78, abN: 34, abF: 34, shrug: 0.03, neck: -5, headTilt: 9 },
  carry: { shN: 30, elN: 62, shF: 30, elF: 62, handN: 'grip', handF: 'grip', lean: -3 },
  write: { sit: 1, lean: 16, neck: 10, headTilt: 16, shN: 38, elN: 72, handN: 'grip', shF: 30, elF: 80, handF: 'flat' },
  sit: { sit: 1, lean: 3, shN: 26, elN: 58, shF: 24, elF: 60 },
  sitBack: { sit: 1, lean: -8, chest: -4, shN: 10, elN: 40, shF: 8, elF: 40 },
  lean: { lean: 14, shN: 50, elN: 55, shF: 46, elF: 58, footN: 0.18, footF: -0.12 },
  crouch: { drop: 0.38, lean: 32, neck: -10, shN: 48, elN: 14, shF: 40, elF: 20, footN: 0.16, footF: -0.12 },
  kneel: { drop: 0.5, lean: 4, legF: 'fk', thF: 4, knF: 92, footN: 0.36, shN: 20, elN: 40, shF: 14, elF: 30 },
  wave: { shN: -20, abN: 150, elN: 25, handN: 'flat', headTilt: -4 },
  shock: { lean: -9, chest: -6, shN: 38, elN: 96, shF: 34, elF: 100, footF: -0.16 },
  tired: { lean: 7, chest: 9, neck: 12, headTilt: 6, shN: 1, elN: 4, shF: -1, elF: 4, drop: 0.015 },
  proud: { lean: -2, chest: -7, neck: -4, toN: 'hip', toF: 'hip', handN: 'fist', handF: 'fist' },
  push: { lean: 12, drop: 0.04, footN: 0.24, footF: -0.22, shN: 62, elN: 26, shF: 58, elF: 30, handN: 'grip', handF: 'grip' },
  runArms: { elN: 72, elF: 72, handN: 'fist', handF: 'fist' },
};

// ── faces: brows, lids, gaze, mouth move independently ─────────────────────────────────────
// bh brow height, bt brow tilt (+ inner ends up = worry, − = anger), ba one brow raised,
// lid upper lid closed, squint lower lid up, gx/gy gaze, mc mouth curve, mo open, mw width, talk 0..1
const FACE0 = { bh: 0, bt: 0, ba: 0, lid: 0.12, squint: 0, gx: 0, gy: 0, mc: 0.12, mo: 0, mw: 1, blush: 0, talk: 0, blink: 0 };
const FACE_CH = Object.keys(FACE0);
const FACES = {
  neutral: {},
  focus: { bh: -0.25, bt: -0.3, lid: 0.35, gy: 0.45, mc: 0, mw: 0.8 },
  alert: { bh: 0.55, bt: 0.15, lid: 0, mo: 0.12, mw: 0.8, mc: 0 },
  worried: { bh: 0.3, bt: 0.85, lid: 0.18, mc: -0.45, mw: 0.85 },
  pleased: { bh: 0.15, lid: 0.18, squint: 0.35, mc: 0.7, mw: 1.1, blush: 0.4 },
  amused: { bh: 0.3, squint: 0.55, mc: 1, mo: 0.35, mw: 1.2, blush: 0.6 },
  tired: { bh: -0.1, bt: 0.3, lid: 0.55, gy: 0.3, mc: -0.15, mw: 0.9 },
  sad: { bh: 0.1, bt: 1, lid: 0.35, gy: 0.45, mc: -0.7, mw: 0.9 },
  surprised: { bh: 0.95, lid: 0, mo: 0.7, mw: 0.7, mc: 0 },
  determined: { bh: -0.35, bt: -0.75, lid: 0.25, mc: -0.12, mw: 0.9 },
  annoyed: { bh: -0.2, bt: -0.5, ba: 0.4, lid: 0.42, mc: -0.3, mw: 0.85 },
  skeptical: { ba: 0.85, bt: -0.2, lid: 0.3, mc: -0.2, mw: 0.9 },
  thinking: { ba: 0.4, gy: -0.6, gx: 0.3, mc: -0.05, mw: 0.85 },
  speaking: { talk: 0.55, bh: 0.15, mc: 0.2 },
};

function resolvePose(p) {
  if (p && p.__full) return p;
  const o = typeof p === 'string' ? { base: p } : (p || {});
  if (o.base && !POSES[o.base]) throw new Error('rig2: unknown pose "' + o.base + '"');
  const out = Object.assign({}, POSE0, POSES[o.base] || {}, o); out.__full = true; return out;
}
function resolveFace(f) {
  if (f && f.__full) return f;
  const o = typeof f === 'string' ? { base: f } : (f || {});
  if (o.base && !FACES[o.base]) throw new Error('rig2: unknown face "' + o.base + '"');
  const out = Object.assign({}, FACE0, FACES[o.base] || {}, o); out.__full = true; return out;
}
// keys [[t, presetName, overrides], …] in shot-local seconds. Numbers ease through every key with
// continuous velocity; hand shapes and leg modes switch halfway; attach targets cross-fade.
function poseKeys(keys, t) {
  const full = keys.map(([kt, name, ov]) => [kt, resolvePose(Object.assign({ base: name }, ov || {}))]);
  const out = { __full: true };
  for (const c of NUM_CH) out[c] = kfSmooth(full.map(([kt, p]) => [kt, p[c]]), t, POSE0[c]);
  let i = 0; while (i + 1 < full.length && t >= full[i + 1][0]) i++;
  const j = Math.min(i + 1, full.length - 1), a = full[i][1], b = full[j][1];
  const p = j === i ? 0 : sm((t - full[i][0]) / (full[j][0] - full[i][0]));
  for (const c of STR_CH) out[c] = p < 0.5 ? a[c] : b[c];
  out.toN = { a: a.toN, b: b.toN, p }; out.toF = { a: a.toF, b: b.toF, p };
  return out;
}
function faceKeys(keys, t) {
  const full = keys.map(([kt, name, ov]) => [kt, resolveFace(Object.assign({ base: name }, ov || {}))]);
  const out = { __full: true };
  for (const c of FACE_CH) out[c] = kfSmooth(full.map(([kt, f]) => [kt, f[c]]), t, FACE0[c]);
  return out;
}

// ── characters and motion ─────────────────────────────────────────────────────────────────────
let AUTO_ID = 0;
function character(spec = {}) {
  const heads = spec.heads || PROPORTIONS[spec.proportions || 'explainer'];
  if (!heads) throw new Error('rig2: unknown proportions "' + spec.proportions + '"');
  if (spec.outfit && !OUTFITS[spec.outfit]) throw new Error('rig2: unknown outfit "' + spec.outfit + '"');
  const id = spec.id || 'char' + (++AUTO_ID);
  const look = Object.assign({}, LOOK, OUTFITS[spec.outfit] || {}, spec.look || {});
  look.accessories = (look.accessories || []).slice();
  return { id, heads, d: dims(heads, spec.build), look, seed: spec.seed != null ? spec.seed : hashStr(id),
    overlap: spec.overlap !== false, secondary: spec.secondary !== false };
}
const fnOf = v => (typeof v === 'function' ? v : () => v);
const keyed = (v, def) => (typeof v === 'function' ? v
  : Array.isArray(v) && Array.isArray(v[0]) ? (t => kfSmooth(v, t, v[0][1]))
  : () => (v == null ? def : v));
// a walk can only stay slide-free with a constant yaw that is not near front or back
function checkWalkYaw(yaw) {
  const ys = yaw == null ? [90] : typeof yaw === 'number' ? [yaw] : Array.isArray(yaw) ? yaw.map(k => k[1]) : null;
  if (!ys) return;                                                   // yaw given as a function: the caller's responsibility
  if (ys.some(v => v !== ys[0])) throw new Error('rig2: yaw must stay constant while walk is on (feet would slide); turn while standing');
  if (Math.abs(Math.sin(ys[0] * D2R)) < Math.sin(20 * D2R)) throw new Error(`rig2: walking at yaw ${ys[0]} is within 20° of front or back; use a side or three-quarter view`);
}
// Every field may be a constant, keyframes [[t, v], …] (x, y, k, yaw, alpha) or a function of t.
// walk: true drives the feet from the distance actually travelled along x (no foot sliding).
function motion(spec = {}) {
  if (spec.walk) checkWalkYaw(spec.yaw);
  const fx = keyed(spec.x, 0), fy = keyed(spec.y, 0), fk = keyed(spec.k, 1), fyaw = keyed(spec.yaw, 90), fa = keyed(spec.alpha, 1);
  const pose = typeof spec.pose === 'function' ? spec.pose : Array.isArray(spec.pose) ? (t => poseKeys(spec.pose, t)) : (() => resolvePose(spec.pose || 'stand'));
  const face = typeof spec.face === 'function' ? spec.face : Array.isArray(spec.face) ? (t => faceKeys(spec.face, t)) : (() => resolveFace(spec.face || 'neutral'));
  const xs = Array.isArray(spec.x) ? spec.x : null;
  const dirIdle = spec.dirIdle || (xs && xs.length > 1 ? Math.sign(xs[xs.length - 1][1] - xs[0][1]) || 1 : 1);
  const fdir = fnOf(spec.dir == null ? 'auto' : spec.dir), reach = fnOf(spec.reach || null), grip = fnOf(spec.grip || null), hold = fnOf(spec.hold || null);
  const seat = fnOf(spec.seat || null), lookAt = fnOf(spec.lookAt || null);
  const M = t => ({ x: fx(t), y: fy(t), k: fk(t), yaw: fyaw(t), alpha: fa(t), dir: fdir(t), dirIdle, walk: !!spec.walk,
    gait: spec.gait || null, t0: spec.t0 || 0, pose: pose(t), face: face(t), reach: reach(t), grip: grip(t),
    seat: seat(t), lookAt: lookAt(t), hold: hold(t), heightM: spec.heightM || 0, floor: spec.floor || null, shadow: spec.shadow !== false });
  M.path = t => [fx(t), fy(t)];
  return M;
}
// turn to face the other way through a front view between t0 and t1 (pass .dir and .yaw to motion).
// Turn while standing, with a symmetric pose: near and far arms swap sides at the midpoint.
function turnAround(t0, t1, fromDir = 1, side = 90) {
  const mid = (t0 + t1) / 2;
  return { dir: t => (t < mid ? fromDir : -fromDir),
    yaw: t => (t <= t0 || t >= t1 ? side : side * Math.abs(Math.cos(Math.PI * ease.inOut((t - t0) / (t1 - t0))))) };
}

// ── gait: the phase comes from distance walked, never from time ──────────────────────────────
const WALK = { stride: 1.15, duty: 0.62, lift: 0.10, bob: 0.022, arm: 20, el: 10, lean: 3 };
const RUN = { stride: 2.1, duty: 0.36, lift: 0.24, bob: 0.05, arm: 44, el: 70, lean: 12 };
// distance along the facing direction since t0, summed on a fixed 1/60 s grid from t0: every frame
// uses the same partition, so a planted foot's world position is exactly constant
function travelled(path, t0, t, dirFixed, k) {
  if (!(t > t0)) return 0;
  const h = 1 / 60, n = Math.floor((t - t0) / h);
  let s = 0, xp = path(t0)[0];
  const step = x => { const dx = x - xp; s += dirFixed ? dx * dirFixed : Math.abs(dx); xp = x; };
  for (let i = 1; i <= n; i++) step(path(t0 + i * h)[0]);
  step(path(t)[0]);
  return s / k;
}
function blinkAt(t, seed) {                                      // a blink every 2.2–5 s, 0.18 s long
  let bt = -1 + hash(seed + 0.5) * 2;
  for (let i = 0; i < 600 && bt < t + 0.2; i++) { const dd = Math.abs(t - bt); if (dd < 0.09) return 1 - dd / 0.09; bt += 2.2 + 2.8 * hash(seed * 13.7 + i); }
  return 0;
}

// ── attach points: body-space hand targets that work at any proportion and view ──────────────
// hint x: + = elbow forward in side view; in front views a negative near-arm hint means "elbow outward".
// A function hint is used as it is (no mirroring): `ear` must decide clearly, or the elbow flips across the face.
const ATT_HINT = { chin: [0.7, 1], mouth: [0.7, 1], hip: [-1, 0.25],
  back: [-1, 0.3], chest: [0.3, 1], heart: [0.3, 1], lap: [0.4, 1],
  // ear and brow: elbow outward in front/three-quarter views, and only near side view (yaw ≈ 77–103) the side-view
  // choice (ear: near elbow back; brow: elbow forward). The switch is kept narrow so it never falls on a common yaw.
  ear: (sd, s) => { const out = (sd === 'N') === (s.cY >= 0) ? -1 : 1, w = sm((s.sY - 0.95) / 0.04); return [(sd === 'N' ? -0.5 : 0.5) * w + out * 0.9 * (1 - w), 0.3]; },
  brow: (sd, s) => { const out = (sd === 'N') === (s.cY >= 0) ? -1 : 1, w = sm((s.sY - 0.95) / 0.04); return [0.2 * w + out * 0.9 * (1 - w), -1.2]; } };   // brow: elbow high, so the forearm comes down onto the brow and never crosses the face
function attachPt(name, sd, s) {
  const g = sd === 'N' ? -1 : 1, R = s.R, fr = Math.sin(s.lonR), fc = Math.cos(s.lonR), d = s.d;
  const onHead = v => add(s.headC, rot(v, s.headA));
  switch (name) {
    case 'chin': return onHead([R * 0.5 * fr, R * 0.82]);
    case 'mouth': return onHead([R * 0.92 * fr, R * 0.36]);
    case 'ear': { const a = s.lonR + g * Math.PI / 2; return onHead([R * 1.15 * Math.sin(a), R * 0.04]); }
    case 'brow': return onHead([R * 0.8 * fr + g * R * 0.45 * fc, -R * 0.64]);
    // g × cY / g × sprH keep each hand on its own side: in back views the near side is on screen-right
    case 'chest': case 'heart': return add(mix(s.waist, s.top, 0.62), [s.sY * d.chestD * 0.62 + g * s.cY * d.shoulderHalf * 0.35, 0]);
    case 'hip': return add(s.pel, [g * s.sprH * 1.35 - s.sY * d.hipD * 0.2, -0.16 * d.torso]);
    case 'back': return add(s.pel, [-s.sY * d.hipD * 0.85 + g * s.sprH * 0.4, -0.02 * d.torso]);
    case 'lap': return add(s.pel, [d.thigh * 0.55, -0.04 * d.torso]);
    default: return null;
  }
}
function attachBlend(v, sd, s, far) {
  if (!v) return null;
  const o = typeof v === 'string' ? { a: v, b: v, p: 0 } : v;
  const wa = o.a ? 1 - o.p : 0, wb = o.b ? o.p : 0, ws = wa + wb;
  if (ws < 1e-3) return null;
  let pt = [0, 0], hint = [0, 0];
  for (const [name, wgt] of [[o.a, wa], [o.b, wb]]) {
    if (!name || wgt <= 0) continue;
    const q = attachPt(name, sd, s); if (!q) throw new Error('rig2: unknown attach point "' + name + '"');
    const hd = ATT_HINT[name] || [0, 1], fn = typeof hd === 'function', h = fn ? hd(sd, s) : hd;
    const flip = fn ? 1 : lerp(1, (s.cY < 0) === far ? 1 : -1, s.mirror);   // front views flip the far arm, back views the near arm
    pt = add(pt, mul(q, wgt / ws));
    hint = add(hint, mul([h[0] * flip, h[1]], wgt / ws));
  }
  return { pt, hint, w: Math.min(1, ws) };
}

// ── solve: one frame of skeleton, in the character's local frame ──────────────────────────────
function solve(C, t, M) {
  const S = M(t), d = C.d, look = C.look;
  const L = d.thigh + d.shin + d.ankle, Lmax = (d.thigh + d.shin) * 0.995;
  const k = S.k || 1, x0 = S.x, y0 = S.y;
  const path = M.path || (tt => { const q = M(tt); return [q.x, q.y]; });
  const vx = (path(t + 0.02)[0] - path(t - 0.02)[0]) / 0.04;
  const fixedDir = S.dir === 1 || S.dir === -1 ? S.dir : 0;
  const dir = fixedDir || (Math.abs(vx) > 2 ? Math.sign(vx) : (S.dirIdle || 1));
  const toL = p => [(p[0] - x0) / (dir * k), (p[1] - y0) / k];
  const toW = p => [x0 + dir * k * p[0], y0 + k * p[1]];
  const floorL = lx => (S.floor ? (S.floor(x0 + dir * k * lx) - y0) / k : 0);

  // pose and face; overlap: elbows and wrists drag 0.07 s, the head leads by 0.05 s
  const P = Object.assign({}, resolvePose(S.pose)), F = Object.assign({}, resolveFace(S.face));
  if (C.overlap) {
    const Pb = resolvePose(M(t - 0.07).pose), Pf = resolvePose(M(t + 0.05).pose);
    for (const c of ['elN', 'elF', 'wrN', 'wrF']) P[c] = Pb[c];
    for (const c of ['headTurn', 'neck', 'headTilt']) P[c] = Pf[c];
  }

  // view
  const yaw = S.yaw != null ? S.yaw : 90, yR = yaw * D2R, sY = Math.abs(Math.sin(yR)), cY = Math.cos(yR);
  const sprS = cY * d.shoulderHalf, sprH = cY * d.hipHalf * 0.9, mirror = sm((Math.abs(cY) - 0.5) / 0.4);

  // gait. Feet sit at rel × sin(yaw) on screen, so screen distance is divided by sin(yaw):
  // a planted foot then stays exactly still in world x at any (constant) yaw.
  const vL = Math.abs(vx) / k, G = S.gait === 'run' || (!S.gait && vL > 2.6 * L) ? RUN : WALK;
  const walking = !!S.walk, w = walking ? sm((vL - 6) / 40) : 0;
  const dist = walking ? travelled(path, S.t0 || 0, t, fixedDir, k) / Math.max(sY, 0.3) : 0;
  const Cy = G.stride * L, reach = 0.5 * G.duty * Cy;
  const gaitFoot = o => {
    const ph = dist / Cy + o, u = ((ph % 1) + 1) % 1, idx = Math.floor(ph);
    if (u < G.duty) return { rel: reach - u * Cy, lift: 0, heel: sm((u - (G.duty - 0.14)) / 0.14) * 24, toe: (1 - sm(u / 0.07)) * 10, stance: true, idx };
    const q = (u - G.duty) / (1 - G.duty);
    return { rel: -reach + 2 * reach * ease.inOut(q), lift: G.lift * L * Math.sin(Math.PI * q), swing: lerp(32, -12, sm(q)), stance: false, idx };
  };

  // pelvis: idle sway and breathing fade out as the walk speeds up
  const idle = (P.idle != null ? P.idle : 1) * (1 - w);
  let px = P.pelvisX * L + idle * 0.012 * L * noise(t * 0.23, C.seed);
  let py = -L + P.drop * L + idle * Math.sin(t * TAU / 3.6 + C.seed) * 0.003 * L;
  if (walking) { const ph = (((dist / Cy) * 2) % 1 + 1) % 1; py += w * G.bob * L * Math.cos(TAU * (ph - 0.25)); }   // lowest just after contact, highest after passing
  const sit = clamp(P.sit, 0, 1);
  if (sit > 0) {                                          // no seat given: an invisible seat at knee height (M8 flags it)
    const sl = S.seat ? toL(S.seat) : [0, -(d.shin + d.ankle + 0.02 * L)];
    px = lerp(px, sl[0], sit); py = lerp(py, sl[1] - d.hipD * 0.3, sit);
  }

  // feet: ankle targets on the floor; heel-off rolls about the toe, heel-strike about the heel
  const lat = { N: -sprH, F: sprH }, feet = {};
  for (const sd of ['N', 'F']) {
    const info = walking ? gaitFoot(sd === 'N' ? 0 : 0.5) : null;
    let rel = info ? info.rel : P['foot' + sd] * L;
    const lift = info ? info.lift * w : P['lift' + sd] * L;
    if (sit > 0) rel = lerp(rel, px + d.thigh * 0.9 + P['foot' + sd] * L * 0.3, sit);
    const Fl = d.foot * Math.max(0.42, sY), sole = rel * sY + lat[sd], fy = floorL(sole);
    let ankle, ang = 0;
    if (lift > 0.01 || (info && !info.stance)) { ankle = [sole, fy - d.ankle - lift]; ang = info ? info.swing * w : 0; }
    else {
      const hl = info ? info.heel * w : 0, tu = info ? info.toe * w : 0;
      if (hl > 0.01) { ankle = add([sole + 0.72 * Fl, fy], rot([-0.72 * Fl, -d.ankle], hl * D2R)); ang = hl; }
      else if (tu > 0.01) { ankle = add([sole - 0.28 * Fl, fy], rot([0.28 * Fl, -d.ankle], -tu * D2R)); ang = -tu; }
      else ankle = [sole, fy - d.ankle];
    }
    feet[sd] = { mode: P['leg' + sd], rel, sole, fy, ankle, ang, Fl, planted: info ? info.stance : lift < 0.01, idx: info ? info.idx : 0 };
  }
  // the pelvis never rises higher than the planted legs can reach
  if (sit < 0.5) for (const sd of ['N', 'F']) {
    const f = feet[sd]; if (f.mode === 'fk' || !f.planted) continue;
    const dx = f.ankle[0] - (px + lat[sd]), lim = Lmax * Lmax - dx * dx;
    if (lim > 0) py = Math.max(py, f.ankle[1] - Math.sqrt(lim));
  }

  // spine, shoulders, neck, head
  const breath = idle * Math.sin(t * TAU / 3.6 + C.seed);
  const lean = (P.lean + w * G.lean) * D2R, chestA = lean + P.chest * D2R;
  const pel = [px, py], waist = add(pel, up(lean, 0.42 * d.torso));
  const top = add(waist, up(chestA, 0.58 * d.torso * (1 + 0.006 * breath)));
  const shC = add(top, up(chestA, -(0.1 * d.torso - P.shrug * L - breath * 0.004 * L)));
  const shN = [shC[0] - sprS, shC[1]], shF = [shC[0] + sprS, shC[1]];
  const neckA = chestA + P.neck * D2R, headA = neckA + P.headTilt * D2R, R = d.r * (look.headK || 1);
  const neckTop = add(top, up(neckA, d.neck)), headC = add(neckTop, up(headA, R * 0.9));
  const cheatK = yaw <= 90 ? sY : sm((130 - yaw) / 40);       // faces cheat toward camera, never in back views
  const lon = yaw - (look.cheat || 0) * cheatK + P.headTurn, lonR = lon * D2R;

  const s = { S, C, d, L, k, x0, y0, dir, toL, toW, yaw, sY, cY, s2: sY * sY, c2: cY * cY, sprS, sprH, mirror, w, walking, dist,
    P, F, pel, waist, top, shC, shN, shF, neckTop, headC, headA, R, lon, lonR, chestA, lean, feet, legs: {}, arms: {} };

  // legs: two-bone IK to the ankle targets (knees forward), or FK for kneels and kicks
  for (const sd of ['N', 'F']) {
    const f = feet[sd], hip = [px + lat[sd], py];
    if (f.mode === 'fk') {
      const th = P['th' + sd] * D2R, kn = P['kn' + sd] * D2R;
      const knee = add(hip, polar(th, d.thigh)), ankle = add(knee, polar(th - kn, d.shin));
      s.legs[sd] = { hip, knee, ankle, ang: P['kn' + sd] - P['th' + sd], Fl: f.Fl, sole: ankle[0], fy: ankle[1] + d.ankle, short: 0 };
      continue;
    }
    let hint = [lerp(1, sd === 'N' ? -0.35 : 0.35, 1 - sY), lerp(0.15, 1, 1 - sY)];
    if (sit > 0) hint = mix(hint, [1, -0.5], sit);
    const r = ik2(hip, f.ankle, d.thigh, d.shin, hint);
    s.legs[sd] = { hip, knee: r.mid, ankle: r.end, ang: f.ang, Fl: f.Fl, sole: f.sole, fy: f.fy, short: r.short * k };
  }

  // arms: FK pose → attach point → reach → grip, each blended by its weight, then two-bone IK
  for (const sd of ['N', 'F']) {
    const far = sd === 'F', sh = far ? shF : shN;
    let a = P['sh' + sd], e = P['el' + sd];
    if (walking) { const o = feet[far ? 'N' : 'F'].rel / reach; a += w * G.arm * o; e += w * G.el * (G === RUN ? 1 : 0.5 + 0.5 * o); }
    // FK is projected like the feet: forward shrinks by sin(yaw), sideways (abduction) shows by cos(yaw).
    // latS = screen x of one unit of this arm's outward direction (near arm: −cY, far arm: +cY).
    const latS = far ? cY : -cY, ab = P['ab' + sd] * D2R;
    const proj = (fl, len, adduct) => { const f = Math.sin(fl), l = Math.cos(fl) * Math.sin(ab) - adduct; return [len * (f * sY + l * latS), len * Math.cos(fl) * Math.cos(ab)]; };
    const fwd = Math.sin((a + e) * D2R), adduct = 0.35 * clamp((fwd - 0.3) / 0.7, 0, 1);   // forearms reaching forward come toward the midline
    const uv = proj(a * D2R, d.upper, 0), fv = proj((a + e) * D2R, d.fore, adduct);
    const el0 = add(sh, uv), ha0 = add(el0, fv);
    const fLen = Math.hypot(fv[0], fv[1]), bias = 0.5 * clamp(1 - fLen / (0.35 * d.fore), 0, 1);   // forearm toward camera: borrow the upper arm's direction
    const angFK = Math.atan2(fv[0] + uv[0] * bias, fv[1] + uv[1] * bias) / D2R;
    let tgt = ha0, wt = 0, hint = [lerp(-0.35, 0.9 * (latS < 0 ? -1 : 1), 1 - sY), 1];
    const at = attachBlend(P['to' + sd], sd, s, far);
    if (at) { tgt = mix(tgt, at.pt, at.w); hint = mix(hint, at.hint, at.w); wt = Math.max(wt, at.w); }
    const rc = S.reach && S.reach[sd];
    if (rc) { const rw = S.reach['w' + sd] != null ? S.reach['w' + sd] : 1; tgt = mix(tgt, toL(rc), rw); wt = Math.max(wt, rw); }
    if (S.grip) {
      const gw = S.grip.w != null ? S.grip.w : 1, gf = far ? (S.grip.f != null ? S.grip.f : 0.6) : (S.grip.n != null ? S.grip.n : 0.3);
      tgt = mix(tgt, toL(mix(S.grip.a, S.grip.b, gf)), gw); wt = Math.max(wt, gw);
    }
    if (wt < 1e-3) { s.arms[sd] = { sh, el: el0, ha: ha0, ang: angFK + P['wr' + sd], short: 0 }; continue; }
    const r = ik2(sh, tgt, d.upper, d.fore, hint);
    s.arms[sd] = { sh, el: r.mid, ha: r.end, ang: Math.atan2(r.end[0] - r.mid[0], r.end[1] - r.mid[1]) / D2R + P['wr' + sd], short: r.short * k };
  }

  // eyes, blink (also on fast head turns), mouth
  const turnRate = Math.abs(resolvePose(M(t + 0.04).pose).headTurn - resolvePose(M(t - 0.04).pose).headTurn) / 0.08;
  s.blink = clamp(Math.max(blinkAt(t, C.seed), F.blink || 0, sm((turnRate - 90) / 60)), 0, 1);
  let gx = Math.sin(lonR) * 0.55 + F.gx, gy = F.gy + 0.45 * clamp((P.headTilt || 0) / 16, 0, 1);   // a down-tilted head looks down
  if (S.lookAt) { const v = sub(toL(S.lookAt), headC), n = Math.hypot(v[0], v[1]) || 1; gx = v[0] / n; gy = v[1] / n; }
  s.gaze = [clamp(gx, -1, 1), clamp(gy, -1, 1)];
  s.mouthOpen = clamp(F.mo + F.talk * (0.35 + 0.35 * noise(t * 7.5, C.seed + 3)), 0, 1);

  // follow-through for hair, hems and cables: a spring trailing the body's own velocity
  s.drag = 0;
  if (C.secondary) {
    const vAt = tt => clamp(-((path(tt + 0.02)[0] - path(tt - 0.02)[0]) / 0.04) * dir / k / 300, -1, 1);
    s.drag = follow(vAt, t, { f: 1.6, z: 0.32, window: 1.4, t0: (S.t0 || 0) - 0.5 });
  }
  return s;
}

// ── anchors: everything QA and props need, in canvas px ───────────────────────────────────────
function anchors(s) {
  const W = s.toW, o = { k: s.k, dir: s.dir, yaw: s.yaw, lon: s.lon, x: s.x0, y: s.y0 };
  const hp = (dl, lat) => { const a = s.lonR + dl * D2R, b = lat * D2R; return W(add(s.headC, rot([s.R * Math.sin(a) * Math.cos(b), -s.R * Math.sin(b)], s.headA))); };
  o.head = W(s.headC); o.headR = s.R * s.k; o.headD = 2 * o.headR; o.headTop = W(add(s.headC, up(s.headA, s.R)));
  o.eyeN = hp(-31, 2); o.eyeF = hp(31, 2); o.mouth = hp(0, -34);
  o.neck = W(s.top); o.chest = W(mix(s.waist, s.top, 0.6)); o.waist = W(s.waist); o.pelvis = W(s.pel);
  for (const sd of ['N', 'F']) {
    const a = s.arms[sd], g = s.legs[sd];
    o['shoulder' + sd] = W(a.sh); o['elbow' + sd] = W(a.el); o['hand' + sd] = W(a.ha);
    o['hip' + sd] = W(g.hip); o['knee' + sd] = W(g.knee); o['ankle' + sd] = W(g.ankle); o['foot' + sd] = W([g.sole, g.fy]);
  }
  o.short = { handN: s.arms.N.short, handF: s.arms.F.short, footN: s.legs.N.short, footF: s.legs.F.short };
  o.feet = { N: { planted: s.feet.N.planted, idx: s.feet.N.idx }, F: { planted: s.feet.F.planted, idx: s.feet.F.idx } };
  const pts = [o.headTop, o.head, o.handN, o.handF, o.elbowN, o.elbowF, o.footN, o.footF, o.ankleN, o.ankleF];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = o.headR * 1.1, yTop = Math.min(y0, o.head[1] - o.headR * 1.6);
  o.bbox = { x: x0 - pad, y: yTop, w: x1 - x0 + 2 * pad, h: y1 - yTop };
  o.height = y1 - (o.head[1] - o.headR);
  o.pose = s.P; o.face = s.F; o.drag = s.drag;
  return o;
}

// ── drawing primitives (all in the local frame; outlines scale with k automatically) ──────────
// lamp style: STY is set by draw() for one figure and cleared after it. Classic figures never see it.
let STY = null;
const rgbOf = c => { let m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; } m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(c || ''); return m ? [+m[1], +m[2], +m[3]] : null; };
const css = a => `rgb(${a.map(v => clamp(Math.round(v), 0, 255)).join(',')})`;
const TONES = new Map();
function tones(col) {                                            // shadow, lit, rim and outline tones of one colour under this light
  const key = STY.key + col; let q = TONES.get(key); if (q) return q;
  const c = rgbOf(col); if (!c) return null;
  const w = STY.warm, a = STY.amb;
  q = { sh: css([c[0] * a * 0.94, c[1] * a * 0.94, c[2] * a * 1.02 + 2]), lit: css(c.map((v, i) => v * (0.72 + 0.34 * w[i] / 255))), rim: css(c.map((v, i) => lerp(v, w[i], 0.62))), line: css([c[0] * 0.24 + 8, c[1] * 0.22 + 6, c[2] * 0.24 + 9]) };
  if (TONES.size > 600) TONES.clear();
  TONES.set(key, q); return q;
}
function lightDir(ctx) {                                         // canvas-space light direction → the current (rotated, flipped) frame
  const m = ctx.getTransform(), D = m.a * m.d - m.b * m.c || 1, x = STY.dir[0], y = STY.dir[1];
  const u = [(m.d * x - m.c * y) / D, (-m.b * x + m.a * y) / D], n = Math.hypot(u[0], u[1]) || 1;
  return [u[0] / n, u[1] / n];
}
// a limb with a width at every joint: outline, shadow, lit side and a thin rim, each hugging the edge that faces the light
function litTaper(ctx, pts, ws, col, ol) {
  const q = tones(col); if (!q) return false;
  const u = lightDir(ctx), n = pts.length, nr = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; const v = [-dy / l, dx / l]; return [v, v[0] * u[0] + v[1] * u[1]]; });
  const pass = (c, r, o) => { ctx.fillStyle = c; const P = pts.map((p, i) => [p[0] + nr[i][0][0] * o(i), p[1] + nr[i][0][1] * o(i)]), rad = pts.map((p, i) => Math.max(0, r(i)));
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(P[i][0], P[i][1], rad[i], 0, TAU); ctx.fill(); if (!i) continue;
      const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = -dy / l, y = dx / l, ra = rad[i - 1], rb = rad[i];
      ctx.beginPath(); ctx.moveTo(a[0] + x * ra, a[1] + y * ra); ctx.lineTo(b[0] + x * rb, b[1] + y * rb); ctx.lineTo(b[0] - x * rb, b[1] - y * rb); ctx.lineTo(a[0] - x * ra, a[1] - y * ra); ctx.closePath(); ctx.fill(); } };
  if (ol > 0) pass(q.line, i => ws[i] / 2 + ol * 0.75, () => 0);
  const D = i => clamp(nr[i][1] * 1.6, -1, 1);
  pass(q.rim, i => ws[i] / 2, () => 0);
  pass(q.lit, i => ws[i] / 2 - Math.min(1.3, ws[i] * 0.05), i => -D(i) * Math.min(1.3, ws[i] * 0.05));
  pass(q.sh, i => ws[i] * 0.17 * Math.abs(D(i)), i => -D(i) / (Math.abs(D(i)) || 1) * (ws[i] / 2 - ws[i] * 0.17 * Math.abs(D(i))));
  return true;
}
const litLimb = (ctx, pts, w, col, ol) => litTaper(ctx, pts, pts.map(() => w), col, ol);
function taper(ctx, pts, ws, col, ink, ol) { if (STY && !STY.flat && litTaper(ctx, pts, ws, col, ol)) return; limb(ctx, pts, ws[0], col, ink, ol); }
function litBlob(ctx, build, fill, ol) {
  const q = tones(fill); if (!q) return false;
  const u = lightDir(ctx), sz = STY.soft;
  ctx.beginPath(); build();
  if (ol > 0) { ctx.lineJoin = 'round'; ctx.strokeStyle = q.line; ctx.lineWidth = 1.5 * ol; ctx.stroke(); }
  ctx.save(); ctx.clip(); ctx.fillStyle = q.rim; ctx.beginPath(); build(); ctx.fill();
  const r = Math.min(1.5, sz * 0.14);
  ctx.translate(-u[0] * r, -u[1] * r); ctx.beginPath(); build(); ctx.clip(); ctx.fillStyle = q.sh; ctx.fill();
  ctx.translate(u[0] * (r + sz), u[1] * (r + sz * 0.3)); ctx.fillStyle = q.lit; ctx.beginPath(); build(); ctx.fill();
  ctx.restore(); return true;
}
const soft = (v, fn) => { if (!STY) return fn(); const o = STY.soft; STY.soft = v; try { return fn(); } finally { STY.soft = o; } };
function limb(ctx, pts, w, col, ink, ol) {                       // outline pass, then fill pass, round joints
  if (STY) { if (STY.flat) { col = ink = STY.flat; } else if (litLimb(ctx, pts, w, col, ink ? ol : 0)) return; }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
  if (ol > 0) { ctx.strokeStyle = ink; ctx.lineWidth = w + 2 * ol; trace(); ctx.stroke(); }
  ctx.strokeStyle = col; ctx.lineWidth = w; trace(); ctx.stroke();
}
function blob(ctx, build, fill, ink, ol) {                       // stroke then fill: the outline sits outside the shape
  if (STY) { if (STY.flat) { fill = ink = STY.flat; } else if (litBlob(ctx, build, fill, ol)) return; }
  ctx.beginPath(); build();
  if (ol > 0) { ctx.lineJoin = 'round'; ctx.strokeStyle = ink; ctx.lineWidth = 2 * ol; ctx.stroke(); }
  ctx.fillStyle = fill; ctx.fill();
}
function smoothClosed(ctx, pts) {                                // closed curve through the midpoints of a polygon
  const n = pts.length, mid = i => mix(pts[(i + n) % n], pts[(i + 1) % n], 0.5), s0 = mid(n - 1);
  ctx.moveTo(s0[0], s0[1]);
  for (let i = 0; i < n; i++) { const m = mid(i); ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  ctx.closePath();
}
function band(ctx, p0, p1, at, len, wid, col, ink, ol) {         // a short strip across a limb (cuffs, garters)
  const u = sub(p1, p0), n = Math.hypot(u[0], u[1]) || 1, q = mix(p0, p1, at), px = -u[1] / n * len / 2, py = u[0] / n * len / 2;
  limb(ctx, [[q[0] - px, q[1] - py], [q[0] + px, q[1] + py]], wid, col, ink, ol);
}

// ── torso: four levels (pelvis, waist, chest, neck base); side profile blends into front width by yaw ──
function torsoLevels(s) {
  const d = s.d, bl = (side, front) => s.s2 * side + s.c2 * front;
  const lv = (c, a, fS, bS, fF) => ({ c, n: [Math.cos(a), Math.sin(a)], f: bl(fS, fF), b: bl(bS, fF) });
  return [
    lv(s.pel, s.lean, 0.48 * d.hipD, 0.56 * d.hipD, d.hipHalf + d.legW * 0.45),
    lv(s.waist, lerp(s.lean, s.chestA, 0.4), 0.5 * d.waistD, 0.5 * d.waistD, d.hipHalf * 0.95 + d.armW * 0.2),
    lv(mix(s.waist, s.top, 0.55), s.chestA, 0.58 * d.chestD, 0.44 * d.chestD, d.shoulderHalf * 0.92),
    lv(s.top, s.chestA, 0.3 * d.chestD, 0.38 * d.chestD, d.shoulderHalf * 1.02),
  ];
}
const edge = (l, side, k = 1) => { const e = (side > 0 ? l.f : -l.b) * k; return [l.c[0] + l.n[0] * e, l.c[1] + l.n[1] * e]; };
const frontLine = (s, l) => [l.c[0] + l.n[0] * l.f * s.sY * 0.94, l.c[1] + l.n[1] * l.f * s.sY * 0.94];
const mixLv = (a, b, q) => Object.assign({}, a, { c: mix(a.c, b.c, q), f: lerp(a.f, b.f, q), b: lerp(a.b, b.b, q) });
const scaleLv = (l, k) => Object.assign({}, l, { f: l.f * k, b: l.b * k });
function torsoShape(ctx, levels) { smoothClosed(ctx, levels.map(l => edge(l, -1)).concat(levels.slice().reverse().map(l => edge(l, 1)))); }

function drawTorso(ctx, C, s, ol) {
  const lk = C.look, d = s.d, ink = lk.ink, lv = torsoLevels(s), frontVis = s.yaw < 115;
  const kilt = lk.bottom === 'kilt', skirt = lk.bottom === 'skirt' || lk.bottom === 'robe';
  let levels = skirt ? lv.slice(1) : lv;
  if (lk.jacket > 0) levels = [{ c: add(s.pel, up(s.lean, -lk.jacket * s.L)), n: lv[0].n, f: lv[0].f * 1.06, b: lv[0].b * 1.08 }].concat(lv);
  blob(ctx, () => torsoShape(ctx, levels), lk.top, ink, ol);
  if (!STY) {
    ctx.save(); ctx.beginPath(); torsoShape(ctx, levels); ctx.clip();                   // cel shade along the back edge
    limb(ctx, levels.map(l => edge(l, -1)), d.waistD * 0.55, shade(lk.top, 0.85), null, 0);
    ctx.restore();
  } else if (!STY.flat && lk.top === lk.skin && s.yaw < 100) {                            // bare chest: a hint of ribs and breastbone, not a plain tube
    const a = frontLine(s, lv[2]), b = frontLine(s, lv[1]); ctx.save(); ctx.globalAlpha *= 0.32; ctx.strokeStyle = tones(lk.top).line; ctx.lineWidth = ol * 0.6; ctx.lineCap = 'round';
    const w = d.shoulderHalf * (0.25 + 0.4 * s.c2); ctx.beginPath(); ctx.moveTo(a[0] - w, a[1] + d.torso * 0.02); ctx.quadraticCurveTo(a[0] - w * 0.4, a[1] + d.torso * 0.09, a[0] - w * 0.06, a[1] + d.torso * 0.045); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mix(a, b, 0.55)[0], mix(a, b, 0.55)[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore();
  }
  if (!(lk.jacket > 0) && !skirt && !kilt) {                                                      // trouser seat, pelvis to waist
    const a = edge(lv[1], -1), b = edge(lv[0], -1), c = edge(lv[0], 1), e = edge(lv[1], 1), bot = add(lv[0].c, up(s.lean, -d.hipD * 0.38));
    blob(ctx, () => { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.quadraticCurveTo(bot[0], bot[1], c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); }, lk.bottomColor, ink, ol);
  }
  if (kilt) drawKilt(ctx, C, s, ol);                              // over the belly, so the waistband shows
  if (lk.vest) blob(ctx, () => torsoShape(ctx, STY ? [scaleLv(mixLv(lv[1], lv[0], 0.55), 0.99), scaleLv(lv[1], 1.0), scaleLv(lv[2], 0.97), scaleLv(lv[3], 0.72)] : [scaleLv(lv[1], 0.99), scaleLv(lv[2], 0.99), scaleLv(lv[3], 0.72)]), lk.vest, ink, ol);
  if (lk.apron && frontVis) {
    const fl = frontLine(s, lv[1]), hw = lerp(d.hipD * 0.42, d.hipHalf * 0.85, s.c2), back = d.hipD * 0.3 * s.sY;
    const xa = fl[0] - hw - back * 0.5, xb = fl[0] + hw * (1 - s.sY * 0.8), yb = s.pel[1] + 0.5 * s.L;
    blob(ctx, () => { ctx.moveTo(xa, fl[1]); ctx.lineTo(xb, fl[1]); ctx.lineTo(xb + 0.02 * s.L, yb); ctx.quadraticCurveTo((xa + xb) / 2, yb + 0.02 * s.L, xa - 0.02 * s.L, yb); ctx.closePath(); }, lk.apron, ink, ol);
  }
  if (lk.belt && !kilt) {
    ctx.save(); ctx.beginPath(); torsoShape(ctx, levels); ctx.clip();
    limb(ctx, [edge(lv[1], -1, 1.2), edge(lv[1], 1, 1.2)], d.torso * 0.06, lk.belt, null, 0);
    ctx.restore();
    if (frontVis) { const q = frontLine(s, lv[1]), h = d.torso * 0.035; blob(ctx, () => ctx.rect(q[0] - h, q[1] - h, 2 * h, 2 * h), lk.buckle, ink, ol * 0.5); }
  }
  if (!frontVis) return;
  if (lk.buttons) for (const p of [0.18, 0.45, 0.72]) { const q = mix(frontLine(s, lv[1]), frontLine(s, lv[3]), p); blob(ctx, () => ctx.arc(q[0], q[1], d.torso * 0.018, 0, TAU), lk.buttons, ink, ol * 0.4); }
  if (lk.collar === 'shirt' || lk.tie) {
    const fl = frontLine(s, lv[3]), wv = d.neckW * (0.55 + 0.5 * s.c2);
    blob(ctx, () => { ctx.moveTo(fl[0] - wv, fl[1] - d.torso * 0.02); ctx.lineTo(fl[0] + wv * (1 - 0.6 * s.sY), fl[1] - d.torso * 0.02); ctx.lineTo(fl[0], fl[1] + d.torso * 0.16); ctx.closePath(); }, lk.shirt, ink, ol * 0.7);
  }
  if (lk.tie) {
    const a = frontLine(s, lv[3]), b = mix(frontLine(s, lv[2]), frontLine(s, lv[1]), 0.3), tw = d.neckW * 0.42 * Math.max(0.4, Math.abs(s.cY) + 0.3);
    blob(ctx, () => { ctx.moveTo(a[0] - tw * 0.6, a[1]); ctx.lineTo(a[0] + tw * 0.6, a[1]); ctx.lineTo(b[0] + tw, b[1]); ctx.lineTo(b[0], b[1] + tw * 1.2); ctx.lineTo(b[0] - tw, b[1]); ctx.closePath(); }, lk.tie, ink, ol * 0.6);
  }
  if (lk.badge) { const q = add(frontLine(s, lv[2]), [-s.cY * d.shoulderHalf * 0.45, -d.torso * 0.08]); blob(ctx, () => ctx.rect(q[0] - d.torso * 0.04, q[1] - d.torso * 0.025, d.torso * 0.08, d.torso * 0.05), lk.badge, ink, ol * 0.5); }
}
function drawKilt(ctx, C, s, ol) {                               // wrapped kilt: tied on the hips, waist bare above it, straight sides, overlap line in front
  const lk = C.look, d = s.d, L = s.L, lv = torsoLevels(s), kn = [s.legs.N.knee, s.legs.F.knee], sitting = s.P.sit > 0.5;
  const top = { c: mix(lv[0].c, lv[1].c, 0.42), n: lv[0].n, f: lerp(lv[0].f, lv[1].f, 0.42) * 1.04, b: lerp(lv[0].b, lv[1].b, 0.42) * 1.04 };
  const len = lk.skirtLen != null ? lk.skirtLen : 0.5, sway = s.drag * 0.03 * L, ease = 0.018 * L;
  const fx = lerp(Math.max(kn[0][0], kn[1][0], s.pel[0] + d.hipD * 0.42) + d.legW * 0.6 + ease, s.pel[0] + d.hipHalf + d.legW * 0.8 + ease, s.c2);
  const bx = lerp(Math.min(kn[0][0], kn[1][0], s.pel[0] - d.hipD * 0.5) - d.legW * 0.45 - ease, s.pel[0] - d.hipHalf - d.legW * 0.8 - ease, s.c2);
  const yS = s.pel[1] + len * L, hF = sitting ? Math.max(kn[0][1], kn[1][1]) + 0.05 * L : yS, hB = sitting ? s.pel[1] + 0.12 * L : yS;
  const a = edge(top, -1), b = edge(top, 1);
  blob(ctx, () => { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(fx + sway, hF); ctx.quadraticCurveTo((fx + bx) / 2 + sway, Math.max(hF, hB) + 0.02 * L, bx + sway, hB); ctx.closePath(); }, lk.bottomColor, lk.ink, ol);
  if (s.yaw < 115 && !(STY && STY.flat)) { const w0 = mix(a, b, lerp(0.86, 0.6, s.c2)), h0 = [lerp(bx, fx, lerp(0.72, 0.4, s.c2)) + sway, hF]; ctx.strokeStyle = shade(lk.bottomColor, 0.72); ctx.lineWidth = ol; ctx.beginPath(); ctx.moveTo(w0[0], w0[1]); ctx.quadraticCurveTo(w0[0], lerp(w0[1], h0[1], 0.6), h0[0], h0[1]); ctx.stroke(); }
  limb(ctx, [a, b], d.torso * 0.075, lk.belt || shade(lk.bottomColor, 0.88), lk.ink, ol * 0.7);
}
function drawLower(ctx, C, s, ol) {                              // skirts and robes: hem follows the knees, sways with the drag spring
  const lk = C.look; if (lk.bottom !== 'skirt' && lk.bottom !== 'robe') return;
  const d = s.d, L = s.L, lv = torsoLevels(s), kn = [s.legs.N.knee, s.legs.F.knee], sitting = s.P.sit > 0.5;
  const len = lk.skirtLen != null ? lk.skirtLen : 0.55, flare = 0.07 * L, sway = s.drag * 0.05 * L;
  const fS = Math.max(kn[0][0], kn[1][0], s.pel[0] + d.hipD * 0.45) + d.legW * 0.7 + flare;
  const bS = Math.min(kn[0][0], kn[1][0], s.pel[0] - d.hipD * 0.55) - d.legW * 0.5 - flare * 0.6;
  const hF = d.hipHalf + d.legW * 0.9 + flare;
  const fx = lerp(fS, s.pel[0] + hF, s.c2), bx = lerp(bS, s.pel[0] - hF, s.c2), yStand = s.pel[1] + len * L;
  const hemF = sitting ? Math.max(kn[0][1], kn[1][1]) + 0.05 * L : yStand, hemB = sitting ? s.pel[1] + 0.12 * L : yStand;
  const wb = edge(lv[1], -1), wf = edge(lv[1], 1);
  blob(ctx, () => { ctx.moveTo(wb[0], wb[1]); ctx.lineTo(wf[0], wf[1]); ctx.lineTo(fx + sway, hemF); ctx.quadraticCurveTo((fx + bx) / 2 + sway, Math.max(hemF, hemB) + 0.025 * L, bx + sway, hemB); ctx.closePath(); }, lk.bottomColor, lk.ink, ol);
}
function drawNeck(ctx, C, s, ol) {
  const lk = C.look, d = s.d;
  limb(ctx, [s.top, add(s.neckTop, up(s.headA, s.R * 0.25))], d.neckW, lk.skin, lk.ink, ol);
  if (lk.collar === 'high') limb(ctx, [add(s.top, up(s.chestA, d.neck * 0.2)), add(s.top, up(s.chestA, d.neck * 0.75))], d.neckW * 1.25, lk.shirt, lk.ink, ol * 0.6);
}

// ── limbs, hands, shoes ──────────────────────────────────────────────────────────────────────
function lampHand(ctx, p, angDeg, shape, hr, skin, ol, hold, u) {  // palm, tool, then the fingers over it
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-angDeg * D2R);
  const f = (pts, w = 0.44) => limb(ctx, pts.map(q => [q[0] * hr, q[1] * hr]), hr * w, skin, '#000', ol * 0.55), n = [-0.6, -0.2, 0.2, 0.58];
  const palm = (w, h, y) => soft(hr * 0.3, () => blob(ctx, () => ctx.ellipse(0, y * hr, w * hr, h * hr, 0, 0, TAU), skin, '#000', ol * 0.8));
  if (shape === 'grip' || shape === 'fist') {
    palm(0.92, 0.95, 0.15);
    if (hold && hold.draw) { ctx.save(); hold.draw(ctx, hr, u, STY.flat); ctx.restore(); }
    for (let i = 0; i < 4; i++) { const y = -0.42 + i * 0.36; f([[-0.42, y + 0.02], [0.5, y]], 0.38); }                     // four fingers wrapped across the tool
    f([[-0.62, -0.62], [-0.12, -0.78], [0.3, -0.62]], 0.4);                                                                  // thumb over the top
  } else if (shape === 'point') { palm(0.85, 0.85, 0.1); f([[-0.35, 0.5], [-0.32, 1.85]], 0.4); for (let i = 1; i < 4; i++) f([[n[i], 0.55], [n[i] * 0.9, 0.95]]); f([[0.75, -0.1], [0.55, 0.6]]); }
  else {
    const len = shape === 'flat' ? 1.75 : 1.5, curl = shape === 'flat' ? 0 : 0.22;
    palm(0.82, 0.92, 0.2);
    [0.86, 1, 0.95, 0.78].forEach((m, i) => f([[n[i], 0.7], [n[i] * 0.95 + curl * 0.4, 0.7 + (len - 0.7) * m * 0.6], [n[i] * 0.8 + curl, 0.55 + (len - 0.55) * m]], 0.38));
    f([[0.72, -0.05], [1.02, 0.42], [0.98, 0.8]], 0.4);
    if (hold && hold.draw) { ctx.save(); hold.draw(ctx, hr, u, STY.flat); ctx.restore(); }
  }
  ctx.restore();
}
function drawHand(ctx, p, angDeg, shape, hr, skin, ink, ol) {    // hand frame: +y runs along the forearm
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-angDeg * D2R);
  switch (shape) {
    case 'fist':
      blob(ctx, () => ctx.arc(0, hr * 0.1, hr * 0.92, 0, TAU), skin, ink, ol);
      ctx.strokeStyle = ink; ctx.lineWidth = ol * 0.7; ctx.beginPath(); ctx.moveTo(-hr * 0.45, hr * 0.55); ctx.lineTo(hr * 0.45, hr * 0.55); ctx.stroke(); break;
    case 'grip':
      blob(ctx, () => ctx.arc(0, hr * 0.15, hr * 0.95, 0, TAU), skin, ink, ol);
      blob(ctx, () => ctx.ellipse(hr * 0.55, -hr * 0.05, hr * 0.32, hr * 0.45, 0.4, 0, TAU), skin, ink, ol * 0.7); break;
    case 'flat': blob(ctx, () => ctx.ellipse(0, hr * 0.45, hr * 0.7, hr * 1.3, 0, 0, TAU), skin, ink, ol); break;
    case 'point':
      limb(ctx, [[0, hr * 0.4], [0, hr * 1.9]], hr * 0.55, skin, ink, ol);
      blob(ctx, () => ctx.arc(0, hr * 0.1, hr * 0.9, 0, TAU), skin, ink, ol); break;
    default:
      blob(ctx, () => ctx.ellipse(0, hr * 0.2, hr * 0.95, hr * 1.1, 0, 0, TAU), skin, ink, ol);
      blob(ctx, () => ctx.ellipse(hr * 0.78, -hr * 0.1, hr * 0.3, hr * 0.48, 0.5, 0, TAU), skin, ink, ol * 0.7);
  }
  ctx.restore();
}
function drawArm(ctx, C, s, sd, ol, far) {
  const lk = C.look, a = s.arms[sd], d = s.d, f = far ? 0.8 : 1, ink = lk.ink, w = d.armW;
  const sleeve = shade(lk.sleeveColor || lk.top, f), skin = shade(lk.skin, f);
  if (STY && !STY.flat && (lk.sleeves === 'short' || lk.sleeves === 'rolled')) {
    taper(ctx, [a.sh, a.el, mix(a.el, a.ha, 0.3), a.ha], [1.1, 0.95, 0.92, 0.6].map(v => v * w), skin, ink, ol);
    const e = lk.sleeves === 'short' ? mix(a.sh, a.el, 0.62) : mix(a.sh, a.el, 0.95);
    taper(ctx, [a.sh, e], [w * 1.25, w * 1.35], sleeve, ink, ol);
  } else if (lk.sleeves === 'short' || lk.sleeves === 'rolled') {
    // short sleeve ends at 60% of the upper arm: the bare skin must start under it, not at the elbow
    limb(ctx, lk.sleeves === 'short' ? [mix(a.sh, a.el, 0.5), a.el, a.ha] : [a.el, a.ha], w * 0.9, skin, ink, ol);
    limb(ctx, [a.sh, lk.sleeves === 'short' ? mix(a.sh, a.el, 0.6) : a.el], w * 1.08, sleeve, ink, ol);
    if (lk.sleeves === 'rolled') band(ctx, a.sh, a.el, 0.92, w * 1.25, w * 0.45, shade(lk.sleeveColor || lk.top, f * 1.1), ink, ol * 0.6);
  } else if (STY) {                                              // one tapered arm: shoulder, elbow, forearm, wrist
    const bare = (lk.sleeveColor || lk.top) === lk.skin, m = bare ? [1.2, 0.95, 0.92, 0.6] : [1.22, 1.06, 1, 0.86];
    taper(ctx, [a.sh, a.el, mix(a.el, a.ha, 0.3), a.ha], m.map(v => v * w), sleeve, ink, ol);
    if (!bare && lk.shirt) band(ctx, a.el, a.ha, 0.94, w * 0.7, w * 0.26, shade(lk.shirt, f), ink, ol * 0.4);
  } else limb(ctx, [a.sh, a.el, a.ha], w, sleeve, ink, ol);
  if (lk.sleeves === 'garter') band(ctx, a.sh, a.el, 0.5, w * 1.2, w * 0.28, '#2b2b33', null, 0);
  if (STY) { const h = s.S.hold && s.S.hold[sd]; lampHand(ctx, a.ha, a.ang + (h && h.ang || 0), h ? h.shape || 'grip' : s.P['hand' + sd], d.hand * 0.92, skin, ol, h, s.S.heightM ? 300 / s.S.heightM : 0); }
  else drawHand(ctx, a.ha, a.ang, s.P['hand' + sd], d.hand, skin, ink, ol);
}
function drawShoe(ctx, g, d, col, ink, ol) {                     // drawn in the ankle frame, rotated by heel roll / toe-up / swing
  const F = g.Fl, hx = -0.3 * F, tx = 0.72 * F, top = -0.14 * F, sole = d.ankle;
  ctx.save(); ctx.translate(g.ankle[0], g.ankle[1]); ctx.rotate(g.ang * D2R);
  blob(ctx, () => { ctx.moveTo(hx, sole); ctx.lineTo(hx, top + 0.08 * F); ctx.quadraticCurveTo(hx, top, hx + 0.12 * F, top); ctx.lineTo(0.16 * F, top); ctx.quadraticCurveTo(tx, top + 0.06 * F, tx, sole - 0.05 * F); ctx.quadraticCurveTo(tx, sole, tx - 0.06 * F, sole); ctx.closePath(); }, col, ink, ol);
  ctx.restore();
}
function drawLeg(ctx, C, s, sd, ol, far) {
  const lk = C.look, g = s.legs[sd], d = s.d, f = far ? 0.8 : 1;
  const legSkin = shade(lk.legs || lk.skin, f), trouser = shade(lk.bottomColor, f);
  const thighCol = lk.bottom === 'trousers' || lk.bottom === 'shorts' ? trouser : legSkin;
  const shinCol = lk.bottom === 'trousers' ? trouser : legSkin;
  if (STY && !STY.flat) {
    if (thighCol === shinCol) { const m = lk.bottom === 'trousers' ? [1.3, 1.12, 1.05, 0.95] : [1.08, 0.98, 1, 0.62]; taper(ctx, [g.hip, g.knee, mix(g.knee, g.ankle, 0.3), g.ankle], m.map(v => v * d.legW), thighCol, lk.ink, ol); }
    else { taper(ctx, [g.knee, mix(g.knee, g.ankle, 0.3), g.ankle], [0.98, 1, 0.62].map(v => v * d.legW), shinCol, lk.ink, ol); taper(ctx, [g.hip, g.knee], [1.3 * d.legW, 1.05 * d.legW], thighCol, lk.ink, ol); }
    return drawShoe(ctx, g, d, shade(lk.shoes, f), lk.ink, ol);
  }
  limb(ctx, [g.knee, g.ankle], d.legW * 0.86, shinCol, lk.ink, ol);
  limb(ctx, [g.hip, g.knee], d.legW, thighCol, lk.ink, ol);
  drawShoe(ctx, g, d, shade(lk.shoes, f), lk.ink, ol);
}

// ── head: features live on a sphere, so any yaw from front through profile to back is continuous ──
function hairCap(ctx, R, lonR, hs, col, ink, ol) {
  if (hs.none) return;
  const fx = R * Math.sin(lonR), a = sm((Math.cos(lonR) + 0.35) / 0.5), Rr = R * (STY ? 1.1 : 1.05), wide = STY ? 1.1 : 0.8;
  const back = sm((-Math.cos(lonR) - 0.35) / 0.5);                            // turned away: the whole back of the skull is hair
  const hlF = x => lerp((STY && hs.side < 0.35 ? hs.side + 0.34 * Math.abs(Math.sin(lonR)) : hs.side) * R, hs.front * R, a * Math.exp(-Math.pow((x - fx) / (wide * R), 2)));   // hairline height at screen x
  const hl = x => lerp(hlF(x), R * (hs.side + 0.55), back * Math.exp(-Math.pow((x - fx) / (1.4 * R), 2)));
  const yL = hl(-Rr), yR = hl(Rr);
  blob(ctx, () => {
    let a0;
    if (yL > 0) { ctx.moveTo(-Rr, yL); ctx.lineTo(-Rr, 0); a0 = Math.PI; }
    else { a0 = Math.PI - Math.asin(clamp(yL / Rr, -1, 1)); ctx.moveTo(Rr * Math.cos(a0), Rr * Math.sin(a0)); }
    const a1 = yR > 0 ? 0 : Math.asin(clamp(yR / Rr, -1, 1));
    ctx.arc(0, 0, Rr, a0, a1 + TAU);
    if (yR > 0) ctx.lineTo(Rr, yR);
    const xr = yR > 0 ? Rr : Rr * Math.cos(a1), xl = yL > 0 ? -Rr : Rr * Math.cos(a0);
    for (let i = 1; i < 16; i++) {
      const x = lerp(xr, xl, i / 16); let y = hl(x);
      if (y < 0 && Math.abs(x) > Math.sqrt(Math.max(0, Rr * Rr - y * y))) y = -Math.sqrt(Math.max(0, Rr * Rr - x * x));
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }, col, ink, ol);
}
function drawHat(ctx, lk, R, lonR, ol) {
  const ink = lk.ink, col = lk.hatColor, dark = shade(col, 0.72), sinL = Math.sin(lonR), cosL = Math.cos(lonR), fx = R * sinL, az = Math.abs(cosL);
  switch (lk.hat) {
    case 'sidecap': {
      const l = R * (0.5 + 0.55 * Math.abs(sinL)), y0 = -R * 0.74, h = R * 0.4;
      ctx.save(); ctx.rotate(-0.12);
      blob(ctx, () => { ctx.moveTo(-l, y0); ctx.lineTo(l, y0 - R * 0.02); ctx.quadraticCurveTo(l * 0.95, y0 - h * 0.9, l * 0.55, y0 - h); ctx.lineTo(-l * 0.6, y0 - h * 0.92); ctx.quadraticCurveTo(-l * 1.02, y0 - h * 0.7, -l, y0); ctx.closePath(); }, col, ink, ol);
      ctx.strokeStyle = dark; ctx.lineWidth = ol; ctx.beginPath(); ctx.moveTo(-l * 0.82, y0 - h * 0.34); ctx.lineTo(l * 0.88, y0 - h * 0.38); ctx.stroke();
      if (cosL > -0.3) blob(ctx, () => ctx.arc(fx * 0.5, y0 - h * 0.5, R * 0.06, 0, TAU), lk.buttons || '#d4b45a', ink, ol * 0.5);
      ctx.restore(); break;
    }
    case 'peaked':
      blob(ctx, () => ctx.rect(-R * 0.97, -R * 0.92, R * 1.94, R * 0.26), dark, ink, ol);
      blob(ctx, () => ctx.ellipse(-fx * 0.06, -R, R * 1.14, R * 0.28, 0, 0, TAU), col, ink, ol);
      if (cosL > -0.4) blob(ctx, () => ctx.ellipse(fx * 1.02, -R * 0.66, R * lerp(0.42, 0.95, az), R * 0.12, 0, 0, TAU), '#16161a', ink, ol);
      if (cosL > -0.3) blob(ctx, () => ctx.arc(fx * 0.72, -R * 0.84, R * 0.08, 0, TAU), lk.buttons || '#d4b45a', ink, ol * 0.5);
      break;
    case 'flatcap':
      blob(ctx, () => ctx.ellipse(-fx * 0.1, -R * 0.78, R * 1.1, R * 0.38, 0, 0, TAU), col, ink, ol);
      if (cosL > -0.4) blob(ctx, () => ctx.ellipse(fx * 0.98, -R * 0.6, R * lerp(0.34, 0.82, az), R * 0.1, 0, 0, TAU), dark, ink, ol);
      break;
    case 'helmet':
      blob(ctx, () => { ctx.arc(0, -R * 0.12, R * 1.12, Math.PI, TAU); ctx.closePath(); }, col, ink, ol);
      blob(ctx, () => ctx.ellipse(0, -R * 0.14, R * (lk.crest ? 1.2 : 1.55), R * 0.14, 0, 0, TAU), dark, ink, ol);
      if (lk.crest) limb(ctx, [[-R * 0.55 * Math.abs(sinL), -R * 1.3], [R * 0.55 * Math.abs(sinL), -R * 1.34]], R * 0.22, lk.crest, ink, ol);
      break;
    case 'visor':                                                // a clerk's or telegrapher's eyeshade
      ctx.strokeStyle = dark; ctx.lineWidth = R * 0.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, -R * 0.5, R * 1.02, R * 0.12, 0, 0, Math.PI); ctx.stroke();
      if (cosL > -0.3) { ctx.fillStyle = 'rgba(46,128,84,0.78)'; ctx.strokeStyle = ink; ctx.lineWidth = ol; ctx.beginPath(); ctx.ellipse(fx, -R * 0.46, R * lerp(0.42, 0.9, az), R * 0.17, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      break;
    case 'bowler':
      blob(ctx, () => ctx.ellipse(0, -R * 0.8, R * 1.28, R * 0.15, 0, 0, TAU), col, ink, ol);
      blob(ctx, () => { ctx.arc(0, -R * 0.82, R * 0.92, Math.PI, TAU); ctx.closePath(); }, col, ink, ol);
      limb(ctx, [[-R * 0.88, -R * 0.9], [R * 0.88, -R * 0.9]], R * 0.12, dark, null, 0);
      break;
    case 'tophat':
      blob(ctx, () => ctx.ellipse(0, -R * 0.8, R * 1.3, R * 0.15, 0, 0, TAU), col, ink, ol);
      blob(ctx, () => ctx.rect(-R * 0.78, -R * 2.1, R * 1.56, R * 1.3), col, ink, ol);
      blob(ctx, () => ctx.rect(-R * 0.78, -R * 1.02, R * 1.56, R * 0.16), dark, ink, ol * 0.6);
      break;
    case 'nurse': hairCap(ctx, R, lonR, HAIR.veil, col, ink, ol); break;
    default: break;
  }
}
function drawHeadset(ctx, s, lk, R, proj, ol) {
  const ink = STY && STY.flat || lk.ink, col = STY && STY.flat || lk.headsetColor, a = s.lonR - Math.PI / 2, ex = Math.sin(a), ez = Math.cos(a), pts = [];
  for (let i = 0; i <= 24; i++) { const ph = Math.PI * i / 24; pts.push([R * 1.07 * Math.cos(ph) * ex, -R * 1.07 * Math.sin(ph), Math.cos(ph) * ez]); }
  for (const [wid, c] of [[R * 0.13 + 2 * ol, ink], [R * 0.13, col]]) {       // band over the top, hidden where it passes behind the skull
    ctx.lineWidth = wid; ctx.strokeStyle = c; ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const p = pts[i], q = pts[i + 1];
      if ((p[2] + q[2]) / 2 < -0.02 && Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) < R * 0.98) continue;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
  }
  for (const g of [-1, 1]) {
    const e = proj(g * 85, 2); if (e[2] <= 0.02) continue;
    blob(ctx, () => ctx.ellipse(e[0], e[1], R * (0.1 + 0.09 * e[2]), R * 0.25, 0, 0, TAU), col, ink, ol);
    if (g !== -1) continue;                                      // near cup: cable (sways with drag) and optional mic arm
    limb(ctx, [[e[0], e[1] + R * 0.22], [e[0] - Math.sin(s.lonR) * 0.3 * R + s.drag * 0.25 * R, e[1] + R * 1.4]], R * 0.05, STY && STY.flat || '#1a1b20', null, 0);
    if (lk.mic) {
      const m = proj(0, -34);
      if (m[2] > -0.1) { const tip = mix([e[0], e[1]], [m[0], m[1]], 0.82); limb(ctx, [[e[0], e[1] + R * 0.1], tip], R * 0.05, col, ink, ol * 0.5); blob(ctx, () => ctx.arc(tip[0], tip[1], R * 0.07, 0, TAU), col, ink, ol * 0.5); }
    }
  }
}
// lamp style head: skull, cheekbone and jaw; width per level blends from front view to profile
const HEADLV = [[-1.03, 0.42, 0.34, 0.5], [-0.78, 0.8, 0.7, 0.92], [-0.2, 0.95, 0.9, 1.06], [0.3, 0.9, 0.86, 0.94], [0.68, 0.72, 0.84, 0.76], [0.98, 0.42, 0.72, 0.36], [1.06, 0.16, 0.42, 0.0]];
// look.face (all optional, 1 = the standard head): w head width, jaw jaw width, chin chin length, nose, brow thickness, eyes size,
//   hairline (+ higher, - lower, in head radii), side sideburn length. Two men in one scene must differ in at least three of face, hair, build, clothes.
function headShape(ctx, R, sinL, f = {}) {
  const fw = f.w || 1, fj = f.jaw || 1, fc = f.chin || 1, HL = f.w || f.jaw || f.chin ? HEADLV.map(l => { const m = fw * (l[0] > 0.2 ? lerp(1, fj, Math.min(1, (l[0] - 0.2) / 0.45)) : 1); return [l[0] > 0.5 ? 0.5 + (l[0] - 0.5) * fc : l[0], l[1] * m, l[2] * m, l[3] * m]; }) : HEADLV;
  const a = Math.abs(sinL), g = sinL >= 0 ? 1 : -1, F = HL.map(l => [g * lerp(l[1], l[2], a) * R, l[0] * R]), B = HL.map(l => [-g * lerp(l[1], l[3], a) * R, l[0] * R]);
  smoothClosed(ctx, F.concat(B.reverse()));
}
function drawHead(ctx, C, s, ol) {
  const lk = C.look, R = s.R, F = s.F, ink = lk.ink, lonR = s.lonR, sinL = Math.sin(lonR), cosL = Math.cos(lonR);
  const fc = lk.face || {}, hs = Object.assign({}, HAIR[lk.hairStyle] || HAIR.short), hairD = shade(lk.hair, 0.82), acc = lk.accessories || [];
  if (fc.hairline) hs.front -= fc.hairline; if (fc.side) hs.side += fc.side;
  // a point on the skull at longitude dl (degrees from the face centre) and latitude lat → [x, y, facing-camera z]
  const proj = (dl, lat) => { const a = lonR + dl * D2R, b = lat * D2R; return [R * Math.sin(a) * Math.cos(b), -R * Math.sin(b), Math.cos(a) * Math.cos(b)]; };
  ctx.save(); ctx.translate(s.headC[0], s.headC[1]); ctx.rotate(s.headA);
  const bun = hs.bun ? proj(180, hs.bun === 'top' ? 38 : -12) : null, tail = hs.tail ? proj(180, 22) : null;
  const drawBun = () => blob(ctx, () => ctx.arc(bun[0] * 1.02, bun[1], R * (hs.bun === 'top' ? 0.38 : 0.32), 0, TAU), lk.hair, ink, ol);
  const drawTail = () => { const a = (-sinL * 35 + s.drag * 30) * D2R, b0 = [tail[0], tail[1]]; limb(ctx, [b0, add(b0, polar(a * 0.6, R * 0.7)), add(b0, polar(a, R * 1.4))], R * 0.3, lk.hair, ink, ol); };
  // 1 behind the skull
  if (hs.long && cosL > 0.2) blob(ctx, () => ctx.ellipse(0, R * 0.55, R * 1.08, R * (0.5 + hs.side * 0.55), 0, 0, TAU), hairD, ink, ol);
  if (bun && bun[2] < 0) drawBun();
  if (tail && tail[2] < 0.15) drawTail();
  // 2 skull, cel shade, ears
  const skull = STY ? () => headShape(ctx, R, sinL, fc) : () => ctx.arc(0, 0, R, 0, TAU);
  soft(R * 0.3, () => blob(ctx, skull, lk.skin, ink, ol));
  ctx.save(); ctx.beginPath(); STY ? skull() : ctx.arc(0, 0, R - ol * 0.5, 0, TAU); ctx.clip();
  if (!STY) {
  ctx.fillStyle = shade(lk.skin, 0.9); ctx.beginPath(); ctx.ellipse(-sinL * R * 1.25 - (1 - Math.abs(sinL)) * R * 1.05, R * 0.2, R * 0.72, R * 1.25, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  for (const g of [-1, 1]) { const e = proj(g * 85, 2); if (e[2] <= 0.02) continue; blob(ctx, () => ctx.ellipse(e[0], e[1] + R * 0.05, R * (0.07 + 0.1 * e[2]), R * 0.22, 0, 0, TAU), lk.skin, ink, ol * 0.8); }
  // 3 face
  if (cosL > -0.35 && !(STY && STY.flat)) {
    if (lk.facialHair === 'beard' || lk.facialHair === 'stubble') {
      ctx.save(); ctx.beginPath(); STY ? skull() : ctx.arc(0, 0, R * 1.02, 0, TAU); ctx.clip();
      if (lk.facialHair === 'stubble') ctx.globalAlpha *= STY ? 0.15 : 0.28;
      ctx.fillStyle = lk.hair; ctx.beginPath(); ctx.ellipse(sinL * R * 0.45, R * 0.55, R * (0.62 + 0.25 * Math.abs(cosL)), R * 0.58, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (F.blush > 0.01) {
      ctx.save(); ctx.globalAlpha *= 0.38 * clamp(F.blush, 0, 1); ctx.fillStyle = lk.blush;
      for (const g of [-1, 1]) { const b = proj(g * 42, -16); if (b[2] > 0.1) { ctx.beginPath(); ctx.ellipse(b[0], b[1], R * 0.13 * clamp(b[2], 0.4, 1), R * 0.08, 0, 0, TAU); ctx.fill(); } }
      ctx.restore();
    }
    const dn = clamp((s.P.headTilt || 0) / 16, 0, 1);                          // head down: the lids lower with it
    const lid = clamp(Math.max(F.lid, s.blink, 0.32 * dn), 0, 1), sq = clamp(F.squint, 0, 1), browCol = lk.brow || shade(lk.hair, 0.7);
    if (STY) { ctx.save(); ctx.beginPath(); skull(); ctx.clip(); }
    const eyeLon = STY ? 25 : 31;
    for (const g of [-1, 1]) {                                   // eyes: white, pupil with highlight, upper and lower lids, brow
      const e = proj(g * eyeLon, 2); if (e[2] < 0.06) continue;
      const fs = clamp(e[2] * 1.15, 0.3, 1), ez = fc.eyes || 1, ew = R * (STY ? 0.155 : 0.19) * fs * ez, eh = R * (STY ? 0.125 : 0.24) * ez;
      const lt = e[1] - eh + 2 * eh * lid * 0.96, lb = e[1] + eh - 2 * eh * sq * 0.42;
      ctx.save(); ctx.beginPath(); ctx.ellipse(e[0], e[1], ew, eh, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = STY ? tones('#e9e2d4').lit : '#fbf8f1'; ctx.fillRect(e[0] - ew - 2, e[1] - eh - 2, 2 * ew + 4, 2 * eh + 4);
      const pr = R * (STY ? 0.095 : 0.115), gx = e[0] + s.gaze[0] * ew * 0.5, gy = e[1] + s.gaze[1] * eh * 0.42;
      ctx.fillStyle = lk.eyes; ctx.beginPath(); ctx.ellipse(gx, gy, pr * fs, pr, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(gx + pr * 0.35 * fs, gy - pr * 0.4, pr * 0.32, 0, TAU); ctx.fill();
      ctx.fillStyle = STY ? shade(css(rgbOf(tones(lk.skin).lit)), 1) : lk.skin;
      ctx.fillRect(e[0] - ew - 2, e[1] - eh - 2, 2 * ew + 4, lt - (e[1] - eh) + 2);
      ctx.fillRect(e[0] - ew - 2, lb, 2 * ew + 4, eh + 4);
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineCap = 'round';
      if (lid < 0.85 && !STY) { ctx.lineWidth = ol * 0.9; ctx.beginPath(); ctx.ellipse(e[0], e[1], ew, eh, 0, 0, TAU); ctx.stroke(); }
      if (lid > 0.04) { ctx.lineWidth = ol * 1.3; ctx.beginPath(); ctx.moveTo(e[0] - ew, lt); ctx.quadraticCurveTo(e[0], lt + (lid > 0.85 ? eh * 0.25 : 0), e[0] + ew, lt); ctx.stroke(); }
      const by = proj(g * eyeLon, (STY ? 21 : 30) + F.bh * 9 + (g > 0 ? F.ba * 9 : 0))[1], hw = R * 0.2 * fs, inner = -g;
      const yi = by - F.bt * R * 0.085, yo = by + F.bt * R * 0.03;
      ctx.strokeStyle = browCol; ctx.lineWidth = R * (STY ? 0.065 : 0.085) * (fc.brow || 1); ctx.beginPath(); ctx.moveTo(e[0] + inner * hw, yi); ctx.quadraticCurveTo(e[0], Math.min(yi, yo) - R * 0.035, e[0] - inner * hw, yo); ctx.stroke();
    }
    if (STY) ctx.restore();
    const nz = proj(0, -8);                                      // nose: profile bump past the silhouette, or a small curve
    if (nz[2] > -0.2) {
      if (STY && Math.abs(sinL) < 0.9) {                         // front and three-quarter: bridge, tip and a shadow under it, no cut-out triangle
        const g = Math.sign(sinL) || 1, k = Math.abs(sinL), nn = fc.nose || 1, tx = nz[0] + g * R * 0.1 * k * nn, q = tones(lk.skin);
        ctx.strokeStyle = q.line; ctx.lineWidth = ol * 0.75; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= 0.8;
        ctx.beginPath(); if (k > 0.3) ctx.moveTo(nz[0] - g * R * 0.02, nz[1] - R * 0.2); else ctx.moveTo(tx - R * 0.08 * nn, nz[1] + R * 0.1);
        if (k > 0.3) ctx.quadraticCurveTo(tx + g * R * 0.02, nz[1] - R * 0.05, tx + g * R * 0.06 * nn, nz[1] + R * (0.1 + 0.05 * (nn - 1)));
        ctx.quadraticCurveTo(tx, nz[1] + R * 0.17, tx + (k > 0.3 ? -g * R * 0.1 : R * 0.08), nz[1] + R * 0.12); ctx.stroke(); ctx.globalAlpha /= 0.8;
      } else if (Math.abs(sinL) > 0.55) {
        const g = Math.sign(sinL), tip = [nz[0] + g * R * 0.17, nz[1] + R * 0.06];
        blob(ctx, () => { ctx.moveTo(nz[0] - g * R * 0.04, nz[1] - R * 0.12); ctx.quadraticCurveTo(tip[0], tip[1] - R * 0.06, tip[0], tip[1]); ctx.quadraticCurveTo(tip[0] - g * R * 0.06, tip[1] + R * 0.07, nz[0] - g * R * 0.04, nz[1] + R * 0.09); ctx.closePath(); }, lk.skin, ink, ol * 0.8);
      } else { ctx.strokeStyle = shade(lk.skin, 0.62); ctx.lineWidth = ol; ctx.beginPath(); ctx.moveTo(nz[0] - R * 0.05, nz[1] + R * 0.04); ctx.quadraticCurveTo(nz[0], nz[1] + R * 0.1, nz[0] + R * 0.05, nz[1] + R * 0.04); ctx.stroke(); }
    }
    const mz = proj(0, -34);                                     // mouth: curve when closed, shaped opening (teeth on smiles) when open
    if (mz[2] > -0.15) {
      const vis = clamp(mz[2], 0.45, 1), mw = R * 0.3 * F.mw * vis, c = F.mc, o = s.mouthOpen;
      const mx = mz[0] - Math.sign(sinL) * mw * 0.3 * clamp((Math.abs(sinL) - 0.6) / 0.4, 0, 1), my = mz[1];
      const xl = mx - mw / 2, xr = mx + mw / 2, ye = my - c * R * 0.05;
      if (o < 0.06) { ctx.strokeStyle = ink; ctx.lineWidth = R * 0.055; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(xl, ye); ctx.quadraticCurveTo(mx, my + c * R * 0.16, xr, ye); ctx.stroke(); }
      else {
        const tp = my - o * R * 0.03 + c * R * 0.05, bo = my + o * R * 0.34 + Math.max(0, c) * R * 0.08;
        const mouthPath = () => { ctx.moveTo(xl, ye); ctx.quadraticCurveTo(mx, tp, xr, ye); ctx.quadraticCurveTo(mx, bo, xl, ye); ctx.closePath(); };
        blob(ctx, mouthPath, '#5b2730', ink, ol * 0.8);
        if (c > 0.3 && o > 0.12) { ctx.save(); ctx.beginPath(); mouthPath(); ctx.clip(); ctx.fillStyle = '#f7f4ec'; ctx.fillRect(xl - 2, Math.min(ye, tp) - 2, mw + 4, R * 0.08 + 2); ctx.restore(); }
      }
    }
    if (lk.facialHair === 'moustache' || lk.facialHair === 'beard') {
      const m = proj(0, -25);
      if (STY) { if (m[2] > -0.1) { const w = R * 0.3 * clamp(m[2], 0.5, 1), x = m[0], y = m[1] + R * 0.02; ctx.fillStyle = shade(css(rgbOf(tones(lk.hair).sh)), 1); ctx.beginPath(); ctx.moveTo(x, y - R * 0.07); ctx.quadraticCurveTo(x + w * 0.7, y - R * 0.09, x + w, y + R * 0.07); ctx.quadraticCurveTo(x + w * 0.5, y + R * 0.09, x, y + R * 0.045); ctx.quadraticCurveTo(x - w * 0.5, y + R * 0.09, x - w, y + R * 0.07); ctx.quadraticCurveTo(x - w * 0.7, y - R * 0.09, x, y - R * 0.07); ctx.fill(); } }
      else if (m[2] > -0.1) { const w2 = R * 0.17 * clamp(m[2], 0.5, 1);
        blob(ctx, () => ctx.ellipse(m[0] - w2 * 0.75, m[1], w2, R * 0.07, 0.15, 0, TAU), lk.hair, ink, ol * 0.6);
        blob(ctx, () => ctx.ellipse(m[0] + w2 * 0.75, m[1], w2, R * 0.07, -0.15, 0, TAU), lk.hair, ink, ol * 0.6); }
    }
  }
  // 4 hair, accessories, hat
  hairCap(ctx, R, lonR, hs, lk.hair, ink, ol);
  if (hs.curly) for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + 0.84 * i / 6); blob(ctx, () => ctx.arc(Math.cos(a) * R, Math.sin(a) * R, R * 0.22, 0, TAU), lk.hair, ink, ol * 0.7); }
  if (hs.part && cosL > -0.2) { ctx.strokeStyle = hairD; ctx.lineWidth = ol; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sinL * R * 0.2 - cosL * R * 0.25, -R); ctx.lineTo(sinL * R * 0.55 - cosL * R * 0.3, -R * 0.62); ctx.stroke(); }
  if (bun && bun[2] >= 0) drawBun();
  if (tail && tail[2] >= 0.15) drawTail();
  if (acc.includes('headset')) drawHeadset(ctx, s, lk, R, proj, ol);
  if (acc.includes('glasses') && cosL > -0.2) {
    const lens = [];
    ctx.strokeStyle = ink; ctx.lineWidth = ol;
    for (const g of [-1, 1]) { const e = proj(g * 31, 2); if (e[2] < 0.06) continue; const rx = R * 0.21 * clamp(e[2] * 1.15, 0.3, 1) + R * 0.02; ctx.beginPath(); ctx.ellipse(e[0], e[1], rx, R * 0.23, 0, 0, TAU); ctx.stroke(); lens.push({ e, rx, g }); }
    ctx.beginPath();
    if (lens.length === 2) { ctx.moveTo(lens[0].e[0] - lens[0].g * lens[0].rx, lens[0].e[1]); ctx.lineTo(lens[1].e[0] - lens[1].g * lens[1].rx, lens[1].e[1]); }
    else if (lens.length === 1) { const l0 = lens[0], ear = proj(sinL > 0 ? -85 : 85, 2); ctx.moveTo(l0.e[0] - Math.sign(sinL) * l0.rx, l0.e[1]); ctx.lineTo(ear[0], ear[1]); }
    ctx.stroke();
  }
  if (lk.hat && lk.hat !== 'none') drawHat(ctx, lk, R, lonR, ol);
  ctx.restore();
}
function drawPole(ctx, s, ol, ink) {                             // a held pole from grip.a to grip.b; head: 'rake' adds a crossbar
  const g = s.S.grip, a = s.toL(g.a), b = s.toL(g.b), w = (g.width || 8) / s.k, col = g.color || '#8a6a3c';
  limb(ctx, [a, b], w, col, ink, ol);
  if (g.head === 'rake') {
    const u = sub(b, a), n = Math.hypot(u[0], u[1]) || 1, px = -u[1] / n, py = u[0] / n, hl = 22 / s.k * (g.scale || 1);
    limb(ctx, [[b[0] - px * hl, b[1] - py * hl], [b[0] + px * hl, b[1] + py * hl]], w * 0.9, col, ink, ol);
  }
}

// ── paint order: shadow, far arm (side views), legs, skirt, neck, torso, far arm (front/back views),
//    head, held prop, near arm. Hooks run in canvas px: behind, held, front.
function paint(ctx, C, s, A, hooks) {
  const lk = C.look, d = s.d, ol = (STY ? 1.7 : 2.4) * (lk.line != null ? lk.line : 1), sideOn = s.sY > 0.5;
  const inWorld = fn => { if (!fn) return; ctx.save(); ctx.scale(1 / (s.dir * s.k), 1 / s.k); ctx.translate(-s.x0, -s.y0); fn(ctx, A); ctx.restore(); };
  if (s.S.shadow !== false && !(STY && STY.flat)) {
    ctx.fillStyle = 'rgba(12,14,22,0.22)'; ctx.beginPath();
    ctx.ellipse(s.pel[0], (s.legs.N.fy + s.legs.F.fy) / 2, d.hipD * 0.6 * s.sY + d.hipHalf * 1.3 * Math.abs(s.cY) + d.foot * 0.7, 0.045 * s.L, 0, 0, TAU); ctx.fill();
  }
  if (sideOn) drawArm(ctx, C, s, 'F', ol, true);
  drawLeg(ctx, C, s, 'F', ol, true); drawLeg(ctx, C, s, 'N', ol, false);
  drawLower(ctx, C, s, ol); drawNeck(ctx, C, s, ol); drawTorso(ctx, C, s, ol);
  if (!sideOn) drawArm(ctx, C, s, 'F', ol, true);
  drawHead(ctx, C, s, ol);
  if (s.S.grip && s.S.grip.draw !== false) drawPole(ctx, s, ol, lk.ink);
  inWorld(hooks.held);
  drawArm(ctx, C, s, 'N', ol, false);
  inWorld(hooks.front);
}
function draw(ctx, C, t, M, hooks = {}) {
  const s = solve(C, t, M), A = anchors(s);
  ctx.save();
  if (s.S.alpha != null) ctx.globalAlpha *= clamp(s.S.alpha, 0, 1);
  if (hooks.behind) { ctx.save(); hooks.behind(ctx, A); ctx.restore(); }
  ctx.translate(s.x0, s.y0); ctx.scale(s.dir * s.k, s.k);
  const flat = hooks.silhouette;
  if (C.look.style === 'lamp' || flat) {
    const L = hooks.light || { x: s.x0 - 600, y: s.y0 - 900 }, dx = L.x - A.chest[0], dy = L.y - A.chest[1], n = Math.hypot(dx, dy) || 1, warm = rgbOf(L.warm || '#ffcf94') || [255, 207, 148], amb = L.amb != null ? L.amb : 0.5;
    STY = { dir: [dx / n, dy / n], warm, amb, soft: s.d.waistD * 0.3, key: warm.join() + amb.toFixed(2) + '|', flat: flat || null };
  }
  try { paint(ctx, C, s, A, hooks); } finally { STY = null; }
  ctx.restore();
  return A;
}
// the figure's own shadow on a wall behind it: same pose, one opaque colour (translucent parts would double up).
// Draw it BEFORE the figure, on the wall's layer. light = the lamp in canvas px; spread = how much bigger the shadow is.
function wallShadow(ctx, C, t, M, light, o = {}) {
  const spread = o.spread || 1.35, M2 = tt => { const S = M(tt), f = p => (p ? [light.x + (p[0] - light.x) * spread, light.y + (p[1] - light.y) * spread] : p);
    const r = S.reach ? Object.assign({}, S.reach, { N: f(S.reach.N), F: f(S.reach.F) }) : S.reach;
    return Object.assign({}, S, { x: light.x + (S.x - light.x) * spread, y: light.y + (S.y - light.y) * spread, k: S.k * spread, reach: r, seat: f(S.seat), lookAt: f(S.lookAt), grip: null, floor: null }); };
  M2.path = tt => { const q = M2(tt); return [q.x, q.y]; };
  return draw(ctx, C, t, M2, { silhouette: o.color || '#0d0906' });
}
// a close-up arm and hand, for inserts (writing, pressing a key, holding a slip). Canvas px.
// o: { from, to, elbow?, w (arm width), skin, sleeve?, sleeveTo (0..1 along the forearm), shape, hold, light, ang? }
function arm(ctx, o) {
  const L = o.light || { x: o.to[0] - 600, y: o.to[1] - 600 }, dx = L.x - o.to[0], dy = L.y - o.to[1], n = Math.hypot(dx, dy) || 1, warm = rgbOf(L.warm || '#ffcf94'), amb = L.amb != null ? L.amb : 0.5, el = o.elbow || mix(o.from, o.to, 0.5), w = o.w;
  STY = { dir: [dx / n, dy / n], warm, amb, soft: w * 0.3, key: warm.join() + amb.toFixed(2) + '|', flat: null };
  ctx.save();
  try {
    const wr = o.to, a = Math.atan2(wr[0] - el[0], wr[1] - el[1]) / D2R + (o.ang || 0), ol = Math.max(2, w * 0.035);
    litTaper(ctx, [o.from, el, mix(el, wr, 0.4), wr], [w * 1.25, w * 1.1, w, w * 0.62], o.skin, ol);
    if (o.sleeve) { const e = mix(el, wr, o.sleeveTo != null ? o.sleeveTo : 0.75); litTaper(ctx, [o.from, el, e], [w * 1.5, w * 1.35, w * 1.12], o.sleeve, ol); if (o.cuff) band(ctx, el, wr, (o.sleeveTo != null ? o.sleeveTo : 0.75) + 0.05, w * 0.95, w * 0.22, o.cuff, '#000', ol * 0.6); }
    lampHand(ctx, wr, a, o.shape || 'grip', w * 0.62, o.skin, ol * 1.3, o.hold, 0);
  } finally { STY = null; ctx.restore(); }
}
// a pose that repeats every `period` seconds: keys [[t, preset, overrides], …] with the last key equal to the first
const cycle = (keys, period) => t => poseKeys(keys, ((t % period) + period) % period);

// ── selfTest: run before any episode uses the rig. Returns a list of problems; [] means pass. ──
function selfTest() {
  const errs = [];
  for (let i = 0; i < 200; i++) {                                // 1 IK keeps bone lengths and lands on every reachable target
    const rr = 120 * (0.05 + (i % 11) / 10), tg = [Math.cos(i * 0.7) * rr, Math.sin(i * 1.3) * rr];
    const r = ik2([0, 0], tg, 58, 51, [-0.35, 1]);
    const l1 = Math.hypot(r.mid[0], r.mid[1]), l2 = Math.hypot(r.end[0] - r.mid[0], r.end[1] - r.mid[1]);
    if (Math.abs(l1 - 58) > 1e-6 || Math.abs(l2 - 51) > 1e-6) errs.push(`ik2: bone length drift at case ${i}`);
    if (r.short === 0 && Math.hypot(r.end[0] - tg[0], r.end[1] - tg[1]) > 0.01) errs.push(`ik2: misses a reachable target at case ${i}`);
  }
  const C = character({ id: 'selftest' });
  // 2 a planted foot never slides in world x: side view, run, three-quarter view, walking left
  for (const [gait, yaw, x1] of [['walk', 90, 1300], ['run', 90, 2600], ['walk', 55, 1300], ['walk', 90, -1100], ['walk', 55, -1100]]) {
    const M = motion({ x: [[0, 100], [6, x1]], y: 900, walk: true, gait, yaw });
    const last = {};
    for (let t = 0.3; t < 5.7; t += 1 / 30) {
      const s = solve(C, t, M);
      for (const sd of ['N', 'F']) {
        const f = s.feet[sd], wx = s.toW([f.sole, 0])[0], key = f.planted ? f.idx : null;
        if (key !== null && last[sd] && last[sd].key === key && Math.abs(wx - last[sd].wx) > 0.05) errs.push(`${gait} yaw ${yaw} to x=${x1}: ${sd} foot slid ${(wx - last[sd].wx).toFixed(2)} px at t=${t.toFixed(2)}`);
        last[sd] = { key, wx };
      }
    }
  }
  for (const bad of [[[0, 90], [2, 55]], 0, 180]) {              // 2b walks that cannot avoid sliding are rejected
    let threw = false; try { motion({ x: [[0, 0], [2, 400]], walk: true, yaw: bad }); } catch (e) { threw = true; }
    if (!threw) errs.push(`motion accepted a sliding walk with yaw ${JSON.stringify(bad)}`);
  }
  const a1 = anchors(solve(C, 1, motion({ x: 500, y: 800, k: 1 }))), a2 = anchors(solve(C, 1, motion({ x: 500, y: 800, k: 1.4 })));
  for (const key of ['head', 'handN', 'handF', 'kneeN', 'footF']) {   // 3 anchors scale exactly with k
    const e = [500 + (a1[key][0] - 500) * 1.4, 800 + (a1[key][1] - 800) * 1.4];
    if (Math.hypot(a2[key][0] - e[0], a2[key][1] - e[1]) > 1e-6) errs.push(`anchor ${key} does not scale with k`);
  }
  const M2 = motion({ x: [[0, 300], [3, 900]], y: 880, walk: true, pose: [[0, 'stand'], [2, 'listen']], face: [[0, 'neutral'], [2, 'pleased']] });
  if (JSON.stringify(anchors(solve(C, 1.7, M2))) !== JSON.stringify(anchors(solve(C, 1.7, M2)))) errs.push('solve is not deterministic');   // 4
  const finite = (A, tag) => { for (const key of ['head', 'handN', 'handF', 'footN', 'footF', 'kneeN', 'kneeF']) if (!A[key].every(Number.isFinite)) errs.push(`${tag}: ${key} is not finite`); };
  for (const name of Object.keys(POSES)) finite(anchors(solve(C, 0.5, motion({ x: 600, y: 880, pose: name }))), 'pose ' + name);   // 5 every preset solves
  for (const yaw of [0, 55, 90, 180]) finite(anchors(solve(C, 0.5, motion({ x: 600, y: 880, yaw }))), 'yaw ' + yaw);
  for (const name of Object.keys(OUTFITS)) finite(anchors(solve(character({ id: 't-' + name, outfit: name }), 0.5, motion({ x: 600, y: 880 }))), 'outfit ' + name);
  const segDist = (p, a, b) => { const u = sub(b, a), L2 = u[0] * u[0] + u[1] * u[1] || 1e-9, q = clamp(((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / L2, 0, 1); return Math.hypot(p[0] - a[0] - q * u[0], p[1] - a[1] - q * u[1]); };
  const once = new Set(), err1 = m => { const key = m.split(':')[0] + m.split(':')[1].split(' ').slice(0, 4).join(' '); if (!once.has(key)) { once.add(key); errs.push(m); } };
  for (const name of Object.keys(POSES)) for (const yaw of [0, 8, 30, 55, 90, 135, 172, 180]) {
    const M = motion({ x: 600, y: 880, yaw, pose: name });
    for (const t of [0.5, 1, 2, 3]) {
      const s = solve(C, t, M), dd = s.d, a = s.arms.N, hr = dd.hand, handC = add(a.ha, rot([0, 0.4 * hr], -a.ang * D2R));
      for (const [part, dl, lat] of [['near eye', -31, 2], ['far eye', 31, 2], ['nose', 0, -8]]) {   // 6 the near arm keeps off the face (the far arm paints under the head)
        const lon = s.lonR + dl * D2R; if (Math.cos(lon) < 0.06 || Math.cos(s.lonR) <= -0.35) continue;
        const p = add(s.headC, rot([s.R * Math.sin(lon) * Math.cos(lat * D2R), -s.R * Math.sin(lat * D2R)], s.headA)), m = 0.12 * s.R;
        if (Math.min(segDist(p, a.sh, a.el), segDist(p, a.el, a.ha)) < dd.armW / 2 + m || Math.hypot(p[0] - handC[0], p[1] - handC[1]) < hr * 1.1 + m) err1(`pose ${name} yaw ${yaw}: near arm covers the ${part} at t=${t}`);
      }
      if (Math.abs(Math.cos(yaw * D2R)) > Math.cos(12 * D2R)) {   // 7 front and back views: each hand stays on its own side
        const sg = s.cY < 0 ? -1 : 1;
        for (const [sd, out] of [['N', -sg], ['F', sg]]) if (-(s.arms[sd].ha[0] - s.shC[0]) * out > 0.3 * dd.shoulderHalf) err1(`pose ${name} yaw ${yaw}: ${sd} hand crosses the midline at t=${t}`);
      }
    }
    if (yaw % 45 !== 0 && yaw !== 55) continue;                  // 8 a held pose never pops: no joint jumps between frames
    let prev = null;
    for (let t = 0; t < 6; t += 1 / 30) {
      const s = solve(C, t, M), j = [s.arms.N.el, s.arms.N.ha, s.arms.F.el, s.arms.F.ha, s.legs.N.knee, s.legs.F.knee];
      if (prev) for (let i = 0; i < j.length; i++) { const dj = Math.hypot(j[i][0] - prev[i][0], j[i][1] - prev[i][1]); if (dj > 3) err1(`pose ${name} yaw ${yaw}: ${['elbowN', 'handN', 'elbowF', 'handF', 'kneeN', 'kneeF'][i]} jumps ${dj.toFixed(0)} px at t=${t.toFixed(2)}`); }
      prev = j;
    }
  }
  for (const name of Object.keys(POSES).filter(n => POSES[n].toN || POSES[n].toF)) for (let yaw = 0; yaw <= 180; yaw += 3) {
    const M = motion({ x: 600, y: 880, yaw, pose: name }); let prev = null;   // 8b attach poses hold still at every yaw
    for (let t = 0; t < 4; t += 1 / 30) {
      const s = solve(C, t, M), j = [s.arms.N.el, s.arms.F.el];
      if (prev) for (let i = 0; i < 2; i++) if (Math.hypot(j[i][0] - prev[i][0], j[i][1] - prev[i][1]) > 3) err1(`pose ${name} yaw ${yaw}: elbow${'NF'[i]} pops at t=${t.toFixed(2)}`);
      prev = j;
    }
  }
  return errs;
}

module.exports = {
  VERSION, character, motion, draw, wallShadow, arm, cycle, solve, anchors, selfTest, turnAround,
  poseKeys, faceKeys, resolvePose, resolveFace, POSES, FACES, OUTFITS, SKINS, HAIR, PROPORTIONS, BUILDS, VIEWS,
  kfSmooth, kfStep, follow, ease, noise, ik2, clamp, lerp, sm,
};
