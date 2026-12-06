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
  ctx.fillStyle = ORG; ctx.fillRect(560, 356, 300, 44);
  ctx.fillStyle = '#5a6880'; ctx.fillRect(560, 496, 900, 44);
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
function drawU110Remembrance(ctx, t) {
  ctx.fillStyle = '#1a2440'; ctx.fillRect(0, 0, W, H);                                    // dark chart-table base (above blackdetect threshold)
  ctx.strokeStyle = 'rgba(150,170,205,0.16)'; ctx.lineWidth = 2;
  for (let x = 120; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, H - 60); ctx.stroke(); }
  for (let y = 90; y < H - 40; y += 150) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 60, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(201,212,232,0.4)'; ctx.lineWidth = 4; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.moveTo(240, 760); ctx.quadraticCurveTo(700, 620, 1080, 700); ctx.quadraticCurveTo(1380, 760, 1620, 640); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,138,76,0.75)'; ctx.beginPath(); ctx.arc(1080, 700, 10, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(255,138,76,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(1080, 700, 34 + 4 * Math.sin(t * 0.9), 0, 6.283); ctx.stroke();
  ctx.fillStyle = 'rgba(16,22,38,0.9)'; ctx.fillRect(430, 240, 1060, 300);
  ctx.strokeStyle = 'rgba(138,148,166,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(430, 240, 1060, 300);
  ctx.fillStyle = 'rgba(201,212,232,0.10)';
  for (let i = 0; i < 5; i++) ctx.fillRect(470, 290 + i * 40, 620 - i * 60, 4);
  const bob = Math.sin(t * 0.8) * 3;
  ctx.save(); ctx.translate(1330, 395 + bob); ctx.rotate(-0.06);                            // still life: cap
  ctx.fillStyle = '#2d3a5c'; ctx.beginPath(); ctx.ellipse(0, 0, 120, 46, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#232c47'; ctx.beginPath(); ctx.ellipse(0, -26, 108, 34, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c8a84c'; ctx.beginPath(); ctx.arc(0, -30, 9, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#14192b'; ctx.fillRect(-108, 8, 216, 14); ctx.restore();
  ctx.save(); ctx.translate(1090, 400 + bob * 0.6); ctx.rotate(0.05);                       // still life: binoculars
  ctx.fillStyle = '#22262f'; ctx.beginPath(); ctx.arc(-34, 0, 34, 0, 6.283); ctx.arc(34, 0, 34, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#181b23'; ctx.fillRect(-60, -14, 120, 28); ctx.restore();
  ctx.save(); ctx.translate(890, 430); ctx.rotate(0.12); ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-90, -60, 180, 120);
  ctx.strokeStyle = 'rgba(60,60,80,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-70, -60 + i * 24); ctx.lineTo(70, -60 + i * 24); ctx.stroke(); } ctx.restore();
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
  const a2 = bump(t, cueT(3, 2, 0), cueEnd(3, 3), 0.2);
  ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(260, 700, 560, 130); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(260, 700, 560, 130);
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
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(360, 380, 1200, 300);
    ctx.fillStyle = '#5a6880'; ctx.fillRect(460, 500, 1000, 26);
    ctx.fillStyle = '#c8482c'; ctx.fillRect(460, 500, 560, 26);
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
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 520); ctx.rotate(0.015); ctx.fillRect(-420, -280, 840, 560); ctx.restore();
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
  for (let i = 0; i < 6; i++) { const px = 420 + (i % 3) * 180, py = 380 + Math.floor(i / 3) * 160; schBoat(ctx, px, py, 0.62, t, 1, { mast: false }); }
  schBoat(ctx, 1180, 420, 0.95, t, 1, { mast: false });
  ctx.fillStyle = '#ffd9a8'; ctx.fillRect(1140, 320, 80, 30);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1180, 400); ctx.lineTo(1620, 720); ctx.stroke(); ctx.setLineDash([]);
  schBoat(ctx, 1650, 780, 0.9, t, 1);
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
function drawConvoyS(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 8; i++) { const px = 380 + (i % 4) * 200, py = 360 + Math.floor(i / 4) * 170; schBoat(ctx, px, py, 0.6, t, 1, { mast: false }); }
  schBoat(ctx, 1500, 700, 1.05, t, 1);
}
function drawBoardingS(ctx, t, f) {
  drawSchedBg(ctx);
  schBoat(ctx, 620, 520, 1.35, t, 1);
  schBoat(ctx, 1300, 560, 1.1, t, 1);
  arrow(ctx, 760, 460, 1180, 480, 1);
  drawEnigma(ctx, 970, 380, 0.34, t, 3, 1);
  ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(970, 300); ctx.rotate(-0.06); ctx.fillRect(-90, -60, 180, 120); ctx.restore();
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(910, 280 + i * 24); ctx.lineTo(1030, 280 + i * 24); ctx.stroke(); }
}
function drawObjectsS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 40);
  ctx.fillStyle = '#33261a'; ctx.fillRect(380, 600, 30, 300); ctx.fillRect(1510, 600, 30, 300);
  drawEnigma(ctx, 760, 430, 0.62, t, 3, 1);
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(1260, 480); ctx.rotate(-0.05); ctx.fillRect(-170, -210, 340, 420); ctx.restore();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1150, 340, 220, 300);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(1180, 380 + i * 40); ctx.lineTo(1340, 380 + i * 40); ctx.stroke(); }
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
  ctx.beginPath(); ctx.arc(px, py, 210, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  drawEnigma(ctx, 1150, 850, 0.4, t, 3, bump(t, cueT(6, 17, 0), cueEnd(6, 17), 0.2));
}
function drawNumbersS(ctx, t, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    ctx.font = 'bold 220px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('57', 960, 420);
  } else {
    ctx.font = 'bold 200px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('ABOUT 700', 960, 380);
    ctx.font = 'bold 130px CapFont';
    ctx.fillStyle = '#c9d4e8'; ctx.fillText('ABOUT 30,000', 960, 740);
  }
}
function drawDiaryS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-380, -260, 760, 520); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(680, 400 + i * 60); ctx.lineTo(1240, 400 + i * 60); ctx.stroke(); }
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
  schBoat(ctx, 620, 760, 1.5, t, 1, { mast: false });
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.5 - k * 0.13})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1420, 260, 150 + k * 90 + 12 * Math.sin(t * 5 + k), 0.6, 2.5); ctx.stroke(); }
}
// ── scene dispatch ──
function drawUboatExt(ctx, t) {                                                          // outside: open sea at dusk, conning tower silhouette
  const hy = 620;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#10162a'); g.addColorStop(0.72, '#2a3450'); g.addColorStop(1, '#4a4438');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = '#5a6880';
  for (let i = 0; i < 4; i++) { const cx = (i * 620 + 140 + t * 7) % (W + 500) - 250, cy = 120 + i * 46; ctx.beginPath(); ctx.ellipse(cx, cy, 190 - i * 18, 26 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#1c2438'); sg.addColorStop(1, '#0d1120');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const wy = hy + 26 + i * 42, wo = 34 * Math.sin(t * 0.9 + i * 1.7); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
  const bx = 1180, swx = 14 * Math.sin(t * 0.5);                                          // conning tower silhouette
  ctx.fillStyle = '#0a0d18';
  ctx.beginPath(); ctx.moveTo(bx - 190 + swx, hy); ctx.lineTo(bx - 150 + swx, hy - 150); ctx.lineTo(bx + 150 + swx, hy - 150); ctx.lineTo(bx + 190 + swx, hy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a0d18'; ctx.fillRect(bx - 60 + swx, hy - 240, 120, 96);
  ctx.fillStyle = '#0a0d18'; ctx.beginPath(); ctx.moveTo(bx - 34 + swx, hy - 240); ctx.lineTo(bx + swx, hy - 330); ctx.lineTo(bx + 34 + swx, hy - 240); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,110,0.5)'; ctx.fillRect(bx - 44 + swx, hy - 128, 26, 18); ctx.fillRect(bx + 20 + swx, hy - 128, 26, 18);
  glow(ctx, bx + swx, hy - 122, 130, '255,190,110', 0.12 + 0.04 * Math.sin(t * 1.3));
  ctx.fillStyle = '#0a0d18'; ctx.beginPath(); ctx.moveTo(bx - 620 + swx, hy - 8); ctx.quadraticCurveTo(bx - 320 + swx, hy - 26, bx - 190 + swx, hy - 14); ctx.lineTo(bx + 190 + swx, hy - 14); ctx.quadraticCurveTo(bx + 340 + swx, hy - 24, bx + 640 + swx, hy - 8); ctx.lineTo(bx + 640 + swx, hy + 30); ctx.lineTo(bx - 620 + swx, hy + 30); ctx.closePath(); ctx.fill();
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
function drawSc0(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot === 0) { drawUboatExt(ctx, t); return; }
  if (shot === 1) { drawTorpedoRoom(ctx, t); return; }
  if (shot === 2) { drawControlRoom(ctx, t); return; }
  const L = layer(cam, 1);
  drawRadioInt(ctx, L, t);
  drawStool(ctx, L, OPEX);
  drawOperator(ctx, L, t);
}
function drawSc1(ctx, cam, t) { drawQuestions(ctx, t, shotAt(t).f); }
function drawSurfacedAerials(ctx, t) {                                                   // outside: surfaced, aerials against the sky
  const hy = 560;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#141a2a'); g.addColorStop(0.7, '#2e3a58'); g.addColorStop(1, '#3c3f46');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = '#5a6880';
  for (let i = 0; i < 3; i++) { const cx = (i * 700 + 300 + t * 9) % (W + 600) - 300, cy = 110 + i * 52; ctx.beginPath(); ctx.ellipse(cx, cy, 210 - i * 20, 28 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#1e2840'); sg.addColorStop(1, '#0d1120');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  const heave = 16 * Math.sin(t * 0.7), bx = 960;
  ctx.strokeStyle = 'rgba(200,214,236,0.18)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 30 + i * 52, wo = 40 * Math.sin(t * 1.0 + i * 1.6); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 9, W + 40 + wo, wy); ctx.stroke(); }
  ctx.fillStyle = '#0d1120';                                                              // hull riding a swell
  ctx.beginPath(); ctx.moveTo(bx - 560, hy + 60 + heave); ctx.quadraticCurveTo(bx - 300, hy + 8 + heave, bx, hy + heave);
  ctx.quadraticCurveTo(bx + 300, hy + 8 + heave, bx + 560, hy + 60 + heave); ctx.lineTo(bx + 560, hy + 130 + heave); ctx.lineTo(bx - 560, hy + 130 + heave); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a0d18'; ctx.fillRect(bx - 130, hy - 90 + heave, 260, 96);
  ctx.strokeStyle = '#0a0d18'; ctx.lineWidth = 7;                                          // loop antenna + aerial wire
  ctx.beginPath(); ctx.arc(bx + 40, hy - 130 + heave, 52, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 40, hy - 90 + heave); ctx.lineTo(bx - 40, hy - 250 + heave); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(bx - 40, hy - 240 + heave); ctx.quadraticCurveTo(bx + 500, hy - 300 + heave, bx + 560, hy - 60 + heave); ctx.stroke();
  ctx.fillStyle = 'rgba(255,190,110,0.4)'; ctx.fillRect(bx - 96, hy - 70 + heave, 22, 14);
  glow(ctx, bx, hy - 60 + heave, 220, '255,190,110', 0.08 + 0.03 * Math.sin(t * 1.1));
}
function drawSc2(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawSurfacedAerials(ctx, t); }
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
