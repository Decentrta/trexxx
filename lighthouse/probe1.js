// targeted geometric checks: hands/plants at key story moments
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const checks = [
  { t: 20, who: 'keeper', what: 'desk sit: feet on floor', hand: 'plant', target: [790, 880], tolY: 8 },
  { t: 62.5, who: 'keeper', what: 'reachR: hand at mic hook', hand: 'handR', target: [1002, 745], tol: 65 },
  { t: 100, who: 'keeper', what: 'holding mic: feet planted', hand: 'plant', target: [880, 880], tolY: 8 },
  { t: 135, who: 'keeper', what: 'reading logbook: feet on floor', hand: 'plant', target: [790, 880], tolY: 8 },
  { t: 155, who: 'keeper', what: 'recoil: feet on floor', hand: 'plant', target: [790, 880], tolY: 8 },
  { t: 172, who: 'keeper', what: 'hollow voice: feet planted', hand: 'plant', target: [680, 880], tolY: 8 },
  { t: 200, who: 'keeper', what: 'at window: feet planted', hand: 'plant', target: [1180, 880], tolY: 8 },
  { t: 250, who: 'keeper', what: 'corner cower: feet on floor', hand: 'plant', target: [560, 880], tolY: 8 },
  { t: 284, who: 'keeper', what: 'lever reach: hand at grip', hand: 'handR', target: [1700, 617], tol: 62 },
  { t: 310, who: 'keeper', what: 'calm window: feet planted', hand: 'plant', target: [1180, 880], tolY: 8 },
  { t: 321, who: 'keeper', what: 'at mirror: feet planted', hand: 'plant', target: [1545, 880], tolY: 8 },
  { t: 330, who: 'keeper', what: 'hands up: both hands above hip', hand: 'handsUp', target: null, tol: 0 },
  { t: 340, who: 'keeper', what: 'final entry: feet planted', hand: 'plant', target: [1545, 880], tolY: 8 },
  { t: 358, who: 'keeper', what: 'frozen finale: feet on floor', hand: 'plant', target: [1545, 880], tolY: 8 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  renderFrame(ctx, c.t, S);
  const h = S._dbg.hands[c.who];
  if (!h) { console.log(`FAIL t=${c.t} ${c.what}: no dbg`); fail++; continue; }
  const st = S._chars[c.who];
  const w = (p) => [st.x + p[0], st.y + p[1]];
  if (c.hand === 'plant') {
    const fL = w(h.footL), fR = w(h.footR);
    const dY = Math.min(Math.abs(fL[1] - c.target[1]), Math.abs(fR[1] - c.target[1]));
    if (dY <= c.tolY) { console.log(`PASS t=${c.t} ${c.what} (dY ${dY.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: feet=(${fL.map(v => v.toFixed(0))},${fR.map(v => v.toFixed(0))}) dY ${dY.toFixed(1)}`); fail++; }
  } else if (c.hand === 'handsUp') {
    const hip = w(h.hip), hL = w(h.handL), hR = w(h.handR);
    const ok = hL[1] < hip[1] + 20 && hR[1] < hip[1] + 20;
    if (ok) { console.log(`PASS t=${c.t} ${c.what}`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: hands below hip`); fail++; }
  } else {
    const p = w(h[c.hand]);
    const d = Math.hypot(p[0] - c.target[0], p[1] - c.target[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: (${p.map(v => v.toFixed(0))}) want (${c.target}) d ${d.toFixed(1)}`); fail++; }
  }
}
console.log(`${pass}/${checks.length} PASS, ${fail} FAIL`);
