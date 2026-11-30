'use strict';
// THE MORGUE SHIFT (DRAWER 0) — YouTube Short (1080x1920, 35s), v3 merged master.
// Time-warp cut of the film's hottest beats: counting -> knocking in Drawer 0 ->
// toe tag -> the gurney key heist (TING / BANG x3 / CLICK) -> the badge betrayal ->
// POV inside Drawer 0 (ceiling engraving) -> 6:00 AM slit -> ERROR outro.
// Rendered at 2x supersample with a 608px crop window that follows the action,
// massive output-space captions, and full-width output "paper to text" cards so
// every written prop is readable on a phone. Ends on ERROR 0000: BADGE SWAPPED.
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
  [0,    43,   2.199, 53   ],  // Sam counts the wall — 12 highlighted
  [2.2,  2,    4.999, 10   ],  // CUT: cold open — Drawer 0 shakes under the chain
  [5,    76,   10.999, 95  ],  // toe tag slides out, pickup, knock reply
  [11,   204,  17.999, 249.5], // lights off, gurney parked, key heist, TING, BANG x3, CLICK
  [18,   252,  24.999, 269  ], // tray out, Leo rises — the badge rip + shove
  [25,   269,  31.999, 292  ], // POV inside Drawer 0: slam, chain, penlight, engraving
  [32,   292,  33,    298.5],  // the slit: clock flips 6:00, the Collector stops outside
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
  knocks: [3.5, 5.2, 8.5, 90.6, 93.6, 232.2, 232.9, 233.6, 293.9, 295.1],
});

// crop-window centers (1920-space) — follows the action, snaps on cuts
const WIN = [
  [0, 1100], [2.199, 1450],           // count walk tracks right with Sam
  [2.2, 1400], [4.999, 1400],         // Drawer 0 close-up
  [5, 1250], [7.4, 1300], [10.999, 1250], // tag on the floor / pickup / knock reply
  [11, 680], [12.2, 1050],            // dark desk, then the gurney parks
  [13.2, 900], [14.45, 1000],         // the reach, TING + the turn
  [15.4, 1330], [16.9, 1000],         // Leo pounds / the Collector steps out
  [17.5, 1150], [17.999, 1350],       // sprint + CLICK
  [18, 1350], [23, 1300], [24.999, 1250], // tray, Leo, the rip, the shove
  [25.2, 840], [33, 840],             // POV: clock slit left, penlight + engraving center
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
  { t: 0.3, d: 1.8, txt: 'COUNT THEM: 12.' },
  { t: 2.4, d: 2.5, txt: 'NEVER OPEN DRAWER 0.', red: true },
  { t: 5.4, d: 1.8, txt: 'A TAG SLIDES OUT.' },
  { t: 11.6, d: 2.1, txt: '5:55 AM. HE STAYS.', red: true },
  { t: 13.9, d: 1.5, txt: 'STEAL THE KEY.' },
  { t: 15.0, d: 0.8, txt: 'TING.', red: true },
  { t: 15.9, d: 1.3, txt: 'BANG! BANG! BANG.' },
  { t: 17.4, d: 1.5, txt: '5:58 — RULE 2 BROKEN.', red: true },
  { t: 19.0, d: 1.2, txt: 'HELP HIM UP\u2026' },
  { t: 20.5, d: 1.4, txt: 'THE RIP.', red: true },
  { t: 25.8, d: 1.9, txt: 'LOCKED INSIDE.' },
  { t: 31.0, d: 1.2, txt: '"TRICK THE NEXT GUARD."' },
  { t: 32.3, d: 0.7, txt: '6:00 AM.', red: true },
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
  { t: 7.4, d: 3.1, title: 'TOE TAG — UNFOLDED', lines: ['I AM LEO (THE LAST GUARD).', 'I AM ALIVE INSIDE DRAWER 0.'], stamp: 'LEO', stamp2: 'SPECIMEN #00' },
  { t: 22.3, d: 2.4, title: 'LEO — 5:59 AM', lines: ['"HE ONLY TAKES WHOEVER', 'WEARS THE RED BADGE."', '"IT WAS YOU OR ME."'], stamp: 'BADGE SWAP', stamp2: '5:59 AM' },
  { t: 28.6, d: 2.2, steel: true, title: 'SCRATCHED INTO THE CEILING', lines: ['RULE 5: THE ONLY WAY OUT', 'OF DRAWER 0 IS TO TRICK', 'THE NEXT GUARD INTO', 'OPENING IT.'] },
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
      hum: 0.05, drone: 0.035, hiss: 0.012, tick: 0.02, rumble: 0,
      heartbeat: [[19, 1.9], [23, 2.2], [26, 2]],
      cues: [
        // counting the wall (latches, steps)
        [0.4, 'step'], [1.1, 'step'], [1.9, 'mech'],
        // Drawer 0 shakes — knocks from inside
        [2.71, 'knock'], [3.22, 'knock'], [4.21, 'knock'], [4.8, 'knock'],
        // toe tag out + pickup
        [5.6, 'paper'], [6.9, 'paper'],
        [9.61, 'knock'], [10.56, 'knock'],
        // lights off, Collector parks the gurney, steps to Drawer 0
        [11.3, 'mech'], [12.0, 'gurney'], [12.6, 'step'], [13.0, 'gurney'], [13.5, 'step'],
        // the heist: key off the hook — TING — Leo covers — sprint — CLICK
        [14.42, 'ting'], [15.0, 'step'],
        [15.34, 'knock'], [15.45, 'knock'], [15.55, 'knock'],
        [16.0, 'step'], [16.5, 'gurney'], [17.2, 'step'],
        [17.56, 'mech'], [17.8, 'clank'],
        // the betrayal: rip, sting, shove onto the tray
        [20.14, 'badgeRip'], [20.2, 'sting'], [20.6, 'thud'],
        // POV: tray shoved home, chain, padlock, penlight, engraving
        [25.1, 'slam'], [25.5, 'lockClunk'], [25.8, 'lockClunk'],
        [26.1, 'flick'], [26.8, 'screech'], [27.6, 'screech'],
        // the slit: steps, door, gurney wheels stop right outside
        [31.8, 'step'], [32.2, 'doorCreak'], [32.5, 'gurney'], [32.9, 'boomSoft'],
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
  octx.fillText('BADGE SWAPPED', OW / 2, OH * 0.40 + 108);
  octx.fillStyle = '#7d8a96';
  octx.font = 'bold 34px Arial';
  octx.fillText('RESTARTING NIGHT 1\u2026', OW / 2, OH * 0.40 + 186);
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
  const sz = (fs.statSync(path.join(__dirname, 'morgue-short.mp4')).size / 1e6).toFixed(2);
  console.log(`morgue-short.mp4: ${frames} frames, ${DUR}s 1080x1920 -> ${sz}MB (${secs}s)`);
})();
