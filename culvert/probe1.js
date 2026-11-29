// THE CULVERT MIMIC — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const checks = [
  { t: 20, who: 'hero', what: 'hero standing outside: feet on ground', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 30, who: 'bestie', what: 'bestie filming: feet on ground', hand: 'plant', target: [0, 880], tolY: 8 },
  { t: 100, who: 'hero', what: 'hero walking the ledge: feet on walkway', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 172, who: 'hero', what: 'hero examining the table: feet on floor', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 214, who: 'hero', what: 'hero running: planted foot on walkway', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 256, who: 'hero', what: 'the new keeper seated at the table: feet on floor', hand: 'plant', target: [0, 880], tolY: 12 },
  { t: 110, who: 'hero', what: 'phone pose: hand at the ear', hand: 'head', target: null, tol: 60 },
  { t: 14, who: 'hero', what: 'hands pose: holding the mask (hands together)', hand: 'handsTogether', tol: 70 },
  { t: 200, who: 'mimic', what: 'the mimic standing: feet on walkway', hand: 'plant', target: [0, 880], tolY: 10 },
  { t: 200, who: 'mimic', what: 'the mimic is behind the hero', hand: 'mimicBehind', tol: 300 },
  { t: 306, who: 'bestie', what: 'bestie waving at it: hand raised', hand: 'handRaised', tol: 90 },];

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
  } else if (c.hand === 'handsTogether') {
    const hL = w(hd.dbg.handL), hR = w(hd.dbg.handR);
    const d = Math.hypot(hL[0] - hR[0], hL[1] - hR[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: hands apart ${d.toFixed(1)} (${hL.map(v=>v.toFixed(0))} vs ${hR.map(v=>v.toFixed(0))})`); fail++; }
  } else if (c.hand === 'mimicBehind') {
    const hero = S._chars.hero;
    const ok = st.x < hero.x && (hero.x - st.x) < c.tol;
    if (ok) { console.log(`PASS t=${c.t} ${c.what} (dx ${(hero.x - st.x).toFixed(0)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: mimic x ${st.x.toFixed(0)} hero x ${hero.x.toFixed(0)}`); fail++; }
  } else if (c.hand === 'handRaised') {
    const hp = w(hd.dbg.head), p = w(hd.dbg.handL);
    const d = hp[1] - p[1];
    if (d >= -c.tol && d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (hand ${d.toFixed(0)} px from head level)`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: hand y ${p[1].toFixed(0)} head y ${hp[1].toFixed(0)}`); fail++; }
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

// pixel: dusk sky reads blue-dark (t=20)
{
  const n = countBand(20, 100, 40, 500, 150, (r, g, b) => b >= r && b > 18 && b < 90);
  if (n >= 4000) { console.log(`PASS t=20 dusk sky (blue-dark px ${n})`); pass++; }
  else { console.log(`FAIL t=20 dusk sky (blue-dark px ${n})`); fail++; }
}
// pixel: the pipe mouth is darker than the sky (t=20)
{
  const cam = camAt(20);
  const px = Math.round((640 - cam.cx) * cam.z + 960), py = Math.round((640 - cam.cy) * cam.z + 580);
  const n = countBand(20, px - 40, py - 40, 80, 80, (r, g, b) => r < 18 && g < 20 && b < 26);
  if (n >= 1500) { console.log(`PASS t=20 pipe mouth dark throat (dark px ${n})`); pass++; }
  else { console.log(`FAIL t=20 pipe mouth dark throat (dark px ${n})`); fail++; }
}
// pixel: flashlight cone lights the wall (t=100)
{
  const n = countBand(100, 1360, 700, 500, 190, (r, g, b) => r > 60 && g > 60 && b > 50 && r >= b);
  if (n >= 800) { console.log(`PASS t=100 flashlight cone (lit px ${n})`); pass++; }
  else { console.log(`FAIL t=100 flashlight cone (lit px ${n})`); fail++; }
}
// pixel: UI strip amber text (t=20)
{
  const n = countBand(20, 300, 5, 1320, 52, (r, g, b) => r > 140 && g > 90 && r > g && g > b + 20);
  if (n >= 300) { console.log(`PASS t=20 UI strip amber text (px ${n})`); pass++; }
  else { console.log(`FAIL t=20 UI strip amber text (px ${n})`); fail++; }
}
// pixel: graffiti chalk in the world (t=90, no insert then)
{
  const n = countWorldBand(90, 1440, 560, 260, 140, (r, g, b) => g > 60 && g >= r && g >= b && g < 200);
  if (n >= 60) { console.log(`PASS t=90 graffiti chalk (px ${n})`); pass++; }
  else { console.log(`FAIL t=90 graffiti chalk (px ${n})`); fail++; }
}
// pixel: handprints in the slime (t=102)
{
  const n = countWorldBand(102, 1840, 640, 170, 180, (r, g, b) => r > 26 && r - b > 5 && g > 22);
  if (n >= 300) { console.log(`PASS t=102 handprints (px ${n})`); pass++; }
  else { console.log(`FAIL t=102 handprints (px ${n})`); fail++; }
}
// pixel: the caged bulb burns (t=170)
{
  const cam = camAt(170);
  const bx = Math.round((2895 - cam.cx) * cam.z + 960), by = Math.round((545 - cam.cy) * cam.z + 580);
  const n = countBand(170, bx - 40, by - 40, 80, 80, (r, g, b) => r > 120 && g > 105 && b > 70 && r > b + 25);
  if (n >= 80) { console.log(`PASS t=170 caged bulb glow (px ${n})`); pass++; }
  else { console.log(`FAIL t=170 caged bulb glow (px ${n})`); fail++; }
}
// pixel: the phone on the table still recording — red REC dot (t=282.8, blink ON)
{
  const cam = camAt(282.8);
  const px = Math.round((2985 - cam.cx) * cam.z + 960), py = Math.round((736 - cam.cy) * cam.z + 580);
  const n = countBand(282.8, px - 30, py - 30, 60, 60, (r, g, b) => r > 120 && r - g > 50 && r - b > 50);
  if (n >= 4) { console.log(`PASS t=282 table phone REC dot (red px ${n})`); pass++; }
  else { console.log(`FAIL t=282 table phone REC dot (red px ${n})`); fail++; }
}
// pixel: the mimic's smile burns through (t=200)
{
  const cam = camAt(200);
  const hx = Math.round((2750 - cam.cx) * cam.z + 960), hy = Math.round((880 - 274 - cam.cy) * cam.z + 580);
  const n = countBand(200, hx - 60, hy - 60, 120, 120, (r, g, b) => r > 150 && g > 150 && b > 140);
  if (n >= 30) { console.log(`PASS t=200 the mimic's smile (pale px ${n})`); pass++; }
  else { console.log(`FAIL t=200 the mimic's smile (pale px ${n})`); fail++; }
}
// pixel: insert 2 — the graffiti insert (t=84)
{
  const n = countBand(84, 300, 300, 1300, 500, (r, g, b) => g > 120 && g - r > 8 && g - b > 8);
  if (n >= 4000) { console.log(`PASS t=84 graffiti insert (chalk px ${n})`); pass++; }
  else { console.log(`FAIL t=84 graffiti insert (chalk px ${n})`); fail++; }
}
// pixel: insert 4 — the comment insert red text (t=323)
{
  const n = countBand(323, 200, 300, 1500, 500, (r, g, b) => r > 140 && r - g > 60 && r - b > 60);
  if (n >= 4000) { console.log(`PASS t=323 comment insert red text (px ${n})`); pass++; }
  else { console.log(`FAIL t=323 comment insert red text (px ${n})`); fail++; }
}

console.log(`probe1: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
