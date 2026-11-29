// CHALK RULES — procedural audio (no samples, no narrator voices).
// Sound design per the Midnight Error guide:
//   every important thing has its own sound · a steady bed runs before the
//   quiet moment · one second of TOTAL silence (338.5–339.5, from the story
//   beds) just before the twist · the boom at 339.9 is the loudest hit, once.
// Beds: hum (mains) · tick (clock) · drone (rising, audible on phone
// speakers) · air (ventilation) · stain (low pulse).
const fs = require('fs');

const SR = 44100;
const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function envArray(kf, n, def) {
  const e = new Float32Array(n);
  if (!kf || !kf.length) { e.fill(def); return e; }
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 360;
    let v = def;
    for (let j = 0; j < kf.length; j++) { if (t >= kf[j][0]) v = kf[j][1]; else break; }
    e[i] = v;
  }
  return e;
}

function synth(S) {
  const dur = S.duration;
  const N = Math.ceil(dur * SR);
  const mixL = new Float32Array(N), mixR = new Float32Array(N);
  const rnd = mulberry32(9137);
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

  // ── beds ──────────────────────────────────────────────────────────────────
  const beds = {};
  const bed = (name, len, fn) => {
    const b = new Float32Array(Math.ceil(len * SR));
    let st = 0;
    for (let i = 0; i < b.length; i++) {
      const tt = i / SR;
      const r = fn(tt, () => { const n = noise(); st += 0.02 * (n - st); return st; });
      b[i] = r;
    }
    beds[name] = b;
  };

  bed('hum', dur, (tt, lp) => {        // fluorescent mains, faint 120 Hz buzz
    const fl = 0.9 + 0.1 * Math.sin(TAU * 0.7 * tt) * Math.sin(TAU * 0.13 * tt + 1);
    return (Math.sin(TAU * 120 * tt) * 0.14 + Math.sin(TAU * 240 * tt) * 0.045
      + Math.sin(TAU * 360 * tt) * 0.015 + lp() * 0.012) * fl;
  });
  bed('tick', dur, (tt, lp) => {       // the school wall clock, one tick a second
    const ph = tt % 1;
    const tk = ph < 0.012 ? Math.sin(TAU * 1900 * tt) * Math.exp(-ph * 380) : 0;
    return tk * 0.05 + lp() * 0.004;
  });
  bed('drone', dur, (tt, lp) => {      // dread pad — keeps mids so PHONE SPEAKERS hear it
    const rise = 1 + 0.16 * Math.min(1, tt / 300);       // 110 → ~128 Hz over the film
    return (Math.sin(TAU * 110 * rise * tt) * 0.22 + Math.sin(TAU * 220 * rise * tt) * 0.09
      + Math.sin(TAU * 330 * rise * tt) * 0.045 + Math.sin(TAU * 55 * tt) * 0.10)
      * 0.10 * (0.75 + 0.25 * Math.sin(TAU * 0.037 * tt)) + lp() * 0.014;
  });
  bed('air', dur, (tt, lp) => {        // ventilation hiss, very low
    return lp() * 0.05 + lp() * 0.02;
  });
  bed('stain', dur, (tt, lp) => {      // the stain: a slow wrong pulse under everything
    const ph = (tt * 0.8) % 1;
    const pulse = Math.exp(-ph * 6) * Math.sin(TAU * (52 - 14 * ph) * tt);
    return pulse * 0.09 + lp() * 0.008;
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

  // ── cue kinds (story uses { t, k }) ───────────────────────────────────────
  const kinds = {
    doorCreak: (ct) => {   // room 12: a hinge older than it should be
      add(ct, 1.3, (tt, p) => {
        const f = 320 - 140 * p + 26 * Math.sin(TAU * 7.3 * tt) * (1 - p);
        return (Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 2.7 * tt) * 0.2)
          * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.05;
      }, 0.4, -0.08);
    },
    type: (ct) => {        // rule cards / chalk text: one typing tick
      add(ct, 0.07, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 2300 * tt) * 0.4) * Math.exp(-p * 40) * 0.12, 0.5, (rnd() - 0.5) * 0.1);
      add(ct + 0.005, 0.05, (tt, p) => Math.sin(TAU * 340 * tt) * Math.exp(-p * 60) * 0.05, 0.5, 0);
    },
    keys: (ct) => {        // the janitor's ring
      for (let k = 0; k < 4; k++) {
        add(ct + k * 0.09 + rnd() * 0.03, 0.09, (tt, p) => (Math.sin(TAU * (2100 + rnd() * 900) * tt) + Math.sin(TAU * 3300 * tt) * 0.5) * Math.exp(-p * 34) * 0.05, 0.4, (rnd() - 0.5) * 0.4);
      }
    },
    mop: (ct) => {         // mop head: floor squeak + wet swish
      add(ct, 0.7, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        const sq = Math.sin(TAU * (900 + 500 * Math.sin(TAU * 1.1 * ct)) * tt) * 0.06;
        return (v * 0.5 + sq) * Math.sin(Math.PI * p) * 0.1;
      }, 0.4, (rnd() - 0.5) * 0.2);
    },
    buzz: (ct, c) => {     // tubes coming up: harsh mains + sputter
      const d = (c && c.d) || 2.2;
      add(ct, d, (tt, p) => {
        const up = Math.min(1, p * 3);
        const sput = 0.55 + 0.45 * Math.sin(TAU * 23 * tt) * Math.sin(TAU * 3.1 * tt);
        return (Math.sin(TAU * 120 * tt) * 0.4 + Math.sin(TAU * 240 * tt) * 0.2 + noise() * 0.12)
          * up * sput * Math.min(1, (1 - p) * 4) * 0.09;
      }, 0.45, 0);
    },
    buzzDie: (ct) => {     // the tubes die: stutter, then nothing
      add(ct, 0.8, (tt, p) => {
        const gap = Math.sin(TAU * 11 * tt) > 0.2 ? 1 : 0.05;
        return (Math.sin(TAU * 118 * tt * (1 - p * 0.25)) * 0.4 + noise() * 0.1) * gap * (1 - p) * 0.1;
      }, 0.45, 0);
    },
    switch: (ct) => {      // the light switch: a hard plastic click
      add(ct, 0.05, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 1400 * tt) * 0.5) * Math.exp(-p * 70) * 0.14, 0.5, 0.05);
    },
    chalk: (ct, c) => {    // chalk on a board: dry, close, slightly wrong
      const n = (c && c.n) || 1;
      for (let k = 0; k < n; k++) {
        add(ct + k * 0.42 + (rnd() - 0.5) * 0.05, 0.3, (tt, p) => {
          let v = 0, st = 0;
          for (let q = 0; q < 8; q++) { const n2 = noise(); st += 0.4 * (n2 - st); v += st; }
          const sk = Math.sin(TAU * (2600 + 800 * Math.sin(k * 2.3)) * tt) * 0.12;
          return (v * 0.6 + sk) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.08;
        }, 0.4, (k % 2 ? 0.14 : -0.14));
      }
    },
    paper: (ct) => {       // the night map: a dry page turn
      add(ct, 0.32, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.1)) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 13 * tt))) * 0.1;
      }, 0.32, -0.04);
    },
    slosh: (ct) => {       // bucket water moved
      add(ct, 0.5, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.55 * (n - st); v += st; }
        return (v * 0.5 + Math.sin(TAU * (160 - 60 * p) * tt) * 0.05) * Math.min(1, p * 10) * Math.exp(-p * 4) * 0.12;
      }, 0.38, (rnd() - 0.5) * 0.2);
    },
    pour: (ct, c) => {     // the water circle: a steady pour, then bubbles
      const d = (c && c.d) || 3.2;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        const bub = Math.sin(TAU * (300 + 140 * Math.sin(TAU * 5.3 * tt)) * tt) * 0.03 * (p > 0.3 ? 1 : p / 0.3);
        return (v * 0.55 + bub) * Math.min(1, p * 12) * Math.min(1, (1 - p) * 5) * 0.1;
      }, 0.42, -0.06);
    },
    pulse: (ct) => {       // the stain pulses: two heartbeats of the building
      for (const dt of [0, 0.42]) {
        add(ct + dt, 0.3, (tt, p) => Math.sin(TAU * (58 - 20 * p) * tt) * Math.exp(-p * 8) * 0.14, 0.5, 0);
      }
    },
    thud: (ct) => {        // the wet-floor sign falls
      add(ct, 0.32, (tt, p) => (Math.sin(TAU * (62 - 30 * p) * tt) * 0.9 + noise() * 0.25) * Math.exp(-p * 9), 0.36, 0.1);
      add(ct + 0.05, 0.2, (tt, p) => (noise() * 0.5) * Math.exp(-p * 16) * 0.08, 0.4, 0.1);
    },
    step: (ct) => {        // one footstep on hard tile
      add(ct, 0.13, (tt, p) => {
        const env = Math.exp(-p * 18);
        return (Math.sin(TAU * (95 - 35 * p) * tt) * 0.5 + noise() * 0.28) * env * 0.4;
      }, 0.28, 0);
    },
    boom: (ct) => {        // THE twist hit — the loudest sound in the film, once
      add(ct, 1.6, (tt, p) => {
        const f = 55 - 18 * p;
        return (Math.sin(TAU * f * tt) * 0.95 + Math.sin(TAU * f * 0.5 * tt) * 0.3
          + noise() * 0.22 * Math.exp(-p * 6)) * Math.min(1, p * 40) * Math.exp(-p * 2.6) * 0.34;
      }, 0.85, 0);
      add(ct + 0.02, 0.5, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.exp(-p * 9) * 0.12;
      }, 0.5, 0);
    },
    eraser: (ct) => {      // the lift: a soft felt scrape off the tray
      add(ct, 0.9, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return (v * 0.6 + Math.sin(TAU * 210 * tt) * 0.03) * Math.sin(Math.PI * p) * 0.08;
      }, 0.4, 0);
    },
    glitch: (ct) => {      // the ERROR card: short digital corruption beep
      add(ct, 0.3, (tt, p) => {
        const f = 300 + Math.floor(Math.sin(tt * 90) * 4) * 380;
        return ((Math.sin(TAU * f * tt) > 0 ? 1 : -1) * 0.25 + noise() * 0.3) * Math.min(1, p * 10) * Math.exp(-p * 7) * 0.14;
      }, 0.5, 0);
    },
  };

  if (S.audio && S.audio.cues) {
    for (const c of S.audio.cues) {
      const k = c.k || c.kind;
      if (kinds[k]) kinds[k](c.t, c);
      else console.warn('unknown cue kind:', c.k, 'at t=' + c.t);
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
    const l = Math.max(-1, Math.min(1, L[i]));
    const r = Math.max(-1, Math.min(1, R[i]));
    buf.writeInt16LE((l < 0 ? l * 32768 : l * 32767) | 0, 44 + i * 4);
    buf.writeInt16LE((r < 0 ? r * 32768 : r * 32767) | 0, 44 + i * 4 + 2);
  }
  fs.writeFileSync(path, buf);
  return path;
}

if (require.main === module) {
  const S = require('./story.js');
  const A = synth(S);
  writeWav('audio.wav', A);
  let peak = 0;
  for (let i = 0; i < A.data.N; i++) peak = Math.max(peak, Math.abs(A.data.L[i]), Math.abs(A.data.R[i]));
  console.log(`audio.wav written: ${(A.data.N / A.SR).toFixed(3)}s peak ${peak.toFixed(3)}`);
}

// browser global for player.html
if (typeof window !== 'undefined') {
  window.__CHALKaudio = {
    ctx: null, buf: null,
    async start(S2) {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const S = S2 || window.__STORY__;
        const A = synth(S);
        this.buf = this.ctx.createBuffer(2, A.data.N, A.SR);
        this.buf.copyToChannel(A.data.L, 0);
        this.buf.copyToChannel(A.data.R, 1);
      }
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this.src = this.ctx.createBufferSource();
      this.src.buffer = this.buf;
      this.src.loop = true;
      this.src.connect(this.ctx.destination);
      this.src.start();
    },
    stop() { if (this.src) { try { this.src.stop(); } catch (e) {} this.src = null; } },
  };
}

module.exports = { synth, writeWav, SR };
