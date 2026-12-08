const NARR = require('./narration.json');
const CDUR = require('./vcdur.json');
const LEAD = 1, GAP = 1.0, ICGAP = 0.08;
const TAILS = [4,4,4,4,4,4,5,5,5,4,6];
function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of text.split(/\s+/)) { if (!tok) continue; cur.push(tok); if (/[.!?]["')\]]?$/.test(tok)) { sents.push(cur); cur = []; } }
  if (cur.length) sents.push(cur);
  const cues = [];
  const emit = ws => { if (ws.length <= maxW) { cues.push(ws.join(' ')); return; } const bounds = []; for (let i = 0; i < ws.length - 1; i++) if (/[,;:\u2014]$/.test(ws[i])) bounds.push(i); if (!bounds.length) { cues.push(ws.join(' ')); return; } let best = bounds[0], bd = Infinity; for (const b of bounds) { const d = Math.abs(b + 1 - (ws.length - b - 1)); if (d < bd) { bd = d; best = b; } } emit(ws.slice(0, best + 1)); emit(ws.slice(best + 1)); };
  for (const ws of sents) emit(ws);
  return cues;
}
const VDUR = CDUR.map(cs => cs.reduce((a,b)=>a+b,0) + (cs.length-1)*ICGAP);
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({t0,t1}); acc = t1 + GAP; } }
let cum = 0;
for (let i = 0; i < NARR.length; i++) {
  const cues = splitCues(NARR[i]);
  console.log(`== sec ${i} (${cues.length} cues) t0=${SEC[i].t0.toFixed(1)} t1=${SEC[i].t1.toFixed(1)}`);
  if (cues.length !== CDUR[i].length) console.log('!! MISMATCH', cues.length, CDUR[i].length);
  let c = SEC[i].t0;
  cues.forEach((txt,k)=>{ console.log(`  [${k}] ${c.toFixed(1)}  ${txt}`); c += CDUR[i][k] + ICGAP; });
}
