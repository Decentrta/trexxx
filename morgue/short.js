'use strict';
// THE MORGUE SHIFT (DRAWER 0) — YouTube Short (1080x1920, 35s).
// Not a straight crop of the first seconds: a time-warp cut of the film's
// hottest beats (counting -> knocking -> toe tag -> 5:58 smash -> tray ->
// betrayal -> POV inside Drawer 0), rendered at 2x supersample with a 608px
// crop window that follows the action, plus massive output-space captions so
// every beat reads on mute on a phone. Ends on the ERROR 0000 card.
//   node short.js              -> morgue-short.mp4
//   node short.js --still 3,24 -> composited preview stills to ./short-stills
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
const FILM_S = 33, OUT_S = 2, DUR = FILM_S + OUT_S;   // 35s
const OW = 1080, OH = 1920;
const SS = 2;                          // supersample factor
const RW = 1920 * SS, RH = 1080 * SS;  // 3840x2160 render
const WIN_W = 608;                     // crop width in 1920-space (9:16 of 1080)

// ── time-warp: short seconds -> film seconds (piecewise, monotonic) ──
// [shortStart, longStart, shortEnd, longEnd]
const MAP = [
  [0,    28,    6,  42  ],   // count the drawers + Drawer 0 close-up + knocks
  [6,    72,    13, 84.5],   // toe tag under the door + pickup + tag text
  [13,   205,   15.5, 207.6],// clock 5:58 + hammer smashes the fire box
  [15.5, 231.8, 20, 239.5],  // tray rolls out + Leo (RED badge) revealed
  [20,   257.6, 27, 271.5],  // rise + badge rip + shove onto the tray
  [27,   276.5, 33, 296.2],  // POV inside Drawer 0: slam, chain, 6:00, collector
];
function mapT(st) {
  if (st <= MAP[0][0]) return MAP[0][1];
  for (const [s0, l0, s1, l1] of MAP) {
    if (st >= s0 && st <= s1) return l0 + (st - s0) * (l1 - l0) / (s1 - s0);
  }
  return MAP[MAP.length - 1][3];
}

// knock events in FILM time so the engine's door/chain jitter fires on cue
// (short 2.7/4.7 -> Drawer 0 close-up; 7.8/9.2 -> tag; 29.6/30.0 -> fists in POV)
const S2 = Object.assign({}, story, {
  rules: [], chapters: [], captions: [],
  knocks: [34.3, 39.0, 75.2, 77.7, 283.8, 284.9],
});

