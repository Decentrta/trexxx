'use strict';
// @TheMidnightError — channel branding, rendered in code.
//   node make-brand.js  ->  avatar.png, avatar-tme.png, banner.png
// Aesthetic: the films — near-black rooms, one glowing red light, scanlines, grain.
const fs = require('fs'), path = require('path');
const { Canvas, FontLibrary } = require('skia-canvas');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));
const TAU = Math.PI * 2;

function grainAndScan(ctx, W, H, seed, scanAlpha, grainAlpha) {
  let a = seed;
  const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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

// ── avatar: black disc, thin glowing red line, rec dot ──
function avatar(file) {
  const S = 800;
  const cv = new Canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, S, S);

  // lens bezel
  ctx.strokeStyle = '#2a303a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 318, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,100,115,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 296, 0, TAU); ctx.stroke();

  // the red line — brighter at center, soft glow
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

  // rec dot on the line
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

// ── avatar alt: minimal white TME over the red line ──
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

// ── banner 2560x1440, safe area 1546x423 centered ──
function banner(file) {
  const W = 2560, H = 1440, CX = W / 2, CY = H / 2;
  const cv = new Canvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#0a0c10'; ctx.fillRect(0, 0, W, H);

  // faint room floor line across the safe band
  const FLOOR = CY + 150;
  ctx.strokeStyle = 'rgba(40,46,58,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, FLOOR); ctx.lineTo(W, FLOOR); ctx.stroke();

  // left: stickman at a glowing CRT
  const crt = { x: 585, y: CY - 40, w: 190, h: 150 };
  const glow = ctx.createRadialGradient(crt.x + crt.w / 2, crt.y + crt.h / 2, 12, crt.x + crt.w / 2, crt.y + crt.h / 2, 560);
  glow.addColorStop(0, 'rgba(170,195,225,0.34)');
  glow.addColorStop(1, 'rgba(170,195,225,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1a2029'; ctx.fillRect(crt.x - 10, crt.y - 10, crt.w + 20, crt.h + 16);
  const scr = ctx.createLinearGradient(crt.x, crt.y, crt.x + crt.w, crt.y + crt.h);
  scr.addColorStop(0, '#3d4c66'); scr.addColorStop(1, '#2a3648');
  ctx.fillStyle = scr; ctx.fillRect(crt.x, crt.y, crt.w, crt.h);
  ctx.fillStyle = '#131920'; ctx.fillRect(crt.x + crt.w / 2 - 30, crt.y + crt.h + 6, 60, FLOOR - (crt.y + crt.h + 6));
  // tiny sleep feed on the CRT
  ctx.fillStyle = '#0e1116'; ctx.fillRect(crt.x + 14, crt.y + 18, crt.w - 28, crt.h - 52);
  ctx.fillStyle = '#c8cfd8';
  ctx.beginPath(); ctx.arc(crt.x + 58, crt.y + 78, 11, 0, TAU); ctx.fill();
  ctx.fillRect(crt.x + 70, crt.y + 74, 52, 7);
  ctx.beginPath(); ctx.arc(crt.x + 138, crt.y + 84, 9, 0, TAU); ctx.fill();
  ctx.fillRect(crt.x + 148, crt.y + 80, 36, 6);
  // seated stickman, back to us, facing the CRT
  ctx.strokeStyle = '#e9edf2'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(8,12,20,0.7)'; ctx.shadowBlur = 16;
  const px = 470, py = FLOOR;
  ctx.beginPath();
  ctx.moveTo(px, py - 96); ctx.lineTo(px, py - 186);      // torso
  ctx.moveTo(px - 5, py - 96); ctx.lineTo(px - 26, py);   // legs
  ctx.moveTo(px + 5, py - 96); ctx.lineTo(px + 26, py);
  ctx.moveTo(px, py - 168); ctx.lineTo(px + 54, py - 150); ctx.lineTo(px + 96, py - 158); // arms to desk
  ctx.stroke();
  ctx.fillStyle = '#e9edf2';
  ctx.beginPath(); ctx.arc(px, py - 212, 21, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
  // stool
  ctx.strokeStyle = '#20262f'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(px - 34, py); ctx.lineTo(px + 34, py); ctx.stroke();

  // right: the tall figure, barely there
  const fx = 2010, fy = FLOOR;
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.strokeStyle = '#07080c'; ctx.lineWidth = 15;
  ctx.shadowColor = '#76839a'; ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.moveTo(fx, fy - 130); ctx.lineTo(fx, fy - 268);
  ctx.moveTo(fx - 7, fy - 130); ctx.lineTo(fx - 34, fy);
  ctx.moveTo(fx + 7, fy - 130); ctx.lineTo(fx + 34, fy);
  ctx.moveTo(fx - 17, fy - 244); ctx.lineTo(fx - 30, fy - 150);
  ctx.moveTo(fx + 17, fy - 244); ctx.lineTo(fx + 30, fy - 150);
  ctx.stroke();
  ctx.fillStyle = '#07080c';
  ctx.beginPath(); ctx.arc(fx, fy - 296, 25, 0, TAU); ctx.fill();
  ctx.restore();

  // title block (inside the 1546x423 safe area)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e9edf2';
  ctx.shadowColor = '#000'; ctx.shadowBlur = 26;
  ctx.font = 'bold 148px Arial';
  ctx.fillText('THE MIDNIGHT ERROR', CX, CY - 34);
  ctx.shadowBlur = 0;
  // the red line motif under the title
  ctx.save();
  ctx.shadowColor = '#e03434'; ctx.shadowBlur = 24;
  ctx.strokeStyle = '#e03434'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(CX - 340, CY + 16); ctx.lineTo(CX + 340, CY + 16); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(CX + 340, CY + 16, 8, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#7d8a96';
  ctx.font = 'bold 34px Arial';
  ctx.fillText('S T I C K M A N   T H R I L L E R S   ·   E V E R Y   T A P E   I S   T R U E', CX, CY + 82);

  // vhs corner marks inside safe area
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(226,232,240,0.8)';
  ctx.font = 'bold 30px Arial';
  ctx.fillText('3:14 AM', CX + 736, CY - 148);
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(CX + 560, CY - 158, 7, 0, TAU); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(226,232,240,0.55)';
  ctx.fillText('PLAY', CX - 736, CY + 178);

  vignette(ctx, W, H, 380, 0.72);
  grainAndScan(ctx, W, H, 4441, 0.14, 0.022);
  fs.writeFileSync(path.join(__dirname, file), cv.toBufferSync('png'));
  console.log(file);
}

avatar('avatar.png');
avatarTME('avatar-tme.png');
banner('banner.png');
