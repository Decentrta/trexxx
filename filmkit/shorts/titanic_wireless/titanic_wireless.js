'use strict';
// shorts/titanic_wireless/titanic_wireless.js — On Watch ep 1: the Titanic wireless operator.
// Built from SHOTPLAN.md (approved 14 Dec 2026), CAST.md and filmkit/refs/. Section 0 (COLD OPEN)
// is fully built; later sections are placeholders until their contact sheets are approved.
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
const MP = { wall: '#6b3a22', wain: '#4a2817', floor: '#33241a', desk: '#5a3320', deskTop: '#7a4a2c', lamp: '#ffb862', paper: '#efe6cf', ink: '#2a2018' };
const CP = { wall: '#46504c', wain: '#343d39', floor: '#2a302c', desk: '#4a4038', lamp: '#d8cfa8' };

// ── 3. reusable pieces ──
function glow(ctx, x, y, r, col, a) {
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function headphones(ctx, x, y, s, ang = 0, col = '#262a33') {           // s = px per metre; band ~0.17 m
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, 0.022 * s); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0.02 * s, 0.085 * s, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = col;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 0.082 * s, 0.055 * s, 0.032 * s, 0.042 * s, side * 0.15, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function clockFace(ctx, x, y, r, h, m) {
  ctx.fillStyle = '#e2d6b4'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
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
  ctx.strokeStyle = '#7a8288'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.arc(x, y, r * 1.06, 0, Math.PI * 2); ctx.stroke();
}
function pigeonholes(ctx, x, y, w, h, cols, rows, paper) {
  ctx.fillStyle = '#3c2214'; ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  const cw = w / cols, ch = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.fillStyle = '#2a180e'; ctx.fillRect(x + i * cw, y + j * ch, cw - 4, ch - 4);
    if (paper && U.hash(i * 13.7 + j * 5.1) > 0.35) { ctx.fillStyle = MP.paper; ctx.fillRect(x + i * cw + 5, y + j * ch + 5, cw - 16, ch - 18); }
  }
}
function bunk(ctx, x, y, w, col) {
  ctx.fillStyle = col; ctx.fillRect(x, y, w, 26);
  ctx.fillStyle = '#cfc9ba'; ctx.fillRect(x + 8, y - 14, w * 0.22, 16);
  ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x + w * 0.3, y - 12, w * 0.62, 14);
  ctx.fillStyle = col; ctx.fillRect(x + 6, y + 26, 10, 70); ctx.fillRect(x + w - 16, y + 26, 10, 70);
}
// the Morse key with its lever animated: base + pillar + terminals from the spec, lever + knob by hand
function keyAt(ctx, SC, x, y, press = 0) {
  SC.draw(ctx, KEY, { at: [x, y], only: ['base', 'pillar', 'terminal1', 'terminal2'] });
  const s = SC.pxPerM, px = x + 0.2 * s, py = y - 0.05 * s, th = -press * 0.12;
  const end = [0.03 - 0.2, 0.056 - 0.05], far = [0.27 - 0.2, 0.048 - 0.05];
  const rot = p => [p[0] * Math.cos(th) - p[1] * Math.sin(th), p[0] * Math.sin(th) + p[1] * Math.cos(th)];
  const k2 = rot(end), f2 = rot(far);
  ctx.strokeStyle = KEY.ink || '#c9a64a'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, 0.014 * s);
  ctx.beginPath(); ctx.moveTo(px + f2[0] * s, py + f2[1] * s); ctx.lineTo(px + k2[0] * s, py + k2[1] * s); ctx.stroke();
  ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(px + k2[0] * s, py + k2[1] * s, Math.max(3, 0.016 * s), 0, Math.PI * 2); ctx.fill();
}
// a seated operator at a desk: k sized so the seated figure sits in the G2 band; returns the anchors
function operator(nc, C, lt, opt) {
  const k = opt.k || 1.15, M = R.motion({ x: opt.x, y: opt.y, k, yaw: opt.yaw != null ? opt.yaw : 160,
    pose: opt.pose, face: opt.face, seat: [opt.x, opt.y - 90 * k], lookAt: opt.lookAt });
  return PE.figure(nc, C, lt, M, { name: opt.name || C.id });
}
function deskWithKey(ctx, SC, xDesk, yTop, wDesk, col, withTuner) {    // one scene scale shared with the figure's k
  const s = SC.pxPerM;
  ctx.fillStyle = col; ctx.fillRect(xDesk - wDesk / 2, yTop, wDesk, Math.min(0.76 * s, 902 - yTop));
  ctx.fillStyle = U.shade(col, 1.25); ctx.fillRect(xDesk - wDesk / 2, yTop - 12, wDesk, 14);
  keyAt(ctx, SC, xDesk + wDesk * 0.18, yTop - 12);
  if (withTuner) SC.draw(ctx, TUNER, { at: [xDesk - wDesk * 0.34, yTop - 12] });
}
function marconiWall(fc, W) {
  fc.fillStyle = MP.wall; fc.fillRect(0, 0, W, 620);
  fc.fillStyle = MP.wain; fc.fillRect(0, 620, W, 160);
  fc.fillStyle = '#241408'; fc.fillRect(0, 776, W, 10);
}
function cabinWall(fc, W, H) {
  fc.fillStyle = CP.wall; fc.fillRect(0, 0, W, 600);
  fc.fillStyle = CP.wain; fc.fillRect(0, 600, W, 150);
}

