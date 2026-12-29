'use strict';
// shorts/style_test — the 'lamp' look in four shots. Copy these patterns: hands holding tools, one light per scene,
// wall shadows, textured surfaces, mediumClose framing. Lines are from the Deir el-Medina and Titanic scripts.
//   node style_test.js check · still deep 1,5 · video deep --draft
const NAME = 'style_test';
const U = require('../../util.js'), TL = require('../../timeline.js'), EN = require('../../engine.js'), R = require('../../rig2.js'), PE = require('../../people.js'), LT = require('../../light.js');
const T = TL.build({ narration: require('./narration.json'), cdur: null, tails: 1.4, lastTail: 1.6, outro: 0.4, wpm: 128 });

const SKIN = '#9c5f3a', LINEN = '#ede3c8';
const crew = o => Object.assign({ style: 'lamp', skin: SKIN, top: SKIN, sleeveColor: SKIN, legs: SKIN, shirt: SKIN, bottom: 'kilt', bottomColor: LINEN, skirtLen: 0.44, belt: '#d9ccab', hairStyle: 'short', hair: '#15110e', facialHair: 'stubble', shoes: '#b98a55' }, o);
const cutter = R.character({ id: 'you', look: crew(), proportions: 'documentary' });
const helper = R.character({ id: 'helper', look: crew({ skin: '#8f5534', top: '#8f5534', sleeveColor: '#8f5534', legs: '#8f5534', hairStyle: 'bald' }), proportions: 'documentary' });
const phillips = R.character({ id: 'phillips', proportions: 'documentary', look: { style: 'lamp', top: '#27345a', bottomColor: '#27345a', buttons: '#c9a64a', jacket: 0.14, collar: 'shirt', shirt: '#f2efe6', tie: '#16161a', shoes: '#141210', accessories: ['headset'], headsetColor: '#3a3f4a', hair: '#3a2a20', hairStyle: 'sidepart', skin: '#e6bf9c' } });

// ── tools, drawn in the hand frame (x across the palm, hr = hand radius) ──
const mallet = { draw(ctx, hr, u, flat) { const col = c => flat || c;
  ctx.fillStyle = col('#6d4526'); ctx.fillRect(-hr * 1.5, -hr * 0.3, hr * 3.6, hr * 0.6); ctx.beginPath(); ctx.roundRect(hr * 1.7, -hr * 0.95, hr * 3.5, hr * 1.9, hr * 0.5); ctx.fillStyle = col('#8d5c33'); ctx.fill(); if (flat) return;
  ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = hr * 0.1; ctx.stroke(); ctx.fillStyle = 'rgba(255,206,140,0.4)'; ctx.fillRect(hr * 2, hr * 0.5, hr * 2.9, hr * 0.24); ctx.fillStyle = 'rgba(30,16,8,0.3)'; ctx.fillRect(hr * 2, -hr * 0.85, hr * 2.9, hr * 0.5); } };
const chiselTool = { shape: 'grip', draw() {} };

// ── the stroke: raise, hang, strike, rest. One place defines the rhythm, so hand, chips, sound and body agree ──
const PERIOD = 1.55, HIT = 0.92;
const swing = t => { const u = ((t % PERIOD) + PERIOD) % PERIOD; return u < 0.55 ? U.ease.inOut(u / 0.55) : u < 0.76 ? 1 : u < HIT ? 1 - U.ease.in((u - 0.76) / (HIT - 0.76)) : 0.07 * Math.max(0, 1 - (u - HIT) / 0.18) * Math.sin(Math.min(1, (u - HIT) / 0.09) * Math.PI / 2); };
const sinceHit = t => { const u = ((t % PERIOD) + PERIOD) % PERIOD; return u >= HIT ? u - HIT : t >= PERIOD ? u + PERIOD - HIT : -1; };

