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
// find the stool seat slab (#3a4050-ish) columns: scan for horizontal run of that color
function px(x, y) { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; }
// probe along vertical lines; report color changes (quantized)
function scan(x, y0, y1) {
  let prev = '';
  for (let y = y0; y <= y1; y++) {
    const [r, g, b, a] = px(x, y);
    const q = a < 40 ? 'transparent' : (Math.round(r / 24) + ',' + Math.round(g / 24) + ',' + Math.round(b / 24));
    if (q !== prev) { console.log('x=' + x + ' y=' + y + ' -> ' + q); prev = q; }
  }
}
console.log('== column at stool center (world OPX, cam 424) ==');
scan(466, 350, 850);
console.log('== column 30px left of stool center ==');
scan(436, 350, 850);