// crop-window centers (1920-space) — follows the action, snaps on cuts
const WIN = [
  [0, 1140], [2.4, 1180], [4.6, 1300], [6, 1050], [8, 1100],
  [12.8, 940], [13, 940], [15.5, 900], [17.5, 980], [20, 1000],
  [22, 1000], [24, 980], [27, 960], [29.4, 430], [30.5, 900],
  [31.2, 900], [32.6, 960], [33, 960],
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

// ── massive output-space captions (readable on mute, safe-zone centered) ──
const CAPS = [
  { t: 0.4, d: 2.2, txt: 'COUNT THEM: 12.' },
  { t: 2.7, d: 2.6, txt: 'NEVER OPEN DRAWER 0.', red: true },
  { t: 6.6, d: 2.4, txt: 'A TAG SLIDES OUT.' },
  { t: 9.6, d: 2.8, txt: '"HELP ME." — LEO' },
  { t: 12.9, d: 1.2, txt: '5:58 AM.', red: true },
  { t: 14.1, d: 1.4, txt: 'RULE BROKEN.' },
  { t: 16.2, d: 2.6, txt: 'THE TRAY ROLLS OUT.' },
  { t: 20.6, d: 1.8, txt: '"MY SHIFT IS OVER."' },
  { t: 22.6, d: 1.8, txt: '"YOUR SHIFT NOW."' },
  { t: 24.6, d: 2.2, txt: '"HE ONLY TAKES RED."', red: true },
  { t: 27.4, d: 2.2, txt: 'LOCKED INSIDE.' },
  { t: 31.1, d: 1.3, txt: "6:00 AM. HE'S HERE.", red: true },
  { t: 32.4, d: 0.6, txt: 'KNOCK. KNOCK.', red: true },
];
function drawCaption(octx, t) {
  const c = CAPS.find(c => t >= c.t && t < c.t + c.d);
  if (!c) return;
  const a = clamp((t - c.t) / 0.14, 0, 1) * clamp((c.t + c.d - t) / 0.12, 0, 1);
  const px = 74;
  octx.save();
  octx.globalAlpha = a;
  octx.font = 'bold ' + px + 'px Arial';
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  const y = OH * 0.735;
  const w = octx.measureText(c.txt).width;
  octx.fillStyle = 'rgba(2,4,8,0.62)';
  octx.fillRect(OW / 2 - w / 2 - 26, y - px * 0.78, w + 52, px * 1.56);
  octx.shadowColor = '#000'; octx.shadowBlur = 18;
  octx.fillStyle = c.red ? '#e03434' : '#f2f4f8';
  octx.fillText(c.txt, OW / 2, y);
  octx.restore();
}

// ── audio: hand-mapped cue track for the warped cut + 2s ERROR tail ──
function filmAudioCfg() {
  return {
    duration: FILM_S,
    audio: {
      hum: 0.05, drone: 0.035, hiss: 0.012, tick: 0.02, rumble: 0,
      heartbeat: [[20, 1.9], [24, 2.2], [27, 2]],
      cues: [
        // counting + knocking inside Drawer 0
        [0.8, 'step'], [1.6, 'knock'], [2.7, 'knock'], [4.7, 'knock'],
        [5.4, 'knock'],
        // toe tag
        [7.5, 'paper'], [7.8, 'knock'], [9.2, 'knock'], [10.6, 'paper'],
        // 5:58 + hammer
        [12.9, 'mech'], [13.9, 'glassCrack'], [14.6, 'glassCrack'],
        // tray + Leo
        [16.0, 'mech'], [16.5, 'gurney'], [17.4, 'gurney'], [18.3, 'boomSoft'],
        // betrayal
        [22.4, 'whisper'], [23.9, 'badgeRip'], [24.05, 'sting'], [25.8, 'thud'],
        // POV: slam, chain, steps, fists, 6:00, collector
        [27.3, 'slam'], [27.9, 'lockClunk'], [28.2, 'lockClunk'],
        [28.5, 'step'], [28.9, 'step'], [29.3, 'step'],
        [29.6, 'knock'], [30.0, 'knock'],
        [31.2, 'doorCreak'], [31.3, 'gurney'], [32.0, 'gurney'],
        [32.6, 'gurney'], [32.7, 'boomSoft'],
      ],
    },
  };
}
function errorAudio(sr, dur) {
  const N = Math.floor(sr * dur), out = new Float32Array(N);
  const rnd = mulberry32(31337);
  for (let i = 0; i < N; i++) {
    const t = i / sr;
    // hard digital glitch: square-gated noise bursts
    const gate = (Math.sin(TAU * 13 * t) > 0.1 ? 1 : 0.12) * (Math.sin(TAU * 2.3 * t) > -0.4 ? 1 : 0.25);
    out[i] += (rnd() * 2 - 1) * gate * 0.22;
    // sub boom
    out[i] += Math.sin(TAU * 46 * t) * Math.exp(-t * 1.7) * 0.5;
    // descending error sweep
    if (t < 0.8) {
      const f = 900 - 780 * (t / 0.8);
      out[i] += Math.sin(TAU * f * t) * Math.exp(-t * 3) * 0.22;
    }
    // dead-air hiss, fading
    out[i] += (rnd() * 2 - 1) * 0.028 * clamp((dur - t) / dur, 0, 1);
  }
  return out;
}
function buildAudio() {
  const film = audio.synth(filmAudioCfg(), SR, FILM_S);
  const tail = errorAudio(SR, OUT_S);
  const fadeN = Math.floor(0.18 * SR);
  for (let i = 0; i < fadeN; i++) film[film.length - 1 - i] *= i / fadeN;
  const out = new Float32Array(film.length + tail.length);
  out.set(film, 0); out.set(tail, film.length);
  return audio.toWav(out, SR);
}

// ── ERROR 0000 outro frame: black card, jitter, glitch strips ──
function errorFrame(octx, t) {
  octx.fillStyle = '#010203'; octx.fillRect(0, 0, OW, OH);
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const jx = (rnd() * 2 - 1) * 5, jy = (rnd() * 2 - 1) * 3;
  const a = clamp(t / 0.2, 0, 1);
  octx.save();
  octx.globalAlpha = a;
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.translate(jx, jy);
  octx.shadowColor = '#e03434'; octx.shadowBlur = 26;
  octx.fillStyle = '#e03434';
  octx.font = 'bold 112px Arial';
  octx.fillText('ERROR 0000', OW / 2, OH * 0.40);
  octx.shadowColor = '#000'; octx.shadowBlur = 14;
  octx.fillStyle = '#e9edf2';
  octx.font = 'bold 56px Arial';
  octx.fillText('BADGE TRANSFERRED', OW / 2, OH * 0.40 + 108);
  octx.fillStyle = '#7d8a96';
  octx.font = 'bold 34px Arial';
  octx.fillText('RESTARTING NIGHT 1…', OW / 2, OH * 0.40 + 186);
  octx.restore();
  // handle + red dot
  octx.save();
  octx.globalAlpha = a * 0.8;
  octx.fillStyle = '#7d8a96'; octx.font = 'bold 28px Arial'; octx.textAlign = 'center';
  octx.fillText('@TheMidnightError', OW / 2, OH * 0.86);
  octx.fillStyle = 'rgba(224,52,52,0.9)';
  octx.beginPath(); octx.arc(OW / 2 - 208, OH * 0.86 - 9, 6, 0, TAU); octx.fill();
  octx.restore();
  // glitch strips
  if (t > 0.25 && rnd() < 0.55) {
    const y = rnd() * OH, hh = 10 + rnd() * 60;
    octx.drawImage(octx.canvas, 0, y, OW, hh, (rnd() * 2 - 1) * 40, y, OW, hh);
  }
  octx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let y = 0; y < OH; y += 5) octx.fillRect(0, y, OW, 1.6);
  octx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 120; i++) octx.fillRect(rnd() * OW, rnd() * OH, 2, 2);
}

