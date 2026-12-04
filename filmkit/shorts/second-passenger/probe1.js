// FILMKIT — geometry probes (extend these to every key pose/reach of your film)
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// SECOND PASSENGER geometry: car floor is y=858 (seated), road y=880 (outside).
// Steering-wheel rim centre (492,757), grip = GRIP overrides in story.js.
const checks = [
  { t: 6,  who: 'hero', what: 'seated driving: feet on car floor', hand: 'plant', target: [450, 858], tolY: 8 },
  { t: 20, who: 'hero', what: 'seated: feet on car floor', hand: 'plant', target: [460, 858], tolY: 8 },
  { t: 10, who: 'hero', what: 'grip: right hand on wheel rim', hand: 'handR', target: [492, 757], tol: 14 },
  { t: 30, who: 'hero', what: 'grip held during the reveal: left hand on rim', hand: 'handL', target: [472, 762], tol: 14 },
  { t: 33, who: 'hero', what: 'still seated after he is gone: right hand on rim', hand: 'handR', target: [492, 757], tol: 14 },
  { t: 45, who: 'hero', what: 'outside: feet on road', hand: 'plant', target: [194, 880], tolY: 8 },
  { t: 47, who: 'hero', what: 'back at the car: feet on road', hand: 'plant', target: [215, 880], tolY: 8 },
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
