'use strict';
// EPISODE 1 — geometry probes against S._dbg (feet planted, hands reaching)
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// scan windows follow each section (sections re-time from real TTS durations)
const checks = [
  { t: 66, who: 'keeper', what: 's1: keeper planted on the floor', y: 880, tol: 14, scan: [52, 74] },
  { t: 100, who: 'keeper', what: 's2: keeper planted at the lens', y: 900, tol: 14, scan: [100, 100] },
  { t: 248, who: 'keeper', what: 's4: keeper planted at the bench', y: 900, tol: 14, scan: [226, 268] },
  { t: 312, who: 'keeper', what: 's5: crawler on the deck', y: 990, tol: 55, scan: [282, 340] },
  { t: 377, who: 'keeper', what: 's6: winder planted', y: 950, tol: 14, scan: [354, 400] },
  { t: 481, who: 'kate', what: 's8: Kate planted', y: 920, tol: 14, scan: [458, 506] },
  { t: 330, who: 'keeper2', what: 's5: lever keeper planted', y: 880, tol: 14, scan: [282, 344] },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  let best = null;
  for (let t = c.scan[0]; t <= c.scan[1]; t += (c.scan[1] - c.scan[0]) > 0 ? 2 : 1) {
    renderFrame(ctx, t, S);
    const h = S._dbg.hands[c.who];
    const st = S._chars[c.who];
    if (!h || !st) continue;
    const fL = st.y + h.footL[1], fR = st.y + h.footR[1];
    const dY = Math.min(Math.abs(fL - c.y), Math.abs(fR - c.y));
    if (!best || dY < best.dY) best = { t, dY };
    if (dY <= c.tol) break;
  }
  if (best && best.dY <= c.tol) { console.log(`PASS t=${best.t} ${c.what} (dY ${best.dY.toFixed(1)})`); pass++; }
  else { console.log(`FAIL ${c.what}: best dY ${best ? best.dY.toFixed(1) + ' at t=' + best.t : 'no dbg in window'} want ${c.y}`); fail++; }
}
console.log(`${pass}/${checks.length} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
