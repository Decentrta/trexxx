// ─── THE CHIP-CHAN LIVESTREAM — engine ───
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  P, POSE_KEYS, PAL, poseAt, drawStick,
} = require('./rig.js');

// ─── monitor screen rect (viewer's desk) ───
const MON = { x0: 545, x1: 895, y0: 530, y1: 750 };        // bezel (world px)
const SCR = { x0: 565, x1: 875, y0: 550, y1: 725 };        // screen inner
const CHATX0 = 748;                                        // chat panel left edge (screen space)

const CHAT1 = [
  ['shes faking it for donations', '#8a94a3'],
  ['why is she so skinny', '#8a94a3'],
  ['<3 <3 <3', '#c98a9f'],
  ['look at her ankle!!', '#d9b13c'],
  ['what device???', '#8a94a3'],
  ['its an art project lol', '#8a94a3'],
  ['day 412????? insane', '#8a94a3'],
  ['mods are asleep again', '#8a94a3'],
  ['she moved', '#d9b13c'],
  ['did anyone hear that', '#d9b13c'],
  ['<3 <3 <3 <3', '#c98a9f'],
  ['someone call the police', '#c9d4d9'],
  ['its staged bro', '#8a94a3'],
  ['<3', '#c98a9f'],
];
const CHAT2 = [
  ['WHO IS THAT', '#d9b13c'],
  ['is that the guy from the comments', '#c9d4d9'],
  ['HES IN THE ROOM', '#d93434'],
  ['<3 <3 <3', '#c98a9f'],
  ['CLIP IT CLIP IT', '#d9b13c'],
  ['he looks so tired', '#8a94a3'],
  ['is this fake?', '#8a94a3'],
  ['<3', '#c98a9f'],
  ['MODS???? HELLO???', '#d9b13c'],
  ['new character lol', '#8a94a3'],
  ['day 1 !!!!', '#d9b13c'],
  ['<3 <3', '#c98a9f'],
];

function drawChatPanel(ctx, x0, y0, x1, y1, lines, t, speed, alpha) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  ctx.globalAlpha = alpha;
  const lh = 13, off = (t * speed) % (lines.length * lh);
  ctx.font = '8.5px Arial'; ctx.textAlign = 'left';
  const n = Math.ceil((y1 - y0) / lh) + 1;
  for (let i = 0; i < n; i++) {
    const idx = ((Math.floor(off / lh) + i) % lines.length + lines.length) % lines.length;
    const ln = lines[idx];
    const yy = y1 - ((off % lh) + i * lh) - 2;
    if (yy < y0 - lh) continue;
    ctx.fillStyle = '#161a20';
    ctx.fillRect(x0 + 1, yy - lh + 3, x1 - x0 - 2, lh);
    ctx.fillStyle = ln[1];
    let txt = ln[0];
    while (ctx.measureText(txt).width > x1 - x0 - 8 && txt.length > 4) txt = txt.slice(0, -2);
    ctx.fillText(txt, x0 + 4, yy);
  }
  ctx.restore();
}

