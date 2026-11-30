'use strict';
// Chip-Chan thumbnails.
//   node make-thumb.js   -> thumb-long.png (1280x720) + thumb-short.png (1080x1920)
// Design rules applied (from CTR research): one warm element in a cold dark frame
// (the red ankle LED), face/eyes readable at 120px, <=3 words of text kept off
// the subject and off the bottom-right duration badge, 9:16 version centered
// inside the ~2:3 shelf-crop safe zone (no critical content in outer 150px).
const path = require('path');
const fs = require('fs');
const { Canvas, FontLibrary } = require('skia-canvas');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf', 'DejaVuSans.ttf'].map(ttf));

const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;

const WHITE = '#e9edf2';
const RED = '#e02323';

function grain(ctx, W, H, amt, seed) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data, rg = mulberry32(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (rg() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function vignette(ctx, W, H, strength) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function scanlines(ctx, W, H, step, alpha) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  for (let y = 0; y < H; y += step) ctx.fillRect(0, y, W, 1);
}

// dirty stained mattress lying on a concrete floor, drawn in slight perspective
function mattress(ctx, x0, x1, top, floor, z, opts) {
  opts = opts || {};
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, floor + 10 * z, (x1 - x0) * 0.58, 16 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6a7280';
  ctx.fillRect(x0, top, x1 - x0, floor - top);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, top, x1 - x0, 8 * z);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x0, floor - 10 * z, x1 - x0, 10 * z);
  ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 2.4 * z;
  for (let i = 1; i < 5; i++) {
    const qx = x0 + (x1 - x0) * i / 5;
    ctx.beginPath(); ctx.moveTo(qx, top + 6 * z); ctx.lineTo(qx + 7 * z, floor); ctx.stroke();
  }
  const sg = mulberry32(31);
  for (let i = 0; i < 11; i++) {
    const sx = x0 + 22 * z + sg() * (x1 - x0 - 44 * z), sy = top + 12 * z + sg() * (floor - top - 26 * z);
    const rw = (12 + sg() * 34) * z, rh = (6 + sg() * 15) * z;
    ctx.fillStyle = i % 3 ? 'rgba(110,86,50,0.45)' : 'rgba(64,52,34,0.55)';
    ctx.beginPath(); ctx.ellipse(sx, sy, rw, rh, sg() * 1.2, 0, TAU); ctx.fill();
  }
  // flat pillow + crumpled blanket — positionable so they hug the figure
  const pw = opts.pw || 120 * z;
  const px0 = opts.px != null ? opts.px : x0 + 8 * z;
  const b0 = opts.bx0 != null ? opts.bx0 : x1 - 110 * z;
  const bt = opts.bt != null ? opts.bt : top - 24 * z;
  ctx.fillStyle = '#6d7580';
  ctx.fillRect(px0, top - 16 * z, pw, 18 * z);
  ctx.fillStyle = opts.bcol || '#4a5468';
  ctx.beginPath();
  ctx.moveTo(b0, top - 6 * z);
  ctx.lineTo(x1 - 4 * z, bt);
  ctx.lineTo(x1 - 4 * z, top + 26 * z);
  ctx.lineTo(b0 + 20 * z, top + 18 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(15,19,27,0.85)'; ctx.lineWidth = 3.2 * z;
  ctx.beginPath();
  ctx.moveTo(b0 + 12 * z, top + 2 * z); ctx.lineTo(b0 + 70 * z, bt + 14 * z);
  ctx.moveTo(b0 + 30 * z, top + 14 * z); ctx.lineTo(b0 + 90 * z, top + 4 * z);
  ctx.moveTo(b0 + 50 * z, bt + 4 * z); ctx.lineTo(b0 + 20 * z, top + 24 * z);
  ctx.stroke();
}

