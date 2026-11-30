// THE FIFTH CORNER — thumbnail: bright + a red accent, readable at 64×36
const fs = require('fs');
const { Canvas, FontLibrary, loadImage } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const S = require('./story.js');
const { W, H, renderFrame } = eng;

// candidate frames, measured before committing (dark frames fail the gate)
const CANDIDATES = [216];   // the flashlight reveal (encoded gate decides)
function measure(T) {
  const cv = new Canvas(W, H); const ctx = cv.getContext('2d');
  renderFrame(ctx, T, S);
  const small = new Canvas(64, 36); const sctx = small.getContext('2d');
  sctx.drawImage(cv, 0, 0, 64, 36);
  const d = sctx.getImageData(0, 0, 64, 36).data;
  let bright = 0, redPx = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r + g + b > 450) bright++;
    if (r > 130 && r - g > 50 && r - b > 50) redPx++;
  }
  return { T, bright, redPx };
}

async function main() {
  const measures = CANDIDATES.map(measure);
  for (const m of measures) console.log(`t=${m.T} bright=${m.bright}/2304 red=${m.redPx}`);
  // raw frames are ~97% black by design; rank candidates, the ENCODED
  // thumbnail (after the lift + banner) must pass the gate at the end
  const ok = measures.slice().sort((a, b) => (b.bright + b.redPx * 4) - (a.bright + a.redPx * 4));
  const T = ok[0].T;
  console.log('chosen t=' + T);

  // final thumbnail at 1280×720 with a lifted screen-blend pass + banner text
  const cv = new Canvas(W, H); const ctx = cv.getContext('2d');
  renderFrame(ctx, T, S);
  const out = new Canvas(1280, 720); const octx = out.getContext('2d');
  // the world is ~97% black by design — lift so the figures read on mobile
  octx.filter = 'brightness(2.05) contrast(1.04)';
  octx.drawImage(cv, 0, 0, 1280, 720);
  octx.filter = 'none';
  const vg = octx.createRadialGradient(640, 360, 320, 640, 360, 720);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.4)');
  octx.fillStyle = vg; octx.fillRect(0, 0, 1280, 720);
  // title banner — creates a question, gives away no twist
  octx.textAlign = 'center';
  octx.font = 'bold 96px Arial';
  octx.fillStyle = 'rgba(4,6,10,0.72)';
  const t1 = 'HE COUNTED 5 CORNERS';
  const w1 = octx.measureText(t1).width;
  octx.fillRect(640 - w1 / 2 - 26, 44, w1 + 52, 118);
  octx.fillStyle = '#eef1f6';
  octx.fillText(t1, 640, 132);
  octx.font = 'bold 56px Arial';
  octx.fillStyle = '#ff2222';
  octx.shadowColor = 'rgba(255,34,34,0.8)'; octx.shadowBlur = 18;
  octx.fillText('AT 3:33 THE WALL OPENED', 640, 196);
  octx.shadowBlur = 0;
  fs.writeFileSync('thumbnail.jpg', await out.toBuffer('image/jpeg', { quality: 0.9 }));
  // gate: re-measure the ENCODED thumbnail
  const small = new Canvas(64, 36); const sctx = small.getContext('2d');
  const img = await loadImage('thumbnail.jpg');
  sctx.drawImage(img, 0, 0, 64, 36);
  const d = sctx.getImageData(0, 0, 64, 36).data;
  let bright = 0, redPx = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] + d[i + 1] + d[i + 2] > 450) bright++;
    if (d[i] > 130 && d[i] - d[i + 1] > 50 && d[i] - d[i + 2] > 50) redPx++;
  }
  console.log(`thumbnail gate: bright ${bright}/2304, red ${redPx} → ${bright > 150 && redPx > 3 ? 'PASS' : 'FAIL'}`);
  if (!(bright > 150 && redPx > 3)) process.exit(1);
}
main();