(async () => {
  const args = process.argv.slice(2);
  if (args[0] === '--still') {
    fs.mkdirSync(path.join(__dirname, 'short-stills'), { recursive: true });
    const big = new Canvas(RW, RH), bctx = big.getContext('2d');
    const out = new Canvas(OW, OH), octx = out.getContext('2d');
    for (const st of args[1].split(',').map(Number)) {
      const t = st;
      bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.setTransform(SS, 0, 0, SS, 0, 0);
      engine.renderFrame(bctx, mapT(t), S2);
      const cx = clamp(winCenter(t), WIN_W / 2, 1920 - WIN_W / 2);
      const x0 = Math.round(cx * SS - (WIN_W * SS) / 2);
      octx.setTransform(1, 0, 0, 1, 0, 0);
      if (t < FILM_S) {
        octx.drawImage(big, x0, 0, WIN_W * SS, RH, 0, 0, OW, OH);
        drawCaption(octx, t);
      } else errorFrame(octx, t - FILM_S);
      const f = path.join(__dirname, 'short-stills', `s${String(st).replace('.', '_')}.png`);
      fs.writeFileSync(f, out.toBufferSync('png'));
      console.log('still', f);
    }
    return;
  }

  const frames = FPS * DUR;
  const wavPath = path.join(__dirname, 'short-audio.wav');
  fs.writeFileSync(wavPath, buildAudio());

  const ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', wavPath,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart',
    path.join(__dirname, 'morgue-short.mp4'),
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
      engine.renderFrame(bctx, mapT(t), S2);
      const cx = clamp(winCenter(t), WIN_W / 2, 1920 - WIN_W / 2);
      const x0 = Math.round(cx * SS - (WIN_W * SS) / 2);
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.drawImage(big, x0, 0, WIN_W * SS, RH, 0, 0, OW, OH);
      drawCaption(octx, t);
    } else {
      octx.setTransform(1, 0, 0, 1, 0, 0);
      errorFrame(octx, t - FILM_S);
    }
    const buf = out.toBufferSync('png');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`frame ${f}/${frames}`);
  }
  ff.stdin.end();
  await ffDone;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const sz = (fs.statSync(path.join(__dirname, 'morgue-short.mp4')).size / 1e6).toFixed(2);
  console.log(`morgue-short.mp4: ${frames} frames, ${DUR}s 1080x1920 -> ${sz}MB (${secs}s)`);
})();
