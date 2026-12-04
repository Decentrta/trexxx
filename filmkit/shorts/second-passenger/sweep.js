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
for (let t = 0; t <= (story.duration + 0.01); t += 2.5) times.push(+t.toFixed(2));
for (const t of [0.4, 3.3, 3.5, 4.4, 5.0, 6.9, 10.0, 14.9, 15.0, 15.2, 16.5, 18.4, 21.5, 21.7, 23.9, 24.0, 24.3, 26.3, 26.5, 30.0, 32.9, 33.1, 33.4, 35.0, 35.3, 36.6, 39.2, 39.4, 40.4, 41.2, 41.5, 41.7, 42.5, 43.0, 44.4, 45.0, 46.6, 47.0, 47.8, 48.2, 49.4, 50.3, 50.7, 51.7, 52.0, 53.6, 53.8, 54.3, 54.5, 54.9]) times.push(t);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
