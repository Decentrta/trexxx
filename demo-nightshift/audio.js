'use strict';
// THE 4:17 TRAIN — procedural audio. Same synth works in Node (WAV render) and browser (AudioBuffer preview).
(function () {
  const TAU = Math.PI * 2;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function synth(cfg, sr, dur) {
    sr = sr || 44100; dur = dur || (cfg.dur || 24);
    const N = Math.floor(sr * dur);
    const out = new Float32Array(N);
    const bed = cfg.bed || {};
    let bedGain = 1;
    const cuts = bed.bedCut || [];
    const heart = bed.heartbeat || null;
    const rnd = mulberry32(cfg.num * 7919 + 3);

    // ── beds ──
    // rumble: leaky-integrated brown noise through one-pole lowpass + slow LFO
    let brown = 0, lp = 0;
    const rumbleAmt = bed.rumble || 0;
    // drone: two detuned low saws
    const droneAmt = bed.drone || 0;
    // tick: click each 0.5s
    const tickAmt = bed.tick || 0;
    let nextTick = 0.25;
    let tickEnv = 0;
    // heartbeat state
    let nextBeat = heart ? heart[0][0] + 0.2 : Infinity;
    let beatEnv = 0, hbRate = heart ? heart[0][1] : 0;
    // whisper noise loop (also used by cues)
    for (let i = 0; i < N; i++) {
      const t = i / sr;
      // bed cut automation
      for (const c of cuts) if (Math.abs(t - c[0]) < 1 / sr) bedGain = c[1];
      const w = rnd() * 2 - 1;
      brown = (brown + 0.02 * w) * 0.998;
      lp += 0.012 * (brown * 8 - lp);
      const lfo = 0.75 + 0.25 * Math.sin(t * 0.9);
      const rum = lp * 2.2 * lfo * rumbleAmt * bedGain;
      // drone
      const ph = t * 55, ph2 = t * 55.7;
      const saw = (2 * ((ph % 1))) - 1, saw2 = (2 * ((ph2 % 1))) - 1;
      const dro = (saw * 0.5 + saw2 * 0.5) * 0.05 * droneAmt * bedGain * (0.8 + 0.2 * Math.sin(t * 0.4));
      // tick
      if (t >= nextTick) { tickEnv = 1; nextTick += 0.5; }
      tickEnv *= 0.9995;
      const tick = tickEnv * tickEnv * w * 0.24 * tickAmt * bedGain;
      // heartbeat
      if (heart) {
        for (const h of heart) if (t >= h[0]) hbRate = h[1];
        if (t >= nextBeat) { beatEnv = 1; nextBeat += 60 / (42 + hbRate * 60); }
      }
      beatEnv *= Math.pow(0.0001, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(t * TAU * 52) * (heart ? 0.5 * Math.min(1, hbRate * 2) * (bedGain < 0.5 ? 1 : 0.4) : 0);
      let v = rum + dro + tick + beat;
      out[i] = v;
    }

    // ── cues ──
    const add = (start, len, fn) => {
      const s0 = Math.floor(start * sr), n = Math.floor(len * sr);
      for (let i = 0; i < n; i++) {
        const idx = s0 + i; if (idx < 0 || idx >= N) continue;
        out[idx] += fn(i / sr, i / n);
      }
    };
    const noise = () => rnd() * 2 - 1;
    for (const [ct, kind] of cfg.cues || []) {
      if (kind === 'strike' || kind === 'clank') {
        add(ct, 0.7, (tt, p) => {
          const n = noise();
          const bp = Math.sin(TAU * 2400 * tt) * Math.exp(-tt * 14) + Math.sin(TAU * 3170 * tt) * Math.exp(-tt * 18);
          const body = Math.sin(TAU * 190 * tt) * Math.exp(-tt * 7);
          return limit((bp * 0.5 + body * 0.55 + n * 0.22 * Math.exp(-tt * 26)) * 0.9);
        });
      } else if (kind === 'glass') {
        for (let k = 0; k < 16; k++) {
          const st = ct + rnd() * 0.42, f = 1800 + rnd() * 4200, dc = 0.1 + rnd() * 0.25;
          add(st, dc + 0.05, (tt) => Math.sin(TAU * f * tt) * Math.exp(-tt / dc) * 0.22);
        }
        add(ct, 0.5, (tt) => noise() * 0.3 * Math.exp(-tt * 16));
        add(ct, 1.2, (tt) => Math.sin(TAU * 320 * tt) * Math.exp(-tt * 5) * 0.2);
      } else if (kind === 'mech') {
        add(ct, 2.2, (tt, p) => {
          const env = Math.min(1, tt / 0.3) * Math.exp(-Math.max(0, tt - 1.4) * 3);
          const sub = Math.sin(TAU * 30 * tt);
          const sawish = (2 * ((t2 => t2)(tt * 55) % 1)) - 1;
          const n = noise() * 0.4;
          return limit(env * (sub * 0.8 + sawish * 0.22 + n * 0.18) * 0.95);
        });
      } else if (kind === 'explosion' || kind === 'explosion2') {
        const g = kind === 'explosion2' ? 0.8 : 1;
        add(ct, 2.6, (tt) => {
          const env = Math.exp(-tt * 1.6);
          const sweep = Math.exp(-tt * 0.8) * Math.sin(TAU * 44 * tt);
          const n = noise() * env;
          return limit((n * 0.7 + sweep * 0.9) * g);
        });
        add(ct, 0.2, (tt) => noise() * Math.exp(-tt * 22) * 1.2 * g);
      } else if (kind === 'boomSoft') {
        add(ct, 1.6, (tt) => Math.sin(TAU * 40 * tt) * Math.exp(-tt * 2.4) * 0.7);
      } else if (kind === 'whisper') {
        add(ct, 2.0, (tt, p) => {
          const env = Math.sin(Math.PI * p);
          const wob = 0.5 + 0.5 * Math.sin(TAU * 7 * tt + Math.sin(TAU * 0.7 * tt) * 3);
          const n = noise();
          const hp = n - 0.9 * (0); // crude bright noise
          return limit(env * wob * n * 0.16);
        });
      } else if (kind === 'creak') {
        add(ct, 1.3, (tt, p) => {
          const f = 90 - 30 * p + Math.sin(TAU * 3.3 * tt) * 8;
          const saw = 2 * ((tt * f) % 1) - 1;
          const env = Math.sin(Math.PI * Math.min(1, p * 1.15));
          return limit(saw * env * 0.12);
        });
      } else if (kind === 'chime') {
        add(ct, 2.4, (tt) => (Math.sin(TAU * 880 * tt) + 0.6 * Math.sin(TAU * 1318 * tt)) * Math.exp(-tt * 2.2) * 0.16);
      } else if (kind === 'screech') {
        add(ct, 1.6, (tt, p) => {
          const f = 950 - 380 * p;
          const saw = 2 * ((tt * f) % 1) - 1;
          const env = Math.sin(Math.PI * p);
          return limit((saw * 0.12 + noise() * 0.1) * env);
        });
      } else if (kind === 'screech2') {
        add(ct, 2.4, (tt, p) => {
          const f = 620 - 320 * p;
          const saw = 2 * ((tt * f) % 1) - 1;
          const env = Math.sin(Math.PI * p) * 0.7;
          return limit((saw * 0.1 + noise() * 0.06) * env);
        });
      } else if (kind === 'heartbeatCue') {
        for (let b = 0; b < 4; b++) {
          const st = ct + b * 0.85;
          add(st, 0.5, tt => Math.sin(TAU * 50 * tt) * Math.exp(-tt * 9) * 0.7);
          add(st + 0.22, 0.4, tt => Math.sin(TAU * 46 * tt) * Math.exp(-tt * 11) * 0.5);
        }
      }
    }

    // master: soft limit + gentle fade in/out
    for (let i = 0; i < N; i++) {
      const t = i / sr;
      const fade = Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.5);
      out[i] = Math.tanh(out[i] * 1.25) * 0.9 * fade;
    }
    return out;
  }
  function limit(v) { return Math.max(-1, Math.min(1, v)); }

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
    window.__417audio = {
      get playing() { return !!node; },
      start(cfg) {
        this.stop();
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        const raw = window.__417audio.synth(cfg);
        const buf = ctx.createBuffer(1, raw.length, 44100);
        buf.getChannelData(0).set(raw);
        node = ctx.createBufferSource(); node.buffer = buf;
        const g = ctx.createGain(); g.gain.value = 0.9;
        node.connect(g); g.connect(ctx.destination); node.start();
      },
      stop() { if (node) { try { node.stop(); } catch (e) {} node = null; } },
      restart(cfg) { if (node) this.start(cfg); },
      synth: (cfg) => synth(cfg, 44100, cfg.dur || 24),
    };
  }
})();
