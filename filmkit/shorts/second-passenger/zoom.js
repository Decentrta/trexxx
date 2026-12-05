// zoomed crop: node zoom.js t x y w h out.jpg
const { Canvas, FontLibrary } = require('skia-canvas');
const fs = require('fs');
const path = require('path');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const { W, H, renderFrame } = eng;
(async () => {
  const [t, x, y, w, h, out] = process.argv.slice(2).map(Number);
  const cv = new Canvas(W, H);
  renderFrame(cv.getContext('2d'), t, story);
  const cv2 = new Canvas(W, H);
  const c2 = cv2.getContext('2d');
  c2.imageSmoothingEnabled = false;
  c2.drawImage(cv, x, y, w, h, 0, 0, W, H);
  fs.writeFileSync(path.join(__dirname, 'qa', out || `z${t}.jpg`), await cv2.toBuffer('image/jpeg', { quality: 0.85 }));
  console.log('qa/' + (out || `z${t}.jpg`));
})();
