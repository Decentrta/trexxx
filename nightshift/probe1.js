// NIGHT SHIFT: 5 RULES — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const UNLOCK_BTN = { x: 886, y: 722 };
const CAM04_BTN = { x: 887, y: 749 };
const OFF_BTN = { x: 884, y: 766 };

const checks = [
  { t: 8,    who: 'guard', what: 'guard walking in: planted foot on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 30,   who: 'guard', what: 'guard seated at the desk: feet planted', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 110,  who: 'guard', what: 'breathing at his ear: feet planted', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 161.5, who: 'guard', what: 'the unlock reach touches UNLOCK', hand: 'near', target: [UNLOCK_BTN.x, UNLOCK_BTN.y], tol: 30 },
  { t: 173.5, who: 'guard', what: 'the OFF press touches the switch', hand: 'near', target: [OFF_BTN.x, OFF_BTN.y], tol: 30 },
  { t: 220,  who: 'guard', what: 'seated reach for CAM 04: feet planted', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 222,  who: 'guard', what: 'the CAM 04 press touches the key', hand: 'near', target: [CAM04_BTN.x, CAM04_BTN.y], tol: 30 },
  { t: 243,  who: 'guard', what: 'he picks up the note (hand at the note)', hand: 'near', target: [218, 830], tol: 80 },
  { t: 317,  who: 'guard', what: 'pounding the exit doors: hand on the doors', hand: 'near', target: [2190, 730], tol: 70 },
  { t: 40,   who: 'coatman', what: 'the coat at the glass: planted foot', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 276,  who: 'coatman', what: 'laying the coat down: feet planted', hand: 'plant', target: [0, 880], tolY: 10 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  renderFrame(ctx, c.t, S);
  const hd = S._dbg.hands[c.who];
  if (!hd) { console.log(`FAIL t=${c.t} ${c.what}: no dbg`); fail++; continue; }
  const st = S._chars[c.who];
  const mx = hd.mirror ? -1 : 1;
  const w = (p) => [st.x + p[0] * mx, st.y + p[1]];
  if (c.hand === 'plant') {
    const fL = w(hd.dbg.footL), fR = w(hd.dbg.footR);
    const dY = Math.min(Math.abs(fL[1] - c.target[1]), Math.abs(fR[1] - c.target[1]));
    if (dY <= c.tolY) { console.log(`PASS t=${c.t} ${c.what} (dY ${dY.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: feet y ${fL[1].toFixed(0)}/${fR[1].toFixed(0)} dY ${dY.toFixed(1)}`); fail++; }
  } else if (c.hand === 'near') {
    const side = c.side === 'L' ? hd.dbg.handL : hd.dbg.handR;
    const p = w(side);
    const d = Math.hypot(p[0] - c.target[0], p[1] - c.target[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: hand (${p.map(v => v.toFixed(0))}) target ${c.target} d ${d.toFixed(1)}`); fail++; }
  }
}

function countBand(t, x0, y0, bw, bh, fn) {
  renderFrame(ctx, t, S);
  const img = ctx.getImageData(x0, y0, bw, bh).data;
  let n = 0;
  for (let i = 0; i < img.length; i += 4) if (fn(img[i], img[i + 1], img[i + 2])) n++;
  return n;
}
function camAt(t) {
  const shots = S.shots;
  let cam = { cx: shots[0][1], cy: shots[0][2], z: shots[0][3] };
  for (let i = 0; i < shots.length; i++) if (t >= shots[i][0]) cam = { cx: shots[i][1] + 8 * i, cy: shots[i][2], z: shots[i][3] * (1 + 0.012 * i) };
  return cam;
}
// screen-space band over a WORLD rect
function countWorldBand(t, wx0, wy0, ww, wh, fn) {
  const cam = camAt(t);
  const x0 = (wx0 - cam.cx) * cam.z + 960, y0 = (wy0 - cam.cy) * cam.z + 580;
  if (x0 + ww * cam.z < 0 || x0 > W) return 0;
  return countBand(t, Math.round(Math.max(0, x0)), Math.round(Math.max(0, y0)), Math.min(W - Math.max(0, x0), Math.round(ww * cam.z)), Math.min(H - Math.max(0, y0), Math.round(wh * cam.z)), fn);
}

// pixel: the memo insert — aged yellow paper (t=12)
{
  const n = countBand(12, 500, 280, 920, 500, (r, g, b) => r > 140 && g > 120 && b < 170 && r > b + 20);
  if (n >= 5000) { console.log(`PASS t=12 memo paper yellow (px ${n})`); pass++; }
  else { console.log(`FAIL t=12 memo paper yellow (px ${n})`); fail++; }
}
// pixel: booth tube glow — cold cyan (t=20)
{
  const n = countWorldBand(20, 910, 466, 140, 24, (r, g, b) => b > 70 && b > r + 12);
  if (n >= 120) { console.log(`PASS t=20 booth tube cyan (px ${n})`); pass++; }
  else { console.log(`FAIL t=20 booth tube cyan (px ${n})`); fail++; }
}
// pixel: the CCTV monitor glow — green (t=20)
{
  const n = countWorldBand(20, 966, 650, 148, 64, (r, g, b) => g > r + 5 && g > 32);
  if (n >= 400) { console.log(`PASS t=20 monitor glow green (px ${n})`); pass++; }
  else { console.log(`FAIL t=20 monitor glow green (px ${n})`); fail++; }
}
// pixel: the clipboard on the desk — aged yellow (t=80, quiet booth shot)
{
  const n = countWorldBand(80, 505, 695, 130, 60, (r, g, b) => r > 110 && r > b + 30 && g > 90);
  if (n >= 200) { console.log(`PASS t=80 clipboard yellow (px ${n})`); pass++; }
  else { console.log(`FAIL t=80 clipboard yellow (px ${n})`); fail++; }
}
// pixel: intercom LED red while the mimic talks (t=145)
{
  const n = countWorldBand(145, 794, 692, 12, 12, (r, g, b) => r > 140 && r - g > 60);
  if (n >= 8) { console.log(`PASS t=145 intercom LED red (px ${n})`); pass++; }
  else { console.log(`FAIL t=145 intercom LED red (px ${n})`); fail++; }
}
// pixel: the navy coat in the lobby (t=44, camera on the glass) — navy only for the Coat
{
  const n = countWorldBand(44, 1750, 650, 100, 160, (r, g, b) => b > r + 12 && b > 40 && b < 120 && g > r);
  if (n >= 200) { console.log(`PASS t=44 navy coat in lobby (px ${n})`); pass++; }
  else { console.log(`FAIL t=44 navy coat in lobby (px ${n})`); fail++; }
}
// pixel: the navy button left on the counter (t=73)
{
  const n = countWorldBand(73, 1516, 786, 30, 30, (r, g, b) => b > r + 10 && b > 36);
  if (n >= 10) { console.log(`PASS t=73 navy button (px ${n})`); pass++; }
  else { console.log(`FAIL t=73 navy button (px ${n})`); fail++; }
}
// pixel: the full-frame CAM 04 feed — grainy green (t=228)
{
  const n = countBand(228, 300, 300, 1300, 500, (r, g, b) => g > r && g > 40);
  if (n >= 8000) { console.log(`PASS t=228 CAM 04 feed green (px ${n})`); pass++; }
  else { console.log(`FAIL t=228 CAM 04 feed green (px ${n})`); fail++; }
}
// pixel: the note insert — black ink on paper (t=248.5)
{
  const n = countBand(248.5, 560, 320, 800, 440, (r, g, b) => r < 70 && g < 70 && b < 70);
  if (n >= 800) { console.log(`PASS t=248.5 note ink (dark px ${n})`); pass++; }
  else { console.log(`FAIL t=248.5 note ink (dark px ${n})`); fail++; }
}
// pixel: rule 6 insert — wet ink on the yellow paper (t=298.5)
{
  const n = countBand(298.5, 540, 300, 840, 500, (r, g, b) => r > 140 && g > 120 && b < 170 && r > b + 20);
  if (n >= 5000) { console.log(`PASS t=298.5 rule 6 paper (px ${n})`); pass++; }
  else { console.log(`FAIL t=298.5 rule 6 paper (px ${n})`); fail++; }
}
// pixel: UI label top-left, light grey on night 1 (t=20)
{
  const n = countBand(20, 38, 24, 292, 38, (r, g, b) => r > 80 && g > 80 && b > 80);
  if (n >= 100) { console.log(`PASS t=20 UI label grey (px ${n})`); pass++; }
  else { console.log(`FAIL t=20 UI label grey (px ${n})`); fail++; }
}
// pixel: UI label goes RED on night 5 (t=306, insert is down)
{
  const n = countBand(306, 38, 24, 292, 38, (r, g, b) => r > 140 && r - g > 60);
  if (n >= 40) { console.log(`PASS t=306 UI label red (px ${n})`); pass++; }
  else { console.log(`FAIL t=306 UI label red (px ${n})`); fail++; }
}
// pixel: the ERROR card (t=328.9 — the 1-second signature)
{
  const n = countBand(328.9, 400, 380, 1120, 320, (r, g, b) => r > 140 && r - g > 60 && r - b > 60);
  if (n >= 800) { console.log(`PASS t=328.9 ERROR card red (red px ${n})`); pass++; }
  else { console.log(`FAIL t=328.9 ERROR card red (red px ${n})`); fail++; }
}
// pixel: the loop — last frame before loopT is identical to the first frame
{
  renderFrame(ctx, 329.7, S);
  const b1 = ctx.getImageData(0, 0, W, H).data;
  renderFrame(ctx, 0, S);
  const b2 = ctx.getImageData(0, 0, W, H).data;
  let diff = 0;
  for (let i = 0; i < b1.length; i += 4) if (Math.abs(b1[i] - b2[i]) > 2 || Math.abs(b1[i + 1] - b2[i + 1]) > 2 || Math.abs(b1[i + 2] - b2[i + 2]) > 2) diff++;
  if (diff === 0) { console.log(`PASS t=329.7 vs t=0 loop (differing px ${diff})`); pass++; }
  else { console.log(`FAIL t=329.7 vs t=0 loop (differing px ${diff})`); fail++; }
}

console.log(`probe1: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
