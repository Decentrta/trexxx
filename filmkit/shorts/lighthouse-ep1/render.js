'use strict';
// render EPISODE 1 -> filmkit.mp4 (skia-canvas frames piped to ffmpeg + procedural WAV)
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const eng = require('./engine.js');
const story = require('./story.js');
const audio = require('./audio.js');
const ffmpeg = require('ffmpeg-static');
const { W, H, renderFrame } = eng;

const FPS = story.fps || 24;
const DUR = story.duration;
const FRAMES = Math.ceil(DUR * FPS);

console.log('synthesizing bed audio…');
const wav = audio.synth(story);
const wavPath = path.join(__dirname, 'audio.wav');
audio.writeWav(wavPath, wav);
console.log('audio.wav written:', (fs.statSync(wavPath).size / 1e6).toFixed(1), 'MB');

const ff = spawn(ffmpeg, [
  '-y',
  '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
  '-i', wavPath,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest',
  '-movflags', '+faststart',
  path.join(__dirname, 'filmkit.mp4'),
], { stdio: ['pipe', 'inherit', 'inherit'] });
ff.stdin.on('error', (e) => { console.error('ffmpeg stdin error', e.message); process.exit(1); });

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
const t0 = Date.now();
let i = 0;
function pump() {
  if (i >= FRAMES) { ff.stdin.end(); return; }
  renderFrame(ctx, i / FPS, story);
  const raw = cv.toBufferSync('raw');
  if (!ff.stdin.write(raw)) ff.stdin.once('drain', () => { i++; pump(); });
  else {
    if (i % 600 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i}/${FRAMES} (${(i / FRAMES * 100).toFixed(0)}%) ${el.toFixed(0)}s elapsed`);
    }
    i++;
    setImmediate(pump);
  }
}
pump(0);
ff.on('close', (code) => {
  const el = ((Date.now() - t0) / 1000).toFixed(0);
  if (code === 0) {
    const sz = (fs.statSync(path.join(__dirname, 'filmkit.mp4')).size / 1e6).toFixed(1);
    console.log(`filmkit.mp4 done: ${sz} MB, ${FRAMES} frames, ${el}s`);
  } else console.log('ffmpeg exited', code, 'after', el, 's');
});
