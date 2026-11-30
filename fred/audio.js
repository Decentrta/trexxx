// ═══════════════════════════════════════════════════════════════════════════
// THE FRED PROBLEM — procedural audio (FILMKIT API unchanged)
//   synth(S) → {data:{L,R,N}, SR} · writeWav(path,{data,SR}) · SR
//   Beds: hum (fluorescent), hvac, radio (AM broadcast), scanner (police
//   band), tape (found cassette), drone (dread pad), ring (phone line).
//   Cues: phone + office foley, the four diegetic voices, the transfer.
//   Whisper discipline: 3 whispers + 1 payoff line. One sting (the transfer).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = typeof require === 'function' && require('fs');
const TAU = Math.PI * 2;
const SR = 44100;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function envArray(kf, n, def) {
  const out = new Float32Array(n);
  let v = def, ki = 0;
  for (let i = 0; i < n; i++) {
    const t = i / 100;
    while (ki < kf.length && t >= kf[ki][0]) { v = kf[ki][1]; ki++; }
    out[i] = v;
  }
  return out;
}

function synth(S) {
  const dur = S.duration;
  const N = Math.ceil(dur * SR);
  const mixL = new Float32Array(N), mixR = new Float32Array(N);
  const rnd = mulberry32(7104);
  const noise = () => rnd() * 2 - 1;

  const add = (t0, len, fn, gain = 1, pan = 0) => {
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    for (let i = i0; i < i1; i++) {
      const tt = (i - t0 * SR) / SR;
      const p = tt / len;
      const v = fn(tt, p) * gain;
      if (v) {
        mixL[i] += v * (1 - Math.max(0, pan));
        mixR[i] += v * (1 + Math.min(0, pan));
      }
    }
  };

  // ── beds ──────────────────────────────────────────────────────────────────
  const beds = {};
  const bed = (name, len, fn) => {
    const b = new Float32Array(Math.ceil(len * SR));
    let st = 0;
    for (let i = 0; i < b.length; i++) {
      const tt = i / SR;
      const r = fn(tt, () => { const n = noise(); const o = st + 0.02 * (n - st); st = o; return o; });
      b[i] = r;
    }
    beds[name] = b;
  };

  bed('hum', dur, (tt, lp) => {          // fluorescent ballast, 120 Hz + friends
    const fl = 0.9 + 0.1 * Math.sin(TAU * 0.7 * tt) * Math.sin(TAU * 0.13 * tt + 1);
    return (Math.sin(TAU * 120 * tt) * 0.20 + Math.sin(TAU * 240 * tt) * 0.07
      + Math.sin(TAU * 360 * tt) * 0.03 + lp() * 0.015) * fl;
  });
  bed('hvac', dur, (tt, lp) => {         // air handling, low broadband
    const slow = 0.6 + 0.4 * Math.sin(TAU * 0.06 * tt);
    return lp() * (0.05 + 0.10 * slow) + Math.sin(TAU * 55 * tt) * 0.015 * slow;
  });
  bed('radio', dur, (tt, lp) => {        // AM night broadcast: voiceish warble under carrier
    const carr = Math.sin(TAU * 880 * tt) * 0.02;
    const voice = Math.sin(TAU * 190 * tt) * (0.35 + 0.65 * Math.abs(Math.sin(TAU * 3.3 * tt) * Math.sin(TAU * 1.1 * tt + 1)));
    const sta = lp() * 0.25;
    return (voice * 0.055 + sta * 0.05 + carr * (0.6 + 0.4 * Math.sin(TAU * 0.19 * tt))) * 0.9;
  });
  bed('scanner', dur, (tt, lp) => {      // police band: gated static bursts + beep ghost
    const gate = Math.sin(TAU * 0.5 * tt) > 0.55 ? 1 : 0.12;
    const burst = lp() * 0.5 * gate;
    const unit = Math.sin(TAU * 620 * tt) * (Math.sin(TAU * 1.3 * tt) > 0.7 ? 0.01 : 0);
    return burst * 0.14 + unit;
  });
  bed('tape', dur, (tt, lp) => {         // cassette: hiss + wow/flutter pitch sag
    const flut = 1 + 0.012 * Math.sin(TAU * 0.8 * tt) + 0.006 * Math.sin(TAU * 4.7 * tt);
    const hiss = lp() * 0.30;
    const hum = Math.sin(TAU * 62 * flut * tt) * 0.012;
    return hiss * (0.10 + 0.06 * Math.sin(TAU * 0.21 * tt)) + hum;
  });
  bed('drone', dur, (tt, lp) => {        // dread chord pad, G minor-ish
    return (Math.sin(TAU * 98 * tt) * 0.30 + Math.sin(TAU * 116.5 * tt) * 0.18
      + Math.sin(TAU * 146.8 * tt) * 0.12 + Math.sin(TAU * 196 * tt) * 0.06)
      * 0.09 * (0.75 + 0.25 * Math.sin(TAU * 0.043 * tt)) + lp() * 0.018;
  });
  bed('ring', dur, (tt) => {             // the hold line: distant dissonant chorus
    const ph = (tt * 0.4) % 1;
    const env = Math.exp(-Math.max(0, ph - 0.12) * 9) * (ph < 0.12 ? ph / 0.12 : 1);
    return (Math.sin(TAU * 941 * tt) * 0.4 + Math.sin(TAU * 1209 * tt) * 0.3
      + Math.sin(TAU * 733 * tt) * 0.25) * env * 0.055;
  });

  if (S.audio && S.audio.beds) {
    for (const key of Object.keys(S.audio.beds)) {
      if (!beds[key]) continue;
      const e = envArray(S.audio.beds[key], Math.ceil(dur * 100), 0);
      const b = beds[key];
      const step = SR / 100;
      for (let i = 0; i < N; i++) {
        const g = e[Math.min(e.length - 1, Math.floor(i / step))];
        const v = b[i] * g;
        mixL[i] += v; mixR[i] += v;
      }
    }
  }

  // ── cue kinds ─────────────────────────────────────────────────────────────
  const kinds = {
    ring: (ct) => {   // desk phone bell, two-shake burst
      for (const off of [0, 0.55]) {
        add(ct + off, 0.42, (tt, p) => {
          const env = Math.min(1, p * 30) * Math.exp(-p * 6);
          const trem = Math.sin(TAU * 22 * tt) > 0 ? 1 : 0.35;
          return (Math.sin(TAU * 1040 * tt) * 0.5 + Math.sin(TAU * 1310 * tt) * 0.3) * env * trem * 0.24;
        }, 0.5, -0.08);
      }
    },
    ringChorus: (ct, c) => {  // every phone on the floor at once
      const d = (c && c.d) || 9;
      for (let k = 0; k < 7; k++) {
        const pan = (k - 3) * 0.22;
        const f = 900 + k * 90 + (k % 2) * 60;
        add(ct, d, (tt, p) => {
          const cyc = (tt * (0.9 + k * 0.07)) % 2;
          const env = cyc < 0.5 ? Math.exp(-cyc * 7) : 0;
          return Math.sin(TAU * f * tt) * env * 0.05;
        }, 0.5, pan);
      }
    },
    hangup: (ct) => {  // handset cradle click + dial tone cut
      add(ct, 0.05, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 700 * tt) * 0.4) * Math.exp(-p * 40) * 0.5, 0.4, -0.05);
      add(ct + 0.04, 0.3, (tt, p) => Math.sin(TAU * 425 * tt) * Math.exp(-p * 10) * 0.06, 0.35, -0.05);
    },
    key: (ct, c) => {  // keyboard: irregular key clatter
      const d = (c && c.d) || 1.4;
      let tt = 0;
      while (tt < d) {
        const dt = 0.04 + rnd() * 0.11;
        add(ct + tt, 0.03, (t2, p) => (noise() * 0.5 + Math.sin(TAU * 1900 * t2) * 0.3) * Math.exp(-p * 55) * 0.3, 0.3, (rnd() - 0.5) * 0.4);
        tt += dt;
      }
    },
    beep: (ct) => {   // console confirmation blip
      add(ct, 0.11, (tt, p) => Math.sin(TAU * 1180 * tt) * Math.exp(-p * 24) * 0.16, 0.42, 0.05);
    },
    paper: (ct) => {  // dry page turn
      add(ct, 0.32, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 9; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        return v * Math.sin(Math.PI * Math.min(1, p * 1.1)) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 13 * tt))) * 0.1;
      }, 0.32, -0.04);
    },
    slide: (ct) => {  // something pushed across a desk
      add(ct, 0.5, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * (0.5 + 0.5 * Math.sin(TAU * 7 * tt)) * 0.09;
      }, 0.4, 0.06);
    },
    tapeClick: (ct) => {  // cassette deck keys
      add(ct, 0.04, (tt, p) => (Math.sin(TAU * 1500 * tt) * 0.5 + noise() * 0.5) * Math.exp(-p * 60) * 0.45, 0.45, 0.1);
    },
    hiss: (ct, c) => {  // tape leader hiss before the voice
      const d = (c && c.d) || 2;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 7; k++) { const n = noise(); st += 0.55 * (n - st); v += st; }
        return v * Math.min(1, p * 6) * Math.exp(-p * 2.4) * 0.09;
      }, 0.4, 0);
    },
    voice2: (ct, c) => {  // a second voice on the tape — not Fred
      const d = (c && c.d) || 1.4;
      add(ct, d, (tt, p) => {
        const f = 230 + 40 * Math.sin(TAU * 2.1 * tt);
        const syll = 0.5 + 0.5 * Math.abs(Math.sin(TAU * 3.7 * tt) * Math.sin(TAU * 1.3 * tt + 0.7));
        const flut = 1 + 0.01 * Math.sin(TAU * 0.8 * tt);
        return Math.sin(TAU * f * flut * tt) * syll * Math.sin(Math.PI * Math.min(1, p * 1.05)) * 0.055;
      }, 0.5, 0.08);
    },
    whisper: (ct, c) => {  // Fred, in the gaps
      const d = (c && c.d) || 1.6;
      add(ct, d, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 10; k++) { const n = noise(); st += 0.45 * (n - st); v += st; }
        const form = 0.5 + 0.5 * Math.sin(TAU * 2.4 * tt + 1) * Math.sin(TAU * 0.9 * tt);
        const syll = 0.6 + 0.4 * Math.sin(TAU * 3.3 * tt);
        return v * form * syll * Math.min(1, p * 8) * Math.exp(-Math.max(0, p - 0.75) * 5) * 0.1;
      }, (c && c.a) || 0.16, -0.05);
    },
    whisperLine: (ct, c) => {  // THE payoff line: 6 syllable bumps, inside the head
      const d = (c && c.d) || 2.2;
      const syl = [0.15, 0.5, 0.85, 1.25, 1.6, 1.95];
      syl.forEach((st, k) => {
        add(ct + st, 0.34, (tt, p) => {
          let v = 0, sn = 0;
          for (let q = 0; q < 9; q++) { const n = noise(); sn += 0.45 * (n - sn); v += sn; }
          const f = 1400 + 900 * Math.sin(k * 2.1);
          const form = v * 0.7 + Math.sin(TAU * f * tt) * 0.25 * v;
          return form * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.115;
        }, 0.6, (k % 2 ? 0.12 : -0.12));
      });
      add(ct, d, (tt, p) => Math.sin(TAU * 48 * tt) * Math.sin(Math.PI * p) * 0.05, 0.5, 0);
    },
    transfer: (ct) => {  // THE sting: relay clack + rising line drop
      add(ct, 0.09, (tt, p) => (noise() * 0.8 + Math.sin(TAU * 900 * tt) * 0.4) * Math.exp(-p * 38) * 0.6, 0.6, 0);
      add(ct + 0.05, 1.5, (tt, p) => {
        const f = 1400 - 1250 * p;
        return Math.sin(TAU * f * tt) * Math.exp(-p * 3.2) * 0.12;
      }, 0.55, 0);
      add(ct + 0.1, 2.2, (tt, p) => Math.sin(TAU * (42 - 14 * p) * tt) * Math.exp(-p * 1.9) * 0.4, 0.6, 0);
    },
    dial: (ct) => {  // DTMF string, too slow
      const seq = [697, 770, 852, 941];
      seq.forEach((f, k) => {
        add(ct + k * 0.42, 0.24, (tt, p) => Math.sin(TAU * f * tt) * 0.5 * Math.sin(TAU * 1336 * tt) * 0.5 * Math.min(1, p * 8) * Math.exp(-p * 4), 0.3, 0);
      });
    },
    clack: (ct) => {  // a breaker / light bar dying
      add(ct, 0.07, (tt, p) => (noise() * 0.7 + Math.sin(TAU * 420 * tt) * 0.5) * Math.exp(-p * 42) * 0.55, 0.5, (rnd() - 0.5) * 0.5);
      add(ct + 0.02, 0.4, (tt, p) => Math.sin(TAU * 190 * tt) * Math.exp(-p * 12) * 0.08, 0.4, 0);
    },
    glitch: (ct) => {  // digital corruption burst
      add(ct, 0.3, (tt, p) => {
        const f = 300 + Math.floor(Math.sin(tt * 90) * 4) * 380;
        return ((Math.sin(TAU * f * tt) > 0 ? 1 : -1) * 0.25 + noise() * 0.3) * Math.min(1, p * 10) * Math.exp(-p * 7) * 0.14;
      }, 0.5, 0);
    },
    clockTick: (ct, c) => {  // the 03:33 clock, ticking wrong
      const d = (c && c.d) || 3;
      for (let tt = 0; tt < d; tt += 0.62) {
        add(ct + tt, 0.03, (t2, p) => (noise() * 0.4 + Math.sin(TAU * 2600 * t2) * 0.4) * Math.exp(-p * 70) * 0.3, 0.26, 0.14);
      }
    },
    doorClose: (ct) => {  // heavy fire door
      add(ct, 0.12, (tt, p) => (noise() * 0.6 + Math.sin(TAU * 130 * tt) * 0.6) * Math.exp(-p * 26) * 0.5, 0.5, 0.1);
      add(ct + 0.1, 0.8, (tt, p) => Math.sin(TAU * 88 * tt) * Math.exp(-p * 7) * 0.09, 0.45, 0.1);
    },
    thud: (ct) => {
      add(ct, 0.32, (tt, p) => (Math.sin(TAU * (62 - 30 * p) * tt) * 0.9 + noise() * 0.25) * Math.exp(-p * 9), 0.5, 0);
    },
    steps: (ct, c) => {
      const rate = (c && c.rate) || 0.5, n = Math.max(1, Math.round(((c && c.d) || 1) / rate));
      for (let k = 0; k < n; k++) {
        add(ct + k * rate, 0.13, (tt, p) => {
          const env = Math.exp(-p * 18);
          return (Math.sin(TAU * (95 - 35 * p) * tt) * 0.5 + noise() * 0.28) * env * 0.4;
        }, (c && c.g) || 0.24, (k % 2 ? 1 : -1) * ((c && c.pan) || 0.1));
      }
    },
    chairScrape: (ct) => {
      add(ct, 0.55, (tt, p) => {
        let v = 0, st = 0;
        for (let k = 0; k < 8; k++) { const n = noise(); st += 0.5 * (n - st); v += st; }
        return v * Math.sin(Math.PI * p) * (0.6 + 0.4 * Math.sin(TAU * 17 * tt)) * 0.11;
      }, 0.4, 0);
    },
  };

  if (S.audio && S.audio.cues) {
    for (const c of S.audio.cues) {
      if (kinds[c.kind]) kinds[c.kind](c.t, c);
      else console.warn('unknown cue kind:', c.kind, 'at t=' + c.t);
    }
  }

  // master: soft clip + fade out
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (dur - i / SR) / 1.5);
    mixL[i] = Math.tanh(mixL[i] * 1.55) * fade;
    mixR[i] = Math.tanh(mixR[i] * 1.55) * fade;
  }
  return { data: { L: mixL, R: mixR, N }, SR };
}

function writeWav(path, { data }) {
  const { L, R, N } = data;
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
  }
  fs.writeFileSync(path, buf);
}

module.exports = { synth, writeWav, SR };

if (typeof window !== 'undefined') {
  let actx = null, node = null;
  window.__FREDaudio = {
    get playing() { return !!node; },
    start(S) {
      this.stop();
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const out = synth(S);
      const buf = actx.createBuffer(2, out.data.N, out.SR);
      buf.getChannelData(0).set(out.data.L);
      buf.getChannelData(1).set(out.data.R);
      node = actx.createBufferSource(); node.buffer = buf;
      const g = actx.createGain(); g.gain.value = 0.9;
      node.connect(g); g.connect(actx.destination); node.start();
    },
    stop() { if (node) { try { node.stop(); } catch (e) {} node = null; } },
  };
}
