// render THE LONELIEST LIGHTHOUSE → lighthouse.mp4 (canvas frames piped to ffmpeg + WAV audio)
const { Canvas, FontLibrary, SKRS } = require('skia-canvas');
const { spawnSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const audio = require('./audio.js');
const ffmpeg = require('ffmpeg-static');
const { W, H, renderFrame } = eng;

const FPS = story.fps || 30;
const DUR = story.duration;
const FRAMES = Math.ceil(DUR * FPS);

console.log('synthesizing audio…');
const wav = audio.synth(story);
const wavPath = path.join(__dirname, 'audio.wav');
audio.writeWav(wavPath, wav);
console.log('audio.wav written:', (fs.statSync(wavPath).size / 1e6).toFixed(1), 'MB');

const ff = spawn(ffmpeg, [
  '-y',
  '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
  '-i', wavPath,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest',
  '-movflags', '+faststart',
  path.join(__dirname, 'lighthouse.mp4'),
], { stdio: ['pipe', 'inherit', 'inherit'] });

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
const raw = Buffer.alloc(W * H * 3);
const t0 = Date.now();
let written = 0;

ff.stdin.on('error', (e) => { console.error('ffmpeg stdin error', e.message); process.exit(1); });

function pump(i) {
  if (i >= FRAMES) { ff.stdin.end(); return; }
  renderFrame(ctx, i / FPS, story);
  const px = ctx.getImageData(0, 0, W, H).data;
  // RGBA → RGB
  for (let j = 0, k = 0; j < px.length; j += 4, k += 3) {
    raw[k] = px[j]; raw[k + 1] = px[j + 1]; raw[k + 2] = px[j + 2];
  }
  if (!ff.stdin.write(raw)) {
    ff.stdin.once('drain', () => pump(i + 1));
  } else {
    if (i % 600 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i}/${FRAMES} (${(i / FRAMES * 100).toFixed(0)}%) ${el.toFixed(0)}s elapsed`);
    }
    setImmediate(() => pump(i + 1));
  }
  written++;
}
pump(0);
ff.on('close', (code) => {
  const el = ((Date.now() - t0) / 1000).toFixed(0);
  if (code === 0) {
    const sz = (fs.statSync(path.join(__dirname, 'lighthouse.mp4')).size / 1e6).toFixed(1);
    console.log(`lighthouse.mp4 done: ${sz} MB, ${FRAMES} frames, ${el}s`);
  } else console.log('ffmpeg exited', code, 'after', el, 's');
});
