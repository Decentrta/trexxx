'use strict';
// Renders day1..day15 to MP4: skia-canvas native frames @30fps + procedural WAV, muxed by ffmpeg.
const fs = require('fs'), path = require('path'), spawn = require('child_process').spawn;
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const audio = require('./audio');
const ffmpeg = require('ffmpeg-static');
const ttf = n => path.join(__dirname, 'node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));

const FPS = 30, DUR = 24, W = 720, H = 1280;
const only = process.argv.slice(2).map(Number);

async function renderDay(num) {
  const dir = path.join(__dirname, `day${num}`);
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'day.json'), 'utf8'));
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext('2d');
  const frames = FPS * DUR;
  const t0 = Date.now();

  const ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', path.join(dir, 'day.wav'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart',
    path.join(dir, `day${num}.mp4`),
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let fferr = '';
  ff.stderr.on('data', d => { fferr += d; });
  const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(fferr.slice(-600)))));

  let backpressure = Promise.resolve();
  for (let f = 0; f < frames; f++) {
    engine.renderFrame(ctx, f / FPS, cfg);
    const buf = canvas.toBufferSync('png');
    if (!ff.stdin.write(buf)) { await new Promise(r => ff.stdin.once('drain', r)); }
  }
  ff.stdin.end();
  await ffDone;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const sz = (fs.statSync(path.join(dir, `day${num}.mp4`)).size / 1e6).toFixed(2);
  console.log(`day${num}: ${frames} frames → day${num}.mp4 ${sz}MB (${secs}s)`);
}

(async () => {
  const nums = only.length ? only : Array.from({ length: 15 }, (_, i) => i + 1);
  fs.mkdirSync(path.join(__dirname, 'audio'), { recursive: true });
  for (const num of nums) {
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, `day${num}`, 'day.json'), 'utf8'));
    const wav = audio.toWav(audio.synth(cfg, 44100, DUR), 44100);
    fs.writeFileSync(path.join(__dirname, `day${num}`, 'day.wav'), wav);
  }
  for (const num of nums) {
    try { await renderDay(num); }
    catch (e) { console.error(`day${num} FAILED:`, e.message); }
  }
})();
