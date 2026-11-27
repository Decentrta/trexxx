// THE HIJACKED SIGNAL — house audio. Beds (mains hum, static bed, tape-deck
// flutter, dread drone, low rumble, heartbeat) + cues (switch click, static
// burst, cup clatter, switch clunk, spark zap, whispers, hijacker voice,
// dragging steps, thump, dial clicks, tape play, argue clip, mic pickup,
// feedback squeal, confession sobs, glitched laugh, breath, gasp, sigh,
// door hiss, soft steps, manager voice, door shut, car door, engine start,
// belt click, single heartbeat, sting).
(function () {
  const TAU = Math.PI * 2;
  function rng(seed) { let a = seed | 0; return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const limit = v => v > 1 ? 1 : v < -1 ? -1 : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  function atLerp(kfs, t, base) {
    if (kfs == null || !kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], (t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    }
    return kfs[kfs.length - 1][1];
  }

  function synth(S, sr) {
    sr = sr || 44100;
    const dur = S.duration;
    const N = Math.floor(sr * dur);
    const out = new Float32Array(N);
    const rnd = rng(6113);
    const A = S.audio || {};

    let white = 0, humLp = 0, statLp = 0, rumLp = 0, rumLp2 = 0, brown = 0;
    let mainsPh = 0, dronePh = 0;
    let nextBeat = Infinity, beatEnv = 0, hbRate = 1;
    const hbWins = A.heartbeat || [];
    let nextTick = 0.4, tickEnv = 0, tickF = 2100;

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const w = rnd() * 2 - 1;
      white = w;
      // mains hum
      mainsPh += TAU * 120 / sr;
      const hv = atLerp(A.hum, t, 0);
      const buzz = Math.sin(mainsPh) * 0.5 + Math.sin(mainsPh * 2) * 0.2 + Math.sin(mainsPh * 3.02) * 0.09;
      humLp += 0.02 * (w - humLp);
      const humS = (buzz * 1.05 + (w - humLp) * 0.08) * hv * 0.5;
      // static bed — the board is never fully quiet
      const sv = atLerp(A.stat, t, 0);
      statLp += 0.28 * (w - statLp);
      const statS = ((w - statLp) * 0.85 + statLp * 0.35) * sv * 0.5;
      // tape-deck flutter: soft periodic ticks + hiss (the movie keeps rolling)
      const fv = atLerp(A.flutter, t, 0);
      if (fv > 0.02 && t >= nextTick) { tickEnv = 1; tickF = 1600 + rnd() * 1400; nextTick = t + 0.11 + rnd() * 0.05; }
      tickEnv *= Math.pow(0.000008, 1 / sr);
      const flutS = (tickEnv * Math.sin(TAU * tickF * t) * 0.11 + (w - statLp) * 0.05) * fv;
      // dread drone
      brown = (brown + 0.015 * w) * 0.998;
      const dv = atLerp(A.drone, t, 0);
      dronePh += TAU / sr;
      const drone = (Math.sin(TAU * 36 * t) * 0.5 + Math.sin(TAU * 54 * t + Math.sin(t * 0.43) * 1.4) * 0.26) * (0.72 + 0.28 * Math.sin(dronePh * 0.5));
      // low rumble (dragging steps, the building itself)
      const rvl = atLerp(A.rumble, t, 0);
      rumLp += 0.012 * (brown * 6 - rumLp);
      rumLp2 += 0.004 * (rumLp - rumLp2);
      const rumS = (rumLp2 * 2.2 + rumLp * 0.8) * rvl * 1.4;
      // heartbeat
      for (const hwin of hbWins) {
        if (t >= hwin[0] && t < hwin[1] && (nextBeat === Infinity || t >= nextBeat || nextBeat < hwin[0] || nextBeat > hwin[1])) {
          beatEnv = 1; hbRate = hwin[2]; nextBeat = t + 0.95 / hbRate;
        }
      }
      if (t >= nextBeat) { beatEnv = 1; nextBeat += 0.95 / hbRate; }
      beatEnv *= Math.pow(0.00008, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(TAU * 52 * t) * 0.5;
      out[i] = humS + statS + flutS + drone * dv * 0.9 + rumS + beat;
    }

    const add = (start, len, fn) => {
      const s0 = Math.floor(start * sr), n = Math.floor(len * sr);
      for (let j = 0; j < n; j++) {
        const idx = s0 + j; if (idx < 0 || idx >= N) continue;
        out[idx] += fn(j / sr, j / n);
      }
    };
    const noise = () => rnd() * 2 - 1;

    for (const [ct, kind] of A.cues || []) {
      if (kind === 'switchClick') {
        add(ct, 0.06, tt => limit(Math.sin(TAU * 2500 * tt) * Math.exp(-tt * 130) * 0.3));
        add(ct + 0.05, 0.07, tt => limit(Math.sin(TAU * 1400 * tt) * Math.exp(-tt * 90) * 0.22));
      }
      else if (kind === 'staticBurst') {
        add(ct, 0.55, (tt, p) => limit(noise() * (0.65 * Math.exp(-tt * 9) + 0.18 * Math.sin(Math.PI * p)) * 0.55));
        add(ct, 0.5, tt => limit(Math.sin(TAU * 96 * tt) * Math.exp(-tt * 6) * 0.22));
      }
      else if (kind === 'cupClatter') {
        add(ct, 0.16, tt => limit(Math.sin(TAU * 1850 * tt) * Math.exp(-tt * 40) * 0.26 + noise() * Math.exp(-tt * 46) * 0.16));
        add(ct + 0.13, 0.2, tt => limit(Math.sin(TAU * 1320 * tt) * Math.exp(-tt * 34) * 0.2 + Math.sin(TAU * 2400 * tt) * Math.exp(-tt * 40) * 0.1));
        add(ct + 0.34, 0.3, tt => limit((noise() * 0.3 + Math.sin(TAU * 620 * tt) * 0.25) * Math.exp(-tt * 16) * 0.3));
      }
      else if (kind === 'switchClunk') {
        add(ct, 0.14, tt => limit(Math.sin(TAU * 130 * tt) * Math.exp(-tt * 26) * 0.5 + noise() * Math.exp(-tt * 60) * 0.2));
        add(ct + 0.1, 0.09, tt => limit(Math.sin(TAU * 1900 * tt) * Math.exp(-tt * 100) * 0.22));
      }
      else if (kind === 'sparkZap') {
        for (let k = 0; k < 7; k++) {
          add(ct + k * 0.045 + rnd() * 0.02, 0.05, tt => limit(noise() * Math.exp(-tt * 90) * 0.4 + Math.sin(TAU * (2800 + rnd() * 2400) * tt) * Math.exp(-tt * 80) * 0.24));
        }
        add(ct + 0.3, 0.5, (tt, p) => limit((noise() * 0.4 + Math.sin(TAU * 210 * tt) * 0.3) * Math.exp(-tt * 7) * (1 - p) * 0.4));
      }
      else if (kind === 'whisperN') {
        add(ct, 1.35, tt => {
          const syl = 0.55 + 0.45 * Math.sin(TAU * 5.2 * tt + Math.sin(tt * 13) * 1.3);
          return limit((noise() * 0.6 * Math.max(0, syl)) * Math.sin(Math.PI * Math.min(1, tt / 1.35)) * 0.34);
        });
      }
      else if (kind === 'hijVoice') {
        add(ct, 1.5, tt => {
          const f = 92 + 14 * Math.sin(TAU * 1.3 * tt) + 7 * Math.sin(TAU * 7.7 * tt);
          const syl = 0.5 + 0.5 * Math.sin(TAU * 4.6 * tt + Math.sin(tt * 9.1) * 1.7);
          const raw = Math.tanh((Math.sin(TAU * f * tt) * 1.5 + Math.sin(TAU * f * 2.01 * tt) * 0.5) * 2.2);
          const crushed = Math.round(raw * 5) / 5;
          return limit((crushed * 0.62 + noise() * 0.16) * Math.max(0, syl) * Math.sin(Math.PI * Math.min(1, tt / 1.5)) * 0.5);
        });
      }
      else if (kind === 'dragStep') {
        add(ct, 0.55, tt => limit((noise() * 0.42 + Math.sin(TAU * 58 * tt) * 0.4) * Math.sin(Math.PI * Math.min(1, tt / 0.55)) * 0.4));
        add(ct + 0.42, 0.4, tt => limit((noise() * 0.3 + Math.sin(TAU * 49 * tt) * 0.35) * Math.exp(-tt * 9) * 0.34));
      }
      else if (kind === 'thump') {
        add(ct, 0.3, tt => limit(Math.sin(TAU * (95 - 40 * tt) * tt) * Math.exp(-tt * 17) * 0.6 + noise() * Math.exp(-tt * 60) * 0.12));
      }
      else if (kind === 'dialClick') {
        for (let k = 0; k < 9; k++) {
          add(ct + k * 0.085, 0.045, tt => limit(Math.sin(TAU * (1700 + 90 * k) * tt) * Math.exp(-tt * 150) * 0.24));
        }
      }
      else if (kind === 'tapePlay') {
        add(ct, 0.12, tt => limit(Math.sin(TAU * 2200 * tt) * Math.exp(-tt * 90) * 0.26));
        add(ct + 0.1, 1.2, tt => limit((noise() * 0.12 + Math.sin(TAU * 3100 * tt) * 0.012) * Math.min(1, tt * 3) * 0.5));
      }
      else if (kind === 'argueClip') {
        for (let k = 0; k < 7; k++) {
          const t0 = ct + k * 0.42, len = 0.22 + rnd() * 0.2;
          const f = 128 + (k % 2) * 34 + rnd() * 12;
          add(t0, len, (tt, p) => {
            const v = Math.tanh((Math.sin(TAU * f * tt) * 0.9 + Math.sin(TAU * f * 2.4 * tt) * 0.4 + noise() * 0.18) * 1.8);
            return limit(v * Math.sin(Math.PI * p) * 0.3);
          });
        }
        add(ct, 3.0, tt => limit(noise() * 0.05 * Math.min(1, tt * 2)));
      }
      else if (kind === 'thud') {
        add(ct, 0.45, tt => limit(Math.sin(TAU * (70 - 26 * tt) * tt) * Math.exp(-tt * 10) * 0.7 + noise() * Math.exp(-tt * 34) * 0.16));
      }
      else if (kind === 'micPickup') {
        add(ct, 0.09, tt => limit(Math.sin(TAU * 1050 * tt) * Math.exp(-tt * 110) * 0.3 + noise() * Math.exp(-tt * 90) * 0.2));
        add(ct + 0.14, 0.24, tt => limit((noise() * 0.32 + Math.sin(TAU * 780 * tt) * 0.2) * Math.exp(-tt * 24) * 0.3));
      }
      else if (kind === 'feedback') {
        add(ct, 1.5, (tt, p) => {
          const f = 2300 + 1250 * p;
          return limit((Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 1.5 * tt) * 0.22 + noise() * 0.1) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.34);
        });
      }
      else if (kind === 'confessSob') {
        for (let k = 0; k < 4; k++) {
          add(ct + k * 0.78, 0.62, (tt, p) => {
            const f = 168 - 66 * p + 9 * Math.sin(TAU * 11 * tt);
            const v = Math.tanh((Math.sin(TAU * f * tt) * 0.85 + Math.sin(TAU * f * 2.02 * tt) * 0.32 + noise() * 0.14) * 1.7);
            return limit(v * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.36);
          });
        }
      }
      else if (kind === 'glitchLaugh') {
        for (let k = 0; k < 9; k++) {
          if (rnd() < 0.24) continue;
          add(ct + k * 0.16, 0.13, (tt, p) => {
            const f = 118 - 30 * p;
            return limit((Math.tanh(Math.sin(TAU * f * tt) * 2.4) * 0.6 + noise() * 0.22) * Math.sin(Math.PI * p) * 0.34);
          });
        }
      }
      else if (kind === 'breath') {
        add(ct, 1.25, tt => limit(noise() * 0.5 * Math.sin(Math.PI * Math.min(1, tt / 1.25)) * (0.7 + 0.3 * Math.sin(TAU * 3.1 * tt)) * 0.3));
      }
      else if (kind === 'gasp') {
        add(ct, 0.42, tt => limit((noise() * 0.6 + Math.sin(TAU * (700 + 900 * tt) * tt) * 0.16) * Math.exp(-tt * 5.5) * 0.34));
      }
      else if (kind === 'sigh') {
        add(ct, 1.6, tt => limit((noise() * 0.34 + Math.sin(TAU * (240 - 130 * tt / 1.6) * tt) * 0.14) * Math.exp(-tt * 2.1) * 0.3));
      }
      else if (kind === 'doorHis') {
        add(ct, 0.85, tt => limit(noise() * 0.4 * Math.exp(-tt * 3.4) * 0.34 + Math.sin(TAU * 5200 * tt) * Math.exp(-tt * 4) * 0.05));
        add(ct + 0.6, 0.1, tt => limit(Math.sin(TAU * 900 * tt) * Math.exp(-tt * 90) * 0.2));
      }
      else if (kind === 'stepS') {
        add(ct, 0.22, tt => limit((noise() * 0.24 + Math.sin(TAU * 84 * tt) * 0.3) * Math.exp(-tt * 26) * 0.32));
      }
      else if (kind === 'managerVoice') {
        add(ct, 1.9, tt => {
          const f = 132 + 16 * Math.sin(TAU * 1.8 * tt);
          const syl = 0.5 + 0.5 * Math.sin(TAU * 5.6 * tt + Math.sin(tt * 7.3) * 1.9);
          const v = Math.tanh((Math.sin(TAU * f * tt) * 0.85 + Math.sin(TAU * f * 2.5 * tt) * 0.38) * 1.7);
          return limit((v * 0.6 + noise() * 0.06) * Math.max(0, syl) * Math.sin(Math.PI * Math.min(1, tt / 1.9)) * 0.4);
        });
      }
      else if (kind === 'doorShut') {
        add(ct, 0.2, tt => limit(Math.sin(TAU * 105 * tt) * Math.exp(-tt * 24) * 0.55 + noise() * Math.exp(-tt * 55) * 0.2));
        add(ct + 0.16, 0.09, tt => limit(Math.sin(TAU * 1500 * tt) * Math.exp(-tt * 110) * 0.22));
      }
      else if (kind === 'carDoor') {
        add(ct, 0.26, tt => limit(Math.sin(TAU * (140 - 55 * tt) * tt) * Math.exp(-tt * 15) * 0.55 + noise() * Math.exp(-tt * 30) * 0.18));
        add(ct + 0.2, 0.24, tt => limit(Math.sin(TAU * 88 * tt) * Math.exp(-tt * 15) * 0.35));
      }
      else if (kind === 'engineStart') {
        add(ct, 0.9, tt => {
          const f = 34 + 92 * Math.min(1, tt / 0.55);
          return limit((Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 2.7 * tt) * 0.2 + noise() * 0.16) * Math.min(1, tt * 8) * 0.4);
        });
        add(ct + 0.9, 2.2, tt => {
          const idle = 46 + 5 * Math.sin(TAU * 1.7 * tt);
          return limit((Math.sin(TAU * idle * tt) * 0.34 + Math.sin(TAU * idle * 2.6 * tt) * 0.14 + noise() * 0.07) * Math.min(1, tt * 4) * 0.3);
        });
      }
      else if (kind === 'beltClick') {
        add(ct, 0.07, tt => limit(Math.sin(TAU * 2100 * tt) * Math.exp(-tt * 140) * 0.26));
        add(ct + 0.1, 0.12, tt => limit(Math.sin(TAU * 1300 * tt) * Math.exp(-tt * 70) * 0.2 + noise() * Math.exp(-tt * 80) * 0.12));
      }
      else if (kind === 'heartbeatS') {
        add(ct, 0.28, tt => limit(Math.sin(TAU * 54 * tt) * Math.exp(-tt * 16) * 0.6));
        add(ct + 0.34, 0.3, tt => limit(Math.sin(TAU * 47 * tt) * Math.exp(-tt * 13) * 0.42));
      }
      else if (kind === 'sting') {
        add(ct, 2.6, (tt, p) => {
          const clus = Math.sin(TAU * 55 * tt) + Math.sin(TAU * 58.3 * tt) + Math.sin(TAU * 62.1 * tt) + Math.sin(TAU * 110.7 * tt) * 0.5;
          return limit((clus * 0.32 + noise() * 0.22) * Math.exp(-tt * 1.7) * 0.5);
        });
      }
      else if (kind === 'wiperSwish') {
        add(ct, 0.55, (tt, p) => {
          const env = Math.sin(Math.PI * Math.min(1, tt / 0.55));
          const sweep = 0.6 + 0.4 * Math.sin(TAU * 1.2 * tt);
          return limit(noise() * env * sweep * 0.3);
        });
      }
      else if (kind === 'paperRustle') {
        for (let k = 0; k < 5; k++) {
          add(ct + k * 0.07, 0.09, tt => limit(noise() * Math.sin(Math.PI * tt / 0.09) * 0.28));
        }
      }
      else if (kind === 'brakeSqueal') {
        add(ct, 1.1, (tt, p) => {
          const f = 1900 + 500 * Math.sin(TAU * 3.1 * tt);
          return limit((Math.sin(TAU * f * tt) * 0.4 + noise() * 0.1) * Math.min(1, tt * 22) * Math.exp(-tt * 1.9) * 0.45);
        });
      }
      else if (kind === 'melody') {
        const notes = [659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25];
        const beats = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
        for (let k = 0; k < notes.length; k++) {
          const f = notes[k], lt = beats[k];
          add(ct + lt, 0.9, tt => limit(Math.sin(TAU * f * tt) * Math.exp(-tt * 4.5) * 0.16 + Math.sin(TAU * f * 2 * tt) * Math.exp(-tt * 6) * 0.06));
        }
      }
      else if (kind === 'childVoice') {
        const f = 210 + rnd() * 40;
        add(ct, 1.3, (tt, p) => {
          const syl = 0.55 + 0.45 * Math.sin(TAU * 5.4 * tt + Math.sin(tt * 11) * 1.4);
          return limit((Math.sin(TAU * f * tt) * 0.7 + Math.sin(TAU * f * 2.4 * tt) * 0.25) * Math.max(0, syl) * Math.sin(Math.PI * Math.min(1, tt / 1.3)) * 0.4);
        });
      }
      else if (kind === 'fuelDing') {
        add(ct, 0.4, tt => limit(Math.sin(TAU * 880 * tt) * Math.exp(-tt * 11) * 0.3));
        add(ct + 0.42, 0.5, tt => limit(Math.sin(TAU * 1318 * tt) * Math.exp(-tt * 8) * 0.28));
      }
      else if (kind === 'engineRev') {
        add(ct, 1.6, (tt, p) => {
          const rpm = 42 + 74 * Math.min(1, tt / 1.2);
          const wob = Math.sin(TAU * (rpm * 2.03) * tt) * 0.4;
          return limit((Math.sin(TAU * rpm * tt) * 0.6 + wob + noise() * 0.14) * Math.min(1, tt * 6) * 0.5);
        });
      }
      else if (kind === 'engineSputter') {
        for (let k = 0; k < 7; k++) {
          const ch = ct + k * (0.28 + k * 0.11);
          const amp = 0.5 * (1 - k / 8);
          add(ch, 0.24, tt => limit((Math.sin(TAU * (34 + k * 4) * tt) * 0.7 + noise() * 0.3) * Math.exp(-tt * 13) * amp));
        }
      }
      else if (kind === 'bangGlass') {
        add(ct, 0.34, tt => limit((Math.sin(TAU * (120 - 55 * tt) * tt) * 0.55 + noise() * Math.exp(-tt * 40) * 0.4) * Math.exp(-tt * 10) * 0.6));
        add(ct, 0.12, tt => limit(Math.sin(TAU * 2600 * tt) * Math.exp(-tt * 70) * 0.2));
      }
      else if (kind === 'glassCrack') {
        for (let k = 0; k < 9; k++) {
          const cr = ct + k * 0.09 + rnd() * 0.05;
          add(cr, 0.1, tt => limit((noise() * 0.9 + Math.sin(TAU * (3000 + rnd() * 2500) * tt) * 0.3) * Math.exp(-tt * 55) * 0.42));
        }
      }
      else if (kind === 'birdsDawn') {
        for (let k = 0; k < 10; k++) {
          const f = 2400 + rnd() * 1800, lt = k * 0.55 + rnd() * 0.4;
          add(ct + lt, 0.22, tt => limit(Math.sin(TAU * f * tt + Math.sin(TAU * 22 * tt) * 2.4) * Math.sin(Math.PI * tt / 0.22) * 0.14));
        }
      }
      else if (kind === 'laughRelief') {
        for (let k = 0; k < 4; k++) {
          add(ct + k * 0.36, 0.3, tt => limit(Math.sin(TAU * (150 + k * 14) * tt) * Math.max(0, Math.sin(TAU * 6 * tt)) * Math.exp(-tt * 6) * 0.3 + noise() * Math.exp(-tt * 8) * 0.06));
        }
      }
      else if (kind === 'doorCreak') {
        add(ct, 1.4, (tt, p) => {
          const f = 190 + 130 * Math.sin(TAU * 0.9 * tt) * (1 - tt / 1.4);
          return limit((Math.sin(TAU * f * tt) * 0.4 + Math.sin(TAU * f * 2.7 * tt) * 0.15 + noise() * 0.05) * Math.min(1, tt * 4) * 0.4);
        });
      }
    }

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      out[i] = Math.tanh(out[i] * 1.12) * 0.88 * Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 1.5);
    }
    return out;
  }

  function toWav(samples, sr) {
    const n = samples.length;
    const buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE');
    ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint32(32, 2, true); dv.setUint16(34, 16, true);
    ws(36, 'data'); dv.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const v = Math.max(-32768, Math.min(32767, samples[i] * 32767)); dv.setInt16(44 + i * 2, v, true); }
    return Buffer.from(buf);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { synth, toWav };
  if (typeof window !== 'undefined') {
    let actx = null, node = null;
    window.__UWaudio = {
      get playing() { return !!node; },
      start(S) {
        this.stop();
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        const raw = synth(S, 44100);
        const buf = actx.createBuffer(1, raw.length, 44100);
        buf.getChannelData(0).set(raw);
        node = actx.createBufferSource(); node.buffer = buf;
        const g = actx.createGain(); g.gain.value = 0.9;
        node.connect(g); g.connect(actx.destination); node.start();
      },
      stop() { if (node) { try { node.stop(); } catch (e) {} node = null; } },
    };
  }
})();
