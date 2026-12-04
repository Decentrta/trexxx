// ═══════════════════════════════════════════════════════════════════════════
// THE LIGHTHOUSE KEEPER — procedural sound design (no samples, no TTS)
// Sea wash, altitude wind, gulls, stone footsteps from the real gait phase,
// wood knocks while stacking, ignite whoosh + fire crackle, beam sweeps,
// stings, caption ducking. Master: tanh + peak normalize, mono -> stereo.
// API (used by render.js, DO NOT CHANGE): synth(S) → {data, SR},
// writeWav(path, {data, SR}), SR.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const rig = require('./rig.js');
const TAU = Math.PI * 2;
const SR = 44100;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const ramp = (t, a, b) => { const p = clamp((t - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// foot plants from the same gait phase the legs use; the timelapse climb is
// hidden behind a wide shot (no steps heard) and the keeper rests after 45.5
function stepTimes(S) {
  const c = S.chars && S.chars.keeper;
  if (!c || !c.xk || !c.xk.length) return [];
  const dur = S.duration, dt = 1 / (S.fps || 30);
  const gp = rig.gaitPhase(c, dur, S.fps || 30);
  const out = []; let last = null;
  for (let t = 0; t < dur; t += dt) {
    if ((t > 19.3 && t < 24) || t >= 45.5) { last = null; continue; }
    const p0 = [rig.kfValSmooth(c.xk, t, 0), rig.kfValSmooth(c.yk, t, c.yk[0][1])];
    const p1 = [rig.kfValSmooth(c.xk, t - dt, p0[0]), rig.kfValSmooth(c.yk, t - dt, p0[1])];
    const spd = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) / dt;
    if (spd < 12) { last = null; continue; }
    const k = Math.floor((rig.gaitPhAt(gp, t) - Math.PI / 2) / Math.PI);
    if (last != null && k !== last) out.push(t);
    last = k;
  }
  return out;
}

function synth(S) {
  const dur = S.duration;
  const N = Math.ceil(dur * SR);
  const mixL = new Float32Array(N), mixR = new Float32Array(N);
  const rnd = mulberry32(9021);
  const noise = () => rnd() * 2 - 1;
  const B = (S && S.beats) || {};

  const add = (t0, len, fn, gain = 1, pan = 0) => {
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    for (let i = i0; i < i1; i++) {
      const tt = (i - t0 * SR) / SR;
      const p = len > 0 ? tt / len : 0;
      const v = fn(tt, p) * gain;
      if (v) {
        mixL[i] += v * (1 - Math.max(0, pan));
        mixR[i] += v * (1 + Math.min(0, pan));
      }
    }
  };

  // ── continuous beds (per sample) ─────────────────────────────────────────
  let lpSea1 = 0, lpSea2 = 0, lpWind = 0, lpWind2 = 0, lpFire = 0, swellPh = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = noise();
    // sea wash: long swell LFO over filtered noise + a touch of spray hiss
    swellPh += TAU * (0.085 + 0.02 * Math.sin(TAU * 0.011 * t)) / SR;
    const swell = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(swellPh), 1.6);
    lpSea1 += (n - lpSea1) * 0.05; lpSea2 += (lpSea1 - lpSea2) * 0.11;
    const seaHide = (1 - bump(t, 24.4, 28.2, 0.4)) * (1 - ramp(t, 55.2, 56.2)); // duck under diagram + card
    const seaAmp = 0.11 * swell * seaHide;
    mixL[i] += (lpSea1 - lpSea2) * seaAmp * (0.85 + 0.3 * Math.sin(swellPh * 0.5 + 1));
    mixR[i] += (lpSea1 - lpSea2) * seaAmp * (0.85 + 0.3 * Math.cos(swellPh * 0.5));
    // wind: grows with the climb, howls at the summit, drops for the card
    lpWind += (n - lpWind) * 0.0045; lpWind2 += (lpWind - lpWind2) * 0.02;
    const alt = ramp(t, 10.6, 19.3) * (t < 24 ? 1 : 1 - 0.25 * ramp(t, 55.2, 56.5));
    const gust = 0.6 + 0.4 * Math.sin(TAU * 0.13 * t) * Math.sin(TAU * 0.071 * t + 1.2);
    const wAmp = lerp(0.025, 0.14, alt * 0.7 + 0.3 * gust * alt) * (1 - bump(t, 24.4, 28.2, 0.5) * 0.5);
    mixL[i] += (lpWind - lpWind2) * wAmp * (1 + 0.25 * Math.sin(TAU * 0.037 * t));
    mixR[i] += (lpWind - lpWind2) * wAmp * (1 - 0.25 * Math.sin(TAU * 0.037 * t));
    // fire crackle: sparse impulses through a band-pass, from ignite to the cut
    if (t > 39.9 && t < 48.9) {
      const amp = 0.09 * ramp(t, 39.9, 40.6) * (1 - 0.4 * ramp(t, 45.6, 48.9));
      lpFire += (n - lpFire) * 0.28;
      let s = (lpFire * 2.1) * amp;
      if (rnd() < 0.0016) s += (rnd() * 2 - 1) * amp * 2.4 * Math.exp(-((t * 13) % 1) * 30);
      mixL[i] += s; mixR[i] += s * 0.92;
    }
  }

  // ── gulls (day, first 20 s) ──────────────────────────────────────────────
  const gull = (t0, f0, pan) => add(t0, 0.5, (tt, p) => {
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, p * 1.15)), 1.4);
    const f = f0 * (1 + 0.25 * Math.sin(TAU * 9 * tt) - 0.35 * p);
    return Math.sin(TAU * f * tt) * env * 0.05 + noise() * env * 0.004;
  }, 1, pan);
  gull(2.6, 2100, -0.5); gull(3.0, 1900, -0.45); gull(6.8, 2400, 0.55);
  gull(9.2, 1750, 0.2); gull(14.0, 2250, -0.6); gull(17.8, 2000, 0.5);

  // ── footsteps: surface changes the timbre ────────────────────────────────
  for (const st of stepTimes(S)) {
    if (st < 10.6) {          // packed earth at the base
      add(st, 0.16, (tt, p) => {
        let lp = 0; const n2 = noise(); lp += (n2 - lp) * 0.3;
        return (0.16 * Math.sin(TAU * 95 * tt) * Math.exp(-p * 22) + 0.06 * lp * Math.exp(-p * 14));
      }, 0.9, (rnd() - 0.5) * 0.3);
    } else if (st < 19.3) {   // stone ramp: sharper, a little slap
      add(st, 0.13, (tt, p) => {
        const n2 = noise();
        return (0.1 * Math.sin(TAU * 240 * tt) * Math.exp(-p * 34) + 0.08 * n2 * Math.exp(-p * 40));
      }, 0.75, (rnd() - 0.5) * 0.4);
    } else {                  // summit platform: hollow slap
      add(st, 0.17, (tt, p) => {
        const n2 = noise();
        return (0.13 * Math.sin(TAU * 150 * tt) * Math.exp(-p * 20) + 0.05 * n2 * Math.exp(-p * 26)
          + 0.04 * Math.sin(TAU * 300 * tt) * Math.exp(-p * 30));
      }, 0.8, (rnd() - 0.5) * 0.25);
    }
  }

  // ── stacking: two soft scrapes (picks) + two wood knocks (drops) ─────────
  const knock = (t0, g) => add(t0, 0.12, (tt, p) => {
    const f = 190 - 60 * p;
    return g * (Math.sin(TAU * f * tt) * Math.exp(-p * 26) + 0.5 * noise() * Math.exp(-p * 50));
  }, 0.9);
  const scrape = (t0) => add(t0, 0.22, (tt, p) => {
    let lp = 0; const n2 = noise(); lp += (n2 - lp) * 0.35;
    return 0.5 * lp * Math.sin(Math.PI * p) * 0.35;
  });
  scrape(29.5); knock(29.9, 0.5); scrape(30.6); knock(31.0, 0.42);

  // ── ignite: match scratch, whoosh bloom, low boom ────────────────────────
  add(39.75, 0.09, (tt, p) => noise() * Math.exp(-p * 18) * 0.12, 1, 0.1);       // match scratch
  add(39.95, 1.5, (tt, p) => {                                                     // whoosh
    const env = Math.min(1, p * 4) * Math.exp(-p * 2.2);
    let lp = 0; const n2 = noise(); lp += (n2 - lp) * (0.06 + 0.2 * p);
    return lp * 2.2 * env * 0.5;
  }, 1, -0.05);
  add(39.98, 1.8, (tt, p) => Math.sin(TAU * (54 + 26 * Math.exp(-p * 5)) * tt) * Math.exp(-p * 3.4) * Math.min(1, p * 60) * 0.4, 0.9); // boom
  // flame roar tail: low filtered noise fading into the night ambience
  add(40.4, 4.2, (tt, p) => {
    let lp = 0; const n2 = noise(); lp += (n2 - lp) * 0.045;
    return lp * 1.6 * Math.exp(-p * 1.5) * 0.5;
  }, 0.9);

  // ── modern reveal: deep boom + airy beam sweeps while it turns ───────────
  add(49.05, 2.2, (tt, p) => Math.sin(TAU * (44 + 20 * Math.exp(-p * 6)) * tt) * Math.exp(-p * 3) * Math.min(1, p * 50) * 0.5, 1);
  const sweep = (t0, pan) => add(t0, 1.3, (tt, p) => {
    const env = Math.pow(Math.sin(Math.PI * p), 2.2);
    let lp = 0; const n2 = noise(); lp += (n2 - lp) * 0.09;
    return lp * 2.4 * env * 0.16;
  }, 1, pan);
  sweep(49.7, -0.6); sweep(50.7, 0.6); sweep(51.7, -0.5);

  // ── stings + ending ──────────────────────────────────────────────────────
  add(7.1, 1.4, (tt, p) => (Math.sin(TAU * 392 * tt) * 0.5 + Math.sin(TAU * 587 * tt) * 0.22) * Math.min(1, p * 8) * Math.exp(-p * 2.8) * 0.05, 0.9); // "still lit today" warm tone
  add(51.6, 2.6, (tt, p) => {                                                                       // "the tower still shines"
    const env = Math.min(1, p * 6) * Math.exp(-p * 1.6);
    return (Math.sin(TAU * 523 * tt) * 0.5 + Math.sin(TAU * 784 * tt) * 0.25 + Math.sin(TAU * 1046 * tt) * 0.12) * env * 0.06;
  }, 1, 0.1);
  add(55.0, 1.8, (tt, p) => (Math.sin(TAU * 660 * tt) * 0.4 + Math.sin(TAU * 990 * tt) * 0.2) * Math.min(1, p * 10) * Math.exp(-p * 3) * 0.045, 0.9); // follow tone
  // final fade tail into the card silence
  add(56.4, 1.6, (tt, p) => Math.sin(TAU * 65 * tt) * Math.exp(-p * 2.4) * Math.min(1, p * 40) * 0.12, 1);

  // ── duck the beds under every narration line ─────────────────────────────
  if (S.captions) {
    for (const c of S.captions) {
      const i0 = Math.floor(c[0] * SR), i1 = Math.min(N, Math.ceil((c[0] + c[2]) * SR));
      for (let i = i0; i < i1; i++) {
        const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR));
        const g = 1 - 0.32 * clamp(k, 0, 1);
        mixL[i] *= g; mixR[i] *= g;
      }
    }
  }

  // ── master: tanh soft clip + peak normalize + end fade ───────────────────
  let pk = 0;
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (dur - i / SR) / 1.2);
    mixL[i] = Math.tanh(mixL[i] * 1.3) * fade;
    mixR[i] = Math.tanh(mixR[i] * 1.3) * fade;
    pk = Math.max(pk, Math.abs(mixL[i]), Math.abs(mixR[i]));
  }
  const g = pk > 0 ? 0.88 / pk : 1;
  for (let i = 0; i < N; i++) { mixL[i] *= g; mixR[i] *= g; }
  return { data: { L: mixL, R: mixR, N }, SR };
}

function writeWav(path, { data }) {
  const { L, R, N } = data;
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
  }
  fs.writeFileSync(path, buf);
}

module.exports = { synth, writeWav, SR, stepTimes };
