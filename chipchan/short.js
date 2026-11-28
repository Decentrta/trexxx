'use strict';
// CHIP-CHAN — YouTube Short (1080x1920). The first 40s of the film, reframed to
// 9:16 with a crop window that follows the action (rendered at 2x and cropped,
// so the vertical frame stays sharp), then a black outro card:
//   "Watch the full story on my channel."  + a mysterious music-box sting.
//   node short.js -> chipchan-short.mp4
const fs = require('fs'), path = require('path'), spawn = require('child_process').spawn;
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const story = require('./story');
const audio = require('./audio');
const ffmpeg = require('ffmpeg-static');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));

const TAU = Math.PI * 2;
const FPS = 30, SR = 44100;
const FILM_S = 40, OUT_S = 9, DUR = FILM_S + OUT_S;
const OW = 1080, OH = 1920;
const SS = 2;                          // supersample factor
const RW = 1920 * SS, RH = 1080 * SS;  // 3840x2160 render
const WIN_W = 608;                     // crop width in 1920-space (9:16 of 1080)

// crop-window centers (1920-space) — follows the action, snaps on cuts.
// Chat beats: the window whips onto the live-chat column so viewers read the
// comments full-screen (the hook), then whips back for the ankle-chip zoom.
const WIN = [
  [0, 960], [4.6, 960], [19.8, 1130], [20, 684],
  [21.5, 684], [23, 1616], [25.2, 1616], [26.2, 684],
  [33, 684], [34.2, 1616], [35.8, 1616], [36, 684],
  [38, 684], [40, 1000],
];
function winCenter(t) {
  for (let i = 0; i < WIN.length - 1; i++) {
    const a = WIN[i], b = WIN[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const p = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      return a[1] + (b[1] - a[1]) * e;
    }
  }
  return WIN[WIN.length - 1][1];
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// short-specific caption/chapter text: narrow enough to survive the 608px window
const S2 = Object.assign({}, story, {
  chapters: [
    { t: 0.2, txt: 'CHIP-CHAN', sub: 'a stickman thriller', d: 3.4, noHead: true },
  ],
  captions: [
    { t: 5, txt: '412 DAYS ON CAMERA.', d: 3.4 },
  ],
});

// ── mysterious outro audio: sub boom, dark drone, detuned music box, crackle ──
function outroAudio(sr, dur) {
  const N = Math.floor(sr * dur), out = new Float32Array(N);
  const notes = [[0.35, 659.25], [1.6, 523.25], [2.85, 440], [4.1, 493.88], [5.6, 659.25], [5.62, 880], [7.15, 523.25]];
  for (const [st, f] of notes) {
    const s0 = Math.floor(st * sr), n = Math.floor(2.4 * sr);
    for (let i = 0; i < n && s0 + i < N; i++) {
      const tt = i / sr;
      const env = Math.exp(-tt * 2.1) * (1 - Math.exp(-tt * 900));
      out[s0 + i] += (Math.sin(TAU * f * tt) + 0.4 * Math.sin(TAU * f * 2.001 * tt) + 0.35 * Math.sin(TAU * f * 1.0035 * tt)) * env * 0.11;
    }
  }
  const rnd = mulberry32(1717);
  let tickEnv = 0;
  for (let i = 0; i < N; i++) {
    const t = i / sr;
    const swell = Math.min(1, t / 2.5) * clamp((dur - t) / 1.5, 0, 1);
    out[i] += (Math.sin(TAU * 55 * t) * 0.16 + Math.sin(TAU * 82.5 * t + 0.7) * 0.09 + Math.sin(TAU * 55.4 * t) * 0.05) * swell;
    if (t < 2.2) out[i] += Math.sin(TAU * 42 * t) * Math.exp(-t * 2.6) * 0.3;
    if (rnd() < 0.0006) tickEnv = 1;
    out[i] += (rnd() * 2 - 1) * tickEnv * 0.05;
    tickEnv *= 0.9985;
  }
  return out;
}

function buildAudio() {
  const film = audio.synth(story, SR, FILM_S);
  const tail = outroAudio(SR, OUT_S);
  const fadeN = Math.floor(0.25 * SR);
  for (let i = 0; i < fadeN; i++) film[film.length - 1 - i] *= i / fadeN;
  const out = new Float32Array(film.length + tail.length);
  out.set(film, 0);
  out.set(tail, film.length);
  return audio.toWav(out, SR);
}

// ── outro frame: black card, flickering text, red scan line, handle ──
function outroFrame(ctx, t) {
  ctx.fillStyle = '#010203'; ctx.fillRect(0, 0, OW, OH);
  const a = clamp((t - 0.4) / 1.2, 0, 1);
  if (a > 0.01) {
    const flick = 0.86 + 0.14 * Math.sin(t * 23) * Math.sin(t * 7.3);
    ctx.save();
    ctx.globalAlpha = a * flick;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9edf2';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 16;
    ctx.font = 'bold 74px Arial';
    ctx.fillText('Watch the full story', OW / 2, OH / 2 - 40);
    ctx.fillText('on my channel.', OW / 2, OH / 2 + 60);
    ctx.shadowColor = '#e03434'; ctx.shadowBlur = 22;
    ctx.fillStyle = 'rgba(224,52,52,0.85)';
    ctx.fillRect(OW / 2 - 330, OH / 2 + 8, 660, 3);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = a * 0.75;
    ctx.fillStyle = '#7d8a96'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center';
    ctx.fillText('@TheMidnightError', OW / 2, OH / 2 + 172);
    ctx.fillStyle = 'rgba(224,52,52,0.9)';
    ctx.beginPath(); ctx.arc(OW / 2 - 224, OH / 2 + 162, 6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  if (t > 1.5 && t < 1.64) {
    const y = OH * 0.42, hh = 60;
    ctx.drawImage(ctx.canvas, 0, y, OW, hh, 18, y, OW, hh);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let y = 0; y < OH; y += 5) ctx.fillRect(0, y, OW, 1.6);
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 120; i++) ctx.fillRect(rnd() * OW, rnd() * OH, 2, 2);
}

(async () => {
  const frames = FPS * DUR;
  const wavPath = path.join(__dirname, 'short-audio.wav');
  fs.writeFileSync(wavPath, buildAudio());

  const ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', wavPath,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart',
    path.join(__dirname, 'chipchan-short.mp4'),
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let fferr = '';
  ff.stderr.on('data', d => { fferr += d; });
  const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(fferr.slice(-600)))));

  const big = new Canvas(RW, RH), bctx = big.getContext('2d');
  const out = new Canvas(OW, OH), octx = out.getContext('2d');

  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    const t = f / FPS;
    if (t < FILM_S) {
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.setTransform(SS, 0, 0, SS, 0, 0);
      engine.renderFrame(bctx, t, S2);
      const cx = clamp(winCenter(t), WIN_W / 2, 1920 - WIN_W / 2);
      const x0 = Math.round(cx * SS - (WIN_W * SS) / 2);
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.drawImage(big, x0, 0, WIN_W * SS, RH, 0, 0, OW, OH);
    } else {
      octx.setTransform(1, 0, 0, 1, 0, 0);
      outroFrame(octx, t - FILM_S);
    }
    const buf = out.toBufferSync('png');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`frame ${f}/${frames}`);
  }
  ff.stdin.end();
  await ffDone;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const sz = (fs.statSync(path.join(__dirname, 'chipchan-short.mp4')).size / 1e6).toFixed(2);
  console.log(`chipchan-short.mp4: ${frames} frames, ${DUR}s 1080x1920 -> ${sz}MB (${secs}s)`);
})();
