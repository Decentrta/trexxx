// @@SYNTH@@
function stepTimes(t0, t1) {
  const out = []; let last = null;
  for (let t = t0; t < t1; t += 1 / FPS) { const sp = Math.abs(kspeed(t)); if (sp < 12 || !kpos(t).vis) { last = null; continue; } const k = Math.floor((gaitPhAt(GP, t) - Math.PI / 2) / Math.PI); if (last != null && k !== last) out.push(t); last = k; }
  return out;
}
function synth() {
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(4242), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const AMB = [0.2, 0.55, 0.14, 0.2, 0.2, 0.4, 0.35, 0.1, 0.08, 0.5];
  let l1 = 0, w1 = 0, w2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, w = wind(t), sec = sceneAt(t);
    const inside = [1, 0, 1, 1, 1, 1, 1, 0, 0, 0][sec] || 0;
    if (isBlack(t)) { w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03; a[i] += (w1 - w2) * 0.008; continue; }
    l1 += (n - l1) * 0.012; const sw = Math.pow(0.5 + 0.5 * Math.sin(TAU * t / 7.3 + 1), 2);
    a[i] += 0.75 * l1 * (0.35 + 0.65 * sw) * 2.4 * 0.08 * AMB[sec] * (1 - inside * 0.8);
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03; const gust = 0.6 + 0.4 * Math.sin(TAU * t * 0.23 + 2) * Math.sin(TAU * t * 0.11 + 1);
    a[i] += (w1 - w2) * 3.4 * (0.015 + 0.13 * w * w) * gust * (1 - inside * 0.85);
    a[i] += Math.sin(TAU * (520 + 260 * w * gust) * t + 2 * Math.sin(TAU * 3 * t)) * 0.003 * w * w * w * (1 - inside * 0.9);
    if (sec === 0) a[i] += Math.sin(TAU * 58 * t) * 0.012 * (0.6 + 0.4 * Math.sin(TAU * 0.4 * t));
    if (sec === 6 && t > cueT(6, 10, 0)) { const u = clamp((t - cueT(6, 10, 0)) / Math.max(0.1, BLACK_T - cueT(6, 10, 0)), 0, 1); a[i] += Math.sin(TAU * 31 * t) * 0.16 * u * u + (rnd() * 2 - 1) * 0.02 * u * u; }
  }
  const bell = (t0, n) => { for (let k = 0; k < (n || 1); k++) burst(t0 + k * 0.42, 1.5, (u) => { let s = 0; for (const [f, g] of [[1244, 1], [1568, 0.6], [2093, 0.35]]) s += Math.sin(TAU * f * u) * g * Math.exp(-u * (2.6 + f / 900)); return 0.09 * s * Math.exp(-u * 1.2); }); };
  for (const b of BELL_EV) bell(b, b > cueT(2, 4, 0) - 0.01 && b < cueT(2, 8, 0) ? 2 : 1);
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  clunk(cueT(0, 0, 0) + 0.5, 0.12, 130);
  clunk(cueT(3, 1, 0) + 0.7, 0.14, 95); clunk(cueT(3, 1, 0) + 0.78, 0.09, 150);
  clunk(cueT(6, 13, 0) + 0.25, 0.2, 90); clunk(cueT(6, 13, 0) + 0.33, 0.1, 140);
  clunk(cueT(9, 3, 0) + 0.4, 0.1, 110);
  const pen = (t0, d) => { for (let u = 0; u < d; u += 0.09) { const tt = t0 + u; burst(tt, 0.07, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.05 * lp * Math.sin(Math.PI * Math.min(1, v / 0.07)); }); } };
  for (const [s, c] of [[2, 8], [4, 11], [4, 12], [4, 13], [5, 12], [6, 4]]) pen(cueT(s, c, 0) + 0.2, Math.min(3.2, LINES[G(s, c)].max - 0.4));
  const whoosh = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, u / d))); return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)) * 1.8; }); };
  whoosh(cueT(5, 13, 0), 3.2, 0.5);
  whoosh(BLACK_T + 0.8, 2.4, 0.32);
  whoosh(cueT(6, 11, 0), 3.4, 0.24);
  burst(0.15, 2.2, (u) => 0.05 * Math.sin(TAU * 49 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)));
  { const te = AS(9) + (AE(9) - AS(9)) * 0.86; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, u - 6.5) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
  for (const st of stepTimes(AS(1), AE(1))) { let lp = 0; burst(st, 0.2, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.3; return 0.12 * lp * 1.6 * Math.exp(-u * 24); }); }
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  for (let i = Math.floor((DUR - 1.5) * SR); i < N; i++) a[i] *= clamp((N - i) / (1.5 * SR), 0, 1);
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / pk; for (let i = 0; i < N; i++) a[i] *= g;
  return a;
}
// @@ASSETS@@
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'signalman_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 2 \u2014 WHAT DID A RAILWAY SIGNALMAN ACTUALLY DO ALL DAY? (Quintinshill, 22 May 1915) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the line "Six forty-nine." lands after a deliberate silence.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED \u2014 block system (one train per section, bell codes, train register); Rule 55 (three minutes, driver sends a man to remind the signalman); the shift arrangement (Tinsley rode the local, arrived about half past six, Meakin stayed on, movements on paper copied later); the local shunted to the southbound main and an empty coal train into the loop; 6:38 express passed safely; the Rule 55 fireman signed the register without reminding; 6:42 troop train offered and accepted; second express accepted; 6:47 signal pulled off; collision about 6:49; the 1/7th Royal Scots, about 500 men, Larbert to Liverpool en route to Gallipoli; gas-lit wooden carriages; soldiers\u2019 roll lost, dead counted from about 226 to 230; 82 not identified; worst railway disaster in Britain; verdicts \u2014 Meakin eighteen months, Tinsley three years, the fireman not guilty; the Board of Trade inquiry blamed "want of discipline" and said track circuits would have prevented it; a railway journal counted 30 similar incidents between 1896 and 1908, none prosecuted; both men released in December 1916.\nHEDGED ON SCREEN \u2014 Tinsley\u2019s epilepsy ("may have contributed" \u2014 his doctor\u2019s note); the death toll shown as a range; the trial month only ("September").\nNOT SHOWN \u2014 the impact, the fire, the injured or the dead; no soldier is named or drawn; the disaster is carried by a cut to black and the numbers.\n';
  fs.writeFileSync(path.join(OUT, 'signalman_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'signalman_mix_voice.sh'), `#!/bin/sh
# usage: ./signalman_mix_voice.sh signalman_2_5d.mp4 signalman_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'signalman_voice_build.sh'), `#!/bin/sh
# usage: ./signalman_voice_build.sh out/signalman_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
