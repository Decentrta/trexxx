'use strict';
// THE ELEVATOR: 280 KG — procedural audio. Node (WAV render) + browser preview.
// Beds: elevator machinery hum, low drone, hiss, clock tick, heartbeat, shaft rumble rides.
// Cues: boarding thuds, weight buzzer, ceiling-bar creaks, tug-of-war scrape, arrival ding.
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
    sr = sr || 44100; dur = dur || (cfg.duration || 276);
    const N = Math.floor(sr * dur);
    const out = new Float32Array(N);
    const bed = cfg.audio || cfg.bed || {};
    const rnd = mulberry32((cfg.num || 13) * 7919 + 3);
    const HUM = bed.hum, DRONE = bed.drone, HISS = bed.hiss || 0, TICK = bed.tick, RUMBLE = bed.rumble;
    const heart = bed.heartbeat;

    let lp = 0, brown = 0, lp2 = 0;
    let nextTick = 0.25, tickEnv = 0;
    let nextBeat = heart ? heart[0][0] + 0.2 : Infinity, beatEnv = 0, hbRate = heart ? heart[0][2] || heart[0][1] : 0;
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
      const hum = (Math.sin(humPh) + 0.35 * Math.sin(humPh * 2) + 0.12 * Math.sin(humPh * 3)) * 0.045 * bedv(HUM, t, 0.14);
      const hs = (w * 0.55 + lp2 * 1.4) * (0.75 + 0.25 * Math.sin(t * 13)) * 0.09 * bedv(HISS, t, 0);
      if (t >= nextTick) { tickEnv = 1; nextTick += 0.5; }
      tickEnv *= 0.9995;
      const tick = tickEnv * tickEnv * w * 0.24 * bedv(TICK, t, 0.18);
      if (heart) {
        for (const h of heart) if (t >= h[0]) hbRate = h[2] != null ? h[2] : h[1];
        if (t >= nextBeat) { beatEnv = 1; nextBeat += 60 / (42 + hbRate * 60); }
      }
      beatEnv *= Math.pow(0.0001, 1 / sr);
      const beat = beatEnv * beatEnv * Math.sin(t * TAU * 52) * (heart ? 0.5 * Math.min(1, hbRate * 2) : 0);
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
    for (const [ct, kind] of cues) {
      if (kind === 'step') {
        add(ct, 0.14, (tt) => limit(noise() * Math.exp(-tt * 34) * 0.34 + Math.sin(TAU * 95 * tt) * Math.exp(-tt * 30) * 0.22));
      } else if (kind === 'key') {
        for (let k = 0; k < 5; k++) {
          add(ct + k * 0.09 + rnd() * 0.03, 0.03, (tt) => limit(noise() * Math.exp(-tt * 160) * 0.24));
        }
      } else if (kind === 'heart') {
        add(ct, 0.2, (tt) => limit(Math.sin(TAU * 55 * tt) * Math.exp(-tt * 22) * 0.4));
      } else if (kind === 'paper') {
        add(ct, 0.4, (tt) => limit(noise() * Math.exp(-tt * 7) * 0.1));
      } else if (kind === 'chair') {
        add(ct, 0.5, (tt, p) => limit((2 * ((tt * 210) % 1) - 1) * Math.sin(Math.PI * p) * 0.1 + noise() * Math.exp(-tt * 9) * 0.16));
      } else if (kind === 'train') {
        add(ct, 3.4, (tt, p) => {
          const env = Math.sin(Math.PI * Math.min(1, p * 1.1));
          return limit((Math.sin(TAU * 92 * tt) + Math.sin(TAU * 110 * tt) * 0.8 + noise() * 0.15) * env * 0.13);
        });
      } else if (kind === 'whisper') {
        add(ct, 2.0, (tt, p) => {
          const env = Math.sin(Math.PI * p);
          const wob = 0.5 + 0.5 * Math.sin(TAU * 7 * tt + Math.sin(TAU * 0.7 * tt) * 3);
          return limit(env * wob * noise() * 0.16);
        });
      } else if (kind === 'voiceCold') {
        add(ct, 2.6, (tt, p) => {
          const env = Math.min(1, tt / 0.25) * Math.exp(-Math.max(0, tt - 2.0) * 4) * Math.min(1, p * 1.2 + 0.15);
          const f = 86 - 10 * p;
          const v = Math.sin(TAU * f * tt + 2.6 * Math.sin(TAU * 4.3 * tt)) + 0.4 * Math.sin(TAU * f * 2.02 * tt);
          const br = noise() * 0.18;
          return limit((v * 0.55 + br) * env * 0.5);
        });
      } else if (kind === 'slam') {
        add(ct, 1.2, (tt) => limit(noise() * Math.exp(-tt * 18) * 0.55 + Math.sin(TAU * 45 * tt) * Math.exp(-tt * 6) * 0.85));
      } else if (kind === 'lockClunk') {
        add(ct, 0.5, (tt) => {
          const met = Math.sin(TAU * 160 * tt) * Math.exp(-tt * 26) + Math.sin(TAU * 240 * tt) * Math.exp(-tt * 30) * 0.5;
          return limit((met * 0.6 + noise() * Math.exp(-tt * 40) * 0.3) * 0.9);
        });
      } else if (kind === 'whir') {
        add(ct, 1.4, (tt) => {
          const f = 320 + 340 * (tt / 1.4);
          return limit(Math.sin(TAU * f * tt) * (0.6 + 0.4 * Math.sin(TAU * 28 * tt)) * Math.sin(Math.PI * Math.min(1, tt / 1.4)) * 0.12);
        });
      } else if (kind === 'bang') {
        add(ct, 0.5, (tt) => limit(Math.sin(TAU * 62 * tt) * Math.exp(-tt * 16) * 0.7 + noise() * Math.exp(-tt * 30) * 0.3));
      } else if (kind === 'thud') {
        add(ct, 0.7, (tt) => limit(Math.sin(TAU * 52 * tt) * Math.exp(-tt * 9) * 0.5 + noise() * Math.exp(-tt * 22) * 0.16));
      } else if (kind === 'doorCreak') {
        add(ct, 1.1, (tt, p) => {
          const f = 84 - 26 * p + Math.sin(TAU * 3.3 * tt) * 7;
          return limit((2 * ((tt * f) % 1) - 1) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.11);
        });
      } else if (kind === 'breath') {
        add(ct, 2.2, (tt, p) => limit(Math.pow(Math.sin(Math.PI * p), 2) * noise() * 0.09));
      } else if (kind === 'mech') {
        add(ct, 2.2, (tt) => {
          const env = Math.min(1, tt / 0.3) * Math.exp(-Math.max(0, tt - 1.4) * 3);
          return limit(env * (Math.sin(TAU * 30 * tt) * 0.8 + noise() * 0.3) * 0.9);
        });
      } else if (kind === 'clank') {
        add(ct, 0.7, (tt) => {
          const bp = Math.sin(TAU * 2400 * tt) * Math.exp(-tt * 14) + Math.sin(TAU * 3170 * tt) * Math.exp(-tt * 18);
          const body = Math.sin(TAU * 190 * tt) * Math.exp(-tt * 7);
          return limit((bp * 0.5 + body * 0.55 + noise() * 0.22 * Math.exp(-tt * 26)) * 0.9);
        });
      } else if (kind === 'boomSoft') {
        add(ct, 1.6, (tt) => Math.sin(TAU * 40 * tt) * Math.exp(-tt * 2.4) * 0.7);
      } else if (kind === 'sting') {
        add(ct, 2.0, (tt, p) => limit((Math.sin(TAU * 660 * tt) + 0.7 * Math.sin(TAU * 991 * tt)) * Math.exp(-tt * 3.2) * 0.2));
      } else if (kind === 'radioBeep') {
        add(ct, 0.24, (tt) => {
          const f = (tt % 0.12) < 0.06 ? 880 : 660;
          return limit(Math.sin(TAU * f * tt) * Math.exp(-tt * 22) * 0.14);
        });
      } else if (kind === 'bubble') {
        add(ct, 0.16, (tt, p) => limit(Math.sin(TAU * (300 + 260 * p) * tt) * Math.sin(Math.PI * p) * 0.1));
      } else if (kind === 'chime') {
        add(ct, 1.3, (tt, p) => limit((Math.sin(TAU * 330 * tt) + 0.6 * Math.sin(TAU * 262 * tt)) * Math.exp(-tt * 2.6) * 0.12));
      } else if (kind === 'knock') {
        add(ct, 0.9, (tt) => {
          const p1 = Math.sin(TAU * 118 * tt) * Math.exp(-tt * 20) * 0.75;
          const p2 = Math.sin(TAU * 92 * tt) * Math.exp(-tt * 24) * 0.5;
          return limit((p1 + p2 + noise() * Math.exp(-tt * 45) * 0.25) * 0.95);
        });
      } else if (kind === 'ting') {
        // brass key clinking against steel — crisp, high, very short
        add(ct, 0.55, (tt) => {
          const p1 = Math.sin(TAU * 2900 * tt) * Math.exp(-tt * 26) * 0.3;
          const p2 = Math.sin(TAU * 4150 * tt) * Math.exp(-tt * 34) * 0.18;
          const body = Math.sin(TAU * 590 * tt) * Math.exp(-tt * 30) * 0.2;
          return limit(body + p1 + p2);
        });
      } else if (kind === 'glassCrack') {
        add(ct, 1.1, (tt) => {
          const burst = noise() * Math.exp(-tt * 30) * 0.5;
          const ping = Math.sin(TAU * 2900 * tt) * Math.exp(-tt * 9) * 0.22 + Math.sin(TAU * 4100 * tt) * Math.exp(-tt * 12) * 0.14;
          return limit(burst + ping);
        });
      } else if (kind === 'gurney') {
        add(ct, 1.6, (tt, p) => {
          const roll = Math.sin(TAU * 24 * tt) * Math.exp(-tt * 2.2) * 0.3;
          const squeak = Math.sin(TAU * (1700 + 300 * Math.sin(TAU * 2.2 * tt)) * tt) * Math.sin(Math.PI * p) * 0.035;
          return limit(roll + squeak + noise() * 0.05 * Math.exp(-tt * 1.8));
        });
      } else if (kind === 'badgeRip') {
        add(ct, 0.45, (tt) => {
          const rip = noise() * (0.4 + 0.6 * Math.sin(TAU * 38 * tt)) * Math.exp(-tt * 11) * 0.5;
          const snap = Math.sin(TAU * 210 * tt) * Math.exp(-tt * 42) * 0.6;
          return limit(rip + snap);
        });
      } else if (kind === 'flick') {
        add(ct, 0.9, (tt) => {
          const z = (Math.sin(TAU * 100 * tt) * 0.3 + noise() * 0.3) * (0.5 + 0.5 * Math.sin(TAU * 9 * tt));
          return limit(z * Math.exp(-tt * 4) * 0.35);
        });
      } else if (kind === 'glitch_err') {
        add(ct, 1.3, (tt) => {
          const st = (Math.sin(TAU * 120 * tt) * 0.4 + noise() * 0.4) * (Math.sin(TAU * 13 * tt) > 0 ? 1 : 0.1);
          return limit(st * Math.exp(-tt * 2.2) * 0.5);
        });
      } else if (kind === 'screech') {
        add(ct, 1.6, (tt, p) => {
          const f = 950 - 380 * p;
          return limit(((2 * ((tt * f) % 1) - 1) * 0.12 + noise() * 0.1) * Math.sin(Math.PI * p));
        });
      } else if (kind === 'buzz') {
        // red warning — rough square ~180 Hz with a fast 4 Hz on/off gate, ~1.2 s
        add(ct, 1.2, (tt) => {
          const gate = (Math.sin(TAU * 4 * tt) > -0.2 ? 1 : 0.08);
          const sq = Math.sign(Math.sin(TAU * 180 * tt)) * 0.5 + Math.sin(TAU * 183 * tt) * 0.25;
          return limit(sq * gate * Math.exp(-tt * 1.1) * 0.3);
        });
      } else if (kind === 'ding') {
        // arrival — two-tone chime, 880 then 660 Hz, ~0.9 s
        add(ct, 0.45, (tt) => limit(Math.sin(TAU * 880 * tt) * Math.exp(-tt * 9) * 0.3));
        add(ct + 0.42, 0.5, (tt) => limit(Math.sin(TAU * 660 * tt) * Math.exp(-tt * 6) * 0.32 + Math.sin(TAU * 1320 * tt) * Math.exp(-tt * 9) * 0.1));
      } else if (kind === 'creak') {
        // ceiling bars under load — slow metal groan 120→90 Hz + AM, ~1.4 s
        add(ct, 1.4, (tt, p) => {
          const f = 120 - 30 * p;
          const g = 2 * ((tt * f) % 1) - 1;
          return limit((g * 0.16 + noise() * 0.05) * (0.55 + 0.45 * Math.sin(TAU * 2.3 * tt + 1)) * Math.sin(Math.PI * Math.min(1, p * 1.25)) * 0.75);
        });
      } else if (kind === 'cables') {
        // shaft groan under the cabin — 55 Hz rumble + high steel whine, ~2 s
        add(ct, 2.0, (tt, p) => {
          const lo = Math.sin(TAU * 55 * tt) * 0.3 + Math.sin(TAU * 57 * tt) * 0.2;
          const wh = (2 * ((tt * 1240) % 1) - 1) * 0.045 * (0.5 + 0.5 * Math.sin(TAU * 1.7 * tt));
          return limit((lo + wh + noise() * 0.05) * Math.sin(Math.PI * p) * 0.5);
        });
      } else if (kind === 'scrape') {
        // the 20 KG weight sliding — filtered noise sweep, ~1.2 s
        add(ct, 1.2, (tt, p) => {
          let f = 240 + 700 * p; let v = 0;
          v = v * 0.86 + noise() * 0.14;
          return limit((v * 1.6 + noise() * 0.08) * Math.sin(Math.PI * p) * (0.28 + 0.2 * Math.sin(TAU * 5.5 * tt)) * 0.7);
        });
      } else if (kind === 'beep') {
        // green confirmation — soft 520 Hz blip, 0.15 s
        add(ct, 0.15, (tt) => limit(Math.sin(TAU * 520 * tt) * Math.exp(-tt * 22) * 0.22));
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
    window.__ELEVAUDIO__ = {
      get playing() { return !!node; },
      start(cfg) {
        this.stop();
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        const raw = synth(cfg, 44100, cfg.duration || 276);
        const buf = ctx.createBuffer(1, raw.length, 44100);
        buf.getChannelData(0).set(raw);
        node = ctx.createBufferSource(); node.buffer = buf;
        const g = ctx.createGain(); g.gain.value = 0.9;
        node.connect(g); g.connect(ctx.destination); node.start();
      },
      stop() { if (node) { try { node.stop(); } catch (e) {} node = null; } },
      synth: (cfg) => synth(cfg, 44100, cfg.duration || 276),
    };
  }
})();
