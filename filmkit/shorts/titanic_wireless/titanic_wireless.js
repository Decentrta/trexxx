'use strict';
// shorts/titanic_wireless/titanic_wireless.js — On Watch ep 1: the Titanic wireless operator.
// Built from SHOTPLAN.md (approved 14 Dec 2026), CAST.md and filmkit/refs/. Section 0 (COLD OPEN)
// fully built to the human's notes; later sections are placeholders until their batches are approved.
//
//   node titanic_wireless.js check            whole film + every guard
//   node titanic_wireless.js still deep 2,9   stills to out/
//   node titanic_wireless.js video deep --draft   rough cut before the voice clips exist

const NAME = 'titanic_wireless';
const U = require('../../util.js');
const TL = require('../../timeline.js');
const EN = require('../../engine.js');
const R = require('../../rig2.js');
const PE = require('../../people.js');
const PR = require('../../props.js');

const narration = require('./narration.json');
const cdur = (() => { try { return require('./vcdur.json'); } catch (e) { return null; } })();
const T = TL.build({ narration, cdur, tails: 3, lastTail: 5 });

// ── 2. cast (CAST.md) ──
const MARCONI = { top: '#1d2740', bottomColor: '#1d2740', buttons: '#c9a64a', jacket: 0.14,
  collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', hat: 'none', facialHair: 'none',
  accessories: ['headset'], headsetColor: '#2b2e36' };
const phillips = R.character({ id: 'phillips', look: { ...MARCONI, hair: '#2e231c', hairStyle: 'sidepart', skin: R.SKINS[1] }, build: 'slim', proportions: 'explainer' });
const bride = R.character({ id: 'bride', look: { ...MARCONI, hair: '#5a4030', hairStyle: 'short', skin: R.SKINS[0] }, build: 'slim', proportions: 'explainer' });
const evans = R.character({ id: 'evans', look: { ...MARCONI, tie: '#3a3a40', hair: '#3a2a20', hairStyle: 'short', skin: R.SKINS[1], accessories: [] }, build: 'average', proportions: 'explainer' });

const KEY = PR.load('morse_key'), MAGGIE = PR.load('magnetic_detector'), TUNER = PR.load('multiple_tuner');

// ── places (CAST.md §4) ──
const MP = { wall: '#6b3a22', wain: '#4a2817', floor: '#3a2a1e', desk: '#5a3320', lamp: '#ffb862', paper: '#efe6cf', ink: '#2a2018' };
const CP = { wall: '#4d5854', wain: '#39433f', floor: '#2e3531', desk: '#4a4038', lamp: '#d8cfa8' };
const WOOD = '#4a3226';

