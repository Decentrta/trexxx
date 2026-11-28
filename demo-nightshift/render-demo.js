'use strict';
// Renders the demo episode to MP4: skia-canvas native frames @30fps + procedural WAV, muxed by ffmpeg.
// Same pipeline as the repo's render.js, pointed at the demo engine/config.
const fs = require('fs'), path = require('path'), spawn = require('child_process').spawn;
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const audio = require('../audio');
const ffmpeg = require('ffmpeg-static');
const ttf = n => path.join(__dirname, '..', 'node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));

const FPS = 30, W = engine.W, H = engine.H;
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'night.json'), 'utf8'));
const DUR = cfg.dur || 75;
const frames = FPS * DUR;

(async () => {
  const t0 = Date.now();
  const wav = audio.toWav(audio.synth(cfg, 44100, DUR), 44100);
  fs.writeFileSync(path.join(__dirname, 'night.wav'), wav);

  const ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', path.join(__dirname, 'night.wav'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart',
    path.join(__dirname, 'pilot.mp4'),
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let fferr = '';
  ff.stderr.on('data', d => { fferr += d; });
  const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(fferr.slice(-600)))));

  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext('2d');
  for (let f = 0; f < frames; f++) {
    engine.renderFrame(ctx, f / FPS, cfg);
    const buf = canvas.toBufferSync('png');
    if (!ff.stdin.write(buf)) { await new Promise(r => ff.stdin.once('drain', r)); }
    if (f % 600 === 0) console.log(`frame ${f}/${frames}`);
  }
  ff.stdin.end();
  await ffDone;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const sz = (fs.statSync(path.join(__dirname, 'pilot.mp4')).size / 1e6).toFixed(2);
  console.log(`pilot.mp4: ${frames} frames, ${DUR}s, ${sz}MB (${secs}s)`);
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
