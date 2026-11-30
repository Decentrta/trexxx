// CHALK RULES — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const SWITCH12 = { x: 1685, y: 660 };
function BOARD0() { return { x0: 2060, x1: 2560, y0: 470, y1: 690 }; }

const checks = [
  { t: 8,   who: 'jan', what: 'janitor at his cart: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 50,  who: 'jan', what: 'janitor mopping: planted foot on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 110, who: 'jan', what: 'janitor studying the map: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 153.5, who: 'jan', what: 'the lever hand reaches the light switch', hand: 'near', target: [SWITCH12.x, SWITCH12.y], tol: 55 },
  { t: 185, who: 'jan', what: 'shock at the turned desks: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 218, who: 'jan', what: 'pouring the water circle: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 260, who: 'jan', what: 'in the doorway reading: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 295, who: 'jan', what: 'he stands on the outline spot', hand: 'nearX', target: [2790], tol: 60 },
  { t: 313, who: 'jan', what: 'watching the eighth figure: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 350, who: 'jan', what: 'final picture: feet on the drawn floor', hand: 'plant', target: [0, 880], tolY: 10 },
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
  } else if (c.hand === 'near') {
    const p = w(hd.dbg.handR);
    const d = Math.hypot(p[0] - c.target[0], p[1] - c.target[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: hand (${p.map(v=>v.toFixed(0))}) target ${c.target} d ${d.toFixed(1)}`); fail++; }
  } else if (c.hand === 'nearX') {
    const d = Math.abs(st.x - c.target[0]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (dX ${d.toFixed(0)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: jan x ${st.x.toFixed(0)} outline x ${c.target[0]}`); fail++; }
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

// pixel: the stain's red glow (t=3, hook — the only red in the film)
{
  const cam = camAt(3);
  const px = Math.round((1250 - cam.cx) * cam.z + 960), py = Math.round((880 - cam.cy) * cam.z + 580);
  const n = countBand(3, px - 120, py - 120, 240, 240, (r, g, b) => r > 55 && r - g > 25 && r - b > 25);
  if (n >= 300) { console.log(`PASS t=3 stain red glow (red px ${n})`); pass++; }
  else { console.log(`FAIL t=3 stain red glow (red px ${n})`); fail++; }
}
// pixel: corridor reads dark blue-grey, never warm (t=3)
{
  const n = countBand(3, 100, 100, 500, 200, (r, g, b) => b > r && b > 14 && b < 70);
  if (n >= 2000) { console.log(`PASS t=3 corridor blue-grey (px ${n})`); pass++; }
  else { console.log(`FAIL t=3 corridor blue-grey (px ${n})`); fail++; }
}
// pixel: rule card white text (t=28, insert RULE 1)
{
  const n = countBand(28, 300, 400, 1320, 300, (r, g, b) => r > 150 && g > 150 && b > 150);
  if (n >= 1500) { console.log(`PASS t=28 rule card white text (px ${n})`); pass++; }
  else { console.log(`FAIL t=28 rule card white text (px ${n})`); fail++; }
}
// pixel: the night map paper (t=86, insert)
{
  const n = countBand(86, 500, 200, 920, 620, (r, g, b) => r > 170 && g > 165 && b > 140 && b < 220);
  if (n >= 4000) { console.log(`PASS t=86 night map paper (px ${n})`); pass++; }
  else { console.log(`FAIL t=86 night map paper (px ${n})`); fail++; }
}
// pixel: chalk dust trail from room 12 (t=70)
{
  const n = countWorldBand(70, 1150, 886, 330, 40, (r, g, b) => r > 50 && g > 50 && b > 50);
  if (n >= 40) { console.log(`PASS t=70 chalk dust trail (px ${n})`); pass++; }
  else { console.log(`FAIL t=70 chalk dust trail (px ${n})`); fail++; }
}
// pixel: the tubes are DEAD in the dark (t=172 — assert darkness)
{
  const cam = camAt(172);
  const tx = Math.round((2000 - cam.cx) * cam.z + 960), ty = Math.round((500 - cam.cy) * cam.z + 580);
  const n = countBand(172, tx - 50, ty - 30, 100, 60, (r, g, b) => r > 120 && g > 120 && b > 120);
  if (n <= 40) { console.log(`PASS t=172 tubes dead in the dark (bright px ${n})`); pass++; }
  else { console.log(`FAIL t=172 tubes dead in the dark (bright px ${n})`); fail++; }
}
// pixel: the chalk is writing STOP AND READ (t=260)
{
  const B = BOARD0();
  const n = countWorldBand(260, B.x0 - 100, B.y0 + 40, 460, 60, (r, g, b) => r > 120 && g > 120 && b > 120);
  if (n >= 150) { console.log(`PASS t=260 chalk writing (white px ${n})`); pass++; }
  else { console.log(`FAIL t=260 chalk writing (white px ${n})`); fail++; }
}
// pixel: STAYING. in red (t=324 — the twist, red only for danger)
{
  const B = BOARD0();
  const n = countWorldBand(324, B.x0, B.y0 + 140, B.x1 - B.x0, 80, (r, g, b) => r > 90 && r - g > 40 && r - b > 40);
  if (n >= 80) { console.log(`PASS t=324 STAYING. in red (red px ${n})`); pass++; }
  else { console.log(`FAIL t=324 STAYING. in red (red px ${n})`); fail++; }
}
// pixel: the chalk outline on the floor (t=296)
{
  const n = countWorldBand(296, 2690, 840, 220, 80, (r, g, b) => r > 90 && g > 90 && b > 90);
  if (n >= 30) { console.log(`PASS t=296 chalk outline (white px ${n})`); pass++; }
  else { console.log(`FAIL t=296 chalk outline (white px ${n})`); fail++; }
}
// pixel: seven chalk janitors on the wall (t=310)
{
  const n = countWorldBand(310, 2590, 700, 400, 120, (r, g, b) => r > 120 && g > 120 && b > 120);
  if (n >= 100) { console.log(`PASS t=310 seven chalk janitors (white px ${n})`); pass++; }
  else { console.log(`FAIL t=310 seven chalk janitors (white px ${n})`); fail++; }
}
// pixel: THE HAND (grey, outside the drawing) at the final picture (t=350)
{
  const n = countBand(350, 0, 0, W, H, (r, g, b) => r >= 115 && r <= 175 && Math.abs(r - g) < 14 && Math.abs(g - b) < 14);
  if (n >= 3000) { console.log(`PASS t=350 the giant hand (grey px ${n})`); pass++; }
  else { console.log(`FAIL t=350 the giant hand (grey px ${n})`); fail++; }
}
// pixel: the ERROR card (t=358.2 — the 1-second signature)
{
  const n = countBand(358.2, 400, 380, 1120, 320, (r, g, b) => r > 140 && r - g > 60 && r - b > 60);
  if (n >= 800) { console.log(`PASS t=358.2 ERROR card red (red px ${n})`); pass++; }
  else { console.log(`FAIL t=358.2 ERROR card red (red px ${n})`); fail++; }
}
// pixel: the loop — last frame before loopT is identical to the first frame
{
  renderFrame(ctx, 359.4, S);
  const b1 = ctx.getImageData(0, 0, W, H).data;
  renderFrame(ctx, 0, S);
  const b2 = ctx.getImageData(0, 0, W, H).data;
  let diff = 0;
  for (let i = 0; i < b1.length; i += 4) if (Math.abs(b1[i] - b2[i]) > 2 || Math.abs(b1[i + 1] - b2[i + 1]) > 2 || Math.abs(b1[i + 2] - b2[i + 2]) > 2) diff++;
  if (diff === 0) { console.log(`PASS t=359.4 vs t=0 loop (differing px ${diff})`); pass++; }
  else { console.log(`FAIL t=359.4 vs t=0 loop (differing px ${diff})`); fail++; }
}
// pixel: UI label top-left, light grey (t=20)
{
  const n = countBand(20, 38, 24, 268, 38, (r, g, b) => r > 80 && g > 80 && b > 80);
  if (n >= 100) { console.log(`PASS t=20 UI label grey (px ${n})`); pass++; }
  else { console.log(`FAIL t=20 UI label grey (px ${n})`); fail++; }
}

console.log(`probe1: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
