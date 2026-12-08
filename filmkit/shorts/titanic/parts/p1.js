// ── timing: sections from measured Kokoro cue durations (narration-first) ──
const LEAD = 1, GAP = 1.0, OUTRO = 6;
const TAILS = [4, 4, 4, 4, 4, 4, 5, 5, 5, 4, 6];                                       // visual beats after each section
const CDUR = __CDUR__;
const ICGAP = 0.08;                                                                    // short pause between caption cues
const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * ICGAP);
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + GAP; } }
const DUR = SEC[SEC.length - 1].t1 + OUTRO;
const AS = i => (i === 0 ? 0 : SEC[i].t0 - GAP / 2), AE = i => (i === SEC.length - 1 ? DUR : SEC[i].t1 + GAP / 2);
function sceneAt(t) { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return SEC.length - 1; }
// ── captions locked to the measured cue clips (one cue list for captions AND cards) ──
const NARR = require('./narration.json');
function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of text.split(/\s+/)) { if (!tok) continue; cur.push(tok); if (/[.!?]["')\]]?$/.test(tok) && !/^(Mr|Mrs|Dr|St|No)\.$/.test(tok)) { sents.push(cur); cur = []; } }
  if (cur.length) sents.push(cur);
  const cues = [];
  const emit = ws => { if (ws.length <= maxW) { cues.push(ws.join(' ')); return; } const bounds = []; for (let i = 0; i < ws.length - 1; i++) if (/[,;:\u2014]$/.test(ws[i])) bounds.push(i); if (!bounds.length) { cues.push(ws.join(' ')); return; } let best = bounds[0], bd = Infinity; for (const b of bounds) { const d = Math.abs(b + 1 - (ws.length - b - 1)); if (d < bd) { bd = d; best = b; } } emit(ws.slice(0, best + 1)); emit(ws.slice(best + 1)); };
  for (const ws of sents) emit(ws);
  return cues;
}
const CUES = NARR.map(t => splitCues(t));
const cueFind = (sec, re) => { const i = CUES[sec].findIndex(c => re.test(c)); if (i < 0) throw new Error('cue not found in sec ' + sec + ': ' + re); return i; };
function makeLines(i) {
  const cues = CUES[i];
  const norm = s => s.replace(/\s+/g, ' ').trim();
  if (norm(cues.join(' ')) !== norm(NARR[i])) throw new Error('cue text mismatch sec ' + i + ' - caption diff would not be empty');
  const durs = CDUR[i];
  if (cues.length !== durs.length) throw new Error(`cue count mismatch sec ${i}: ${cues.length} text vs ${durs.length} measured`);
  const t0 = SEC[i].t0; let cum = 0; const out = [];
  for (let k = 0; k < cues.length; k++) {
    const st = t0 + cum;
    cum += durs[k] + (k + 1 < cues.length ? ICGAP : 0);
    const en = k + 1 < cues.length ? t0 + cum - ICGAP + 0.24 : t0 + cum + 0.4;
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], hot: /forgotten jobs|subscribe/i.test(cues[k]) ? 1 : 0 });
  }
  return out;
}
const LINES = [];
for (let i = 0; i < NARR.length; i++) LINES.push(...makeLines(i));
const CUE_T = LINES.map(l => l.t);
const CUE_SEC = []; for (let i = 0; i < NARR.length; i++) for (let k = 0; k < CDUR[i].length; k++) CUE_SEC.push(i);
const G = (sec, cue) => CUE_SEC.indexOf(sec) + cue;                                    // global cue index
const cueT = (sec, cue, off) => CUE_T[G(sec, cue)] + (off || 0);
const cueEnd = (sec, cue) => { const g = G(sec, cue); return g + 1 < LINES.length && CUE_SEC[g + 1] === sec ? CUE_T[g + 1] - 0.24 : CUE_T[g] + LINES[g].max + 2.2; };
const TT0 = cueT(0, cueFind(0, /^Stay for one day/), 0), TT1 = AS(1) - 0.35; // title card, holds over the hook tail
const isBlack = t => false;                                                            // no dead section in this episode
// ── shots: boundaries snap to the first word of a cue (picture = function of the cue list) ──
const SHOT_CUES = [[0, 2, 3, 5, 8], [0, 3, 5], [0, 4, 5, 7], [0, 1, 2, 5], [0, 3, 4, 5, 12], [0, 2, 4, 5, 8, 9, 15], [0, 1, 9], [0, 1, 8, 12, 18], [0, 1, 4, 5, 10, 13, 15, 16, 18], [0, 2], [0, 1, 5]]; // 50 shots, each starting on the first word of its brief row
const SHOTF = SHOT_CUES.map((cues, sec) => {
  const durs = CDUR[sec], tot = VDUR[sec];
  const span = AE(sec) - AS(sec);                                                        // fractions are of the full span so boundaries land exactly on cue starts
  return cues.map(c => { let acc = 0; for (let k = 0; k < c; k++) acc += durs[k] + ICGAP; return clamp((GAP / 2 + acc) / span, 0, 1); }).concat([1]);
});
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
function camAt(t) {
  const { sec, shot, f } = shotAt(t);
  const C = (z, x, y) => ({ z, x, y });
  const wide = C(1.0, 960, -540);                                                       // diagrams, exteriors, the quiet desk
  const cab = C(1.0, 452, -300);                                                        // one operator at a cabin desk (feet clear of the captions)
  const room = C(1.0, 430, -300);                                                       // the wireless room, both operators in frame
  if (sec === 0) {                                                                      // hook: calif exterior, evans cabin, titanic night, evans close, glide to the room
    if (shot === 1 || shot === 3) return cab;
    if (shot === 4) return room;
    return wide;
  }
  if (sec === 1) return shot === 1 ? room : wide;                                       // three-room cutaway, the pair, pan along the dark ship
  if (sec === 2) return shot === 0 ? wide : room;                                       // rota bars, handover, bunk-to-desk, ledger insert
  if (sec === 3) return wide;                                                           // forms, hand insert, strip map, boat deck (all screen-space)
  if (sec === 4) return shot === 4 ? room : wide;                                       // silent room, inserts, mast tilt, reach circle, the repair
  if (sec === 5) return (shot === 3 || shot === 4) ? room : wide;                       // icons, lord's table, antillian, phillips, slip walk, inquiries, mesaba
  if (sec === 6) return shot === 0 || shot === 1 ? cab : wide;                          // one desk one chair, sun crossing + bar, compare bars
  if (sec === 7) return shot === 2 ? cab : wide;                                        // split, reply cards, evans stops, detector insert, dark calif
  if (sec === 8) return shot === 7 ? C(1.0, 452, -270) : shot >= 1 && shot <= 4 ? cab : wide;   // carpathia, cottam cabin, inserts, captain, turn, CQD room (feet clear of the captions)
  if (sec === 9) return wide;                                                           // the Act page, three clocks
  if (sec === 10) {                                                                     // ending: the quiet desk, five inserts, the ship at night
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.1, 1.16, u), lerp(260, 220, u), lerp(-380, -350, u)); }
    return wide;
  }
  return wide;
}
