'use strict';
// @TheMidnightError — channel branding v3. Anthology edition: not tied to one format.
//   node make-brand.js  ->  avatar.png, avatar-lens.png, avatar-tme.png, banner.png
// Logo: the white stickman head, one eye displaced by a glitch — the "error" is in the face.
// Banner: a liminal row of identical doors; one is open, and something tall is in it.
const fs = require('fs'), path = require('path');
const { Canvas, FontLibrary } = require('skia-canvas');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));
const TAU = Math.PI * 2;

function rndFactory(seed) {
  let a = seed;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function grainAndScan(ctx, W, H, seed, scanAlpha, grainAlpha) {
  const rnd = rndFactory(seed);
  ctx.fillStyle = `rgba(0,0,0,${scanAlpha})`;
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  ctx.fillStyle = `rgba(255,255,255,${grainAlpha})`;
  for (let i = 0; i < W * H / 900; i++) ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
}

function vignette(ctx, W, H, inner, alpha) {
  const vg = ctx.createRadialGradient(W / 2, H / 2, inner, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(0,0,0,${alpha})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// ── avatar v3: the face with one wrong eye ──
function avatar(file) {
  const S = 800;
  const cv = new Canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, S, S);

  const hc = new Canvas(S, S), hctx = hc.getContext('2d');
  hctx.shadowColor = 'rgba(0,0,0,0.8)'; hctx.shadowBlur = 24;
  hctx.fillStyle = '#e9edf2';
  hctx.beginPath(); hctx.arc(S / 2, 415, 212, 0, TAU); hctx.fill();
  hctx.shadowBlur = 0;
  hctx.fillStyle = '#0a0d12';
  for (const ex of [-62, 62]) {
    hctx.beginPath(); hctx.ellipse(S / 2 + ex, 392, 26, 36, 0, 0, TAU); hctx.fill();
  }

  // base head, intact above the eye band
  ctx.drawImage(hc, 0, 0);

  // the error: the eye band shifts right — then the RIGHT eye is restored,
  // leaving only the left eye out of place (the perfect copy, slightly wrong)
  const b0 = 352, b1 = 440;
  ctx.drawImage(hc, 0, b0, S, b1 - b0, 64, b0, S, b1 - b0);
  ctx.drawImage(hc, 452, b0, S - 452, b1 - b0, 452, b0, S - 452, b1 - b0);
  // lower texture slice
  ctx.drawImage(hc, 0, 560, S, 76, -12, 560, S, 76);
  ctx.drawImage(hc, 0, 560, S, 76, 0, 560, S, 76);

  // red scan-error line at the boundary
  ctx.save();
  ctx.shadowColor = '#e03434'; ctx.shadowBlur = 26;
  ctx.strokeStyle = '#e03434'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(176, b0); ctx.lineTo(624, b0); ctx.stroke();
  ctx.restore();

  vignette(ctx, S, S, 190, 0.5);
  grainAndScan(ctx, S, S, 1717, 0.15, 0.028);
  fs.writeFileSync(path.join(__dirname, file), cv.toBufferSync('png'));
  console.log(file);
}

// ── avatar alt: the red lens ──
function avatarLens(file) {
  const S = 800;
  const cv = new Canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = '#2a303a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 318, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,100,115,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 296, 0, TAU); ctx.stroke();
  const lg = ctx.createLinearGradient(170, 0, 630, 0);
  lg.addColorStop(0, 'rgba(224,52,52,0.25)');
  lg.addColorStop(0.5, 'rgba(224,52,52,1)');
  lg.addColorStop(1, 'rgba(224,52,52,0.25)');
  ctx.save();
  ctx.shadowColor = '#e03434'; ctx.shadowBlur = 42;
  ctx.strokeStyle = lg; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(176, S / 2); ctx.lineTo(624, S / 2); ctx.stroke();
  ctx.shadowBlur = 14;
  ctx.strokeStyle = 'rgba(255,120,110,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(196, S / 2); ctx.lineTo(604, S / 2); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(556, S / 2, 13, 0, TAU); ctx.fill();
  ctx.restore();
  vignette(ctx, S, S, 150, 0.55);
  grainAndScan(ctx, S, S, 1717, 0.16, 0.03);
  fs.writeFileSync(path.join(__dirname, file), cv.toBufferSync('png'));
  console.log(file);
}

// ── avatar alt: minimal TME ──
function avatarTME(file) {
  const S = 800;
  const cv = new Canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, S, S);
  ctx.save();
  ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#e9edf2';
  ctx.font = 'bold 218px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TME', S / 2, S / 2 - 46);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#e03434'; ctx.shadowBlur = 30;
  ctx.strokeStyle = '#e03434'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(238, S / 2 + 118); ctx.lineTo(562, S / 2 + 118); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 20;
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(562, S / 2 + 118, 9, 0, TAU); ctx.fill();
  ctx.restore();
  vignette(ctx, S, S, 170, 0.5);
  grainAndScan(ctx, S, S, 2811, 0.15, 0.028);
  fs.writeFileSync(path.join(__dirname, file), cv.toBufferSync('png'));
  console.log(file);
}