// ── 4. section 0 shot functions (COLD OPEN) ──
const DESKC = { id: 'deskC', cx: 960, yFar: 590, yNear: 800, wFar: 1650, wNear: 2080 };       // conv 0.21
function shKeyClose(db, st, t, X) {                                            // SH01: the key, lamp-lit, three taps
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#120d0a');
  const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = '#171009'; fc.fillRect(0, 0, X.W, 560);
  fc.fillStyle = '#0f0a06'; fc.fillRect(0, 560, X.W, X.H - 560);
  glow(fc, 960, 210, 460, 'rgba(255,184,98,0.5)', 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, DESKC, MP.deskTop, { cols: 9, rows: 3, col: 'rgba(20,10,4,0.4)', lw: 3 });
  const SC = PR.scene({ pxPerM: 1350, x0: 0, baseY: 692 });
  const press = U.bump(lt, 0.25, 0.55, 0.1) + U.bump(lt, 0.9, 1.2, 0.1) + U.bump(lt, 2.05, 2.4, 0.1);
  keyAt(mc, SC, 960 - 0.145 * 1350, 692, Math.min(1, press));
  headphones(mc, 400, 660, 1350, 0.06);
  glow(mc, 960, 150, 700, 'rgba(255,184,98,0.35)', 0.7 + 0.08 * U.noise(lt * 7));
  const nc = D.layerCtx(db, D.NEAR);
  nc.fillStyle = 'rgba(8,4,2,0.9)'; nc.fillRect(0, 806, X.W, 40);
  return { planes: [DESKC] };
}
const FLOORM = { id: 'mfloor', cx: 960, yFar: 660, yNear: 1000, wFar: 1500, wNear: 2350 };    // conv 0.36
function shPhillipsDesk(db, st, t, X) {                                        // SH02: pull back, Phillips at the desk
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, MP.wall);
  const fc = D.layerCtx(db, D.FAR);
  marconiWall(fc, X.W);
  pigeonholes(fc, 130, 240, 380, 250, 4, 3, true);
  clockFace(fc, 1520, 320, 74, 8, 0);
  glow(fc, 1520, 320, 220, 'rgba(255,214,150,0.25)', 0.8);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOORM, MP.floor, { cols: 11, rows: 5, col: 'rgba(16,8,4,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: 200, x0: 0, baseY: 780 });
  deskWithKey(mc, SC, 880, 780, 2.1 * 200, MP.desk, false);
  for (let i = 0; i < 7; i++) { const y = 745 - i * 9; mc.fillStyle = i % 2 ? MP.paper : '#e2d6bc'; mc.fillRect(480, y, 200 - i * 8, 8); }
  const nc = D.layerCtx(db, D.NEAR);
  operator(nc, phillips, lt, { x: 880, y: 880, yaw: 168, k: 1.15,
    pose: [[0, 'write'], [0.9, 'write', { headTilt: 19 }], [1.8, 'write', { headTilt: 13 }]],
    face: 'focus' });
  D.contactShadow(nc, 880, 884, 210, 20);
  return { planes: [FLOORM] };
}
const FLMID = { id: 'flL', cx: 480, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 };         // conv 0.34
const FLR = { id: 'flR', cx: 1440, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 };
function shSplit(db, st, t, X) {                                               // SH03: Titanic warm / Californian dim
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#101418');
  const fc = D.layerCtx(db, D.FAR);
  fc.save(); fc.beginPath(); fc.rect(0, 0, 960, X.H); fc.clip(); marconiWall(fc, 960); fc.restore();
  fc.save(); fc.beginPath(); fc.rect(960, 0, 960, X.H); fc.clip(); cabinWall(fc, 960, X.H); fc.restore();
  fc.fillStyle = '#0c0f13'; fc.fillRect(954, 0, 12, X.H);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLMID, MP.floor, { cols: 5, rows: 4, col: 'rgba(16,8,4,0.35)', lw: 3 });
  D.drawPlane(mc, FLR, CP.floor, { cols: 5, rows: 4, col: 'rgba(10,14,12,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: 150, x0: 0, baseY: 760 });
  deskWithKey(mc, SC, 430, 760, 1.7 * 150, MP.desk, false);
  deskWithKey(mc, SC, 1430, 760, 1.4 * 150, CP.desk, false);
  const nc = D.layerCtx(db, D.NEAR);
  operator(nc, phillips, lt, { x: 430, y: 860, yaw: 168, k: 1.1, pose: 'sit', face: 'annoyed', name: 'phillips split' });
  operator(nc, evans, lt, { x: 1430, y: 860, yaw: 12, k: 1.1, pose: 'sit', face: 'neutral', name: 'evans split' });
  for (let i = 0; i < 12; i++) {                                              // the warning's dots travel right → left
    const p = ((lt * 0.35 + i / 12) % 1), x = 1430 - p * 950, a = 0.85 * Math.sin(Math.PI * p);
    nc.fillStyle = `rgba(255,184,98,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 470 + Math.sin(i * 2.4) * 5, 4, 0, Math.PI * 2); nc.fill();
  }
  return { planes: [FLMID, FLR] };
}
const FLC = { id: 'cfl', cx: 960, yFar: 660, yNear: 1000, wFar: 1450, wNear: 2300 };         // conv 0.37
function shEvansTired(db, st, t, X) {                                          // SH04: Evans alone, clock 11:30
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, CP.wall);
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H);
  porthole(fc, 1620, 300, 88);
  bunk(fc, 120, 430, 330, '#39413e');
  clockFace(fc, 760, 300, 92, 11, 30 + (lt > 1.2 ? 1 : 0));
  glow(fc, 760, 300, 200, 'rgba(216,207,168,0.2)', 0.8);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(8,12,10,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: 200, x0: 0, baseY: 780 });
  deskWithKey(mc, SC, 900, 780, 1.5 * 200, CP.desk, false);
  SC.draw(mc, MAGGIE, { at: [1120, 768] });
  const nc = D.layerCtx(db, D.NEAR);
  operator(nc, evans, lt, { x: 900, y: 880, yaw: 20, k: 1.15, pose: [[0, 'tired'], [2.4, 'sitBack']], face: 'tired', name: 'evans tired' });
  D.contactShadow(nc, 900, 884, 220, 20);
  return { planes: [FLC] };
}
function shHeadphonesHook(db, st, t, X, dim = 0) {                             // SH05/SH07 base: the hook, the sway
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#1a201d');
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H);
  const mc = D.layerCtx(db, D.MID);
  mc.fillStyle = '#3d4642'; mc.fillRect(300, 260, 1320, 330);
  mc.strokeStyle = '#2a322e'; mc.lineWidth = 6; mc.strokeRect(300, 260, 1320, 330);
  glow(mc, 960, 200, 520, `rgba(216,207,168,${(0.4 * (1 - dim)).toFixed(3)})`, 0.9);
  const nc = D.layerCtx(db, D.NEAR);
  nc.fillStyle = '#20272a'; nc.fillRect(1128, 380, 44, 16); nc.fillRect(1142, 396, 14, 30);
  const ang = 0.16 * Math.sin(lt * 3.1) * Math.exp(-lt * 0.32);
  headphones(nc, 1150, 440, 900, ang, '#22262e');
  if (lt < 1.2) {                                                             // the hands lift, hang, let go
    const drop = U.ramp(lt, 0.55, 1.05), a = 1 - U.ramp(lt, 0.8, 1.15);
    nc.save(); nc.globalAlpha = a; nc.fillStyle = '#d6a47c';
    for (const side of [-1, 1]) { const hx = 1150 + side * 90 - drop * side * 40, hy = 470 + drop * 260;
      nc.beginPath(); nc.roundRect(hx - 34, hy - 26, 68, 90, 22); nc.fill(); }
    nc.restore();
  }
  if (dim > 0) { nc.save(); nc.globalAlpha = dim; nc.fillStyle = '#05070a'; nc.fillRect(0, 0, X.W, X.H); nc.restore(); }
  return { planes: [DESKC] };
}
function shHangPhones(db, st, t, X) { return shHeadphonesHook(db, st, t, X, 0); }
function shEmptyCabin(db, st, t, X, dim = 0) {                                 // SH06/SH07: the cabin, dots fade
  const D = X.depth, lt = st.lt;
  D.fillBackground(db, '#161b19');
  const fc = D.layerCtx(db, D.FAR);
  cabinWall(fc, X.W, X.H);
  porthole(fc, 300, 290, 80);
  bunk(fc, 1280, 460, 380, '#39413e');
  glow(fc, 960, 210, 480, `rgba(216,207,168,${(0.45 * (1 - dim)).toFixed(3)})`, 0.9);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLC, CP.floor, { cols: 10, rows: 5, col: 'rgba(8,12,10,0.35)', lw: 3 });
  const SC = PR.scene({ pxPerM: 170, x0: 0, baseY: 790 });
  deskWithKey(mc, SC, 780, 790, 1.5 * 170, CP.desk, false);
  SC.draw(mc, MAGGIE, { at: [950, 778] });
  const nc = D.layerCtx(db, D.NEAR);
  nc.fillStyle = '#20272a'; nc.fillRect(1210, 400, 40, 15); nc.fillRect(1222, 415, 13, 28);
  const ang = 0.08 * Math.sin(lt * 2.4);
  headphones(nc, 1228, 456, 800, ang, '#22262e');
  for (let i = 0; i < 8; i++) {                                               // the dots that never arrive
    const p = 0.15 + (i / 8) * 0.75, x = 500 + p * 700, a = (1 - U.ramp(lt, 0.4, 2.4)) * (1 - p) * 0.8;
    if (a > 0.02) { nc.fillStyle = `rgba(255,184,98,${a.toFixed(3)})`; nc.beginPath(); nc.arc(x, 430 + Math.sin(i * 3.3) * 8, 3.5, 0, Math.PI * 2); nc.fill(); }
  }
  if (dim > 0) { nc.save(); nc.globalAlpha = dim; nc.fillStyle = '#03050a'; nc.fillRect(0, 0, X.W, X.H); nc.restore(); }
  return { planes: [FLC] };
}
function shCabinDots(db, st, t, X) { return shEmptyCabin(db, st, t, X, 0); }
function shLampDims(db, st, t, X) { return shEmptyCabin(db, st, t, X, 0.62 * U.ramp(st.lt, 0.3, 2.4)); }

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
    { at: /^He took his headphones/, place: 'D', depth: shHangPhones },
    { at: /^That night, the Titanic/, place: 'C', depth: shCabinDots },
    { at: /^He never heard it/, place: 'C', depth: shLampDims } ],
  [ { place: 'D', depth: placeholder(1), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'E', depth: placeholder(2), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'F', depth: placeholder(3), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'G', depth: placeholder(4), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'H', depth: placeholder(5), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'J', depth: placeholder(6), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'K', depth: placeholder(7), hold: 'placeholder — builds after the section 0 notes' } ],
  [ { place: 'L', depth: placeholder(8), hold: 'placeholder — builds after the section 0 notes' } ],
];
const S = TL.shots(T, SHOTS);

// ── 6. overlays ──
const CARDS = [
  { at: /^"Shut up/, kind: 'small', txt: 'SHUT UP. I AM BUSY.' },
  { at: /^That was the reply/, kind: 'small', txt: '14 APRIL 1912' },
];
const CHAPTERS = ['COLD OPEN', 'PROMISE', 'THE ROTA', 'THE TRAFFIC', 'THE MACHINE', 'THE WARNINGS', 'THE OTHER DESK', 'THE ONE WHO LISTENED', 'ANSWER'];
function overlays(ctx, st, t, X) {
  X.tx.chip(ctx, CHAPTERS[st.sec], U.ramp(t, X.T.SEC[st.sec].as, X.T.SEC[st.sec].as + 0.6));
  X.tx.cards(ctx, X.T, t, CARDS);
}
function post(ctx, st, t, X) {
  for (let i = 1; i < X.T.SEC.length; i++) { const bt = X.T.SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.3 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, X.W, X.H); } }
  const vg = ctx.createRadialGradient(X.W / 2, X.H / 2, 480, X.W / 2, X.H / 2, 1250);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${X.deep ? 0.45 : 0.25})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, X.W, X.H);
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
    title: { title: 'WHAT DID A TITANIC WIRELESS OPERATOR ACTUALLY DO ALL DAY?', tag: 'ON WATCH · EPISODE 1', t0: 0.6, t1: Math.min(T.SEC[0].t0 + 4, T.AS(1) - 0.4) },
    factStatus: 'CONFIRMED: F01–F32 sourced to the US Senate and British Wreck Commissioner inquiries (titanicinquiry.org) and the British Report; ages per CAST.md\nHEDGED: costume estimates in CAST.md (est.), ship part estimates marked est in refs/, F14 unquoted phrasing\nNOT SHOWN: the sinking, people in the water, ice striking the ship, injuries' });
}
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