// ── 3. reusable pieces ──
function glow(ctx, x, y, r, col, a) {
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function headphones(ctx, x, y, s, ang = 0, col = '#2e333d') {           // s = px per metre; band ~0.17 m
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(3, 0.024 * s); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0.02 * s, 0.085 * s, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
  ctx.fillStyle = col;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 0.082 * s, 0.055 * s, 0.034 * s, 0.044 * s, side * 0.15, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#4a4f5a';
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 0.082 * s, 0.055 * s, 0.018 * s, 0.026 * s, side * 0.15, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function clockFace(ctx, x, y, r, h, m) {
  ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241c14'; ctx.lineWidth = r * 0.14; ctx.stroke();
  ctx.strokeStyle = '#241c14'; ctx.lineCap = 'round';
  const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2 - Math.PI / 2, ma = m / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * r * 0.5, y + Math.sin(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ma) * r * 0.78, y + Math.sin(ma) * r * 0.78); ctx.stroke();
}
function porthole(ctx, x, y, r) {
  ctx.fillStyle = '#1a222e'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4e8';
  for (let i = 0; i < 5; i++) { const a = U.hash(i * 7.3) * Math.PI * 2, rr = U.hash(i * 3.1) * r * 0.7; ctx.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2.5, 2.5); }
  ctx.strokeStyle = '#8a9298'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.arc(x, y, r * 1.06, 0, Math.PI * 2); ctx.stroke();
}
function pigeonholes(ctx, x, y, w, h, cols, rows, paper) {
  ctx.fillStyle = '#3c2214'; ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  const cw = w / cols, ch = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.fillStyle = '#2a180e'; ctx.fillRect(x + i * cw, y + j * ch, cw - 4, ch - 4);
    if (paper && U.hash(i * 13.7 + j * 5.1) > 0.35) { ctx.fillStyle = MP.paper; ctx.fillRect(x + i * cw + 5, y + j * ch + 5, cw - 16, ch - 18); }
  }
}
function bunk(ctx, x, bedY, w, floorY, col) {                          // bed platform ON the floor, legs reach it
  const legH = floorY - bedY;
  ctx.fillStyle = U.shade(col, 0.7);
  ctx.fillRect(x + 8, bedY, 12, legH); ctx.fillRect(x + w - 20, bedY, 12, legH);
  ctx.fillStyle = col; ctx.fillRect(x, bedY - 22, w, 22);
  ctx.fillStyle = '#d8d2c2'; ctx.fillRect(x + 8, bedY - 38, w * 0.22, 18);
  ctx.fillStyle = '#5f4e3d'; ctx.fillRect(x + w * 0.3, bedY - 36, w * 0.62, 16);
}
// a real desk: top surface with depth, near edge, legs; equipment drawn on the top by the caller
function deskReal(ctx, cx, wpx, floorY, s, col) {
  const topY = floorY - 0.76 * s, depth = 0.5 * s;
  ctx.fillStyle = U.shade(col, 1.4);
  ctx.beginPath(); ctx.moveTo(cx - wpx / 2, topY); ctx.lineTo(cx + wpx / 2, topY);
  ctx.lineTo(cx + wpx / 2 - 24, topY + depth); ctx.lineTo(cx - wpx / 2 + 24, topY + depth); ctx.closePath(); ctx.fill();
  ctx.fillStyle = U.shade(col, 0.8); ctx.fillRect(cx - wpx / 2 + 24, topY + depth, wpx - 48, 12);
  ctx.fillStyle = U.shade(col, 0.62);
  const legTop = topY + depth * 0.45, legH = floorY - legTop;
  ctx.fillRect(cx - wpx / 2 + 30, legTop, 0.07 * s, legH);
  ctx.fillRect(cx + wpx / 2 - 30 - 0.07 * s, legTop, 0.07 * s, legH);
  return topY;
}
function chair(ctx, x, floorY, s, col = WOOD) {                        // drawn BEFORE the figure (behind it)
  const seatY = floorY - 0.45 * s, w = 0.42 * s;
  ctx.fillStyle = U.shade(col, 0.7);
  ctx.fillRect(x - w / 2 + 6, seatY, 0.05 * s, floorY - seatY);
  ctx.fillRect(x + w / 2 - 6 - 0.05 * s, seatY, 0.05 * s, floorY - seatY);
  ctx.fillStyle = col; ctx.fillRect(x - w / 2, seatY - 0.05 * s, w, 0.07 * s);
  ctx.fillStyle = U.shade(col, 1.15); ctx.fillRect(x - w / 2 + 4, seatY - 0.36 * s, w - 8, 0.1 * s);
  ctx.fillStyle = col; ctx.fillRect(x - w / 2 + 6, seatY - 0.36 * s, 0.045 * s, 0.36 * s);
  ctx.fillRect(x + w / 2 - 6 - 0.045 * s, seatY - 0.36 * s, 0.045 * s, 0.36 * s);
  return seatY;
}
// the Morse key with its lever animated: base + pillar + terminals from the spec, lever + knob by hand
function keyAt(ctx, SC, x, y, press = 0) {
  SC.draw(ctx, KEY, { at: [x, y], only: ['base', 'pillar', 'terminal1', 'terminal2'] });
  const s = SC.pxPerM, px = x + 0.2 * s, py = y - 0.05 * s, th = -press * 0.12;
  const end = [0.03 - 0.2, 0.056 - 0.05], far = [0.27 - 0.2, 0.048 - 0.05];
  const rot = p => [p[0] * Math.cos(th) - p[1] * Math.sin(th), p[0] * Math.sin(th) + p[1] * Math.cos(th)];
  const k2 = rot(end), f2 = rot(far);
  ctx.strokeStyle = '#c9a64a'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, 0.014 * s);
  ctx.beginPath(); ctx.moveTo(px + f2[0] * s, py + f2[1] * s); ctx.lineTo(px + k2[0] * s, py + k2[1] * s); ctx.stroke();
  ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(px + k2[0] * s, py + k2[1] * s, Math.max(3, 0.016 * s), 0, Math.PI * 2); ctx.fill();
}
// a seated operator: k from the scene scale, seated figure inside the G2 band; s = px per metre
function operator(nc, C, lt, opt) {
  const s = opt.s, k = 1.73 * s / 300, M = R.motion({ x: opt.x, y: opt.y, k, yaw: opt.yaw != null ? opt.yaw : 160,
    pose: opt.pose, face: opt.face, seat: [opt.x, opt.y - 0.45 * s], lookAt: opt.lookAt });
  return PE.figure(nc, C, lt, M, { name: opt.name || C.id, framing: opt.framing || 'wide' });
}
function hookWithPhones(ctx, x, y, s, ang, col) {                      // bracket + phones hanging from it
  ctx.fillStyle = '#33383d'; ctx.fillRect(x - 0.02 * s, y - 0.06 * s, 0.04 * s, 0.05 * s);
  ctx.strokeStyle = '#33383d'; ctx.lineWidth = Math.max(3, 0.016 * s); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y - 0.055 * s, 0.032 * s, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  headphones(ctx, x, y + 0.1 * s, s, ang, col);
}
function marconiWall(fc, W) {
  fc.fillStyle = MP.wall; fc.fillRect(0, 0, W, 620);
  fc.fillStyle = MP.wain; fc.fillRect(0, 620, W, 160);
  fc.fillStyle = '#241408'; fc.fillRect(0, 776, W, 10);
  glow(fc, 480, 200, 560, 'rgba(255,184,98,0.30)', 0.9);
}
function cabinWall(fc, W, H, cx = 700) {
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, W, 600);
  fc.fillStyle = CP.wain; fc.fillRect(0, 600, W, 150);
  glow(fc, cx, 210, 520, 'rgba(216,207,168,0.30)', 0.9);
}

