{ // G1 support: if keeper's font paths all missed (fresh machine), fall back to a NODE_PATH-installed dejavu-fonts-ttf before asserting
  const _gfams = (require('@napi-rs/canvas').GlobalFonts.families || []).map(f => typeof f === 'string' ? f : f.family);
  if (!_gfams.some(f => /capfont/i.test(String(f)))) {
    for (const _base of (process.env.NODE_PATH || '').split(require('path').delimiter)) {
      const _fp = require('path').join(_base, 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
      if (_fp && require('fs').existsSync(_fp)) { require('@napi-rs/canvas').GlobalFonts.registerFromPath(_fp, 'CapFont'); break; }
    }
  }
}
// @@SHOT-INTENT@@                                                                  // G8 keyword table, injected by assemble.js (check-only data)
const GUARDS = require('../../guards.js'); GUARDS.fontGuard();                     // G1: caption font must be registered before any label draws
// ── timing: sections from measured Kokoro cue durations (narration-first) ──
const LEAD = 1, GAP = 1.0, OUTRO = 6;
const TAILS = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 6];                                       // visual beats after each section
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
const TT0 = 0.8, TT1 = Math.min(AS(1) - 0.35, TT0 + 4);                       // title holds at most 4 s, then the hook plays clean                                                   // title card, holds over the hook
const isBlack = t => false;                                                            // no dead section in this episode
// ── shots: boundaries snap to the first word of a cue (picture = function of the cue list) ──
const SHOT_CUES = [[0, 1, 2, 3, 4], [0, 2, 4, 3, 5, 6, 8], [0, 1, 4, 5], [0, 1, 3, 4], [0, 1, 2, 3, 4, 5, 9], [0, 2, 3, 5, 7, 8, 9], [0, 3, 5, 6, 7, 8], [0, 1, 3, 4, 6], [0, 1, 3, 4, 5, 6, 7], [0, 1, 2, 4, 5, 7, 8, 10], [0, 1, 2, 4, 5, 6, 7], [0, 1, 2, 5, 7, 8, 9]]; // 74 shots re-keyed to the v2 12-section narration (FILTER split out of RADAR; everything after shifts +1)
const SHOTF = SHOT_CUES.map((cues, sec) => {
  const durs = CDUR[sec];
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
  const C = (z, x, y) => ({ z, x, y });
  return C(1.0, 960, -540);                                                             // scenes place their own floors in world y so the wide cam keeps feet clear of the captions
}
