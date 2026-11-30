// THE FIFTH CORNER — sound design (Midnight Error guide: every important
// thing has its own sound; a steady bed runs before each quiet moment;
// TOTAL silence during the eyes-shut blackout 147–157.9 and again 281.2–296.5
// before the ERROR card; the twist hits are the loudest, once).
// Beds: room (3:33 dread hum) · air · heart (escalates per night) · drone ·
// breath (raspy, from the crease). 38 cue kinds.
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
  const rnd = mulberry32(3333);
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

  // ── beds ──────────────────────────────────────────────────────────────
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

  bed('room', dur, (tt, lp) => {      // the bedroom at 3:33: 45 Hz hum + a faint mains whine
    const fl = 0.85 + 0.15 * Math.sin(TAU * 0.7 * tt) * Math.sin(TAU * 0.11 * tt + 1);
    return (Math.sin(TAU * 45 * tt) * 0.22 + Math.sin(TAU * 90 * tt) * 0.08
      + Math.sin(TAU * 118 * tt) * 0.045 + Math.sin(TAU * 8100 * tt) * 0.005 + lp() * 0.014) * fl;
  });
  bed('air', dur, (tt, lp) => {       // ventilation hiss, very low
    return lp() * 0.05 + lp() * 0.02;
  });
  bed('heart', dur, (tt) => {         // heartbeat: two thumps, ~70 bpm (env escalates per night)
    const ph = tt % 0.86;
    const a = ph < 0.3 ? Math.sin(TAU * (54 - 14 * ph) * tt) * Math.exp(-ph * 11) : 0;
    const ph2 = (tt - 0.36 + 0.86) % 0.86;
    const b2 = ph2 < 0.26 ? Math.sin(TAU * (50 - 14 * ph2) * tt) * Math.exp(-ph2 * 13) * 0.62 : 0;
    return (a + b2) * 0.6;
  });
  bed('drone', dur, (tt, lp) => {     // dread pad — keeps mids so PHONE SPEAKERS hear it
    const rise = 1 + 0.12 * Math.min(1, tt / 300);
    return (Math.sin(TAU * 98 * rise * tt) * 0.22 + Math.sin(TAU * 196 * rise * tt) * 0.09
      + Math.sin(TAU * 294 * rise * tt) * 0.04 + Math.sin(TAU * 49 * tt) * 0.10)
      * 0.10 * (0.75 + 0.25 * Math.sin(TAU * 0.033 * tt)) + lp() * 0.014;
  });
  bed('breath', dur, (tt, lp) => {    // the slow raspy breathing from inside the crease
    const cyc = tt % 4.4;
    const g = Math.exp(-Math.pow((cyc - 1.2) / 0.9, 2)) + 0.7 * Math.exp(-Math.pow((cyc - 3.2) / 1.1, 2));
    let v = 0, st = 0;
    for (let q = 0; q < 6; q++) { const n = noise(); st += 0.28 * (n - st); v += st; }
    const raspy = v * (0.6 + 0.4 * Math.sin(TAU * 23 * tt));
    return (raspy * 0.5 + Math.sin(TAU * 61 * tt) * 0.02) * g * 0.5 + lp() * 0.006;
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

  // ── cue kinds (story uses { t, k }) ──────────────────────────────────
  const kinds = {
    alarm333: (ct) => {    // THE alarm: three square 880 Hz beeps — the rule trigger
      for (const dt of [0, 0.42, 0.84]) {
        add(ct + dt, 0.3, (tt, p) => ((Math.sin(TAU * 880 * tt) > 0 ? 1 : -1) * 0.22
          + Math.sin(TAU * 1760 * tt) * 0.05) * Math.min(1, p * 40) * Math.min(1, (1 - p) * 6) * 0.34, 0.5, 0);
      }
    },
    alarmOnce: (ct) => {   // 3:34 — one beep only
      add(ct, 0.3, (tt, p) => ((Math.sin(TAU * 880 * tt) > 0 ? 1 : -1) * 0.22
        + Math.sin(TAU * 1760 * tt) * 0.05) * Math.min(1, p * 40) * Math.min(1, (1 - p) * 6) * 0.28, 0.5, 0);
    },
    clockFlip: (ct) => {   // the digits flip: a plastic double clack
      add(ct, 0.05, (tt, p) => (noise() * 0.55 + Math.sin(TAU * 1500 * tt) * 0.5) * Math.exp(-p * 60) * 0.11, 0.45, 0);
      add(ct + 0.11, 0.05, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 1230 * tt) * 0.45) * Math.exp(-p * 60) * 0.09, 0.45, 0);
    },
    situp: (ct) => {       // effort: fabric + a low exhale-grunt
      add(ct, 0.55, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return (v * 0.5 + Math.sin(TAU * (140 - 40 * p) * tt) * 0.12) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.1;
      }, 0.42, 0);
    },
    gasp: (ct) => {        // sharp inhale — band-passed noise, rising
      add(ct, 0.34, (tt, p) => {
        let v = 0, st = 0;
        for (let q = 0; q < 7; q++) { const n = noise(); st += 0.34 * (n - st); v += st; }
        return v * (0.4 + 0.6 * p) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.2;
      }, 0.46, 0);
    },
    sigh: (ct) => {        // relief exhale — falling
      add(ct, 0.9, (tt, p) => {
        let v = 0, st = 0;
        for (let q = 0; q < 7; q++) { const n = noise(); st += 0.32 * (n - st); v += st; }
        return v * (0.7 - 0.5 * p) * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.11;
      }, 0.4, 0);
    },
    paper: (ct) => {       // the rule card typewriter ticks
      for (let k = 0; k < 9; k++) {
        add(ct + k * 0.085, 0.05, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 2100 * tt) * 0.5) * Math.exp(-p * 50) * 0.075, 0.4, 0);
      }
    },
    pop: (ct) => {         // a corner number pops: tick + 2.4 kHz ping
      add(ct, 0.05, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 1400 * tt) * 0.5) * Math.exp(-p * 55) * 0.1, 0.45, 0);
      add(ct + 0.02, 0.24, (tt, p) => Math.sin(TAU * 2400 * tt) * Math.exp(-p * 17) * 0.075, 0.42, 0);
    },
    popRed: (ct) => {      // the 5 ? — the same pop, wrong: added sub thud
      add(ct, 0.05, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 1400 * tt) * 0.5) * Math.exp(-p * 55) * 0.1, 0.45, 0);
      add(ct + 0.02, 0.24, (tt, p) => Math.sin(TAU * 2400 * tt) * Math.exp(-p * 17) * 0.075, 0.42, 0);
      add(ct, 0.5, (tt, p) => Math.sin(TAU * (58 - 22 * p) * tt) * Math.exp(-p * 8) * 0.16, 0.5, 0);
    },
    sitdown: (ct) => {     // mattress + fabric
      add(ct, 0.4, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return (v * 0.45 + Math.sin(TAU * (110 - 40 * p) * tt) * 0.1) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.09;
      }, 0.4, 0);
    },
    steps: (ct, c) => {    // bare feet on wood boards — far = muffled
      const n = (c && c.n) || 4, iv = (c && c.iv) || 0.42, far = (c && c.far) || 0;
      for (let k = 0; k < n; k++) {
        add(ct + k * iv + rnd() * 0.03, 0.16, (tt, p) => {
          const env = Math.exp(-p * 15);
          const lp0 = far ? 0.35 : 1;
          return (Math.sin(TAU * (92 - 30 * p) * tt) * 0.5 + noise() * 0.3 * lp0) * env * 0.4 * (far ? 0.55 : 1);
        }, 0.3, (k % 2 ? 0.1 : -0.1) + (far ? (rnd() - 0.5) * 0.3 : 0));
      }
    },
    kneel: (ct) => {       // both knees hitting the boards
      add(ct, 0.3, (tt, p) => (Math.sin(TAU * 95 * tt) * 0.5 + noise() * 0.3) * Math.exp(-p * 14) * 0.1, 0.4, -0.08);
      add(ct + 0.18, 0.3, (tt, p) => (Math.sin(TAU * 88 * tt) * 0.5 + noise() * 0.3) * Math.exp(-p * 14) * 0.1, 0.4, 0.08);
    },
    stand: (ct) => {       // rising: fabric + a board relief creak
      add(ct, 0.45, (tt, p) => {
        const f = 190 - 90 * p;
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.4 * (n - st); v += st; }
        return (v * 0.4 + Math.sin(TAU * f * tt) * 0.05) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.08;
      }, 0.38, 0);
    },
    turn: (ct) => {        // a fast turn: fabric whip
      add(ct, 0.26, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * 0.11;
      }, 0.4, 0);
    },
    tape: (ct) => {        // white tape: rip then slap onto the boards
      add(ct, 0.5, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.min(1, p * 5) * (1 - p) * 0.12;
      }, 0.4, 0);
      add(ct + 0.42, 0.12, (tt, p) => (noise() * 0.55 + Math.sin(TAU * 900 * tt) * 0.4) * Math.exp(-p * 34) * 0.13, 0.44, 0);
    },
    tapeMeasure: (ct) => { // the zip: a rising ratchet buzz
      add(ct, 0.55, (tt, p) => {
        const f = 900 + 1400 * p;
        const rat = Math.sin(TAU * 47 * tt) > 0 ? 1 : 0.2;
        return (Math.sin(TAU * f * tt) * 0.35 + noise() * 0.18) * rat * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.1;
      }, 0.42, 0);
    },
    shove: (ct) => {       // strain: a grunt + shoes scraping the boards
      add(ct, 0.7, (tt, p) => {
        const f0 = 96 - 14 * p;
        const g = Math.sin(Math.PI * Math.min(1, p * 1.1));
        return (Math.sin(TAU * f0 * tt) * 0.4 + Math.sin(TAU * f0 * 2.2 * tt) * 0.2) * g * 0.12;
      }, 0.46, 0);
      add(ct + 0.05, 0.6, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 6; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * 0.07;
      }, 0.36, 0);
    },
    unease: (ct) => {      // something is wrong: a low swell
      add(ct, 2.6, (tt, p) => Math.sin(TAU * (66 + 8 * p) * tt) * Math.sin(Math.PI * Math.min(1, p)) * 0.07, 0.42, 0);
    },
    capOff: (ct) => {      // marker cap: hard plastic click
      add(ct, 0.06, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 2600 * tt) * 0.5) * Math.exp(-p * 60) * 0.11, 0.45, 0);
    },
    marker: (ct) => {      // writing on the wall: FM squeak, close
      add(ct, 1.7, (tt, p) => {
        const f = 1900 + 700 * Math.sin(TAU * 4.1 * tt) * (1 - p * 0.4);
        let v = 0, st = 0;
        for (let q = 0; q < 7; q++) { const n2 = noise(); st += 0.4 * (n2 - st); v += st; }
        return (Math.sin(TAU * f * tt) * 0.08 + v * 0.5) * (0.5 + 0.5 * Math.abs(Math.sin(TAU * 7 * tt))) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.1;
      }, 0.44, 0);
    },
    grind: (ct) => {       // THE wall splitting: low saw + falling rubble noise, 2 s
      add(ct, 2.0, (tt, p) => {
        const saw = 2 * ((45 * (1 - 0.15 * p) * tt) % 1) - 1;
        let v = 0, st = 0;
        for (let q = 0; q < 7; q++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return (saw * 0.3 + v * 0.5 + Math.sin(TAU * 31 * tt) * 0.12) * Math.min(1, p * 12) * Math.min(1, (1 - p) * 3) * 0.2;
      }, 0.5, 0);
    },
    breathDark: (ct) => {  // one wet inhale from inside the crease
      add(ct, 1.7, (tt, p) => {
        let v = 0, st = 0;
        for (let q = 0; q < 9; q++) { const n = noise(); st += 0.3 * (n - st); v += st; }
        const trem = 0.55 + 0.45 * Math.sin(TAU * 19 * tt);
        return v * trem * Math.pow(Math.min(1, p * 1.6), 2) * Math.min(1, (1 - p) * 2.4) * 0.3;
      }, 0.5, 0);
    },
    thump: (ct, c) => {    // something heavy, one room away: sub 60 Hz
      const far = (c && c.far) || 0;
      add(ct, 0.5, (tt, p) => (Math.sin(TAU * (60 - 24 * p) * tt) * 0.9 + noise() * 0.16) * Math.exp(-p * 7) * (far ? 0.7 : 1) * 0.2, 0.48, 0);
    },
    phonePlace: (ct) => {  // phone set on the tripod: soft tap + tripod tick
      add(ct, 0.08, (tt, p) => (noise() * 0.4 + Math.sin(TAU * 1300 * tt) * 0.4) * Math.exp(-p * 45) * 0.09, 0.4, 0.05);
      add(ct + 0.1, 0.06, (tt, p) => Math.sin(TAU * 2200 * tt) * Math.exp(-p * 55) * 0.05, 0.36, 0.05);
    },
    recBeep: (ct) => {     // REC starts: one short 1200 Hz beep
      add(ct, 0.16, (tt, p) => Math.sin(TAU * 1200 * tt) * Math.min(1, p * 40) * Math.min(1, (1 - p) * 8) * 0.09, 0.42, 0.1);
    },
    phonePick: (ct) => {   // phone off the tripod: clack + glass tap
      add(ct, 0.09, (tt, p) => (noise() * 0.5 + Math.sin(TAU * 1900 * tt) * 0.5) * Math.exp(-p * 45) * 0.11, 0.44, 0.05);
    },
    phoneTone: (ct) => {   // the phone waking: short two-tone
      add(ct, 0.14, (tt, p) => Math.sin(TAU * 1046 * tt) * Math.min(1, p * 30) * Math.min(1, (1 - p) * 8) * 0.07, 0.4, 0.1);
      add(ct + 0.16, 0.14, (tt, p) => Math.sin(TAU * 1318 * tt) * Math.min(1, p * 30) * Math.min(1, (1 - p) * 8) * 0.07, 0.4, 0.1);
    },
    phoneUI: (ct) => {     // playback UI: soft ticks
      for (const dt of [0, 0.12, 0.26]) {
        add(ct + dt, 0.05, (tt, p) => (noise() * 0.4 + Math.sin(TAU * 1700 * tt) * 0.5) * Math.exp(-p * 55) * 0.07, 0.4, 0.08);
      }
    },
    drop: (ct) => {        // the phone hits the desk, bounces once
      add(ct, 0.1, (tt, p) => (noise() * 0.55 + Math.sin(TAU * 1400 * tt) * 0.45) * Math.exp(-p * 40) * 0.14, 0.46, 0.06);
      add(ct + 0.19, 0.08, (tt, p) => (noise() * 0.45 + Math.sin(TAU * 1150 * tt) * 0.4) * Math.exp(-p * 50) * 0.07, 0.42, 0.06);
    },
    flashPick: (ct) => {   // metal flashlight off the nightstand: clink
      add(ct, 0.12, (tt, p) => (Math.sin(TAU * 2900 * tt) * 0.5 + noise() * 0.3) * Math.exp(-p * 34) * 0.08, 0.4, 0);
      add(ct + 0.07, 0.1, (tt, p) => Math.sin(TAU * (2200 - 600 * p) * tt) * Math.exp(-p * 36) * 0.05, 0.38, 0);
    },
    flashClick: (ct) => {  // the switch: hard mechanical click, then the beam hum
      add(ct, 0.06, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 2300 * tt) * 0.5) * Math.exp(-p * 55) * 0.13, 0.46, 0);
      add(ct + 0.05, 1.2, (tt, p) => Math.sin(TAU * 118 * tt) * (1 - p) * 0.012, 0.3, 0);
    },
    revealSting: (ct) => { // what the beam finds: detuned sines, 2 s, no drum
      add(ct, 2.0, (tt, p) => (Math.sin(TAU * 110 * tt) + Math.sin(TAU * 113 * tt) * 0.9
        + Math.sin(TAU * 220.7 * tt) * 0.25) * Math.min(1, p * 5) * Math.min(1, (1 - p) * 2.5) * 0.1, 0.5, 0);
    },
    stumble: (ct) => {     // two uneven backward steps
      add(ct, 0.15, (tt, p) => (Math.sin(TAU * 100 * tt) * 0.5 + noise() * 0.3) * Math.exp(-p * 16) * 0.14, 0.42, -0.1);
      add(ct + 0.31, 0.15, (tt, p) => (Math.sin(TAU * 92 * tt) * 0.5 + noise() * 0.3) * Math.exp(-p * 16) * 0.16, 0.42, 0.12);
    },
    heart150: (ct) => {    // 150 bpm: six fast thumps
      for (let k = 0; k < 6; k++) {
        add(ct + k * 0.4, 0.22, (tt, p) => Math.sin(TAU * (56 - 16 * p) * tt) * Math.exp(-p * 12) * 0.15, 0.5, 0);
      }
    },
    stretch: (ct) => {     // arms stretching: body creak
      add(ct, 0.8, (tt, p) => {
        const f = 260 - 120 * p + 40 * Math.sin(TAU * 6.3 * tt);
        return (Math.sin(TAU * f * tt) * 0.4 + Math.sin(TAU * f * 2.7 * tt) * 0.15) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.06;
      }, 0.36, 0);
    },
    eyeContact: (ct) => {  // the new one looks at you: a faint 3.2 kHz tone fades in
      add(ct, 1.6, (tt, p) => Math.sin(TAU * 3200 * tt) * Math.min(1, p * 2.2) * Math.min(1, (1 - p) * 3) * 0.035, 0.4, 0);
    },
    slam: (ct) => {        // THE flaps shut: sub drop + drywall crack
      add(ct, 0.8, (tt, p) => (Math.sin(TAU * (52 - 20 * p) * tt) * 0.95 + noise() * 0.3) * Math.exp(-p * 6), 0.52, 0);
      add(ct + 0.01, 0.35, (tt, p) => (Math.sin(TAU * (460 - 280 * p) * tt) * 0.4 + noise() * 0.35) * Math.exp(-p * 12) * 0.11, 0.46, 0);
    },
    glitchErr: (ct) => {   // the ERROR card: bit-crushed corruption buzz
      add(ct, 0.45, (tt, p) => {
        const f = 280 + Math.floor(Math.sin(tt * 85) * 4) * 360;
        const crush = Math.sign(Math.sin(TAU * f * tt)) * (Math.floor(Math.abs(Math.sin(TAU * f * tt)) * 6) / 6);
        return (crush * 0.25 + noise() * 0.3) * Math.min(1, p * 10) * Math.exp(-p * 6) * 0.15;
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
  window.__CORNaudio = {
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
