// ═══ THE CHIP-CHAN LIVESTREAM — stickman film engine ═══
'use strict';
const TAU = Math.PI * 2;
const W = 1920, H = 1080;
const GY = 880;            // floor line (world px)
const CEIL = 464;          // ceiling line
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const easeIO = (p) => p * p * (3 - 2 * p);
const d2r = (d) => (d * Math.PI) / 180;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// keyframes: [[t, v], ...] — step (held) value
function kfVal(kf, t, def) {
  if (!kf || !kf.length) return def;
  let v = def;
  for (let i = 0; i < kf.length; i++) { if (t >= kf[i][0]) v = kf[i][1]; else break; }
  return v;
}
// keyframes: [[t, v], ...] — linear interpolated value
function kfValLin(kf, t, def) {
  if (!kf || !kf.length) return def;
  if (t <= kf[0][0]) return kf[0][1];
  for (let i = 1; i < kf.length; i++) {
    if (t <= kf[i][0]) {
      const a = kf[i - 1], b = kf[i];
      const p = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
      return lerp(a[1], b[1], p);
    }
  }
  return kf[kf.length - 1][1];
}
function kfStep(kf, t, def) { return kfVal(kf, t, def); }

// keyframes: [[t, v], ...] — monotone cubic Hermite: continuous velocity,
// eases in/out around plateaus, never overshoots the keyframe values
function kfValSmooth(kf, t, def) {
  if (!kf || !kf.length) return def;
  const n = kf.length;
  if (n === 1 || t <= kf[0][0]) return kf[0][1];
  if (t >= kf[n - 1][0]) return kf[n - 1][1];
  const sec = [];
  for (let j = 1; j < n; j++) sec.push((kf[j][1] - kf[j - 1][1]) / Math.max(1e-6, kf[j][0] - kf[j - 1][0]));
  const m = new Array(n);
  m[0] = sec[0]; m[n - 1] = sec[n - 2];
  for (let j = 1; j < n - 1; j++) {
    if (sec[j - 1] * sec[j] <= 0) m[j] = 0;
    else m[j] = 2 / (1 / sec[j - 1] + 1 / sec[j]);
  }
  let i = 1;
  while (i < n - 1 && t > kf[i][0]) i++;
  const a = kf[i - 1], b = kf[i], h = Math.max(1e-6, b[0] - a[0]);
  const p = clamp((t - a[0]) / h, 0, 1), p2 = p * p, p3 = p2 * p;
  return (2 * p3 - 3 * p2 + 1) * a[1] + (p3 - 2 * p2 + p) * h * m[i - 1] + (-2 * p3 + 3 * p2) * b[1] + (p3 - p2) * h * m[i];
}

// ── pose table ──────────────────────────────────────────────────────────
const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'hipDrop', 'thighL', 'shinL',
  'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle', 'osc'];
