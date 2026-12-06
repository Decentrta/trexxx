// Round-8 review sheet: elevation + plan sketches + 13 establishing shots, deep and flat.
const path = require('path');
const fs = require('fs');
const { createCanvas, loadImage, GlobalFonts } = require(path.join(__dirname, '..', '..', '..', 'node_modules', '@napi-rs', 'canvas'));
GlobalFonts.registerFromPath(path.join(__dirname, '..', '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf', 'DejaVuSans-Bold.ttf'), 'DejaVu');
GlobalFonts.registerFromPath(path.join(__dirname, '..', '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf', 'DejaVuSans.ttf'), 'DejaVuR');
const OUT = path.join(__dirname, 'out'), ST = path.join(__dirname, 'stills');

const SCENES = [
  ['43.7', 'exterior — dawn walk (sec1 s0)'],
  ['227.2', 'exterior — express passes (sec5 s0)'],
  ['451.6', 'exterior — the box today (sec9 s0)'],
  ['3.1', 'interior — hook, pre-dawn (sec0 s0)'],
  ['9.8', 'interior — at the levers (sec0 s1)'],
  ['26.7', 'interior — hook, register (sec0 s3)'],
  ['101.7', 'ch1 — at the register (sec2 s3)'],
  ['114.5', 'ch1 — window and bell (sec2 s5)'],
  ['131.0', 'ch2 — the safeguards (sec3 s0)'],
  ['171.5', 'ch3 — the two men (sec4 s0)'],
  ['252.5', 'ch4 — visitors at the wall (sec5 s4)'],
  ['284.3', 'ch5 — seven minutes (sec6 s0)'],
  ['471', 'today — hands on the collar (sec9 s3)'],
];

(async () => {
  const COLS = 3, TW = 620, TH = 349, LH = 34, HH = 120;
  const sketchTiles = 2, rows = Math.ceil((SCENES.length * 2 + sketchTiles) / COLS) + 1;
  const W = COLS * TW, H = rows * (TH + LH) + HH;
  const cv = createCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#14161d'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#f4ecd8'; c.font = 'bold 44px DejaVu'; c.textAlign = 'left';
  c.fillText('QUINTINSHILL — ROUND 8 REALISM PASS · ESTABLISHING SHOTS FOR REVIEW', 20, 52);
  c.font = '30px DejaVuR'; c.fillStyle = '#b9c0d4';
  c.fillText('box elevation + plan sketches first · then every interior/exterior establishing shot, deep (2.5D) top row, flat below · no video re-render until approved', 20, 96);

  async function tile(px, py, img, label, isSketch) {
    c.fillStyle = '#000'; c.fillRect(px, py, TW, TH);
    if (img) {
      const s = Math.min(TW / img.width, (TH - (isSketch ? 0 : 0)) / img.height);
      const dw = img.width * s, dh = img.height * s;
      c.drawImage(img, px + (TW - dw) / 2, py + (TH - dh) / 2, dw, dh);
    }
    c.fillStyle = 'rgba(0,0,0,0.72)'; c.fillRect(px, py + TH, TW, LH);
    c.fillStyle = '#f4ecd8'; c.font = 'bold 26px DejaVu';
    c.fillText(label, px + 12, py + TH + 25);
    c.strokeStyle = '#3a3f52'; c.lineWidth = 2; c.strokeRect(px, py, TW, TH + LH);
  }

  let i = 0;
  const put = async (file, label) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    const px = col * TW, py = HH + row * (TH + LH);
    const img = fs.existsSync(file) ? await loadImage(file) : null;
    await tile(px, py, img, label, true);
    i++;
  };

  await put(ST + '/box_elevation.png', 'SKETCH — box elevation (front, facing track)');
  await put(ST + '/box_plan.png', 'SKETCH — box plan (from above)');

  for (const [t, name] of SCENES) {
    const tf = t.replace('.', '_');
    await put(`${OUT}/signalman_deep_${tf}.png`, `DEEP t=${t}s — ${name}`);
    await put(`${OUT}/signalman_flat_${tf}.png`, `FLAT t=${t}s — ${name}`);
  }

  fs.writeFileSync(ST + '/sheet_realism_review.png', cv.toBuffer('image/png'));
  console.log('sheet written', W, 'x', H, 'tiles:', i);
})();
