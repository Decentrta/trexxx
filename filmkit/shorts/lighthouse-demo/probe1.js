// FILMKIT — geometry probes for THE LIGHTHOUSE KEEPER
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// World: ground GY=1000, spiral ramp surface follows keeperPos(t),
// summit platform PLAT=-8000 (parapet lip -8040..-7996), bronze basin
// rim (205, -8100), log pile (176..228, -8108..-8122).
const checks = [
  { t: 5,     who: 'keeper', what: 'arrival: feet on the ground', hand: 'plant', target: [-905, 1000], tolY: 10 },
  { t: 13,    who: 'keeper', what: 'climb: feet on ramp band 2', hand: 'plant', target: [-403, 876], tolY: 24 },
  { t: 16.5,  who: 'keeper', what: 'climb: feet on ramp band 3', hand: 'plant', target: [321, 695], tolY: 24 },
  { t: 29.85, who: 'keeper', what: 'stacking: right hand down to the log pile', hand: 'handR', target: [250, -8180], tol: 50 },
  { t: 40.2,  who: 'keeper', what: 'ignite: right hand at the basin', hand: 'handR', target: [250, -8180], tol: 50 },
  { t: 42,    who: 'keeper', what: 'watch: feet planted on the summit', hand: 'plant', target: [150, -8000], tolY: 10 },
  { t: 44.5,  who: 'keeper', what: 'still watching: feet planted', hand: 'plant', target: [150, -8000], tolY: 10 },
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
