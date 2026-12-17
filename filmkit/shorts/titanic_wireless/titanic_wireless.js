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
const evansSet = R.character({ id: 'evans set', look: { ...evans.look, accessories: ['headset'] }, build: 'average', proportions: 'explainer' });   // Evans on watch, rig headset
const cottam = R.character({ id: 'cottam', look: { ...MARCONI, top: '#f2efe6', jacket: 0, vest: '#2a2c36', buttons: null, hair: '#3b2c22', hairStyle: 'sidepart', accessories: ['headset'] }, build: 'slim', proportions: 'explainer' });
const officer = R.character({ id: 'officer bridge', look: { top: '#1e2a44', buttons: '#c9a64a', jacket: 0.14, bottomColor: '#1e2a44', shoes: '#141210', hat: 'none', hairStyle: 'short', hair: '#2e2418', facialHair: 'none' }, build: 'average', proportions: 'explainer' });   // the bridge, not named, not the captain: no cap, no beard (US Q13584)
const rostron = R.character({ id: 'rostron', look: { top: '#1e2a44', buttons: '#c9a64a', jacket: 0.14, bottomColor: '#1e2a44', shoes: '#141210', hat: 'peaked', hatColor: '#22283c', hairStyle: 'short', hair: '#4a3a28', facialHair: 'none', collar: 'shirt', shirt: '#f2efe6' }, build: 'average', proportions: 'explainer' });   // the Carpathia's captain: peaked cap, clean-shaven (no invented beard)

