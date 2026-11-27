const { Canvas, FontLibrary } = require('skia-canvas');
const path = require('path');
FontLibrary.use('Arial', [
  path.join(__dirname, 'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  path.join(__dirname, 'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const { W, H, renderFrame } = eng;
let errs = 0, n = 0;
for (let t = 0; t <= 480.01; t += 2.7) { const cv = new Canvas(W, H); try { renderFrame(cv.getContext('2d'), t, story); n++; } catch (e) { errs++; console.log('ERR t=' + t.toFixed(1), e.message); } }
const keys = [24, 44, 55, 100, 110, 130, 160, 180, 220, 270, 310, 340, 375, 390, 408, 426, 447, 455, 470, 476,
  47.5, 50, 52.5, 56.5, 106.5, 112.5, 118.5, 151.5, 154, 175, 185, 263, 266, 275, 285, 291, 337, 350, 365, 380, 385, 410, 415, 425, 435, 444, 448.8, 452.5, 460, 465, 472, 474.5, 477, 479];
for (const t of keys) { const cv = new Canvas(W, H); try { renderFrame(cv.getContext('2d'), t, story); n++; } catch (e) { errs++; console.log('ERR t=' + t, e.message); } }
console.log('sweep done:', n, 'frames,', errs, 'errors');