// ── 4. section 0 shot functions (COLD OPEN) ──
const DESKC = { id: 'deskC', cx: 960, yFar: 590, yNear: 830, wFar: 1750, wNear: 2200 };       // conv 0.20
function shKeyClose(db, st, t, X) {                                            // SH01: the key fills the frame, three taps
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#1a1008');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#241408'; fc.fillRect(0, 0, X.W, 560);
  fc.fillStyle = '#180d05'; fc.fillRect(0, 560, X.W, X.H - 560);
  glow(fc, 960, 160, 760, 'rgba(255,190,110,0.75)', 1);
  glow(fc, 700, 260, 420, 'rgba(255,214,150,0.5)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, DESKC, '#8a5530', { cols: 7, rows: 3, col: 'rgba(30,16,6,0.45)', lw: 4 });
  D.drawPlaneLip(mc, DESKC, 26, '#3a2212');
  const SC = PR.scene({ pxPerM: 2600, x0: 0, baseY: 712 });
  const press = Math.min(1, U.bump(lt, 0.25, 0.55, 0.1) + U.bump(lt, 0.9, 1.2, 0.1) + U.bump(lt, 2.05, 2.4, 0.1));
  keyAt(mc, SC, 960 - 0.145 * 2600, 712, press);
  glow(mc, 960, 560, 620, 'rgba(255,184,98,0.30)', 0.8 + 0.08 * U.noise(lt * 7));
  headphones(mc, 290, 680, 1200, 0.05, '#262a33');
  const nc = D.layerCtx(db, D.NEAR);
  glow(nc, 960, 240, 900, 'rgba(255,190,110,0.14)', 1);
  return { planes: [DESKC] };
}
const FLOORM = { id: 'mfloor', cx: 960, yFar: 660, yNear: 1000, wFar: 1500, wNear: 2350 };    // conv 0.36
function shPhillipsDesk(db, st, t, X) {                                        // SH02: pull back, Phillips back to camera
  const D = X.depth, lt = st.lt, s = 200;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  pigeonholes(fc, 130, 240, 380, 250, 4, 3, true);
  clockFace(fc, 1520, 320, 74, 11, 0);
  glow(fc, 1520, 320, 240, 'rgba(255,214,150,0.30)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(mc, 880, 2.1 * s, 880, s, MP.desk);
  keyAt(mc, SC, 940, topY + 0.2 * s);
  for (let i = 0; i < 7; i++) { const y = topY + 0.28 * s - i * 9; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(660, y, 190 - i * 8, 8); }
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 880, 880, s);
  operator(nc, phillips, lt, { x: 880, y: 880, s, yaw: 178,
    pose: [[0, 'write'], [0.7, 'write', { elN: 76 }], [1.4, 'write', { elN: 70 }], [2.1, 'write', { elN: 76 }]],
    face: 'focus' });
  D.contactShadow(nc, 880, 884, 220, 20);
  return { planes: [FLOORM] };
}
const FLMID = { id: 'flL', cx: 480, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 };         // conv 0.34
const FLR = { id: 'flR', cx: 1440, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 };
function shSplit(db, st, t, X) {                                               // SH03: Titanic warm / Californian dim, smaller
  const D = X.depth, lt = st.lt, s = 150;
  D.fillBackground(db, '#101418');
  const fc = D.layerCtx(db, D.FAR);
  fc.save(); fc.beginPath(); fc.rect(0, 0, 960, X.H); fc.clip(); marconiWall(fc, 960); fc.restore();
  fc.save(); fc.beginPath(); fc.rect(960, 0, 960, X.H); fc.clip(); cabinWall(fc, 960, X.H, 1400); fc.restore();
  fc.fillStyle = '#05070a'; fc.fillRect(948, 0, 24, X.H);
  fc.fillStyle = '#8a6a3a'; fc.fillRect(957, 0, 6, X.H);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLMID, MP.floor, { cols: 5, rows: 4, col: 'rgba(20,10,4,0.35)', lw: 3 });
  D.drawPlane(mc, FLR, CP.floor, { cols: 5, rows: 4, col: 'rgba(10,14,12,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topL = deskReal(mc, 430, 1.7 * s, 880, s, MP.desk);
  keyAt(mc, SC, 500, topL + 0.18 * s);
  const topR = deskReal(mc, 1430, 1.15 * s, 880, s, CP.desk);
  keyAt(mc, SC, 1462, topR + 0.18 * s);
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 430, 880, s);
  operator(nc, phillips, lt, { x: 430, y: 880, s, yaw: 168, pose: 'sit', face: 'annoyed', name: 'phillips split' });
  chair(nc, 1430, 880, s);
  operator(nc, evans, lt, { x: 1430, y: 880, s, yaw: 12, pose: 'sit', face: 'neutral', name: 'evans split' });
  nc.save(); nc.beginPath(); nc.rect(960, 0, 960, X.H); nc.clip();
  nc.fillStyle = 'rgba(4,7,11,0.30)'; nc.fillRect(960, 0, 960, X.H); nc.restore();
  for (let i = 0; i < 12; i++) {                                              // the warning's dots travel right → left
    const p = ((lt * 0.35 + i / 12) % 1), x = 1430 - p * 950, a = 0.9 * Math.sin(Math.PI * p);
    nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 470 + Math.sin(i * 2.4) * 5, 4.5, 0, Math.PI * 2); nc.fill();
  }
  return { planes: [FLMID, FLR] };
}
const FLC = { id: 'cfl', cx: 960, yFar: 660, yNear: 1000, wFar: 1450, wNear: 2300 };         // conv 0.37
function shEvansTired(db, st, t, X) {                                          // SH04: Evans tired at his desk, clock 11:30
  const D = X.depth, lt = st.lt, s = 200;
  D.fillBackground(db, CP.wall);
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 820);
  porthole(fc, 1640, 300, 88);
  clockFace(fc, 700, 300, 92, 11, 30 + (lt > 1.2 ? 1 : 0));
  glow(fc, 700, 300, 240, 'rgba(216,207,168,0.30)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  bunk(mc, 110, 600, 340, 720, '#39413e');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(mc, 850, 1.9 * s, 880, s, CP.desk);
  keyAt(mc, SC, 760, topY + 0.2 * s);
  SC.draw(mc, MAGGIE, { at: [920, topY + 0.2 * s] });
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 1080, 880, s);
  operator(nc, evans, lt, { x: 1080, y: 880, s, yaw: 55, pose: [[0, 'tired'], [2.6, 'sitBack']],
    face: [[0, 'tired'], [1.6, 'tired', { lid: 0.75 }], [2.0, 'tired']], name: 'evans tired' });
  D.contactShadow(nc, 1080, 884, 230, 20);
  return { planes: [FLC] };
}
function shHeadphonesHook(db, st, t, X) {                                      // SH05: CLOSE — hands hang the phones
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#232b27');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, X.W, X.H);
  glow(fc, 1150, 220, 640, 'rgba(216,207,168,0.5)', 1);
  const mc = D.layerCtx(db, D.MID);
  mc.fillStyle = '#5d4a34'; mc.fillRect(430, 470, 1060, 34);                   // the shelf board
  mc.fillStyle = '#443620'; mc.fillRect(430, 500, 1060, 12);
  mc.fillStyle = '#3a2e1e'; mc.fillRect(470, 508, 26, 90); mc.fillRect(1424, 508, 26, 90);
  const nc = D.layerCtx(db, D.NEAR);
  const lift = U.ease.out(U.ramp(lt, 0.05, 0.75)), yPh = 720 - lift * 235;
  const ang = lt > 0.8 ? 0.14 * Math.sin((lt - 0.8) * 3.4) * Math.exp(-(lt - 0.8) * 0.5) : 0;
  hookWithPhones(nc, 1150, 528, 1400, ang, '#262b34');
  if (lt < 1.5) {                                                             // the hands: grip, lift, let go, withdraw
    const out = U.ramp(lt, 0.95, 1.45), a = 1 - out, dy = out * 300;
    nc.save(); nc.globalAlpha = Math.max(0, a);
    for (const side of [-1, 1]) {
      const hx = 1150 + side * 112 - out * side * 30, hy = yPh - 26 + dy;
      nc.fillStyle = '#d6a47c'; nc.strokeStyle = '#8d5a3b'; nc.lineWidth = 4;
      nc.beginPath(); nc.roundRect(hx - 36, hy - 20, 72, 96, 26); nc.fill(); nc.stroke();
      for (let f = 0; f < 3; f++) { nc.beginPath(); nc.roundRect(hx - 30 + f * 22, hy - 44, 18, 34, 9); nc.fill(); nc.stroke(); }
      nc.beginPath(); nc.roundRect(hx - side * 48, hy + 6, 26, 46, 12); nc.fill(); nc.stroke();
    }
    nc.restore();
  }
  return { planes: [DESKC] };
}
function shEmptyCabin(db, st, t, X, dim = 0) {                                 // SH06/SH07: the cabin, phones on the hook
  const D = X.depth, lt = st.lt, s = 170;
  D.fillBackground(db, '#1b211e');
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 960);
  porthole(fc, 300, 290, 80);
  glow(fc, 1150, 240, 460, `rgba(216,207,168,${(0.5 * (1 - dim)).toFixed(3)})`, 0.95);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  bunk(mc, 1270, 610, 380, 740, '#39413e');
  mc.fillStyle = '#5d4a34'; mc.fillRect(1030, 470, 240, 26);
  mc.fillStyle = '#443620'; mc.fillRect(1030, 494, 240, 10);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(mc, 720, 1.5 * s, 880, s, CP.desk);
  keyAt(mc, SC, 650, topY + 0.2 * s);
  SC.draw(mc, MAGGIE, { at: [790, topY + 0.2 * s] });
  const nc = D.layerCtx(db, D.NEAR);
  hookWithPhones(nc, 1150, 528, 1000, 0.06 * Math.sin(lt * 2.4), '#262b34');
  for (let i = 0; i < 8; i++) {                                               // the dots that never arrive
    const p = 0.15 + (i / 8) * 0.75, x = 500 + p * 620, a = (1 - U.ramp(lt, 0.4, 2.4)) * (1 - p) * 0.85;
    if (a > 0.02) { nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 430 + Math.sin(i * 3.3) * 8, 4, 0, Math.PI * 2); nc.fill(); }
  }
  if (dim > 0) { nc.save(); nc.globalAlpha = dim; nc.fillStyle = '#04060c'; nc.fillRect(0, 0, X.W, X.H); nc.restore(); }
  return { planes: [FLC] };
}
function shCabinDots(db, st, t, X) { return shEmptyCabin(db, st, t, X, 0); }
function shLampDims(db, st, t, X) { return shEmptyCabin(db, st, t, X, 0.72 * U.ramp(st.lt, 0.25, 2.0)); }

