'use strict';
// filmkit/cues.js — the ONE cue splitter. gen-voice-cues.js (clips), p1 (captions, shots, cards)
// and the caption checks all require this file, so the cue list can never differ between
// the audio and the picture. Before this file, gen-voice-cues.js had its own copy without
// the abbreviation rule: a "Mr." in a script would have given one more clip than captions.

const ABBR = /^(Mr|Mrs|Ms|Dr|St|No|Mt|Capt|Col|Gen|Lt|Sgt|Rev)\.$/;

// split one section's narration into caption cues: sentences, and sentences longer than maxW
// words split at the most central comma/semicolon/colon/dash
function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of String(text).split(/\s+/)) {
    if (!tok) continue;
    cur.push(tok);
    if (/[.!?]["')\]]?$/.test(tok) && !ABBR.test(tok)) { sents.push(cur); cur = []; }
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

// all sections; throws if a cue list does not join back to its section text (caption diff would not be empty)
function buildCues(narr, maxW = 14) {
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  return narr.map((t, i) => {
    const c = splitCues(t, maxW);
    if (norm(c.join(' ')) !== norm(t)) throw new Error('cues.js: cue text mismatch in section ' + i);
    return c;
  });
}

// measured clip durations must line up one-to-one with the cues
function checkDurations(cues, cdur) {
  if (cues.length !== cdur.length) throw new Error(`cues.js: ${cues.length} sections of text vs ${cdur.length} of measured durations`);
  cues.forEach((c, i) => { if (c.length !== cdur[i].length) throw new Error(`cues.js: section ${i} has ${c.length} cues but ${cdur[i].length} measured clips (re-run gen-voice-cues.js)`); });
}

module.exports = { splitCues, buildCues, checkDurations, ABBR };