// female stick figure lying on her back: long hair spilled left, A-line dress, white body
function girlLying(ctx, hx, hy, s, eyeOpen) {
  const headR = 22 * s;
  // legs
  ctx.strokeStyle = WHITE; ctx.lineWidth = 10 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx + 130 * s, hy + 6 * s); ctx.lineTo(hx + 215 * s, hy - 2 * s);
  ctx.lineTo(hx + 292 * s, hy + 8 * s); ctx.stroke();
  // dress (A-line over hips) — starts at the shoulders so no thin neck span shows
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.moveTo(hx + 22 * s, hy - 13 * s);
  ctx.lineTo(hx + 150 * s, hy - 14 * s);
  ctx.lineTo(hx + 128 * s, hy + 20 * s);
  ctx.lineTo(hx + 54 * s, hy + 20 * s);
  ctx.closePath(); ctx.fill();
  // shoulder blend under the dress top edge
  ctx.strokeStyle = WHITE; ctx.lineWidth = 16 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx + 20 * s, hy - 8 * s); ctx.lineTo(hx + 40 * s, hy - 6 * s); ctx.stroke();
  // one arm — resting along the body with a slight bend, hand on the hip
  ctx.strokeStyle = WHITE; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx + 46 * s, hy - 2 * s);
  ctx.quadraticCurveTo(hx + 60 * s, hy + 16 * s, hx + 82 * s, hy + 26 * s);
  ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.arc(hx + 88 * s, hy + 28 * s, 9 * s, 0, TAU); ctx.fill();
  // head, overlapping the neck so nothing can detach
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.arc(hx, hy - 4 * s, headR, 0, TAU); ctx.fill();
  // face — tilted with the head (crown leans back-left), eyes on the rotated
  // eye-line so they sit naturally below the crown, clear of the hair
  ctx.save();
  ctx.translate(hx, hy - 4 * s);
  ctx.rotate(-0.38);
  if (eyeOpen) {
    ctx.fillStyle = '#0d1016';
    ctx.beginPath();
    ctx.arc(-8 * s, -3 * s, 2.6 * s, 0, TAU);
    ctx.arc(8 * s, -3 * s, 2.6 * s, 0, TAU);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#0d1016'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12 * s, -3 * s); ctx.lineTo(-4 * s, -3 * s);
    ctx.moveTo(4 * s, -3 * s); ctx.lineTo(12 * s, -3 * s);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(13,16,22,0.5)'; ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.moveTo(2 * s, 9 * s); ctx.lineTo(9 * s, 10 * s); ctx.stroke();
  ctx.restore();
  // long dark hair — a clearly visible sweep from the crown down the back of
  // the head, tapering at the neck/shoulder. Drawn before the head so its
  // inner edge stays hidden behind it.
  ctx.fillStyle = '#99a3b1';
  ctx.beginPath();
  ctx.moveTo(hx + 2 * s, hy - 23 * s);
  ctx.quadraticCurveTo(hx - 16 * s, hy - 31 * s, hx - 32 * s, hy - 22 * s);
  ctx.quadraticCurveTo(hx - 46 * s, hy - 11 * s, hx - 48 * s, hy + 4 * s);
  ctx.quadraticCurveTo(hx - 44 * s, hy + 20 * s, hx - 28 * s, hy + 24 * s);
  ctx.quadraticCurveTo(hx - 20 * s, hy + 25 * s, hx - 14 * s, hy + 8 * s);
  ctx.quadraticCurveTo(hx - 16 * s, hy - 8 * s, hx - 12 * s, hy - 16 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7e8896'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const off = i * 5 * s;
    ctx.beginPath();
    ctx.moveTo(hx - 4 * s, hy - 20 * s + off * 0.4);
    ctx.quadraticCurveTo(hx - 22 * s, hy - 20 * s + off * 0.6, hx - 32 * s, hy - 8 * s + off);
    ctx.quadraticCurveTo(hx - 40 * s, hy + 2 * s + off * 0.8, hx - 34 * s, hy + 14 * s + off * 0.4);
    ctx.stroke();
  }
  // head, overlapping the neck so nothing can detach
}

