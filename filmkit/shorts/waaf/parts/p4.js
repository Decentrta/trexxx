// @@SCENERY@@
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
const POSE = name => poseAt([[0, name, {}]], 0);
const MORSE_EV = [];
function keyTap(t) { return 0; }
const KEYB = { x0: 0, x1: 100, knob: [0, 0] };
const CLK_COL = ['#b8433a', '#d9a821', '#3a5da8'];                                       // the sector clock's red, yellow, blue
const CLK_PALE = ['rgba(214,106,96,', 'rgba(228,196,110,', 'rgba(118,150,208,'];
const PAL_WAAF = PALS.waaf, PAL_RAF = PALS.raf, PAL_CIV = PALS.civ;                      // 1940 dress: WAAF air-force blue, RAF blue, civilian grey
function waafRoom(ctx, wall, wain, floor) {                                              // an ops-room wall: paint above, dado below, wooden floor
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, 560);
  ctx.fillStyle = wain; ctx.fillRect(0, 560, W, 130);
  ctx.strokeStyle = 'rgba(10,14,24,0.45)'; ctx.lineWidth = 4;
  for (let x = 60; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 576); ctx.lineTo(x, 676); ctx.stroke(); }
  ctx.fillStyle = floor; ctx.fillRect(0, 690, W, H - 690);
  ctx.strokeStyle = 'rgba(10,14,24,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) { const y = 700 + i * i * 3.2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
