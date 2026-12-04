'use strict';
// ============================================================
// EPISODE 1 — procedural sound design (no samples, no TTS).
// Section-aware bed: clock ticks, cleaning swishes, tool clanks,
// boiler + foghorn, wind, bell, stings at chapter turns, caption
// ducking. Master: tanh + peak normalize, mono -> stereo.
// SR = 22050 (bed is low/mid frequency material; voice is muxed
// at 44100 by post.sh, ffmpeg resamples transparently).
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
  const rnd = mulberry32(1888);
  const noise = () => rnd() * 2 - 1;
  const sec = id => S.sections.find(s => s.id === id) || { t0: 0, t1: 0 };
  const inSec = (id, t) => { const s = sec(id); return t >= s.t0 && t < s.t1; };
  const add = (t0, len, fn, gain = 1) => {
    const i0 = Math.max(0, Math.floor(t0 * SR)), i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    for (let i = i0; i < i1; i++) { const tt = (i - t0 * SR) / SR; mix[i] += fn(tt, len > 0 ? tt / len : 0) * gain; }
  };

  // ── continuous beds ──────────────────────────────────────────────
  let lpA = 0, lpB = 0, swellPh = 0, lpWind = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = noise();
    // sea swell under wide/night shots (s0 end, s3, s5, s6, s8)
    swellPh += TAU * (0.08 + 0.02 * Math.sin(TAU * 0.013 * t)) / SR;
    const swell = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(swellPh), 1.7);
    lpA += (n - lpA) * 0.045; lpB += (lpA - lpB) * 0.12;
    const seaAmp = 0.09 * swell * (inSec('s0', t) * 0.6 + inSec('s3', t) * 0.5 + inSec('s5', t) * 0.7 + inSec('s6', t) * 0.8 + inSec('s8', t) * 0.6);
    mix[i] += (lpA - lpB) * seaAmp * 2.4;
    // wind: s5 heavy, s0 storm
    lpWind += (n - lpWind) * 0.006;
    const windAmp = 0.5 * (inSec('s5', t) * (0.5 + 0.5 * ramp(t, sec('s5').t0 + 40, sec('s5').t0 + 55)) + inSec('s0', t) * 0.35);
    mix[i] += lpWind * windAmp * (0.7 + 0.3 * Math.sin(t * 0.31));
    // room tone
    mix[i] += (lpA - lpB) * 0.06 * (inSec('s1', t) + inSec('s2', t) + inSec('s4', t) ? 1 : 0);
  }

  // ── clock tick: s0 (slow, tense) + s1 dial ───────────────────────
  const s0 = sec('s0');
  for (let t = s0.t0 + 1; t < s0.t0 + 38; t += 1.0) add(t, 0.09, u => 0.16 * Math.sin(TAU * 1100 * u) * Math.exp(-u * 90));
  const s1 = sec('s1');
  for (let t = s1.t0 + 1; t < s1.t1 - 2; t += 0.5) add(t, 0.06, u => 0.09 * Math.sin(TAU * 1500 * u) * Math.exp(-u * 120));

  // ── s2 cleaning: swishes + clinks + NO stamp slam ────────────────
  const s2 = sec('s2');
  for (let t = s2.t0 + 14; t < s2.t0 + 42; t += 0.9) add(t, 0.5, u => { const n2 = noise(); return 0.05 * Math.sin(Math.PI * u) * (n2 * 0.4 + 0.6 * Math.sin(TAU * 2400 * u) * Math.exp(-u * 9)); });
  for (let t = s2.t0 + 24; t < s2.t0 + 42; t += 1.3) add(t, 0.12, u => 0.07 * Math.sin(TAU * (1900 + 300 * Math.sin(t)) * u) * Math.exp(-u * 60));
  add(s2.t0 + 47.5, 0.6, u => (0.5 * Math.sin(TAU * 70 * u) * Math.exp(-u * 14) + 0.25 * noise() * Math.exp(-u * 30)));

  // ── s3 climb: footfalls + can clinks, rope creak ─────────────────
  const s3 = sec('s3');
  for (let t = s3.t0 + 5; t < s3.t0 + 44; t += 0.62) {
    add(t, 0.16, u => 0.11 * (noise() * 0.5 + 0.5 * Math.sin(TAU * 170 * u)) * Math.exp(-u * 26));
    if (Math.random !== undefined) add(t + 0.31, 0.1, u => 0.05 * Math.sin(TAU * 2900 * u) * Math.exp(-u * 80));
  }

  // ── s4 workshop: metal clanks, hammer, siren screech ─────────────
  const s4 = sec('s4');
  for (let t = s4.t0 + 10; t < s4.t0 + 42; t += 1.7) add(t, 0.2, u => 0.12 * Math.sin(TAU * (700 + 200 * Math.sin(t * 3)) * u) * Math.exp(-u * 30) + 0.05 * noise() * Math.exp(-u * 60));
  { const t0 = s4.t0 + 46; add(t0, 2.6, u => { const f = 900 + 500 * Math.sin(u * 20) - 300 * u; return 0.06 * Math.sign(Math.sin(TAU * f * u)) * Math.sin(Math.PI * u / 2.6) * 0.6; }); }

  // ── s5 fog signal: boiler hiss + foghorn blasts + coal shovel ────
  const s5 = sec('s5');
  { const t0 = s5.t0 + 10; add(t0, s5.t1 - s5.t0 - 14, u => { const n2 = noise(); const l1 = 0.12; return 0; }); }
  { // boiler hiss via filtered noise in the main pass is complex here — use band noise bursts
    for (let t = s5.t0 + 14; t < s5.t1 - 4; t += 2.2) add(t, 1.8, u => 0.05 * noise() * Math.sin(Math.PI * u / 1.8) * (0.7 + 0.3 * Math.sin(t * 2)));
  }
  const horn = (t0, amp = 0.3) => add(t0, 2.4, u => { const f = 110 + 8 * Math.sin(u * 3); return amp * (Math.sin(TAU * f * u) + 0.5 * Math.sin(TAU * f * 2.02 * u) + 0.25 * Math.sin(TAU * f * 2.98 * u)) * Math.min(1, u * 30) * Math.exp(-u * 1.1); });
  horn(s5.t0 + 12); horn(s5.t0 + 26, 0.26); horn(s5.t0 + 42, 0.3); horn(s5.t0 + 58, 0.24); horn(s5.t0 + 70, 0.28);
  for (let t = s5.t0 + 32; t < s5.t0 + 52; t += 1.1) add(t, 0.25, u => 0.1 * (noise() * 0.6 + 0.4 * Math.sin(TAU * 90 * u)) * Math.exp(-u * 16));

  // ── s6: crank ratchet + ignite whoosh ────────────────────────────
  const s6 = sec('s6');
  for (let t = s6.t0 + 37; t < s6.t0 + 54; t += 1.15) for (let k = 0; k < 5; k++) add(t + k * 0.05, 0.04, u => 0.08 * Math.sin(TAU * 2100 * u) * Math.exp(-u * 130));
  add(s6.t0 + 6.5, 1.2, u => 0.16 * noise() * Math.sin(Math.PI * u / 1.2) * (1 - u * 0.5));
  // wick trim snip
  for (let t = s6.t0 + 53; t < s6.t0 + 56; t += 0.5) add(t, 0.06, u => 0.1 * Math.sin(TAU * 3300 * u) * Math.exp(-u * 110));

  // ── s7 earthquake: rumble + groan, repair clanks ─────────────────
  const s7 = sec('s7');
  add(s7.t0 + 12, 5, u => 0.34 * Math.sin(TAU * (34 + 20 * Math.sin(u * 5)) * u) * Math.sin(Math.PI * u / 5) + 0.12 * noise() * Math.sin(Math.PI * u / 5));
  for (let t = s7.t0 + 22; t < s7.t0 + 36; t += 1.2) add(t, 0.18, u => 0.11 * Math.sin(TAU * (520 + 260 * Math.sin(t)) * u) * Math.exp(-u * 26));

  // ── s8: bell strikes + waves ─────────────────────────────────────
  const s8 = sec('s8');
  for (let t = s8.t0 + 34; t < s8.t0 + 43; t += 1.35) add(t, 1.6, u => { const f = 620; return 0.22 * (Math.sin(TAU * f * u) + 0.6 * Math.sin(TAU * f * 2.76 * u) + 0.3 * Math.sin(TAU * f * 5.4 * u)) * Math.exp(-u * 3.2); });

  // ── chapter stings at each section start (except s0) ─────────────
  for (const s of S.sections) {
    if (s.id === 's0') continue;
    add(s.t0 + 0.2, 1.4, u => 0.13 * Math.sin(TAU * (58 + 12 * Math.exp(-u * 6)) * u) * Math.min(1, u * 60) * Math.exp(-u * 3.4));
  }
  // s0 cold-open boom + amber flash shimmer
  add(0.3, 1.8, u => 0.3 * Math.sin(TAU * (44 + 20 * Math.exp(-u * 6)) * u) * Math.min(1, u * 80) * Math.exp(-u * 2.6));

  // ── caption ducking + master ─────────────────────────────────────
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
