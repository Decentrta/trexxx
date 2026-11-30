// U-85: THE PASSENGER — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const checks = [
  { t: 40, who: 'kap', what: 'captain at the wheel: feet on deck plates', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 46, who: 'funk', what: 'radio operator seated: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 20, who: 'kap', what: 'captain at periscope: feet on floor', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 113, who: 'lehm', what: 'lehm at the hull after the knock', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 148, who: 'lehm', what: 'deck night: feet on the deck line', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 272, who: 'div1', what: 'diver inside wreck: planted on silt floor', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 312, who: 'div1', what: 'diver at the captain\u2019s chair', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 285, who: 'div1', what: 'log recovered: right hand at the radio shelf', hand: 'handR', target: [1280, 690], tol: 90 },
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

function countBand(t, x0, y0, bw, bh, fn) {
  renderFrame(ctx, t, S);
  const img = ctx.getImageData(x0, y0, bw, bh).data;
  let n = 0;
  for (let i = 0; i < img.length; i += 4) if (fn(img[i], img[i + 1], img[i + 2])) n++;
  return n;
}

// pixel assert: skeleton bones visible in the wreck control room (t=272)
{
  const bone = countBand(272, 500, 400, 1000, 480, (r, g, b) => r > 150 && g > 145 && b > 130);
  if (bone >= 200) { console.log(`PASS t=272 skeletons at posts (bone px ${bone})`); pass++; }
  else { console.log(`FAIL t=272 skeletons at posts (bone px ${bone})`); fail++; }
}

// pixel assert: the 46th in the chair + glint in the mask lens (t=328)
{
  const suit = countBand(328, 820, 380, 240, 280, (r, g, b) => r < 26 && g < 30 && b < 38 && b > r);
  const glint = countBand(328, 880, 140, 160, 180, (r, g, b) => r > 200 && g > 205 && b > 210);
  if (suit >= 300 && glint >= 4) { console.log(`PASS t=328 passenger in chair + glint (suit ${suit}, glint ${glint})`); pass++; }
  else { console.log(`FAIL t=328 passenger in chair + glint (suit ${suit}, glint ${glint})`); fail++; }
}

// pixel assert: red battle lamps burning in the alarm (t=70)
{
  const red = countBand(70, 300, 290, 1400, 130, (r, g, b) => r > 130 && r - g > 60);
  if (red >= 60) { console.log(`PASS t=70 red battle lamps (red px ${red})`); pass++; }
  else { console.log(`FAIL t=70 red battle lamps (red px ${red})`); fail++; }
}

// pixel assert: flood water present during the sinking (t=215)
{
  const wet = countBand(215, 200, 600, 1500, 260, (r, g, b) => b > r + 12 && b > 40 && b < 160);
  if (wet >= 300) { console.log(`PASS t=215 flood water (water px ${wet})`); pass++; }
  else { console.log(`FAIL t=215 flood water (water px ${wet})`); fail++; }
}

// pixel assert: sonar overlay contact + green sweep (t=233)
{
  const green = countBand(233, 400, 100, 1200, 900, (r, g, b) => g > 120 && g - r > 40);
  if (green >= 100) { console.log(`PASS t=233 sonar overlay (green px ${green})`); pass++; }
  else { console.log(`FAIL t=233 sonar overlay (green px ${green})`); fail++; }
}

console.log(`${pass}/${checks.length + 5} PASS, ${fail} FAIL`);
