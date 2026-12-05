'use strict';
// EPISODE 3 — geometry probes against S._dbg (feet planted).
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
  { sec: 's1', f0: 0.7, f1: 0.9, who: 'foot1', what: 's1: footballer planted on the floe', y: 920, tol: 14 },
  { sec: 's2', f0: 0.06, f1: 0.2, who: 'haul1', what: 's2: sledge hauler planted', y: 956, tol: 14 },
  { sec: 's2', f0: 0.82, f1: 0.95, who: 'cook', what: 's2: cook with the cup planted', y: 920, tol: 14 },
  { sec: 's3', f0: 0.24, f1: 0.36, who: 'pump1', what: 's3: pump man planted on the deck line', y: 800, tol: 16 },
  { sec: 's3', f0: 0.65, f1: 0.78, who: 'campCook', what: 's3: ocean camp cook planted', y: 900, tol: 16 },
  { sec: 's4', f0: 0.5, f1: 0.7, who: 'rower0', what: 's4: rower planted in the boat', y: 742, tol: 28 },
  { sec: 's4', f0: 0.83, f1: 0.95, who: 'kneeler', what: 's4: man kneeling on the beach', y: 930, tol: 16 },
  { sec: 's5', f0: 0.4, f1: 0.55, who: 'worsley', what: 's5: Worsley planted with the sextant', y: 728, tol: 30 },
  { sec: 's5', f0: 0.84, f1: 0.95, who: 'climber0', what: 's5: lead climber on the glacier', y: 905, tol: 34 },
  { sec: 's6', f0: 0.1, f1: 0.35, who: 'roll0', what: 's6: roll-call figure planted', y: 330, tol: 14 },
  { sec: 's6', f0: 0.48, f1: 0.68, who: 'beach0', what: 's6: man on the Elephant Island beach', y: 900, tol: 16 },
  { sec: 's6', f0: 0.76, f1: 0.88, who: 'punta0', what: 's6: crew lined up at Punta Arenas', y: 920, tol: 16 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  const s = S.sections.find(x => x.id === c.sec);
  if (!s) { console.log(`FAIL ${c.what}: no section`); fail++; continue; }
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