// ankle monitor with a heavily boosted glowing red LED — the one warm light
function ankleCuff(ctx, ax, ay, z, glowBoost) {
  ctx.strokeStyle = WHITE; ctx.lineWidth = 9 * z; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 34 * z, ay - 10 * z); ctx.lineTo(ax, ay); ctx.stroke();
  ctx.fillStyle = '#3d444e';
  ctx.fillRect(ax - 17 * z, ay - 5 * z, 34 * z, 9 * z);
  ctx.fillStyle = '#8b939e';
  ctx.fillRect(ax - 9 * z, ay - 11 * z, 18 * z, 14 * z);
  ctx.strokeStyle = 'rgba(10,12,16,0.8)'; ctx.lineWidth = 1.6 * z;
  ctx.strokeRect(ax - 9 * z, ay - 11 * z, 18 * z, 14 * z);
  const lx = ax + 4 * z, ly = ay - 4 * z, r = 5 * z;
  // layered glow: wide halo -> mid -> core
  const boost = glowBoost || 1;
  const layers = [
    [r * 11 * boost, 'rgba(224,35,35,0.26)'],
    [r * 5.5 * boost, 'rgba(230,40,38,0.44)'],
    [r * 2.8 * boost, 'rgba(255,90,64,0.68)'],
  ];
  for (const [rad, col] of layers) {
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, rad);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(224,35,35,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, TAU); ctx.fill();
  }
  // glow spills onto the mattress
  const pool = ctx.createRadialGradient(lx, ly + 26 * z, 4, lx, ly + 26 * z, 52 * z * boost);
  pool.addColorStop(0, 'rgba(224,35,35,0.26)'); pool.addColorStop(1, 'rgba(224,35,35,0)');
  ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(lx, ly + 26 * z, 52 * z * boost, 20 * z * boost, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath(); ctx.arc(lx, ly, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd9d4';
  ctx.beginPath(); ctx.arc(lx - r * 0.3, ly - r * 0.3, r * 0.45, 0, TAU); ctx.fill();
}

function bg(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#141922'); g.addColorStop(0.7, '#1a2029'); g.addColorStop(1, '#10141b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint wall scratches
  const rg = mulberry32(7);
  ctx.strokeStyle = 'rgba(120,130,145,0.14)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const gx = rg() * W, gy = rg() * H * 0.55;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + (rg() - 0.5) * 60, gy + (rg() - 0.5) * 70);
    ctx.lineTo(gx + (rg() - 0.5) * 30, gy + (rg() - 0.5) * 50);
    ctx.stroke();
  }
}

function bigTitle(ctx, txt, x, y, size, align) {
  ctx.font = `bold ${size}px Arial`;
  ctx.textAlign = align || 'left';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.lineWidth = size * 0.22;
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText(txt, x + size * 0.05, y + size * 0.06);
  ctx.fillStyle = '#f2f5f9';
  ctx.fillText(txt, x, y);
}

