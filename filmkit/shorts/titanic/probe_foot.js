const fs = require('fs');
const { createCanvas } = require('@napi-rs/canvas');
const src = fs.readFileSync('/workspace/github__Decentrta__trexxx/filmkit/shorts/titanic/titanic.js', 'utf8').split('// —— CLI')[0];
const mod = { exports: {} };
new Function('module', 'require', 'const __dirname = ' + JSON.stringify(process.cwd()) + ';' + src + '\nmodule.exports = { camAt, layer, figKey, fig, keeperPal, keeperPose, keeperFace, OPX, ASX, KEYB, PAL_ASST, POSE, blinkAmt, W, H };')(mod, require);
const m = mod.exports;
const t = Number(process.argv[2] || 55);
const cam = m.camAt(t), L = m.layer(cam, 1);
const cv = createCanvas(m.W, m.H), ctx = cv.getContext('2d');
m.figKey(ctx, L, m.OPX, 0, m.keeperPal(t), m.keeperPose(t), m.keeperFace(t), t, null, m.KEYB.knob);
const d2 = m.figKey(ctx, L, m.ASX, 0, m.PAL_ASST, m.POSE('sit'), { psi: 0, pitch: 0.16, gx: 0.55, gy: 0, blink: m.blinkAmt(t), fear: 0, smile: 0 }, t, null, [740, -165]);
const data = cv.getContext('2d').getImageData(0, 0, m.W, m.H).data;
function bbox(x0, x1) {
  let maxY = -1, minY = 1e9;
  for (let x = x0; x <= x1; x++) for (let y = 0; y < m.H; y++) { const i = (y * m.W + x) * 4; if (data[i + 3] > 40) { if (y > maxY) maxY = y; if (y < minY) minY = y; } }
  return [minY, maxY];
}
const c1 = bbox(0, 900), c2 = bbox(1000, 1800);
console.log('t=' + t + ' floor screen y = ' + m.layer(cam, 1).sy(0).toFixed(0));
console.log('chief bbox y ' + c1[0] + '-' + c1[1] + '  lowest world y = ' + (c1[1] - 840).toFixed(0));
console.log('asst  bbox y ' + c2[0] + '-' + c2[1] + '  lowest world y = ' + (c2[1] - 840).toFixed(0));
console.log('feet on floor if lowest is within a few px of 0 (stroke width allowance ~12)');
