// FILMKIT — geometry probes for LIGHTHOUSE DEMO
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// World: rock plateau y=880, gallery deck y=420, wick (1160,275),
// oil can (1112,272), pane (1205,262).
const checks = [
  { t: 6,    who: 'keeper', what: 'cold open: standing on the rock', hand: 'plant', target: [950, 880], tolY: 10 },
  { t: 20.2, who: 'keeper', what: 'starts the climb at the stair foot', hand: 'plant', target: [1120, 880], tolY: 12 },
  { t: 30,   who: 'keeper', what: 'mid-climb: inside the cutaway', hand: 'plant', target: [1140, 686], tolY: 15 },
  { t: 58,   who: 'keeper', what: 'trim: handR on the wick', hand: 'handR', target: [1160, 275], tol: 16 },
  { t: 68,   who: 'keeper', what: 'pour: handR on the oil can', hand: 'handR', target: [1112, 272], tol: 16 },
  { t: 78,   who: 'keeper', what: 'polish: handR on the pane', hand: 'handR', target: [1205, 262], tol: 16 },
  { t: 88,   who: 'keeper', what: 'alarm: planted on the gallery', hand: 'plant', target: [1100, 420], tolY: 10 },
  { t: 116,  who: 'keeper', what: 'close: back on the rock', hand: 'plant', target: [1135, 880], tolY: 12 },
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
  } else {
    const p = w(h[c.hand]);
    const d = Math.hypot(p[0] - c.target[0], p[1] - c.target[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: (${p.map(v => v.toFixed(0))}) want (${c.target}) d ${d.toFixed(1)}`); fail++; }
  }
}
console.log(`${pass}/${checks.length} PASS, ${fail} FAIL`);
