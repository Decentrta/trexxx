// @@SYNTH@@
function stepTimes(t0, t1) {
  const out = []; let last = null;
  for (let t = t0; t < t1; t += 1 / FPS) { const sp = Math.abs(kspeed(t)); if (sp < 12 || !kpos(t).vis) { last = null; continue; } const k = Math.floor((gaitPhAt(GP, t) - Math.PI / 2) / Math.PI); if (last != null && k !== last) out.push(t); last = k; }
  return out;
}
function synth() {
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(1912), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const AMB = [0.5, 0.35, 0.25, 0.3, 0.4, 0.35, 0.35, 0.3, 0.35, 0.25, 0.2];
  let l1 = 0, w1 = 0, w2 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, sec = sceneAt(t);
    const inside = 1 - (sec === 1 || sec === 3 || sec === 7 || sec === 8 ? 0.5 : 0.12);
    if (isBlack(t)) {
      w1 += (n - w1) * 0.02; w2 += (w1 - w2) * 0.02; a[i] += (w1 - w2) * 0.006;
      a[i] += Math.sin(TAU * 44 * t) * 0.02;
      continue;
    }
    const eng = 0.9 + 0.1 * Math.sin(TAU * 0.29 * t);
    a[i] += Math.sin(TAU * 46 * t) * 0.016 * eng * AMB[sec] + Math.sin(TAU * 92 * t + 1) * 0.006 * eng * AMB[sec];
    l1 += (n - l1) * 0.012;
    a[i] += 0.6 * l1 * 2.4 * 0.05 * AMB[sec] * inside;
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03;
    a[i] += (w1 - w2) * 2.2 * 0.02 * AMB[sec] * inside;
    s1 += (n - s1) * (0.04 + 0.10 * wind(t)); s2 += (s1 - s2) * 0.5;
    const live = keyTap(t) > 0.02 ? 1.7 : 1;
    a[i] += (s1 - s2) * 0.020 * live * (sec === 0 || sec === 1 || sec === 4 || sec === 6 || sec === 7 || sec === 8 ? 1 : 0.45);
  }
  const morse = (t0) => { const seq = [1, 1, 3, 1, 3]; let u0 = 0; for (const dn of seq) { const d = 0.09 * dn; burst(t0 + u0, d, (u) => 0.055 * Math.sin(TAU * 600 * u) * Math.sin(Math.PI * Math.min(1, u / 0.012)) * (1 - Math.exp(-u * 30)) * Math.exp(-u * 6)); u0 += d + 0.09; } };
  for (const [s, c, o] of MORSE_EV) morse(cueT(s, c, o));
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  clunk(cueT(0, 0, 0) + 0.5, 0.10, 120);
  clunk(cueT(3, 2, 0) + 0.4, 0.07, 150);                                                // the strip map draws on
  clunk(cueT(4, 2, 0) + 0.3, 0.11, 130); clunk(cueT(4, 2, 0) + 1.0, 0.08, 105); clunk(cueT(4, 2, 0) + 2.1, 0.09, 150);
  clunk(cueT(6, 2, 0) + 0.6, 0.09, 95);                                                 // the first watch block fills
  clunk(cueT(9, 1, 0) + 0.4, 0.09, 110);                                                // the Act page
  const ping = (t0) => burst(t0, 1.4, (u) => 0.05 * Math.sin(TAU * 820 * u) * Math.exp(-u * 3.2) * Math.sin(Math.PI * Math.min(1, u / 0.02)));
  ping(cueT(5, 0, 0) + 0.6);
  ping(cueT(8, 5, 0) + 0.5);                                                            // 'Then the Titanic called'
  ping(cueT(7, 0, 0) + 0.5);                                                            // 'Then Evans called the Titanic again'
  const page = (t0, d) => { for (let u = 0; u < d; u += 0.11) { const tt = t0 + u; burst(tt, 0.06, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.045 * lp * Math.sin(Math.PI * Math.min(1, v / 0.06)); }); } };
  for (const [s, c] of [[2, 8], [3, 0], [3, 3], [4, 2], [5, 3], [8, 2]]) page(cueT(s, c, 0) + 0.2, Math.min(2.6, LINES[G(s, c)].max - 0.4));
  const whoosh = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, u / d))); return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)) * 1.8; }); };
  whoosh(cueT(0, 8, 0), 2.4, 0.3);                                                      // the glide from the ship into the Marconi room
  whoosh(cueT(8, 15, 0), 2.2, 0.26);                                                    // the Carpathia's bow swings
  whoosh(cueT(1, 0, 0), 2.4, 0.28);                                                     // the three-room reveal
  burst(0.15, 2.2, (u) => 0.045 * Math.sin(TAU * 52 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)));
  { const te = AS(10) + (AE(10) - AS(10)) * 0.86; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, u - 6.5) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  for (let i = Math.floor((DUR - 1.5) * SR); i < N; i++) a[i] *= clamp((N - i) / (1.5 * SR), 0, 1);
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / pk; for (let i = 0; i < N; i++) a[i] *= g;
  return a;
}
// @@ASSETS@@
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'titanic_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 4 \u2014 WHAT DID THE TITANIC\u2019S WIRELESS OPERATORS ACTUALLY DO ALL DAY? (the North Atlantic, April 1912) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the 11:30 pm phones-down line lands quietly; the last section is calm, not dramatic.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED \u2014 two operators aboard: Jack Phillips, chief, and Harold Bride, assistant; Marconigrams were passengers\u2019 personal messages; messages for the captain came \u201call the time\u201d; Cape Race was a wireless station ashore in Newfoundland; the Californian\u2019s ice warning reached the Titanic\u2019s bridge in about two minutes; Evans\u2019s own watch times (7:00\u20138:30, 9:00\u201312:30, 1:00\u20133:00, 3:00\u20135:30, 6:00\u201311:20) add up to nearly 15 hours on duty; at night the Titanic\u2019s pair worked 6 hours each; CQD was the Marconi distress call from 1904 and SOS was ratified in 1908; Harold Cottam of the Carpathia was awake and heard the distress call; the Carpathia headed for the scene; by about 2 am ship\u2019s time the Titanic\u2019s power was almost gone; the Radio Act of 1912 required ships to man distress frequencies around the clock.\nHEDGED ON SCREEN \u2014 the \u201cDDD\u201d reading of the Californian exchange is presented as Wikipedia\u2019s account and marked uncertain; whether the Mesaba warning reached the bridge is stated as not clear; Evans\u2019s \u201cKeep out; I am working Cape Race\u201d reading is marked uncertain on screen.\nNOT SHOWN \u2014 no sinking, no lifeboats, no people in the water, no impact with ice, no casualty count, no victim names, no count-up numbers; the episode ends where the power fails and the desk goes quiet.\n';
  fs.writeFileSync(path.join(OUT, 'titanic_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'titanic_mix_voice.sh'), `#!/bin/sh
# usage: ./titanic_mix_voice.sh titanic_2_5d.mp4 titanic_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'titanic_voice_build.sh'), `#!/bin/sh
# usage: ./titanic_voice_build.sh out/titanic_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
