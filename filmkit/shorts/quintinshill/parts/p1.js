// ── timing: sections from measured Kokoro cue durations (narration-first) ──
const LEAD = 1, GAP = 1.0, OUTRO = 6;
const TAILS = [3, 4, 4, 4, 5, 4, 6, 4, 5, 5];                                           // visual beats after each section
const CDUR = __CDUR__;
const ICGAP = 0.08;                                                                     // short pause between caption cues
const EXTRA = { '6:15': 1.8 };                                                          // one deliberate silence before 6:49
const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * ICGAP);
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + GAP; } }
const DUR = SEC[SEC.length - 1].t1 + OUTRO;
const AS = i => (i === 0 ? 0 : SEC[i].t0 - GAP / 2), AE = i => (i === SEC.length - 1 ? DUR : SEC[i].t1 + GAP / 2);
function sceneAt(t) { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return SEC.length - 1; }
// ── captions locked to the measured cue clips (one cue list for captions AND cards) ──
const NARR = require('./narration.json');
function splitCues(text, maxW = 11) {
  const sentences = text.match(/[^.!?—]+[.!?—]+["')\]]*\s*|\S+$/g) || [text];
  const cues = [];
  for (let s of sentences) {
    s = s.trim(); if (!s) continue;
    const ws = s.split(/\s+/);
    if (ws.length <= maxW) { cues.push(s); continue; }
    let cur = [];
    for (const w of ws) { cur.push(w); if (cur.length >= maxW - 1 && /—|,|;|:$/.test(w)) { cues.push(cur.join(' ')); cur = []; } }
    while (cur.length > maxW) { cues.push(cur.slice(0, maxW).join(' ')); cur = cur.slice(maxW); }
    if (cur.length) { if (cur.length <= 2 && cues.length) cues[cues.length - 1] += ' ' + cur.join(' '); else cues.push(cur.join(' ')); }
  }
  return cues;
}
function makeLines(i) {
  const cues = splitCues(NARR[i]);
  const durs = CDUR[i];
  if (cues.length !== durs.length) throw new Error(`cue count mismatch sec ${i}: ${cues.length} text vs ${durs.length} measured`);
  const t0 = SEC[i].t0; let cum = 0; const out = [];
  for (let k = 0; k < cues.length; k++) {
    cum += EXTRA[i + ':' + k] || 0;
    const st = t0 + cum;
    cum += durs[k] + (k + 1 < cues.length ? ICGAP : 0);
    const en = k + 1 < cues.length ? t0 + cum - ICGAP + 0.24 : t0 + cum + 0.4;
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], hot: /follow for more|forgotten jobs|subscribe/i.test(cues[k]) ? 1 : 0 });
  }
  return out;
}
const LINES = [];
for (let i = 0; i < NARR.length; i++) LINES.push(...makeLines(i));
const CUE_T = LINES.map(l => l.t);
const CUE_SEC = []; for (let i = 0; i < NARR.length; i++) for (let k = 0; k < CDUR[i].length; k++) CUE_SEC.push(i);
const G = (sec, cue) => CUE_SEC.indexOf(sec) + cue;                                     // global cue index
const cueT = (sec, cue, off) => CUE_T[G(sec, cue)] + (off || 0);
const cueEnd = (sec, cue) => { const g = G(sec, cue); return g + 1 < LINES.length && CUE_SEC[g + 1] === sec ? CUE_T[g + 1] - 0.24 : CUE_T[g] + LINES[g].max + 2.2; };
const ttlCue = LINES.find(l => /I.ll show you/i.test(l.txt)) || LINES[Math.min(10, LINES.length - 1)];
const TT0 = ttlCue.t - 0.3, TT1 = TT0 + 1.7;
const BLACK_T = cueT(6, 15, 0);                                                          // 6:49 — cut to black
const isBlack = t => sceneAt(t) === 6 && t >= BLACK_T;
// ── shots (fractions of each section window) ──
const SHOTF = [[0, .16, .34, .56, .80, 1], [0, .20, .38, .58, .86, 1], [0, .10, .37, .49, .62, .84, 1], [0, .14, .34, .58, .78, 1],
  [0, .10, .24, .40, .58, .76, .90, 1], [0, .11, .26, .40, .54, .70, .84, 1], [0, .13, .25, .37, .50, .68, .88, 1],
  [0, .22, .46, .76, 1], [0, .15, .34, .54, .72, .90, 1], [0, .20, .38, .56, .78, 1]];