function cutRock(o) { return (db, st, t, X) => {
  const D = X.depth, lt = st.lt + o.off, k = o.k, s = v => v * k, x = o.x, y = o.y, face = x + s(118), tip = [face, y - s(188)];
  const lamp = LT.lamp(t, { x: face - s(6) + o.lampDx, y: y - s(136) + o.lampDy, r: o.r, seed: 4, amb: 0.4 }), jolt = Math.exp(-Math.max(0, sinceHit(lt)) * 16) * (sinceHit(lt) >= 0 ? 1 : 0);
  D.fillBackground(db, '#2a1f16');
  const fc = D.layerCtx(db, D.FAR);
  LT.rock(fc, [-120, -120, 2160, 1320], { seed: 7, color: '#94795a' });
  // red setting-out lines and an outline waiting to be cut (illustration)
  fc.strokeStyle = 'rgba(150,52,34,0.5)'; fc.lineWidth = 3; for (let i = 0; i < 7; i++) { fc.beginPath(); fc.moveTo(o.gx + i * 74, 70); fc.lineTo(o.gx + i * 74, 640); fc.stroke(); fc.beginPath(); fc.moveTo(o.gx, 90 + i * 88); fc.lineTo(o.gx + 444, 90 + i * 88); fc.stroke(); }
  fc.strokeStyle = 'rgba(158,46,28,0.9)'; fc.lineWidth = 6; fc.lineCap = 'round'; fc.beginPath(); fc.arc(o.gx + 222, 172, 58, 0, U.TAU); fc.stroke(); fc.beginPath(); for (const sg of [-1, 1]) { fc.moveTo(o.gx + 222 + sg * 62, 180); fc.quadraticCurveTo(o.gx + 222 + sg * 170, 150, o.gx + 222 + sg * 214, 232); fc.quadraticCurveTo(o.gx + 222 + sg * 150, 212, o.gx + 222 + sg * 60, 206); } fc.stroke();
  LT.glow(fc, lamp, 0.95);
  const arc = swing(lt), M = R.motion({ x: x + s(1.5) * jolt, y, k, yaw: 74, heightM: 1.66, hold: { N: mallet, F: chiselTool },
    pose: q => { const w = swing(q + 0.05); return R.resolvePose({ base: 'stand', lean: 7 - 6 * w, chest: 5 - 9 * w, neck: 3 + 3 * w, headTilt: 5, footN: 0.2, footF: -0.2, drop: 0.02 }); },
    face: [[0, 'focus']], lookAt: tip,
    reach: q => { const w = swing(q), a = U.lerp(0, 1, w); return { N: [x + s(60 - 52 * a + 6 * Math.sin(a * Math.PI)), y - s(150 + 50 * a)], F: [face - s(30), tip[1] + s(1)] }; } });
  const mc = D.layerCtx(db, D.MID);
  LT.floor(mc, y - s(16), 1300, { color: '#5b4734', boards: false, seed: 9 });
  R.wallShadow(mc, cutter, lt, M, { x: lamp.x + s(30), y: lamp.y + s(20) }, { spread: 1.5, color: '#35271b' });
  if (o.helper) { const HM = R.motion({ x: o.helper[0], y: o.helper[1], k: o.helper[2], yaw: 62, heightM: 1.66, pose: R.cycle([[0, 'crouch'], [1.1, 'crouch', { lean: 38, shN: 58 }], [2.2, 'crouch']], 2.2), face: 'neutral' });
    PE.figure(mc, helper, lt, HM, { name: 'helper', persp: true, hooks: { light: lamp } }); }
  const nc = D.layerCtx(db, D.NEAR);
  // the rock being cut: a section wall on the right with a stepped, freshly cut face
  nc.save(); nc.beginPath(); nc.moveTo(face + 260, -200); nc.lineTo(face + 150, -200); let yy = -200; for (let i = 0; i < 12; i++) { yy += 62; nc.lineTo(face + (yy < tip[1] - 90 ? 96 - 30 * U.hash(i) : 4 + 16 * U.hash(i * 3)), yy); if (yy > tip[1] + 30) break; } nc.lineTo(face, tip[1] - 8); nc.lineTo(face + 5, tip[1] + 60); nc.lineTo(face - 16, tip[1] + 200); nc.lineTo(face + 10, 1300); nc.lineTo(2300, 1300); nc.lineTo(2300, -200); nc.closePath(); nc.clip();
  LT.rock(nc, [face - 60, -200, 2300 - face, 1500], { seed: 12, color: '#b49a74', marks: 420 }); LT.glow(nc, lamp, 0.4); nc.restore();
  const A = PE.figure(nc, cutter, lt, M, { name: 'cutter', framing: o.framing, hooks: { light: lamp,
    held: ctx => { const p = [face - s(30), tip[1] + s(1)], q = [face + 2 + 3 * jolt, tip[1]]; ctx.lineCap = 'round'; ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = s(7.4); ctx.beginPath(); ctx.moveTo(p[0] - s(17), p[1]); ctx.lineTo(q[0] - s(3), q[1]); ctx.stroke(); ctx.strokeStyle = '#b8763e'; ctx.lineWidth = s(5); ctx.stroke(); ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = s(1.1); ctx.beginPath(); ctx.moveTo(p[0] - s(16), p[1] + s(1.4)); ctx.lineTo(q[0] - s(3), q[1] + s(1.4)); ctx.stroke(); } } });
  LT.chips(nc, tip[0], tip[1], sinceHit(lt), { dir: -1, seed: Math.floor(lt / PERIOD) + 3, n: 14 });
  // saucer lamp on a ledge of uncut rock
  const lx = lamp.x, ly = lamp.y + s(6); nc.fillStyle = '#6b5338'; nc.fillRect(lx - s(20), ly + s(8), face - lx + s(24), s(9)); nc.fillStyle = '#c07a4e'; nc.beginPath(); nc.moveTo(lx - s(15), ly); nc.quadraticCurveTo(lx, ly + s(14), lx + s(15), ly); nc.closePath(); nc.fill(); nc.strokeStyle = '#3a2214'; nc.lineWidth = 2; nc.stroke();
  LT.flame(nc, { x: lx + s(6), y: ly - 2, f: lamp.f }, k * 0.75);
  LT.motes(nc, t, lamp, { n: 70 });
  const vc = D.layerCtx(db, D.FRONT); LT.dark(vc, lamp, { a: 0.9, reach: o.reach || 1.3 });
  return { planes: [] };
}; }

