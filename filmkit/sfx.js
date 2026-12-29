'use strict';
// filmkit/sfx.js — the sound-effects library: every sound is synthesised here, so there is nothing to license or upload.
//
//   const FX = require('../../sfx.js');
//   function sound(AU, T) {
//     const sy = AU.synth(T, { seed: 7 }), fx = FX.kit(sy, { room: 'cabin' });      // room: none | cabin | stone | open
//     fx.loop('sea', 0, 12, 0.5);                       // beds: sea wind hum engine rumble air static fire crowd
//     fx.clock(T.cueAt(/^By half past/), 1);            // one-shots: fx.<name>(time, amp)
//     return fx.finish();                               // reverb, fades, level. Never call sy.finish() as well.
//   }
// Times come from T.cueAt(/words/), a shot's t0, or the SAME function that moves the picture (see morse, and `swing`
// in shorts/style_test). Never type a time by hand: it breaks when the voice changes.
// amp 1 = this sound's natural level; stay between 0.3 and 1.5. The film's sound level is `sfxGain` on the episode.
const { clamp, mulberry32, sm } = require('./util.js');
const TAU = Math.PI * 2;

// ── Morse (International code, as Marconi ships used). Drives the hand, the key, the tape on screen and the sound. ──
const CODE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
function morse(text, unit = 0.06) {                              // → { marks: [{ t, d, ch, first }], dur, unit }  (t from 0)
  const marks = []; let u = 0;
  for (const ch of String(text).toUpperCase()) {
    if (ch === ' ') { u += 4; continue; } const c = CODE[ch]; if (!c) continue;
    [...c].forEach((s, i) => { const d = s === '-' ? 3 : 1; marks.push({ t: u * unit, d: d * unit, ch, first: i === 0 }); u += d + 1; }); u += 2;
  }
  return { marks, unit, dur: marks.length ? marks[marks.length - 1].t + marks[marks.length - 1].d : 0 };
}
const keyDown = (M, lt, ease = 0.022) => { let p = 0; for (const m of M.marks) p = Math.max(p, Math.min(sm((lt - m.t + ease) / ease), sm((m.t + m.d + ease - lt) / ease))); return clamp(p, 0, 1); };   // 0 up … 1 down

