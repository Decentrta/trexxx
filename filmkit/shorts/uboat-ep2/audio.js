'use strict';
// ============================================================
// EPISODE 2 — procedural sound design (no samples, no TTS).
// Diesel drone, hull creaks, drips, klaxon, morse, deck gun,
// torpedo run, depth-charge salvos, pressure groans, caption
// ducking. Master: tanh + peak normalize, mono -> stereo.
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
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function synth(S) {
  const dur = S.duration, N = Math.ceil(dur * SR);
  const mix = new Float32Array(N);
  const rnd = mulberry32(1943);
  const noise = () => rnd() * 2 - 1;
  const sec = id => S.sections.find(s => s.id === id) || { t0: 0, t1: 0 };
  const inSec = (id, t) => { const s = sec(id); return t >= s.t0 && t < s.t1; };
  const add = (t0, len, fn, gain = 1) => {
    const i0 = Math.max(0, Math.floor(t0 * SR)), i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    for (let i = i0; i < i1; i++) { const tt = (i - t0 * SR) / SR; mix[i] += fn(tt, len > 0 ? tt / len : 0) * gain; }
  };
  const s0 = sec('s0'), s1 = sec('s1'), s2 = sec('s2'), s3 = sec('s3');
  const s4 = sec('s4'), s5 = sec('s5'), s6 = sec('s6'), s7 = sec('s7');

  // ── continuous beds ─────────────────────────────────────────────────────
  let lpA = 0, lpB = 0, lpD = 0, lpW = 0, engPh = 0, screwPh = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = noise();
    // diesel drone: firing harmonics, in harbor s0 tail + interior s1-s4, gone by s5
    const engIn = (inSec('s1', t) ? 0.75 : 0) + (inSec('s2', t) ? 0.5 : 0) + (inSec('s3', t) ? 0.55 : 0)
      + (inSec('s4', t) ? 0.4 : 0) + (inSec('s0', t) ? ramp(t, s0.t0 + s0.t1 - s0.t0 - 14, 0) * 0 : 0);
    const engAmp = clamp(engIn, 0, 1) * (inSec('s5', t) || inSec('s6', t) ? 0 : 1);
    if (engAmp > 0.01) {
      engPh += TAU * (26 + 3 * Math.sin(t * 0.23)) / SR;
      let e = 0;
      for (let k = 1; k <= 6; k++) e += Math.sin(engPh * k + 0.5 * Math.sin(engPh * 0.5)) * Math.exp(-k * 0.55) / k;
      mix[i] += e * 0.10 * engAmp + n * 0.008 * engAmp;
    }
    // harbor/sea swell: s0, s4 top, s7
    lpA += (n - lpA) * 0.05; lpB += (lpA - lpB) * 0.12;
    const seaAmp = 0.085 * (inSec('s0', t) * 0.8 + inSec('s4', t) * 0.45 + inSec('s7', t) * 0.6);
    mix[i] += (lpA - lpB) * seaAmp * 2.2;
    // wind: s2 bridge, s7 end
    lpW += (n - lpW) * 0.006;
    mix[i] += lpW * (0.45 * (inSec('s2', t) * 0.5 + inSec('s7', t) * 0.6)) * (0.7 + 0.3 * Math.sin(t * 0.29));
    // engine-room rumble lp under s1 engine part
    lpD += (n - lpD) * 0.012;
    mix[i] += lpD * 0.35 * (inSec('s1', t) ? 0.4 : 0);
    // escort screws overhead: s5, low pulsing thrum
    if (inSec('s5', t)) {
      screwPh += TAU * 7.6 / SR;
      mix[i] += Math.sin(screwPh) * 0.035 * (0.6 + 0.4 * Math.sin(TAU * 0.45 * t));
    }
  }

  // ── s0: dawn pen — distant klaxon + boots on wet concrete + gull-ish ────
  for (let t = s0.t0 + 8; t < s0.t0 + 40; t += 0.42) add(t, 0.14, u => 0.09 * (noise() * 0.5 + 0.5 * Math.sin(TAU * 150 * u)) * Math.exp(-u * 22));
  const klax = (t0) => { for (let k = 0; k < 3; k++) add(t0 + k * 0.9, 0.5, u => 0.14 * Math.sin(TAU * (520 + 40 * Math.sin(u * 12)) * u) * Math.min(1, u * 40) * Math.exp(-u * 2.4)); };
  klax(s0.t0 + 30);
  // hull waterline lap
  for (let t = s0.t0 + 20; t < s0.t0 + 46; t += 2.1) add(t, 1.4, u => 0.05 * noise() * Math.sin(Math.PI * u / 1.4));

  // ── s1: interior — drips, creaks, hatch clang, bunk clatter ─────────────
  for (let t = s1.t0 + 3; t < s1.t1 - 3; t += 2.4) add(t, 0.09, u => 0.10 * Math.sin(TAU * (2100 + 400 * Math.sin(t)) * u) * Math.exp(-u * 90));
  for (let t = s1.t0 + 6; t < s1.t1 - 6; t += 3.7) add(t, 1.1, u => { const f = 90 + 40 * Math.sin(u * 6) + 30 * u; return 0.07 * Math.sin(TAU * f * u) * Math.sin(Math.PI * u / 1.1); });
  add(s1.t0 + 1.2, 0.5, u => (0.24 * Math.sin(TAU * 130 * u) * Math.exp(-u * 12) + 0.1 * noise() * Math.exp(-u * 26)));
  for (let t = s1.t0 + 30; t < s1.t0 + 44; t += 1.5) add(t, 0.12, u => 0.08 * Math.sin(TAU * 340 * u) * Math.exp(-u * 40));

  // ── s2: clocks tick + morse + bridge wind gusts ─────────────────────────
  for (let t = s2.t0 + 2; t < s2.t0 + 26; t += 1.0) add(t, 0.07, u => 0.10 * Math.sin(TAU * 1100 * u) * Math.exp(-u * 110));
  { // morse bursts in radio-room beat
    for (let t = s2.t0 + 30; t < s2.t0 + 44; t += 0.34) {
      if (rnd() < 0.55) add(t, 0.09 + 0.12 * rnd(), u => 0.055 * Math.sin(TAU * 780 * u) * Math.min(1, u * 200) * Math.exp(-u * 8));
    }
  }
  for (let t = s2.t0 + 27; t < s2.t0 + 36; t += 1.9) add(t, 1.2, u => 0.06 * noise() * Math.sin(Math.PI * u / 1.2) * (0.6 + 0.4 * Math.sin(t)));

  // ── s3: galley — can clinks, spoon scrape, steam hiss, tap drip ─────────
  for (let t = s3.t0 + 4; t < s3.t0 + 26; t += 1.35) add(t, 0.14, u => 0.07 * Math.sin(TAU * (1500 + 500 * Math.sin(t * 2)) * u) * Math.exp(-u * 50) + 0.03 * noise() * Math.exp(-u * 70));
  for (let t = s3.t0 + 18; t < s3.t0 + 30; t += 2.6) add(t, 1.6, u => 0.035 * noise() * Math.sin(Math.PI * u / 1.6) * (0.7 + 0.3 * Math.sin(t * 3)));
  for (let t = s3.t0 + 36; t < s3.t0 + 44; t += 2.2) add(t, 0.09, u => 0.09 * Math.sin(TAU * 2400 * u) * Math.exp(-u * 100));
  add(s3.t0 + 47, 0.7, u => 0.22 * Math.sin(TAU * 65 * u) * Math.exp(-u * 9) + 0.1 * noise() * Math.exp(-u * 18));

  // ── s4: hunt — hydrophone pings, periscope hiss, gun salvos, torpedo ────
  for (let t = s4.t0 + 3; t < s4.t0 + 16; t += 1.6) add(t, 1.2, u => { const f = 1150; return 0.09 * Math.sin(TAU * f * u) * Math.exp(-u * 5) * Math.min(1, u * 300); });
  add(s4.t0 + 18, 0.9, u => 0.09 * noise() * Math.sin(Math.PI * u / 0.9) * (1 - u * 0.4));
  const gun = (t0) => { add(t0, 0.9, u => (0.4 * Math.sin(TAU * (90 - 40 * u) * u) + 0.22 * noise()) * Math.exp(-u * 7) * Math.min(1, u * 90)); add(t0 + 0.9, 1.4, u => 0.1 * noise() * Math.sin(Math.PI * u / 1.4) * Math.exp(-u * 2.2)); };
  gun(s4.t0 + 36); gun(s4.t0 + 39.2); gun(s4.t0 + 43); gun(s4.t0 + 48.5);
  { // torpedo run: motor whine + bubble hiss
    add(s4.t0 + 58, 12, u => { const f = 240 + 190 * u; return 0.055 * Math.sin(TAU * f * u) * Math.min(1, u * 20) + 0.02 * noise() * Math.min(1, u * 10); });
  }

  // ── s5: silent running — near silence, deep drips, breathing, hull groan
  for (let t = s5.t0 + 8; t < s5.t1 - 8; t += 5.2) add(t, 0.14, u => 0.07 * Math.sin(TAU * (1600 + 300 * Math.sin(t)) * u) * Math.exp(-u * 80));
  for (let t = s5.t0 + 12; t < s5.t1 - 6; t += 7.5) add(t, 2.2, u => { const f = 70 + 26 * Math.sin(u * 4); return 0.06 * Math.sin(TAU * f * u) * Math.sin(Math.PI * u / 2.2); });
  { // slow breaths ( inhale/exhale ) under the second half
    for (let t = s5.t0 + 30; t < s5.t1 - 8; t += 4.6) {
      add(t, 1.5, u => 0.03 * noise() * Math.pow(Math.sin(Math.PI * u / 1.5), 2));
      add(t + 1.9, 1.7, u => 0.024 * noise() * Math.pow(Math.sin(Math.PI * u / 1.7), 1.6));
    }
  }
  // heartbeat
  for (let t = s5.t0 + 36; t < s5.t1 - 4; t += 60 / 64) {
    add(t, 0.22, u => 0.10 * Math.sin(TAU * 52 * u) * Math.exp(-u * 24));
    add(t + 0.17, 0.22, u => 0.07 * Math.sin(TAU * 46 * u) * Math.exp(-u * 26));
  }

  // ── s6: depth charges — muffled booms + pressure groans + falling debris
  const boom = (t0, amp) => {
    add(t0, 2.2, u => amp * Math.sin(TAU * (38 + 26 * Math.exp(-u * 5)) * u) * Math.exp(-u * 2.6) * Math.min(1, u * 60));
    add(t0 + 0.12, 1.6, u => amp * 0.4 * noise() * Math.exp(-u * 3.2));
  };
  for (const [hh, amp] of [[0.1, 0.42], [0.24, 0.5], [0.42, 0.55], [0.6, 0.48], [0.8, 0.36]]) {
    const s = sec('s6'); boom(s.t0 + (s.t1 - s.t0) * hh, amp);
  }
  for (let t = s6.t0 + 8; t < s6.t1 - 6; t += 3.1) add(t, 1.4, u => { const f = 55 + 35 * Math.sin(u * 5) + 40 * u; return 0.10 * Math.sin(TAU * f * u) * Math.sin(Math.PI * u / 1.4); });
  for (let t = s6.t0 + 14; t < s6.t0 + 34; t += 1.2) add(t, 0.5, u => 0.05 * noise() * Math.exp(-u * 6) * Math.sin(Math.PI * u / 0.5));

  // ── s7: the math — sparse sting, empty dock wind, final low note ────────
  for (const s of S.sections) {
    if (s.id === 's0') continue;
    add(s.t0 + 0.2, 1.4, u => 0.12 * Math.sin(TAU * (54 + 12 * Math.exp(-u * 6)) * u) * Math.min(1, u * 60) * Math.exp(-u * 3.2));
  }
  add(0.3, 1.8, u => 0.3 * Math.sin(TAU * (42 + 20 * Math.exp(-u * 6)) * u) * Math.min(1, u * 80) * Math.exp(-u * 2.6));
  add(s7.t0 + 2, 3.2, u => { const env = Math.exp(-u * 2.2) * Math.min(1, u * 100); let sm = 0; for (const [f, g] of [[49, 1], [51, 0.9], [98, 0.5]]) sm += g * Math.sin(TAU * f * u); return 0.26 * env * sm; });

  // ── caption ducking + master ────────────────────────────────────────────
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
