// THE PLAGUE DOCTOR DVD — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;
const TV = { x: 1150, y: 608, w: 290, h: 184 };

const checks = [
  { t: 5, who: 'hero', what: 'walk to mailbox: planted foot on floor', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 40, who: 'hero', what: 'seated on couch: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 250, who: 'hero', what: 'kneeling at TV: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 183, who: 'hero', what: 'frozen at door: feet on floor', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 78, who: 'doctor', what: 'doctor planted in asylum footage', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 22.5, who: 'hero', what: 'disc insert: right hand at TV slot', hand: 'handR', target: [1165, 700], tol: 90 },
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

// pixel assert: the watcher is visible inside the mask lens (TV selfie, t=252)
{
  renderFrame(ctx, 252, S);
  const cam = S._dbg.cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const cx = toS(TV.x) + TV.w * cam.z * 0.5, cy = toY(TV.y) + TV.h * cam.z * 0.56;
  const s = TV.h * cam.z * 1.06;
  const lx = cx - s * 0.17, ly = cy - s * 0.12, lr = s * 0.115;
  let lit = 0;
  const img = ctx.getImageData(Math.max(0, lx - lr - 2), Math.max(0, ly - lr - 2), lr * 2 + 4, lr * 2 + 4).data;
  for (let i = 0; i < img.length; i += 4) {
    if (img[i] > 120 && img[i + 1] > 120 && img[i + 2] > 110) lit++;
  }
  if (lit >= 12) { console.log(`PASS t=252 watcher visible in mask lens (litpx ${lit})`); pass++; }
  else { console.log(`FAIL t=252 watcher visible in mask lens (litpx ${lit})`); fail++; }
}

// pixel assert: full-frame selfie at t=232 — mask bone-white present, lens dark present
{
  renderFrame(ctx, 232, S);
  const img = ctx.getImageData(760, 300, 400, 500).data;
  let bone = 0, dark = 0;
  for (let i = 0; i < img.length; i += 4) {
    if (img[i] > 150 && img[i + 1] > 145 && img[i + 2] > 125) bone++;
    if (img[i] < 22 && img[i + 1] < 22 && img[i + 2] < 25) dark++;
  }
  if (bone >= 400 && dark >= 400) { console.log(`PASS t=232 full-frame selfie mask (bone ${bone}, lensdark ${dark})`); pass++; }
  else { console.log(`FAIL t=232 full-frame selfie mask (bone ${bone}, lensdark ${dark})`); fail++; }
}

console.log(`${pass}/${checks.length + 2} PASS, ${fail} FAIL`);