// ── placeholders for sections 1–8 (built one per approved batch) ──
const PLHP = { id: 'plh', cx: 960, yFar: 620, yNear: 1000, wFar: 1500, wNear: 2300 };
function placeholder(n) {
  return function (db, st, t, X) {
    const D = X.depth;
    D.fillBackground(db, '#0d1424');
    const fc = D.layerCtx(db, D.FAR);
    fc.fillStyle = '#111a2c'; fc.fillRect(0, 0, X.W, X.H);
    const mc = D.layerCtx(db, D.MID);
    D.drawPlane(mc, PLHP, '#16233a', { cols: 10, rows: 5, col: 'rgba(6,10,20,0.4)', lw: 3 });
    X.tx.label(mc, 'ph' + n, 'SECTION ' + (n + 1) + ' — BUILDS AFTER YOUR NOTES', 960, 500, 44, '#8fa3c8', 0.9, 'center');
    const nc = D.layerCtx(db, D.NEAR);
    D.block3D(nc, PLHP, 0.5, 0.42, '#1d2740', 260);
    return { planes: [PLHP] };
  };
}

// ── 5. THE shot table ──
const SHOTS = [
  [ { place: 'A', depth: shKeyClose },
    { at: /^That was the reply/, place: 'A', depth: shPhillipsDesk },
    { at: /^It answered a friendly/, place: 'B', depth: shSplit },
    { at: /^By half past eleven/, place: 'C', depth: shEvansTired },
    { at: /^He took his headphones/, place: 'D', depth: shHeadphonesHook },
    { at: /^That night, the Titanic/, place: 'C', depth: shCabinDots },
    { at: /^He never heard it/, place: 'C', depth: shLampDims } ],
  [ { place: 'E', depth: placeholder(1), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'F', depth: placeholder(2), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'G', depth: placeholder(3), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'H', depth: placeholder(4), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'J', depth: placeholder(5), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'K', depth: placeholder(6), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'L', depth: placeholder(7), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'M', depth: placeholder(8), hold: 'placeholder — builds after the section 0 notes' } ],
];
const S = TL.shots(T, SHOTS);

