'use strict';
// THE ELEVATOR: 280 KG — YouTube Short (1080x1920, 35s).
// Time-warp cut of the film's hottest beats: alone on the mat -> 280 KG locked ->
// the 20 KG weight -> they board -> they hang from the bars (300 -> 90) -> the
// tug-of-war -> the weight crosses the rim (70, UNLOCKING) -> the IR ceiling
// reveal -> the weight dragged back (90, CLOSING) -> one drops through -> IR lobby
// + the two thuds (230 KG) -> ERROR 0080 outro.
// Rendered at 2x supersample with a 608px crop window that follows the action,
// massive output-space captions, and full-width output cards so every display
// and written prop is readable on a phone.
//   node short.js              -> elevator-short.mp4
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
  [0,    4.5,  4,    12   ],  // alone on the mat — footprints press in beside him, 70 -> 210
  [4,    138.4, 8,   141.5],  // 280 KG — LOBBY LOCKED (display close-up)
  [8,    174,  10.2, 176.5],  // the 20 KG weight goes down: 90 KG — LOBBY CLOSED
  [10.2, 190.3, 12.2, 192.8], // they board: 90 -> 160 -> 230 -> 300, thuds
  [12.2, 196.8, 14.8, 201  ], // they hang from the bars: 300 -> 230 -> 160 -> 90
  [14.8, 204,  19,   219.5],  // tug-of-war, weight crosses the rim, 70 UNLOCKING, ding
  [19,   231,  24,   242.8],  // a drop lands — IR camera up: three on the bars
  [24,   244.5, 30,   251  ], // weight dragged back: 90 CLOSING, doors shut, one drops through
  [30,   252.8, 33,   263.2], // IR lobby: one is out; two thuds behind; 230 KG
];
function mapT(st) {
  if (st <= MAP[0][0]) return MAP[0][1];
  for (const [s0, l0, s1, l1] of MAP) {
    if (st >= s0 && st <= s1) return l0 + (st - s0) * (l1 - l0) / (s1 - s0);
  }
  return MAP[MAP.length - 1][3];
}

// knock events in FILM time so the engine's door/chain jitter fires on cue
const S2 = Object.assign({}, story, {
  rules: [], chapters: [], captions: [], noteCards: [],   // papers are re-drawn output-space below
  knocks: [10.55, 11.15, 11.75, 12.45, 198.6, 199.8, 249.45, 259.55, 260.35],
});

