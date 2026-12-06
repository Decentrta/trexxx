// @@SYNTH@@
function stepTimes(t0, t1) {
  const out = []; let last = null;
  for (let t = t0; t < t1; t += 1 / FPS) { const sp = Math.abs(kspeed(t)); if (sp < 12 || !kpos(t).vis) { last = null; continue; } const k = Math.floor((gaitPhAt(GP, t) - Math.PI / 2) / Math.PI); if (last != null && k !== last) out.push(t); last = k; }
  return out;
}
function synth() {
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(4242), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const AMB = [0.5, 0.2, 0.45, 0.45, 0.3, 0.4, 0.45, 0.15, 0.35, 0.5];
  let l1 = 0, w1 = 0, w2 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, sec = sceneAt(t);
    const inside = 1 - (sec === 1 || sec === 4 || sec === 6 || sec === 7 || sec === 8 ? 0.7 : 0.15);
    if (isBlack(t)) {
      w1 += (n - w1) * 0.02; w2 += (w1 - w2) * 0.02; a[i] += (w1 - w2) * 0.006;
      a[i] += Math.sin(TAU * 44 * t) * 0.02;
      continue;
    }
    const eng = 0.9 + 0.1 * Math.sin(TAU * 0.31 * t);
    a[i] += Math.sin(TAU * 46 * t) * 0.016 * eng * AMB[sec] + Math.sin(TAU * 92 * t + 1) * 0.006 * eng * AMB[sec];
    l1 += (n - l1) * 0.012;
    a[i] += 0.6 * l1 * 2.4 * 0.05 * AMB[sec] * inside;
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03;
    a[i] += (w1 - w2) * 2.2 * 0.02 * AMB[sec] * inside;
    s1 += (n - s1) * (0.04 + 0.10 * wind(t)); s2 += (s1 - s2) * 0.5;
    const live = keyTap(t) > 0.02 ? 1.7 : 1;
    a[i] += (s1 - s2) * 0.020 * live * (sec === 0 || sec === 2 || sec === 3 || sec === 5 || sec === 9 ? 1 : 0.45);
  }
  const morse = (t0) => { const seq = [1, 1, 3, 1, 3]; let u0 = 0; for (const dn of seq) { const d = 0.09 * dn; burst(t0 + u0, d, (u) => 0.055 * Math.sin(TAU * 600 * u) * Math.sin(Math.PI * Math.min(1, u / 0.012)) * (1 - Math.exp(-u * 30)) * Math.exp(-u * 6)); u0 += d + 0.09; } };
  for (const [s, c, o] of MORSE_EV) morse(cueT(s, c, o));
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  clunk(cueT(0, 0, 0) + 0.5, 0.10, 120);
  clunk(cueT(3, 4, 0) + 0.3, 0.11, 150); clunk(cueT(3, 4, 0) + 0.9, 0.08, 110);
  clunk(cueT(6, 3, 0) + 0.6, 0.13, 95); clunk(cueT(6, 3, 0) + 1.4, 0.09, 140);
  clunk(cueT(9, 3, 0) + 0.4, 0.09, 110);
  const ping = (t0) => burst(t0, 1.4, (u) => 0.05 * Math.sin(TAU * 820 * u) * Math.exp(-u * 3.2) * Math.sin(Math.PI * Math.min(1, u / 0.02)));
  ping(cueT(5, 6, 0) + 0.5); ping(cueT(5, 6, 0) + 2.4); ping(cueT(5, 7, 0) + 0.6);
  const page = (t0, d) => { for (let u = 0; u < d; u += 0.11) { const tt = t0 + u; burst(tt, 0.06, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.045 * lp * Math.sin(Math.PI * Math.min(1, v / 0.06)); }); } };
  for (const [s, c] of [[2, 13], [4, 3], [4, 8], [8, 4], [8, 11]]) page(cueT(s, c, 0) + 0.2, Math.min(2.6, LINES[G(s, c)].max - 0.4));
  const whoosh = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, u / d))); return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)) * 1.8; }); };
  whoosh(cueT(6, 4, 0), 2.6, 0.34);
  whoosh(cueT(5, 9, 0), 2.2, 0.3);
  whoosh(cueT(6, 14, 0), 2.6, 0.28);
  burst(0.15, 2.2, (u) => 0.045 * Math.sin(TAU * 52 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)));
  { const te = AS(9) + (AE(9) - AS(9)) * 0.86; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, u - 6.5) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  for (let i = Math.floor((DUR - 1.5) * SR); i < N; i++) a[i] *= clamp((N - i) / (1.5 * SR), 0, 1);
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / pk; for (let i = 0; i < N; i++) a[i] *= g;
  return a;
}
// @@ASSETS@@
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'uboat_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 3 \u2014 WHAT DID A U-BOAT RADIO OPERATOR ACTUALLY DO ALL DAY? (the Atlantic, 1941\u20131944) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the U-110 lines ("Fifteen men were killed." / "Thirty-two were captured.") land after a deliberate silence, on black.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED \u2014 about 20 s to send a short signal; older direction finders needed about a minute; huff-duff gave a bearing almost at once and was carried by convoy escorts; broadcasts at set times on high frequency, repeated on very low frequency; numbered messages; HF received on the surface, VLF via loop antenna submerged; the Short Signal Book and ~25-character reports; Enigma; the U-505 radio papers (8 Jan\u201318 Feb, small strips, date+time records, frequency schedules, circuits Atlantic/Africa/Diana/Ireland, instructions dated 25 Jan); the half-second machine tested from Aug 1944 and not in service at war\u2019s end; U-110 boarded 9 May 1941 with Enigma and the Short Signal Book taken; the four-rotor Shark key from February 1942; the British blackout until 30 October 1942 (U-559 key sheets); U-505 captured 4 June 1944 about 150 miles off Western Sahara with rotors, codebooks and radio gear; D\u00f6nitz began the war with 57 boats and wanted at least 300; the diaries of U-109 (Hirschfeld) and the unnamed U-505 diarist (16 Mar\u20134 Jun 1944, last entry the day of capture).\nHEDGED ON SCREEN \u2014 "one estimate" for about 1 in 4 U-boats sunk, about 700 boats and about 30,000 crewmen; the U-505 diary author "possibly/may have been" the leading radio man; Lemp\u2019s fate "according to one account".\nNOT SHOWN \u2014 no attacks, no sinking, no fire, no injuries; the U-110 dead are carried by a black window and captions only; no count-ups or stamps on any death toll.\n';
  fs.writeFileSync(path.join(OUT, 'uboat_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'uboat_mix_voice.sh'), `#!/bin/sh
# usage: ./uboat_mix_voice.sh uboat_2_5d.mp4 uboat_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'uboat_voice_build.sh'), `#!/bin/sh
# usage: ./uboat_voice_build.sh out/uboat_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
