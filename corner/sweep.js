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
for (let t = 0; t <= 300.01; t += 2.5) times.push(+t.toFixed(2));
for (const t of [2.6, 4.8, 6.5, 12, 15.2, 22.7, 24.2, 31.5, 44.5, 55.5, 63, 68, 76, 93.5, 105, 114, 137.5, 140.5, 143, 151.5, 157.5, 166.8, 175, 180, 184.5, 186.2, 203, 206.5, 214.2, 216.5, 226.4, 235, 250.2, 253, 261.5, 266, 272, 278.6, 280.5, 280.9, 283, 290, 296.9, 297.5, 298, 299.5]) times.push(t);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
