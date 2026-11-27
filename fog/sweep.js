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
for (let t = 0; t <= 360.01; t += 2.5) { const cv = new Canvas(W, H); try { renderFrame(cv.getContext('2d'), t, story); n++; } catch (e) { errs++; console.log('ERR t=' + t.toFixed(1), e.message); } }
const keys = [24, 39, 53, 63, 70, 88, 92, 101, 106, 110, 118, 122, 131, 142, 156, 158, 165, 174, 180, 184, 192, 204, 212, 220, 228, 238, 242, 250, 255, 262, 274, 280, 288, 295, 300, 306, 313, 316, 317.5, 318.2, 320, 330, 337, 344, 346, 348, 350, 352, 353, 357, 358.5, 359.5];
for (const t of keys) { const cv = new Canvas(W, H); try { renderFrame(cv.getContext('2d'), t, story); n++; } catch (e) { errs++; console.log('ERR t=' + t, e.message); } }
console.log('sweep done:', n, 'frames,', errs, 'errors');
