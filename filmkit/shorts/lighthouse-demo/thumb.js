// FILMKIT — thumbnail: pick your strongest frame + title (vertical layout)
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
const TAGLINE = 'Roman. 57 metres. Still lit.';
const T = 52.8; // beam shot at night

(async () => {
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  renderFrame(ctx, T, story);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Arial';
  ctx.fillStyle = 'rgba(2,3,6,0.82)';
  ctx.fillRect(0, 1470, W, 300);
  ctx.fillStyle = '#e5e0d1';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  const words = TITLE.split(' ');
  ctx.fillText(words.slice(0, 2).join(' '), W / 2, 1556);
  ctx.fillText(words[2], W / 2, 1644);
  ctx.font = '34px Arial';
  ctx.fillStyle = '#c1452f';
  ctx.fillText(TAGLINE, W / 2, 1706);
  ctx.shadowBlur = 0;
  fs.writeFileSync(path.join(__dirname, 'thumbnail.jpg'), await cv.toBuffer('image/jpeg', { quality: 0.88 }));
  console.log('thumbnail.jpg written (t=' + T + ' + titles)');
})();
