// ═══════════════════════════════════════════════════════════════════════
// SECOND PASSENGER — fully procedural sound design (no samples).
// Engine (rpm/30 firing harmonics), road rumble, rain, wipers synced to the
// visual cycle, road joints, radio (tuning sweep + static + vowel-formant
// murmur), seat-belt chime, breath behind the driver, heartbeat, brake/gravel/
// handbrake, engine-off shudder, hazard relay, doors (click/creak/latch),
// central locking, sub-booms + dropouts on the reveals, rising dread, stings,
// gravel footsteps taken from the same gait phase that drives the legs, and
// ducking under every narration line. Master: tanh + peak normalize.
// API (used by render.js, DO NOT CHANGE): synth(S) → {data, SR},
// writeWav(path, {data, SR}), SR.
// ═══════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const rig = require('./rig.js');
const TAU = Math.PI * 2;
const SR = 44100;
const FPS = 30;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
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

// foot plants, taken from the same gait phase that drives the legs
function stepTimes(S) {
  const hero = S.chars.hero, dt = 0.05;
  const gp = rig.gaitPhase({ xk: hero.xk, yk: hero.yk, h: hero.h || 280 }, (S.duration || 55) + 1, FPS);
  const out = []; let last = null;
  for (let t = 41.5; t < 50; t += 1 / FPS) {
    const x = rig.kfValSmooth(hero.xk, t, 385), xp = rig.kfValSmooth(hero.xk, t - dt, x);
    const spd = Math.abs(x - xp) / dt;
    if (spd < 12) { last = null; continue; }
    const k = Math.floor((rig.gaitPhAt(gp, t) - Math.PI / 2) / Math.PI);
    if (last != null && k !== last) out.push(t);
    last = k;
  }
  return out;
}