const KEY = PR.load('morse_key'), MAGGIE = PR.load('magnetic_detector'), TUNER = PR.load('multiple_tuner');
const HEADS = PR.load('headphones'), DESKP = PR.load('desk'), CHAIRP = PR.load('chair'), COATP = PR.load('coat'), CLOCKP = PR.load('wall_clock'), PORTP = PR.load('porthole');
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
function headphones(SCb, ctx, x, y, ang = 0) {                          // hanging phones, refs/headphones.json (band 0.17 m); x,y = band top
  const k = SCb.pxPerM;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  SCb.draw(ctx, HEADS, { at: [-0.107 * k, 0.09 * k] });   // SC.draw anchors the spec's left extent; centre the phones on x
  ctx.restore();
}
function headphonesFlat(SCb, ctx, x, y, ang = 0) {                      // lying flat on the desk: band up-screen, depth foreshortened
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1, 0.5);
  SCb.draw(ctx, HEADS, { at: [-0.107 * SCb.pxPerM, 0.045 * SCb.pxPerM] });   // centred on x,y; depth foreshortened
  ctx.restore();
}
function clockAt(SCb, ctx, x, y, h, m) {                                // refs/wall_clock.json — 30 cm dial on the cabin wall
  const k = SCb.pxPerM, r = 0.128 * k;
  SCb.draw(ctx, CLOCKP, { at: [x - 0.15 * k, y + 0.15 * k] });   // anchors: left extent + base line
  ctx.strokeStyle = '#241c14'; ctx.lineCap = 'round';
  const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2 - Math.PI / 2, ma = m / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * r * 0.5, y + Math.sin(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ma) * r * 0.78, y + Math.sin(ma) * r * 0.78); ctx.stroke();
}
function porthole(SCb, ctx, x, y) {                                     // refs/porthole.json — 40 cm brass rim
  const k = SCb.pxPerM;
  SCb.draw(ctx, PORTP, { at: [x - 0.2 * k, y + 0.2 * k] });
  ctx.fillStyle = '#c9d4e8';
  for (let i = 0; i < 5; i++) { const a = U.hash(i * 7.3) * Math.PI * 2, rr = U.hash(i * 3.1) * 0.12 * k; ctx.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2.5, 2.5); }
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
function deskReal(SC, ctx, cx, floorY, s, col, panel = false) {        // refs/desk.json — 1.2 m long, 0.75 m high; equipment goes on the top
  SC.draw(ctx, DESKP, { at: [cx, floorY], only: panel ? ['top', 'panel', 'leg'] : ['top', 'leg'] });
  const topY = floorY - 0.75 * s, depth = 0.5 * s;
  ctx.fillStyle = U.shade(col, 1.4);                                           // the top's seen surface, 0.5 m deep
  ctx.beginPath(); ctx.moveTo(cx - 0.6 * s, topY); ctx.lineTo(cx + 0.6 * s, topY);
  ctx.lineTo(cx + 0.6 * s - 24, topY + depth); ctx.lineTo(cx - 0.6 * s + 24, topY + depth); ctx.closePath(); ctx.fill();
  return topY;
}
function chair(SC, ctx, x, floorY, s) {                                // refs/chair.json — seat 0.45 m; drawn BEFORE the figure
  SC.draw(ctx, CHAIRP, { at: [x, floorY] });
  return floorY - 0.45 * s;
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
  headphonesFlat(SC, mc, 1590, 625, 0.06);                        // flat on the desk, behind-right, higher + smaller by perspective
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
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  pigeonholes(fc, 130, 240, 380, 250, 4, 3, true);
  clockAt(SC.behind(0.8), fc, 1520, 320, 11, 0);
  glow(fc, 1520, 320, 240, 'rgba(255,214,150,0.30)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const topY = deskReal(SC, mc, 880, 880, s, MP.desk);
  keyAt(mc, SC, 925, topY + 0.2 * s);
  for (let i = 0; i < 7; i++) { const y = topY + 0.28 * s - i * 9; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(745, y, 176 - i * 8, 8); }
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 880, 880, s);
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
  chair(SC, nc, 430, 900, s);
  const AL = operator(nc, phillips, lt, { x: 430, y: 900, s, yaw: 12, pose: 'sit', face: 'annoyed', framing: 'close', name: 'phillips split' });
  headsetOver(nc, AL);
  chair(SC, nc, 1430, 900, s);
  operator(nc, evans, lt, { x: 1430, y: 900, s, yaw: 12, pose: 'sit', face: 'neutral', framing: 'close', name: 'evans split' });
  const topL = deskReal(SC, nc, 430, 950, s, MP.desk, true);                    // desks in FRONT: he sits behind it,
  keyAt(nc, SC, 480, topL + 0.2 * s);                                          // the desk covers his legs, key nearest us
  const topR = deskReal(SC, nc, 1430, 950, s, CP.desk, true);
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
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 820);
  porthole(SC.behind(0.8), fc, 1640, 300);
  clockAt(SC.behind(0.8), fc, 700, 300, 11, 30 + (lt > 1.2 ? 1 : 0));
  glow(fc, 700, 300, 240, 'rgba(216,207,168,0.30)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  bunk(mc, 110, 600, 340, 720, '#39413e');
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 1080, 880, s);
  const slump = { chest: 13, neck: 18, headTilt: 15, shN: 22, shF: 20, drop: 0.03 };
  operator(nc, evans, lt, { x: 1080, y: 880, s, yaw: 55,
    pose: [[0, 'tired', slump], [2.6, 'sitBack', { chest: 8, neck: 10, headTilt: 8 }]],
    face: [[0, 'tired', { lid: 0.6, gy: 0.5 }], [1.6, 'tired', { lid: 0.85, gy: 0.6 }], [2.0, 'tired', { lid: 0.6 }]], name: 'evans tired' });
  const topY = deskReal(SC, nc, 1020, 912, s, CP.desk, true);             // the desk in front of him, legs hidden
  keyAt(nc, SC, 930, topY + 0.2 * s);
  SC.draw(nc, MAGGIE, { at: [1000, topY + 0.2 * s] });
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
function armAndHand(ctx, handX, handY, grip, a, o = { }) {                     // navy sleeve, white cuff, thumb over the band
  ctx.save(); ctx.globalAlpha = a;
  const el = [handX + 300, handY + 190], sh = [o.shX != null ? o.shX : 1980, handY + 420];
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
function shHeadphonesHook(db, st, t, X) {                                      // SH05: CLOSE — the hand carries the phones up
  const D = X.depth, lt = st.lt;                                               // and HANGS them on the wall hook
  D.fillBackground(db, '#232b27');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, X.W, X.H);
  glow(fc, 1150, 220, 640, 'rgba(216,207,168,0.5)', 1);
  const SC = PR.scene({ pxPerM: 1400, x0: 0, baseY: 0 });
  const mc = D.layerCtx(db, D.MID);
  wallHook(mc, 1150, 452, 800);
  mc.fillStyle = 'rgba(9,13,11,0.22)'; mc.fillRect(0, 560, X.W, X.H - 560);    // the wall darkens toward the floor
  const nc = D.layerCtx(db, D.NEAR);
  const lift = U.ease.out(U.ramp(lt, 0.05, 1.1)), yPh = 780 - lift * 304;      // band top ends on the hook at y 470
  const ang = lt < 1.1 ? 0.1 * Math.sin(lt * 2.6) * (1 - lift)                 // the cups swing from his fist while he carries them
    : 0.06 * Math.sin((lt - 1.1) * 3.0) * Math.exp(-(lt - 1.1) * 0.8);         // then a settling sway on the hook
  headphones(SC, nc, 1150, yPh - 6, ang);
  const drop = U.ramp(lt, 1.1, 1.8);                                           // he sets the band on the hook, opens his hand
  armAndHand(nc, 1150, yPh + drop * drop * 600, lt < 1.25, 1);                 // and lowers his arm out of shot
  return { planes: [DESKC] };
}
function shEmptyCabin(db, st, t, X, dim = 0) {                                 // SH06/SH07: the cabin, phones on the wall hook
  const D = X.depth, lt = st.lt, s = 200;
  D.fillBackground(db, '#1b211e');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 960);
  porthole(SC.behind(0.8), fc, 300, 290);
  glow(fc, 1150, 240, 460 * (1 - 0.55 * dim), `rgba(216,207,168,${(0.5 * (1 - dim)).toFixed(3)})`, 0.95);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  bunk(mc, 1270, 610, 380, 740, '#39413e');
  wallHook(mc, 1150, 452, 360);
  glow(mc, 1150, 500, 260, 'rgba(216,207,168,0.22)', 0.9);                     // light on the phones so the big shape reads
  const topY = deskReal(SC, mc, 720, 880, s, CP.desk);
  keyAt(mc, SC, 640, topY + 0.2 * s);
  SC.draw(mc, MAGGIE, { at: [706, topY + 0.2 * s] });
  const nc = D.layerCtx(db, D.NEAR);
  headphones(SC, nc, 1150, 470, 0.06 * Math.sin(lt * 2.4));             // true room scale — the zoom below is the camera's,
  for (let i = 0; i < 8; i++) {                                               // the dots that never arrive
    const p = 0.15 + (i / 8) * 0.75, x = 500 + p * 620, a = (1 - U.ramp(lt, 0.4, 2.4)) * (1 - p) * 0.85;
    if (a > 0.02) { nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 430 + Math.sin(i * 3.3) * 8, 4, 0, Math.PI * 2); nc.fill(); }
  }
  if (dim > 0) { nc.save(); nc.globalAlpha = dim; nc.fillStyle = '#04060c'; nc.fillRect(0, 0, X.W, X.H); nc.restore(); }
  if (dim > 0) headphones(SC, nc, 1150, 470, 0.06 * Math.sin(lt * 2.4));       // the lamp dies but the phones keep the porthole light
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
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  clockAt(SC.behind(0.8), fc, 1540, 300, 8, 5);
  glow(fc, 1540, 300, 220, 'rgba(255,214,150,0.30)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const topY = deskReal(SC, mc, 1020, 900, s, MP.desk);
  keyAt(mc, SC, 1080, topY + 0.2 * s);
  for (let i = 0; i < 6; i++) { const y = topY + 0.28 * s - i * 9; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(870, y, 190 - i * 9, 8); }
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 790, 900, s);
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
  const c1 = T.cueAt(/^It had three small rooms/, 2.0);                        // the silent room on "noisy transmitter"
  const c2 = T.cueAt(/^one to work in/);                                       // the Marconi room on "one to work in"
  const c3 = T.cueAt(/^one to work in/, 1.6);                                  // the bed room on "one to sleep in"
  const rooms = [                                                              // one range of three small rooms, real proportions
    { x0: 288, w: 3.0, name: 'SILENT ROOM', on: U.ramp(t, c1, c1 + 0.7) },
    { x0: 288 + 3.35 * SCm, w: 3.6, name: 'MARCONI ROOM', on: U.ramp(t, c2, c2 + 0.7) },
    { x0: 288 + 7.25 * SCm, w: 3.0, name: 'BED ROOM', on: U.ramp(t, c3, c3 + 0.7) },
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
  chair(SC, nc, 800, 900, s);
  const A = operator(nc, phillips, lt, { x: 800, y: 900, s, yaw: 10, framing: 'medium',
    pose: [[0, 'write'], [0.9, 'write', { elN: 72 }], [1.8, 'write', { elN: 66 }], [2.7, 'write', { elN: 72 }]], face: 'focus' });
  headsetOver(nc, A);
  const topY = deskReal(SC, nc, 800, 950, s, MP.desk, true);              // the desk IN FRONT of him: covers his legs,
  keyAt(nc, SC, 700, topY + 0.2 * s);                                          // the key on it between him and us (SH03 layout)
  for (let i = 0; i < 5; i++) { const y = topY + 0.28 * s - i * 9; nc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; nc.fillRect(775, y, 120 - i * 7, 8); }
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
  const D = X.depth, lt = st.lt, s = 6.2, horizon = 520;                       // sky under half the frame
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon, SEA2);
  const berg = (x, w, h, a) => { mc.fillStyle = `rgba(205,220,235,${a})`;                      // the field ice around her
    mc.beginPath(); mc.moveTo(x, horizon + 2); mc.lineTo(x + w * 0.18, horizon - h); mc.lineTo(x + w * 0.45, horizon - h * 0.55);
    mc.lineTo(x + w * 0.7, horizon - h * 0.9); mc.lineTo(x + w, horizon + 2); mc.closePath(); mc.fill();
    mc.strokeStyle = 'rgba(120,150,190,0.5)'; mc.lineWidth = 4; mc.beginPath(); mc.moveTo(x - 14, horizon + 3); mc.lineTo(x + w + 14, horizon + 3); mc.stroke(); };
  berg(160, 240, 44, 0.8); berg(600, 150, 30, 0.65); berg(1890, 200, 46, 0.75); berg(2160, 150, 30, 0.6);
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
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  porthole(SC.behind(0.8), fc, 300, 290);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, CABF, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  const kC = SC.behind(0.5).pxPerM;                                            // the coat from refs/coat.json, drawn at HALF its real size
  mc.save(); mc.translate(590, 556); mc.rotate(0.05 * Math.sin(lt * 1.8));     // (the human's call); it hangs from the hook and sways
  SC.behind(0.5).draw(mc, COATP, { at: [-0.275 * kC, 1.1 * kC] });             // centred on the hook x, base line 1.1 m down
  mc.restore();
  wallHook(mc, 590, 568, 400);                                                 // the hook over the collar, clear of the porthole
  const topY = deskReal(SC, mc, 1150, 900, s, CP.desk);                   // desk top 0.75 m at Cottam's px per metre
  keyAt(mc, SC, 1050, topY + 0.2 * s);                                         // the key on the desk, his hand near it
  for (let i = 0; i < 4; i++) { const y = topY + 0.3 * s - i * 10; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(1135, y, 125 - i * 8, 9); }
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 1150, 900, s);
  const lean = U.ramp(lt, 3.6, 4.3);                                           // at the end he leans back, hands behind his head
  const A = PE.figure(nc, cottam, lt, R.motion({ x: 1150, y: 900, k: 1.73 * s / 300, yaw: 178, seat: [1150, 900 - 0.45 * s],
    pose: [[0, 'write', { chest: -12, neck: -14 }], [1.0, 'write', { elN: 74, chest: -12, neck: -14 }], [2.0, 'write', { elN: 68, chest: -12, neck: -14 }], [3.0, 'write', { elN: 74, chest: -12, neck: -14 }],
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

// ── 4c. section 2 shot functions (THE ROTA) ──
function panelText(tx, ctx, name, txt, x, y, size, col, a, align, edgeL, edgeR, edgeT, edgeB) {   // fails the build if text leaves its panel
  const w = tx.measure(ctx, txt, size), x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (x0 < edgeL || x0 + w > edgeR) throw new Error(`panel fit ${name}: "${txt}" spans ${Math.round(x0)}-${Math.round(x0 + w)}, panel ${edgeL}-${edgeR}`);
  if (edgeT != null && (y - size * 0.6 < edgeT || y + size * 0.6 > edgeB)) throw new Error(`panel fit ${name}: "${txt}" row ${Math.round(y - size * 0.6)}-${Math.round(y + size * 0.6)}, panel ${edgeT}-${edgeB}`);
  return tx.label(ctx, name, txt, x, y, size, col, a, align);
}
function wrapFit(tx, ctx, name, txt, w, size) {                                 // wrap + fail if one word sits alone on the last line
  const ls = tx.wrap(ctx, txt, w, size);
  if (ls.length > 1 && ls[ls.length - 1].trim().split(/\s+/).length === 1)
    throw new Error(`wrap fit ${name}: "${ls[ls.length - 1].trim()}" sits alone on the last line — widen the panel or rebalance the lines`);
  return ls;
}
function rotaBase(ctx, t, X, cue, draw, o = { }) {                              // the 24-h bar both rota graphics share
  const W = X.W, tx = X.tx, bx = 190, bw = W - 380, by = 350, bh = 300;        // 80% of the frame, 3x thicker
  const sh = o.startH || 16;
  ctx.fillStyle = '#101623'; ctx.fillRect(0, 0, W, X.H);
  ctx.strokeStyle = 'rgba(143,163,200,0.15)'; ctx.lineWidth = 2;
  for (let x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, X.H); ctx.stroke(); }
  for (let y = 60; y < X.H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const p = U.ease.out(U.ramp(t, cue, cue + 1.4));                             // the bar draws itself
  const hx = h => bx + bw * (((h - sh) % 24 + 24) % 24) / 24;                  // the bar runs startH → startH
  ctx.fillStyle = '#1c2434'; ctx.fillRect(bx, by, bw * p, bh);
  ctx.strokeStyle = '#4a5a80'; ctx.lineWidth = 6; ctx.strokeRect(bx, by, bw, bh);
  for (let h = sh; h < sh + 24; h += 2) { const x = hx(h), a = U.ramp(t, cue + (h - sh) / 24 * 1.4, cue + (h - sh) / 24 * 1.4 + 0.3);
    if (a < 0.02) continue; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = h % 4 ? 3 : 5;
    ctx.beginPath(); ctx.moveTo(x, by + bh); ctx.lineTo(x, by + bh + (h % 4 ? 14 : 24)); ctx.stroke(); ctx.restore(); }
  const hn = h => { h = ((h % 24) + 24) % 24; return h === 0 ? 'MIDNIGHT' : h === 12 ? 'NOON' : h < 12 ? h + ' AM' : (h - 12) + ' PM'; };
  for (let h = sh; h <= sh + 24; h += 4) { const a = U.ramp(t, cue + (h - sh) / 24 * 1.4, cue + (h - sh) / 24 * 1.4 + 0.4);
    if (a > 0.02) tx.label(ctx, 'rh' + sh + h, hn(h), h === sh + 24 ? bx + bw - 4 : hx(h), by + bh + 62, 46, '#8fa3c8', a, h === sh + 24 ? 'right' : 'center'); }
  draw(bx, bw, by, bh, hx);
  return { bx, bw, by, bh, hx };
}
function shRotaBar(ctx, st, t, X) {                                            // SH16: a 24-hour bar across the frame
  rotaBase(ctx, t, X, T.cueAt(/^Your day is a rota/), () => {});
}
function shRotaWatches(ctx, st, t, X) {                                        // SH17: the two six-hour watches fill the bar
  const cue1 = T.cueAt(/^Each man kept a watch/), cue2 = T.cueAt(/^At night, Phillips listened/);
  rotaBase(ctx, t, X, cue1, (bx, bw, by, bh, hx) => {
    const watch = (h0, h1, col, on) => { if (on < 0.02) return;
      const x0 = hx(h0), w = (hx(h1) - x0) * on;
      ctx.fillStyle = col; ctx.fillRect(x0, by + 8, w, bh - 16);
      ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(x0, by + 8, w, 6);
      glow(ctx, x0 + w, by + bh / 2, 90, 'rgba(255,190,110,0.4)', on); };
    watch(20, 26, '#8a5530', U.ramp(t, cue1 + 1.0, cue1 + 2.0));               // Phillips, 8 PM–2 AM
    watch(26, 32, '#33506b', U.ramp(t, cue2 + 2.6, cue2 + 3.3));               // Bride, 2–8 AM, ends ON the 8 AM tick
    const tx = X.tx;
    tx.label(ctx, 'wPhil', 'PHILLIPS · 8 PM–2 AM', hx(23), by - 70, 46, '#ffd9a8', U.ramp(t, cue1 + 1.4, cue1 + 2.0), 'center');
    tx.label(ctx, 'wBride', 'BRIDE · 2–8 AM', hx(29), by - 134, 46, '#c9d4e8', U.ramp(t, cue2 + 3.2, cue2 + 3.8), 'center');
  });
}
const FLB = { id: 'flb', cx: 960, yFar: 700, yNear: 960, wFar: 1750, wNear: 2150 };           // conv 0.23 — the bed room is SMALL
function shBrideDresses(db, st, t, X) {                                        // SH18: midnight — the clock, then Bride gets up
  const D = X.depth, lt = st.lt, s = 210;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  clockAt(SC.behind(1.6), fc, 1560, 280, 12, lt > 0.8 ? 1 : 0);                // midnight on the wall; the minute hand steps past it
  glow(fc, 1560, 280, 260, 'rgba(255,214,150,0.35)', 0.95);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLB, MP.floor, { cols: 8, rows: 4, col: 'rgba(20,10,4,0.35)', lw: 3 });
  bunk(mc, 720, 745, 400, 880, '#4a3226');                                     // the second berth, further along the wall
  bunk(mc, 170, 780, 420, 900, '#4a3226');                                     // Bride's berth: 2 m at this scale
  mc.fillStyle = '#5f4e3d'; mc.beginPath(); mc.moveTo(200, 760); mc.lineTo(520, 742);          // his blanket thrown back
  mc.lineTo(560, 800); mc.lineTo(240, 812); mc.closePath(); mc.fill();
  const nc = D.layerCtx(db, D.NEAR);
  const A = PE.figure(nc, bride, lt, R.motion({ x: 545, y: 900, k: 1.73 * s / 300, yaw: 12, seat: [545, 742],
    pose: [[0, 'sit'], [1.6, 'sit', { lean: -6, chest: -5 }], [2.4, 'stand'],
      [3.1, 'stand', { shN: 95, elN: 12, shF: 60, elF: 30, lean: -2 }],
      [3.8, 'stand', { shN: 26, elN: 58, shF: 34, elF: 64 }], [4.7, 'stand']] }),
    { name: 'bride dresses', framing: 'wide' });
  const ja = U.ramp(lt, 3.2, 4.2);                                             // he pulls the jacket on: the fronts close
  if (ja > 0.02) { const b = A.bbox, cy = b.y + b.h * 0.24, ch = b.h * 0.42, cxm = b.x + b.w / 2;
    nc.fillStyle = '#1d2740';
    nc.beginPath(); nc.roundRect(cxm - b.w * 0.36 * ja, cy, b.w * 0.36 * ja, ch, [10, 4, 4, 10]); nc.fill();
    nc.beginPath(); nc.roundRect(cxm, cy, b.w * 0.36 * ja, ch, [4, 10, 10, 4]); nc.fill();
    nc.strokeStyle = 'rgba(201,166,74,0.9)'; nc.lineWidth = 3;                 // three brass buttons
    for (let i = 0; i < 3; i++) if (ja > 0.5 + i * 0.16) { nc.beginPath(); nc.arc(cxm, cy + ch * (0.25 + i * 0.25), 4.5, 0, Math.PI * 2); nc.fill(); nc.stroke(); } }
  D.contactShadow(nc, 545, 904, 220, 20);
  const ins = 1 - U.ramp(lt, 1.2, 1.7);                                        // the shot OPENS on a close insert of the clock
  if (ins > 0.02) {
    nc.save(); nc.globalAlpha = ins;
    nc.fillStyle = '#1a1008'; nc.fillRect(0, 0, X.W, X.H);
    glow(nc, 960, 500, 700, 'rgba(255,190,110,0.5)', 1);
    const SCI = SC.behind(6);                                                  // the insert clock, 6x the room scale
    clockAt(SCI, nc, 960, 540, 12, lt > 0.8 ? 1 : 0);
    nc.restore();
  }
  return { planes: [FLB] };
}
function captionBacking(nc, X) {                                               // dark backing so captions stay readable
  nc.fillStyle = 'rgba(5,7,14,0.62)'; nc.fillRect(0, 898, X.W, 148);           // over light desk surfaces (rule: no light object in the band)
}
function shPhillipsSlump(db, st, t, X) {                                       // SH19: Phillips slumped, waist up, rubs his eyes
  const D = X.depth, lt = st.lt, s = 480;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  pigeonholes(fc, 130, 240, 380, 250, 4, 3, true);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 8, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const slump = { chest: 14, neck: 16, headTilt: 12, shN: 20, elN: 70, shF: 28, elF: 82 };
  const rub = { sit: 1, toN: 'brow', handN: 'flat', lean: 14, neck: 8, headTilt: 10, shF: 30, elF: 82 };
  const A = operator(nc, phillips, lt, { x: 960, y: 1200, s, yaw: 8, framing: 'close',
    pose: [[0, 'write', slump], [1.2, 'write', rub], [2.3, 'write', { ...rub, toN: 'ear' }], [3.3, 'write', slump]],
    face: [[0, 'tired', { lid: 0.6, gy: 0.5 }], [1.2, 'tired', { lid: 0.9, gy: 0.2 }], [2.3, 'tired', { lid: 0.9 }], [3.3, 'tired', { lid: 0.55, gy: 0.5 }]],
    name: 'phillips slump' });
  headsetOver(nc, A);
  const topY = deskReal(SC, nc, 960, 1200, s, MP.desk, true);            // the desk in front of him, at his waist
  keyAt(nc, SC, 800, topY + 0.08 * s);
  for (let i = 0; i < 6; i++) { const y = topY + 0.05 * s - i * 14; nc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; nc.fillRect(1060, y, 220 - i * 12, 12); }
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shBrideAccounts(db, st, t, X, q = 0) {                                // SH20/SH21: Bride at the desk, waist up, in the ledger
  const D = X.depth, lt = st.lt, s = 480;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  pigeonholes(fc, 1450, 240, 340, 230, 4, 3, true);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 8, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const A = operator(nc, bride, lt, { x: 780, y: 1200, s, yaw: 55, framing: 'close',
    pose: [[0, 'write', { headTilt: 14, neck: 6 }], [1.2, 'write', { elN: 64, headTilt: 14, neck: 6 }],
      [2.4, 'write', { elN: 74, headTilt: 14, neck: 6 }], [3.6, 'write', { elN: 66, headTilt: 14, neck: 6 }]],
    face: 'focus', name: 'bride ledger' });
  const topY = deskReal(SC, nc, 720, 1200, s, MP.desk, true);
  keyAt(nc, SC, 800, topY + 0.08 * s);
  const lx = 450, ly = topY + 4;                                               // the ledger open on the desk under his eyes
  nc.fillStyle = '#3c2214'; nc.fillRect(lx - 10, ly - 8, 330, 72);
  nc.fillStyle = MP.paper; nc.fillRect(lx, ly, 155, 56); nc.fillRect(lx + 165, ly, 155, 56);
  nc.strokeStyle = 'rgba(42,32,24,0.7)'; nc.lineWidth = 2;
  for (let i = 1; i < 3; i++) { nc.beginPath(); nc.moveTo(lx + 12, ly + i * 18); nc.lineTo(lx + 143, ly + i * 18); nc.stroke();
    nc.beginPath(); nc.moveTo(lx + 177, ly + i * 18); nc.lineTo(lx + 308, ly + i * 18); nc.stroke(); }
  const pen = Math.sin(lt * 5.2);                                              // the pen moves on the right page
  nc.strokeStyle = '#1d1b22'; nc.lineWidth = 5; nc.lineCap = 'round';
  nc.beginPath(); nc.moveTo(lx + 216 + pen * 11, ly + 12); nc.lineTo(lx + 248 + pen * 11, ly + 38); nc.stroke();
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shLedger(ctx, st, t, X) {                                             // SH22: the ledger — rows from the sourced rate (F33)
  const tx = X.tx, r0 = T.cueAt(/^Accounts, on a wireless desk/) + 0.6;
  ctx.fillStyle = '#101623'; ctx.fillRect(0, 0, X.W, X.H);
  ctx.strokeStyle = 'rgba(143,163,200,0.15)'; ctx.lineWidth = 2;
  for (let x = 60; x < X.W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, X.H); ctx.stroke(); }
  for (let y = 60; y < X.H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(X.W, y); ctx.stroke(); }
  const px0 = 540, py0 = 130, pw = 840, ph = 640, mL = px0 + 30, mR = px0 + pw - 30;
  ctx.fillStyle = '#e8ddc4'; ctx.beginPath(); ctx.roundRect(px0, py0, pw, ph, 10); ctx.fill();
  ctx.fillStyle = 'rgba(58,42,30,0.25)'; ctx.fillRect(px0 + pw / 2 - 3, py0 + 20, 6, ph - 40);   // the spine
  panelText(tx, ctx, 'illu', 'ILLUSTRATION', mR, py0 + 52, 30, '#8a7a5a', 0.9, 'right', mL, mR);
  const cols = [[px0 + 40, 'TIME'], [px0 + 250, 'TO'], [px0 + 470, 'WORDS']];
  for (const [cx2, name] of cols) panelText(tx, ctx, 'lc' + name, name, cx2, py0 + 120, 32, '#6b4a26', U.ramp(t, r0, r0 + 0.4), 'left', mL, mR);
  panelText(tx, ctx, 'lcCHARGE', 'CHARGE', mR, py0 + 120, 32, '#6b4a26', U.ramp(t, r0, r0 + 0.4), 'right', mL, mR);
  const charge = w => { const d = 150 + Math.max(0, w - 10) * 9;               // F33: via Cape Race, 12s 6d + 9d a word
    const lb = Math.floor(d / 240), rest = d - lb * 240;
    return lb ? `£${lb} ${Math.floor(rest / 12)}s${rest % 12 ? ` ${rest % 12}d` : ''}` : `${Math.floor(rest / 12)}s ${rest % 12}d`; };
  const rows = [['9:12 PM', 'NEW YORK', 24], ['10:03 PM', 'BOSTON', 128], ['10:41 PM', 'MONTREAL', 56],
    ['11:37 PM', 'BOSTON', 19], ['12:26 AM', 'NEW YORK', 212], ['1:14 AM', 'CHICAGO', 47]];
  rows.forEach((r, i) => { const a = U.ramp(t, r0 + 0.5 + i * 0.8, r0 + 1.0 + i * 0.8); if (a < 0.02) return;
    const y = py0 + 200 + i * 62;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgba(58,42,30,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mL, y + 26); ctx.lineTo(mR, y + 26); ctx.stroke();
    ctx.restore();
    panelText(tx, ctx, 'lr' + i + 'a', r[0], cols[0][0], y, 32, '#2a2018', a, 'left', mL, mR);
    panelText(tx, ctx, 'lr' + i + 'b', r[1], cols[1][0], y, 32, '#2a2018', a, 'left', mL, mR);
    panelText(tx, ctx, 'lr' + i + 'c', String(Math.round(r[2] * U.ease.out(a))), cols[2][0], y, 32, '#2a2018', a, 'left', mL, mR);
    panelText(tx, ctx, 'lr' + i + 'd', charge(r[2]), mR, y, 32, '#6b4a26', a, 'right', mL, mR); });
  panelText(tx, ctx, 'rate1', 'VIA CAPE RACE: 12s 6d FOR TEN WORDS', px0 + pw / 2, py0 + ph - 66, 30, '#6b4a26',
    U.ramp(t, r0 + 5.2, r0 + 5.8), 'center', mL, mR);
  panelText(tx, ctx, 'rate2', '9d FOR EACH WORD AFTER', px0 + pw / 2, py0 + ph - 26, 30, '#6b4a26',
    U.ramp(t, r0 + 5.4, r0 + 6.0), 'center', mL, mR);
}

// ── 4d. section 3 shot functions (THE TRAFFIC) ──
function tubeAndCapsule(nc, lt, s, deskTop) {                                  // the pneumatic tube (F34): wall receiver box above the desk, tube up the wall, capsule drops
  const bx = 1290, byTop = 340, bw = 0.34 * s, bh = 0.26 * s;                  // the box: 0.34 × 0.26 m at the room's scale
  const tw = 0.07 * s, tx0 = bx + bw / 2 - tw / 2;                             // the tube: 7 cm across, brass
  nc.fillStyle = '#6a5226'; nc.fillRect(tx0 - 5, -20, tw + 10, byTop + 25);    // the pipe, dark edge
  nc.fillStyle = '#a8843c'; nc.fillRect(tx0, -20, tw, byTop + 25);
  nc.fillStyle = 'rgba(255,236,180,0.45)'; nc.fillRect(tx0 + 6, -20, 8, byTop + 25);   // the lamp catch
  for (const by of [90, 240]) { nc.fillStyle = '#4a3a1c'; nc.fillRect(tx0 - 14, by, tw + 28, 12); }   // wall brackets
  nc.fillStyle = '#8a6a30'; nc.beginPath(); nc.roundRect(bx, byTop, bw, bh, 12); nc.fill();   // the receiver box
  nc.strokeStyle = '#5c4318'; nc.lineWidth = 5; nc.stroke();
  nc.fillStyle = '#c9a64a'; nc.beginPath(); nc.arc(bx + bw / 2, byTop + bh * 0.42, 0.05 * s, 0, Math.PI * 2); nc.fill();   // the door dial
  nc.fillStyle = '#5c4318'; nc.beginPath(); nc.roundRect(bx + bw * 0.2, byTop + bh - 24, bw * 0.6, 28, 8); nc.fill();      // the door
  const drop = U.ease.out(U.ramp(lt, 0.4, 1.0)), cy = byTop + bh + 30 + drop * Math.max(60, deskTop - byTop - bh - 70);   // the capsule falls from the door to the desk
  nc.save(); nc.translate(bx + bw / 2, cy); nc.rotate(0.14 * (1 - drop));
  nc.fillStyle = '#9a7a3c'; nc.beginPath(); nc.roundRect(-0.11 * s, -0.045 * s, 0.22 * s, 0.09 * s, 0.04 * s); nc.fill();
  nc.fillStyle = '#c9a64a'; nc.fillRect(-0.03 * s, -0.045 * s, 0.06 * s, 0.09 * s);
  nc.fillStyle = MP.paper; nc.fillRect(-0.075 * s, -0.045 * s, 0.05 * s, 0.09 * s);
  nc.restore();
  for (let i = 0; i < 4; i++) { const sp = U.ramp(lt, 1.1 + i * 0.28, 1.5 + i * 0.28);   // forms spill onto the desk
    if (sp < 0.02) continue;
    nc.save(); nc.globalAlpha = Math.min(1, sp * 1.4);
    nc.translate(bx + bw / 2 + (i - 1.5) * 150 * sp, deskTop - 30 + (i % 2) * 26 + sp * 24); nc.rotate((i - 1.5) * 0.09);
    nc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; nc.fillRect(-80, -22, 160, 44);
    nc.strokeStyle = 'rgba(42,32,24,0.5)'; nc.lineWidth = 2; nc.beginPath(); nc.moveTo(-60, -6); nc.lineTo(60, -6); nc.stroke();
    nc.restore(); }
}
function shTubeCapsule(db, st, t, X) {                                         // SH23: the pneumatic tube end; capsule drops
  const D = X.depth, lt = st.lt, s = 700;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 6, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const SCt = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(SCt, nc, 1050, 1250, s, MP.desk, true);
  for (let i = 0; i < 3; i++) { const y = topY + 8 - i * 10; nc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; nc.fillRect(640, y, 200 - i * 14, 11); }
  tubeAndCapsule(nc, lt, s, topY);
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shMarconigram(db, st, t, X) {                                         // SH24: a Marconigram form, close (ILLUSTRATION)
  const D = X.depth, lt = st.lt, tx = X.tx;
  D.fillBackground(db, '#241408');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#180d05'; fc.fillRect(0, 700, X.W, X.H - 700);
  glow(fc, 760, 180, 700, 'rgba(255,190,110,0.65)', 1);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, DESKC, '#8a5530');
  D.drawPlaneLip(mc, DESKC, 26, '#3a2212');
  const nc = D.layerCtx(db, D.NEAR);
  const settle = 1 - U.ease.out(U.ramp(lt, 0.05, 0.55));                       // the form settles on the desk
  nc.save(); nc.translate(0, settle * 26); nc.rotate(-0.028 + settle * 0.02);
  nc.fillStyle = '#efe6cf'; nc.save(); nc.shadowColor = 'rgba(0,0,0,0.5)'; nc.shadowBlur = 24;
  nc.fillRect(470, 170, 980, 640); nc.restore();
  nc.strokeStyle = 'rgba(42,32,24,0.6)'; nc.lineWidth = 3; nc.strokeRect(470, 170, 980, 640);
  const PL = 500, PR2 = 1420, PT = 180, PB = 800;                               // the page's own (unrotated) coordinates
  panelText(tx, nc, 'mgTitle', 'MARCONIGRAM', 960, 266, 54, '#2a2018', 1, 'center', PL, PR2, PT, PB);
  nc.strokeStyle = '#2a2018'; nc.lineWidth = 3; nc.beginPath(); nc.moveTo(530, 302); nc.lineTo(1390, 302); nc.stroke();
  panelText(tx, nc, 'mgIllu', 'ILLUSTRATION', 1390, 212, 30, '#8a7a5a', 0.95, 'right', PL, PR2, PT, PB);
  panelText(tx, nc, 'mgTo', 'TO:', 540, 380, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
  panelText(tx, nc, 'mgToTxt', 'MRS J. ARTHUR', 700, 380, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
  panelText(tx, nc, 'mgVia', 'VIA CAPE RACE', 540, 475, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
  nc.strokeStyle = 'rgba(107,74,38,0.8)'; nc.lineWidth = 4; nc.strokeRect(530, 440, 330, 66);
  const msg = ['ARRIVING WEDNESDAY', 'ALL WELL LOVE MARY'];                       // invented sender, ordinary person (ILLUSTRATION)
  const mw = [tx.measure(nc, msg[0], 36), tx.measure(nc, msg[1], 36)];            // underlines match the text width
  for (let i = 0; i < 2; i++) {
    panelText(tx, nc, 'mgMsg' + i, msg[i], 560, 560 + i * 62, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
    nc.strokeStyle = 'rgba(42,32,24,0.5)'; nc.lineWidth = 2;
    nc.beginPath(); nc.moveTo(560, 582 + i * 62); nc.lineTo(560 + mw[i], 582 + i * 62); nc.stroke();
  }
  const words = msg.join(' ').split(' ').length;                                  // signature counts, address does not (F33)
  panelText(tx, nc, 'mgWords', 'WORDS:', 540, 700, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
  panelText(tx, nc, 'mgWordsN', String(words), 760, 700, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
  panelText(tx, nc, 'mgChg', 'CHARGE:', 540, 764, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
  panelText(tx, nc, 'mgChgN', words <= 10 ? '12s 6d' : '12s 6d + ' + (words - 10) + ' × 9d', 800, 764, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
  nc.restore();
  captionBacking(nc, X);
  return { planes: [DESKC] };
}
function mapBase(ctx, X) {                                                     // the navy map family shared by SH25/SH26
  ctx.fillStyle = '#101623'; ctx.fillRect(0, 0, X.W, X.H);
  ctx.strokeStyle = 'rgba(143,163,200,0.15)'; ctx.lineWidth = 2;
  for (let x = 60; x < X.W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, X.H); ctx.stroke(); }
  for (let y = 60; y < X.H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(X.W, y); ctx.stroke(); }
}
function landmass(ctx, pts, fill = '#26314a', amp = 5) {                       // a landmass silhouette from real-ish outline points
  ctx.fillStyle = fill; ctx.beginPath();
  pts.forEach(([x, y], i) => { const jx = x + amp * Math.sin(i * 2.7), jy = y + amp * Math.cos(i * 1.9);
    i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); });
  ctx.closePath(); ctx.fill();
}
// simplified but real outlines (unit box 0..1 × 0..1, y down): Newfoundland with Cape Race at its
// SE tip, Britain with the Cornish peninsula and Wales, Ireland west of it — per the 1912 charts
const NF_U = [[0.55, 0.00], [0.75, 0.10], [0.90, 0.28], [0.94, 0.52], [1.00, 0.76], [0.80, 0.90], [0.58, 0.78], [0.32, 0.94], [0.06, 0.72], [0.00, 0.46], [0.16, 0.24], [0.36, 0.10]];
const GB_U = [[0.42, 0.00], [0.60, 0.05], [0.55, 0.12], [0.72, 0.16], [0.68, 0.26], [0.78, 0.33], [0.72, 0.42], [0.86, 0.50], [0.74, 0.56], [0.80, 0.64], [0.60, 0.70], [0.38, 0.72], [0.30, 0.78], [0.10, 0.86], [0.16, 0.79], [0.30, 0.70], [0.22, 0.60], [0.08, 0.56], [0.14, 0.48], [0.04, 0.40], [0.10, 0.30], [0.02, 0.24], [0.12, 0.16], [0.28, 0.10], [0.34, 0.04]];
const IE_U = [[0.30, 0.00], [0.55, 0.06], [0.65, 0.20], [0.60, 0.38], [0.45, 0.55], [0.30, 0.72], [0.12, 0.65], [0.05, 0.45], [0.10, 0.25], [0.20, 0.08]];
const polyAt = (u, x0, y0, w, h) => u.map(([ux, uy]) => [x0 + ux * w, y0 + uy * h]);
function shRouteMap(ctx, st, t, X) {                                           // SH25: Southampton → Cape Race, west LEFT, counter [250]
  const tx = X.tx, cue2 = T.cueAt(/^Between Southampton and Cape Race/), cue3 = T.cueAt(/^the two men got through about/);
  mapBase(ctx, X);
  landmass(ctx, polyAt(NF_U, 280, 300, 330, 270));                             // Newfoundland, left — Cape Race at its SE tip
  landmass(ctx, polyAt(IE_U, 1350, 430, 150, 200));                            // Ireland
  landmass(ctx, polyAt(GB_U, 1580, 300, 210, 330));                            // Britain, right
  const south = [1680, 545], cape = [610, 505], ctrl = [1150, 720];            // Southampton · Cape Race; the route sags south
  const p = U.ease.inOut(U.ramp(t, cue2, cue3 + 2.2));                         // the route draws westward; the ship rides it
  ctx.setLineDash([14, 12]); ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(south[0], south[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], cape[0], cape[1]); ctx.stroke();
  ctx.setLineDash([]);
  if (p > 0.02 && p < 1) {                                                     // the ship marker, nose along the route (right → left)
    const q = 1 - p;
    const qx = q * q * south[0] + 2 * q * p * ctrl[0] + p * p * cape[0];
    const qy = q * q * south[1] + 2 * q * p * ctrl[1] + p * p * cape[1];
    const ang = Math.atan2(2 * (q * (ctrl[1] - south[1]) + p * (cape[1] - ctrl[1])), 2 * (q * (ctrl[0] - south[0]) + p * (cape[0] - ctrl[0])));
    ctx.save(); ctx.translate(qx, qy); ctx.rotate(ang);
    ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-18, 18); ctx.lineTo(-18, -18); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd9a8';                                                   // the ports: dots on the coast
  for (const [dx, dy] of [south, cape]) { ctx.beginPath(); ctx.arc(dx, dy, 12, 0, Math.PI * 2); ctx.fill(); }
  tx.label(ctx, 'rmNF', 'NEWFOUNDLAND', 428, 394, 36, '#8fa3c8', U.ramp(t, cue2 + 0.2, cue2 + 0.7), 'center');
  tx.label(ctx, 'rmEN', 'ENGLAND', 1674, 392, 36, '#8fa3c8', U.ramp(t, cue2 + 0.2, cue2 + 0.7), 'center');
  tx.label(ctx, 'rmS', 'SOUTHAMPTON', 1680, 660, 44, '#c9d4e8', U.ramp(t, cue2 + 0.3, cue2 + 0.8), 'center');
  tx.label(ctx, 'rmC', 'CAPE RACE', 610, 630, 44, '#c9d4e8', U.ramp(t, cue2 + 0.6, cue2 + 1.1), 'center');
  const n = Math.round(250 * p);                                               // the counter climbs as the ship moves
  if (n > 0) { tx.label(ctx, 'rmN', String(n), 960, 170, 72, '#ffd9a8', 1, 'center');
    tx.label(ctx, 'rmL', 'MARCONIGRAMS', 960, 238, 36, '#8fa3c8', 1, 'center'); }
}
function shCapeRaceMap(ctx, st, t, X) {                                        // SH26: close on Newfoundland, Cape Race at the SE tip; the line to New York
  const tx = X.tx, cue4 = T.cueAt(/^Cape Race was the Marconi station/), cue5 = T.cueAt(/^the link that passed those/);
  mapBase(ctx, X);
  landmass(ctx, polyAt(NF_U, 400, 120, 640, 500));                             // Newfoundland, real simplified outline
  tx.label(ctx, 'crNL', 'NEWFOUNDLAND', 669, 295, 44, '#8fa3c8', U.ramp(t, cue4 + 0.3, cue4 + 0.9), 'center');
  const dotOn = U.ramp(t, cue4 + 0.6, cue4 + 1.1);                             // Cape Race, the SE tip
  if (dotOn > 0.02) { ctx.fillStyle = `rgba(255,217,168,${dotOn.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(1040, 500, 16, 0, Math.PI * 2); ctx.fill();
    glow(ctx, 1040, 500, 90, 'rgba(255,190,110,0.5)', dotOn); }
  tx.label(ctx, 'crCR', 'CAPE RACE · THE MARCONI STATION', 1430, 560, 40, '#ffd9a8', U.ramp(t, cue4 + 1.0, cue4 + 1.6), 'center');
  const lp = U.ease.out(U.ramp(t, cue5, cue5 + 2.0));                          // the relay line to New York, clear of every label
  if (lp > 0.02) {
    ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1040, 500);
    const seg = [[900, 700], [520, 780], [320, 820]];
    const total = seg.length, done = lp * total;
    ctx.lineTo(1040 + (seg[0][0] - 1040) * Math.min(1, done), 500 + (seg[0][1] - 500) * Math.min(1, done));
    for (let i = 1; i < total; i++) if (done > i) ctx.lineTo(seg[i][0], seg[i][1]);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,217,168,${(0.3 + 0.7 * Math.abs(Math.sin(t * 3))).toFixed(2)})`;   // New York blinks
    ctx.beginPath(); ctx.arc(320, 820, 14, 0, Math.PI * 2); ctx.fill();
  }
  tx.label(ctx, 'crNY', 'NEW YORK', 320, 730, 44, '#c9d4e8', U.ramp(t, cue5 + 1.4, cue5 + 2.0), 'center');
}
function shWorkingCapeRace(db, st, t, X) {                                     // SH27: Phillips sending, waist up; dots out of the window
  const D = X.depth, lt = st.lt, s = 430;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  nc_window(fc, 1400, 180, 400, 400, lt);                                      // the window with the coast beyond
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 6, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const press = Math.min(1, U.bump(lt, 0.5, 0.8, 0.1) + U.bump(lt, 1.3, 1.6, 0.1) + U.bump(lt, 2.1, 2.4, 0.1) + U.bump(lt, 3.0, 3.3, 0.1));
  const A = operator(nc, phillips, lt, { x: 640, y: 1150, s, yaw: 160, framing: 'close',
    pose: [[0, 'write'], [1.0, 'write', { elN: 70 }], [2.0, 'write', { elN: 64 }], [3.0, 'write', { elN: 70 }]],
    face: 'focus' });
  headsetOver(nc, A);
  const topY = deskReal(SC, nc, 640, 1150, s, MP.desk, true);
  keyAt(nc, SC, 700, topY + 0.04 * s, press);
  for (let i = 0; i < 9; i++) {                                                // the dots fly from the key out of the window
    const p = ((lt * 0.55 + i / 9) % 1);
    if (p > 0.92) continue;
    const qx = (1 - p) * (1 - p) * 720 + 2 * (1 - p) * p * 1150 + p * p * 1590;
    const qy = (1 - p) * (1 - p) * 830 + 2 * (1 - p) * p * 520 + p * p * 400;
    nc.fillStyle = `rgba(255,196,110,${(0.9 * Math.sin(Math.PI * p)).toFixed(3)})`;
    nc.beginPath(); nc.arc(qx, qy, 5, 0, Math.PI * 2); nc.fill();
  }
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function nc_window(fc, x, y, w, h, lt) {                                       // the night window; the coast beyond, the dots' target
  fc.fillStyle = '#0d1626'; fc.fillRect(x, y, w, h);
  for (let i = 0; i < 12; i++) { fc.fillStyle = `rgba(201,212,232,${(0.3 + 0.5 * U.hash(i * 7.7)).toFixed(2)})`;
    fc.fillRect(x + 20 + U.hash(i * 3.3) * (w - 40), y + 20 + U.hash(i * 9.1) * 120, 2.5, 2.5); }
  fc.fillStyle = '#16222f'; fc.fillRect(x, y + h * 0.62, w, h * 0.38);         // the sea in the window
  fc.fillStyle = '#1f2c3d';                                                    // the Newfoundland coast on the horizon
  fc.beginPath(); fc.moveTo(x + w * 0.55, y + h * 0.62);
  for (let i = 0; i <= 6; i++) fc.lineTo(x + w * (0.55 + i * 0.075), y + h * (0.62 - 0.05 * Math.abs(Math.sin(i * 1.7))));
  fc.lineTo(x + w, y + h * 0.62); fc.closePath(); fc.fill();
  fc.fillStyle = `rgba(255,217,168,${(0.5 + 0.5 * Math.abs(Math.sin(lt * 2.4))).toFixed(2)})`;
  fc.fillRect(x + w * 0.88, y + h * 0.545, 5, 9);                              // the station light, blinking
  fc.strokeStyle = '#4a2c14'; fc.lineWidth = 14; fc.strokeRect(x, y, w, h);
  fc.fillStyle = 'rgba(255,196,110,0.14)'; fc.fillRect(x + 14, y + 14, w - 28, h - 28);
}
function shBrideWalk(db, st, t, X) {                                           // SH28: Bride walks the boat deck with the slip
  const D = X.depth, lt = st.lt, s = 210;
  D.fillBackground(db, '#050912');
  const fc = D.layerCtx(db, D.FAR);
  nightSky(fc, X.W, 640);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 9, rows: 3, col: 'rgba(20,10,4,0.3)', lw: 3 });
  mc.fillStyle = '#1a2436'; mc.fillRect(0, 640, X.W, 12);                      // the rail rail
  for (let x = 60; x < X.W; x += 170) { mc.fillStyle = '#241408'; mc.fillRect(x, 640, 10, 190); }   // stanchions
  mc.fillStyle = '#241408'; mc.fillRect(1420, 240, 500, 420);                  // the deckhouse wall, right
  mc.fillStyle = '#ffe2ae'; mc.fillRect(1500, 330, 90, 60);                    // the lit wireless window
  glow(mc, 1545, 360, 130, 'rgba(255,190,110,0.4)', 0.75 + 0.2 * U.noise(lt * 2.2, 6));
  const nc = D.layerCtx(db, D.NEAR);
  const A = PE.figure(nc, bride, lt, R.motion({ x: [[0, 520], [6.2, 1380]], y: 900, k: 1.73 * s / 300,
    yaw: R.VIEWS.threeQuarter, walk: true, pose: 'carry' }), { name: 'bride walk', framing: 'medium' });
  nc.fillStyle = MP.paper;                                                     // the slip in his hand
  nc.save(); nc.translate(A.bbox.x + A.bbox.w * 0.62, A.bbox.y + A.bbox.h * 0.42); nc.rotate(0.2);
  nc.fillRect(-26, -16, 60, 34); nc.restore();
  D.contactShadow(nc, A.bbox.x + A.bbox.w / 2, 904, 200, 18);
  return { planes: [FLOORM] };
}
function shFormsPile(db, st, t, X) {                                           // SH29: the pile, high; one more form lands
  const D = X.depth, lt = st.lt, s = 700;
  D.fillBackground(db, '#241408');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#180d05'; fc.fillRect(0, 620, X.W, X.H - 620);
  glow(fc, 1160, 200, 720, 'rgba(255,190,110,0.7)', 1);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, DESKC, '#8a5530');
  D.drawPlaneLip(mc, DESKC, 26, '#3a2212');
  const nc = D.layerCtx(db, D.NEAR);
  for (let i = 0; i < 14; i++) {                                               // the pile, high
    nc.save(); nc.translate(760 + (i % 2) * 10 - (i > 9 ? (i - 9) * 7 : 0), 800 - i * 26);
    nc.rotate((i % 3 - 1) * 0.045);
    nc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; nc.fillRect(-160, -14, 320, 28);
    nc.strokeStyle = 'rgba(42,32,24,0.45)'; nc.lineWidth = 2; nc.beginPath(); nc.moveTo(-120, 0); nc.lineTo(120, 0); nc.stroke();
    nc.restore(); }
  const drop = U.ease.out(U.ramp(lt, 0.9, 1.5));                               // one more form lands on top
  if (drop < 1) { nc.save(); nc.translate(760, -60 + drop * (800 - 13 * 26 + 60));
    nc.rotate(0.1 * (1 - drop)); nc.fillStyle = MP.paper; nc.fillRect(-160, -14, 320, 28); nc.restore(); }
  captionBacking(nc, X);
  return { planes: [DESKC] };
}

// ── 4b. section 4 shot functions (THE MACHINE) ──
function sparkPress(lt) {                                                      // the silent-room rhythm: a flash on each key press
  let v = 0;
  for (let k = 0; k < 10; k++) v += U.bump(lt, 0.45 + k * 0.85, 0.75 + k * 0.85, 0.1);
  return Math.min(1, v);
}
function shSilentRoom(db, st, t, X) {                                          // SH30: the silent room — motor-generator, rotary gap under its cover, condensers (F15)
  const D = X.depth, lt = st.lt, s = 240;
  D.fillBackground(db, '#1a2430');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#3d4a58'; fc.fillRect(0, 0, X.W, 860);                        // the silent room's painted steel wall, cool
  fc.fillStyle = '#2c3742'; fc.fillRect(0, 860, X.W, 60);
  for (let i = 0; i < 5; i++) { fc.fillStyle = '#33404d'; fc.fillRect(120 + i * 380, 120, 240, 90); }   // vents
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, '#232c36', { cols: 8, rows: 4, col: 'rgba(8,12,18,0.4)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const floorY = 890;                                                           // all machinery clears the caption band
  // the motor-generator: motor + generator coupled, on a plinth
  mc.fillStyle = '#20262e'; mc.fillRect(360, floorY - 0.35 * s, 560, 0.35 * s);   // plinth
  for (const cx of [470, 700]) {                                                  // two coupled cylinders
    mc.fillStyle = '#4a5666'; mc.beginPath(); mc.roundRect(cx - 105, floorY - 0.35 * s - 1.05 * s, 210, 1.05 * s, 26); mc.fill();
    mc.fillStyle = 'rgba(190,210,235,0.18)'; mc.fillRect(cx - 90, floorY - 1.28 * s, 26, 0.85 * s);         // sheen
    mc.fillStyle = '#2c343f'; mc.fillRect(cx - 105, floorY - 0.35 * s - 1.13 * s, 210, 0.1 * s);            // end bell
    for (let i = 0; i < 5; i++) { mc.fillStyle = 'rgba(20,26,34,0.5)'; mc.fillRect(cx - 105, floorY - 1.0 * s + i * 0.16 * s, 210, 5); } }
  mc.fillStyle = '#3a4450'; mc.fillRect(575, floorY - 0.35 * s - 0.62 * s, 20, 0.62 * s);   // the coupling
  // the transmitter cabinet with the rotary spark gap under its lifted cover
  const cx = 1120, cw = 0.95 * s, ch = 1.9 * s;
  mc.fillStyle = '#454f5c'; mc.beginPath(); mc.roundRect(cx - cw / 2, floorY - ch, cw, ch, 10); mc.fill();
  mc.strokeStyle = '#242c36'; mc.lineWidth = 6; mc.strokeRect(cx - cw / 2, floorY - ch, cw, ch);
  mc.fillStyle = '#303945'; mc.fillRect(cx - cw / 2 + 20, floorY - ch + 24, cw - 40, 0.5 * s);            // the dial panel
  mc.fillStyle = '#c9d4e8'; mc.fillRect(cx - 26, floorY - ch + 60, 52, 8);
  const gapY = floorY - 1.05 * s;                                               // the gap: two electrodes + the rotating disc
  mc.fillStyle = '#c9a64a'; mc.fillRect(cx - 0.34 * s, gapY - 7, 0.2 * s, 14);
  mc.fillRect(cx + 0.14 * s, gapY - 7, 0.2 * s, 14);
  mc.save(); mc.translate(cx, gapY - 0.1 * s); mc.rotate(lt * 9);
  mc.strokeStyle = '#8a6a30'; mc.lineWidth = 9; mc.beginPath(); mc.arc(0, 0, 0.16 * s, 0.4, 2.4); mc.stroke();
  mc.beginPath(); mc.arc(0, 0, 0.16 * s, 3.5, 5.6); mc.stroke(); mc.restore();
  mc.strokeStyle = '#242c36'; mc.lineWidth = 5;                                 // the cover, lifted open above
  mc.beginPath(); mc.moveTo(cx - cw / 2 + 14, gapY - 0.42 * s); mc.lineTo(cx - 0.5 * s, gapY - 0.95 * s); mc.stroke();
  mc.fillStyle = 'rgba(200,220,245,0.12)'; mc.beginPath();                      // the cover's underside, catching spark light
  mc.moveTo(cx - cw / 2 + 14, gapY - 0.42 * s); mc.lineTo(cx - 0.5 * s, gapY - 0.95 * s); mc.lineTo(cx - 0.3 * s, gapY - 0.55 * s); mc.closePath(); mc.fill();
  const press = sparkPress(lt);                                                 // the spark flashes on each press
  if (press > 0.03) {
    glow(mc, cx, gapY - 0.04 * s, 200 * press, 'rgba(190,220,255,0.75)', press);
    mc.strokeStyle = `rgba(230,242,255,${(0.5 + 0.5 * press).toFixed(2)})`; mc.lineWidth = 4;
    mc.beginPath(); mc.moveTo(cx - 0.16 * s, gapY);
    mc.lineTo(cx - 0.05 * s, gapY - 14 * press); mc.lineTo(cx + 0.03 * s, gapY + 8 * press); mc.lineTo(cx + 0.16 * s, gapY - 4 * press); mc.stroke();
  }
  // the condensers: three Leyden jars on a low shelf, forward on the NEAR layer
  const nc = D.layerCtx(db, D.NEAR);
  const jShelf = floorY - 0.05 * s;                                             // the shelf line, clear of the caption band
  nc.fillStyle = '#333d49'; nc.fillRect(1500, jShelf, 380, 0.14 * s);
  for (let i = 0; i < 3; i++) { const jx = 1560 + i * 130;
    nc.fillStyle = 'rgba(205,225,245,0.5)'; nc.beginPath(); nc.roundRect(jx - 34, jShelf - 0.5 * s, 68, 0.5 * s, 14); nc.fill();
    nc.fillStyle = '#8a6a30'; nc.fillRect(jx - 34, jShelf - 0.28 * s, 68, 0.1 * s);
    nc.fillStyle = '#c9a64a'; nc.fillRect(jx - 8, jShelf - 0.59 * s, 16, 0.09 * s); }
  D.contactShadow(mc, 640, floorY + 6, 500, 22);
  D.contactShadow(mc, cx, floorY + 6, 320, 20);
  D.contactShadow(nc, 1690, floorY + 8, 300, 22);
  captionBacking(mc, X);
  return { planes: [FLOORM] };
}
function shAerialWires(db, st, t, X) {                                         // SH31: the aerial strung between the masts, real scale; a pulse runs the wires (F16)
  const D = X.depth, lt = st.lt, s = 6.8, horizon = 700;
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon);
  const SC = PR.scene({ pxPerM: s, x0: 45, baseY: horizon });
  nightShip(mc, SC, TIT, horizon, X.W, [[13.5, 12, 256, 8], [16.5, 12, 256, 8], [21, 34, 232, 12], [24.6, 56, 214, 12], [27.4, 56, 214, 12]]);
  const fT = [SC.x(partX(TIT, 'foreMast')[0]), horizon - partTop(TIT, 'foreMast') * s];
  const aT = [SC.x(partX(TIT, 'aftMast')[0]), horizon - partTop(TIT, 'aftMast') * s];
  for (let i = 0; i < 4; i++) {                                                 // the aerial: four wires, masthead to masthead
    const dy = i * 7;
    mc.strokeStyle = 'rgba(28,24,18,0.9)'; mc.lineWidth = 2;
    mc.beginPath(); mc.moveTo(fT[0], fT[1] + dy); mc.quadraticCurveTo(960, horizon - 56 * s + dy, aT[0], aT[1] + dy); mc.stroke();
  }
  for (let i = 0; i < 3; i++) {                                                 // the pulse sweeping the wires
    const p = (lt * 0.5 + i / 3) % 1, q = 1 - p;
    const px = q * q * fT[0] + 2 * q * p * 960 + p * p * aT[0];
    const py = q * q * (fT[1] + 10) + 2 * q * p * (horizon - 56 * s + 10) + p * p * (aT[1] + 10);
    glow(mc, px, py, 60, 'rgba(190,220,255,0.9)', 0.9 * Math.sin(Math.PI * p));
    mc.fillStyle = 'rgba(220,236,255,0.95)'; mc.beginPath(); mc.arc(px, py, 4, 0, Math.PI * 2); mc.fill();
  }
  waveFront(D.layerCtx(db, D.NEAR), X, X.H, lt);
  return { planes: [SEA] };
}
function shCoverOff(db, st, t, X) {                                            // SH32: the night before — cover off, both men working (F17)
  const D = X.depth, lt = st.lt, s = 270;
  D.fillBackground(db, '#1a2430');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#3d4a58'; fc.fillRect(0, 0, X.W, 880);
  fc.fillStyle = '#2c3742'; fc.fillRect(0, 880, X.W, 60);
  glow(fc, 700, 220, 620, 'rgba(255,214,150,0.34)', 0.9);                       // the work lamp
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, '#232c36', { cols: 8, rows: 4, col: 'rgba(8,12,18,0.4)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const floorY = 1040, cx = 1150, cw = 0.95 * s, ch = 1.9 * s;
  mc.fillStyle = '#454f5c'; mc.beginPath(); mc.roundRect(cx - cw / 2, floorY - ch, cw, ch, 10); mc.fill();   // the transmitter, cover off
  mc.strokeStyle = '#242c36'; mc.lineWidth = 6; mc.strokeRect(cx - cw / 2, floorY - ch, cw, ch);
  mc.fillStyle = '#232a33'; mc.fillRect(cx - cw / 2 + 16, floorY - ch + 18, cw - 32, ch - 40);              // the open front
  mc.fillStyle = '#c9a64a'; mc.fillRect(cx - 0.3 * s, floorY - 1.2 * s, 0.6 * s, 10);                       // a shelf inside
  mc.strokeStyle = '#242c36'; mc.lineWidth = 6;                                 // the cover leaning on the wall beside, clearly a panel
  mc.fillStyle = '#5a6675'; mc.beginPath(); mc.roundRect(cx + cw / 2 + 20, floorY - ch + 60, 26, ch - 100, 6); mc.fill(); mc.stroke();
  mc.fillStyle = 'rgba(220,232,248,0.35)'; mc.fillRect(cx + cw / 2 + 26, floorY - ch + 70, 8, ch - 120);
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 830, floorY, s);
  const P = operator(nc, phillips, lt, { x: 830, y: floorY, s, yaw: 150, framing: 'close',
    pose: [[0, 'kneel'], [2.5, 'kneel', { elN: 66 }], [4.5, 'kneel', { elN: 72 }]], face: 'focus' });       // Phillips at the base, tools in hand
  nc.fillStyle = '#8a94a3'; nc.save(); nc.translate(P.bbox.x + P.bbox.w * 0.75, P.bbox.y + P.bbox.h * 0.55); nc.rotate(0.5);
  nc.fillRect(-8, -60, 16, 120); nc.restore();                                  // the screwdriver
  glow(nc, 830, 760, 340, 'rgba(255,214,150,0.22)', 0.95);                      // the lamp pool on each man
  glow(nc, 1430, 760, 320, 'rgba(255,214,150,0.18)', 0.95);
  const B = PE.figure(nc, bride, lt, R.motion({ x: 1430, y: floorY, k: 1.73 * s / 300, yaw: 210,
    pose: [[0, 'reach'], [2.0, 'reach', { elN: 80 }], [4.0, 'reach', { elN: 68 }]], face: 'focus' }),
    { name: 'bride reach', framing: 'close' });                                 // Bride holding the cover edge
  D.contactShadow(nc, 830, floorY + 6, 240, 20);
  D.contactShadow(nc, 1430, floorY + 6, 240, 20);
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shClockSweep(ctx, st, t, X) {                                         // SH33: graphic clock — the hands sweep nearly six hours
  const lt = st.lt, cue4 = T.cueAt(/^The two men spent nearly six hours/), sweep = U.ease.inOut(U.ramp(lt, 0.4, 6.4));
  ctx.fillStyle = '#101623'; ctx.fillRect(0, 0, X.W, X.H);
  glow(ctx, 960, 470, 560, 'rgba(255,214,150,0.18)', 0.9);
  ctx.fillStyle = '#141c2c'; ctx.beginPath(); ctx.arc(960, 470, 300, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a64a'; ctx.lineWidth = 14; ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, big = i % 3 === 0;   // the hours
    ctx.strokeStyle = big ? '#c9d4e8' : 'rgba(143,163,200,0.5)'; ctx.lineWidth = big ? 9 : 4;
    ctx.beginPath(); ctx.moveTo(960 + Math.sin(a) * (big ? 250 : 262), 470 - Math.cos(a) * (big ? 250 : 262));
    ctx.lineTo(960 + Math.sin(a) * 278, 470 - Math.cos(a) * 278); ctx.stroke(); }
  const h0 = 7 + sweep * 6;                                                     // evening into the small hours: six hours
  const ha = (h0 % 12) * Math.PI / 6, ma = (h0 * 60 % 60) * 0 + sweep * 12 * Math.PI;   // minute hand: six full turns
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(960, 470); ctx.lineTo(960 + Math.sin(ha) * 150, 470 - Math.cos(ha) * 150); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(960, 470); ctx.lineTo(960 + Math.sin(ma) * 230, 470 - Math.cos(ma) * 230); ctx.stroke();
  ctx.fillStyle = '#c9a64a'; ctx.beginPath(); ctx.arc(960, 470, 18, 0, Math.PI * 2); ctx.fill();
  X.tx.label(ctx, 'ckSix', 'SIX HOURS', 960, 850, 44, '#8fa3c8', U.ramp(lt, 5.4, 6.2), 'center');
}
function shPigeonholes(db, st, t, X) {                                         // SH34: the forms pile into the pigeonholes while the set is dead
  const D = X.depth, lt = st.lt, s = 340;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 8, rows: 4, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const cx = 1240, rw = 4 * 0.26 * s + 60, rh = 3 * 0.3 * s + 50, rx = cx - rw / 2, ry = 240;   // the rack: 4 × 3 holes
  mc.fillStyle = '#4a2f1a'; mc.fillRect(rx, ry, rw, rh);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const hx = rx + 26 + c * 0.26 * s, hy = ry + 22 + r * 0.3 * s;
    mc.fillStyle = '#241708'; mc.fillRect(hx, hy, 0.24 * s - 8, 0.26 * s - 8);
    const on = U.ramp(lt, 0.5 + (r * 4 + c) * 0.32, 0.9 + (r * 4 + c) * 0.32);  // the forms file in, one by one
    if (on > 0.02) { mc.save(); mc.translate(hx + 4, hy + (0.26 * s - 12) * on);
      mc.fillStyle = MP.paper; mc.fillRect(0, 0, 0.24 * s - 16, 9);
      mc.fillStyle = '#e2d6bc'; mc.fillRect(0, -10 * on, 0.24 * s - 16, 9 * Math.min(1, on * 2));
      mc.restore(); }
  }
  const nc = D.layerCtx(db, D.NEAR);
  const dcx = 380;                                                              // the dead set, dark, at the left
  nc.fillStyle = '#2c333d'; nc.beginPath(); nc.roundRect(dcx - 0.5 * s, 460, 1.0 * s, 1.75 * s, 12); nc.fill();
  nc.strokeStyle = '#181d26'; nc.lineWidth = 6; nc.strokeRect(dcx - 0.5 * s, 460, 1.0 * s, 1.75 * s);
  nc.fillStyle = 'rgba(143,163,200,0.16)'; nc.fillRect(dcx - 0.3 * s, 540, 0.6 * s, 0.3 * s);   // its dark dial
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shSetBackOn(db, st, t, X) {                                           // SH35: the set back on; Phillips sending fast (F18)
  const D = X.depth, lt = st.lt, s = 430;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  nc_window(fc, 1400, 180, 400, 400, lt);                                       // the window with the coast beyond
  fc.fillStyle = '#2c333d'; fc.beginPath(); fc.roundRect(60, 120, 1.0 * s, 1.75 * s, 12); fc.fill();   // the set, alive again
  fc.strokeStyle = '#181d26'; fc.lineWidth = 6; fc.strokeRect(60, 120, 1.0 * s, 1.75 * s);
  fc.fillStyle = 'rgba(143,163,200,0.7)'; fc.fillRect(60 + 0.2 * s, 200, 0.6 * s, 0.3 * s);     // the lit dial
  glow(fc, 60 + 0.5 * s, 240, 200, 'rgba(190,220,255,0.5)', 0.8 + 0.2 * U.noise(lt * 3, 5));
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 6, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  let press = 0;                                                                // sending fast: a press every half-second
  for (let k = 0; k < 20; k++) press += U.bump(lt, 0.35 + k * 0.5, 0.6 + k * 0.5, 0.08);
  press = Math.min(1, press);
  const A = operator(nc, phillips, lt, { x: 640, y: 1150, s, yaw: 30, framing: 'close',
    pose: [[0, 'write'], [1.0, 'write', { elN: 70 }], [2.0, 'write', { elN: 64 }], [3.0, 'write', { elN: 70 }]],
    face: 'focus' });                                                          // 3/4 to us, the rig draws the headset
  const topY = deskReal(SC, nc, 640, 1150, s, MP.desk, true);
  keyAt(nc, SC, 700, topY + 0.04 * s, press);
  for (let i = 0; i < 12; i++) {                                                // the dots stream out of the window, faster
    const p = ((lt * 1.15 + i / 12) % 1);
    if (p > 0.92) continue;
    const qx = (1 - p) * (1 - p) * 720 + 2 * (1 - p) * p * 1150 + p * p * 1590;
    const qy = (1 - p) * (1 - p) * 830 + 2 * (1 - p) * p * 520 + p * p * 400;
    nc.fillStyle = `rgba(255,196,110,${(0.9 * Math.sin(Math.PI * p)).toFixed(3)})`;
    nc.beginPath(); nc.arc(qx, qy, 5, 0, Math.PI * 2); nc.fill();
  }
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shThreeShips(ctx, st, t, X) {                                         // SH36: three ships to scale on one sea (269 / 170 / 136 m)
  const tx = X.tx, cue9 = T.cueAt(/^Now compare the Californian/), cue10 = T.cueAt(/^Her operator was Cyril Evans/);
  const s = 5.7;                                                                // ONE px-per-metre: the Titanic spans ~80% of the width
  ctx.fillStyle = '#050912'; ctx.fillRect(0, 0, X.W, X.H);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(201,212,232,${(0.15 + 0.3 * U.hash(i * 7.3)).toFixed(2)})`;
    ctx.fillRect(U.hash(i * 3.1) * X.W, U.hash(i * 9.7) * X.H * 0.92, 2.2, 2.2); }
  const ships = [
    { spec: TIT, base: 470, name: 'TITANIC · 269 M', rows: [[13.5, 12, 256, 8], [16.5, 12, 256, 8], [21, 34, 232, 12]] },
    { spec: CARP, base: 690, name: 'CARPATHIA · 170 M', rows: [[7, 8, 160, 7], [9.5, 8, 160, 7]] },
    { spec: CAL, base: 845, name: 'CALIFORNIAN · 136 M', rows: [[5.5, 8, 128, 7], [8, 8, 128, 7]] },
  ];                                                                            // three rows, bows aligned left, labels under each
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });                          // ONE scale family for all three
  for (const sh of ships) {
    const ext = PR.extent(sh.spec.parts), ax = 140 - ext.x0 * s, w = ext.w * s;
    SC.draw(ctx, sh.spec, { at: [ax, sh.base], clipBelow: sh.base });
    ctx.strokeStyle = 'rgba(150,170,200,0.4)'; ctx.lineWidth = 2;               // each row's waterline
    ctx.beginPath(); ctx.moveTo(120, sh.base); ctx.lineTo(ax + w + 60, sh.base); ctx.stroke();
    for (const [ym, xa, xb, step] of sh.rows) {
      for (let xm = xa; xm <= xb; xm += step) {
        ctx.fillStyle = 'rgba(255,196,120,0.85)';
        ctx.beginPath(); ctx.arc(ax + (xm - ext.x0) * s, sh.base - ym * s, Math.max(1.3, 0.26 * s), 0, Math.PI * 2); ctx.fill();
      }
    }
    sh.labelX = ax + w / 2;
  }
  const d0 = cue10 - cue9;                                                      // the labels appear one by one
  tx.label(ctx, 'tsT', ships[0].name, ships[0].labelX, 540, 40, '#c9d4e8', U.ramp(t, cue9 + 0.5, cue9 + 1.0), 'center');
  tx.label(ctx, 'tsC', ships[1].name, ships[1].labelX, 752, 40, '#c9d4e8', U.ramp(t, cue9 + 0.5 + d0 / 3, cue9 + 1.0 + d0 / 3), 'center');
  tx.label(ctx, 'tsK', ships[2].name, ships[2].labelX, 880, 40, '#c9d4e8', U.ramp(t, cue9 + 0.5 + 2 * d0 / 3, cue9 + 1.0 + 2 * d0 / 3), 'center');
}
// real positions for the range maps, one projection and one px-per-mile for everything (F35, F36):
// Titanic CQD position 41°46'N 50°14'W; Cape Race station 46°39.6'N 53°04.3'W (Cape Race light,
// y 46.66 / x -53.07); the Californian stopped 10–20 miles away (F36) — drawn mid-range, 15 miles
// NNE of the Titanic. Newfoundland is drawn in the same projection, its SE tip at Cape Race.
const GEO = { lat0: 46.66, lon0: 53.071, x0: 1134, y0: 330, mpp: 0.95 };       // Cape Race pins the frame
const GEOCOS = Math.cos(44.5 * Math.PI / 180);
const geo = (lat, lon) => [GEO.x0 + (GEO.lon0 - lon) * 60 * GEOCOS * GEO.mpp, GEO.y0 - (lat - GEO.lat0) * 60 * GEO.mpp];
const NF_BOX = { latT: 50.384, latB: 45.484, lonW: 58.57, lonE: 53.07 };       // sized so the outline's SE tip is Cape Race
const geoPoly = (u, box) => u.map(([ux, uy]) => geo(box.latT - uy * (box.latT - box.latB), box.lonW + ux * (box.lonE - box.lonW)));
function rangeMap(ctx, X, lt, grow) {                                          // the shared range map for SH37/SH38
  mapBase(ctx, X);
  landmass(ctx, geoPoly(NF_U, NF_BOX));                                        // Newfoundland, west left, real outline
  const cape = geo(46.66, 53.071), tit = geo(41.767, 50.233), cal = geo(41.998, 50.104);
  const rEv = 250 * GEO.mpp * (grow ? U.ease.out(U.ramp(lt, 0.4, 2.6)) : 1);   // Evans's reach: exactly 250 miles at this scale
  ctx.setLineDash([16, 12]); ctx.strokeStyle = 'rgba(143,163,200,0.75)'; ctx.lineWidth = 5;   // dashed: an estimate
  ctx.beginPath(); ctx.arc(cal[0], cal[1], rEv, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const wp = U.ease.inOut(U.ramp(lt, grow ? 2.4 : 0, grow ? 3.6 : 1.2));                    // she was working Cape Race that night (F01, F13)
  if (wp > 0.02) {
    ctx.strokeStyle = `rgba(255,217,168,${(0.85 * wp).toFixed(2)})`; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(tit[0], tit[1]); ctx.quadraticCurveTo(1160, 480, cape[0], cape[1]); ctx.stroke();
  }
  for (const [p, c] of [[tit, '#ffd9a8'], [cal, '#8fa3c8']]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1], 12, 0, Math.PI * 2); ctx.fill(); }
  const blink = 0.4 + 0.6 * Math.abs(Math.sin(lt * 3));                        // Cape Race blinks
  ctx.fillStyle = `rgba(255,217,168,${blink.toFixed(2)})`;
  ctx.beginPath(); ctx.arc(cape[0], cape[1], 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(201,212,232,0.8)'; ctx.lineWidth = 4;                // scale bar: 100 miles at the map's scale
  ctx.beginPath(); ctx.moveTo(300, 840); ctx.lineTo(300 + 100 * GEO.mpp, 840); ctx.stroke();
  for (const sx of [300, 300 + 100 * GEO.mpp]) { ctx.beginPath(); ctx.moveTo(sx, 832); ctx.lineTo(sx, 848); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(201,212,232,0.8)'; ctx.lineWidth = 4;                // north arrow
  ctx.beginPath(); ctx.moveTo(300, 400); ctx.lineTo(300, 340); ctx.moveTo(291, 352); ctx.lineTo(300, 340); ctx.lineTo(309, 352); ctx.stroke();
  return { cape, tit, cal, rEv };
}
function shRangeCircles(ctx, st, t, X) {                                       // SH37: the 250-mile circle, one map scale
  const tx = X.tx;
  const { cape, cal, rEv } = rangeMap(ctx, X, st.lt, true);
  void cape; void cal;
  tx.label(ctx, 'rcC', 'CAPE RACE', 1080, 285, 40, '#c9d4e8', U.ramp(st.lt, 0.4, 1.0), 'center');
  tx.label(ctx, 'rcE', 'EVANS · 250 MILES', 330, 560, 40, '#8fa3c8', U.ramp(st.lt, 1.2, 1.9), 'left');
  if (st.lt > 1.9) { ctx.strokeStyle = 'rgba(143,163,200,0.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(770, 555); ctx.lineTo(1020, 568); ctx.stroke(); }             // leader to the circle
  tx.label(ctx, 'rcT', 'TITANIC', 1530, 605, 40, '#ffd9a8', U.ramp(st.lt, 2.2, 2.9), 'left');
  tx.label(ctx, 'rcK', 'CALIFORNIAN', 1530, 662, 40, '#8fa3c8', U.ramp(st.lt, 2.6, 3.3), 'left');
  if (st.lt > 2.9) { ctx.strokeStyle = 'rgba(201,212,232,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(1520, 600); ctx.lineTo(1262, 598); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1520, 656); ctx.lineTo(1268, 596); ctx.stroke(); }
  tx.label(ctx, 'rcW', 'WORKING CAPE RACE', 330, 240, 36, '#ffd9a8', U.ramp(st.lt, 3.4, 4.1), 'left');
}
function shCapeRaceReach(ctx, st, t, X) {                                      // SH38: Cape Race outside Evans's circle
  const tx = X.tx;
  rangeMap(ctx, X, st.lt, false);
  tx.label(ctx, 'rrC', 'CAPE RACE', 1080, 285, 40, '#c9d4e8', U.ramp(st.lt, 0.3, 0.9), 'center');
  tx.label(ctx, 'rrE', 'EVANS · 250 MILES', 330, 560, 40, '#8fa3c8', 1, 'left');
  ctx.strokeStyle = 'rgba(143,163,200,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(770, 555); ctx.lineTo(1020, 568); ctx.stroke();
  tx.label(ctx, 'rrT', 'TITANIC', 1530, 605, 40, '#ffd9a8', 1, 'left');
  tx.label(ctx, 'rrK', 'CALIFORNIAN', 1530, 662, 40, '#8fa3c8', 1, 'left');
  ctx.strokeStyle = 'rgba(201,212,232,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1520, 600); ctx.lineTo(1262, 598); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1520, 656); ctx.lineTo(1268, 596); ctx.stroke();
  tx.label(ctx, 'rrW', 'WORKING CAPE RACE', 330, 240, 36, '#ffd9a8', U.ramp(st.lt, 0.6, 1.3), 'left');
  tx.label(ctx, 'rrOut', 'OUT OF EVANS\'S REACH', 330, 330, 36, '#c9d4e8', U.ramp(st.lt, 1.4, 2.1), 'left');
}
function shTwoWorlds(db, st, t, X) {                                           // SH39: split — Titanic linked to land, Californian only to ships
  const D = X.depth, lt = st.lt, s = 380;
  D.fillBackground(db, '#050912');
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 10, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  nc.fillStyle = '#1a2634'; nc.fillRect(952, 0, 16, X.H);                       // the divider
  nc.fillStyle = 'rgba(201,212,232,0.25)'; nc.fillRect(952, 0, 3, X.H);
  const L = { x: 952, y: 0, w: 952, h: X.H };                                   // left: the Titanic's room, warm
  nc.save(); nc.beginPath(); nc.rect(0, 0, 952, X.H); nc.clip();
  marconiWall(nc, 952);
  nc_window(nc, 560, 150, 330, 340, lt);                                        // the window: the coast and the Cape Race light beyond
  nc.fillStyle = '#0e1626'; nc.beginPath();                                     // a headland with the lighthouse on it
  nc.moveTo(566, 428); nc.quadraticCurveTo(700, 380, 884, 420); nc.lineTo(884, 484); nc.lineTo(566, 484); nc.closePath(); nc.fill();
  nc.fillStyle = '#232c3a'; nc.fillRect(776, 300, 22, 90);                      // the tower
  nc.fillStyle = '#1a212c'; nc.fillRect(770, 288, 34, 14);
  nc.fillStyle = `rgba(255,217,168,${(0.45 + 0.55 * Math.abs(Math.sin(lt * 3))).toFixed(2)})`;
  nc.beginPath(); nc.arc(787, 280, 7, 0, Math.PI * 2); nc.fill();               // Cape Race light, blinking
  glow(nc, 787, 280, 60, 'rgba(255,217,168,0.35)', 0.9);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const A = operator(nc, phillips, lt, { x: 330, y: 1150, s, yaw: 30, framing: 'close',
    pose: [[0, 'write'], [1.2, 'write', { elN: 68 }], [2.4, 'write', { elN: 72 }]], face: 'focus' });
  const topY = deskReal(SC, nc, 330, 1150, s, MP.desk, true);
  keyAt(nc, SC, 390, topY + 0.04 * s, Math.min(1, U.bump(lt, 0.5, 0.8, 0.1) + U.bump(lt, 1.4, 1.7, 0.1) + U.bump(lt, 2.3, 2.6, 0.1)));
  for (let i = 0; i < 7; i++) {                                                 // his dots go out to the Cape Race light
    const p = ((lt * 0.7 + i / 7) % 1);
    if (p > 0.9) continue;
    const qx = (1 - p) * (1 - p) * 430 + 2 * (1 - p) * p * 620 + p * p * 787;
    const qy = (1 - p) * (1 - p) * 850 + 2 * (1 - p) * p * 520 + p * p * 280;
    nc.fillStyle = `rgba(255,196,110,${(0.9 * Math.sin(Math.PI * p)).toFixed(3)})`;
    nc.beginPath(); nc.arc(qx, qy, 5, 0, Math.PI * 2); nc.fill();
  }
  nc.restore();
  nc.save(); nc.beginPath(); nc.rect(968, 0, X.W - 968, X.H); nc.clip();        // right: the Californian's cabin, dim
  cabinWall(nc, X.W, X.H, 1450);
  nc.fillStyle = '#0d1626'; nc.fillRect(1400, 150, 330, 340);                   // his window: only one ship's light out there
  nc.fillStyle = '#16222f'; nc.fillRect(1400, 362, 330, 128);
  nc.fillStyle = `rgba(255,217,168,${(0.5 * (0.5 + 0.5 * Math.abs(Math.sin(lt * 2)))).toFixed(2)})`;
  nc.fillRect(1620, 356, 5, 8);
  glow(nc, 1622, 360, 40, 'rgba(255,217,168,0.3)', 0.8);
  nc.strokeStyle = '#4a2c14'; nc.lineWidth = 12; nc.strokeRect(1400, 150, 330, 340);
  const B = operator(nc, evansSet, lt, { x: 1290, y: 1150, s, yaw: 14, framing: 'close',
    pose: [[0, 'write'], [1.6, 'write', { elN: 64 }]], face: 'tired' });       // 3/4 to us, tired, his own rig headset
  const topYr = deskReal(SC, nc, 1290, 1150, s, '#4a3626', true);
  keyAt(nc, SC, 1350, topYr + 0.04 * s, Math.min(1, U.bump(lt, 1.0, 1.3, 0.1) + U.bump(lt, 2.8, 3.1, 0.1)));
  for (let i = 0; i < 5; i++) {                                                 // his dots go only to the single ship's light
    const p = ((lt * 0.7 + i / 5) % 1);
    if (p > 0.9) continue;
    const qx = (1 - p) * (1 - p) * 1380 + 2 * (1 - p) * p * 1520 + p * p * 1622;
    const qy = (1 - p) * (1 - p) * 850 + 2 * (1 - p) * p * 560 + p * p * 360;
    nc.fillStyle = `rgba(255,196,110,${(0.75 * Math.sin(Math.PI * p)).toFixed(3)})`;
    nc.beginPath(); nc.arc(qx, qy, 4, 0, Math.PI * 2); nc.fill();
  }
  nc.restore();
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}

// ── 4f. THE WARNINGS (SH40–SH47, cold blue-grey; ice never near the Titanic) ──
function warningSlip(ctx, x, y, w, h, a = 1) {                                  // a warning slip: paper with ruled lines
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 12;
  ctx.fillStyle = MP.paper; ctx.fillRect(x, y, w, h); ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(42,32,24,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  for (let i = 1; i < 4; i++) { ctx.strokeStyle = 'rgba(107,74,38,0.35)';
    ctx.beginPath(); ctx.moveTo(x + 14, y + (h * i) / 4); ctx.lineTo(x + w - 14, y + (h * i) / 4); ctx.stroke(); }
  ctx.restore();
}
const WARN5 = [['CARONIA', '9 AM'], ['BALTIC', '1.42 PM'], ['AMERIKA', '1.45 PM'], ['CALIFORNIAN', '7.30 PM'], ['MESABA', '9.40 PM']];   // F20, British Report
function shWarningsCard(ctx, st, t, X) {                                        // SH40: the five warnings of 14 April (F20), the list is the subject
  const tx = X.tx, lt = st.lt;
  ctx.fillStyle = '#0e1620'; ctx.fillRect(0, 0, X.W, X.H);
  glow(ctx, 960, 460, 820, 'rgba(143,163,200,0.10)', 0.9);
  tx.label(ctx, 'wTitle', 'ICE WARNINGS · 14 APRIL 1912', 960, 170, 52, '#c9d4e8', U.ramp(lt, 0.2, 0.9), 'center');
  WARN5.forEach(([nm, tm], i) => {
    const a = U.ramp(lt, 1.0 + i * 0.55, 1.5 + i * 0.55), y = 290 + i * 118;
    tx.label(ctx, 'wN' + i, nm, 820, y, 64, i === 3 ? '#ffd9a8' : '#c9d4e8', a, 'center');
    tx.label(ctx, 'wT' + i, tm, 1230, y, 50, i === 3 ? '#ffd9a8' : '#8fa3c8', a, 'center');
    if (a > 0.55) for (let k = i; k >= 0; k--) warningSlip(ctx, 1500 + (i - k) * 5, 700 - k * 24, 250, 104, k === i ? 1 : 0.92);
  });
}
function shEvansSlip(db, st, t, X) {                                            // SH41: Evans at his desk, then a close insert of the slip (F21)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 280;
  if (lt < 1.5) {                                                               // first: Evans visible at his desk, no slip over him
    D.fillBackground(db, CP.wall);
    const fc = D.layerCtx(db, D.FAR);
    cabinWall(fc, X.W, X.H, 700);
    const mc = D.layerCtx(db, D.MID);
    D.drawPlane(mc, FLC, CP.floor, { cols: 8, rows: 4, col: 'rgba(10,16,13,0.4)', lw: 3 });
    const nc = D.layerCtx(db, D.NEAR);
    const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
    const topY = deskReal(SC, nc, 960, 1120, s, CP.desk, true);
    keyAt(nc, SC, 1080, topY + 0.05 * s, Math.min(1, U.bump(lt, 0.6, 0.9, 0.1)));
    operator(nc, evans, lt, { x: 960, y: 1120, s, yaw: 30, framing: 'close',
      pose: [[0, 'write'], [1.2, 'write', { elN: 70 }]], face: 'tired' });      // just written, tired
    captionBacking(nc, X);
    return { planes: [FLC] };
  }
  const il = lt - 1.5, a = U.ramp(il, 0, 0.35);                                 // then: a close insert, the slip on the desk
  D.fillBackground(db, '#3a2410');
  const mc = D.layerCtx(db, D.MID);
  mc.fillStyle = '#5b3a1e'; mc.fillRect(0, 0, X.W, X.H);
  for (let y = 120; y < X.H; y += 160) { mc.strokeStyle = 'rgba(30,16,6,0.5)'; mc.lineWidth = 4;
    mc.beginPath(); mc.moveTo(0, y); mc.lineTo(X.W, y); mc.stroke(); }
  glow(mc, 960, 40, 940, 'rgba(255,190,110,0.35)', 1);
  const nc = D.layerCtx(db, D.NEAR);
  nc.save(); nc.globalAlpha = a; nc.shadowColor = 'rgba(0,0,0,0.55)'; nc.shadowBlur = 26;
  nc.fillStyle = MP.paper; nc.fillRect(460, 240, 1000, 540); nc.shadowBlur = 0;
  nc.strokeStyle = 'rgba(42,32,24,0.55)'; nc.lineWidth = 4; nc.strokeRect(460, 240, 1000, 540); nc.restore();
  panelText(tx, nc, 'es1', '3 LARGE BERGS', 960, 430, 56, MP.ink, a, 'center', 490, 1430, 270, 750);
  panelText(tx, nc, 'es2', '5 MILES TO SOUTHWARD', 960, 530, 56, MP.ink, a, 'center', 490, 1430, 270, 750);
  panelText(tx, nc, 'es3', '6.30 P.M.', 960, 660, 40, '#6b4a26', a, 'center', 490, 1430, 270, 750);   // his time (British Report, Evans 8943); 7.30 is the Titanic's received time (SH44)
  captionBacking(nc, X);
  return { planes: [] };
}
function shipSil(ctx, cx, base, s, name, tx, key, lit) {                        // a small night silhouette with its name
  const hull = [[-95, 0], [95, 0], [78, -26], [-78, -26]];
  ctx.fillStyle = '#161d29'; ctx.beginPath(); hull.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * s, base + y * s) : ctx.moveTo(cx + x * s, base + y * s))); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1b2331'; ctx.fillRect(cx - 12 * s, base - 74 * s, 24 * s, 48 * s);        // funnel
  ctx.strokeStyle = '#1b2331'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 52 * s, base - 26 * s); ctx.lineTo(cx + 52 * s, base - 110 * s); ctx.stroke();   // mast
  if (lit) { ctx.fillStyle = 'rgba(255,217,168,0.9)'; ctx.fillRect(cx + 50 * s, base - 112 * s, 4, 7); }
  tx.label(ctx, key, name, cx, base + 52, 36, '#8fa3c8', 1, 'center');
}
function shAntillianDots(ctx, st, t, X) {                                       // SH42: the warning goes to the Antillian; the Titanic listens in
  const tx = X.tx, lt = st.lt;
  ctx.fillStyle = '#0e1620'; ctx.fillRect(0, 0, X.W, X.H);
  ctx.strokeStyle = 'rgba(143,163,200,0.25)'; ctx.lineWidth = 3;                // the path from ship to ship
  ctx.beginPath(); ctx.moveTo(360, 640); ctx.quadraticCurveTo(960, 420, 1560, 640); ctx.stroke();
  shipSil(ctx, 300, 760, 1.5, 'CALIFORNIAN', tx, 'adC', true);
  shipSil(ctx, 1620, 760, 1.5, 'THE ANTILLIAN', tx, 'adA', true);
  const hx = 960, hy = 470;                                                     // the Titanic's headphones on the path
  ctx.strokeStyle = '#2b2e36'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(hx, hy + 8, 52, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.strokeStyle = '#3a3e48'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(hx, hy + 8, 52, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  for (const g of [-1, 1]) { ctx.fillStyle = '#262b34'; ctx.beginPath(); ctx.ellipse(hx + g * 54, hy + 16, 17, 27, 0, 0, Math.PI * 2); ctx.fill(); }
  tx.label(ctx, 'adL', 'TITANIC · LISTENING IN', hx, 610, 36, '#ffd9a8', U.ramp(lt, 0.8, 1.5), 'center');
  for (let i = 0; i < 7; i++) {                                                 // the dots travel ship to ship
    const p = (lt * 0.45 + i / 7) % 1; if (p > 0.94) continue;
    const q = 1 - p, x = q * q * 360 + 2 * q * p * 960 + p * p * 1560, y = q * q * 640 + 2 * q * p * 420 + p * p * 640;
    ctx.fillStyle = `rgba(143,183,224,${(0.9 * Math.sin(Math.PI * p)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 3; i++) {                                                 // every third one drops into the headphones
    const p = (lt * 0.45 + 0.5 + i / 3) % 1; if (p > 0.9) continue;
    const q = 1 - p, x = q * q * 920 + 2 * q * p * 960 + p * p * 990, y = q * q * 470 + 2 * q * p * 500 + p * p * 470;
    ctx.fillStyle = `rgba(255,196,110,${(0.85 * Math.sin(Math.PI * p)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  }
}
function shEvansReply(db, st, t, X) {                                           // SH43: the reply, as Evans remembered it (F22); Bride took it (US Q13581)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 260;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 6, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  let press = 0; for (let k = 0; k < 4; k++) press += U.bump(lt, 1.2 + k * 0.9, 1.5 + k * 0.9, 0.09);
  const topY = deskReal(SC, nc, 1440, 870, s, MP.desk, true);
  keyAt(nc, SC, 1500, topY + 0.05 * s, Math.min(1, press));
  operator(nc, bride, lt, { x: 1440, y: 870, s, yaw: 30, framing: 'close',
    pose: [[0, 'write'], [1.2, 'write', { elN: 68 }]], face: 'focus' });
  captionBacking(nc, X);
  const a = U.ramp(lt, 0.3, 1.0);                                               // the quote card, top-left, wide enough for balanced lines (F22)
  const qt = '"It is all right. I heard you sending it to the \'Antillian,\' and I have got it."';
  const cw = 1240, ls = wrapFit(tx, nc, 'qEvans', qt, cw - 60, 40), qh = 64 + ls.length * 56 + 62;
  tx.claim('qEvans', 74, 124, cw + 12, qh + 8);
  tx.panel(nc, 80, 132, cw, qh, a);
  ls.forEach((ln, k) => tx.outlined(nc, ln, 80 + cw / 2, 132 + 54 + k * 56, 40, '#ffe9c4', 'center', a));
  tx.outlined(nc, '— EVANS, THE BRITISH INQUIRY', 80 + cw / 2, 132 + qh - 34, 30, '#c9d4e8', 'center', a * 0.9);
  return { planes: [FLOORM] };
}
function shSlipOnDesk(db, st, t, X) {                                           // SH44: the warning reaches the Marconi room desk
  const D = X.depth, lt = st.lt, tx = X.tx, s = 300;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  nc_window(fc, 300, 170, 340, 330, lt);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 8, rows: 4, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(SC, nc, 1330, 1120, s, MP.desk, true);
  keyAt(nc, SC, 1400, topY + 0.05 * s, Math.min(1, U.bump(lt, 0.8, 1.1, 0.1)));
  operator(nc, bride, lt, { x: 1330, y: 1120, s, yaw: 30, framing: 'close',
    pose: [[0, 'write'], [1.8, 'write', { elN: 66 }]], face: 'focus' });
  const a = U.ramp(lt, 0.3, 1.0);                                               // the slip, a close insert on the desk
  nc.save(); nc.globalAlpha = a; nc.shadowColor = 'rgba(0,0,0,0.5)'; nc.shadowBlur = 18;
  nc.fillStyle = MP.paper; nc.fillRect(300, 600, 680, 250); nc.shadowBlur = 0;
  nc.strokeStyle = 'rgba(42,32,24,0.55)'; nc.lineWidth = 3; nc.strokeRect(300, 600, 680, 250); nc.restore();
  panelText(tx, nc, 'sd1', '3 LARGE BERGS', 640, 680, 40, MP.ink, a, 'center', 320, 960, 615, 835);
  panelText(tx, nc, 'sd2', '5 MILES TO SOUTHWARD', 640, 740, 40, MP.ink, a, 'center', 320, 960, 615, 835);
  panelText(tx, nc, 'sd3', 'RECEIVED 7.30 P.M.', 640, 806, 30, '#6b4a26', a, 'center', 320, 960, 615, 835);
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shBrideBridgeWalk(db, st, t, X) {                                      // SH45: Bride walks the deck toward the bridge (F23)
  const D = X.depth, lt = st.lt, s = 210;
  D.fillBackground(db, '#050912');
  const fc = D.layerCtx(db, D.FAR);
  nightSky(fc, X.W, 640);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 9, rows: 3, col: 'rgba(20,10,4,0.3)', lw: 3 });
  mc.fillStyle = '#1a2436'; mc.fillRect(0, 640, X.W, 12);                       // the rail
  for (let x = 60; x < X.W; x += 170) { mc.fillStyle = '#241408'; mc.fillRect(x, 640, 10, 190); }
  mc.fillStyle = '#241408'; mc.fillRect(1430, 220, 490, 440);                   // the bridge deckhouse, right
  mc.fillStyle = '#2e3c50'; mc.fillRect(1560, 320, 120, 340);                   // its door
  mc.fillStyle = '#ffe2ae'; mc.fillRect(1450, 300, 70, 56);                     // a lit port beside it
  glow(mc, 1485, 328, 110, 'rgba(255,190,110,0.35)', 0.75 + 0.2 * U.noise(lt * 2.2, 6));
  const nc = D.layerCtx(db, D.NEAR);
  const A = PE.figure(nc, bride, lt, R.motion({ x: [[0, 480], [6.2, 1380]], y: 900, k: 1.73 * s / 300,
    yaw: R.VIEWS.threeQuarter, walk: true, pose: 'carry' }), { name: 'bride bridge walk', framing: 'medium' });
  nc.fillStyle = MP.paper;                                                      // the slip in his hand
  nc.save(); nc.translate(A.bbox.x + A.bbox.w * 0.62, A.bbox.y + A.bbox.h * 0.42); nc.rotate(0.2);
  nc.fillRect(-26, -16, 60, 34); nc.restore();
  D.contactShadow(nc, A.bbox.x + A.bbox.w / 2, 904, 200, 18);
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shBrideHandsSlip(db, st, t, X) {                                       // SH46: Bride hands the slip in at the bridge (F23)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 210;
  D.fillBackground(db, '#101822');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#1c2634'; fc.fillRect(0, 0, X.W, 620);
  for (const [wx, ww] of [[180, 400], [1340, 400]]) {                           // the bridge windows, night beyond
    fc.fillStyle = '#0a1220'; fc.fillRect(wx, 160, ww, 300);
    fc.fillStyle = 'rgba(201,212,232,0.5)'; fc.fillRect(wx + 60, 220, 3, 3); fc.fillRect(wx + ww - 90, 300, 3, 3);
    fc.strokeStyle = '#2c3848'; fc.lineWidth = 10; fc.strokeRect(wx, 160, ww, 300);
  }
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, PLHP, '#20262e', { cols: 8, rows: 3, col: 'rgba(8,12,18,0.4)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const k = 1.73 * s / 300;
  const A = PE.figure(nc, bride, lt, R.motion({ x: 700, y: 900, k, yaw: 12,
    pose: [[0, 'present'], [1.8, 'present', { shN: 56, elN: 22 }]], face: 'focus' }), { name: 'bride hand', framing: 'medium' });
  const O = PE.figure(nc, officer, lt, R.motion({ x: 1250, y: 900, k, yaw: -12,
    pose: [[0, 'attention'], [1.8, 'reach', { shF: 62, elF: 24 }]], face: 'neutral' }), { name: 'officer bridge', framing: 'medium' });
  const pass = U.ramp(lt, 1.0, 1.8);                                            // the slip: in Bride's hand, then into the officer's
  const hx = U.lerp(A.handN[0], O.handF[0], pass), hy = U.lerp(A.handN[1], O.handF[1], pass) - 6;
  nc.save(); nc.translate(hx, hy); nc.rotate(0.14);
  nc.fillStyle = MP.paper; nc.fillRect(-30, -19, 60, 38);
  nc.strokeStyle = 'rgba(42,32,24,0.5)'; nc.lineWidth = 2; nc.strokeRect(-30, -19, 60, 38); nc.restore();
  const ca = U.ramp(lt, 2.2, 2.9);                                              // the delivered card: two balanced lines, no lone word
  const L1 = 'DELIVERED TO THE BRIDGE', L2 = 'ABOUT TWO MINUTES LATER';
  const cw = Math.max(tx.measure(nc, L1, 40), tx.measure(nc, L2, 40)) + 68;
  tx.claim('delivered', 50, 110, cw, 162);
  tx.panel(nc, 50, 110, cw, 162, ca);
  tx.outlined(nc, L1, 50 + cw / 2, 110 + 56, 40, tx.COL.pale, 'center', ca);
  tx.outlined(nc, L2, 50 + cw / 2, 110 + 112, 40, tx.COL.pale, 'center', ca);
  D.contactShadow(nc, 700, 906, 190, 16); D.contactShadow(nc, 1250, 906, 190, 16);
  captionBacking(nc, X);
  return { planes: [PLHP] };
}
function shSlipsFan(ctx, st, t, X) {                                            // SH47: the accounts differ (F24)
  const tx = X.tx, lt = st.lt;
  ctx.fillStyle = '#0e1620'; ctx.fillRect(0, 0, X.W, X.H);
  WARN5.forEach(([nm], i) => {
    const a = U.ramp(lt, 0.3 + i * 0.4, 0.9 + i * 0.4), x = 260 + i * 322, y = 640, rot = -0.16 + i * 0.08;   // slips and names live above the caption band
    const fade = i === 4 ? U.lerp(0.92, 0.32, U.ramp(lt, 2.2, 4.0)) : 1;        // the Mesaba slip fades
    ctx.save(); ctx.globalAlpha = a * fade; ctx.translate(x, y); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 12;
    ctx.fillStyle = MP.paper; ctx.fillRect(-125, -95, 250, 150); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(42,32,24,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(-125, -95, 250, 150);
    for (let l = 0; l < 3; l++) { ctx.strokeStyle = 'rgba(107,74,38,0.35)';
      ctx.beginPath(); ctx.moveTo(-105, -55 + l * 40); ctx.lineTo(105, -55 + l * 40); ctx.stroke(); }
    ctx.restore();
    tx.label(ctx, 'fN' + i, nm, x, 828, 36, i === 4 ? `rgba(201,212,232,${(0.35 + 0.65 * fade).toFixed(2)})` : '#c9d4e8', a, 'center');
    if (i === 4 && fade < 0.85) tx.label(ctx, 'fQ', '?', x, 640, 72, '#ffd9a8', U.ramp(lt, 2.6, 3.3), 'center');
  });
}

// ── 4g. THE OTHER DESK (SH48–SH57, Californian cabin, grey-green) ──
function shCrossSea(db, st, t, X) {                                             // SH48: across the dark sea, lit window to lit window
  const D = X.depth, lt = st.lt, s = 4.5, horizon = 700;
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon);
  const p = U.ease.inOut(U.ramp(lt, 0.25, 4.3));
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: horizon });                    // one scene, one scale; the pan is a translate
  const offT = 355 - 2200 * p, offC = 773 + 1750 * (1 - p);
  mc.save(); mc.translate(offT, 0);
  nightShip(mc, SC, TIT, horizon, X.W, [[13.5, 12, 256, 8], [16.5, 12, 256, 8], [21, 34, 232, 12], [24.6, 56, 214, 12], [27.4, 56, 214, 12]]);
  const wx = SC.x(SUITE_X), wy = horizon - 30.2 * s;                            // her wireless window: the brightest thing out here
  if (wx > -80 - offT && wx < X.W + 80 - offT) { mc.fillStyle = '#ffe2ae'; mc.fillRect(wx - 11, wy - 8, 22, 12);
    glow(mc, wx, wy, 90, 'rgba(255,190,110,0.55)', 0.8 + 0.2 * U.noise(lt * 3.2, 4)); }
  mc.restore();
  mc.save(); mc.translate(offC, 0);
  nightShip(mc, SC, CAL, horizon, X.W, [[7.8, 6, 132, 6], [8.8, 6, 132, 6], [11.4, 58, 86, 5]]);
  const bx2 = SC.x(83), by2 = horizon - 14.4 * s;
  if (bx2 > -60 - offC && bx2 < X.W + 60 - offC) { mc.fillStyle = '#ffe2ae'; mc.fillRect(bx2 - 14, by2 - 8, 28, 11);
    glow(mc, bx2, by2, 70, 'rgba(255,214,150,0.55)', 0.5 + 0.5 * Math.abs(U.noise(lt * 5.5, 11))); }
  mc.restore();
  const ia = U.ramp(p, 0.55, 0.85);                                             // the field ice shows around the Californian only
  for (const [bxx, bww, bhh] of [[430, 240, 46], [1260, 150, 30], [1560, 200, 38]]) {
    if (ia < 0.02) break;
    mc.fillStyle = `rgba(205,220,235,${(0.75 * ia).toFixed(3)})`;
    mc.beginPath(); mc.moveTo(bxx, horizon + 2); mc.lineTo(bxx + bww * 0.18, horizon - bhh); mc.lineTo(bxx + bww * 0.45, horizon - bhh * 0.55);
    mc.lineTo(bxx + bww * 0.7, horizon - bhh * 0.9); mc.lineTo(bxx + bww, horizon + 2); mc.closePath(); mc.fill();
  }
  waveFront(D.layerCtx(db, D.NEAR), X, X.H, lt);
  return { planes: [SEA] };
}
function shEvansBar(ctx, st, t, X) {                                            // SH49: Evans's day fills the 24-hour bar (F25)
  rotaBase(ctx, t, X, T.cueAt(/^He told the American inquiry/), (bx, bw, by, bh, hx) => {
    const tx = X.tx, cue = T.cueAt(/^He told the American inquiry/);
    [[7.0, 8.0], [8.75, 12.5], [13.25, 17.5], [18.25, 23.33]].forEach(([h0, h1], i) => {   // watch blocks with the meal breaks between
      const a = U.ramp(t, cue + 0.4 + i * 1.1, cue + 0.9 + i * 1.1); if (a < 0.02) return;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#8fa3c8';
      ctx.fillRect(hx(h0), by + 26, hx(h1) - hx(h0), bh - 52); ctx.restore();
    });
    const ae = U.ramp(t, cue + 4.2, cue + 5.0);
    tx.label(ctx, 'eb7', '7 AM', hx(7), by - 40, 44, '#c9d4e8', ae, 'center');
    tx.label(ctx, 'eb11', '11:20 PM', hx(23.33), by - 40, 44, '#ffd9a8', ae, 'center');
  }, { startH: 6 });
}
function shEvansChin(db, st, t, X) {                                            // SH50: waist up, chin on hand, the clock at 11:20 (F25)
  const D = X.depth, lt = st.lt, s = 480;
  D.fillBackground(db, CP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 480);
  clockAt(SC.behind(0.8), fc, 480, 300, 11, 20);
  glow(fc, 480, 300, 260, 'rgba(216,207,168,0.32)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 8, rows: 4, col: 'rgba(10,14,12,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const nod = Math.sin(lt * 1.6) * 6;                                           // the head nods: fifteen hours
  operator(nc, evans, lt, { x: 1050, y: 1200, s, yaw: 30, framing: 'close',
    pose: [[0, 'think', { sit: 1, headTilt: 10 + nod }], [1.8, 'think', { sit: 1, headTilt: 12 + nod }]], face: 'tired' });
  const topY = deskReal(SC, nc, 1050, 1200, s, CP.desk, true);                  // the desk in front of him, at his waist
  keyAt(nc, SC, 900, topY + 0.1 * s);
  SC.draw(nc, MAGGIE, { at: [1050, topY + 0.1 * s] });
  captionBacking(nc, X);
  return { planes: [FLC] };
}
function shOneManSplit(db, st, t, X) {                                          // SH51: two operators vs one (F07/F25)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 205;
  D.fillBackground(db, '#101418');
  const fc = D.layerCtx(db, D.FAR);
  fc.save(); fc.beginPath(); fc.rect(0, 0, 1090, X.H); fc.clip(); marconiWall(fc, 1090); fc.restore();
  fc.save(); fc.beginPath(); fc.rect(1090, 0, X.W - 1090, X.H); fc.clip(); cabinWall(fc, X.W, X.H, 1550); fc.restore();
  fc.fillStyle = '#05070a'; fc.fillRect(1078, 0, 24, X.H);
  fc.fillStyle = '#8a6a3a'; fc.fillRect(1087, 0, 6, X.H);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLMID, MP.floor, { cols: 5, rows: 4, col: 'rgba(20,10,4,0.35)', lw: 3 });
  D.drawPlane(mc, FLR, CP.floor, { cols: 5, rows: 4, col: 'rgba(10,14,12,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 300, 890, s);                                                   // left: the two men BEHIND their desks, facing us
  const A1 = operator(nc, phillips, lt, { x: 300, y: 890, s, yaw: 12, pose: [[0, 'write']], face: 'focus', framing: 'medium', name: 'phillips two' });
  headsetOver(nc, A1);
  const topL1 = deskReal(SC, nc, 300, 935, s, MP.desk, true);                   // the desk in front covers his legs
  keyAt(nc, SC, 350, topL1 + 0.2 * s);
  chair(SC, nc, 740, 890, s);
  const A2 = operator(nc, bride, lt, { x: 740, y: 890, s, yaw: 12, pose: [[0, 'write']], face: 'focus', framing: 'medium', name: 'bride two' });
  headsetOver(nc, A2);
  const topL2 = deskReal(SC, nc, 740, 935, s, MP.desk, true);
  keyAt(nc, SC, 790, topL2 + 0.2 * s);
  chair(SC, nc, 1520, 890, s);                                                  // right: Evans alone, same pattern
  operator(nc, evans, lt, { x: 1520, y: 890, s, yaw: 12, pose: [[0, 'write']], face: 'tired', framing: 'medium', name: 'evans one' });
  const topR = deskReal(SC, nc, 1520, 935, s, CP.desk, true);
  keyAt(nc, SC, 1570, topR + 0.2 * s);
  nc.save(); nc.beginPath(); nc.rect(1090, 0, X.W - 1090, X.H); nc.clip();
  nc.fillStyle = 'rgba(4,7,11,0.30)'; nc.fillRect(1090, 0, X.W - 1090, X.H); nc.restore();
  tx.label(nc, 'sp2', 'TWO OPERATORS', 520, 210, 34, '#ffe2ae', U.ramp(lt, 0.3, 1.0), 'center');
  tx.label(nc, 'sp1', 'ONE OPERATOR', 1520, 210, 34, '#c9d4e8', U.ramp(lt, 0.3, 1.0), 'center');
  captionBacking(nc, X);
  return { planes: [FLMID, FLR] };
}
function shEvansCalled(db, st, t, X) {                                          // SH52: Evans calls; the reply, dimmer this time (F02)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 210;
  D.fillBackground(db, CP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 640);
  clockAt(SC.behind(0.8), fc, 1600, 300, 11, 30);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 8, rows: 4, col: 'rgba(10,14,12,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  let press = 0; for (let k = 0; k < 3; k++) press += U.bump(lt, 1.0 + k * 1.1, 1.35 + k * 1.1, 0.1);
  const topY = deskReal(SC, nc, 1330, 935, s, CP.desk, true);
  keyAt(nc, SC, 1400, topY + 0.2 * s, Math.min(1, press));
  operator(nc, evans, lt, { x: 1330, y: 890, s, yaw: 30, framing: 'medium',
    pose: [[0, 'write'], [1.0, 'write', { elN: 66 }]], face: 'tired' });
  captionBacking(nc, X);
  const a = 0.72 * U.ramp(lt, 2.6, 3.4);                                        // the reply card, dimmer than the cold open's (F02)
  const qt = '"Shut up, shut up, I am busy; I am working Cape Race."';          // EVANS'S account — nobody recorded what the Titanic sent
  const ls = wrapFit(tx, nc, 'qShut', qt, 640, 36), qh = 56 + ls.length * 50 + 62;
  tx.claim('qShut', 80, 120, 700, qh + 8);
  tx.panel(nc, 80, 128, 700, qh, a);
  ls.forEach((ln, k) => tx.outlined(nc, ln, 80 + 350, 128 + 48 + k * 50, 36, '#e8d9b8', 'center', a));
  tx.outlined(nc, '— EVANS, THE AMERICAN INQUIRY', 80 + 350, 128 + qh - 32, 30, '#9aa4b8', 'center', a);
  return { planes: [FLC] };
}
function shKeepOut(ctx, st, t, X) {                                             // SH53: the two accounts differ (F26 conflict)
  const tx = X.tx, lt = st.lt;
  ctx.fillStyle = '#0e1620'; ctx.fillRect(0, 0, X.W, X.H);
  glow(ctx, 960, 420, 800, 'rgba(143,163,200,0.08)', 0.9);
  const a1 = U.ramp(lt, 0.0, 0.2), a2 = U.ramp(lt, 1.6, 2.3);                   // the first card is up from the first frame
  const ls1 = wrapFit(tx, ctx, 'ko1', '"Shut up, shut up, I am busy; I am working Cape Race."', 780, 38);
  const h1 = 56 + ls1.length * 52 + 96;
  tx.claim('ko1', 60, 170, 840, h1);
  tx.panel(ctx, 60, 170, 840, h1, a1);
  ls1.forEach((ln, k) => tx.outlined(ctx, ln, 480, 170 + 52 + k * 52, 38, '#ffe9c4', 'center', a1));
  tx.outlined(ctx, '— THE AMERICAN INQUIRY', 480, 170 + h1 - 44, 30, '#c9d4e8', 'center', a1);
  const h2 = 56 + 52 + 96;
  tx.claim('ko2', 1150, 170, 680, h2);
  tx.panel(ctx, 1150, 170, 680, h2, a2 * 0.8);
  tx.outlined(ctx, '"Keep out."', 1490, 170 + 78, 44, 'rgba(233,228,210,0.85)', 'center', a2);
  tx.outlined(ctx, '— THE BRITISH INQUIRY', 1490, 170 + h2 - 44, 30, '#8fa3c8', 'center', a2);
  tx.label(ctx, 'koD', 'ACCOUNTS DIFFER', 960, 820, 52, '#ffd9a8', U.ramp(lt, 2.3, 3.0), 'center');
}
function shPhonesDown(db, st, t, X) {                                           // SH54: the phones go on the hook — now we know why (F04)
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#232b27');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, X.W, X.H);
  glow(fc, 1150, 220, 640, 'rgba(216,207,168,0.5)', 1);
  const SC = PR.scene({ pxPerM: 1400, x0: 0, baseY: 0 });
  clockAt(SC.behind(0.9), fc, 300, 260, 11, 30);
  const mc = D.layerCtx(db, D.MID);
  wallHook(mc, 1150, 452, 800);
  mc.fillStyle = 'rgba(9,13,11,0.22)'; mc.fillRect(0, 560, X.W, X.H - 560);
  const nc = D.layerCtx(db, D.NEAR);
  const lift = U.ease.out(U.ramp(lt, 0.1, 1.2)), yPh = 790 - lift * 322;
  const t2 = Math.max(0, lt - 1.2);
  const ang = lt < 1.2 ? 0.1 * Math.sin(lt * 2.6) * (1 - lift)                  // the swing from his fist, the settle,
    : 0.06 * Math.sin(t2 * 2.2) * Math.exp(-t2 * 0.7) + 0.035 * Math.sin(t2 * 1.15);   // then a gentle sway that never quite stops
  headphones(SC, nc, 1150, yPh - 6, ang);
  const drop = U.ramp(lt, 1.2, 1.9);
  armAndHand(nc, 1150, yPh + drop * drop * 620, lt < 1.35, 1 - U.ramp(lt, 3.6, 4.4));   // the arm lowers and leaves
  captionBacking(nc, X);
  return { planes: [DESKC] };
}
function maggieBand(ctx, x0, by, s, off, a = 1) {                               // the iron band, dashed so the run shows
  const px = m => x0 + m * s, py = m => by - m * s;
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(143,183,224,0.85)'; ctx.lineWidth = Math.max(4, 0.004 * s); ctx.setLineDash([0.006 * s, 0.008 * s]);
  ctx.lineDashOffset = -off;
  ctx.beginPath(); ctx.moveTo(px(0.13), py(0.22)); ctx.lineTo(px(0.412), py(0.22)); ctx.stroke();
  ctx.lineDashOffset = off;
  ctx.beginPath(); ctx.moveTo(px(0.13), py(0.09)); ctx.lineTo(px(0.412), py(0.09)); ctx.stroke();
  ctx.restore();
}
function shMaggieDiagram(ctx, st, t, X) {                                       // SH55: the Maggie, labelled (F27)
  const tx = X.tx, lt = st.lt, s = 2200, x0 = 364, by = 760;
  const px = m => x0 + m * s, py = m => by - m * s;
  ctx.fillStyle = '#0e1620'; ctx.fillRect(0, 0, X.W, X.H);
  glow(ctx, 960, 440, 900, 'rgba(143,163,200,0.10)', 0.9);
  const SC = PR.scene({ pxPerM: s, x0, baseY: by });
  SC.draw(ctx, MAGGIE, { at: [x0, by] });
  maggieBand(ctx, x0, by, s, lt * 90);
  const lead = (pts, key, txt, lx, ly, size, a, align) => {                     // a leader line to the part, then its label
    if (a < 0.02) return;
    ctx.save(); ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#5a6a8a'; ctx.lineWidth = 2;
    ctx.beginPath(); pts.forEach(([x1, y1], i) => (i ? ctx.lineTo(x1, y1) : ctx.moveTo(x1, y1))); ctx.stroke(); ctx.restore();
    tx.label(ctx, key, txt, lx, ly, size, '#c9d4e8', a, align || 'center');
  };
  const aP = U.ramp(lt, 0.3, 0.9), aB = U.ramp(lt, 0.9, 1.5), aM = U.ramp(lt, 1.5, 2.1), aC = U.ramp(lt, 2.1, 2.7), aK = U.ramp(lt, 2.7, 3.3);
  const aKey = U.ramp(lt, 2.5, 3.0);                                            // the winding key, drawn clear of the cover so it reads
  if (aKey > 0.02) {
    ctx.save(); ctx.globalAlpha = aKey;
    ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px(0.522), py(0.13)); ctx.lineTo(px(0.562), py(0.13)); ctx.stroke();
    ctx.fillStyle = '#c9a64a'; ctx.strokeStyle = '#1c1408'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px(0.575), py(0.13), 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,236,180,0.55)'; ctx.beginPath(); ctx.arc(px(0.575) - 5, py(0.13) - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const dotLead = (pts, key, txt, lx, ly, size, a, align, dx, dy) => {          // leader ending in a dot ON the part
    if (a < 0.02) return;
    ctx.save(); ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#5a6a8a'; ctx.lineWidth = 2;
    ctx.beginPath(); pts.forEach(([x1, y1], i) => (i ? ctx.lineTo(x1, y1) : ctx.moveTo(x1, y1))); ctx.stroke();
    ctx.fillStyle = '#8fa3c8'; ctx.beginPath(); ctx.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    tx.label(ctx, key, txt, lx, ly, size, '#c9d4e8', a, align || 'center');
  };
  dotLead([[420, py(0.155)], [px(0.065) - 4, py(0.155)]], 'dgP', 'PULLEYS', 250, py(0.155), 36, aP, 'center');    // the left pulley
  dotLead([[300, 568], [648, 563]], 'dgB', 'IRON BAND', 170, 562, 36, aB, 'center');                              // label clear of the base; dot ON the dashed band's left end (px 0.13, py 0.09)
  lead([[760, 150], [px(0.21), py(0.245)]], 'dgM1', '', 0, 0, 36, aM);                                            // magnets: two leaders from one label
  lead([[1160, 150], [px(0.33), py(0.245)]], 'dgM2', 'MAGNETS', 960, 120, 36, aM);
  lead([[1240, 175], [px(0.27), py(0.245)]], 'dgC', 'COIL', 1290, 150, 36, aC, 'left');                           // the block between the pulleys
  dotLead([[px(0.575), py(0.13) + 24], [1662, 628]], 'dgK', 'WINDING KEY', 1700, 646, 36, aK, 'center');          // label right of base (x>1556) and cover (x>1513), inside the frame
}
function shMaggieStops(db, st, t, X) {                                          // SH56: the real Maggie, run down (F27 · ILLUSTRATION)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 620;
  D.fillBackground(db, CP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 960);
  glow(fc, 960, 180, 700, 'rgba(216,207,168,0.35)', 0.95);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 6, rows: 3, col: 'rgba(10,14,12,0.3)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const topY = deskReal(SC, nc, 960, 1000, s, CP.desk, true);
  keyAt(nc, SC, 600, topY + 0.2 * s);
  const at = [1080, topY + 0.2 * s];
  SC.draw(nc, MAGGIE, { at });
  const spin = 1 - U.ease.inOut(U.ramp(lt, 2.0, 9.0));                          // the clockwork runs down; the band stops dead
  maggieBand(nc, at[0], at[1], s, spin * lt * 90, 0.9);
  panelText(tx, nc, 'mgIllu2', 'ILLUSTRATION', 1770, 160, 36, '#c9b28a', 0.95, 'right', 1400, 1810, 100, 230);   // 1770 not 1840: the default camera push (zoom 1.07, x +30) would carry 1840 off the frame by the end of the shot
  captionBacking(nc, X);
  return { planes: [FLC] };
}
function shEmptyCall(db, st, t, X) {                                            // SH57: the call arrives into the empty room (F05, echo of SH06)
  const D = X.depth, lt = st.lt, s = 200;
  D.fillBackground(db, '#1b211e');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H, 960);
  porthole(SC.behind(0.8), fc, 300, 290);
  glow(fc, 1150, 240, 460, 'rgba(216,207,168,0.5)', 0.95);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  bunk(mc, 1270, 610, 380, 740, '#39413e');
  wallHook(mc, 1150, 452, 360);
  glow(mc, 1150, 500, 260, 'rgba(216,207,168,0.22)', 0.9);
  const topY = deskReal(SC, mc, 720, 880, s, CP.desk);
  keyAt(mc, SC, 640, topY + 0.2 * s);
  SC.draw(mc, MAGGIE, { at: [706, topY + 0.2 * s] });
  const nc = D.layerCtx(db, D.NEAR);
  headphones(SC, nc, 1150, 470, 0.06 * Math.sin(lt * 2.4));             // true room scale — the zoom below is the camera's,
  for (let i = 0; i < 10; i++) {                                                // the call arrives — into an empty room
    const p = ((lt * 0.3 + i / 10) % 1), x = 1620 - p * 880, a = 0.85 * Math.sin(Math.PI * p);
    if (a > 0.02) { nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 520 + Math.sin(i * 2.9) * 10, 4.5, 0, Math.PI * 2); nc.fill(); }
  }
  return { planes: [FLC] };
}

// ── 4i. section 7 shot functions (THE ONE WHO LISTENED) ──
const KP = { wall: '#5c4434', wain: '#46301f', floor: '#3b2b21', desk: '#54382a', lamp: '#ffcaa2' };   // the Carpathia: warm, with the red funnel's mark
function carpathiaWall(fc, W, cx = 760) {
  fc.fillStyle = KP.wall; fc.fillRect(0, 0, W, 620);
  fc.fillStyle = KP.wain; fc.fillRect(0, 620, W, 150);
  fc.fillStyle = '#7a2a22'; fc.fillRect(0, 772, W, 8);                          // the red line — her funnel's colour
  glow(fc, cx, 210, 520, 'rgba(255,202,162,0.30)', 0.9);
}
function shCarpathiaSea(db, st, t, X) {                                          // SH58: the Carpathia at night, real scale, one red funnel
  const D = X.depth, lt = st.lt, s = 7.6, horizon = 740;
  D.fillBackground(db, '#050912');
  nightSky(D.layerCtx(db, D.FAR), X.W, horizon);
  const mc = D.layerCtx(db, D.MID);
  seaFill(mc, D, X, horizon);
  const p = U.ease.inOut(U.ramp(lt, 0.3, 4.3));
  const SC = PR.scene({ pxPerM: s, x0: 140, baseY: horizon });
  mc.save(); mc.translate(170 - 110 * p, 0);                                    // she drifts slowly, under way
  nightShip(mc, SC, CARP, horizon, X.W, [[9.8, 16, 158, 5.4], [15.2, 52, 114, 4.6]]);
  for (const id of ['funnel', 'funnelTop']) {                                   // the single red funnel: a faint cool rim so the red reads at night
    const q = CARP.parts.find(w => w.id === id); if (!q) continue;
    mc.strokeStyle = 'rgba(185,205,232,0.32)'; mc.lineWidth = 1.6;
    mc.beginPath(); q.pts.forEach(([xm, ym], i) => { const px = SC.x(xm), py = horizon - ym * s; i ? mc.lineTo(px, py) : mc.moveTo(px, py); }); mc.closePath(); mc.stroke();
  }
  for (const xm of [110.5, 115]) {                                              // the bridge windows, lit
    const bx = SC.x(xm), by = horizon - 17.8 * s;
    mc.fillStyle = '#ffe2ae'; mc.fillRect(bx, by - 6, 0.55 * s, 10);
    glow(mc, bx + 2, by, 60, 'rgba(255,214,150,0.4)', 0.7);
  }
  mc.restore();
  waveFront(D.layerCtx(db, D.NEAR), X, X.H, lt);
  return { planes: [SEA] };
}
function shCottamRises(db, st, t, X) {                                           // SH59: coat on the hook, Cottam half-rising for bed (F28)
  const D = X.depth, lt = st.lt, s = 262;
  D.fillBackground(db, KP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  carpathiaWall(fc, X.W, 700);
  porthole(SC.behind(0.8), fc, 1520, 300);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, CABF, KP.floor, { cols: 10, rows: 5, col: 'rgba(12,8,5,0.35)', lw: 3 });
  bunk(mc, 60, 640, 330, 890, '#4a3a30');                                      // the berth he was about to go to
  const kC = SC.behind(0.5).pxPerM;                                             // the coat from refs/coat.json at HALF its real size (the human's call)
  mc.save(); mc.translate(1180, 560); mc.rotate(0.05 * Math.sin(lt * 1.8));
  SC.behind(0.5).draw(mc, COATP, { at: [-0.275 * kC, 1.1 * kC] });
  mc.restore();
  wallHook(mc, 1180, 572, 400);                                                 // clear of the porthole at 1520
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 760, 1000, s);
  PE.figure(nc, cottam, lt, R.motion({ x: 760, y: 890, k: 1.73 * s / 300, yaw: 8, seat: [760, 800],
    pose: [[0, 'write', { chest: 8 }], [1.6, 'write', { chest: 36, neck: 2, elN: 48 }], [3.4, 'write', { chest: 36, neck: 2, elN: 48 }]] }),
    { name: 'cottam rises', framing: 'medium' });
  const topY = deskReal(SC, nc, 760, 890, s, KP.desk, true);                   // the desk in front of him, legs hidden
  keyAt(nc, SC, 850, topY + 0.2 * s);
  SC.draw(nc, MAGGIE, { at: [690, topY + 0.2 * s] });
  D.contactShadow(nc, 760, 894, 230, 20);
  captionBacking(nc, X);
  return { planes: [CABF] };
}
function shCottamPhones(db, st, t, X) {                                          // SH60: close — the headphones still on (F28)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 480;
  D.fillBackground(db, KP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  carpathiaWall(fc, X.W, 500);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, CABF, KP.floor, { cols: 6, rows: 3, col: 'rgba(12,8,5,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const A = operator(nc, cottam, lt, { x: 960, y: 1200, s, yaw: 8, framing: 'close',
    pose: [[0, 'write', { chest: 4 }], [2.4, 'write', { chest: 4, elN: 66 }]], face: 'focus' });
  headsetOver(nc, A);
  const topY = deskReal(SC, nc, 960, 1200, s, KP.desk, true);
  keyAt(nc, SC, 1080, topY + 0.1 * s);
  captionBacking(nc, X);
  const cq = T.cueAt(/^Asked why, he said/);                                    // the quote card when the line is spoken
  const a = U.ramp(t, cq, cq + 0.7);
  if (a > 0.02) {
    const qt = '"I WAS WAITING FOR THE PARISIAN."';
    const cw = Math.max(tx.measure(nc, qt, 40), tx.measure(nc, '— COTTAM, THE AMERICAN INQUIRY', 30)) + 76;
    const qh = 64 + 56 + 62;
    tx.claim('qParis', 74, 124, cw, qh + 8);
    tx.panel(nc, 80, 132, cw, qh, a);
    tx.outlined(nc, qt, 80 + cw / 2, 132 + 54, 40, '#ffe9c4', 'center', a);
    tx.outlined(nc, '— COTTAM, THE AMERICAN INQUIRY', 80 + cw / 2, 132 + qh - 34, 30, '#c9d4e8', 'center', a * 0.9);
  }
  return { planes: [CABF] };
}
function shCottamFreezes(db, st, t, X) {                                         // SH61: the call comes — he freezes, then sits back down (F29)
  const D = X.depth, lt = st.lt, s = 262;
  D.fillBackground(db, KP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  carpathiaWall(fc, X.W, 1200);
  porthole(SC.behind(0.8), fc, 300, 300);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, CABF, KP.floor, { cols: 10, rows: 5, col: 'rgba(12,8,5,0.35)', lw: 3 });
  bunk(mc, 1500, 640, 330, 890, '#4a3a30');
  wallHook(mc, 1240, 572, 400);
  const nc = D.layerCtx(db, D.NEAR);
  chair(SC, nc, 900, 1000, s);
  PE.figure(nc, cottam, lt, R.motion({ x: 900, y: 890, k: 1.73 * s / 300, yaw: 8, seat: [900, 800],
    pose: [[0, 'write', { chest: 30, neck: 4, elN: 52 }], [0.9, 'write', { chest: 30, neck: 4, elN: 52 }],   // frozen mid-rise
      [1.9, 'write', { chest: -2, neck: 8, elN: 70, shN: 44 }],                                              // back down in the chair
      [3.2, 'write', { chest: -2, neck: 8, elN: 70, shN: 44 }]] }),                                          // pencil up, listening
    { name: 'cottam freezes', framing: 'medium', face: [[0, 'alert'], [1.9, 'focus']] });
  const topY = deskReal(SC, nc, 900, 890, s, KP.desk, true);
  keyAt(nc, SC, 1000, topY + 0.2 * s);
  SC.draw(nc, MAGGIE, { at: [830, topY + 0.2 * s] });
  D.contactShadow(nc, 900, 894, 230, 20);
  captionBacking(nc, X);
  return { planes: [CABF] };
}
function shCottamRuns(db, st, t, X) {                                            // SH62: Cottam runs the deck with the slip (F29)
  const D = X.depth, lt = st.lt, s = 200;
  D.fillBackground(db, '#241812');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = KP.wall; fc.fillRect(0, 0, X.W, 640);
  fc.fillStyle = KP.wain; fc.fillRect(0, 640, X.W, 150);
  for (const [dx, door] of [[240, 1], [960, 0], [1680, 1]]) {                   // the deck: doors and lit portholes passing
    if (door) { fc.fillStyle = '#382415'; fc.fillRect(dx - 105, 250, 210, 390);
      fc.strokeStyle = '#241812'; fc.lineWidth = 10; fc.strokeRect(dx - 105, 250, 210, 390);
      fc.fillStyle = '#a8843c'; fc.fillRect(dx + 62, 430, 12, 34); }
    else { fc.fillStyle = '#0d1626'; fc.fillRect(dx - 90, 280, 180, 300);
      fc.strokeStyle = '#4a2c14'; fc.lineWidth = 12; fc.strokeRect(dx - 90, 280, 180, 300); }
  }
  for (const px of [620, 1300]) { fc.fillStyle = '#0d1626'; fc.fillRect(px - 40, 300, 80, 80);
    fc.strokeStyle = '#4a2c14'; fc.lineWidth = 8; fc.strokeRect(px - 40, 300, 80, 80);
    fc.fillStyle = 'rgba(255,202,162,0.25)'; fc.fillRect(px - 30, 310, 60, 60); }
  glow(fc, 500, 220, 520, 'rgba(255,202,162,0.28)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, CABF, KP.floor, { cols: 9, rows: 3, col: 'rgba(12,8,5,0.4)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const A = PE.figure(nc, cottam, lt, R.motion({ x: [[0, 240], [5.4, 2080]], y: 900, k: 1.73 * s / 300,
    yaw: R.VIEWS.threeQuarter, walk: true, pose: [[0, 'carry', { lean: 15, elN: 78, elF: 70, shN: 46, shF: 42 }]] }),
    { name: 'cottam runs', framing: 'medium' });
  nc.fillStyle = MP.paper;                                                      // the slip in his hand
  nc.save(); nc.translate(A.bbox.x + A.bbox.w * 0.62, A.bbox.y + A.bbox.h * 0.42); nc.rotate(0.2);
  nc.fillRect(-26, -16, 60, 34); nc.restore();
  D.contactShadow(nc, A.bbox.x + A.bbox.w / 2, 904, 200, 18);
  captionBacking(nc, X);
  return { planes: [CABF] };
}
function shBridgeReceives(db, st, t, X) {                                        // SH63: the bridge, small — Rostron receives the slip (F29/F30)
  const D = X.depth, lt = st.lt, s = 150;
  D.fillBackground(db, '#101822');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#20262e'; fc.fillRect(0, 0, X.W, 620);
  for (const [wx, ww] of [[140, 480], [1300, 480]]) {                           // the Carpathia's bridge windows, night beyond
    fc.fillStyle = '#0a1220'; fc.fillRect(wx, 160, ww, 320);
    fc.fillStyle = 'rgba(201,212,232,0.5)'; fc.fillRect(wx + 80, 230, 3, 3); fc.fillRect(wx + ww - 110, 320, 3, 3);
    fc.strokeStyle = '#2c3848'; fc.lineWidth = 10; fc.strokeRect(wx, 160, ww, 320);
  }
  glow(fc, 960, 200, 620, 'rgba(255,202,162,0.22)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, PLHP, '#2a2622', { cols: 8, rows: 3, col: 'rgba(8,10,8,0.4)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const k = 1.73 * s / 300;
  const A = PE.figure(nc, cottam, lt, R.motion({ x: 800, y: 880, k, yaw: 12,
    pose: [[0, 'present'], [1.4, 'present', { shN: 62, elN: 16, shF: 34, elF: 46 }]], face: 'alert' }), { name: 'cottam bridge', framing: 'wide' });
  const O = PE.figure(nc, rostron, lt, R.motion({ x: 1140, y: 880, k, yaw: -12,
    pose: [[0, 'attention'], [1.4, 'reach', { shF: 70, elF: 16 }]], face: 'neutral' }), { name: 'rostron', framing: 'wide' });
  const pass = U.ramp(lt, 1.4, 2.0);                                            // the slip: held in Cottam's hand, then a short pass into the captain's
  const hx = U.lerp(A.handN[0], O.handF[0], pass), hy = U.lerp(A.handN[1], O.handF[1], pass) - 6;
  nc.save(); nc.translate(hx, hy); nc.rotate(0.14);
  nc.fillStyle = MP.paper; nc.fillRect(-30, -19, 60, 38);
  nc.strokeStyle = 'rgba(42,32,24,0.5)'; nc.lineWidth = 2; nc.strokeRect(-30, -19, 60, 38); nc.restore();
  D.contactShadow(nc, 800, 886, 160, 14); D.contactShadow(nc, 1140, 886, 160, 14);
  captionBacking(nc, X);
  return { planes: [PLHP] };
}
function shRostronSlip(db, st, t, X) {                                           // SH64: Rostron's hand puts the position slip on Cottam's desk (F30)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 420;
  D.fillBackground(db, '#3a2414');
  const mc = D.layerCtx(db, D.MID);
  mc.fillStyle = '#4e3218'; mc.fillRect(0, 0, X.W, X.H);
  glow(mc, 960, 60, 900, 'rgba(255,202,162,0.32)', 1);
  const nc = D.layerCtx(db, D.NEAR);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const topY = deskReal(SC, nc, 960, 1120, s, KP.desk, true);
  keyAt(nc, SC, 670, topY + 0.1 * s);
  SC.draw(nc, MAGGIE, { at: [1250, topY + 0.1 * s] });
  const land = U.ease.out(U.ramp(lt, 0.4, 1.4));                                // the slip comes in from the right and lands on the desk
  const rel = U.ease.in(U.ramp(lt, 1.7, 2.2));                                  // then the hand lets go and withdraws
  const sx = 2080 - (2080 - 990) * land, sy = 640 + (880 - 640) * land;
  nc.save(); nc.translate(sx, sy); nc.rotate((1 - land) * 0.3);
  nc.fillStyle = MP.paper; nc.fillRect(-180, -55, 360, 110);
  nc.strokeStyle = 'rgba(42,32,24,0.55)'; nc.lineWidth = 3; nc.strokeRect(-180, -55, 360, 110);
  nc.strokeStyle = 'rgba(42,32,24,0.65)'; nc.lineWidth = 4; nc.lineCap = 'round';   // Rostron's hand: the words are his, unquoted
  for (let i = 0; i < 3; i++) { const w = 250 - i * 58 - U.hash(i * 9.7) * 30;
    nc.beginPath(); nc.moveTo(-150, -22 + i * 26); nc.lineTo(-150 + w, -22 + i * 26); nc.stroke(); }
  nc.restore();
  D.contactShadow(nc, sx, sy + 60, 300, 16);
  const ax = sx + 150 + 1500 * rel;
  armAndHand(nc, ax, sy - 20 - 320 * rel, lt < 1.8, 1, { shX: ax + 700 });       // the captain's navy sleeve, white cuff
  tx.label(nc, 'rs1', "THE CARPATHIA'S POSITION", 960, 560, 40, '#c9d4e8', U.ramp(lt, 1.2, 1.8), 'center');
  captionBacking(nc, X);
  return { planes: [] };
}
function shCarpathiaTurns(ctx, st, t, X) {                                       // SH65: real positions on the SH37 projection (F30, F35, F37)
  const tx = X.tx, cue = T.cueAt(/^The Carpathia turned/);
  mapBase(ctx, X);
  landmass(ctx, geoPoly(NF_U, NF_BOX));                                         // Newfoundland, real simplified outline, west left
  const cape = geo(46.66, 53.071), tit = geo(41.767, 50.233);                   // Cape Race; the CQD position (F35)
  const carp = geo(41.172, 49.216);                                             // the Carpathia: 58 miles from the Titanic, Titanic bearing N52°W true (F37, Rostron Q290)
  const a0 = U.ramp(t, cue + 0.3, cue + 0.9);
  tx.label(ctx, 'ctNF', 'NEWFOUNDLAND', 880, 170, 36, '#8fa3c8', a0, 'center');
  ctx.fillStyle = `rgba(255,217,168,${a0.toFixed(2)})`; ctx.beginPath(); ctx.arc(cape[0], cape[1], 13, 0, Math.PI * 2); ctx.fill();
  tx.label(ctx, 'ctC', 'CAPE RACE', cape[0], cape[1] - 74, 36, '#c9d4e8', a0, 'center');
  ctx.fillStyle = '#8fa3c8'; ctx.beginPath(); ctx.arc(carp[0], carp[1], 12, 0, Math.PI * 2); ctx.fill();
  tx.label(ctx, 'ctCar', 'THE CARPATHIA', carp[0] + 26, carp[1] + 84, 36, '#8fa3c8', U.ramp(t, cue + 0.35, cue + 0.75), 'left');
  const p = U.ease.inOut(U.ramp(t, cue + 0.6, cue + 2.2));                      // her eastbound track, then the bend north-west toward the Titanic
  ctx.setLineDash([14, 12]); ctx.strokeStyle = 'rgba(143,163,200,0.7)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(carp[0] - 430, carp[1] + 46); ctx.lineTo(carp[0] + 300, carp[1] - 32); ctx.stroke();
  ctx.setLineDash([]);
  if (p > 0.02) {
    ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    const cxq = carp[0] - 46, cyq = carp[1] + 4;
    const ex = carp[0] + (tit[0] - carp[0]) * p, ey = carp[1] + (tit[1] - carp[1]) * p;
    const mx = carp[0] + (cxq - carp[0]) * p, my = carp[1] + (cyq - carp[1]) * p;
    ctx.beginPath(); ctx.moveTo(carp[0], carp[1]); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
  }
  ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.arc(tit[0], tit[1], 13, 0, Math.PI * 2); ctx.fill();
  tx.label(ctx, 'ctT', 'TITANIC', tit[0] - 30, tit[1] - 46, 40, '#ffd9a8', U.ramp(t, cue + 0.35, cue + 0.75), 'right');
  const kp = U.ramp(t, cue + 0.2, cue + 0.8);                                   // Cottam keys it: the position leaves as dots
  const SC = PR.scene({ pxPerM: 900, x0: 0, baseY: 0 });
  keyAt(ctx, SC, 330, 820, Math.min(1, U.bump(t, cue + 0.4, cue + 0.7, 0.1) + U.bump(t, cue + 1.0, cue + 1.3, 0.1)));
  tx.label(ctx, 'ctK', 'COTTAM SENDS THE POSITION', 330, 712, 36, '#c9d4e8', kp, 'left');
  for (let i = 0; i < 7; i++) {                                                 // the dots run from the key to the CQD dot
    const q = ((t * 0.5 + i / 7) % 1);
    if (q > 0.9 || kp < 0.5) continue;
    const qx = (1 - q) * (1 - q) * 430 + 2 * (1 - q) * q * 820 + q * q * (tit[0] - 60);
    const qy = (1 - q) * (1 - q) * 760 + 2 * (1 - q) * q * 900 + q * q * (tit[1] + 50);
    ctx.fillStyle = `rgba(255,196,110,${(0.9 * Math.sin(Math.PI * q)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(qx, qy, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(201,212,232,0.8)'; ctx.lineWidth = 4;                 // scale bar: 100 miles at the map's scale
  ctx.beginPath(); ctx.moveTo(1420, 850); ctx.lineTo(1420 + 100 * GEO.mpp, 850); ctx.stroke();
  for (const sx of [1420, 1420 + 100 * GEO.mpp]) { ctx.beginPath(); ctx.moveTo(sx, 842); ctx.lineTo(sx, 858); ctx.stroke(); }
}
function shTwoPhones(db, st, t, X) {                                             // SH66: taken off / kept on (F04, F28)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 240;
  D.fillBackground(db, '#101820');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  fc.save(); fc.beginPath(); fc.rect(0, 0, 954, 1080); fc.clip();               // left: the Californian's wall
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, 954, 620);
  fc.fillStyle = CP.wain; fc.fillRect(0, 620, 954, 150);
  glow(fc, 470, 220, 460, 'rgba(216,207,168,0.30)', 0.9);
  clockAt(SC.behind(0.8), fc, 240, 320, 11, 30);
  fc.restore();
  fc.save(); fc.beginPath(); fc.rect(966, 0, 954, 1080); fc.clip();             // right: the Carpathia's wall
  fc.fillStyle = KP.wall; fc.fillRect(966, 0, 954, 620);
  fc.fillStyle = KP.wain; fc.fillRect(966, 620, 954, 150);
  fc.fillStyle = '#7a2a22'; fc.fillRect(966, 772, 954, 8);
  glow(fc, 1430, 220, 460, 'rgba(255,202,162,0.30)', 0.9);
  fc.restore();
  const mc = D.layerCtx(db, D.MID);
  wallHook(mc, 700, 560, 420);
  headphones(SC, mc, 700, 566, 0.06 * Math.sin(lt * 2.2));
  const topY = deskReal(SC, mc, 1430, 1080, 260, KP.desk, true);
  keyAt(mc, SC, 1560, topY + 0.1 * 260);
  const nc = D.layerCtx(db, D.NEAR);
  const A = operator(nc, cottam, lt, { x: 1430, y: 1080, s: 260, yaw: 8, framing: 'close',
    pose: [[0, 'write', { chest: 4 }]], face: 'alert' });
  headsetOver(nc, A);
  nc.fillStyle = 'rgba(8,12,16,0.9)'; nc.fillRect(954, 0, 12, 1080);            // the divider
  tx.label(nc, 'tpL', 'THE CALIFORNIAN', 470, 130, 36, '#8fa3c8', U.ramp(lt, 0.3, 0.9), 'center');
  tx.label(nc, 'tpR', 'THE CARPATHIA', 1440, 130, 36, '#ffd9a8', U.ramp(lt, 0.7, 1.3), 'center');
  captionBacking(nc, X);
  return { planes: [] };
}
function shCqdSos(db, st, t, X) {                                                // SH67: Phillips keeps calling; Bride suggests SOS (F31)
  const D = X.depth, lt = st.lt, tx = X.tx, s = 210;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 6, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  let press = 0; for (let k = 0; k < 5; k++) press += U.bump(lt, 0.6 + k * 0.8, 0.9 + k * 0.8, 0.09);
  const topY = deskReal(SC, nc, 760, 890, s, MP.desk, true);
  keyAt(nc, SC, 850, topY + 0.05 * s, Math.min(1, press));
  operator(nc, phillips, lt, { x: 760, y: 890, s, yaw: 30, framing: 'medium',
    pose: [[0, 'write'], [1.4, 'write', { elN: 70 }]], face: 'determined' });
  PE.figure(nc, bride, lt, R.motion({ x: 1240, y: 900, k: 1.73 * s / 300, yaw: -30,
    pose: [[0, 'stand', { shN: 20, elN: 55, handN: 'grip' }], [2.2, 'present', { shN: 44, elN: 40 }]] }),
    { name: 'bride suggests', framing: 'medium', face: [[0, 'worried'], [2.2, 'determined']] });
  D.contactShadow(nc, 760, 894, 200, 18); D.contactShadow(nc, 1240, 904, 200, 18);
  captionBacking(nc, X);
  const a = U.ramp(lt, 0.5, 1.1), b = U.ramp(lt, 2.2, 2.9);                     // the card: CQD, then SOS beside it
  const cw = 520;
  tx.claim('cqdsos', 1340, 110, cw, 190);
  tx.panel(nc, 1348, 118, cw, 174, Math.max(a, b));
  tx.outlined(nc, 'CQD', 1348 + 130, 118 + 96, 56, '#ffe9c4', 'center', a);
  tx.outlined(nc, '→', 1348 + cw / 2, 118 + 96, 44, '#8fa3c8', 'center', b);
  tx.outlined(nc, 'SOS', 1348 + cw - 130, 118 + 96, 56, '#ff8a4c', 'center', b);
  return { planes: [FLOORM] };
}
function shCallsFade(db, st, t, X) {                                             // SH68: the calls go on; the power almost gone (F31)
  const D = X.depth, lt = st.lt, s = 210;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  clockAt(SC.behind(0.8), fc, 1450, 300, 2, 10);                                // shortly after two in the morning
  const dim = U.ease.inOut(U.ramp(lt, 0.8, 4.8));                               // the lamp flickers lower; the room sinks toward dark
  fc.fillStyle = `rgba(4,6,14,${(0.55 * dim).toFixed(3)})`; fc.fillRect(0, 0, X.W, X.H);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 6, rows: 3, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const nc = D.layerCtx(db, D.NEAR);
  let press = 0; for (let k = 0; k < 4; k++) press += U.bump(lt, 0.8 + k * 1.1, 1.15 + k * 1.1, 0.1);
  const topY = deskReal(SC, nc, 900, 890, s, MP.desk, true);
  keyAt(nc, SC, 990, topY + 0.05 * s, Math.min(1, press));
  const A = operator(nc, phillips, lt, { x: 900, y: 890, s, yaw: 30, framing: 'medium',
    pose: [[0, 'write'], [1.6, 'write', { elN: 68 }]], face: 'tired' });
  headsetOver(nc, A);
  glow(nc, 990, topY + 0.05 * s, 190 * (1 - 0.35 * dim), `rgba(255,190,110,${(0.55 - 0.22 * dim).toFixed(3)})`, 0.95);   // the key keeps a small pool of light
  D.contactShadow(nc, 900, 894, 200, 18);
  const ins = 1 - U.ramp(lt, 1.2, 1.7);                                        // the shot OPENS on a close insert of the clock, past two
  if (ins > 0.02) {
    nc.save(); nc.globalAlpha = ins;
    nc.fillStyle = '#1a1008'; nc.fillRect(0, 0, X.W, X.H);
    glow(nc, 960, 500, 700, 'rgba(255,190,110,0.45)', 1);
    clockAt(SC.behind(6), nc, 960, 540, 2, 5);                                 // just past two: hour hand a hair past the 2, minute on the 1
    nc.restore();
  }
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}

// ── 4j. section 8 shot functions (ANSWER) ──
function shAnswerDesk(db, st, t, X) {                                            // SH69: the desk in daylight, empty (echo of SH09)
  const D = X.depth, s = 300;
  D.fillBackground(db, '#8a6a48');
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#9a7a54'; fc.fillRect(0, 0, X.W, 620);
  fc.fillStyle = '#7a5638'; fc.fillRect(0, 620, X.W, 150);
  fc.fillStyle = '#cfe0ea'; fc.fillRect(1330, 180, 340, 400);                    // the daylight window
  fc.strokeStyle = '#5a3d24'; fc.lineWidth = 16; fc.strokeRect(1330, 180, 340, 400);
  glow(fc, 1500, 380, 500, 'rgba(255,244,214,0.5)', 1);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, '#8a6242', { cols: 11, rows: 5, col: 'rgba(60,30,10,0.25)', lw: 3 });
  const topY = deskReal(SC, mc, 1020, 900, s, MP.desk);
  keyAt(mc, SC, 1080, topY + 0.2 * s);
  headphonesFlat(SC, mc, 1430, topY + 0.12 * s, 0.05);
  for (let i = 0; i < 6; i++) { const y = topY + 0.28 * s - i * 9; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(860, y, 190 - i * 9, 8); }
  const nc = D.layerCtx(db, D.NEAR);
  D.contactShadow(nc, 1020, 904, 300, 22);
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shAnswerVerbs(ctx, st, t, X) {                                          // SH70: inserts cut on each verb
  const tx = X.tx;
  const cR = T.cueAt(/^He worked a rota/), cT2 = T.cueAt(/^He sent passengers/), cS = T.cueAt(/^carried slips/), cN = T.cueAt(/^Most hours/);
  const accCut = cT2 + (cS - cT2) * 0.5;                                         // telegrams, then the accounts
  const wCut = cS + (cN - cS) * 0.5;                                             // carried slips, then the ice warning
  if (t < cT2) { shRotaWatches(ctx, st, t, X); return; }                         // (a) the rota bar, both blocks (SH17 design)
  if (t < accCut) {                                                              // (b) the SH24 Marconigram form, exactly
    const a = U.ramp(t, cT2 + 0.05, cT2 + 0.25);
    ctx.fillStyle = '#241408'; ctx.fillRect(0, 0, X.W, X.H);
    glow(ctx, 760, 180, 700, 'rgba(255,190,110,0.65)', 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(470, 170, 980, 640);
    ctx.strokeStyle = 'rgba(42,32,24,0.6)'; ctx.lineWidth = 3; ctx.strokeRect(470, 170, 980, 640);
    const PL = 500, PR2 = 1420, PT = 180, PB = 800;
    panelText(tx, ctx, 'mgTitle', 'MARCONIGRAM', 960, 266, 54, '#2a2018', 1, 'center', PL, PR2, PT, PB);
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(530, 302); ctx.lineTo(1390, 302); ctx.stroke();
    panelText(tx, ctx, 'mgIllu', 'ILLUSTRATION', 1390, 212, 30, '#8a7a5a', 0.95, 'right', PL, PR2, PT, PB);
    panelText(tx, ctx, 'mgTo', 'TO:', 540, 380, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
    panelText(tx, ctx, 'mgToTxt', 'MRS J. ARTHUR', 700, 380, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
    panelText(tx, ctx, 'mgVia', 'VIA CAPE RACE', 540, 475, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
    ctx.strokeStyle = 'rgba(107,74,38,0.8)'; ctx.lineWidth = 4; ctx.strokeRect(530, 440, 330, 66);
    const msg = ['ARRIVING WEDNESDAY', 'ALL WELL LOVE MARY'];
    const mw = [tx.measure(ctx, msg[0], 36), tx.measure(ctx, msg[1], 36)];
    for (let i = 0; i < 2; i++) {
      panelText(tx, ctx, 'mgMsg' + i, msg[i], 560, 560 + i * 62, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
      ctx.strokeStyle = 'rgba(42,32,24,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(560, 582 + i * 62); ctx.lineTo(560 + mw[i], 582 + i * 62); ctx.stroke();
    }
    panelText(tx, ctx, 'mgWords', 'WORDS:', 540, 700, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
    panelText(tx, ctx, 'mgWordsN', '6', 760, 700, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
    panelText(tx, ctx, 'mgChg', 'CHARGE:', 540, 764, 36, '#6b4a26', 1, 'left', PL, PR2, PT, PB);
    panelText(tx, ctx, 'mgChgN', '12s 6d', 800, 764, 36, '#2a2018', 1, 'left', PL, PR2, PT, PB);
    ctx.restore();
    return;
  }
  if (t < cS) { shLedger(ctx, st, t, X); return; }                               // (c) the accounts (SH22 ledger)
  if (t < wCut) {                                                                // (d) a slip carried to the captain
    const a = U.ramp(t, cS + 0.1, cS + 0.4);
    ctx.fillStyle = '#1a1008'; ctx.fillRect(0, 0, X.W, X.H);
    glow(ctx, 960, 380, 700, 'rgba(255,190,110,0.35)', 1);
    tx.claim('av3', 700, 430, 520, 180);
    ctx.save(); ctx.translate(960, 520); ctx.rotate(-0.08);
    ctx.fillStyle = MP.paper; ctx.fillRect(-240, -80, 480, 160);
    ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 3; ctx.strokeRect(-240, -80, 480, 160);
    ctx.restore();
    tx.outlined(ctx, 'TO THE CAPTAIN', 960, 498, 36, MP.ink, 'center', a);
    armAndHand(ctx, 1150, 520, 1, 1, { shX: 1980 });
    return;
  }
  const a = U.ramp(t, wCut + 0.1, wCut + 0.4);                                   // (e) the real ice slip, in his hand
  ctx.fillStyle = '#1a1008'; ctx.fillRect(0, 0, X.W, X.H);
  glow(ctx, 960, 380, 700, 'rgba(255,190,110,0.35)', 1);
  ctx.save(); ctx.translate(900, 500); ctx.rotate(-0.07);
  ctx.fillStyle = MP.paper; ctx.fillRect(-330, -140, 660, 280);
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 3; ctx.strokeRect(-330, -140, 660, 280);
  ctx.restore();
  const PL3 = 600, PR3 = 1240, PT3 = 380, PB3 = 620;
  panelText(tx, ctx, 'avB1', '3 LARGE BERGS', 900, 452, 54, MP.ink, a, 'center', PL3, PR3, PT3, PB3);
  panelText(tx, ctx, 'avB2', '5 MILES TO SOUTHWARD', 900, 540, 40, MP.ink, a, 'center', PL3, PR3, PT3, PB3);
  armAndHand(ctx, 1180, 500, 1, 1, { shX: 1980 });
}
function shThesisRoom(db, st, t, X) {                                            // SH71: the room behind the thesis
  const D = X.depth, s = 300;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  glow(fc, 1540, 300, 200, 'rgba(255,214,150,0.25)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  const topY = deskReal(SC, mc, 1020, 900, s, MP.desk);
  keyAt(mc, SC, 1080, topY + 0.2 * s);
  const nc = D.layerCtx(db, D.NEAR);
  headphonesFlat(SC, nc, 1430, topY + 0.12 * s, 0.05);
  const cC = T.cueAt(/^The wireless room was a telegram office/);
  const a = U.ramp(t, cC + 0.2, cC + 0.8);
  X.tx.claim('th1', 360, 300, 1200, 300);
  X.tx.panel(nc, 360, 300, 1200, 300, a);
  ['A TELEGRAM OFFICE,', 'WITH A LIFELINE ATTACHED.'].forEach((ln, i) => X.tx.outlined(nc, ln, 960, 400 + i * 90, 54, '#ffe9c4', 'center', a));
  D.contactShadow(nc, 1020, 904, 300, 22);
  captionBacking(nc, X);
  return { planes: [FLOORM] };
}
function shLawCard(ctx, st, t, X) {                                              // SH72: the 1912 amendment, worded as F32
  const tx = X.tx, c1 = T.cueAt(/^That summer,/), c2 = T.cueAt(/^an American law required/);
  ctx.fillStyle = '#0e1620'; ctx.fillRect(0, 0, X.W, X.H);
  glow(ctx, 960, 420, 820, 'rgba(143,163,200,0.10)', 0.9);
  const a = U.ramp(t, c1 + 0.2, c1 + 0.8);
  tx.claim('lw1', 510, 200, 900, 500);
  tx.panel(ctx, 510, 200, 900, 500, a);
  tx.outlined(ctx, '1912', 960, 290, 84, '#ffe9c4', 'center', a);
  const fit = (l, s) => { if (tx.measure(ctx, l, s) > 830) throw new Error(`SH72 text overflows the card: "${l}"`); return l; };
  ['LICENSED FOR 50 OR MORE PERSONS:', 'TWO OR MORE OPERATORS,', 'A CONTINUOUS WATCH.']
    .forEach((ln, k) => tx.outlined(ctx, fit(ln, 36), 960, 372 + k * 56, 36, '#efe6cf', 'center', a));
  const src1 = '— WIRELESS SHIP ACT OF 1910,', src2 = 'AS AMENDED 23 JULY 1912';
  if (tx.measure(ctx, src1, 30) > 830 || tx.measure(ctx, src2, 30) > 830) throw new Error('SH72 attribution overflows the card');
  tx.outlined(ctx, src1, 960, 372 + 3 * 56 + 26, 30, '#8fa3c8', 'center', a);
  tx.outlined(ctx, src2, 960, 372 + 3 * 56 + 68, 30, '#8fa3c8', 'center', a);
  const stamp = U.bump(t, c2 + 0.1, c2 + 0.6, 0.15);
  if (stamp > 0.02) {                                                            // the stamp lands on the second cue, clear of the text
    ctx.save(); ctx.globalAlpha = Math.min(1, stamp * 1.6); ctx.translate(1360, 250); ctx.rotate(-0.18);
    const sc = 0.8 + 0.2 * Math.min(1, stamp * 2); ctx.scale(sc, sc);
    ctx.strokeStyle = '#b04a3a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(176,74,58,0.95)'; ctx.font = tx.font(40); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PASSED', 0, 2);
    ctx.restore();
  }
}
function shTwoHooks(db, st, t, X) {                                              // SH73: two pairs of phones, two hooks
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, MP.wall);
  const SC = PR.scene({ pxPerM: 1400, x0: 0, baseY: 0 });
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = MP.wall; fc.fillRect(0, 0, X.W, X.H);
  glow(fc, 960, 240, 900, 'rgba(255,214,150,0.4)', 1);
  const mc = D.layerCtx(db, D.MID);
  wallHook(mc, 640, 452, 800);
  wallHook(mc, 1280, 452, 800);
  mc.fillStyle = 'rgba(9,13,11,0.18)'; mc.fillRect(0, 560, X.W, X.H - 560);
  const nc = D.layerCtx(db, D.NEAR);
  const sway = 0.04 * Math.sin(lt * 1.4);
  headphones(SC, nc, 640, 462, sway);
  headphones(SC, nc, 1280, 462, -sway * 0.8);
  captionBacking(nc, X);
  return { planes: [DESKC] };
}
function shEndKey(db, st, t, X) {                                                // SH74: back to the key; the lamp goes out
  const D = X.depth, lt = st.lt;
  const out = U.ease.inOut(U.ramp(lt, 1.2, 3.0));
  D.fillBackground(db, '#1a1008');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#241408'; fc.fillRect(0, 0, X.W, 560);
  fc.fillStyle = '#180d05'; fc.fillRect(0, 560, X.W, X.H - 560);
  glow(fc, 960, 200, 820 * (1 - 0.85 * out), `rgba(255,190,110,${(0.8 * (1 - 0.9 * out)).toFixed(3)})`, 1);
  const mc = D.layerCtx(db, D.MID);
  mc.strokeStyle = '#120a04'; mc.lineWidth = 8; mc.beginPath(); mc.moveTo(960, 0); mc.lineTo(960, 78); mc.stroke();
  mc.fillStyle = '#2e4a3a';
  mc.beginPath(); mc.moveTo(960 - 105, 176); mc.lineTo(960 + 105, 176); mc.lineTo(960 + 46, 84); mc.lineTo(960 - 46, 84); mc.closePath(); mc.fill();
  mc.fillStyle = '#1d3328'; mc.fillRect(960 - 116, 170, 232, 14);
  D.drawPlane(mc, DESKC, '#8a5530');
  for (let i = 1; i < 7; i++) { const v = i / 7, a = D.planeProj(DESKC, 0.04, v), b = D.planeProj(DESKC, 0.96, v);
    mc.strokeStyle = `rgba(46,22,8,${(0.4 - i * 0.04).toFixed(2)})`; mc.lineWidth = 3;
    mc.beginPath(); mc.moveTo(a[0], a[1]); mc.lineTo(b[0], b[1]); mc.stroke(); }
  D.drawPlaneLip(mc, DESKC, 26, '#3a2212');
  const SC = PR.scene({ pxPerM: 3300, x0: 0, baseY: 712 });
  headphonesFlat(SC, mc, 1590, 625, 0.06);
  keyAt(mc, SC, 370, 712);
  glow(mc, 960, 540, 660 * (1 - 0.85 * out), `rgba(255,184,98,${(0.32 * (1 - 0.92 * out)).toFixed(3)})`, 0.85);
  const nc = D.layerCtx(db, D.NEAR);
  glow(nc, 960, 240, 900, `rgba(255,190,110,${(0.14 * (1 - 0.9 * out)).toFixed(3)})`, 1);
  nc.fillStyle = `rgba(2,3,8,${(0.85 * out).toFixed(3)})`; nc.fillRect(0, 0, X.W, X.H);
  return { planes: [DESKC] };
}

// ── placeholders for sections 4–8 (built one per approved batch) ──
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
    { at: /^That night, the Titanic/, place: 'C', depth: shCabinDots,
      cam: st => { const p = U.sm(st.f); return { zoom: 1 + 3.5 * p, x: -590 * p, y: 195 * p }; } },   // slow zoom onto the phones on the hook
    { at: /^He never heard it/, place: 'C', depth: shLampDims,
      cam: st => { const p = U.sm(st.f); return { zoom: 4.4 - 0.1 * p, x: -580 - 10 * p, y: 190 + 5 * p }; } },   // holds the close framing while the lamp dims
  ],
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
  [ { place: 'graphic', draw: shRotaBar },                                      // SH16
    { at: /^Each man kept a watch/, place: 'graphic', draw: shRotaWatches,      // SH17
      hold: 'the two watches slide in across cue 2' },
    { at: /^But that night, Bride took/, place: 'E', depth: shBrideDresses },   // SH18
    { at: /^Phillips, he said, had had/, place: 'F', depth: shPhillipsSlump },  // SH19
    { at: /^And listening was only half/, place: 'F', depth: shBrideAccounts }, // SH20
    { at: /^Asked what else he did/, place: 'F',                                // SH21
      depth: (a, b, c, d) => shBrideAccounts(a, b, c, d, 1) },
    { at: /^Accounts, on a wireless desk/, place: 'graphic', draw: shLedger,    // SH22
      hold: 'the ledger rows tick on through the section break' } ],
  [ { place: 'C', depth: shTubeCapsule },                                       // SH23
    { at: /^They paid to send private/, place: 'C', depth: shMarconigram },     // SH24
    { at: /^Between Southampton and Cape/, place: 'graphic', draw: shRouteMap },// SH25
    { at: /^Cape Race was the Marconi/, place: 'graphic', draw: shCapeRaceMap },// SH26
    { at: /^So "working Cape Race" meant/, place: 'F', depth: shWorkingCapeRace },  // SH27
    { at: /^Messages for Captain Smith/, place: 'G', depth: shBrideWalk },      // SH28
    { at: /^But why was the pile so big/, place: 'C', depth: shFormsPile } ],   // SH29
  [ { place: 'H', depth: shSilentRoom, hold: 'the spark flashes on each press through both cues' },   // SH30
    { at: /^Its aerial was a set/, place: 'A', depth: shAerialWires },          // SH31
    { at: /^And the night before/, place: 'C', depth: shCoverOff },             // SH32
    { at: /^The two men spent nearly six hours/, place: 'graphic', draw: shClockSweep },  // SH33
    { at: /^Six hours with a dead set/, place: 'F', depth: shPigeonholes },     // SH34
    { at: /^When it worked again/, place: 'F', depth: shSetBackOn },            // SH35
    { at: /^Now compare the Californian/, place: 'A', draw: shThreeShips },     // SH36
    { at: /^He put its furthest reach/, place: 'graphic', draw: shRangeCircles },  // SH37
    { at: /^He could not hear Cape Race/, place: 'graphic', draw: shCapeRaceReach },  // SH38
    { at: /^So the two ships were working different/, place: 'B', depth: shTwoWorlds,
      hold: 'dots stream on both sides of the split through the section break' } ],  // SH39
  [ { place: 'graphic', draw: shWarningsCard },                                 // SH40
    { at: /^Evans sent one himself/, place: 'C', depth: shEvansSlip },          // SH41
    { at: /^He was sending it to another ship/, place: 'graphic', draw: shAntillianDots },  // SH42
    { at: /^The reply, as Evans remembered/, place: 'G', depth: shEvansReply },  // SH43
    { at: /^So the warnings reached/, place: 'C', depth: shSlipOnDesk },        // SH44
    { at: /^Bride said he delivered/, place: 'G', depth: shBrideBridgeWalk },   // SH45
    { at: /^He wrote it on a slip/, place: 'G', depth: shBrideHandsSlip,
      hold: 'the slip passes from Bride\u2019s hand into the officer\u2019s, then the DELIVERED card fades in' },  // SH46
    { at: /^The accounts differ/, place: 'graphic', draw: shSlipsFan,
      hold: 'the Mesaba slip stays faded with its [?] through the section break' } ],  // SH47
  [ { place: 'W', depth: shCrossSea },                                          // SH48
    { at: /^He told the American inquiry/, place: 'graphic', draw: shEvansBar,
      hold: 'the bar fills hour by hour through the meal stops to 11:20 pm' },  // SH49
    { at: /^Added up, that is nearly/, place: 'C', depth: shEvansChin },        // SH50
    { at: /^The Titanic had two men/, place: 'M', depth: shOneManSplit },       // SH51
    { at: /^So when his ship stopped/, place: 'M', depth: shEvansCalled },      // SH52
    { at: /^At the British inquiry/, place: 'graphic', draw: shKeepOut },       // SH53
    { at: /^Either way, at about half past eleven/, place: 'C', depth: shPhonesDown },  // SH54
    { at: /^Could his set have listened/, place: 'graphic', draw: shMaggieDiagram },    // SH55
    { at: /^He was asked exactly that/, place: 'C', depth: shMaggieStops,
      hold: 'the band slows through the cues and stops dead' },                 // SH56
    { at: /^So when the Titanic called for help/, place: 'W', depth: shEmptyCall } ],  // SH57
  [ { place: 'A', depth: shCarpathiaSea },                                      // SH58
    { at: /^Harold Cottam had taken/, place: 'M', depth: shCottamRises },       // SH59
    { at: /^He still had his headphones/, place: 'C', depth: shCottamPhones,
      hold: 'the PARISIAN quote card fades in on the next cue' },               // SH60
    { at: /^Then the Titanic called/, place: 'M', depth: shCottamFreezes,
      hold: 'he stays frozen through "Come at once" and the distress message' },  // SH61
    { at: /^He asked whether to tell/, place: 'M', depth: shCottamRuns },       // SH62
    { at: /^Within "a matter of a couple of minutes/, place: 'W', depth: shBridgeReceives },  // SH63
    { at: /^On the Carpathia,/, place: 'C', depth: shRostronSlip,
      hold: 'Rostron writes, then the slip lands on Cottam\u2019s desk through "and Cottam sent it to the Titanic"' },  // SH64
    { at: /^The Carpathia turned/, place: 'graphic', draw: shCarpathiaTurns },  // SH65
    { at: /^One operator had taken/, place: 'M', depth: shTwoPhones },          // SH66
    { at: /^On the Titanic, Phillips kept/, place: 'M', depth: shCqdSos },      // SH67
    { at: /^The calls went on/, place: 'M', depth: shCallsFade,
      hold: 'the lamp sinks toward dark; the key keeps its pool of light' } ],  // SH68
  [ { place: 'B', depth: shAnswerDesk,                                          // SH69: daylight, empty
      cam: st => { const p = U.sm(st.f); return { zoom: 1 + 0.1 * p, x: -40 * p, y: 20 * p }; } },   // slow push
    { at: /^He worked a rota/, place: 'graphic', draw: shAnswerVerbs,           // SH70
      hold: 'four inserts cut on the verbs: rota bar, telegram, slip in hand, warning slip' },
    { at: /^Most hours, nobody/, place: 'M', depth: shThesisRoom,               // SH71
      hold: 'the thesis card rises on the second cue and holds through the third' },
    { at: /^That summer,/, place: 'graphic', draw: shLawCard,                   // SH72
      hold: 'the stamp lands on the second cue' },
    { at: /^In other words, nobody/, place: 'C', depth: shTwoHooks },           // SH73
    { at: /^Subscribe,/, place: 'C', depth: shEndKey,                           // SH74
      hold: 'the lamp goes out; the end card rises over the dark' } ],
];
const S = TL.shots(T, SHOTS);

// ── 6. overlays: one card (the date); no section chips, no title card ──
const CARDS = [
  { at: /^That was the reply/, kind: 'small', txt: '14 APRIL 1912' },
  { at: /^And listening was only half/, span: 2, kind: 'small', txt: '"I WAS WRITING UP THE ACCOUNTS." — BRIDE' },   // up before the quote, holds through it
];
function overlays(ctx, st, t, X) {
  X.tx.cards(ctx, X.T, t, CARDS);
  if (st.sec === X.T.LAST && st.shot === S.SHOTS[X.T.LAST].length - 1) {          // SH74: the end card
    const t0 = X.T.cueAt(/^Subscribe/);
    X.tx.endCard(ctx, U.ramp(t, t0 - 0.15, t0 + 0.85), [
      { txt: require('../../brand.js').tagline, size: 40 },
      { txt: 'SUBSCRIBE', size: 54, col: '#ff8a4c', pulse: true },
      { txt: 'SOURCES: TITANICINQUIRY.ORG · THE BRITISH WRECK COMMISSIONER\u2019S REPORT', size: 30, col: '#c9d4e8' },
      { txt: 'FULL SOURCES IN THE DESCRIPTION', size: 30, col: '#c9d4e8' },
      { txt: 'NO SINKING OR CASUALTIES ARE SHOWN', size: 30, col: '#8fa3c8' }]);
  }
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
  return EN.episode({ name: NAME, T, S, createCanvas, overlays, post, sound, minCap: 48,
    factStatus: 'CONFIRMED: F01–F32 sourced to the US Senate and British Wreck Commissioner inquiries (titanicinquiry.org), the British Report; F34 (pneumatic tube) Bride, British Inquiry Day 14; ages per CAST.md\nSINGLE-SOURCE: F33 (Marconigram rates, White Star passenger handbook 1911 quoted at Encyclopedia Titanica; handbook scan not located)\nHEDGED: costume estimates in CAST.md (est.), ship part estimates marked est in refs/, F14 unquoted phrasing\nNOT SHOWN: the sinking, people in the water, ice striking the ship, injuries' });
}
module.exports = make;
module.exports.art = { glow, headphones, headphonesFlat, keyAt, operator, marconiWall, cabinWall,
  wallHook, deskReal, chair, pigeonholes, bunk, porthole, clockAt, headsetOver, armAndHand,
  MP, CP, phillips, evans, KEY, MAGGIE, HEADS, DESKP, CHAIRP, PORTP };
if (require.main === module) require('../../render.js').cli(make, __dirname);
