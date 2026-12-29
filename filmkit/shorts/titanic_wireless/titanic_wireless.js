// shorts/titanic_wireless — the Titanic wireless film, rebuilt in the lamp look.
// The pattern file (shorts/titanic_open) is kept: its cold open and first two PROMISE shots
// replace SH01–SH09 of the old plan; the rest of the film grows one section per part.
const NAME = 'titanic_wireless';
const U = require('../../util.js'), TL = require('../../timeline.js'), EN = require('../../engine.js'), R = require('../../rig2.js'), PE = require('../../people.js'), PR = require('../../props.js'), LT = require('../../light.js'), FX = require('../../sfx.js'), CAST = require('./cast.js');
const { lerp, clamp, sm, hash, noise, TAU, shade } = U;
const BUILT = 2;   // sections built so far: 0 COLD OPEN, 1 PROMISE (first two shots). Raise by one per part.
const T = TL.build({ narration: require('./narration.json').slice(0, BUILT), cdur: require('./vcdur.json').slice(0, BUILT), voice: require('./voice.json'), lead: 1, tails: [2.3, 1.7], outro: 0.6 });
const who = (id, key) => R.character({ id, look: CAST[key], build: CAST.BUILD[key], proportions: CAST.PROPORTIONS });   // key = a name in cast.js
const phillips = who('phillips', 'PHILLIPS'), phillipsBare = who('phillips', 'PHILLIPS_BARE'), evans = who('evans', 'EVANS'), bride = who('bride', 'BRIDE'), cottam = who('cottam', 'COTTAM');

// ── Morse: one object per message. Hand, key, tape, dots over the sea and sound all read it. ──
const SHUT = FX.morse('SHUT UP', 0.05), WORK = FX.morse('CAPE RACE CAPE RACE MCE', 0.062), ICE = FX.morse('SAY OLD MAN WE ARE STOPPED', 0.07), CQD = FX.morse('CQD CQD', 0.052);
const SHUT_AT = 0.2;

// ── small helpers ──
const mirrored = (c, fn) => { c.save(); c.translate(1920, 0); c.scale(-1, 1); fn(); c.restore(); };
const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
const vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g; };