// ── the strike papyrus: a scribe's hand, writing right to left as hieratic does. The signs are an illustration, not the text ──
function hieratic(ctx, x1, y, w, seed, upto) { const R0 = U.mulberry32(seed); let x = x1; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; while (x > x1 - w) { const z = 14 + 20 * R0(), kind = Math.floor(R0() * 5), p = [R0(), R0(), R0(), R0()]; if (x - z < upto) break; ctx.lineWidth = 4 + 3.5 * p[0]; ctx.beginPath();
  if (kind === 0) { ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x - z * 0.9, y - 14 + 10 * p[1], x - z * 0.4, y + 16); } else if (kind === 1) { ctx.moveTo(x, y - 6); ctx.lineTo(x - z, y - 10 + 6 * p[1]); ctx.moveTo(x - 4, y + 9); ctx.lineTo(x - z, y + 6); } else if (kind === 2) { ctx.moveTo(x - z * 0.5, y - 22); ctx.lineTo(x - z * 0.6, y + 20); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x - z * 0.5, y + 4, x - z, y - 12); } else if (kind === 3) { ctx.arc(x - z / 2, y - 4, z * 0.34, 0.5, 5.2); } else { ctx.moveTo(x, y + 12); ctx.quadraticCurveTo(x - z * 0.3, y - 26, x - z, y + 10); ctx.moveTo(x - z * 0.7, y - 16); ctx.lineTo(x - z, y - 20); } ctx.stroke(); x -= z + 10 + 8 * p[3]; } return x; }
