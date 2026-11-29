// THE FRED PROBLEM — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const checks = [
  { t: 20, who: 'rookie', what: 'rookie seated at desk 1: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 30, who: 'super', what: 'supervisor standing: feet on floor', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 100, who: 'desiree', what: 'desiree seated at desk 14: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 250, who: 'rookie', what: 'rookie standing in the dark rows: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 256, who: 'rookie', what: 'rookie running: planted foot on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 330, who: 'newhire', what: 'new hire seated: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 9, who: 'rookie', what: 'phone pose: hand at the ear', hand: 'head', target: null, tol: 60 },
  { t: 214.5, who: 'rookie', what: 'press pose: hand on the TRANSFER button', hand: 'handR', target: [724, 730], tol: 60 },
  { t: 279, who: 'rookie', what: 'badge reach: hand at the reader', hand: 'handL', target: [245, 715], tol: 60 },
  { t: 90, who: 'desiree', what: 'desiree phone pose: hand at the ear', hand: 'head', target: null, tol: 70 },
  { t: 345.9, who: 'newhire', what: 'final reach: hand at desk 14 phone button', hand: 'handR', target: [1402, 735], tol: 70 },
  { t: 109, who: 'super', what: 'handoff: super hand meets rookie hand', hand: 'pair', tol: 70 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  renderFrame(ctx, c.t, S);
  const hd = S._dbg.hands[c.who];
  if (!hd) { console.log(`FAIL t=${c.t} ${c.what}: no dbg`); fail++; continue; }
  const st = S._chars[c.who];
  const cam = S._dbg.cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const mx = hd.mirror ? -1 : 1;
  const w = (p) => [st.x + p[0] * mx, st.y + p[1]];
  if (c.hand === 'plant') {
    const fL = w(hd.dbg.footL), fR = w(hd.dbg.footR);
    const dY = Math.min(Math.abs(fL[1] - c.target[1]), Math.abs(fR[1] - c.target[1]));
    if (dY <= c.tolY) { console.log(`PASS t=${c.t} ${c.what} (dY ${dY.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: feet y ${fL[1].toFixed(0)}/${fR[1].toFixed(0)} dY ${dY.toFixed(1)}`); fail++; }
  } else if (c.hand === 'head') {
    const hp = w(hd.dbg.head), p = w(hd.dbg.handR);
    const d = Math.hypot(p[0] - hp[0], p[1] - hp[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: hand (${p.map(v=>v.toFixed(0))}) head (${hp.map(v=>v.toFixed(0))}) d ${d.toFixed(1)}`); fail++; }
  } else if (c.hand === 'pair') {
    const hL = w(hd.dbg.handL);
    const rok = S._dbg.hands.rookie, rs = S._chars.rookie;
    const rm = rok.mirror ? -1 : 1;
    const rh = [rs.x + rok.dbg.handR[0] * rm, rs.y + rok.dbg.handR[1]];
    const d = Math.hypot(hL[0] - rh[0], hL[1] - rh[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: super (${hL.map(v=>v.toFixed(0))}) rookie (${rh.map(v=>v.toFixed(0))}) d ${d.toFixed(1)}`); fail++; }
  } else {
    const p = w(hd.dbg[c.hand]);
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

// pixel: monitor glow over the rookie's screen (t=20)
{
  const n = countBand(20, 745, 645, 90, 80, (r, g, b) => g > r + 5 && g > b + 5 && g > 32);
  if (n >= 1200) { console.log(`PASS t=20 monitor UI glow (green px ${n})`); pass++; }
  else { console.log(`FAIL t=20 monitor UI glow (green px ${n})`); fail++; }
}

// pixel: UI strip amber text (t=20)
{
  const n = countBand(20, 300, 5, 1320, 52, (r, g, b) => r > 140 && g > 90 && r > g && g > b + 20);
  if (n >= 250) { console.log(`PASS t=20 UI strip amber text (px ${n})`); pass++; }
  else { console.log(`FAIL t=20 UI strip amber text (px ${n})`); fail++; }
}

// pixel: the clock stuck at 03:33, red digits (t=150)
{
  const n = countBand(150, 400, 490, 130, 90, (r, g, b) => r > 120 && r - g > 50 && r - b > 50);
  if (n >= 40) { console.log(`PASS t=150 clock reads 03:33 red (red px ${n})`); pass++; }
  else { console.log(`FAIL t=150 clock reads 03:33 red (red px ${n})`); fail++; }
}

// pixel: emergency red strips (t=250)
{
  const n = countBand(250, 300, 455, 1300, 40, (r, g, b) => r > 60 && r - g > 18 && r - b > 18);
  if (n >= 1500) { console.log(`PASS t=250 emergency red strips (red px ${n})`); pass++; }
  else { console.log(`FAIL t=250 emergency red strips (red px ${n})`); fail++; }
}

// pixel: WELCOME BACK, FRED on the door display (t=285)
{
  const n = countBand(285, 470, 430, 280, 110, (r, g, b) => g > 110 && g - r > 30 && g - b > 30);
  if (n >= 100) { console.log(`PASS t=285 welcome display green (px ${n})`); pass++; }
  else { console.log(`FAIL t=285 welcome display green (px ${n})`); fail++; }
}

// pixel: cassette label on the rookie's desk (t=124)
{
  const n = countBand(124, 140, 675, 120, 70, (r, g, b) => r > 60 && r - b > 10 && g > 55);
  if (n >= 150) { console.log(`PASS t=124 cassette label on desk (label px ${n})`); pass++; }
  else { console.log(`FAIL t=124 cassette label on desk (label px ${n})`); fail++; }
}

// pixel: insert 1 — the manual rules page (t=35)
{
  const n = countBand(35, 300, 250, 1320, 620, (r, g, b) => r + g + b < 300);
  if (n >= 6000) { console.log(`PASS t=35 manual rules insert (text px ${n})`); pass++; }
  else { console.log(`FAIL t=35 manual rules insert (text px ${n})`); fail++; }
}

// pixel: insert 5 — the button closeup (t=347.5)
{
  const n = countBand(347.5, 700, 640, 520, 300, (r, g, b) => g > 110 && g - r > 40);
  if (n >= 2500) { console.log(`PASS t=347.5 transfer button closeup (green px ${n})`); pass++; }
  else { console.log(`FAIL t=347.5 transfer button closeup (green px ${n})`); fail++; }
}

console.log(`probe1: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
