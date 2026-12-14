'use strict';
// filmkit/guards.js — review notes expressed as assertions. Each guard has a code; error messages
// start with it, so AGENT_FIX_LOOP.md can map every failure to its cause.
// Where they run: engine.js (every frame), timeline.js (at load and in report()), render.js (check),
// people.js / text.js / depth.js (their own rules). kit.test.js proves each one fires.

let CL = null;
for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { CL = require(m); break; } catch (e) {} }

const W = 1920, H = 1080;
// captions: two lines at most, 54 px max, centred on y 968 → baselines 935 & 1001, ±27 px
const CAP_TOP = 908, CAP_BOT = 1028;
const LOW = [];                                                                   // things registered this frame that must stay out of the caption band

// G1 — caption font registered (unregistered font → measureText 0 → empty label boxes)
function fontGuard() {
  if (!CL) throw new Error('G1: @napi-rs/canvas not installed');
  const fams = (CL.GlobalFonts.families || []).map(f => (typeof f === 'string' ? f : f.family));
  if (!fams.some(f => /capfont/i.test(String(f)))) throw new Error('G1: CapFont not registered (install dejavu-fonts-ttf). families=' + JSON.stringify(fams));
}
// G2 — figure height in px, 25–35% of 1080 by default (people.js passes the band for the framing)
function figureGuardPx(px, who, lo = 270, hi = 378) {
  if (px < lo || px > hi) throw new Error(`G2 ${who}: figure ${px.toFixed(0)}px outside ${lo}-${hi}`);
}
// G3 — nothing semantic in the caption band. Surfaces (floors, maps, tables) are exempt: captions carry
// a 13 px black stroke and read fine over them. Figures, heads and props register with lowGeom.
function lowGeom(name, x, y, w, h) { LOW.push({ name, x, y, w, h }); }
function captionGuard(t) {
  for (const g of LOW) if (g.y < CAP_BOT && g.y + g.h > CAP_TOP)
    throw new Error(`G3 t=${t.toFixed(2)}: "${g.name}" spans y${g.y | 0}-${(g.y + g.h) | 0}, collides with captions ${CAP_TOP}-${CAP_BOT}`);
}
// G5 — no place more than `max` shots in a row ('graphic' shots are not places)
function placeGuard(places, max = 3) {
  const errs = []; let run = 1;
  for (let i = 1; i < places.length; i++) {
    if (places[i].place === 'graphic') { run = 0; continue; }
    if (places[i].place === places[i - 1].place) { run++; if (run > max) errs.push(`G5 ${places[i].shot}: place "${places[i].place}" ${run} in a row (max ${max})`); }
    else run = 1;
  }
  return errs;
}
// G6 — a contact sheet must cover the whole film at `spacing` seconds
function sheetGuard(times, DUR, spacing = 6) {
  const need = Math.ceil(DUR / spacing);
  if (times.length < need) throw new Error(`G6: ${times.length} frames, need >= ${need} at ${spacing}s spacing`);
}
// G7 — a held tool must be physical: a rake longer than an arm can push is out of reach
function rakeGuard(len, who, max = 430) { if (len > max) throw new Error(`G7 ${who}: rake ${len.toFixed(0)}px > ${max}px — counter out of reach`); }
// G8 — every shot's opening cue contains its intent words (timeline.js generates the intents from
// the opening words, so this fails only if a hand-written intent disagrees with where the shot lands)
function intentTable(SHOT_CUES, CUES, INTENT) {
  const errs = [];
  for (const key in INTENT) {
    const [s, sh] = key.slice(2).split('.').map(Number), cue = SHOT_CUES[s] && SHOT_CUES[s][sh];
    if (cue == null) { errs.push(`G8 ${key}: no such shot`); continue; }
    const txt = (CUES[s][cue] || '').toLowerCase();
    if (!txt.includes(String(INTENT[key]).toLowerCase())) errs.push(`G8 ${key}: wants "${INTENT[key]}", cue ${cue} reads "${CUES[s][cue]}"`);
  }
  return errs;
}
// G9 — shot boundaries start at cue 0, run forward in cue order and stay inside the section
function shotOrderGuard(SHOT_CUES, CUES) {
  const errs = [];
  SHOT_CUES.forEach((a, s) => {
    if (a[0] !== 0) errs.push(`G9 sc${s}.0: first shot starts at cue ${a[0]}, must be 0`);
    for (let i = 1; i < a.length; i++) if (a[i] <= a[i - 1]) errs.push(`G9 sc${s}.${i}: starts at cue ${a[i]}, not after cue ${a[i - 1]}`);
    if (CUES && CUES[s]) for (let i = 0; i < a.length; i++) if (a[i] >= CUES[s].length) errs.push(`G9 sc${s}.${i}: cue ${a[i]} but section ${s} has ${CUES[s].length} cues`);
  });
  if (CUES && SHOT_CUES.length !== CUES.length) errs.push(`G9: ${SHOT_CUES.length} shot sections, narration has ${CUES.length}`);
  return errs;
}
// G11 — a (section, cue) reference must exist (a cue index from one section used in another)
function cueRef(CDUR, sec, cue, who) {
  if (!CDUR[sec] || !(Number.isInteger(cue) && cue >= 0 && cue < CDUR[sec].length))
    throw new Error(`G11 ${who || 'cue ref'}: (section ${sec}, cue ${cue}) does not exist` + (CDUR[sec] ? ` — section ${sec} has cues 0-${CDUR[sec].length - 1}` : ''));
}
// G4 (depth coverage) lives in timeline.report(); G10 (dead shots) in timeline.report();
// G12 (no retired-engine imports) in render.legacyScan(); depth audit in depth.auditDepth().

module.exports = { W, H, CAP_TOP, CAP_BOT, LOW, fontGuard, figureGuardPx, lowGeom, captionGuard,
  placeGuard, sheetGuard, rakeGuard, intentTable, shotOrderGuard, cueRef };
