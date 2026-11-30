// ═══════════════════════════════════════════════════════════════════════════
// THE CULVERT MIMIC — procedural audio (FILMKIT API unchanged)
//   synth(S) → {data:{L,R,N}, SR} · writeWav(path,{data,SR}) · SR
//   Beds: wind (outside), water (the gutter), drip (the walls breathe),
//   hum (the one caged bulb), phone (REC hiss), drone (dread pad).
//   Cues: costume foley (cloth), water, the voice that isn't a voice,
//   whisper discipline: 3 whispers + 1 payoff line.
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
  const rnd = mulberry32(7711);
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

  bed('wind', dur, (tt, lp) => {          // outside: open-air gusts
    const gust = 0.4 + 0.6 * Math.abs(Math.sin(TAU * 0.05 * tt) * Math.sin(TAU * 0.017 * tt + 2));
    return lp() * (0.16 + 0.22 * gust) + Math.sin(TAU * 44 * tt) * 0.01 * gust;
  });
  bed('water', dur, (tt, lp) => {         // the gutter: moving water, hollow
    const g = lp() * 0.5 + lp() * 0.3;
    const gul = Math.sin(TAU * (70 + 8 * Math.sin(TAU * 0.23 * tt)) * tt) * 0.014;
    return g * (0.11 + 0.05 * Math.sin(TAU * 0.11 * tt)) + gul;
  });
  bed('drip', dur, (tt, lp) => {          // random plinks, deterministic
    const ph = (tt * 0.87) % 1;
    const plink = ph < 0.004 ? Math.sin(TAU * (1500 - 400 * ph * 250) * tt) * Math.exp(-ph * 700) : 0;
    return plink * 0.1 + lp() * 0.006;
  });
  bed('hum', dur, (tt, lp) => {           // the caged bulb: mains + a fly in the cage
    const fl = 0.9 + 0.1 * Math.sin(TAU * 0.7 * tt) * Math.sin(TAU * 0.13 * tt + 1);
    const fly = Math.sin(TAU * 310 * tt) * (Math.sin(TAU * 6.7 * tt) > 0.86 ? 0.008 : 0);
    return (Math.sin(TAU * 120 * tt) * 0.16 + Math.sin(TAU * 240 * tt) * 0.05 + lp() * 0.012) * fl + fly;
  });
  bed('phone', dur, (tt, lp) => {         // REC: phone preamp hiss + autofocus ticks
    const tick = (tt % 1.7) < 0.003 ? Math.sin(TAU * 2200 * tt) * 0.02 : 0;
    return lp() * 0.05 + tick;
  });
  bed('drone', dur, (tt, lp) => {         // dread pad, low
    return (Math.sin(TAU * 92.5 * tt) * 0.30 + Math.sin(TAU * 110 * tt) * 0.16
      + Math.sin(TAU * 138.6 * tt) * 0.10 + Math.sin(TAU * 185 * tt) * 0.05)
      * 0.09 * (0.75 + 0.25 * Math.sin(TAU * 0.039 * tt)) + lp() * 0.018;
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
    beep: (ct) => {   // phone UI blip
      add(ct, 0.11, (tt, p) => Math.sin(TAU * 1180 * tt) * Math.exp(-p * 24) * 0.16, 0.42, 0.05);
    },
    paper: (ct) => {  // dry page turn
      add(ct, 0.32, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.1)) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 13 * tt))) * 0.1;
      }, 0.32, -0.04);
    },
    cloth: (ct) => {  // tarp / gloves: heavy fabric swish
      add(ct, 0.6, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * (0.5 + 0.5 * Math.sin(TAU * 4.5 * tt)) * 0.16;
      }, 0.42, (rnd() - 0.5) * 0.2);
    },
    splash: (ct, c) => {  // something in the gutter
      const d = (c && c.d) || 1.0, a = (c && c.a) || 0.4;
      add(ct, d * 0.4, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.55 * (n - st); v += st; }
        return v * Math.min(1, p * 14) * Math.exp(-p * 5) * 0.2;
      }, a, (rnd() - 0.5) * 0.3);
      add(ct + 0.1, d, (tt, p) => Math.sin(TAU * (180 - 60 * p) * tt) * Math.exp(-p * 4) * 0.05, a, 0);
      for (let k = 0; k < 5; k++) {
        add(ct + 0.15 + rnd() * d * 0.7, 0.05, (tt, p) => Math.sin(TAU * (900 + rnd() * 800) * tt) * Math.exp(-p * 50) * 0.05, a * 0.6, (rnd() - 0.5) * 0.5);
      }
    },
    dripCue: (ct) => {  // one single loud drop, close
      add(ct, 0.5, (tt, p) => Math.sin(TAU * (1600 - 900 * p) * tt) * Math.exp(-p * 16) * 0.2, 0.4, 0);
      add(ct + 0.02, 0.6, (tt, p) => Math.sin(TAU * (240 - 120 * p) * tt) * Math.exp(-p * 10) * 0.06, 0.35, 0);
    },
    metal: (ct) => {  // the grate / a gate, far away
      add(ct, 0.5, (tt, p) => (Math.sin(TAU * 620 * tt) * 0.4 + Math.sin(TAU * 940 * tt) * 0.3
        + Math.sin(TAU * 1310 * tt) * 0.2) * Math.exp(-p * 8) * 0.1, 0.4, 0.1);
      add(ct, 0.9, (tt, p) => Math.sin(TAU * 72 * tt) * Math.exp(-p * 4) * 0.08, 0.4, 0);
    },
    voice2: (ct, c) => {  // a voice with no face behind it
      const d = (c && c.d) || 1.4, a = (c && c.a) || 0.5;
      add(ct, d, (tt, p) => {
        const f = 210 + 40 * Math.sin(TAU * 2.1 * tt);
        const syll = 0.5 + 0.5 * Math.abs(Math.sin(TAU * 3.7 * tt) * Math.sin(TAU * 1.3 * tt + 0.7));
        return Math.sin(TAU * f * tt) * syll * Math.sin(Math.PI * Math.min(1, p * 1.05)) * 0.07;
      }, a, 0.08);
    },
    whisper: (ct, c) => {  // it speaks from behind — never louder than breath
      const d = (c && c.d) || 1.6;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 10; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        const form = 0.5 + 0.5 * Math.sin(TAU * 2.4 * tt + 1) * Math.sin(TAU * 0.9 * tt);
        const syll = 0.6 + 0.4 * Math.sin(TAU * 3.3 * tt);
        return v * form * syll * Math.min(1, p * 8) * Math.exp(-Math.max(0, p - 0.75) * 5) * 0.1;
      }, (c && c.a) || 0.16, -0.05);
    },
    whisperLine: (ct, c) => {  // THE line: 6 syllable bumps + sub-bass under
      const d = (c && c.d) || 2.2;
      const syl = [0.15, 0.5, 0.85, 1.25, 1.6, 1.95];
      syl.forEach((st, k) => {
        add(ct + st, 0.34, (tt, p) => {
          let v = 0, sn = 0;
          for (let q = 0; q < 9; q++) { const n = noise(); sn += 0.45 * (n - sn); v += sn; }
          const f = 1400 + 900 * Math.sin(k * 2.1);
          const form = v * 0.7 + Math.sin(TAU * f * tt) * 0.25 * v;
          return form * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.115;
        }, 0.6, (k % 2 ? 0.12 : -0.12));
      });
      add(ct, d, (tt, p) => Math.sin(TAU * 48 * tt) * Math.sin(Math.PI * p) * 0.05, 0.5, 0);
    },
    glitch: (ct) => {  // digital corruption burst
      add(ct, 0.3, (tt, p) => {
        const f = 300 + Math.floor(Math.sin(tt * 90) * 4) * 380;
        return ((Math.sin(TAU * f * tt) > 0 ? 1 : -1) * 0.25 + noise() * 0.3) * Math.min(1, p * 10) * Math.exp(-p * 7) * 0.14;
      }, 0.5, 0);
    },
    thud: (ct) => {
      add(ct, 0.32, (tt, p) => (Math.sin(TAU * (62 - 30 * p) * tt) * 0.9 + noise() * 0.25) * Math.exp(-p * 9), 0.5, 0);
    },
    steps: (ct, c) => {
      const rate = (c && c.rate) || 0.5, n = Math.max(1, Math.round(((c && c.d) || 1) / rate));
      for (let k = 0; k < n; k++) {
        add(ct + k * rate, 0.13, (tt, p) => {
          const env = Math.exp(-p * 18);
          return (Math.sin(TAU * (95 - 35 * p) * tt) * 0.5 + noise() * 0.28) * env * 0.4;
        }, (c && c.g) || 0.24, (k % 2 ? 1 : -1) * ((c && c.pan) || 0.1));
      }
    },
    wind: (ct, c) => {  // one long exhale of the pipe
      const d = (c && c.d) || 2;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * (0.5 + 0.5 * Math.sin(TAU * 1.6 * tt)) * 0.14;
      }, 0.35, 0);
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
  window.__CULVERTaudio = {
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
