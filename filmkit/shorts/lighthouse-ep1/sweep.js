'use strict';
// render every ~4s + all section boundaries + mid-beats; count hard errors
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
for (let t = 0; t <= story.duration; t += 4) times.push(+t.toFixed(2));
for (const s of story.sections) {
  times.push(s.t0, +(s.t0 + 0.15).toFixed(2), +(s.t1 - 0.15).toFixed(2));
  const m = (s.t0 + s.t1) / 2;
  times.push(+m.toFixed(2), +(m + (s.t1 - s.t0) * 0.25).toFixed(2), +(m + (s.t1 - s.t0) * 0.5).toFixed(2));
}
times.push(story.duration - 0.05);
for (const t of times) {
  const cv = new Canvas(W, H);
  try { renderFrame(cv.getContext('2d'), t, story); n++; }
  catch (e) { errs++; console.log('ERR t=' + t, e.message); }
}
console.log('sweep done:', n, 'frames,', errs, 'errors');
process.exit(errs ? 1 : 0);
