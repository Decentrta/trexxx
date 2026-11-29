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
for (let t = 0; t <= 360.01; t += 2.5) times.push(+t.toFixed(2));
for (const t of [8.3, 13, 17.3, 22, 29, 34, 47, 52, 55, 60, 84, 92.3, 98.2, 103.6, 111, 121, 128, 135, 141, 153, 160, 165, 176, 183, 191, 196, 201, 205, 211, 219, 228, 239, 243, 245, 252, 256, 260.5, 263, 267, 275, 277, 279, 281, 285, 289, 295, 299, 302, 307, 313, 317, 326, 329, 333, 340, 344, 346, 350, 354, 357, 359.5]) times.push(t);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
