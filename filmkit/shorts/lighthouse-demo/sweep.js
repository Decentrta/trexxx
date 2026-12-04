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
for (let t = 0; t <= 120.01; t += 2.5) times.push(+t.toFixed(2));
for (const t of [0.5, 4.9, 8.5, 12.6, 16.5, 19.9, 20.2, 24.5, 28.8, 32, 36.8, 40.5, 43, 46.5, 50.4, 54.9, 55.5, 58, 62.5, 66, 70.5, 74, 78, 82, 84.9, 85.8, 88, 93, 100.5, 104.9, 106, 110, 113.2, 116.5, 119.5]) times.push(t);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