// ── 6. overlays: one card (the date); no section chips, no title card ──
const CARDS = [
  { at: /^That was the reply/, kind: 'small', txt: '14 APRIL 1912' },
];
function overlays(ctx, st, t, X) {
  X.tx.cards(ctx, X.T, t, CARDS);
}
function post(ctx, st, t, X) {
  for (let i = 1; i < X.T.SEC.length; i++) { const bt = X.T.SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.3 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, X.W, X.H); } }
  const vg = ctx.createRadialGradient(X.W / 2, X.H / 2, 540, X.W / 2, X.H / 2, 1300);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${X.deep ? 0.34 : 0.2})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, X.W, X.H);
}
// ── 7. sound, locked to the words ──
function sound(AU, T) {
  const sy = AU.synth(T, { seed: 1912 });
  sy.bed({ hum: t => (T.sceneAt(t) === 0 ? 0.28 : 0.16), rumble: () => 0.16, air: t => (T.sceneAt(t) === 0 ? 0.12 : 0.2) });
  const shut = T.cueAt(/^"Shut up/);
  for (let i = 0; i < 3; i++) sy.tick(shut + 0.2 + i * 0.62, 0.1);
  sy.swish(T.cueAt(/^It answered a friendly/, -0.2), 0.5, 0.08);
  sy.swish(T.cueAt(/^He took his headphones/, 0.2), 0.4, 0.06);
  sy.breaths();
  return sy.finish();
}

function make(createCanvas) {
  return EN.episode({ name: NAME, T, S, createCanvas, overlays, post, sound,
    factStatus: 'CONFIRMED: F01–F32 sourced to the US Senate and British Wreck Commissioner inquiries (titanicinquiry.org) and the British Report; ages per CAST.md\nHEDGED: costume estimates in CAST.md (est.), ship part estimates marked est in refs/, F14 unquoted phrasing\nNOT SHOWN: the sinking, people in the water, ice striking the ship, injuries' });
}
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
