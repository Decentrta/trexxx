// thumbnail: ear-to-the-wall moment + title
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
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  renderFrame(ctx, 326, story);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Arial';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 830, W, 250);
  ctx.fillStyle = '#e5e0d1';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 14;
  ctx.fillText('THE LONELIEST LIGHTHOUSE', 960, 905);
  ctx.font = '34px Arial';
  ctx.fillStyle = ';';
  ctx.fillText('the light is for them, never for him', 960, 962);
  ctx.shadowBlur = 0;
  fs.writeFileSync(path.join(__dirname, 'thumbnail.jpg'), await cv.toBuffer('image/jpeg', { quality: 0.88 }));
  console.log('thumbnail.jpg written (no reflection t=326 + titles)');
})();
