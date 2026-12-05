// render every 2.5s + key moments; count hard errors
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const { W, H, renderFrame } = eng;
let errs = 0, n = 0;
const times = [];
for (let t = 0; t <= 58.01; t += 2.5) times.push(+t.toFixed(2));
for (const t of [4.2, 10.6, 19.3, 24.0, 24.5, 28.2, 29.2, 33.6, 39.0, 39.9, 45.6, 49.0, 49.2, 51.4, 54.6, 57.6, 57.9]) times.push(t);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
