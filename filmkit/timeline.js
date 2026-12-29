'use strict';
// filmkit/timeline.js — narration-first timing, captions and shots for one episode.
//
//   const TL = require('../../timeline.js');
//   const T = TL.build({ narration: require('./narration.json'), cdur: maybe('./vcdur.json'), voice: maybe('./voice.json') });   // voice.json: the clips carry their own pauses
//   const S = TL.shots(T, [                                   // ONE table per section: cue, place and picture together
//     [ { place: 'E', draw: shotEmptyTable },                 // first shot of a section starts at cue 0
//       { at: /^Every five minutes/, place: 'E', draw: shotHeadset },
//       { at: /^If she is slow/, place: 'G', depth: depthGallery } ],
//     …one array per narration section…
//   ]);
//
// Shots are placed by the WORDS that open them (`at: /regex/` matched against the section's cues),
// so a picture cannot drift onto the wrong line, the shot list cannot fall out of order unnoticed,
// and the intent keywords and places.json are generated from the same table (nothing hand-kept).
// Without measured clip durations (vcdur.json) the timing is ESTIMATED from word count; `check`
// warns and `video` refuses unless --draft.

const { clamp } = require('./util.js');
const { buildCues, checkDurations } = require('./cues.js');
const G = require('./guards.js');

function build(o) {
  const narr = o.narration; if (!Array.isArray(narr) || !narr.length) throw new Error('timeline: narration must be a non-empty array of section texts');
  const lead = o.lead != null ? o.lead : 1, gap = o.gap != null ? o.gap : 0.6, icgap = o.voice && o.voice.natural ? 0 : o.icgap != null ? o.icgap : 0.08, outro = o.outro != null ? o.outro : 6;
  const CUES = buildCues(narr, o.maxW || 14);
  let CDUR = o.cdur, estimated = false;
  if (CDUR) checkDurations(CUES, CDUR);
  else { const wps = (o.wpm || 150) / 60; CDUR = CUES.map(cs => cs.map(c => c.split(/\s+/).length / wps + 0.25)); estimated = true; }
  const tails = Array.isArray(o.tails) ? o.tails : CUES.map((_, i) => (i === CUES.length - 1 ? (o.lastTail || 3) : (o.tails != null ? o.tails : 1.8)));   // a breath between sections, not dead air (G15)
  if (tails.length !== CUES.length) throw new Error(`timeline: ${tails.length} tails for ${CUES.length} sections`);
  const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * icgap);
  const SEC = []; { let acc = lead; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + tails[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + gap; } }
  const DUR = SEC[SEC.length - 1].t1 + outro, LAST = SEC.length - 1;
  const AS = i => (i === 0 ? 0 : SEC[i].t0 - gap / 2), AE = i => (i === LAST ? DUR : SEC[i].t1 + gap / 2);
  SEC.forEach((s, i) => { s.as = AS(i); s.ae = AE(i); });
  const sceneAt = t => { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return LAST; };
  // caption lines locked to the measured clips: one list for captions, cards, shots and audio
  const LINES = [], OFF = [];
  for (let i = 0; i < CUES.length; i++) {
    OFF.push(LINES.length);
    const cs = CUES[i], ds = CDUR[i]; let cum = 0;
    for (let k = 0; k < cs.length; k++) {
      const st = SEC[i].t0 + cum;
      cum += ds[k] + (k + 1 < cs.length ? icgap : 0);
      const en = k + 1 < cs.length ? SEC[i].t0 + cum - icgap + 0.24 : SEC[i].t0 + cum + 0.4;
      LINES.push({ t: st, max: Math.max(1.2, en - st), dur: ds[k], txt: cs[k], sec: i, cue: k });
    }
  }
  const gi = (sec, cue, who) => { G.cueRef(CDUR, sec, cue, who); return OFF[sec] + cue; };     // G11: the cue must exist
  const cueT = (sec, cue, off) => LINES[gi(sec, cue, 'cueT')].t + (off || 0);
  const cueEnd = (sec, cue) => { const g = gi(sec, cue, 'cueEnd'); return cue + 1 < CUES[sec].length ? LINES[g + 1].t - 0.24 : LINES[g].t + LINES[g].max + 2.2; };
  const cueOf = re => {                                                          // [sec, cue] of the ONE cue whose words match
    const hits = []; CUES.forEach((cs, s) => cs.forEach((c, k) => { if (match(re, c)) hits.push([s, k]); }));
    if (hits.length !== 1) throw new Error(`cueOf ${re}: ${hits.length} matching cues (need exactly 1)` + (hits.length ? ': ' + hits.map(h => `${h[0]}.${h[1]}`).join(' ') : ''));
    return hits[0];
  };
  const cueAt = (re, off) => { const [s, k] = cueOf(re); return cueT(s, k, off); };
  const words = narr.join(' ').split(/\s+/).filter(Boolean).length;
  return { CUES, CDUR, SEC, DUR, LAST, LINES, AS, AE, sceneAt, cueT, cueEnd, cueOf, cueAt, estimated, words,
    speech: CDUR.flat().reduce((a, b) => a + b, 0), opts: { lead, gap, icgap, outro } };
}
function match(re, txt) { return re instanceof RegExp ? re.test(txt) : String(txt).toLowerCase().includes(String(re).toLowerCase()); }

