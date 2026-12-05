// ═══ THE CHIP-CHAN LIVESTREAM — audio synthesis ═══
'use strict';
const fs = require('fs');
const TAU = Math.PI * 2;
const SR = 44100;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function kfVal(kf, t, def) {
  if (!kf || !kf.length) return def;
  let v = def;
  for (let i = 0; i < kf.length; i++) { if (t >= kf[i][0]) v = kf[i][1]; else break; }
  return v;
}

// step-envelope sampled at 100 Hz
function envArray(kf, N, def) {
  const out = new Float32Array(N);
  let v = def;
  let ki = 0;
  for (let i = 0; i < N; i++) {
    const t = i / 100;
    while (ki < kf.length && t >= kf[ki][0]) { v = kf[ki][1]; ki++; }
    out[i] = v;
  }
  return out;
}

function mulb2(tt) {
  const x = Math.sin(tt * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function synth(S) {
  const dur = S.duration;
  const N = Math.ceil(dur * SR);
  const mixL = new Float32Array(N), mixR = new Float32Array(N);
  const rnd = mulberry32(1234);
  const noise = () => rnd() * 2 - 1;

  const add = (t0, len, fn, gain = 1, pan = 0) => {
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    for (let i = i0; i < i1; i++) {
      const tt = (i - t0 * SR) / SR;
      const p = tt / len;
      const v = fn(tt, p) * gain;
      if (v) {
        mixL[i] += v * (1 - Math.max(0, pan));
        mixR[i] += v * (1 + Math.min(0, pan));
      }
    }
  };

  // ── beds ──
  const beds = {};
  const bed = (name, len, fn) => {
    const b = new Float32Array(Math.ceil(len * SR));
    let st = 0;
    for (let i = 0; i < b.length; i++) {
      const tt = i / SR;
      const r = fn(tt, () => { const n = noise(); const o = st + 0.02 * (n - st); st = o; return o; });
      b[i] = r;
    }
    beds[name] = b;
  };

  bed('fan', dur, (tt, lp) => {
    const wobble = 1 + 0.08 * Math.sin(TAU * 0.6 * tt) + 0.05 * Math.sin(TAU * 1.7 * tt);
    return (Math.sin(TAU * 118 * tt) * 0.1 + Math.sin(TAU * 236 * tt) * 0.04) * wobble + lp() * 0.11;
  });
  bed('stream', dur, (tt, lp) => {
    const hiss = lp() * 0.34 + noise() * 0.02;
    const per = 2.2;
    const ph = (tt % per) / per;
    const br = Math.max(0, Math.sin(TAU * ph)) ** 2 * 0.3;
    return hiss * (0.7 + 0.3 * Math.sin(TAU * 0.23 * tt)) + lp() * br * 0.5 + Math.sin(TAU * 60 * tt) * 0.008;
  });
  bed('typing', dur, (tt, lp) => {
    const cyc = tt % 0.14;
    const click = cyc < 0.006 ? Math.exp(-cyc * 900) * (0.4 + 0.6 * noise()) : 0;
    return click * 0.5 + lp() * 0.03 + Math.sin(TAU * 96 * tt) * 0.008;
  });
  bed('city', dur, (tt, lp) => {
    const trainEvery = 37;
    const tp = tt % trainEvery;
    const pass = tp < 9 ? Math.sin(Math.PI * tp / 9) ** 2 : 0;
    const roar = lp() * pass * 1.4 + Math.sin(TAU * 44 * tt) * pass * 0.05;
    const horn = pass > 0.25 && pass < 0.5 ? Math.sin(TAU * 311 * tt) * 0.018 * Math.sin(Math.PI * (pass - 0.25) / 0.25) : 0;
    return roar * 0.32 + horn + lp() * 0.02;
  });
  bed('buzz', dur, (tt, lp) => {
    const am = 0.55 + 0.45 * Math.abs(Math.sin(TAU * 1.7 * tt));
    const crackle = noise() * (mulb2(tt) > 0.985 ? 0.5 : 0.06);
    return (Math.sin(TAU * 100 * tt) * 0.05 + Math.sin(TAU * 200 * tt) * 0.025 + crackle * 0.1) * am + lp() * 0.02;
  });
  bed('pad', dur, (tt, lp) => {
    const chord = Math.sin(TAU * 220 * tt) * 0.3 + Math.sin(TAU * 261.6 * tt) * 0.2 + Math.sin(TAU * 329.6 * tt) * 0.13;
    return chord * 0.055 * (0.75 + 0.25 * Math.sin(TAU * 0.05 * tt)) + lp() * 0.02;
  });
    const bedEnv = {};
  if (S.audio) {
    for (const key of Object.keys(S.audio)) {
      if (!beds[key]) continue;
      const e = envArray(S.audio[key], Math.ceil(dur * 100), 0);
      const b = beds[key];
      const step = SR / 100;
      for (let i = 0; i < N; i++) {
        const g = e[Math.min(e.length - 1, Math.floor(i / step))];
        const v = b[i] * g;
        mixL[i] += v; mixR[i] += v;
      }
    }
  }

  // ── cue kinds ──
  const kinds = {
    chatPing: (ct) => {
      add(ct, 0.09, (tt, p) => Math.sin(TAU * 1568 * tt) * Math.exp(-p * 16) * 0.5 + Math.sin(TAU * 2349 * tt) * Math.exp(-p * 22) * 0.2, 0.11, 0.12);
    },
    flutter: (ct) => {
      add(ct, 0.9, (tt, p) => {
        const swell = Math.sin(Math.PI * Math.min(1, p * 1.2)) ** 2;
        return (Math.sin(TAU * 233 * tt) * 0.4 + Math.sin(TAU * 246.9 * tt) * 0.4 + noise() * 0.05) * swell;
      }, 0.3);
    },
    whisper: (ct) => {
      add(ct, 1.6, (tt, p) => {
        const syl = p < 0.25 ? Math.sin(Math.PI * p / 0.25) : p < 0.35 ? 0.1 : p < 0.62 ? Math.sin(Math.PI * (p - 0.35) / 0.27) : Math.max(0, 1 - (p - 0.62) / 0.38);
        const f = 148 + 9 * Math.sin(TAU * 2.2 * tt);
        return (Math.sin(TAU * f * tt) * 0.7 + noise() * 0.16) * syl * 0.5;
      }, 0.3, 0.04);
    },
    train: (ct) => {
      let tst = 0;
      add(ct, 9, (tt, p) => {
        const pass = Math.sin(Math.PI * p) ** 2;
        const n = noise(); tst += 0.03 * (n - tst);
        const clack = (tt % 0.42) < 0.03 ? Math.exp(-(tt % 0.42) * 60) * 0.3 : 0;
        return (tst * pass * 1.1 + Math.sin(TAU * 52 * tt) * pass * 0.16 + clack * pass) * 0.3;
      }, 0.4, -0.2);
    },
    stamp: (ct) => {
      add(ct, 0.25, (tt, p) => (Math.exp(-p * 16) * Math.sin(TAU * 130 * tt) + Math.exp(-p * 26) * noise() * 0.5) * Math.min(1, p * 50), 0.4);
      add(ct + 0.05, 0.2, (tt, p) => noise() * Math.sin(Math.PI * p) * 0.2, 0.25);
    },
    gearClank: (ct) => {
      add(ct, 0.3, (tt, p) => (Math.sin(TAU * 620 * tt) * 0.4 + Math.exp(-p * 12) * noise() * 0.5) * Math.exp(-p * 8), 0.4);
      add(ct + 0.16, 0.35, (tt, p) => (Math.sin(TAU * 430 * tt) * 0.5 + Math.exp(-p * 10) * noise() * 0.4) * Math.exp(-p * 7), 0.45, -0.1);
    },
    step: (ct) => {
      add(ct, 0.5, (tt, p) => (Math.exp(-p * 15) * Math.sin(TAU * 78 * tt) + Math.exp(-p * 30) * noise() * 0.3) * Math.min(1, p * 40), 0.3);
      add(ct + 0.19, 0.3, (tt, p) => (Math.exp(-p * 15) * Math.sin(TAU * 78 * tt)) * Math.min(1, p * 40) * 0.4, 0.12);
    },
    doorCreak: (ct) => {
      add(ct, 1.3, (tt, p) => Math.sin(TAU * (560 + 240 * Math.sin(TAU * 0.9 * tt)) * tt) * 0.14 * Math.sin(Math.PI * Math.min(1, p * 1.1)) + noise() * 0.02, 0.3);
    },
    recBeep: (ct) => {
      add(ct, 0.16, (tt, p) => Math.sin(TAU * 1320 * tt) * Math.exp(-p * 8) * 0.5, 0.22);
    },
    slam: (ct) => {
      add(ct, 0.6, (tt, p) => (Math.exp(-p * 9) * Math.sin(TAU * 54 * tt) * 0.9 + Math.exp(-p * 13) * noise() * 0.55) * Math.min(1, p * 70), 0.8);
      add(ct + 0.02, 1.1, (tt, p) => Math.sin(TAU * (720 - 90 * p) * tt) * Math.exp(-p * 5) * 0.16, 0.4, 0.1);
    },
    doorBang: (ct) => {
      add(ct, 0.4, (tt, p) => (Math.exp(-p * 12) * Math.sin(TAU * 62 * tt) * 0.8 + Math.exp(-p * 18) * noise() * 0.5) * Math.min(1, p * 60), 0.7);
    },
    speakerVoice: (ct) => {
      add(ct, 2.8, (tt, p) => {
        const syl = Math.abs(Math.sin(TAU * 2.05 * tt)) ** 1.9 * (0.5 + 0.5 * Math.max(0, Math.sin(TAU * 0.62 * tt)));
        const f = 178 + 6 * Math.sin(TAU * 1.4 * tt);
        const ring = Math.sin(TAU * 31 * tt) * 0.18;
        const v = Math.sin(TAU * f * tt) * 0.55 + Math.sin(TAU * f * 2.01 * tt) * 0.2;
        return (v * (1 + ring) + noise() * 0.05) * syl * 0.5;
      }, 0.34, 0.05);
    },
    lockHum: (ct) => {
      add(ct, 1.6, (tt, p) => {
        const rise = Math.min(1, p * 3);
        return (Math.sin(TAU * 88 * tt) * 0.3 + Math.sin(TAU * 176.5 * tt) * 0.14) * rise * Math.max(0, 1 - Math.max(0, p - 0.55) / 0.45);
      }, 0.3);
    },
    timelapseMark: (ct) => {
      add(ct, 1.4, (tt, p) => {
        const env = Math.min(1, p * 8) * Math.exp(-p * 2.6);
        return (Math.sin(TAU * 220 * tt) * 0.3 + Math.sin(TAU * 220.9 * tt) * 0.25 + Math.sin(TAU * 440.4 * tt) * 0.1) * env * 0.4;
      }, 0.2);
    },
    stinger: (ct) => {
      add(ct, 2.2, (tt, p) => {
        const env = Math.min(1, p * 20) * Math.exp(-p * 2.2);
        return (Math.sin(TAU * 55 * tt) * 0.6 + Math.sin(TAU * 55.8 * tt) * 0.5 + Math.sin(TAU * 110.5 * tt) * 0.25 + noise() * 0.08) * env;
      }, 0.6);
    },
  };

  for (const [ct, kind] of S.cues || []) {
    if (kinds[kind]) kinds[kind](ct);
  }

  // master: soft clip + fade in/out
  const out = new Float32Array(N * 2);
  const fade = Math.min(2, dur * 0.01);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    let g = 1;
    if (t < fade) g = t / fade;
    if (t > dur - 1.2) g = Math.max(0, (dur - t) / 1.2);
    out[i * 2] = Math.tanh(mixL[i] * 1.25) * 0.92 * g;
    out[i * 2 + 1] = Math.tanh(mixR[i] * 1.25) * 0.92 * g;
  }
  return { data: out, SR, N };
}

function writeWav(path, { data, SR: sr }) {
  const n = data.length / 2;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n * 2; i++) {
    buf.writeInt16LE(clamp(data[i], -1, 1) * 32767, 44 + i * 2);
  }
  fs.writeFileSync(path, buf);
}

module.exports = { synth, writeWav, SR };
