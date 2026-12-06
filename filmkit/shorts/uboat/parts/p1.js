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
    for (let i = 0; i < ws.length - 1; i++) if (/[,;:\u2014]$/.test(ws[i])) bounds.push(i);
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
const EXTRA = { ['6:' + cueFind(6, /^Fifteen men were killed\.$/)]: 1.2 };              // one deliberate silence before the U-110 dead
const BR = {                                                                            // manual caption line breaks (max 2 lines)
  ['0:' + cueFind(0, /^and I'll show you/)]: ['and I\'ll show you how a man whose job was to send messages', 'learned to send as few as possible.'],
  ['6:' + cueFind(6, /^and with it an Enigma/)]: ['and with it an Enigma machine with up-to-date rotors, codebooks,', 'and communications equipment.'],
};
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
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], br: BR[i + ':' + k] || null, hot: /more forgotten jobs|subscribe/i.test(cues[k]) ? 1 : 0 });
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
const TT0 = cueT(0, cueFind(0, /^Stay for one patrol/), 0), TT1 = TT0 + 3.2;            // title card, 3 s
const BLACK_T = cueT(6, cueFind(6, /^According to one account/), 0);                    // the U-110 dead: captions only, on black
const BLACK_END = (() => { const g = G(6, cueFind(6, /^Thirty-two were captured\.$/)); return LINES[g].t + LINES[g].max + 0.9; })();
const isBlack = t => sceneAt(t) === 6 && t >= BLACK_T && t < BLACK_END;
// ── shots (fractions of each section window) ──
const SHOTF = [[0, .13, .30, .48, .68, 1], [0, .14, .82, 1], [0, .16, .34, .48, .62, 1], [0, .30, .48, .68, 1],
  [0, .19, .30, .43, .53, .76, 1], [0, .13, .27, .38, .49, .56, .68, .79, 1], [0, .12, .21, .34, .44, .53, .64, 1],
  [0, .55, 1], [0, .14, .23, .46, .56, 1], [0, .32, .62, .80, 1]];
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
  if (sec === 0) {                                                                       // hook: outside, through the boat, into the radio room
    if (shot === 0) return C(1.0, 960, -540);                                            // open sea / conning tower (screen-space drift)
    if (shot === 1) return C(1.0, 960, -540);                                            // torpedo room (screen-space)
    if (shot === 2) return C(1.0, 960, -540);                                            // control room pass-through (screen-space)
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.15, 1.25, u), lerp(160, 120, u), lerp(-410, -425, u)); }
    { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.0, u), lerp(320, 260, u), lerp(-420, -450, u)); }
  }
  if (sec === 1) return C(1.0, 960, -540);                                               // questions (screen-space)
  if (sec === 2) {                                                                       // ch1: the watch
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.06, u), lerp(260, 220, u), lerp(-420, -450, u)); }
    if (shot === 4) return C(1.0, 300, -430);
    return C(1.0, 960, -540);
  }
  if (sec === 3) {                                                                       // ch2: the machine
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.08, u), lerp(300, 260, u), lerp(-410, -440, u)); }
    return C(1.0, 960, -540);
  }
  if (sec === 4) return C(1.0, 960, -540);                                               // ch3: the paper (screen-space)
  if (sec === 5) {                                                                       // ch4: the problem
    if (shot === 7) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.1, u), lerp(240, 300, u), lerp(-420, -450, u)); }
    return C(1.0, 960, -540);
  }
  if (sec === 6) return C(1.0, 960, -540);                                               // ch5: the story (screen-space + black)
  if (sec === 7) return C(1.0, 960, -540);                                               // ch6: numbers (screen-space)
  if (sec === 8) return C(1.0, 960, -540);                                               // ch7: diaries (screen-space)
  if (sec === 9) {                                                                       // ending
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.05, 1.12, u), lerp(260, 220, u), lerp(-430, -450, u)); }
    if (shot === 1) return C(1.0, 960, -540);
    if (shot === 2) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.1, 1.2, u), lerp(-260, -200, u), lerp(-440, -460, u)); }
    return C(1.0, 960, -540);
  }
  return C(1.0, 960, -540);
}
