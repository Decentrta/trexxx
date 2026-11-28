'use strict';
// THE BASEMENT TAPES — procedural audio. Node (WAV render) + browser preview.
// Beds: bulb hum, low drone, tape-hiss/rain, clock tick, engine rumble, heartbeat.
// Cues: scrapes, cassette clacks, VHS whirs, static bursts, TV clicks, door creaks,
// the phone ping, the car engine, and the last VHS click in the dark.
(function () {
  const TAU = Math.PI * 2;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function limit(v) { return Math.max(-1, Math.min(1, v)); }
  function bedv(kfs, t, base) {
    if (kfs == null) return base;
    if (typeof kfs === 'number') return kfs;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0]));
    }
    return kfs[kfs.length - 1][1];
  }

  function synth(cfg, sr, dur) {
    sr = sr || 44100; dur = dur || (cfg.duration || 400);
    const N = Math.floor(sr * dur);
    const out = new Float32Array(N);
    const bed = cfg.audio || cfg.bed || {};
    const rnd = mulberry32(4177);
    const HUM = bed.hum, DRONE = bed.drone, HISS = bed.hiss || 0, TICK = bed.tick, RUMBLE = bed.rumble;
    const heart = bed.heartbeat;

    let lp = 0, brown = 0, lp2 = 0;
    let nextTick = 0.25, tickEnv = 0;
    let nextBeat = 0.25, beatEnv = 0;
    let humPh = 0;

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const w = rnd() * 2 - 1;
      brown = (brown + 0.02 * w) * 0.998;
      lp += 0.012 * (brown * 8 - lp);
      lp2 += 0.06 * (w - lp2);
      const lfo = 0.75 + 0.25 * Math.sin(t * 0.9);
      const rum = lp * 2.2 * lfo * bedv(RUMBLE, t, 0);
      const ph = t * 55, ph2 = t * 55.7;
      const saw = 2 * (ph % 1) - 1, saw2 = 2 * (ph2 % 1) - 1;
      const dro = (saw * 0.5 + saw2 * 0.5) * 0.05 * bedv(DRONE, t, 0.2) * (0.8 + 0.2 * Math.sin(t * 0.4));
      humPh += TAU * 100 / sr;
      const hum = (Math.sin(humPh) + 0.35 * Math.sin(humPh * 2) + 0.12 * Math.sin(humPh * 3)) * 0.045 * bedv(HUM, t, 0.1);
      const hs = (w * 0.55 + lp2 * 1.4) * (0.75 + 0.25 * Math.sin(t * 13)) * 0.09 * bedv(HISS, t, 0);
      if (t >= nextTick) { tickEnv = 1; nextTick += 0.5; }
      tickEnv *= 0.9995;
      const tick = tickEnv * tickEnv * w * 0.24 * bedv(TICK, t, 0);
      if (heart) {
        if (t >= nextBeat) { beatEnv = 1; nextBeat += 60 / 52; }
      }
      beatEnv *= Math.pow(0.0001, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(t * TAU * 52) * (heart ? 1.1 * bedv(heart, t, 0) : 0);
      out[i] = rum + dro + hum + hs + tick + beat;
    }

    const add = (start, len, fn) => {
      const s0 = Math.floor(start * sr), n = Math.floor(len * sr);
      for (let i = 0; i < n; i++) {
        const idx = s0 + i; if (idx < 0 || idx >= N) continue;
        out[idx] += fn(i / sr, i / n);
      }
    };
    const noise = () => rnd() * 2 - 1;
    const cues = cfg.audio && cfg.audio.cues ? cfg.audio.cues : (cfg.cues || []);
    for (const c of cues) {
      const ct = c.t, kind = c.k, vol = c.v != null ? c.v : 1;
      if (kind === 'step') {
        add(ct, 0.14, (tt) => limit(noise() * Math.exp(-tt * 34) * 0.34 + Math.sin(TAU * 95 * tt) * Math.exp(-tt * 30) * 0.22));
      } else if (kind === 'scrape') {
        add(ct, 0.6, (tt, p) => {
          const env = Math.sin(Math.PI * Math.min(1, p * 1.1));
          return limit((noise() * 0.6 + lp2 * 2) * env * 0.14 * vol);
        });
      } else if (kind === 'tapeRip') {
        add(ct, 0.5, (tt) => {
          const flut = 0.5 + 0.5 * Math.sin(TAU * 46 * tt);
          return limit(noise() * flut * Math.exp(-tt * 6) * 0.3 * vol);
        });
      } else if (kind === 'clack') {
        add(ct, 0.09, (tt) => limit((Math.sin(TAU * 1400 * tt) * Math.exp(-tt * 90) * 0.4 + noise() * Math.exp(-tt * 120) * 0.4) * vol));
        add(ct + 0.16, 0.16, (tt) => limit(Math.sin(TAU * 210 * tt) * Math.exp(-tt * 34) * 0.5 * vol + noise() * Math.exp(-tt * 70) * 0.2));
      } else if (kind === 'click') {
        add(ct, 0.06, (tt) => limit((Math.sin(TAU * 1800 * tt) * Math.exp(-tt * 130) * 0.45 + noise() * Math.exp(-tt * 160) * 0.35) * vol));
      } else if (kind === 'tvClick') {
        add(ct, 0.08, (tt) => limit((Math.sin(TAU * 700 * tt) * Math.exp(-tt * 60) * 0.5 + noise() * Math.exp(-tt * 90) * 0.3) * vol));
      } else if (kind === 'whir') {
        add(ct, 1.6, (tt) => {
          const env = Math.min(1, tt / 0.25) * Math.exp(-Math.max(0, tt - 1.1) * 5);
          const motor = (2 * ((tt * 58) % 1) - 1) * 0.5 + (2 * ((tt * 116.5) % 1) - 1) * 0.2;
          return limit((motor * 0.5 + noise() * 0.12) * env * 0.16 * vol);
        });
      } else if (kind === 'static') {
        add(ct, 1.2, (tt) => {
          const env = Math.min(1, tt / 0.02) * Math.exp(-Math.max(0, tt - 0.7) * 6);
          const crack = rnd() > 0.996 ? 2.2 : 1;
          return limit(noise() * env * 0.34 * vol * crack);
        });
      } else if (kind === 'mech') {
        add(ct, 2.2, (tt) => {
          const env = Math.min(1, tt / 0.3) * Math.exp(-Math.max(0, tt - 1.4) * 3);
          return limit(env * (Math.sin(TAU * 30 * tt) * 0.8 + noise() * 0.3) * 0.9 * vol);
        });
      } else if (kind === 'creak') {
        add(ct, 1.1, (tt, p) => {
          const f = 84 - 26 * p + Math.sin(TAU * 3.3 * tt) * 7;
          return limit((2 * ((tt * f) % 1) - 1) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.12 * vol);
        });
      } else if (kind === 'chair') {
        add(ct, 0.5, (tt, p) => limit((2 * ((tt * 210) % 1) - 1) * Math.sin(Math.PI * p) * 0.1 + noise() * Math.exp(-tt * 9) * 0.16));
      } else if (kind === 'breath') {
        add(ct, 2.2, (tt, p) => limit(Math.pow(Math.sin(Math.PI * p), 2) * noise() * 0.09 * vol));
      } else if (kind === 'thud') {
        add(ct, 0.7, (tt) => limit(Math.sin(TAU * 52 * tt) * Math.exp(-tt * 9) * 0.5 * vol + noise() * Math.exp(-tt * 22) * 0.16));
      } else if (kind === 'sting') {
        add(ct, 2.0, (tt, p) => limit((Math.sin(TAU * 660 * tt) + 0.7 * Math.sin(TAU * 991 * tt)) * Math.exp(-tt * 3.2) * 0.2 * vol));
      } else if (kind === 'ping') {
        add(ct, 0.35, (tt) => limit(Math.sin(TAU * 880 * tt) * Math.exp(-tt * 11) * 0.22 * vol));
        add(ct + 0.22, 0.5, (tt) => limit(Math.sin(TAU * 1174 * tt) * Math.exp(-tt * 7) * 0.2 * vol));
      } else if (kind === 'engine') {
        add(ct, 2.4, (tt) => {
          const cranks = tt < 0.9 ? (Math.sin(TAU * 9 * tt) > 0.4 ? 1 : 0.15) : 1;
          const f = 34 + 40 * Math.min(1, tt / 1.8);
          const env = Math.min(1, tt / 0.15) * Math.exp(-Math.max(0, tt - 1.9) * 4);
          return limit((Math.sin(TAU * f * tt) * 0.8 + (2 * ((tt * f * 2) % 1) - 1) * 0.25 + noise() * 0.2) * env * cranks * 0.4 * vol);
        });
      }
    }

    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const fade = Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.5);
      out[i] = Math.tanh(out[i] * 1.25) * 0.9 * fade;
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
    for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, clamp16(samples[i] * 32767), true);
    return Buffer.from(buf);
    function clamp16(v) { return v > 32767 ? 32767 : v < -32768 ? -32768 : v; }
  }

  const API = { synth, toWav };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    let ctx = null, node = null;
    window.__TAPEAUDIO__ = {
      get playing() { return !!node; },
      start(cfg) {
        this.stop();
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        const raw = synth(cfg, 44100, cfg.duration || 400);
        const buf = ctx.createBuffer(1, raw.length, 44100);
        buf.getChannelData(0).set(raw);
        node = ctx.createBufferSource(); node.buffer = buf;
        const g = ctx.createGain(); g.gain.value = 0.9;
        node.connect(g); g.connect(ctx.destination); node.start();
      },
      stop() { if (node) { try { node.stop(); } catch (e) {} node = null; } },
      synth: (cfg) => synth(cfg, 44100, cfg.duration || 400),
    };
  }
})();
