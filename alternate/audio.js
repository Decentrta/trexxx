'use strict';
// THE ALTERNATE — house audio. Beds (rain on the windows, ticking clock, low hum, heartbeat)
// + cues (keys, door, footsteps, dinner, static, phone, mimic voice, power, lurches, slam).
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
    const rnd = rng(724);
    const A = S.audio || {};

    let white = 0, lp1 = 0, lp2 = 0, lp3 = 0, brown = 0, humLp = 0;
    let nextTick = 0, tickEnv = 0;
    let nextBeat = Infinity, beatEnv = 0, hbRate = 1;
    const hbWins = A.heartbeat || [];
    let rainLp = 0, gustT = 0, gust = 0;

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const w = rnd() * 2 - 1;
      white = w;
      // rain bed: high-passed noise with slow gusts
      const rv = atLerp(A.rain, t, 0);
      gust += (rnd() * 2 - 1) * 0.0004; gust *= 0.9995;
      const gustAmp = 0.75 + 0.35 * Math.sin(t * 0.23 + gust * 6);
      rainLp += 0.28 * (w - rainLp);
      const rain = (w - rainLp) * rv * gustAmp * 0.34;
      // rain body: soft mid rumble under the patter
      brown = (brown + 0.015 * w) * 0.998;
      const rainBody = brown * 3.2 * rv * 0.22;
      // low hum bed (house resonance / dread)
      const hv = atLerp(A.hum, t, 0);
      const drone = (Math.sin(TAU * 38 * t) * 0.5 + Math.sin(TAU * 57 * t + Math.sin(t * 0.5) * 1.2) * 0.24 + Math.sin(TAU * 76.5 * t) * 0.1) * (0.7 + 0.3 * Math.sin(t * 0.6));
      humLp += 0.01 * (brown * 5 - humLp);
      const humS = (drone * 1.6 + humLp * 1.8) * hv * 1.6;
      // wall clock tick: soft 1Hz mechanical tick
      if (t >= nextTick) { tickEnv = 1; nextTick += 1; }
      tickEnv *= Math.pow(0.00002, 1 / sr);
      const tick = tickEnv * (0.5 * Math.sin(TAU * 2600 * t) + 0.3 * white) * 0.085;
      // heartbeat
      for (const hwin of hbWins) {
        if (t >= hwin[0] && t < hwin[1] && (nextBeat === Infinity || t >= nextBeat || nextBeat < hwin[0] || nextBeat > hwin[1])) {
          beatEnv = 1; hbRate = hwin[2]; nextBeat = t + 0.95 / hbRate;
        }
      }
      if (t >= nextBeat) { beatEnv = 1; nextBeat += 0.95 / hbRate; }
      beatEnv *= Math.pow(0.00008, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(TAU * 52 * t) * 0.5;
      out[i] = rain + rainBody + humS + tick + beat;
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
      if (kind === 'keys') {
        for (let k = 0; k < 7; k++) { const f = 2400 + rnd() * 2600, off = k * 0.09 + rnd() * 0.04; add(ct + off, 0.22, tt => limit((Math.sin(TAU * f * tt) * 0.6 + noise() * 0.5) * Math.exp(-tt * 46) * 0.4)); }
        add(ct, 0.9, tt => limit(noise() * Math.exp(-tt * 9) * 0.06));
      }
      else if (kind === 'doorCreak') add(ct, 1.3, tt => {
        const p = tt / 1.3;
        const f = 190 + 130 * Math.sin(p * 5.1) + 60 * Math.sin(p * 13.7);
        return limit((Math.sin(TAU * f * tt) * 0.5 + noise() * 0.08) * Math.sin(Math.PI * Math.min(1, p * 1.1)) * 0.34);
      });
      else if (kind === 'coatHang') add(ct, 0.6, tt => limit((noise() * 0.5 * Math.exp(-tt * 18) + Math.sin(TAU * 110 * tt) * 0.3 * Math.exp(-tt * 12)) * 0.5));
      else if (kind === 'stepH') add(ct, 0.45, tt => limit((Math.sin(TAU * 62 * tt) * 0.9 + noise() * 0.4 * Math.exp(-tt * 55)) * Math.exp(-tt * 15) * 0.8));
      else if (kind === 'silenceIn') add(ct, 2.5, (tt, p) => limit((Math.sin(TAU * 26 * tt) * 0.4 + noise() * 0.05) * Math.sin(Math.PI * p) * 0.5));
      else if (kind === 'silenceOut') add(ct, 1.2, tt => limit(Math.sin(TAU * 30 * tt) * 0.35 * Math.exp(-tt * 4)));
      else if (kind === 'plateSet') {
        for (let k = 0; k < 3; k++) { const f = 1500 + rnd() * 900, off = k * 0.11; add(ct + off, 0.3, tt => limit(Math.sin(TAU * f * tt) * Math.exp(-tt * 24) * 0.22)); }
        add(ct, 0.25, tt => limit(noise() * Math.exp(-tt * 60) * 0.2));
      }
      else if (kind === 'chewA') add(ct, 1.1, tt => {
        const g = Math.abs(Math.sin(TAU * 3.3 * tt));
        return limit((noise() * 0.5 + noise() * Math.sin(TAU * 520 * tt) * 0.4) * g * g * Math.sin(Math.PI * Math.min(1, tt / 1.1)) * 0.4);
      });
      else if (kind === 'staticLow') add(ct, 1.1, (tt, p) => limit(noise() * (0.3 + 0.3 * Math.sin(TAU * 7 * tt)) * Math.sin(Math.PI * Math.min(1, p)) * 0.24));
      else if (kind === 'phoneDial') {
        const seq = [697, 770, 852, 941, 1209, 1336, 1477];
        for (let k = 0; k < 7; k++) { const f = seq[Math.floor(rnd() * seq.length)], off = k * 0.18; add(ct + off, 0.14, tt => limit((Math.sin(TAU * f * tt) + Math.sin(TAU * (f + 400) * tt)) * 0.5 * Math.exp(-tt * 6) * 0.2)); }
      }
      else if (kind === 'phoneRing') {
        add(ct, 0.85, tt => limit((Math.sin(TAU * 1150 * tt) * 0.6 + Math.sin(TAU * 1450 * tt) * 0.6) * (0.5 + 0.5 * Math.sin(TAU * 20 * tt)) * Math.sin(Math.PI * Math.min(1, tt / 0.85)) * 0.42));
      }
      else if (kind === 'voiceG') add(ct, 3.6, (tt, p) => {
        const gate = Math.sin(TAU * 2.6 * tt) > -0.2 ? 1 : 0.15;
        const f0 = 92 + 40 * Math.abs(Math.sin(TAU * 0.5 * tt));
        const mod = Math.sin(TAU * f0 * tt) * 0.55 + Math.sin(TAU * f0 * 2 * tt) * 0.25;
        const src = noise() * 0.7 + Math.sin(TAU * 150 * tt) * 0.3;
        const ring = src * mod;
        const sib = noise() * Math.sin(TAU * 2800 * tt) * 0.25;
        const env = Math.sin(Math.PI * Math.min(1, p * 1.05));
        return limit((ring * 0.8 + sib) * gate * env * 0.75 + noise() * gate * env * 0.08);
      });
      else if (kind === 'powerdown') add(ct, 2.5, tt => {
        const p = Math.min(1, tt / 2.5);
        const f = 380 * Math.pow(40 / 380, p);
        return limit((Math.sin(TAU * f * tt) * 0.5 + Math.sin(TAU * f * 0.5 * tt) * 0.25 + noise() * 0.06) * Math.exp(-tt * 1.4) * 0.6);
      });
      else if (kind === 'lurch') {
        add(ct, 0.32, tt => limit((noise() * 0.85 + Math.sin(TAU * (300 + rnd() * 900) * tt) * 0.4) * Math.exp(-tt * 20) * 0.7));
        add(ct, 0.5, tt => limit(Math.sin(TAU * 55 * tt) * Math.exp(-tt * 12) * 0.5));
      }
      else if (kind === 'slam') add(ct, 1.2, tt => limit((Math.sin(TAU * 44 * tt) * 1.0 + Math.sin(TAU * 88 * tt) * 0.4 + noise() * 0.5 * Math.exp(-tt * 26)) * Math.exp(-tt * 6.5) * 1.0));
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