const ROOMS = { none: null, cabin: { d: [0.0123, 0.0171, 0.0213, 0.0269], fb: 0.55, wet: 0.35, damp: 0.45 }, stone: { d: [0.0297, 0.0371, 0.0411, 0.0437], fb: 0.8, wet: 0.5, damp: 0.3 }, open: { d: [0.09, 0.131, 0.173, 0.211], fb: 0.35, wet: 0.2, damp: 0.6 } };
function kit(sy, o = {}) {
  const { sr, N, data } = sy, send = new Float32Array(N), rnd = mulberry32((o.seed || 11) * 7919), nz = () => rnd() * 2 - 1;
  const put = (t0, dur, fn, wet = 1) => { const i0 = Math.round(t0 * sr), n = Math.round(dur * sr); for (let k = 0; k < n; k++) { const i = i0 + k; if (i < 0 || i >= N) continue; const v = fn(k / sr, k); data[i] += v; send[i] += v * wet; } };
  // struck object: modes [[hz, level, seconds to die]], plus a short contact noise
  const hit = (t, modes, amp, noise = 0.3, wet = 1) => { const L = Math.max(...modes.map(m => m[2])) * 4; let lp = 0; put(t, Math.min(3, L), u => { let v = 0; for (const [f, a, d] of modes) v += a * Math.sin(TAU * f * u) * Math.exp(-u / d); if (u < 0.02) { lp += (nz() - lp) * 0.6; v += lp * noise * Math.exp(-u * 260); } return v * amp * Math.min(1, u * 3000); }, wet); };
  const band = (t, dur, lo, hi, env, amp, wet = 1) => { let a = 0, b = 0; const ka = 1 - Math.exp(-TAU * hi / sr), kb = 1 - Math.exp(-TAU * lo / sr); put(t, dur, u => { const n = nz(); a += (n - a) * ka; b += (a - b) * kb; return (a - b) * env(u) * amp; }, wet); };
  const jit = s => 1 + (rnd() - 0.5) * s, bell = d => u => Math.sin(Math.PI * clamp(u / d, 0, 1));
  const fx = {
    put: (...q) => { put(...q); return fx; }, hit: (...q) => { hit(...q); return fx; }, band: (...q) => { band(...q); return fx; }, send,
    // hands and tools
    keyClick(t, a = 1, up = false) { hit(t, up ? [[2650 * jit(0.04), 0.5, 0.012], [4300, 0.25, 0.007]] : [[1480 * jit(0.04), 0.7, 0.016], [3120, 0.45, 0.01], [210, 0.5, 0.02]], 0.16 * a * (up ? 0.6 : 1), 0.8); return fx; },
    morseKey(t0, M, a = 1) { for (const m of M.marks) { fx.keyClick(t0 + m.t, a); fx.keyClick(t0 + m.t + m.d, a, true); } return fx; },
    morseTone(t0, M, a = 1, hz = 620) { for (const m of M.marks) put(t0 + m.t, m.d + 0.012, u => 0.055 * a * (Math.sin(TAU * hz * u) + 0.35 * Math.sin(TAU * hz * 2 * u) + 0.15 * Math.sin(TAU * hz * 3 * u)) * Math.min(1, u / 0.006, (m.d + 0.012 - u) / 0.008), 0.5); return fx; },   // heard in headphones
    spark(t0, M, a = 1) { for (const m of M.marks) { let lp = 0; put(t0 + m.t, m.d, u => { const ph = (u * 480) % 1; lp += (nz() * Math.exp(-ph * 7) - lp) * 0.35; return 0.16 * a * lp * Math.min(1, u / 0.004, (m.d - u) / 0.006); }, 1.4); } return fx; },   // rotary spark transmitter through a door
    chisel(t, a = 1) { hit(t, [[2150 * jit(0.05), 0.5, 0.03], [3370 * jit(0.05), 0.35, 0.02], [5200, 0.15, 0.012]], 0.2 * a, 1); hit(t, [[170, 0.8, 0.025]], 0.22 * a, 0.3); band(t + 0.05, 0.45, 1800, 6500, u => Math.exp(-u * 7) * (rnd() < 0.25 ? 1 : 0.25), 0.1 * a); return fx; },
    scratch(t, d = 0.2, a = 1) { band(t, d, 1800, 7000, u => bell(d)(u) * (0.6 + 0.4 * Math.sin(u * 190)), 0.12 * a, 0.5); return fx; },                // pen, pencil, reed
    writing(t0, t1, a = 1) { let t = t0; while (t < t1) { const d = 0.08 + 0.18 * rnd(); fx.scratch(t, Math.min(d, t1 - t), a * (0.6 + 0.6 * rnd())); t += d + 0.05 + 0.14 * rnd() + (rnd() < 0.12 ? 0.3 : 0); } return fx; },
    paper(t, a = 1) { const d = 0.35; band(t, d, 900, 8000, u => bell(d)(u) * (rnd() < 0.35 ? 1 : 0.3), 0.16 * a, 0.6); return fx; },
    cloth(t, a = 1, d = 0.4) { band(t, d, 250, 1800, bell(d), 0.16 * a, 0.5); return fx; },
    clink(t, a = 1) { hit(t, [[2890 * jit(0.03), 0.5, 0.11], [4170 * jit(0.03), 0.35, 0.08], [6230, 0.2, 0.05]], 0.12 * a, 0.5); return fx; },                // metal on metal, glass
    tap(t, a = 1) { hit(t, [[320 * jit(0.1), 0.8, 0.03], [710, 0.3, 0.018]], 0.22 * a, 0.5); return fx; },                                              // a hard thing on wood
    button(t, a = 1) { hit(t, [[1100, 0.5, 0.008], [2400, 0.4, 0.006]], 0.14 * a, 1); return fx; },                                                     // switch, console key
    // bodies and rooms
    step(t, a = 1, on = 'wood') { if (on === 'stone') { band(t, 0.09, 300, 3200, u => Math.exp(-u * 45), 0.35 * a); band(t + 0.05, 0.12, 1500, 6000, bell(0.12), 0.05 * a); } else if (on === 'sand') band(t, 0.2, 300, 2600, bell(0.2), 0.16 * a, 0.2); else { hit(t, [[95 * jit(0.1), 1, 0.05], [230 * jit(0.1), 0.4, 0.03]], 0.3 * a, 0.4); } return fx; },
    creak(t, a = 1, d = 0.5) { let ph = 0; put(t, d, u => { const f = 190 + 120 * Math.sin(u * 7) + 60 * u; ph += f / sr; return 0.05 * a * ((ph % 1) * 2 - 1) * bell(d)(u) * (0.5 + 0.5 * Math.sin(u * 95)); }); return fx; },                          // chair, door, ladder
    door(t, a = 1) { fx.creak(t, a, 0.8); hit(t + 0.85, [[72, 1, 0.09], [160, 0.5, 0.05]], 0.5 * a, 0.6); return fx; },
    clock(t, a = 1, tock = false) { hit(t, [[tock ? 1750 : 2100, 0.5, 0.014], [3900, 0.25, 0.008], [430, 0.3, 0.018]], 0.12 * a, 0.7); return fx; },
    clockRun(t0, t1, every = 1, a = 1) { let k = 0; for (let t = t0; t < t1; t += every) fx.clock(t, a, k++ % 2 === 1); return fx; },
    breath(t, a = 1, d = 0.9) { band(t, d, 350, 1500, bell(d), 0.05 * a, 0.3); return fx; },
    // editing sounds: at most one per section
    sub(t, a = 1) { put(t, 1.6, u => 0.4 * a * Math.sin(TAU * (52 - 9 * Math.min(1, u)) * u) * Math.exp(-u * 2.6) * Math.min(1, u * 60), 0.3); return fx; },
    whoosh(t, a = 1, d = 0.6) { band(t, d, 200, 2200, u => Math.pow(bell(d)(u), 2), 0.28 * a, 0.5); return fx; },
    riser(t, d = 2, a = 1) { band(t, d, 300, 3000, u => Math.pow(u / d, 3), 0.2 * a); return fx; },
    // music: a soft felt-piano note, and a phrase [[beat, 'D3', level], …]
    note(t, name, a = 1, len = 3.2) { const s = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, m = /^([A-G])(#|b)?(\d)$/.exec(name), f = 440 * Math.pow(2, (s[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12); put(t, len, u => 0.075 * a * (Math.sin(TAU * f * u) + 0.42 * Math.sin(TAU * f * 2.001 * u) * Math.exp(-u * 1.6) + 0.16 * Math.sin(TAU * f * 3.003 * u) * Math.exp(-u * 3)) * Math.exp(-u * 1.15) * Math.min(1, u / 0.012) * Math.min(1, (len - u) / 0.4), 1.6); return fx; },
    phrase(t0, beat, list, a = 1) { for (const [b, n, l] of list) for (const q of [].concat(n)) fx.note(t0 + b * beat, q, a * (l == null ? 1 : l)); return fx; },
    // beds: 0.6 s fades at both ends, so one can always run across a cut
    loop(kind, t0, t1, level = 0.5, fade = 0.6) {
      const D = t1 - t0, env = u => Math.min(1, u / fade, (D - u) / fade) * level; let a = 0, b = 0, c = 0, d = 0, g = 0;
      const F = { sea: u => { const n = nz(); a += (n - a) * 0.02; b += (a - b) * 0.004; c += (n - c) * 0.12; const sw = 0.55 + 0.45 * Math.sin(u * 0.72) * Math.sin(u * 0.31 + 1); return (a - b) * 0.42 * sw + (c - a) * 0.035 * sw * sw; },
        wind: u => { const n = nz(), k = 0.02 + 0.014 * Math.sin(u * 0.5) + 0.008 * Math.sin(u * 1.3); a += (n - a) * k; b += (a - b) * 0.006; return (a - b) * 0.34; },
        hum: u => Math.sin(TAU * 50 * u) * 0.022 + Math.sin(TAU * 100 * u + 1) * 0.01 + Math.sin(TAU * 150 * u) * 0.004,
        engine: u => { const n = nz(); a += (n - a) * 0.008; return (a * 0.5 + Math.sin(TAU * 38 * u) * 0.03) * (0.75 + 0.25 * Math.sin(TAU * 1.27 * u)); },
        rumble: () => { a += (nz() - a) * 0.006; b += (a - b) * 0.05; return b * 0.5; },
        air: () => { const n = nz(); a += (n - a) * 0.08; b += (n - b) * 0.02; return (a - b) * 0.05; },
        static: () => { const n = nz(); a += (n - a) * 0.4; b += (n - b) * 0.12; if (rnd() < 0.00035) g = 1; g *= 0.985; return (a - b) * (0.028 + 0.22 * g); },
        fire: () => { const n = nz(); a += (n - a) * 0.03; if (rnd() < 0.0002) g = 1; g *= 0.975; d += (nz() - d) * 0.5; return a * 0.08 + d * g * 0.25; },
        crowd: u => { const n = nz(); a += (n - a) * 0.09; b += (a - b) * 0.025; return (a - b) * 0.12 * (0.7 + 0.3 * Math.sin(u * 2.1) * Math.sin(u * 3.7)); } }[kind];
      if (!F) throw new Error(`sfx: no loop "${kind}"`); put(t0, D, u => F(u) * env(u), 0.15); return fx;
    },
    hush(t0, t1, keep = 0.1, fade = 0.25) { fx._hush.push([t0, t1, keep, fade]); return fx; }, _hush: [],                                                    // near-silence as a moment: once per film
    finish({ duck = 0.25, fadeOut = 1.2, peak = 0.9 } = {}) {
      const R = ROOMS[o.room || 'cabin'];
      if (R) { const cs = R.d.map(x => ({ b: new Float32Array(Math.round(x * sr)), i: 0, l: 0 })); const ap = [0.005, 0.0017].map(x => ({ b: new Float32Array(Math.round(x * sr)), i: 0 }));
        for (let i = 0; i < N; i++) { let y = 0; for (const c of cs) { const v = c.b[c.i]; c.l += (v - c.l) * (1 - R.damp); c.b[c.i] = send[i] + c.l * R.fb; c.i = (c.i + 1) % c.b.length; y += v; } y *= 0.25; for (const a of ap) { const v = a.b[a.i], x = y + v * 0.6; a.b[a.i] = x; y = v - x * 0.6; a.i = (a.i + 1) % a.b.length; } data[i] += y * R.wet; } }
      for (const [t0, t1, keep, fd] of fx._hush) for (let i = Math.max(0, Math.floor((t0 - fd) * sr)); i < Math.min(N, (t1 + fd) * sr); i++) { const u = i / sr, k = clamp(Math.min((u - t0 + fd) / fd, (t1 + fd - u) / fd), 0, 1); data[i] *= 1 - (1 - keep) * k; }
      const wav = sy.finish({ duck, fadeOut, peak }); wav.hush = fx._hush; return wav;
    },
  };
  return fx;
}
module.exports = { kit, morse, keyDown, CODE };
