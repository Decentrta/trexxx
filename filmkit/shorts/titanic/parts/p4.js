// @@SCENERY@@
// ── Titanic wireless world: ONE world scale (figure 280 u = 1.7 m), desks, key, receivers, bunk ──
const DESK = { x0: -20, x1: 620, top: -150 };
const KEYB = { x0: 0, x1: 100, knob: [24, -196] };                                       // the key at the desk's left end, within the seated operator's reach
const OPX = -70, ASX = 650;                                                              // stool positions: each operator sits BESIDE a desk end, hip on the seat
const WALLI = { x: -1100, y: -1000, w: 2560, h: 1000 };
const BUNK = { x0: 760, x1: 1080, y0: -350, y1: -80 };
const MORSE_EV = [[0, 3, 0.2], [0, 5, 0.3], [1, 3, 0.2], [8, 1, 0.3], [8, 6, 0.3]];
function keyTap(t) { let m = 0; for (const [s, c, o] of MORSE_EV) m = Math.max(m, bump(t, cueT(s, c, o), cueT(s, c, o) + 1.4, 0.08)); return m; }
function cardActive(t, sec) {                                                           // a card is up in this section — labels stand down
  for (let i = 0; i < CARDS.length; i++) {
    const c = CARDS[i]; if (c.sec !== sec) continue;
    const t0 = CUE_T[G(c.sec, c.cue)];
    let t1 = cueEnd(c.sec, c.cue + (c.span ? c.span - 1 : 0));
    if (i + 1 < CARDS.length) t1 = Math.min(t1, CUE_T[G(CARDS[i + 1].sec, CARDS[i + 1].cue)]);
    if (t1 > t0 + 0.25 && t >= t0 - 0.1 && t <= t1) return true;
  }
  return false;
}
let SNAPC = null;
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
const PAL_ASST = { ...PALS.marconi, shirt: '#8d7f68', shirtD: '#6e6250', pants: '#3c3831', pantsD: '#2d2a25', vest: '#4a3b2a' };   // the assistant: tweed jacket
const PAL_OFF = { ...PALS.marconi, shirt: '#33405c', shirtD: '#27314a', pants: '#27314a', pantsD: '#1d2537', vest: '#33405c' };     // the officer: dark uniform jacket
const PAL_PAX = { ...PALS.marconi, shirt: '#6e5f4b', shirtD: '#54483a', pants: '#2e2a24', pantsD: '#221f1a', vest: '#3d3428' };    // a passenger: brown lounge suit, no cap
const PAL_CREW = { ...PALS.marconi, shirt: '#4a4438', shirtD: '#37332a', pants: '#27241d', pantsD: '#1c1a15', vest: '#332f26' };   // a crewman: dark working jacket
function drawWaistcoat(ctx, d, pal) {                                                    // 1912 civilian operator: dark waistcoat over a white shirt, no cap
  if (!pal || !pal.vest || !d || !d.neckS || !d.hipS || !isFinite(d.neckS[0] + d.neckS[1] + d.hipS[0] + d.hipS[1])) return;
  const [nx, ny] = d.neckS, [hx, hy] = d.hipS, len = Math.hypot(hx - nx, hy - ny);
  if (len < 10) return;
  const ux = (hx - nx) / len, uy = (hy - ny) / len, px = -uy, py = ux;
  const a = 0.14, b = 0.99, wA = len * 0.21, wB = len * 0.175;
  const ax = nx + ux * len * a, ay = ny + uy * len * a, bx = nx + ux * len * b, by = ny + uy * len * b;
  ctx.save();
  ctx.fillStyle = pal.vest;
  ctx.beginPath();
  ctx.moveTo(ax + px * wA, ay + py * wA); ctx.lineTo(bx + px * wB, by + py * wB);
  ctx.lineTo(bx - px * wB, by - py * wB); ctx.lineTo(ax - px * wA, ay - py * wA);
  ctx.closePath(); ctx.fill();
  if (DEEP) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(ax + px * wA, ay + py * wA); ctx.lineTo(ax + px * wA * 0.3, ay + py * wA * 0.3); ctx.lineTo(bx + px * wB * 0.3, by + py * wB * 0.3); ctx.lineTo(bx + px * wB, by + py * wB); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#f2ecdc';                                                             // the shirt showing in a V at the collar
  ctx.beginPath();
  ctx.moveTo(ax + px * wA * 0.8, ay + py * wA * 0.8); ctx.lineTo(nx + ux * len * 0.34, ny + uy * len * 0.34);
  ctx.lineTo(ax - px * wA * 0.8, ay - py * wA * 0.8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8a44c';                                                             // waistcoat buttons
  for (let i = 0; i < 3; i++) { const u = 0.46 + i * 0.16; ctx.beginPath(); ctx.arc(nx + ux * len * u, ny + uy * len * u, Math.max(1.5, len * 0.028), 0, 6.283); ctx.fill(); }
  ctx.restore();
}
const SITF = 1.28;                                                                       // seated figures: hip lands exactly on the stool seat (-134)
function fig(ctx, L, x, y, pal, pose, F, t, f) {
  const ff = f != null ? f : (pose && pose.name === 'sit' ? SITF : clamp(1.30 / Math.max(0.4, L.zl), 0.5, 2.2));
  if (pose && pose.name === 'sit') pose = Object.assign({}, pose, { hipDrop: 112, thighL: 76, shinL: 78 });   // hip ON the seat, feet on the floor via the leg IK
  const d = figure(ctx, L, x, y, pal, pose, F, t, { f: ff });
  const rw = p => [L.sx(x + (p[0] - x) * ff), L.sy(y + (p[1] - y) * ff)];                // dbg points are unscaled local units — map to the rendered screen pos
  d.headS = rw(d.head); d.neckS = rw(d.neck); d.hipS = rw(d.hip);
  d.rend = p => rw(p);
  d.ff = ff;
  drawWaistcoat(ctx, d, pal);
  return d;
}
function figAt(ctx, L, tx, ty, pal, pose, F, t, f) {                                     // snap the rendered hand onto a contact point
  const ff = f != null ? f : (pose && pose.name === 'sit' ? SITF : clamp(1.30 / Math.max(0.4, L.zl), 0.5, 2.2));
  if (!SNAPC) SNAPC = createCanvas(W, H);
  const sc = SNAPC.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
  const d0 = fig(sc, L, 0, 0, pal, pose, F, t, ff);
  const x = tx - d0.handR[0] * ff, y = ty - d0.handR[1] * ff;
  if (!isFinite(x) || !isFinite(y)) throw new Error('figAt snap failed (NaN) at t=' + t.toFixed(2));
  const d = fig(ctx, L, x, y, pal, pose, F, t, ff);
  TOUCH.push({ x: x + d0.handR[0] * ff, y: y + d0.handR[1] * ff, tx, ty, z: L.zl });
  return d;
}
function figKey(ctx, L, x, y, pal, pose, F, t, f, target) {                              // seat the figure, then solve the arm so the rendered hand lands on target
  const ff = f == null ? SITF : f;
  if (pose && pose.name === 'sit') pose = Object.assign({}, pose, { hipDrop: 112, thighL: 76, shinL: 78 });
  const s = 280 / 300, UL = 56 * s, FA = 52 * s;
  if (!SNAPC) SNAPC = createCanvas(W, H);
  const sc = SNAPC.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
  const d0 = fig(sc, L, x, y, pal, pose, F, t, ff);
  const hip = [d0.hip[0] - x, d0.hip[1] - y];                                            // post-rotation local units (pseudo-world minus origin)
  const vx = d0.neck[0] - d0.hip[0], vy = d0.neck[1] - d0.hip[1], vl = Math.hypot(vx, vy);
  if (!(vl > 4) || !isFinite(vl)) return fig(ctx, L, x, y, pal, pose, F, t, ff);
  const c = -vy / vl, sn = vx / vl;                                                      // lean rotation R(lean) = [[c,-sn],[sn,c]]
  const p = [(target[0] - x) / ff, (target[1] - y) / ff];                                // target: rendered world -> post-rotation local
  const rel = [p[0] - hip[0], p[1] - hip[1]];
  const tx = c * rel[0] + sn * rel[1] + hip[0], ty = -sn * rel[0] + c * rel[1] + hip[1]; // pre-rotation local frame (where the arm angles live)
  const shx = 10 * s, shy = hip[1] - 72 * s;
  let dx = tx - shx, dy = ty - shy, dist = Math.hypot(dx, dy);
  const dM = (UL + FA) * 0.995, dm = Math.abs(UL - FA) + 6;
  if (dist > dM) { dx *= dM / dist; dy *= dM / dist; dist = dM; }
  if (dist < dm) { const u = dm / Math.max(0.001, dist); dx *= u; dy *= u; dist = dm; }
  const phi = Math.atan2(dx, dy), psi = Math.acos(clamp((UL * UL + dist * dist - FA * FA) / (2 * UL * dist), -1, 1));
  const elbow = aS => { const ex = shx + Math.sin(aS) * UL, ey = shy + Math.cos(aS) * UL; return [aS, ex, ey, Math.atan2(tx - ex, ty - ey) - aS]; };
  const e1 = elbow(phi - psi), e2 = elbow(phi + psi), pick = e1[2] > e2[2] ? e1 : e2;    // the elbow that hangs lower reads naturally
  let Rs = pick[0] * 180 / Math.PI, Re = pick[3] * 180 / Math.PI;
  Re = ((Re + 540) % 360) - 180 + 1.6 * Math.sin(t * 2.1);                               // a small live beat at the key
  const d = fig(ctx, L, x, y, pal, Object.assign({}, pose, { Rs, Re }), F, t, ff);
  TOUCH.push({ x: x + (d.handR[0] - x) * ff, y: y + (d.handR[1] - y) * ff, tx: target[0], ty: target[1], z: L.zl });
  return d;
}
function figDesk(ctx, L, x, pal, pose, F, t, f, target) {                                // seated: solve the arm, hip on the stool; standing: keep the hand snap
  if (pose && pose.name === 'sit') return figKey(ctx, L, x, 0, pal, pose, F, t, f, target);
  return figAt(ctx, L, target[0], target[1], pal, pose, F, t, f);
}
const POSE = name => poseAt([[0, name, {}]], 0);
function rivets(ctx, x0, x1, y, n, z) { ctx.fillStyle = 'rgba(160,175,200,0.35)'; for (let i = 0; i < n; i++) { const rx = x0 + (i + 0.5) * (x1 - x0) / n; ctx.beginPath(); ctx.arc(rx, y, 3.5 * z, 0, 6.283); ctx.fill(); } }
function drawStool(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(x - 34), Y(-134), 68 * z, 12 * z);
  ctx.fillRect(S(x - 28), Y(-134), 9 * z, 134 * z);
  ctx.fillRect(S(x + 19), Y(-134), 9 * z, 134 * z);
  ctx.fillStyle = '#4a5162'; ctx.fillRect(S(x - 34), Y(-134), 68 * z, 5 * z);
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
  const z = L.zl, [hx, hy] = d.headS || [L.sx(d.head[0]), L.sy(d.head[1])], r = 44;
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 9 * z;
  ctx.beginPath(); ctx.arc(hx, hy + 6 * z, r * z, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#2a2e38';
  ctx.beginPath(); ctx.arc(hx - r * 0.92 * z, hy + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + r * 0.92 * z, hy + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(hx - r * 0.92 * z, hy + 24 * z); ctx.quadraticCurveTo(hx - (r + 30) * z, hy + 130 * z, hx - r * 0.3 * z, hy + 190 * z); ctx.stroke();
}
function drawRoomShell(ctx, L, t, o) {                                                   // shared cabin/room walls, floor, porthole inside the wall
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
  if (o && o.wood) {                                                                     // the Marconi room: wood wainscot panelling
    ctx.fillStyle = '#4a3826'; ctx.fillRect(S(WALLI.x), Y(-470), WALLI.w * z, 470 * z);
    ctx.fillStyle = 'rgba(18,12,6,0.45)';
    for (let x = WALLI.x + 60; x < WALLI.x + WALLI.w; x += 240) ctx.fillRect(S(x), Y(-440), 6 * z, 410 * z);
    ctx.fillStyle = '#5c4632'; ctx.fillRect(S(WALLI.x), Y(-486), WALLI.w * z, 16 * z);
    ctx.fillStyle = 'rgba(255,220,160,0.05)'; ctx.fillRect(S(WALLI.x), Y(-470), WALLI.w * z, 470 * z);
  }
  if (o && o.door) {                                                                     // the Silent Room door, sign on the upper panel
    const dx0 = 1120, dx1 = 1360;
    ctx.fillStyle = '#5c4632'; ctx.fillRect(S(dx0 - 10), Y(-830), (dx1 - dx0 + 20) * z, 830 * z);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(S(dx0), Y(-810), (dx1 - dx0) * z, 810 * z);
    ctx.fillStyle = 'rgba(18,12,6,0.5)'; ctx.fillRect(S(dx0 + 26), Y(-780), (dx1 - dx0 - 52) * z, 180 * z);
    ctx.fillRect(S(dx0 + 26), Y(-460), (dx1 - dx0 - 52) * z, 380 * z);
    ctx.fillStyle = '#8a94a6'; ctx.beginPath(); ctx.arc(S(dx1 - 28), Y(-420), 7 * z, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(S(dx0 + 22), Y(-606), (dx1 - dx0 - 44) * z, 92 * z);
    ctx.strokeStyle = 'rgba(60,50,30,0.8)'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(dx0 + 22), Y(-606), (dx1 - dx0 - 44) * z, 92 * z);
    if (o && o.noSignClaim) outlined(ctx, 'SILENT ROOM', S(dx0 + (dx1 - dx0) / 2), Y(-560), 30, '#20242c', 'center', 1);
    else label(ctx, 'silentroom', 'SILENT ROOM', S(dx0 + (dx1 - dx0) / 2), Y(-560), 30, '#20242c', 1, t, 'center');
  }
  ctx.fillStyle = '#10141f';                                                             // porthole, fully inside the wall
  ctx.beginPath(); ctx.arc(S(1900), Y(-640), 95 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#5a6272'; ctx.lineWidth = 10 * z; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,140,180,0.25)'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(S(1900), Y(-640), 62 * z, 0, 6.283); ctx.stroke();
}
function drawBunk(ctx, L) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), (BUNK.x1 - BUNK.x0) * z, 10 * z);
  ctx.fillStyle = '#4a4238'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 56 * z);
  ctx.fillStyle = '#5c5346'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 8 * z);
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z); ctx.fillRect(S(BUNK.x1 - 10), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z);
}
function drawDeskBase(ctx, L, x0, x1, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(x0), Y(DESK.top), (x1 - x0) * z, 20 * z);
  ctx.fillStyle = '#33261a';
  ctx.fillRect(S(x0 + 12), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z); ctx.fillRect(S(x1 - 42), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(x0 + 150), Y(DESK.top - 4), 100 * z, 12 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.55)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(S(x0 + 156), Y(DESK.top - 4 + i * 3.4)); ctx.lineTo(S(x0 + 244), Y(DESK.top - 4 + i * 3.4)); ctx.stroke(); }
}
function drawLamp(ctx, L, x, t, lit) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(S(x), Y(DESK.top)); ctx.lineTo(S(x), Y(DESK.top - 120)); ctx.stroke();
  ctx.fillStyle = lit > 0.02 ? '#caa54a' : '#2a2e38';
  ctx.beginPath(); ctx.ellipse(S(x + 26), Y(DESK.top - 128), 44 * z, 20 * z, -0.35, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 3 * z; ctx.stroke();
  if (lit > 0.02) glow(ctx, S(x + 30), Y(DESK.top - 160), 300 * z, '255,200,130', 0.16 * lit);
}
function drawPhonesOnDesk(ctx, L, x, t) {                                                // headphones resting on the desk
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.lineWidth = 11 * z; ctx.strokeStyle = '#3c414c';
  ctx.save(); ctx.translate(S(x), Y(DESK.top - 6));
  ctx.beginPath(); ctx.arc(0, 0, 52 * z, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#1c2028'; ctx.beginPath(); ctx.ellipse(-52 * z, 12 * z, 17 * z, 26 * z, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(52 * z, 12 * z, 17 * z, 26 * z, 0, 0, 6.283); ctx.fill();
  ctx.restore();
}
function marconigram(ctx, w, h, seed) {                                                  // a 1912 Marconi form: cream paper, dark header band, ruled blocks
  const sd = seed == null ? 0 : seed;
  ctx.fillStyle = sd % 2 ? '#efe7d3' : '#f3ecdb';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(96,84,60,0.55)'; ctx.lineWidth = Math.max(1, h * 0.012); ctx.strokeRect(-w / 2, -h / 2, w, h);
  const hb = h * 0.24;
  ctx.fillStyle = '#20242c'; ctx.fillRect(-w / 2 + w * 0.02, -h / 2 + h * 0.03, w * 0.96, hb);
  ctx.fillStyle = '#f3ecdb'; ctx.font = 'bold ' + Math.round(Math.max(30, h * 0.20)) + 'px CapFont';
  const tw = ctx.measureText('MARCONIGRAM').width;
  ctx.save(); ctx.translate(0, -h / 2 + h * 0.03 + hb / 2); if (tw > w * 0.88) ctx.scale((w * 0.88) / tw, 1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('MARCONIGRAM', 0, 0); ctx.restore();
  ctx.strokeStyle = 'rgba(96,84,60,0.5)'; ctx.lineWidth = Math.max(1, h * 0.010);
  for (let i = 1; i <= 3; i++) { const yy = -h / 2 + h * 0.03 + hb + (h * 0.70) * i / 4; ctx.beginPath(); ctx.moveTo(-w / 2 + w * 0.10, yy); ctx.lineTo(w / 2 - w * 0.10, yy); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -h / 2 + h * 0.03 + hb); ctx.lineTo(0, h / 2 - h * 0.06); ctx.stroke();
}
function marconigramW(ctx, L, x, y, w, h, rot, seed) {                                   // world-space form; header stays 30 px or more on screen
  const z = L.zl;
  ctx.save(); ctx.translate(L.sx(x), L.sy(y)); ctx.rotate(rot || 0);
  marconigram(ctx, w * z, h * z, seed);
  ctx.restore();
}
// ── cabins ──
function drawCabin(ctx, L, t, o) {                                                       // the Californian / Carpathia cabin: small desk, bunk, lamp
  const o2 = o || {};
  drawRoomShell(ctx, L, t);
  drawBunk(ctx, L);
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 5 * L.zl;
  ctx.beginPath(); ctx.moveTo(L.sx(240), L.sy(-150)); ctx.quadraticCurveTo(L.sx(180), L.sy(-40), L.sx(60), L.sy(-60)); ctx.stroke();
  drawDeskBase(ctx, L, DESK.x0, DESK.x1, t);
  drawReceiver(ctx, L, 240, 190, 200, t, o2.live ? keyTap(t) : 0);
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 700, t, o2.lit == null ? 1 : o2.lit);
  if (o2.phonesDown) drawPhonesOnDesk(ctx, L, 610, t);
}
function drawWirelessRoom(ctx, L, t, o) {                                                // the Titanic's room: long desk, two sets, two operators
  const o2 = o || {};
  drawRoomShell(ctx, L, t, { wood: 1, door: 1, noSignClaim: o2.noSignClaim });
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.strokeStyle = '#4a5162'; ctx.lineWidth = 14 * z;                                   // overhead shelf/wire run
  ctx.beginPath(); ctx.moveTo(S(-700), Y(-905)); ctx.lineTo(S(2200), Y(-905)); ctx.stroke();
  drawDeskBase(ctx, L, DESK.x0, 1000, t);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(700), Y(DESK.top), 360 * z, 20 * z);         // assistant's writing desk, clear of the chief's stool
  ctx.fillStyle = '#33261a'; ctx.fillRect(S(720), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z); ctx.fillRect(S(990), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z);
  drawReceiver(ctx, L, 240, 190, 200, t, o2.live ? 1 : 0);
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 960, t, 1);
  const stack = o2.stack == null ? 3 : o2.stack;                                         // Marconigram forms propped on the assistant desk
  for (let i = 0; i < stack; i++) marconigramW(ctx, L, 820 + (i % 2) * 12, DESK.top - 74 - Math.floor(i / 2) * 22, 200, 140, (hash(i * 3 + 1) - 0.5) * 0.08, i);
  glow(ctx, S(300), Y(-360), 260 * z, '255,190,110', 0.1);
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
  if (txt) outlined(ctx, txt, x + w / 2, y + h / 2, fs || 30, PALE, 'center', a == null ? 1 : a);
}
function arrow(ctx, x0, y0, x1, y1, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const dx = x1 - x0, dy = y1 - y0, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * 16, y1 - uy * 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * 22 - uy * 10, y1 - uy * 22 + ux * 10); ctx.lineTo(x1 - ux * 22 + uy * 10, y1 - uy * 22 - ux * 10); ctx.closePath(); ctx.fillStyle = '#8a94a6'; ctx.fill();
  ctx.restore();
}
function schShip(ctx, x, y, s, t, a, opts) {                                             // steamer icon: hull, superstructure, funnels, masts + aerial
  const o = opts || {};
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  const bob = 3 * Math.sin(t * 0.8 + x * 0.01);
  ctx.translate(x, y + bob);
  const L = s, H2 = L * 0.085;
  ctx.fillStyle = o.col || '#0d1322';
  ctx.beginPath();                                                                       // hull: long, low
  ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.lineTo(L / 2 - L * 0.06, H2); ctx.lineTo(-L / 2 + L * 0.05, H2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = o.col || '#0d1322';
  ctx.fillRect(-L * 0.30, -H2 * 1.1, L * 0.46, H2 * 1.1);                                // superstructure
  ctx.fillRect(-L * 0.10, -H2 * 1.9, L * 0.10, H2 * 0.8);                                // bridge
  for (let i = 0; i < 4; i++) { const fx = -L * 0.24 + i * L * 0.13; ctx.fillRect(fx, -H2 * 2.6, L * 0.055, H2 * 1.5); }   // four funnels
  ctx.strokeStyle = o.col || '#0d1322'; ctx.lineWidth = Math.max(2, L * 0.012);          // two masts
  ctx.beginPath(); ctx.moveTo(-L * 0.38, 0); ctx.lineTo(-L * 0.38, -H2 * 3.4); ctx.moveTo(L * 0.40, 0); ctx.lineTo(L * 0.40, -H2 * 3.2); ctx.stroke();
  ctx.lineWidth = Math.max(1, L * 0.006);
  ctx.beginPath(); ctx.moveTo(-L * 0.38, -H2 * 3.3); ctx.quadraticCurveTo(0, -H2 * 2.7, L * 0.40, -H2 * 3.1); ctx.stroke();  // aerial between the masts
  ctx.restore();
  return { left: x - L / 2, right: x + L / 2, top: y - H2 * 3.4 };
}
function shipNight(ctx, t, o) {                                                          // outside shot: a 1912 liner at night - black hull with sheer and clipper bow, white superstructure, raked buff-topped funnels, masts + aerial, lit portholes; optional ice field
  const o2 = o || {};
  const hy = 560;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#0d1424'); g.addColorStop(0.72, '#1d2539'); g.addColorStop(1, '#272e42');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(150,158,172,0.28)';
  for (let i = 0; i < 3; i++) { const cx = (i * 760 + 260 + t * 6) % (W + 700) - 350, cy = 110 + i * 50; ctx.beginPath(); ctx.ellipse(cx, cy, 230 - i * 22, 30 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#182238'); sg.addColorStop(1, '#0a0e1a');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  const hg = ctx.createLinearGradient(0, hy - 90, 0, hy + 30);                          // moonlight lying along the horizon
  hg.addColorStop(0, 'rgba(150,170,210,0)'); hg.addColorStop(0.7, 'rgba(150,170,210,0.15)'); hg.addColorStop(1, 'rgba(150,170,210,0)');
  ctx.fillStyle = hg; ctx.fillRect(0, hy - 90, W, 120);
  if (o2.ice) {                                                                          // the ice field: bergs on the horizon, floes drifting near the camera
    const berg = (bx, bw, bh, seed) => {
      ctx.fillStyle = '#6d7c9a';
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, hy + 8);
      ctx.lineTo(bx - bw * 0.34, hy + 8 - bh * (0.55 + 0.2 * hash(seed)));
      ctx.lineTo(bx - bw * 0.05, hy + 8 - bh);
      ctx.lineTo(bx + bw * 0.22, hy + 8 - bh * (0.62 + 0.2 * hash(seed + 3)));
      ctx.lineTo(bx + bw * 0.48, hy + 8 - bh * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(205,218,240,0.85)'; ctx.lineWidth = 3;                     // moonlit rim on the lit faces
      ctx.beginPath(); ctx.moveTo(bx - bw * 0.34, hy + 8 - bh * (0.55 + 0.2 * hash(seed))); ctx.lineTo(bx - bw * 0.05, hy + 8 - bh); ctx.lineTo(bx + bw * 0.22, hy + 8 - bh * (0.62 + 0.2 * hash(seed + 3))); ctx.stroke();
    };
    berg(230, 340, 120, 1); berg(1560, 430, 150, 7); berg(1080, 200, 58, 13);
    for (let i = 0; i < 16; i++) {
      const fx = (hash(i * 5 + 2) * 2200 + t * 2.5) % 2200 - 140, fy = hy + 26 + hash(i * 9 + 4) * 320, fw = 44 + hash(i * 3) * 120;
      ctx.fillStyle = i % 3 ? 'rgba(158,174,202,0.8)' : 'rgba(198,210,232,0.85)';
      ctx.beginPath(); ctx.ellipse(fx, fy, fw, fw * 0.22, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(210,222,244,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx - fw * 0.7, fy - fw * 0.12); ctx.quadraticCurveTo(fx, fy - fw * 0.3, fx + fw * 0.7, fy - fw * 0.12); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(200,214,236,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 30 + i * 52, wo = 30 * Math.sin(t * 0.9 + i * 1.6); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
  const heave = 10 * Math.sin(t * 0.6), turn = o2.turn ? ramp(o2.turn, 0, 1) * 0.05 : 0;
  ctx.save(); ctx.translate(960, hy + 14 + heave); ctx.rotate(turn * 0.3);
  const L = o2.small ? 640 : 940, H2 = L * 0.075;                                        // hull side ~1/13 of the hull length: low, long, like the real liner
  const NF = o2.funnels == null ? 4 : o2.funnels;
  ctx.fillStyle = '#0a0e18';                                                             // the hull: black, sheer rising to a clipper bow, counter stern
  ctx.beginPath();
  ctx.moveTo(L * 0.5, -H2 * 1.95);
  ctx.quadraticCurveTo(L * 0.508, -H2 * 0.9, L * 0.485, H2 * 0.35);
  ctx.lineTo(-L * 0.45, H2 * 0.62);
  ctx.quadraticCurveTo(-L * 0.5, H2 * 0.3, -L * 0.5, -H2 * 0.35);
  ctx.lineTo(-L * 0.455, -H2 * 0.95);
  ctx.quadraticCurveTo(-L * 0.1, -H2 * 1.02, L * 0.3, -H2 * 1.1);
  ctx.lineTo(L * 0.3, -H2 * 1.48);
  ctx.quadraticCurveTo(L * 0.42, -H2 * 1.52, L * 0.47, -H2 * 1.6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(175,195,230,0.4)'; ctx.lineWidth = 2.5;                       // moonlit edge along the sheer
  ctx.beginPath(); ctx.moveTo(-L * 0.455, -H2 * 0.95); ctx.quadraticCurveTo(-L * 0.1, -H2 * 1.02, L * 0.3, -H2 * 1.1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L * 0.3, -H2 * 1.48); ctx.quadraticCurveTo(L * 0.42, -H2 * 1.52, L * 0.47, -H2 * 1.6); ctx.stroke();
  ctx.fillStyle = '#3d4557';                                                             // white superstructure, reading dim under night sky
  ctx.fillRect(-L * 0.30, -H2 * 1.8, L * 0.57, H2 * 0.72);                               // main deckhouse
  ctx.fillStyle = '#4d566b';
  ctx.fillRect(-L * 0.30, -H2 * 1.8, L * 0.57, H2 * 0.07);
  ctx.fillStyle = '#39415a';
  ctx.fillRect(-L * 0.26, -H2 * 2.35, L * 0.46, H2 * 0.55);                              // boat deck tier
  ctx.fillStyle = '#141a28';                                                             // lifeboats on their davits
  for (let bx = L * 0.15; bx > -L * 0.24; bx -= L * 0.048) ctx.fillRect(bx - L * 0.017, -H2 * 2.35 - H2 * 0.22, L * 0.034, H2 * 0.22);
  ctx.fillStyle = '#434c60';                                                             // the bridge, forward of the funnels
  ctx.beginPath(); ctx.moveTo(L * 0.14, -H2 * 2.35); ctx.lineTo(L * 0.24, -H2 * 2.35); ctx.lineTo(L * 0.235, -H2 * 2.8); ctx.lineTo(L * 0.155, -H2 * 2.8); ctx.closePath(); ctx.fill();
  for (let i = 0; i < NF; i++) {                                                         // raked funnels, buff with black tops
    const cx0 = NF === 4 ? L * 0.06 - i * L * 0.13 : NF === 2 ? L * 0.02 - i * L * 0.26 : -L * 0.08;
    const fw = L * 0.021, fb = -H2 * 2.35, ft = -H2 * 3.9, rake = L * 0.016;
    ctx.fillStyle = '#6b5124';
    ctx.beginPath(); ctx.moveTo(cx0 - fw, fb); ctx.lineTo(cx0 + fw, fb); ctx.lineTo(cx0 + fw * 0.92 - rake, ft); ctx.lineTo(cx0 - fw * 0.92 - rake, ft); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a0e18';
    ctx.beginPath(); ctx.moveTo(cx0 - fw * 0.92 - rake, ft + (fb - ft) * 0.24); ctx.lineTo(cx0 + fw * 0.92 - rake, ft + (fb - ft) * 0.24); ctx.lineTo(cx0 + fw * 0.92 - rake, ft); ctx.lineTo(cx0 - fw * 0.92 - rake, ft); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#0a0e18'; ctx.lineWidth = Math.max(4, L * 0.006);                   // two masts, raked, with stays and the aerial between them
  const m1x = L * 0.245, m1y = -H2 * 4.6, m2x = -L * 0.38, m2y = -H2 * 4.3;
  ctx.beginPath(); ctx.moveTo(m1x, -H2 * 2.35); ctx.lineTo(m1x - L * 0.03, m1y); ctx.moveTo(m2x, -H2 * 0.95); ctx.lineTo(m2x - L * 0.03, m2y); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,214,236,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(m1x - L * 0.03, m1y); ctx.lineTo(L * 0.5, -H2 * 1.95); ctx.moveTo(m2x - L * 0.03, m2y); ctx.lineTo(-L * 0.47, -H2 * 0.95); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(m1x - L * 0.03, m1y); ctx.quadraticCurveTo((m1x + m2x) / 2, Math.min(m1y, m2y) + H2 * 1.1, m2x - L * 0.03, m2y); ctx.stroke();
  if (!o2.dark) {                                                                        // lit portholes and deckhouse windows
    ctx.fillStyle = 'rgba(255,196,120,0.85)';
    for (const py of [-H2 * 0.75, -H2 * 0.4]) for (let px = -L * 0.4; px < L * 0.36; px += L * 0.045) { ctx.beginPath(); ctx.arc(px, py, Math.max(2.2, L * 0.0026), 0, 6.283); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,208,140,0.75)';
    for (let px = -L * 0.27; px < L * 0.24; px += L * 0.05) ctx.fillRect(px, -H2 * 1.62, L * 0.014, H2 * 0.3);
    for (let px = -L * 0.23; px < L * 0.17; px += L * 0.05) ctx.fillRect(px, -H2 * 2.12, L * 0.014, H2 * 0.26);
    glow(ctx, 0, -H2 * 1.8, L * 0.45, '255,200,130', o2.dim ? 0.05 : 0.10);
  }
  ctx.restore();
  if (o2.dark) { ctx.fillStyle = 'rgba(5,8,16,0.10)'; ctx.fillRect(0, 0, W, H); }        // a light veil only - the ice and the silhouette must read
  label(ctx, (o2.id || 'ship') + '-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8 * (o2.label == null ? 1 : o2.label), t, 'right');
}
function drawCalifornianNight(ctx, t) { shipNight(ctx, t, { ice: true, dark: true, id: 'californian', small: true, funnels: 1 }); }
function drawTitanicNight(ctx, t) { shipNight(ctx, t, { id: 'titanic' }); }
function drawTwoShips(ctx, t) {                                                          // the Californian dark, the Titanic lit, ice between them
  shipNight(ctx, t, { id: 'twoships', ice: true });
  ctx.fillStyle = 'rgba(5,8,16,0.30)'; ctx.fillRect(0, 0, 620, H);                       // the Californian side goes dark, the ice still reads
  label(ctx, 'two-dark', 'CALIFORNIAN \u00b7 DARK', 300, 640, 30, PALE, 0.85, t, 'center');
  label(ctx, 'two-lit', 'TITANIC \u00b7 LIGHTS ON', 1620, 640, 30, PALE, 0.85, t, 'center');
}
// @@RENDERFRAME-HELPERS@@
function drawRotaBars(ctx, t, f) {                                                       // ch1: a 24-hour bar, two night blocks fill
  drawSchedBg(ctx);
  const x0 = 260, x1 = 1660, y0 = 430, bh = 96;
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0, x1 - x0, bh);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, x1 - x0, bh);
  for (let i = 1; i < 24; i++) { const tx = x0 + (x1 - x0) * i / 24; ctx.strokeStyle = 'rgba(138,148,166,0.35)'; ctx.lineWidth = i % 6 === 0 ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(tx, y0); ctx.lineTo(tx, y0 + bh); ctx.stroke(); }
  const at = h => x0 + (x1 - x0) * h / 24;
  const b1 = ramp(t, cueT(2, 1, 0), cueT(2, 1, 0) + 1.2), b2 = ramp(t, cueT(2, 2, 0), cueT(2, 2, 0) + 1.2);
  const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
  ctx.fillStyle = `rgba(255,138,76,${(0.85 * pulse).toFixed(3)})`; ctx.fillRect(at(20), y0 + 10, (at(26) - at(20)) * b1, bh - 20);
  ctx.fillStyle = `rgba(201,212,232,${(0.8 * pulse).toFixed(3)})`; ctx.fillRect(at(2), y0 + 10, (at(8) - at(2)) * b2, bh - 20);
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0 - 78, x1 - x0, 56);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0 - 78, x1 - x0, 56);
  label(ctx, 'rota-scale', 'ONE DAY \u00b7 24 HOURS', (x0 + x1) / 2, y0 - 50, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
  if (f > 0.7) { ctx.fillStyle = `rgba(12,19,34,${(0.4 * ramp(f, 0.7, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
}
function drawLedgerScene(ctx, cam, t, live) {                                            // ch1: two men shared one desk - one at the key, one writing up the accounts
  const L = layer(cam, 1);
  drawCabin(ctx, L, t, { lit: 1, live: live ? 1 : 0 });
  drawStool(ctx, L, 640); drawStool(ctx, L, OPX);
  const d = figKey(ctx, L, 640, 0, keeperPal(t), keeperPose(t), keeperFace(t), t, null, [560, -170]);
  drawHeadphones(ctx, L, d, t);
  const d2 = figKey(ctx, L, OPX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.1, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, KEYB.knob);
  drawHeadphones(ctx, L, d2, t);
}
function drawRack(ctx, t, f) {                                                           // ch2: the pigeonhole rack fills with Marconigrams
  drawSchedBg(ctx);
  const drift = 8 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(drift, 5 * Math.sin(t * 0.4 + 1));
  const rx = 420, ry = 262, cw = 300, ch = 190;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(rx - 30, ry - 28, 3 * cw + 60, 2 * ch + 92);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(rx - 30, ry - 28, 3 * cw + 60, 16);
  const fill = ramp(f, 0.06, 0.9);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const cx = rx + c * cw, cy = ry + r * ch;
    ctx.fillStyle = '#2c2118'; ctx.fillRect(cx + 8, cy + 8, cw - 16, ch - 16);
    const cell = clamp(fill * 6 - (r * 3 + c), 0, 1);
    const n = Math.floor(cell * 2.2);
    for (let k = 0; k < n; k++) { ctx.save(); ctx.translate(cx + cw / 2 - k * 16, cy + ch / 2 + 4 - k * 5); ctx.rotate((hash(r * 7 + c * 3 + k) - 0.5) * 0.12); marconigram(ctx, 232, 150, r * 3 + c * 2 + k); ctx.restore(); }
  }
  ctx.fillStyle = '#4a3826'; ctx.fillRect(300, 700, 1320, 26);                           // the desk under the rack, forms piling up
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(330, 726, 46, 90); ctx.fillRect(1614, 726, 46, 90);
  const pile = Math.floor(clamp(fill, 0, 1) * 9);
  for (let k = 0; k < pile; k++) { ctx.save(); ctx.translate(620 + (hash(k) - 0.5) * 180, 664 - k * 5); ctx.rotate((hash(k + 30) - 0.5) * 0.2); marconigram(ctx, 210, 132, k); ctx.restore(); }
  ctx.restore();
  label(ctx, 'rack-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCapeRace(ctx, t, f) {                                                       // ch2: ship to a station on a coast
  drawSchedBg(ctx);
  const drift = 10 * Math.sin(t * 0.28);
  ctx.save(); ctx.translate(drift, 6 * Math.sin(t * 0.36));
  const seaY = 600;
  ctx.fillStyle = 'rgba(38,58,96,0.4)'; ctx.fillRect(120, seaY, 1680, 220);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(120, seaY); ctx.lineTo(1800, seaY); ctx.stroke();
  for (let x = 160; x < 1800; x += 170) { ctx.beginPath(); ctx.moveTo(x, seaY + 26); ctx.quadraticCurveTo(x + 42, seaY + 14, x + 86, seaY + 26); ctx.stroke(); }
  ctx.fillStyle = '#3a4152';                                                             // the coast
  ctx.beginPath(); ctx.moveTo(180, 520); ctx.quadraticCurveTo(360, 470, 520, 540); ctx.lineTo(560, 820); ctx.lineTo(180, 820); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3242'; ctx.fillRect(300, 440, 130, 100);                           // the station building with its mast
  ctx.fillStyle = '#232837'; ctx.beginPath(); ctx.moveTo(285, 440); ctx.lineTo(365, 395); ctx.lineTo(445, 440); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(365, 395); ctx.lineTo(365, 330); ctx.moveTo(340, 342); ctx.lineTo(390, 342); ctx.stroke();
  schShip(ctx, 1350, seaY + 4, 330, t, 1, {});
  ctx.strokeStyle = 'rgba(255,138,76,0.8)'; ctx.lineWidth = 5; ctx.setLineDash([16, 14]);
  const ph = 0.55 + 0.45 * Math.sin(t * 2.0);
  ctx.globalAlpha = ph;
  ctx.beginPath(); ctx.moveTo(1200, seaY - 60); ctx.quadraticCurveTo(800, 430, 460, 480); ctx.stroke();
  ctx.globalAlpha = 1; ctx.setLineDash([]);
  arrow(ctx, 500, 486, 440, 470, 0.9);
  ctx.restore();
  label(ctx, 'cr-cape', 'CAPE RACE', 400, 590, 34, PALE, 0.95, t, 'center');
  label(ctx, 'cr-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawOpenSet(ctx, cam, t) {                                                      // ch3: the set with its cover off, two figures, a lamp
  const L = layer(cam, 1);
  drawRoomShell(ctx, L, t, { wood: 1, door: 1 });                                        // the repair happens in the Marconi room
  drawDeskBase(ctx, L, DESK.x0, DESK.x1, t);
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save();                                                                            // the cover, off and leaning
  ctx.translate(S(330), Y(-330)); ctx.rotate(0.5);
  ctx.fillStyle = '#232833'; ctx.fillRect(-120 * z, -12 * z, 240 * z, 22 * z);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 3 * z; ctx.strokeRect(-120 * z, -12 * z, 240 * z, 22 * z);
  ctx.restore();
  drawReceiver(ctx, L, 240, 190, 200, t, 0.2 + 0.2 * Math.sin(t * 0.7));
  ctx.save(); ctx.translate(S(310), Y(-320)); ctx.rotate(-0.2);                          // transformer with scorched leads
  ctx.fillStyle = '#20242e'; ctx.fillRect(-70 * z, -50 * z, 140 * z, 90 * z);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 3 * z;
  for (const dx of [-40, 0, 40]) { ctx.beginPath(); ctx.moveTo(dx * z, -50 * z); ctx.quadraticCurveTo(dx * 1.4 * z, -84 * z, dx * 1.8 * z, -70 * z); ctx.stroke(); }
  ctx.restore();
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 700, t, 1);
  drawStool(ctx, L, OPX); drawStool(ctx, L, ASX);
  const d1 = figKey(ctx, L, OPX, 0, keeperPal(t), POSE('sit'), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d1, t);
  const d2 = fig(ctx, L, ASX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.1, gx: 0.4, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t);
  drawHeadphones(ctx, L, d2, t);
  if (!cardActive(t, 4)) {
    label(ctx, 'openchief', 'CHIEF', L.sx(OPX), L.sy(-660), 30, PALE, 0.9, t, 'center');
    label(ctx, 'openasst', 'ASSISTANT', L.sx(ASX), L.sy(-660), 30, PALE, 0.9, t, 'center');
  }
}
function drawWarningIcons(ctx, t, f, mesaba) {                                          // ch4: six named ships, then the Mesaba question mark
  drawSchedBg(ctx);
  const drift = 8 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(drift, 4 * Math.sin(t * 0.4));
  const names = ['LA TOURAINE', 'CARONIA', 'NOORDAM', 'AMERIKA', 'BALTIC', 'CALIFORNIAN'];
  for (let i = 0; i < 6; i++) {
    const x = 300 + (i % 3) * 480, y = 330 + Math.floor(i / 3) * 320;
    const lit = bump(t, cueT(5, 0, 0) + i * 0.45, cueEnd(5, 1), 0.2);
    schShip(ctx, x, y, 300, t, 0.9, { col: lit > 0.02 ? '#1a2336' : '#0d1322' });
    if (lit > 0.02) { ctx.save(); ctx.globalAlpha = 0.5 * lit; ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 20, 150, 0, 6.283); ctx.stroke(); ctx.restore(); }
    label(ctx, 'warn' + i, names[i], x, y + 120, 30, lit > 0.02 ? '#ffd9a8' : PALE, lit > 0.02 ? 1 : 0.85, t, 'center');
  }
  if (mesaba > 0.02) {
    ctx.save(); ctx.globalAlpha = mesaba;
    schShip(ctx, 960, 180, 240, t, 1, { col: '#1a2336' });
    ctx.font = 'bold 64px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd9a8'; ctx.fillText('?', 1050, 120);
    ctx.restore();
  }
  ctx.restore();
  label(ctx, 'warn-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBridgeHandoff(ctx, t, f) {                                                  // ch4: an officer takes the slip on the bridge
  drawSchedBg(ctx);
  ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, 720);                                 // bridge front: windows inside the wall
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 720, W, H - 720);
  ctx.fillStyle = '#232c44';                                                             // window wall (windows fully inside)
  for (const wx of [180, 620, 1060, 1500]) { ctx.fillRect(wx, 160, 260, 330); ctx.fillStyle = '#232c44'; ctx.strokeStyle = '#3c465e'; ctx.lineWidth = 8; ctx.strokeRect(wx, 160, 260, 330); ctx.fillStyle = '#232c44'; }
  ctx.strokeStyle = 'rgba(140,155,180,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(W, 560); ctx.stroke();                 // bridge rail
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 22);
  const slipX = 930, slipY = 640;
  ctx.save(); ctx.translate(slipX, slipY); ctx.rotate(-0.05);                            // the message slip, between the two figures
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(-80, -26, 160, 52);
  ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-62, -14 + k * 12, 124, 4);
  ctx.restore();
  const L = { zl: 1, sx: wx => wx, sy: wy => wy };                                      // screen-locked: hands meet the slip on the bridge floor line
  const d1 = figAt(ctx, L, slipX - 86, slipY + 2, keeperPal(t), POSE('stand'), { psi: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);
  const d2 = figAt(ctx, L, slipX + 86, slipY + 2, PAL_OFF, POSE('stand'), { psi: 0, gx: 0.2, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);
  drawHeadphones(ctx, L, d1, t);
  label(ctx, 'br-op', 'OPERATOR', 790, 370, 30, PALE, 0.9, t, 'center');
  label(ctx, 'br-off', 'OFFICER', 1070, 370, 30, PALE, 0.9, t, 'center');
  label(ctx, 'bridge-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawEvansDay(ctx, t, f) {                                                       // ch5: one cabin, one man, the day-bar fills
  const L = layer(camAt(t), 1);
  drawCabin(ctx, L, t, { lit: 1 });
  drawStool(ctx, L, OPX);
  const d = figDesk(ctx, L, OPX, keeperPal(t), keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
  const x0 = 300, x1 = 1620, y0 = 880, bh = 60;                                          // the 24-hour day-bar
  ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(x0 - 14, y0 - 12, x1 - x0 + 28, bh + 24);
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0, x1 - x0, bh);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, x1 - x0, bh);
  const at = h => x0 + (x1 - x0) * h / 24;
  for (let i = 0; i < 24; i += 2) { ctx.strokeStyle = 'rgba(138,148,166,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(at(i), y0); ctx.lineTo(at(i), y0 + bh); ctx.stroke(); }
  const blocks = [[7, 8.5], [9, 12.5], [13, 15], [15, 17.5], [18, 23.333]];
  blocks.forEach((b, k) => b[2] = k);                                                    // each block staggers off its own beat, starting at cue 1
  for (const [h0, h1, k] of blocks) {
    const p = ramp(t, cueT(6, 1, 0) + k * 0.9, cueT(6, 1, 0) + k * 0.9 + 0.9); if (p <= 0.01) continue;
    ctx.fillStyle = 'rgba(255,138,76,0.9)'; ctx.fillRect(at(h0), y0 + 8, (at(h1) - at(h0)) * p, bh - 16);
  }
  label(ctx, 'evans-day', 'EVANS \u00b7 ONE DAY', (x0 + x1) / 2, y0 - 34, 30, PALE, 0.9, t, 'center');
  label(ctx, 'evans-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawWatchCompare(ctx, t, f) {                                                   // ch5: nearly 15 hours vs 6 hours each
  drawSchedBg(ctx);
  const x0 = 280, x1 = 1640;
  const bar = (y, hrs, col, tag) => {
    const w = (x1 - x0) * hrs / 15;
    ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y, x1 - x0, 84);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y, x1 - x0, 84);
    ctx.fillStyle = col; ctx.fillRect(x0, y + 8, w, 68);
    label(ctx, 'wc' + y, tag, x0 + 16, y + 42, 30, '#10141f', 1, t, 'left');
  };
  const g1 = ramp(t, cueT(6, 8, 0), cueT(6, 8, 0) + 0.8);
  const g2 = ramp(t, cueT(6, 9, 0), cueT(6, 9, 0) + 0.8);
  ctx.save(); ctx.globalAlpha = g1; bar(320, 14.83, '#ff8a4c', 'EVANS \u00b7 NEARLY 15 HOURS'); ctx.restore();
  ctx.save(); ctx.globalAlpha = g2;
  bar(560, 6, '#c9d4e8', 'PHILLIPS \u00b7 6 HOURS');
  bar(740, 6, '#c9d4e8', 'BRIDE \u00b7 6 HOURS');
  ctx.restore();
  label(ctx, 'wc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSplitDesks(ctx, t, f) {                                                     // ch6: two desks side by side, the left one goes dark
  drawSchedBg(ctx);
  const darkL = ramp(t, cueT(7, 3, 0), cueT(7, 3, 0) + 0.9);                            // Evans gives up late in the split-desk shot
  const half = (x0, litL, tapLive) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, 950, H); ctx.clip();
    ctx.fillStyle = litL > 0.5 ? '#1a2030' : '#10141f'; ctx.fillRect(x0, 0, 950, H);
    ctx.fillStyle = '#141a28'; ctx.fillRect(x0, 620, 950, 26);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(x0 + 150, 560, 640, 22);
    ctx.fillStyle = '#33261a'; ctx.fillRect(x0 + 180, 582, 34, 120); ctx.fillRect(x0 + 726, 582, 34, 120);
    ctx.fillStyle = '#232833'; ctx.fillRect(x0 + 260, 400, 200, 160); ctx.strokeStyle = '#151922'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 260, 400, 200, 160);
    ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(x0 + 330, 470, 44, 0, 6.283); ctx.fill();
    ctx.strokeStyle = tapLive > 0.02 ? '#ffb066' : (litL > 0.5 ? '#8a94a6' : '#4a5062'); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x0 + 330, 470, 44, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#20242e'; ctx.fillRect(x0 + 500, 420, 150, 130); ctx.strokeRect(x0 + 500, 420, 150, 130);
    ctx.fillStyle = '#20242e'; ctx.fillRect(x0 + 560, 508, 110, 34);                     // the key
    ctx.fillStyle = '#151922'; ctx.beginPath(); ctx.arc(x0 + 640, 496, 15, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#9aa2b0'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const ang = -0.2 + (tapLive > 0.02 ? 0.14 * Math.sin(t * 26) : 0);
    ctx.beginPath(); ctx.moveTo(x0 + 628, 500); ctx.lineTo(x0 + 628 + Math.cos(Math.PI + ang) * 56, 500 - Math.sin(ang) * 56); ctx.stroke();
    ctx.fillStyle = litL > 0.5 ? '#caa54a' : '#2a2e38';                                  // the lamp
    ctx.beginPath(); ctx.ellipse(x0 + 760, 520, 40, 18, -0.35, 0, 6.283); ctx.fill();
    if (litL > 0.5) glow(ctx, x0 + 764, 500, 240, '255,200,130', 0.14);
    ctx.lineWidth = 10; ctx.strokeStyle = litL > 0.5 ? '#3c414c' : '#2a2f38';            // headphones on the desk
    ctx.save(); ctx.translate(x0 + 430, 552); ctx.beginPath(); ctx.arc(0, 0, 46, Math.PI, 0); ctx.stroke(); ctx.restore();
    ctx.restore();
  };
  const tapT = keyTap(t);
  half(10, 1 - darkL, tapT);                                                             // the Californian's desk
  half(960, 1, tapT);                                                                    // the Titanic's desk
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, 60); ctx.lineTo(960, H - 60); ctx.stroke();
  label(ctx, 'spl-left', darkL > 0.5 ? 'CALIFORNIAN \u00b7 TURNED IN' : 'CALIFORNIAN', 485, 850, 30, PALE, 0.9, t, 'center');
  label(ctx, 'spl-right', 'TITANIC \u00b7 WORKING CAPE RACE', 1435, 850, 30, PALE, 0.9, t, 'center');
  label(ctx, 'split-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCottamCabin(ctx, cam, t, dim) {                                             // ch7: a figure, headphones, a lamp
  const L = layer(cam, 1);
  drawCabin(ctx, L, t, { lit: dim ? ramp(t, cueT(8, 1, 0), cueT(8, 1, 0) + 1.4) : 1, live: true });
  drawStool(ctx, L, OPX);
  const d = figDesk(ctx, L, OPX, keeperPal(t), keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
}
function drawCarpathiaUnderway(ctx, t) {                                                 // ch7: underway at night, the bow turns on its own sentence
  shipNight(ctx, t, { id: 'carpathia', turn: ramp(t, cueT(8, 3, 0), cueT(8, 3, 0) + 2.2), funnels: 2 });
}
function drawActPage(ctx, t, f) {                                                        // ch8: the Act, on paper
  drawSchedBg(ctx);
  const drift = 7 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(960 + drift, 520 + 5 * Math.sin(t * 0.4 + 1)); ctx.rotate(-0.015);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-440, -300, 880, 600);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(-380, -220 + i * 52); ctx.lineTo(380, -220 + i * 52); ctx.stroke(); }
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(-380, -262, 560, 20);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 3;                                       // a plain seal circle, no text
  ctx.beginPath(); ctx.arc(290, -180, 52, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(290, -180, 38, 0, 6.283); ctx.stroke();
  ctx.restore();
  label(ctx, 'act-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawClockDesk(ctx, cam, t) {                                                    // ch8: a desk with a figure, the clock shows a full circle
  const L = layer(cam, 1);
  drawRoomShell(ctx, L, t);
  const S = L.sx, Y = L.sy, z = L.zl;
  const cx = 1050, cy = -520, r = 120;                                                  // the clock, fully manned: a full amber ring
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 6 * z; ctx.stroke();
  ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 12 * z;
  ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * 0.78 * z, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 24; i++) { const a = i * 0.2618; ctx.strokeStyle = 'rgba(138,148,166,0.7)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(cx + Math.cos(a) * r * 0.9), Y(cy + Math.sin(a) * r * 0.9)); ctx.lineTo(S(cx + Math.cos(a) * r), Y(cy + Math.sin(a) * r)); ctx.stroke(); }
  drawDeskBase(ctx, L, DESK.x0, DESK.x1, t);
  drawReceiver(ctx, L, 240, 190, 200, t, 0.5 + 0.5 * Math.sin(t * 1.1));
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 700, t, 1);
  drawStool(ctx, L, OPX);
  const d = figKey(ctx, L, OPX, 0, keeperPal(t), POSE('sit'), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
  label(ctx, 'clock-24', 'MANNED AROUND THE CLOCK', S(cx), Y(cy + r + 56), 30, PALE, 0.9, t, 'center');
}
function drawQuietDesk(ctx, cam, t, dim) {                                               // ending: the Titanic desk, quiet
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: 0, stack: 8, noSignClaim: 1 });                    // the end-card panel covers the door sign, so it claims no text rect
  if (dim) { ctx.fillStyle = 'rgba(5,8,16,' + (0.55 * dim).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
}
// @@SCENES-DISPATCH@@
function drawHandover(ctx, cam, t) {                                                     // ch1: the midnight handover - the assistant comes in at the door
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: 0, stack: 5 });
  drawStool(ctx, L, OPX); drawStool(ctx, L, ASX);
  const d1 = figKey(ctx, L, OPX, 0, keeperPal(t), POSE('sit'), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d1, t);
  const u = ramp(shotAt(t).f, 0.05, 0.85), wx = lerp(1330, 1120, u);                     // the assistant walks in from the door
  figure(ctx, L, wx, 0, PAL_ASST, POSE('walkL'), { psi: 0, pitch: 0.08, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 42, vx: -42 });
}
function drawCounterScene(ctx, t) {                                                      // ch2: a passenger writes a Marconigram at the counter
  drawSchedBg(ctx);
  ctx.fillStyle = '#241d14'; ctx.fillRect(0, 0, W, 480);                                 // the purser's lobby wall
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 480, W, 280);                               // wood wainscot
  ctx.strokeStyle = 'rgba(18,12,6,0.5)'; ctx.lineWidth = 4;
  for (let x = 40; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x, 744); ctx.stroke(); }
  ctx.fillStyle = '#5c4632'; ctx.fillRect(0, 466, W, 14);
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 760, W, H - 760);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(120, 560, 1080, 30);                           // the counter
  ctx.fillStyle = '#33261a'; ctx.fillRect(150, 590, 26, 214); ctx.fillRect(1140, 590, 26, 214);
  ctx.save(); ctx.translate(650, 552); ctx.rotate(-0.04); marconigram(ctx, 220, 140, 4); ctx.restore();   // the form on the counter
  const L = { zl: 1, sx: wx => wx, sy: wy => wy };
  figAt(ctx, L, 612, 546, PAL_PAX, POSE('stand'), { psi: 0, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);   // hand resting on the form
  const cyc = Math.sin(t * 0.32), dir = Math.cos(t * 0.32) >= 0 ? 1 : -1;                // the crewman paces his run with the forms
  const wx = 1250 + 430 * cyc, spd = Math.abs(150 * Math.cos(t * 0.32));
  const d2 = figure(ctx, L, wx, 812, PAL_CREW, dir > 0 ? POSE('walk') : POSE('walkL'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: spd, vx: 150 * dir });
  if (d2 && d2.handR) {                                                                  // the forms in his hands, drawn at the hand so they stay held
    const hx = wx + d2.handR[0], hy = 812 + d2.handR[1];
    ctx.save(); ctx.translate(hx + 14, hy); ctx.rotate(0.1); marconigram(ctx, 96, 60, 9); ctx.rotate(-0.2); marconigram(ctx, 96, 60, 10); ctx.restore();
  }
  label(ctx, 'counter-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function nightBase(ctx, t, hy) {                                                         // shared night sky + sea for the deck exteriors
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#10182a'); g.addColorStop(0.72, '#1d2740'); g.addColorStop(1, '#252c40');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(200,214,236,0.5)';
  for (let i = 0; i < 46; i++) { const sx = (hash(i * 13) * 2100 + t * 3) % 2000 - 40, sy = hash(i * 7 + 2) * (hy - 80); ctx.fillRect(sx, sy, 2, 2); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#16203a'); sg.addColorStop(1, '#0a0e1a');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.14)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { const wy = hy + 34 + i * 60, wo = 26 * Math.sin(t * 0.8 + i * 1.7); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
}
function drawDeckWalk(ctx, t) {                                                          // ch3: the aerial run along the deck at night
  const hy = 700;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#141a29'; ctx.fillRect(0, hy, W, 150);                                // the deck planks
  ctx.strokeStyle = 'rgba(140,155,180,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(120 + i * 160, hy + 8); ctx.lineTo(20 + i * 160, hy + 148); ctx.stroke(); }
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 10;
  for (const mx of [220, 1700]) { ctx.beginPath(); ctx.moveTo(mx, hy); ctx.lineTo(mx, 190); ctx.stroke(); }                                // two masts
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(220, 205); ctx.quadraticCurveTo(960, 300, 1700, 210); ctx.stroke();   // the aerial, sagging
  ctx.strokeStyle = 'rgba(140,155,180,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();                 // the rail
  for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, hy); ctx.stroke(); }
  ctx.fillStyle = '#111726'; ctx.fillRect(760, 470, 400, 230);                           // a deckhouse
  ctx.fillStyle = 'rgba(255,196,120,0.8)'; ctx.fillRect(820, 520, 70, 90);               // one lit window
  glow(ctx, 855, 565, 200, '255,196,120', 0.12);
  const cyc = Math.sin(t * 0.36), dir = Math.cos(t * 0.36) >= 0 ? 1 : -1;                // a crewman on his walk along the deck
  const wx = 960 + 560 * cyc, spd = Math.abs(160 * Math.cos(t * 0.36));
  figure(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, hy - 2, PAL_CREW, dir > 0 ? POSE('walk') : POSE('walkL'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: spd, vx: 160 * dir });
  label(ctx, 'deckwalk-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBridgeExterior(ctx, t) {                                                    // ch4: the bridge from outside at night, one lamp on
  const hy = 620;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#0d1322'; ctx.fillRect(360, 250, 1200, 370);                          // the wheelhouse, seen from the wing
  ctx.strokeStyle = '#232c44'; ctx.lineWidth = 10; ctx.strokeRect(360, 250, 1200, 370);
  ctx.fillStyle = '#0a0f1c';                                                             // three windows, one lit
  ctx.fillRect(430, 310, 300, 220); ctx.fillRect(810, 310, 300, 220); ctx.fillRect(1190, 310, 300, 220);
  ctx.fillStyle = 'rgba(255,196,120,0.85)'; ctx.fillRect(818, 318, 284, 204);
  glow(ctx, 960, 420, 380, '255,196,120', 0.12);
  ctx.strokeStyle = 'rgba(140,155,180,0.4)'; ctx.lineWidth = 7;                          // the wing rail
  ctx.beginPath(); ctx.moveTo(0, 620); ctx.lineTo(W, 620); ctx.stroke();
  for (let x = 30; x < W; x += 150) { ctx.beginPath(); ctx.moveTo(x, 620); ctx.lineTo(x, 780); ctx.stroke(); }
  ctx.fillStyle = '#0e1422'; ctx.fillRect(0, 700, W, 26);                                // the wing deck edge
  label(ctx, 'brx-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCalifDeck(ctx, t) {                                                         // ch5: the Californian's deck at night, a single light
  const hy = 680;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#121828'; ctx.fillRect(0, hy, W, 170);                                // the deck
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1500, hy); ctx.lineTo(1500, 160); ctx.stroke();            // the mast
  ctx.strokeStyle = 'rgba(200,214,236,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1500, 175); ctx.quadraticCurveTo(960, 300, 300, 240); ctx.stroke();   // stays + aerial
  ctx.fillStyle = '#0d1322'; ctx.fillRect(180, 430, 420, 250);                           // the deckhouse, dark
  ctx.fillStyle = 'rgba(255,208,140,0.75)'; ctx.fillRect(240, 490, 64, 88);              // a single light
  glow(ctx, 272, 534, 240, '255,208,140', 0.14);
  ctx.strokeStyle = 'rgba(140,155,180,0.3)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 640); ctx.lineTo(W, 640); ctx.stroke();
  for (let x = 40; x < W; x += 170) { ctx.beginPath(); ctx.moveTo(x, 640); ctx.lineTo(x, hy); ctx.stroke(); }
  label(ctx, 'caldeck-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawQuietWater(ctx, t) {                                                       // ending: the ship on quiet water, lights low
  shipNight(ctx, t, { id: 'quiet', dim: true, label: 0 });                                              // the end card covers this shot - no ILLUSTRATION tag
  ctx.fillStyle = 'rgba(4,6,14,0.30)'; ctx.fillRect(0, 0, W, H);                        // a lighter veil than the wreck shots, so it never reads as black
}
function drawShoreAntenna(ctx, t) {                                                      // ch8: a shore station's antenna at night
  const hy = 640;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#131a10'; ctx.fillRect(0, hy, W, H - hy);                             // the headland
  ctx.fillStyle = '#0d1322'; ctx.fillRect(760, 430, 400, 230);                           // the station hut
  ctx.fillStyle = 'rgba(255,196,120,0.8)'; ctx.fillRect(830, 480, 80, 100);              // one lit window
  glow(ctx, 870, 530, 220, '255,196,120', 0.12);
  ctx.strokeStyle = '#0a0f1c'; ctx.lineWidth = 12;                                       // the antenna mast
  ctx.beginPath(); ctx.moveTo(1350, hy); ctx.lineTo(1350, 120); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(1230, hy); ctx.lineTo(1350, 260); ctx.moveTo(1470, hy); ctx.lineTo(1350, 260); ctx.stroke();   // guys
  ctx.strokeStyle = 'rgba(200,214,236,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1350, 140); ctx.quadraticCurveTo(900, 250, 430, 300); ctx.lineTo(430, 430); ctx.stroke();      // the wire down to the hut
  label(ctx, 'ant-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawRoomPair(ctx, cam, t, o) {                                                  // the Titanic's two men: the chief at the key, the assistant writing
  const o2 = o || {};
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: o2.live ? 1 : 0, stack: 5 });
  drawStool(ctx, L, OPX); drawStool(ctx, L, ASX);
  const d1 = figKey(ctx, L, OPX, 0, keeperPal(t), keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d1, t);
  let d2 = null;
  if (!o2.asstWalks) {
    d2 = figKey(ctx, L, ASX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.16, gx: o2.asstGx == null ? 0.55 : o2.asstGx, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, [740, -165]);
    drawHeadphones(ctx, L, d2, t);
  }
  return { L, d1, d2 };
}
function drawAccountBook(ctx, L, t) {                                                    // the accounts book, open under the assistant's hand
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save(); ctx.translate(S(740), Y(-152)); ctx.scale(z, z); ctx.rotate(-0.03);
  ctx.fillStyle = '#6d3423'; ctx.fillRect(-96, -44, 192, 88);
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(-88, -38, 176, 76);
  ctx.strokeStyle = 'rgba(60,60,80,0.45)'; ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-74, -22 + k * 15); ctx.lineTo(74, -22 + k * 15); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,60,50,0.6)'; ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, 38); ctx.stroke();
  ctx.restore();
}
function drawSlipAtHand(ctx, L, wx, d, t) {                                              // a message slip held in a walking figure's hand
  if (!d || !d.handR) return;
  ctx.save(); ctx.translate(L.sx(wx + d.handR[0] + 14), L.sy(d.handR[1])); ctx.rotate(0.1); marconigram(ctx, 96, 60, 9); ctx.restore();
}
function drawSilentRoom(ctx, t) {                                                        // the separate room with the transmitting gear
  drawSchedBg(ctx);
  ctx.fillStyle = '#241d14'; ctx.fillRect(0, 0, W, 470);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 470, W, 330);
  ctx.strokeStyle = 'rgba(18,12,6,0.5)'; ctx.lineWidth = 4;
  for (let x = 40; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 490); ctx.lineTo(x, 790); ctx.stroke(); }
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 800, W, H - 800);
  const tx = 420, ty = 330, tw = 560, th = 330, tap = keyTap(t);                         // the transmitter cabinet
  ctx.fillStyle = '#20242e'; ctx.fillRect(tx, ty, tw, th);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 4; ctx.strokeRect(tx, ty, tw, th);
  ctx.fillStyle = '#2c313e'; ctx.fillRect(tx, ty, tw, 18);
  const dcx = tx + tw * 0.30, dcy = ty + th * 0.42, dr = 86;                             // the tuning dial, live when the key is down
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, 6.283); ctx.fill();
  ctx.strokeStyle = tap > 0.02 ? '#ffb066' : '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, 6.283); ctx.stroke();
  const na = -2.4 + (tap > 0.02 ? 0.9 + 0.5 * Math.sin(t * 11) : 0.7);
  ctx.strokeStyle = tap > 0.02 ? '#ff8a4c' : '#9aa2b0'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(dcx, dcy); ctx.lineTo(dcx + Math.cos(na) * dr * 0.8, dcy + Math.sin(na) * dr * 0.8); ctx.stroke();
  ctx.fillStyle = '#151922';
  for (let i = 0; i < 4; i++) ctx.fillRect(tx + tw * 0.55 + i * 52, ty + 40, 26, 120);   // the valves
  const fx = 1330, fy = 560, fr = 120;                                                   // the motor-generator flywheel, turning
  ctx.fillStyle = '#2c313e'; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.stroke();
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(t * 9);
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 10;
  for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(fr * 0.85, 0); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(fx, fy, 22, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3;                                       // the aerial lead to the insulator
  ctx.beginPath(); ctx.moveTo(tx + tw * 0.5, ty); ctx.quadraticCurveTo(960, 120, 1560, 150); ctx.stroke();
  ctx.fillStyle = '#c8b028'; ctx.fillRect(1552, 142, 16, 16);
  if (tap > 0.02) glow(ctx, dcx, dcy, 260, '255,176,102', 0.14);
  label(ctx, 'sil-title', 'THE SILENT ROOM \u00b7 TRANSMITTING GEAR', 150, 116, 30, PALE, 0.9, t, 'left');
  label(ctx, 'sil-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawIceRoute(ctx, t) {                                                          // one warning, with a specific route
  drawSchedBg(ctx);
  schBox(ctx, 140, 430, 380, 110, 'CALIFORNIAN', t, 1, 34);
  schBox(ctx, 770, 430, 380, 110, 'WIRELESS ROOM', t, 1, 34);
  schBox(ctx, 1400, 430, 380, 110, 'THE BRIDGE', t, 1, 34);
  arrow(ctx, 520, 485, 770, 485, 1);
  arrow(ctx, 1150, 485, 1400, 485, 1);
  const u = ramp(t, cueT(5, 3, 0), cueT(5, 4, 0) + 1.5);                                 // the copied slip travels the route, arriving at the bridge
  if (u > 0.01 && u < 0.99) { ctx.save(); ctx.translate(lerp(330, 1590, u), 396); ctx.rotate(-0.04); marconigram(ctx, 130, 78, 6); ctx.restore(); }
  label(ctx, 'ice-title', 'ICE REPORT \u00b7 APRIL 14', 150, 116, 30, PALE, 0.9, t, 'left');
  label(ctx, 'ice-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSc0(ctx, cam, t) {                                                          // hook: Bride writing the accounts, the message trying to get through, the workplace
  const st = shotAt(t), shot = st.shot;
  const { L } = drawRoomPair(ctx, cam, t, { live: shot === 1 ? 1 : 0, asstGx: shot === 1 ? 0.25 : 0.55 });
  if (shot === 0) drawAccountBook(ctx, L, t);
  label(ctx, 'hk-room', 'TITANIC \u00b7 WIRELESS ROOM', 150, 116, 30, PALE, 0.9, t, 'left');
}
function drawSc1(ctx, cam, t) {                                                          // three rooms: the operating room, the silent room, the slip toward the bridge
  const st = shotAt(t), shot = st.shot;
  if (shot === 1) { drawSilentRoom(ctx, t); return; }
  drawRoomPair(ctx, cam, t, { live: 1 });
  const L = layer(cam, 1);
  label(ctx, 'map-chief', 'CHIEF', L.sx(OPX), L.sy(-516), 30, PALE, 0.9, t, 'center');
  label(ctx, 'map-asst', 'ASSISTANT', L.sx(ASX), L.sy(-516), 30, PALE, 0.9, t, 'center');
  if (shot === 2) {                                                                      // a crewman carries the slip up toward the bridge door
    const u = ramp(st.f, 0.08, 0.9), wx = lerp(760, 1250, u);
    const d3 = figure(ctx, L, wx, 0, PAL_CREW, POSE('walk'), { psi: 0, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 30, vx: 30 });
    drawSlipAtHand(ctx, L, wx, d3, t);
  }
}
function drawSc2(ctx, cam, t) {                                                          // the rota: two names, the rhythm, the early handover
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawRotaBars(ctx, t, st.f);
  else if (shot === 1) drawLedgerScene(ctx, cam, t, 0);
  else if (shot === 2) drawRoomPair(ctx, cam, t, { live: 1 });
  else drawHandover(ctx, cam, t);
}
function drawSc3(ctx, cam, t) {                                                          // the traffic: passengers at the counter, the rack filling, the accounts
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawCounterScene(ctx, t);
  else if (shot === 1) drawRack(ctx, t, st.f);
  else drawLedgerScene(ctx, cam, t, 0);
}
function drawSc4(ctx, cam, t) {                                                          // the handoff: paper to the bridge, the signal across the sea
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawBridgeHandoff(ctx, t, st.f);
  else drawCapeRace(ctx, t, st.f);
}
function drawSc5(ctx, cam, t) {                                                          // the warning in the accounts: writing when the Californian called, then the route
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawLedgerScene(ctx, cam, t, 1);
  else drawIceRoute(ctx, t);
}
function drawSc6(ctx, cam, t) {                                                          // the other desk: Evans's day alone, the Titanic's pair, his deck at night
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawEvansDay(ctx, t, st.f);
  else if (shot === 1) drawRoomPair(ctx, cam, t, { live: 0 });
  else drawCalifDeck(ctx, t);
}
function drawSc7(ctx, cam, t) {                                                          // one signal interrupts another: the two sets, Evans turns in, the two ships
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) { drawSplitDesks(ctx, t, st.f); return; }
  if (shot === 1) {                                                                      // his own cabin: the phones go down beside the key, the light dies
    const L = layer(cam, 1), f = st.f;
    const lit = Math.max(0.35, 1 - ramp(f, 0.5, 0.9));
    drawCabin(ctx, L, t, { lit });
    if (f > 0.45) drawPhonesOnDesk(ctx, L, 30, t);                                       // the phones rest where his hand lowers them
    drawStool(ctx, L, OPX);
    const k = ramp(f, 0.28, 0.42);
    const target = [lerp(KEYB.knob[0], 10, k), lerp(KEYB.knob[1], -160, k)];             // the hand slides from the knob onto the desk, both in reach
    const d = figDesk(ctx, L, OPX, keeperPal(t), keeperPose(t), keeperFace(t), t, null, target);
    if (f <= 0.42) drawHeadphones(ctx, L, d, t);
    return;
  }
  drawTwoShips(ctx, t);
}
function drawSc8(ctx, cam, t) {                                                          // the one who listened: Cottam at the set, the Carpathia turns, back to the set
  const st = shotAt(t), shot = st.shot;
  if (shot === 1) drawCarpathiaUnderway(ctx, t);
  else drawCottamCabin(ctx, cam, t, 0);
}
function drawSc9(ctx, cam, t) {                                                          // the work changes: Phillips sending, Bride carries the word out, the room unchanged
  const st = shotAt(t), shot = st.shot;
  if (shot === 1) { drawCarpathiaUnderway(ctx, t); return; }
  if (shot === 2) { drawRoomPair(ctx, cam, t, { live: 1 }); return; }
  const f = st.f;
  const { L } = drawRoomPair(ctx, cam, t, { live: 1, asstWalks: f > 0.15 });
  if (f > 0.15) {                                                                        // Bride carries a slip toward the silent-room door
    const wx = lerp(ASX, 1250, ramp(f, 0.15, 0.85));
    const d3 = figure(ctx, L, wx, 0, PAL_ASST, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 98, vx: 98 });
    drawSlipAtHand(ctx, L, wx, d3, t);
  }
}
function drawSc10(ctx, cam, t) {                                                         // what the job was: the desk, the new rules, the quiet water
  const st = shotAt(t), shot = st.shot;
  if (shot === 2) drawActPage(ctx, t, st.f);
  else if (shot === 3) drawQuietWater(ctx, t);
  else drawQuietDesk(ctx, cam, t, 0);
}
// @@RENDERFRAME@@
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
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
  else if (sec === 9) drawSc9(ctx, cam, t);
  else drawSc10(ctx, cam, t);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const sx = (((hash(i) * 2300 + t * (22 + 160 * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.05 + 0.05 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 10) drawEndCardText(ctx, t);
  captions(ctx, t);
  const fo = ramp(t, DUR - 1.0, DUR); if (fo > 0) { ctx.fillStyle = `rgba(3,5,12,${fo})`; ctx.fillRect(0, 0, W, H); }
}
