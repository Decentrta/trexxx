const { Canvas, FontLibrary } = require('skia-canvas');
const path = require('path');
const fs = require('fs');
FontLibrary.use('Arial', [
  path.join(__dirname, 'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  path.join(__dirname, 'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const { W, H, renderFrame } = require('./engine.js');
const story = require('./story.js');

const times = process.argv.slice(2).map(Number);
fs.mkdirSync('/workspace/fog/qa', { recursive: true });
for (const t of times) {
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  renderFrame(ctx, t, story);
  const lifted = new Canvas(W, H);
  const lc = lifted.getContext('2d');
  lc.drawImage(cv, 0, 0);
  lc.globalCompositeOperation = 'screen';
  lc.fillStyle = 'rgb(72, 74, 82)';
  lc.fillRect(0, 0, W, H);
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lifted, 0, 0);
  fs.writeFileSync(`/workspace/fog/qa/t${String(t).replace('.', '_')}.jpg`, cv.toBufferSync('image/jpeg', { quality: 0.9 }));
  console.log(`qa/t${t}.jpg`);
}
