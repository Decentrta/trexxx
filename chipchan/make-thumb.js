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
function mattress(ctx, x0, x1, top, floor, z) {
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
  // flat pillow + crumpled blanket
  ctx.fillStyle = '#6d7580';
  ctx.fillRect(x0 + 8 * z, top - 16 * z, 120 * z, 18 * z);
  ctx.fillStyle = '#4a5468';
  ctx.beginPath();
  ctx.moveTo(x1 - 150 * z, top - 6 * z);
  ctx.lineTo(x1 - 4 * z, top - 20 * z);
  ctx.lineTo(x1 - 4 * z, top + 26 * z);
  ctx.lineTo(x1 - 130 * z, top + 18 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,32,0.6)'; ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(x1 - 120 * z, top + 2 * z); ctx.lineTo(x1 - 60 * z, top - 8 * z);
  ctx.moveTo(x1 - 100 * z, top + 14 * z); ctx.lineTo(x1 - 40 * z, top + 4 * z); ctx.stroke();
}

// female figure asleep on her side — realistic read through shading + bedding:
// shaded head in profile on the pillow, hair spill, shoulders above a quilted
// blanket that covers the body and drops away before the ankle (cuff exposed).
// Local units: head center (0,-8), body extends +x, blanket from shoulder to shin.
function girlLying(ctx, hx, hy, s, eyeOpen) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(s, s);
  const P = pts => { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 6) ctx.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]); else if (p.length === 4) ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]); else ctx.lineTo(p[0], p[1]); } };
  // legs under the blanket — lower legs + feet exposed past the blanket hem
  ctx.fillStyle = '#d7dde6';
  ctx.beginPath();
  P([[150, 14], [176, 8, 200, 4], [218, 2], [230, 2], [244, 10], [236, 18], [220, 14], [196, 16], [168, 22], [152, 24]]);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  P([[156, 22], [184, 18, 206, 16], [224, 16], [236, 24], [228, 32], [210, 28], [186, 30], [162, 32]]);
  ctx.closePath(); ctx.fill();
  // body under the blanket: shoulder hump rising toward the head
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  P([[16, -6], [30, -22], [58, -26], [84, -18], [100, -6], [108, 8], [104, 24], [60, 26], [30, 20], [14, 8]]);
  ctx.closePath(); ctx.fill();
  // shading on the body — darker underside
  ctx.fillStyle = 'rgba(120,132,148,0.35)';
  ctx.beginPath();
  P([[30, 20], [60, 26, 90, 24], [104, 20], [100, 8], [84, 0], [56, 2], [36, 10]]);
  ctx.closePath(); ctx.fill();
  // quilted blanket over torso, hips, knees — drops away before the ankle
  const bg2 = ctx.createLinearGradient(0, -20, 0, 30);
  bg2.addColorStop(0, '#67707f'); bg2.addColorStop(1, '#4a5261');
  ctx.fillStyle = bg2;
  ctx.beginPath();
  // top edge: tucks under the chin, over the shoulder, dips at the waist, bump at the knee
  P([[20, 4], [34, -16], [62, -22], [92, -14], [116, -2], [138, -6], [162, -14], [178, -10], [192, -2],
    // hem falls to the shin
    [200, 6], [198, 22], [186, 30],
    // bottom edge back to the shoulder
    [140, 34], [90, 34], [50, 30], [22, 18]]);
  ctx.closePath(); ctx.fill();
  // blanket top-edge highlight + quilt grid + folds
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  P([[24, 2], [38, -15], [64, -21], [92, -13], [116, -2], [140, -6], [162, -13], [178, -9], [192, -1]]);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,24,32,0.35)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    const qx = 40 + i * 26;
    ctx.beginPath();
    ctx.moveTo(qx, 26);
    ctx.quadraticCurveTo(qx + 10, 4, qx + 6, -18);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(70, 26); ctx.quadraticCurveTo(84, 10, 78, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(130, 30); ctx.quadraticCurveTo(146, 12, 142, -4); ctx.stroke();
  // resting arm — visibly longer, lying across the blanket
  ctx.strokeStyle = WHITE; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath();
  P([[36, -8], [58, 0, 70, 8], [80, 16]]);
  ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.arc(84, 19, 7.5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(120,132,148,0.3)';
  ctx.beginPath(); ctx.arc(85, 21, 5.5, 0.4, 2.6); ctx.lineTo(85, 21); ctx.fill();
  // neck + head in profile, chin tucked toward the chest
  ctx.strokeStyle = WHITE; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(24, -10); ctx.stroke();
  const hg2 = ctx.createRadialGradient(-2, -12, 4, 0, -8, 20);
  hg2.addColorStop(0, '#f4f7fa'); hg2.addColorStop(1, '#c9d1dc');
  ctx.fillStyle = hg2;
  ctx.beginPath();
  P([[-14, -8], [-14, -18, -4, -24], [4, -26, 12, -22], [17, -18, 17, -10],
    [20, -6, 19, -2], [13, 2, 8, 3], [2, 4, -6, 3], [-12, 1, -14, -8]]);
  ctx.closePath(); ctx.fill();
  // ear
  ctx.strokeStyle = 'rgba(13,16,22,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(2, -9, 3.2, -0.6, 2.2); ctx.stroke();
  // eye (closed lash for sleep, open dot when awake)
  if (eyeOpen) {
    ctx.fillStyle = '#0d1016';
    ctx.beginPath(); ctx.arc(9, -12, 2.4, 0, TAU); ctx.fill();
  } else {
    ctx.strokeStyle = '#0d1016'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(5, -12); ctx.lineTo(13, -11); ctx.stroke();
  }
  // mouth
  ctx.strokeStyle = 'rgba(13,16,22,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(16, -3); ctx.stroke();
  // long hair — filled spill onto the pillow behind the head + strands
  ctx.fillStyle = '#ccd3dd';
  ctx.beginPath();
  P([[-4, -26], [-20, -30], [-42, -24], [-56, -10], [-60, 8], [-48, 12], [-40, 0], [-26, -8], [-12, -12], [-4, -18]]);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b9c2ce'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-16, -22 + i * 6);
    ctx.quadraticCurveTo(-36, -18 + i * 7, -52, -2 + i * 5);
    ctx.stroke();
  }
  ctx.restore();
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
    [r * 11 * boost, 'rgba(224,35,35,0.30)'],
    [r * 5.5 * boost, 'rgba(230,40,38,0.5)'],
    [r * 2.8 * boost, 'rgba(255,90,64,0.75)'],
  ];
  for (const [rad, col] of layers) {
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, rad);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(224,35,35,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, TAU); ctx.fill();
  }
  // glow spills onto the mattress
  const pool = ctx.createRadialGradient(lx, ly + 26 * z, 4, lx, ly + 26 * z, 52 * z * boost);
  pool.addColorStop(0, 'rgba(224,35,35,0.32)'); pool.addColorStop(1, 'rgba(224,35,35,0)');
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
  mattress(ctx, 40, 700, 516, 622, 1.5);
  girlLying(ctx, 175, 486, 1.85, false);
  ankleCuff(ctx, 175 + 224 * 1.85, 486 + 8 * 1.85, 1.25, 1.7);
  // chat wall panel on the right
  const px = 830, pw = 380;
  ctx.fillStyle = 'rgba(6,8,12,0.88)';
  ctx.fillRect(px, 96, pw, 540);
  ctx.strokeStyle = 'rgba(90,100,115,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(px, 96, pw, 540);
  ctx.font = 'bold 21px Arial'; ctx.textAlign = 'left';
  ctx.fillStyle = '#7d8a96'; ctx.fillText('LIVE CHAT', px + 22, 134);
  ctx.strokeStyle = 'rgba(90,100,115,0.3)';
  ctx.beginPath(); ctx.moveTo(px + 20, 148); ctx.lineTo(px + pw - 20, 148); ctx.stroke();
  const msgs = [
    ['look at her ankle', '#c4ccd8'],
    ['she never moves', '#8d99a9'],
    ['is she ok??', '#c4ccd8'],
    ['its a prop. its always a prop', '#8d99a9'],
    ['no wellness checks. read the rules', RED],
    ['day 412 of this stream', '#8d99a9'],
    ['someone HELP her', '#c4ccd8'],
  ];
  ctx.font = 'bold 22px Arial';
  msgs.forEach(([m, col], i) => ctx.fillStyle = col, 0);
  msgs.forEach(([m, col], i) => {
    ctx.fillStyle = col;
    ctx.fillText(m, px + 22, 186 + i * 62, pw - 44);
  });
  // red LED light spills onto the wall behind the mattress
  const spill = ctx.createRadialGradient(560, 500, 10, 560, 500, 260);
  spill.addColorStop(0, 'rgba(224,35,35,0.10)'); spill.addColorStop(1, 'rgba(224,35,35,0)');
  ctx.fillStyle = spill; ctx.fillRect(150, 190, 740, 480);
  bigTitle(ctx, 'DAY 412', 64, 118, 86, 'left');
  liveBadge(ctx, 76, 176, 1.5);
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
  mattress(ctx, 50, 1030, 1036, 1256, 3.2);
  girlLying(ctx, 235, 890, 3.05, true);
  ankleCuff(ctx, 235 + 224 * 3.05, 890 + 8 * 3.05, 1.9, 1.6);
  const spill = ctx.createRadialGradient(760, 950, 20, 760, 950, 340);
  spill.addColorStop(0, 'rgba(224,35,35,0.11)'); spill.addColorStop(1, 'rgba(224,35,35,0)');
  ctx.fillStyle = spill; ctx.fillRect(240, 520, 640, 900);
  bigTitle(ctx, 'DAY 412', W / 2, 500, 108, 'center');
  liveBadge(ctx, W / 2 - 118, 584, 2.6);
  vignette(ctx, W, H, 0.72);
  scanlines(ctx, W, H, 5, 0.05);
  grain(ctx, W, H, 15, 417);
  fs.writeFileSync(path.join(__dirname, file), c.toBufferSync('png'));
  console.log('wrote', file);
}

thumbLong('thumb-long.png');
thumbShort('thumb-short.png');
