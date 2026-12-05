'use strict';
// ============================================================
// EPISODE 3 — procedural sound design (no samples, no TTS).
// Dock gulls + crowd, ice groans and pressure booms, timber
// shrieks, sinking rumble, storm sea, rowing rhythm, heartbeat,
// bell strikes, caption ducking. Master: tanh + peak normalize.
// SR = 22050 (voice muxed at 44100 by post.sh; ffmpeg resamples).
// API (used by render.js): synth(S) -> {data:{L,R,N},SR}, writeWav.
// ============================================================
const fs = require('fs');
const TAU = Math.PI * 2;
const SR = 22050;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const ramp = (t, a, b) => { const p = clamp((t - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function synth(S) {
  const dur = S.duration, N = Math.ceil(dur * SR);
  const mix = new Float32Array(N);
  const rnd = mulberry32(1914);
  const noise = () => rnd() * 2 - 1;
  const sec = id => S.sections.find(s => s.id === id) || { t0: 0, t1: 0 };
  const inSec = (id, t) => { const s = sec(id); return t >= s.t0 && t < s.t1; };
  const add = (t0, len, fn, gain = 1) => {
    const i0 = Math.max(0, Math.floor(t0 * SR)), i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    for (let i = i0; i < i1; i++) { const tt = (i - t0 * SR) / SR; mix[i] += fn(tt, len > 0 ? tt / len : 0) * gain; }
  };
  const s0 = sec('s0'), s1 = sec('s1'), s2 = sec('s2'), s3 = sec('s3');
  const s4 = sec('s4'), s5 = sec('s5'), s6 = sec('s6');

  // ── continuous beds ────────────────────────────────────────
  let lpA = 0, lpB = 0, lpW = 0, lpD = 0, stormPh = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = noise();
    // sea swell: dock s0, open water s4 late, s5, s6
    lpA += (n - lpA) * 0.05; lpB += (lpA - lpB) * 0.12;
    const seaAmp = 0.08 * (inSec('s0', t) * 0.7 + (inSec('s4', t) ? 0.5 * ramp(t, s4.t0 + (s4.t1 - s4.t0) * 0.46, s4.t0 + (s4.t1 - s4.t0) * 0.5) : 0)
      + inSec('s5', t) * 0.7 + inSec('s6', t) * 0.4);
    mix[i] += (lpA - lpB) * seaAmp * 2.2;
    // wind: s1 late (polar night), s2, s4 camp, s5 gale (big), s6 end
    lpW += (n - lpW) * 0.006;
    const gale = inSec('s5', t) ? 1 : 0;
    const windAmp = 0.5 * (inSec('s1', t) * ramp(t, s1.t0 + (s1.t1 - s1.t0) * 0.6, s1.t0 + (s1.t1 - s1.t0) * 0.75) * 0.7
      + inSec('s2', t) * 0.5 + (inSec('s4', t) ? 0.4 * (1 - ramp(t, s4.t0 + (s4.t1 - s4.t0) * 0.4, s4.t0 + (s4.t1 - s4.t0) * 0.5)) : 0)
      + gale * 1.1 + inSec('s6', t) * 0.3);
    mix[i] += lpW * windAmp * (0.7 + 0.3 * Math.sin(t * 0.29) + gale * 0.4 * Math.sin(t * 2.1));
    // storm bed in the Caird gale: heavy low churn
    if (inSec('s5', t) || (inSec('s4', t) && t > s4.t0 + (s4.t1 - s4.t0) * 0.46)) {
      lpD += (n - lpD) * 0.02;
      mix[i] += lpD * 0.5 * (0.75 + 0.25 * Math.sin(t * 0.8));
    } else lpD += (n - lpD) * 0.002;
  }

  // ── s0: London dock — gulls, crowd murmur, boot steps, ship bell ──
  const gull = (t0) => add(t0, 0.5, u => { const f = 2100 + 900 * Math.sin(u * 26); return 0.05 * Math.sin(TAU * f * u) * Math.sin(Math.PI * u / 0.5) * Math.exp(-u * 1.5); });
  // footfall bursts at the same no-slip cadence the rig walks with:
  // stride phase advances at cyc rad/s, so a foot plants every PI/cyc seconds.
  const steps = (t0, t1, spd, amp, tone, seed = 3) => {
    const r2 = mulberry32(seed);
    const L2 = 148, swing = 23 + clamp((spd - 150) * 0.04, 0, 7);
    const cyc = Math.max(1.2, Math.min((Math.PI * spd) / (2 * L2 * Math.sin((swing * Math.PI) / 180)), 11));
    let side = 0;
    for (let t = t0; t < t1; t += Math.PI / cyc, side ^= 1) {
      const a2 = amp * (side ? 0.82 : 1) * (0.85 + 0.3 * r2());
      add(t, 0.16, u => a2 * (r2() * 2 - 1) * Math.exp(-u * 26) + a2 * 0.4 * Math.sin(TAU * tone * u) * Math.exp(-u * 46));
      add(t + 0.045, 0.12, u => a2 * 0.5 * (r2() * 2 - 1) * Math.exp(-u * 40));
    }
  };
  for (let t = s0.t0 + 3; t < s0.t0 + 60; t += 4.3 + rnd() * 3) gull(t);
  for (let t = s0.t0 + 4; t < s0.t0 + 56; t += 0.9) add(t, 0.1, u => 0.05 * noise() * Math.exp(-u * 30) + 0.03 * Math.sin(TAU * 160 * u) * Math.exp(-u * 40));
  steps(s0.t0 + 8, s0.t0 + 55, 72, 0.055, 190, 11);   // boarding queue crossing the gangplank
  { // crowd murmur band
    for (let i = Math.floor((s0.t0 + 4) * SR); i < Math.floor((s0.t0 + 55) * SR); i++) {
      const t = i / SR, n = noise(); let lp = 0; lp += (n - lp) * 0.12;
      mix[i] += lp * 0.02 * (0.7 + 0.3 * Math.sin(t * 0.9));
    }
  }
  add(s0.t0 + 26, 1.2, u => 0.14 * Math.sin(TAU * (660 - 30 * u) * u) * Math.exp(-u * 3.4) * Math.min(1, u * 60));

  // ── s1: pack ice — random groans, floe grind, lookout wind ──
  const groan = (t0, f0, f1) => add(t0, 2.4, u => { const f = lerp(f0, f1, u) + 12 * Math.sin(u * 9); return 0.09 * Math.sin(TAU * f * u) * Math.sin(Math.PI * Math.min(1, u / 0.85)) * (0.6 + 0.4 * noise()); });
  for (let t = s1.t0 + 2; t < s1.t1 - 4; t += 4.8 + rnd() * 4) groan(t, 60 + rnd() * 40, 40 + rnd() * 30);
  for (let t = s1.t0 + 6; t < s1.t1 - 6; t += 2.6) add(t, 0.9, u => 0.045 * noise() * Math.sin(Math.PI * u / 0.9) * (0.5 + 0.5 * Math.sin(t * 1.7)));
  // ice-crack snaps in the "fist" beat (last third)
  const crack = (t0, amp = 0.3) => { add(t0, 0.5, u => amp * Math.sin(TAU * (140 - 60 * u) * u) * Math.exp(-u * 9)); add(t0 + 0.05, 1.2, u => amp * 0.5 * noise() * Math.exp(-u * 4)); };
  const s1f = f => s1.t0 + (s1.t1 - s1.t0) * f;
  for (const f of [0.47, 0.53, 0.58, 0.62]) crack(s1f(f) + rnd() * 1.5);
  // bell on the frozen ship
  add(s1f(0.9), 1.4, u => 0.12 * Math.sin(TAU * (880 - 20 * u) * u) * Math.exp(-u * 2.6) * Math.min(1, u * 80));

  // ── s2: the daily job — dog barks, sledge runners, crunch ──
  const bark = (t0) => { add(t0, 0.16, u => 0.09 * Math.sin(TAU * (420 + 260 * Math.exp(-u * 8)) * u) * Math.exp(-u * 12)); add(t0 + 0.19, 0.13, u => 0.07 * Math.sin(TAU * (390 + 220 * Math.exp(-u * 8)) * u) * Math.exp(-u * 14)); };
  for (let t = s2.t0 + 4; t < s2.t0 + (s2.t1 - s2.t0) * 0.24; t += 2.1 + rnd() * 2.4) bark(t);
  for (let t = s2.t0 + 2; t < s2.t0 + (s2.t1 - s2.t0) * 0.24; t += 0.55) add(t, 0.14, u => 0.05 * noise() * Math.exp(-u * 20)); // runner hiss
  for (let t = s2.t0 + (s2.t1 - s2.t0) * 0.26; t < s2.t0 + (s2.t1 - s2.t0) * 0.5; t += 0.8) add(t, 0.12, u => 0.06 * noise() * Math.exp(-u * 26) + 0.02 * Math.sin(TAU * 300 * u) * Math.exp(-u * 50)); // boots in snow
  const s2f = f => s2.t0 + (s2.t1 - s2.t0) * f;
  steps(s2f(0.05), s2f(0.22), 260, 0.07, 260, 21);    // team hauling: run cadence
  steps(s2f(0.28), s2f(0.42), 96, 0.06, 210, 22);     // hunter stalking the seal
  // store count: crate thunks
  for (let t = s2.t0 + (s2.t1 - s2.t0) * 0.78; t < s2.t1 - 4; t += 1.7) add(t, 0.2, u => 0.1 * Math.sin(TAU * 120 * u) * Math.exp(-u * 16) + 0.04 * noise() * Math.exp(-u * 30));

  // ── s3: the ship dies — pressure booms, shrieks, sinking ──
  const boom = (t0, amp, f = 40) => {
    add(t0, 2.2, u => amp * Math.sin(TAU * (f + 24 * Math.exp(-u * 5)) * u) * Math.exp(-u * 2.6) * Math.min(1, u * 60));
    add(t0 + 0.12, 1.6, u => amp * 0.4 * noise() * Math.exp(-u * 3.2));
  };
  const shriek = (t0, amp = 0.14) => add(t0, 1.6, u => { const f = 700 + 500 * Math.sin(u * 7) - 260 * u; return amp * Math.sin(TAU * f * u) * Math.sin(Math.PI * Math.min(1, u / 0.9)) + amp * 0.4 * noise() * Math.exp(-u * 2); });
  const s3f = f => s3.t0 + (s3.t1 - s3.t0) * f;
  for (const [f, a2] of [[0.04, 0.5], [0.1, 0.55], [0.15, 0.6]]) { boom(s3f(f), a2); shriek(s3f(f) + 0.25, 0.12); }
  crack(s3f(0.08), 0.4); crack(s3f(0.13), 0.45);
  // pumps rhythm through the fighting beat
  for (let t = s3f(0.22); t < s3f(0.38); t += 0.62) add(t, 0.16, u => 0.07 * Math.sin(TAU * 95 * u) * Math.exp(-u * 14) + 0.03 * noise() * Math.exp(-u * 24));
  boom(s3f(0.43), 0.5); // abandon order hit
  shriek(s3f(0.5), 0.1);
  // the sinking: long groan, rush, deep boom
  groan(s3f(0.84), 90, 35);
  add(s3f(0.94), 3.4, u => 0.3 * Math.sin(TAU * (34 + 18 * Math.exp(-u * 4)) * u) * Math.exp(-u * 1.8) * Math.min(1, u * 40));
  add(s3f(0.96), 2.2, u => 0.18 * noise() * Math.sin(Math.PI * Math.min(1, u / 1.4)) * Math.exp(-u * 1.2));

  // ── s4: adrift — camp quiet, breakup crack storm, rowing, surf ──
  const s4f = f => s4.t0 + (s4.t1 - s4.t0) * f;
  for (let t = s4.t0 + 4; t < s4f(0.28); t += 6 + rnd() * 4) groan(t, 55 + rnd() * 30, 40 + rnd() * 20);
  for (const f of [0.3, 0.36, 0.41, 0.45]) crack(s4f(f) + rnd() * 2, 0.4);
  boom(s4f(0.42), 0.45);
  // rowing: oar knock + pull swirl, synced to the visual stroke (~0.45s period)
  for (let t = s4f(0.48); t < s4f(0.76); t += 0.45) {
    add(t, 0.09, u => 0.05 * Math.sin(TAU * 210 * u) * Math.exp(-u * 40));
    add(t + 0.1, 0.5, u => 0.035 * noise() * Math.sin(Math.PI * u / 0.5) * Math.exp(-u * 1.2));
  }
  // landfall surf
  for (let t = s4f(0.8); t < s4.t1 - 2; t += 2.4) add(t, 1.8, u => 0.07 * noise() * Math.sin(Math.PI * u / 1.8) * (0.6 + 0.4 * Math.sin(t * 0.8)));

  // ── s5: the Caird — gale gusts, monotonous sea, heartbeat, bell ──
  const s5f = f => s5.t0 + (s5.t1 - s5.t0) * f;
  for (let t = s5.t0 + 3; t < s5.t1 - 4; t += 3.2 + rnd() * 2.4) add(t, 2.6, u => 0.1 * noise() * Math.sin(Math.PI * u / 2.6) * (0.5 + 0.5 * Math.sin(t * 1.3)));
  // heartbeat under the sextant beat
  for (let t = s5f(0.38); t < s5f(0.58); t += 60 / 68) {
    add(t, 0.22, u => 0.11 * Math.sin(TAU * 52 * u) * Math.exp(-u * 24));
    add(t + 0.17, 0.22, u => 0.075 * Math.sin(TAU * 46 * u) * Math.exp(-u * 26));
  }
  boom(s5f(0.62), 0.4); crack(s5f(0.68), 0.35);
  steps(s5f(0.82), s5f(0.96), 84, 0.05, 230, 31);     // roped climbers on the glacier
  // landfall bell + the whaling-station arrival
  add(s5f(0.79), 1.6, u => 0.15 * Math.sin(TAU * (780 - 16 * u) * u) * Math.exp(-u * 2.2) * Math.min(1, u * 80));
  add(s5f(0.95), 1.6, u => 0.15 * Math.sin(TAU * (780 - 16 * u) * u) * Math.exp(-u * 2.2) * Math.min(1, u * 80));

  // ── s6: the math — sparse sting per section, gulls, final note ──
  for (const s of S.sections) {
    if (s.id === 's0') continue;
    add(s.t0 + 0.2, 1.4, u => 0.12 * Math.sin(TAU * (54 + 12 * Math.exp(-u * 6)) * u) * Math.min(1, u * 60) * Math.exp(-u * 3.2));
  }
  for (let t = s6.t0 + (s6.t1 - s6.t0) * 0.44; t < s6.t0 + (s6.t1 - s6.t0) * 0.7; t += 5 + rnd() * 4) gull(t);
  // roll-call chime: one soft high tone per lit row
  for (let k = 0; k < 4; k++) add(s6.t0 + 3 + k * 4.2, 0.8, u => 0.06 * Math.sin(TAU * (1040 + k * 60) * u) * Math.exp(-u * 5));
  add(S.duration - 4.4, 3.2, u => { const env = Math.exp(-u * 2.2) * Math.min(1, u * 100); let sm = 0; for (const [f, g] of [[49, 1], [51, 0.9], [98, 0.5]]) sm += g * Math.sin(TAU * f * u); return 0.26 * env * sm; });

  // ── caption ducking + master ───────────────────────────────
  const duck = new Float32Array(N).fill(1);
  for (const c of S.captions) {
    const i0 = Math.floor(c.t0 * SR), i1 = Math.min(N, Math.ceil(c.t1 * SR));
    for (let i = i0; i < i1; i++) {
      const k = Math.min(1, (i - i0) / (0.2 * SR), (i1 - i) / (0.3 * SR));
      duck[i] *= 1 - 0.32 * clamp(k, 0, 1);
    }
  }
  let pk = 0;
  for (let i = 0; i < N; i++) { mix[i] = Math.tanh(mix[i] * duck[i] * 1.3); pk = Math.max(pk, Math.abs(mix[i])); }
  const g = 0.82 / Math.max(1e-9, pk);
  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) { L[i] = mix[i] * g; R[i] = mix[i] * g * 0.985; }
  return { data: { L, R, N }, SR };
}

function writeWav(path, out) {
  const { L, R, N } = out.data, CH = 2;
  const buf = Buffer.alloc(44 + N * CH * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * CH * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(CH, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * CH * 2, 28); buf.writeUInt16LE(CH * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * CH * 2, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.round(clamp(L[i], -1, 1) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(clamp(R[i], -1, 1) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(path, buf);
}

module.exports = { synth, writeWav, SR };
