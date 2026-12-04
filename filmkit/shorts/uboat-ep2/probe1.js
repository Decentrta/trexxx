'use strict';
// EPISODE 2 — geometry probes against S._dbg (feet planted).
// Scan windows are fractions of each section, so they survive re-timing.
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const checks = [
  { sec: 's2', f0: 0.4, f1: 0.55, who: 'lookout', what: 's2: lookout planted on the bridge', y: 790, tol: 14 },
  { sec: 's2', f0: 0.6, f1: 0.74, who: 'radioOp', what: 's2: radio operator planted', y: 900, tol: 14 },
  { sec: 's3', f0: 0.12, f1: 0.38, who: 'eater', what: 's3: galley eater planted', y: 930, tol: 14 },
  { sec: 's4', f0: 0.33, f1: 0.52, who: 'loader', what: 's4: torpedo loader planted', y: 930, tol: 14 },
  { sec: 's4', f0: 0.56, f1: 0.78, who: 'gun1', what: 's4: deck gun crew planted', y: 940, tol: 14 },
  { sec: 's5', f0: 0.25, f1: 0.9, who: 'phones', what: 's5: hydrophone operator planted', y: 920, tol: 14 },
  { sec: 's6', f0: 0.25, f1: 0.55, who: 'brace1', what: 's6: bracing crewman on the deck', y: 940, tol: 14 },
  { sec: 's7', f0: 0.78, f1: 0.95, who: 'lastMan', what: 's7: last man walking the dock', y: 905, tol: 18 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  const s = S.sections.find(x => x.id === c.sec);
  const a = s.t0 + (s.t1 - s.t0) * c.f0, b = s.t0 + (s.t1 - s.t0) * c.f1;
  let best = null;
  for (let t = a; t <= b; t += (b - a) / 12) {
    renderFrame(ctx, t, S);
    const h = S._dbg.hands[c.who];
    const st = S._chars[c.who];
    if (!h || !st) continue;
    const fL = st.y + h.footL[1], fR = st.y + h.footR[1];
    const dY = Math.min(Math.abs(fL - c.y), Math.abs(fR - c.y));
    if (!best || dY < best.dY) best = { t, dY };
    if (dY <= c.tol) break;
  }
  if (best && best.dY <= c.tol) { console.log(`PASS t=${best.t.toFixed(1)} ${c.what} (dY ${best.dY.toFixed(1)})`); pass++; }
  else { console.log(`FAIL ${c.what}: best ${best ? best.dY.toFixed(1) + ' at t=' + best.t.toFixed(1) : 'no dbg in window'} want ${c.y}`); fail++; }
}
console.log(`${pass}/${checks.length} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
