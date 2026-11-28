// ═══════════════════════════════════════════════════════════════════════
// FILMKIT — audio synthesis skeleton
//
// Beds: looping/continuous layers, mixed by S.audio.beds envs (gain 0..1
// over time at 100 ms resolution). Cues: one-shot sounds at S.audio.cues
// times. Add your own beds + cue kinds below, following the examples.
// API (used by render.js, DO NOT CHANGE): synth(S) → {data, SR},
// writeWav(path, {data, SR}), SR.
// ═══════════════════════════════════════════════════════════════════════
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

  // ── beds ──────────────────────────────────────────────────────────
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

  bed('hum', dur, (tt, lp) =>                       // room tone / electrical hum
    Math.sin(TAU * 60 * tt) * 0.02 + Math.sin(TAU * 120 * tt) * 0.008 + lp() * 0.03);
  bed('wind', dur, (tt, lp) => {                    // low howling wind
    const slow = 0.5 + 0.5 * Math.sin(TAU * 0.13 * tt) * Math.sin(TAU * 0.07 * tt + 1);
    return lp() * (0.05 + 0.16 * slow) + Math.sin(TAU * 55 * tt) * 0.02 * slow;
  });
  bed('pad', dur, (tt, lp) =>                       // dread chord pad
    (Math.sin(TAU * 220 * tt) * 0.3 + Math.sin(TAU * 261.6 * tt) * 0.2 + Math.sin(TAU * 329.6 * tt) * 0.13)
      * 0.055 * (0.75 + 0.25 * Math.sin(TAU * 0.05 * tt)) + lp() * 0.02);
  bed('static', dur, (tt, lp) => {                   // TV hiss / tape noise
    const s1 = lp() * 0.35, s2 = lp() * 0.2;
    return (s1 - s2) * (0.5 + 0.5 * Math.sin(TAU * 0.31 * tt)) * 0.14;
  });
  bed('wind', dur, (tt, lp) => {                     // asylum draft
    const slow = 0.5 + 0.5 * Math.sin(TAU * 0.11 * tt + 2) * Math.sin(TAU * 0.05 * tt);
    return lp() * (0.06 + 0.1 * slow) * 0.6;
  });

  // mix beds by env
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

  // ── cue kinds ─────────────────────────────────────────────────────
  // Each kind: (ct) => add(ct, len, (tt, p) => sample, gain, pan)
  const kinds = {
    ping: (ct) => {   // soft UI/notification ping
      add(ct, 0.09, (tt, p) => Math.sin(TAU * 1568 * tt) * Math.exp(-p * 16) * 0.5, 0.11, 0.12);
    },
    thud: (ct) => {   // heavy impact / body fall / door
      add(ct, 0.32, (tt, p) => (Math.sin(TAU * (62 - 30 * p) * tt) * 0.9 + noise() * 0.25) * Math.exp(-p * 9), 0.5);
    },
    sting: (ct) => {  // horror sting — rising dissonant cluster
      add(ct, 1.6, (tt, p) => {
        const env = Math.min(1, p * 6) * Math.exp(-Math.max(0, p - 0.7) * 3);
        return (Math.sin(TAU * 466 * tt) + 0.7 * Math.sin(TAU * 622 * tt) + 0.4 * noise()) * env * 0.06;
      }, 1, -0.1);
    },
    knock: (ct) => {  // dull wood knock from the other side of a door
      add(ct, 0.14, (tt, p) => {
        const env = Math.exp(-p * 14);
        return (Math.sin(TAU * (110 - 40 * p) * tt) * 0.8 + noise() * 0.3) * env * 0.4;
      }, 0.42, 0.08);
      add(ct + 0.02, 0.2, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.3 * (n - st); v += st; }
        return v * 0.1 * Math.exp(-p * 18);
      }, 0.3, 0.08);
    },
    whisper: (ct) => {  // close, breathy — bandpassed noise + slow LFO, no tail
      add(ct, 2.2, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 10; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        const lfo = 0.55 + 0.45 * Math.sin(TAU * 1.7 * tt) * Math.sin(TAU * 0.6 * tt + 2);
        const syll = 0.6 + 0.4 * Math.sin(TAU * 3.1 * tt);
        return v * lfo * syll * Math.min(1, p * 8) * Math.exp(-Math.max(0, p - 0.75) * 5) * 0.1;
      }, 0.13, -0.06);
    },
    pop: (ct) => {  // electrical pop at a dying bulb
      add(ct, 0.06, (tt, p) => (noise() * 0.7 + Math.sin(TAU * 900 * tt) * 0.3) * Math.exp(-p * 30) * 0.5, 0.28, 0.1);
    },
    shutter: (ct) => {  // camera shutter — a photo surfaces from the audio
      add(ct, 0.05, (tt, p) => (noise() * 0.8) * Math.exp(-p * 40) * 0.6, 0.3, 0.05);
      add(ct + 0.06, 0.08, (tt, p) => (noise() * 0.5) * Math.exp(-p * 30) * 0.4, 0.2, -0.05);
    },
    burst: (ct) => {  // tape hiss spike / signal break
      add(ct, 0.5, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.min(1, p * 12) * Math.exp(-p * 6) * 0.16;
      }, 0.5, 0);
    },
  };

  if (S.audio && S.audio.cues) {
    for (const c of S.audio.cues) {
      if (kinds[c.kind]) kinds[c.kind](c.t);
      else console.warn('unknown cue kind:', c.kind, 'at t=' + c.t);
    }
  }

  // master: soft clip + fade out
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (dur - i / SR) / 1.5);
    mixL[i] = Math.tanh(mixL[i] * 1.1) * fade;
    mixR[i] = Math.tanh(mixR[i] * 1.1) * fade;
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
  window.__PDVaudio = {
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