// ─── the stream (drawn inside the monitor; all args are SCREEN px) ───
function drawStreamView(ctx, t, R, sx0, sy0, sw, sh, z) {
  ctx.save();
  ctx.beginPath(); ctx.rect(sx0, sy0, sw, sh); ctx.clip();
  ctx.fillStyle = '#11161b'; ctx.fillRect(sx0, sy0, sw, sh);
  // featureless room: wall + floor line
  ctx.fillStyle = '#171d24'; ctx.fillRect(sx0, sy0, sw, sh * 0.72);
  ctx.fillStyle = '#0d1116'; ctx.fillRect(sx0, sy0 + sh * 0.72, sw, sh * 0.28);
  // graffiti scratch
  ctx.strokeStyle = 'rgba(120,100,90,0.35)'; ctx.lineWidth = 1;
  const g0 = mulberry32(41);
  for (let i = 0; i < 5; i++) {
    const gx = sx0 + 10 + g0() * (sw - 40), gyy = sy0 + 14 + g0() * 30;
    ctx.beginPath(); ctx.moveTo(gx, gyy); ctx.lineTo(gx + 6 + g0() * 10, gyy + 3 + g0() * 5); ctx.stroke();
  }
  // mattress
  const my = sy0 + sh * 0.82;
  ctx.fillStyle = '#3d3a33'; ctx.fillRect(sx0 + sw * 0.18, my - 7, sw * 0.62, 8);
  ctx.fillStyle = '#4a463d'; ctx.fillRect(sx0 + sw * 0.18, my - 9, sw * 0.62, 3);
  // chip-chan sleeping (mini stickman, real rig)
  const sc = 0.155 * z;
  ctx.save();
  ctx.translate(sx0 + sw * 0.48, my - 8);
  ctx.scale(sc, sc);
  const stC = { h: 282, seed: 9, sweat: 0, tremble: 0.25 + 0.15 * Math.sin(t * 0.7), speed: 0, vx: 0, gaitPh: 0, noStep: true };
  drawStick(ctx, stC, P.lieBed, PAL.chan, t);
  ctx.restore();
  // ankle device + red blink
  const blink = 0.55 + 0.45 * (Math.sin(t * 2.4) > 0 ? 1 : 0.25);
  const dvx = sx0 + sw * 0.48 + 30 * sc, dvy = my - 14;
  ctx.save();
  ctx.shadowColor = 'rgba(255,60,40,0.9)'; ctx.shadowBlur = 7;
  ctx.fillStyle = '#2c313a'; ctx.fillRect(dvx - 1, dvy, 7, 8);
  ctx.fillStyle = `rgba(235,64,50,${blink})`;
  ctx.beginPath(); ctx.arc(dvx + 2.5, dvy + 3, 2.2, 0, TAU); ctx.fill();
  ctx.restore();
  // camera grain
  const g1 = mulberry32(Math.floor(t * 30) * 31 + 7);
  ctx.fillStyle = 'rgba(190,205,215,0.05)';
  for (let i = 0; i < 70; i++) ctx.fillRect(sx0 + g1() * sw, sy0 + g1() * sh, 1.6, 1.6);
  // scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let yy = 0; yy < sh; yy += 3) ctx.fillRect(sx0, sy0 + yy, sw, 1);
  // REC dot
  if (Math.sin(t * 2.4) > 0) {
    ctx.fillStyle = '#e03434';
    ctx.beginPath(); ctx.arc(sx0 + sw - 12, sy0 + 10, 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawScreenModes(ctx, t, R, sx0, sy0, sw, sh) {
  ctx.save();
  ctx.beginPath(); ctx.rect(sx0, sy0, sw, sh); ctx.clip();
  if (R.screenMode > 0.5 && R.screenMode < 1.5) {
    // street view / map dox
    ctx.fillStyle = '#1a2530'; ctx.fillRect(sx0, sy0, sw, sh);
    ctx.strokeStyle = 'rgba(90,120,150,0.3)'; ctx.lineWidth = 0.7;
    for (let gx = 0; gx < sw; gx += 18) { ctx.beginPath(); ctx.moveTo(sx0 + gx, sy0); ctx.lineTo(sx0 + gx, sy0 + sh); ctx.stroke(); }
    for (let gy2 = 0; gy2 < sh; gy2 += 18) { ctx.beginPath(); ctx.moveTo(sx0, sy0 + gy2); ctx.lineTo(sx0 + sw, sy0 + gy2); ctx.stroke(); }
    ctx.strokeStyle = '#d9b13c'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sx0 + 14, sy0 + sh - 12); ctx.quadraticCurveTo(sx0 + sw * 0.5, sy0 + sh * 0.35, sx0 + sw - 22, sy0 + 16); ctx.stroke();
    ctx.fillStyle = '#e03434';
    ctx.beginPath(); ctx.arc(sx0 + sw - 22, sy0 + 16, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9fb6c9'; ctx.font = '7.5px Arial'; ctx.textAlign = 'left';
    ctx.fillText('EAST SIDE — DERELICT BLOCK', sx0 + 8, sy0 + 12);
    ctx.fillStyle = 'rgba(160,190,215,0.12)';
    ctx.fillRect(sx0 + sw * 0.55, sy0 + sh * 0.5, sw * 0.4, sh * 0.42);
    ctx.strokeStyle = '#8a94a3'; ctx.strokeRect(sx0 + sw * 0.55, sy0 + sh * 0.5, sw * 0.4, sh * 0.42);
    ctx.font = '7px Arial'; ctx.fillStyle = '#8a94a3';
    ctx.fillText('STREET VIEW', sx0 + sw * 0.58, sy0 + sh * 0.56);
  } else if (R.screenMode > 1.5) {
    // police report — dismissed
    ctx.fillStyle = '#c9c6ba'; ctx.fillRect(sx0 + 6, sy0 + 4, sw - 12, sh - 8);
    ctx.fillStyle = '#22252b'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'left';
    ctx.fillText('MISSING PERSONS — CASE #4471', sx0 + 14, sy0 + 22);
    ctx.font = '7.5px Arial';
    const rows = ['NAME: "CHIP-CHAN" (UNVERIFIED)', 'REPORTED: 7 MONTHS AGO', 'LAST SEEN: LIVESTREAM', 'ASSIGNED: UNIT 12'];
    for (let i = 0; i < rows.length; i++) { ctx.fillStyle = '#4a4e57'; ctx.fillText(rows[i], sx0 + 14, sy0 + 38 + i * 12); }
    ctx.save();
    ctx.translate(sx0 + sw * 0.52, sy0 + sh * 0.6);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(200,50,40,0.85)'; ctx.lineWidth = 2;
    ctx.strokeRect(0, -14, 84, 22);
    ctx.fillStyle = 'rgba(200,50,40,0.85)'; ctx.font = 'bold 11px Arial';
    ctx.fillText('DISMISSED', 8, 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawMonitor(ctx, t, S, R, toS, toY, z) {
  const x0 = toS(MON.x0), y0 = toY(MON.y0), x1 = toS(MON.x1), y1 = toY(MON.y1);
  // glow behind monitor
  const gl = ctx.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 30, (x0 + x1) / 2, (y0 + y1) / 2, 620 * z);
  const gi = 0.16 + 0.05 * Math.sin(t * 1.1);
  gl.addColorStop(0, `rgba(140,190,225,${gi})`);
  gl.addColorStop(1, 'rgba(140,190,225,0)');
  ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  // bezel
  ctx.fillStyle = '#101318';
  ctx.fillRect(x0, y0, (x1 - x0), (y1 - y0));
  ctx.strokeStyle = '#1f242c'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, (x1 - x0), (y1 - y0));
  ctx.fillStyle = '#232a33'; ctx.fillRect((x0 + x1) / 2 - 14 * z, y1, 28 * z, 8 * z);
  ctx.fillRect((x0 + x1) / 2 - 40 * z, y1 + 8 * z, 80 * z, 4 * z);
  // volume knob (bezel bottom)
  const kn = 0.35 + 0.65 * Math.min(1, R.volUp || 0);
  ctx.fillStyle = '#3a414c'; ctx.beginPath(); ctx.arc(toS(812), toY(738), 4.5 * z, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(150,200,235,${kn})`; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(toS(812), toY(738), 6 * z, -0.9, 1.9); ctx.stroke();
  ctx.strokeStyle = '#5a6472'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(toS(812), toY(738)); ctx.lineTo(toS(812 - 3.2 * kn), toY(738 - 3.2 * Math.sqrt(Math.max(0, 1 - kn * kn)))); ctx.stroke();
  // screen
  const sx0 = toS(SCR.x0), sy0 = toY(SCR.y0);
  const sw = (SCR.x1 - SCR.x0) * z, sh = (SCR.y1 - SCR.y0) * z;
  ctx.save();
  ctx.beginPath(); ctx.rect(sx0, sy0, sw, sh); ctx.clip();
  ctx.fillStyle = '#0b0e12'; ctx.fillRect(sx0, sy0, sw, sh);
  // title bar
  ctx.fillStyle = '#12161c'; ctx.fillRect(sx0, sy0, sw, 18 * z);
  const dayTxt = R.newTitle > 0.5 ? '24/7 SLEEP STREAM — DAY 1 (NEW SUBJECT)' : '24/7 SLEEP STREAM — DAY 412';
  ctx.fillStyle = R.newTitle > 0.5 ? '#d93434' : '#9fb6c9';
  ctx.font = `bold ${9 * z}px Arial`; ctx.textAlign = 'left';
  let tt = dayTxt;
  while (ctx.measureText(tt).width > sw - 90 * z && tt.length > 6) tt = tt.slice(0, -3);
  ctx.fillText(tt, sx0 + 6 * z, sy0 + 12.5 * z);
  const watchers = 1204 + Math.floor(t * 3.7);
  ctx.fillStyle = '#6d7885'; ctx.font = `${8 * z}px Arial`; ctx.textAlign = 'right';
  ctx.fillText(`${watchers} watching`, sx0 + sw - 6 * z, sy0 + 12.5 * z);
  ctx.textAlign = 'left';
  const cy0 = sy0 + 18 * z, chh = sh - 18 * z;
  const vwS = (CHATX0 - SCR.x0) * z;
  if (R.screenMode < 0.5) {
    drawStreamView(ctx, t, R, sx0, cy0, vwS, chh, z);
  } else {
    drawScreenModes(ctx, t, R, sx0, cy0, vwS, chh);
  }
  // chat panel (always)
  const cx0 = toS(CHATX0), cwid = (SCR.x1 - CHATX0) * z;
  ctx.fillStyle = '#0d1015'; ctx.fillRect(cx0, cy0, cwid, chh);
  const lines = (R.phoneUp > 0.5 || R.timelapse > 0.5 || R.newTitle > 0.5) ? CHAT2 : CHAT1;
  drawChatPanel(ctx, cx0, cy0, cx0 + cwid, cy0 + chh, lines, t, R.newTitle > 0.5 ? 34 : 14, 0.95);
  ctx.restore();
}

// ─── viewer's desk room ───
function drawViewerRoom(ctx, t, S, R, toS, toY, z) {
  // walls
  ctx.fillStyle = '#0b0d12'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#07080c'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  // floorboards
  ctx.strokeStyle = 'rgba(40,46,58,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    const fy = GY + i * 14;
    ctx.beginPath(); ctx.moveTo(0, toY(fy)); ctx.lineTo(W, toY(fy)); ctx.stroke();
  }
  // wall shelf + clutter
  ctx.fillStyle = '#141920'; ctx.fillRect(toS(1050), toY(600), 180 * z, 7 * z);
  ctx.fillStyle = '#1a2029';
  ctx.fillRect(toS(1080), toY(574), 14 * z, 26 * z);
  ctx.fillRect(toS(1140), toY(566), 22 * z, 34 * z);
  // poster
  ctx.fillStyle = '#12161e'; ctx.fillRect(toS(1150), toY(490), 90 * z, 120 * z);
  ctx.strokeStyle = '#1c232d'; ctx.strokeRect(toS(1150), toY(490), 90 * z, 120 * z);
  // desk
  ctx.fillStyle = '#181d24'; ctx.fillRect(toS(520), toY(762), 430 * z, 12 * z);
  ctx.fillStyle = '#12161c'; ctx.fillRect(toS(528), toY(774), 10 * z, 106 * z);
  ctx.fillRect(toS(932), toY(774), 10 * z, 106 * z);
  // keyboard
  ctx.fillStyle = '#1d232c'; ctx.fillRect(toS(795), toY(752), 85 * z, 9 * z);
  ctx.strokeStyle = 'rgba(60,70,84,0.7)'; ctx.lineWidth = 0.8;
  for (let kx = 803; kx < 880; kx += 9) { ctx.beginPath(); ctx.moveTo(toS(kx), toY(753.5)); ctx.lineTo(toS(kx), toY(759.5)); ctx.stroke(); }
  // mug + steam
  ctx.fillStyle = '#3a3f47'; ctx.fillRect(toS(915), toY(738), 22 * z, 24 * z);
  ctx.strokeStyle = 'rgba(160,180,200,0.16)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(toS(926), toY(730));
  ctx.quadraticCurveTo(toS(926 + Math.sin(t * 1.3) * 5), toY(714), toS(926 + Math.sin(t * 0.9) * 7), toY(700));
  ctx.stroke();
  // chair
  ctx.fillStyle = '#141920';
  ctx.fillRect(toS(668), toY(830), 64 * z, 10 * z);
  ctx.fillRect(toS(668), toY(700), 9 * z, 136 * z);
  ctx.fillRect(toS(672), toY(840), 6 * z, 40 * z);
  ctx.fillRect(toS(722), toY(840), 6 * z, 40 * z);
  drawMonitor(ctx, t, S, R, toS, toY, z);
}

// ─── hallway + apartment (scene 1) ───
function drawHall(ctx, t, S, R, toS, toY, z) {
  ctx.fillStyle = '#101216'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#0a0b0e'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  // peeling wallpaper patches
  const g = mulberry32(77);
  for (let i = 0; i < 10; i++) {
    const px = 2300 + g() * 560, py = CEIL + 30 + g() * 240, pw = 30 + g() * 70, ph = 24 + g() * 60;
    ctx.fillStyle = g() > 0.5 ? '#151a17' : '#0d1013';
    ctx.beginPath();
    ctx.moveTo(toS(px), toY(py));
    ctx.lineTo(toS(px + pw), toY(py + g() * 14));
    ctx.lineTo(toS(px + pw * 0.7), toY(py + ph));
    ctx.lineTo(toS(px + g() * 20), toY(py + ph * 0.8));
    ctx.closePath(); ctx.fill();
  }
  // side doors
  for (const dx of [2480, 2680]) {
    ctx.fillStyle = '#171512'; ctx.fillRect(toS(dx), toY(596), 86 * z, 284 * z);
    ctx.strokeStyle = '#0c0a08'; ctx.lineWidth = 2; ctx.strokeRect(toS(dx), toY(596), 86 * z, 284 * z);
    ctx.fillStyle = '#3a3f47'; ctx.beginPath(); ctx.arc(toS(dx + 74), toY(748), 3.4 * z, 0, TAU); ctx.fill();
  }
  // trash bags
  ctx.fillStyle = '#131519';
  ctx.beginPath(); ctx.ellipse(toS(2620), toY(868), 26 * z, 13 * z, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(toS(2655), toY(872), 20 * z, 10 * z, 0, 0, TAU); ctx.fill();
  // failing fluorescent
  const flick = R.flicker > 0.5 ? (mulberry32(Math.floor(t * 24) * 7 + 3)() > 0.22 ? 1 : 0.15) : 0;
  ctx.fillStyle = '#20242b'; ctx.fillRect(toS(2700), toY(CEIL + 6), 110 * z, 9 * z);
  if (flick > 0.3) {
    const fg = ctx.createRadialGradient(toS(2755), toY(CEIL + 30), 10, toS(2755), toY(CEIL + 30), 400 * z);
    fg.addColorStop(0, `rgba(190,225,205,${0.2 * flick})`);
    fg.addColorStop(1, 'rgba(190,225,205,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(220,240,230,${0.5 * flick})`;
    ctx.fillRect(toS(2706), toY(CEIL + 8), 98 * z, 5 * z);
  }
}

function drawApartment(ctx, t, S, R, toS, toY, z) {
  ctx.fillStyle = '#12151a'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#0a0b0d'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  // grime floor
  ctx.strokeStyle = 'rgba(34,38,44,0.5)';
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, toY(GY + i * 16)); ctx.lineTo(W, toY(GY + i * 16)); ctx.stroke(); }
  // graffiti
  const g2 = mulberry32(19);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const gx = 2990 + g2() * 840, gy2 = 540 + g2() * 180;
    ctx.strokeStyle = `rgba(${110 + g2() * 60 | 0},${60 + g2() * 40 | 0},${70 + g2() * 30 | 0},0.4)`;
    ctx.beginPath();
    ctx.moveTo(toS(gx), toY(gy2));
    ctx.lineTo(toS(gx + 12 + g2() * 26), toY(gy2 - 8 + g2() * 20));
    ctx.lineTo(toS(gx + 30 + g2() * 40), toY(gy2 + 6 + g2() * 14));
    ctx.stroke();
  }
  // THE DOOR (frame 2860-2912, leaf 2872-2900)
  const shakeBang = R.bang > 0.5 ? (mulberry32(Math.floor(t * 30) * 13 + 5)() - 0.5) * 5 : 0;
  const doorX = 2860 + shakeBang;
  ctx.fillStyle = '#141110';
  ctx.fillRect(toS(doorX), toY(562), 52 * z, 8 * z);
  ctx.fillRect(toS(doorX), toY(562), 8 * z, 318 * z);
  ctx.fillRect(toS(doorX + 44), toY(562), 8 * z, 318 * z);
  if (R.doorShut > 0.5) {
    const lx = doorX + 12;
    ctx.fillStyle = '#221d15';
    ctx.fillRect(toS(lx), toY(570), 28 * z, 310 * z);
    ctx.strokeStyle = '#0b0906'; ctx.lineWidth = 2.4; ctx.strokeRect(toS(lx), toY(570), 28 * z, 310 * z);
    ctx.strokeStyle = 'rgba(60,50,36,0.8)'; ctx.lineWidth = 1.2;
    ctx.strokeRect(toS(lx + 7), toY(610), 14 * z, 70 * z);
    ctx.strokeRect(toS(lx + 7), toY(720), 14 * z, 100 * z);
    // magnetic lock plate
    ctx.fillStyle = '#2a2e36'; ctx.fillRect(toS(2874), toY(588), 20 * z, 11 * z);
    ctx.fillStyle = `rgba(120,200,220,${0.4 + 0.3 * Math.sin(t * 3)})`;
    ctx.fillRect(toS(2878), toY(591), 12 * z, 3 * z);
    ctx.fillStyle = '#3a3f47'; ctx.beginPath(); ctx.arc(toS(2894), toY(740), 4 * z, 0, TAU); ctx.fill();
    // dents from banging
    if (R.bang > 0.5) {
      ctx.strokeStyle = 'rgba(120,105,75,0.55)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(toS(2882), toY(700)); ctx.lineTo(toS(2894), toY(678)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(toS(2880), toY(724)); ctx.lineTo(toS(2896), toY(706)); ctx.stroke();
    }
  } else {
    // ajar — dark gap behind + swung leaf
    ctx.fillStyle = '#050607'; ctx.fillRect(toS(doorX), toY(570), 52 * z, 310 * z);
    ctx.save();
    ctx.translate(toS(doorX + 10), 0);
    ctx.transform(1, 0, -0.3, 1, 0, 0);
    ctx.fillStyle = '#221d15';
    ctx.fillRect(0, toY(570), 24 * z, 310 * z);
    ctx.strokeStyle = '#100d09'; ctx.lineWidth = 2; ctx.strokeRect(0, toY(570), 24 * z, 310 * z);
    ctx.restore();
  }
  // mattress
  const mx = 3260, my = 830;
  ctx.fillStyle = '#3d3a33'; ctx.fillRect(toS(mx), toY(my), 380 * z, 32 * z);
  ctx.fillStyle = '#4a463d'; ctx.fillRect(toS(mx), toY(my - 4), 380 * z, 7 * z);
  // stains
  const g3 = mulberry32(23);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(56,50,42,${0.3 + g3() * 0.25})`;
    ctx.beginPath(); ctx.ellipse(toS(mx + 30 + g3() * 320), toY(my + 8 + g3() * 18), (7 + g3() * 16) * z, (4 + g3() * 7) * z, g2() * 3, 0, TAU); ctx.fill();
  }
  // tripod camera at 3740, aimed left at the mattress
  const cx = 3740, cy = 700;
  ctx.strokeStyle = '#26292f'; ctx.lineWidth = 4.4 * z;
  ctx.beginPath();
  ctx.moveTo(toS(cx), toY(cy)); ctx.lineTo(toS(cx - 52), toY(GY));
  ctx.moveTo(toS(cx), toY(cy)); ctx.lineTo(toS(cx + 50), toY(GY));
  ctx.moveTo(toS(cx), toY(cy)); ctx.lineTo(toS(cx + 4), toY(GY - 6));
  ctx.stroke();
  ctx.fillStyle = '#1b1e24'; ctx.fillRect(toS(cx - 26), toY(cy - 34), 64 * z, 34 * z);
  ctx.strokeStyle = '#0e1013'; ctx.lineWidth = 1.6; ctx.strokeRect(toS(cx - 26), toY(cy - 34), 64 * z, 34 * z);
  // lens aimed at mattress (-x)
  ctx.fillStyle = '#0c0e12';
  ctx.fillRect(toS(cx - 44), toY(cy - 24), 22 * z, 16 * z);
  ctx.strokeStyle = '#2f343d'; ctx.lineWidth = 2; ctx.strokeRect(toS(cx - 44), toY(cy - 24), 22 * z, 16 * z);
  if (R.recLight > 0.5 && Math.sin(t * 2.6) > -0.2) {
    ctx.fillStyle = '#e03434';
    ctx.beginPath(); ctx.arc(toS(cx - 12), toY(cy - 28), 3.2 * z, 0, TAU); ctx.fill();
  }
  // harsh recording spotlight when he's the subject
  if (R.spot > 0.05) {
    const sg = ctx.createLinearGradient(toS(cx - 40), toY(cy), toS(3050), toY(GY));
    sg.addColorStop(0, `rgba(225,235,245,${0.13 * R.spot})`);
    sg.addColorStop(1, 'rgba(225,235,245,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(toS(cx - 40), toY(cy - 10));
    ctx.lineTo(toS(2960), toY(GY));
    ctx.lineTo(toS(3400), toY(GY));
    ctx.closePath(); ctx.fill();
  }
  // dark corner (chip-chan's spot)
  if (R.tabletGlow > 0.05) {
    const cg = ctx.createRadialGradient(toS(3860), toY(720), 6, toS(3860), toY(720), 190 * z);
    cg.addColorStop(0, `rgba(150,210,235,${0.14 * R.tabletGlow})`);
    cg.addColorStop(1, 'rgba(150,210,235,0)');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
  }
}

// ─── held props + ankle devices ───
function drawProps(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.viewer : null;
  const hv = S._dbg && S._dbg.hands ? S._dbg.hands.viewer : null;
  // crowbar + flashlight during the rescue walk
  if (v && hv && R.gear > 0.5) {
    const lx = toS(v.x + hv.handL[0]), ly = toY(v.y + hv.handL[1]);
    const rx = toS(v.x + hv.handR[0]), ry = toY(v.y + hv.handR[1]);
    ctx.strokeStyle = '#6d5340'; ctx.lineWidth = 4.6 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx, ly + 30 * z); ctx.lineTo(lx + 14 * z, ly - 74 * z);
    ctx.lineTo(lx + 24 * z, ly - 86 * z); ctx.stroke();
    ctx.fillStyle = '#2c313a';
    ctx.fillRect(rx - 5 * z, ry, 10 * z, 26 * z);
    ctx.fillStyle = `rgba(235,240,220,${0.75})`;
    ctx.beginPath(); ctx.arc(rx, ry, 4.4 * z, 0, TAU); ctx.fill();
    const fl = ctx.createRadialGradient(rx, ry, 2, rx, ry, 130 * z);
    fl.addColorStop(0, 'rgba(240,240,215,0.22)');
    fl.addColorStop(1, 'rgba(240,240,215,0)');
    ctx.fillStyle = fl;
    ctx.beginPath(); ctx.arc(rx, ry, 130 * z, 0, TAU); ctx.fill();
  }
  // tablet in chip-chan's hand (finale)
  const c = S._chars ? S._chars.chipchan : null;
  const hc = S._dbg && S._dbg.hands ? S._dbg.hands.chipchan : null;
  if (c && hc && R.tabletGlow > 0.05) {
    const tx = toS(c.x + hc.handR[0] + 6), ty = toY(c.y + hc.handR[1] + 2);
    ctx.save();
    ctx.globalAlpha = R.tabletGlow;
    ctx.fillStyle = '#10141a';
    ctx.fillRect(tx - 13 * z, ty - 20 * z, 26 * z, 38 * z);
    const tg = ctx.createLinearGradient(tx, ty - 20 * z, tx, ty + 18 * z);
    tg.addColorStop(0, `rgba(170,225,245,${0.9 * R.tabletGlow})`);
    tg.addColorStop(1, `rgba(110,170,200,${0.55 * R.tabletGlow})`);
    ctx.fillStyle = tg;
    ctx.fillRect(tx - 10 * z, ty - 17 * z, 20 * z, 32 * z);
    ctx.restore();
  }
  // ankle device — the trap transfers to the new subject
  if (v && hv && R.trap > 0.5) {
    const fx = toS(v.x + hv.footR[0]), fy = toY(v.y + hv.footR[1]);
    ctx.fillStyle = '#2c313a';
    ctx.fillRect(fx - 6 * z, fy - 12 * z, 12 * z, 13 * z);
    if (Math.sin(t * 2.4) > 0) {
      ctx.fillStyle = '#e03434';
      ctx.beginPath(); ctx.arc(fx, fy - 8 * z, 2 * z, 0, TAU); ctx.fill();
    }
  }
}

// ─── phone overlay: he sees his own stream ───
function drawPhoneOverlay(ctx, t, S, R, alpha) {
  if (alpha <= 0.02) return;
  const px = 1360, py = 560, pw = 420, ph = 470;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(4,5,8,0.88)';
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(px, py, pw, ph, 26); } else { ctx.rect(px, py, pw, ph); }
  ctx.fill();
  ctx.strokeStyle = '#242b34'; ctx.lineWidth = 3; ctx.stroke();
  // mini stream: him in the apartment (tripod POV)
  const vx = px + 24, vy = py + 52, vw = pw - 150, vh = ph - 100;
  ctx.fillStyle = '#0c0f13'; ctx.fillRect(vx, vy, vw, vh);
  ctx.fillStyle = '#12161b'; ctx.fillRect(vx, vy, vw, vh * 0.68);
  ctx.fillStyle = '#0a0c0f'; ctx.fillRect(vx, vy + vh * 0.68, vw, vh * 0.32);
  ctx.fillStyle = '#171310'; ctx.fillRect(vx + vw * 0.06, vy + vh * 0.3, vw * 0.2, vh * 0.55);
  ctx.fillStyle = '#3d3a33'; ctx.fillRect(vx + vw * 0.5, vy + vh * 0.82, vw * 0.42, vh * 0.1);
  const stC = { h: 280, seed: 3, sweat: 0.6, tremble: 0.6, speed: 0, vx: 0, gaitPh: 0 };
  ctx.save();
  ctx.translate(vx + vw * 0.34, vy + vh * 0.86);
  ctx.scale(0.115, 0.115);
  drawStick(ctx, stC, R.doorShut > 0.5 ? P.stare : P.walk, PAL.hero, t);
  ctx.restore();
  if (Math.sin(t * 2.6) > -0.2) {
    ctx.fillStyle = '#e03434';
    ctx.beginPath(); ctx.arc(vx + vw - 12, vy + 12, 4.4, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#9fb6c9'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
  ctx.fillText('LIVE', vx + 8, vy + 16);
  drawChatPanel(ctx, px + pw - 116, vy, px + pw - 14, vy + vh, CHAT2, t, 46, 1);
  ctx.restore();
}

// ─── stream title lower-third (the reveal) ───
function drawTitleChange(ctx, t, R, alpha) {
  if (alpha <= 0.02) return;
  const y = 830;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(4,5,8,0.82)';
  ctx.fillRect(0, y, W, 66);
  ctx.fillStyle = '#d93434';
  ctx.fillRect(0, y, 6, 66);
  ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = '#e5e0d1';
  ctx.fillText('24/7 SLEEP STREAM — DAY 1 (NEW SUBJECT)', 960, y + 42);
  ctx.restore();
}

// ─── world ───
function drawWorld(ctx, t, S, R) {
  const shots = S.shots;
  let cam = { cx: shots[0][1], cy: shots[0][2], z: shots[0][3] };
  for (let i = 0; i < shots.length; i++) {
    if (t >= shots[i][0]) {
      const drift = 8 * i, zg = 1 + 0.012 * i;
      cam = { cx: shots[i][1] + drift, cy: shots[i][2], z: shots[i][3] * zg };
    }
  }
  S._dbg.cam = cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  if (R.scene < 0.5) drawViewerRoom(ctx, t, S, R, toS, toY, cam.z);
  else { drawHall(ctx, t, S, R, toS, toY, cam.z); drawApartment(ctx, t, S, R, toS, toY, cam.z); }

  const order = Object.keys(S.chars).sort((a, b) => (a === 'viewer' ? 1 : 0) - (b === 'viewer' ? 1 : 0));
  for (const name of order) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PAL[c.pal] || PAL.hero;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }
  drawProps(ctx, t, S, R, toS, toY, cam.z);
}

// ─── frame composer ───
function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = {
    scene: kfStep(S.scene, t, 0),
    screenMode: kfVal(S.screenMode, t, 0),
    volUp: kfVal(S.volUp, t, 0),
    whisper: kfVal(S.whisper, t, 0),
    dox: kfVal(S.dox, t, 0),
    gear: kfVal(S.gear, t, 0),
    flicker: kfVal(S.flicker, t, 0),
    doorAjar: kfVal(S.doorAjar, t, 0),
    doorShut: kfVal(S.doorShut, t, 0),
    phoneUp: kfVal(S.phoneUp, t, 0),
    recLight: kfVal(S.recLight, t, 0),
    spot: kfVal(S.spot, t, 0),
    speaker: kfVal(S.speaker, t, 0),
    newTitle: kfVal(S.newTitle, t, 0),
    trap: kfVal(S.trap, t, 0),
    timelapse: kfVal(S.timelapse, t, 0),
    tabletGlow: kfVal(S.tabletGlow, t, 0),
  };
  const chars = {};
  for (const name of Object.keys(S.chars)) {
    const c = S.chars[name];
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    const x = kfValSmooth(c.xk, t, c.x0 || 0);
    const y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const px = kfValSmooth(c.xk, t - 0.05, x), py = kfValSmooth(c.yk, t - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = require('./rig.js').gaitPhase(c, S.duration, S.fps || 30);
    chars[name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: require('./rig.js').gaitPhAt(c._gp, t),
      pose: poseAt(c.kfs, t),
      acc: c.acc, pal: c.pal || 'hero',
      noStep: !!c.noStep,
      tremble: kfVal(c.tremble, t, 0),
      sweat: kfVal(c.sweat, t, 0),
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  // grades
  ctx.fillStyle = 'rgba(5,8,14,0.16)'; ctx.fillRect(0, 0, W, H);
  if (R.scene < 0.5) {
    ctx.fillStyle = `rgba(70,110,160,${0.05 + 0.02 * Math.sin(t * 0.9)})`;
    ctx.fillRect(0, 0, W, H);
  } else if (R.timelapse > 0.02) {
    const pulse = 0.5 + 0.5 * Math.sin((t - 300) * 0.55);
    ctx.fillStyle = `rgba(235,190,120,${0.05 * pulse * R.timelapse})`;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(40,70,120,${0.07 * (1 - pulse) * R.timelapse})`;
    ctx.fillRect(0, 0, W, H);
  } else if (R.speaker > 0.02) {
    ctx.fillStyle = `rgba(190,120,60,${0.06 * R.speaker})`;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = 'rgba(70,90,110,0.05)';
    ctx.fillRect(0, 0, W, H);
  }
  // grain
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(210,225,235,0.04)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  // vignette
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,6,0.52)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // overlays
  drawPhoneOverlay(ctx, t, S, R, R.phoneUp);
  drawTitleChange(ctx, t, R, R.newTitle);
  // timelapse edge chat
  if (R.timelapse > 0.3) {
    drawChatPanel(ctx, 1580, 470, 1890, 780, CHAT2, t, 22, 0.4 * R.timelapse);
  }
  // whisper caption styling handled by captions; speaker emphasis:
  // fx
  for (const f of S.fx || []) {
    if (f.type === 'glitch' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d, amt = Math.sin(Math.PI * p);
      const g2 = mulberry32(Math.floor(t * 60) * 17 + 3);
      const n = Math.round(4 + 8 * amt);
      for (let i = 0; i < n; i++) {
        const sy = g2() * H, sh2 = 8 + g2() * 42, off = (g2() - 0.5) * 90 * amt;
        try {
          const img = ctx.getImageData(0, sy, W, Math.min(sh2, H - sy));
          ctx.putImageData(img, off, sy);
        } catch (e) {}
      }
      ctx.fillStyle = `rgba(150,200,160,${0.05 * amt})`; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(230,245,235,0.09)';
      for (let i = 0; i < 220 * amt; i++) ctx.fillRect(g2() * W, g2() * H, 2.4, 2.4);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,250,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // captions
  ctx.textAlign = 'center';
  for (const c0 of S.captions) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      ctx.font = '26px Arial';
      ctx.fillStyle = c.col || '#cfd4c9';
      ctx.globalAlpha = a * 0.92;
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
      ctx.fillText(c.txt, 960, 1006);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  // chapter cards
  for (const ch0 of S.chapters) {
    const ch = Array.isArray(ch0) ? { t: ch0[0], txt: ch0[1], sub: ch0[2], d: ch0[3], red: ch0[4], noHead: ch0[5] } : ch0;
    if (t >= ch.t && t < ch.t + (ch.d || 3.4)) {
      const p = clamp((t - ch.t) / 0.5, 0, 1);
      const out = clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1);
      ctx.fillStyle = ch.noHead ? `rgba(2,3,4,${0.94 * Math.min(1, p * 1.6) * out})` : `rgba(2,3,4,${0.55 * p * out})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = p;
      let fs = ch.noHead ? 62 : 46;
      ctx.font = `bold ${fs}px Arial`;
      while (fs > 24 && ctx.measureText(ch.txt).width > W * 0.86) { fs -= 3; ctx.font = `bold ${fs}px Arial`; }
      ctx.fillStyle = ch.red ? '#d93434' : '#e5e0d1';
      ctx.fillText(ch.txt, 960, ch.noHead ? 512 : 470);
      if (ch.sub) {
        let fs2 = 27;
        ctx.font = `${fs2}px Arial`;
        while (fs2 > 15 && ctx.measureText(ch.sub).width > W * 0.86) { fs2 -= 2; ctx.font = `${fs2}px Arial`; }
        ctx.fillStyle = '#8d968f';
        ctx.fillText(ch.sub, 960, ch.noHead ? 568 : 522);
      }
      ctx.globalAlpha = 1;
    }
  }
  // iris
  for (const f of S.fx || []) {
    if (f.type === 'iris' && t >= f.t && t < f.t + f.d) {
      const p = f.close ? clamp((t - f.t) / f.d, 0, 1) : 1 - clamp((t - f.t) / f.d, 0, 1);
      const rr2 = p * 1300;
      ctx.fillStyle = '#020304';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(960, 540, Math.max(1, rr2), 0, TAU, true);
      ctx.fill('evenodd');
    }
  }
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
