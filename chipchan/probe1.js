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
  { t: 20, who: 'viewer', what: 'desk sit: feet on floor', hand: 'plant', target: [700, 880], tolY: 8 },
  { t: 30, who: 'viewer', what: 'typing: hand on keyboard', hand: 'handR', target: [840, 758], tol: 65 },
  { t: 76, who: 'viewer', what: 'volume knob: hand at knob', hand: 'handR', target: [812, 738], tol: 40 },
  { t: 88, who: 'viewer', what: 'whisper freeze: feet planted', hand: 'plant', target: [700, 880], tolY: 8 },
  { t: 140, who: 'viewer', what: 'dox typing: feet on floor', hand: 'plant', target: [700, 880], tolY: 8 },
  { t: 166, who: 'viewer', what: 'gear grab: feet planted', hand: 'plant', target: [760, 880], tolY: 8 },
  { t: 190, who: 'viewer', what: 'hallway walk: feet on floor', hand: 'plant', target: [2610, 880], tolY: 10 },
  { t: 203, who: 'viewer', what: 'door push: hand at door', hand: 'handR', target: [2885, 720], tol: 75 },
  { t: 220, who: 'viewer', what: 'inside apartment: feet planted', hand: 'plant', target: [3160, 880], tolY: 8 },
  { t: 242, who: 'viewer', what: 'phone out: hand raised', hand: 'handL', target: [3105, 700], tol: 75 },
  { t: 265, who: 'viewer', what: 'banging door: hand at door face', hand: 'handR', target: [2912, 660], tol: 85 },
  { t: 297, who: 'viewer', what: 'wall slide: seated on floor', hand: 'plant', target: [2920, 880], tolY: 8 },
  { t: 330, who: 'viewer', what: 'timelapse sleep: body on mattress', hand: 'plant', target: [3450, 830], tolY: 12 },
  { t: 350, who: 'chipchan', what: 'finale: feet on floor', hand: 'plant', target: [3860, 880], tolY: 8 },
  { t: 350, who: 'chipchan', what: 'finale: tablet in hand', hand: 'handR', target: [3902, 690], tol: 70 },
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