const P = {
  idle:    { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: 4, Le: 14, Rs: 6, Re: 16, Lh: 2, Lk: 4, Rh: -2, Rk: -4, phase: 0, cycle: 0, osc: 0 },
  stand:   { lean: 0.02, headTilt: 0.03, headTurn: 0.08, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: 6, Le: 16, Rs: 4, Re: 14, Lh: 2, Lk: 4, Rh: -2, Rk: -4, phase: 0, cycle: 0, osc: 0 },
  type:    { lean: 0.14, headTilt: 0.24, headTurn: 0.22, crouch: 0.02, hipDrop: 74, thighL: 68, shinL: 72, Ls: 31, Le: 116, Rs: 27, Re: 150, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0, osc: 3 },
  phone:   { lean: 0.03, headTilt: -0.1, headTurn: 0.26, crouch: 0.01, hipDrop: 74, thighL: 68, shinL: 72, Ls: 10, Le: 22, Rs: 105, Re: 131, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0, osc: 0.6 },
  holdTape:{ lean: 0.04, headTilt: 0.2, headTurn: 0.18, crouch: 0.02, hipDrop: 74, thighL: 68, shinL: 72, Ls: 30, Le: 127, Rs: 28, Re: 177, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0, osc: 0.4 },
  walk:    { lean: 0.06, headTilt: 0.05, headTurn: 0.15, crouch: 0.02, hipDrop: 0, thighL: 80, shinL: 76, Ls: 18, Le: 22, Rs: -14, Re: 18, Lh: 20, Lk: -16, Rh: -16, Rk: 12, phase: 0, cycle: 5.5 },
  run:     { lean: 0.22, headTilt: 0.1, headTurn: 0.3, crouch: 0.08, hipDrop: 0, thighL: 80, shinL: 76, Ls: -40, Le: 60, Rs: 45, Re: 70, Lh: 34, Lk: -30, Rh: -26, Rk: 20, phase: 0, cycle: 9 },
  walkL:   { lean: -0.06, headTilt: 0.05, headTurn: -0.15, crouch: 0.02, hipDrop: 0, thighL: 80, shinL: 76, Ls: -14, Le: 18, Rs: 18, Re: 22, Lh: -16, Lk: 12, Rh: 20, Rk: -16, phase: 0, cycle: 5.5 },
  runL:    { lean: -0.22, headTilt: 0.1, headTurn: -0.3, crouch: 0.08, hipDrop: 0, thighL: 80, shinL: 76, Ls: -45, Le: 70, Rs: 40, Re: 60, Lh: -26, Lk: 20, Rh: 34, Rk: -30, phase: 0, cycle: 9 },
  lieBed:  { lean: -1.34, headTilt: 0.18, headTurn: 0.1, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: 26, Le: 12, Rs: 18, Re: 10, Lh: 4, Lk: 6, Rh: -6, Rk: 4, phase: 0, cycle: 0 },
  sitUp:   { lean: 0.02, headTilt: 0.06, headTurn: 0.12, crouch: 0, hipDrop: 40, thighL: 55, shinL: 45, Ls: -30, Le: -46, Rs: 34, Re: -40, Lh: 130, Lk: -20, Rh: 118, Rk: -16, phase: 0, cycle: 0 },
  sitBed:  { lean: 0.1, headTilt: 0.05, headTurn: 0.12, crouch: 0, hipDrop: 94, thighL: 72, shinL: 76, Ls: 18, Le: 26, Rs: 22, Re: 24, Lh: 34, Lk: -10, Rh: 30, Rk: -8, phase: 0, cycle: 0 },
  sitFloor:{ lean: -0.08, headTilt: 0.05, headTurn: 0.15, crouch: 0, hipDrop: 40, thighL: 62, shinL: 58, Ls: -30, Le: -14, Rs: 34, Re: 20, Lh: 130, Lk: -8, Rh: 118, Rk: -6, phase: 0, cycle: 0 },
  kneel:   { lean: 0.18, headTilt: 0.16, headTurn: 0.3, crouch: 0.55, hipDrop: 0, thighL: 80, shinL: 76, Ls: -20, Le: 6, Rs: 16, Re: 10, Lh: -16, Lk: -6, Rh: -8, Rk: -4, phase: 0, cycle: 0 },
  press:   { lean: 0.26, headTilt: 0.1, headTurn: 0.35, crouch: 0.42, hipDrop: 0, thighL: 80, shinL: 76, Ls: 52, Le: 18, Rs: 105, Re: -30, Lh: -8, Lk: -4, Rh: -4, Rk: -2, phase: 0, cycle: 0 },
  back:    { lean: -0.24, headTilt: -0.08, headTurn: -0.2, crouch: 0.06, hipDrop: 0, thighL: 80, shinL: 76, Ls: -38, Le: 16, Rs: 30, Re: -12, Lh: -26, Lk: 14, Rh: 22, Rk: -18, phase: 0, cycle: 0 },
  cower:   { lean: 0.1, headTilt: 0.3, headTurn: 0.1, crouch: 0.3, hipDrop: 74, thighL: 66, shinL: 70, Ls: -118, Le: -86, Rs: -110, Re: -92, Lh: 90, Lk: -30, Rh: 82, Rk: -26, phase: 0, cycle: 0 },
  shock:   { lean: -0.18, headTilt: -0.12, headTurn: 0.05, crouch: 0.04, hipDrop: 0, thighL: 80, shinL: 76, Ls: 70, Le: 30, Rs: 66, Re: 26, Lh: 10, Lk: -14, Rh: -8, Rk: 10, phase: 0, cycle: 0 },
  stare:   { lean: 0.04, headTilt: 0.04, headTurn: 0.35, crouch: 0.02, hipDrop: 0, thighL: 80, shinL: 76, Ls: 6, Le: 10, Rs: 4, Re: 8, Lh: 2, Lk: 4, Rh: -2, Rk: -4, phase: 0, cycle: 0 },
  frozen:  { lean: -0.06, headTilt: 0.02, headTurn: 0.2, crouch: 0.03, hipDrop: 0, thighL: 80, shinL: 76, Ls: 28, Le: -92, Rs: 24, Re: -88, Lh: 4, Lk: 6, Rh: -4, Rk: -6, phase: 0, cycle: 0 },
  chair:   { lean: 0.06, headTilt: 0.04, headTurn: 0.14, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 14, Le: 26, Rs: 34, Re: 44, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
  sit:     { lean: 0.06, headTilt: 0.04, headTurn: 0.12, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 24, Le: 160, Rs: 20, Re: 166, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
  write:   { lean: 0.18, headTilt: 0.26, headTurn: 0.3, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 12, Le: 24, Rs: 70, Re: 39, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
  listen:  { lean: 0.04, headTilt: -0.06, headTurn: 0.2, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 10, Le: 20, Rs: 90, Re: 146, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
  pick:    { lean: 0.35, headTilt: 0.34, headTurn: 0.3, crouch: 0.45, hipDrop: 0, thighL: 80, shinL: 76, Ls: -14, Le: 6, Rs: 24, Re: 8, Lh: -6, Lk: -4, Rh: -2, Rk: -2, phase: 0, cycle: 0 },
  pickL:   { lean: -0.3, headTilt: 0.3, headTurn: -0.3, crouch: 0.35, hipDrop: 0, thighL: 80, shinL: 76, Ls: -20, Le: -6, Rs: 14, Re: 10, Lh: -10, Lk: -6, Rh: -4, Rk: -2, phase: 0, cycle: 0 },
  reachL:  { lean: -0.08, headTilt: 0.06, headTurn: -0.3, crouch: 0.02, hipDrop: 0, thighL: 80, shinL: 76, Ls: -78, Le: -4, Rs: 10, Re: 16, Lh: 2, Lk: 4, Rh: -2, Rk: -4, phase: 0, cycle: 0 },
  reachR:  { lean: -0.06, headTilt: 0.06, headTurn: 0.3, crouch: 0.02, hipDrop: 0, thighL: 80, shinL: 76, Ls: 10, Le: 16, Rs: 96, Re: -14, Lh: 2, Lk: 4, Rh: -2, Rk: -4, phase: 0, cycle: 0 },
  strike:  { lean: 0.42, headTilt: 0.12, headTurn: 0.3, crouch: 0.12, hipDrop: 0, thighL: 80, shinL: 76, Ls: -50, Le: 30, Rs: 120, Re: -40, Lh: 24, Lk: -20, Rh: -20, Rk: 16, phase: 0, cycle: 0 },
  hands:   { lean: 0.02, headTilt: 0.3, headTurn: 0, crouch: 0.04, hipDrop: 0, thighL: 80, shinL: 76, Ls: 38, Le: -128, Rs: -38, Re: 128, Lh: 2, Lk: 4, Rh: -2, Rk: -4, phase: 0, cycle: 0 },
  lever:   { lean: 0.18, headTilt: 0.1, headTurn: 0.3, crouch: 0.1, hipDrop: 0, thighL: 80, shinL: 76, Ls: -16, Le: 12, Rs: 100, Re: 46, Lh: 8, Lk: -10, Rh: -6, Rk: 8, phase: 0, cycle: 0 },
  pound:   { lean: 0.3, headTilt: 0.24, headTurn: 0.35, crouch: 0.1, hipDrop: 0, thighL: 80, shinL: 76, Ls: 105, Le: -75, Rs: 112, Re: -80, Lh: 14, Lk: -12, Rh: -10, Rk: 10, phase: 0, cycle: 0 },
  poundL:  { lean: -0.3, headTilt: 0.24, headTurn: -0.35, crouch: 0.1, hipDrop: 0, thighL: 80, shinL: 76, Ls: -105, Le: 75, Rs: -112, Re: 80, Lh: -14, Lk: 12, Rh: 10, Rk: -10, phase: 0, cycle: 0 },
};
// mirrored pose: same joint angles, flagged _m — the composer mirrors the
// whole figure around its anchor (ctx.scale(-1,1)), so knee/arm fold geometry
// stays anatomically correct facing −x instead of sliding
function mirrorPose(p) {
  return Object.assign({}, p, { _m: 1 });
}
for (const base of ['type', 'phone', 'holdTape', 'sit', 'stand', 'frozen', 'stare', 'write', 'listen']) {
  P[base + 'L'] = mirrorPose(P[base]);
}

function normPose(name, ov) {
  const base = P[name] || P.idle;
  const p = Object.assign({}, base);
  if (ov) for (const k in ov) p[k] = ov[k];
  for (const k of POSE_KEYS) if (p[k] == null) p[k] = P.idle[k];
  return p;
}
function poseAt(kfs, t) {
  let name = kfs[0][1], ov = kfs[0][2];
  if (t <= kfs[0][0]) return Object.assign(normPose(name, ov), { name });
  for (let i = 1; i < kfs.length; i++) {
    if (t <= kfs[i][0]) {
      const a = normPose(kfs[i - 1][1], kfs[i - 1][2]);
      const b = normPose(kfs[i][1], kfs[i][2]);
      const p = easeIO(clamp((t - kfs[i - 1][0]) / Math.max(1e-6, kfs[i][0] - kfs[i - 1][0]), 0, 1));
      const out = {};
      for (const k of POSE_KEYS) out[k] = lerp(a[k], b[k], p);
      out.name = p < 0.5 ? kfs[i - 1][1] : kfs[i][1];
      out._m = a._m || b._m ? 1 : 0;
      return out;
    }
  }
  const last = kfs[kfs.length - 1];
  return Object.assign(normPose(last[1], last[2]), { name: last[1] });
}

// ── palettes ────────────────────────────────────────────────────────────
const PAL = {
  hero:     { line: '#d6d2c4', dark: '#8f8c80', face: '#15171d', blush: null },
  keeper:   { line: '#cfc8b4', dark: '#8a8474', face: '#15171d', blush: null },
  chan:     { line: '#b9b4ac', dark: '#7d786f', face: '#15171d', blush: null },
  chan2:    { line: '#c8cdd2', dark: '#8b949c', face: '#15171d', blush: null },
  drowned:  { line: '#57646f', dark: '#454f59', face: '#57646f', blush: null },
};

// ── stick figure ────────────────────────────────────────────────────────
// ctx is pre-translated to the character's (x,y) baseline point and scaled by cam zoom.
// All units: world px. Returns debug points in LOCAL units.
function drawStick(ctx, st, pose, pal, t) {
  const rnd = mulberry32(Math.floor(t * 30) * 977 + (st.seed || 5));
  const s = (st.h || 280) / 300;
  const cr = 1 - 0.45 * pose.crouch;
  const sitW = clamp(pose.hipDrop / 40, 0, 1);
  const still = (st.speed == null || st.speed < 6) && !pose.cycle && pose.crouch < 0.1;
  const breathe = still ? Math.sin(t * 1.5) * 1.3 : 0;
  const hipY = lerp(-(150 * s) * cr, -pose.hipDrop * s, sitW);
  const neckY = hipY - 80 * s * cr + breathe;
  const headY = neckY - 44 * s * cr;
  const r = 32 * s;
  const shW = 12 * s, hipW = 13 * s;
  const UL = 54 * s, FA = 50 * s, TH = 78 * s, SH = 70 * s;
  const FL = 16 * s; // foot length (ankle→toe)

  // tremble jitter (deterministic per frame)
  let jA = 0, jB = 0, jC = 0, jD = 0;
  if (st.tremble > 0.02) {
    jA = (rnd() - 0.5) * 6 * st.tremble; jB = (rnd() - 0.5) * 8 * st.tremble;
    jC = (rnd() - 0.5) * 6 * st.tremble; jD = (rnd() - 0.5) * 8 * st.tremble;
  }

  // gait — no-slip cadence: cyc = π·spd / (2L·sin(swing)) so a planted foot
  // sweeps backward at exactly the body speed; lift only on the forward swing.
  // Gait weight ramps in with speed and dies with stance height/extreme lean:
  // the walk solver assumes a standing hip, so it must never run while seated,
  // cowering or lying — and it blends in/out instead of popping at a threshold.
  const spd = st.speed || 0;
  // walking direction: the gait model always strides toward +x local, so mirror
  // the swing when the body actually moves left, or planted feet would sweep
  // forward at twice the body speed (moonwalk)
  const gdir = st.vx != null && st.vx < 0 ? -1 : 1;
  const stance = clamp(1 - pose.hipDrop / 20, 0, 1)
    * clamp(1 - Math.max(0, Math.abs(pose.lean) - 0.5) / 0.4, 0, 1);
  const gaitW = st.noStep ? 0 : clamp((spd - 8) / 10, 0, 1) * stance;
  const gaitOn = gaitW > 0.01;
  const gaitSwing = gaitOn ? 23 + clamp((spd - 150) * 0.04, 0, 7) : 0;
  // cadence: no-slip at the full swing angle, but at low speed keep a natural
  // step rate (~1.2 rad/s) and shrink the stride instead of giant slow steps
  const cycRaw = gaitOn ? (Math.PI * spd) / Math.max(1, 2 * (TH + SH) * Math.sin(d2r(gaitSwing))) : 0;
  let cyc = 0, swA = gaitSwing;
  if (gaitOn) {
    if (cycRaw < 1.2) {
      cyc = 1.2;
      swA = Math.asin(clamp((spd * Math.PI) / (cyc * 2 * (TH + SH)), 0.05, 1)) * 180 / Math.PI;
    } else cyc = Math.min(cycRaw, 11);
  }
  const ph = (st.gaitPh || 0) + (pose.phase || 0);
  const liftH = gaitOn ? clamp(5 + spd * 0.025, 6, 13) : 0;
  const bob = gaitOn ? -2.2 * Math.abs(Math.sin(ph)) * gaitW : 0;

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // rotate about hip pivot for seated poses
  const pv = hipY * sitW;
  ctx.translate(0, pv); ctx.rotate(pose.lean); ctx.translate(0, -pv);
  ctx.translate(0, bob);

  const pt = (lx, ly) => {
    // account for the same transforms to report local->world offsets
    let px = lx, py = ly - pv;
    const c = Math.cos(pose.lean), sn = Math.sin(pose.lean);
    return [px * c - py * sn, px * sn + py * c + pv + bob];
  };

  // floor line in the rotated local frame: a point at local (px, floorAt(px))
  // lands exactly on the world floor (accounts for hip pivot + bob). Fades out
  // for extreme lean (lying down) so the target never explodes.
  const floorAt = (px) => {
    const cL = Math.cos(pose.lean), sL = Math.sin(pose.lean);
    if (cL < 0.6) return 0;
    const g = clamp((0.75 - Math.abs(pose.lean)) / 0.15, 0, 1);
    return g * (pv - (px * sL + pv + bob) / cL);
  };

  // legs
  const legDraw = (side) => { // side: -1 left(back), +1 right(front)
    const hp = [side * hipW, hipY];
    let knee, foot;
    // IK solution: foot pinned to its stance point on the floor line.
    // When the hip rides low (sitting down) the stance point is pushed ahead
    // so hip->foot distance never falls below ~2/3 of the leg: a shorter
    // reach would fold the knee up past the hip (legs tangling at the joint).
    const base = (side > 0 ? pose.Rh : pose.Lh) * 0.9;
    const loGate = clamp((hipY + 100) / 30, 0, 1);
    const minD = (TH + SH) * 0.67;
    const need = hipY * hipY < minD * minD ? Math.sqrt(minD * minD - hipY * hipY) : 0;
    const pushed = Math.max(base, need) + side * 7;
    const fx = loGate > 0 ? lerp(base + side * 7, pushed, loGate) : base + side * 7;
    const target = [fx, floorAt(fx)];
    let dx = target[0] - hp[0], dy = target[1] - hp[1];
    let d = Math.hypot(dx, dy);
    const dM = (TH + SH) * 0.995;
    if (d > dM) { dx *= dM / d; dy *= dM / d; d = dM; }
    const cosA = clamp((TH * TH + d * d - SH * SH) / (2 * TH * d), -1, 1);
    const A = Math.acos(cosA);
    const ang = Math.atan2(dy, dx);
    const tA = ang - A; // knee bends toward +x (forward)
    knee = [hp[0] + Math.cos(tA) * TH, hp[1] + Math.sin(tA) * TH];
    foot = [hp[0] + dx, hp[1] + dy];
    let footP = 0; // foot pitch: + toe up (heel strike), − toe down (toe-off)
    if (gaitOn) {
      const g = ph + (side > 0 ? 0 : Math.PI);
      const a = Math.sin(g) * gdir;
      const lift = Math.max(0, Math.cos(g)); // lift while the foot is carried (window shared by both directions)
      footP = lift > 0.05
        ? 0.55 * Math.sin(g + 0.9) * gdir * lift
        : -0.12 * gdir * clamp(-Math.cos(g), 0, 1);
      const thA = d2r(swA * a);
      const kneeBend = (20 + clamp(spd * 0.05, 0, 14)) * lift + 6;
      const kA = thA;
      const gk = [hp[0] + Math.sin(kA) * TH, hp[1] + Math.cos(kA) * TH];
      const shA = kA - gdir * d2r(kneeBend);
      let gf = [gk[0] + Math.sin(shA) * SH, gk[1] + Math.cos(shA) * SH + lift * -liftH];
      const maxY = floorAt(gf[0]); // stay on/above the floor line
      if (gf[1] > maxY) gf[1] = maxY;
      if (lift < 0.12) gf[1] = Math.min(gf[1], floorAt(gf[0])); // planted — flat contact
      knee = [lerp(knee[0], gk[0], gaitW), lerp(knee[1], gk[1], gaitW)];
      foot = [lerp(foot[0], gf[0], gaitW), lerp(foot[1], gf[1], gaitW)];
    }
    ctx.strokeStyle = side > 0 ? pal.line : pal.dark;
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(hp[0], hp[1]); ctx.lineTo(knee[0], knee[1]); ctx.lineTo(foot[0], foot[1]);
    ctx.stroke();
    // foot: ankle→toe stroke, pitched by the gait (heel strike rolls to toe-off)
    const fdir = gaitOn ? gdir : (pose.headTurn < -0.12 ? -1 : 1);
    const tx = foot[0] + FL * fdir * Math.cos(footP);
    const ty = foot[1] - FL * Math.sin(footP);
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(foot[0], foot[1]); ctx.lineTo(tx, ty);
    ctx.stroke();
    return { foot, knee, pitch: footP, toe: [tx, ty] };
  };
  const legB = legDraw(-1);
  const legF = legDraw(1);

  // torso
  ctx.strokeStyle = pal.line; ctx.lineWidth = 8.5 * s;
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
  // shoulders hint
  ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(-shW, neckY + 8 * s); ctx.lineTo(shW, neckY + 8 * s); ctx.stroke();

  // raincoat (keeper) — heavy oilskin hung from the shoulders
  if (st.acc && st.acc.includes('coat')) {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(-shW * 1.15, neckY + 10 * s);
    ctx.lineTo(shW * 1.15, neckY + 10 * s);
    ctx.lineTo(shW * 1.7, hipY + 26 * s);
    ctx.lineTo(-shW * 1.7, hipY + 26 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // apron (waitress)
  if (st.acc && st.acc.includes('apron')) {
    ctx.fillStyle = '#d9d5cb';
    ctx.beginPath();
    ctx.moveTo(-shW * 0.7, neckY + 14 * s);
    ctx.lineTo(shW * 0.7, neckY + 14 * s);
    ctx.lineTo(shW * 1.5, hipY + 10 * s);
    ctx.lineTo(-shW * 1.5, hipY + 10 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b9b4a8'; ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // head
  const hx = pose.headTurn * 26 * s + (still ? Math.sin(t * 0.6 + (st.seed || 5)) * 1.4 * s : 0), hy = headY;
  // neck: shoulders → skull base (keeps the head attached through tilts/turns)
  ctx.strokeStyle = pal.line; ctx.lineWidth = 5.5 * s;
  ctx.beginPath();
  ctx.moveTo(0, neckY + 6 * s);
  ctx.lineTo(hx * 0.45, hy + r * 0.62);
  ctx.stroke();
  ctx.fillStyle = pal.line;
  ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.fill();
  // hair
  if (st.acc && st.acc.includes('hair')) {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.arc(hx - pose.headTurn * 6 * s, hy - 4 * s, r * 1.02, Math.PI * 1.02, Math.PI * 2.02);
    ctx.lineTo(hx - r * 0.4, hy - r * 0.15);
    ctx.closePath(); ctx.fill();
  }
  // face
  const fx0 = hx + pose.headTurn * r * 0.42;
  ctx.fillStyle = pal.face;
  if (pose.headTurn > 0.22) {
    ctx.beginPath(); ctx.arc(fx0 + r * 0.18, hy - r * 0.12, 2.6 * s, 0, TAU); ctx.fill();
  } else if (pose.headTurn < -0.22) {
    ctx.beginPath(); ctx.arc(fx0 - r * 0.18, hy - r * 0.12, 2.6 * s, 0, TAU); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(fx0 - r * 0.3, hy - r * 0.12, 2.6 * s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(fx0 + r * 0.3, hy - r * 0.12, 2.6 * s, 0, TAU); ctx.fill();
  }
  // worried brows + mouth
  ctx.strokeStyle = pal.face; ctx.lineWidth = 2 * s;
  const bt = pose.headTilt;
  ctx.beginPath();
  ctx.moveTo(fx0 - r * 0.5, hy - r * 0.42 + bt * 6);
  ctx.lineTo(fx0 - r * 0.1, hy - r * 0.48 - bt * 4);
  if (pose.headTurn <= 0.22 && pose.headTurn >= -0.22) {
    ctx.moveTo(fx0 + r * 0.1, hy - r * 0.48 - bt * 4);
    ctx.lineTo(fx0 + r * 0.5, hy - r * 0.42 + bt * 6);
  }
  ctx.stroke();
  if (pose.lean < -0.14) { // open-mouth dread
    ctx.beginPath(); ctx.arc(fx0, hy + r * 0.34, 3.4 * s, 0, TAU);
    ctx.fillStyle = pal.face; ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(fx0 - r * 0.2, hy + r * 0.38);
    ctx.quadraticCurveTo(fx0, hy + r * 0.5, fx0 + r * 0.2, hy + r * 0.38); ctx.stroke();
  }

  // arms — left (back, darker) then right (front)
  const handDraw = (side, el, ha, col) => {
    const ang = Math.atan2(ha[1] - el[1], ha[0] - el[0]);
    const fist = st.grip === 'fist' || (gaitOn && spd > 140);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(ha[0], ha[1], (fist ? 4.6 : 3.6) * s, 0, TAU); ctx.fill();
    if (!fist) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      for (const off of [-0.32, 0.14]) {
        ctx.moveTo(ha[0], ha[1]);
        ctx.lineTo(ha[0] + Math.cos(ang + off) * 6.5 * s, ha[1] + Math.sin(ang + off) * 6.5 * s);
      }
      ctx.stroke();
    }
    return ang;
  };
  const armDraw = (side, aS, aE, col) => {
    const sh = [side * shW, neckY + 8 * s];
    const el = [sh[0] + Math.sin(d2r(aS)) * UL, sh[1] + Math.cos(d2r(aS)) * UL];
    const ha = [el[0] + Math.sin(d2r(aS + aE)) * FA, el[1] + Math.cos(d2r(aS + aE)) * FA];
    ctx.strokeStyle = col; ctx.lineWidth = 6.5 * s;
    ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(el[0], el[1]); ctx.lineTo(ha[0], ha[1]); ctx.stroke();
    const ang = handDraw(side, el, ha, col);
    return { sh, el, ha, ang };
  };
  // arms counter-swing the same-side leg (opposite phase), amplitude scales with speed;
  // the forearm folds extra on the forward swing (natural elbow carry) and an `osc`
  // channel adds pose-driven micro-motion (typing, quivering hands)
  const armAmp = gaitOn ? clamp(8 + spd * 0.07, 10, 20) * gaitW : 0;
  const elFold = gaitOn ? (14 + clamp(spd * 0.08, 0, 22)) * gaitW : 0;
  const swingL = gaitOn ? Math.sin(ph) * gdir : 0;
  const swingR = gaitOn ? -Math.sin(ph) * gdir : 0;
  const oscA = (pose.osc || 0) * Math.sin(t * 9 + 1.7);
  const oscB = (pose.osc || 0) * Math.sin(t * 9 + 4.2);
  let Ls = pose.Ls + armAmp * swingL + jA + oscA * 0.6;
  let Le = pose.Le + elFold * Math.max(0, swingL) + jB + oscA;
  let Rs = pose.Rs + armAmp * swingR + jC + oscB * 0.6;
  let Re = pose.Re + elFold * Math.max(0, swingR) + jD + oscB;
  const armB = armDraw(-1, Ls, Le, pal.dark);
  const armF = armDraw(1, Rs, Re, pal.line);

  const footPt = (f) => f;
  const rotA = (a) => a + pose.lean;
  return {
    head: pt(hx, hy), neck: pt(0, neckY), hip: pt(0, hipY),
    handL: pt(armB.ha[0], armB.ha[1]), handR: pt(armF.ha[0], armF.ha[1]),
    elbowL: pt(armB.el[0], armB.el[1]), elbowR: pt(armF.el[0], armF.el[1]),
    footL: pt(legB.foot[0], legB.foot[1]), footR: pt(legF.foot[0], legF.foot[1]),
    toeL: pt(legB.toe[0], legB.toe[1]), toeR: pt(legF.toe[0], legF.toe[1]),
    kneeL: pt(legB.knee[0], legB.knee[1]), kneeR: pt(legF.knee[0], legF.knee[1]),
    handAngL: rotA(armB.ang), handAngR: rotA(armF.ang),
    s,
  };
}

// gait phase track: ph(t) = ∫ cadence dt so phase is continuous even as
// speed (and therefore cadence) changes — precomputed once per character
function gaitPhase(c, dur, fps) {
  const dt = 1 / (fps || 30);
  const n = Math.ceil((dur || 360) / dt) + 2;
  const arr = new Float64Array(n);
  const L = (78 + 70) * ((c.h || 280) / 300);
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    const x = kfValSmooth(c.xk, t, 0), y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const xp = kfValSmooth(c.xk, t - dt, x), yp = kfValSmooth(c.yk, t - dt, y);
    const spd = Math.hypot(x - xp, y - yp) / dt;
    if (spd > 8) {
      const swing = 19 + clamp((spd - 150) * 0.04, 0, 9);
      const cycRaw = (Math.PI * spd) / Math.max(1, 2 * L * Math.sin(d2r(swing)));
      acc += Math.max(1.2, Math.min(cycRaw, 11)) * dt;
    }
    arr[i] = acc;
  }
  return { dt, arr };
}
function gaitPhAt(gp, t) {
  if (!gp) return 0;
  const i = clamp(t / gp.dt, 0, gp.arr.length - 1.001);
  const i0 = Math.floor(i), p = i - i0;
  return gp.arr[i0] * (1 - p) + gp.arr[i0 + 1] * p;
}

const RIG_API = { TAU, W, H, GY, CEIL, clamp, lerp, easeIO, d2r, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep, P, POSE_KEYS, PAL, poseAt, drawStick, gaitPhase, gaitPhAt };
if (typeof module !== 'undefined' && module.exports) module.exports = RIG_API;
if (typeof window !== 'undefined') window.__RIG__ = RIG_API;
