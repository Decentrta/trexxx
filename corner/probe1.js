// THE FIFTH CORNER — geometry probes + pixel asserts
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

const checks = [
  { t: 1,    what: 'lying: head on the pillow', mode: 'near', part: 'head', target: [980, 795], tol: 20 },
  { t: 8,    what: 'sitting up: hip on the mattress', mode: 'near', part: 'hip', target: [1180, 812], tol: 12 },
  { t: 8,    what: 'sitting up: feet on the mattress (not the floor)', mode: 'feetY', target: 851, tol: 10 },
  { t: 43,   what: 'kneeling at the wardrobe: feet on the floor', mode: 'feetY', target: 880, tol: 8 },
  { t: 96,   what: 'tape measure: feet planted', mode: 'feetY', target: 880, tol: 8 },
  { t: 96,   what: 'tape measure: hand in the tape gap', mode: 'near', part: 'handR', target: [1521, 815], tol: 35 },
  { t: 105,  what: 'the shove (mirrored): hands on the wardrobe edge', mode: 'near', part: 'handR', target: [1497, 638], tol: 35 },
  { t: 113.5, what: 'marker write: hand on the text line', mode: 'near', part: 'handR', target: [1782, 762], tol: 30 },
  { t: 166.7, what: 'phone pickup: hand on the phone body', mode: 'near', part: 'handR', target: [724, 700], tol: 30 },
  { t: 168,  what: 'staring at the phone: feet planted', mode: 'feetY', target: 880, tol: 8 },
  { t: 216,  what: 'flashlight approach: feet planted', mode: 'feetY', target: 880, tol: 8 },
  { t: 235,  what: 'trapped: standing inside the recess', mode: 'inX', x0: 1530, x1: 1860 },
  { t: 262,  what: 'flaps closing: still inside the recess', mode: 'inX', x0: 1530, x1: 1860 },
];

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
let pass = 0, fail = 0;
for (const c of checks) {
  renderFrame(ctx, c.t, S);
  const hd = S._dbg.hands.man;
  if (!hd) { console.log(`FAIL t=${c.t} ${c.what}: no dbg`); fail++; continue; }
  const st = S._chars.man;
  const mx = hd.mirror ? -1 : 1;
  const w = (p) => [st.x + p[0] * mx, st.y + p[1]];
  if (c.mode === 'feetY') {
    const fL = w(hd.dbg.footL), fR = w(hd.dbg.footR);
    const dY = Math.max(Math.abs(fL[1] - c.target), Math.abs(fR[1] - c.target));
    if (dY <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (dY ${dY.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: feet y ${fL[1].toFixed(0)}/${fR[1].toFixed(0)} dY ${dY.toFixed(1)}`); fail++; }
  } else if (c.mode === 'near') {
    const p = w(hd.dbg[c.part]);
    const d = Math.hypot(p[0] - c.target[0], p[1] - c.target[1]);
    if (d <= c.tol) { console.log(`PASS t=${c.t} ${c.what} (d ${d.toFixed(1)})`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: ${c.part} (${p.map(v => v.toFixed(0))}) target ${c.target} d ${d.toFixed(1)}`); fail++; }
  } else if (c.mode === 'inX') {
    const ok = st.x >= c.x0 && st.x <= c.x1;
    if (ok) { console.log(`PASS t=${c.t} ${c.what} (x ${st.x.toFixed(0)} in [${c.x0},${c.x1}])`); pass++; }
    else { console.log(`FAIL t=${c.t} ${c.what}: x ${st.x.toFixed(0)} outside [${c.x0},${c.x1}]`); fail++; }
  }
}

function countBand(t, x0, y0, bw, bh, fn) {
  renderFrame(ctx, t, S);
  const img = ctx.getImageData(x0, y0, bw, bh).data;
  let n = 0;
  for (let i = 0; i < img.length; i += 4) if (fn(img[i], img[i + 1], img[i + 2])) n++;
  return n;
}
// screen-space band over a WORLD rect (camera read from the frame itself)
function countWorldBand(t, wx0, wy0, ww, wh, fn) {
  renderFrame(ctx, t, S);
  const cam = S._dbg.cam;
  const x0 = (wx0 - cam.cx) * cam.z + 960, y0 = (wy0 - cam.cy) * cam.z + 580;
  if (x0 + ww * cam.z < 0 || x0 > W || y0 + wh * cam.z < 0 || y0 > H) return 0;
  const bx = Math.max(0, Math.round(x0)), by = Math.max(0, Math.round(y0));
  const bw = Math.min(W - bx, Math.round(ww * cam.z)), bh = Math.min(H - by, Math.round(wh * cam.z));
  if (bw <= 0 || bh <= 0) return 0;
  return countBand(t, bx, by, bw, bh, fn);
}
const red = (r, g, b) => r > 120 && r - g > 50 && r - b > 50;
const white = (r, g, b) => r > 110 && g > 110 && b > 110;   // world whites read ~140 after the night grade

// pixel: red clock digits at the 3:33 alarm (t=3.5)
{
  const n = countWorldBand(3.5, 770, 700, 130, 60, red);
  if (n >= 60) { console.log(`PASS t=3.5 clock digits red (px ${n})`); pass++; }
  else { console.log(`FAIL t=3.5 clock digits red (px ${n})`); fail++; }
}
// pixel: big corner number '1' white on wall seam 1 (t=16)
{
  const n = countWorldBand(16, 270, 460, 130, 200, white);
  if (n >= 300) { console.log(`PASS t=16 corner number white (px ${n})`); pass++; }
  else { console.log(`FAIL t=16 corner number white (px ${n})`); fail++; }
}
// pixel: white tape L-marks on the floor (t=50)
{
  const n = countWorldBand(50, 1340, 855, 220, 30, (r, g, b) => r > 180 && g > 180 && b > 180);
  if (n >= 150) { console.log(`PASS t=50 tape marks white (px ${n})`); pass++; }
  else { console.log(`FAIL t=50 tape marks white (px ${n})`); fail++; }
}
// pixel: REC dot blinking on the tripod phone (t=56)
{
  const n = countWorldBand(56, 690, 680, 30, 24, red);
  if (n >= 3) { console.log(`PASS t=56 REC dot red (px ${n})`); pass++; }
  else { console.log(`FAIL t=56 REC dot red (px ${n})`); fail++; }
}
// pixel: '20 CM' measured on the floor (t=96)
{
  const n = countWorldBand(96, 1430, 900, 180, 70, (r, g, b) => r > 110 && g > 110 && b > 110);
  if (n >= 150) { console.log(`PASS t=96 '20 CM' floor text (px ${n})`); pass++; }
  else { console.log(`FAIL t=96 '20 CM' floor text (px ${n})`); fail++; }
}
// pixel: '4 CORNERS ONLY' marker text on the wall (t=115)
{
  const n = countWorldBand(115, 1470, 730, 400, 60, (r, g, b) => r > 110 && g > 110 && b > 110);
  if (n >= 300) { console.log(`PASS t=115 marker text white (px ${n})`); pass++; }
  else { console.log(`FAIL t=115 marker text white (px ${n})`); fail++; }
}
// pixel: '5 ?' red over the crease (t=142)
{
  const n = countWorldBand(142, 1560, 460, 260, 200, red);
  if (n >= 400) { console.log(`PASS t=142 '5 ?' red (px ${n})`); pass++; }
  else { console.log(`FAIL t=142 '5 ?' red (px ${n})`); fail++; }
}
// pixel: blackout — only the red clock ticks (t=152)
{
  const n = countBand(152, 1540, 70, 260, 100, red);
  if (n >= 100) { console.log(`PASS t=152 blackout red clock (px ${n})`); pass++; }
  else { console.log(`FAIL t=152 blackout red clock (px ${n})`); fail++; }
}
// pixel: full-frame phone recording insert is bright (t=180)
{
  const n = countBand(180, 200, 200, 1520, 700, (r, g, b) => r + g + b > 330);
  if (n >= 3000) { console.log(`PASS t=180 phone insert bright (px ${n})`); pass++; }
  else { console.log(`FAIL t=180 phone insert bright (px ${n})`); fail++; }
}
// pixel: the three copies + NIGHT labels in the beam (t=220)
{
  const n = countWorldBand(220, 1530, 560, 340, 260, (r, g, b) => r > 120 && g > 120 && b > 120);
  if (n >= 400) { console.log(`PASS t=220 copies + labels lit (px ${n})`); pass++; }
  else { console.log(`FAIL t=220 copies + labels lit (px ${n})`); fail++; }
}
// pixel: NIGHT 4 label on HIS chest (t=260)
{
  const n = countWorldBand(260, 1510, 640, 130, 80, white);
  if (n >= 80) { console.log(`PASS t=260 NIGHT 4 label (px ${n})`); pass++; }
  else { console.log(`FAIL t=260 NIGHT 4 label (px ${n})`); fail++; }
}
// pixel: POV — the gap shows the room, the edges are black (t=275)
{
  renderFrame(ctx, 275, S);
  const flap = 1; // flaps reach ~ (275-265.8)/(280.6-265.8) ≈ 0.62
  const gapW = 60 + (1 - Math.min(0.62, 1)) * 1150;
  const inGap = countBand(275, Math.round(960 - gapW / 2), 300, Math.round(gapW), 400, (r, g, b) => r + g + b > 90);
  const edge = countBand(275, 20, 300, 120, 400, (r, g, b) => r + g + b > 90);
  if (inGap >= 800 && edge <= 50) { console.log(`PASS t=275 POV gap (in ${inGap}, edge ${edge})`); pass++; }
  else { console.log(`FAIL t=275 POV gap (in ${inGap}, edge ${edge})`); fail++; }
}
// pixel: ERROR card red (t=297.5)
{
  const n = countBand(297.5, 700, 440, 520, 200, red);
  if (n >= 500) { console.log(`PASS t=297.5 ERROR card red (px ${n})`); pass++; }
  else { console.log(`FAIL t=297.5 ERROR card red (px ${n})`); fail++; }
}
// pixel: the loop — t=299.5 renders the identical first frame
{
  renderFrame(ctx, 0, S);
  const a = ctx.getImageData(0, 0, W, H).data;
  renderFrame(ctx, 299.5, S);
  const b = ctx.getImageData(0, 0, W, H).data;
  let diff = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) diff++;
  if (diff === 0) { console.log('PASS loop identity (diff 0)'); pass++; }
  else { console.log(`FAIL loop identity (${diff} px differ)`); fail++; }
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