// ── objects ──
// telegraph key, side view (refs/morse_key.json: 0.29 m long). Origin: the pivot pin. s = px per unit, press 0..1. Knob to the left.
function telegraphKey(c, x, y, s, press) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(-30, 62, 250, 14, 0, 0, TAU); c.fill();
  rr(c, -250, 34, 450, 26, 5, '#5a2c18'); rr(c, -250, 34, 450, 7, 4, '#94552f'); rr(c, -238, 27, 426, 8, 2, '#b08a3c'); rr(c, -238, 27, 426, 2.5, 1, '#ffe6a6');
  for (const tx of [92, 150]) { rr(c, tx, 8, 22, 20, 3, '#a9853a'); rr(c, tx + 3, -4, 16, 12, 4, '#c9a64a'); rr(c, tx + 4, -3, 4, 10, 2, '#ffeebb'); }                          // terminals
  rr(c, -150, 14, 16, 14, 2, '#c9a64a'); rr(c, -146, 8, 8, 7, 1, '#e9e2cf');                                                                                            // front contact
  c.strokeStyle = '#d8b65a'; c.lineWidth = 2.4; c.beginPath(); const sp = 16 - 5 * press; for (let i = 0; i <= 24; i++) { const a = i / 24; c[i ? 'lineTo' : 'moveTo'](-86 + 7 * Math.sin(a * TAU * 4), 27 - a * (sp + 6)); } c.stroke();       // spring
  poly(c, [[-17, 28], [17, 28], [11, -14], [-11, -14]], '#9a7730'); poly(c, [[-11, 28], [-5, 28], [-3, -14], [-8, -14]], '#e2c273');                                             // pivot pillar
  c.save(); c.rotate(0.028 - 0.062 * press);
  rr(c, -208, -7, 278, 13, 5, '#c39b41'); rr(c, -208, -7, 278, 4, 3, '#ffe9ae'); rr(c, -146, 5, 9, 9, 2, '#e9e2cf'); rr(c, 48, -14, 12, 24, 3, '#a9853a');
  c.fillStyle = '#141216'; c.beginPath(); c.ellipse(-196, -20, 33, 11, 0, 0, TAU); c.fill(); rr(c, -203, -20, 14, 15, 2, '#1d1a1e'); c.fillStyle = 'rgba(255,220,170,0.5)'; c.beginPath(); c.ellipse(-204, -25, 18, 3.2, -0.05, 0, TAU); c.fill();   // ebonite knob
  c.restore(); c.fillStyle = '#7a5c22'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.fillStyle = '#ffeebb'; c.beginPath(); c.arc(-1.5, -2, 2, 0, TAU); c.fill();
  c.restore();
}
const KNOB = (x, y, s, press) => { const a = 0.028 - 0.062 * press, p = [-196, -31]; return [x + s * (p[0] * Math.cos(a) - p[1] * Math.sin(a)), y + s * (p[0] * Math.sin(a) + p[1] * Math.cos(a))]; };
// headphones hanging from a point: band over the hook, two ebonite earpieces, a cord. a = swing angle
function phones(c, x, y, s, a, L, cord = true) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.lineCap = 'round';
  if (cord) { c.strokeStyle = '#2a2018'; c.lineWidth = 5; c.beginPath(); c.moveTo(-74, 128); c.bezierCurveTo(-96, 240, -30, 260, -40, 420); c.stroke(); c.strokeStyle = 'rgba(220,170,110,0.35)'; c.lineWidth = 1.4; c.stroke(); }
  for (const [w, k] of [[15, '#15161b'], [10, '#5b6070'], [3, 'rgba(255,226,180,0.55)']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(-76, 88); c.bezierCurveTo(-74, -28, 74, -28, 76, 88); c.stroke(); }
  for (const g of [-1, 1]) { c.save(); c.translate(g * 76, 108); c.rotate(g * 0.08); rr(c, -7, -34, 14, 22, 4, '#a9853a'); c.fillStyle = '#101116'; c.beginPath(); c.ellipse(0, 6, 25, 33, 0, 0, TAU); c.fill(); c.fillStyle = '#2b2e38'; c.beginPath(); c.ellipse(-g * 7, 6, 17, 28, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,214,160,0.55)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(-g * 7, 6, 17, 28, 0, 3.4, 5.0); c.stroke(); c.fillStyle = '#c9a64a'; c.beginPath(); c.arc(-g * 7, 6, 4.5, 0, TAU); c.fill(); c.restore(); }
  c.restore();
}
function wallClock(c, x, y, r, hrs) {
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(x + 9, y + 12, r * 1.12, 0, TAU); c.fill(); c.fillStyle = '#8f6c2c'; c.beginPath(); c.arc(x, y, r * 1.12, 0, TAU); c.fill(); c.fillStyle = '#e6c878'; c.beginPath(); c.arc(x - 2, y - 2, r * 1.06, 0, TAU); c.fill(); c.fillStyle = '#f0e6cc'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = '#2a2018'; c.lineCap = 'butt'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = i % 5 === 0; c.lineWidth = q ? r * 0.05 : r * 0.014; c.beginPath(); c.moveTo(x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94); c.lineTo(x + Math.sin(a) * r * (q ? 0.78 : 0.88), y - Math.cos(a) * r * (q ? 0.78 : 0.88)); c.stroke(); }
  c.lineCap = 'round'; const hand = (a, l, w) => { c.strokeStyle = '#17120e'; c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.sin(a) * r * 0.14, y + Math.cos(a) * r * 0.14); c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); c.stroke(); };
  hand(hrs / 12 * TAU, r * 0.52, r * 0.075); hand((hrs % 1) * TAU, r * 0.8, r * 0.045); c.fillStyle = '#a9853a'; c.beginPath(); c.arc(x, y, r * 0.06, 0, TAU); c.fill();
}
// porthole: what is outside follows the clock (24 h)
function porthole(c, x, y, r, h, t) {
  const day = clamp(sm((h - 4.6) / 1.6) * (1 - sm((h - 18.4) / 1.6)), 0, 1), dusk = Math.max(0, 1 - Math.abs(h - 18.9) / 1.5), mixc = (a, b, q) => U.mixHex(a, b, q);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(x + 9, y + 12, r * 1.22, 0, TAU); c.fill(); c.fillStyle = '#8f6c2c'; c.beginPath(); c.arc(x, y, r * 1.22, 0, TAU); c.fill(); c.strokeStyle = '#e6c878'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * 1.18, 3.3, 5.2); c.stroke();
  for (let i = 0; i < 8; i++) { c.fillStyle = '#5c431a'; c.beginPath(); c.arc(x + Math.cos(i / 8 * TAU + 0.39) * r * 1.11, y + Math.sin(i / 8 * TAU + 0.39) * r * 1.11, 5, 0, TAU); c.fill(); }
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = vgrad(c, y - r, y + r * 0.2, [[0, mixc('#070c1c', '#6f94b8', day)], [1, mixc(mixc('#101a30', '#c5d5dc', day), '#e08a4a', dusk * 0.8)]]); c.fillRect(x - r, y - r, 2 * r, 2 * r);
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(230,236,255,${(1 - day) * (1 - dusk) * (0.4 + 0.6 * hash(i))})`; c.beginPath(); c.arc(x + (hash(i * 3) * 2 - 1) * r, y - r + hash(i * 7) * r * 1.1, 1 + 1.4 * hash(i * 9), 0, TAU); c.fill(); }
  c.fillStyle = mixc('#060a14', '#40617a', day); c.fillRect(x - r, y + r * 0.2, 2 * r, r); c.save(); c.globalAlpha *= sm((h - 18.4) / 1.4); c.fillStyle = mixc('#34476a', '#e4eef0', day); c.beginPath(); c.moveTo(x - r * 0.7, y + r * 0.24); c.lineTo(x - r * 0.42, y - r * 0.08); c.lineTo(x - r * 0.22, y + r * 0.02); c.lineTo(x - r * 0.05, y - r * 0.16); c.lineTo(x + r * 0.3, y + r * 0.24); c.closePath(); c.fill(); c.restore();                       // ice only from the evening: the ship met it about half past six
  c.fillStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.5, r * 0.16, -0.7, 0, TAU); c.fill(); c.restore();
}
function deskLamp(c, x, y, deskY, on = 1) {                          // brass stem, green glass shade (est.: an illustration, not a surviving object)
  rr(c, x - 7, y, 14, deskY - y + 16, 3, '#7d5f28'); rr(c, x - 5, y, 4, deskY - y + 12, 2, '#d9b763'); c.fillStyle = '#6d5222'; c.beginPath(); c.ellipse(x, deskY + 20, 74, 18, 0, 0, TAU); c.fill(); c.fillStyle = '#b8943f'; c.beginPath(); c.ellipse(x, deskY + 15, 66, 13, 0, 0, TAU); c.fill();
  c.fillStyle = shade('#2f6b4a', 0.55 + 0.45 * on); c.beginPath(); c.moveTo(x - 111, y + 8); c.quadraticCurveTo(x, y - 134, x + 111, y + 8); c.closePath(); c.fill(); c.fillStyle = `rgba(190,255,214,${0.25 * on})`; c.beginPath(); c.moveTo(x - 80, y - 8); c.quadraticCurveTo(x - 40, y - 78, x + 4, y - 60); c.quadraticCurveTo(x - 40, y - 56, x - 58, y - 8); c.fill(); rr(c, x - 103, y + 6, 206, 8, 3, U.mixHex('#4a4030', '#ffe9bd', on));
  if (on > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, y + 10, 0, deskY); g.addColorStop(0, `rgba(255,206,130,${0.28 * on})`); g.addColorStop(1, `rgba(255,206,130,${0.02 * on})`); poly(c, [[x - 103, y + 12], [x + 103, y + 12], [x + 320, deskY + 40], [x - 330, deskY + 40]], g); c.restore(); }
}

// ── set 1: Titanic's Marconi room. Desk on the right; the hero sits at its left end ──
function marconiRoom(fc, lamp) {
  LT.planks(fc, [-140, -140, 2200, 1240], { n: 15, color: '#74452c', seed: 11 });
  rr(fc, -140, 560, 2200, 14, 0, '#4a2a1a'); rr(fc, -140, 558, 2200, 3, 0, 'rgba(255,214,160,0.25)');
  for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const bx = 96 + q * 98, by = 130 + r * 92; rr(fc, bx, by, 88, 82, 0, '#2c180e'); if (hash(r * 7 + q * 3) > 0.35) for (let i = 0; i < 3; i++) rr(fc, bx + 8 + i * 3, by + 26 + i * 16, 70 - i * 5, 12, 0, '#d9c9a0'); rr(fc, bx, by + 80, 88, 5, 0, '#8a5836'); }
  // apparatus shelf: tuner box with dials and the magnetic detector's two discs (sizes from refs, simplified)
  rr(fc, 1560, 236, 330, 12, 0, '#8a5836'); rr(fc, 1580, 132, 180, 104, 5, '#4b2615'); rr(fc, 1580, 132, 180, 8, 4, '#a06238'); for (let i = 0; i < 3; i++) { fc.fillStyle = '#c9a64a'; fc.beginPath(); fc.arc(1613 + i * 57, 186, 19, 0, TAU); fc.fill(); fc.strokeStyle = '#2a1a10'; fc.lineWidth = 4; fc.beginPath(); fc.moveTo(1613 + i * 57, 186); fc.lineTo(1613 + i * 57 + 15 * Math.cos(1 + i * 2), 186 - 15 * Math.sin(1 + i * 2)); fc.stroke(); }
  LT.glow(fc, lamp, 1);
}
const DESK = (fl, m) => fl - 0.76 * m;
function deskTop(nc, x0, deskY, lamp, col = '#9a6238') { nc.save(); nc.beginPath(); [[x0 + 80, deskY], [2080, deskY], [2180, deskY + 74], [x0, deskY + 74]].forEach((p, i) => (i ? nc.lineTo(...p) : nc.moveTo(...p))); nc.closePath(); nc.clip(); LT.planks(nc, [x0 - 20, deskY - 4, 1600, 90], { horizontal: true, n: 3, color: col, seed: 5 }); LT.glow(nc, lamp, 0.5); nc.restore(); }
function deskFront(nc, x0, deskY, col = '#5a351e') { rr(nc, x0 - 2, deskY + 74, 1500, 34, 0, col); rr(nc, x0 - 2, deskY + 74, 1500, 3, 0, 'rgba(255,214,160,0.35)'); LT.planks(nc, [x0 + 30, deskY + 108, 1400, 420], { n: 9, color: shade(col, 0.93), seed: 8 }); }
const chair = (nc, x, fl, m) => { rr(nc, x - 0.37 * m, fl - 0.98 * m, 26, 0.72 * m, 6, '#6e4428'); rr(nc, x - 0.37 * m, fl - 0.98 * m, 6, 0.72 * m, 3, '#a8703f'); rr(nc, x - 0.37 * m, fl - 0.47 * m, 0.62 * m, 20, 5, '#54321d'); };
const pencil = { draw(c, hr, u, flat) { c.rotate(0.5); c.fillStyle = flat || '#d3a03c'; c.fillRect(-hr * 0.13, -hr * 2.4, hr * 0.26, hr * 4); c.fillStyle = flat || '#2a1c12'; c.fillRect(-hr * 0.1, hr * 1.6, hr * 0.2, hr * 0.35); } };
const pointing = { shape: 'point', ang: -76, draw() {} };

// SH01 — the key, a hand, and the letters it is spelling
function shKey(db, st, t, X) {
  const D = X.depth, press = FX.keyDown(SHUT, t - SHUT_AT), lamp = LT.lamp(t, { x: 380, y: 120, r: 1300, flicker: 0.12, warm: '#ffc27a', amb: 0.42 });
  D.fillBackground(db, '#1a0f0a'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-140, -140, 2200, 800], { n: 9, color: '#5a3422', seed: 4 }); LT.glow(fc, lamp, 0.9);
  const mc = D.layerCtx(db, D.MID); LT.planks(mc, [-200, 600, 2320, 620], { horizontal: true, n: 4, color: '#8a5531', seed: 9 }); rr(mc, -200, 596, 2320, 5, 0, 'rgba(255,220,170,0.35)'); LT.glow(mc, lamp, 0.6);
  for (let i = 0; i < 6; i++) { mc.save(); mc.translate(1560 + 10 * hash(i), 690 - i * 9); mc.rotate((hash(i * 5) - 0.5) * 0.12); rr(mc, -230, -8, 430, 14, 1, i % 2 ? '#d8cba4' : '#efe6ca'); mc.restore(); }
  const nc = D.layerCtx(db, D.NEAR), s = 2.05, kx = 830, ky = 690; mirrored(nc, () => {});                    // the knob is on the operator's side, right of the pivot
  nc.save(); nc.translate(kx * 2, 0); nc.scale(-1, 1); telegraphKey(nc, kx, ky, s, press); nc.restore();
  const kn = KNOB(kx, ky, s, press), knob = [2 * kx - kn[0], kn[1]], wrist = [knob[0] + 118, knob[1] - 74];
  R.arm(nc, { from: [wrist[0] + 760, wrist[1] - 60], elbow: [wrist[0] + 400, wrist[1] - 40 - 6 * press], to: wrist, w: 120, skin: '#e6bf9c', sleeve: CAST.NAVY, cuff: '#f2efe6', sleeveTo: 0.62, shape: 'flat', light: lamp, ang: 34 });
  // the tape: every mark appears as the key goes down
  const u = 22 / SHUT.unit, x0 = 960 - SHUT.dur * u / 2; nc.save(); for (const m of SHUT.marks) { const age = t - SHUT_AT - m.t; if (age < 0) continue; const w = Math.min(m.d, age) * u, x = x0 + m.t * u; rr(nc, x, 176, Math.max(10, w - 4), 13, 6, '#ffd48a'); nc.globalAlpha = 0.22 * Math.max(0.3, 1 - age); rr(nc, x - 5, 170, Math.max(20, w + 6), 25, 12, '#ffb866'); nc.globalAlpha = 1; } nc.restore();
  let last = null; for (const m of SHUT.marks) if (m.first) { const L = SHUT.marks.filter(q => q.ch === m.ch && q.t >= m.t && q.t < m.t + 0.75), e = L[L.length - 1], a = clamp((t - SHUT_AT - m.t - 0.05) / 0.1, 0, 1); if (a > 0) X.tx.outlined(nc, m.ch, x0 + (m.t + ((m.ch === 'P' ? 0.55 : m.ch === 'H' ? 0.35 : m.ch === 'T' ? 0.15 : m.ch === 'S' ? 0.25 : 0.35)) / 2) * u, 246, 58, '#fff1d6', 'center', a); }
  LT.motes(nc, t, lamp, { n: 40 }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.85, reach: 1.35 }); return { planes: [] };
}

// SH02 — Phillips at work
function shPhillips(db, st, t, X) {
  const D = X.depth, k = 3.35, x = 760, fl = 1215, m = 300 * k / 1.73, dy = DESK(fl, m), lt = st.lt, press = FX.keyDown(WORK, lt - 0.25), lamp = LT.lamp(t, { x: 1340, y: 330, r: 1050, flicker: 0.15, warm: '#ffc27a', amb: 0.46, power: 1.05 });
  D.fillBackground(db, '#20130c'); const fc = D.layerCtx(db, D.FAR); marconiRoom(fc, lamp); wallClock(fc, 700, 210, 74, 23 + lt / 3600);
  const kx = 1160, ky = dy + 20, ks = 0.56, kn = KNOB(kx, ky, ks, press), M = R.motion({ x, y: fl, k, yaw: 68, heightM: 1.73, seat: [x, fl - 0.46 * m],
    pose: q => R.resolvePose({ base: 'sit', lean: 9 + 1.6 * noise(q * 0.5, 3), chest: 5 + 1.2 * noise(q * 0.9, 5), neck: 6 + 3 * noise(q * 0.45, 8), headTilt: 7 + 2.5 * noise(q * 0.7, 1), handN: 'open', handF: 'grip' }),
    face: [[0, 'annoyed'], [1.5, 'focus'], [4.2, 'focus'], [4.8, 'tired']], lookAt: q => (q % 4 < 2.6 ? [1120, dy] : [930, dy]), reach: { N: [kn[0] - 50, kn[1] - 40], F: [915 + 16 * noise(lt * 1.3, 2), dy - 2 + 4 * noise(lt * 6, 4)] }, hold: { N: pointing, F: pencil } });
  const mc = D.layerCtx(db, D.MID); R.wallShadow(mc, phillips, lt, M, { x: lamp.x + 60, y: lamp.y + 130 }, { spread: 1.28, color: '#2e1a10' });
  const nc = D.layerCtx(db, D.NEAR); chair(nc, x, fl, m); deskTop(nc, 800, dy, lamp); telegraphKey(nc, kx, ky, ks, press); LT.paper(nc, [872, dy + 18, 150, 40], { color: '#eadfbf', seed: 9 });
  for (let i = 0; i < 12; i++) { nc.save(); nc.translate(1690 + 10 * (hash(i) - 0.5), dy + 42 - i * 12); nc.rotate((hash(i * 3) - 0.5) * 0.05); rr(nc, -105, -10, 210, 11, 1, i % 2 ? '#e4d8b4' : '#f0e7cb'); nc.restore(); }
  PE.figure(nc, phillips, lt, M, { name: 'phillips', framing: 'mediumClose', hooks: { light: lamp } }); deskFront(nc, 800, dy); deskLamp(nc, 1400, 322, dy);
  LT.motes(nc, t, lamp, { n: 40 }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.82, reach: 1.45 }); return { planes: [] };
}

// ── set 2: the Californian's cabin (est.): painted boards, a bracket lamp, a porthole, a bunk. Built mirrored, so Evans faces the other way ──
function cabin(mode) { return (db, st, t, X) => {
  const D = X.depth, k = 3.3, x = 720, fl = 1215, m = 300 * k / 1.73, dy = DESK(fl, m), lt = st.lt, f = st.f, lapse = mode === 'lapse';
  const hrs = lapse ? lerp(7, 23.5, U.ease.inOut(clamp(lt / (st.t1 - st.t0 - 0.9), 0, 1))) : 23, tired = lapse ? sm((hrs - 12) / 11) : 0.35, day = lapse ? clamp(1 - sm((hrs - 17.6) / 2), 0, 1) : 0;
  const lamp = LT.lamp(t, { x: 1160, y: 250, r: 1000, flicker: 0.25, warm: day > 0.5 ? '#e8e6d8' : '#ffc88a', amb: 0.4 + 0.18 * day, power: 0.9 + 0.35 * day }), press = lapse ? 0 : FX.keyDown(ICE, lt - 0.2);
  D.fillBackground(db, '#15181a'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-140, -140, 2200, 1240], { n: 20, color: '#7d7f6a', seed: 23 }); rr(fc, -140, 600, 2200, 10, 0, '#4f5146');
  mirrored(fc, () => LT.glow(fc, lamp, 0.95)); wallClock(fc, 380, 270, lapse ? 132 : 96, hrs); porthole(fc, 1590, 300, 118, hrs, t);
  const N = lapse ? [968, dy + 10] : null, kx = 1130, ky = dy + 20, ks = 0.54, kn = KNOB(kx, ky, ks, press);
  const M = R.motion({ x, y: fl, k, yaw: 66, heightM: 1.73, seat: [x, fl - 0.46 * m],
    pose: q => R.resolvePose({ base: 'sit', lean: lerp(4, 14, tired) + 1.2 * noise(q * 0.6, 3), chest: lerp(2, 13, tired) + noise(q, 6), neck: lerp(2, 7, tired), headTilt: lerp(3, 6, tired) + 2.5 * noise(q * 0.8, 9), handN: 'open', handF: 'grip' }),
    face: lapse ? [[0, 'neutral'], [1.6, 'focus'], [2.8, 'tired']] : [[0, 'focus'], [2.4, 'pleased'], [3.2, 'focus']], lookAt: [lapse ? 1400 : 1050, dy], reach: { N: N || [kn[0] - 50, kn[1] - 40], F: [890 + 14 * noise(lt * 1.2, 2), dy + 2 + 4 * noise(lt * (lapse ? 2 : 6), 4)] }, hold: { N: lapse ? { shape: 'flat', draw() {} } : pointing, F: pencil } });
  const mc = D.layerCtx(db, D.MID); mirrored(mc, () => R.wallShadow(mc, evans, lt, M, { x: lamp.x + 60, y: lamp.y + 170 }, { spread: 1.27, color: day > 0.5 ? '#4b4d43' : '#26251f' }));
  const nc = D.layerCtx(db, D.NEAR); mirrored(nc, () => {
    chair(nc, x, fl, m); deskTop(nc, 770, dy, lamp, '#87623f'); telegraphKey(nc, kx, ky, ks, press); LT.paper(nc, [842, dy + 18, 150, 40], { color: '#e6dcc0', seed: 9 });
    PE.figure(nc, evans, lt, M, { name: 'evans', framing: 'mediumClose', hooks: { light: lamp } }); deskFront(nc, 770, dy, '#4d3420');
    rr(nc, 1150, 60, 12, 120, 3, '#8f6c2c'); poly(nc, [[1096, 236], [1216, 236], [1186, 176], [1126, 176]], '#5e6a64'); poly(nc, [[1106, 230], [1130, 230], [1140, 180], [1128, 180]], '#97a69e'); nc.fillStyle = '#fff0cc'; nc.beginPath(); nc.ellipse(1156, 240, 44, 13, 0, 0, TAU); nc.fill();
    LT.motes(nc, t, lamp, { n: 34 }); });
  const vc = D.layerCtx(db, D.FRONT); mirrored(vc, () => LT.dark(vc, lamp, { a: lerp(0.84, 0.45, day), reach: 1.45 })); return { planes: [] };
}; }

// ── set 3: the sea that night: no moon, flat calm, stars down to the horizon ──
function nightSea(fc, hy, t) {
  fc.fillStyle = vgrad(fc, 0, hy, [[0, '#070b1c'], [0.62, '#14234a'], [1, '#3a5688']]); fc.fillRect(-200, -200, 2320, hy + 200);
  for (let i = 0; i < 240; i++) { const y = hash(i * 7.3) * (hy - 6), tw = 0.55 + 0.45 * noise(t * 1.6, i); fc.fillStyle = `rgba(226,234,255,${(0.25 + 0.75 * hash(i * 2.1)) * tw})`; fc.beginPath(); fc.arc(-100 + hash(i * 3.7) * 2120, y, 0.9 + 1.7 * hash(i * 5.9), 0, TAU); fc.fill(); }
  fc.fillStyle = vgrad(fc, hy, 1080, [[0, '#2c4472'], [0.22, '#142444'], [1, '#070d1a']]); fc.fillRect(-200, hy, 2320, 1300 - hy);
  for (let i = 0; i < 90; i++) { const v = hash(i * 4.1), y = hy + 4 + v * v * (1060 - hy), w = 30 + 260 * v * hash(i * 9), x = -100 + hash(i * 6.7) * 2120 + 18 * noise(t * 0.5, i); fc.fillStyle = `rgba(150,180,226,${0.05 + 0.09 * hash(i)})`; fc.fillRect(x, y, w, 1 + 2.5 * v); }
}
// a liner at night from its reference: the same outline and scale, repainted for the dark, with rows of lit ports
function nightShip(c, id, SC, at, rows, t, dim = 0.3) {
  const spec = PR.load(id), dark = Object.assign({}, spec, { parts: spec.parts.map(p => Object.assign({}, p, { color: U.mixHex(shade(p.color, dim), '#1c2c50', 0.3) })) });
  const b = SC.draw(c, dark, { at, clipBelow: at[1] }), s = SC.pxPerM, base = (spec.dims.draught && spec.dims.draught.m) || 6.8;
  rows.forEach(([x0, x1, y, gap, size, glow], r) => { for (let xm = x0; xm < x1; xm += gap) { const h = hash(xm * 3.3 + r * 17); if (h < 0.16) continue; const px = at[0] + xm * s, py = at[1] - (y - base) * s, w = Math.max(1.6, size * s); c.fillStyle = `rgba(255,${200 + 30 * h | 0},${130 + 50 * h | 0},${0.6 + 0.4 * h})`; c.beginPath(); c.arc(px, py, w / 2, 0, TAU); c.fill(); if (glow && r % 2 === 0) { c.fillStyle = `rgba(255,205,140,${0.08 + 0.05 * noise(t * 1.4, xm)})`; c.fillRect(px - w * 0.5, at[1] + 5 + 5 * r, w, 40 + 60 * h); } } });
  return b;
}
const TITANIC_ROWS = [[20, 250, 13.6, 4.2, 0.9, 1], [16, 256, 16.4, 4.2, 0.9, 0], [34, 232, 20.9, 3.1, 1.1, 1], [56, 214, 24.2, 2.7, 1.2, 0], [58, 198, 27.2, 3.4, 1.1, 1]], CAL_ROWS = [[60, 85, 11.2, 5, 1.1, 1], [10, 50, 8.0, 11, 0.8, 0]];

// SH03b — the warning crosses the water: each mark of the real message is one pulse
function shSea(db, st, t, X) {
  const D = X.depth, lt = st.lt, hy = 560, SC = PR.scene({ pxPerM: 2.9, x0: 0, baseY: 600 }); D.fillBackground(db, '#050815'); const fc = D.layerCtx(db, D.FAR); nightSea(fc, hy, t);
  const mc = D.layerCtx(db, D.MID); for (let i = 0; i < 26; i++) { const x = 1120 + hash(i * 3) * 900, y = hy + 4 + (hash(i * 5) < 0.55 ? 34 * hash(i * 7) : 92 + 60 * hash(i * 7)), w = 26 + 90 * hash(i * 11) * (y - hy) / 60; poly(mc, [[x, y], [x + w * 0.2, y - w * 0.16], [x + w * 0.55, y - w * 0.22 * (0.5 + hash(i))], [x + w, y]], U.mixHex('#3c5277', '#8fa6c6', hash(i * 2))); mc.fillStyle = 'rgba(150,180,220,0.12)'; mc.fillRect(x, y, w, w * 0.12); }
  poly(mc, [[1010, 572], [1046, 512], [1078, 534], [1106, 470], [1150, 520], [1196, 572]], '#2c4066'); poly(mc, [[1106, 470], [1150, 520], [1196, 572], [1120, 572]], '#3e5784');
  const a = [60, 640], b = [1420, 636], nc = D.layerCtx(db, D.NEAR); nightShip(nc, 'titanic', SC, a, TITANIC_ROWS, t, 0.42); nightShip(nc, 'californian', SC, b, CAL_ROWS, t, 0.62);
  const from = [b[0] + 65 * 2.9, b[1] - 28 * 2.9], to = [a[0] + 172 * 2.9, a[1] - 40 * 2.9], P = q => [lerp(from[0], to[0], q), lerp(from[1], to[1], q) - 250 * Math.sin(Math.PI * q)], TR = 1.25;
  nc.strokeStyle = 'rgba(255,212,138,0.13)'; nc.lineWidth = 3; nc.setLineDash([4, 12]); nc.beginPath(); for (let i = 0; i <= 40; i++) { const p = P(i / 40); nc[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } nc.stroke(); nc.setLineDash([]); nc.lineCap = 'round';
  for (const mk of ICE.marks) { const q0 = (lt - mk.t) / TR, q1 = (lt - mk.t - mk.d) / TR; if (q0 < 0 || q1 > 1) continue; const u0 = clamp(q1, 0, 1), u1 = clamp(q0, 0, 1); for (const [w, col] of [[22, 'rgba(255,184,102,0.16)'], [8, '#ffd48a']]) { nc.strokeStyle = col; nc.lineWidth = w; nc.beginPath(); for (let i = 0; i <= 6; i++) { const p = P(lerp(u0, u1, i / 6)); nc[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } nc.stroke(); } }
  for (const [p, on] of [[from, FX.keyDown(ICE, lt)], [to, FX.keyDown(ICE, lt - TR)]]) if (on > 0.02) { nc.save(); nc.globalCompositeOperation = 'lighter'; LT.glow(nc, { x: p[0], y: p[1], r: 90, f: 1, power: on, warm: '#ffb866' }); nc.restore(); }
  X.tx.label(nc, 'ti', 'TITANIC', a[0] + 390, 730, 38, '#ffe2b8', sm(lt / 0.4), 'center'); X.tx.label(nc, 'ca', 'CALIFORNIAN', b[0] + 196, 730, 38, '#cfdcf2', sm(lt / 0.4), 'center');
  return { planes: [] };
}

// SH05 / SH06 / SH07 — the hook. One set, three moments: he hangs the headphones, the call comes, the lamp goes down
const HOOK = [1000, 262], HANG = 1.15;
function shHook(part) { return (db, st, t, X) => {
  const D = X.depth, lt = st.lt, hang = part === 'hang', off = part === 'silence' ? 1 : hang ? 0 : 0, on = part === 'silence' ? 1 - 0.8 * sm((lt - 0.7) / 1.5) : 1;
  const lamp = LT.lamp(t, { x: 560, y: 210, r: 1080 * (0.6 + 0.4 * on), flicker: 0.25, warm: '#ffc88a', amb: 0.42, power: on });
  D.fillBackground(db, '#15181a'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-140, -140, 2200, 1340], { n: 11, color: '#7d7f6a', seed: 31 });
  // the bunk, far right, in the dark: a blanket that breathes
  const br = 5 * Math.sin(t * 1.5), show = hang ? 0 : 1; if (show) { rr(fc, 1330, 640, 700, 330, 0, '#3d3a30'); rr(fc, 1330, 790, 700, 26, 0, '#6e5f45'); rr(fc, 1350, 716, 150, 62, 24, '#cfc8b6'); fc.fillStyle = '#6a4a2c'; fc.beginPath(); fc.arc(1462, 706, 47, 0, TAU); fc.fill(); fc.fillStyle = '#d9b697'; fc.beginPath(); fc.ellipse(1476, 717, 36, 38, 0, 0, TAU); fc.fill(); fc.strokeStyle = '#4a3020'; fc.lineWidth = 3; fc.beginPath(); fc.arc(1488, 712, 7, 0.3, 2.8); fc.stroke();
    fc.fillStyle = '#4c5d78'; fc.beginPath(); fc.moveTo(1500, 792); fc.quadraticCurveTo(1520, 690 - br, 1640, 700 - br); fc.quadraticCurveTo(1800, 716 - br * 0.5, 2040, 742); fc.lineTo(2040, 792); fc.closePath(); fc.fill(); fc.strokeStyle = 'rgba(20,26,40,0.5)'; fc.lineWidth = 4; fc.beginPath(); fc.moveTo(1560, 740 - br * 0.6); fc.quadraticCurveTo(1680, 728 - br * 0.6, 1840, 762); fc.stroke(); }
  LT.glow(fc, lamp, 0.95 * on);
  const age = hang ? lt - HANG : 9, sw = hang && lt < HANG ? 0 : (hang ? 0.2 : 0.018) * Math.exp(-(hang ? age : 0) * 1.1) * Math.sin(age * 5.2) + (hang ? 0 : 0.012 * Math.sin(t * 1.1));
  const g = hang ? U.ease.inOut(clamp(lt / HANG, 0, 1)) : 1, p = [HOOK[0] + 6 + (1 - g) * 230, HOOK[1] + 6 + (1 - g) * 430 - 46 * Math.sin(Math.PI * g)], S = 1.75;
  const mc = D.layerCtx(db, D.MID); mc.save(); mc.globalAlpha = 0.45 * on; mc.translate(66, 40); mc.fillStyle = '#17150f'; mc.strokeStyle = '#17150f'; mc.save(); mc.translate(p[0], p[1]); mc.rotate(sw); mc.scale(S, S); mc.lineWidth = 15; mc.beginPath(); mc.moveTo(-76, 88); mc.bezierCurveTo(-74, -28, 74, -28, 76, 88); mc.stroke(); for (const q of [-1, 1]) { mc.beginPath(); mc.ellipse(q * 76, 114, 25, 33, 0, 0, TAU); mc.fill(); } mc.restore(); mc.restore();
  rr(mc, HOOK[0] - 44, HOOK[1] - 78, 88, 118, 10, '#8f6c2c'); rr(mc, HOOK[0] - 44, HOOK[1] - 78, 88, 9, 5, '#e6c878'); for (const y of [-48, 14]) { mc.fillStyle = '#4c3714'; mc.beginPath(); mc.arc(HOOK[0], HOOK[1] + y, 5, 0, TAU); mc.fill(); }
  const nc = mc; phones(nc, p[0], p[1], S, sw, lamp); nc.lineCap = 'round'; for (const [w, k] of [[21, '#4c3714'], [15, '#b8943f'], [4, '#ffeebb']]) { nc.strokeStyle = k; nc.lineWidth = w; nc.beginPath(); nc.moveTo(HOOK[0], HOOK[1] - 24); nc.quadraticCurveTo(HOOK[0] + 2, HOOK[1] + 26, HOOK[0] + 26, HOOK[1] + 8); nc.lineTo(HOOK[0] + 30, HOOK[1] - 6); nc.stroke(); }
  if (hang && lt < HANG + 1.1) { const away = U.ease.inOut(clamp((lt - HANG - 0.12) / 0.9, 0, 1)), w = [lerp(p[0], HOOK[0] + 6, lt > HANG ? 1 : 0) + 96 + away * 330, p[1] + 86 + away * 760];
    R.arm(nc, { from: [w[0] + 460, w[1] + 760], elbow: [w[0] + 250, w[1] + 420], to: w, w: 118, skin: '#efcdb0', sleeve: '#2c3a55', cuff: '#f2efe6', sleeveTo: 0.66, shape: away > 0.05 ? 'open' : 'grip', light: lamp, ang: -8 }); }
  // the distress call: pulses arrive from the left, reach the earpieces and die
  if (part === 'call') { const TR = 1.1; nc.lineCap = 'round'; for (const mk of CQD.marks) { const q = (lt - 0.35 - mk.t) / TR; if (q < 0 || q > 1.15) continue; const xx = lerp(-60, 850, q), a = clamp(1.15 - q, 0, 1) * clamp(q * 6, 0, 1), len = mk.d > 0.1 ? 64 : 12; for (const [w, k] of [[26, `rgba(255,150,96,${0.14 * a})`], [9, `rgba(255,196,140,${0.9 * a})`]]) { nc.strokeStyle = k; nc.lineWidth = w; nc.beginPath(); nc.moveTo(xx - len, 430 + 10 * Math.sin(xx / 90)); nc.lineTo(xx, 430 + 10 * Math.sin(xx / 90)); nc.stroke(); } } }
  LT.motes(nc, t, lamp, { n: Math.round(36 * on) }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.86, reach: 1.45 }); return { planes: [] };
}; }

// SH08 — the ship; the push-in ends on the glowing skylight of the wireless rooms, aft of the first funnel.
// The rooms were inboard: a skylight in the roof, no window or porthole on the ship's side (Encyclopedia Titanica; qsl.net/ik2wsj).
const TI = PR.scene({ pxPerM: 6.4, x0: 0, baseY: 780 }), TX0 = 110, WIN = [TX0 + 170 * 6.4, 780 - 21.9 * 6.4];
function shShip(db, st, t, X) {
  const D = X.depth, s = 6.4; D.fillBackground(db, '#050815'); const fc = D.layerCtx(db, D.FAR); nightSea(fc, 735, t);
  const mc = D.layerCtx(db, D.MID); mc.fillStyle = vgrad(mc, 770, 1080, [[0, '#1a2c50'], [1, '#070d1a']]); mc.fillRect(-200, 772, 2320, 500);
  const nc = D.layerCtx(db, D.NEAR);
  const at = [TX0, 780]; rr(nc, at[0] + 60 * s, 780 - 21.4 * s, 126 * s, 3.2 * s, 3, '#2d3b57'); rr(nc, at[0] + 60 * s, 780 - 21.4 * s, 126 * s, 3, 1, '#5b6e92');                    // deckhouses on the boat deck (est.)
  nightShip(nc, 'titanic', TI, at, TITANIC_ROWS, t, 0.34);
  nc.strokeStyle = 'rgba(150,176,220,0.4)'; nc.lineWidth = 1.5; nc.beginPath(); nc.moveTo(at[0] + 45 * s, 780 - 51 * s); nc.lineTo(at[0] + 230 * s, 780 - 52 * s); for (const xm of [168, 172]) { nc.moveTo(at[0] + xm * s, 780 - 51.4 * s); nc.lineTo(WIN[0] + (xm - 170) * 2, WIN[1] - 14); } nc.stroke();   // the aerial between the masts, and its lead-in
  for (let i = 0; i < 4; i++) { const fx = at[0] + (180 - i * 28) * s, fy = 780 - 44 * s; for (let j = 0; j < 7; j++) { const q = (j / 7 + t * 0.09 + i * 0.13) % 1; nc.fillStyle = `rgba(70,84,112,${0.2 * (1 - q)})`; nc.beginPath(); nc.ellipse(fx - q * 330, fy - 14 - q * 74 + 8 * noise(t * 0.6 + j, i), 14 + 70 * q, 8 + 30 * q, 0, 0, TAU); nc.fill(); } }
  const on = 0.86 + 0.14 * FX.keyDown(WORK, st.lt); nc.fillStyle = '#ffdf9a'; nc.beginPath(); nc.moveTo(WIN[0] - 17, WIN[1] + 4); nc.lineTo(WIN[0] - 11, WIN[1] - 5); nc.lineTo(WIN[0] + 11, WIN[1] - 5); nc.lineTo(WIN[0] + 17, WIN[1] + 4); nc.closePath(); nc.fill(); for (const q of [-1, 0, 1]) { nc.strokeStyle = '#7a5a2a'; nc.lineWidth = 1.2; nc.beginPath(); nc.moveTo(WIN[0] + q * 6, WIN[1] - 5); nc.lineTo(WIN[0] + q * 9, WIN[1] + 4); nc.stroke(); } LT.glow(nc, { x: WIN[0], y: WIN[1], r: 95, f: 1, power: on * 1.5 * sm(st.f * 1.6), warm: '#ffb866' });
  for (let i = 0; i < 34; i++) { const y = 784 + i * 8, w = 40 + 90 * hash(i * 3), xx = at[0] + (20 + 230 * hash(i * 7)) * s; nc.fillStyle = `rgba(255,205,140,${0.1 * (1 - i / 34)})`; nc.fillRect(xx + 6 * noise(t, i), y, w, 2.5); }
  return { planes: [] };
}

// SH09 — put them on
const ON = 1.15;
function shPutOn(db, st, t, X) {
  const D = X.depth, lt = st.lt, k = 4.5, x = 900, top = 175, y = top + 300 * k, hR = 300 * k / 6.3 / 2, hy = top + hR * 1.1, lamp = LT.lamp(t, { x: 1450, y: 230, r: 1150, flicker: 0.15, warm: '#ffc27a', amb: 0.46, power: 1.1 });
  const q = U.ease.inOut(clamp(lt / ON, 0, 1)), down = U.ease.inOut(clamp((lt - ON - 0.25) / 0.9, 0, 1)), hx = lerp(x + 26, x + 14, q), py = lerp(hy + 420, hy + 10, q) - 90 * Math.sin(Math.PI * q);
  D.fillBackground(db, '#20130c'); const fc = D.layerCtx(db, D.FAR); marconiRoom(fc, lamp);
  const M = R.motion({ x, y, k, yaw: 34, heightM: 1.73, pose: z => { const s = sm((z - ON - 0.6) / 0.8); return R.resolvePose({ base: 'stand', lean: 3 * s, neck: lerp(9, 0, sm((z - 0.4) / 0.8)) + 3 * s, headTilt: lerp(9, 1, sm((z - 0.4) / 0.8)) + 4 * s + 1.4 * noise(z * 0.8, 4), handN: 'grip', handF: 'grip' }); },
    face: [[0, 'neutral'], [ON, 'neutral'], [ON + 0.7, 'focus'], [ON + 1.7, 'surprised'], [ON + 2.5, 'alert']], lookAt: z => (z < ON ? [hx, y] : z < ON + 1.7 ? [1500, hy + 60] : [1300, hy - 160]),
    reach: { N: [hx - 128 + 5 * down + 3 * noise(lt * 0.9, 6) * down, py + 12 + 8 * down], F: [lerp(hx + 122, hx + 178, down) + 70 * Math.sin(Math.PI * down), lerp(py + 12, 1000, down)] } });
  const mc = D.layerCtx(db, D.MID); R.wallShadow(mc, phillipsBare, lt, M, { x: lamp.x + 40, y: lamp.y + 60 }, { spread: 1.22, color: '#2e1a10' });
  const nc = D.layerCtx(db, D.NEAR), wear = lt >= ON; PE.figure(nc, wear ? phillips : phillipsBare, lt, M, { name: 'phillips', framing: 'close', hooks: { light: lamp, held: c => { if (!wear) phones(c, hx, py - 98, 1.22, 0, lamp, false); } } });
  LT.motes(nc, t, lamp, { n: 40 }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.8, reach: 1.4 }); return { planes: [] };
}

// ── Part 2: the rest of PROMISE, SH10–SH15 ──

// SH10 — the boat deck outside the suite (est.: proportions from refs/titanic.json; the rooms were inboard —
// a skylight in the roof, no porthole on the ship's side). What moves: the skylight's glow rises, a figure passes far off.
// What drives it: the cue naming the suite (rise), WORK's marks (flicker). What it sounds like: sea+wind, a door thud.
// Camera: stands still.
function shDeck(db, st, t, X) {
  const D = X.depth, lt = st.lt, hy = 430, rise = sm(lt / 1.4) * (0.82 + 0.18 * FX.keyDown(WORK, lt));
  const lamp = LT.lamp(t, { x: 560, y: 330, r: 900, flicker: 0.2, warm: '#ffc88a', amb: 0.3 });
  D.fillBackground(db, '#060a16'); const fc = D.layerCtx(db, D.FAR);
  fc.fillStyle = vgrad(fc, 0, hy, [[0, '#070b1c'], [1, '#16244a']]); fc.fillRect(-200, -200, 2320, hy + 200);
  for (let i = 0; i < 150; i++) { fc.fillStyle = `rgba(226,234,255,${0.3 + 0.6 * hash(i * 2.1)})`; fc.beginPath(); fc.arc(-100 + hash(i * 3.7) * 2120, hash(i * 7.3) * (hy - 40), 0.8 + 1.5 * hash(i * 5.9), 0, TAU); fc.fill(); }
  fc.fillStyle = '#0a1322'; fc.fillRect(-200, hy, 2320, 220);
  const hx = 620, hr = hy - 150;                                                                                        // the officers' house, its roof skylight aft of the funnel
  rr(fc, hx, hr, 1200, 150, 6, '#232f47'); rr(fc, hx, hr, 1200, 10, 4, '#31405e');
  rr(fc, hx + 180, hr - 54, 300, 54, 4, '#1c2740');
  for (let i = 0; i < 4; i++) { const on = rise * (0.75 + 0.25 * hash(i * 7)); fc.fillStyle = `rgba(255,${200 + 30 * i | 0},140,${0.45 + 0.5 * on})`; fc.fillRect(hx + 196 + i * 70, hr - 44, 52, 34); }
  LT.glow(fc, { x: hx + 330, y: hr - 28, r: 300, f: 1, power: rise * 1.2, warm: '#ffb866' });
  fc.strokeStyle = 'rgba(150,176,220,0.4)'; fc.lineWidth = 1.6; fc.beginPath(); fc.moveTo(300, 40); fc.lineTo(300, 200); fc.lineTo(hx + 240, hr - 48); fc.moveTo(300, 200); fc.lineTo(hx + 420, hr - 48); fc.stroke();   // the aerial lead-in, down to the skylight
  const wx = lerp(2050, 1210, clamp(lt / 3.2, 0, 1)), bob = Math.abs(Math.sin(lt * 3.4)) * 5;                            // a lone figure passes far off, behind the rail
  if (lt < 3.4) { fc.fillStyle = '#0c1220'; fc.beginPath(); fc.ellipse(wx, hy + 66 - bob, 17, 42, 0, 0, TAU); fc.fill(); fc.beginPath(); fc.arc(wx, hy + 8 - bob, 12, 0, TAU); fc.fill(); }
  LT.glow(fc, lamp, 0.85);
  const mc = D.layerCtx(db, D.MID);
  poly(mc, [[-160, hr - 40], [330, hr - 80], [330, hy + 90], [-160, hy + 120]], '#141b2c'); poly(mc, [[330, hr - 80], [470, hr - 74], [470, hy + 90], [330, hy + 90]], '#1a2338');   // the funnel base, far left
  for (let i = 0; i < 14; i++) { const rx = lerp(0, 1920, i / 13), rh = lerp(120, 84, i / 13); mc.strokeStyle = 'rgba(190,205,230,0.5)'; mc.lineWidth = 7; mc.beginPath(); mc.moveTo(rx, hy + 156); mc.lineTo(rx, hy + 156 - rh); mc.stroke(); }
  mc.strokeStyle = 'rgba(205,218,240,0.55)'; mc.lineWidth = 6; mc.beginPath(); mc.moveTo(-100, hy + 36); mc.lineTo(2020, hy + 48); mc.stroke();
  rr(mc, 520, hy + 136, 14, 210, 4, '#4c3a1c'); poly(mc, [[492, hy + 134], [562, hy + 134], [548, hy + 98], [506, hy + 98]], '#3a2c14'); mc.fillStyle = '#ffe9bd'; mc.beginPath(); mc.ellipse(527, hy + 134, 26, 12, 0, 0, TAU); mc.fill();
  LT.glow(mc, lamp, 1);
  const nc = D.layerCtx(db, D.NEAR); LT.planks(nc, [-200, hy + 226, 2320, 700], { horizontal: true, n: 5, color: '#5d3a24', seed: 17 });
  LT.glow(nc, lamp, 0.6); LT.motes(nc, t, lamp, { n: 30 });
  LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.8, reach: 1.5 }); return { planes: [] };
}

// SH11 — the three rooms: a plan on aged paper (est. proportions). What moves: the plan draws on, each room
// lights warm as named, its label fades in and out. What drives it: T.cueAt per room. What it sounds like:
// paper scratches, a low hum, no bed change. Camera: stands still.
function shPlan(db, st, t, X) {
  const D = X.depth, lt = st.lt, aS = T.cueAt(/one for the noisy transmitter/), aW = T.cueAt(/one to work in/), aSl = T.cueAt(/one to sleep in/, 1.4);
  const lit = a => sm((t - a) / 0.9), flick = 0.92 + 0.08 * noise(t * 2.1, 3), draw = U.ease.inOut(clamp(lt / 1.3, 0, 1));
  D.fillBackground(db, '#1a100a'); const fc = D.layerCtx(db, D.FAR);
  fc.save(); fc.translate(960, 540); fc.rotate(-0.012); fc.fillStyle = '#e2d4b2'; fc.fillRect(-880, -500, 1760, 1000);
  for (let i = 0; i < 260; i++) { fc.fillStyle = `rgba(120,90,40,${0.05 + 0.08 * hash(i * 3.1)})`; fc.fillRect(-880 + hash(i * 7.7) * 1760, -500 + hash(i * 5.3) * 1000, 2 + 14 * hash(i * 9.1), 1.4); }
  fc.restore(); LT.glow(fc, { x: 960, y: 470, r: 1500, f: 1, power: 1, warm: '#ffdca8' });
  const rooms = [[-660, -170, 560, 340], [-70, -170, 470, 340], [430, -170, 230, 340]], anchors = [aS, aW, aSl];
  const mc = D.layerCtx(db, D.MID); mc.save(); mc.translate(960, 540);
  rooms.forEach((r, i) => {
    mc.strokeStyle = '#4a3620'; mc.lineWidth = 5; mc.setLineDash([26, 14]); mc.lineDashOffset = 40 * (1 - clamp(draw * 2 - i * 0.4, 0, 1));
    mc.strokeRect(r[0], r[1], r[2], r[3]); mc.setLineDash([]);
    const L = lit(anchors[i]) * flick; if (L > 0) { mc.fillStyle = `rgba(255,196,120,${0.42 * L})`; mc.fillRect(r[0], r[1], r[2], r[3]); mc.strokeStyle = `rgba(120,70,20,${0.25 * L})`; mc.lineWidth = 2; for (let q = 1; q < 4; q++) { mc.beginPath(); mc.moveTo(r[0] + r[2] * q / 4, r[1]); mc.lineTo(r[0] + r[2] * q / 4, r[1] + r[3]); mc.stroke(); } }
  });
  mc.restore();
  const nc = D.layerCtx(db, D.NEAR), names = ['THE SILENT ROOM', 'THE MARCONI ROOM', 'THE BED ROOM'], lx = [580, 1125, 1505];
  anchors.forEach((a, i) => { if (a == null) return; const al = U.bump(t, a, a + 2.7, 0.35); if (al > 0) X.tx.outlined(nc, names[i], lx[i], 262, 44, '#fff1d6', 'center', al); });
  LT.dark(D.layerCtx(db, D.FRONT), { x: 960, y: 470, r: 1600, f: 1, power: 1 }, { a: 0.35, reach: 1.6 }); return { planes: [] };
}

// SH12 — the two of them (both mC): Phillips at the key, Bride in the doorway. What moves: Bride nods on
// "assistant"; Phillips turns his head to him and back. What drives it: the nod on T.cueAt(/^Harold Bride/),
// lookAt both ways. What it sounds like: two creaks, a quiet paper. Camera: stands still.
function shTwoMen(db, st, t, X) {
  const D = X.depth, lt = st.lt, t0 = st.t0, k = 3.3, x = 1180, fl = 1215, m = 300 * k / 1.73, dy = DESK(fl, m);
  const lamp = LT.lamp(t, { x: 1420, y: 320, r: 1050, flicker: 0.15, warm: '#ffc27a', amb: 0.46 });
  const press = FX.keyDown(WORK, lt - 0.25), aB = T.cueAt(/^Harold Bride/) - t0, nod = 0.55 * Math.sin(clamp((lt - aB) / 0.7, 0, 1) * Math.PI);
  D.fillBackground(db, '#20130c'); const fc = D.layerCtx(db, D.FAR); marconiRoom(fc, lamp); wallClock(fc, 760, 210, 74, 23 + lt / 3600);
  const kx = 1560, ky = dy + 20, ks = 0.56, kn = KNOB(kx, ky, ks, press);
  const M = R.motion({ x, y: fl, k, yaw: 68, heightM: 1.73, seat: [x, fl - 0.46 * m],
    pose: q => R.resolvePose({ base: 'sit', lean: 8 + 1.4 * noise(q * 0.5, 3), chest: 4 + noise(q * 0.9, 5), neck: 6 + 3 * noise(q * 0.45, 8) + 9 * nod, headTilt: 6 + 2.5 * noise(q * 0.7, 1), handN: 'open', handF: 'grip' }),
    face: [[0, 'focus'], [aB + 0.9, 'pleased'], [aB + 2.2, 'focus']], lookAt: q => (q < aB + 0.4 || q > aB + 2.1 ? [1490, dy] : [430, 620]), reach: { N: [kn[0] - 50, kn[1] - 40], F: [1300 + 14 * noise(lt * 1.2, 2), dy + 2] }, hold: { N: pointing, F: pencil } });
  const xB = 195, flB = 935, kB = 2.0, MB = R.motion({ x: xB, y: flB, k: kB, yaw: 78, heightM: 1.73,
    pose: q => R.resolvePose({ base: 'stand', lean: 2 + noise(q * 0.4, 2), neck: 4 + 5 * nod, headTilt: 3 + 2 * noise(q * 0.6, 6), handN: 'open', handF: 'open' }),
    face: [[0, 'pleased']], lookAt: [1180, 640] });
  const mc = D.layerCtx(db, D.MID);
  poly(mc, [[40, 250], [250, 336], [250, 884], [40, 1016]], '#120c08');                                                 // the doorway, dark
  R.wallShadow(mc, bride, lt, MB, { x: lamp.x + 60, y: lamp.y + 130 }, { spread: 1.3, color: '#2e1a10' });
  PE.figure(mc, bride, lt, MB, { name: 'bride', framing: 'mediumClose', hooks: { light: lamp } });
  poly(mc, [[30, 236], [66, 252], [66, 1032], [30, 1050]], '#5a341e'); poly(mc, [[236, 330], [266, 344], [266, 876], [236, 892]], '#6e4428'); rr(mc, 30, 236, 210, 16, 4, '#7c5030');   // the door frame
  R.wallShadow(mc, phillips, lt, M, { x: lamp.x + 60, y: lamp.y + 130 }, { spread: 1.28, color: '#2e1a10' });
  const nc = D.layerCtx(db, D.NEAR); chair(nc, x, fl, m); deskTop(nc, 1000, dy, lamp); telegraphKey(nc, kx, ky, ks, press); LT.paper(nc, [1280, dy + 18, 150, 40], { color: '#eadfbf', seed: 9 });
  for (let i = 0; i < 10; i++) { nc.save(); nc.translate(1830 + 10 * (hash(i) - 0.5), dy + 42 - i * 12); nc.rotate((hash(i * 3) - 0.5) * 0.05); rr(nc, -105, -10, 210, 11, 1, i % 2 ? '#e4d8b4' : '#f0e7cb'); nc.restore(); }
  PE.figure(nc, phillips, lt, M, { name: 'phillips', framing: 'mediumClose', hooks: { light: lamp } }); deskFront(nc, 1000, dy); deskLamp(nc, 1620, 312, dy);
  LT.motes(nc, t, lamp, { n: 36 }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.82, reach: 1.45 }); return { planes: [] };
}

// SH13 — insert: his hands, the pencil, the forms, the key. What moves: the pencil writes; on "busy" one
// form slides onto the pile. What drives it: the writing rhythm; the slide on T.cueAt(/^you will know what the busy man/, 1.3).
// What it sounds like: writing, a paper landing, the key faint under. Camera: stands still.
const BUSY_OFF = 1.3;
function shForms(db, st, t, X) {
  const D = X.depth, lt = st.lt, t0 = st.t0, lamp = LT.lamp(t, { x: 700, y: -160, r: 1500, flicker: 0.12, warm: '#ffcda0', amb: 0.5 });
  const aB = T.cueAt(/^you will know what the busy man/, BUSY_OFF) - t0, slide = clamp((lt - aB - 0.35) / 1.0, 0, 1), g = U.ease.inOut(slide);
  const wLine = Math.floor(lt / 1.1) % 5, wq = clamp(lt / 1.1, 0, 1) % 1, wy = -60 + 44 * wLine;
  D.fillBackground(db, '#160d08'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-200, -200, 2320, 1500], { horizontal: true, n: 3, color: '#8a5531', seed: 21 }); LT.glow(fc, lamp, 0.7);
  const mc = D.layerCtx(db, D.MID);
  for (let i = 0; i < 7; i++) { mc.save(); mc.translate(300 + 14 * (hash(i) - 0.5), 560 - i * 13 + (i === 6 ? 10 * Math.exp(-Math.max(0, lt - aB - 1.35) * 1.1) * Math.sin(Math.max(0, lt - aB - 1.35) * 5.2) : 0)); mc.rotate((hash(i * 3) - 0.5) * 0.07); rr(mc, -230, -11, 460, 15, 2, i % 2 ? '#e4d8b4' : '#f0e7cb'); mc.restore(); }   // the pile at the left edge
  const nc = D.layerCtx(db, D.NEAR);
  if (g > 0 && g < 1) { const sx = lerp(1050, 350, g), sy = lerp(620, 520, g) - 60 * Math.sin(Math.PI * g); nc.save(); nc.translate(sx, sy); nc.rotate(-0.05 + 0.06 * g); rr(nc, -230, -11, 460, 15, 2, '#f0e7cb'); nc.restore(); }   // the form, mid-slide
  nc.save(); nc.translate(1020, 610); nc.rotate(0.02); rr(nc, -300, -210, 620, 430, 3, '#efe6ca');
  nc.fillStyle = '#b8a87e'; for (let i = 0; i < 3; i++) nc.fillRect(-260, -180 + i * 26, 260 - i * 30, 7);
  nc.strokeStyle = '#a4916a'; nc.lineWidth = 2; for (let i = 0; i < 5; i++) { nc.beginPath(); nc.moveTo(-260, -60 + i * 44); nc.lineTo(280, -60 + i * 44); nc.stroke(); }
  nc.strokeStyle = '#3a2c1c'; nc.lineWidth = 3.4; nc.beginPath(); nc.moveTo(-250, wy); nc.lineTo(-250 + 460 * wq, wy + 2.4 * noise(lt * 9, 4)); nc.stroke();
  nc.fillStyle = 'rgba(120,90,40,0.25)'; for (let i = 0; i < 40; i++) nc.fillRect(-300 + hash(i * 7.7) * 620, -210 + hash(i * 5.3) * 430, 2 + 10 * hash(i * 9.1), 1.2);
  nc.restore();
  const wx = 770 + 460 * wq, wyy = 550 + 44 * wLine;                                                                     // the pen tip, on the form's ruled lines
  const grip = [wx + 26, wyy - 46 + 2 * noise(lt * 7, 9)];
  R.arm(nc, { from: [grip[0] + 720, grip[1] + 620], elbow: [grip[0] + 380, grip[1] + 320], to: grip, w: 96, skin: '#e6bf9c', sleeve: CAST.NAVY, cuff: '#f2efe6', sleeveTo: 0.6, shape: 'grip', light: lamp, ang: 52 });
  nc.save(); nc.translate(grip[0], grip[1]); nc.rotate(0.9); pencil.draw(nc, 46, 1); nc.restore();
  const hold = [620, 700]; R.arm(nc, { from: [hold[0] - 760, hold[1] + 560], elbow: [hold[0] - 380, hold[1] + 300], to: hold, w: 100, skin: '#e6bf9c', sleeve: CAST.NAVY, cuff: '#f2efe6', sleeveTo: 0.6, shape: 'flat', light: lamp, ang: 118 });
  telegraphKey(nc, 1800, 880, 0.92, 0);
  LT.motes(nc, t, lamp, { n: 26 }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.6, reach: 1.5 }); return { planes: [] };
}

// SH14 — the Californian, stopped in the far dark, field ice far off. What moves: her lights flicker once;
// the sea is flat. What drives it: the flicker on T.cueAt(/heard nothing/, 2.0). What it sounds like:
// sea+wind lower, one low rumble. Camera: stands still.
const CAL_SCENE = PR.scene({ pxPerM: 5.2, x0: 0, baseY: 700 });
function shCalifornian(db, st, t, X) {
  const D = X.depth, lt = st.lt, aN = T.cueAt(/heard nothing/, 2.0), dip = 0.55 * U.bump(t, aN, aN + 0.5, 0.16);
  const lamp = LT.lamp(t, { x: 1230, y: 480, r: 1500, flicker: 0.06, warm: '#a8bce0', amb: 0.1, power: 0.5 });   // starlight, not a lamp
  D.fillBackground(db, '#050815'); const fc = D.layerCtx(db, D.FAR); nightSea(fc, 560, t);
  { const hz = fc.createRadialGradient(1230, 580, 40, 1230, 580, 460); hz.addColorStop(0, 'rgba(205,220,240,0.30)'); hz.addColorStop(1, 'rgba(205,220,240,0)'); fc.fillStyle = hz; fc.fillRect(700, 120, 1100, 900); }   // her lights halo in the flat, misty air
  const mc = D.layerCtx(db, D.MID);
  for (let i = 0; i < 9; i++) { const x = 60 + hash(i * 3) * 1700, y = 566 + 26 * hash(i * 7), w = 40 + 130 * hash(i * 11); poly(mc, [[x, y], [x + w * 0.25, y - w * 0.13], [x + w * 0.6, y - w * 0.18 * (0.5 + hash(i))], [x + w, y]], U.mixHex('#3c5277', '#8fa6c6', hash(i * 2))); mc.fillStyle = 'rgba(190,210,240,0.14)'; mc.fillRect(x, y, w, w * 0.12); }
  const nc = D.layerCtx(db, D.NEAR), at = [1230, 700]; nightShip(nc, 'californian', CAL_SCENE, at, CAL_ROWS, t, 0.45);
  nc.fillStyle = '#ffeecc'; rr(nc, at[0] + 18 * 5.2, 700 - 15.5 * 5.2, 14 * 5.2, 2.6 * 5.2, 3, '#ffedc4'); for (let q = 0; q < 5; q++) { nc.fillStyle = 'rgba(255,225,170,0.85)'; nc.fillRect(at[0] + (20 + q * 2.2) * 5.2, 700 - 15 * 5.2, 9, 8); }   // her lit bridge front
  nc.fillStyle = '#fff6dd'; nc.beginPath(); nc.arc(at[0] + 30 * 5.2, 700 - 34 * 5.2, 5, 0, TAU); nc.fill();                                                            // the masthead light
  nc.save(); nc.globalCompositeOperation = 'lighter'; LT.glow(nc, { x: at[0] + 30 * 5.2, y: 700 - 34 * 5.2, r: 200, f: 1, power: 0.7, warm: '#ffe9c0' }); LT.glow(nc, { x: at[0], y: 700 - 12 * 5.2, r: 300, f: 1, power: 0.55 * (1 - 1.4 * dip), warm: '#ffd9a0' }); nc.restore();   // her lights throw a pool on the flat sea
  for (let i = 0; i < 3; i++) { const q = (t * 0.05 + i * 0.3) % 1; nc.fillStyle = `rgba(70,84,112,${0.16 * (1 - q)})`; nc.beginPath(); nc.ellipse(at[0] - 40 * 5.2 - q * 60, 700 - 27 * 5.2 - q * 46, 20 + 46 * q, 7 + 16 * q, 0, 0, TAU); nc.fill(); }   // a little smoke from her funnel
  if (dip > 0.01) { nc.fillStyle = `rgba(7,11,24,${dip})`; nc.fillRect(at[0] - 70 * 5.2, 700 - 20 * 5.2, 145 * 5.2, 20 * 5.2); }
  for (let i = 0; i < 40; i++) { const y = 706 + i * 8, w = 40 + 110 * hash(i * 3), xx = -100 + hash(i * 7) * 2120; nc.fillStyle = `rgba(190,214,255,${0.1 * (1 - i / 40)})`; nc.fillRect(xx + 8 * noise(t * 0.7, i), y, w, 2.5); }
  LT.motes(nc, t, lamp, { n: 22 });
  LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.72, reach: 1.6 }); return { planes: [] };
}

// SH15 — Cottam's cabin on the Carpathia (est.): warmer wood, a porthole, his coat on the hook. What moves:
// almost nothing; at "already half undressed" he leans back, the chair tips, hands behind his head.
// What drives it: the lean on T.cueAt(/already half undressed/). What it sounds like: a warm cabin bed,
// a creak on the tip-back, cloth. Camera: stands still.
const LEAN = 1.3;
function shCottam(db, st, t, X) {
  const D = X.depth, lt = st.lt, k = 3.3, x = 760, fl = 1215, m = 300 * k / 1.73, dy = DESK(fl, m);
  const aL = T.cueAt(/already half undressed/), g = U.ease.inOut(clamp((t - aL) / LEAN, 0, 1)), aLl = Math.max(0.1, aL - st.t0);
  const lamp = LT.lamp(t, { x: 1300, y: 300, r: 1000, flicker: 0.18, warm: '#ffcf96', amb: 0.42 });
  D.fillBackground(db, '#191009'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-140, -140, 2200, 1240], { n: 16, color: '#7c4a2a', seed: 29 }); rr(fc, -140, 590, 2200, 10, 0, '#4c2c18');
  porthole(fc, 1520, 300, 112, 23.4, t);
  rr(fc, 1280, 240, 12, 110, 3, '#8f6c2c'); poly(fc, [[1256, 300], [1316, 300], [1300, 250], [1272, 250]], '#5e4a2e');                                                                   // the hook
  const sw = 0.02 * Math.exp(-9 * 1.1) * Math.sin(9 * 5.2) + 0.015 * Math.sin(t * 1.15); fc.save(); fc.translate(1286, 252); fc.rotate(sw);
  poly(fc, [[-64, 0], [64, 0], [84, 210], [44, 196], [0, 210], [-48, 198], [-86, 214]], '#241c16'); poly(fc, [[-30, 10], [30, 10], [40, 150], [-40, 150]], '#2e251d'); fc.restore();      // his coat, hanging
  LT.glow(fc, lamp, 0.95);
  const kx = 1180, ky = dy + 20, ks = 0.54;
  const M = R.motion({ x, y: fl, k, yaw: 66, heightM: 1.73, seat: [x, fl - 0.46 * m],
    pose: q => R.resolvePose({ base: 'sit', lean: lerp(7, -8, g) + 1.4 * noise(q * 0.5, 3), chest: 4 + noise(q * 0.9, 5), neck: 6 - 5 * g + 2.5 * noise(q * 0.45, 8), headTilt: 5 + 8 * g + 2 * noise(q * 0.7, 1), handN: 'open', handF: 'open' }),
    face: [[0, 'tired'], [aLl, 'pleased']], lookAt: q => (t - aL < 0 ? [1120, dy] : [1050, 330]), reach: g > 0.02 ? { N: [x - 30, fl - 1.38 * m], F: [x + 85, fl - 1.42 * m] } : { N: [1120, dy], F: [1080, dy + 6] }, hold: { N: { shape: 'open', draw() {} }, F: { shape: 'open', draw() {} } } });
  const mc = D.layerCtx(db, D.MID); R.wallShadow(mc, cottam, lt, M, { x: lamp.x + 60, y: lamp.y + 150 }, { spread: 1.3, color: '#2a170e' });
  const nc = D.layerCtx(db, D.NEAR);
  nc.save(); nc.translate(x + 0.2 * m, fl); nc.rotate(-0.07 * g); nc.translate(-(x + 0.2 * m), -fl); chair(nc, x, fl, m); nc.restore();
  deskTop(nc, 940, dy, lamp, '#a06a3e'); telegraphKey(nc, kx, ky, ks, 0); LT.paper(nc, [972, dy + 18, 150, 40], { color: '#efe4c6', seed: 13 });
  PE.figure(nc, cottam, lt, M, { name: 'cottam', framing: 'mediumClose', hooks: { light: lamp } }); deskFront(nc, 940, dy, '#5e3a20');
  LT.motes(nc, t, lamp, { n: 30 }); LT.dark(D.layerCtx(db, D.FRONT), lamp, { a: 0.8, reach: 1.45 }); return { planes: [] };
}

const push = (z0, z1, x, y) => st => { const e = sm(st.f), z = lerp(z0, z1, e); return { z, x: lerp(960, x, (z - 1) / Math.max(0.001, z1 - 1 || 1)), y: lerp(540, y, (z - 1) / Math.max(0.001, z1 - 1 || 1)) }; };
const S = TL.shots(T, [[
  { place: 'KEY', depth: shKey },
  { at: /^That was the reply/, place: 'TITANIC', depth: shPhillips },
  { at: /^It answered a friendly/, place: 'CABIN', depth: cabin('send') },
  { at: /Say, old man/, place: 'SEA', depth: shSea },
  { at: /^By half past eleven/, place: 'CABIN', depth: cabin('lapse') },
  { at: /^He took his headphones/, place: 'HOOK', depth: shHook('hang') },
  { at: /^That night, the Titanic/, place: 'HOOK', depth: shHook('call') },
  { at: /^He never heard/, place: 'HOOK', depth: shHook('silence'), reframe: push(1, 1.22, 1010, 420) },
], [
  { place: 'SHIP', depth: shShip, reframe: push(1, 2.5, WIN[0], WIN[1] + 70), cam: () => ({ zoom: 1, x: 0, y: 0 }) },
  { at: /^Put on his headphones/, place: 'TITANIC', depth: shPutOn, reframe: push(1, 1.14, 900, 440) },
  { at: /^The wireless suite/, place: 'DECK', depth: shDeck },
  { at: /^It had three small rooms/, place: 'PLAN', depth: shPlan },
  { at: /^Two young men shared/, place: 'TITANIC', depth: shTwoMen },
  { at: /^By the end of their day/, place: 'DESK', depth: shForms },
  { at: /^You will know why the ship next door/, place: 'SEA', depth: shCalifornian },
  { at: /^And you will meet a man on a third ship/, place: 'CABIN', depth: shCottam },
]]);

function overlays(c, st, t, X) { const a = T.cueAt(/^late on the fourteenth/); X.tx.label(c, 'date', '14 APRIL 1912', 96, 96, 46, '#ffe2b8', U.bump(t, a, a + 2.7, 0.3));
  const p = T.cueAt(/^Jack Phillips/), br = T.cueAt(/^Harold Bride/);                                                // SH12: the name chips
  X.tx.label(c, 'n1', 'JACK PHILLIPS · 25', 96, 96, 42, '#ffe2b8', U.bump(t, p, p + 2.6, 0.35));
  X.tx.label(c, 'n2', 'HAROLD BRIDE · 22', 96, 158, 42, '#ffd9a8', U.bump(t, br, br + 2.6, 0.35)); }

function sound(AU, T) {
  const sy = AU.synth(T, { seed: 14 }), fx = FX.kit(sy, { room: 'cabin' }), sh = Object.fromEntries(S.flat().map(q => [q.key, q])), [a, b, c, d, e, f, g, h] = [0, 1, 2, 3, 4, 5, 6, 7].map(i => sh['sc0.' + i]), [i, j, k0, k1, k2, k3, k4, k5] = [0, 1, 2, 3, 4, 5, 6, 7].map(n => sh['sc1.' + n]);
  // rooms: each bed runs a little past its picture, so no cut is silent
  fx.loop('engine', 0, c.t0 + 0.5, 0.75).loop('hum', 0, c.t0 + 0.4, 0.6).loop('air', c.t0 - 0.3, d.t0 + 0.4, 1.2).loop('sea', d.t0 - 0.5, e.t0 + 0.5, 0.9).loop('wind', d.t0 - 0.5, e.t0 + 0.6, 0.7).loop('air', e.t0 - 0.4, h.t1, 0.9).loop('rumble', e.t0, h.t0 + 1.4, 0.8);
  // the first word of the film is the key
  fx.morseKey(SHUT_AT, SHUT, 1.25).spark(SHUT_AT, SHUT, 0.8);
  const cut = (M, t0, t1) => ({ unit: M.unit, dur: M.dur, marks: M.marks.filter(m => t0 + m.t + m.d < t1) });
  const w = cut(WORK, b.t0 + 0.25, b.t1); fx.morseKey(b.t0 + 0.25, w, 1.2).spark(b.t0 + 0.25, w, 0.65).writing(b.t0 + 0.6, b.t1 - 0.3, 0.85).creak(b.t0 + 4.3, 1.0).clockRun(b.t0, b.t1, 1, 0.5);
  const w2 = cut(ICE, c.t0 + 0.2, c.t1); fx.morseKey(c.t0 + 0.2, w2, 1.1).writing(c.t0 + 1.6, c.t1 - 0.4, 0.9).clockRun(c.t0 + 0.5, c.t1, 1, 0.65);
  const w3 = cut(ICE, d.t0, d.t1 - 0.2); fx.morseTone(d.t0 + 0.05, w3, 0.8, 700);
  // sixteen hours in five seconds: ticks that race, then slow, then one clear tock at half past eleven
  const D = e.t1 - e.t0 - 0.9; for (let k = 0; k <= 34; k++) { const y = k / 34, x = y < 0.5 ? Math.pow(y / 4, 1 / 3) : 1 - Math.pow((1 - y) / 4, 1 / 3); fx.clock(e.t0 + x * D, 0.95, k % 2 === 1); } fx.whoosh(e.t0 + D * 0.2, 0.7, D * 0.6).hit(e.t0 + D + 0.05, [[587, 0.6, 0.9], [1174, 0.25, 0.5], [1761, 0.12, 0.3]], 0.2, 0.4).breath(e.t1 - 0.9, 1.6);
  fx.cloth(f.t0 + 0.15, 1.4).cloth(f.t0 + 0.7, 1.0).clink(f.t0 + HANG, 2.0).clink(f.t0 + HANG + 0.32, 0.9).clink(f.t0 + HANG + 0.9, 0.6).cloth(f.t0 + HANG + 0.2, 1.0).step(f.t1 - 0.15, 1.0).step(f.t1 + 0.4, 0.7).creak(f.t1 + 0.75, 0.8);
  fx.morseTone(g.t0 + 0.9, cut(CQD, g.t0 + 0.9, h.t0 + 0.1), 0.85, 560);
  // the one silence of the film
  fx.sub(h.t0 + 1.3, 0.8).hush(h.t0 + 1.6, h.t1 - 0.35, 0.34, 0.35);
  fx.loop('sea', i.t0 - 0.5, j.t0 + 0.6, 1).loop('wind', i.t0 - 0.4, j.t0 + 0.5, 0.6).loop('engine', i.t0 - 0.2, j.t0 + 1.1, 0.9);
  fx.phrase(i.t0 + 0.25, 0.62, [[0, ['D2', 'D3'], 0.7], [1, 'A3', 0.55], [2, 'F4', 0.6], [3, 'E4', 0.55], [4.5, ['A2', 'C4'], 0.6], [6, 'A3', 0.45], [7.5, ['D2', 'D3', 'A3'], 0.7]], 0.65);
  // put them on: the ship drops away, the wire arrives
  fx.cloth(j.t0 + 0.2, 0.9).clink(j.t0 + 0.35, 0.4).cloth(j.t0 + ON - 0.05, 1.2, 0.25).tap(j.t0 + ON, 0.5).loop('static', j.t0 + ON, k0.t0 + 0.3, 0.38, 0.35);
  const w4 = cut(WORK, j.t0 + ON + 0.25, k0.t0); fx.morseTone(j.t0 + ON + 0.25, w4, 0.32, 640);
  // SH10–SH15: the deck outside the suite, the plan, the two of them, the desk, the Californian, Cottam
  fx.loop('sea', j.t1 + 0.2, k3.t1 + 0.6, 0.6).loop('sea', k4.t0 - 0.5, k5.t0 + 0.4, 0.6).loop('sea', k5.t0 + 0.1, k5.t1 + 0.5, 0.5);
  fx.loop('wind', i.t0 - 0.4, i.t0 + 6.6, 0.85).loop('wind', i.t0 + 6.2, k0.t1 + 0.4, 0.85).loop('wind', k4.t0 - 0.4, k5.t0 + 0.4, 0.45);   // wind loops stay under 8 s: the wind filter goes unstable at loop-age 8.37 s
  for (let q = 0; q < 4; q++) fx.step(k0.t0 + 0.6 + q * 0.62, 0.5);
  fx.loop('engine', i.t0 - 0.2, k0.t0 + 0.6, 0.9);
  fx.loop('hum', k0.t1 - 0.3, k5.t1 + 0.5, 0.9);
  fx.door(k0.t1 - 1.0, 0.5);
  fx.scratch(k1.t0 + 0.15, 1.1, 1.0).scratch(T.cueAt(/one for the noisy transmitter/) + 0.2, 0.5, 1.3).scratch(T.cueAt(/one to work in/) + 0.2, 0.5, 1.3).scratch(T.cueAt(/one to sleep in/, 1.4) + 0.2, 0.5, 1.3);
  fx.tap(T.cueAt(/one for the noisy transmitter/) + 0.35, 0.6).tap(T.cueAt(/one to work in/) + 0.35, 0.6).tap(T.cueAt(/one to sleep in/, 1.4) + 0.35, 0.6);
  fx.creak(k2.t0 + 0.35, 1.2).creak(k2.t0 + 2.1, 1.0).paper(T.cueAt(/^Harold Bride/) + 2.3, 0.9);
  fx.morseKey(k2.t0 + 0.25, cut(WORK, k2.t0 + 0.25, k2.t1), 0.7);
  const aBusy = T.cueAt(/^you will know what the busy man/, BUSY_OFF), aBed = T.cueAt(/already half undressed/);
  fx.writing(k3.t0 + 0.3, aBusy - 0.1, 1.4).paper(aBusy + 1.3, 1.5).writing(aBusy + 1.6, k3.t1 - 0.3, 1.3);
  fx.morseKey(k3.t0, cut(WORK, k3.t0, k3.t1), 0.6);
  fx.tap(aBusy + 1.3, 0.9);
  fx.loop('rumble', k4.t0, k4.t0 + 2.2, 0.5).hit(k4.t0 + 0.3, [[55, 1, 0.5], [110, 0.4, 0.3]], 0.5, 0.5);
  fx.creak(aBed + 0.25, 1.6).creak(aBed + LEAN + 0.25, 1.0).cloth(aBed + 0.7, 1.3).breath(k5.t0 + 0.8, 1.4).breath(aBed + 1.6, 1.1);
  return fx.finish({ duck: 0.18, fadeOut: 0.9 });
}
const make = createCanvas => EN.episode({ name: NAME, T, S, createCanvas, sound, overlays, sfxGain: 0.58, minWpm: 100 });
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