function papyrus(db, st, t, X) {
  const D = X.depth, lamp = LT.lamp(t, { x: 430, y: 250, r: 1080, seed: 2, amb: 0.42 });
  D.fillBackground(db, '#20150d'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-100, -100, 2120, 1300], { horizontal: true, n: 7, color: '#4c3220', seed: 3 }); LT.glow(fc, lamp, 0.7);
  const mc = D.layerCtx(db, D.MID); mc.save(); mc.translate(930, 520); mc.rotate(-0.045);
  mc.fillStyle = 'rgba(0,0,0,0.45)'; mc.fillRect(-690, -345, 1420, 800); LT.paper(mc, [-710, -370, 1420, 800], { papyrus: true, color: '#cfb27c', seed: 6 });
  mc.strokeStyle = '#2b1a10'; for (let i = 0; i < 4; i++) { if (i === 0) mc.strokeStyle = '#8e2f1c'; hieratic(mc, 640, -285 + i * 92, 1230, 40 + i, -9999); mc.strokeStyle = '#2b1a10'; }
  const penX = 640 - 60 - 620 * U.clamp(st.lt / 5.2, 0, 1), y = 100; hieratic(mc, 640, y, 1230, 77, penX); mc.restore(); LT.glow(mc, lamp, 0.55);
  let nc = mc; const c = Math.cos(-0.045), s = Math.sin(-0.045), wob = [6 * U.noise(st.lt * 5, 3), 8 * U.noise(st.lt * 6.5, 9)], tip = [930 + penX * c - y * s + wob[0], 520 + penX * s + y * c + wob[1]], HR = 128 * 0.62, an = -(Math.atan2(-380, -330) - 12 * Math.PI / 180), rv = (v, q) => [v[0] * Math.cos(q) - v[1] * Math.sin(q), v[0] * Math.sin(q) + v[1] * Math.cos(q)], pv = rv(rv([0, HR * 2.5], 0.32), an), wrist = [tip[0] - pv[0], tip[1] - pv[1]];   // the pen point sits exactly on the ink
  nc.save(); nc.globalAlpha = 0.4; nc.fillStyle = '#1a0e06'; nc.beginPath(); nc.ellipse(wrist[0] + 60, wrist[1] + 66, 210, 60, 0.5, 0, U.TAU); nc.fill(); nc.restore();
  R.arm(nc, { from: [wrist[0] + 620, wrist[1] + 560], elbow: [wrist[0] + 380, wrist[1] + 330], to: wrist, w: 128, skin: SKIN, shape: 'grip', light: lamp, ang: -12,
    hold: { draw(ctx, hr) { ctx.save(); const m = ctx.getTransform(); ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); ctx.rotate(0.32); ctx.fillStyle = '#c79a55'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-9, -hr * 3.1); ctx.lineTo(9, -hr * 3.1); ctx.lineTo(8, hr * 2.05); ctx.lineTo(0, hr * 2.5); ctx.lineTo(-8, hr * 2.05); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1c100a'; ctx.beginPath(); ctx.moveTo(8, hr * 2.0); ctx.lineTo(0, hr * 2.5); ctx.lineTo(-8, hr * 2.0); ctx.fill(); ctx.restore(); } } });
  nc = D.layerCtx(db, D.NEAR); nc.fillStyle = '#9a5c3a'; nc.beginPath(); nc.ellipse(lamp.x - 60, lamp.y - 20, 92, 58, 0, 0, U.TAU); nc.fill(); nc.fillStyle = '#5a3018'; nc.beginPath(); nc.ellipse(lamp.x - 60, lamp.y - 26, 70, 40, 0, 0, U.TAU); nc.fill(); LT.flame(nc, { x: lamp.x, y: lamp.y - 16, f: lamp.f }, 2);
  const vc = D.layerCtx(db, D.FRONT); LT.dark(vc, lamp, { a: 0.85, reach: 1.45 }); return { planes: [] };
}

// ── the wireless room: headphones, key, a pile of forms. Taps are irregular, like sending ──
const taps = [0.3, 0.52, 0.66, 1.0, 1.18, 1.32, 1.72, 1.86, 2.2, 2.42, 2.56, 3.0, 3.14, 3.3, 3.72, 3.9, 4.3, 4.46, 4.6, 5.0, 5.2, 5.34, 5.8, 6.0], pressAt = lt => { let p = 0; for (const a of taps) p = Math.max(p, U.bump(lt, a, a + 0.13, 0.04)); return p; };
function wireless(db, st, t, X) {
  const D = X.depth, k = 3.35, x = 760, fl = 1215, m = 300 * k / 1.73, deskY = fl - 0.76 * m, lt = st.lt, press = pressAt(lt), lamp = LT.lamp(t, { x: 1340, y: 330, r: 1050, flicker: 0.15, warm: '#ffc27a', amb: 0.46, power: 1.05 });
  D.fillBackground(db, '#20130c'); const fc = D.layerCtx(db, D.FAR); LT.planks(fc, [-120, -120, 2160, 1200], { n: 15, color: '#74452c', seed: 11 });
  fc.fillStyle = '#4a2a1a'; fc.fillRect(-120, 560, 2160, 14); fc.fillStyle = 'rgba(255,214,160,0.25)'; fc.fillRect(-120, 558, 2160, 3);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const bx = 120 + c * 98, by = 120 + r * 92; fc.fillStyle = '#2c180e'; fc.fillRect(bx, by, 88, 82); if (U.hash(r * 7 + c * 3) > 0.35) { fc.fillStyle = '#d9c9a0'; for (let q = 0; q < 3; q++) fc.fillRect(bx + 8 + q * 3, by + 26 + q * 16, 70 - q * 5, 12); } fc.fillStyle = '#8a5836'; fc.fillRect(bx, by + 80, 88, 5); }
  LT.glow(fc, lamp, 1);
  const M = R.motion({ x, y: fl, k, yaw: 68, heightM: 1.73, seat: [x, fl - 0.46 * m], pose: { base: 'sit', lean: 9, chest: 5, neck: 6, headTilt: 7, handN: 'open', handF: 'grip' }, face: [[0, 'focus'], [3, 'focus'], [3.5, 'tired'], [5, 'focus']], lookAt: [1120, deskY], reach: { N: [1016, deskY - 8 + 8 * press], F: [925 + 14 * U.noise(lt * 1.3, 2), deskY - 2 + 4 * U.noise(lt * 6, 4)] }, hold: { N: { shape: 'point', draw() {} }, F: { draw(ctx, hr) { ctx.rotate(0.5); ctx.fillStyle = '#d3a03c'; ctx.fillRect(-hr * 0.13, -hr * 2.4, hr * 0.26, hr * 4); ctx.fillStyle = '#2a1c12'; ctx.fillRect(-hr * 0.1, hr * 1.6, hr * 0.2, hr * 0.35); } } } });
  const mc = D.layerCtx(db, D.MID); R.wallShadow(mc, phillips, lt, M, { x: lamp.x + 60, y: lamp.y + 130 }, { spread: 1.28, color: '#2e1a10' });
  const nc = D.layerCtx(db, D.NEAR);
  nc.fillStyle = '#6e4428'; nc.fillRect(x - 0.36 * m, fl - 0.98 * m, 24, 0.7 * m); nc.fillStyle = '#54321d'; nc.fillRect(x - 0.36 * m, fl - 0.47 * m, 0.62 * m, 20);
  // the desk's seen top lies under the hands; its front is drawn after him and hides his legs
  const top = [[880, deskY], [1960, deskY], [2060, deskY + 74], [800, deskY + 74]]; const desk = () => { nc.beginPath(); top.forEach((p, i) => (i ? nc.lineTo(p[0], p[1]) : nc.moveTo(p[0], p[1]))); nc.closePath(); };
  desk(); nc.save(); nc.clip(); LT.planks(nc, [780, deskY - 4, 1300, 90], { horizontal: true, n: 3, color: '#9a6238', seed: 5 }); LT.glow(nc, lamp, 0.5); nc.restore();
  // key: base, pillar, brass lever that dips with each press
  const kx = 1070, ky = deskY + 42; nc.fillStyle = '#4a2716'; nc.fillRect(kx - 40, ky - 16, 250, 20); nc.fillStyle = '#a9853a'; nc.fillRect(kx + 104, ky - 44, 20, 30); nc.fillRect(kx + 176, ky - 34, 14, 20); nc.save(); nc.translate(kx + 114, ky - 42); nc.rotate(0.05 - 0.07 * press); nc.fillStyle = '#c9a64a'; nc.fillRect(-122, -6, 206, 11); nc.fillStyle = '#ffe6a6'; nc.fillRect(-122, -6, 206, 3); nc.fillStyle = '#1d1a1c'; nc.beginPath(); nc.ellipse(-108, -14, 24, 11, 0, 0, U.TAU); nc.fill(); nc.restore();
  LT.paper(nc, [885, deskY + 18, 150, 40], { color: '#eadfbf', seed: 9 }); for (let i = 0; i < 9; i++) { nc.fillStyle = i % 2 ? '#e4d8b4' : '#f0e7cb'; nc.save(); nc.translate(1690 + 8 * (U.hash(i) - 0.5), deskY + 42 - i * 13); nc.rotate((U.hash(i * 3) - 0.5) * 0.05); nc.fillRect(-105, -11, 210, 12); nc.restore(); }
  PE.figure(nc, phillips, lt, M, { name: 'phillips', framing: 'mediumClose', hooks: { light: lamp } });
  // the front of the desk hides his legs
  nc.fillStyle = '#5a351e'; nc.fillRect(798, deskY + 74, 1300, 34); nc.fillStyle = 'rgba(255,214,160,0.35)'; nc.fillRect(798, deskY + 74, 1300, 3); LT.planks(nc, [830, deskY + 108, 1200, 400], { n: 9, color: '#54311c', seed: 8 });
  // lamp: brass stem and a green glass shade
  nc.fillStyle = '#8a6a30'; nc.fillRect(1332, 330, 14, deskY - 316); nc.beginPath(); nc.ellipse(1339, deskY + 20, 74, 18, 0, 0, U.TAU); nc.fill(); nc.fillStyle = '#2f6b4a'; nc.beginPath(); nc.moveTo(1228, 338); nc.quadraticCurveTo(1339, 196, 1450, 338); nc.closePath(); nc.fill(); nc.fillStyle = 'rgba(190,255,214,0.25)'; nc.beginPath(); nc.moveTo(1262, 322); nc.quadraticCurveTo(1300, 240, 1346, 238); nc.quadraticCurveTo(1300, 262, 1284, 322); nc.fill(); nc.fillStyle = '#ffe9bd'; nc.fillRect(1236, 336, 206, 8);
  nc.save(); nc.globalCompositeOperation = 'lighter'; const g = nc.createLinearGradient(0, 340, 0, deskY); g.addColorStop(0, 'rgba(255,206,130,0.3)'); g.addColorStop(1, 'rgba(255,206,130,0.02)'); nc.fillStyle = g; nc.beginPath(); nc.moveTo(1236, 342); nc.lineTo(1442, 342); nc.lineTo(1660, deskY + 40); nc.lineTo(1010, deskY + 40); nc.closePath(); nc.fill(); nc.restore();
  LT.motes(nc, t, lamp, { n: 40 });
  const vc = D.layerCtx(db, D.FRONT); LT.dark(vc, lamp, { a: 0.82, reach: 1.45 }); return { planes: [] };
}

