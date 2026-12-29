'use strict';
// filmkit/util.js — shared math, easing, keyframes, seeded randomness and colour helpers.
// Pure functions, no dependencies, no canvas. Every other kit file and every episode imports
// these from here (never from rig.js or an old episode engine).

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };          // smoothstep on 0..1
const ramp = (t, a, b) => sm((t - a) / (b - a));                              // 0 before a, 1 after b, smooth between
const bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b)); // fade in at a, out at b
const ease = {
  linear: x => clamp(x, 0, 1),
  inOut: x => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
  out: x => 1 - Math.pow(1 - clamp(x, 0, 1), 3),
  in: x => Math.pow(clamp(x, 0, 1), 3),
  outBack: (x, s = 1.70158) => { x = clamp(x, 0, 1) - 1; return 1 + (s + 1) * x * x * x + s * x * x; },
};

// ── deterministic randomness: same input, same frame, every render ──
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hashStr = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function mulberry32(a) {                                                       // seeded PRNG for audio and scatter
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; }

// ── keyframes [[t, v], …] ──
function kfStep(kf, t, def) { if (!kf || !kf.length) return def; let v = kf[0][1]; for (const k of kf) { if (t >= k[0]) v = k[1]; else break; } return v; }
function kfLin(kf, t, def) {
  if (!kf || !kf.length) return def;
  if (t <= kf[0][0]) return kf[0][1];
  for (let i = 1; i < kf.length; i++) if (t <= kf[i][0]) { const a = kf[i - 1], b = kf[i]; return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1)); }
  return kf[kf.length - 1][1];
}
// monotone cubic Hermite: continuous velocity, never overshoots a key.
// rest: true (default) = start and end at rest (slow in, slow out), as rig2 does.
// rest: false = keep the first/last segment's speed at the ends (the old kfValSmooth behaviour).
function kfSmooth(kf, t, def, o = {}) {
  if (!kf || !kf.length) return def;
  const n = kf.length, rest = o.rest !== false;
  if (n === 1 || t <= kf[0][0]) return kf[0][1];
  if (t >= kf[n - 1][0]) return kf[n - 1][1];
  const sec = [];
  for (let j = 1; j < n; j++) sec.push((kf[j][1] - kf[j - 1][1]) / Math.max(1e-6, kf[j][0] - kf[j - 1][0]));
  const m = new Array(n);
  m[0] = rest ? 0 : sec[0]; m[n - 1] = rest ? 0 : sec[n - 2];
  for (let j = 1; j < n - 1; j++) m[j] = sec[j - 1] * sec[j] <= 0 ? 0 : 2 / (1 / sec[j - 1] + 1 / sec[j]);
  let i = 1; while (i < n - 1 && t > kf[i][0]) i++;
  const a = kf[i - 1], b = kf[i], h = Math.max(1e-6, b[0] - a[0]);
  const p = clamp((t - a[0]) / h, 0, 1), p2 = p * p, p3 = p2 * p;
  return (2 * p3 - 3 * p2 + 1) * a[1] + (p3 - 2 * p2 + p) * h * m[i - 1] + (-2 * p3 + 3 * p2) * b[1] + (p3 - p2) * h * m[i];
}

// ── colour ──
const hexRGB = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgb = (r, g, b) => `rgb(${clamp(Math.round(r), 0, 255)},${clamp(Math.round(g), 0, 255)},${clamp(Math.round(b), 0, 255)})`;
function shade(hex, f) { const c = hexRGB(hex); return c ? rgb(c[0] * f, c[1] * f, c[2] * f) : hex; }          // f < 1 darker, > 1 lighter
function tint(hex, amt) { const c = hexRGB(hex); if (!c) return hex; const to = amt < 0 ? 0 : 255, a = Math.abs(amt); return rgb(lerp(c[0], to, a), lerp(c[1], to, a), lerp(c[2], to, a)); }   // -1 black … +1 white
function lerpHex(a, b, k) { const A = hexRGB(a), B = hexRGB(b); return rgb(lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)); }
const rgba = (hex, a) => { const c = hexRGB(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

// colour mixing that always returns #rrggbb, so the result can go back into shade(), LT.* and looks
const toRGB = c => { const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : hexRGB(c) || [0, 0, 0]; };
const rgbHex = c => '#' + toRGB(c).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, q) => { const A = toRGB(a), B = toRGB(b); return '#' + A.map((v, i) => Math.round(clamp(v + (B[i] - v) * q, 0, 255)).toString(16).padStart(2, '0')).join(''); };
module.exports = { mixHex, rgbHex, TAU, D2R, clamp, lerp, sm, ramp, bump, ease, hash, hashStr, mulberry32, noise,
  kfStep, kfLin, kfSmooth, hexRGB, rgb, rgba, shade, tint, lerpHex };
