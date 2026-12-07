// @@SCENERY@@
// ── U-boat radio room: ONE world scale (figure 280 u = 1.7 m), desk, key, receivers, bunk, pipes ──
const DESK = { x0: -20, x1: 620, top: -150 };
const KEYB = { x0: 90, x1: 190, knob: [112, -212] };
const WALLI = { x: -1100, y: -1000, w: 2560, h: 1000 };
const BUNK = { x0: 760, x1: 1080, y0: -350, y1: -80 };
const MORSE_EV = [[0, 0, 0.4], [0, 1, 0.4], [3, 8, 0.3], [3, 9, 0.15], [3, 10, 0.25], [3, 11, 0.2], [9, 1, 0.4]];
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
function drawInsignia(ctx, L, d, t) {                                                     // cap + badge, collar tabs, shoulder boards, chest device
  const S = L.sx, Y = L.sy, z = L.zl, [hx, hy] = d.head, [nx, ny] = d.neck, [px, py] = d.hip;
  const tx = px - nx, ty = py - ny, len = Math.hypot(tx, ty) || 1, ux = tx / len, uy = ty / len;
  const halfW = 21;
  ctx.save();
  ctx.fillStyle = '#2d3a5c';                                                              // cap crown
  ctx.beginPath(); ctx.ellipse(S(hx), Y(hy) - 24 * z, 48 * z, 30 * z, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#14192b';                                                              // cap band
  ctx.fillRect(S(hx) - 48 * z, Y(hy) - 30 * z, 96 * z, 11 * z);
  ctx.fillStyle = '#c8a84c';                                                              // round cap badge
  ctx.beginPath(); ctx.arc(S(hx), Y(hy) - 34 * z, 7 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#8a6a1c'; ctx.beginPath(); ctx.arc(S(hx), Y(hy) - 34 * z, 3 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#10141f'; ctx.lineWidth = 3 * z;                                     // chin strap
  ctx.beginPath(); ctx.moveTo(S(hx) - 46 * z, Y(hy) - 22 * z); ctx.quadraticCurveTo(S(hx), Y(hy) + 8 * z, S(hx) + 46 * z, Y(hy) - 22 * z); ctx.stroke();
  for (const sgn of [-1, 1]) {                                                            // shoulder boards: leading-telegraphist stripes
    const sx2 = nx + sgn * halfW * -uy, sy2 = ny + sgn * halfW * ux;
    ctx.strokeStyle = '#c8a84c'; ctx.lineWidth = 6 * z;
    ctx.beginPath(); ctx.moveTo(S(sx2 - ux * 6), Y(sy2 - uy * 6)); ctx.lineTo(S(sx2 + ux * 26), Y(sy2 + uy * 26)); ctx.stroke();
    ctx.strokeStyle = '#8a6a1c'; ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(S(sx2 - ux * 4), Y(sy2 - uy * 4)); ctx.lineTo(S(sx2 + ux * 24), Y(sy2 + uy * 24)); ctx.stroke();
  }
  ctx.fillStyle = '#2d3a5c';                                                              // collar tabs
  ctx.beginPath(); ctx.ellipse(S(nx - 16 * -uy - ux * 2), Y(ny - 16 * ux - uy * 2), 9 * z, 13 * z, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(S(nx + 16 * -uy - ux * 2), Y(ny + 16 * ux - uy * 2), 9 * z, 13 * z, 0, 0, 6.283); ctx.fill();
  const bxx = nx + ux * len * 0.34 + uy * 14, byy = ny + uy * len * 0.34 - ux * 14;       // chest device (laurel oval + anchor)
  ctx.fillStyle = 'rgba(16,21,36,0.9)';
  ctx.beginPath(); ctx.ellipse(S(bxx), Y(byy), 15 * z, 20 * z, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#d8b45a'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.ellipse(S(bxx), Y(byy), 14 * z, 19 * z, 0, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(bxx), Y(byy - 11 * z)); ctx.lineTo(S(bxx), Y(byy + 11 * z)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(bxx) - 6 * z, Y(byy + 7 * z)); ctx.quadraticCurveTo(S(bxx), Y(byy + 15 * z), S(bxx) + 6 * z, Y(byy + 7 * z)); ctx.stroke();
  ctx.restore();
}
function drawOperator(ctx, L, t) {
  const pal = keeperPal(t), pose = keeperPose(t), F = keeperFace(t);
  const tapping = pose.name === 'lever';
  let d;
  if (tapping) d = figAt(ctx, L, KEYB.knob[0], KEYB.knob[1], pal, pose, F, t);
  else d = fig(ctx, L, OPEX, 0, pal, pose, F, t);
  drawInsignia(ctx, L, d, t);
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
}
function arrow(ctx, x0, y0, x1, y1, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const an = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an - 0.4) * 22, y1 - Math.sin(an - 0.4) * 22);
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an + 0.4) * 22, y1 - Math.sin(an + 0.4) * 22); ctx.stroke(); ctx.restore();
}
// —— one master boat (Type IXC proportions: L 76.76 m, beam 6.76 m -> ~11:1; draught 4.7 m, tower top ~4.9 m above WL).
// hull drawn 1000*s px long: freeboard 27*s, keel 61*s below the waterline, tower top 65*s above it. Deck gun forward of the tower.
function drawMasterBoat(ctx, wx, wy, s, o) {
  const o2 = o || {}, col = o2.col || '#0a0d18';
  const L = 1000 * s, free = 27 * s, keel = 61 * s, twL = 175 * s, twH = 38 * s;
  const y = wy + (o2.heave || 0), x = wx;
  ctx.fillStyle = col;
  ctx.beginPath();                                                                       // hull: flat deck, raked stem, rounded stern (bow right)
  ctx.moveTo(x - L * 0.48, y - free);
  ctx.lineTo(x + L * 0.44, y - free);
  ctx.quadraticCurveTo(x + L * 0.5, y - free * 0.55, x + L * 0.5, y);
  ctx.quadraticCurveTo(x + L * 0.47, y + keel * 0.6, x + L * 0.30, y + keel);
  ctx.lineTo(x - L * 0.33, y + keel);
  ctx.quadraticCurveTo(x - L * 0.46, y + keel * 0.75, x - L * 0.48, y - free);
  ctx.closePath(); ctx.fill();
  const tx = x - L * 0.05;                                                               // short rounded tower, no windows, no spire
  ctx.beginPath(); ctx.roundRect(tx - twL / 2, y - free - twH, twL, twH + free * 0.45, 12 * s); ctx.fill();
  const gx = tx + twL * 0.75 + 70 * s;                                                   // 10.5 cm deck gun, forward of the tower
  ctx.fillRect(gx - 24 * s, y - free - 9 * s, 48 * s, 9 * s);
  ctx.strokeStyle = col; ctx.lineWidth = 4.5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx + 6 * s, y - free - 11 * s); ctx.lineTo(gx + 74 * s, y - free - 27 * s); ctx.stroke();
  if (o2.lookouts) {                                                                     // tiny bridge figures (~1.7 m men)
    for (const dx of [-twL * 0.3, 0, twL * 0.3]) {
      const lx = tx + dx;
      ctx.fillRect(lx - 3.2 * s, y - free - twH - 19 * s, 6.4 * s, 19 * s);
      ctx.beginPath(); ctx.arc(lx, y - free - twH - 22 * s, 4.2 * s, 0, 6.283); ctx.fill();
    }
  }
  if (o2.wires) {                                                                        // antenna wires bow->tower->stern
    ctx.strokeStyle = col; ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.moveTo(x + L * 0.42, y - free); ctx.quadraticCurveTo(tx, y - free - twH - 16 * s, tx, y - free - twH);
    ctx.quadraticCurveTo(tx, y - free - twH, x - L * 0.46, y - free); ctx.stroke();
  }
}
function schBoat(ctx, x, y, s, t, a, opts) {                                             // long, low map icon — same master proportions
  const o = opts || {};
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  drawMasterBoat(ctx, x, y, 0.30 * s, { col: '#3f4a63' });
  if (o.loop) { ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.ellipse(x - 44 * s, y - 20 * s, 13 * s, 22 * s, 0.5, 0, 6.283); ctx.stroke(); }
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
function drawGapSchematic(ctx, t, f) {                                                   // two timer bars: 20 s signal inside the 60 s bearing
  drawSchedBg(ctx);
  const p20 = ramp(t, cueT(0, 4, 0), cueT(0, 5, 0)), p60 = ramp(t, cueT(0, 5, 0), cueEnd(0, 5));
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(360, 340, 1200, 130); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(360, 340, 1200, 130);
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(360, 520, 1200, 130); ctx.strokeStyle = '#8a94a6'; ctx.strokeRect(360, 520, 1200, 130);
  ctx.fillStyle = ORG; ctx.fillRect(396, 372, 1128 * p20, 66);
  ctx.fillStyle = '#5a6880'; ctx.fillRect(396, 552, 1128 * p60, 66);
  ctx.strokeStyle = 'rgba(201,212,232,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(396 + 1128 * (20 / 60), 340); ctx.lineTo(396 + 1128 * (20 / 60), 650); ctx.stroke();
  label(ctx, 'bar20', 'ABOUT 20 SECONDS', 1500, 405, 30, '#ffd9a8', 0.9, t, 'right');
  label(ctx, 'bar60', 'ABOUT 1 MINUTE', 1500, 585, 30, PALE, 0.9, t, 'right');
  label(ctx, 'ill-hook', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBearingSnap(ctx, t, f) {                                                    // the bearing line snaps onto the boat at once
  drawSchedBg(ctx);
  ctx.strokeStyle = 'rgba(150,170,205,0.22)'; ctx.lineWidth = 2;
  for (let x = 120; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, H - 120); ctx.stroke(); }
  for (let y = 140; y < H - 120; y += 150) { ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(W - 80, y); ctx.stroke(); }
  schBox(ctx, 200, 260, 260, 96, null, t, 1);
  const hit = bump(t, cueT(0, 6, 0), cueEnd(0, 6), 0.2);
  ctx.strokeStyle = 'rgba(255,138,76,' + (0.5 + 0.5 * hit).toFixed(3) + ')'; ctx.lineWidth = 6; ctx.setLineDash([20, 14]);
  ctx.beginPath(); ctx.moveTo(420, 300); ctx.lineTo(1330, 700); ctx.stroke(); ctx.setLineDash([]);
  schBoat(ctx, 1380, 740, 1.1, t, 1, {});
  if (hit > 0.02) { ctx.strokeStyle = 'rgba(255,138,76,' + (0.8 * hit).toFixed(3) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(1380, 730, 60 + 40 * (1 - hit), 0, 6.283); ctx.stroke(); }
  label(ctx, 'ill-hook2', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawGrid24(ctx, t, f) {                                                         // 100 boat icons, 24 lit - one estimate
  drawSchedBg(ctx);
  for (let i = 0; i < 100; i++) {
    const col = i % 10, row = Math.floor(i / 10);
    const gx = 490 + col * 100, gy = 300 + row * 62;
    ctx.fillStyle = i < 24 ? 'rgba(255,138,76,0.9)' : 'rgba(90,104,128,0.4)';
    ctx.beginPath(); ctx.ellipse(gx, gy, 30, 5.5, 0, 0, 6.283); ctx.fill();
    ctx.fillRect(gx - 8, gy - 10, 16, 9);
  }
  label(ctx, 'ill-hook3', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCutawayWalk(ctx, t, f) {                                                    // Type IXC bow-to-stern walk (US Navy S33 order); stops on the radio room
  drawSchedBg(ctx);
  const off = lerp(0, 2140, ramp(f, 0.02, 0.92));                                        // bow -> radio room centred, then hold
  const X = wx => wx - off, deck = 560, keel = 850;
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(40), deck); ctx.lineTo(X(4560), deck); ctx.stroke();
  ctx.fillStyle = 'rgba(12,19,34,0.6)';
  ctx.beginPath(); ctx.moveTo(X(40), deck); ctx.quadraticCurveTo(X(20), deck + 120, X(120), keel); ctx.lineTo(X(4460), keel); ctx.quadraticCurveTo(X(4600), deck + 120, X(4560), deck); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9d4e8';
  ctx.beginPath(); ctx.moveTo(X(40), deck); ctx.quadraticCurveTo(X(20), deck + 120, X(120), keel); ctx.lineTo(X(4460), keel); ctx.quadraticCurveTo(X(4600), deck + 120, X(4560), deck); ctx.stroke();
  const cx0 = 100, CW = 400;
  ctx.strokeStyle = 'rgba(138,148,166,0.8)'; ctx.lineWidth = 4;
  for (let k = 1; k < 11; k++) { const bx = cx0 + k * CW; if (bx > off - 60 && bx < off + W + 60) { ctx.beginPath(); ctx.moveTo(X(bx), deck); ctx.lineTo(X(bx), keel); ctx.stroke(); } }
  ctx.fillStyle = '#0a0d18';                                                             // tower over the control room + two periscopes
  const twx = X(2540);
  ctx.beginPath(); ctx.roundRect(twx, deck - 96, 380, 96, 14); ctx.fill();
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(X(2640), deck - 96); ctx.lineTo(X(2640), deck - 175); ctx.moveTo(X(2800), deck - 96); ctx.lineTo(X(2800), deck - 160); ctx.stroke();
  ctx.fillStyle = '#0a0d18'; ctx.fillRect(X(2240), deck - 9, 52, 9);                     // deck gun forward of the tower
  ctx.strokeStyle = '#0a0d18'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(X(2266), deck - 11); ctx.lineTo(X(2336), deck - 30); ctx.stroke();
  const vis = a2 => !(a2 + 420 < off || a2 - 20 > off + W);
  if (vis(cx0)) { for (const [ty, tx2] of [[620, 180], [700, 180], [620, 300], [700, 300]]) { ctx.fillStyle = '#26314a'; ctx.beginPath(); ctx.ellipse(X(tx2), ty, 46, 46, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.stroke(); } }
  if (vis(cx0 + CW)) { for (let r = 0; r < 2; r++) for (let b = 0; b < 3; b++) { ctx.fillStyle = '#26314a'; ctx.fillRect(X(560 + b * 100), 620 + r * 90, 84, 58); } }       // petty officers' bunks
  if (vis(cx0 + 2 * CW)) { for (let r = 0; r < 2; r++) for (let b = 0; b < 2; b++) { ctx.fillStyle = '#26314a'; ctx.fillRect(X(1000 + b * 130), 620 + r * 90, 100, 58); } }  // chiefs' bunks
  if (vis(cx0 + 3 * CW)) {                                                                 // galley: stove + pots
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(1420), 660, 180, 110); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(X(1420), 660, 180, 110);
    ctx.fillStyle = '#1c2438'; for (const px of [1450, 1510]) { ctx.beginPath(); ctx.arc(X(px + 20), 640, 22, Math.PI, 0); ctx.fill(); ctx.stroke(); }
  }
  if (vis(cx0 + 4 * CW)) {                                                                 // wardroom: table + benches
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(1830), 690, 240, 26); ctx.fillRect(X(1850), 716, 20, 60); ctx.fillRect(X(2030), 716, 20, 60);
    ctx.fillRect(X(1790), 640, 26, 50); ctx.fillRect(X(2084), 640, 26, 50);
  }
  if (vis(cx0 + 5 * CW)) { ctx.fillStyle = '#26314a'; ctx.fillRect(X(2260), 700, 200, 56); ctx.fillRect(X(2280), 620, 90, 46); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(X(2280), 620, 90, 46); }   // captain's stateroom: bunk + desk
  if (vis(cx0 + 6 * CW)) {                                                               // control room: helm + map table
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(X(2700), 680, 56, 0, 6.283); ctx.stroke();
    for (let a3 = 0; a3 < 6; a3++) { ctx.beginPath(); ctx.moveTo(X(2700), 680); ctx.lineTo(X(2700 + Math.cos(a3 * 1.047) * 56), 680 + Math.sin(a3 * 1.047) * 56); ctx.stroke(); }
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(2780), 740, 170, 52);
  }
  if (vis(cx0 + 7 * CW)) {                                                               // radio room: desk, receiver, key, headphones
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(2960), 690, 280, 62);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(X(2960), 690, 280, 62);
    ctx.fillStyle = '#1c2438'; ctx.fillRect(X(2990), 610, 110, 76); ctx.strokeRect(X(2990), 610, 110, 76);
    ctx.beginPath(); ctx.arc(X(3045), 648, 22, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#1c2438'; ctx.fillRect(X(3130), 668, 44, 20); ctx.strokeRect(X(3130), 668, 44, 20);
    ctx.beginPath(); ctx.arc(X(3200), 620, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }
  if (vis(cx0 + 8 * CW)) { ctx.fillStyle = '#26314a'; for (const mx of [3420, 3540]) { ctx.beginPath(); ctx.ellipse(X(mx), 700, 52, 62, 0, 0, 6.283); ctx.fill(); } ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X(3590), 730); ctx.lineTo(X(4020), 730); ctx.stroke(); }
  if (vis(cx0 + 9 * CW)) { ctx.fillStyle = '#26314a'; for (const mx of [3830, 3950]) { ctx.beginPath(); ctx.ellipse(X(mx), 710, 40, 48, 0, 0, 6.283); ctx.fill(); } ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X(3990), 740); ctx.lineTo(X(4180), 740); ctx.stroke(); }
  if (vis(cx0 + 10 * CW)) { for (const [ty, tx2] of [[660, 4260], [660, 4380]]) { ctx.fillStyle = '#26314a'; ctx.beginPath(); ctx.ellipse(X(tx2), ty, 46, 46, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.stroke(); } }
  const NAMES = [['FORWARD', 'TORPEDO ROOM'], ['PETTY OFFICERS\u2019', 'QUARTERS'], ['CHIEFS\u2019', 'QUARTERS'], ['GALLEY'], ['WARDROOM'], ['CAPTAIN\u2019S', 'STATEROOM'], ['CONTROL ROOM'], ['RADIO ROOM'], ['DIESEL', 'ENGINE ROOM'], ['ELECTRIC', 'MOTOR ROOM'], ['AFT TORPEDO', 'ROOM']];
  const hotA = 0.5 + 0.5 * Math.sin(t * 3.4);                                            // radio-room highlight pulse
  if (f > 0.82 && vis(cx0 + 7 * CW)) {
    ctx.strokeStyle = 'rgba(255,217,168,' + (0.55 + 0.35 * hotA).toFixed(3) + ')'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(X(2900) + 6, deck + 6, CW - 12, keel - deck - 12, 16); ctx.stroke();
  }
  if (vis(cx0 + 6 * CW) || vis(cx0 + 7 * CW)) {                                          // voice tube: control room <-> radio room (Navy: only a voice-tube link)
    ctx.fillStyle = '#8a94a6';
    ctx.fillRect(X(2884), 630, 32, 24);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(X(2884), 630, 32, 24);
    const vtx = X(2900);
    if (vtx > 150 && vtx < W - 150) label(ctx, 'vtube', 'VOICE TUBE', vtx, 600, 30, PALE, 0.85, t, 'center');
  }
  const qa = Math.max(bump(t, cueT(1, 7, 0), cueEnd(1, 7), 0.2), bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), bump(t, cueT(1, 9, 0), cueEnd(1, 9), 0.2));
  for (let k = 0; qa <= 0.02 && k < 11; k++) {
    const rawx = X(cx0 + k * CW + CW / 2);
    if (rawx < 110 || rawx > W - 110) continue;                                          // skip labels that would clip at the frame edge
    const nx = rawx;
    const hot2 = k === 7 ? 1 : 0;
    const nm = NAMES[k];
    if (nm.length === 1) label(ctx, 'cut' + k, nm[0], nx, 793, 30, hot2 ? '#ffd9a8' : PALE, hot2 ? 1 : 0.85, t, 'center');
    else { label(ctx, 'cut' + k + 'a', nm[0], nx, 775, 30, hot2 ? '#ffd9a8' : PALE, hot2 ? 1 : 0.85, t, 'center'); label(ctx, 'cut' + k + 'b', nm[1], nx, 811, 30, hot2 ? '#ffd9a8' : PALE, hot2 ? 1 : 0.85, t, 'center'); }
  }
  const veil = 0.72 * ramp(t, cueT(1, 6, 0) - 0.2, cueT(1, 6, 0) + 0.4) * (1 - ramp(t, cueT(1, 10, 0) - 0.3, cueT(1, 10, 0) + 0.3));
  if (veil > 0.02) { ctx.fillStyle = 'rgba(4,6,14,' + veil.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); drawQuestions(ctx, t, f, true); }
  label(ctx, 'cut-ill', 'SIMPLIFIED ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawPeriscopeView(ctx, t, f) {                                                  // round view, crosshairs, escort on the horizon, sinks away
  drawSchedBg(ctx);
  const cx = 960, cy = 520, R = 430, sink = ramp(f, 0.5, 1) * 150;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.clip();
  const hy = cy - 40 + sink;
  let g = ctx.createLinearGradient(0, cy - R, 0, cy + R);
  g.addColorStop(0, '#233150'); g.addColorStop(0.55, '#3c465e'); g.addColorStop(1, '#141c30');
  ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.fillStyle = '#141c30'; ctx.fillRect(cx - R, hy, 2 * R, cy + R - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 16 + i * 28, wo = 18 * Math.sin(t * 1.1 + i); ctx.beginPath(); ctx.moveTo(cx - R + wo, wy); ctx.quadraticCurveTo(cx + wo, wy - 6, cx + R + wo, wy); ctx.stroke(); }
  drawMasterBoat(ctx, cx + 230, hy + 3, 0.11, { col: '#0e1322' });                       // escort, far horizon
  ctx.restore();
  ctx.strokeStyle = 'rgba(201,212,232,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
  ctx.lineWidth = 2;
  for (const a4 of [-0.5, -0.25, 0.25, 0.5]) { ctx.beginPath(); ctx.moveTo(cx + Math.sin(a4) * R, cy - Math.cos(a4) * R); ctx.lineTo(cx + Math.sin(a4) * (R - 26), cy - Math.cos(a4) * (R - 26)); ctx.stroke(); }
  label(ctx, 'peri-ill', 'WHAT THE CAPTAIN WOULD SEE · ILLUSTRATION', 1830, 300, 30, PALE, 0.85, t, 'right');
}
function drawQuestions(ctx, t, f, noBg) {                                                // three boxes, question text inside, lit as each is read
  if (!noBg) drawSchedBg(ctx);
  const B = [[160, 240], [750, 240], [1340, 240]];
  const QT = ['WHAT WAS HE LISTENING FOR?', 'WHY WAS SENDING SO DANGEROUS?', 'WHAT HAPPENED WHEN THE ENEMY GOT THE MACHINE?'];
  const hot = [bump(t, cueT(1, 7, 0), cueEnd(1, 7), 0.2), bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), bump(t, cueT(1, 9, 0), cueEnd(1, 9), 0.2)];
  for (let k = 0; k < 3; k++) {
    const [bx, by] = B[k];
    ctx.fillStyle = hot[k] > 0.02 ? 'rgba(46,40,26,' + (0.75 + 0.25 * hot[k]).toFixed(3) + ')' : 'rgba(28,36,54,0.9)';
    ctx.fillRect(bx, by, 420, 340);
    ctx.strokeStyle = hot[k] > 0.02 ? '#ffd9a8' : '#8a94a6'; ctx.lineWidth = 3 + 2 * hot[k];
    ctx.strokeRect(bx, by, 420, 340);
    ctx.font = 'bold 30px CapFont';
    const ls = wrap(ctx, QT[k], 372);
    claim('qbox' + k, bx + 8, by + 8, 404, 56 + ls.length * 38, t);
    ls.forEach((ln, i) => outlined(ctx, ln, bx + 210, by + 46 + i * 38, 30, '#ffd9a8', 'center', Math.max(0.85, hot[k])));
  }
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 12;                                       // loop antenna
  ctx.beginPath(); ctx.ellipse(B[0][0] + 210, B[0][1] + 228, 56, 86, 0.35, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,212,232,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(B[0][0] + 210, B[0][1] + 228, 34, 64, 0.35, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(B[0][0] + 210, B[0][1] + 148); ctx.lineTo(B[0][0] + 210, B[0][1] + 176); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(B[0][0] + 160, B[0][1] + 310); ctx.lineTo(B[0][0] + 260, B[0][1] + 310); ctx.stroke();
  ctx.fillStyle = '#c9d4e8';                                                             // Morse key
  const kx = B[1][0] + 210, ky = B[1][1] + 264;
  ctx.fillRect(kx - 70, ky, 140, 22);
  ctx.fillRect(kx - 12, ky - 66, 24, 66);
  ctx.save(); ctx.translate(kx + 12, ky - 66); ctx.rotate(-0.35); ctx.fillRect(0, -14, 110, 16); ctx.restore();
  ctx.beginPath(); ctx.arc(kx - 46, ky + 26, 12, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 3;
  drawEnigma(ctx, B[2][0] + 210, B[2][1] + 218, 0.22, t, 3, 1);                          // cipher machine
}
function drawScheduleS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 520); ctx.rotate(-0.02); ctx.fillRect(-430, -260, 860, 520); ctx.restore();
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const yy = 330 + i * 52; ctx.beginPath(); ctx.moveTo(580, yy); ctx.lineTo(1340, yy); ctx.stroke(); }
  const hi = clamp(Math.floor(f * 8), 0, 7);
  ctx.fillStyle = 'rgba(255,138,76,0.35)'; ctx.fillRect(580, 330 + hi * 52 - 12, 760, 46);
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
  } else {
    schBoat(ctx, 1150, 760, 1.4, t, 1, { mast: false, loop: true });
    for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(201,212,232,${0.5 - k * 0.13})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(290, 370, 300 + k * 130 + 16 * Math.sin(t * 3 + k), 0.75, 1.35); ctx.stroke(); }
  }
}
function drawU110Map(ctx, t, lblId) {                                                    // plain dark chart, one marker
  ctx.fillStyle = '#1a2440'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(150,170,205,0.16)'; ctx.lineWidth = 2;
  for (let x = 120; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, H - 60); ctx.stroke(); }
  for (let y = 90; y < H - 40; y += 150) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 60, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(201,212,232,0.4)'; ctx.lineWidth = 4; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.moveTo(240, 760); ctx.quadraticCurveTo(700, 620, 1080, 700); ctx.quadraticCurveTo(1380, 760, 1620, 640); ctx.stroke(); ctx.setLineDash([]);
  const u = (t * 0.02) % 1, seg = u < 0.5 ? 0 : 1, s2 = seg ? (u - 0.5) * 2 : u * 2;     // slow drift along the marked lane
  const P0 = seg ? [1080, 700] : [240, 760], P1 = seg ? [1380, 760] : [700, 620], P2 = seg ? [1620, 640] : [1080, 700];
  const mxy = [(1 - s2) * (1 - s2) * P0[0] + 2 * (1 - s2) * s2 * P1[0] + s2 * s2 * P2[0], (1 - s2) * (1 - s2) * P0[1] + 2 * (1 - s2) * s2 * P1[1] + s2 * s2 * P2[1]];
  ctx.fillStyle = 'rgba(255,138,76,0.75)'; ctx.beginPath(); ctx.arc(mxy[0], mxy[1], 10, 0, 6.283); ctx.fill();
  for (let k = 0; k < 3; k++) { const rp = ((t * 0.35 + k / 3) % 1); ctx.strokeStyle = 'rgba(255,138,76,' + (0.5 * (1 - rp)).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mxy[0], mxy[1], 20 + rp * 90, 0, 6.283); ctx.stroke(); }
  if (lblId) label(ctx, lblId, 'ILLUSTRATION', 1830, 300, 30, PALE, 0.85, t, 'right');
}
function drawStillLifeBox(ctx, t, stage) {                                               // cipher box + book on a table (+ pencil and worksheet)
  drawSchedBg(ctx);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 40);
  ctx.fillStyle = '#33261a'; ctx.fillRect(380, 600, 30, 300); ctx.fillRect(1510, 600, 30, 300);
  drawEnigma(ctx, 760, 430, 0.62, t, 3, 1);                                              // the cipher box
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(1260, 540); ctx.rotate(-0.05); ctx.fillRect(-140, -90, 280, 180); ctx.restore();
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(1112, 450, 52, 180);                           // book spine/cover edge
  if (stage >= 1) {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(500, 640); ctx.lineTo(640, 600); ctx.stroke();           // pencil
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(560, 480); ctx.rotate(0.04); ctx.fillRect(-130, -170, 260, 340); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.5)'; ctx.lineWidth = 2;
    for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(450, 330 + i * 40); ctx.lineTo(670, 330 + i * 40); ctx.stroke(); }
  }
  label(ctx, 'still-ill' + stage, 'ILLUSTRATION', 1830, 300, 30, PALE, 0.85, t, 'right');
}
function drawU110Remembrance(ctx, t) {
  drawU110Map(ctx, t, 'rem-ill');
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
  const gx = 350, gy = 180;
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(gx - 34, gy - 170, 68, 340);
  ctx.fillStyle = '#c8482c'; ctx.fillRect(gx - 8, gy + 130, 16, -250 * 0.92);
  ctx.beginPath(); ctx.arc(gx, gy + 140, 22, 0, 6.283); ctx.fill();
}
function drawShortBookS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(760, 520); ctx.rotate(-0.03); ctx.fillRect(-260, -320, 520, 640); ctx.restore();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(800, 220, 780, 600);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(850, 280 + i * 60); ctx.lineTo(1240, 280 + i * 60); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(1300, 268 + i * 60, 150, 20); }
  arrow(ctx, 1250, 400, 1295, 400, 1);
}
function drawSaidFrom(ctx, t, f) {
  drawSchedBg(ctx);
  schBox(ctx, 200, 300, 640, 360, null, t, 1);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(250, 360, 380, 200);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(280, 400 + i * 34); ctx.lineTo(600, 400 + i * 34); ctx.stroke(); }
  drawEnigma(ctx, 720, 480, 0.42, t, 3, 1);
  schBox(ctx, 1080, 300, 640, 360, null, t, 1);
  schBoat(ctx, 1400, 600, 1.2, t, 1);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1380, 470); ctx.lineTo(1620, 360); ctx.stroke(); ctx.setLineDash([]);
}
function drawFolderS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    ctx.fillStyle = '#6a4a34'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-420, -300, 840, 600); ctx.restore();
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(600, 300, 720, 480);
    ctx.fillStyle = 'rgba(60,60,80,0.35)'; for (let i = 0; i < 8; i++) ctx.fillRect(640, 340 + i * 52, 640, 8);
  } else if (shot === 1) {
    ctx.save(); ctx.translate(960 + 6 * Math.sin(t * 0.35), 520 + 5 * Math.sin(t * 0.5 + 1)); ctx.rotate(-0.015);   // typed page close-up
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-430, -290, 860, 580);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-380, -230 + i * 58); ctx.lineTo(380, -230 + i * 58); ctx.stroke(); }
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(-380, -252 + i * 116, 130, 16); }
    ctx.restore();
  } else if (shot === 2) {
    for (let i = 0; i < 14; i++) { const px = 500 + hash(i) * 900, py = 260 + hash(i + 30) * 480, rot = (hash(i + 9) - 0.5) * 0.7; ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.fillStyle = i % 3 ? '#e8e2d2' : '#f4efe2'; ctx.fillRect(-110, -34, 220, 68); ctx.fillStyle = 'rgba(60,60,80,0.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(-90, -18 + k * 18, 180, 5); ctx.restore(); }
  } else if (shot === 3) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(560, 260, 800, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(600, 330 + i * 64); ctx.lineTo(1320, 330 + i * 64); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(1180, 306 + i * 64, 110, 18); ctx.fillStyle = '#5a6880'; ctx.fillRect(640, 306 + i * 64, 200, 18); }
  } else if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(560, 260, 800, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(600, 340 + i * 70); ctx.lineTo(1320, 340 + i * 70); ctx.stroke(); }
    const names = ['ATLANTIC', 'AFRICA', 'DIANA', 'IRELAND'];
  } else {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960 + 7 * Math.sin(t * 0.3), 520 + 6 * Math.sin(t * 0.42 + 1)); ctx.rotate(0.015); ctx.fillRect(-420, -280, 840, 560); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(620, 340 + i * 58); ctx.lineTo(1300, 340 + i * 58); ctx.stroke(); }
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
}
function drawConvoyHunt(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 6; i++) { const px = 380 + (i % 3) * 210, py = 380 + Math.floor(i / 3) * 190; schBoat(ctx, px, py, 0.85, t, 1, {}); }
  schBoat(ctx, 1200, 430, 1.2, t, 1, {});
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1200, 420); ctx.lineTo(1640, 730); ctx.stroke(); ctx.setLineDash([]);
  schBoat(ctx, 1660, 790, 1.05, t, 1, {});
  const aa = bump(t, cueT(5, 6, 0), cueEnd(5, 6), 0.2);                                  // aircraft only on the hunter-ships-and-aircraft sentence
  if (aa > 0.02) {
    const ax = 1280 + 260 * (f % 1), ay = 560 + 200 * (f % 1);
    ctx.save(); ctx.globalAlpha = aa; ctx.translate(ax, ay); ctx.rotate(0.72);
    ctx.fillStyle = '#c9d4e8'; ctx.beginPath(); ctx.ellipse(0, 0, 46, 10, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6, 0, 14, 52, 0, 0, 6.283); ctx.fill();
    ctx.fillRect(-6, -6, 44, 12); ctx.restore();
  }
  label(ctx, 'hunt-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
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
}
function drawTooLong(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = ORG; ctx.fillRect(360, 380, 340, 46);
  ctx.fillStyle = '#5a6880'; ctx.fillRect(360, 560, 1180, 46);
}
function drawKurtS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  const fl = (t * 2.1) % 1 < 0.12 ? 1 : 0;                                                 // burst lamp flicker
  ctx.fillStyle = '#3a4152'; ctx.fillRect(700, 330, 520, 330);                              // burst-transmitter box
  ctx.fillStyle = '#2c3242'; ctx.fillRect(700, 330, 520, 46);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(700, 330, 520, 330);
  ctx.fillStyle = '#8c96a8'; ctx.beginPath(); ctx.ellipse(830, 480, 46, 110, 0, 0, 6.283); ctx.fill();   // capacitor cylinder
  ctx.strokeStyle = '#5a6272'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(830, 480, 46, 110, 0, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.arc(1120, 440, 86, 0, 6.283); ctx.fill();               // dial
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(1120, 440, 86, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(1120, 440); ctx.lineTo(1120 + Math.cos(-2.2 + fl * 3.4) * 66, 440 + Math.sin(-2.2 + fl * 3.4) * 66); ctx.stroke();
  ctx.fillStyle = fl ? '#ff8a4c' : '#3a2c22'; ctx.beginPath(); ctx.arc(1010, 610, 20, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1010, 610, 20, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#141821'; ctx.fillRect(880, 390, 110, 18);                               // paper-tape slot
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1220, 400); ctx.quadraticCurveTo(1440, 340, 1560, 420); ctx.stroke();       // antenna lead
  ctx.fillStyle = '#20242e'; ctx.fillRect(620, 700, 680, 60);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(620, 700, 680, 60);
}
function drawConvoyS(ctx, t, f) {                                                        // U-110: plain dark map, one marker
  drawU110Map(ctx, t, 'u110map-ill');
}
function drawBoardingS(ctx, t, f) {                                                      // the taken material: cipher box and book
  drawStillLifeBox(ctx, t, 0);
}
function drawObjectsS(ctx, t, f) {                                                       // the same box and book, pencil and blank worksheet
  drawStillLifeBox(ctx, t, 1);
}
function drawSharkS(ctx, t, f) {
  drawSchedBg(ctx);
  drawEnigma(ctx, 700, 480, 0.95, t, 4, 1);
  ctx.strokeStyle = '#5a6880'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1080, 480); ctx.lineTo(1760, 480); ctx.stroke();
  ctx.strokeStyle = '#2a3140'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1080, 480); ctx.lineTo(1560, 480); ctx.stroke();
}
function drawU505S(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.strokeStyle = '#5a6880'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1250, 200); ctx.quadraticCurveTo(1400, 420, 1300, 700); ctx.quadraticCurveTo(1240, 880, 1320, 1000); ctx.stroke();
  const px = 700, py = 560;
  schBoat(ctx, px, py, 1.5, t, 1);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 5; ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.ellipse(px, py - 10, 300, 90, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  drawEnigma(ctx, 1150, 850, 0.4, t, 3, bump(t, cueT(6, 19, 0), cueEnd(6, 19), 0.2));
}
function drawNumbersS(ctx, t, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    const a = ramp(t, cueT(7, 3, 0), cueT(7, 3, 0) + 0.3);                               // the 57 starts on its own sentence
    ctx.save(); ctx.translate(960 + 6 * Math.sin(t * 0.3), 520 + 5 * Math.sin(t * 0.38)); ctx.rotate(-0.015);   // fleet list page holds before the numeral
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-430, -280, 860, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-370, -210 + i * 60); ctx.lineTo(370, -210 + i * 60); ctx.stroke(); }
    for (let i = 0; i < 8; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(210, -228 + i * 60, 120, 16); }
    ctx.restore();
    if (a < 0.02) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(960, 420 + 10 * Math.sin(t * 0.45));
    ctx.font = 'bold 220px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('57', 0, 0);
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(0, 12 * Math.sin(t * 0.4));
    ctx.font = 'bold 200px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('ABOUT 700', 960, 380);
    ctx.font = 'bold 130px CapFont';
    ctx.fillStyle = '#c9d4e8'; ctx.fillText('ABOUT 30,000', 960, 740);
    ctx.restore();
  }
}
function drawDiaryS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-380, -260, 760, 520); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(680, 400 + i * 60); ctx.lineTo(1240, 400 + i * 60); ctx.stroke(); }
    return;
  }
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(960 + 6 * Math.sin(t * 0.32), 560 + 5 * Math.sin(t * 0.41 + 1)); ctx.rotate(-0.02); ctx.fillRect(-420, -300, 840, 600); ctx.restore();
  ctx.save(); ctx.translate(6 * Math.sin(t * 0.32), 5 * Math.sin(t * 0.41 + 1));
  ctx.fillStyle = '#f0ead8'; ctx.fillRect(580, 300, 380, 500); ctx.fillRect(960, 300, 380, 500);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(960, 300); ctx.lineTo(960, 800); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const wob = Math.sin(t * 1.3 + i) * 4;
    ctx.beginPath(); ctx.moveTo(610, 350 + i * 56); ctx.quadraticCurveTo(770, 344 + i * 56 + wob, 930, 350 + i * 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(990, 350 + i * 56); ctx.quadraticCurveTo(1150, 344 + i * 56 - wob, 1310, 350 + i * 56); ctx.stroke();
  }
  ctx.restore();
  if (shot === 0) {
  } else if (shot === 1) {
  } else if (shot === 2) {
  } else {
  }
}
function drawSeaAir(ctx, t, f) {
  drawSchedBg(ctx);
  const seaY = 560;
  ctx.fillStyle = 'rgba(38,58,96,0.5)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 60; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 45, seaY - 12, x + 90, seaY); ctx.stroke(); }
  schBoat(ctx, 620, 620, 1.5, t, 1, {});
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.5 - k * 0.13})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1420, 260, 150 + k * 90 + 12 * Math.sin(t * 5 + k), 0.6, 2.5); ctx.stroke(); }
}
// ── scene dispatch ──
function drawUboatExt(ctx, t) {                                                          // opening: grey Atlantic dawn, master boat, lookouts
  const hy = 620;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#2a3348'); g.addColorStop(0.72, '#59554e'); g.addColorStop(1, '#6b5f4c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(120,124,134,0.5)';
  for (let i = 0; i < 4; i++) { const cx = (i * 620 + 140 + t * 7) % (W + 500) - 250, cy = 120 + i * 46; ctx.beginPath(); ctx.ellipse(cx, cy, 190 - i * 18, 26 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#242e44'); sg.addColorStop(1, '#10141f');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const wy = hy + 26 + i * 42, wo = 34 * Math.sin(t * 0.9 + i * 1.7); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
  const heave = 8 * Math.sin(t * 0.6);
  drawMasterBoat(ctx, 960, hy + 14 + heave, 1.06, { col: '#0a0d18', lookouts: true, wires: true, heave: 0 });
  glow(ctx, 960 - 50, hy - 60 + heave, 150, '255,190,110', 0.10 + 0.04 * Math.sin(t * 1.3));
}
function drawTorpedoRoom(ctx, t) {                                                       // forward compartment: bow tubes + racks
  ctx.fillStyle = '#151b2c'; ctx.fillRect(0, 0, W, H);
  const fl = 560;
  ctx.fillStyle = '#242a3a'; ctx.fillRect(0, fl, W, H - fl);
  ctx.fillStyle = '#1a2032'; ctx.fillRect(0, fl, W, 14);
  ctx.strokeStyle = 'rgba(140,155,180,0.2)'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) { const x = 60 + i * 300; ctx.beginPath(); ctx.moveTo(x, 60); ctx.quadraticCurveTo(x + 60 * (i < 3 ? -1 : 1), H * 0.5, x + 40, H); ctx.stroke(); }
  for (let k = 0; k < 4; k++) {                                                          // four bow tubes
    const ty = 250 + k * 96, sw = Math.sin(t * 0.7 + k) * 3;
    ctx.fillStyle = '#3c4356'; ctx.fillRect(150, ty, 260, 64);
    ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.ellipse(420 + sw, ty + 32, 34, 30, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(420 + sw, ty + 32, 34, 30, 0, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#c8482c'; ctx.beginPath(); ctx.arc(420 + sw, ty + 32, 9, 0, 6.283); ctx.fill();
  }
  ctx.strokeStyle = '#4a5162'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(680, 150); ctx.lineTo(1560, 210); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(680, 470); ctx.lineTo(1560, 430); ctx.stroke();
  ctx.fillStyle = '#5c4632'; ctx.fillRect(700, 214, 820, 24); ctx.fillRect(700, 404, 820, 24);   // racks
  for (let k = 0; k < 4; k++) { ctx.fillStyle = '#7a7466'; ctx.beginPath(); ctx.ellipse(860 + k * 180, 226, 60, 16, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(860 + k * 180, 416, 60, 16, 0, 0, 6.283); ctx.fill(); }
  glow(ctx, 480, 130, 320, '255,200,130', 0.09 + 0.03 * Math.sin(t * 1.7));
  glow(ctx, 1400, 220, 260, '255,200,130', 0.07);
  ctx.fillStyle = 'rgba(10,13,24,0.25)'; ctx.fillRect(0, 0, W, H);
}
function drawControlRoom(ctx, t) {                                                       // pass-through: helm, periscope well, gauges
  ctx.fillStyle = '#151b2c'; ctx.fillRect(0, 0, W, H);
  const fl = 640;
  ctx.fillStyle = '#242a3a'; ctx.fillRect(0, fl, W, H - fl);
  ctx.fillStyle = '#1a2032'; ctx.fillRect(0, fl, W, 14);
  ctx.strokeStyle = 'rgba(140,155,180,0.2)'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const x = 140 + i * 340; ctx.beginPath(); ctx.moveTo(x, 40); ctx.quadraticCurveTo(x + 50, H * 0.45, x + 30, H); ctx.stroke(); }
  const hw = -0.6 + Math.sin(t * 0.55) * 0.5;                                             // helm wheel
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(400, 430, 150, 0, 6.283); ctx.stroke();
  ctx.lineWidth = 7;
  for (let k = 0; k < 6; k++) { const a = hw + k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(400, 430); ctx.lineTo(400 + Math.cos(a) * 150, 430 + Math.sin(a) * 150); ctx.stroke(); }
  ctx.fillStyle = '#3c4356'; ctx.fillRect(360, 560, 80, 90);
  ctx.fillStyle = '#2c3242'; ctx.fillRect(820, 140, 190, 480);                            // periscope well
  ctx.fillStyle = '#1e2330'; ctx.fillRect(860, 60, 110, 90);
  ctx.fillStyle = 'rgba(160,200,240,0.14)'; ctx.fillRect(872, 74, 86, 56);
  ctx.fillStyle = '#3c4356'; ctx.fillRect(790, 240, 40, 26); ctx.fillRect(1010, 240, 40, 26);
  const dials = [1320, 1480, 1640];
  for (let k = 0; k < 3; k++) {                                                           // depth / gyro dials
    const dx = dials[k], dy = 300 + (k === 1 ? -60 : 0);
    ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.arc(dx, dy, 92, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(dx, dy, 92, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5;
    const na = -2.4 + k * 1.1 + 0.25 * Math.sin(t * 0.8 + k * 2);
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + Math.cos(na) * 66, dy + Math.sin(na) * 66); ctx.stroke();
    ctx.fillStyle = '#8a94a6'; for (let m = 0; m < 9; m++) { const ma = -2.6 + m * 0.42; ctx.fillRect(dx + Math.cos(ma) * 80 - 2, dy + Math.sin(ma) * 80 - 2, 5, 5); }
  }
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(240, 600); ctx.quadraticCurveTo(560, 660, 900, 630); ctx.stroke();
  glow(ctx, 400, 200, 300, '255,200,130', 0.08);
  ctx.fillStyle = 'rgba(10,13,24,0.22)'; ctx.fillRect(0, 0, W, H);
}
function drawKeyClose(ctx, t) {                                                          // cold open: the Morse key, a hand at rest on the knob
  drawSchedBg(ctx);
  ctx.fillStyle = '#241c12'; ctx.fillRect(0, 720, W, H - 720);
  ctx.fillStyle = '#2e2418'; ctx.fillRect(0, 720, W, 14);
  ctx.strokeStyle = 'rgba(140,155,180,0.15)'; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) { const x = 120 + i * 420; ctx.beginPath(); ctx.moveTo(x, 80); ctx.quadraticCurveTo(x + 40, 400, x + 20, 720); ctx.stroke(); }
  glow(ctx, 960, 260, 340, '255,200,130', 0.07 + 0.02 * Math.sin(t * 1.3));
  const kx = 800, ky = 700, tap = keyTap(t);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(kx - 210, ky, 420, 56);
  ctx.fillStyle = '#6b543c'; ctx.fillRect(kx - 210, ky, 420, 12);
  ctx.fillStyle = '#b08d3e'; ctx.fillRect(kx - 90, ky - 34, 44, 34);
  ctx.save(); ctx.translate(kx + 10, ky - 44); ctx.rotate(-0.1 + 0.1 * tap);
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(-10, -10, 230, 18);
  ctx.fillStyle = '#1a140c'; ctx.beginPath(); ctx.arc(230, 4, 30, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#2c2318'; ctx.beginPath(); ctx.arc(230, 4, 30, -0.5, 1.2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(kx - 34, ky - 40); ctx.lineTo(kx - 20, ky - 30); ctx.stroke();
  if (tap > 0.02) { ctx.strokeStyle = 'rgba(255,214,150,' + (0.7 * tap).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx - 40, ky - 52); ctx.lineTo(kx - 60, ky - 90); ctx.lineTo(kx - 44, ky - 128); ctx.stroke(); }
  ctx.fillStyle = '#3a2c22';
  ctx.save(); ctx.translate(kx + 236, ky - 6);
  ctx.beginPath(); ctx.roundRect(-40, -46, 150, 96, 34); ctx.fill();
  ctx.beginPath(); ctx.roundRect(90, -30, 60, 70, 22); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 12; ctx.strokeStyle = '#3a2c22';                                       // headphones on the desk
  ctx.save(); ctx.translate(1180, 668);
  ctx.beginPath(); ctx.arc(0, 0, 58, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#1c1710'; ctx.beginPath(); ctx.ellipse(-58, 16, 20, 30, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(58, 16, 20, 30, 0, 0, 6.283); ctx.fill();
  ctx.restore();
  label(ctx, 'key-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawHeardIt(ctx, t) {                                                           // the signal goes out: the admiral ashore and the enemy listener
  drawSchedBg(ctx);
  const seaY = 640;
  ctx.fillStyle = 'rgba(38,58,96,0.5)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 60; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 45, seaY - 12, x + 90, seaY); ctx.stroke(); }
  const heave = 6 * Math.sin(t * 0.8);
  drawMasterBoat(ctx, 960, seaY + 8 + heave, 0.9, { col: '#0a0d18', wires: true, heave });
  ctx.strokeStyle = 'rgba(255,138,76,0.7)'; ctx.lineWidth = 4; ctx.setLineDash([10, 12]);
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(960, seaY - 120 + heave, 40 + ((t * 80 + k * 100) % 300), 0, 6.283); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.fillStyle = '#20242e'; ctx.fillRect(120, 480, 260, 260); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(120, 480, 260, 260);
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(250, 480); ctx.lineTo(250, 380); ctx.moveTo(170, 380); ctx.lineTo(330, 380); ctx.stroke();
  schBoat(ctx, 1680, 560, 1.0, t, 1, {});
  ctx.strokeStyle = 'rgba(255,214,150,0.65)'; ctx.lineWidth = 4; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(960, seaY - 160 + heave); ctx.quadraticCurveTo(600, 300, 250, 400); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(960, seaY - 160 + heave); ctx.quadraticCurveTo(1320, 320, 1680, 500); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'heard-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSc0(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawKeyClose(ctx, t); return; }
  if (shot === 1) { drawUboatExt(ctx, t); return; }
  if (shot === 2) { drawHeardIt(ctx, t); return; }
  if (shot === 3) { drawGapSchematic(ctx, t, f); return; }
  if (shot === 4) { drawBearingSnap(ctx, t, f); return; }
  if (shot === 5) { drawGrid24(ctx, t, f); return; }
  const L = layer(cam, 1);
  drawRadioInt(ctx, L, t);
  drawStool(ctx, L, OPEX);
  drawOperator(ctx, L, t);
}
function drawSc1(ctx, cam, t) { drawCutawayWalk(ctx, t, shotAt(t).f); }
function drawSurfacedAerials(ctx, t) {                                                   // surfaced on a swell, mast antenna + loop
  const hy = 560;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#1d2536'); g.addColorStop(0.7, '#3a4458'); g.addColorStop(1, '#4a4a4c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(110,116,128,0.5)';
  for (let i = 0; i < 3; i++) { const cx = (i * 700 + 300 + t * 9) % (W + 600) - 300, cy = 110 + i * 52; ctx.beginPath(); ctx.ellipse(cx, cy, 210 - i * 20, 28 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#1e2840'); sg.addColorStop(1, '#0d1120');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.18)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 30 + i * 52, wo = 40 * Math.sin(t * 1.0 + i * 1.6); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 9, W + 40 + wo, wy); ctx.stroke(); }
  const heave = 14 * Math.sin(t * 0.7);
  drawMasterBoat(ctx, 960, hy + 12, 0.98, { col: '#0d1120', wires: true, heave });
  ctx.strokeStyle = '#0d1120'; ctx.lineWidth = 9;                                        // low-frequency loop on the deck, aft of the tower
  ctx.beginPath(); ctx.ellipse(1330, hy - 26 + heave, 40, 62, 0.12, 0, 6.283); ctx.stroke();
  glow(ctx, 960, hy - 52 + heave, 220, '255,190,110', 0.08 + 0.03 * Math.sin(t * 1.1));
  label(ctx, 'surf-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSc2(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawSurfacedAerials(ctx, t); }
  else if (shot === 1) drawScheduleS(ctx, t, f);
  else if (shot === 2) drawDepthCross(ctx, t, f, 'surface');
  else if (shot === 3) drawDepthCross(ctx, t, f, 'submerged');
  else if (shot === 4) drawPeriscopeView(ctx, t, f);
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
  else if (shot === 2) drawU110Map(ctx, t, 'u110map2-ill');
  else if (shot === 3) drawObjectsS(ctx, t, f);
  else if (shot === 4) drawSharkS(ctx, t, f);
  else if (shot === 5) drawStillLifeBox(ctx, t, 1);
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
    drawU110Remembrance(ctx, t);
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
