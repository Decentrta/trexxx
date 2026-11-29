// ═══════════════════════════════════════════════════════════════════════════
// U-85: THE PASSENGER — procedural audio (FILMKIT API unchanged)
//   synth(S) → {data:{L,R,N}, SR} · writeWav(path,{data,SR}) · SR
//   Beds: eng (diesel), water (deep pressure), radio, drone, heart, wind.
//   Cues: sonar ping, hull knocks, klaxon, depth-charge rumbles, creaks,
//   groans, valve hiss, bubbles, splash, clang, page, glint, whisper.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = typeof require === 'function' && require('fs');
const TAU = Math.PI * 2;
const SR = 44100;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function envArray(kf, n, def) {
  const out = new Float32Array(n);
  let v = def, ki = 0;
  for (let i = 0; i < n; i++) {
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
  const rnd = mulberry32(4185);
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

  // ── beds ────────────────────────────────────────────────────────────────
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

  bed('eng', dur, (tt, lp) => {                     // diesel heartbeat of the boat
    const rev = 0.8 + 0.2 * Math.sin(TAU * 0.05 * tt);
    return (Math.sin(TAU * 46 * tt) * 0.30 + Math.sin(TAU * 92 * tt) * 0.12 + Math.sin(TAU * 23 * tt) * 0.2) * rev + lp() * 0.03;
  });
  bed('water', dur, (tt, lp) => {                   // deep water pressing on the hull
    const slow = 0.5 + 0.5 * Math.sin(TAU * 0.09 * tt) * Math.sin(TAU * 0.043 * tt + 1);
    return lp() * (0.10 + 0.22 * slow) + Math.sin(TAU * 38 * tt) * 0.025 * slow;
  });
  bed('radio', dur, (tt, lp) => {                   // shortwave static + morse ghost
    const s1 = lp() * 0.4, s2 = lp() * 0.25;
    const morse = Math.sin(TAU * 620 * tt) * (Math.sin(TAU * 2.7 * tt) > 0.6 ? 0.012 : 0);
    return (s1 - s2) * (0.5 + 0.5 * Math.sin(TAU * 0.23 * tt)) * 0.16 + morse;
  });
  bed('drone', dur, (tt, lp) => {                   // dread chord pad
    return (Math.sin(TAU * 196 * tt) * 0.3 + Math.sin(TAU * 233 * tt) * 0.2 + Math.sin(TAU * 293.7 * tt) * 0.13)
      * 0.075 * (0.75 + 0.25 * Math.sin(TAU * 0.045 * tt)) + lp() * 0.02;
  });
  bed('heart', dur, (tt) => {                       // slow double-thump, ~50 bpm
    const ph = (tt * 50 / 60) % 1;
    const th = (o, f) => Math.exp(-Math.max(0, (ph - o) % 1) * 16) * Math.sin(TAU * f * (ph - o));
    return (th(0, 52) * 1.0 + th(0.2, 45) * 0.5) * 0.18;
  });
  bed('wind', dur, (tt, lp) => {                    // night surface wind
    const slow = 0.5 + 0.5 * Math.sin(TAU * 0.13 * tt) * Math.sin(TAU * 0.07 * tt + 1);
    return lp() * (0.05 + 0.16 * slow) + Math.sin(TAU * 55 * tt) * 0.02 * slow;
  });

  if (S.audio && S.audio.beds) {
    for (const key of Object.keys(S.audio.beds)) {
      if (!beds[key]) continue;
      const e = envArray(S.audio.beds[key], Math.ceil(dur * 100), 0);
      const b = beds[key];
      const step = SR / 100;
      for (let i = 0; i < N; i++) {
        const g = e[Math.min(e.length - 1, Math.floor(i / step))];
        const v = b[i] * g;
        mixL[i] += v; mixR[i] += v;
      }
    }
  }

  // ── cue kinds ───────────────────────────────────────────────────────────
  const kinds = {
    ping: (ct) => {   // sonar ping — the modern world's heartbeat
      add(ct, 0.5, (tt, p) => {
        const env = Math.exp(-p * 5);
        return (Math.sin(TAU * 1180 * tt) * 0.6 + Math.sin(TAU * 2360 * tt) * 0.2) * env * 0.35;
      }, 0.5, 0);
    },
    knock: (ct) => {  // three-part hull knock — code from outside
      add(ct, 0.16, (tt, p) => {
        const env = Math.exp(-p * 12);
        return (Math.sin(TAU * (82 - 30 * p) * tt) * 0.9 + noise() * 0.25) * env * 0.45;
      }, 0.55, 0.06);
      add(ct + 0.03, 0.25, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.3 * (n - st); v += st; }
        return v * 0.12 * Math.exp(-p * 16);
      }, 0.4, 0.06);
    },
    klaxon: (ct) => {  // dive alarm — two rising/falling horns
      add(ct, 1.6, (tt, p) => {
        const f = 310 + 120 * Math.sin(p * Math.PI);
        const env = Math.min(1, p * 8) * Math.exp(-Math.max(0, p - 0.82) * 9);
        return (Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 2.02 * tt) * 0.2) * env * 0.12;
      }, 0.55, 0);
    },
    rumble: (ct) => {  // depth charge — pressure slam, no treble
      add(ct, 1.8, (tt, p) => {
        const env = Math.exp(-p * 3.4);
        const shudder = 1 + 0.4 * Math.sin(TAU * 9 * tt) * Math.exp(-p * 4);
        return (Math.sin(TAU * (34 - 12 * p) * tt) * 0.9 + noise() * 0.18) * env * shudder * 0.4;
      }, 0.7, 0);
      add(ct + 0.1, 1.2, (tt, p) => Math.sin(TAU * 60 * tt) * Math.exp(-p * 4) * 0.1, 0.4, 0);
    },
    creak: (ct) => {  // hull frame groaning under pressure
      add(ct, 1.1, (tt, p) => {
        const f = 160 + 140 * Math.sin(p * 7.3) * Math.sin(p * 2.1);
        const env = Math.sin(Math.PI * Math.min(1, p * 1.1));
        return Math.sin(TAU * f * tt) * env * 0.045;
      }, 0.5, -0.05);
    },
    groan: (ct) => {  // big metal slow bend
      add(ct, 2.0, (tt, p) => {
        const f = 70 - 22 * p;
        return (Math.sin(TAU * f * tt) + 0.4 * Math.sin(TAU * f * 2.7 * tt)) * Math.sin(Math.PI * p) * 0.07;
      }, 0.55, 0.04);
    },
    valve: (ct, c) => {  // compressed-air hiss through a failing valve
      const d = (c && c.d) || 1.6;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.55 * (n - st); v += st; }
        return v * (0.6 + 0.4 * Math.sin(TAU * 11 * tt)) * Math.min(1, p * 9) * Math.exp(-p * 3) * 0.1;
      }, (c && c.g) || 0.5, 0.05);
    },
    bubble: (ct, c) => {  // scuba bubbles breaking upward
      const n = 6;
      for (let k = 0; k < n; k++) {
        const dt = k * 0.11 + rnd() * 0.04;
        const f = 700 + k * 160 + rnd() * 300;
        add(ct + dt, 0.06, (tt, p) => Math.sin(TAU * f * tt) * Math.exp(-p * 30) * 0.3, (c && c.g) || 0.24, (rnd() - 0.5) * 0.3);
      }
    },
    splash: (ct, c) => {  // hull meeting the sea
      add(ct, 0.7, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.min(1, p * 14) * Math.exp(-p * 5) * 0.16;
      }, (c && c.g) || 0.4, 0);
    },
    clang: (ct) => {  // steel hatch slamming — long metallic tail
      add(ct, 0.1, (tt, p) => (Math.sin(TAU * 420 * tt) * 0.7 + noise() * 0.6) * Math.exp(-p * 34) * 0.55, 0.5, 0);
      add(ct + 0.09, 1.4, (tt, p) => {
        const env = Math.exp(-p * 4.5);
        return (Math.sin(TAU * 523 * tt) * 0.14 + Math.sin(TAU * 1247 * tt) * 0.08 + Math.sin(TAU * 1865 * tt) * 0.05) * env;
      }, 0.4, 0);
    },
    page: (ct) => {  // a log page turning — dry paper
      add(ct, 0.32, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.1)) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 13 * tt))) * 0.1;
      }, 0.3, -0.04);
    },
    glint: (ct) => {  // the mask catches the light — high shimmer
      add(ct, 0.8, (tt, p) => {
        const env = Math.min(1, p * 6) * Math.exp(-p * 3.2);
        return (Math.sin(TAU * 2637 * tt) * 0.1 + Math.sin(TAU * 3951 * tt) * 0.06) * env * Math.sin(TAU * 5.2 * tt);
      }, 0.35, 0.08);
    },
    radioBurst: (ct, c) => {  // garbled distress traffic under static
      const d = (c && c.d) || 2.5;
      add(ct, d, (tt, p) => {
        const voiceish = Math.sin(TAU * 210 * tt) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 4.3 * tt) * Math.sin(TAU * 1.7 * tt)));
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return (voiceish * 0.05 + v * 0.05) * Math.sin(Math.PI * Math.min(1, p * 1.05));
      }, 0.5, -0.06);
    },
    footstep: (ct, c) => {
      add(ct, 0.13, (tt, p) => {
        const env = Math.exp(-p * 18);
        return (Math.sin(TAU * (95 - 35 * p) * tt) * 0.5 + noise() * 0.28) * env * 0.4;
      }, (c && c.g) || 0.28, (c && c.pan) || 0);
    },
    steps: (ct, c) => {
      const rate = (c && c.rate) || 0.55, n = Math.max(1, Math.round(((c && c.d) || 1) / rate));
      for (let k = 0; k < n; k++) {
        kinds.footstep(ct + k * rate, { g: (c && c.g) || 0.26, pan: (k % 2 ? 1 : -1) * ((c && c.pan) || 0.1) });
      }
    },
    whisper: (ct) => {
      add(ct, 2.2, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 10; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        const lfo = 0.55 + 0.45 * Math.sin(TAU * 1.7 * tt) * Math.sin(TAU * 0.6 * tt + 2);
        const syll = 0.6 + 0.4 * Math.sin(TAU * 3.1 * tt);
        return v * lfo * syll * Math.min(1, p * 8) * Math.exp(-Math.max(0, p - 0.75) * 5) * 0.1;
      }, 0.13, -0.06);
    },
    breath: (ct) => {
      add(ct, 0.9, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.09;
      }, 0.4, 0.03);
    },
    drop: (ct) => {  // sub-bass drop under a reveal
      add(ct, 1.4, (tt, p) => Math.sin(TAU * (48 - 20 * p) * tt) * Math.exp(-p * 2.2) * 0.5, 0.6);
    },
    thud: (ct) => {
      add(ct, 0.32, (tt, p) => (Math.sin(TAU * (62 - 30 * p) * tt) * 0.9 + noise() * 0.25) * Math.exp(-p * 9), 0.5);
    },
    burst: (ct) => {
      add(ct, 0.5, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.min(1, p * 12) * Math.exp(-p * 6) * 0.16;
      }, 0.5, 0);
    },
    pop: (ct) => {
      add(ct, 0.06, (tt, p) => (noise() * 0.7 + Math.sin(TAU * 900 * tt) * 0.3) * Math.exp(-p * 30) * 0.5, 0.28, 0.1);
    },
  };

  if (S.audio && S.audio.cues) {
    for (const c of S.audio.cues) {
      if (kinds[c.kind]) kinds[c.kind](c.t, c);
      else console.warn('unknown cue kind:', c.kind, 'at t=' + c.t);
    }
  }

  // master: soft clip + fade out
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (dur - i / SR) / 1.5);
    mixL[i] = Math.tanh(mixL[i] * 1.55) * fade;
    mixR[i] = Math.tanh(mixR[i] * 1.55) * fade;
  }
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

module.exports = { synth, writeWav, SR };

if (typeof window !== 'undefined') {
  let actx = null, node = null;
  window.__U85audio = {
    get playing() { return !!node; },
    start(S) {
      this.stop();
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const out = synth(S);
      const buf = actx.createBuffer(2, out.data.N, out.SR);
      buf.getChannelData(0).set(out.data.L);
      buf.getChannelData(1).set(out.data.R);
      node = actx.createBufferSource(); node.buffer = buf;
      const g = actx.createGain(); g.gain.value = 0.9;
      node.connect(g); g.connect(actx.destination); node.start();
    },
    stop() { if (node) { try { node.stop(); } catch (e) {} node = null; } },
  };
}
