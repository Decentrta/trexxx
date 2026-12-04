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

const checks = [
  { t: 66, who: 'keeper', what: 's1: keeper planted on the floor', y: 880, tol: 14 },
  { t: 100, who: 'keeper', what: 's2: keeper planted at the lens', y: 900, tol: 14 },
  { t: 248, who: 'keeper', what: 's4: keeper planted at the bench', y: 900, tol: 14 },
  { t: 355, who: 'keeper', what: 's5: crawler on the deck', y: 990, tol: 55 },
  { t: 425, who: 'keeper', what: 's6: winder planted', y: 950, tol: 14 },
  { t: 512, who: 'kate', what: 's8: Kate planted', y: 920, tol: 14 },
  { t: 372, who: 'keeper2', what: 's5: lever keeper planted', y: 880, tol: 14 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  renderFrame(ctx, c.t, S);
  const h = S._dbg.hands[c.who];
  const st = S._chars[c.who];
  if (!h || !st) { console.log(`FAIL t=${c.t} ${c.what}: no dbg for ${c.who}`); fail++; continue; }
  const fL = st.y + h.footL[1], fR = st.y + h.footR[1];
  const dY = Math.min(Math.abs(fL - c.y), Math.abs(fR - c.y));
  if (dY <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (dY ${dY.toFixed(1)})`); pass++; }
  else { console.log(`FAIL t=${c.t} ${c.what}: feet y ${fL.toFixed(0)}/${fR.toFixed(0)} want ${c.y} dY ${dY.toFixed(1)}`); fail++; }
}
console.log(`${pass}/${checks.length} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
