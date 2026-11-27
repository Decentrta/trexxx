'use strict';
// OXYGEN — film audio. Beds (engine drone, hull creaks, drips, countdown tick, heartbeat)
// + cues (knocks, taps, hiss, sonar, voices, clank, drill, rush, alarm, tape stop).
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
    const rnd = rng(1313);
    const A = S.audio || {};

    let lp = 0, lp2 = 0, brown = 0;
    let nextTick = 0, tickVol = 0.12, tickEnv = 0;
    let nextBeat = Infinity, beatEnv = 0, hbRate = 1;
    const hbWins = A.heartbeat || [];
    let nextCreak = 6, creakT = -1, creakF = 80, creakDur = 2.5;
    let nextDrip = 2, dripT = -1, dripF = 2600;
    let leakVol = 0;

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const hum = atLerp(A.hum, t, 0);
      const tv = atLerp(A.tick, t, 0.1);
      tickVol += (tv - tickVol) * 0.001;
      const w = rnd() * 2 - 1;
      brown = (brown + 0.02 * w) * 0.998;
      lp += 0.012 * (brown * 6 - lp);
      lp2 += 0.05 * (lp - lp2);
      // engine drone: 44Hz fundamental + slow swell
      const drone = (Math.sin(TAU * 44 * t) * 0.5 + Math.sin(TAU * 88 * t + Math.sin(t * 0.7)) * 0.22 + Math.sin(TAU * 132 * t) * 0.08) * (0.7 + 0.3 * Math.sin(t * 0.9));
      const humS = (drone * 1.5 + lp * 2 + lp2 * 1.4) * hum * 1.7;
      // hull creaks: scheduled descending groans
      if (t >= nextCreak) { creakT = t; creakF = 60 + rnd() * 60; creakDur = 1.8 + rnd() * 2; nextCreak = t + 7 + rnd() * 9; }
      let creak = 0;
      if (creakT >= 0) {
        const ct = t - creakT;
        if (ct < creakDur) {
          const p = ct / creakDur;
          const f = creakF * (1 - 0.5 * p);
          creak = Math.sin(TAU * f * ct + Math.sin(ct * 7.3) * 1.4) * Math.sin(Math.PI * p) * 0.14;
          creak += Math.sin(TAU * f * 0.5 * ct) * Math.sin(Math.PI * p) * 0.1;
        }
      }
      // drips: ping + echo, louder as leaks grow
      const leakKf = S.leaks ? atLerp(S.leaks, t, 0) : 0;
      if (t >= nextDrip) { dripT = t; dripF = 2200 + rnd() * 1800; nextDrip = t + 1.6 + rnd() * 3.4; }
      let drip = 0;
      if (dripT >= 0) {
        const dt = t - dripT;
        if (dt < 0.4) drip = Math.sin(TAU * dripF * dt) * Math.exp(-dt * 26) * (0.05 + leakKf * 0.075);
        if (dt >= 0.31 && dt < 0.71) drip += Math.sin(TAU * dripF * (dt - 0.31)) * Math.exp(-(dt - 0.31) * 26) * (0.02 + leakKf * 0.04);
      }
      // valve/leak hiss bed
      leakVol += (leakKf * 0.05 - leakVol) * 0.001;
      const hissBed = w * leakVol * (0.6 + 0.4 * Math.sin(t * 3.1));
      // O2 tick
      if (t >= nextTick) { tickEnv = 1; nextTick += 1; }
      tickEnv *= Math.pow(0.00005, 1 / sr);
      const tick = tickEnv * (0.6 * Math.sin(TAU * 3200 * t) + 0.4 * w) * tickVol * 0.5;
      // heartbeat
      for (const hwin of hbWins) {
        if (t >= hwin[0] && t < hwin[1] && (nextBeat === Infinity || t >= nextBeat || nextBeat < hwin[0] || nextBeat > hwin[1])) {
          beatEnv = 1; hbRate = hwin[2]; nextBeat = t + 0.95 / hbRate;
        }
      }
      if (t >= nextBeat) { beatEnv = 1; nextBeat += 0.95 / hbRate; }
      beatEnv *= Math.pow(0.00008, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(TAU * 54 * t) * 0.55;
      out[i] = humS + creak + drip + hissBed + tick + beat;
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
      if (kind === 'knock') add(ct, 0.9, tt => limit((Math.sin(TAU * 68 * tt) * 0.9 + noise() * 0.5 * Math.exp(-tt * 40)) * Math.exp(-tt * 10) * 0.95));
      else if (kind === 'knockD') add(ct, 1.2, tt => limit((Math.sin(TAU * 52 * tt) * 1.1 + noise() * 0.6 * Math.exp(-tt * 34)) * Math.exp(-tt * 7) * 1.05));
      else if (kind === 'tap') add(ct, 0.3, tt => limit((Math.sin(TAU * 420 * tt) * 0.5 + noise() * 0.3) * Math.exp(-tt * 34) * 0.5));
      else if (kind === 'hiss') add(ct, 5, (tt, p) => limit(noise() * Math.sin(Math.PI * Math.min(1, p * 1.1)) * (0.4 + 0.2 * Math.sin(TAU * 9 * tt)) * 0.55));
      else if (kind === 'leak') add(ct, 6, (tt, p) => limit((noise() * 0.6 + Math.sin(TAU * 1400 * tt) * 0.1) * Math.sin(Math.PI * Math.min(1, p)) * 0.3));
      else if (kind === 'sonar') {
        add(ct, 1.4, tt => limit(Math.sin(TAU * 1250 * tt) * Math.exp(-tt * 4.5) * 0.3));
        add(ct + 0.55, 1.4, tt => limit(Math.sin(TAU * 1250 * tt) * Math.exp(-tt * 4.5) * 0.14));
        add(ct + 1.1, 1.4, tt => limit(Math.sin(TAU * 1250 * tt) * Math.exp(-tt * 4.5) * 0.06));
      }
      else if (kind === 'clank') {
        for (let k = 0; k < 4; k++) { const f = 700 + rnd() * 1400; add(ct, 0.5, tt => Math.sin(TAU * f * tt) * Math.exp(-tt * 16) * 0.3); }
        add(ct, 0.3, tt => limit(noise() * Math.exp(-tt * 50) * 0.5));
      }
      else if (kind === 'drill') add(ct, 9, (tt, p) => {
        const f = 60 + p * 1300;
        const saw = (f * tt % 1) * 2 - 1;
        return limit((saw * 0.3 + noise() * 0.16 + Math.sin(TAU * f * tt) * 0.2) * (0.3 + p * 0.7) * 0.6);
      });
      else if (kind === 'rush') add(ct, 12, (tt, p) => {
        const swell = Math.min(1, p * 3) * Math.max(0, 1 - Math.max(0, p - 0.55) * 2.2);
        return limit((brown2(tt) * 2.2 + Math.sin(TAU * 46 * tt) * 0.5) * swell * 0.85);
      });
      else if (kind === 'whisper') add(ct, 4, (tt, p) => {
        const gate = Math.sin(TAU * 1.9 * tt) > -0.35 ? 1 : 0.1;
        const sib = noise() * (0.55 + 0.45 * Math.sin(TAU * 5.7 * tt)) + noise() * 0.3 * Math.sin(TAU * 3400 * tt);
        return limit(sib * gate * Math.sin(Math.PI * Math.min(1, p * 1.05)) * 0.34);
      });
      else if (kind === 'breath') add(ct, 10, tt => {
        const cyc = Math.max(0, Math.sin(TAU * tt / 2.4));
        const sw = Math.pow(cyc, 2.2) * (1 - Math.min(1, tt / 10) * 0.25);
        return limit((noise() * 0.7 + noise() * Math.sin(TAU * 900 * tt) * 0.2) * sw * 0.4);
      });
      else if (kind === 'powerdown') add(ct, 2.5, tt => {
        const p = Math.min(1, tt / 2.5);
        const f = 380 * Math.pow(40 / 380, p);
        return limit((Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 0.5 * tt) * 0.25 + noise() * 0.06) * Math.exp(-tt * 1.4) * 0.6);
      });
      else if (kind === 'sting') {
        for (let k = 0; k < 5; k++) { const f = 1200 + rnd() * 600; add(ct, 1.8, tt => limit(Math.sin(TAU * (f + 11 * k) * tt) * Math.exp(-tt * 3.2) * 0.16)); }
        add(ct, 2.2, tt => limit(Math.sin(TAU * 58 * tt) * Math.exp(-tt * 2.6) * 0.7));
        add(ct, 0.2, tt => limit(noise() * Math.exp(-tt * 42) * 0.45));
      }
      else if (kind === 'tapestop') add(ct, 0.6, tt => limit(Math.sin(TAU * (300 - 250 * Math.min(1, tt * 3)) * tt) * Math.exp(-tt * 6) * 0.4));
      else if (kind === 'alarm') {
        for (let k = 0; k < 12; k++) add(ct + k * 0.5, 0.3, tt => limit(Math.sin(TAU * (k % 2 ? 620 : 880) * tt) * Math.exp(-tt * 8) * 0.16));
      }
      else if (kind === 'beep') add(ct, 0.25, tt => Math.sin(TAU * 880 * tt) * Math.exp(-tt * 26) * 0.32);
      else if (kind === 'silenceHit') add(ct, 0.5, tt => limit(Math.sin(TAU * 30 * tt) * 0.6 * Math.exp(-tt * 8)));
      else if (kind === 'voiceA' || kind === 'voiceB' || kind === 'voiceC' || kind === 'voiceD' || kind === 'voiceE' || kind === 'voiceF') {
        const d = kind === 'voiceA' ? 5 : kind === 'voiceB' ? 4 : kind === 'voiceC' ? 5 : kind === 'voiceD' ? 3.5 : kind === 'voiceE' ? 6 : 3.5;
        add(ct, d, (tt, p) => {
          const gate = Math.sin(TAU * 3.4 * tt) > -0.18 ? 1 : 0.12;
          const form = 480 + 600 * Math.abs(Math.sin(TAU * 0.45 * tt)) + 190 * Math.sin(TAU * 2.1 * tt);
          const raw = noise();
          const bp = raw * Math.sin(TAU * form * tt) * 0.9 + raw * Math.sin(TAU * 2200 * tt) * 0.2;
          const env = Math.sin(Math.PI * Math.min(1, p * 1.04));
          return limit(bp * gate * env * 0.5 + raw * gate * env * 0.05);
        });
      }
    }

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      out[i] = Math.tanh(out[i] * 1.15) * 0.88 * Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 1.5);
    }
    return out;
  }

  // brown-ish noise generator for the rush cue (stateless approximation)
  let rushState = 0;
  function brown2(tt) {
    rushState = (rushState * 0.997 + (Math.sin(tt * 12345.678) % 1) * 0.06);
    return rushState;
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
