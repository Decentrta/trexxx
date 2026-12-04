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
const TITLE = 'THE LIGHTHOUSE KEEPER';
const TAGLINE = 'What did a Roman lighthouse keeper actually do all day?';
const T = 58; // frame to use

(async () => {
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  renderFrame(ctx, T, story);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Arial';
  ctx.fillStyle = 'rgba(2,3,6,0.82)';
  ctx.fillRect(0, 830, W, 250);
  ctx.fillStyle = '#e5e0d1';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  ctx.fillText(TITLE, 960, 905);
  ctx.font = '34px Arial';
  ctx.fillStyle = '#c1452f';
  ctx.fillText(TAGLINE, 960, 962);
  ctx.shadowBlur = 0;
  fs.writeFileSync(path.join(__dirname, 'thumbnail.jpg'), await cv.toBuffer('image/jpeg', { quality: 0.88 }));
  console.log('thumbnail.jpg written (t=' + T + ' + titles)');
})();
