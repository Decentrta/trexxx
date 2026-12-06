// @@SCENERY@@
// ── U-boat radio room: ONE world scale (figure 280 u = 1.7 m), desk, key, receivers, bunk, pipes ──
const DESK = { x0: -20, x1: 620, top: -150 };
const KEYB = { x0: 90, x1: 190, knob: [112, -212] };
const WALLI = { x: -1100, y: -1000, w: 2560, h: 1000 };
const BUNK = { x0: 760, x1: 1080, y0: -350, y1: -80 };
const MORSE_EV = [[0, 0, 0.4], [0, 1, 0.4], [3, 7, 0.3], [3, 8, 0.15], [3, 9, 0.25], [3, 10, 0.2], [9, 0, 0.4]];
function keyTap(t) { let m = 0; for (const [s, c, o] of MORSE_EV) m = Math.max(m, bump(t, cueT(s, c, o), cueT(s, c, o) + 1.4, 0.08)); return m; }
let SNAPC = null;
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
function fig(ctx, L, x, y, pal, pose, F, t, f) {
  const ff = f == null ? clamp(1.043 / Math.max(0.4, L.zl), 0.5, 2.2) : f;
  return figure(ctx, L, x, y, pal, pose, F, t, { f: ff });
}
function figAt(ctx, L, tx, ty, pal, pose, F, t, f) {                                     // snap handR onto a contact point
  if (!SNAPC) SNAPC = createCanvas(W, H);
  const sc = SNAPC.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
  const d0 = fig(sc, L, 0, 0, pal, pose, F, t, f);
  const x = tx - d0.handR[0], y = ty - d0.handR[1];
  if (!isFinite(x) || !isFinite(y)) throw new Error('figAt snap failed (NaN) at t=' + t.toFixed(2));
  const d = fig(ctx, L, x, y, pal, pose, F, t, f);
  TOUCH.push({ x: d.handR[0], y: d.handR[1], tx, ty, z: L.zl });
  return d;
}
const POSE = name => poseAt([[0, name, {}]], 0);
function rivets(ctx, x0, x1, y, n, z) { ctx.fillStyle = 'rgba(160,175,200,0.35)'; for (let i = 0; i < n; i++) { const rx = x0 + (i + 0.5) * (x1 - x0) / n; ctx.beginPath(); ctx.arc(rx, y, 3.5 * z, 0, 6.283); ctx.fill(); } }
function drawStool(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(x - 34), Y(-104), 68 * z, 12 * z);
  ctx.fillRect(S(x - 28), Y(-104), 9 * z, 104 * z);
  ctx.fillRect(S(x + 19), Y(-104), 9 * z, 104 * z);
  ctx.fillStyle = '#4a5162'; ctx.fillRect(S(x - 34), Y(-104), 68 * z, 5 * z);
}
function drawKey(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl, tap = keyTap(t);
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(KEYB.x0), Y(-186), (KEYB.x1 - KEYB.x0) * z, 36 * z);
  ctx.fillStyle = '#2c313e'; ctx.fillRect(S(KEYB.x0 + 4), Y(-186), (KEYB.x1 - KEYB.x0 - 8) * z, 8 * z);
  const ang = -0.16 + 0.12 * Math.sin(t * 26) * tap;
  const px = KEYB.x1 - 14, py = -196;
  const kx = px + Math.cos(Math.PI + ang) * 62, ky = py - Math.sin(ang) * 62;
  ctx.strokeStyle = '#9aa2b0'; ctx.lineWidth = 7 * z; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(S(px), Y(py)); ctx.lineTo(S(kx), Y(ky)); ctx.stroke();
  ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(S(px), Y(py), 8 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#151922'; ctx.beginPath(); ctx.arc(S(kx), Y(ky), 15 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#c8b028'; ctx.beginPath(); ctx.arc(S(kx), Y(ky), 4 * z, 0, 6.283); ctx.fill();
}
function drawReceiver(ctx, L, x0, w, h, t, live) {
  const S = L.sx, Y = L.sy, z = L.zl, x1 = x0 + w;
  ctx.fillStyle = '#232833'; ctx.fillRect(S(x0), Y(-150 - h), w * z, h * z);
  ctx.fillStyle = '#2c313e'; ctx.fillRect(S(x0), Y(-150 - h), w * z, 8 * z);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(x0), Y(-150 - h), w * z, h * z);
  const dcx = x0 + w * 0.38, dcy = -150 - h * 0.52, dr = Math.min(w, h) * 0.30;
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), dr * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = live > 0.02 ? '#ffb066' : '#8a94a6'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), dr * z, 0, 6.283); ctx.stroke();
  const na = -2.4 + (live > 0.02 ? 0.9 + 0.5 * Math.sin(t * 11) : 0.7);
  ctx.strokeStyle = live > 0.02 ? '#ff8a4c' : '#9aa2b0'; ctx.lineWidth = 3.5 * z;
  ctx.beginPath(); ctx.moveTo(S(dcx), Y(dcy)); ctx.lineTo(S(dcx + Math.cos(na) * dr * 0.82), Y(dcy + Math.sin(na) * dr * 0.82)); ctx.stroke();
  ctx.fillStyle = '#14181f';
  ctx.beginPath(); ctx.arc(S(x0 + w * 0.78), Y(dcy - dr * 0.5), 10 * z, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(S(x0 + w * 0.78), Y(dcy + dr * 0.7), 10 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1a1f29'; ctx.fillRect(S(x0 + w * 0.12), Y(-150 - h * 0.18), w * 0.76 * z, h * 0.09 * z);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i === 0 && live > 0.02 ? '#ffb066' : '#3a4150'; ctx.fillRect(S(x0 + 10 + i * 14), Y(-150 - h * 0.82), 8 * z, 8 * z); }
}
function drawTransmitter(ctx, L, x0, w, h, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(x0), Y(-150 - h), w * z, h * z);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(x0), Y(-150 - h), w * z, h * z);
  ctx.fillStyle = '#151922';
  for (let i = 0; i < 4; i++) ctx.fillRect(S(x0 + 12 + i * 16), Y(-150 - h * 0.75), 8 * z, h * 0.5 * z);
  const dcx = x0 + w * 0.72, dcy = -150 - h * 0.42;
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), w * 0.16 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2.5 * z; ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), w * 0.16 * z, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#2c313e'; ctx.fillRect(S(x0 + w * 0.16), Y(-150 - h * 0.14), w * 0.5 * z, 10 * z);
}
function drawHeadphones(ctx, L, d, t) {
  const S = L.sx, Y = L.sy, z = L.zl, [hx, hy] = d.head, r = 44;
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 9 * z;
  ctx.beginPath(); ctx.arc(S(hx), Y(hy) + 6 * z, r * z, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#2a2e38';
  ctx.beginPath(); ctx.arc(S(hx - r * 0.92), Y(hy) + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(S(hx + r * 0.92), Y(hy) + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(S(hx - r * 0.92), Y(hy) + 24 * z); ctx.quadraticCurveTo(S(hx - r - 30), Y(hy) + 130 * z, S(hx - r * 0.3), Y(hy) + 190 * z); ctx.stroke();
}
function drawRadioInt(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  let g = vgrad(ctx, Y(-1000), Y(0), ['#39404f', '#2b3140', '#1e2330'], '#2b3140');
  ctx.fillStyle = g; ctx.fillRect(0, Math.max(-2, Y(-1000)), W, Math.max(0, Math.min(H, Y(0)) - Math.max(-2, Y(-1000))));
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#3c3a36', '#282623', '#14120f'], '#2e2c29');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(12,10,8,0.5)'; ctx.lineWidth = 2;
  for (let x = -2400; x < 4400; x += 150) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x + 40), Y(0) + 300 * z); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(140,155,180,0.16)'; ctx.lineWidth = 2 * z;
  for (let y = -940; y < -100; y += 120) { ctx.beginPath(); ctx.moveTo(S(WALLI.x), Y(y)); ctx.lineTo(S(WALLI.x + WALLI.w), Y(y)); ctx.stroke(); }
  ctx.fillStyle = 'rgba(160,175,200,0.35)';
  for (let y = -880; y < -100; y += 120) rivets(ctx, WALLI.x + 20, WALLI.x + WALLI.w - 20, y, 26, z);
  ctx.strokeStyle = '#4a5162'; ctx.lineWidth = 14 * z;
  ctx.beginPath(); ctx.moveTo(S(-700), Y(-905)); ctx.lineTo(S(1300), Y(-905)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(-700), Y(-858)); ctx.lineTo(S(1300), Y(-858)); ctx.stroke();
  ctx.fillStyle = '#5a6272';
  ctx.fillRect(S(180), Y(-935), 26 * z, 60 * z); ctx.fillRect(S(940), Y(-888), 26 * z, 60 * z);
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), (BUNK.x1 - BUNK.x0) * z, 10 * z);
  ctx.fillStyle = '#4a4238'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 56 * z);
  ctx.fillStyle = '#5c5346'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 8 * z);
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z); ctx.fillRect(S(BUNK.x1 - 10), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z);
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(S(700), Y(-620), 62 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3.5 * z; ctx.beginPath(); ctx.arc(S(700), Y(-620), 62 * z, 0, 6.283); ctx.stroke();
  const na = -2.6 + 0.5 * Math.sin(t * 0.35);
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 4 * z;
  ctx.beginPath(); ctx.moveTo(S(700), Y(-620)); ctx.lineTo(S(700 + Math.cos(na) * 46), Y(-620 + Math.sin(na) * 46)); ctx.stroke();
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(S(240), Y(-150)); ctx.quadraticCurveTo(S(180), Y(-40), S(60), Y(-60)); ctx.stroke();
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(DESK.x0), Y(DESK.top), (DESK.x1 - DESK.x0) * z, 20 * z);
  ctx.fillStyle = '#33261a';
  ctx.fillRect(S(DESK.x0 + 12), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z); ctx.fillRect(S(DESK.x1 - 42), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(DESK.x0 + 46), Y(DESK.top - 4), 110 * z, 12 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.55)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(S(DESK.x0 + 52), Y(DESK.top - 4 + i * 3.4)); ctx.lineTo(S(DESK.x0 + 150), Y(DESK.top - 4 + i * 3.4)); ctx.stroke(); }
  drawReceiver(ctx, L, 240, 190, 200, t, keyTap(t));
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  glow(ctx, S(300), Y(-360), 260 * z, '255,190,110', 0.1);
}
function drawOperator(ctx, L, t) {
  const pal = keeperPal(t), pose = keeperPose(t), F = keeperFace(t);
  const tapping = pose.name === 'lever';
  let d;
  if (tapping) d = figAt(ctx, L, KEYB.knob[0], KEYB.knob[1], pal, pose, F, t);
  else d = fig(ctx, L, OPEX, 0, pal, pose, F, t);
  drawHeadphones(ctx, L, d, t);
}
// ── schematic helpers (screen-space) ──
function drawSchedBg(ctx) {
  ctx.fillStyle = DEEP ? '#0c1322' : '#152036'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,140,180,0.05)';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 96, W, 2);
}
function schBox(ctx, x, y, w, h, txt, t, a, fs) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); ctx.restore();
  if (txt) label(ctx, 'sbx' + x + y, txt, x + w / 2, y + h / 2, fs || 34, '#f4ecd8', a == null ? 1 : a, t, 'center');
}
function arrow(ctx, x0, y0, x1, y1, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const an = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an - 0.4) * 22, y1 - Math.sin(an - 0.4) * 22);
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an + 0.4) * 22, y1 - Math.sin(an + 0.4) * 22); ctx.stroke(); ctx.restore();
}
function schBoat(ctx, x, y, s, t, a, opts) {
  const o = opts || {};
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = '#3f4a63';
  ctx.beginPath(); ctx.moveTo(x - 130 * s, y); ctx.quadraticCurveTo(x - 60 * s, y + 46 * s, x + 60 * s, y + 46 * s);
  ctx.quadraticCurveTo(x + 140 * s, y + 30 * s, x + 150 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a566f'; ctx.fillRect(x - 30 * s, y - 60 * s, 70 * s, 60 * s);
  ctx.fillStyle = '#5a6880'; ctx.fillRect(x - 10 * s, y - 92 * s, 34 * s, 32 * s);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5 * s;
  if (o.mast !== false) { ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 60 * s); ctx.lineTo(x - 34 * s, y - 150 * s); ctx.stroke(); }
  if (o.loop) { ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.ellipse(x - 60 * s, y - 110 * s, 26 * s, 46 * s, 0.5, 0, 6.283); ctx.stroke(); }
  ctx.restore();
}
function drawEnigma(ctx, cx, cy, s, t, nrot, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = '#4a3826'; ctx.beginPath(); ctx.roundRect(-260, -170, 520, 340, 14); ctx.fill();
  ctx.fillStyle = '#3a2c1e'; ctx.beginPath(); ctx.roundRect(-260, -170, 520, 26, 14); ctx.fill();
  ctx.fillStyle = '#10141f'; ctx.fillRect(-220, -140, 440, 96);
  ctx.strokeStyle = '#2c313e'; ctx.lineWidth = 4; ctx.strokeRect(-220, -140, 440, 96);
  for (let i = 0; i < nrot; i++) {
    const rx = -160 + i * (320 / Math.max(1, nrot - 1)) - (nrot === 3 ? 0 : 160 / Math.max(1, nrot - 1)) * 0;
    ctx.fillStyle = '#2c313e'; ctx.beginPath(); ctx.arc(rx, -92, 34, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, -92, 34, 0, 6.283); ctx.stroke();
    const L = String.fromCharCode(65 + Math.floor(hash(i * 7 + Math.floor(t * 2)) * 26));
    ctx.fillStyle = '#ffd9a8'; ctx.font = 'bold 34px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(L, rx, -90);
  }
  ctx.fillStyle = '#1a1d26'; ctx.fillRect(-230, -28, 460, 62);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) {
    const kx = -207 + k * 46, ky = -8 + r * 26;
    ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(kx, ky, 9, 0, 6.283); ctx.fill();
    if (r === 1 && keyTap(t) > 0.02 && (k + Math.floor(t * 8)) % 7 === 0) { ctx.fillStyle = 'rgba(255,176,102,0.9)'; ctx.beginPath(); ctx.arc(kx, ky, 5, 0, 6.283); ctx.fill(); }
  }
  ctx.fillStyle = '#1a1d26'; ctx.fillRect(-230, 44, 460, 96);
  for (let k = 0; k < 10; k++) { ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(-207 + k * 46, 72, 10, 0, 6.283); ctx.fill(); }
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-207, 72); ctx.quadraticCurveTo(-120, 130, -69, 92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-161, 72); ctx.quadraticCurveTo(-40, 140, 70, 92); ctx.stroke();
  ctx.restore();
}
// ── schematics per section ──
function drawGapSchematic(ctx, t, f) {
  drawSchedBg(ctx);
  const a1 = bump(t, cueT(0, 2, 0), cueEnd(0, 3), 0.2), a2 = bump(t, cueT(0, 4, 0), cueEnd(0, 4), 0.2);
  label(ctx, 'gap0', 'HIS SIGNAL', 360, 380, 36, '#f4ecd8', a1, t, 'center');
  ctx.fillStyle = ORG; ctx.fillRect(560, 356, 300, 44);
  label(ctx, 'gap1', '20 SECONDS', 900, 378, 34, '#ffd9a8', a1, t, 'left');
  label(ctx, 'gap2', 'THE OLD DIRECTION FINDER', 360, 520, 36, '#f4ecd8', a1, t, 'center');
  ctx.fillStyle = '#5a6880'; ctx.fillRect(560, 496, 900, 44);
  label(ctx, 'gap3', 'ABOUT A MINUTE', 1500, 518, 34, '#c9d4e8', a1, t, 'left');
  label(ctx, 'gap4', 'THE PLAN: DIVE BEFORE THE FIX', 960, 700, 40, '#ffd9a8', bump(t, cueT(0, 2, 0), cueEnd(0, 3), 0.2), t, 'center');
  label(ctx, 'gap5', 'IT DID NOT HOLD', 960, 800, 40, '#ff8a4c', bump(t, cueT(0, 3, 0), cueEnd(0, 4), 0.2), t, 'center');
}
function drawQuestions(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.globalAlpha = 0.55;
  schBox(ctx, 260, 300, 300, 110, 'ANTENNA', t, 1);
  arrow(ctx, 570, 355, 680, 355, 1);
  schBox(ctx, 690, 300, 300, 110, 'RECEIVER', t, 1);
  arrow(ctx, 1000, 355, 1110, 355, 1);
  schBox(ctx, 1120, 300, 300, 110, 'THE OPERATOR', t, 1);
  ctx.globalAlpha = 1;
  schBoat(ctx, 1600, 940, 1.1, t, 0.35, { mast: false });
  label(ctx, 'qs1', 'THREE QUESTIONS ABOUT ONE JOB', 1310, 262, 40, '#f4ecd8', bump(t, cueT(1, 0, 0), cueEnd(1, 0), 0.2), t, 'center');
}
function drawScheduleS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 520); ctx.rotate(-0.02); ctx.fillRect(-430, -260, 860, 520); ctx.restore();
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const yy = 330 + i * 52; ctx.beginPath(); ctx.moveTo(580, yy); ctx.lineTo(1340, yy); ctx.stroke(); }
  const hi = clamp(Math.floor(f * 8), 0, 7);
  ctx.fillStyle = 'rgba(255,138,76,0.35)'; ctx.fillRect(580, 330 + hi * 52 - 12, 760, 46);
  label(ctx, 'sc1', 'BROADCASTS AT SET TIMES', 1310, 270, 40, '#f4ecd8', bump(t, cueT(2, 2, 0), cueEnd(2, 3), 0.2), t, 'center');
  label(ctx, 'sc2', 'HIGH FREQUENCY', 700, 260, 34, '#c9d4e8', bump(t, cueT(2, 2, 0), cueEnd(2, 3), 0.2), t, 'center');
  label(ctx, 'sc3', 'REPEATED ON VERY LOW FREQUENCY', 960, 840, 36, '#ffd9a8', bump(t, cueT(2, 3, 0), cueEnd(2, 5), 0.2), t, 'center');
  label(ctx, 'sc4', 'EVERY MESSAGE HAS A NUMBER \u2014 MISS ONE AND YOU KNOW', 960, 900, 32, '#c9d4e8', bump(t, cueT(2, 4, 0), cueEnd(2, 5), 0.2), t, 'center');
}
function drawDepthCross(ctx, t, f, mode) {
  drawSchedBg(ctx);
  const seaY = 520;
  ctx.fillStyle = 'rgba(38,58,96,0.55)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 40, seaY - 10, x + 80, seaY); ctx.stroke(); }
  schBox(ctx, 160, 320, 260, 100, 'HQ ASHORE', t, 1, 32);
  if (mode === 'surface') {
    schBoat(ctx, 1150, seaY, 1.4, t, 1);
    for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.55 - k * 0.15})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(290, 370, 240 + k * 90 + 14 * Math.sin(t * 5 + k), -0.7, 0.7); ctx.stroke(); }
    label(ctx, 'dc1', 'HIGH FREQUENCY \u00b7 ON THE SURFACE', 1330, 60, 40, '#f4ecd8', bump(t, cueT(2, 7, 0), cueEnd(2, 7), 0.2), t, 'center');
    label(ctx, 'dc2', 'THE SKY WAS NOT HIS TO CHOOSE', 500, 420, 36, '#c9d4e8', bump(t, cueT(2, 6, 0), cueEnd(2, 7), 0.2), t, 'center');
  } else {
    schBoat(ctx, 1150, 760, 1.4, t, 1, { mast: false, loop: true });
    for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(201,212,232,${0.5 - k * 0.13})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(290, 370, 300 + k * 130 + 16 * Math.sin(t * 3 + k), 0.75, 1.35); ctx.stroke(); }
    label(ctx, 'dc3', 'SUBMERGED \u00b7 THE LOW-FREQUENCY REPEAT', 1330, 60, 38, '#f4ecd8', bump(t, cueT(2, 8, 0), cueEnd(2, 9), 0.2), t, 'center');
    label(ctx, 'dc4', 'THROUGH A LOOP ANTENNA', 1150, 640, 34, '#ffd9a8', bump(t, cueT(2, 9, 0), cueEnd(2, 9), 0.2), t, 'center');
    label(ctx, 'dc5', 'THE DEPTH WAS SET BY THE DANGER', 960, 420, 36, '#c9d4e8', bump(t, cueT(2, 10, 0), cueEnd(2, 11), 0.2), t, 'center');
  }
}
function drawRoom38(ctx, t) {
  ctx.fillStyle = '#0c1322'; ctx.fillRect(0, 0, W, H);
  const L = layer(camAt(t), 1);
  ctx.save(); ctx.translate(0, 0);
  drawRadioInt(ctx, L, t);
  drawStool(ctx, L, OPEX);
  drawOperator(ctx, L, t);
  ctx.restore();
  ctx.fillStyle = 'rgba(6,9,18,0.35)'; ctx.fillRect(0, 0, W, H);
  const gx = 900, gy = 420;
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(gx - 34, gy - 170, 68, 340);
  ctx.fillStyle = '#c8482c'; ctx.fillRect(gx - 8, gy + 130, 16, -250 * 0.92);
  ctx.beginPath(); ctx.arc(gx, gy + 140, 22, 0, 6.283); ctx.fill();
  label(ctx, 'r38', 'IN THE RADIO ROOM', gx + 100, gy - 290, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'r38b', 'NEVER BELOW 38 \u00b0C', gx + 100, gy + 360, 44, '#ff8a4c', 1, t, 'center');
}
function drawShortBookS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(760, 520); ctx.rotate(-0.03); ctx.fillRect(-260, -320, 520, 640); ctx.restore();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(800, 220, 780, 600);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(850, 280 + i * 60); ctx.lineTo(1240, 280 + i * 60); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(1300, 268 + i * 60, 150, 20); }
  arrow(ctx, 1250, 400, 1295, 400, 1);
  label(ctx, 'sb2', 'COMMON PHRASES \u2192 A SHORT CODE', 960, 890, 36, '#c9d4e8', bump(t, cueT(3, 0, 0), cueEnd(3, 1), 0.2), t, 'center');
  const a2 = bump(t, cueT(3, 2, 0), cueEnd(3, 3), 0.2);
  ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(260, 700, 560, 130); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(260, 700, 560, 130);
  label(ctx, 'sb3', 'WEATHER REPORTS', 540, 740, 32, '#f4ecd8', a2, t, 'center');
  label(ctx, 'sb4', 'A SHORT CODE OF THEIR OWN', 540, 790, 32, '#ffd9a8', a2, t, 'center');
}
function drawSaidFrom(ctx, t, f) {
  drawSchedBg(ctx);
  schBox(ctx, 200, 300, 640, 360, null, t, 1);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(250, 360, 380, 200);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(280, 400 + i * 34); ctx.lineTo(600, 400 + i * 34); ctx.stroke(); }
  drawEnigma(ctx, 720, 480, 0.42, t, 3, 1);
  label(ctx, 'sf1', 'ENIGMA PROTECTED WHAT IT SAID', 520, 720, 38, '#f4ecd8', bump(t, cueT(3, 5, 0), cueEnd(3, 6), 0.2), t, 'center');
  schBox(ctx, 1080, 300, 640, 360, null, t, 1);
  schBoat(ctx, 1400, 600, 1.2, t, 1);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1380, 470); ctx.lineTo(1620, 360); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, 'sf2', 'THE SHORT CODE PROTECTED WHERE IT CAME FROM', 1400, 810, 36, '#ffd9a8', bump(t, cueT(3, 6, 0), cueEnd(3, 6), 0.2), t, 'center');
  label(ctx, 'sf3', 'GONE BEFORE A BEARING', 960, 260, 44, '#ff8a4c', bump(t, cueT(3, 7, 0), cueEnd(3, 8), 0.2), t, 'center');
}
function drawFolderS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    ctx.fillStyle = '#6a4a34'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-420, -300, 840, 600); ctx.restore();
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(600, 300, 720, 480);
    ctx.fillStyle = 'rgba(60,60,80,0.35)'; for (let i = 0; i < 8; i++) ctx.fillRect(640, 340 + i * 52, 640, 8);
    label(ctx, 'fd2', 'TAKEN WHEN U-505 WAS TAKEN', 960, 880, 34, '#c9d4e8', 1, t, 'center');
  } else if (shot === 1) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(360, 380, 1200, 300);
    ctx.fillStyle = '#5a6880'; ctx.fillRect(460, 500, 1000, 26);
    ctx.fillStyle = '#c8482c'; ctx.fillRect(460, 500, 560, 26);
    label(ctx, 'fd3', '8 JANUARY', 460, 580, 34, '#f4ecd8', 1, t, 'center');
    label(ctx, 'fd4', '18 FEBRUARY', 1460, 580, 34, '#f4ecd8', 1, t, 'center');
    label(ctx, 'fd5', 'TYPED PAGES \u00b7 ONE COVERED SPAN', 960, 300, 40, '#f4ecd8', 1, t, 'center');
  } else if (shot === 2) {
    for (let i = 0; i < 14; i++) { const px = 500 + hash(i) * 900, py = 260 + hash(i + 30) * 480, rot = (hash(i + 9) - 0.5) * 0.7; ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.fillStyle = i % 3 ? '#e8e2d2' : '#f4efe2'; ctx.fillRect(-110, -34, 220, 68); ctx.fillStyle = 'rgba(60,60,80,0.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(-90, -18 + k * 18, 180, 5); ctx.restore(); }
    label(ctx, 'fd7', 'THE NAVY\u2019S OWN DESCRIPTION', 960, 900, 34, '#c9d4e8', 1, t, 'center');
  } else if (shot === 3) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(560, 260, 800, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(600, 330 + i * 64); ctx.lineTo(1320, 330 + i * 64); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(1180, 306 + i * 64, 110, 18); ctx.fillStyle = '#5a6880'; ctx.fillRect(640, 306 + i * 64, 200, 18); }
  } else if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(560, 260, 800, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(600, 340 + i * 70); ctx.lineTo(1320, 340 + i * 70); ctx.stroke(); }
    label(ctx, 'fd10', 'LONG-WAVE TRANSMITTERS', 620, 900, 34, '#c9d4e8', 1, t, 'left');
    label(ctx, 'fd11', 'THE U-BOAT CIRCUITS', 1300, 900, 34, '#c9d4e8', 1, t, 'left');
    const names = ['ATLANTIC', 'AFRICA', 'DIANA', 'IRELAND'];
    names.forEach((nm, i) => label(ctx, 'fdn' + i, nm, 700 + i * 180, 430 + (i % 2) * 180, 34, '#ffd9a8', bump(t, cueT(4, 6, 0), cueEnd(4, 6), 0.2), t, 'center'));
  } else {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 520); ctx.rotate(0.015); ctx.fillRect(-420, -280, 840, 560); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(620, 340 + i * 58); ctx.lineTo(1300, 340 + i * 58); ctx.stroke(); }
    label(ctx, 'fd12', 'WRITTEN INSTRUCTIONS \u00b7 RADIO PERSONNEL', 960, 290, 38, '#f4ecd8', 1, t, 'center');
    label(ctx, 'fd13', 'A TRADE RUN ON TIMETABLES, FORMS AND INSTRUCTIONS', 960, 890, 34, '#ffd9a8', bump(t, cueT(4, 8, 0), cueEnd(4, 8), 0.2), t, 'center');
  }
}
function drawLoopDF(ctx, t, f) {
  drawSchedBg(ctx);
  schBoat(ctx, 1350, 850, 1.3, t, 1);
  const ang = -0.9 + 0.55 * Math.sin(t * 0.5);
  ctx.save(); ctx.translate(760, 520); ctx.rotate(ang);
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, 0, 60, 190, 0, 0, 6.283); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,138,76,0.8)'; ctx.lineWidth = 6; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(760, 520); ctx.lineTo(760 + Math.cos(ang - 1.5708) * 640, 520 + Math.sin(ang - 1.5708) * 640); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, 'ld2', 'ABOUT A MINUTE OR MORE FOR ONE BEARING', 960, 900, 38, '#ffd9a8', bump(t, cueT(5, 1, 0), cueEnd(5, 1), 0.2), t, 'center');
}
function drawHuffDuffS(ctx, t, f) {
  drawSchedBg(ctx);
  const cx = 960, cy = 500, r = 300;
  ctx.fillStyle = '#0a0e18'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,148,166,0.5)'; ctx.lineWidth = 2;
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, r * k / 4, 0, 6.283); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  const ba = -2.1;
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  const bl = r * ramp(f, 0.05, 0.25);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ba) * bl, cy + Math.sin(ba) * bl); ctx.stroke();
  ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.arc(cx + Math.cos(ba) * r * 0.9, cy + Math.sin(ba) * r * 0.9, 12, 0, 6.283); ctx.fill();
  label(ctx, 'hd2', 'ALMOST AT ONCE', 960, 880, 44, '#ff8a4c', bump(t, cueT(5, 3, 0), cueEnd(5, 3), 0.2), t, 'center');
}
function drawConvoyHunt(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 6; i++) { const px = 420 + (i % 3) * 180, py = 380 + Math.floor(i / 3) * 160; schBoat(ctx, px, py, 0.62, t, 1, { mast: false }); }
  schBoat(ctx, 1180, 420, 0.95, t, 1, { mast: false });
  ctx.fillStyle = '#ffd9a8'; ctx.fillRect(1140, 320, 80, 30);
  label(ctx, 'ch1', 'CONVOY', 1150, 160, 38, '#c9d4e8', 1, t, 'center');
  label(ctx, 'ch2', 'ESCORT WITH HUFF-DUFF', 1180, 270, 34, '#f4ecd8', bump(t, cueT(5, 4, 0), cueEnd(5, 4), 0.2), t, 'center');
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1180, 400); ctx.lineTo(1620, 720); ctx.stroke(); ctx.setLineDash([]);
  schBoat(ctx, 1650, 780, 0.9, t, 1);
  label(ctx, 'ch3', 'A BEARING COULD SEND HUNTERS THIS WAY', 1240, 620, 36, '#ffd9a8', bump(t, cueT(5, 5, 0), cueEnd(5, 5), 0.2), t, 'center');
}
function drawRadarSonar(ctx, t, f) {
  drawSchedBg(ctx);
  const seaY = 540;
  ctx.fillStyle = 'rgba(38,58,96,0.45)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  schBoat(ctx, 560, seaY, 1.2, t, 1);
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.5 - k * 0.14})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(560, seaY - 100, 180 + k * 90 + 12 * Math.sin(t * 6 + k), -2.6, -0.5); ctx.stroke(); }
  schBoat(ctx, 1380, 840, 1.2, t, 1, { mast: false });
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(201,212,232,${0.5 - k * 0.14})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1380, 700, 160 + k * 90 + 12 * Math.sin(t * 4 + k), 0.5, 2.6); ctx.stroke(); }
  label(ctx, 'rs1', 'ON THE SURFACE: RADAR', 560, 300, 40, '#f4ecd8', bump(t, cueT(5, 6, 0), cueEnd(5, 6), 0.2), t, 'center');
  label(ctx, 'rs2', 'UNDERWATER: SONAR', 1380, 950, 40, '#c9d4e8', bump(t, cueT(5, 7, 0), cueEnd(5, 7), 0.2), t, 'center');
}
function drawTooLong(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = ORG; ctx.fillRect(360, 380, 340, 46);
  label(ctx, 'tl1', '20 SECONDS ON THE AIR', 360, 340, 36, '#f4ecd8', 1, t, 'left');
  ctx.fillStyle = '#5a6880'; ctx.fillRect(360, 560, 1180, 46);
  label(ctx, 'tl2', 'A HUNTER ONLY NEEDED A BEARING', 360, 520, 36, '#c9d4e8', 1, t, 'left');
  label(ctx, 'tl3', 'STILL FAR TOO LONG', 960, 720, 48, '#ff8a4c', bump(t, cueT(5, 8, 0), cueEnd(5, 8), 0.2), t, 'center');
}
function drawKurtS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  drawEnigma(ctx, 960, 520, 1.15, t, 4, 1);
  ctx.fillStyle = '#20242e'; ctx.fillRect(620, 700, 680, 60);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(620, 700, 680, 60);
  label(ctx, 'kt2', 'IN UNDER HALF A SECOND', 960, 820, 44, '#ffd9a8', bump(t, cueT(5, 9, 0), cueEnd(5, 9), 0.2), t, 'center');
  if (shot === 6) {
    label(ctx, 'kt3', 'TESTED FROM AUGUST 1944', 560, 900, 34, '#c9d4e8', bump(t, cueT(5, 10, 0), cueEnd(5, 11), 0.2), t, 'center');
    label(ctx, 'kt4', 'NOT IN SERVICE WHEN THE WAR ENDED', 1360, 900, 34, '#c9d4e8', bump(t, cueT(5, 11, 0), cueEnd(5, 11), 0.2), t, 'center');
  }
}
function drawConvoyS(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 8; i++) { const px = 380 + (i % 4) * 200, py = 360 + Math.floor(i / 4) * 170; schBoat(ctx, px, py, 0.6, t, 1, { mast: false }); }
  schBoat(ctx, 1500, 700, 1.05, t, 1);
  label(ctx, 'cv2', 'U-110', 1500, 560, 38, '#ffd9a8', 1, t, 'center');
  label(ctx, 'cv3', '9 MAY 1941', 960, 900, 40, '#f4ecd8', bump(t, cueT(6, 0, 0), cueEnd(6, 0), 0.2), t, 'center');
  label(ctx, 'cv4', 'HER COMMANDER: FRITZ-JULIUS LEMP', 960, 960, 32, '#c9d4e8', bump(t, cueT(6, 1, 0), cueEnd(6, 1), 0.2), t, 'center');
}
function drawBoardingS(ctx, t, f) {
  drawSchedBg(ctx);
  schBoat(ctx, 620, 520, 1.35, t, 1);
  schBoat(ctx, 1300, 560, 1.1, t, 1);
  arrow(ctx, 760, 460, 1180, 480, 1);
  drawEnigma(ctx, 970, 380, 0.34, t, 3, 1);
  ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(970, 300); ctx.rotate(-0.06); ctx.fillRect(-90, -60, 180, 120); ctx.restore();
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(910, 280 + i * 24); ctx.lineTo(1030, 280 + i * 24); ctx.stroke(); }
  label(ctx, 'bd2', 'AN ENIGMA MACHINE AND THE SHORT SIGNAL BOOK', 960, 900, 36, '#ffd9a8', bump(t, cueT(6, 3, 0), cueEnd(6, 3), 0.2), t, 'center');
}
function drawObjectsS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 40);
  ctx.fillStyle = '#33261a'; ctx.fillRect(380, 600, 30, 300); ctx.fillRect(1510, 600, 30, 300);
  drawEnigma(ctx, 760, 430, 0.62, t, 3, 1);
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(1260, 480); ctx.rotate(-0.05); ctx.fillRect(-170, -210, 340, 420); ctx.restore();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1150, 340, 220, 300);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(1180, 380 + i * 40); ctx.lineTo(1340, 380 + i * 40); ctx.stroke(); }
  label(ctx, 'ob2', 'IT HELPED SOLVE PART OF THE NAVY\u2019S CIPHER', 960, 890, 34, '#c9d4e8', bump(t, cueT(6, 8, 0), cueEnd(6, 9), 0.2), t, 'center');
}
function drawSharkS(ctx, t, f) {
  drawSchedBg(ctx);
  drawEnigma(ctx, 700, 480, 0.95, t, 4, 1);
  ctx.strokeStyle = '#5a6880'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1080, 480); ctx.lineTo(1760, 480); ctx.stroke();
  ctx.strokeStyle = '#2a3140'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1080, 480); ctx.lineTo(1560, 480); ctx.stroke();
  label(ctx, 'sh3', 'BLACKED OUT', 1300, 420, 34, '#ff8a4c', bump(t, cueT(6, 12, 0), cueEnd(6, 12), 0.2), t, 'center');
  label(ctx, 'sh4', 'KEY SHEETS FROM U-559', 1660, 420, 30, '#ffd9a8', bump(t, cueT(6, 13, 0), cueEnd(6, 13), 0.2), t, 'center');
  label(ctx, 'sh5', '30 OCTOBER', 1660, 540, 32, '#c9d4e8', bump(t, cueT(6, 13, 0), cueEnd(6, 13), 0.2), t, 'center');
}
function drawU505S(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.strokeStyle = '#5a6880'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1250, 200); ctx.quadraticCurveTo(1400, 420, 1300, 700); ctx.quadraticCurveTo(1240, 880, 1320, 1000); ctx.stroke();
  label(ctx, 'u1', 'WESTERN SAHARA', 1420, 440, 32, '#c9d4e8', 1, t, 'left');
  const px = 700, py = 560;
  schBoat(ctx, px, py, 1.5, t, 1);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 5; ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.arc(px, py, 210, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, 'u2', 'ABOUT 150 MILES OFF THE COAST', px, py + 300, 34, '#ffd9a8', bump(t, cueT(6, 15, 0), cueEnd(6, 15), 0.2), t, 'center');
  drawEnigma(ctx, 1150, 850, 0.4, t, 3, bump(t, cueT(6, 17, 0), cueEnd(6, 17), 0.2));
  label(ctx, 'u4', 'ROTORS \u00b7 CODEBOOKS \u00b7 RADIO EQUIPMENT', 1150, 640, 30, '#c9d4e8', bump(t, cueT(6, 17, 0), cueEnd(6, 17), 0.2), t, 'center');
}
function drawNumbersS(ctx, t, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    ctx.font = 'bold 220px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('57', 960, 420);
    label(ctx, 'n1', 'U-BOATS AT THE START OF THE WAR', 960, 610, 40, '#c9d4e8', 1, t, 'center');
    label(ctx, 'n2', 'KARL D\u00d6NITZ WANTED AT LEAST 300', 960, 720, 40, '#f4ecd8', bump(t, cueT(7, 1, 0), cueEnd(7, 1), 0.2), t, 'center');
  } else {
    ctx.font = 'bold 200px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('ABOUT 700', 960, 380);
    label(ctx, 'n3', 'U-BOATS LOST \u00b7 ONE ESTIMATE', 960, 560, 40, '#c9d4e8', 1, t, 'center');
    ctx.font = 'bold 130px CapFont';
    ctx.fillStyle = '#c9d4e8'; ctx.fillText('ABOUT 30,000', 960, 740);
    label(ctx, 'n4', 'CREWMEN WENT DOWN WITH THEM', 960, 870, 40, '#f4ecd8', 1, t, 'center');
  }
}
function drawDiaryS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-380, -260, 760, 520); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(680, 400 + i * 60); ctx.lineTo(1240, 400 + i * 60); ctx.stroke(); }
    label(ctx, 'd5', 'THE LAST ENTRY', 960, 60, 40, '#f4ecd8', 1, t, 'center');
    label(ctx, 'd6', '4 JUNE 1944 \u2014 THE DAY THE BOAT WAS CAPTURED', 960, 890, 36, '#ffd9a8', 1, t, 'center');
    return;
  }
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(960, 560); ctx.rotate(-0.02); ctx.fillRect(-420, -300, 840, 600); ctx.restore();
  ctx.fillStyle = '#f0ead8'; ctx.fillRect(580, 300, 380, 500); ctx.fillRect(960, 300, 380, 500);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(960, 300); ctx.lineTo(960, 800); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const wob = Math.sin(t * 1.3 + i) * 4;
    ctx.beginPath(); ctx.moveTo(610, 350 + i * 56); ctx.quadraticCurveTo(770, 344 + i * 56 + wob, 930, 350 + i * 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(990, 350 + i * 56); ctx.quadraticCurveTo(1150, 344 + i * 56 - wob, 1310, 350 + i * 56); ctx.stroke();
  }
  if (shot === 0) {
    label(ctx, 'd1', 'A DIARY \u2014 KEPT AGAINST THE RULES', 960, 60, 40, '#f4ecd8', 1, t, 'center');
  } else if (shot === 1) {
    label(ctx, 'd2', 'FOUND ON U-505', 960, 60, 40, '#f4ecd8', 1, t, 'center');
    label(ctx, 'd3', '16 MARCH \u2013 4 JUNE 1944', 960, 890, 36, '#c9d4e8', bump(t, cueT(8, 4, 0), cueEnd(8, 5), 0.2), t, 'center');
  } else if (shot === 2) {
    label(ctx, 'd4', 'IT RECORDS RATIONS CUT', 960, 60, 40, '#f4ecd8', 1, t, 'center');
  } else {
    label(ctx, 'd7', 'IT RECORDS THE SMALL THINGS', 960, 140, 40, '#f4ecd8', 1, t, 'center');
  }
}
function drawSeaAir(ctx, t, f) {
  drawSchedBg(ctx);
  const seaY = 560;
  ctx.fillStyle = 'rgba(38,58,96,0.5)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 60; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 45, seaY - 12, x + 90, seaY); ctx.stroke(); }
  schBoat(ctx, 620, 760, 1.5, t, 1, { mast: false });
  label(ctx, 'sa1', 'HIDDEN BY THE SEA', 620, 830, 40, '#c9d4e8', bump(t, cueT(9, 4, 0), cueEnd(9, 4), 0.2), t, 'center');
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.5 - k * 0.13})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1420, 260, 150 + k * 90 + 12 * Math.sin(t * 5 + k), 0.6, 2.5); ctx.stroke(); }
  label(ctx, 'sa2', 'GIVEN AWAY BY THE AIR', 1420, 60, 40, '#ffd9a8', bump(t, cueT(9, 4, 0), cueEnd(9, 4), 0.2), t, 'center');
  label(ctx, 'sa3', 'THE WHOLE JOB LIVED IN THE GAP BETWEEN THE TWO', 960, 350, 36, '#f4ecd8', bump(t, cueT(9, 5, 0), cueEnd(9, 5), 0.2), t, 'center');
}
// ── scene dispatch ──
function drawSc0(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot === 1) { drawGapSchematic(ctx, t, shotAt(t).f); return; }
  const L = layer(cam, 1);
  drawRadioInt(ctx, L, t);
  drawStool(ctx, L, OPEX);
  drawOperator(ctx, L, t);
}
function drawSc1(ctx, cam, t) { drawQuestions(ctx, t, shotAt(t).f); }
function drawSc2(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
  else if (shot === 1) drawScheduleS(ctx, t, f);
  else if (shot === 2) drawDepthCross(ctx, t, f, 'surface');
  else if (shot === 3) drawDepthCross(ctx, t, f, 'submerged');
  else drawRoom38(ctx, t);
}
function drawSc3(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0 || shot === 1) drawShortBookS(ctx, t, f);
  else if (shot === 2) drawSaidFrom(ctx, t, f);
  else { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
}
function drawSc4(ctx, cam, t) { drawFolderS(ctx, t, shotAt(t).f, shotAt(t).shot); }
function drawSc5(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawLoopDF(ctx, t, f);
  else if (shot === 1) drawHuffDuffS(ctx, t, f);
  else if (shot === 2) drawConvoyHunt(ctx, t, f);
  else if (shot === 3) drawRadarSonar(ctx, t, f);
  else if (shot === 4) drawTooLong(ctx, t, f);
  else if (shot === 5 || shot === 6) drawKurtS(ctx, t, f, shot);
  else { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
}
function drawSc6(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawConvoyS(ctx, t, f);
  else if (shot === 1) drawBoardingS(ctx, t, f);
  else if (shot === 2) { /* black window: captions only */ }
  else if (shot === 3) drawObjectsS(ctx, t, f);
  else if (shot === 4) drawSharkS(ctx, t, f);
  else if (shot === 5) drawSharkS(ctx, t, f);
  else drawU505S(ctx, t, f);
}
function drawSc7(ctx, cam, t) { drawNumbersS(ctx, t, shotAt(t).shot); }
function drawSc8(ctx, cam, t) { drawDiaryS(ctx, t, shotAt(t).f, shotAt(t).shot); }
function drawSc9(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 1) drawSeaAir(ctx, t, f);
  else if (shot === 3) { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); ctx.fillStyle = 'rgba(6,9,18,0.55)'; ctx.fillRect(0, 0, W, H); }
  else { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
}
// @@RENDERFRAME@@
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (isBlack(t)) {
    ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
    overlays(ctx, t);
    captions(ctx, t);
    return;
  }
  if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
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
  else drawSc9(ctx, cam, t);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const sx = (((hash(i) * 2300 + t * (22 + 160 * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.05 + 0.05 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 9) drawEndCardText(ctx, t);
  captions(ctx, t);
  const fo = ramp(t, DUR - 1.0, DUR); if (fo > 0) { ctx.fillStyle = `rgba(3,5,12,${fo})`; ctx.fillRect(0, 0, W, H); }
}
