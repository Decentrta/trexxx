// ── timing: sections from measured Kokoro cue durations (narration-first) ──
const LEAD = 1, GAP = 1.0, OUTRO = 6;
const TAILS = [3, 4, 4, 4, 5, 4, 6, 4, 5, 5];                                           // visual beats after each section
const CDUR = __CDUR__;
const ICGAP = 0.08;                                                                     // short pause between caption cues
const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * ICGAP);
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + GAP; } }
const DUR = SEC[SEC.length - 1].t1 + OUTRO;
const AS = i => (i === 0 ? 0 : SEC[i].t0 - GAP / 2), AE = i => (i === SEC.length - 1 ? DUR : SEC[i].t1 + GAP / 2);
function sceneAt(t) { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return SEC.length - 1; }
// ── captions locked to the measured cue clips (one cue list for captions AND cards) ──
const NARR = require('./narration.json');
function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of text.split(/\s+/)) {
    if (!tok) continue;
    cur.push(tok);
    if (/[.!?]["')\]]?$/.test(tok)) { sents.push(cur); cur = []; }
  }
  if (cur.length) sents.push(cur);
  const cues = [];
  const emit = ws => {
    if (ws.length <= maxW) { cues.push(ws.join(' ')); return; }
    const bounds = [];
    for (let i = 0; i < ws.length - 1; i++) if (/[,;:—]$/.test(ws[i])) bounds.push(i);
    if (!bounds.length) { cues.push(ws.join(' ')); return; }
    let best = bounds[0], bd = Infinity;
    for (const b of bounds) { const d = Math.abs(b + 1 - (ws.length - b - 1)); if (d < bd) { bd = d; best = b; } }
    emit(ws.slice(0, best + 1)); emit(ws.slice(best + 1));
  };
  for (const ws of sents) emit(ws);
  return cues;
}
const CUES = NARR.map(t => splitCues(t));
const cueFind = (sec, re) => { const i = CUES[sec].findIndex(c => re.test(c)); if (i < 0) throw new Error('cue not found in sec ' + sec + ': ' + re); return i; };
const EXTRA = { ['6:' + cueFind(6, /^Six forty-nine\.$/)]: 1.8 };                          // one deliberate silence before 6:49
function makeLines(i) {
  const cues = CUES[i];
  const norm = s => s.replace(/\s+/g, ' ').trim();
  if (norm(cues.join(' ')) !== norm(NARR[i])) throw new Error('cue text mismatch sec ' + i + ' - caption diff would not be empty');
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
const TT0 = cueT(0, cueFind(0, /^Stay for one shift/), 0), TT1 = TT0 + 3.2;               // title card, 3 s
const BLACK_T = cueT(6, cueFind(6, /^Six forty-nine\.$/), 0);                             // 6:49 — cut to black
const isBlack = t => sceneAt(t) === 6 && t >= BLACK_T;
// ── shots (fractions of each section window) ──
const SHOTF = [[0, .16, .34, .56, .80, 1], [0, .20, .38, .58, .86, 1], [0, .10, .37, .44, .62, .84, 1], [0, .14, .34, .58, .78, 1],
  [0, .10, .24, .40, .58, .76, .90, 1], [0, .11, .26, .40, .49, .72, .88, 1], [0, .13, .25, .37, .50, .68, .88, 1],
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
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(2.05, 2.25, u), lerp(230, 260, u), lerp(-250, -270, u)); }
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.0, u), lerp(-40, 20, u), lerp(-330, -360, u)); }
    if (shot === 2) return C(1.0, 40, -340);
    { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 0.7, u), lerp(60, 240, u), lerp(-350, -430, u)); }
  }
  if (sec === 1) {                                                                       // map: dawn exterior + schematic
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.9, 0.94, u), lerp(400, 360, u), cy0(0.92) - 150); }
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.0, u), 620, cy0(0.95) - 80); }
    return C(1.0, 960, -540);
  }
  if (sec === 2) {                                                                       // ch1 bells: schematic, then register + interior
    if (shot <= 2) return C(1.0, 960, -540);
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.05, u), lerp(-260, -180, u), lerp(-420, -450, u)); }
    if (shot === 4) return C(1.05, 20, -430);
    { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.06, u), lerp(520, 600, u), lerp(-420, -450, u)); }
  }
  if (sec === 3) {                                                                       // ch2 reminders
    if (shot === 0) return C(1.15, 60, -430);
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(2.0, 2.1, u), lerp(280, 310, u), lerp(-290, -300, u)); }
    if (shot === 2) return C(1.0, 960, -540);
    if (shot === 3) return C(1.0, -260, -430);
    return C(0.92, 240, -460);
  }
  if (sec === 4) {                                                                       // ch3 arrangement
    if (shot === 0 || shot === 1) return C(1.0, 300, -430);
    if (shot >= 4) return C(1.02, -240, -435);
    return C(1.0, 960, -540);
  }
  if (sec === 5) {                                                                       // ch4 the morning
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.22, 0.26, u), lerp(200, 260, u), cy0(0.22) - 140); }
    if (shot === 4 || shot === 5) return C(0.95, -70, -354);
    if (shot === 6) return C(1.0, 960, -540);
    return C(1.0, 960, -540);
  }
  if (sec === 6) {                                                                       // ch5 seven minutes
    if (shot === 0) return C(0.95, -120, -420);
    if (shot === 1 || shot === 2) return C(1.05, -240, -440);
    if (shot >= 3 && shot <= 5) { const s6 = AE(6) - AS(6), u = ramp(t, AS(6) + 0.37 * s6, AS(6) + 0.68 * s6); return C(lerp(0.38, 0.46, u), lerp(150, 320, u), cy0(0.52) - 140); }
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
