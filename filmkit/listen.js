'use strict';
// filmkit/listen.js — what a listener would complain about, measured. For agents that cannot hear.
//   cd shorts/<ep> && node ../../listen.js          (needs vcp/ + vcdur.json; builds the sound itself)
// Per shot: level under the voice, level in the pauses, number of sound events. Flags:
//   HOLE   the picture runs on but there is no sound at all for 0.7 s or more (fx.hush is allowed once per film)
//   LOUD   the sound track comes closer than 9 dB to the voice while it speaks
//   FAINT  the sound track is more than 27 dB under the voice: on a phone nobody hears it (aim for 14 to 24)
//   THIN   a pause where the bed is there but too quiet to be heard on a phone
//   DULL   a shot of 3 s or more without one single event: nothing in it seems to touch anything
// It judges balance and rhythm, not whether a creak sounds like a creak: a person listens before the film is approved.
const fs = require('fs'), path = require('path');
const LIMIT = { hole: -60, margin: 9, faint: 27, thin: -52, dullS: 3, holeS: 0.7 };

function listen(ep, dir, ff) {
  const AU = require('./audio.js'), T = ep.opts.T, S = ep.opts.S, sr = 44100, tmp = path.join(dir, 'out'); fs.mkdirSync(tmp, { recursive: true });
  if (!ep.opts.sound) throw new Error('episode has no sound(AU, T)');
  const s = ep.opts.sound(AU, T), vf = path.join(tmp, 'voiceover.wav'); AU.buildVoice(T, dir, vf, ff);
  const b = fs.readFileSync(vf), N = s.length, v = new Float32Array(N); for (let i = 0; i < N && 45 + i * 2 < b.length; i++) v[i] = b.readInt16LE(44 + i * 2) / 32767;
  const gain = ep.opts.sfxGain || 0.10, ka = Math.exp(-1 / (0.015 * sr)), kr = Math.exp(-1 / (0.175 * sr)), H = Math.round(0.02 * sr), n = Math.floor(N / H), ls = new Float32Array(n), lv = new Float32Array(n); let e = 0;
  for (let h = 0; h < n; h++) { let a = 0, c = 0; for (let i = h * H; i < (h + 1) * H; i++) { const p = v[i] * v[i]; e = p + (e - p) * (p > e ? ka : kr); const r = Math.sqrt(e), x = s[i] * gain * (r > 0.03 ? Math.pow(r / 0.03, 1 / 2.5 - 1) : 1); a += x * x; c += p; } ls[h] = 10 * Math.log10(a / H + 1e-12); lv[h] = 10 * Math.log10(c / H + 1e-12); }
  const pw = (arr, idx) => (idx.length ? 10 * Math.log10(idx.reduce((q, h) => q + Math.pow(10, arr[h] / 10), 0) / idx.length) : null);
  const raw = new Float32Array(n); for (let h = 0; h < n; h++) { let a = 0; for (let i = h * H; i < (h + 1) * H; i++) a += s[i] * s[i]; raw[h] = 10 * Math.log10(a / H + 1e-12); }
  const shots = S.flat().map(q => {
    const i0 = Math.floor(q.t0 * sr / H), i1 = Math.min(n, Math.floor(q.t1 * sr / H)), all = []; for (let h = i0; h < i1; h++) all.push(h);
    const sp = all.filter(h => lv[h] > -40), pause = all.filter(h => lv[h] < -55), under = pw(ls, sp), voice = pw(lv, sp), rest = pw(ls, pause); let ev = 0, last = -9; for (let h = i0 + 3; h < i1; h++) { const base = (raw[h - 2] + raw[h - 3]) / 2; if (raw[h] - base > 5 && raw[h] > -50 && h - last > 3) { ev++; last = h; } }
    let run = 0, hole = 0; for (const h of all) { run = ls[h] < LIMIT.hole && lv[h] < -55 ? run + 1 : 0; hole = Math.max(hole, run); }
    const flags = [], meant = (s.hush || []).some(z => z[0] < q.t1 && z[1] > q.t0); if (hole * H / sr >= LIMIT.holeS && !meant) flags.push('HOLE'); if (sp.length > 10 && voice - under < LIMIT.margin) flags.push('LOUD'); if (sp.length > 10 && !meant && voice - under > LIMIT.faint) flags.push('FAINT'); if (pause.length * H / sr > 0.5 && rest < LIMIT.thin && !meant && !flags.includes('HOLE')) flags.push('THIN'); if (q.t1 - q.t0 >= LIMIT.dullS && !ev) flags.push('DULL');
    return { key: q.key, t0: q.t0, margin: sp.length > 10 ? voice - under : null, rest, ev, meant, flags };
  });
  return { shots, hushes: (s.hush || []).length };
}
module.exports = { listen, LIMIT };

if (require.main === module) {
  const dir = path.resolve(process.argv[2] || process.cwd()), name = path.basename(dir), RD = require('./render.js'), CL = RD.loadCanvas(); RD.registerFont(CL);
  const r = listen(require(path.join(dir, name + '.js'))(CL.createCanvas), dir, RD.ffmpegBin()), f = x => (x === null ? '-' : x.toFixed(0));
  console.log('shot    time   under voice  pauses  events  flags'); for (const q of r.shots) console.log(`${q.key.padEnd(7)} ${q.t0.toFixed(1).padEnd(6)} ${(q.margin === null ? '-' : f(q.margin) + ' dB').padEnd(12)} ${(q.rest === null ? '-' : f(q.rest) + ' dB').padEnd(7)} ${String(q.ev).padEnd(7)} ${q.flags.join(' ') || (q.meant ? 'silence (meant)' : '-')}`);
  if (r.shots.some(q => q.flags.length)) process.exitCode = 1;
  console.log(`\n${r.shots.filter(q => q.flags.length).length} of ${r.shots.length} shots flagged${r.hushes > 1 ? `; ${r.hushes} hushes: a film gets one` : ''}`);
}
