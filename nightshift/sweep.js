// render every 2.5s + key moments; count hard errors
const { Canvas, FontLibrary } = require('skia-canvas');
const path = require('path');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const { W, H, renderFrame } = eng;
let errs = 0, n = 0;
const times = [];
for (let t = 0; t <= 330.01; t += 2.5) times.push(+t.toFixed(2));
for (const t of [3, 12, 30, 45, 60, 71, 87, 96, 110, 119, 141, 152, 159, 172, 179, 213, 220, 228, 235, 238, 243, 248, 258, 266, 276, 285, 298, 313, 320, 326, 328.9, 329.7]) times.push(t);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
