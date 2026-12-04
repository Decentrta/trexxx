// FILMKIT — thumbnail: pick your strongest twist frame + title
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
const TITLE = 'SECOND PASSENGER';
const TAGLINE = "The mirror shows two. Only I'm in the car.";
const T = 49.9; // the twin's head-turn smile

(async () => {
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  renderFrame(ctx, T, story);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, 1300, W, 400);
  ctx.font = 'bold 96px Arial';
  ctx.fillStyle = '#e5e0d1';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 14;
  ctx.fillText(TITLE, W / 2, 1420);
  ctx.font = '36px Arial';
  ctx.fillStyle = '#c9ced6';
  ctx.fillText(TAGLINE, W / 2, 1500);
  ctx.shadowBlur = 0;
  fs.writeFileSync(path.join(__dirname, 'thumbnail.jpg'), await cv.toBuffer('image/jpeg', { quality: 0.88 }));
  console.log('thumbnail.jpg written (t=' + T + ' + titles)');
})();
