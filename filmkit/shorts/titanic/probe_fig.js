// Figure-height probe: draws one figure the way its scene does and measures the pixel bbox.
const fs = require('fs');
const { createCanvas } = require('@napi-rs/canvas');
const src = fs.readFileSync('titanic.js', 'utf8').split('// ── CLI')[0];
const mod = { exports: {} };
new Function('module', 'require', 'const __dirname = ' + JSON.stringify(process.cwd()) + ';' + src + '\nmodule.exports = { renderFrame, camAt, kpos, layer, figAt, keeperPal, keeperPose, keeperFace, POSE, KEYB, DESK, OPEX, blinkAmt, W, H };')(mod, require);
const { camAt, layer, figAt, keeperPal, keeperPose, keeperFace, POSE, KEYB, DESK, blinkAmt, W, H } = mod.exports;
const anchor = {
  cabin: () => [KEYB.knob[0], KEYB.knob[1], keeperPose],
  ledger: () => [560, DESK.top - 26, keeperPose],
  asst: () => [760, DESK.top - 30, () => POSE('sit')],
};
const t = Number(process.argv[2] || 55);
const which = process.argv[3] || 'cabin';
const [ax, ay, poseFn] = (anchor[which] || anchor.cabin)();
const cam = camAt(t), L = layer(cam, 1);
console.log('t=' + t, 'anchor=', which, [ax, ay], 'cam=', JSON.stringify(cam));
const sc = createCanvas(W, H), sctx = sc.getContext('2d');
figAt(sctx, L, ax, ay, keeperPal(t), poseFn(t), keeperFace(t), t);
const data = sctx.getImageData(0, 0, W, H).data;
let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (data[(y * W + x) * 4 + 3] > 40) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
}
if (maxX < 0) { console.log('figure not visible'); process.exit(0); }
console.log('figure bbox: x', minX, '-', maxX, ' y', minY, '-', maxY, ' height', maxY - minY, 'px =', ((maxY - minY) / H * 100).toFixed(1) + '% of frame', minX <= 0 || maxX >= W - 1 || minY <= 0 || maxY >= H - 1 ? 'CROPPED' : 'uncropped');
