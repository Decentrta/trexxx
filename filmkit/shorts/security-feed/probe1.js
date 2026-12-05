// FILMKIT — geometry probes for SECURITY FEED
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// Desk top y=740 (940..1210), floor 880. Hero seated at x=1110 ('write').
const checks = [
  { t: 6,  who: 'hero', what: "seated at desk: handR rests on desk top", hand: 'handR', target: [1185, 746], tol: 18 },
  { t: 6,  who: 'hero', what: 'seated: feet on floor', hand: 'plant', target: [1110, 880], tolY: 10 },
  { t: 22, who: 'hero', what: 'crouch under desk: feet on floor', hand: 'plant', target: [1050, 880], tolY: 10 },
  { t: 26.9, who: 'hero', what: 'reachL at door: hand on handle', hand: 'handL', target: [612, 755], tol: 14 },
  { t: 26.9, who: 'hero', what: 'standing at door: feet on floor', hand: 'plant', target: [665, 880], tolY: 10 },
  { t: 36, who: 'hero', what: 'back at desk: feet on floor', hand: 'plant', target: [1110, 880], tolY: 10 },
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