function waafGlow(ctx, x, y, r, rgb, a) { glow(ctx, x, y, r, rgb, a); }
function sectorClockDial(ctx, cx, cy, r, t, opt) {                                       // the signature device: 12 five-minute triangles, red/yellow/blue
  const o = opt || {};
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = o.rim || '#1a1e2a'; ctx.beginPath(); ctx.arc(0, 0, r + 16, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#efe8d8'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a0 = -Math.PI / 2 + i * (Math.PI / 6), a1 = a0 + Math.PI / 6;
    ctx.fillStyle = CLK_COL[i % 3];
    ctx.globalAlpha = o.hot === i ? 1 : 0.85;
    ctx.beginPath(); ctx.moveTo(Math.cos(a0) * r * 0.98, Math.sin(a0) * r * 0.98); ctx.lineTo(Math.cos(a1) * r * 0.98, Math.sin(a1) * r * 0.98); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const mm = (t * 0.9) % 60, hr = (t * 0.075 + 2) % 12;
  ctx.strokeStyle = '#20242e'; ctx.lineCap = 'round';
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-Math.PI / 2 + hr * Math.PI / 6) * r * 0.5, Math.sin(-Math.PI / 2 + hr * Math.PI / 6) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 5; const ma = -Math.PI / 2 + mm / 60 * 6.283;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ma) * r * 0.82, Math.sin(ma) * r * 0.82); ctx.stroke();
  ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.283); ctx.fill();
  ctx.restore();
}
const clockTri = t => Math.floor(((t * 0.9 / 60) * 12) % 12) % 3;                        // the colour under the minute hand right now
function mapCounter(ctx, x, y, col, s) {                                                 // a plotting counter on the map
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,14,24,0.5)'; ctx.fillRect(-s / 2 + 3, -s / 2 + 4, s, s * 0.8);
  ctx.fillStyle = col; ctx.fillRect(-s / 2, -s / 2, s, s * 0.8);
  ctx.strokeStyle = 'rgba(240,240,230,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(-s / 2, -s / 2, s, s * 0.8);
  ctx.restore();
}
function coastPath(ctx, ox, oy, sc) {                                                    // southern England and the Channel, simplified
  ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(-620, 150); ctx.lineTo(-500, 60); ctx.lineTo(-380, 90); ctx.lineTo(-300, 20); ctx.lineTo(-160, -30);
  ctx.lineTo(-40, -60); ctx.lineTo(80, -90); ctx.lineTo(200, -110); ctx.lineTo(260, -70); ctx.lineTo(300, -30);
  ctx.lineTo(340, 10); ctx.lineTo(320, 60); ctx.lineTo(280, 90); ctx.lineTo(220, 110); ctx.lineTo(140, 130);
  ctx.lineTo(40, 150); ctx.lineTo(-80, 165); ctx.lineTo(-220, 175); ctx.lineTo(-400, 170); ctx.closePath();
  ctx.restore();
}
function drawBigMap(ctx, ox, oy, sc, t, opt) {                                           // the huge map: land, sea, grid, tracks
  const o = opt || {};
  ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
  ctx.fillStyle = '#31435c'; ctx.fillRect(-960, -540, 1920, 1080);
  ctx.fillStyle = '#b9c2a8'; coastPath(ctx, 0, 0, 1); ctx.fill();
  ctx.strokeStyle = 'rgba(40,50,40,0.6)'; ctx.lineWidth = 3; coastPath(ctx, 0, 0, 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 1.5;
  for (let x = -900; x <= 900; x += 120) { ctx.beginPath(); ctx.moveTo(x, -520); ctx.lineTo(x, 520); ctx.stroke(); }
  for (let y = -480; y <= 520; y += 120) { ctx.beginPath(); ctx.moveTo(-940, y); ctx.lineTo(940, y); ctx.stroke(); }
  const tracks = o.tracks || [[240, 40, [-200, -40], [-430, -80]], [260, 90, [-160, 20], [-380, 40]], [300, -20, [-260, -120], [-480, -140]]];
  tracks.forEach((tr, i) => {
    const p = clamp(t * 0.14 - i * 0.12, 0, 1);
    if (p <= 0.01) return;
    ctx.strokeStyle = CLK_PALE[i % 3] + '0.9)'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(tr[0], tr[1]);
    const mid1 = tr[2], end = tr[3];
    ctx.quadraticCurveTo(mid1[0], mid1[1], tr[0] + (end[0] - tr[0]) * p, tr[1] + (end[1] - tr[1]) * p);
    ctx.stroke(); ctx.setLineDash([]);
    mapCounter(ctx, tr[0] + (end[0] - tr[0]) * p, tr[1] + (end[1] - tr[1]) * p, CLK_COL[i % 3], 26);
  });
  ctx.restore();
}
function drawRadarMast(ctx, x, baseY, h, t) {                                            // a Chain Home tower: steel lattice, blinking beacon
  ctx.strokeStyle = '#5a6478'; ctx.lineCap = 'round';
  for (const dx of [-46, 46]) { ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x + dx, baseY); ctx.lineTo(x + dx * 0.25, baseY - h); ctx.stroke(); }
  ctx.lineWidth = 5;
  for (let i = 1; i <= 6; i++) {
    const y = baseY - h * i / 6, w = 46 * (1 - 0.75 * i / 6), wu = 46 * (1 - 0.75 * (i - 1) / 6);
    ctx.beginPath(); ctx.moveTo(x - wu, y + h / 6); ctx.lineTo(x - w, y); ctx.lineTo(x + w, y); ctx.lineTo(x + wu, y + h / 6); ctx.stroke();
  }
  const blink = 0.5 + 0.5 * Math.sin(t * 2.6);
  ctx.fillStyle = `rgba(255,120,70,${(0.4 + 0.6 * blink).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, baseY - h - 10, 9, 0, 6.283); ctx.fill();
  waafGlow(ctx, x, baseY - h - 10, 90, '255,120,70', 0.25 * blink);
}
function drawToteBoard(ctx, x, y, w, h, t, litN, red) {                                  // the squadron state board: rows of lamps
  ctx.fillStyle = '#101319'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
    const i = r * 6 + c, lx = x + 42 + c * (w - 84) / 5, ly = y + 44 + r * (h - 88) / 2;
    const on = i < litN, isR = red && on;
    ctx.fillStyle = on ? (isR ? '#c0392b' : '#e8b23a') : '#232833';
    ctx.beginPath(); ctx.arc(lx, ly, 13, 0, 6.283); ctx.fill();
    if (on) waafGlow(ctx, lx, ly, 46, isR ? '214,106,96' : '232,196,110', 0.5);
  }
}
function drawHeadsetProp(ctx, x, y, sc, t) {                                             // a headset on a hook or the table
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -46, 66, 0.35, Math.PI - 0.35); ctx.stroke();
  ctx.fillStyle = '#2a2e38';
  ctx.beginPath(); ctx.ellipse(-62, 6, 24, 32, 0.2, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(62, 6, 24, 32, -0.2, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#1d212a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(62, 34); ctx.quadraticCurveTo(110, 120, 60, 190); ctx.stroke();
  ctx.restore();
}
function rakeFromHand(ctx, hx, hy, ang, len) {                                           // the long wooden rake, held in the hand
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineCap = 'round'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(len - 6, -14 + i * 9); ctx.lineTo(len + 26, -14 + i * 9); ctx.stroke(); }
  ctx.restore();
}
function plotterAt(ctx, L, x, footY, t, pose, face, opt) {                               // a WAAF plotter; feet on footY, ~28% of frame height
  const o = opt || {};
  const fe = (o.extra && o.extra.f != null) ? o.extra.f : Math.max(0.95, o.f || 1.0);
  if (!(o.extra && o.extra.persp)) GUARDS.figureGuard(fe, 'sec' + sceneAt(t));          // G2; persp shots (stair) are exempted by D5 — see DEPTH.md exceptions
  return figure(ctx, L, x, footY, PAL_WAAF, POSE(pose || 'stand'), face || { psi: 0, pitch: 0, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, Object.assign({ f: Math.max(0.95, o.f || 1.0), speed: o.speed || 0, vx: o.vx || 0, armSwing: o.armSwing }, o.extra || {}));
}
// @@RENDERFRAME-HELPERS@@
function drawEmptyTableTop(ctx, t, push) {                                               // HOOK: the bare table, top-down, slow push-in
  ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
  waafGlow(ctx, 960, 500, 700, '255,214,150', 0.10 + 0.03 * Math.sin(t * 1.3));
  ctx.save(); ctx.translate(960, 540); ctx.scale(push, push); ctx.translate(-960, -540);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(210, 130, 1500, 830);
  ctx.fillStyle = '#cfd6c4'; ctx.fillRect(260, 180, 1400, 730);
  ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
  for (let x = 260; x <= 1660; x += 116) { ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x, 910); ctx.stroke(); }
  for (let y = 180; y <= 910; y += 104) { ctx.beginPath(); ctx.moveTo(260, y); ctx.lineTo(1660, y); ctx.stroke(); }
  ctx.restore();
  const fl = 0.75 + 0.25 * Math.sin(t * 5.1);
  ctx.fillStyle = `rgba(255,240,210,${(0.05 * fl).toFixed(3)})`; ctx.fillRect(0, 0, W, 60);
}
function drawGridClose(ctx, t) {                                                         // the grid squares catch the light
  ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(960, 540); const sc = 1.9; ctx.scale(sc, sc); ctx.translate(-960, -620);
  ctx.fillStyle = '#cfd6c4'; ctx.fillRect(260, 180, 1400, 730);
  ctx.strokeStyle = 'rgba(60,74,96,0.6)'; ctx.lineWidth = 2.5;
  for (let x = 260; x <= 1660; x += 116) { ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x, 910); ctx.stroke(); }
  for (let y = 180; y <= 910; y += 104) { ctx.beginPath(); ctx.moveTo(260, y); ctx.lineTo(1660, y); ctx.stroke(); }
  const gx = 260 + 5 * 116, gy = 180 + 3 * 104, hl = clamp(t * 0.8, 0, 1);
  ctx.strokeStyle = `rgba(255,214,150,${hl})`; ctx.lineWidth = 6; ctx.strokeRect(gx, gy, 116, 104);
  waafGlow(ctx, gx + 58, gy + 52, 160, '255,214,150', 0.3 * hl);
  ctx.restore();
}
function drawBunkerExterior(ctx, t, day) {                                               // Uxbridge: concrete, steps down, day or dusk
  const sky = day ? ['#8a94a8', '#a8b2c4'] : ['#2a2438', '#3a3048'];
  let g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  ctx.fillStyle = day ? '#7a8296' : '#3c3448'; ctx.fillRect(0, 560, W, 240);
  ctx.fillStyle = day ? '#5e6678' : '#322c3e'; ctx.fillRect(560, 300, 800, 260);          // the bunker block
  ctx.fillStyle = day ? '#4e5668' : '#2a2634'; ctx.fillRect(620, 360, 680, 200);
  ctx.fillStyle = day ? '#3c4454' : '#242230'; ctx.fillRect(880, 470, 160, 90);           // the entrance
  ctx.fillStyle = '#20242e';
  for (let i = 0; i < 5; i++) ctx.fillRect(880 + i * 4, 560 + i * 24, 152 - i * 8, 26);   // steps down
  if (!day) waafGlow(ctx, 960, 500, 130, '255,196,120', 0.4);
  if (day) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 3; i++) { const cx = ((t * 12 + i * 700) % 2400) - 240; ctx.beginPath(); ctx.ellipse(cx, 130 + i * 60, 260, 46, 0, 0, 6.283); ctx.fill(); } }
}
function drawChain(ctx, t, lit) {                                                        // the chain of links, lighting in order
  ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
  const names = ['RADAR', 'OBSERVERS', 'FILTER ROOM', 'GROUP', 'TABLE'];
  const xs = [240, 600, 960, 1320, 1680];
  for (let i = 0; i < 5; i++) {
    const on = lit > i - 0.5;
    ctx.strokeStyle = on ? '#e8b23a' : '#3a4152'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    if (i < 4) { const p = clamp(lit - i, 0, 1); ctx.beginPath(); ctx.moveTo(xs[i] + 60, 500); ctx.lineTo(xs[i] + 60 + (xs[i + 1] - xs[i] - 120) * p, 500); ctx.stroke(); }
    ctx.fillStyle = on ? '#e8b23a' : '#2a3140';
    ctx.beginPath(); ctx.ellipse(xs[i], 500, 56, 40, 0.5, 0, 6.283); ctx.fill();
    ctx.strokeStyle = on ? '#3a2c14' : '#1a2030'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(xs[i], 500, 34, 22, 0.5, 0, 6.283); ctx.stroke();
    label(ctx, 'chain' + i, names[i], xs[i], 596, 30, on ? '#ffd9a8' : PALE, on ? 0.95 : 0.5, t, 'center');
  }
}
function drawFilterRoom(ctx, t) {                                                        // Bentley Priory: desks, slips of paper, lamps
  waafRoom(ctx, '#3a4038', '#2c3129', '#463c30');
  for (const dx of [280, 760, 1240]) {
    ctx.fillStyle = '#4a3826'; ctx.fillRect(dx - 190, 560, 380, 26);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(dx - 160, 586, 22, 210); ctx.fillRect(dx + 138, 586, 22, 210);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(dx - 120 + i * 72, 548); ctx.rotate(-0.06 + 0.03 * i); ctx.fillStyle = '#e6ddc8'; ctx.fillRect(-34, -22, 68, 44); ctx.strokeStyle = 'rgba(60,50,30,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(-34, -22, 68, 44); ctx.restore(); }
    waafGlow(ctx, dx, 470, 150, '255,214,150', 0.3);
    ctx.fillStyle = '#2a2e38'; ctx.beginPath(); ctx.arc(dx, 500, 14, 0, 6.283); ctx.fill();
  }
}
function drawFilterHands(ctx, t) {                                                       // filterers' hands tidy counters on a small table
  ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
  waafGlow(ctx, 960, 380, 620, '255,214,150', 0.14);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 60);
  ctx.fillStyle = '#cfd6c4'; ctx.fillRect(400, 500, 1120, 62);
  ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
  for (let x = 400; x <= 1520; x += 112) { ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x, 562); ctx.stroke(); }
  const u = (t * 0.5) % 1, sx = lerp(700, 980, u), sy = 522 + 16 * Math.sin(t * 2.2);
  mapCounter(ctx, sx, sy, CLK_COL[clockTri(t)], 44);
  mapCounter(ctx, 1250, 526, CLK_COL[(clockTri(t) + 1) % 3], 44);
  const d = plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 620, 900, t, 'stand', null, { f: 1.05 });
  if (d && d.handR) rakeFromHand(ctx, d.handR[0], d.handR[1], -0.5, 260);
}
// @@SCENES-DISPATCH@@
function drawSc0(ctx, cam, t) {                                                          // hook: empty table, the voice, counter and rake, wide
  const st = shotAt(t);
  if (st.shot === 0) { drawEmptyTableTop(ctx, t, lerp(1.0, 1.06, st.f)); }
  else if (st.shot === 1) {
    drawEmptyTableTop(ctx, t, 1.06);
    const u = ramp(st.f, 0.1, 0.5);
    ctx.globalAlpha = u;
    drawHeadsetProp(ctx, 960, 330, 1.6, t);
    ctx.globalAlpha = 1;
    const wg = 0.5 + 0.5 * Math.sin(t * 6);
    ctx.strokeStyle = `rgba(232,178,58,${(0.4 + 0.4 * wg).toFixed(2)})`; ctx.lineWidth = 6; ctx.beginPath();
    for (let x = 0; x <= 520; x += 8) { const y = 210 + 26 * Math.sin(x * 0.05 + t * 6) * Math.sin(Math.PI * x / 520); x === 0 ? ctx.moveTo(700 + x, y) : ctx.lineTo(700 + x, y); }
    ctx.stroke();
    drawGridCloseMini(ctx, t, st.f);
  }
  else if (st.shot === 2) { drawGridClose(ctx, t); }                                     // a grid reference (remap: picture on its own cue)
  else if (st.shot === 3) {                                                              // she picks up a counter and a long wooden rake (old 0.2 body)
    waafRoom(ctx, '#2c3140', '#232836', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
    for (let x = 200; x <= 1720; x += 126) { ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x, 602); ctx.stroke(); }
    const d = plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 760, 880, t, 'stand', null, { f: 1.05 });
    if (d && d.handR) {
      rakeFromHand(ctx, d.handR[0], d.handR[1], -0.35, 300);
      const tipx = d.handR[0] + Math.cos(-0.35) * 300, tipy = d.handR[1] + Math.sin(-0.35) * 300;
      mapCounter(ctx, tipx + 10, tipy + 16, CLK_COL[clockTri(t)], 40);
    }
  }
  else {                                                                                 // gallery wide, down on the table: backs only, no faces
    waafRoom(ctx, '#2a2436', '#221e2c', '#38303e');
    ctx.fillStyle = 'rgba(232,178,58,0.10)'; ctx.fillRect(120, 200, 1680, 380);
    ctx.strokeStyle = 'rgba(180,190,210,0.35)'; ctx.lineWidth = 8; ctx.strokeRect(120, 200, 1680, 380);
    for (const x of [540, 1380]) figure(ctx, { zl: 1, sx: v => v, sy: v => v }, x, 552, PAL_RAF, POSE('stand'), { psi: 0, pitch: 0.5, gx: 0, gy: 0.6, blink: 0, fear: 0, smile: 0 }, t, { f: 0.95 });
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 620, 1600, 36);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 566, 1520, 56);
    for (const x of [700, 1240]) plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, x, 860, t + x, 'stand', null, { f: 0.9 });
  }
}
function drawGridCloseMini(ctx, t, f) {                                                  // the grid square, small inset while the voice reads it
  const a = ramp(f, 0.35, 0.6) * (1 - ramp(f, 0.9, 1));
  if (a < 0.02) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = '#cfd6c4'; ctx.fillRect(1180, 560, 420, 260);
  ctx.strokeStyle = 'rgba(60,74,96,0.6)'; ctx.lineWidth = 2;
  for (let x = 1180; x <= 1600; x += 84) { ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x, 820); ctx.stroke(); }
  for (let y = 560; y <= 820; y += 65) { ctx.beginPath(); ctx.moveTo(1180, y); ctx.lineTo(1600, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(214,106,96,0.95)'; ctx.lineWidth = 5; ctx.strokeRect(1180 + 2 * 84, 560 + 65, 84, 65);
  ctx.restore();
}
function drawSc1(ctx, cam, t) {                                                          // promise: bunker, passage, radar wide, counter lands, chain, underground, the table
  const st = shotAt(t);
  if (st.shot === 0) {
    drawBunkerExterior(ctx, t, false);
    const wy = lerp(430, 640, ramp(st.f, 0.1, 0.8));
    plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 940, wy, t, 'walk', null, { f: 0.9, speed: 120, vx: 60, armSwing: 0.6 });
  }
  else if (st.shot === 1) {                                                              // a passage of figures in uniform
    waafRoom(ctx, '#333a4a', '#283040', '#3a3244');
    ctx.fillStyle = 'rgba(255,214,150,0.10)'; ctx.fillRect(820, 0, 280, 700);
    for (const [x, ph] of [[560, 0], [1280, 0.5]]) {
      const c = Math.cos(t * 0.5 + ph * 6.283), wx = x + 60 * c;
      plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, 860, t, c > 0 ? 'walk' : 'walkL', null, { f: 0.95, speed: 30, vx: 60 * c, armSwing: 0.5 });
    }
  }
  else if (st.shot === 2) {                                                              // the radar mast at dusk, the dotted line starts
    let g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#3a6a72'); g.addColorStop(1, '#c98a4a');   // pale dusk: teal over orange
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
    ctx.fillStyle = '#2c3a40'; ctx.fillRect(0, 620, W, H - 620);
    ctx.fillStyle = '#22303a';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(120 + i * 220, 640 + 20 * Math.sin(i * 2), 26 + 8 * (i % 3), 0, 6.283); ctx.fill(); }
    drawRadarMast(ctx, 480, 640, 380, t);
    ctx.strokeStyle = 'rgba(228,196,110,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([16, 14]);
    const p = ramp(st.f, 0.3, 1);
    ctx.beginPath(); ctx.moveTo(500, 300); ctx.quadraticCurveTo(960, 420, 500 + (1500 - 500) * p, 300 - 80 * p); ctx.stroke(); ctx.setLineDash([]);
  }
  else if (st.shot === 3) {                                                              // it ends as a counter on a table
    drawEmptyTableTop(ctx, t, 1.04);
    const drop = ramp(st.f, 0.15, 0.55);
    mapCounter(ctx, 1150, lerp(240, 520, drop), CLK_COL[clockTri(t)], 40);
    waafGlow(ctx, 1150, lerp(240, 520, drop), 90, '232,196,110', 0.35 * drop);
  }
  else if (st.shot === 4) { drawChain(ctx, t, ramp(st.f, 0.05, 0.9) * 5); }
  else if (st.shot === 5) {                                                              // the room lay underground
    drawBunkerExterior(ctx, t, false);
    ctx.strokeStyle = 'rgba(232,196,110,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([6, 12]);
    ctx.beginPath(); ctx.moveTo(960, 560); ctx.lineTo(960, 880); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(8,10,18,0.85)'; ctx.fillRect(300, 760, 1320, 140);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(400, 782, 1120, 96);
    ctx.strokeStyle = 'rgba(60,74,96,0.6)'; ctx.lineWidth = 2;
    for (let x = 400; x <= 1520; x += 112) { ctx.beginPath(); ctx.moveTo(x, 782); ctx.lineTo(x, 878); ctx.stroke(); }
    mapCounter(ctx, 960, 830, CLK_COL[clockTri(t)], 40);
    GUARDS.lowGeom('sc1.5 underground table', 400, 782, 1120, 96);                       // G3: registered clear of the caption band
  }
  else {                                                                                 // the table, moved by hand
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 500, 700, '255,214,150', 0.12);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(210, 130, 1500, 830);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(260, 180, 1400, 730);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 260; x <= 1660; x += 116) { ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x, 910); ctx.stroke(); }
    for (let y = 180; y <= 910; y += 104) { ctx.beginPath(); ctx.moveTo(260, y); ctx.lineTo(1660, y); ctx.stroke(); }
    const d = plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 620, 880, t, 'stand', null, { f: 0.9 });
    if (d && d.handR) rakeFromHand(ctx, d.handR[0], d.handR[1], -0.5, 240);
    mapCounter(ctx, 1080 + 40 * Math.sin(t * 0.7), 520, CLK_COL[clockTri(t)], 32);
  }
}
function drawSc2(ctx, cam, t) {                                                          // radar: mast, screen, observers, notebook, filter room, converge, tidy, onward
  const st = shotAt(t);
  if (st.shot === 0) {
    let g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#3a6a72'); g.addColorStop(1, '#c98a4a');   // pale dusk: teal over orange
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
    ctx.fillStyle = '#2c3a40'; ctx.fillRect(0, 620, W, H - 620);
    ctx.fillStyle = '#22303a';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(140 + i * 210, 645 + 18 * Math.sin(i * 2), 24 + 8 * (i % 3), 0, 6.283); ctx.fill(); }
    drawRadarMast(ctx, 960, 660, 430, t);
  }
  else if (st.shot === 1) {                                                              // an operator at the cathode-ray tube
    waafRoom(ctx, '#232833', '#1c2029', '#2c2836');
    waafGlow(ctx, 1150, 420, 300, '120,220,160', 0.25);
    ctx.fillStyle = '#1a1e26'; ctx.fillRect(1020, 300, 260, 220);
    ctx.fillStyle = '#0e2018'; ctx.fillRect(1040, 320, 220, 180);
    ctx.strokeStyle = 'rgba(120,220,160,0.9)'; ctx.lineWidth = 4;
    const sw = (t * 1.4) % 1;
    ctx.beginPath(); ctx.moveTo(1040 + 220 * sw, 410); ctx.lineTo(1040 + 220 * sw, 410 - 50 * Math.exp(-((sw * 4) % 1) * 6)); ctx.stroke();
    const bx = 1040 + 220 * ((t * 0.11) % 1), by = 360 + 90 * ((t * 0.07) % 1);
    ctx.fillStyle = 'rgba(140,230,170,0.95)'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, 6.283); ctx.fill();
    waafGlow(ctx, bx, by, 40, '140,230,170', 0.5);
    plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 700, 860, t, 'sit', null, { f: 1.0 });
  }
  else if (st.shot === 2) {                                                              // the Observer Corps post
    let g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#3a3048'); g.addColorStop(1, '#54425a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
    ctx.fillStyle = '#2e4034'; ctx.fillRect(0, 560, W, H - 560);
    ctx.fillStyle = '#26362c';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(160 + i * 240, 600 + 24 * Math.sin(i * 1.7), 130, 34, 0, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = '#4a3826'; ctx.fillRect(700, 640, 520, 34);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(740, 674, 26, 190); ctx.fillRect(1154, 674, 26, 190);
    const d = plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 960, 850, t, 'stand', null, { f: 1.05 });
    if (d && d.head) {
      ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 12;
      const hx = d.head[0], hy = d.head[1];
      ctx.beginPath(); ctx.moveTo(hx - 26, hy - 8); ctx.lineTo(hx + 26, hy - 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx - 34, hy - 8, 13, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.arc(hx + 34, hy - 8, 13, 0, 6.283); ctx.stroke();
    }
  }
  else if (st.shot === 3) {                                                              // the tally notebook
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 460, 560, '255,214,150', 0.14);
    ctx.save(); ctx.translate(960, 520); ctx.rotate(-0.04);
    ctx.fillStyle = '#e6ddc8'; ctx.fillRect(-420, -260, 840, 520);
    ctx.strokeStyle = 'rgba(120,110,80,0.6)'; ctx.lineWidth = 3;
    for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-380, -260 + i * 66); ctx.lineTo(380, -260 + i * 66); ctx.stroke(); }
    const rows = Math.min(5, Math.floor(t * 0.8));
    ctx.strokeStyle = '#2a3140'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let r = 0; r < rows; r++) { for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-340 + k * 34, -200 + r * 66 + 20); ctx.lineTo(-326 + k * 34, -232 + r * 66 + 20); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-348, -232 + r * 66 + 20); ctx.lineTo(-206, -200 + r * 66 + 20); ctx.stroke(); }
    ctx.restore();
    const d = plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 300, 940, t, 'stand', null, { f: 0.9 });
    if (d && d.handR) { ctx.fillStyle = '#d9a821'; ctx.fillRect(d.handR[0] - 4, d.handR[1] - 4, 26, 8); }
  }
}
function drawSc3(ctx, cam, t) {                                                       // filter room: wide, converge, hands, onward
  const st = shotAt(t);
  if (st.shot === 0) { drawFilterRoom(ctx, t); }
  else if (st.shot === 1) {                                                              // lines converge on the filter room
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    const nodes = [[300, 400, 'RADAR'], [300, 700, 'OBSERVERS'], [1300, 550, 'FILTER ROOM']];
    for (const [nx, ny, nm] of nodes) {
      ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.ellipse(nx, ny, 70, 48, 0.4, 0, 6.283); ctx.fill();
      label(ctx, 'nd' + nm, nm, nx, ny + (ny < 550 ? -78 : 78), 30, PALE, 0.95, t, 'center');
    }
    for (const [nx, ny] of [[300, 400], [300, 700]]) {
      const p = ramp(st.f, 0.1, 0.8);
      ctx.strokeStyle = 'rgba(232,196,110,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(nx + 70, ny); ctx.quadraticCurveTo((nx + 1300) / 2, (ny + 550) / 2 - 60, nx + 70 + (1230 - 70) * p, ny + (550 - ny) * p); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  else if (st.shot === 2) { drawFilterHands(ctx, t); }
  else {                                                                                 // the clear plot goes out to the group and sector rooms
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.ellipse(420, 540, 70, 48, 0.4, 0, 6.283); ctx.fill();
    label(ctx, 'ndF', 'FILTER ROOM', 420, 640, 30, PALE, 0.95, t, 'center');
    ctx.fillStyle = '#3a5da8'; ctx.beginPath(); ctx.ellipse(1500, 420, 64, 46, 0.4, 0, 6.283); ctx.fill();
    label(ctx, 'ndG', 'GROUP', 1500, 322, 30, PALE, 0.95, t, 'center');
    ctx.fillStyle = '#b8433a'; ctx.beginPath(); ctx.ellipse(1500, 680, 64, 46, 0.4, 0, 6.283); ctx.fill();
    label(ctx, 'ndS', 'SECTORS', 1500, 780, 30, PALE, 0.95, t, 'center');
    for (const [ex, ey] of [[1500, 420], [1500, 680]]) {
      const p = ramp(st.f, 0.1, 0.85);
      ctx.strokeStyle = 'rgba(228,196,110,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(490, 540); ctx.quadraticCurveTo(960, (540 + ey) / 2 - 70, 490 + (ex - 70 - 490) * p, 540 + (ey - 540) * p); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}
function drawSc4(ctx, cam, t) {                                                          // clock: face, wall, triangles, match cut, swap, track, card, legend
  const st = shotAt(t);
  if (st.shot === 0) {
    ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
    sectorClockDial(ctx, 960, 540, 400, t, { hot: clockTri(t) });
  }
  else if (st.shot === 1) {                                                              // the clock on the wall, plotters below
    waafRoom(ctx, '#333a4a', '#283040', '#3a3244');
    sectorClockDial(ctx, 960, 300, 190, t, { hot: clockTri(t) });
    for (const x of [420, 1500]) plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, x, 870, t + x, 'stand', null, { f: 0.9 });
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
  }
  else if (st.shot === 2) {                                                              // the triangles light in turn
    ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
    const hot = st.f < 0.33 ? 0 : st.f < 0.66 ? 1 : 2;
    sectorClockDial(ctx, 960, 540, 400, t, { hot: -1 });
    ctx.save(); ctx.translate(960, 540);
    const a0 = -Math.PI / 2 + hot * 4 * (Math.PI / 6);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(Math.cos(a0) * 392, Math.sin(a0) * 392); ctx.lineTo(Math.cos(a0 + 4 * Math.PI / 6) * 392, Math.sin(a0 + 4 * Math.PI / 6) * 392); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    label(ctx, 'tri' + hot, ['RED', 'YELLOW', 'BLUE'][hot], 960, 1006, 34, '#ffd9a8', 0.95, t, 'center');
  }
  else if (st.shot === 3) {                                                              // match cut: clock colour to counter in a hand
    ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
    sectorClockDial(ctx, 620, 480, 260, t, { hot: clockTri(t) });
    const d = plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, 1350, 900, t, 'stand', null, { f: 1.0 });
    if (d && d.handR) {
      const u = ramp(st.f, 0.2, 0.6);
      mapCounter(ctx, lerp(d.handR[0] + 120, d.handR[0], u), lerp(300, d.handR[1], u), CLK_COL[clockTri(t)], 44);
    }
  }
  else if (st.shot === 4) {                                                              // five minutes later: counters swap colour
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 500, 640, '255,214,150', 0.12);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(300, 420, 1320, 300);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 300; x <= 1620; x += 110) { ctx.beginPath(); ctx.moveTo(x, 420); ctx.lineTo(x, 720); ctx.stroke(); }
    const u = ramp(st.f, 0.15, 0.6);
    for (let i = 0; i < 4; i++) {
      const x = 470 + i * 300, c0 = CLK_COL[i % 3], c1 = CLK_COL[(i + 1) % 3];
      const col = u < 0.5 ? c0 : c1;
      if (u > 0.4 && u < 0.6) waafGlow(ctx, x, 560, 60, '255,255,255', 0.5);
      mapCounter(ctx, x + 26 * Math.sin(i * 2 + t), 560, col, 44);
    }
  }
  else if (st.shot === 5) {                                                              // one glance: a track fading colour to colour, with the C3 card
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(360, 380, 1200, 460);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 360; x <= 1560; x += 100) { ctx.beginPath(); ctx.moveTo(x, 380); ctx.lineTo(x, 840); ctx.stroke(); }
    for (let y = 380; y <= 840; y += 92) { ctx.beginPath(); ctx.moveTo(360, y); ctx.lineTo(1560, y); ctx.stroke(); }
    const p = ramp(st.f, 0.05, 0.9);
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    const segs = [[1360, 620, 1060, 560, 0], [1060, 560, 760, 500, 1], [760, 500, 470, 450, 2]];
    let rem = p * 3;
    for (const [x0, y0, x1, y1, ci] of segs) {
      const s = clamp(rem, 0, 1); rem -= 1;
      if (s <= 0) continue;
      ctx.strokeStyle = CLK_PALE[ci] + '0.95)';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s); ctx.stroke();
      mapCounter(ctx, x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, CLK_COL[ci], 30);
    }
  }
  else {                                                                                 // the system is simple: the clock, slow zoom (C3 rides this cue)
    const sc = lerp(0.94, 1.06, st.f);
    ctx.save(); ctx.translate(960, 540); ctx.scale(sc, sc); ctx.translate(-960, -540);
    ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
    sectorClockDial(ctx, 960, 540, 400, t, { hot: clockTri(t) });
    ctx.restore();
  }
}
function drawSc5(ctx, cam, t) {                                                          // headset: the plotter, the ear-cup, the grid, the rake, the zones, the steps, the track
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) {                                                                   // she stands at the table, headset on
    waafRoom(ctx, '#333a4a', '#283040', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
    for (let x = 200; x <= 1720; x += 126) { ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x, 602); ctx.stroke(); }
    const d = plotterAt(ctx, L, 860, 880, t, 'stand', null, { f: 1.05 });
    if (d && d.head) {
      ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.arc(d.head[0], d.head[1] + 6, 48, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.fillStyle = '#2a2e38';
      ctx.beginPath(); ctx.ellipse(d.head[0] - 47, d.head[1] + 14, 12, 18, 0.15, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.ellipse(d.head[0] + 47, d.head[1] + 14, 12, 18, -0.15, 0, 6.283); ctx.fill();
    }
  }
  else if (st.shot === 1) {                                                              // the ear-cup, and the voice as a waveform
    ctx.fillStyle = '#241c12'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 560, 620, '255,214,150', 0.16);
    ctx.strokeStyle = 'rgba(232,178,58,0.9)'; ctx.lineWidth = 6; ctx.beginPath();
    for (let x = 0; x <= 800; x += 8) { const y = 200 + 30 * Math.sin(x * 0.045 + t * 7) * Math.sin(Math.PI * x / 800); x === 0 ? ctx.moveTo(560 + x, y) : ctx.lineTo(560 + x, y); }
    ctx.stroke();
    ctx.save(); ctx.translate(960, 560); ctx.scale(3.2, 3.2); ctx.rotate(-0.08);
    ctx.fillStyle = '#2a2e38'; ctx.beginPath(); ctx.ellipse(0, 0, 74, 92, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#1d212a'; ctx.beginPath(); ctx.ellipse(0, 0, 52, 68, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, -70, 66, 0.4, Math.PI - 0.4); ctx.stroke();
    ctx.strokeStyle = '#1d212a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(60, 40); ctx.quadraticCurveTo(150, 150, 90, 250); ctx.stroke();
    ctx.restore();
  }
  else if (st.shot === 2) {                                                              // top-down: her finger finds the square, the counter is picked
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 500, 640, '255,214,150', 0.13);
    ctx.save(); ctx.translate(960, 540); const sc = lerp(1.35, 1.5, st.f); ctx.scale(sc, sc); ctx.translate(-960, -560);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(260, 180, 1400, 730);
    ctx.strokeStyle = 'rgba(60,74,96,0.6)'; ctx.lineWidth = 2.5;
    for (let x = 260; x <= 1660; x += 116) { ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x, 910); ctx.stroke(); }
    for (let y = 180; y <= 910; y += 104) { ctx.beginPath(); ctx.moveTo(260, y); ctx.lineTo(1660, y); ctx.stroke(); }
    const gx = 260 + 4 * 116 + 58, gy = 180 + 3 * 104 + 52;
    const px = lerp(500, gx, ramp(st.f, 0.1, 0.55)), py = lerp(1000, gy, ramp(st.f, 0.1, 0.55));
    ctx.strokeStyle = '#2a3040'; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - 90, py + 190); ctx.lineTo(px, py + 34); ctx.stroke();
    ctx.fillStyle = '#d8b090'; ctx.beginPath(); ctx.ellipse(px, py + 18, 20, 26, 0, 0, 6.283); ctx.fill();
    if (st.f > 0.55) mapCounter(ctx, gx, gy - 44, CLK_COL[clockTri(t)], 44);
    ctx.restore();
  }
  else if (st.shot === 3) {                                                              // the rake reaches, touches, then pushes the counter
    waafRoom(ctx, '#2c3140', '#232836', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
    for (let x = 200; x <= 1720; x += 126) { ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x, 602); ctx.stroke(); }
    const d = plotterAt(ctx, L, 520, 880, t, 'stand', null, { f: 1.05 });
    if (d && d.handR) {
      const push = ramp(st.f, 0.5, 0.95);
      rakeFromHand(ctx, d.handR[0], d.handR[1], -0.22, 330);
      const cx = d.handR[0] + Math.cos(-0.22) * 330 + 40 + push * 190;
      const cy = d.handR[1] + Math.sin(-0.22) * 330 + 12;
      mapCounter(ctx, cx, cy, CLK_COL[clockTri(t)], 42);
    }
  }
  else if (st.shot === 4) {                                                              // wide: three plotters, three zones, three counters
    waafRoom(ctx, '#333a4a', '#283040', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(120, 610, 1680, 44);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(160, 548, 1600, 64);
    ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
    for (let x = 160; x <= 1760; x += 133) { ctx.beginPath(); ctx.moveTo(x, 548); ctx.lineTo(x, 612); ctx.stroke(); }
    for (let i = 0; i < 3; i++) {
      const x = 420 + i * 540;
      const d = plotterAt(ctx, L, x, 884, t + i * 1.7, 'stand', null, { f: 0.98 });
      if (d && d.handR) {
        rakeFromHand(ctx, d.handR[0], d.handR[1], i === 1 ? -0.9 : (i === 2 ? -Math.PI + 0.35 : -0.35), 300);
        mapCounter(ctx, x + 160 * Math.sin(t * 0.5 + i * 2), 566 + 10 * Math.sin(i * 3 + t), CLK_COL[(clockTri(t) + i) % 3], 38);
      }
    }
  }
  else if (st.shot === 5) {                                                              // the counter advances in steps, plot by plot
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(340, 400, 1240, 420);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 340; x <= 1580; x += 103) { ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x, 820); ctx.stroke(); }
    for (let y = 400; y <= 820; y += 84) { ctx.beginPath(); ctx.moveTo(340, y); ctx.lineTo(1580, y); ctx.stroke(); }
    const step = Math.min(5, Math.floor(st.f * 6));
    ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = CLK_PALE[clockTri(t)] + '0.95)';
    ctx.beginPath(); ctx.moveTo(1460, 470);
    for (let k = 0; k <= step; k++) ctx.lineTo(1460 - k * 170, 470 + k * 62);
    ctx.stroke();
    for (let k = 1; k <= step; k++) mapCounter(ctx, 1460 - k * 170, 470 + k * 62, CLK_COL[clockTri(t)], 30);
    mapCounter(ctx, 1460 - step * 170, 470 + step * 62, CLK_COL[clockTri(t)], 38);
  }
  else {                                                                                 // the track keeps pace with the raid, the clock keeps the colour
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(300, 380, 1320, 440);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 300; x <= 1620; x += 110) { ctx.beginPath(); ctx.moveTo(x, 380); ctx.lineTo(x, 820); ctx.stroke(); }
    for (let y = 380; y <= 820; y += 88) { ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(1620, y); ctx.stroke(); }
    const p = ramp(st.f, 0.05, 0.85);
    ctx.strokeStyle = CLK_PALE[clockTri(t)] + '0.95)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1520, 460); ctx.quadraticCurveTo(1050, 560, 1520 + (520 - 1520) * p, 460 + (740 - 460) * p); ctx.stroke();
    mapCounter(ctx, 1520 + (520 - 1520) * p, 460 + (740 - 460) * p, CLK_COL[clockTri(t)], 34);
    sectorClockDial(ctx, 260, 230, 110, t, { hot: clockTri(t) });
  }
}
function drawSc6(ctx, cam, t) {                                                          // table: the whole map, zoom, tracks, nested rooms, sectors fed, the gallery looks down
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) {                                                                   // high angle over the full table, wooden rim
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 540, 780, '255,214,150', 0.10 + 0.02 * Math.sin(t * 1.1));
    ctx.save(); ctx.translate(960, 540); ctx.scale(lerp(0.86, 0.98, st.f), lerp(0.86, 0.98, st.f)); ctx.translate(-960, -540);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(140, 90, 1640, 900);
    drawBigMap(ctx, 960, 540, 0.78, t, {});
    ctx.restore();
  }
  else if (st.shot === 1) {                                                              // closer: counters crawl across the map
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(960, 540); const sc = lerp(1.15, 1.35, st.f); ctx.scale(sc, sc); ctx.translate(-960, -500);
    drawBigMap(ctx, 960, 540, 1, t, {});
    ctx.restore();
  }
  else if (st.shot === 2) {                                                              // dozens of small plots become one picture
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(960, 540); ctx.scale(1.05, 1.05); ctx.translate(-960, -540);
    const tracks = [];
    for (let i = 0; i < 5; i++) tracks.push([1200 + (i % 2) * 160, 260 + i * 130, [700 - i * 40, 420 + i * 60], [300 - i * 60, 460 + i * 80]]);
    drawBigMap(ctx, 960, 540, 1, t, { tracks });
    ctx.restore();
  }
  else if (st.shot === 3) {                                                              // nested maps: the group table and the sector tables
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    const boxes = [[560, 260, 800, 560, 'GROUP'], [860, 400, 380, 300, 'SECTOR A'], [1180, 520, 260, 220, 'SECTOR B']];
    boxes.forEach((b, i) => {
      const [x, y, w, h, nm] = b;
      const p = ramp(st.f, 0.08 + i * 0.28, 0.4 + i * 0.28);
      if (p <= 0) return;
      ctx.save(); ctx.globalAlpha = p;
      ctx.fillStyle = '#242c40'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#e8b23a'; ctx.lineWidth = 5; ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(120,140,170,0.5)'; ctx.lineWidth = 2;
      for (let gx = x + 40; gx < x + w; gx += 80) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
      ctx.restore();
      label(ctx, 'nest' + i, nm, x + 24, y - 18, 30, PALE, p, t, 'left');
    });
  }
  else if (st.shot === 4) {                                                              // the sectors are fed from the group
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.ellipse(960, 380, 84, 58, 0.4, 0, 6.283); ctx.fill();
    label(ctx, 'g5', 'GROUP', 960, 280, 32, PALE, 0.95, t, 'center');
    for (const [sx, sy] of [[520, 700], [1400, 700]]) {
      ctx.fillStyle = '#3a5da8'; ctx.beginPath(); ctx.ellipse(sx, sy, 74, 52, 0.4, 0, 6.283); ctx.fill();
      label(ctx, 's5' + sx, 'SECTOR', sx, sy + 104, 30, PALE, 0.95, t, 'center');
      const p = ramp(st.f, 0.15, 0.8);
      ctx.strokeStyle = 'rgba(228,196,110,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(960, 438); ctx.quadraticCurveTo((960 + sx) / 2, 560, 960 + (sx - 960) * p, 380 + (sy - 380) * p); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  else {                                                                                 // everyone sees the same picture: over the gallery rail, heads down
    ctx.save(); ctx.translate(960, 540); ctx.scale(0.95, 0.95); ctx.translate(-960, -540);
    drawBigMap(ctx, 960, 540, 0.9, t, {});
    ctx.restore();
    ctx.fillStyle = 'rgba(10,13,22,0.5)'; ctx.fillRect(0, 0, W, 210);
    for (let i = 0; i < 4; i++) {
      const hx = 340 + i * 400 + 26 * Math.sin(t * 0.4 + i), dwn = ramp(st.f, 0.45 + i * 0.06, 0.75 + i * 0.06);
      ctx.fillStyle = '#3c4258'; ctx.beginPath(); ctx.ellipse(hx, 150 + 26 * dwn, 74, 60, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#2e3346'; ctx.beginPath(); ctx.ellipse(hx, 214 + 26 * dwn, 92, 46, 0, Math.PI, 0); ctx.fill();
    }
  }
}
function drawSc7(ctx, cam, t) {                                                          // gallery: glass, the tote board, one lamp, lamps step up, counter to board
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) {                                                                   // controllers behind the glass, plotters below
    waafRoom(ctx, '#2a2436', '#221e2c', '#38303e');
    ctx.fillStyle = 'rgba(232,178,58,0.10)'; ctx.fillRect(120, 200, 1680, 380);
    ctx.strokeStyle = 'rgba(180,190,210,0.35)'; ctx.lineWidth = 8; ctx.strokeRect(120, 200, 1680, 380);
    for (const x of [540, 1380]) figure(ctx, L, x, 552, PAL_RAF, POSE('stand'), { psi: 0, pitch: 0.5, gx: 0, gy: 0.6, blink: 0, fear: 0, smile: 0 }, t, { f: 0.95 });
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 620, 1600, 36);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 566, 1520, 56);
    for (const x of [700, 1240]) plotterAt(ctx, L, x, 860, t + x, 'stand', null, { f: 0.9 });
  }
  else if (st.shot === 1) {                                                              // the plotters build the picture: cut gallery -> table
    if (st.f < 0.5) {
      waafRoom(ctx, '#2a2436', '#221e2c', '#38303e');
      ctx.fillStyle = 'rgba(232,178,58,0.10)'; ctx.fillRect(120, 200, 1680, 380);
      ctx.strokeStyle = 'rgba(180,190,210,0.35)'; ctx.lineWidth = 8; ctx.strokeRect(120, 200, 1680, 380);
      for (const x of [540, 1380]) figure(ctx, { zl: 1, sx: v => v, sy: v => v }, x, 552, PAL_RAF, POSE('stand'), { psi: 0, pitch: 0.5, gx: 0, gy: 0.6, blink: 0, fear: 0, smile: 0 }, t, { f: 0.95 });
      for (const x of [700, 1240]) plotterAt(ctx, { zl: 1, sx: v => v, sy: v => v }, x, 860, t + x, 'stand', null, { f: 0.9 });
    } else {
      drawEmptyTableTop(ctx, t, lerp(1.0, 1.08, (st.f - 0.5) * 2));
      mapCounter(ctx, 1150, 520, CLK_COL[clockTri(t)], 34);
    }
  }
  else if (st.shot === 2) {                                                              // the squadron state board on the wall, lamp by lamp
    ctx.fillStyle = '#14161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 460, 520, '232,196,110', 0.10);
    drawToteBoard(ctx, 460, 260, 1000, 420, t, 3, false);
  }
  else if (st.shot === 3) {                                                              // when a squadron is in action its lamp lights; lamps step up
    ctx.fillStyle = '#14161f'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 460, 520, '232,196,110', 0.10);
    drawToteBoard(ctx, 460, 260, 1000, 420, t, 3 + (st.f > 0.3 ? 1 : 0) + Math.floor(st.f * 4), false);
  }
  else {                                                                                 // a decision starts with a counter: table, arrow, board
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(140, 420, 460, 320);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 140; x <= 600; x += 46) { ctx.beginPath(); ctx.moveTo(x, 420); ctx.lineTo(x, 740); ctx.stroke(); }
    mapCounter(ctx, 370, 580, CLK_COL[clockTri(t)], 40);
    label(ctx, 'c6', 'THE TABLE', 370, 800, 30, PALE, 0.9, t, 'center');
    const p = ramp(st.f, 0.2, 0.6);
    ctx.strokeStyle = 'rgba(232,196,110,0.9)'; ctx.lineWidth = 7; ctx.setLineDash([16, 12]);
    ctx.beginPath(); ctx.moveTo(620, 580); ctx.lineTo(620 + 440 * p, 580); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(232,196,110,0.9)';
    ctx.beginPath(); ctx.moveTo(1060 + 40 * p, 556); ctx.lineTo(1100 + 40 * p, 580); ctx.lineTo(1060 + 40 * p, 604); ctx.closePath(); ctx.fill();
    drawToteBoard(ctx, 1140, 420, 640, 320, t, 2 + Math.floor(p * 3), false);
  }
}
function drawSc8(ctx, cam, t) {                                                          // quiet: waiting, the lamp corner, the empty table, the crammed table, knitting, the swing, ready
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) {                                                                   // the table is not always full: two plotters wait
    waafRoom(ctx, '#3a3a30', '#2e2e26', '#40382c');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    mapCounter(ctx, 1180, 566, CLK_COL[clockTri(t)], 34);
    for (const x of [560, 1360]) plotterAt(ctx, L, x, 860, t + x, 'stand', null, { f: 1.0 });
  }
  else if (st.shot === 1) {                                                              // an invented plotter writes in the lamp-lit corner
    ctx.fillStyle = '#181812'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 620, 420, 520, '255,214,150', 0.22);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(300, 620, 900, 44);
    ctx.save(); ctx.translate(700, 610); ctx.rotate(-0.05); ctx.fillStyle = '#e6ddc8'; ctx.fillRect(-160, -40, 320, 60); ctx.restore();
    const d = plotterAt(ctx, L, 1040, 850, t, 'sit', null, { f: 1.05 });
    if (d && d.handR) { ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(d.handR[0], d.handR[1]); ctx.lineTo(d.handR[0] + 34, d.handR[1] - 42); ctx.stroke(); }
  }
  else if (st.shot === 2) {                                                              // she later said: crammed with blocks and arrows
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(240, 340, 1440, 500);
    ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
    for (let x = 240; x <= 1680; x += 120) { ctx.beginPath(); ctx.moveTo(x, 340); ctx.lineTo(x, 840); ctx.stroke(); }
    for (let y = 340; y <= 840; y += 100) { ctx.beginPath(); ctx.moveTo(240, y); ctx.lineTo(1680, y); ctx.stroke(); }
    const n = Math.floor(clamp(st.f * 1.6, 0, 1) * 26);
    for (let i = 0; i < n; i++) {
      const cx = 330 + hash(i * 7 + 1) * 1320, cy = 390 + hash(i * 13 + 5) * 420;
      mapCounter(ctx, cx, cy, CLK_COL[i % 3], 30);
      if (i % 4 === 0) { ctx.strokeStyle = CLK_PALE[i % 3] + '0.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 90 - 40 * hash(i * 13 + 5), cy - 30 * hash(i * 7 + 1)); ctx.stroke(); }
    }
  }
  else if (st.shot === 3) { drawEmptyTableTop(ctx, t, 1.02); }                           // on other days: nothing on it at all
  else if (st.shot === 4) {                                                              // they would read, or knit
    ctx.fillStyle = '#1c1a14'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 500, 560, '255,214,150', 0.16);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 640, 1200, 50);
    const wv = Math.sin(t * 5.2), wv2 = Math.sin(t * 5.2 + 0.9);
    ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.save(); ctx.translate(760, 560); ctx.rotate(-0.5 + wv * 0.16);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -60); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(880, 590); ctx.rotate(-0.35 + wv2 * 0.16);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -60); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#b8433a'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(760 + wv * 12, 560); ctx.quadraticCurveTo(920, 460 + wv2 * 30, 1030, 520); ctx.stroke();
    ctx.fillStyle = '#b8433a'; ctx.beginPath(); ctx.ellipse(1090, 620, 90, 54, 0.2, 0, 6.283); ctx.fill();
  }
  else if (st.shot === 5) {                                                              // nothing to everything, side by side
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(120, 360, 820, 480);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(980, 360, 820, 480);
    for (const ox of [120, 980]) {
      ctx.strokeStyle = 'rgba(60,74,96,0.5)'; ctx.lineWidth = 2;
      for (let x = ox; x <= ox + 820; x += 82) { ctx.beginPath(); ctx.moveTo(x, 360); ctx.lineTo(x, 840); ctx.stroke(); }
      for (let y = 360; y <= 840; y += 96) { ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox + 820, y); ctx.stroke(); }
    }
    mapCounter(ctx, 500, 600, '#6a7284', 30);
    const n = Math.floor(st.f * 18);
    for (let i = 0; i < n; i++) mapCounter(ctx, 1030 + hash(i * 3) * 720, 410 + hash(i * 5 + 2) * 380, CLK_COL[i % 3], 30);
  }
  else {                                                                                 // ready for both: rake in hand, headset on its hook
    waafRoom(ctx, '#2c3140', '#232836', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(1660, 452, 22, 0, Math.PI); ctx.stroke();
    drawHeadsetProp(ctx, 1660, 468, 0.8, t);
    const d = plotterAt(ctx, L, 800, 880, t, 'stand', null, { f: 1.05 });
    if (d && d.handR) rakeFromHand(ctx, d.handR[0], d.handR[1], -0.3, 300);
  }
}
function drawSc9(ctx, cam, t) {                                                          // watches: the stair, the clock, A to D, the rota, the kettle, the filter room, the line, training
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) {                                                                   // the stair down, shift change: two WAAF and one RAF
    let g = ctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, '#3a4254'); g.addColorStop(1, '#242a38');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 700);
    ctx.fillStyle = '#20242e'; ctx.fillRect(0, 700, W, H - 700);
    ctx.save(); ctx.beginPath(); ctx.moveTo(160, 200); ctx.lineTo(1760, 700); ctx.lineTo(1760, 1020); ctx.lineTo(160, 520); ctx.closePath();
    ctx.fillStyle = '#3a3244'; ctx.fill();
    ctx.strokeStyle = 'rgba(12,14,22,0.6)'; ctx.lineWidth = 4;
    for (let i = 0; i <= 12; i++) { const u = i / 12; ctx.beginPath(); ctx.moveTo(160 + 1600 * u, 200 + 500 * u); ctx.lineTo(160 + 1600 * u, 520 + 500 * u); ctx.stroke(); }
    ctx.restore();
    plotterAt(ctx, L, 480, 470, t, 'walk', null, { f: 0.95, speed: 120, vx: 90, armSwing: 0.6 });
    plotterAt(ctx, L, 900, 560, t + 1.3, 'walk', null, { f: 0.95, speed: 120, vx: 90, armSwing: 0.6 });
    figure(ctx, L, 1320, 650, PAL_RAF, POSE('walk'), { psi: 0, pitch: 0, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 120, vx: 90 });
  }
  else if (st.shot === 1) {                                                              // eight hours: the hand sweeps
    ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
    sectorClockDial(ctx, 960, 520, 380, t * 6, { hot: clockTri(t * 6) });
  }
  else if (st.shot === 2) {                                                              // four watches, named A to D
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    const hot = Math.floor(st.f * 4) % 4;
    for (let i = 0; i < 4; i++) {
      const x = 330 + i * 340, on = i === hot;
      ctx.fillStyle = on ? '#3a3424' : '#242a38'; ctx.fillRect(x - 110, 300, 220, 260);
      ctx.strokeStyle = on ? '#e8b23a' : '#3a4152'; ctx.lineWidth = on ? 8 : 4; ctx.strokeRect(x - 110, 300, 220, 260);
      label(ctx, 'wt' + i, String.fromCharCode(65 + i), x, 446, on ? 64 : 54, on ? '#ffd9a8' : PALE, on ? 1 : 0.6, t, 'center');
    }
  }
  else if (st.shot === 3) {                                                              // three days around the clock, then a day off
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    const hot = Math.floor(st.f * 4) % 4;
    for (let i = 0; i < 4; i++) {
      const x = 280 + i * 350, on = i < 3, lit = i === hot;
      ctx.fillStyle = lit ? (on ? '#e8b23a' : '#6a7284') : (on ? '#8a6a24' : '#3a4152');
      ctx.fillRect(x, 470, 280, 170);
      ctx.strokeStyle = 'rgba(10,14,24,0.6)'; ctx.lineWidth = 4; ctx.strokeRect(x, 470, 280, 170);
      ctx.fillStyle = on ? '#3a2c14' : '#20242e';
      ctx.beginPath(); ctx.arc(x + 140, 555, 44, 0, 6.283); ctx.fill();
    }
  }
  else if (st.shot === 4) {                                                              // her watches mixed men and women
    waafRoom(ctx, '#2c3140', '#232836', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(320, 700, 1280, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(360, 662, 1200, 40);
    plotterAt(ctx, L, 700, 870, t, 'stand', null, { f: 1.0 });
    figure(ctx, L, 1240, 870, PAL_RAF, POSE('stand'), { psi: 0, pitch: 0.35, gx: 0.5, gy: 0.4, blink: blinkAmt(t), fear: 0, smile: 0 }, t + 0.8, { f: 1.0 });
  }
  else if (st.shot === 5) {                                                              // another account: two short breaks, the kettle
    ctx.fillStyle = '#221e18'; ctx.fillRect(0, 0, W, H);
    waafGlow(ctx, 960, 430, 620, '255,214,150', 0.18);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(420, 700, 1080, 40);
    ctx.fillStyle = '#8a8e98'; ctx.beginPath(); ctx.ellipse(960, 640, 120, 88, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#6a6e78'; ctx.beginPath(); ctx.ellipse(960, 580, 60, 26, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#8a8e98'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(1070, 620); ctx.quadraticCurveTo(1160, 600, 1150, 540); ctx.stroke();
    ctx.strokeStyle = '#5a5e68'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(860, 600, 46, Math.PI * 1.4, Math.PI * 0.6); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.5 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(230,235,245,${(0.5 * (1 - u)).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(940 + i * 24 + 14 * Math.sin(t * 2 + i), 560 - u * 320, 30 + u * 40, 20 + u * 26, 0, 0, 6.283); ctx.fill();
    }
  }
  else if (st.shot === 6) {                                                              // that is one person's memory: neutral hold, the quiet clock
    ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
    sectorClockDial(ctx, 960, 540, 380, t, { hot: -1 });
  }
  else if (st.shot === 7) {                                                              // Leighton Buzzard, then Uxbridge
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#b9c2a8'; ctx.fillRect(200, 560, 1520, 180);
    ctx.fillStyle = '#31435c'; ctx.fillRect(0, 740, W, H - 740);
    ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.arc(420, 640, 52, 0, 6.283); ctx.fill();
    label(ctx, 'lb', 'LEIGHTON BUZZARD', 420, 540, 30, PALE, 0.95, t, 'center');
    ctx.fillStyle = '#3a5da8'; ctx.beginPath(); ctx.arc(1500, 640, 52, 0, 6.283); ctx.fill();
    label(ctx, 'ux', 'UXBRIDGE', 1500, 540, 30, PALE, 0.95, t, 'center');
    const p = ramp(st.f, 0.1, 0.8);
    ctx.strokeStyle = 'rgba(232,196,110,0.95)'; ctx.lineWidth = 6; ctx.setLineDash([4, 16]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(472, 640); ctx.quadraticCurveTo(960, 470, 472 + (1448 - 472) * p, 640 - 24 * Math.sin(p * 3.14)); ctx.stroke(); ctx.setLineDash([]);
  }
  else {                                                                                 // the training room: made-up reports through a headset
    waafRoom(ctx, '#3e3e34', '#30302a', '#443c30');
    plotterAt(ctx, L, 520, 866, t, 'sit', null, { f: 0.95 });
    plotterAt(ctx, L, 960, 866, t + 0.9, 'sit', null, { f: 0.95 });
    plotterAt(ctx, L, 1400, 866, t + 1.7, 'sit', null, { f: 0.95 });
    ctx.fillStyle = '#4a3826'; ctx.fillRect(380, 700, 1160, 36);
    ctx.fillStyle = '#e6ddc8'; ctx.fillRect(430, 676, 220, 26); ctx.fillRect(850, 676, 220, 26); ctx.fillRect(1270, 676, 220, 26);
    drawHeadsetProp(ctx, 1700, 300, 0.9, t);
    ctx.fillStyle = '#e6ddc8'; ctx.save(); ctx.translate(1660, 560); ctx.rotate(0.03); ctx.fillRect(-90, -60, 180, 120);
    ctx.strokeStyle = 'rgba(120,110,80,0.6)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-70, -60 + i * 30); ctx.lineTo(70, -60 + i * 30); ctx.stroke(); }
    ctx.restore();
  }
}
function drawSc10(ctx, cam, t) {                                                          // 15 September: exterior day, the gallery silhouette, the board, boundaries, all red, pull back
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) { drawBunkerExterior(ctx, t, true); }
  else if (st.shot === 1) {                                                              // a silhouette seen from behind, leaning on the gallery rail
    ctx.save(); ctx.translate(960, 540); ctx.scale(0.92, 0.92); ctx.translate(-960, -540);
    drawBigMap(ctx, 960, 540, 0.9, t, {});
    ctx.restore();
    ctx.fillStyle = '#2c2620'; ctx.fillRect(0, 0, W, 240);
    for (const x of [700, 1240]) plotterAt(ctx, L, x, 880, t + x, 'stand', null, { f: 0.85 });
    figure(ctx, L, 860, 400, PAL_CIV, POSE('stand'), { psi: 0, pitch: 0.4, gx: 0, gy: 0.5, blink: 0, fear: 0, smile: 0 }, t, { f: 0.95 });
    ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(560, 330); ctx.lineTo(1240, 330); ctx.stroke();
  }
  else if (st.shot === 2) {                                                              // the board fills
    ctx.fillStyle = '#14161f'; ctx.fillRect(0, 0, W, H);
    drawToteBoard(ctx, 460, 260, 1000, 420, t, 12, false);
  }
  else if (st.shot === 3) {                                                              // one account notes the neighbouring groups
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#b9c2a8'; coastPath(ctx, 960, 560, 1.1); ctx.fill();
    const hot = Math.floor(st.f * 3) % 3;
    for (let i = 0; i < 3; i++) {
      const bx = [220, 700, 1240][i], by = [320, 260, 380][i];
      ctx.strokeStyle = i === hot ? 'rgba(232,178,58,0.95)' : 'rgba(140,150,170,0.5)';
      ctx.lineWidth = i === hot ? 9 : 4;
      ctx.strokeRect(bx, by, 380, 300);
    }
  }
  else if (st.shot === 4) {                                                              // and one account says: every lamp glowed red
    ctx.fillStyle = '#160f10'; ctx.fillRect(0, 0, W, H);
    drawToteBoard(ctx, 460, 260, 1000, 420, t, 18, true);
    waafGlow(ctx, 960, 470, 700, '214,106,96', 0.22 + 0.06 * Math.sin(t * 2.4));
  }
  else if (st.shot === 5) {                                                              // that is the table doing its job: full top-down, slow pull-back
    ctx.save(); ctx.translate(960, 540); const pz = lerp(1.15, 0.95, st.f); ctx.scale(pz, pz); ctx.translate(-960, -540);
    drawBigMap(ctx, 960, 540, 1, t, {});
    ctx.restore();
  }
  else {                                                                                 // the whole fight at once: six tracks, pulling back
    ctx.save(); ctx.translate(960, 540); const sc = lerp(1.12, 0.9, st.f); ctx.scale(sc, sc); ctx.translate(-960, -540);
    const tracks = [];
    for (let i = 0; i < 6; i++) tracks.push([1300 + (i % 3) * 110, 200 + i * 120, [640 - i * 30, 420 + i * 50], [240 - i * 40, 440 + i * 70]]);
    drawBigMap(ctx, 960, 540, 1, t, { tracks });
    ctx.restore();
  }
}
function drawSc11(ctx, cam, t) {                                                         // close: the counters lift, the wait, three beats, the rake, the chain, the table, the bunker today
  const st = shotAt(t), L = { zl: 1, sx: v => v, sy: v => v };
  if (st.shot === 0) {                                                                   // the raid ends: the counters lift away
    ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(300, 360, 1320, 500);
    ctx.strokeStyle = 'rgba(60,74,96,0.55)'; ctx.lineWidth = 2;
    for (let x = 300; x <= 1620; x += 110) { ctx.beginPath(); ctx.moveTo(x, 360); ctx.lineTo(x, 860); ctx.stroke(); }
    for (let y = 360; y <= 860; y += 100) { ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(1620, y); ctx.stroke(); }
    const lift = ramp(st.f, 0.1, 0.9);
    for (let i = 0; i < 12; i++) {
      const gx = 380 + hash(i * 7) * 1160, gy = 420 + hash(i * 11 + 3) * 380;
      ctx.globalAlpha = 1 - 0.8 * lift;
      mapCounter(ctx, gx, gy - 260 * lift, '#6a7284', 30);
    }
    ctx.globalAlpha = 1;
  }
  else if (st.shot === 1) {                                                              // the plotter waits, the headset rests on its hook
    waafRoom(ctx, '#2c3140', '#232836', '#3a3244');
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(1560, 440, 22, 0, Math.PI); ctx.stroke();
    drawHeadsetProp(ctx, 1560, 456, 0.85, t);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    plotterAt(ctx, L, 800, 880, t, 'stand', null, { f: 1.05 });
  }
  else if (st.shot === 2) {                                                              // three quick beats: the voice, the grid, the counter drops
    const b = st.f * 3;
    if (b < 1) {
      ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
      waafGlow(ctx, 960, 560, 620, '255,214,150', 0.12);
      ctx.globalAlpha = ramp(b, 0.1, 0.6);
      drawHeadsetProp(ctx, 960, 360, 1.8, t);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(232,178,58,0.9)'; ctx.lineWidth = 6; ctx.beginPath();
      for (let x = 0; x <= 700; x += 8) { const y = 660 + 30 * Math.sin(x * 0.045 + t * 7) * Math.sin(Math.PI * x / 700); x === 0 ? ctx.moveTo(610 + x, y) : ctx.lineTo(610 + x, y); }
      ctx.stroke();
    }
    else if (b < 2) { drawGridClose(ctx, t); }
    else {
      drawGridClose(ctx, t);
      const drop = ramp(b - 2, 0.1, 0.6);
      mapCounter(ctx, 842, lerp(140, 476, drop), CLK_COL[clockTri(t)], 52);
    }
  }
  else if (st.shot === 3) {                                                              // that was the job
    waafRoom(ctx, '#333a4a', '#283040', '#3a3244');
    ctx.fillStyle = '#4a3826'; ctx.fillRect(160, 600, 1600, 40);
    ctx.fillStyle = '#cfd6c4'; ctx.fillRect(200, 540, 1520, 62);
    const d = plotterAt(ctx, L, 780, 880, t, 'stand', null, { f: 1.05 });
    if (d && d.handR) {
      rakeFromHand(ctx, d.handR[0], d.handR[1], -0.3, 300);
      mapCounter(ctx, d.handR[0] + Math.cos(-0.3) * 300 + 12, d.handR[1] + Math.sin(-0.3) * 300 + 14, CLK_COL[clockTri(t)], 40);
    }
  }
  else if (st.shot === 4) { drawChain(ctx, t, 5); }
  else if (st.shot === 5) {                                                              // the uxbridge bunker still stands
    drawBunkerExterior(ctx, t, true);
  }
  else {                                                                                 // the original map, fixed to its table; visitors look down
    drawBunkerExterior(ctx, t, false);
    ctx.fillStyle = 'rgba(6,9,18,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3a3226'; ctx.fillRect(360, 340, 1200, 460);
    ctx.fillStyle = '#2a2418'; ctx.fillRect(360, 780, 1200, 20);
    ctx.save(); ctx.translate(960, 540); ctx.scale(0.62, 0.62); ctx.translate(-960, -540);
    drawBigMap(ctx, 960, 540, 1, t, {});
    ctx.restore();
    for (const vx of [620, 1300]) figure(ctx, L, vx, 900, PAL_CIV, POSE('stand'), { psi: 0, pitch: 0.45, gx: 0, gy: 0.5, blink: 0, fear: 0, smile: 0 }, t, { f: 1.0 });
  }
}
// @@DEPTH-SHOTS@@
const depth = require('../../depth.js');
const DBUF = depth.makeDepthBuffer();
const DEPTH_LOG = [], DEPTH_SEEN = {};
const PLANE_TABLE = { id: 'table', cx: 960, yFar: 530, yNear: 810, wFar: 1180, wNear: 1560 };
const PLANE_MAPT = { id: 'maptable', cx: 960, yFar: 300, yNear: 910, wFar: 1500, wNear: 1840 };
const PLANE_MAPIN = { id: 'map', cx: 960, yFar: 340, yNear: 870, wFar: 1330, wNear: 1700 };
const PLANE_HALL = { id: 'hallfloor', cx: 960, yFar: 640, yNear: 920, wFar: 900, wNear: 1500 };
const PLANE_HALLT = { id: 'halltable', cx: 960, yFar: 560, yNear: 760, wFar: 700, wNear: 1100 };
const PLANE_STAIR = { id: 'stair', cx: 960, yFar: 430, yNear: 920, wFar: 430, wNear: 950 };
const PLANE_FILTER = { id: 'filter', cx: 960, yFar: 610, yNear: 810, wFar: 940, wNear: 1300 };
const PLANE_TABLEC = { id: 'tableclose', cx: 960, yFar: 430, yNear: 880, wFar: 1480, wNear: 1800 };   // closer table for the top-down finger shot (conv 0.178)
const PLANE_TTL = { id: 'tableleft', cx: 530, yFar: 560, yNear: 840, wFar: 700, wNear: 940 };          // sc7.5 left half (conv 0.255)
const PLANE_TTR = { id: 'tableright', cx: 1390, yFar: 560, yNear: 840, wFar: 700, wNear: 940 };        // sc7.5 right half (conv 0.255)
const conv = P => +depth.planeConvergence(P).toFixed(3);
const shotCam = (t, st) => { const e = sm(st.f); return { zoom: 1 + 0.07 * e, x: (st.shot % 2 ? -30 : 30) * e, y: 4 * e }; };   // sm()-eased, not constant-velocity
const DEPTH_SHOTS = {};
function depthShot(sec, shot, fn) { (DEPTH_SHOTS[sec] = DEPTH_SHOTS[sec] || {})[shot] = fn; }
function depthWall(fctx, wall, wain) {                                                      // FAR-only room wall: paint above, dado below (no floor)
  fctx.fillStyle = wall; fctx.fillRect(0, 0, W, 560);
  fctx.fillStyle = wain; fctx.fillRect(0, 560, W, 130);
}
function tableRakeShot(db, t, st, o) {                                                      // ops-room table: projected surface, rake aimed at the projected counter
  const opt = o || {}, P = PLANE_TABLE;
  depth.beginFrame(db);
  depth.fillBackground(db, '#1c2438');
  const fctx = depth.layerCtx(db, depth.FAR);
  depthWall(fctx, opt.wall || '#2c3140', opt.wain || '#232836');
  if (opt.clock) sectorClockDial(fctx, opt.clock[0], opt.clock[1], opt.clock[2], t, { hot: clockTri(t) });
  if (opt.far) opt.far(fctx, t, st);                                                       // extra FAR props (headset on its hook, etc.)
  const mc = depth.layerCtx(db, depth.MID);
  depth.drawPlane(mc, P, '#cfd6c4', { cols: 12, rows: 6 });
  depth.drawPlaneLip(mc, P, 22, '#4a3826');
  const counters = opt.counters || [[opt.cu == null ? 0.62 + 0.04 * Math.sin(t * 0.7) : (typeof opt.cu === 'function' ? opt.cu(t, st) : opt.cu), opt.cv == null ? 0.6 : opt.cv, 40]];
  const pts = counters.map(c => depth.block3D(mc, P, c[0], c[1], CLK_COL[clockTri(t)], c[2] || 40));
  const nc = depth.layerCtx(db, depth.NEAR);
  let shadows = 0;
  (opt.figs || [[780, 880]]).forEach(([fx, fy], i) => {
    const d = plotterAt(nc, depth.IDENTITY_L, fx, fy, t + fx, 'stand', null, { f: 1.0 });
    depth.contactShadow(nc, fx, fy + 4, 46, 12); shadows++;
    if (opt.rake !== false && pts.length && i === 0 && d && d.handR) {
      const [tx, ty] = pts[0];
      const ang = Math.atan2(ty - d.handR[1], tx - d.handR[0]);
      const len = Math.hypot(tx - d.handR[0], ty - d.handR[1]);
      GUARDS.rakeGuard(len, 'sc' + st.sec + '.' + st.shot);
      rakeFromHand(nc, d.handR[0], d.handR[1], ang, len);
      TOUCH.push({ x: d.handR[0] + Math.cos(ang) * len, y: d.handR[1] + Math.sin(ang) * len, tx, ty, z: 1 });
    }
  });
  return { planes: [P], camTravel: 30, zoomTravel: 0.07, shadows };
}
let MAPCV = null;
function mapTableShot(db, t, st, o) {                                                       // the whole map table: wooden rim plane + perspective-mapped chart
  const opt = o || {};
  const MT = opt.heads ? { id: 'maptable', cx: 960, yFar: 260, yNear: 700, wFar: 1350, wNear: 1750 } : PLANE_MAPT;   // heads variant: table pushed back so the gallery heads clear the caption band (G3)
  const MIN = opt.heads ? { id: 'map', cx: 960, yFar: 300, yNear: 660, wFar: 1200, wNear: 1550 } : PLANE_MAPIN;
  depth.beginFrame(db);
  depth.fillBackground(db, '#12161f');
  const fctx = depth.layerCtx(db, depth.FAR);
  waafGlow(fctx, 960, 480, 800, '255,214,150', 0.10 + 0.02 * Math.sin(t * 1.1));
  const mc = depth.layerCtx(db, depth.MID);
  depth.drawPlane(mc, MT, '#3a2c1e');
  if (!MAPCV) MAPCV = canvasLib.createCanvas(1920, 1080);
  const sc = MAPCV.getContext('2d');
  sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, 1920, 1080);
  drawBigMap(sc, 960, 540, 1, t, { tracks: opt.tracks });
  depth.drawPlaneImage(mc, MIN, MAPCV, 60);
  depth.drawPlaneLip(mc, MT, 30, '#4a3826');
  for (let i = 0; i < 5; i++) depth.block3D(mc, MIN, 0.16 + i * 0.17, 0.3 + 0.14 * (i % 3), CLK_COL[i % 3], 30);
  const nc = depth.layerCtx(db, depth.NEAR);
  if (opt.heads) for (let i = 0; i < 4; i++) {                                              // the gallery looks down: heads in front of the raised near edge (y 700)
    const hx = 340 + i * 400 + 26 * Math.sin(t * 0.4 + i), dwn = 0.5 + 0.2 * Math.sin(t * 0.3 + i), hy = 750 + 26 * dwn;
    nc.fillStyle = '#3c4258'; nc.beginPath(); nc.ellipse(hx, hy, 74, 60, 0, 0, 6.283); nc.fill();
    nc.fillStyle = '#2e3346'; nc.beginPath(); nc.ellipse(hx, hy + 64, 92, 46, 0, Math.PI, 0); nc.fill();
    GUARDS.lowGeom('gallery heads', hx - 92, hy - 60, 184, 190);                         // G3: head+shoulder box, y ≈ 698-898, clear of 908-1028
  }
  nc.fillStyle = '#2a2018'; nc.fillRect(0, 1010, W, 70);                                    // near rail band (gallery side)
  return { planes: [MT, MIN], camTravel: 30, zoomTravel: 0.07, shadows: 5 };
}
function galleryShot(db, t, st, o) {                                                        // the gallery: floor + table below, controllers at the rail in front
  const civ = o && o.civ;
  depth.beginFrame(db);
  depth.fillBackground(db, '#241f1a');
  const fctx = depth.layerCtx(db, depth.FAR);
  depthWall(fctx, '#2a2436', '#221e2c');
  fctx.fillStyle = 'rgba(232,178,58,0.10)'; fctx.fillRect(120, 200, 1680, 380);
  fctx.strokeStyle = 'rgba(180,190,210,0.35)'; fctx.lineWidth = 8; fctx.strokeRect(120, 200, 1680, 380);
  const mc = depth.layerCtx(db, depth.MID);
  depth.drawPlane(mc, PLANE_HALL, '#38303e', { cols: 10, rows: 4, col: 'rgba(12,10,18,0.35)', lw: 3 });
  depth.drawPlane(mc, PLANE_HALLT, '#cfd6c4', { cols: 10, rows: 5 });
  depth.drawPlaneLip(mc, PLANE_HALLT, 20, '#4a3826');
  let shadows = 0;
  for (let i = 0; i < 6; i++) depth.block3D(mc, PLANE_HALLT, 0.15 + i * 0.14, 0.25 + 0.25 * (i % 3), CLK_COL[i % 3], 26);
  for (const x of [700, 1240]) {
    plotterAt(mc, depth.IDENTITY_L, x, 870, t + x, 'stand', null, { f: 0.95 });
    depth.contactShadow(mc, x, 874, 42, 11); shadows++;
  }
  const nc = depth.layerCtx(db, depth.NEAR);
  if (civ) {
    figure(nc, depth.IDENTITY_L, 860, 1010, PAL_CIV, POSE('stand'), { psi: 0, pitch: 0.4, gx: 0, gy: 0.5, blink: 0, fear: 0, smile: 0 }, t, { f: 0.95 });
    depth.contactShadow(nc, 860, 1014, 52, 13); shadows++;
  }
  else for (const x of [430, 1490]) {
    figure(nc, depth.IDENTITY_L, x, 1030, PAL_RAF, POSE('stand'), { psi: 0, pitch: 0.5, gx: 0, gy: 0.6, blink: blinkAmt(t), fear: 0, smile: 0 }, t + x, { f: 0.95 });
    depth.contactShadow(nc, x, 1034, 48, 12); shadows++;
  }
  const fc = depth.layerCtx(db, depth.FRONT);
  fc.fillStyle = '#4a3a26'; fc.fillRect(0, 990, W, 26);                                     // the rail, a real bar with thickness
  fc.fillStyle = '#3c2f1e'; fc.fillRect(0, 1016, W, 10);
  return { planes: [PLANE_HALL, PLANE_HALLT], camTravel: 30, zoomTravel: 0.07, shadows };
}
function stairShot(db, t, st) {                                                             // the stair down: projected steps, shift change walking the plane
  depth.beginFrame(db);
  depth.fillBackground(db, '#242a38');
  const fctx = depth.layerCtx(db, depth.FAR);
  let g = fctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, '#3a4254'); g.addColorStop(1, '#242a38');
  fctx.fillStyle = g; fctx.fillRect(0, 0, W, 700);
  const mc = depth.layerCtx(db, depth.MID);
  depth.drawPlane(mc, PLANE_STAIR, '#3a3244', { cols: 12, rows: 8, col: 'rgba(12,14,22,0.6)', lw: 4 });
  const nc = depth.layerCtx(db, depth.NEAR);
  let shadows = 0;
  [[0.08, 0.3], [0.5, 0.52], [0.92, 0.74]].forEach(([u, v], i) => {
    const [fx, fy] = depth.planeProj(PLANE_STAIR, u, v), k = depth.planeScale(PLANE_STAIR, v);
    if (i === 2) figure(nc, depth.IDENTITY_L, fx, fy, PAL_RAF, POSE('walk'), { psi: 0, pitch: 0, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { extra: { f: 1.1 * k, speed: 120, vx: 90, persp: 1 } });
    else plotterAt(nc, depth.IDENTITY_L, fx, fy, t + i * 1.3, 'walk', null, { extra: { f: 1.1 * k, speed: 120, vx: 90, armSwing: 0.6, persp: 1 } });
    depth.contactShadow(nc, fx, fy + 4, 40 * k + 10, 10); shadows++;
  });
  return { planes: [PLANE_STAIR], camTravel: 30, zoomTravel: 0.07, shadows };
}
function filterShot(db, t, st) {                                                            // the filter room: projected floor, three desks with slips and lamps
  depth.beginFrame(db);
  depth.fillBackground(db, '#3a4038');
  const fctx = depth.layerCtx(db, depth.FAR);
  depthWall(fctx, '#3a4038', '#2c3129');
  const mc = depth.layerCtx(db, depth.MID);
  depth.drawPlane(mc, PLANE_FILTER, '#463c30', { cols: 8, rows: 4, col: 'rgba(10,14,24,0.3)', lw: 3 });
  let shadows = 0;
  for (const u of [0.2, 0.5, 0.8]) {
    const [dx, dy] = depth.block3D(mc, PLANE_FILTER, u, 0.55, '#4a3826', 190);
    for (let i = 0; i < 3; i++) { mc.save(); mc.translate(dx - 120 + i * 72, dy - 68); mc.rotate(-0.06 + 0.03 * i); mc.fillStyle = '#e6ddc8'; mc.fillRect(-34, -22, 68, 44); mc.strokeStyle = 'rgba(60,50,30,0.5)'; mc.lineWidth = 2; mc.strokeRect(-34, -22, 68, 44); mc.restore(); }
    waafGlow(mc, dx, dy - 140, 150, '255,214,150', 0.3);
    mc.fillStyle = '#2a2e38'; mc.beginPath(); mc.arc(dx, dy - 100, 14, 0, 6.283); mc.fill();
  }
  const nc = depth.layerCtx(db, depth.NEAR);
  plotterAt(nc, depth.IDENTITY_L, 820, 900, t, 'stand', null, { f: 1.0 });
  depth.contactShadow(nc, 820, 904, 46, 12); shadows++;
  return { planes: [PLANE_FILTER], camTravel: 30, zoomTravel: 0.07, shadows };
}
let TTSRC = null;
function tableTopShot(db, t, st, o) {                                                       // a flat tabletop painting, projected onto a real plane (D5: same object, one geometry)
  const opt = o || {};
  depth.beginFrame(db);
  depth.fillBackground(db, opt.bg || '#12161f');
  const fctx = depth.layerCtx(db, depth.FAR);
  if (opt.wall) depthWall(fctx, opt.wall, opt.wain || '#2e2e26');
  if (opt.glow !== 0) waafGlow(fctx, opt.gx || 960, opt.gy || 470, opt.gr || 760, '255,214,150', opt.glow == null ? 0.10 + 0.02 * Math.sin(t * 1.3) : opt.glow);
  if (opt.far) opt.far(fctx, t, st);
  if (!TTSRC) TTSRC = canvasLib.createCanvas(1920, 1080);
  const sc = TTSRC.getContext('2d');
  sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, 1920, 1080);
  opt.draw(sc, t, st);
  const mc = depth.layerCtx(db, depth.MID);
  const planes = [];
  for (const srf of opt.surfaces) {
    depth.drawPlane(mc, srf.P, '#3a2c1e');
    depth.drawPlaneImage(mc, srf.P, TTSRC, 60, { src: srf.src });
    depth.drawPlaneLip(mc, srf.P, 26, '#4a3826');
    planes.push(srf.P);
  }
  const nc = depth.layerCtx(db, depth.NEAR);
  let shadows = 0;
  for (const fg of (opt.figs || [])) {
    plotterAt(nc, depth.IDENTITY_L, fg[0], fg[1], t + fg[0], fg[2] || 'stand', null, { f: fg[3] || 1.0 });
    depth.contactShadow(nc, fg[0], fg[1] + 4, 46, 12); shadows++;
  }
  if (opt.post) opt.post({ mc, nc, t, st });
  if (!opt.figs || !opt.figs.length) { nc.fillStyle = 'rgba(10,12,20,0.5)'; nc.fillRect(0, 1034, W, 46); }   // near foreground occluder keeps the 3-layer audit honest on empty-table shots
  return { planes, camTravel: 30, zoomTravel: 0.07, shadows };
}
const TTSRC_BIG = { x: 210, y: 130, w: 1500, h: 830 };                                      // the standard flat table rect (drawEmptyTableTop)
depthShot(0, 0, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: TTSRC_BIG }], draw: (sc2, tt) => drawEmptyTableTop(sc2, tt, 1.0) }));
depthShot(0, 1, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: TTSRC_BIG }], draw: (sc2, tt, s2) => {
  drawEmptyTableTop(sc2, tt, 1.06);
  const u = ramp(s2.f, 0.1, 0.5);
  sc2.globalAlpha = u; drawHeadsetProp(sc2, 960, 330, 1.6, tt); sc2.globalAlpha = 1;
  const wg = 0.5 + 0.5 * Math.sin(tt * 6);
  sc2.strokeStyle = `rgba(232,178,58,${(0.4 + 0.4 * wg).toFixed(2)})`; sc2.lineWidth = 6; sc2.beginPath();
  for (let x = 0; x <= 520; x += 8) { const y = 210 + 26 * Math.sin(x * 0.05 + tt * 6) * Math.sin(Math.PI * x / 520); x === 0 ? sc2.moveTo(700 + x, y) : sc2.lineTo(700 + x, y); }
  sc2.stroke();
  drawGridCloseMini(sc2, tt, s2.f);
} }));
depthShot(0, 3, (db, t, st) => tableRakeShot(db, t, st, { figs: [[760, 880]] }));
depthShot(0, 4, (db, t, st) => galleryShot(db, t, st, {}));                              // gallery wide down on the table, backs only
depthShot(1, 3, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: TTSRC_BIG }], draw: (sc2, tt, s2) => {
  drawEmptyTableTop(sc2, tt, 1.04);
  const drop = ramp(s2.f, 0.15, 0.55);
  mapCounter(sc2, 1150, lerp(240, 520, drop), CLK_COL[clockTri(tt)], 40);
  waafGlow(sc2, 1150, lerp(240, 520, drop), 90, '232,196,110', 0.35 * drop);
} }));
depthShot(4, 4, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: { x: 300, y: 420, w: 1320, h: 300 } }], draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(300, 420, 1320, 300);
  sc2.strokeStyle = 'rgba(60,74,96,0.55)'; sc2.lineWidth = 2;
  for (let x = 300; x <= 1620; x += 110) { sc2.beginPath(); sc2.moveTo(x, 420); sc2.lineTo(x, 720); sc2.stroke(); }
  const u = ramp(s2.f, 0.15, 0.6);
  for (let i = 0; i < 4; i++) {
    const x = 470 + i * 300, c0 = CLK_COL[i % 3], c1 = CLK_COL[(i + 1) % 3];
    const col = u < 0.5 ? c0 : c1;
    if (u > 0.4 && u < 0.6) waafGlow(sc2, x, 560, 60, '255,255,255', 0.5);
    mapCounter(sc2, x + 26 * Math.sin(i * 2 + tt), 560, col, 44);
  }
} }));
depthShot(4, 5, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: { x: 360, y: 380, w: 1200, h: 460 } }], draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(360, 380, 1200, 460);
  sc2.strokeStyle = 'rgba(60,74,96,0.55)'; sc2.lineWidth = 2;
  for (let x = 360; x <= 1560; x += 100) { sc2.beginPath(); sc2.moveTo(x, 380); sc2.lineTo(x, 840); sc2.stroke(); }
  for (let y = 380; y <= 840; y += 92) { sc2.beginPath(); sc2.moveTo(360, y); sc2.lineTo(1560, y); sc2.stroke(); }
  const p = ramp(s2.f, 0.05, 0.9);
  sc2.lineWidth = 8; sc2.lineCap = 'round';
  const segs = [[1360, 620, 1060, 560, 0], [1060, 560, 760, 500, 1], [760, 500, 470, 450, 2]];
  let rem = p * 3;
  for (const [x0, y0, x1, y1, ci] of segs) {
    const s3 = clamp(rem, 0, 1); rem -= 1;
    if (s3 <= 0) continue;
    sc2.strokeStyle = CLK_PALE[ci] + '0.95)';
    sc2.beginPath(); sc2.moveTo(x0, y0); sc2.lineTo(x0 + (x1 - x0) * s3, y0 + (y1 - y0) * s3); sc2.stroke();
    mapCounter(sc2, x0 + (x1 - x0) * s3, y0 + (y1 - y0) * s3, CLK_COL[ci], 30);
  }
} }));
depthShot(5, 2, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLEC, src: { x: 260, y: 180, w: 1400, h: 730 } }], glow: 0.13, draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(260, 180, 1400, 730);
  sc2.strokeStyle = 'rgba(60,74,96,0.6)'; sc2.lineWidth = 2.5;
  for (let x = 260; x <= 1660; x += 116) { sc2.beginPath(); sc2.moveTo(x, 180); sc2.lineTo(x, 910); sc2.stroke(); }
  for (let y = 180; y <= 910; y += 104) { sc2.beginPath(); sc2.moveTo(260, y); sc2.lineTo(1660, y); sc2.stroke(); }
  const gx = 260 + 4 * 116 + 58, gy = 180 + 3 * 104 + 52;
  const px = lerp(500, gx, ramp(s2.f, 0.1, 0.55)), py = lerp(1000, gy, ramp(s2.f, 0.1, 0.55));
  sc2.strokeStyle = '#2a3040'; sc2.lineWidth = 26; sc2.lineCap = 'round';
  sc2.beginPath(); sc2.moveTo(px - 90, py + 190); sc2.lineTo(px, py + 34); sc2.stroke();
  sc2.fillStyle = '#d8b090'; sc2.beginPath(); sc2.ellipse(px, py + 18, 20, 26, 0, 0, 6.283); sc2.fill();
  if (s2.f > 0.55) mapCounter(sc2, gx, gy - 44, CLK_COL[clockTri(tt)], 44);
} }));
depthShot(5, 5, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: { x: 340, y: 400, w: 1240, h: 420 } }], draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(340, 400, 1240, 420);
  sc2.strokeStyle = 'rgba(60,74,96,0.55)'; sc2.lineWidth = 2;
  for (let x = 340; x <= 1580; x += 103) { sc2.beginPath(); sc2.moveTo(x, 400); sc2.lineTo(x, 820); sc2.stroke(); }
  for (let y = 400; y <= 820; y += 84) { sc2.beginPath(); sc2.moveTo(340, y); sc2.lineTo(1580, y); sc2.stroke(); }
  const step = Math.min(5, Math.floor(s2.f * 6));
  sc2.lineWidth = 7; sc2.lineCap = 'round'; sc2.strokeStyle = CLK_PALE[clockTri(tt)] + '0.95)';
  sc2.beginPath(); sc2.moveTo(1460, 470);
  for (let k = 0; k <= step; k++) sc2.lineTo(1460 - k * 170, 470 + k * 62);
  sc2.stroke();
  for (let k = 1; k <= step; k++) mapCounter(sc2, 1460 - k * 170, 470 + k * 62, CLK_COL[clockTri(tt)], 30);
  mapCounter(sc2, 1460 - step * 170, 470 + step * 62, CLK_COL[clockTri(tt)], 38);
} }));
depthShot(5, 6, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: { x: 300, y: 380, w: 1320, h: 440 } }], far: (fc2, tt) => sectorClockDial(fc2, 260, 230, 110, tt, { hot: clockTri(tt) }), draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(300, 380, 1320, 440);
  sc2.strokeStyle = 'rgba(60,74,96,0.55)'; sc2.lineWidth = 2;
  for (let x = 300; x <= 1620; x += 110) { sc2.beginPath(); sc2.moveTo(x, 380); sc2.lineTo(x, 820); sc2.stroke(); }
  for (let y = 380; y <= 820; y += 88) { sc2.beginPath(); sc2.moveTo(300, y); sc2.lineTo(1620, y); sc2.stroke(); }
  const p = ramp(s2.f, 0.05, 0.85);
  sc2.strokeStyle = CLK_PALE[clockTri(tt)] + '0.95)'; sc2.lineWidth = 8; sc2.lineCap = 'round';
  sc2.beginPath(); sc2.moveTo(1520, 460); sc2.quadraticCurveTo(1050, 560, 1520 + (520 - 1520) * p, 460 + (740 - 460) * p); sc2.stroke();
  mapCounter(sc2, 1520 + (520 - 1520) * p, 460 + (740 - 460) * p, CLK_COL[clockTri(tt)], 34);
} }));
depthShot(8, 2, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: { x: 240, y: 340, w: 1440, h: 500 } }], draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(240, 340, 1440, 500);
  sc2.strokeStyle = 'rgba(60,74,96,0.5)'; sc2.lineWidth = 2;
  for (let x = 240; x <= 1680; x += 120) { sc2.beginPath(); sc2.moveTo(x, 340); sc2.lineTo(x, 840); sc2.stroke(); }
  for (let y = 340; y <= 840; y += 100) { sc2.beginPath(); sc2.moveTo(240, y); sc2.lineTo(1680, y); sc2.stroke(); }
  const n = Math.floor(clamp(s2.f * 1.6, 0, 1) * 26);
  for (let i = 0; i < n; i++) {
    const cx = 330 + hash(i * 7 + 1) * 1320, cy = 390 + hash(i * 13 + 5) * 420;
    mapCounter(sc2, cx, cy, CLK_COL[i % 3], 30);
    if (i % 4 === 0) { sc2.strokeStyle = CLK_PALE[i % 3] + '0.85)'; sc2.lineWidth = 5; sc2.beginPath(); sc2.moveTo(cx, cy); sc2.lineTo(cx - 90 - 40 * hash(i * 13 + 5), cy - 30 * hash(i * 7 + 1)); sc2.stroke(); }
  }
} }));
depthShot(8, 3, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: TTSRC_BIG }], draw: (sc2, tt) => drawEmptyTableTop(sc2, tt, 1.02) }));
depthShot(8, 5, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TTL, src: { x: 120, y: 360, w: 820, h: 480 } }, { P: PLANE_TTR, src: { x: 980, y: 360, w: 820, h: 480 } }], draw: (sc2, tt, s2) => {
  for (const ox of [120, 980]) {
    sc2.fillStyle = '#cfd6c4'; sc2.fillRect(ox, 360, 820, 480);
    sc2.strokeStyle = 'rgba(60,74,96,0.5)'; sc2.lineWidth = 2;
    for (let x = ox; x <= ox + 820; x += 82) { sc2.beginPath(); sc2.moveTo(x, 360); sc2.lineTo(x, 840); sc2.stroke(); }
    for (let y = 360; y <= 840; y += 96) { sc2.beginPath(); sc2.moveTo(ox, y); sc2.lineTo(ox + 820, y); sc2.stroke(); }
  }
  mapCounter(sc2, 500, 600, '#6a7284', 30);
  const n = Math.floor(s2.f * 18);
  for (let i = 0; i < n; i++) mapCounter(sc2, 1030 + hash(i * 3) * 720, 410 + hash(i * 5 + 2) * 380, CLK_COL[i % 3], 30);
} }));
depthShot(8, 6, (db, t, st) => tableRakeShot(db, t, st, { figs: [[800, 880]], far: (fc2, tt) => { fc2.strokeStyle = '#8a94a6'; fc2.lineWidth = 8; fc2.beginPath(); fc2.arc(1660, 452, 22, 0, Math.PI); fc2.stroke(); drawHeadsetProp(fc2, 1660, 468, 0.8, tt); } }));
depthShot(11, 0, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: { x: 300, y: 360, w: 1320, h: 500 } }], draw: (sc2, tt, s2) => {
  sc2.fillStyle = '#cfd6c4'; sc2.fillRect(300, 360, 1320, 500);
  sc2.strokeStyle = 'rgba(60,74,96,0.55)'; sc2.lineWidth = 2;
  for (let x = 300; x <= 1620; x += 110) { sc2.beginPath(); sc2.moveTo(x, 360); sc2.lineTo(x, 860); sc2.stroke(); }
  for (let y = 360; y <= 860; y += 100) { sc2.beginPath(); sc2.moveTo(300, y); sc2.lineTo(1620, y); sc2.stroke(); }
  const lift = ramp(s2.f, 0.1, 0.9);
  for (let i = 0; i < 12; i++) {
    const gx = 380 + hash(i * 7) * 1160, gy = 420 + hash(i * 11 + 3) * 380;
    sc2.globalAlpha = 1 - 0.8 * lift;
    mapCounter(sc2, gx, gy - 260 * lift, '#6a7284', 30);
  }
  sc2.globalAlpha = 1;
} }));
depthShot(11, 2, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: TTSRC_BIG }], glow: 0.12, draw: (sc2, tt, s2) => {
  const b = s2.f * 3;
  if (b < 1) {
    sc2.fillStyle = '#12161f'; sc2.fillRect(0, 0, W, H);
    waafGlow(sc2, 960, 560, 620, '255,214,150', 0.12);
    sc2.globalAlpha = ramp(b, 0.1, 0.6);
    drawHeadsetProp(sc2, 960, 360, 1.8, tt);
    sc2.globalAlpha = 1;
    sc2.strokeStyle = 'rgba(232,178,58,0.9)'; sc2.lineWidth = 6; sc2.beginPath();
    for (let x = 0; x <= 700; x += 8) { const y = 660 + 30 * Math.sin(x * 0.045 + tt * 7) * Math.sin(Math.PI * x / 700); x === 0 ? sc2.moveTo(610 + x, y) : sc2.lineTo(610 + x, y); }
    sc2.stroke();
  }
  else {
    drawGridClose(sc2, tt);
    if (b >= 2) {
      const drop = ramp(b - 2, 0.1, 0.6);
      sc2.save(); sc2.translate(960, 540); sc2.scale(1.9, 1.9); sc2.translate(-960, -620);
      mapCounter(sc2, 842, lerp(140, 476, drop), CLK_COL[clockTri(tt)], 52);
      sc2.restore();
    }
  }
} }));
depthShot(0, 2, (db, t, st) => tableTopShot(db, t, st, { surfaces: [{ P: PLANE_TABLE, src: TTSRC_BIG }], draw: (sc2, tt) => drawGridClose(sc2, tt) }));
depthShot(1, 5, (db, t, st) => tableRakeShot(db, t, st, { figs: [[620, 880]], cu: 0.42 + 0.04 * Math.sin(t * 0.7) }));   // counter pulled left so the rake stays inside arm reach (G7)
depthShot(3, 1, (db, t, st) => filterShot(db, t, st));                                   // reports go to the filter room
depthShot(5, 3, (db, t, st) => tableRakeShot(db, t, st, { figs: [[600, 880]], cu: (tt, s) => 0.28 + 0.16 * ramp(s.f, 0.5, 0.95) }));   // G7-safe counter travel
depthShot(6, 0, (db, t, st) => mapTableShot(db, t, st, {}));
depthShot(6, 1, (db, t, st) => mapTableShot(db, t, st, {}));
depthShot(6, 2, (db, t, st) => mapTableShot(db, t, st, { tracks: [[1200, 260, [700, 420], [300, 460]], [1360, 390, [660, 480], [240, 540]], [1300, 520, [620, 540], [180, 620]], [1420, 650, [580, 600], [120, 700]], [1240, 780, [540, 660], [60, 780]]] }));
depthShot(6, 5, (db, t, st) => mapTableShot(db, t, st, { heads: true }));
depthShot(7, 0, (db, t, st) => galleryShot(db, t, st, {}));
depthShot(8, 0, (db, t, st) => tableRakeShot(db, t, st, { wall: '#3a3a30', wain: '#2e2e26', figs: [[560, 872], [1360, 872]], rake: false, counters: [[0.68, 0.55, 34]] }));
depthShot(9, 0, (db, t, st) => stairShot(db, t, st));
depthShot(10, 1, (db, t, st) => galleryShot(db, t, st, { civ: true }));
depthShot(10, 5, (db, t, st) => mapTableShot(db, t, st, {}));                             // that is the table doing its job: full top-down pull-back
depthShot(11, 3, (db, t, st) => tableRakeShot(db, t, st, {}));
depthShot(11, 6, (db, t, st) => mapTableShot(db, t, st, { heads: true }));               // the original map: visitors' heads look down; end card rides shot 6
process.on('exit', () => { try { fs.writeFileSync(path.join(OUT, 'depth_report.json'), JSON.stringify({ mode: MODE, shots: DEPTH_LOG, coverage: GUARDS.coverageReport(DEPTH_SHOTS, SHOTF, AS, AE, DUR) }, null, 2)); } catch (e) {} });
// @@RENDERFRAME@@
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  GUARDS.LOW.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  const dfn = DEPTH_SHOTS[sec] && DEPTH_SHOTS[sec][st.shot];
  if (dfn) {
    depth.beginFrame(DBUF);
    const meta = dfn(DBUF, t, st);
    depth.composite(DBUF, ctx, shotCam(t, st), DEEP);
    const layersUsed = DBUF.layers.filter(l => l.used).length;
    const errs = depth.auditDepth(Object.assign({}, meta, { layersUsed, shot: 'sc' + sec + '.' + st.shot }));
    if (errs.length) throw new Error(errs.join('\n'));
    const dkey = 'sc' + sec + '.' + st.shot;
    if (!DEPTH_SEEN[dkey]) {
      DEPTH_SEEN[dkey] = 1;
      DEPTH_LOG.push({ shot: dkey, layers: layersUsed, camTravel: meta.camTravel || 0, zoomTravel: meta.zoomTravel || 0, planes: (meta.planes || []).map(p => ({ id: p.id, convergence: conv(p) })), contactShadows: meta.shadows || 0 });
    }
  }
  else {
    ctx.fillStyle = '#1c2438'; ctx.fillRect(0, 0, W, H);
    if (sec === 0) drawSc0(ctx, cam, t);
    else if (sec === 1) drawSc1(ctx, cam, t);
    else if (sec === 2) drawSc2(ctx, cam, t);
    else if (sec === 3) drawSc3(ctx, cam, t);
    else if (sec === 4) drawSc4(ctx, cam, t);
    else if (sec === 5) drawSc5(ctx, cam, t);
    else if (sec === 6) drawSc6(ctx, cam, t);
    else if (sec === 7) drawSc7(ctx, cam, t);
    else if (sec === 8) drawSc8(ctx, cam, t);
    else if (sec === 9) drawSc9(ctx, cam, t);
    else if (sec === 10) drawSc10(ctx, cam, t);
    else drawSc11(ctx, cam, t);
  }
  GUARDS.captionGuard(t);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const sx = (((hash(i) * 2300 + t * (22 + 160 * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.05 + 0.05 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 11) drawEndCardText(ctx, t);
  captions(ctx, t);
  const fo = ramp(t, DUR - 1.0, DUR); if (fo > 0) { ctx.fillStyle = `rgba(3,5,12,${fo})`; ctx.fillRect(0, 0, W, H); }
}
