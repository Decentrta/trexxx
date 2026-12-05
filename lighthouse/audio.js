// ═══ THE LONELIEST LIGHTHOUSE — audio synthesis ═══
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

  bed('room', dur, (tt, lp) =>
    Math.sin(TAU * 55 * tt) * 0.016 +
    Math.sin(TAU * 110 * tt) * 0.006 +
    lp() * 0.02 +
    (tt % 1 < 0.012 ? Math.exp(-(tt % 1) * 380) * Math.sin(TAU * 2100 * (tt % 1)) * 0.05 : 0)
  );
  bed('dread', dur, (tt, lp) => {
    const slow = 0.7 + 0.3 * Math.sin(TAU * 0.05 * tt);
    return (Math.sin(TAU * 46 * tt) * 0.5 + Math.sin(TAU * 46.6 * tt) * 0.5 + Math.sin(TAU * 92.4 * tt) * 0.18) * 0.16 * slow + lp() * 0.012;
  });
  bed('heart', dur, (tt) => {
    const per = 0.85;
    const f = tt % per;
    const th1 = f < 0.16 ? Math.exp(-f * 26) * Math.sin(TAU * 54 * f) : 0;
    const f2 = f - 0.22;
    const th2 = f2 > 0 && f2 < 0.14 ? Math.exp(-f2 * 30) * Math.sin(TAU * 48 * f2) * 0.7 : 0;
    return (th1 + th2) * 0.5;
  });
  bed('diner', dur, (tt, lp) => {
    let murmur = 0;
    for (let k = 0; k < 6; k++) {
      const f = 170 + k * 61;
      murmur += Math.sin(TAU * f * tt + Math.sin(TAU * 0.11 * (k + 2) * tt) * 5) * (0.06 - k * 0.007);
    }
    return murmur * (0.7 + 0.3 * Math.sin(TAU * 0.07 * tt)) + lp() * 0.05;
  });
  bed('wind', dur, (tt, lp) => lp() * (0.16 + 0.12 * Math.sin(TAU * 0.09 * tt)) + Math.sin(TAU * 38 * tt) * 0.012);
  bed('breath', dur, (tt, lp) => {
    const per = 3.4;
    const ph = (tt % per) / per;
    const a = Math.max(0, Math.sin(TAU * ph));
    return lp() * a * a * 0.5;
  });
  bed('waves', dur, (tt, lp) => {
    const per = 2.9;
    const ph = (tt % per) / per;
    const swell = Math.max(0, Math.sin(TAU * ph)) ** 3;
    const crash = lp() * swell * swell * 2.4 + noise() * swell * 0.22;
    return crash * 0.5 + lp() * 0.035 + Math.sin(TAU * 52 * tt) * 0.012;
  });
  bed('rain', dur, (tt, lp) => {
    const hp = noise() - (noise() + noise()) * 0.5;
    const tick = (tt % 0.093) < 0.004 ? Math.exp(-(tt % 0.093) * 800) * 0.4 : 0;
    return (hp * 0.16 + tick) * (0.75 + 0.25 * Math.sin(TAU * 0.13 * tt));
  });
  bed('hum', dur, (tt, lp) => {
    const slow = 0.8 + 0.2 * Math.sin(TAU * 0.043 * tt);
    return (Math.sin(TAU * 38 * tt) * 0.5 + Math.sin(TAU * 57.2 * tt) * 0.35 + Math.sin(TAU * 76.4 * tt) * 0.14) * 0.17 * slow + lp() * 0.01;
  });
  bed('calm', dur, (tt, lp) => {
    const chord = Math.sin(TAU * 220 * tt) * 0.35 + Math.sin(TAU * 277 * tt) * 0.22 + Math.sin(TAU * 330 * tt) * 0.16;
    return chord * 0.05 * (0.8 + 0.2 * Math.sin(TAU * 0.06 * tt)) + lp() * 0.015;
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
    scrape: (ct) => {
      add(ct, 0.6, (tt, p) => {
        const sw = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 2;
        const grate = Math.abs(Math.sin(TAU * 3.4 * tt));
        return (noise() * 0.7 * grate + Math.sin(TAU * 1650 * tt) * 0.1 * grate + Math.sin(TAU * 210 * tt) * 0.16) * sw;
      }, 0.5, -0.25);
    },
    switchClick: (ct) => {
      add(ct, 0.09, (tt, p) => Math.exp(-p * 26) * (noise() * 0.5 + Math.sin(TAU * 2600 * tt) * 0.4), 0.32);
    },
    whoosh: (ct) => {
      add(ct, 0.5, (tt, p) => Math.sin(Math.PI * p) ** 2 * noise() * 0.5, 0.3);
    },
    wetVoice: (ct) => {
      add(ct, 1.4, (tt, p) => {
        const syl = p < 0.38 ? Math.sin(Math.PI * p / 0.38) : p < 0.5 ? 0 : p < 0.85 ? Math.sin(Math.PI * (p - 0.5) / 0.35) : Math.max(0, 1 - (p - 0.85) / 0.15);
        const f = 82 + 26 * Math.sin(TAU * 2.3 * tt);
        const gurgle = Math.sin(TAU * (240 + 340 * Math.abs(Math.sin(TAU * 6.5 * tt))) * tt);
        return (Math.sin(TAU * f * tt) * 0.8 + gurgle * 0.22 + noise() * 0.1) * syl;
      }, 0.75, -0.1);
    },
    lampCrash: (ct) => {
      add(ct, 0.5, (tt, p) => (Math.exp(-p * 9) * noise() * 0.8 + Math.exp(-p * 5) * Math.sin(TAU * 130 * tt) * 0.5) * Math.min(1, p * 30), 0.55);
      add(ct + 0.08, 0.25, (tt, p) => Math.exp(-p * 16) * Math.sin(TAU * 900 * tt) * 0.3, 0.4);
    },
    memoBeep: (ct) => {
      add(ct, 0.13, (tt, p) => Math.sin(TAU * 1180 * tt) * Math.exp(-p * 9), 0.3, 0.1);
    },
    heroYell: (ct) => {
      add(ct, 1.0, (tt, p) => {
        const env = Math.min(1, p * 8) * Math.max(0, 1 - Math.max(0, p - 0.55) / 0.45);
        const f = 150 + 70 * Math.sin(Math.PI * p);
        return (Math.sin(TAU * f * tt) + Math.sin(TAU * f * 2.02 * tt) * 0.45 + noise() * 0.22) * env;
      }, 0.5);
    },
    phonePlayback: (ct) => {
      add(ct, 2.9, (tt, p) => {
        const br = p < 0.45 ? Math.max(0, Math.sin(TAU * 2.2 * tt)) * 0.5 : 0;
        const laugh = p >= 0.5 ? Math.max(0, Math.sin(TAU * 6.8 * tt)) * Math.max(0, Math.sin(TAU * 1.7 * tt)) : 0;
        const body = Math.sin(TAU * 108 * tt) * 0.3;
        const wet = Math.abs(Math.sin(TAU * 5.2 * tt)) * 0.25;
        return (noise() * (br + laugh) * 0.6 + body * (br + laugh) + noise() * wet * 0.2 + Math.sin(TAU * 55 * tt) * 0.06) * 0.9;
      }, 0.5, 0);
    },
    phoneThud: (ct) => {
      add(ct, 0.3, (tt, p) => (Math.exp(-p * 14) * Math.sin(TAU * 95 * tt) + Math.exp(-p * 20) * noise() * 0.5) * Math.min(1, p * 40), 0.45);
    },
    keysJangle: (ct) => {
      const hits = [];
      for (let i = 0; i < 7; i++) hits.push({ o: i * 0.085 + rnd() * 0.03, f: 2100 + rnd() * 1800 });
      for (const h of hits) add(ct + h.o, 0.14, (tt, p) => Math.sin(TAU * h.f * tt) * Math.exp(-p * 12) + noise() * Math.exp(-p * 20) * 0.2, 0.2);
    },
    bagZip: (ct) => {
      add(ct, 0.7, (tt) => {
        const zz = Math.abs(Math.sin(TAU * 26 * tt));
        return noise() * 0.5 * zz * Math.min(1, tt * 6) * Math.max(0, 1 - tt / 0.7 + 0.2);
      }, 0.28);
    },
    runSteps: (ct) => {
      for (let i = 0; i < 3; i++) {
        add(ct + i * 0.21, 0.13, (tt, p) => (Math.exp(-p * 17) * Math.sin(TAU * 88 * tt) + Math.exp(-p * 26) * noise() * 0.4) * Math.min(1, p * 30), 0.32, i % 2 ? 0.1 : -0.1);
      }
    },
    doorBell: (ct) => {
      add(ct, 0.3, (tt, p) => Math.sin(TAU * 880 * tt) * Math.exp(-p * 5), 0.16);
      add(ct + 0.34, 0.42, (tt, p) => Math.sin(TAU * 659 * tt) * Math.exp(-p * 3.4), 0.16);
    },
    cupClatter: (ct) => {
      add(ct, 0.2, (tt, p) => (Math.sin(TAU * 1450 * tt) * 0.5 + Math.sin(TAU * 2210 * tt) * 0.3) * Math.exp(-p * 13) + noise() * Math.exp(-p * 22) * 0.3, 0.2);
      add(ct + 0.24, 0.16, (tt, p) => Math.sin(TAU * 1200 * tt) * Math.exp(-p * 15), 0.13);
    },
    waitressVoice: (ct) => {
      add(ct, 1.7, (tt, p) => {
        const syl = p < 0.3 ? Math.sin(Math.PI * p / 0.3) : p < 0.42 ? 0.12 : p < 0.78 ? Math.sin(Math.PI * (p - 0.42) / 0.36) : Math.max(0, 1 - (p - 0.78) / 0.22);
        const f = 216 + 14 * Math.sin(TAU * 3.1 * tt);
        return (Math.sin(TAU * f * tt) + Math.sin(TAU * f * 2 * tt) * 0.3 + noise() * 0.05) * syl * 0.6;
      }, 0.24, 0.05);
    },
    whisper: (ct) => {
      add(ct, 1.6, (tt, p) => {
        const syl = p < 0.25 ? Math.sin(Math.PI * p / 0.25) : p < 0.35 ? 0.1 : p < 0.62 ? Math.sin(Math.PI * (p - 0.35) / 0.27) : Math.max(0, 1 - (p - 0.62) / 0.38);
        const f = 148 + 9 * Math.sin(TAU * 2.2 * tt);
        return (Math.sin(TAU * f * tt) * 0.7 + noise() * 0.16) * syl * 0.5;
      }, 0.3, 0.04);
    },
    receiverSlam: (ct) => {
      add(ct, 0.35, (tt, p) => (Math.exp(-p * 11) * Math.sin(TAU * (260 - 170 * p) * tt) + Math.exp(-p * 9) * noise() * 0.7) * Math.min(1, p * 50), 0.6);
      add(ct, 0.2, (tt, p) => Math.exp(-p * 18) * Math.sin(TAU * 60 * tt) * 0.5, 0.5);
    },
    lightsDie: (ct) => {
      add(ct, 0.9, (tt, p) => {
        const buzz = Math.sin(TAU * 120 * tt) * 0.4 * Math.max(0, 1 - p * 3);
        const fall = Math.sin(TAU * (800 - 700 * p) * tt) * Math.exp(-p * 4) * 0.3;
        const crack = noise() * Math.exp(-p * 5) * 0.25;
        return buzz + fall + crack;
      }, 0.34);
    },
    drainScrape: (ct) => {
      const one = (dt, g) => add(ct + dt, 0.55, (tt, p) => {
        const sw = Math.sin(Math.PI * Math.min(1, p * 1.2)) ** 2;
        const grate = Math.abs(Math.sin(TAU * 2.6 * tt));
        return (noise() * 0.6 * grate + Math.sin(TAU * 340 * tt) * 0.3) * sw;
      }, g, -0.15);
      one(0, 0.5); one(0.28, 0.3); one(0.56, 0.18);
    },
    doorCreak: (ct) => {
      add(ct, 1.3, (tt, p) => Math.sin(TAU * (560 + 240 * Math.sin(TAU * 0.9 * tt)) * tt) * 0.14 * Math.sin(Math.PI * Math.min(1, p * 1.1)) + noise() * 0.02, 0.3);
    },
    stinger: (ct) => {
      add(ct, 2.2, (tt, p) => {
        const env = Math.min(1, p * 20) * Math.exp(-p * 2.2);
        return (Math.sin(TAU * 55 * tt) * 0.6 + Math.sin(TAU * 55.8 * tt) * 0.5 + Math.sin(TAU * 110.5 * tt) * 0.25 + noise() * 0.08) * env;
      }, 0.6);
    },
    staticBurst: (ct) => {
      add(ct, 1.1, (tt, p) => {
        const crack = Math.abs(Math.sin(TAU * 41 * tt)) > 0.86 ? 1 : 0.3;
        return (noise() * 0.55 * crack + Math.sin(TAU * 2900 * tt) * 0.06) * Math.min(1, p * 14) * Math.max(0, 1 - Math.max(0, p - 0.55) / 0.45);
      }, 0.42);
    },
    radioWarm: (ct) => {
      add(ct, 3.0, (tt, p) => {
        const syl = Math.abs(Math.sin(TAU * 2.55 * tt)) ** 1.6 * (0.55 + 0.45 * Math.max(0, Math.sin(TAU * 0.7 * tt)));
        const f = 112 + 9 * Math.sin(TAU * 1.9 * tt);
        const v = Math.sin(TAU * f * tt) * 0.72 + Math.sin(TAU * f * 2 * tt) * 0.28 + noise() * 0.05;
        const air = noise() * 0.10;
        return (v * syl + air) * 0.72;
      }, 0.24, 0.06);
    },
    radioHollow: (ct) => {
      add(ct, 3.0, (tt, p) => {
        const syl = Math.abs(Math.sin(TAU * 1.75 * tt)) ** 1.8 * (0.5 + 0.5 * Math.max(0, Math.sin(TAU * 0.55 * tt)));
        const f = 96 + 5 * Math.sin(TAU * 1.3 * tt);
        const v = Math.sin(TAU * f * tt) * 0.6 + Math.sin(TAU * f * 2.02 * tt) * 0.2;
        const hollow = Math.sin(TAU * f * 0.5 * tt) * 0.24;
        const air = noise() * 0.14;
        return (v * syl + hollow * syl + air) * 0.7;
      }, 0.22, 0.04);
    },
    radioWhisper: (ct) => {
      add(ct, 2.2, (tt, p) => {
        const syl = Math.abs(Math.sin(TAU * 2.1 * tt)) ** 2 * 0.8;
        const f = 84 + 6 * Math.sin(TAU * 1.5 * tt);
        return (Math.sin(TAU * f * tt) * 0.4 + noise() * 0.30) * syl * 0.6;
      }, 0.26, 0.02);
    },
    radioChorus: (ct) => {
      const vs = [[96, 0.3], [104, -0.25], [88, 0.1], [112, -0.05], [80, 0.2]];
      for (const [f, pan] of vs) {
        add(ct, 3.2, (tt, p) => {
          const syl = Math.abs(Math.sin(TAU * (2.3 + f * 0.004) * tt)) ** 1.7;
          return (Math.sin(TAU * f * tt) * 0.5 + noise() * 0.12) * syl * 0.34;
        }, 0.26, pan);
      }
    },
    newVoice: (ct) => {
      add(ct, 2.6, (tt, p) => {
        const syl = Math.abs(Math.sin(TAU * 3.1 * tt)) ** 1.4 * (0.4 + 0.6 * Math.max(0, Math.sin(TAU * 1.1 * tt)));
        const f = 196 + 22 * Math.sin(TAU * 4.1 * tt);
        return (Math.sin(TAU * f * tt) * 0.6 + Math.sin(TAU * f * 2.4 * tt) * 0.2 + noise() * 0.07) * syl * 0.55;
      }, 0.2, -0.1);
    },
    speak: (ct) => {
      add(ct, 1.8, (tt, p) => {
        const syl = Math.abs(Math.sin(TAU * 2.8 * tt)) ** 1.7;
        const f = 138 + 12 * Math.sin(TAU * 2.4 * tt);
        return (Math.sin(TAU * f * tt) * 0.6 + Math.sin(TAU * f * 2 * tt) * 0.22 + noise() * 0.08) * syl * 0.5;
      }, 0.3);
    },
    shanty: (ct) => {
      const notes = [196, 196, 233, 196, 165, 147, 165, 196];
      const per = 1.35;
      for (let i = 0; i < 16; i++) {
        const f = notes[i % notes.length];
        add(ct + i * per, per * 0.92, (tt, p) => {
          const env = Math.sin(Math.PI * Math.min(1, p * 1.12)) ** 0.8;
          const vib = 1 + 0.006 * Math.sin(TAU * 5.2 * tt);
          return (Math.sin(TAU * f * vib * tt) * 0.5 + Math.sin(TAU * f * 2 * tt) * 0.12) * env * 0.16;
        }, 0.1, (i % 2) * 0.16 - 0.08);
      }
    },
    leverClank: (ct) => {
      add(ct, 0.5, (tt, p) => (Math.exp(-p * 10) * Math.sin(TAU * 72 * tt) * 0.7 + Math.exp(-p * 14) * noise() * 0.6) * Math.min(1, p * 45), 0.65);
      add(ct + 0.06, 0.4, (tt, p) => Math.sin(TAU * (420 - 200 * p) * tt) * Math.exp(-p * 9) * 0.3, 0.5, 0.2);
      add(ct + 0.03, 0.3, (tt, p) => Math.sin(TAU * 310 * tt) * Math.exp(-p * 11) * 0.25, 0.45, -0.2);
    },
    beamHum: (ct) => {
      add(ct, 3.2, (tt, p) => {
        const rise = Math.min(1, p * 4);
        return (Math.sin(TAU * 50 * tt) * 0.4 + Math.sin(TAU * 100.7 * tt) * 0.2 + Math.sin(TAU * 151 * tt) * 0.1) * rise * Math.max(0, 1 - Math.max(0, p - 0.5) / 0.5) * 0.6;
      }, 0.4);
    },
    doorBang: (ct) => {
      add(ct, 0.4, (tt, p) => (Math.exp(-p * 12) * Math.sin(TAU * 62 * tt) * 0.8 + Math.exp(-p * 18) * noise() * 0.5) * Math.min(1, p * 60), 0.7);
    },
    glassScratch: (ct) => {
      add(ct, 1.1, (tt, p) => {
        const squeal = Math.sin(TAU * (1750 + 420 * Math.sin(TAU * 7.3 * tt)) * tt);
        return (squeal * 0.2 + noise() * 0.16) * Math.sin(Math.PI * Math.min(1, p * 1.2));
      }, 0.3, 0.12);
    },
    woodSplinter: (ct) => {
      add(ct, 0.6, (tt, p) => {
        const crack = Math.exp(-p * 22) * noise() * 0.9;
        const groan = Math.sin(TAU * (140 - 60 * p) * tt) * Math.exp(-p * 6) * 0.4;
        return crack + groan;
      }, 0.6);
      add(ct + 0.12, 0.3, (tt, p) => Math.exp(-p * 16) * noise() * 0.5, 0.45, 0.15);
    },
    pageTurn: (ct) => {
      add(ct, 0.28, (tt, p) => {
        const flick = noise() * Math.sin(Math.PI * p) ** 2 * 0.5;
        return flick + Math.sin(TAU * 2600 * tt) * Math.exp(-p * 10) * 0.1;
      }, 0.24);
    },
    sip: (ct) => {
      add(ct, 0.5, (tt, p) => {
        const slur = Math.max(0, Math.sin(Math.PI * p * 1.4));
        return slur * noise() * 0.34 + Math.sin(TAU * 320 * tt) * 0.04 * Math.max(0, 1 - p * 2);
      }, 0.2);
    },
    gull: (ct) => {
      const cry = (dt, f0, g) => add(ct + dt, 0.55, (tt, p) => {
        const f = f0 - 180 * p;
        const env = Math.sin(Math.PI * Math.min(1, p * 1.3));
        return (Math.sin(TAU * f * tt) * 0.4 + Math.sin(TAU * f * 2.02 * tt) * 0.15) * env * g;
      }, 0.12, 0.3);
      cry(0, 1350, 0.5); cry(0.9, 1180, 0.35); cry(1.6, 1420, 0.28);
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
