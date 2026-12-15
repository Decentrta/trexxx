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
const cottam = R.character({ id: 'cottam', look: { ...MARCONI, top: '#f2efe6', jacket: 0, vest: '#2a2c36', buttons: null, hair: '#3b2c22', hairStyle: 'sidepart', accessories: ['headset'] }, build: 'slim', proportions: 'explainer' });

const KEY = PR.load('morse_key'), MAGGIE = PR.load('magnetic_detector'), TUNER = PR.load('multiple_tuner');
const TIT = PR.load('titanic'), CARP = PR.load('carpathia'), CAL = PR.load('californian');
const partX = (spec, id) => { const p = spec.parts.find(q => q.id === id); let a = 1e9, b = -1e9;
  for (const [x] of p.pts) { a = Math.min(a, x); b = Math.max(b, x); } return [(a + b) / 2, a, b]; };
const SUITE_X = 173;    // boat deck, officers' deckhouse just AFT of the forward (first) funnel — The Shipbuilder 1911 boat deck plan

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
function headphonesFlat(ctx, x, y, s, ang = 0, col = '#262a33') {       // lying on the desk, seen from camera height
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(3, 0.02 * s); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, 0, 0.085 * s, 0.018 * s, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();   // band, low and flat
  ctx.fillStyle = col;
  for (const g of [-1, 1]) { const ex = 0.078 * s * Math.cos(Math.PI * 1.12) * -g, ey = 0.012 * s;
    ctx.beginPath(); ctx.ellipse(ex, ey, 0.05 * s, 0.016 * s, 0, 0, Math.PI * 2); ctx.fill(); }             // earcups: flattened ovals on the desk
  ctx.fillStyle = '#4a4f5a';
  for (const g of [-1, 1]) { const ex = 0.078 * s * Math.cos(Math.PI * 1.12) * -g, ey = 0.012 * s;
    ctx.beginPath(); ctx.ellipse(ex, ey, 0.026 * s, 0.008 * s, 0, 0, Math.PI * 2); ctx.fill(); }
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
function deskReal(ctx, cx, wpx, floorY, s, col, panel = false) {
  const topY = floorY - 0.76 * s, depth = 0.5 * s;
  ctx.fillStyle = U.shade(col, 1.4);
  ctx.beginPath(); ctx.moveTo(cx - wpx / 2, topY); ctx.lineTo(cx + wpx / 2, topY);
  ctx.lineTo(cx + wpx / 2 - 24, topY + depth); ctx.lineTo(cx - wpx / 2 + 24, topY + depth); ctx.closePath(); ctx.fill();
  ctx.fillStyle = U.shade(col, 0.8); ctx.fillRect(cx - wpx / 2 + 24, topY + depth, wpx - 48, 12);
  if (panel) {                                                                 // closed front: hides the legs behind it
    ctx.fillStyle = col; ctx.fillRect(cx - wpx / 2 + 24, topY + depth + 10, wpx - 48, floorY - topY - depth - 10);
    ctx.fillStyle = U.shade(col, 0.72); ctx.fillRect(cx - wpx / 2 + 24, topY + depth + 10, 10, floorY - topY - depth - 10);
    ctx.fillRect(cx + wpx / 2 - 34, topY + depth + 10, 10, floorY - topY - depth - 10);
    return topY;
  }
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
// the Morse key with its lever animated. Pivot = the TOP of the pillar part (x 0.2025, y 0.05 m);
// a full press rotates the lever 0.029 rad: the knob end drops ~5 mm onto the contact, the back end
// rises ~2 mm. Base, pillar and terminals come from refs/morse_key.json; close shots add the posts'
// bodies and a short wire, and let the brass catch the lamp.
function keyAt(ctx, SC, x, y, press = 0, opt = {}) {
  const s = SC.pxPerM, close = s > 1000;
  SC.draw(ctx, KEY, { at: [x, y], only: ['base', 'pivot', 'terminal'] });      // roles: base + the pillar + both terminals
  if (close) {
    ctx.fillStyle = 'rgba(255,232,170,0.5)';                                   // a small brass contact under the knob
    ctx.fillRect(x + 0.043 * s, y - 0.03 * s, 0.012 * s, 0.009 * s);
    if (opt.wire !== false) {
      ctx.strokeStyle = '#3a3230'; ctx.lineWidth = Math.max(2, 0.004 * s); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 0.28 * s, y - 0.032 * s);                 // a short wire leaves the back
      ctx.quadraticCurveTo(x + 0.315 * s, y - 0.03 * s, x + 0.318 * s, y - 0.008 * s); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(46,22,8,0.5)'; ctx.lineWidth = 3;                   // base wood grain
    for (let i = 1; i < 4; i++) { const gy = y - i * 0.0055 * s; ctx.beginPath(); ctx.moveTo(x + 0.015 * s, gy); ctx.lineTo(x + 0.275 * s, gy); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,232,170,0.4)';                                    // lamp catching the pillar's top edge
    ctx.fillRect(x + 0.19 * s, y - 0.051 * s, 0.025 * s, 0.003 * s);
  }
  const px = x + 0.2025 * s, py = y - 0.05 * s, th = -0.029 * press;
  const end = [0.03 - 0.2025, 0.056 - 0.05], far = [0.27 - 0.2025, 0.048 - 0.05];
  const rot = p => [p[0] * Math.cos(th) - p[1] * Math.sin(th), p[0] * Math.sin(th) + p[1] * Math.cos(th)];
  const k2 = rot(end), f2 = rot(far);
  ctx.strokeStyle = '#c9a64a'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, 0.014 * s);
  ctx.beginPath(); ctx.moveTo(px + f2[0] * s, py + f2[1] * s); ctx.lineTo(px + k2[0] * s, py + k2[1] * s); ctx.stroke();
  if (close) { ctx.strokeStyle = 'rgba(255,236,180,0.7)'; ctx.lineWidth = Math.max(1.5, 0.004 * s);
    ctx.beginPath(); ctx.moveTo(px + f2[0] * s, py + (f2[1] - 0.004) * s); ctx.lineTo(px + k2[0] * s, py + (k2[1] - 0.004) * s); ctx.stroke(); }
  ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(px + k2[0] * s, py + k2[1] * s, Math.max(3, 0.015 * s), 0, Math.PI * 2); ctx.fill();
  if (close) { ctx.fillStyle = 'rgba(255,240,200,0.4)';
    ctx.beginPath(); ctx.arc(px + (k2[0] - 0.005) * s, py + (k2[1] - 0.005) * s, 0.005 * s, 0, Math.PI * 2); ctx.fill(); }
}
// a seated operator: k from the scene scale, seated figure inside the G2 band; s = px per metre
function operator(nc, C, lt, opt) {
  const s = opt.s, k = 1.73 * s / 300, M = R.motion({ x: opt.x, y: opt.y, k, yaw: opt.yaw != null ? opt.yaw : 160,
    pose: opt.pose, face: opt.face, seat: [opt.x, opt.y - 0.45 * s], lookAt: opt.lookAt });
  return PE.figure(nc, C, lt, M, { name: opt.name || C.id, framing: opt.framing || 'wide' });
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
const DESKC = { id: 'deskC', cx: 960, yFar: 600, yNear: 830, wFar: 1750, wNear: 2200 };       // conv 0.20
function shKeyClose(db, st, t, X) {                                            // SH01: the key is the hero, three taps
  const D = X.depth, lt = st.lt, s = 3300;
  D.fillBackground(db, '#1a1008');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#241408'; fc.fillRect(0, 0, X.W, 560);
  fc.fillStyle = '#180d05'; fc.fillRect(0, 560, X.W, X.H - 560);
  glow(fc, 960, 200, 820, 'rgba(255,190,110,0.8)', 1);
  const mc = D.layerCtx(db, D.MID);
  mc.strokeStyle = '#120a04'; mc.lineWidth = 8; mc.beginPath(); mc.moveTo(960, 0); mc.lineTo(960, 78); mc.stroke();   // lamp cord
  mc.fillStyle = '#2e4a3a';                                                                      // the lamp itself, green glass shade
  mc.beginPath(); mc.moveTo(960 - 105, 176); mc.lineTo(960 + 105, 176); mc.lineTo(960 + 46, 84); mc.lineTo(960 - 46, 84); mc.closePath(); mc.fill();
  mc.fillStyle = '#1d3328'; mc.fillRect(960 - 116, 170, 232, 14);
  D.drawPlane(mc, DESKC, '#8a5530');                                            // plain polished wood, no tile grid
  for (let i = 1; i < 7; i++) { const v = i / 7, a = D.planeProj(DESKC, 0.04, v), b = D.planeProj(DESKC, 0.96, v);
    mc.strokeStyle = `rgba(46,22,8,${(0.4 - i * 0.04).toFixed(2)})`; mc.lineWidth = 3;
    mc.beginPath(); mc.moveTo(a[0], a[1]); mc.lineTo(b[0], b[1]); mc.stroke(); }
  const sh = mc.createLinearGradient(0, 600, 0, 830); sh.addColorStop(0, 'rgba(255,214,150,0.18)'); sh.addColorStop(1, 'rgba(255,214,150,0)');
  mc.save(); mc.beginPath();
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const p = D.planeProj(DESKC, u, v); i ? mc.lineTo(p[0], p[1]) : mc.moveTo(p[0], p[1]); });
  mc.closePath(); mc.clip(); mc.fillStyle = sh; mc.fillRect(0, 560, X.W, 300); mc.restore();
  D.drawPlaneLip(mc, DESKC, 26, '#3a2212');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 712 });
  const press = Math.min(1, U.bump(lt, 0.25, 0.55, 0.1) + U.bump(lt, 0.9, 1.2, 0.1) + U.bump(lt, 2.05, 2.4, 0.1));
  headphonesFlat(mc, 1590, 625, 2100, 0.06, '#262a33');                        // flat on the desk, behind-right, higher + smaller by perspective
  keyAt(mc, SC, 370, 712, press, { wire: false });                              // the key the hero: ~half the frame, nothing intersects it
  glow(mc, 960, 540, 660, 'rgba(255,184,98,0.32)', 0.85 + 0.08 * U.noise(lt * 7));
  const nc = D.layerCtx(db, D.NEAR);
  glow(nc, 960, 240, 900, 'rgba(255,190,110,0.14)', 1);
  return { planes: [DESKC] };
}
function headsetOver(ctx, A) {                                                 // band + cups over the solved head (back views)
  const [hx, hy] = A.head, r = A.headR;
  ctx.strokeStyle = '#20242c'; ctx.lineWidth = r * 0.24; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(hx, hy + r * 0.1, r * 1.12, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = '#262b34';
  for (const g of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + g * r * 1.08, hy + r * 0.22, r * 0.34, r * 0.46, g * 0.12, 0, Math.PI * 2); ctx.fill(); }
}
const FLOORM = { id: 'mfloor', cx: 960, yFar: 660, yNear: 1000, wFar: 1500, wNear: 2350 };    // conv 0.36
function shPhillipsDesk(db, st, t, X) {                                        // SH02: pull back, Phillips back to camera
  const D = X.depth, lt = st.lt, s = 260;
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
  const A = operator(nc, phillips, lt, { x: 880, y: 880, s, yaw: 178, framing: 'close',
    pose: [[0, 'write'], [0.7, 'write', { elN: 76 }], [1.4, 'write', { elN: 70 }], [2.1, 'write', { elN: 76 }]],
    face: 'focus' });
  headsetOver(nc, A);
  nc.fillStyle = '#3a2a1e';                                                    // the chair back hides his legs under the desk
  nc.beginPath(); nc.roundRect(880 - 168, 700, 336, 186, [26, 26, 0, 0]); nc.fill();
  nc.fillStyle = '#4a3626'; nc.fillRect(880 - 168, 700, 336, 14);
  D.contactShadow(nc, 880, 884, 260, 22);
  return { planes: [FLOORM] };
}
const FLMID = { id: 'flL', cx: 480, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 };         // conv 0.34
const FLR = { id: 'flR', cx: 1440, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 };
function shSplit(db, st, t, X) {                                               // SH03: Titanic warm / Californian dim, smaller
  const D = X.depth, lt = st.lt, s = 280;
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
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 430, 900, s);
  const AL = operator(nc, phillips, lt, { x: 430, y: 900, s, yaw: 12, pose: 'sit', face: 'annoyed', framing: 'close', name: 'phillips split' });
  headsetOver(nc, AL);
  chair(nc, 1430, 900, s);
  operator(nc, evans, lt, { x: 1430, y: 900, s, yaw: 12, pose: 'sit', face: 'neutral', framing: 'close', name: 'evans split' });
  const topL = deskReal(nc, 430, 1.7 * s, 950, s, MP.desk, true);                    // desks in FRONT: he sits behind it,
  keyAt(nc, SC, 510, topL + 0.2 * s);                                          // the desk covers his legs, key nearest us
  const topR = deskReal(nc, 1430, 1.15 * s, 950, s, CP.desk, true);
  keyAt(nc, SC, 1468, topR + 0.2 * s);
  nc.save(); nc.beginPath(); nc.rect(960, 0, 960, X.H); nc.clip();
  nc.fillStyle = 'rgba(4,7,11,0.30)'; nc.fillRect(960, 0, 960, X.H); nc.restore();
  for (let i = 0; i < 12; i++) {                                              // the warning's dots travel right → left
    const p = ((lt * 0.35 + i / 12) % 1), x = 1430 - p * 950, a = 0.9 * Math.sin(Math.PI * p);
    nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 640 + Math.sin(i * 2.4) * 5, 4.5, 0, Math.PI * 2); nc.fill();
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
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 1080, 880, s);
  const slump = { chest: 13, neck: 18, headTilt: 15, shN: 22, shF: 20, drop: 0.03 };
  operator(nc, evans, lt, { x: 1080, y: 880, s, yaw: 55,
    pose: [[0, 'tired', slump], [2.6, 'sitBack', { chest: 8, neck: 10, headTilt: 8 }]],
    face: [[0, 'tired', { lid: 0.6, gy: 0.5 }], [1.6, 'tired', { lid: 0.85, gy: 0.6 }], [2.0, 'tired', { lid: 0.6 }]], name: 'evans tired' });
  const topY = deskReal(nc, 1020, 1.9 * s, 912, s, CP.desk, true);             // the desk in front of him, legs hidden
  keyAt(nc, SC, 980, topY + 0.2 * s);
  SC.draw(nc, MAGGIE, { at: [1110, topY + 0.2 * s] });
  D.contactShadow(nc, 1080, 884, 230, 20);
  return { planes: [FLC] };
}
function wallHook(ctx, x, y, s) {                                              // brass hook on the cabin wall
  ctx.fillStyle = '#8a6a30'; ctx.fillRect(x - 0.018 * s, y - 0.07 * s, 0.036 * s, 0.1 * s);
  ctx.fillStyle = '#a8843c'; ctx.fillRect(x - 0.012 * s, y - 0.062 * s, 0.02 * s, 0.084 * s);
  ctx.strokeStyle = '#b8923e'; ctx.lineWidth = Math.max(4, 0.018 * s); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y - 0.03 * s, 0.03 * s, Math.PI * 1.5, Math.PI * 0.65); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,236,180,0.5)'; ctx.lineWidth = Math.max(1.5, 0.005 * s);
  ctx.beginPath(); ctx.arc(x, y - 0.03 * s, 0.038 * s, Math.PI * 1.55, Math.PI * 1.9); ctx.stroke();
}
function armAndHand(ctx, handX, handY, grip, a) {                              // navy sleeve, white cuff, thumb over the band
  ctx.save(); ctx.globalAlpha = a;
  const el = [handX + 300, handY + 190], sh = [1980, handY + 420];
  ctx.strokeStyle = '#1d2740'; ctx.lineCap = 'round';
  ctx.lineWidth = 92; ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(el[0], el[1]); ctx.stroke();
  ctx.lineWidth = 74; ctx.beginPath(); ctx.moveTo(el[0], el[1]); ctx.lineTo(handX + 34, handY + 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(10,14,26,0.55)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(sh[0], sh[1] + 40); ctx.lineTo(el[0], el[1] + 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(el[0], el[1] + 36); ctx.lineTo(handX + 34, handY + 50); ctx.stroke();
  ctx.fillStyle = '#f6f3ea'; ctx.strokeStyle = '#8d5a3b'; ctx.lineWidth = 3;
  ctx.save(); ctx.translate(handX + 30, handY + 18); ctx.rotate(0.5);
  ctx.beginPath(); ctx.roundRect(-26, -52, 44, 104, 8); ctx.fill(); ctx.stroke(); ctx.restore();   // white cuff
  ctx.fillStyle = '#d6a47c'; ctx.strokeStyle = '#8d5a3b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(handX - 30, handY - 34, 64, 74, 24); ctx.fill(); ctx.stroke();   // palm behind the band
  ctx.beginPath(); ctx.roundRect(handX - 38, handY - 46 + (grip ? 0 : -14), 58, 30, 14); ctx.fill(); ctx.stroke(); // thumb over the band
  ctx.restore();
}
function shHeadphonesHook(db, st, t, X) {                                      // SH05: CLOSE — the arm hangs the phones
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#232b27');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, X.W, X.H);
  glow(fc, 1150, 220, 640, 'rgba(216,207,168,0.5)', 1);
  const mc = D.layerCtx(db, D.MID);
  wallHook(mc, 1150, 452, 1400);
  const nc = D.layerCtx(db, D.NEAR);
  const lift = U.ease.out(U.ramp(lt, 0.05, 0.75)), yPh = 720 - lift * 235;
  const ang = lt > 0.8 ? 0.14 * Math.sin((lt - 0.8) * 3.4) * Math.exp(-(lt - 0.8) * 0.5) : 0;
  headphones(nc, 1150, yPh + 0.1 * 1400, 1400, ang, '#262b34');
  const out = U.ramp(lt, 0.95, 1.45), a = 1 - out;
  if (lt < 1.5) armAndHand(nc, 1185, yPh - 60 + out * 300, lt < 0.95, Math.max(0, a));
  return { planes: [DESKC] };
}
function shEmptyCabin(db, st, t, X, dim = 0) {                                 // SH06/SH07: the cabin, phones on the wall hook
  const D = X.depth, lt = st.lt, s = 170;
  D.fillBackground(db, '#1b211e');
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 960);
  porthole(fc, 300, 290, 80);
  glow(fc, 1150, 240, 460 * (1 - 0.55 * dim), `rgba(216,207,168,${(0.5 * (1 - dim)).toFixed(3)})`, 0.95);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  bunk(mc, 1270, 610, 380, 740, '#39413e');
  wallHook(mc, 1150, 452, 900);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(mc, 720, 1.5 * s, 880, s, CP.desk);
  keyAt(mc, SC, 650, topY + 0.2 * s);
  SC.draw(mc, MAGGIE, { at: [790, topY + 0.2 * s] });
  const nc = D.layerCtx(db, D.NEAR);
  headphones(nc, 1150, 452 + 0.1 * 900, 900, 0.06 * Math.sin(lt * 2.4), '#262b34');
  for (let i = 0; i < 8; i++) {                                               // the dots that never arrive
    const p = 0.15 + (i / 8) * 0.75, x = 500 + p * 620, a = (1 - U.ramp(lt, 0.4, 2.4)) * (1 - p) * 0.85;
    if (a > 0.02) { nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 430 + Math.sin(i * 3.3) * 8, 4, 0, Math.PI * 2); nc.fill(); }
  }
  if (dim > 0) { nc.save(); nc.globalAlpha = dim; nc.fillStyle = '#04060c'; nc.fillRect(0, 0, X.W, X.H); nc.restore(); }
  return { planes: [FLC] };
}
function shCabinDots(db, st, t, X) { return shEmptyCabin(db, st, t, X, 0); }
function shLampDims(db, st, t, X) { return shEmptyCabin(db, st, t, X, 0.8 * U.ramp(st.lt, 0.2, 1.6)); }