// crop-window centers (1920-space) — follows the action, snaps on cuts
const WIN = [
  [0, 1000], [3.9, 1000],             // mat + footprints, display edge in frame
  [4, 1300], [7.9, 1300],             // display close-up: 280 KG red
  [8, 1020], [10.1, 1020],            // weight placed on the mat
  [10.2, 960], [12.1, 960],           // they board around him
  [12.2, 1060], [14.7, 1060],         // they hang — display falls 300 -> 90
  [14.8, 1080], [17.2, 1100], [18.9, 1180], // tug-of-war at the rim, 70 UNLOCKING
  [19, 700], [21.9, 700], [22.4, 960], [23.9, 960], // HOLD press, then IR ceiling reveal
  [24, 1000], [26.4, 1100], [27.9, 1400], [29.9, 1440], // drag back, doors, one drops
  [30, 960], [33, 960],               // IR lobby + IR behind: 230 KG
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
  { t: 0.3, d: 1.7, txt: '70 KG. ALONE.' },
  { t: 2.2, d: 1.6, txt: 'FOOTSTEPS. NOBODY.' },
  { t: 4.2, d: 2.4, txt: '280 KG — LOBBY LOCKED.', red: true },
  { t: 8.4, d: 1.6, txt: 'THE 20 KG WEIGHT.' },
  { t: 10.3, d: 1.6, txt: 'THEY BOARD.', red: true },
  { t: 12.3, d: 2.2, txt: 'THEY HANG. 300 -> 90.' },
  { t: 15.2, d: 1.6, txt: 'IT PULLS BACK.', red: true },
  { t: 17.3, d: 1.5, txt: '70 KG — UNLOCKING.' },
  { t: 19.2, d: 1.5, txt: 'A DROP LANDS.' },
  { t: 24.2, d: 1.6, txt: 'DRAG IT BACK.', red: true },
  { t: 26.6, d: 1.5, txt: '90 KG — CLOSING.' },
  { t: 28.2, d: 1.6, txt: 'ONE SLIPS THROUGH.', red: true },
  { t: 30.2, d: 1.3, txt: 'ONE IS OUT.' },
  { t: 31.6, d: 1.4, txt: '230 KG. TWO REMAIN.', red: true },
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

// ── full-width output "paper to text" cards — the written props, phone-readable ──
const PAPERS = [
  { t: 5.1, d: 2.7, steel: true, title: 'CABIN PLAQUE', lines: ['60–80 KG ON THE MAT:', 'LOBBY DOORS OPEN.', 'ABOVE 80 OR BELOW 60:', 'LOBBY LOCKED.'] },
  { t: 21.0, d: 2.6, steel: true, title: 'IR CAMERA — CEILING', lines: ['THREE OF THEM.', 'HANGING FROM THE BARS.'], stamp: 'IR REC', stamp2: '03:59 AM' },
];
function drawPaper(octx, t) {
  const p = PAPERS.find(p => t >= p.t && t < p.t + p.d);
  if (!p) return;
  const a = clamp((t - p.t) / 0.16, 0, 1) * clamp((p.t + p.d - t) / 0.14, 0, 1);
  const w = 980, ph = 200 + p.lines.length * 76 + (p.stamp ? 118 : 0);
  const cx0 = OW / 2, cy0 = OH * 0.40;
  octx.save();
  octx.globalAlpha = a;
  octx.translate(cx0, cy0); octx.rotate(-0.012 + Math.sin(t * 0.7) * 0.004); octx.translate(-cx0, -cy0);
  const x0 = cx0 - w / 2, y0 = cy0 - ph / 2;
  if (p.steel) {
    octx.fillStyle = '#12181f'; octx.fillRect(x0, y0, w, ph);
    octx.strokeStyle = '#2c3a4c'; octx.lineWidth = 5; octx.strokeRect(x0 + 3, y0 + 3, w - 6, ph - 6);
    octx.strokeStyle = 'rgba(60,74,92,0.35)'; octx.lineWidth = 1.5;
    for (let by = y0 + 26; by < y0 + ph - 10; by += 22) { octx.beginPath(); octx.moveTo(x0 + 12, by); octx.lineTo(x0 + w - 12, by); octx.stroke(); }
  } else {
    octx.fillStyle = '#d9d2bf'; octx.fillRect(x0, y0, w, ph);
    octx.strokeStyle = 'rgba(122,110,88,0.5)'; octx.lineWidth = 3; octx.strokeRect(x0 + 4, y0 + 4, w - 8, ph - 8);
    octx.strokeStyle = 'rgba(180,80,70,0.5)'; octx.lineWidth = 2;
    octx.beginPath(); octx.moveTo(x0 + 74, y0 + 10); octx.lineTo(x0 + 74, y0 + ph - 10); octx.stroke();
    octx.strokeStyle = 'rgba(90,80,60,0.35)'; octx.lineWidth = 1.5;
    octx.beginPath(); octx.moveTo(x0 + 10, y0 + ph * 0.46); octx.lineTo(x0 + w - 10, y0 + ph * 0.46); octx.stroke();
  }
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.fillStyle = p.steel ? '#5d6b7d' : '#7c7462';
  octx.font = 'bold 27px Arial';
  octx.fillText(p.title, cx0, y0 + 44);
  octx.font = 'bold 52px Arial';
  p.lines.forEach((ln, i) => {
    octx.fillStyle = p.steel ? (i === 0 ? '#e03434' : '#aeb9c6') : '#23282f';
    octx.fillText(ln, cx0, y0 + 108 + i * 76);
  });
  if (p.stamp) {
    octx.save();
    octx.translate(cx0 + 300, y0 + ph - 74); octx.rotate(-0.14);
    octx.strokeStyle = 'rgba(196,52,44,0.85)'; octx.lineWidth = 5;
    octx.strokeRect(-150, -36, 300, 72);
    octx.fillStyle = 'rgba(196,52,44,0.9)';
    octx.font = 'bold 34px Courier New';
    octx.fillText(p.stamp, 0, -12);
    octx.font = 'bold 24px Courier New';
    octx.fillText(p.stamp2, 0, 20);
    octx.restore();
  }
  octx.restore();
}

// ── audio: hand-mapped cue track for the warped cut + 2s ERROR tail ──
function filmAudioCfg() {
  return {
    duration: FILM_S,
    audio: {
      hum: 0.05, drone: 0.035, hiss: 0.012, tick: 0.02,
      rumble: [[0, 0.25], [4, 0.55], [8, 0.2], [10.2, 0.8], [14.8, 0.55], [19, 0.25], [24, 0.5], [30, 0.75]],
      heartbeat: [[19, 1.6], [24, 2.1], [27, 2.3]],
      cues: [
        // alone on the mat — cable groan, then the footprints
        [0.6, 'cables'], [1.4, 'creak'],
        [3.3, 'thud'], [3.9, 'thud'],
        // 280 KG — the lock buzzer + plaque
        [4.35, 'buzz'], [5.2, 'paper'],
        // the weight goes down — 90 KG CLOSED
        [8.5, 'clank'], [8.9, 'beep'], [9.0, 'buzz'],
        // they board — three heavy thuds
        [10.5, 'thud'], [11.1, 'thud'], [11.7, 'thud'],
        // they hang — bars creak, reading falls
        [12.4, 'creak'], [13.2, 'creak'], [13.9, 'creak'],
        // tug-of-war — the weight scrapes, crosses the rim
        [15.0, 'scrape'], [15.9, 'scrape'], [16.8, 'scrape'],
        // 70 KG — UNLOCKING — the arrival ding
        [17.4, 'ding'], [17.8, 'beep'],
        // a drop lands — the IR camera comes up
        [19.5, 'mech'], [20.2, 'creak'],
        // the ceiling reveal
        [21.2, 'creak'], [22.2, 'whisper'],
        // drag it back — CLANG — 90 CLOSING
        [24.7, 'scrape'], [25.5, 'clank'], [26.7, 'buzz'],
        // one drops through — SLAM
        [29.3, 'thud'], [29.6, 'slam'],
        // IR lobby: it walks away; two heavy thuds behind him
        [30.3, 'cables'], [31.4, 'thud'], [31.9, 'thud'],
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
  octx.fillText('ERROR 0080', OW / 2, OH * 0.40);
  octx.shadowColor = '#000'; octx.shadowBlur = 14;
  octx.fillStyle = '#e9edf2';
  octx.font = 'bold 56px Arial';
  octx.fillText('TWO REMAIN IN THE CABIN', OW / 2, OH * 0.40 + 108);
  octx.fillStyle = '#7d8a96';
  octx.font = 'bold 34px Arial';
  octx.fillText('RETURNING TO B4\u2026', OW / 2, OH * 0.40 + 186);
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
        drawPaper(octx, t);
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
    path.join(__dirname, 'elevator-short.mp4'),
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
      drawPaper(octx, t);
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
  const sz = (fs.statSync(path.join(__dirname, 'elevator-short.mp4')).size / 1e6).toFixed(2);
  console.log(`elevator-short.mp4: ${frames} frames, ${DUR}s 1080x1920 -> ${sz}MB (${secs}s)`);
})();
