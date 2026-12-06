// Timestamped contact sheets: extract frames, stamp time, tile 3x2 per sheet.
// usage: node make_sheets.js <mp4> <outPrefix> <t1,t2,...>
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

const mp4 = process.argv[2];
const prefix = process.argv[3];
const times = process.argv[4].split(',').map(Number);
const TMP = path.join('out', 'sheetraw_' + prefix);
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });

const CW = 640, CH = 360, COLS = 3, ROWS = 2;
const perSheet = COLS * ROWS;

(async () => {
  const imgs = [];
  for (const t of times) {
    const f = path.join(TMP, 'f_' + t + '.png');
    execSync(`ffmpeg -y -loglevel error -ss ${t} -i ${mp4} -frames:v 1 -vf scale=640:360 ${f}`);
    const img = await loadImage(path.resolve(f));
    const c = createCanvas(CW, CH + 26);
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 26, CW, CH);
    const m = Math.floor(t / 60), s = (t % 60).toFixed(1).padStart(4, '0');
    x.fillStyle = '#ffe27a'; x.font = 'bold 20px sans-serif';
    x.fillText(`${m}:${s}  (t=${t}s)`, 8, 19);
    imgs.push(c);
  }
  fs.mkdirSync('out', { recursive: true });
  for (let i = 0; i < imgs.length; i += perSheet) {
    const chunk = imgs.slice(i, i + perSheet);
    const sheet = createCanvas(CW * COLS, (CH + 26) * ROWS);
    const x = sheet.getContext('2d');
    x.fillStyle = '#101418'; x.fillRect(0, 0, sheet.width, sheet.height);
    chunk.forEach((c, j) => x.drawImage(c, (j % COLS) * CW, Math.floor(j / COLS) * (CH + 26)));
    const out = path.join('out', `sheet_${prefix}_${Math.floor(i / perSheet) + 1}.png`);
    fs.writeFileSync(out, sheet.toBuffer('image/png'));
    console.log('wrote', out);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
})();