// ── banner v3: the hallway of doors ──
function banner(file) {
  const W = 2560, H = 1440, CX = W / 2, CY = H / 2;
  const cv = new Canvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#0a0c10'; ctx.fillRect(0, 0, W, H);

  const FLOOR = CY + 150; // 870

  // wall paneling
  ctx.strokeStyle = 'rgba(32,38,48,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, FLOOR); ctx.lineTo(W, FLOOR); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, CY - 260); ctx.lineTo(W, CY - 260); ctx.stroke();

  // the row of doors
  const DW = 150, DTOP = CY - 330; // top 390
  const doors = [600, 820, 1040, 1260, 1480, 1700, 1920];
  for (const dx of doors) {
    const open = dx === 1700;
    if (open) {
      // open door: dark gap, slightly swung panel
      ctx.fillStyle = '#05070b';
      ctx.fillRect(dx - DW / 2, DTOP, DW, FLOOR - DTOP);
      ctx.fillStyle = '#161b24';
      ctx.beginPath();
      ctx.moveTo(dx + DW / 2, DTOP); ctx.lineTo(dx + DW / 2, FLOOR);
      ctx.lineTo(dx + DW / 2 + 58, FLOOR - 4); ctx.lineTo(dx + DW / 2 + 58, DTOP + 6);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#171c26';
      ctx.fillRect(dx - DW / 2, DTOP, DW, FLOOR - DTOP);
    }
    ctx.strokeStyle = '#272e3a'; ctx.lineWidth = 8;
    ctx.strokeRect(dx - DW / 2, DTOP, DW, FLOOR - DTOP);
    // panel lines
    ctx.strokeStyle = 'rgba(10,13,18,0.7)'; ctx.lineWidth = 3;
    ctx.strokeRect(dx - DW / 2 + 26, DTOP + 30, DW - 52, 110);
    ctx.strokeRect(dx - DW / 2 + 26, DTOP + 170, DW - 52, 150);
    if (!open) {
      ctx.fillStyle = '#3a4250';
      ctx.beginPath(); ctx.arc(dx + DW / 2 - 22, (DTOP + FLOOR) / 2 + 30, 7, 0, TAU); ctx.fill();
    }
  }

  // the figure in the open door
  const fx = 1700, fy = FLOOR;
  ctx.save();
  ctx.strokeStyle = '#07080c'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.shadowColor = '#76839a'; ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(fx, fy - 140); ctx.lineTo(fx, fy - 270);
  ctx.moveTo(fx - 7, fy - 140); ctx.lineTo(fx - 34, fy);
  ctx.moveTo(fx + 7, fy - 140); ctx.lineTo(fx + 34, fy);
  ctx.moveTo(fx - 17, fy - 246); ctx.lineTo(fx - 32, fy - 152);
  ctx.moveTo(fx + 17, fy - 246); ctx.lineTo(fx + 32, fy - 152);
  ctx.stroke();
  ctx.fillStyle = '#07080c';
  ctx.beginPath(); ctx.arc(fx, fy - 298, 27, 0, TAU); ctx.fill();
  ctx.restore();

  // the protagonist, small, staring at the open door
  const px = 710, py = FLOOR;
  ctx.strokeStyle = '#e9edf2'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(8,12,20,0.7)'; ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(px, py - 96); ctx.lineTo(px, py - 178);
  ctx.moveTo(px - 5, py - 96); ctx.lineTo(px - 24, py);
  ctx.moveTo(px + 5, py - 96); ctx.lineTo(px + 26, py - 2);
  ctx.moveTo(px, py - 162); ctx.lineTo(px + 44, py - 148);
  ctx.moveTo(px, py - 162); ctx.lineTo(px - 30, py - 142);
  ctx.stroke();
  ctx.fillStyle = '#e9edf2';
  ctx.beginPath(); ctx.arc(px, py - 200, 18, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;

  // ── title with the glitch, auto-fitted into the safe area ──
  const tc = new Canvas(W, H), tctx = tc.getContext('2d');
  let size = 132;
  tctx.font = `bold ${size}px Arial`;
  while (tctx.measureText('THE MIDNIGHT ERROR').width > 1360 && size > 60) {
    size -= 4; tctx.font = `bold ${size}px Arial`;
  }
  tctx.textAlign = 'center';
  tctx.fillStyle = '#e9edf2';
  tctx.shadowColor = '#000'; tctx.shadowBlur = 26;
  tctx.fillText('THE MIDNIGHT ERROR', CX, CY - 60);
  const tTop = CY - 60 - size, tBot = CY - 60 + 8;
  const g1 = tTop + (tBot - tTop) * 0.66, g2 = tTop + (tBot - tTop) * 0.82;
  ctx.drawImage(tc, 0, tTop, W, g1 - tTop, 0, tTop, W, g1 - tTop);
  ctx.drawImage(tc, 0, g1, W, g2 - g1, 14, g1, W, g2 - g1);
  ctx.drawImage(tc, 0, g2, W, tBot - g2, -8, g2, W, tBot - g2);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.shadowColor = '#e03434'; ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(224,52,52,0.85)';
  ctx.fillRect(CX - 700, g1, 1400, 3);
  ctx.restore();

  // red line + rec dot under the title
  ctx.save();
  ctx.shadowColor = '#e03434'; ctx.shadowBlur = 22;
  ctx.strokeStyle = '#e03434'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(CX - 330, CY + 6); ctx.lineTo(CX + 330, CY + 6); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(CX + 330, CY + 6, 8, 0, TAU); ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7d8a96';
  ctx.font = 'bold 32px Arial';
  ctx.fillText('S T I C K M A N   T H R I L L E R S   ·   E V E R Y   T A P E   I S   T R U E', CX, CY + 82);

  // corner mark: the channel's time (kept well inside the mobile safe band)
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(226,232,240,0.75)';
  ctx.font = 'bold 30px Arial';
  ctx.fillText('3:14 AM', CX + 660, CY - 168);
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(CX + 496, CY - 178, 7, 0, TAU); ctx.fill();

  vignette(ctx, W, H, 380, 0.72);
  grainAndScan(ctx, W, H, 4441, 0.14, 0.022);
  fs.writeFileSync(path.join(__dirname, file), cv.toBufferSync('png'));
  console.log(file);
}

avatar('avatar.png');
avatarLens('avatar-lens.png');
avatarTME('avatar-tme.png');
banner('banner.png');
