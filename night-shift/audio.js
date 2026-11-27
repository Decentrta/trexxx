// THE NIGHT SHIFT — station audio. Beds (fluorescent hum/buzz, train + elevator
// rumble, water drips, heartbeat) + cues (creaks, steps, CRT chime, manager voice,
// brake screech, wet drags, breath, phone rings, mother whisper, janitor rasp,
// mop, squeaks, beeps, elevator drop, clanks, ding, bangs, paper, pen, sting).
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
    const rnd = rng(917);
    const A = S.audio || {};

    let white = 0, lp1 = 0, brown = 0, humLp = 0, rumLp = 0, rumLp2 = 0;
    let nextBeat = Infinity, beatEnv = 0, hbRate = 1;
    const hbWins = A.heartbeat || [];
    let nextDrip = 3, dripEnv = 0, dripF = 2000;
    let mainsPh = 0;

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const w = rnd() * 2 - 1;
      white = w;
      // fluorescent hum: 120Hz mains buzz + harmonics + airy hiss
      mainsPh += TAU * 120 / sr;
      const hv = atLerp(A.hum, t, 0);
      const buzz = Math.sin(mainsPh) * 0.5 + Math.sin(mainsPh * 2) * 0.22 + Math.sin(mainsPh * 3.02) * 0.1;
      humLp += 0.02 * (w - humLp);
      const humS = (buzz * 1.1 + (w - humLp) * 0.1) * hv * 0.5;
      // low dread drone
      brown = (brown + 0.015 * w) * 0.998;
      const drone = (Math.sin(TAU * 38 * t) * 0.5 + Math.sin(TAU * 57 * t + Math.sin(t * 0.5) * 1.2) * 0.24) * (0.7 + 0.3 * Math.sin(t * 0.6));
      // train / elevator rumble: low-passed brown noise
      const rv = atLerp(A.rumble, t, 0);
      rumLp += 0.012 * (brown * 6 - rumLp);
      rumLp2 += 0.004 * (rumLp - rumLp2);
      const rumS = (rumLp2 * 2.2 + rumLp * 0.8) * rv * 1.4;
      // drips: sparse, only where the drip bed is up
      const dv = atLerp(A.drip, t, 0);
      if (dv > 0.05 && t >= nextDrip) { dripEnv = 1; dripF = 1800 + rnd() * 2200; nextDrip = t + 1.6 + rnd() * 7; }
      dripEnv *= Math.pow(0.000004, 1 / sr);
      const drip = dripEnv * Math.sin(TAU * dripF * t) * 0.16 * (0.3 + 0.7 * dv);
      // heartbeat
      for (const hwin of hbWins) {
        if (t >= hwin[0] && t < hwin[1] && (nextBeat === Infinity || t >= nextBeat || nextBeat < hwin[0] || nextBeat > hwin[1])) {
          beatEnv = 1; hbRate = hwin[2]; nextBeat = t + 0.95 / hbRate;
        }
      }
      if (t >= nextBeat) { beatEnv = 1; nextBeat += 0.95 / hbRate; }
      beatEnv *= Math.pow(0.00008, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(TAU * 52 * t) * 0.5;
      out[i] = humS + drone * hv * 0.9 + rumS + drip + beat;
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
      if (kind === 'doorCreak') add(ct, 1.3, tt => {
        const p = tt / 1.3;
        const f = 190 + 130 * Math.sin(p * 5.1) + 60 * Math.sin(p * 13.7);
        return limit((Math.sin(TAU * f * tt) * 0.5 + noise() * 0.08) * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.34);
      });
      else if (kind === 'stepS') add(ct, 0.4, tt => limit((Math.sin(TAU * 74 * tt) * 0.8 + noise() * 0.5 * Math.exp(-tt * 70)) * Math.exp(-tt * 17) * 0.6));
      else if (kind === 'thud') add(ct, 0.5, tt => limit((Math.sin(TAU * 58 * tt) * 0.9 + noise() * 0.3 * Math.exp(-tt * 40)) * Math.exp(-tt * 12) * 0.7));
      else if (kind === 'binderThud') {
        add(ct, 0.4, tt => limit(Math.sin(TAU * 68 * tt) * Math.exp(-tt * 16) * 0.7));
        add(ct + 0.05, 0.3, tt => limit(noise() * Math.exp(-tt * 30) * 0.3));
      }
      else if (kind === 'crtChime') {
        add(ct, 0.5, tt => limit(Math.sin(TAU * 880 * tt) * Math.exp(-tt * 7) * 0.3));
        add(ct + 0.22, 0.7, tt => limit(Math.sin(TAU * 1318 * tt) * Math.exp(-tt * 5) * 0.3));
        add(ct, 0.25, tt => limit(noise() * Math.exp(-tt * 50) * 0.12));
      }
      else if (kind === 'ruleTick') add(ct, 0.16, tt => limit(Math.sin(TAU * 1560 * tt) * Math.exp(-tt * 26) * 0.26));
      else if (kind === 'managerVoice') add(ct, 3.6, (tt, p) => {
        const gate = Math.sin(TAU * 3.1 * tt) > -0.3 ? 1 : 0.12;
        const f0 = 210 + 30 * Math.sin(TAU * 0.7 * tt);
        const mod = Math.sin(TAU * f0 * tt) * 0.5 + Math.sin(TAU * f0 * 2.02 * tt) * 0.22;
        const cheer = Math.sin(TAU * 523 * tt) * 0.12 + Math.sin(TAU * 659 * tt) * 0.1 + Math.sin(TAU * 784 * tt) * 0.08;
        const src = mod + cheer + noise() * 0.12;
        const env = Math.sin(Math.PI * Math.min(1, p * 1.05));
        return limit(src * gate * env * 0.42);
      });
      else if (kind === 'screech') add(ct, 1.8, tt => {
        const p = tt / 1.8;
        const f = 2400 - 1400 * p + 300 * Math.sin(p * 24);
        const sq = Math.sin(TAU * f * tt) * (0.35 + 0.3 * Math.sin(TAU * 13 * tt));
        return limit((sq * 0.5 + noise() * 0.3 * Math.exp(-p * 2)) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.4);
      });
      else if (kind === 'doorHis') add(ct, 0.75, tt => limit(noise() * Math.exp(-tt * 5.5) * 0.22 * (0.6 + 0.4 * Math.sin(TAU * 90 * tt))));
      else if (kind === 'wetDrag') add(ct, 0.9, tt => {
        const wob = Math.sin(TAU * (110 + 60 * Math.sin(tt * 9)) * tt);
        const g = Math.min(1, tt * 5) * Math.exp(-tt * 3.4);
        return limit((noise() * 0.5 * wob * 0.6 + noise() * 0.3) * g * 0.5 + Math.sin(TAU * 70 * tt) * g * 0.16);
      });
      else if (kind === 'breath') {
        add(ct, 0.8, (tt, p) => limit(noise() * Math.sin(Math.PI * p) * Math.sin(Math.PI * p) * 0.24));
        add(ct + 1.1, 0.8, (tt, p) => limit(noise() * Math.sin(Math.PI * p) * Math.sin(Math.PI * p) * 0.18));
      }
      else if (kind === 'ring') add(ct, 0.85, tt => limit((Math.sin(TAU * 1150 * tt) * 0.6 + Math.sin(TAU * 1450 * tt) * 0.6) * (0.5 + 0.5 * Math.sin(TAU * 20 * tt)) * Math.sin(Math.PI * Math.min(1, tt / 0.85)) * 0.4));
      else if (kind === 'motherVoice') add(ct, 3.2, (tt, p) => {
        const gate = Math.sin(TAU * 2.2 * tt) > -0.35 ? 1 : 0.1;
        const src = noise() * Math.sin(TAU * 3100 * tt) * 0.5 + noise() * 0.2;
        const env = Math.sin(Math.PI * Math.min(1, p * 1.05));
        return limit(src * gate * env * 0.3);
      });
      else if (kind === 'janVoice') add(ct, 3, (tt, p) => {
        const gate = Math.sin(TAU * 2.4 * tt) > -0.25 ? 1 : 0.12;
        const f0 = 88 + 30 * Math.abs(Math.sin(TAU * 0.5 * tt));
        const mod = Math.sin(TAU * f0 * tt) * 0.55 + Math.sin(TAU * f0 * 2 * tt) * 0.25;
        const src = noise() * 0.65 + mod * 0.5;
        const env = Math.sin(Math.PI * Math.min(1, p * 1.05));
        return limit((src * gate * env * 0.6 + noise() * gate * env * 0.1));
      });
      else if (kind === 'mopSlosh') add(ct, 0.55, tt => {
        const g = Math.min(1, tt * 8) * Math.exp(-tt * 6);
        return limit((noise() * 0.4 * Math.sin(TAU * (150 + 80 * Math.sin(tt * 14)) * tt) + noise() * 0.2) * g * 0.42);
      });
      else if (kind === 'squeak') add(ct, 0.34, tt => {
        const f = 900 + 500 * Math.sin(tt * 18) - 200 * tt;
        return limit(Math.sin(TAU * f * tt) * Math.sin(Math.PI * Math.min(1, tt / 0.34)) * 0.24);
      });
      else if (kind === 'neckCreak') add(ct, 0.9, tt => {
        const p = tt / 0.9;
        const f = 240 + 90 * Math.sin(p * 9);
        return limit((Math.sin(TAU * f * tt) * 0.5 + noise() * 0.1) * Math.sin(Math.PI * p) * 0.3);
      });
      else if (kind === 'pressBeep') add(ct, 0.14, tt => limit(Math.sin(TAU * 980 * tt) * Math.exp(-tt * 22) * 0.3));
      else if (kind === 'elevDrop') {
        add(ct, 5, tt => {
          const p = Math.min(1, tt / 5);
          const f = 180 * Math.pow(0.3, p);
          return limit((Math.sin(TAU * f * tt) * 0.4 + noise() * 0.2 * (0.4 + 0.6 * Math.sin(TAU * 6 * tt))) * Math.min(1, tt * 4) * Math.exp(-Math.max(0, tt - 3.6)) * 0.5);
        });
        add(ct + 0.3, 0.3, tt => limit(Math.sin(TAU * 200 * tt) * Math.exp(-tt * 20) * 0.3));
      }
      else if (kind === 'clank') add(ct, 0.45, tt => limit((Math.sin(TAU * 320 * tt) * 0.5 + Math.sin(TAU * 480 * tt) * 0.3 + noise() * 0.4 * Math.exp(-tt * 40)) * Math.exp(-tt * 14) * 0.55));
      else if (kind === 'ding') {
        add(ct, 1.1, tt => limit(Math.sin(TAU * 880 * tt) * Math.exp(-tt * 4.6) * 0.3));
        add(ct + 0.02, 1.2, tt => limit(Math.sin(TAU * 1108 * tt) * Math.exp(-tt * 4) * 0.24));
      }
      else if (kind === 'bang') add(ct, 0.6, tt => limit((Math.sin(TAU * 90 * tt) * 0.9 + Math.sin(TAU * 180 * tt) * 0.3 + noise() * 0.5 * Math.exp(-tt * 30)) * Math.exp(-tt * 9) * 0.8));
      else if (kind === 'slam') add(ct, 1.2, tt => limit((Math.sin(TAU * 44 * tt) * 1.0 + Math.sin(TAU * 88 * tt) * 0.4 + noise() * 0.5 * Math.exp(-tt * 26)) * Math.exp(-tt * 6.5) * 1.0));
      else if (kind === 'paperRustle') {
        for (let k = 0; k < 4; k++) add(ct + k * 0.09, 0.16, tt => limit(noise() * Math.sin(TAU * 2600 * tt) * Math.exp(-tt * 26) * 0.2));
      }
      else if (kind === 'penScratch') {
        for (let k = 0; k < 3; k++) add(ct + k * 0.12, 0.1, tt => limit(noise() * Math.sin(TAU * (3300 + k * 500) * tt) * Math.sin(Math.PI * Math.min(1, tt / 0.1)) * 0.22));
      }
      else if (kind === 'silenceIn') add(ct, 2.5, (tt, p) => limit((Math.sin(TAU * 26 * tt) * 0.4 + noise() * 0.05) * Math.sin(Math.PI * p) * 0.5));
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
    window.__OXaudio = {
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
