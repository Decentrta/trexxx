// NIGHT SHIFT: 5 RULES — procedural audio (no samples, no narrator voices).
// Sound design per the Midnight Error guide + the production bible's stems:
//   room_tone_dread (45 Hz sub-hum + fluorescent buzz) runs under everything ·
//   every important thing has its own sound (coin tap, intercom static, the
//   mimic voice, door slam) · a steady bed runs before each quiet moment ·
//   TOTAL silence 320.4–321.4 (beds dip to 0) just before the ERROR card.
// Beds: room · tick · drone · air · glass. 31 cue kinds.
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

function envArray(kf, n, dur, def) {
  const e = new Float32Array(n);
  if (!kf || !kf.length) { e.fill(def); return e; }
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * dur;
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
  const rnd = mulberry32(7741);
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
      const r = fn(tt, () => { const n = noise(); st += 0.02 * (n - st); return st; });
      b[i] = r;
    }
    beds[name] = b;
  };

  bed('room', dur, (tt, lp) => {      // room_tone_dread: 45 Hz sub-hum + tube buzz
    const fl = 0.85 + 0.15 * Math.sin(TAU * 0.7 * tt) * Math.sin(TAU * 0.11 * tt + 1);
    return (Math.sin(TAU * 45 * tt) * 0.22 + Math.sin(TAU * 90 * tt) * 0.08
      + Math.sin(TAU * 120 * tt) * 0.05 + Math.sin(TAU * 7900 * tt) * 0.006 + lp() * 0.014) * fl;
  });
  bed('tick', dur, (tt, lp) => {      // the analog wall clock, one tick a second
    const ph = tt % 1;
    const tk = ph < 0.012 ? Math.sin(TAU * 1900 * tt) * Math.exp(-ph * 380) : 0;
    return tk * 0.05 + lp() * 0.004;
  });
  bed('drone', dur, (tt, lp) => {     // dread pad — keeps mids so PHONE SPEAKERS hear it
    const rise = 1 + 0.15 * Math.min(1, tt / 300);
    return (Math.sin(TAU * 98 * rise * tt) * 0.22 + Math.sin(TAU * 196 * rise * tt) * 0.09
      + Math.sin(TAU * 294 * rise * tt) * 0.045 + Math.sin(TAU * 49 * tt) * 0.10)
      * 0.10 * (0.75 + 0.25 * Math.sin(TAU * 0.033 * tt)) + lp() * 0.014;
  });
  bed('air', dur, (tt, lp) => {       // ventilation hiss, very low
    return lp() * 0.05 + lp() * 0.02;
  });
  bed('glass', dur, (tt, lp) => {     // the booth glass: a faint high sheen
    return Math.sin(TAU * (5200 + 40 * Math.sin(TAU * 0.09 * tt)) * tt) * 0.004 + lp() * 0.003;
  });

  if (S.audio && S.audio.beds) {
    for (const key of Object.keys(S.audio.beds)) {
      if (!beds[key]) continue;
      const e = envArray(S.audio.beds[key], Math.ceil(dur * 100), dur, 0);
      const b = beds[key];
      const step = SR / 100;
      for (let i = 0; i < N; i++) {
        const g = e[Math.min(e.length - 1, Math.floor(i / step))];
        const v = b[i] * g;
        mixL[i] += v; mixR[i] += v;
      }
    }
  }

  // ── cue kinds (story uses { t, k }) ────────────────────────────────────
  const kinds = {
    steps: (ct, c) => {    // heavy boots on concrete
      const n = (c && c.n) || 4;
      for (let k = 0; k < n; k++) {
        add(ct + k * 0.42 + rnd() * 0.03, 0.14, (tt, p) => {
          const env = Math.exp(-p * 16);
          return (Math.sin(TAU * (88 - 30 * p) * tt) * 0.5 + noise() * 0.3) * env * 0.4;
        }, 0.3, (k % 2 ? 0.12 : -0.12));
      }
    },
    run: (ct, c) => {      // running steps, faster + harder
      const n = (c && c.n) || 6;
      for (let k = 0; k < n; k++) {
        add(ct + k * 0.26 + rnd() * 0.02, 0.11, (tt, p) => {
          const env = Math.exp(-p * 20);
          return (Math.sin(TAU * (100 - 34 * p) * tt) * 0.55 + noise() * 0.34) * env * 0.45;
        }, 0.34, (k % 2 ? 0.14 : -0.14));
      }
    },
    chair: (ct) => {       // chair scrape
      add(ct, 0.42, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        const sq = Math.sin(TAU * (700 + 380 * Math.sin(TAU * 2.1 * tt)) * tt) * 0.07;
        return (v * 0.5 + sq) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.11;
      }, 0.4, 0);
    },
    type: (ct) => {        // pen ticks on the log sheet
      add(ct, 0.07, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 2300 * tt) * 0.4) * Math.exp(-p * 40) * 0.1, 0.5, (rnd() - 0.5) * 0.1);
    },
    bell: (ct) => {        // the entrance chime: two-tone DING
      for (const [dt, f] of [[0, 1320], [0.18, 990]]) {
        add(ct + dt, 1.4, (tt, p) => (Math.sin(TAU * f * tt) + Math.sin(TAU * f * 2.76 * tt) * 0.3) * Math.exp(-p * 3.2) * 0.09, 0.5, 0.15);
      }
    },
    squeak: (ct) => {      // heavy wet shoe squeak
      add(ct, 0.5, (tt, p) => {
        const f = 1500 - 700 * p + 200 * Math.sin(TAU * 9 * tt);
        return (Math.sin(TAU * f * tt) * 0.4 + noise() * 0.14) * Math.sin(Math.PI * Math.min(1, p * 1.3)) * 0.08;
      }, 0.4, 0.05);
    },
    coinTap: (ct) => {     // 2.4 kHz metal-on-glass, hyper-crisp
      add(ct, 0.16, (tt, p) => (Math.sin(TAU * 2400 * tt) + Math.sin(TAU * 3810 * tt) * 0.4) * Math.exp(-p * 26) * 0.11, 0.5, 0.22);
      add(ct + 0.004, 0.1, (tt, p) => Math.sin(TAU * 7200 * tt) * Math.exp(-p * 70) * 0.03, 0.4, 0.22);
    },
    clockChime: (ct) => {  // the wall clock advancing: a double clack
      add(ct, 0.06, (tt, p) => (Math.sin(TAU * 1500 * tt) + noise() * 0.4) * Math.exp(-p * 55) * 0.1, 0.45, 0);
      add(ct + 0.14, 0.06, (tt, p) => (Math.sin(TAU * 1240 * tt) + noise() * 0.4) * Math.exp(-p * 55) * 0.09, 0.45, 0);
    },
    metal: (ct) => {       // a small metal button set down on the counter
      add(ct, 0.12, (tt, p) => (Math.sin(TAU * 3100 * tt) * 0.5 + noise() * 0.3) * Math.exp(-p * 30) * 0.09, 0.42, 0.1);
      add(ct + 0.06, 0.1, (tt, p) => Math.sin(TAU * (2100 - 500 * p) * tt) * Math.exp(-p * 30) * 0.05, 0.4, 0.1);
    },
    buzz: (ct, c) => {     // the flicker: harsh mains + sputter
      const d = (c && c.d) || 2.2;
      add(ct, d, (tt, p) => {
        const sput = 0.55 + 0.45 * Math.sin(TAU * 23 * tt) * Math.sin(TAU * 3.1 * tt);
        return (Math.sin(TAU * 120 * tt) * 0.4 + Math.sin(TAU * 240 * tt) * 0.2 + noise() * 0.12)
          * sput * Math.min(1, (1 - p) * 4) * 0.09;
      }, 0.45, 0);
    },
    buzzDie: (ct) => {     // the tubes settle: stutter, then nothing
      add(ct, 0.8, (tt, p) => {
        const gap = Math.sin(TAU * 11 * tt) > 0.2 ? 1 : 0.05;
        return (Math.sin(TAU * 118 * tt * (1 - p * 0.25)) * 0.4 + noise() * 0.1) * gap * (1 - p) * 0.1;
      }, 0.45, 0);
    },
    whisper: (ct, c) => {  // the countdown: n band-passed bumps, reverse-reverb swell
      const n = (c && c.n) || 5;
      for (let k = 0; k < n; k++) {
        add(ct + k * 0.52, 0.5, (tt, p) => {
          let v = 0, st = 0;
          for (let q = 0; q < 8; q++) { const n2 = noise(); st += 0.35 * (n2 - st); v += st; }
          const swell = Math.pow(p, 2.4); // reversed envelope: swells then cuts
          return v * swell * 0.4;
        }, 0.36, (rnd() - 0.5) * 0.9);
      }
    },
    creak: (ct) => {       // wood creak — footsteps inside the booth
      add(ct, 0.9, (tt, p) => {
        const f = 240 - 110 * p + 30 * Math.sin(TAU * 6.7 * tt) * (1 - p);
        return (Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 2.7 * tt) * 0.2) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.05;
      }, 0.42, (rnd() - 0.5) * 0.5);
    },
    breath: (ct) => {      // cold breathing at his LEFT ear — close, panned hard left
      add(ct, 1.1, (tt, p) => {
        let v = 0, st = 0;
        for (let q = 0; q < 9; q++) { const n = noise(); st += 0.3 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * 0.34;
      }, 0.5, -0.85);
    },
    cupSlide: (ct) => {    // ceramic sliding on the desk
      add(ct, 0.4, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return (v * 0.5 + Math.sin(TAU * (900 - 300 * p) * tt) * 0.04) * Math.min(1, p * 8) * Math.exp(-p * 5) * 0.1;
      }, 0.4, 0);
    },
    intercom: (ct, c) => { // KRRR-KCCH: the line clicks open
      const d = (c && c.d) || 2.2;
      add(ct, d, (tt, p) => {
        const gate = p < 0.08 ? 1 : (Math.sin(TAU * 17 * tt) > -0.2 ? 1 : 0.15);
        let v = 0, st = 0;
        for (let q = 0; q < 6; q++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        const bp = v * (0.5 + 0.5 * Math.sin(TAU * 900 * tt));
        return (bp * 0.5 + Math.sin(TAU * 300 * tt) * 0.05) * gate * Math.min(1, p * 30) * Math.min(1, (1 - p) * 3) * 0.16;
      }, 0.5, 0);
    },
    voice: (ct, c) => {    // his OWN voice through the speaker — muffled, wrong
      const d = (c && c.d) || 5;
      add(ct, d, (tt, p) => {
        const f0 = 128 + 9 * Math.sin(TAU * 2.3 * tt) + 5 * Math.sin(TAU * 0.7 * tt);
        const wob = 1 + 0.06 * Math.sin(TAU * 8.3 * tt);
        const gate = 0.55 + 0.45 * Math.sin(TAU * 2.9 * tt + 1) * Math.sin(TAU * 1.3 * tt);
        const v = Math.sin(TAU * f0 * wob * tt) * 0.4 + Math.sin(TAU * f0 * 2.2 * tt) * 0.22
          + Math.sin(TAU * f0 * 3.1 * tt) * 0.1;
        return v * gate * Math.min(1, p * 6) * Math.min(1, (1 - p) * 4) * 0.1;
      }, 0.5, 0);
    },
    cloth: (ct) => {       // fabric — a hand pulling back
      add(ct, 0.3, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.09;
      }, 0.34, 0);
    },
    rustle: (ct) => {      // heavier: a coat coming off
      add(ct, 0.9, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return (v * 0.55 + Math.sin(TAU * 180 * tt) * 0.02) * Math.sin(Math.PI * p) * 0.1;
      }, 0.4, 0);
    },
    switchClick: (ct) => { // the intercom switch: hard plastic
      add(ct, 0.05, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 1400 * tt) * 0.5) * Math.exp(-p * 70) * 0.14, 0.5, 0.05);
    },
    laugh: (ct) => {       // the mocking laugh: three low "heh" pulses
      for (const dt of [0, 0.5, 1.0]) {
        add(ct + dt, 0.42, (tt, p) => {
          const f0 = 92 - 8 * p;
          const g = Math.sin(Math.PI * p) * Math.sin(TAU * 11 * tt) > -0.3 ? 1 : 0.1;
          return (Math.sin(TAU * f0 * tt) * 0.5 + Math.sin(TAU * f0 * 2.4 * tt) * 0.2 + noise() * 0.08) * g * 0.13;
        }, 0.5, 0);
      }
    },
    bang: (ct) => {        // the storage door bulging: 60 Hz drop + metal
      add(ct, 0.6, (tt, p) => (Math.sin(TAU * (60 - 25 * p) * tt) * 0.9 + noise() * 0.3) * Math.exp(-p * 6), 0.42, 0);
      add(ct + 0.01, 0.3, (tt, p) => (Math.sin(TAU * (420 - 200 * p) * tt) * 0.4 + noise() * 0.3) * Math.exp(-p * 12) * 0.1, 0.4, 0);
    },
    click: (ct) => {       // the CAM 04 key: mechanical clack
      add(ct, 0.06, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 2100 * tt) * 0.5) * Math.exp(-p * 60) * 0.13, 0.5, 0.08);
    },
    staticBurst: (ct, c) => { // the feed coming up: band-passed white burst
      const d = (c && c.d) || 0.8;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let q = 0; q < 5; q++) { const n = noise(); st += 0.7 * (n - st); v += st; }
        return (v * 0.8 + noise() * 0.2) * Math.sin(Math.PI * p) * 0.14;
      }, 0.5, 0);
    },
    heart: (ct) => {       // slow distorted heartbeat — two thumps
      for (const dt of [0, 0.36]) {
        add(ct + dt, 0.3, (tt, p) => Math.sin(TAU * (52 - 16 * p) * tt) * Math.exp(-p * 9) * (dt ? 0.6 : 1) * 0.16, 0.55, 0);
      }
    },
    paperSlide: (ct) => {  // the note sliding under the door
      add(ct, 0.7, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.min(1, p * 6) * Math.min(1, (1 - p) * 3) * 0.1;
      }, 0.42, -0.1);
    },
    paper: (ct) => {       // picking the note up: a dry page sound
      add(ct, 0.32, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.1)) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 13 * tt))) * 0.1;
      }, 0.32, -0.04);
    },
    sting: (ct) => {       // the sharp piano-ish sting (DSHHH)
      for (const [dt, f] of [[0, 1244], [0.02, 1568], [0.04, 1864]]) {
        add(ct + dt, 1.3, (tt, p) => (Math.sin(TAU * f * tt) + noise() * 0.15) * Math.exp(-p * 4.5) * 0.07, 0.55, 0);
      }
      add(ct, 0.5, (tt, p) => Math.sin(TAU * (70 - 30 * p) * tt) * Math.exp(-p * 8) * 0.14, 0.5, 0);
    },
    inkWrite: (ct) => {    // wet ink: scratchy, close
      add(ct, 1.6, (tt, p) => {
        let v = 0, st = 0;
        for (let q = 0; q < 8; q++) { const n2 = noise(); st += 0.4 * (n2 - st); v += st; }
        const sk = Math.sin(TAU * (2600 + 900 * Math.sin(TAU * 3.7 * tt)) * tt) * 0.1;
        return (v * 0.6 + sk) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.09;
      }, 0.42, 0);
    },
    slam: (ct) => {        // door slam: sub drop + heavy metal
      add(ct, 0.7, (tt, p) => (Math.sin(TAU * (55 - 20 * p) * tt) * 0.95 + noise() * 0.3) * Math.exp(-p * 7), 0.5, 0);
      add(ct + 0.01, 0.25, (tt, p) => (Math.sin(TAU * (500 - 300 * p) * tt) * 0.4 + noise() * 0.35) * Math.exp(-p * 14) * 0.1, 0.45, 0);
    },
    lightOff: (ct) => {    // a tube dying: power-down whine + thunk
      add(ct, 0.55, (tt, p) => Math.sin(TAU * (900 - 700 * p) * tt) * Math.exp(-p * 3.4) * 0.06, 0.42, 0);
      add(ct + 0.4, 0.3, (tt, p) => (Math.sin(TAU * (70 - 30 * p) * tt) * 0.7 + noise() * 0.2) * Math.exp(-p * 10) * 0.1, 0.42, 0);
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

  // master: soft clip + trim (peak budget ≤ 0.8) + fade out
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (dur - i / SR) / 1.5);
    mixL[i] = Math.tanh(mixL[i] * 1.55) * 0.92 * fade;
    mixR[i] = Math.tanh(mixR[i] * 1.55) * 0.92 * fade;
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
  window.__NSaudio = {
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
