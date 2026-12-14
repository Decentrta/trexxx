// @@SYNTH@@
function stepTimes(t0, t1) { return []; }                                                // no keeper-figure footsteps in this episode
function synth() {
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(1940), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const AMB = [0.18, 0.22, 0.35, 0.3, 0.2, 0.3, 0.3, 0.25, 0.2, 0.28, 0.34, 0.16];            // room tone per section (bunker hum, wind, clock)
  let l1 = 0, w1 = 0, w2 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, sec = sceneAt(t);
    const inside = 1 - (sec === 1 || sec === 2 || sec === 9 ? 0.55 : 0.1);
    const eng = 0.9 + 0.1 * Math.sin(TAU * 0.29 * t);
    a[i] += Math.sin(TAU * 52 * t) * 0.012 * eng * AMB[sec] + Math.sin(TAU * 104 * t + 1) * 0.004 * eng * AMB[sec];   // bunker ventilation hum
    l1 += (n - l1) * 0.012;
    a[i] += 0.6 * l1 * 2.4 * 0.04 * AMB[sec] * inside;
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03;
    a[i] += (w1 - w2) * 2.2 * 0.016 * AMB[sec] * inside;
    s1 += (n - s1) * (0.04 + 0.10 * wind(t)); s2 += (s1 - s2) * 0.5;
    a[i] += (s1 - s2) * 0.016 * (sec === 0 || sec === 1 || sec === 2 || sec === 9 ? 1 : 0.4);                        // air/wind
  }
  const tick = (t0) => burst(t0, 0.05, (u) => 0.05 * Math.sin(TAU * 1100 * u) * Math.exp(-u * 90));                  // the sector clock's minute hand
  { let mt = cueT(4, 0, 0); const te = AS(5); while (mt < te) { tick(mt); mt += 1.0; } }
  const swish = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.3; return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)); }); };
  swish(cueT(0, 2, 0) + 0.2, 0.7, 0.10);                                                 // the rake slides a counter
  swish(cueT(4, 3, 0) + 0.4, 0.6, 0.09);                                                 // counters swap colour
  swish(cueT(5, 5, 0) + 0.3, 0.7, 0.10);                                                 // the rake again
  const click = (t0) => { burst(t0, 0.03, (u) => 0.05 * (rnd() * 2 - 1) * Math.exp(-u * 220)); };                    // knitting needles
  { let kt = cueT(8, 4, 0) + 0.3; const ke = cueEnd(8, 5); while (kt < ke) { click(kt); kt += 0.34; } }
  const pour = (t0) => burst(t0, 1.6, (u) => { const n2 = rnd() * 2 - 1; return 0.03 * n2 * Math.sin(Math.PI * Math.min(1, u / 1.6)) * (0.4 + 0.6 * Math.sin(TAU * 5 * u)); });  // the kettle
  pour(cueT(9, 5, 0) + 0.4);
  const page = (t0, d) => { for (let u = 0; u < d; u += 0.11) { const tt = t0 + u; burst(tt, 0.06, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.04 * lp * Math.sin(Math.PI * Math.min(1, v / 0.06)); }); } };
  page(cueT(2, 3, 0) + 0.3, 1.6);                                                        // the tally notebook
  page(cueT(9, 9, 0) + 0.3, 1.6);                                                        // the practice card
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; burst(bt, 0.16, (u) => 0.05 * Math.sin(Math.PI * Math.min(1, u / 0.16)) * (rnd() * 2 - 1) * 0.4); }   // a soft breath between chapters
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  for (let i = Math.floor((DUR - 1.5) * SR); i < N; i++) a[i] *= clamp((N - i) / (1.5 * SR), 0, 1);
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / pk; for (let i = 0; i < N; i++) a[i] *= g;
  return a;
}
// @@ASSETS@@
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'waaf_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE \u2014 THE WOMEN WHO MOVED THE COUNTERS (a WAAF plotter, 1940) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the QUIET section relaxes; 15 SEPTEMBER stays steady, not dramatic.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED ON OPENED PAGES \u2014 the sector clock dial is five-minute red, yellow and blue triangles and the counter takes the colour under the minute hand (Wikipedia, Sector clock); counters were moved across the map by rakes (Wikipedia); Joan Fanshawe was nineteen when she joined and was one of ten special duty WAAF at Uxbridge, and remembered the table crammed with blocks and arrows and empty days of reading or knitting (Aircrew Remembered; her joining date is reported inconsistently within that source and is left out of the narration); Churchill asked about reserves and Park answered, in his own memoir account, \u201cNone. I am putting in my last\u201d (Foreign Policy, quoting Park).\nHEDGED IN NARRATION \u2014 the four-watch A-to-D rota is one plotter\u2019s memory; watch breaks and food come from one account; neighbouring groups\u2019 reserves come from one account; red lamps come from one account.\nNOT SHOWN \u2014 no fighting, no bombing, no damage, no injuries, no distress; the attacks on radar stations are not shown.\n';
  fs.writeFileSync(path.join(OUT, 'waaf_voiceover_cues.txt'), cue);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'waaf_voice_build.sh'), `#!/bin/sh
# usage: ./waaf_voice_build.sh out/voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
