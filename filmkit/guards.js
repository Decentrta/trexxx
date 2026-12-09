'use strict';
// filmkit/guards.js — review notes expressed as assertions.
let CL; try { CL = require('@napi-rs/canvas'); }
catch (e) { CL = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }

const W = 1920, H = 1080;

// captions(): y0 = 968 - (n-1)*round(lh/2), lh = round(fs*1.22).
// Worst case 2 lines @ 54px: lh 66, y0 935, baselines 935 & 1001, ±27 → 908..1028.
const CAP_TOP = 908, CAP_BOT = 1028;
const LOW = [];

// G1 — font registration. Unregistered CapFont → measureText 0 → empty label boxes.
function fontGuard() {
  const fams = (CL.GlobalFonts.families || []).map(f => typeof f === 'string' ? f : f.family);
  if (!fams.some(f => /capfont/i.test(String(f))))
    throw new Error('G1: CapFont not registered. families=' + JSON.stringify(fams));
}

// G2 — figure height 25–35% of 1080. rig h=280, s=280/300 → ~286px at f=1.
function figureGuard(f, who) {
  const px = 286 * (f || 1);
  if (px < 270 || px > 378)
    throw new Error(`G2 ${who}: figure ${px.toFixed(0)}px outside 270-378 (f=${f})`);
}

// G3 — nothing semantic in the caption band. Surfaces are exempt (captions carry
// a 13px black stroke and read fine over a map). Figures, heads, props are not.
function lowGeom(name, x, y, w, h) { LOW.push({ name, x, y, w, h }); }
function captionGuard(t) {
  for (const g of LOW)
    if (g.y < CAP_BOT && g.y + g.h > CAP_TOP)
      throw new Error(`G3 t=${t.toFixed(2)}: "${g.name}" spans y${g.y|0}-${(g.y+g.h)|0}, collides with captions ${CAP_TOP}-${CAP_BOT}`);
}

// G4 — depth coverage by RUNTIME, not shot count. Returns a report; caller asserts.
function coverageReport(DEPTH_SHOTS, SHOTF, AS, AE, DUR) {
  let covered = 0; const rows = [];
  for (const s in DEPTH_SHOTS) for (const sh in DEPTH_SHOTS[s]) {
    const a = SHOTF[s][+sh], b = SHOTF[s][+sh + 1];
    const d = (b - a) * (AE(+s) - AS(+s));
    covered += d; rows.push({ shot: `sc${s}.${sh}`, seconds: +d.toFixed(2) });
  }
  return { coveredSeconds: +covered.toFixed(2), runtime: +DUR.toFixed(2),
           fraction: +(covered / DUR).toFixed(3), rows };
}

// G5 — no place more than N shots in a row. Needs places.json (Part 6).
function placeGuard(places, max = 3) {
  const errs = []; let run = 1;
  for (let i = 1; i < places.length; i++) {
    if (places[i].place === places[i-1].place) {
      run++;
      if (run > max) errs.push(`G5 ${places[i].shot}: place "${places[i].place}" ${run} in a row (max ${max})`);
    } else run = 1;
  }
  return errs;
}

// G6 — a contact sheet must be complete.
function sheetGuard(times, DUR, spacing = 6) {
  const need = Math.ceil(DUR / spacing);
  if (times.length < need)
    throw new Error(`G6: ${times.length} frames, need >= ${need} at ${spacing}s spacing`);
}

// G7 — rake reach must be physical. TOUCH alone is tautological: the tip is
// computed FROM the target, so distance is always 0. This bounds the arm.
function rakeGuard(len, who, max = 430) {
  if (len > max) throw new Error(`G7 ${who}: rake ${len.toFixed(0)}px > ${max}px — counter out of reach`);
}

// G8 — every shot's opening cue must contain its intent keyword. Catches the
// "picture lands one cue off" class of defect at build time.
function intentTable(SHOT_CUES, CUES, INTENT) {
  const errs = [];
  for (const key in INTENT) {
    const [s, sh] = key.slice(2).split('.').map(Number);
    const cue = SHOT_CUES[s] && SHOT_CUES[s][sh];
    if (cue == null) { errs.push(`G8 ${key}: no such shot`); continue; }
    const txt = (CUES[s][cue] || '').toLowerCase();
    if (!txt.includes(INTENT[key])) errs.push(`G8 ${key}: wants "${INTENT[key]}", cue ${cue} reads "${CUES[s][cue]}"`);
  }
  return errs;
}

module.exports = { CAP_TOP, CAP_BOT, LOW, fontGuard, figureGuard, lowGeom,
  captionGuard, coverageReport, placeGuard, sheetGuard, rakeGuard, intentTable };