function synth(S) {
  const B = S.beats, DUR = S.duration || 55;
  const LINES = (S.captions || []).map(c => ({ t: c[0], max: c[2] }));
  const N = Math.ceil(DUR * SR), a = new Float32Array(N), rnd = mulberry32(5150);
  const V0 = 11 * 160, DBrk = B.stop - B.brake;
  const vel = t => t < B.brake ? V0 : t < B.stop ? V0 * (B.stop - t) / DBrk : 0;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const outAmb = t => ramp(t, B.door, B.door + 0.5);
  // continuous beds: engine, road, rain, wind
  let ph = 0, lpR = 0, lpT = 0, lpR2 = 0, lpRain = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, v = vel(t) / V0, n = rnd() * 2 - 1;
    // engine: 4-cyl firing frequency = rpm / 30, interior-muffled harmonic stack
    const eng = t < B.engOff ? 1 : Math.max(0, 1 - (t - B.engOff) / 0.9), rpm = (900 + 1300 * v) * (t < B.engOff ? 1 : Math.max(0.1, eng));
    ph += TAU * (rpm / 30) / SR;
    let e = 0; for (let k = 1; k <= 8; k++) e += Math.sin(ph * k + 0.4 * Math.sin(ph * 0.5)) * Math.exp(-k * 0.5) / k * 2.2;
    const eAmp = 0.115 * (0.6 + 0.4 * v) * eng * (1 - 0.45 * outAmb(t));
    a[i] += e * eAmp + n * 0.012 * eng;
    // road: low rumble tracks speed
    lpR += (n - lpR) * 0.025; lpT += (lpR - lpT) * 0.05;
    a[i] += (lpR - lpT) * 0.55 * v * 0.7 * (1 - 0.5 * outAmb(t));
    // rain: soft high hiss, louder outside
    lpRain += (n - lpRain) * 0.42;
    const rainAmp = 0.045 * (1 + 1.2 * outAmb(t)) * (0.8 + 0.2 * Math.sin(t * 0.6));
    a[i] += (n - lpRain) * rainAmp * (rnd() < 0.55 ? 1 : 0.6);
    // wind outside
    lpR2 += (n - lpR2) * 0.004; a[i] += lpR2 * 0.5 * outAmb(t) * (0.7 + 0.3 * Math.sin(t * 0.37));
  }
  // wipers: swish out/back + rubber thump at each turn, only while the engine runs
  for (let w = 0; w * 1.7 < B.engOff - 0.5; w++) {
    const t0 = w * 1.7; let lp = 0;
    burst(t0, 0.93, (u) => { const x = u / 0.93, env = Math.sin(Math.PI * Math.min(1, x / 0.58)) * (x < 0.58 ? 1 : 0); const n = rnd() * 2 - 1; lp += (n - lp) * (0.1 + 0.08 * env); return 0.05 * env * (n - lp) * 2.2; });
    burst(t0 + 0.935, 0.05, (u) => 0.08 * Math.sin(TAU * 90 * u) * Math.exp(-u * 70));
  }
  // road joints (soft thumps) while moving
  for (let t = 0.7; t < B.brake + 2; t += 1.12) { const v = vel(t) / V0; burst(t, 0.18, (u) => 0.07 * v * Math.sin(TAU * 52 * u) * Math.exp(-u * 24)); burst(t + 0.19, 0.18, (u) => 0.05 * v * Math.sin(TAU * 48 * u) * Math.exp(-u * 26)); }
  // radio: switch-on click, tuning sweep, static, murmur
  const RADIO0 = 10.0, RADIO1 = 33.0;
  burst(RADIO0, 0.03, (u) => 0.2 * (rnd() * 2 - 1) * Math.exp(-u * 150));
  { let lpa = 0, lpb = 0, pq = 0;
    for (let i = Math.floor(RADIO0 * SR); i < Math.floor(RADIO1 * SR); i++) {
      const t = i / SR, n = rnd() * 2 - 1; lpa += (n - lpa) * 0.5; lpb += (n - lpb) * 0.06;
      const band = (lpa - lpb), lvl = 0.05 * ramp(t, RADIO0, RADIO0 + 0.1) * (1 - 0.35 * ramp(t, 18, 20));
      const drop = (t > B.pass - 0.07 && t < B.pass + 0.25) || (t > B.flash - 0.07 && t < B.flash + 0.2) ? 0.15 : 1;
      let s = band * lvl * drop * 2.4;
      if (t < RADIO0 + 0.9) { const f = 400 + 2600 * (t - RADIO0) / 0.9; pq += TAU * f / SR; s += 0.035 * Math.sin(pq) * Math.sin(Math.PI * (t - RADIO0) / 0.9); }
      if (rnd() < 0.0009) s += 0.11 * (rnd() * 2 - 1);
      // faint murmur: syllable-rate modulated vowel formants, only while he is there
      const mm = bump(t, 18.5, 24, 1.2) * 0.9 + bump(t, 26.2, 32.6, 1.2);
      if (mm > 0.01) { const syl = Math.max(0, Math.sin(TAU * (3.1 + 0.8 * Math.sin(t * 0.7)) * t)) * (0.5 + 0.5 * Math.sin(TAU * 0.6 * t + 1)); const f0 = 120 + 14 * Math.sin(t * 1.7); const vw = Math.sin(TAU * f0 * t) + 0.7 * Math.sin(TAU * f0 * 2 * t) + 0.5 * Math.sin(TAU * (700 + 150 * Math.sin(t * 2.3)) * t) * Math.sin(TAU * f0 * t) + 0.4 * Math.sin(TAU * (1800 + 300 * Math.sin(t * 1.4)) * t) * Math.sin(TAU * f0 * t); s += 0.028 * mm * syl * vw * drop; }
      a[i] += s;
    }
  }
  // sub boom + dropouts at the reveal beats
  const boom = (t0, amp, f = 42) => burst(t0, 1.6, (u) => amp * Math.sin(TAU * (f + 22 * Math.exp(-u * 7)) * u) * Math.exp(-u * 3.2) * Math.min(1, u * 80));
  boom(B.pass + 0.02, 0.38); boom(B.flash + 0.02, 0.34, 38); boom(B.cab2 - 0.1, 0.2, 46); boom(B.twin + 0.02, 0.45, 36);
  for (const [d0, d1] of [[B.pass - 0.05, B.pass + 0.28], [B.flash - 0.05, B.flash + 0.2], [B.gone - 0.04, B.gone + 0.35]]) { const i0 = Math.floor(d0 * SR), i1 = Math.floor(d1 * SR); for (let i = i0; i < i1 && i < N; i++) { const u = (i - i0) / (i1 - i0); a[i] *= 0.12 + 0.88 * Math.abs(2 * u - 1); } }
  // seat-belt chime (passenger seat), until he is gone
  for (let t = B.pass + 0.35; t < B.gone - 0.2; t += 1.05) { if (Math.abs(t - B.flash) < 0.2) continue; burst(t, 0.5, (u) => 0.1 * (Math.sin(TAU * 1180 * u) * Math.exp(-u * 8) + 0.45 * Math.sin(TAU * 2360 * u) * Math.exp(-u * 13) + 0.2 * Math.sin(TAU * 3540 * u) * Math.exp(-u * 20))); }
  // breath behind the driver
  for (let t0 = 26.7; t0 < B.gone - 0.6; t0 += 3.6) {
    let lp = 0, lp2 = 0; const amp = 0.07 + 0.06 * ramp(t0, 26.7, 31);
    burst(t0, 1.6, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.18; lp2 += (lp - lp2) * 0.5; const env = Math.pow(Math.sin(Math.PI * u / 1.6), 1.6); return amp * env * (lp - lp2) * 5 + 0.2 * amp * env * lp2; });
    burst(t0 + 1.8, 1.7, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.12; lp2 += (lp - lp2) * 0.4; const env = Math.pow(Math.sin(Math.PI * u / 1.7), 1.2) * Math.exp(-u * 0.5); return amp * 1.15 * env * (lp - lp2) * 5 + 0.2 * amp * env * lp2; });
  }
  // heartbeat
  const heart = (t0, t1, b0, b1, amp) => { for (let t = t0; t < t1; ) { const k = (t - t0) / (t1 - t0), A = amp * (0.7 + 0.3 * k); burst(t, 0.22, (u) => A * Math.sin(TAU * 52 * u) * Math.exp(-u * 24)); burst(t + 0.17, 0.22, (u) => A * 0.75 * Math.sin(TAU * 46 * u) * Math.exp(-u * 26)); t += 60 / lerp(b0, b1, k); } };
  heart(14.6, B.gone - 0.1, 64, 108, 0.22); heart(B.twin + 0.2, B.end - 0.2, 78, 138, 0.24);
  // relief: the car is suddenly just a car
  burst(B.gone + 0.5, 1.2, (u) => { let lp = 0; const n = rnd() * 2 - 1; return 0.05 * n * Math.sin(Math.PI * u / 1.2) * Math.exp(-u * 1.0); });
  // braking: pad hiss, tyre squeal tail, gravel on the shoulder, handbrake ratchet
  { let lp = 0; burst(B.brake, B.stop - B.brake, (u) => { const k = u / (B.stop - B.brake), n = rnd() * 2 - 1; lp += (n - lp) * 0.3; return 0.04 * (1 - k) * lp * Math.sin(Math.PI * Math.min(1, k * 4)); }); }
  burst(B.stop - 0.7, 0.7, (u) => 0.025 * Math.sin(TAU * (3100 - 500 * u) * u + 3 * Math.sin(u * 60)) * Math.exp(-u * 2.2) * ramp(u, 0, 0.1));
  { let lp = 0; burst(B.stop - 1.7, 1.9, (u) => { const k = u / 1.9, n = rnd() * 2 - 1; lp += (n - lp) * 0.22; const env = Math.max(0, Math.sin(TAU * 13 * u + 6 * Math.sin(u * 9))); return 0.12 * (1 - k * 0.9) * env * lp * (rnd() < 0.7 ? 1 : 0.3); }); }
  for (let i = 0; i < 5; i++) burst(B.stop + 0.35 + i * (0.05 + i * 0.025), 0.03, (u) => 0.13 * Math.sin(TAU * (900 + i * 70) * u) * Math.exp(-u * 110) + 0.05 * (rnd() * 2 - 1) * Math.exp(-u * 120));
  // engine off: shudder + clunk of the relay
  burst(B.engOff, 0.08, (u) => 0.1 * Math.sin(TAU * 140 * u) * Math.exp(-u * 60));
  // hazard flasher relay: tick-tock, 90 flashes a minute
  for (let t = 39.4, k = 0; t < B.lock + 0.2; t += 0.333, k++) {
    const f = k % 2 ? 2400 : 3200, amp = 0.15 * (1 + 0.5 * outAmb(t));
    burst(t, 0.03, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 260) + 0.6 * (rnd() * 2 - 1) * Math.exp(-u * 340))); burst(t, 0.07, (u) => amp * 0.8 * Math.sin(TAU * 520 * u) * Math.exp(-u * 70));
  }
  // door open: handle click, latch clack, hinge creak
  const click = (t0, amp) => { burst(t0, 0.02, (u) => amp * (rnd() * 2 - 1) * Math.exp(-u * 260)); burst(t0 + 0.012, 0.09, (u) => amp * 0.9 * Math.sin(TAU * 310 * u) * Math.exp(-u * 55)); };
  const creak = (t0, d, amp, f0) => burst(t0, d, (u) => { const f = f0 + 70 * Math.sin(u * 9) + 40 * Math.sin(u * 31) + 120 * u / d; const p = TAU * f * u; return amp * (Math.sign(Math.sin(p)) * 0.4 + 0.6 * Math.sin(p * 1.5)) * Math.sin(Math.PI * u / d) * (0.6 + 0.4 * Math.sin(u * 40)); });
  click(B.door - 0.05, 0.26); creak(B.door + 0.05, 0.7, 0.05, 620);
  burst(B.door + 0.75, 0.15, (u) => 0.16 * Math.sin(TAU * 70 * u) * Math.exp(-u * 30));
  // gravel footsteps from the real gait
  for (const st of stepTimes(S)) { let lp = 0; burst(st, 0.22, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.28; const env = Math.exp(-u * 24) + 0.5 * Math.exp(-Math.pow((u - 0.05) / 0.012, 2)) * (rnd() < 0.5 ? 1 : 0); return 0.2 * env * (lp * 1.6 + 0.3 * n); }); }
  burst(B.rise + 0.55, 0.2, (u) => 0.18 * (rnd() * 2 - 1) * Math.exp(-u * 18));      // foot meets gravel as he stands
  // rear door
  click(B.rearOpen + 0.05, 0.2); creak(B.rearOpen + 0.12, 0.6, 0.045, 700);
  burst(B.rearShut + 0.3, 0.2, (u) => 0.22 * Math.sin(TAU * 80 * u) * Math.exp(-u * 26) + 0.12 * (rnd() * 2 - 1) * Math.exp(-u * 60));
  // driver's door closes by itself
  burst(B.close + 0.22, 0.6, (u) => 0.5 * Math.sin(TAU * (78 - 20 * u) * u) * Math.exp(-u * 11) + 0.3 * (rnd() * 2 - 1) * Math.exp(-u * 70) + 0.07 * Math.sin(TAU * 1600 * u) * Math.exp(-u * 30));
  creak(B.close - 0.1, 0.3, 0.035, 540);
  // central locking: two actuator thunks, relay chirp
  for (const d of [0, 0.11]) { burst(B.lock + d, 0.12, (u) => 0.4 * Math.sin(TAU * (120 - 30 * u) * u) * Math.exp(-u * 40) + 0.22 * Math.sin(TAU * 1900 * u) * Math.exp(-u * 160) + 0.2 * (rnd() * 2 - 1) * Math.exp(-u * 130)); }
  burst(B.lock + 0.02, 0.09, (u) => 0.12 * Math.sin(TAU * 2600 * u) * Math.min(1, u * 300) * Math.exp(-u * 30));
  // rising dread under the twin reveal
  for (let i = Math.floor((B.twin - 0.2) * SR); i < Math.floor(B.end * SR); i++) { const t = i / SR, u = clamp((t - B.twin + 0.2) / (B.end - B.twin), 0, 1); a[i] += 0.09 * u * (Math.sin(TAU * 55 * t) + Math.sin(TAU * 58.3 * t)) + 0.02 * Math.max(0, u - 0.3) * Math.sin(TAU * (680 + 520 * u) * t) * (0.6 + 0.4 * Math.sin(TAU * 5.5 * t)); }
  // mirror hook: low tone + quick sting at the cut
  for (let i = 0; i < Math.floor(B.mir1 * SR); i++) { const t = i / SR; a[i] += 0.05 * Math.sin(TAU * 49 * t) * (0.4 + 0.6 * t / B.mir1) + 0.012 * Math.sin(TAU * (900 + 140 * Math.sin(t * 3)) * t) * ramp(t, 1.2, 2.8); }
  boom(B.mir1 - 0.02, 0.16, 50);
  // the end: everything stops, silence, one low sting
  const iCut = Math.floor((B.end - 0.12) * SR); for (let i = iCut; i < N; i++) a[i] = 0;
  burst(B.end + 0.18, 0.6, (u) => { const env = Math.exp(-u * 6) * Math.min(1, u * 300); let s = 0; for (const [f, g] of [[55, 1], [58, 0.9], [233, 0.5], [349, 0.35]]) s += g * Math.sin(TAU * f * u); return 0.32 * env * s + 0.12 * (rnd() * 2 - 1) * Math.exp(-u * 12); });
  // gentle ducking under the narration so the bed leaves room for a voice
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.35); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / Math.max(1e-9, pk); for (let i = 0; i < N; i++) a[i] *= g;
  const R = new Float32Array(N);
  for (let i = 0; i < N; i++) R[i] = a[i];
  return { data: { L: a, R, N }, SR };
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

module.exports = { synth, writeWav, SR };
