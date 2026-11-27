// THE UNRELIABLE WITNESS — house audio. Beds (mains hum, wind gusts, tape hiss,
// fire crackle, dread drone, low rumble, heartbeat) + cues (tape click, twig snap,
// leaf steps, gurgling scream, tape rewind, warped tape laugh, chair scrape,
// door slam + lock, steps, breath, gasp, paper slide + rustle, flicker buzz,
// thud, run steps, whoosh, sting).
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
    const rnd = rng(4173);
    const A = S.audio || {};

    let white = 0, windLp = 0, windLp2 = 0, rainLp = 0, brown = 0, humLp = 0, rumLp = 0, rumLp2 = 0;
    let mainsPh = 0, gustPh = 0, tapeLp = 0, fireRoarLp = 0;
    let nextPop = 0.3, popEnv = 0, popF = 2600;
    let nextBeat = Infinity, beatEnv = 0, hbRate = 1;
    const hbWins = A.heartbeat || [];
    let nextPatter = 0.2, patEnv = 0, patF = 3000;

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const w = rnd() * 2 - 1;
      white = w;
      // mains hum: 120Hz buzz + harmonics + airy hiss
      mainsPh += TAU * 120 / sr;
      const hv = atLerp(A.hum, t, 0);
      const buzz = Math.sin(mainsPh) * 0.5 + Math.sin(mainsPh * 2) * 0.22 + Math.sin(mainsPh * 3.02) * 0.1;
      humLp += 0.02 * (w - humLp);
      const humS = (buzz * 1.1 + (w - humLp) * 0.1) * hv * 0.5;
      // wind: low-passed noise, slow gust swells
      const wv = atLerp(A.wind, t, 0);
      gustPh += TAU / sr;
      const gust = 0.55 + 0.45 * Math.sin(gustPh * 0.19 + Math.sin(gustPh * 0.047) * 2.2);
      windLp += 0.006 * (w - windLp);
      windLp2 += 0.0018 * (windLp - windLp2);
      const windS = (windLp2 * 5.5 + windLp * 1.6) * wv * gust * 1.5;
      // rain: broadband hiss + sparse patter ticks
      const rv2 = atLerp(A.rain, t, 0);
      rainLp += 0.05 * (w - rainLp);
      const hiss = (w - rainLp) * rv2 * 0.34;
      if (rv2 > 0.05 && t >= nextPatter) { patEnv = 1; patF = 2400 + rnd() * 3600; nextPatter = t + 0.05 + rnd() * 0.22; }
      patEnv *= Math.pow(0.000006, 1 / sr);
      const rainS = hiss + patEnv * Math.sin(TAU * patF * t) * 0.09 * rv2;
      // dread drone
      brown = (brown + 0.015 * w) * 0.998;
      const dv = atLerp(A.drone, t, 0);
      const drone = (Math.sin(TAU * 38 * t) * 0.5 + Math.sin(TAU * 57 * t + Math.sin(t * 0.5) * 1.2) * 0.24) * (0.7 + 0.3 * Math.sin(t * 0.6));
      // low rumble (wolf weight, house shake)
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
      // tape hiss with wow/flutter (the recorder is the film's spine)
      const tvv = atLerp(A.tape, t, 0);
      tapeLp += 0.09 * (w - tapeLp);
      const flutter = Math.sin(TAU * (0.7 + 0.13 * Math.sin(t * 0.31)) * t) * 0.5 + 0.5;
      const tapeS = ((w - tapeLp) * 0.16 + Math.sin(TAU * 3000 * t) * 0.008) * tvv * (0.55 + 0.45 * flutter);
      // campfire: low roar + sparse crackle pops
      const fv2 = atLerp(A.fire, t, 0);
      fireRoarLp += 0.004 * (w - fireRoarLp);
      if (fv2 > 0.03 && t >= nextPop) { popEnv = 1; popF = 1800 + rnd() * 3400; nextPop = t + 0.03 + rnd() * 0.34 / Math.max(0.15, fv2); }
      popEnv *= Math.pow(0.000004, 1 / sr);
      const fireS = (fireRoarLp * 3.2 + Math.sin(TAU * 44 * t) * 0.05) * fv2 * 1.1 + popEnv * w * Math.sin(TAU * popF * t) * 0.22 * fv2;
      out[i] = humS + windS + rainS + tapeS + fireS + drone * dv * 0.9 + rumS + beat;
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
      if (kind === 'tapeClick') {
        add(ct, 0.06, tt => limit(Math.sin(TAU * 2400 * tt) * Math.exp(-tt * 110) * 0.3));
        add(ct + 0.055, 0.08, tt => limit(Math.sin(TAU * 1500 * tt) * Math.exp(-tt * 70) * 0.24));
      }
      else if (kind === 'twigSnap') {
        add(ct, 0.09, tt => limit(noise() * Math.exp(-tt * 55) * 0.5));
        add(ct + 0.015, 0.14, tt => limit(Math.sin(TAU * 320 * tt) * Math.exp(-tt * 30) * 0.4));
      }
      else if (kind === 'leafStep') {
        add(ct, 0.3, tt => limit((noise() * 0.5 * Math.exp(-tt * 24) + Math.sin(TAU * 68 * tt) * 0.4) * Math.exp(-tt * 15) * 0.42));
      }
      else if (kind === 'gurgleScream') {
        add(ct, 1.15, tt => {
          const p = tt / 1.15;
          const f = 880 - 560 * p + 40 * Math.sin(tt * 33);
          return limit((Math.sin(TAU * f * tt) * 0.55 + noise() * 0.3) * Math.sin(Math.PI * Math.min(1, p * 1.25)) * 0.5);
        });
        add(ct + 0.9, 1.1, tt => {
          const g = 0.5 + 0.5 * Math.sin(TAU * 15 * tt);
          return limit((Math.sin(TAU * 92 * tt) * 0.6 + noise() * 0.25) * g * Math.exp(-tt * 2.4) * 0.55);
        });
      }
      else if (kind === 'rewind') {
        add(ct, 1.7, tt => {
          const p = tt / 1.7;
          const f = 900 + 1500 * p + 130 * Math.sin(tt * 21);
          return limit((Math.sin(TAU * f * tt) * 0.3 + noise() * 0.1) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.4);
        });
      }
      else if (kind === 'tapeLaugh') {
        for (let k2 = 0; k2 < 6; k2++) {
          add(ct + k2 * 0.21, 0.19, (tt, p) => {
            const f = 118 - 26 * p;
            return limit(Math.tanh((Math.sin(TAU * f * tt) * 0.8 + Math.sin(TAU * f * 2.02 * tt) * 0.35) * 1.6) * Math.sin(Math.PI * p) * 0.4);
          });
        }
      }
      else if (kind === 'chairScrape') {
        add(ct, 0.55, tt => {
          const p = tt / 0.55;
          return limit((noise() * 0.4 * Math.sin(TAU * (380 - 190 * p) * tt) + Math.sin(TAU * (1350 - 480 * p) * tt) * 0.12) * Math.exp(-tt * 5) * 0.34);
        });
      }
      else if (kind === 'doorShut') {
        add(ct, 0.5, tt => limit(Math.sin(TAU * 58 * tt) * Math.exp(-tt * 16) * 0.85));
        add(ct, 0.16, tt => limit(noise() * Math.exp(-tt * 42) * 0.4));
      }
      else if (kind === 'doorLock') {
        add(ct, 0.05, tt => limit(Math.sin(TAU * 1900 * tt) * Math.exp(-tt * 120) * 0.32));
        add(ct + 0.09, 0.07, tt => limit(Math.sin(TAU * 1250 * tt) * Math.exp(-tt * 85) * 0.36));
        add(ct + 0.02, 0.16, tt => limit(noise() * Math.exp(-tt * 30) * 0.14));
      }
    }
    for (const [ct, kind] of A.cues || []) {
      if (kind === 'shovelDig') {
        add(ct, 0.35, tt => limit((Math.sin(TAU * 85 * tt) * 0.7 + noise() * 0.6 * Math.exp(-tt * 22)) * Math.exp(-tt * 13) * 0.62));
        add(ct + 0.06, 0.45, (tt, p) => limit(noise() * Math.sin(TAU * (1700 + 500 * Math.sin(p * 22)) * tt) * Math.exp(-tt * 7) * 0.2));
      }
      else if (kind === 'clunk') {
        add(ct, 0.3, tt => limit(Math.sin(TAU * 320 * tt) * Math.exp(-tt * 24) * 0.55));
        add(ct + 0.09, 0.35, tt => limit(Math.sin(TAU * 480 * tt) * Math.exp(-tt * 19) * 0.4));
        add(ct, 0.15, tt => limit(noise() * Math.exp(-tt * 55) * 0.2));
      }
      else if (kind === 'mudSquish') add(ct, 0.55, tt => {
        const f = 130 + 210 * Math.sin(tt * 21);
        const g = Math.min(1, tt * 9) * Math.exp(-tt * 5.5);
        return limit((noise() * 0.55 * Math.sin(TAU * f * tt) * 0.7 + noise() * 0.25) * g * 0.5);
      });
      else if (kind === 'stepS') add(ct, 0.4, tt => limit((Math.sin(TAU * 74 * tt) * 0.8 + noise() * 0.5 * Math.exp(-tt * 70)) * Math.exp(-tt * 17) * 0.6));
      else if (kind === 'woodStep') {
        add(ct, 0.32, tt => limit(Math.sin(TAU * 92 * tt) * Math.exp(-tt * 20) * 0.6));
        add(ct + 0.04, 0.5, tt => {
          const p = tt / 0.5;
          const f = 210 + 110 * Math.sin(p * 8.3);
          return limit(Math.sin(TAU * f * tt) * Math.exp(-tt * 9) * 0.13);
        });
      }
      else if (kind === 'doorCreak') add(ct, 1.3, tt => {
        const p = tt / 1.3;
        const f = 190 + 130 * Math.sin(p * 5.1) + 60 * Math.sin(p * 13.7);
        return limit((Math.sin(TAU * f * tt) * 0.5 + noise() * 0.08) * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.34);
      });
      else if (kind === 'doorHis') add(ct, 0.75, tt => limit(noise() * Math.exp(-tt * 5.5) * 0.22 * (0.6 + 0.4 * Math.sin(TAU * 90 * tt))));
      else if (kind === 'lightSwitch') {
        add(ct, 0.08, tt => limit(Math.sin(TAU * 2100 * tt) * Math.exp(-tt * 90) * 0.3));
        add(ct + 0.05, 0.1, tt => limit(Math.sin(TAU * 1400 * tt) * Math.exp(-tt * 60) * 0.24));
      }
      else if (kind === 'placeTick') add(ct, 0.22, tt => limit((Math.sin(TAU * 380 * tt) * 0.5 + noise() * 0.3 * Math.exp(-tt * 50)) * Math.exp(-tt * 24) * 0.42));
      else if (kind === 'bedCreak') add(ct, 0.9, tt => {
        const p = tt / 0.9;
        const f = 160 + 90 * Math.sin(p * 7.4);
        return limit((Math.sin(TAU * f * tt) * 0.45 + noise() * 0.09) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.3);
      });
      else if (kind === 'scratch') {
        for (let k = 0; k < 4; k++) add(ct + k * 0.14, 0.11, (tt, p) => {
          const f = 2600 + 900 * Math.sin(p * 26);
          return limit(noise() * Math.sin(TAU * f * tt) * Math.sin(Math.PI * Math.min(1, tt / 0.11)) * 0.2);
        });
      }
      else if (kind === 'gasp') add(ct, 0.45, (tt, p) => limit(noise() * Math.sin(TAU * (700 + 500 * p) * tt) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.3));
      else if (kind === 'paperSlide') add(ct, 0.8, tt => {
        const g = Math.min(1, tt * 5) * Math.exp(-tt * 4.2);
        return limit(noise() * Math.sin(TAU * (900 + 1500 * tt) * tt) * g * 0.24);
      });
      else if (kind === 'paperRustle') {
        for (let k = 0; k < 4; k++) add(ct + k * 0.09, 0.16, tt => limit(noise() * Math.sin(TAU * 2600 * tt) * Math.exp(-tt * 26) * 0.2));
      }
      else if (kind === 'heartbeatS') {
        add(ct, 0.3, tt => limit(Math.sin(TAU * 54 * tt) * Math.exp(-tt * 16) * 0.5));
        add(ct + 0.18, 0.3, tt => limit(Math.sin(TAU * 48 * tt) * Math.exp(-tt * 15) * 0.34));
      }
      else if (kind === 'flickerBuzz') add(ct, 0.4, tt => {
        const gate = Math.sin(TAU * 43 * tt) > 0 ? 1 : 0.15;
        return limit((Math.sin(TAU * 120 * tt) * 0.5 + noise() * 0.25) * gate * Math.sin(Math.PI * Math.min(1, tt / 0.4)) * 0.3);
      });
      else if (kind === 'powerDown') {
        add(ct, 2.2, tt => {
          const p = Math.min(1, tt / 2.2);
          const f = 120 * Math.pow(0.12, p);
          return limit((Math.sin(TAU * f * tt) * 0.5 + noise() * 0.12 * (1 - p)) * Math.min(1, tt * 8) * Math.exp(-Math.max(0, tt - 1.7) * 2) * 0.5);
        });
      }
      else if (kind === 'growl') add(ct, 2, (tt, p) => {
        const wob = Math.sin(TAU * (55 + 38 * Math.sin(TAU * 0.9 * tt)) * tt);
        const mod = wob * 0.6 + Math.sin(TAU * 82 * tt) * 0.25;
        const src = mod + noise() * 0.35 * (0.5 + 0.5 * Math.sin(TAU * 7 * tt));
        return limit(src * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.5);
      });
      else if (kind === 'bang') add(ct, 0.6, tt => limit((Math.sin(TAU * 90 * tt) * 0.9 + Math.sin(TAU * 180 * tt) * 0.3 + noise() * 0.5 * Math.exp(-tt * 30)) * Math.exp(-tt * 9) * 0.8));
      else if (kind === 'sisterScream') add(ct, 1.4, (tt, p) => {
        const f = 620 + 480 * p + 90 * Math.sin(TAU * 11 * tt);
        const src = Math.sin(TAU * f * tt) * 0.55 + noise() * 0.28;
        return limit(src * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.5);
      });
      else if (kind === 'torchClick') {
        add(ct, 0.07, tt => limit(Math.sin(TAU * 2400 * tt) * Math.exp(-tt * 110) * 0.32));
        add(ct + 0.06, 0.09, tt => limit(Math.sin(TAU * 1600 * tt) * Math.exp(-tt * 80) * 0.26));
      }
      else if (kind === 'roar') add(ct, 2.2, (tt, p) => {
        const f = 130 + 70 * Math.sin(TAU * 1.3 * tt) + 50 * Math.sin(TAU * 4.7 * tt);
        const wob = Math.sin(TAU * f * tt) * 0.6 + Math.sin(TAU * f * 2.02 * tt) * 0.3;
        const src = wob + noise() * 0.4 * (0.4 + 0.6 * Math.sin(TAU * 9 * tt));
        return limit(src * Math.sin(Math.PI * Math.min(1, p * 1.08)) * 0.62);
      });
      else if (kind === 'thud') add(ct, 0.5, tt => limit((Math.sin(TAU * 58 * tt) * 0.9 + noise() * 0.3 * Math.exp(-tt * 40)) * Math.exp(-tt * 12) * 0.7));
      else if (kind === 'breath') {
        add(ct, 0.8, (tt, p) => limit(noise() * Math.sin(Math.PI * p) * Math.sin(Math.PI * p) * 0.24));
        add(ct + 1.1, 0.8, (tt, p) => limit(noise() * Math.sin(Math.PI * p) * Math.sin(Math.PI * p) * 0.18));
      }
      else if (kind === 'typing') {
        for (let k = 0; k < 6; k++) add(ct + k * (0.09 + rnd() * 0.08), 0.05, tt => limit((Math.sin(TAU * (1800 + rnd() * 1200) * tt) * 0.4 + noise() * 0.4) * Math.exp(-tt * 130) * 0.24));
      }
      else if (kind === 'splinter') {
        add(ct, 0.25, tt => limit(noise() * Math.exp(-tt * 34) * 0.6));
        for (let k = 0; k < 5; k++) add(ct + 0.04 + k * 0.075, 0.14, tt => limit((Math.sin(TAU * (150 + k * 40) * tt) * 0.5 + noise() * 0.4) * Math.exp(-tt * 30) * 0.4));
        add(ct + 0.15, 0.8, tt => limit((Math.sin(TAU * 52 * tt) * 0.7 + noise() * 0.2) * Math.exp(-tt * 6) * 0.55));
      }
      else if (kind === 'wolfStep') {
        add(ct, 0.5, tt => limit((Math.sin(TAU * 45 * tt) * 0.95 + Math.sin(TAU * 90 * tt) * 0.3 + noise() * 0.3 * Math.exp(-tt * 36)) * Math.exp(-tt * 11) * 0.78));
        add(ct + 0.06, 0.7, tt => {
          const p = tt / 0.7;
          const f = 180 + 90 * Math.sin(p * 6.1);
          return limit(Math.sin(TAU * f * tt) * Math.exp(-tt * 7) * 0.12);
        });
      }
      else if (kind === 'sniff') {
        add(ct, 0.22, (tt, p) => limit(noise() * Math.sin(TAU * (500 + 300 * p) * tt) * Math.sin(Math.PI * Math.min(1, tt / 0.22)) * 0.3));
        add(ct + 0.3, 0.22, (tt, p) => limit(noise() * Math.sin(TAU * (480 + 320 * p) * tt) * Math.sin(Math.PI * Math.min(1, tt / 0.22)) * 0.26));
      }
      else if (kind === 'runSteps') {
        for (let k = 0; k < 5; k++) add(ct + k * 0.17, 0.16, tt => limit((Math.sin(TAU * 80 * tt) * 0.7 + noise() * 0.4 * Math.exp(-tt * 60)) * Math.exp(-tt * 15) * 0.42));
      }
      else if (kind === 'floorGroan') add(ct, 1.4, tt => {
        const p = tt / 1.4;
        const f = 85 + 115 * Math.sin(p * 4.6) + 40 * Math.sin(p * 11.2);
        return limit((Math.sin(TAU * f * tt) * 0.5 + noise() * 0.07) * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.36);
      });
      else if (kind === 'claws') add(ct, 0.7, tt => {
        const p = tt / 0.7;
        const f = 2800 + 1400 * Math.sin(p * 17);
        const g = Math.sin(Math.PI * Math.min(1, p * 1.15));
        return limit((noise() * Math.sin(TAU * f * tt) * 0.5 + noise() * 0.15) * g * 0.26);
      });
      else if (kind === 'whoosh') add(ct, 0.5, (tt, p) => {
        const g = Math.sin(Math.PI * p);
        return limit(noise() * Math.sin(TAU * (300 + 900 * p) * tt) * g * 0.3);
      });
      else if (kind === 'shatter') {
        add(ct, 0.2, tt => limit(noise() * Math.exp(-tt * 26) * 0.65));
        for (let k = 0; k < 7; k++) { const f = 1500 + rnd() * 2600; add(ct + rnd() * 0.35, 0.5, tt => limit(Math.sin(TAU * f * tt) * Math.exp(-tt * 9) * 0.14)); }
        add(ct, 0.9, tt => limit((Math.sin(TAU * 240 * tt) * 0.4 + noise() * 0.2) * Math.exp(-tt * 6) * 0.4));
      }
      else if (kind === 'wolfScream') add(ct, 2, (tt, p) => {
        const f = 600 + 800 * p + 220 * Math.sin(TAU * 5.3 * tt);
        const shriek = Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 1.51 * tt) * 0.22;
        const dist = Math.tanh(shriek * 2.4);
        const low = Math.sin(TAU * (70 + 30 * p) * tt) * 0.35;
        return limit((dist * 0.55 + low + noise() * 0.16) * Math.sin(Math.PI * Math.min(1, p * 1.08)) * 0.62);
      });
      else if (kind === 'smokeHiss') add(ct, 2.4, tt => {
        const g = Math.min(1, tt * 3) * Math.exp(-tt * 1.6);
        return limit((noise() * 0.4 * (0.5 + 0.5 * Math.sin(TAU * 240 * tt)) + noise() * 0.2) * g * 0.3 + Math.sin(TAU * 46 * tt) * g * 0.14);
      });
      else if (kind === 'silenceIn') add(ct, 2.5, (tt, p) => limit((Math.sin(TAU * 26 * tt) * 0.4 + noise() * 0.05) * Math.sin(Math.PI * p) * 0.5));
      else if (kind === 'deepVoice') add(ct, 2.4, (tt, p) => {
        const gate = Math.sin(TAU * 2.3 * tt) > -0.3 ? 1 : 0.12;
        const f0 = 70 + 14 * Math.sin(TAU * 0.6 * tt);
        const mod = Math.sin(TAU * f0 * tt) * 0.6 + Math.sin(TAU * f0 * 2.03 * tt) * 0.28 + Math.sin(TAU * f0 * 3.1 * tt) * 0.12;
        const growl = noise() * 0.4 * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 1.7 * tt)));
        const src = Math.tanh((mod + growl) * 1.6);
        const env = Math.sin(Math.PI * Math.min(1, p * 1.05));
        return limit(src * gate * env * 0.55);
      });
      else if (kind === 'sting') {
        for (let k = 0; k < 5; k++) { const f = 1200 + rnd() * 600; add(ct, 1.8, tt => limit(Math.sin(TAU * (f + 11 * k) * tt) * Math.exp(-tt * 3.2) * 0.16)); }
        add(ct, 2.2, tt => limit(Math.sin(TAU * 58 * tt) * Math.exp(-tt * 2.6) * 0.7));
        add(ct, 0.2, tt => limit(noise() * Math.exp(-tt * 42) * 0.45));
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
