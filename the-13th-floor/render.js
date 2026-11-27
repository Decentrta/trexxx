'use strict';
const fs = require('fs'), path = require('path'), spawn = require('child_process').spawn;
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const audio = require('./audio');
const ffmpeg = require('ffmpeg-static');
const ttf = n => path.join(__dirname, 'node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf'].map(ttf));

const S = require('./story');
const FPS = 30, W = 1920, H = 1080;

(async () => {
  fs.writeFileSync(path.join(__dirname, 'film.wav'), audio.toWav(audio.synth(S, 44100), 44100));
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext('2d');
  const frames = FPS * S.duration;
  const t0 = Date.now();
  const ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', path.join(__dirname, 'film.wav'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
    path.join(__dirname, 'the-13th-floor.mp4'),
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let fferr = '';
  ff.stderr.on('data', d => { fferr += d; });
  const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(fferr.slice(-600)))));
  let lastLog = 0;
  for (let f = 0; f < frames; f++) {
    engine.renderFrame(ctx, f / FPS, S);
    const buf = canvas.toBufferSync('png');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f - lastLog >= 3000) { lastLog = f; console.log(`frame ${f}/${frames} (${((Date.now() - t0) / 60000).toFixed(1)}min)`); }
  }
  ff.stdin.end();
  await ffDone;
  console.log(`done: ${frames} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
})();