// ── 4b. section 1 shot functions (PROMISE) ──
const SEA = { id: 'sea', cx: 960, yFar: 760, yNear: 1080, wFar: 2400, wNear: 3600 };          // conv 0.33
const partTop = (spec, id) => Math.max(...spec.parts.find(p => p.id === id).pts.map(q => q[1]));
function nightSky(fc, W, horizon) {
  const g = fc.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, '#050912'); g.addColorStop(1, '#0d1626');
  fc.fillStyle = g; fc.fillRect(0, 0, W, horizon);
  for (let i = 0; i < 46; i++) { const x = U.hash(i * 7.3) * W, y = U.hash(i * 3.1) * horizon * 0.72;
    fc.fillStyle = `rgba(201,212,232,${(0.2 + 0.5 * U.hash(i * 11.7)).toFixed(2)})`; fc.fillRect(x, y, 2.2, 2.2); }
}
function seaFill(mc, D, X, horizon, plane = SEA) {
  mc.fillStyle = '#1a2634'; mc.fillRect(0, horizon, X.W, X.H - horizon);        // dark blue-grey, lighter than the hull
  D.drawPlane(mc, plane, '#22303f', { rows: 6, col: 'rgba(70,95,125,0.35)', lw: 3 });
  for (let i = 0; i < 8; i++) {                                                 // soft horizontal highlights
    const y = horizon + 16 + i * 36 + U.hash(i * 5.7) * 12;
    const w = 300 + U.hash(i * 9.1) * 700, x0 = U.hash(i * 7.7) * (X.W - w);
    mc.strokeStyle = `rgba(150,175,205,${(0.10 + 0.08 * U.hash(i * 3.3)).toFixed(3)})`; mc.lineWidth = 2 + i * 0.6;
    mc.beginPath(); mc.moveTo(x0, y); mc.lineTo(x0 + w, y); mc.stroke();
  }
}
function nightShip(mc, SC, spec, horizon, W, rows) {                            // ship + night dressing: the hull reads as a ship
  const s = SC.pxPerM, ext = PR.extent(spec.parts);
  const xL = SC.x(ext.x0), xR = SC.x(ext.x1);
  mc.fillStyle = 'rgba(120,150,190,0.10)';                                      // moonlit band under the ship
  mc.fillRect(xL - 60, horizon, xR - xL + 120, 90);
  mc.strokeStyle = 'rgba(150,170,200,0.4)'; mc.lineWidth = 2;                   // clear horizon behind the ship
  mc.beginPath(); mc.moveTo(0, horizon); mc.lineTo(W, horizon); mc.stroke();
  SC.draw(mc, spec, { atM: 0, clipBelow: horizon });
  for (const id of ['hullAbove', 'bDeck', 'aDeck', 'bridge', 'midHouse']) {     // faint cool rim along the sheer line
    const p = spec.parts.find(q => q.id === id); if (!p) continue;
    mc.strokeStyle = 'rgba(185,205,232,0.38)'; mc.lineWidth = 1.6;
    mc.beginPath(); p.pts.forEach(([xm, ym], i) => { const px = SC.x(xm), py = horizon - ym * s; i ? mc.lineTo(px, py) : mc.moveTo(px, py); });
    mc.stroke();
  }
  mc.strokeStyle = 'rgba(214,226,240,0.55)'; mc.lineWidth = 2;                  // waterline foam, whole length
  mc.beginPath(); mc.moveTo(xL + 4, horizon + 1); mc.lineTo(xR - 4, horizon + 1); mc.stroke();
  for (const [ym, xa, xb, step] of rows) {                                      // lit portholes + reflections streaking down
    for (let xm = xa; xm <= xb; xm += step) {
      const x = SC.x(xm), y = horizon - ym * s;
      mc.fillStyle = 'rgba(255,196,120,0.85)';
      mc.beginPath(); mc.arc(x, y, Math.max(1.3, 0.26 * s), 0, Math.PI * 2); mc.fill();
      if (Math.round(xm * 10) % (step * 24) < step * 8) {
        const g = mc.createLinearGradient(0, horizon, 0, horizon + 46);
        g.addColorStop(0, 'rgba(255,196,120,0.30)'); g.addColorStop(1, 'rgba(255,196,120,0)');
        mc.fillStyle = g; mc.fillRect(x - 1.4, horizon + 2, 2.8, 46);
      }
    }
  }
}
function waveFront(nc, X, H, lt) {                                             // foreground swell, drifting highlights
  nc.fillStyle = '#081020'; nc.fillRect(0, H - 130, X.W, 130);
  nc.strokeStyle = 'rgba(80,110,150,0.45)'; nc.lineWidth = 4; nc.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const y = H - 104 + i * 24, off = ((lt * (26 + i * 9)) % 260) - 130;
    nc.beginPath();
    for (let x = -150 + off; x < X.W + 60; x += 130) {
      nc.moveTo(x, y); nc.quadraticCurveTo(x + 32, y - 9, x + 65, y);
      nc.moveTo(x + 65, y); nc.quadraticCurveTo(x + 97, y - 9, x + 130, y);
    }
    nc.stroke();
  }
}
function shTitanicSea(db, st, t, X) {                                          // SH08: Titanic at sea at night, real scale
  const D = X.depth, lt = st.lt, s = 6.8, horizon = 760;
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon);
  const SC = PR.scene({ pxPerM: s, x0: 45, baseY: horizon });
  nightShip(mc, SC, TIT, horizon, X.W, [[13.5, 12, 256, 8], [16.5, 12, 256, 8], [21, 34, 232, 12], [24.6, 56, 214, 12], [27.4, 56, 214, 12]]);
  const wx = SC.x(SUITE_X), wy = horizon - 30.2 * s;                           // the wireless window: brightest on the ship
  mc.fillStyle = '#ffe2ae'; mc.fillRect(wx - 13, wy - 9, 26, 14);
  glow(mc, wx, wy, 80, 'rgba(255,190,110,0.6)', 0.8 + 0.2 * U.noise(lt * 3.2, 4));
  waveFront(D.layerCtx(db, D.NEAR), X, X.H, lt);
  return { planes: [SEA] };
}
function shPovDesk(db, st, t, X) {                                             // SH09: POV over Phillips's shoulder
  const D = X.depth, lt = st.lt, s = 300;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  clockFace(fc, 1540, 300, 70, 8, 5);
  glow(fc, 1540, 300, 220, 'rgba(255,214,150,0.30)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const topY = deskReal(mc, 1020, 2.1 * s, 900, s, MP.desk);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  keyAt(mc, SC, 1090, topY + 0.2 * s);
  for (let i = 0; i < 6; i++) { const y = topY + 0.28 * s - i * 9; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(1330, y, 200 - i * 9, 8); }
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 790, 900, s);
  const A = operator(nc, phillips, lt, { x: 790, y: 900, s, yaw: 178, framing: 'close',
    pose: [[0, 'write'], [0.8, 'write', { elN: 74 }], [1.6, 'write', { elN: 68 }], [2.4, 'write', { elN: 74 }]], face: 'focus' });
  const settle = 1 - U.sm(lt / 0.9);
  headsetOver(nc, { head: [A.head[0], A.head[1] - 34 * settle], headR: A.headR });   // the phones settle onto his head
  nc.fillStyle = '#3a2a1e';                                                    // the chair back hides his legs
  nc.beginPath(); nc.roundRect(790 - 190, 716, 380, 200, [28, 28, 0, 0]); nc.fill();
  nc.fillStyle = '#4a3626'; nc.fillRect(790 - 190, 716, 380, 15);
  D.contactShadow(nc, 790, 904, 290, 24);
  return { planes: [FLOORM] };
}
function shBoatDeckCutaway(db, st, t, X) {                                     // SH10: cutaway, the suite glows aft of funnel 1
  const D = X.depth, lt = st.lt, s = 6.8, horizon = 780;
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon);
  const SC = PR.scene({ pxPerM: s, x0: 45, baseY: horizon });
  nightShip(mc, SC, TIT, horizon, X.W, [[13.5, 12, 256, 8], [16.5, 12, 256, 8], [21, 34, 232, 12], [24.6, 56, 214, 12], [27.4, 56, 214, 12]]);
  const hx0 = SC.x(165), hx1 = SC.x(178), roofY = horizon - 32 * s, baseY = horizon - 28.8 * s;   // officers' deckhouse, aft of funnel 1
  mc.fillStyle = '#b8b09a'; mc.fillRect(hx0, roofY, hx1 - hx0, baseY - roofY);
  mc.fillStyle = '#8f8874'; mc.fillRect(hx0, roofY, hx1 - hx0, 6);
  for (let i = 0; i < 2; i++) { mc.fillStyle = '#ffe2ae'; mc.fillRect(hx0 + 12 + i * 40, roofY + 14, 20, 13); }
  glow(mc, (hx0 + hx1) / 2, roofY + 14, 150, 'rgba(255,190,110,0.55)', 0.72 + 0.25 * U.noise(lt * 2.4, 7));
  const fT = [SC.x(partX(TIT, 'foreMast')[0]), horizon - partTop(TIT, 'foreMast') * s];   // aerial wires, masthead to masthead
  const aT = [SC.x(partX(TIT, 'aftMast')[0]), horizon - partTop(TIT, 'aftMast') * s];
  mc.strokeStyle = 'rgba(28,24,18,0.9)'; mc.lineWidth = 2.5;
  mc.beginPath(); mc.moveTo(fT[0], fT[1]); mc.quadraticCurveTo(960, horizon - 56 * s, aT[0], aT[1]); mc.stroke();
  waveFront(D.layerCtx(db, D.NEAR), X, X.H, lt);
  return { planes: [SEA] };
}
function shFloorPlan(ctx, st, t, X) {                                          // SH11: the real boat-deck plan, rooms light in turn
  const W = X.W, H = X.H, tx = X.tx, SCm = 130, y0 = 380, rh = 3.0 * SCm;      // ~70% of the frame width, centred
  ctx.fillStyle = '#101623'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(143,163,200,0.15)'; ctx.lineWidth = 2;
  for (let x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 60; y < H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const rooms = [                                                              // one range of three small rooms, real proportions
    { x0: 288, w: 3.0, name: 'SILENT ROOM', on: U.ramp(st.lt, 0.4, 1.1) },
    { x0: 288 + 3.35 * SCm, w: 3.6, name: 'MARCONI ROOM', on: U.ramp(st.lt, 2.6, 3.3) },
    { x0: 288 + 7.25 * SCm, w: 3.0, name: 'BED ROOM', on: U.ramp(st.lt, 4.6, 5.3) },
  ];
  const px = m => m * SCm;
  for (const r of rooms) {
    ctx.fillStyle = '#1c2434'; ctx.fillRect(r.x0, y0, px(r.w), rh);
    ctx.save(); ctx.globalAlpha = r.on; ctx.fillStyle = '#6b4a26'; ctx.fillRect(r.x0, y0, px(r.w), rh); ctx.restore();
    if (r.on > 0.5) glow(ctx, r.x0 + px(r.w) / 2, y0 + rh / 2, px(r.w) * 0.6, 'rgba(255,190,110,0.30)', r.on - 0.5);
  }
  ctx.strokeStyle = '#4a5a80'; ctx.lineWidth = 10;                             // the walls, with door openings between rooms
  for (const r of rooms) { ctx.strokeRect(r.x0, y0, px(r.w), rh); }
  ctx.strokeStyle = '#101623'; ctx.lineWidth = 14;
  for (const r of rooms.slice(0, 2)) { ctx.beginPath(); ctx.moveTo(r.x0 + px(r.w), y0 + rh * 0.55); ctx.lineTo(r.x0 + px(r.w), y0 + rh * 0.85); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(rooms[0].x0 + px(1.1), y0); ctx.lineTo(rooms[0].x0 + px(1.7), y0); ctx.stroke();   // doors to the deck
  ctx.beginPath(); ctx.moveTo(rooms[2].x0 + px(1.2), y0); ctx.lineTo(rooms[2].x0 + px(1.8), y0); ctx.stroke();
  const furn = (x, y, w, h) => { ctx.fillStyle = '#39435c'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#5d6d92'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); };
  const s0 = rooms[0], m0 = rooms[1], b0 = rooms[2];
  ctx.setLineDash([8, 7]); ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 3;     // the transmitter inside its mesh enclosure
  ctx.strokeRect(s0.x0 + px(0.5), y0 + px(0.7), px(1.9), px(1.7)); ctx.setLineDash([]);
  furn(s0.x0 + px(0.8), y0 + px(1.0), px(0.9), px(0.7));                       // the transmitter cabinet
  ctx.fillStyle = '#5d6d92'; ctx.beginPath(); ctx.arc(s0.x0 + px(1.95), y0 + px(1.5), px(0.28), 0, Math.PI * 2); ctx.fill();   // spark helix
  ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 2; ctx.stroke();
  furn(m0.x0 + px(0.5), y0 + px(0.45), px(2.5), px(0.85));                     // the operators' desk along the aft bulkhead
  ctx.strokeStyle = '#c9a64a'; ctx.lineWidth = 4; ctx.lineCap = 'round';       // the key on the desk
  ctx.beginPath(); ctx.moveTo(m0.x0 + px(1.0), y0 + px(0.88)); ctx.lineTo(m0.x0 + px(1.16), y0 + px(0.72)); ctx.stroke();
  ctx.fillStyle = '#c9a64a'; ctx.beginPath(); ctx.arc(m0.x0 + px(1.16), y0 + px(0.72), 5, 0, Math.PI * 2); ctx.fill();
  furn(m0.x0 + px(2.6), y0 + px(1.9), px(0.65), px(0.55));                     // the tuner
  furn(m0.x0 + px(0.6), y0 + px(1.9), px(0.8), px(0.55));                      // the magnetic detector
  ctx.strokeStyle = '#262b34'; ctx.lineWidth = 5;                              // the headphones on the desk
  ctx.beginPath(); ctx.arc(m0.x0 + px(2.05), y0 + px(0.87), px(0.16), Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#262b34';
  ctx.beginPath(); ctx.arc(m0.x0 + px(1.89), y0 + px(0.87), 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(m0.x0 + px(2.21), y0 + px(0.87), 6, 0, Math.PI * 2); ctx.fill();
  for (const [i, bx] of [0, 1].map(i => [i, b0.x0 + px(0.35) + i * px(1.45)])) {                // two berths, both inside the walls
    furn(bx, y0 + px(0.5), px(0.95), px(2.1));
    ctx.fillStyle = '#59688c'; ctx.fillRect(bx + 6, y0 + px(0.6), px(0.95) - 12, px(0.4));      // pillow
  }
  for (const r of rooms) tx.label(ctx, 'room' + r.name, r.name, r.x0 + px(r.w) / 2, y0 - 46, 44, '#c9d4e8', Math.max(0.35, r.on), 'center');
}
function shTwoMen(db, st, t, X) {                                              // SH12: both faces — Phillips at the key, Bride beside
  const D = X.depth, lt = st.lt, s = 205;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  fc.fillStyle = '#241408'; fc.fillRect(1560, 170, 220, 640);                  // the doorway behind Bride
  fc.fillStyle = '#0e0a08'; fc.fillRect(1574, 184, 192, 626);
  fc.strokeStyle = '#4a2c14'; fc.lineWidth = 14; fc.strokeRect(1566, 176, 208, 634);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 800, 900, s);
  const A = operator(nc, phillips, lt, { x: 800, y: 900, s, yaw: 10, framing: 'medium',
    pose: [[0, 'write'], [0.9, 'write', { elN: 72 }], [1.8, 'write', { elN: 66 }], [2.7, 'write', { elN: 72 }]], face: 'focus' });
  headsetOver(nc, A);
  const topY = deskReal(nc, 800, 1.8 * s, 950, s, MP.desk, true);              // the desk IN FRONT of him: covers his legs,
  keyAt(nc, SC, 880, topY + 0.2 * s);                                          // the key on it between him and us (SH03 layout)
  for (let i = 0; i < 5; i++) { const y = topY + 0.28 * s - i * 9; nc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; nc.fillRect(1030, y, 170 - i * 8, 8); }
  D.contactShadow(nc, 800, 884, 230, 20);
  PE.figure(nc, bride, lt, R.motion({ x: 1360, y: 880, k: 1.153, yaw: 14,
    pose: [[0, 'stand'], [1.1, 'stand', { headTilt: 9, neck: 3 }], [1.9, 'stand']], face: 'pleased' }),
    { name: 'bride', framing: 'medium' });
  D.contactShadow(nc, 1360, 884, 200, 20);
  X.tx.label(nc, 'lblPhil', 'JACK PHILLIPS · 25', 800, 250, 44, '#c9d4e8', U.ramp(lt, 0.3, 0.9), 'center');
  X.tx.label(nc, 'lblBride', 'HAROLD BRIDE · 22', 1360, 250, 44, '#c9d4e8', U.ramp(lt, 2.3, 2.9), 'center');
  return { planes: [FLOORM] };
}
function handPencil(nc, x, y, lt) {                                            // Phillips's hand, pencil on a form
  const dx = 9 * U.noise(lt * 3.1, 2), dy = 5 * U.noise(lt * 2.3, 5);
  nc.save(); nc.translate(x + dx, y + dy);
  nc.strokeStyle = '#1d2740'; nc.lineCap = 'round';
  nc.lineWidth = 80; nc.beginPath(); nc.moveTo(120, 420); nc.lineTo(-6, 150); nc.stroke();
  nc.strokeStyle = 'rgba(10,14,26,0.55)'; nc.lineWidth = 8;
  nc.beginPath(); nc.moveTo(126, 448); nc.lineTo(0, 178); nc.stroke();
  nc.fillStyle = '#f2efe6'; nc.save(); nc.translate(-14, 138); nc.rotate(0.35);
  nc.beginPath(); nc.roundRect(-24, -14, 48, 66, 8); nc.fill(); nc.restore();   // white cuff
  nc.fillStyle = '#d6a47c'; nc.strokeStyle = '#8d5a3b'; nc.lineWidth = 4;
  nc.beginPath(); nc.ellipse(-16, 92, 56, 38, -0.45, 0, Math.PI * 2); nc.fill(); nc.stroke();
  nc.beginPath(); nc.roundRect(14, 52, 26, 52, 12); nc.fill(); nc.stroke();     // thumb
  nc.strokeStyle = '#1d1b22'; nc.lineWidth = 13; nc.lineCap = 'round';          // the pencil
  nc.beginPath(); nc.moveTo(30, 68); nc.lineTo(-58, -14); nc.stroke();
  nc.restore();
}
function shBusyHands(db, st, t, X) {                                           // SH13: forms, pencil, key — close
  const D = X.depth, lt = st.lt, s = 1100;
  D.fillBackground(db, '#241408');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#180d05'; fc.fillRect(0, 560, X.W, X.H - 560);
  glow(fc, 700, 200, 700, 'rgba(255,190,110,0.7)', 1);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, DESKC, '#8a5530');
  D.drawPlaneLip(mc, DESKC, 26, '#3a2212');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const slide = U.ramp(lt, 0.6, 1.6) * 46;                                     // a form slides across
  for (let i = 0; i < 4; i++) { const y = 700 - i * 24; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc';
    mc.fillRect(560 + (i === 0 ? slide : 0), y, 300 - i * 18, 20); }
  keyAt(mc, SC, 1450, 660);
  handPencil(D.layerCtx(db, D.NEAR), 880, 655, lt);
  return { planes: [DESKC] };
}
const SEA2 = { id: 'sea2', cx: 960, yFar: 520, yNear: 1080, wFar: 2200, wNear: 3600 };        // conv 0.39 — low horizon for SH14
function shShipNextDoor(db, st, t, X) {                                        // SH14: the Californian close, stopped, lit, in the ice
  const D = X.depth, lt = st.lt, s = 4.7, horizon = 520;                       // sky under half the frame
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon, SEA2);
  const berg = (x, w, h, a) => { mc.fillStyle = `rgba(205,220,235,${a})`;                      // the field ice around her
    mc.beginPath(); mc.moveTo(x, horizon + 2); mc.lineTo(x + w * 0.18, horizon - h); mc.lineTo(x + w * 0.45, horizon - h * 0.55);
    mc.lineTo(x + w * 0.7, horizon - h * 0.9); mc.lineTo(x + w, horizon + 2); mc.closePath(); mc.fill();
    mc.strokeStyle = 'rgba(120,150,190,0.5)'; mc.lineWidth = 4; mc.beginPath(); mc.moveTo(x - 14, horizon + 3); mc.lineTo(x + w + 14, horizon + 3); mc.stroke(); };
  berg(180, 240, 44, 0.8); berg(640, 150, 30, 0.65); berg(1760, 260, 50, 0.8); berg(2060, 170, 32, 0.6);
  const SC = PR.scene({ pxPerM: s, x0: 1000, baseY: horizon });                // stopped: no wake, no landfall
  nightShip(mc, SC, CAL, horizon, X.W, [[7.8, 6, 132, 6], [8.8, 6, 132, 6], [11.4, 58, 86, 5]]);
  const bx = SC.x(83), by = horizon - 14.4 * s;                                // the bridge windows, flickering
  mc.fillStyle = '#ffe2ae'; mc.fillRect(bx - 16, by - 9, 32, 12);
  glow(mc, bx, by, 60, 'rgba(255,214,150,0.6)', 0.5 + 0.5 * Math.abs(U.noise(lt * 5.5, 11)));
  waveFront(D.layerCtx(db, D.NEAR), X, X.H, lt);
  return { planes: [SEA2] };
}
const CABF = { id: 'cabf', cx: 1150, yFar: 780, yNear: 1040, wFar: 2200, wNear: 3000 };       // conv 0.27
function shCottamSilhouette(db, st, t, X) {                                    // SH15: Cottam at his desk, coat off, phones on
  const D = X.depth, lt = st.lt, s = 240;
  D.fillBackground(db, CP.wall);
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 700);
  porthole(fc, 300, 290, 80);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, CABF, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  wallHook(mc, 590, 330, 900);                                                 // the coat on the hook, a clear gap right of the porthole
  mc.save(); mc.translate(590, 348); mc.rotate(0.05 * Math.sin(lt * 1.8));     // it sways
  mc.fillStyle = '#232c3e';
  mc.beginPath(); mc.moveTo(-105, 0); mc.lineTo(105, 0); mc.lineTo(84, 320); mc.lineTo(-84, 320); mc.closePath(); mc.fill();
  mc.fillStyle = '#1d2433';
  mc.beginPath(); mc.moveTo(-105, 0); mc.lineTo(-46, -42); mc.lineTo(46, -42); mc.lineTo(105, 0); mc.closePath(); mc.fill();
  mc.restore();
  const topY = deskReal(mc, 1150, 1.7 * s, 900, s, CP.desk);                   // desk top 0.75 m at Cottam's px per metre
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  keyAt(mc, SC, 1100, topY + 0.2 * s);                                         // the key on the desk, his hand near it
  for (let i = 0; i < 4; i++) { const y = topY + 0.3 * s - i * 10; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(990, y, 150 - i * 10, 9); }
  const nc = D.layerCtx(db, D.NEAR);
  chair(nc, 1150, 900, s);
  const lean = U.ramp(lt, 3.6, 4.3);                                           // at the end he leans back, hands behind his head
  const A = PE.figure(nc, cottam, lt, R.motion({ x: 1150, y: 900, k: 1.73 * s / 300, yaw: 178, seat: [1150, 900 - 0.45 * s],
    pose: [[0, 'write'], [1.0, 'write', { elN: 74 }], [2.0, 'write', { elN: 68 }], [3.0, 'write', { elN: 74 }],
      [3.6, 'relaxed', { abN: 145 * lean, elN: 100 * lean, shN: 12 * lean, lean: -8 * lean, headTilt: -9 * lean, neck: 3 * lean }]] }),
    { name: 'cottam', framing: 'close' });
  headsetOver(nc, A);
  nc.save();                                                                   // the chair tips back with him
  nc.translate(1150, 905); nc.rotate(-0.07 * lean);
  nc.fillStyle = '#39413e';
  nc.beginPath(); nc.roundRect(-150, -185, 300, 190, [24, 24, 0, 0]); nc.fill();
  nc.fillStyle = '#4a5450'; nc.fillRect(-150, -185, 300, 13);
  nc.restore();
  D.contactShadow(nc, 1150, 904, 250, 22);
  return { planes: [CABF] };
}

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
  [ { place: 'A', depth: shTitanicSea,
      cam: st => { const p = U.sm(st.lt / 5); return { zoom: 1 + 0.1 * p, x: 50 * p, y: 30 * p }; } },   // drifts toward the lit window
    { at: /^Put on his headphones/, place: 'B', depth: shPovDesk },
    { at: /^The wireless suite sat/, place: 'A', depth: shBoatDeckCutaway },
    { at: /^It had three small rooms/, place: 'graphic', draw: shFloorPlan },
    { at: /^Two young men shared/, place: 'B', depth: shTwoMen },
    { at: /^By the end of their day/, place: 'C', depth: shBusyHands },
    { at: /^You will know why the ship/, place: 'A', depth: shShipNextDoor },
    { at: /^And you will meet a man/, place: 'D', depth: shCottamSilhouette,
      hold: 'the coat sways and Cottam settles; the line runs to the section break' } ],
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
  sy.repeat(tt => sy.tick(tt, 0.035), T.cueAt(/^Put on his headphones/, 0.3), T.cueAt(/^The wireless suite sat/), 0.45);   // faint Morse through SH09
  sy.breaths();
  return sy.finish();
}

function make(createCanvas) {
  return EN.episode({ name: NAME, T, S, createCanvas, overlays, post, sound,
    factStatus: 'CONFIRMED: F01–F32 sourced to the US Senate and British Wreck Commissioner inquiries (titanicinquiry.org) and the British Report; ages per CAST.md\nHEDGED: costume estimates in CAST.md (est.), ship part estimates marked est in refs/, F14 unquoted phrasing\nNOT SHOWN: the sinking, people in the water, ice striking the ship, injuries' });
}
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