function shots(T, table) {
  if (!Array.isArray(table) || table.length !== T.CUES.length) throw new Error(`shots: table has ${table && table.length} sections, narration has ${T.CUES.length}`);
  const SHOTS = table.map((row, s) => {
    if (!Array.isArray(row) || !row.length) throw new Error(`shots: section ${s} has no shots`);
    return row.map((sh, i) => {
      let cue;
      if (sh.at == null) { if (i !== 0) throw new Error(`shots sc${s}.${i}: needs at: /words that open the shot/`); cue = 0; }
      else if (typeof sh.at === 'number') cue = sh.at;
      else {
        const hits = []; T.CUES[s].forEach((c, k) => { if (match(sh.at, c)) hits.push(k); });
        if (hits.length !== 1) throw new Error(`shots sc${s}.${i}: at ${sh.at} matches ${hits.length} cues in section ${s} (need exactly 1)`);
        cue = hits[0];
      }
      if (!sh.draw && !sh.depth) throw new Error(`shots sc${s}.${i}: needs draw or depth`);
      if (!sh.place) throw new Error(`shots sc${s}.${i}: needs place (a letter from the brief's place table, or 'graphic')`);
      return Object.assign({}, sh, { sec: s, idx: i, cue, key: `sc${s}.${i}` });
    });
  });
  const SHOT_CUES = SHOTS.map(r => r.map(sh => sh.cue));
  { const e = G.shotOrderGuard(SHOT_CUES, T.CUES); if (e.length) throw new Error(e.join('\n')); }    // G9 at load
  // absolute boundaries: a shot starts on the first word of its cue
  for (const row of SHOTS) row.forEach((sh, i) => {
    sh.t0 = i === 0 ? T.AS(sh.sec) : T.cueT(sh.sec, sh.cue);
    sh.t1 = i + 1 < row.length ? T.cueT(sh.sec, row[i + 1].cue) : T.AE(sh.sec);
    if (!(sh.t1 > sh.t0 + 0.2)) throw new Error(`shots ${sh.key}: lasts ${(sh.t1 - sh.t0).toFixed(2)} s (min 0.2 s)`);
    sh.intent = sh.intent || T.CUES[sh.sec][sh.cue].toLowerCase().split(/\s+/).slice(0, 4).join(' ');
  });
  const SEEN = {};
  function shotAt(t) {
    const sec = T.sceneAt(t), row = SHOTS[sec];
    let i = 0; while (i + 1 < row.length && t >= row[i + 1].t0) i++;
    const sh = row[i], f = clamp((t - sh.t0) / (sh.t1 - sh.t0), 0, 1);
    SEEN[sh.key] = 1;
    return { sec, shot: i, key: sh.key, f, lt: t - sh.t0, t0: sh.t0, t1: sh.t1, ft: clamp((t - T.AS(sec)) / (T.AE(sec) - T.AS(sec)), 0, 1), def: sh };
  }
  const flat = () => SHOTS.flat();
  const places = () => flat().map(sh => ({ shot: sh.key, place: sh.place }));
  const intents = () => Object.fromEntries(flat().map(sh => [sh.key, sh.intent]));
  const bounds = (off = 0.3) => flat().map(sh => +(sh.t0 + Math.min(off, (sh.t1 - sh.t0) / 2)).toFixed(2));
  const depthCoverage = () => flat().filter(sh => sh.depth).reduce((a, sh) => a + (sh.t1 - sh.t0), 0) / T.DUR;
  function report(o = {}) {                                                       // call after `check` has rendered the film
    const errs = [];
    for (const sh of flat()) if (!SEEN[sh.key]) errs.push(`G10 ${sh.key}: never on screen during check`);
    errs.push(...G.shotOrderGuard(SHOT_CUES, T.CUES));
    errs.push(...G.intentTable(SHOT_CUES, T.CUES, intents()));
    errs.push(...G.placeGuard(places(), o.maxPlaceRun || 3));
    const cov = depthCoverage(), min = o.depthMin != null ? o.depthMin : 0.40;
    if (cov < min) errs.push(`G4: depth shots cover ${(cov * 100).toFixed(1)}% of runtime, need >= ${(min * 100).toFixed(0)}%`);
    // G14 — no picture held too long: old builds held one composition 18–25 s (viewers leave on a still frame)
    const maxHold = o.maxHold || 10;
    const speechEnd = T.SEC[T.LAST].t1;                                            // the end card after the last line doesn't count
    for (const sh of flat()) { const held = Math.min(sh.t1, speechEnd) - sh.t0;
      if (held > maxHold && !sh.hold) errs.push(`G14 ${sh.key}: held ${held.toFixed(1)} s (max ${maxHold} s) — split it at a later cue, or set hold: 'why the picture changes inside it' if it visibly develops`); }
    // G15 — overall pace: old builds ran ~110 words/min including silences and felt slow; aim 135–155, fail under 125
    const wpm = T.words / (T.SEC[T.LAST].t1 / 60), minWpm = o.minWpm || 125;
    if (T.SEC[T.LAST].t1 > 90 && wpm < minWpm) errs.push(`G15 overall pace ${wpm.toFixed(0)} words/min (min ${minWpm}) — trim gaps/tails/outro in TL.build or tighten the script; long silences read as dead air`);
    return errs;
  }
  return { SHOTS, SHOT_CUES, shotAt, places, intents, bounds, depthCoverage, report, SEEN, flat };
}

module.exports = { build, shots, match };
