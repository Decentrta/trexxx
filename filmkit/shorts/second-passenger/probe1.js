// FILMKIT — geometry probes (extend these to every key pose/reach of your film)
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// SECOND PASSENGER geometry: car floor is y=820 (seated) / y=880 (outside),
// side-cutaway wheel centre (904,700) r26. Grip solved at Ls 130/Le -124, Rs 115.5/Re -78.
const checks = [
  { t: 6,  who: 'hero', what: 'seated driving: feet on car floor', hand: 'plant', target: [700, 820], tolY: 8 },
  { t: 20, who: 'hero', what: 'seated: feet on car floor', hand: 'plant', target: [700, 820], tolY: 8 },
  { t: 10, who: 'hero', what: 'grip: right hand on wheel rim', hand: 'handR', target: [929, 706], tol: 14 },
  { t: 25, who: 'hero', what: 'grip held while looking back: left hand on rim', hand: 'handL', target: [879, 701], tol: 14 },
  { t: 33, who: 'hero', what: 'grip released after stop? still seated hands on rim', hand: 'handR', target: [929, 706], tol: 14 },
  { t: 45, who: 'hero', what: 'outside: feet on road', hand: 'plant', target: [700, 880], tolY: 8 },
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
