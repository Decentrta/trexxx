"use strict";
(function (root, factory) {
  const A = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = A;
  if (root && typeof root === "object") root.__BODOMaudio = A;
})(typeof self !== "undefined" ? self : this, function () {
  const SR = 44100;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildEvents(S) {
    const ev = [];
    const T = S.times;
    const tone = (t, d, f0, f1, amp, o) => ev.push(Object.assign({ t, d, type: "tone", f0, f1, amp, shape: "sine", atk: 0.01, rel: 0.05 }, o || {}));
    const noise = (t, d, amp, o) => ev.push(Object.assign({ t, d, type: "noise", amp, lp: 0.5, hp: 0, atk: 0.005, rel: 0.03, seed: ev.length }, o || {}));

    tone(0.2, 343, 41, 41, 0, {});
    const bedAmp = [
      [0, 0.05], [52, 0.05], [53, 0.08], [59, 0.09], [95, 0.05], [100, 0.015], [108, 0.07],
      [120, 0.08], [138, 0.1], [144.5, 0.06], [157, 0.05], [168, 0.06], [180, 0.09],
      [209, 0.11], [222, 0.09], [240, 0.035], [258, 0.05], [275, 0.03], [300, 0.11],
      [314.5, 0.07], [333, 0.09], [338, 0.13], [343.2, 0.12], [343.5, 0]
    ];
    for (let i = 0; i < bedAmp.length - 1; i++) {
      const [t0, a0] = bedAmp[i], [t1, a1] = bedAmp[i + 1];
      for (let s = t0; s < t1; s += 4) {
        const seg = Math.min(4, t1 - s);
        const am = lerpA(a0, a1, (s - t0) / Math.max(t1 - t0, 0.001));
        tone(s, seg, 41, 41, am * 0.5, { shape: "sine", atk: 0.4, rel: 0.4 });
        tone(s, seg, 41.6, 41.6, am * 0.3, { shape: "sine", atk: 0.4, rel: 0.4 });
        tone(s, seg, 82.5, 82.5, am * 0.12, { shape: "sine", atk: 0.4, rel: 0.4 });
      }
    }
    function lerpA(a, b, u) { return a + (b - a) * Math.min(Math.max(u, 0), 1); }

    const intRanges = [[0, 52.5], [144.5, 157], [168, 300], [314.5, 343.5]];
    for (const [a, b] of intRanges) {
      for (let s = a; s < b; s += 4) {
        const seg = Math.min(4, b - s);
        let amp = 0.028;
        if (s >= 240 && s < 300) amp = 0.05;
        tone(s, seg, 120, 120, amp, { shape: "sine", atk: 0.3, rel: 0.3 });
        tone(s, seg, 240, 240, amp * 0.35, { shape: "sine", atk: 0.3, rel: 0.3 });
      }
    }

    for (const c of [3.0, 146.2, 183.5, 205.2, 279.2]) {
      noise(c, 0.03, 0.16, { lp: 0.8, hp: 0.3 });
      tone(c, 0.04, 1700, 900, 0.06, { shape: "square", rel: 0.03 });
    }

    heartbeat(40, 52, 64, 0.05);
    heartbeat(108, 120, 74, 0.055);
    heartbeat(214, 232, 84, 0.07);
    heartbeat(258, 298, 58, 0.045);
    heartbeat(320, 343, 96, 0.06);
    function heartbeat(t0, t1, bpm, amp) {
      const per = 60 / bpm;
      for (let t = t0; t < t1; t += per) {
        tone(t, 0.14, 52, 38, amp, { atk: 0.005, rel: 0.1 });
        tone(t + 0.16, 0.1, 46, 34, amp * 0.7, { atk: 0.004, rel: 0.08 });
      }
    }

    whoosh(52.5); whoosh(59); whoosh(120); whoosh(144.5); whoosh(157); whoosh(168); whoosh(300); whoosh(314.5);
    function whoosh(t) {
      noise(t - 0.12, 0.55, 0.09, { lp: 0.25, hp: 0.02, atk: 0.18, rel: 0.3 });
    }

    crickets(59, 95, 0.013, 11);
    crickets(100, 120, 0.011, 12);
    function crickets(t0, t1, amp, seed) {
      let t = t0;
      let r = mulberry32(seed);
      while (t < t1) {
        for (let p = 0; p < 5; p++) noise(t + p * 0.024, 0.012, amp, { lp: 0.75, hp: 0.55, seed: r() * 1e6 | 0 });
        t += 0.4 + r() * 0.5;
      }
    }

    crackle(59, 111, 0.02, 5);
    function crackle(t0, t1, amp, seed) {
      let t = t0;
      const r = mulberry32(seed);
      while (t < t1) {
        noise(t, 0.006 + r() * 0.02, amp * (0.4 + r()), { lp: 0.3 + r() * 0.5, hp: 0.1, seed: r() * 1e6 | 0 });
        t += 0.04 + r() * 0.3;
      }
    }

    noise(T.twigSnap, 0.05, 0.22, { lp: 0.7, hp: 0.4, rel: 0.02 });
    noise(T.twigSnap + 0.02, 0.12, 0.1, { lp: 0.2, hp: 0.05 });

    for (const [tt, aa] of [[95.0, 0.16], [95.65, 0.13], [96.3, 0.18], [96.9, 0.1]]) {
      tone(tt, 0.3, 68, 40, aa, { atk: 0.003, rel: 0.22 });
      noise(tt, 0.12, aa * 0.7, { lp: 0.18, hp: 0 });
    }
    noise(96.5, 1.6, 0.05, { lp: 0.12, hp: 0, atk: 0.4, rel: 0.6 });
    tone(T.scream, 1.5, 880, 260, 0.085, { shape: "saw", vib: [11, 40], atk: 0.03, rel: 0.4 });
    noise(T.scream, 1.4, 0.05, { lp: 0.6, hp: 0.2, atk: 0.03, rel: 0.4 });
    for (let i = 0; i < 8; i++) {
      tone(T.gurgle + i * 0.15, 0.13, 160 + (i % 3) * 40, 90, 0.06, { shape: "sine", vib: [16, 30] });
      noise(T.gurgle + i * 0.15, 0.12, 0.04, { lp: 0.08, hp: 0 });
    }

    for (let t = 120; t < 144.5; t += 60 / (3.4 / 0.78) / 2) {
      noise(t, 0.09, 0.085, { lp: 0.14, hp: 0.02 });
      noise(t + 0.012, 0.05, 0.05, { lp: 0.6, hp: 0.35, seed: (t * 100) | 0 });
    }
    for (let t = 120; t < 144.5; t += 1.05) {
      noise(t, 0.5, 0.028, { lp: 0.3, hp: 0.12, atk: 0.16, rel: 0.28 });
      noise(t + 0.5, 0.45, 0.03, { lp: 0.26, hp: 0.1, atk: 0.14, rel: 0.24 });
    }
    tone(138, 6.5, 190, 780, 0.05, { shape: "saw", atk: 3.5, rel: 1.2, lp: 0.4 });

    noise(157, 0.5, 0.16, { lp: 0.9, hp: 0.4, atk: 0.01, rel: 0.3 });
    noise(157.6, 2.5, 0.05, { lp: 0.85, hp: 0.5, atk: 0.5, rel: 1.0 });
    noise(167.4, 0.4, 0.12, { lp: 0.9, hp: 0.4 });
    tone(158, 9, 300, 60, 0.05, { shape: "saw", atk: 0.5, rel: 1.5, lp: 0.3 });

    tone(180, 60, 55, 37, 0.075, { atk: 12, rel: 6 });

    noise(196.2, 0.5, 0.05, { lp: 0.7, hp: 0.45 });
    noise(203.2, 0.45, 0.06, { lp: 0.5, hp: 0.2, atk: 0.1, rel: 0.2 });
    tone(209.2, 1.4, 46, 30, 0.15, { atk: 0.004, rel: 1.1 });
    noise(209.2, 0.25, 0.1, { lp: 0.3, hp: 0.05 });

    tone(275, 4.2, 420, 1650, 0.05, { shape: "saw", vib: [9, 90], atk: 0.3, rel: 0.4, lp: 0.6 });
    noise(275, 4.2, 0.02, { lp: 0.8, hp: 0.5 });
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 5; k++) {
        tone(284.2 + i * 0.62 + k * 0.09, 0.075, 104, 96, 0.06, { shape: "square", lp: 0.25 });
      }
    }

    tone(302.0, 0.6, 40, 26, 0.2, { atk: 0.003, rel: 0.5 });
    noise(302.0, 0.3, 0.14, { lp: 0.25, hp: 0.03 });
    tone(302.45, 0.4, 48, 30, 0.12, { atk: 0.003, rel: 0.3 });
    noise(302.45, 0.2, 0.07, { lp: 0.4, hp: 0.1 });

    noise(317.4, 0.4, 0.07, { lp: 0.3, hp: 0.08, atk: 0.05, rel: 0.25 });
    for (let t = 319; t < 326; t += 0.72) {
      noise(t, 0.1, 0.06, { lp: 0.12, hp: 0.02 });
    }
    tone(328.2, 0.7, 190, 120, 0.03, { shape: "saw", atk: 0.2, rel: 0.3, lp: 0.3 });
    tone(329.0, 0.5, 58, 34, 0.16, { atk: 0.003, rel: 0.4 });
    noise(329.0, 0.25, 0.12, { lp: 0.2, hp: 0.03 });

    tone(333, 10, 90, 46, 0.06, { shape: "saw", atk: 5, rel: 3, lp: 0.25 });
    tone(338, 2.2, 52, 28, 0.13, { atk: 0.05, rel: 1.6 });

    const L = S.times.lock;
    tone(L, 0.9, 80, 44, 0.16, { atk: 0.002, rel: 0.7 });
    for (const f of [1850, 2760, 3520, 1180]) {
      tone(L + 0.005, 0.5 + f / 8000, f, f * 0.96, 0.045, { shape: "sine", atk: 0.001, rel: 0.4 + f / 6000 });
    }
    noise(L, 0.06, 0.18, { lp: 0.85, hp: 0.4 });
    noise(L + 0.02, 0.8, 0.04, { lp: 0.5, hp: 0.15, atk: 0.01, rel: 0.7 });

    return ev;
  }

  function renderPrimitive(buf, sr, e) {
    const n0 = Math.max(0, Math.floor(e.t * sr));
    const n1 = Math.min(buf.length, Math.floor((e.t + e.d) * sr));
    const atk = Math.max(1, Math.floor((e.atk || 0.005) * sr));
    const rel = Math.max(1, Math.floor((e.rel || 0.05) * sr));
    const total = n1 - n0;
    if (e.type === "tone") {
      let ph = 0;
      const vibR = e.vib ? e.vib[0] : 0, vibD = e.vib ? e.vib[1] : 0;
      for (let i = 0; i < total; i++) {
        const u = i / total;
        const f = e.f0 + (e.f1 - e.f0) * u + (vibR ? Math.sin(2 * Math.PI * vibR * u * e.d) * vibD : 0);
        ph += 2 * Math.PI * f / sr;
        let s;
        if (e.shape === "saw") s = 2 * ((ph / (2 * Math.PI)) % 1) - 1;
        else if (e.shape === "square") s = ((ph / (2 * Math.PI)) % 1) < 0.5 ? 1 : -1;
        else s = Math.sin(ph);
        const env = Math.min(1, i / atk) * Math.min(1, (total - i) / rel);
        buf[n0 + i] += s * e.amp * env;
      }
    } else {
      const rnd = mulberry32((e.seed || 1) | 0);
      let lp = 0, prev = 0;
      const aLP = Math.min(0.999, e.lp || 0.5);
      const aHP = e.hp || 0;
      for (let i = 0; i < total; i++) {
        const w = rnd() * 2 - 1;
        lp += aLP * (w - lp);
        let s = lp;
        if (aHP > 0) { const hp = s - prev; prev = prev + aHP * (s - prev); s = hp; }
        const env = Math.min(1, i / atk) * Math.min(1, (total - i) / rel);
        buf[n0 + i] += s * e.amp * env * 2.2;
      }
    }
  }

  function synth(S, sr) {
    sr = sr || SR;
    const buf = new Float32Array(Math.ceil(S.duration * sr));
    const ev = buildEvents(S);
    for (const e of ev) renderPrimitive(buf, sr, e);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > peak) peak = a; }
    const g = peak > 0.92 ? 0.92 / peak : 1;
    for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * g * 1.25) * 0.9;
    return buf;
  }

  function toWav(samples, sr) {
    sr = sr || SR;
    const n = samples.length;
    const ab = new ArrayBuffer(44 + n * 2);
    const v = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); ws(8, "WAVE");
    ws(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ws(36, "data"); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return Buffer ? Buffer.from(ab) : new Uint8Array(ab);
  }

  let actx = null, playing = false, stopAt = 0;
  function start(S, offset) {
    stop();
    const AC = (typeof AudioContext !== "undefined") ? AudioContext : (typeof webkitAudioContext !== "undefined" ? webkitAudioContext : null);
    if (!AC) return;
    actx = new AC();
    playing = true;
    const off = offset || 0;
    const t0 = actx.currentTime + 0.08;
    const master = actx.createGain();
    master.gain.value = 0.85;
    master.connect(actx.destination);
    const nb = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    for (const e of buildEvents(S)) {
      if (e.t + e.d < off) continue;
      const st = t0 + Math.max(0, e.t - off);
      const dur = e.t < off ? e.d - (off - e.t) : e.d;
      const g = actx.createGain();
      g.connect(master);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(e.amp, st + (e.atk || 0.005));
      g.gain.setValueAtTime(e.amp, st + dur - (e.rel || 0.05));
      g.gain.linearRampToValueAtTime(0.0001, st + dur);
      if (e.type === "tone") {
        const o = actx.createOscillator();
        o.type = e.shape === "saw" ? "sawtooth" : e.shape === "square" ? "square" : "sine";
        o.frequency.setValueAtTime(e.f0, st);
        o.frequency.linearRampToValueAtTime(e.f1, st + dur);
        if (e.vib) {
          const lf = actx.createOscillator(), lg = actx.createGain();
          lf.frequency.value = e.vib[0]; lg.gain.value = e.vib[1];
          lf.connect(lg); lg.connect(o.frequency);
          lf.start(st); lf.stop(st + dur);
        }
        o.connect(g);
        o.start(st);
        o.stop(st + dur + 0.05);
      } else {
        const src = actx.createBufferSource();
        src.buffer = nb;
        src.loop = true;
        let node = src;
        if (e.lp > 0) {
          const f = actx.createBiquadFilter();
          f.type = "lowpass";
          f.frequency.value = 200 + e.lp * 9000;
          node.connect(f); node = f;
        }
        if (e.hp > 0) {
          const f2 = actx.createBiquadFilter();
          f2.type = "highpass";
          f2.frequency.value = 60 + e.hp * 8000;
          node.connect(f2); node = f2;
        }
        node.connect(g);
        src.start(st, Math.random() * 1.5);
        src.stop(st + dur + 0.05);
      }
    }
    stopAt = t0 + (S.duration - off);
  }
  function stop() {
    playing = false;
    if (actx) { try { actx.close(); } catch (e) { } actx = null; }
  }

  return { synth, toWav, buildEvents, start, stop, get playing() { return playing; } };
});
