// NIGHT SHIFT — thumbnail: the coat at the glass + rule 3 banner
const { Canvas, FontLibrary } = require('skia-canvas');
const fs = require('fs');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;
(async () => {
  const cv = new Canvas(W, H);
  const ctx = cv.getContext('2d');
  const T = 298.5; // RULE 6 wet-ink paper insert (bright, big text)
  renderFrame(ctx, T, S);
  // lift the frame so it reads at small sizes (screen-blend style)
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.min(255, d[i] + (255 - d[i]) * (d[i] / 255) * 0.25);
    d[i + 1] = Math.min(255, d[i + 1] + (255 - d[i + 1]) * (d[i + 1] / 255) * 0.25);
    d[i + 2] = Math.min(255, d[i + 2] + (255 - d[i + 2]) * (d[i + 2] / 255) * 0.25);
  }
  ctx.putImageData(img, 0, 0);
  // banner text
  ctx.textAlign = 'center';
  ctx.font = 'bold 118px Arial';
  ctx.fillStyle = 'rgba(1,2,4,0.6)';
  ctx.fillRect(0, 60, W, 210);
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('NEVER CHECK CAM 04', 960, 150);
  ctx.fillStyle = '#ff3333';
  ctx.fillText('AFTER 3 AM', 960, 250);
  fs.writeFileSync('thumbnail.jpg', await cv.toBuffer('image/jpeg', { quality: 0.9 }));
  // probe: 64x36 downscale — bright px + red present
  const tcv = new Canvas(64, 36);
  const tc = tcv.getContext('2d');
  tc.drawImage(cv, 0, 0, 64, 36);
  const td = tc.getImageData(0, 0, 64, 36).data;
  let bright = 0, red = 0;
  for (let i = 0; i < td.length; i += 4) {
    const lum = (td[i] + td[i + 1] + td[i + 2]) / 3;
    if (lum > 150) bright++;
    if (td[i] > 140 && td[i] - td[i + 1] > 60) red++;
  }
  console.log(`thumbnail.jpg — bright(>150) ${bright}/2304, red px ${red} → ${bright > 150 && red > 3 ? 'PASS' : 'FAIL'}`);
  process.exit(bright > 150 && red > 3 ? 0 : 1);
})();
