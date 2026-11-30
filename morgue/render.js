'use strict';
// THE MORGUE SHIFT (DRAWER 0) — render pipeline. skia-canvas frames @30fps + procedural WAV -> MP4.
//   node render.js                -> full film + player.html
//   node render.js --still 8,35   -> review stills to ./stills
//   node render.js --player       -> player.html only
const fs = require('fs'), path = require('path'), spawn = require('child_process').spawn;
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const story = require('./story');
const audio = require('./audio');
const ffmpeg = require('ffmpeg-static');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));

const FPS = 30, W = 1920, H = 1080;
const S = story;
const args = process.argv.slice(2);

async function stills(list) {
  fs.mkdirSync(path.join(__dirname, 'stills'), { recursive: true });
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext('2d');
  for (const t of list) {
    engine.renderFrame(ctx, t, S);
    const f = path.join(__dirname, 'stills', `${String(t).replace('.', '_')}.png`);
    fs.writeFileSync(f, canvas.toBufferSync('png'));
    console.log('still', f);
  }
}

function playerHtml() {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>THE MORGUE SHIFT (DRAWER 0) \u2014 a stickman thriller</title>
<style>body{margin:0;background:#050608;color:#cfd4de;font-family:Arial;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh}
canvas{max-width:96vw;max-height:88vh;background:#000}
button{margin-top:14px;background:#131920;color:#cfd4de;border:1px solid #39424e;padding:10px 26px;font-size:16px;letter-spacing:2px;cursor:pointer}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas><button id="b">\u25b6 PLAY WITH SOUND</button>
<script>${read('story.js')}\n${read('audio.js')}\n${read('engine.js')}</script></body></html>`;
  fs.writeFileSync(path.join(__dirname, 'player.html'), html);
  console.log('player.html written');
}

(async () => {
  if (args[0] === '--player') { playerHtml(); return; }
  if (args[0] === '--still') { await stills(args[1].split(',').map(Number)); return; }

  const DUR = S.duration, frames = FPS * DUR;
  const wav = audio.toWav(audio.synth(S, 44100, DUR), 44100);
  const wavPath = path.join(__dirname, 'audio.wav');
  fs.writeFileSync(wavPath, wav);

  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext('2d');
  const t0 = Date.now();
  const ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', wavPath,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart',
    path.join(__dirname, 'morgue.mp4'),
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let fferr = '';
  ff.stderr.on('data', d => { fferr += d; });
  const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(fferr.slice(-600)))));

  for (let f = 0; f < frames; f++) {
    engine.renderFrame(ctx, f / FPS, S);
    const buf = canvas.toBufferSync('png');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`frame ${f}/${frames}`);
  }
  ff.stdin.end();
  await ffDone;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const sz = (fs.statSync(path.join(__dirname, 'morgue.mp4')).size / 1e6).toFixed(2);
  console.log(`morgue.mp4: ${frames} frames, ${DUR}s -> ${sz}MB (${secs}s)`);
  playerHtml();
})();
