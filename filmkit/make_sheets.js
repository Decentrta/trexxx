// Timestamped contact sheets: extract frames, stamp time, tile 3x2 per sheet.
// usage (from the episode folder): node ../../make_sheets.js <mp4> <outPrefix> <t1,t2,...> [COLSxROWS] [outName]
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { createCanvas, loadImage, GlobalFonts } = (() => { for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} } throw new Error('npm i @napi-rs/canvas'); })();
for (const fp of [(() => { try { return require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'); } catch (e) { return ''; } })(), path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']) { try { if (fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CapFont'); break; } } catch (e) {} }
{ // NODE_PATH fallback: the font paths above can all miss on a fresh machine
  const fams = (GlobalFonts.families || []).map(f => typeof f === 'string' ? f : f.family);
  if (!fams.some(f => /capfont/i.test(String(f)))) for (const base of (process.env.NODE_PATH || '').split(path.delimiter)) { const fp = path.join(base, 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'); if (fp && fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CapFont'); break; } }
}
const GUARDS = require(path.join(__dirname, 'guards.js')); GUARDS.fontGuard();

const mp4 = process.argv[2];
const prefix = process.argv[3];
const times = process.argv[4].split(',').map(Number);
const { execSync: ffExec } = require('child_process');
const ffbin = process.env.FFMPEG_BIN || 'ffmpeg';
const probebin = process.env.FFPROBE_BIN || 'ffprobe';
const filmDur = Number(ffExec(`${probebin} -v error -show_entries format=duration -of csv=p=0 ${JSON.stringify(mp4)}`).toString().trim());
GUARDS.sheetGuard(times, filmDur, 6);                               // G6: a sheet run must cover the film at 6 s spacing
const TMP = path.join('out', 'sheetraw_' + prefix);
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });

const grid = (process.argv[5] || '3x2').split('x').map(Number);
const CW = 640, CH = 360, COLS = grid[0], ROWS = grid[1];
const perSheet = COLS * ROWS;
const outName = process.argv[6] || null;

(async () => {
  const imgs = [];
  for (const t of times) {
    const f = path.join(TMP, 'f_' + t + '.png');
    execSync(`${JSON.stringify(ffbin)} -y -loglevel error -ss ${t} -i ${JSON.stringify(mp4)} -frames:v 1 -vf scale=640:360 ${JSON.stringify(f)}`);   // FFMPEG_BIN honoured (was a literal `ffmpeg`)
    const img = await loadImage(path.resolve(f));
    const c = createCanvas(CW, CH + 26);
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 26, CW, CH);
    const m = Math.floor(t / 60), s = (t % 60).toFixed(1).padStart(4, '0');
    x.fillStyle = '#ffe27a'; x.font = 'bold 20px CapFont';
    x.fillText(`${m}:${s}  (t=${t}s)`, 8, 19);
    imgs.push(c);
  }
  fs.mkdirSync('out', { recursive: true });
  for (let i = 0; i < imgs.length; i += perSheet) {
    const chunk = imgs.slice(i, i + perSheet);
    const sheet = createCanvas(CW * COLS, (CH + 26) * ROWS);
    const x = sheet.getContext('2d');
    x.fillStyle = '#101418'; x.fillRect(0, 0, sheet.width, sheet.height);
    chunk.forEach((c, j) => (x.drawCanvas ? x.drawCanvas(c, (j % COLS) * CW, Math.floor(j / COLS) * (CH + 26)) : x.drawImage(c, (j % COLS) * CW, Math.floor(j / COLS) * (CH + 26))));   // drawCanvas: no snapshot leak
    const out = outName && imgs.length <= perSheet ? path.join('out', outName) : path.join('out', `sheet_${prefix}_${Math.floor(i / perSheet) + 1}.png`);
    fs.writeFileSync(out, sheet.toBuffer('image/png'));
    console.log('wrote', out);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
})();
