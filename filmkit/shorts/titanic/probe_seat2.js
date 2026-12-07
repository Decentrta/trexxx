const fs = require('fs');
const { createCanvas } = require('@napi-rs/canvas');
const src = fs.readFileSync('/workspace/github__Decentrta__trexxx/filmkit/shorts/titanic/titanic.js', 'utf8').split('// —— CLI')[0];
const mod = { exports: {} };
new Function('module', 'require', 'const __dirname = ' + JSON.stringify(process.cwd()) + ';' + src + '\nmodule.exports = { renderFrame, W, H };')(mod, require);
const { renderFrame, W, H } = mod.exports;
const t = Number(process.argv[2] || 55);
const cv = createCanvas(W, H), ctx = cv.getContext('2d');
renderFrame(ctx, t);
const data = ctx.getImageData(0, 0, W, H).data;
function px(x, y) { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; }
function isDark(r, g, b) { return r + g + b < 90; }
function lowestDark(x0, x1, y0, y1, tag) {
  let best = -1, bx = -1;
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const [r, g, b] = px(x, y); if (isDark(r, g, b) && y > best) { best = y; bx = x; } }
  console.log(tag + ': lowest dark pixel y=' + best + ' at x=' + bx + (best > 0 ? ' (world y=' + (best - 840) + ')' : ''));
}
console.log('floor line = screen y 840 (world 0). seat slab = 706-718.');
lowestDark(388, 456, 690, 870, 'seat/hip column x388-456');
lowestDark(456, 540, 690, 870, 'foot column x456-540');
lowestDark(400, 420, 700, 870, 'stool front leg x400-420');
lowestDark(440, 460, 700, 870, 'stool back leg x440-460');
// does any figure stroke overlap the seat slab band (706-718) between 388-456?
let overlap = 0;
for (let x = 388; x <= 456; x++) for (let y = 700; y <= 724; y++) { const [r, g, b] = px(x, y); if (isDark(r, g, b)) overlap++; }
console.log('dark pixels overlapping seat band (hip contact): ' + overlap);