const wide = cutRock({ x: 1010, y: 905, k: 1.95, off: 0, r: 820, lampDx: -8, lampDy: 0, gx: 150, helper: [430, 880, 1.55], framing: 'mediumClose', reach: 1.35 });
const close = cutRock({ x: 960, y: 1130, k: 2.6, off: 0.6, r: 1050, lampDx: -10, lampDy: 0, gx: 60, framing: 'mediumClose', reach: 1.4 });
const S = TL.shots(T, [[{ place: 'P', depth: papyrus }, { at: /^Inside the tomb/, place: 'T', depth: wide }, { at: /^You cut rock/, place: 'R', depth: close }], [{ place: 'W', depth: wireless, hold: 'he sends, tires, and goes on sending' }]]);
function sound(AU, T) { const sy = AU.synth(T, { seed: 7 }); sy.bed({ hum: t => (T.sceneAt(t) ? 0.5 : 0), rumble: () => 0.35, air: () => 0.5 });
  for (const sh of S.flat().filter(q => q.place === 'T' || q.place === 'R')) { const off = sh.place === 'R' ? 0.6 : 0; for (let u = HIT; u < 20; u += PERIOD) { const tt = sh.t0 + u - off; if (tt > sh.t0 && tt < sh.t1) { sy.burst(tt, 0.16, v => 0.3 * (Math.sin(6.283 * 2150 * v) * 0.5 + Math.sin(6.283 * 3370 * v) * 0.35) * Math.exp(-v * 42)); sy.burst(tt, 0.09, v => 0.35 * Math.sin(6.283 * 170 * v) * Math.exp(-v * 55)); sy.pour(tt + 0.06, 0.4, 0.035); } } }
  const w = S.flat().find(q => q.place === 'W'); for (const a of taps) if (w.t0 + a < w.t1) { sy.click(w.t0 + a, 0.16); sy.click(w.t0 + a + 0.12, 0.08); sy.burst(w.t0 + a, 0.11, v => 0.05 * Math.sin(6.283 * 620 * v)); }
  const p = S.flat()[0]; sy.repeat(tt => sy.swish(tt, 0.22, 0.09), p.t0 + 0.2, p.t1 - 0.3, 0.31); return sy.finish({ duck: 0 }); }
const make = createCanvas => EN.episode({ name: NAME, T, S, createCanvas, sound, minWpm: 60 });
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