function shotAt(t) {
  const sec = sceneAt(t);
  const arr = SHOTF[sec];
  if (!arr) return { sec, shot: 0, f: 0, ft: 0 };
  const span = AE(sec) - AS(sec), ft = clamp((t - AS(sec)) / span, 0, 1);
  let shot = 0; for (let i = 0; i < arr.length - 1; i++) if (ft >= arr[i]) shot = i;
  const f = clamp((ft - arr[shot]) / Math.max(1e-6, arr[shot + 1] - arr[shot]), 0, 1);
  return { sec, shot, f, ft };
}
// ── camera ──
const cy0 = z => -320 / z;
function camAt(t) {
  const { sec, shot, f, ft } = shotAt(t);
  const C = (z, x, y) => ({ z, x, y });
  if (sec === 0) {                                                                       // hook: the lever
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(2.05, 2.25, u), lerp(-150, -120, u), lerp(-250, -270, u)); }
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.82, 0.9, u), lerp(-40, 20, u), lerp(-330, -360, u)); }
    if (shot === 2) return C(1.0, 40, -340);
    { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 0.7, u), lerp(60, 240, u), lerp(-350, -430, u)); }
  }
  if (sec === 1) {                                                                       // map: dawn exterior + schematic
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.82, 0.88, u), lerp(640, 600, u), cy0(0.82) - 100); }
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.0, u), 620, cy0(0.95) - 80); }
    return C(1.0, 960, -540);
  }
  if (sec === 2) {                                                                       // ch1 bells: schematic, then register + interior
    if (shot <= 2) return C(1.0, 960, -540);
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.05, u), lerp(-260, -180, u), lerp(-420, -450, u)); }
    if (shot === 4) return C(1.05, 20, -430);
    { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.12, u), lerp(640, 760, u), lerp(-420, -450, u)); }
  }
  if (sec === 3) {                                                                       // ch2 reminders
    if (shot === 0) return C(1.15, -180, -430);
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.9, 2.05, u), lerp(-160, -130, u), lerp(-270, -290, u)); }
    if (shot === 2) return C(1.0, 960, -540);
    if (shot === 3) return C(1.0, -260, -430);
    return C(0.92, 240, -460);
  }
  if (sec === 4) {                                                                       // ch3 arrangement
    if (shot === 0 || shot === 1) return C(0.85, -60, -400);
    if (shot === 4 || shot === 5) return C(1.02, -240, -435);
    return C(1.0, 960, -540);
  }
  if (sec === 5) {                                                                       // ch4 the morning
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.5, 0.54, u), lerp(200, 260, u), cy0(0.5) - 140); }
    if (shot === 4) return C(1.0, -20, -430);
    if (shot === 6) return C(1.55, -240, -310);
    return C(1.0, 960, -540);
  }
  if (sec === 6) {                                                                       // ch5 seven minutes
    if (shot === 0) return C(0.95, -120, -420);
    if (shot === 1 || shot === 2) return C(1.05, -240, -440);
    return C(1.0, 960, -540);
  }
  if (sec === 7) return C(1.0, 960, -540);                                               // ch6 numbers (screen-space)
  if (sec === 8) return C(1.0, 960, -540);                                               // ch7 (screen-space)
  if (sec === 9) {                                                                       // ending
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.52, 0.6, u), lerp(680, 640, u), cy0(0.55) - 130); }
    if (shot === 2) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.05, u), lerp(-1050, -980, u), lerp(-460, -480, u)); }
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.15, 1.25, u), lerp(-140, -110, u), lerp(-280, -300, u)); }
    return C(1.0, 960, -540);
  }
  return C(1.0, 960, -540);
}