function liveBadge(ctx, x, y, s) {
  const dotR = 7 * s;
  const g = ctx.createRadialGradient(x, y, 0, x, y, dotR * 5);
  g.addColorStop(0, 'rgba(224,35,35,0.5)'); g.addColorStop(1, 'rgba(224,35,35,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, dotR * 5, 0, TAU); ctx.fill();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x, y, dotR, 0, TAU); ctx.fill();
  ctx.font = `bold ${17 * s}px Arial`; ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f5f9';
  ctx.fillText('LIVE', x + 14 * s, y + 6 * s);
}

// ---------- LONG (1280x720): girl on mattress left, chat wall right, "DAY 412" top-left ----------
function thumbLong(file) {
  const W = 1280, H = 720;
  const c = new Canvas(W, H), ctx = c.getContext('2d');
  bg(ctx, W, H);
  // tight framing: bed + ankle monitor fill the left two-thirds
  mattress(ctx, 20, 800, 470, 640, 2.0, { px: 30, pw: 290, bx0: 560, bt: 320 });
  girlLying(ctx, 170, 427, 2.15, false);
  ankleCuff(ctx, 170 + 250 * 2.15, 427 + 8 * 2.15, 2.15, 1.8);
  // chat wall panel on the right — big enough to read on a phone
  const px = 850, pw = 396;
  ctx.fillStyle = 'rgba(6,8,12,0.88)';
  ctx.fillRect(px, 96, pw, 540);
  ctx.strokeStyle = 'rgba(90,100,115,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(px, 96, pw, 540);
  ctx.font = 'bold 26px Arial'; ctx.textAlign = 'left';
  ctx.fillStyle = '#7d8a96'; ctx.fillText('LIVE CHAT', px + 22, 138);
  ctx.strokeStyle = 'rgba(90,100,115,0.3)';
  ctx.beginPath(); ctx.moveTo(px + 20, 154); ctx.lineTo(px + pw - 20, 154); ctx.stroke();
  const msgs = [
    ['look at her ankle', '#c4ccd8'],
    ['she never moves', '#8d99a9'],
    ['its a prop. relax', '#8d99a9'],
    ['no wellness checks. read', RED],
    ['someone HELP her', '#c4ccd8'],
  ];
  ctx.font = 'bold 27px Arial';
  msgs.forEach(([m, col], i) => {
    ctx.fillStyle = col;
    ctx.fillText(m, px + 22, 200 + i * 76, pw - 44);
  });
  // red LED light spills onto the wall behind the mattress
  const spill = ctx.createRadialGradient(707, 444, 10, 707, 444, 300);
  spill.addColorStop(0, 'rgba(224,35,35,0.10)'); spill.addColorStop(1, 'rgba(224,35,35,0)');
  ctx.fillStyle = spill; ctx.fillRect(150, 190, 740, 480);
  bigTitle(ctx, 'DAY 412', 64, 118, 86, 'left');
  liveBadge(ctx, 76, 176, 1.5);
  // the 3-word hook — the thing people read before anything else
  bigTitle(ctx, 'SHE NEVER MOVES', 36, 694, 92, 'left');
  vignette(ctx, W, H, 0.68);
  scanlines(ctx, W, H, 4, 0.05);
  grain(ctx, W, H, 15, 417);
  fs.writeFileSync(path.join(__dirname, file), c.toBufferSync('png'));
  console.log('wrote', file);
}

// ---------- SHORT (1080x1920): everything centered inside the ~2:3 shelf-crop safe zone ----------
function thumbShort(file) {
  const W = 1080, H = 1920;
  const c = new Canvas(W, H), ctx = c.getContext('2d');
  bg(ctx, W, H);
  // centered composition — safe band is roughly y 225..1695
  mattress(ctx, 40, 1040, 1030, 1250, 3.4, { px: 60, pw: 300, bx0: 660, bt: 910 });
  girlLying(ctx, 170, 972, 2.9, true);
  ankleCuff(ctx, 170 + 250 * 2.9, 972 + 8 * 2.9, 2.9, 2.0);
  const spill = ctx.createRadialGradient(895, 960, 20, 895, 960, 380);
  spill.addColorStop(0, 'rgba(224,35,35,0.13)'); spill.addColorStop(1, 'rgba(224,35,35,0)');
  ctx.fillStyle = spill; ctx.fillRect(200, 520, 700, 900);
  bigTitle(ctx, 'DAY 412', W / 2, 500, 116, 'center');
  liveBadge(ctx, W / 2 - 128, 588, 2.8);
  vignette(ctx, W, H, 0.72);
  scanlines(ctx, W, H, 5, 0.05);
  grain(ctx, W, H, 15, 417);
  fs.writeFileSync(path.join(__dirname, file), c.toBufferSync('png'));
  console.log('wrote', file);
}

thumbLong('thumb-long.png');
thumbShort('thumb-short.png');
