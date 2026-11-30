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
const TITLE = 'CHALK RULES';
const TAGLINE = '"thank you for staying."';
const SUB = 'the rules are chalked, not printed';
const T = 350;   // the final picture: the giant hand lifts the eraser

(async () => {
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  renderFrame(ctx, T, story);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const lift = ctx.createLinearGradient(0, 0, 0, H);
  lift.addColorStop(0, 'rgba(120,130,150,1)');
  lift.addColorStop(0.6, 'rgba(86,94,112,0.85)');
  lift.addColorStop(1, 'rgba(30,33,42,0.3)');
  ctx.fillStyle = lift;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(165,170,182,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = 'bold 110px Arial';
  ctx.fillStyle = '#0e1014';
  ctx.fillText(TITLE, 964, 906);
  ctx.fillStyle = '#e8ecf4';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 14;
  ctx.fillText(TITLE, 960, 902);
  ctx.font = 'bold 40px Arial';
  ctx.fillStyle = '#d93434';
  ctx.fillText(TAGLINE, 960, 962);
  ctx.font = '24px Arial';
  ctx.fillStyle = '#c9ced6';
  ctx.fillText(SUB, 960, 1006);
  ctx.shadowBlur = 0;

  fs.writeFileSync(path.join(__dirname, 'thumbnail.jpg'), await cv.toBuffer('image/jpeg', { quality: 0.88 }));

  const small = new Canvas(64, 36);
  const sctx = small.getContext('2d');
  sctx.drawImage(cv, 0, 0, 64, 36);
  const img = sctx.getImageData(0, 0, 64, 36).data;
  let bright = 0, red = 0;
  for (let i = 0; i < img.length; i += 4) {
    if (img[i] > 150 && img[i + 1] > 150 && img[i + 2] > 140) bright++;
    if (img[i] > 120 && img[i] - img[i + 1] > 50) red++;
  }
  const ok = bright > 150 && red > 0;
  console.log(`thumb probe: bright ${bright}/2304 (want >150), red ${red} — ${ok ? 'PASS' : 'FAIL'}`);
  console.log('thumbnail.jpg written (t=' + T + ' + titles)');
})();
