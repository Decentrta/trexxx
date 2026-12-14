'use strict';
// filmkit/audio.js — procedural sound bed, captions file, cue sheet and narration mix script.
//
//   const AU = require('../../audio.js');
//   const sy = AU.synth(T, { seed: 1940 });
//   sy.bed({ hum: t => 0.2, air: t => 0.1 });          // room tone, levels per time
//   sy.tick(T.cueAt(/^On the wall hangs/));             // one-shot effects at word-locked times
//   const wav = sy.finish();                            // ducks under every caption line, fades out, normalises
//   AU.writeWav('out/ep_sfx.wav', wav, sy.sr);

const fs = require('fs');
const { clamp, mulberry32 } = require('./util.js');

function synth(T, o = {}) {
  const sr = o.sr || 44100, DUR = T.DUR, N = Math.floor(sr * DUR), a = new Float32Array(N), rnd = mulberry32(o.seed || 1), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * sr), n = Math.floor(dur * sr); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / sr, k); };
  const api = {
    sr, N, data: a, burst,
    // room tone: mains hum (+ harmonic), low rumble, air hiss; each level is a function of time
    bed({ hum = () => 0.2, rumble = () => 0.2, air = () => 0.1, freq = 50 } = {}) {
      let l1 = 0, w1 = 0, w2 = 0, s1 = 0, s2 = 0;
      for (let i = 0; i < N; i++) {
        const t = i / sr, n = rnd() * 2 - 1, h = hum(t), r = rumble(t), ar = air(t);
        a[i] += (Math.sin(TAU * freq * t) * 0.012 + Math.sin(TAU * 2 * freq * t + 1) * 0.004) * h;
        l1 += (n - l1) * 0.012; a[i] += l1 * 0.058 * r;
        w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03; a[i] += (w1 - w2) * 0.035 * r;
        s1 += (n - s1) * 0.06; s2 += (s1 - s2) * 0.5; a[i] += (s1 - s2) * 0.016 * ar;
      }
      return api;
    },
    tick(t0, amp = 0.05) { burst(t0, 0.05, u => amp * Math.sin(TAU * 1100 * u) * Math.exp(-u * 90)); return api; },
    click(t0, amp = 0.05) { burst(t0, 0.03, u => amp * (rnd() * 2 - 1) * Math.exp(-u * 220)); return api; },
    swish(t0, d = 0.6, amp = 0.1) { let lp = 0; burst(t0, d, u => { lp += (rnd() * 2 - 1 - lp) * 0.3; return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)); }); return api; },
    page(t0, d = 1.6, amp = 0.04) { for (let u = 0; u < d; u += 0.11) burst(t0 + u, 0.06, v => amp * (rnd() * 2 - 1) * 0.5 * Math.sin(Math.PI * Math.min(1, v / 0.06))); return api; },
    pour(t0, d = 1.6, amp = 0.03) { burst(t0, d, u => amp * (rnd() * 2 - 1) * Math.sin(Math.PI * Math.min(1, u / d)) * (0.4 + 0.6 * Math.sin(TAU * 5 * u))); return api; },
    repeat(fn, t0, t1, every) { for (let t = t0; t < t1; t += every) fn(t); return api; },
    breaths(amp = 0.02) { for (let i = 1; i < T.SEC.length; i++) burst(T.SEC[i].t0, 0.16, u => amp * Math.sin(Math.PI * Math.min(1, u / 0.16)) * (rnd() * 2 - 1)); return api; },
    finish({ duck = 0.3, fadeOut = 1.5, peak = 0.9 } = {}) {
      for (const L of T.LINES) { const i0 = Math.floor(L.t * sr), i1 = Math.floor((L.t + L.max) * sr); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * sr), (i1 - i) / (0.25 * sr)); a[i] *= 1 - duck * clamp(k, 0, 1); } }
      for (let i = Math.max(0, Math.floor((DUR - fadeOut) * sr)); i < N; i++) a[i] *= clamp((N - i) / (fadeOut * sr), 0, 1);
      let pk = 1e-9; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
      const g = peak / pk; for (let i = 0; i < N; i++) a[i] *= g;
      return a;
    },
  };
  return api;
}

function writeWav(file, f32, sr = 44100) {
  const n = f32.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(clamp(f32[i], -1, 1) * 32767), 44 + i * 2);
  fs.writeFileSync(file, b);
}
const ts = x => { const ms = Math.round(x * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
const srt = T => T.LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n');
function cueSheet(T, head, footer) {
  let s = (head || 'voice-over cue sheet') + '\nEach line must START at the time shown and fit inside its window.\n\n';
  T.LINES.forEach((l, i) => { s += `${String(i + 1).padStart(3)}  ${l.t.toFixed(1).padStart(6)}s – ${(l.t + l.max).toFixed(1).padStart(6)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  return s + (footer ? '\n' + footer + '\n' : '');
}
// shell script that places every measured clip exactly at its caption time
function voiceScript(T, pattern = 'vcp/vc_{s}_{k}.mp3', ffmpeg = 'ffmpeg') {
  const parts = T.LINES.map(l => ({ f: pattern.replace('{s}', l.sec + 1).replace('{k}', l.cue + 1), t: l.t }));
  const fc = parts.map((p, j) => `[${j}:a]adelay=${Math.round(p.t * 1000)}[a${j}]`).join(';') + ';' + parts.map((_, j) => `[a${j}]`).join('') + `amix=inputs=${parts.length}:normalize=0,aresample=44100,apad=whole_dur=${T.DUR.toFixed(2)}[v]`;
  return `#!/bin/sh\n# usage: sh voice_build.sh out/voiceover.wav — every clip starts exactly at its caption time\n${ffmpeg} -y ${parts.map(p => `-i ${p.f}`).join(' ')} -filter_complex "${fc}" -map "[v]" -t ${T.DUR.toFixed(2)} -ac 1 -ar 44100 "$1"\n`;
}

module.exports = { synth, writeWav, srt, cueSheet, voiceScript };
