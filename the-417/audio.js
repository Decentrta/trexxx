'use strict';
// THE 4:17 — film audio. Bed automation (hum, tick, heartbeat windows) + cue sounds.
(function () {
  const TAU = Math.PI * 2;
  function rng(seed) { let a = seed | 0; return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const limit = v => v > 1 ? 1 : v < -1 ? -1 : v;

  function at(kfs, t, base) {
    if (kfs == null) return base;
    let v = base;
    for (const k of kfs) if (t >= k[0]) v = k[1];
    return v;
  }
  function atLerp(kfs, t, base) {
    if (kfs == null) return base;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], (t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    }
    return kfs[kfs.length - 1][1];
  }
  const lerp = (a, b, p) => a + (b - a) * p;

  function synth(S, sr) {
    sr = sr || 44100;
    const dur = S.duration;
    const N = Math.floor(sr * dur);
    const out = new Float32Array(N);
    const rnd = rng(4242);
    const A = S.audio || {};

    // ── beds: train hum + rail clatter ──
    let lp = 0, lp2 = 0, brown = 0;
    let railPhase = 0;
    // ── watch tick bed ──
    let nextTick = 0, tickVol = 0.2, tickEnv = 0;
    // ── heartbeat windows ──
    let nextBeat = Infinity, beatEnv = 0, hbRate = 1;
    const hbWins = A.heartbeat || [];

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const hum = atLerp(A.hum, t, 0);
      const tv = atLerp(A.tick, t, 0.2);
      tickVol += (tv - tickVol) * 0.001;
      const w = rnd() * 2 - 1;
      brown = (brown + 0.02 * w) * 0.998;
      lp += 0.01 * (brown * 6 - lp);
      lp2 += 0.05 * (lp - lp2);
      const lfo = 0.8 + 0.2 * Math.sin(t * 1.3);
      const humS = (lp * 2 + lp2 * 1.2) * lfo * hum * 2.2;
      // rail clatter (only while moving fast)
      railPhase += hum * 1;
      const clat = hum > 0.3 ? Math.max(0, Math.sin(t * 18.2)) > 0.995 ? w * 0.14 : 0 : 0;
      // tick
      if (t >= nextTick) { tickEnv = 1; nextTick += 1; }
      tickEnv *= Math.pow(0.00005, 1 / sr);
      const tick = tickEnv * (0.6 * Math.sin(TAU * 3800 * t) + 0.4 * w) * tickVol * 0.5;
      // heartbeat
      for (const hwin of hbWins) {
        if (t >= hwin[0] && t < hwin[1] && (nextBeat === Infinity || t >= nextBeat || nextBeat < hwin[0] || nextBeat > hwin[1])) {
          beatEnv = 1; hbRate = hwin[2]; nextBeat = t + 0.95 / hbRate;
        }
      }
      if (t >= nextBeat) { beatEnv = 1; nextBeat += 0.95 / hbRate; }
      beatEnv *= Math.pow(0.00008, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(TAU * 54 * t) * 0.55;
      out[i] = humS + clat + tick + beat;
    }

    // ── cues ──
    const add = (start, len, fn) => {
      const s0 = Math.floor(start * sr), n = Math.floor(len * sr);
      for (let j = 0; j < n; j++) {
        const idx = s0 + j; if (idx < 0 || idx >= N) continue;
        out[idx] += fn(j / sr, j / n);
      }
    };
    const noise = () => rnd() * 2 - 1;
    for (const [ct, kind] of A.cues || []) {
      if (kind === 'brake') add(ct, 3.2, (tt, p) => {
        const f = 1500 - 900 * p;
        const saw = 2 * ((tt * f) % 1) - 1;
        return limit((saw * 0.16 + noise() * 0.22) * Math.sin(Math.PI * Math.min(1, p * 1.1)));
      });
      else if (kind === 'jolt') add(ct, 1.6, tt => limit(Math.sin(TAU * 42 * tt) * Math.exp(-tt * 3) * 0.9 + noise() * Math.exp(-tt * 6) * 0.5));
      else if (kind === 'chime') add(ct, 1.8, tt => (Math.sin(TAU * 987 * tt) + 0.5 * Math.sin(TAU * 740 * tt)) * Math.exp(-tt * 3.4) * 0.3);
      else if (kind === 'softchime') add(ct, 2.2, tt => (Math.sin(TAU * 1244 * tt)) * Math.exp(-tt * 2.4) * 0.16);
      else if (kind === 'ding') add(ct, 3, tt => (Math.sin(TAU * 1318 * tt) + 0.6 * Math.sin(TAU * 1975 * tt)) * Math.exp(-tt * 1.8) * 0.34);
      else if (kind === 'voice' || kind === 'voice2' || kind === 'voice3' || kind === 'voice4' || kind === 'voice5' || kind === 'voice6') {
        const d = kind === 'voice5' ? 5 : kind === 'voice3' ? 8 : 11;
        add(ct, d, (tt, p) => {
          const gate = Math.sin(TAU * 4.2 * tt) > -0.15 ? 1 : 0.12;
          const form = 560 + 700 * Math.abs(Math.sin(TAU * 0.53 * tt)) + 240 * Math.sin(TAU * 2.1 * tt);
          const raw = noise();
          const bp = raw * Math.sin(TAU * form * tt) * 0.9 + raw * Math.sin(TAU * 2400 * tt) * 0.22;
          const env = Math.sin(Math.PI * Math.min(1, p * 1.06));
          return limit(bp * gate * env * 0.5 + raw * gate * env * 0.05);
        });
      } else if (kind === 'bang3') {
        for (let k = 0; k < 3; k++) add(ct + k * 1.15, 0.5, tt => limit((Math.sin(TAU * 130 * tt) * 0.8 + noise() * 0.5) * Math.exp(-tt * 12)));
      } else if (kind === 'powerdown') add(ct, 1.6, (tt, p) => limit((Math.sin(TAU * (160 - 130 * p) * tt) * 0.4 + noise() * 0.2) * Math.exp(-tt * 2)));
      else if (kind === 'swell' || kind === 'swell2') add(ct, 4, (tt, p) => limit((Math.sin(TAU * 38 * tt) * 0.5 + lp * 0) * Math.sin(Math.PI * p) * 0.8 + noise() * Math.sin(Math.PI * p) * 0.12));
      else if (kind === 'sting') add(ct, 2.6, (tt, p) => limit((Math.sin(TAU * 66 * tt) + 0.5 * Math.sin(TAU * 99 * tt)) * Math.exp(-tt * 1.4) * 0.5));
      else if (kind === 'drone') add(ct, 20, (tt, p) => limit((Math.sin(TAU * 49 * tt) * 0.3 + Math.sin(TAU * 49.7 * tt) * 0.3) * Math.min(1, p * 6) * Math.min(1, (1 - p) * 6) * 0.5));
      else if (kind === 'whisper') add(ct, 2.4, (tt, p) => { const env = Math.sin(Math.PI * p); return limit(noise() * env * (0.5 + 0.5 * Math.sin(TAU * 7 * tt)) * 0.13); });
      else if (kind === 'whoosh') add(ct, 1.4, (tt, p) => limit(noise() * Math.sin(Math.PI * p) * 0.4));
      else if (kind === 'crowd') add(ct, 5, (tt, p) => limit(noise() * Math.sin(Math.PI * p) * (0.06 + 0.05 * Math.sin(TAU * 2.3 * tt)) * 1.4));
      else if (kind === 'glassSting') {
        for (let k = 0; k < 10; k++) { const st = ct + rnd() * 0.3, f = 1500 + rnd() * 3800; add(st, 0.3, tt => Math.sin(TAU * f * tt) * Math.exp(-tt * 16) * 0.18); }
        add(ct, 1.8, tt => limit(Math.sin(TAU * 58 * tt) * Math.exp(-tt * 2.6) * 0.7));
      } else if (kind === 'silenceHit') add(ct, 0.5, tt => limit((Math.sin(TAU * 30 * tt) * 0.6) * Math.exp(-tt * 8)));
      else if (kind === 'runstart') add(ct, 2, (tt, p) => limit((Math.sin(TAU * 80 * tt) * 0.3 + noise() * 0.2) * Math.min(1, p * 3) * Math.exp(-tt * 0.8)));
      else if (kind === 'walksteps') { for (let k = 0; k < 5; k++) add(ct + k * 0.42, 0.2, tt => limit((noise() * 0.4 + Math.sin(TAU * 110 * tt) * 0.4) * Math.exp(-tt * 22))); }
    }

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      out[i] = Math.tanh(out[i] * 1.15) * 0.88 * Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 1.2);
    }
    return out;
  }

  function toWav(samples, sr) {
    const n = samples.length;
    const buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE');
    ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    ws(36, 'data'); dv.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const v = Math.max(-32768, Math.min(32767, samples[i] * 32767)); dv.setInt16(44 + i * 2, v, true); }
    return Buffer.from(buf);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { synth, toWav };
  if (typeof window !== 'undefined') {
    let actx = null, node = null, src = null;
    window.__417audio = {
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
