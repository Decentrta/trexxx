// @@SCENERY@@
// ── Titanic wireless world: ONE world scale (figure 280 u = 1.7 m), desks, key, receivers, bunk ──
const DESK = { x0: -20, x1: 620, top: -150 };
const KEYB = { x0: 0, x1: 100, knob: [24, -196] };                                       // the key at the desk's left end, within the seated operator's reach
const OPX = -70, ASX = 650;                                                              // stool positions: each operator sits BESIDE a desk end, hip on the seat
const WALLI = { x: -1100, y: -1000, w: 2560, h: 1000 };
const BUNK = { x0: 760, x1: 1080, y0: -350, y1: -80 };
const MORSE_EV = [[0, 2, 0.3], [0, 4, 0.3], [5, 6, 0.2], [7, 5, 0.3], [8, 6, 0.3], [8, 17, 0.3]]; // writer v2: evans's hello, the shut-up reply, the antillian ack, DDD, CQD, SOS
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
const PAL_COTTAM = { ...PALS.marconi, shirt: '#44523a', shirtD: '#333e2b', vest: '#5a4632', pants: '#2b2f3a', pantsD: '#20232c' };  // Cottam: his own clothes, not the Titanic pair's
const PAL_EVANS = { ...PALS.marconi, shirt: '#5a5348', shirtD: '#443e35', vest: '#3a3630', pants: '#2e3138', pantsD: '#22252b' };   // Evans: brown jersey, clearly not the Titanic pair
const WALL_CARP = ['#3d4a41', '#2f3a33', '#202823'];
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
  const wc = (o && o.wall) || ['#39404f', '#2b3140', '#1e2330'];                         // each ship gets its own wall tone
  let g = vgrad(ctx, Y(-1000), Y(0), wc, wc[1]);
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
    const sgx = S(dx0 + (dx1 - dx0) / 2);
    const pl = S(dx0 + 22), pr = S(dx1 - 22);
    if (pl > 60 && pr < W - 60) {                                                        // plaque + sign hide together instead of clipping
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(S(dx0 + 22), Y(-606), (dx1 - dx0 - 44) * z, 92 * z);
      ctx.strokeStyle = 'rgba(60,50,30,0.8)'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(dx0 + 22), Y(-606), (dx1 - dx0 - 44) * z, 92 * z);
      if (o && o.noSignClaim) outlined(ctx, 'SILENT ROOM', sgx, Y(-560), 30, '#20242c', 'center', 1);
      else label(ctx, 'silentroom', 'SILENT ROOM', sgx, Y(-560), 30, '#20242c', 1, t, 'center');
    }
  }
  if (o && o.ship) label(ctx, 'ship-' + o.ship.slice(4, 8), o.ship, 60, 802, 30, PALE, 0.9, t, 'left');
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
  drawRoomShell(ctx, L, t, { wall: o2.wall, ship: o2.ship });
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
  drawRoomShell(ctx, L, t, { wood: 1, door: 1, noSignClaim: o2.noSignClaim });           // ship label drawn last, after the furniture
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
  for (let i = 0; i < stack; i++) marconigramW(ctx, L, 830 + (i % 2) * 10, DESK.top - 52 - Math.floor(i / 2) * 16, 120, 84, (hash(i * 3 + 1) - 0.5) * 0.08, i);
  glow(ctx, S(300), Y(-360), 260 * z, '255,190,110', 0.1);
  label(ctx, 'ship-wr', 'RMS TITANIC', 1860, 802, 30, PALE, 0.9, t, 'right');            // bottom-right: the desk end covers the bottom-left corner
}
// ── schematic helpers (screen-space) ──
function drawSchedBg(ctx) {
  ctx.fillStyle = '#152036'; ctx.fillRect(0, 0, W, H);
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
  for (let i = 0; i < NF; i++) {                                                         // raked funnels, buff with black tops (or Cunard red)
    const cx0 = NF === 4 ? L * 0.06 - i * L * 0.13 : NF === 2 ? L * 0.02 - i * L * 0.26 : NF === 1 ? -L * 0.02 : -L * 0.08;
    const fw = NF === 1 ? L * 0.03 : L * 0.021, fb = -H2 * 2.35, ft = -H2 * 3.9, rake = L * 0.016;
    ctx.fillStyle = o2.redFunnel ? '#7a2f26' : '#6b5124';
    ctx.beginPath(); ctx.moveTo(cx0 - fw, fb); ctx.lineTo(cx0 + fw, fb); ctx.lineTo(cx0 + fw * 0.92 - rake, ft); ctx.lineTo(cx0 - fw * 0.92 - rake, ft); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a0e18';
    ctx.beginPath(); ctx.moveTo(cx0 - fw * 0.92 - rake, ft + (fb - ft) * 0.24); ctx.lineTo(cx0 + fw * 0.92 - rake, ft + (fb - ft) * 0.24); ctx.lineTo(cx0 + fw * 0.92 - rake, ft); ctx.lineTo(cx0 - fw * 0.92 - rake, ft); ctx.closePath(); ctx.fill();
  }
  const NM = o2.masts == null ? 2 : o2.masts;                                            // Titanic: two masts; Californian/Carpathia: four, with cranes
  ctx.strokeStyle = '#0a0e18'; ctx.lineWidth = Math.max(4, L * 0.006);                   // raked masts, with stays and the aerial between them
  const mastXs = NM === 2 ? [L * 0.245, -L * 0.38] : [L * 0.40, L * 0.13, -L * 0.20, -L * 0.44];
  const mastTop = mastXs.map((mx, i) => [mx - L * 0.02, (NM === 2 ? (i === 0 ? -H2 * 4.6 : -H2 * 4.3) : -H2 * (3.9 + 0.15 * (i % 2))) ]);
  ctx.beginPath();
  mastXs.forEach((mx, i) => { const base = NM === 2 ? (i === 0 ? -H2 * 2.35 : -H2 * 0.95) : -H2 * 1.1; ctx.moveTo(mx, base); ctx.lineTo(mastTop[i][0], mastTop[i][1]); });
  ctx.stroke();
  if (NM === 4) {                                                                        // cargo derricks at the masts
    ctx.lineWidth = Math.max(2.5, L * 0.004);
    ctx.beginPath();
    mastXs.forEach((mx, i) => { const ty = mastTop[i][1]; ctx.moveTo(mx, ty + H2 * 0.8); ctx.lineTo(mx + L * 0.045, ty + H2 * 1.3); ctx.moveTo(mx, ty + H2 * 0.8); ctx.lineTo(mx - L * 0.045, ty + H2 * 1.3); });
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,214,236,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mastTop[0][0], mastTop[0][1]); ctx.lineTo(L * 0.5, -H2 * 1.95); ctx.moveTo(mastTop[mastTop.length - 1][0], mastTop[mastTop.length - 1][1]); ctx.lineTo(-L * 0.47, -H2 * 0.95); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(mastTop[0][0], mastTop[0][1]); ctx.quadraticCurveTo((mastTop[0][0] + mastTop[mastTop.length - 1][0]) / 2, Math.min(mastTop[0][1], mastTop[mastTop.length - 1][1]) + H2 * 1.1, mastTop[mastTop.length - 1][0], mastTop[mastTop.length - 1][1]); ctx.stroke();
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
function drawCalifornianNight(ctx, t) {                                                  // the plain night sea - no ice in any frame near the end
  shipNight(ctx, t, { dark: true, id: 'californian', small: true, funnels: 1, masts: 4 });
  label(ctx, 'cal-night', 'THE CALIFORNIAN \u00b7 TURNED IN', 1830, 824, 30, PALE, 0.9, t, 'right');
}
function drawTitanicNight(ctx, t) { shipNight(ctx, t, { id: 'titanic' }); }
function drawTwoShips(ctx, t) {                                                          // the Californian dark, the Titanic lit, plain sea between them
  shipNight(ctx, t, { id: 'twoships' });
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
  ctx.strokeStyle = 'rgba(138,148,166,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);   // both night watches outlined from the start, so the chart never looks bare
  ctx.strokeRect(at(20), y0 + 10, at(24) - at(20), bh - 20); ctx.strokeRect(at(0), y0 + 10, at(2) - at(0), bh - 20); ctx.strokeRect(at(2), y0 + 10, at(8) - at(2), bh - 20);
  ctx.setLineDash([]);
  ctx.fillStyle = `rgba(255,138,76,${(0.85 * pulse).toFixed(3)})`;                          // Phillips 8 pm-2 am, wrapped over midnight
  ctx.fillRect(at(20), y0 + 10, (at(24) - at(20)) * b1, bh - 20); ctx.fillRect(at(0), y0 + 10, (at(2) - at(0)) * b1, bh - 20);
  ctx.fillStyle = `rgba(201,212,232,${(0.8 * pulse).toFixed(3)})`; ctx.fillRect(at(2), y0 + 10, (at(8) - at(2)) * b2, bh - 20);
  label(ctx, 'rota-h1', '8 PM', at(20), y0 + bh + 42, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-h3', '2 AM', at(2), y0 + bh + 42, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-h4', '8 AM', at(8), y0 + bh + 42, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-p', 'PHILLIPS', at(22), y0 + bh / 2 + 11, 30, '#232a3a', b1, t, 'center');
  label(ctx, 'rota-b', 'BRIDE', at(5), y0 + bh / 2 + 11, 30, '#232a3a', b2, t, 'center');
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0 - 78, x1 - x0, 56);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0 - 78, x1 - x0, 56);
  label(ctx, 'rota-scale', 'ONE DAY \u00b7 24 HOURS', (x0 + x1) / 2, y0 - 50, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
  if (f > 0.7) { ctx.fillStyle = `rgba(12,19,34,${(0.4 * ramp(f, 0.7, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
}
function drawLedgerScene(ctx, cam, t, live) {                                            // ch1: two men shared one desk - one at the key, one writing up the accounts
  const L = layer(cam, 1);
  drawCabin(ctx, L, t, { lit: 1, live: live ? 1 : 0, ship: 'RMS TITANIC' });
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
    for (let k = 0; k < n; k++) { ctx.save(); ctx.translate(cx + cw / 2 - k * 16, cy + ch / 2 + 4 - k * 5); ctx.rotate((hash(r * 7 + c * 3 + k) - 0.5) * 0.12); marconigram(ctx, 150, 96, r * 3 + c * 2 + k); ctx.restore(); }
  }
  ctx.fillStyle = '#4a3826'; ctx.fillRect(300, 700, 1320, 26);                           // the desk under the rack, forms piling up
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(330, 726, 46, 90); ctx.fillRect(1614, 726, 46, 90);
  const pile = Math.floor(clamp(fill, 0, 1) * 9);
  for (let k = 0; k < pile; k++) { ctx.save(); ctx.translate(620 + (hash(k) - 0.5) * 180, 664 - k * 5); ctx.rotate((hash(k + 30) - 0.5) * 0.2); marconigram(ctx, 140, 88, k); ctx.restore(); }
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
    label(ctx, 'openchief', 'CHIEF', L.sx(OPX), L.sy(-516), 30, PALE, 0.9, t, 'center');
    label(ctx, 'openasst', 'ASSISTANT', L.sx(ASX), L.sy(-516), 30, PALE, 0.9, t, 'center');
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
  drawCabin(ctx, L, t, { lit: 1, ship: 'RMS CALIFORNIAN' });
  drawStool(ctx, L, OPX);
  const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
  const x0 = 300, x1 = 1620, y0 = 812, bh = 56;                                          // the 24-hour day-bar, clear of the caption zone
  ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(x0 - 14, y0 - 12, x1 - x0 + 28, bh + 24);
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0, x1 - x0, bh);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, x1 - x0, bh);
  const at = h => x0 + (x1 - x0) * h / 24;
  for (let i = 0; i < 24; i += 2) { ctx.strokeStyle = 'rgba(138,148,166,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(at(i), y0); ctx.lineTo(at(i), y0 + bh); ctx.stroke(); }
  const blocks = [[7, 8.5], [9, 12.5], [13, 15], [15, 17.5], [18, 23.333]];
  blocks.forEach((b, k) => b[2] = k);                                                    // each block draws on its own sentence (cues 2..8)
  for (const [h0, h1, k] of blocks) {
    const p = ramp(t, cueT(6, Math.min(2 + k, 8), 0), cueT(6, Math.min(2 + k, 8), 0) + 0.9); if (p <= 0.01) continue;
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
    label(ctx, 'wc' + y, tag, x0 + 16, y - 22, 30, PALE, 1, t, 'left');
  };
  const g1 = ramp(t, cueT(6, 9, 0), cueT(6, 9, 0) + 0.8);
  const g2 = ramp(t, cueT(6, 10, 0), cueT(6, 10, 0) + 0.8);
  ctx.save(); ctx.globalAlpha = g1; bar(320, 14.83, '#ff8a4c', 'EVANS \u00b7 NEARLY 15 HOURS'); ctx.restore();
  ctx.save(); ctx.globalAlpha = g2;
  bar(560, 6, '#c9d4e8', 'PHILLIPS \u00b7 6 HOURS');
  bar(740, 6, '#c9d4e8', 'BRIDE \u00b7 6 HOURS');
  ctx.restore();
  label(ctx, 'wc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSplitDesks(ctx, t, f) {                                                     // ch6: two desks side by side, the left one goes dark
  drawSchedBg(ctx);
  const darkL = ramp(t, cueT(7, 8, 0), cueT(7, 8, 0) + 0.9);                            // Evans gives up on 'Either way, Evans stopped'
  const half = (x0, litL, tapLive, pal) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, 950, H); ctx.clip();
    ctx.fillStyle = litL > 0.5 ? '#1a2030' : '#10141f'; ctx.fillRect(x0, 0, 950, H);
    const FL = { zl: 1, sx: v => v, sy: v => v };                                        // a figure works each desk, the left one gives up
    figAt(ctx, FL, x0 + 470, 586, pal, POSE('stand'), { psi: 0, gx: litL > 0.5 && tapLive > 0.02 ? 0.85 : 0.05, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);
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
  half(10, 1 - darkL, tapT, PAL_EVANS);                                                  // the Californian's desk
  half(960, 1, tapT, keeperPal(t));                                                      // the Titanic's desk
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, 60); ctx.lineTo(960, H - 60); ctx.stroke();
  label(ctx, 'spl-left', darkL > 0.5 ? 'CALIFORNIAN \u00b7 TURNED IN' : 'CALIFORNIAN', 485, 850, 30, PALE, 0.9, t, 'center');
  label(ctx, 'spl-right', 'TITANIC \u00b7 WORKING CAPE RACE', 1435, 850, 30, PALE, 0.9, t, 'center');
  label(ctx, 'split-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCottamCabin(ctx, cam, t, dim) {                                             // ch7: his own room - bunk, coat, two portholes, headphones ON
  const L = layer(cam, 1);
  drawCabin(ctx, L, t, { lit: dim ? ramp(t, cueT(8, 1, 0), cueT(8, 1, 0) + 1.4) : 1, live: true, wall: WALL_CARP, ship: 'RMS CARPATHIA' });
  const S = L.sx, Y = L.sy, z = L.zl;                                                    // second porthole, same style as the shell's
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(1450), Y(-640), 95 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#5a6272'; ctx.lineWidth = 10 * z; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,140,180,0.25)'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(S(1450), Y(-640), 62 * z, 0, 6.283); ctx.stroke();
  drawBunk(ctx, L);
  ctx.strokeStyle = '#5c4632'; ctx.lineWidth = 6 * z; ctx.beginPath(); ctx.moveTo(S(1700), Y(-560)); ctx.lineTo(S(1700), Y(-500)); ctx.stroke();
  ctx.fillStyle = '#4a4438'; ctx.beginPath(); ctx.moveTo(S(1650), Y(-500)); ctx.lineTo(S(1750), Y(-500)); ctx.lineTo(S(1730), Y(-280)); ctx.lineTo(S(1670), Y(-280)); ctx.closePath(); ctx.fill();
  drawStool(ctx, L, OPX);
  const d = figDesk(ctx, L, OPX, PAL_COTTAM, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
}
function drawCarpathiaUnderway(ctx, t) {                                                 // ch7: underway at night - ONE red funnel, four masts with cranes, the bow turns on its own sentence
  shipNight(ctx, t, { id: 'carpathia', turn: ramp(t, cueT(8, 15, 0), cueT(8, 15, 0) + 2.2), funnels: 1, redFunnel: true, masts: 4 });
}
function drawActPage(ctx, t, f) {                                                        // ch8: the Act, on paper
  drawSchedBg(ctx);
  const drift = 7 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(960 + drift, 520 + 5 * Math.sin(t * 0.4 + 1)); ctx.rotate(-0.015);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-440, -300, 880, 600);
  const p = ramp(f, 0.05, 0.9);                                                         // the Act's lines ink themselves in as the shot runs
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(-380, -220 + i * 52); ctx.lineTo(380, -220 + i * 52); ctx.stroke(); }
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const lw = 760 * clamp(p * 10 - i, 0, 1); if (lw < 6) break; ctx.beginPath(); ctx.moveTo(-380, -220 + i * 52); ctx.lineTo(-380 + lw, -220 + i * 52); ctx.stroke(); }
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(-380, -262, 560 * clamp(p * 4, 0.15, 1), 20);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 3;                                       // a plain seal circle, no text
  ctx.beginPath(); ctx.arc(290, -180, 52, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(290, -180, 38, 0, 6.283); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#33405c'; ctx.lineWidth = 26; ctx.lineCap = 'round';                // a hand holds the bottom-right corner of the page
  ctx.beginPath(); ctx.moveTo(1830, 1020); ctx.lineTo(1420, 800); ctx.stroke();
  ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(1408, 792, 22, 0, 6.283); ctx.fill();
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
  figure(ctx, L, wx, 0, PAL_ASST, POSE('walkL'), { psi: 0, pitch: 0.08, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 40, vx: -40 });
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
  ctx.save(); ctx.translate(650, 566); ctx.rotate(-0.04); marconigram(ctx, 130, 82, 4); ctx.restore();   // the form on the counter (real-world scale: about 30 cm against a 1.7 m man)
  const L = { zl: 1, sx: wx => wx, sy: wy => wy };
  figAt(ctx, L, 612, 546, PAL_PAX, POSE('stand'), { psi: 0, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);   // hand resting on the form
  const cyc = Math.sin(t * 0.32), dir = Math.cos(t * 0.32) >= 0 ? 1 : -1;                // the crewman paces his run with the forms
  const wx = 1250 + 430 * cyc, spd = Math.abs(150 * Math.cos(t * 0.32));
  const d2 = figure(ctx, L, wx, 812, PAL_CREW, dir > 0 ? POSE('walk') : POSE('walkL'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: spd, vx: 150 * dir, armSwing: 0.35 });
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
function drawThreeRooms(ctx, t) {                                                        // map: three rooms side by side, each lights as its name is said
  drawSchedBg(ctx);
  const rooms = [['SILENT ROOM', 'TRANSMITTING GEAR', 1], ['MARCONI ROOM', 'THE OPERATORS', 2], ['BED ROOM', 'THE BUNK', 2]];
  const lit = [ramp(t, cueT(1, 1, 0), cueT(1, 1, 0) + 0.7), ramp(t, cueT(1, 2, 0), cueT(1, 2, 0) + 0.7), ramp(t, cueT(1, 2, 0) + 0.9, cueT(1, 2, 0) + 1.6)];
  rooms.forEach((r, i) => {
    const x = 190 + i * 540, y = 300, w = 440, h = 380;
    ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * lit[i];
    ctx.fillStyle = i === 2 ? '#4a3826' : '#39404f'; ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    if (i === 0) {                                                                       // the transmitting cabinet inside the silent room
      ctx.fillStyle = '#20242e'; ctx.fillRect(x + 60, y + 120, 150, 200);
      ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(x + 135, y + 200, 52, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#151922'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 240 + k * 36, y + 140, 22, 110);
    } else if (i === 1) {                                                                // the desk, the key, the set
      ctx.fillStyle = '#4a3826'; ctx.fillRect(x + 50, y + 250, 340, 18);
      ctx.fillStyle = '#232833'; ctx.fillRect(x + 90, y + 140, 120, 100);
      ctx.fillStyle = '#20242e'; ctx.fillRect(x + 290, y + 190, 80, 50);
    } else {                                                                             // the bunk
      ctx.fillStyle = '#4a4238'; ctx.fillRect(x + 60, y + 200, 320, 60);
      ctx.fillStyle = '#5c5346'; ctx.fillRect(x + 60, y + 200, 320, 10);
      ctx.fillStyle = '#3a4050'; ctx.fillRect(x + 60, y + 260, 12, 120); ctx.fillRect(x + 368, y + 260, 12, 120);
    }
    if (lit[i] > 0.02) { ctx.save(); ctx.globalAlpha = 0.25 * lit[i]; glow(ctx, x + w / 2, y + h / 2, 320, '255,200,130', 0.5); ctx.restore(); }
    label(ctx, 'r3n' + i, r[0], x + w / 2, y + h + 56, 34, lit[i] > 0.5 ? '#ffd9a8' : PALE, 0.95, t, 'center');
  });
  const FL3 = { zl: 1, sx: v => v, sy: v => v };
  ctx.strokeStyle = 'rgba(200,214,236,0.45)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);   // the wire runs between the rooms
  ctx.beginPath(); ctx.moveTo(400, 430); ctx.quadraticCurveTo(600, 250, 820, 470); ctx.stroke(); ctx.setLineDash([]);
  if (lit[0] > 0.5) figAt(ctx, FL3, 320, 648, PAL_CREW, POSE('stand'), { psi: 0, gx: 0.85, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.8);
  if (lit[1] > 0.5) figAt(ctx, FL3, 900, 652, PAL_ASST, POSE('stand'), { psi: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.8);
  label(ctx, 'r3-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawFormHand(ctx, t) {                                                          // traffic: a hand (no face) writes on a form and passes it along
  drawSchedBg(ctx);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(0, 620, W, 240);
  ctx.fillStyle = '#33261a'; ctx.fillRect(0, 860, W, H - 860);
  ctx.save(); ctx.translate(760, 470); ctx.rotate(-0.03); marconigram(ctx, 560, 350, 3); ctx.restore();
  const u = ramp(t, cueT(3, 1, 0.6), cueT(3, 2, 0));
  const L = { zl: 1, sx: v => v, sy: v => v };
  const px = lerp(760, 1500, clamp(u, 0, 1));
  if (u > 0.01) { ctx.save(); ctx.translate(px, lerp(470, 380, u)); ctx.rotate(-0.03); marconigram(ctx, 300, 190, 5); ctx.restore(); }
  figAt(ctx, L, 620, 540, PAL_CREW, POSE('stand'), { psi: 0, gx: 0.9, gy: 0.2, blink: 0, fear: 0, smile: 0 }, t, 1.0);
  label(ctx, 'fh-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawStripMap(ctx, t) {                                                          // traffic: Southampton to Cape Race, a slip stack between the labels
  drawSchedBg(ctx);
  const y = 580;                                                                         // the whole route sits low, clear of the top cards
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(260, y); ctx.lineTo(1660, y); ctx.stroke();
  for (let x = 300; x < 1660; x += 120) { ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.quadraticCurveTo(x + 30, y + 10, x + 60, y + 22); ctx.stroke(); }
  schShip(ctx, 960, y - 6, 300, t, 1, {});
  label(ctx, 'sm-a', 'SOUTHAMPTON', 260, y + 96, 34, PALE, 1, t, 'center');
  label(ctx, 'sm-b', 'CAPE RACE', 1660, y + 96, 34, PALE, 1, t, 'center');
  for (let k = 0; k < 7; k++) { ctx.save(); ctx.translate(930 + (hash(k) - 0.5) * 60, y - 175 - k * 14); ctx.rotate((hash(k + 9) - 0.5) * 0.16); marconigram(ctx, 190, 120, k); ctx.restore(); }
  label(ctx, 'sm-nts', 'NOT TO SCALE \u00b7 NO POSITIONS SHOWN', 960, 840, 30, PALE, 0.9, t, 'center');
  label(ctx, 'sm-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawDeckWalkAsst(ctx, t) {                                                      // traffic: Bride leaves the suite door with a slip, along the boat deck
  const hy = 700;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#141a29'; ctx.fillRect(0, hy, W, 150);
  ctx.strokeStyle = 'rgba(140,155,180,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(120 + i * 160, hy + 8); ctx.lineTo(20 + i * 160, hy + 148); ctx.stroke(); }
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 10;
  for (const mx of [220, 1700]) { ctx.beginPath(); ctx.moveTo(mx, hy); ctx.lineTo(mx, 190); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(220, 205); ctx.quadraticCurveTo(960, 300, 1700, 210); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,155,180,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();
  for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, hy); ctx.stroke(); }
  ctx.fillStyle = '#111726'; ctx.fillRect(560, 470, 400, 230);                           // the wireless suite deckhouse, one lit window
  ctx.fillStyle = 'rgba(255,196,120,0.8)'; ctx.fillRect(620, 520, 70, 90);
  glow(ctx, 655, 565, 200, '255,196,120', 0.12);
  const u = ramp(shotAt(t).f, 0.06, 0.92), wx = lerp(640, 1780, u);
  const d = figure(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, hy - 2, PAL_ASST, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 95, vx: 95, armSwing: 0.35 });
  drawSlipAtHand(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, d, t);
  label(ctx, 'bdeck-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawMachineInserts(ctx, t) {                                                    // machine: motor, transformer coil, spark gap - one label at a time
  drawSchedBg(ctx);
  const k = cueFind(4, /^The transmitter/), u = ramp(t, cueT(4, k, 0), cueT(4, k, 0) + 0.8);
  const step = clamp(Math.floor((t - cueT(4, k, 0)) / 2.6), 0, 2);
  const cx = 960, cy = 480;
  ctx.save(); ctx.translate(cx, cy);
  if (step === 0) {                                                                      // the motor-generator: flywheel turning
    ctx.fillStyle = '#2c313e'; ctx.beginPath(); ctx.arc(0, 40, 210, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#151922'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 40, 210, 0, 6.283); ctx.stroke();
    ctx.save(); ctx.rotate(t * 9);
    ctx.strokeStyle = '#454b58'; ctx.lineWidth = 18;
    for (let s = 0; s < 4; s++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(178, 0); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(0, 40, 40, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#33405c'; ctx.lineWidth = 24; ctx.lineCap = 'round';              // a hand on the hub, so the wheel is worked, not decoration
    ctx.beginPath(); ctx.moveTo(470, 340); ctx.lineTo(16, 52); ctx.stroke();
    ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(10, 44, 22, 0, 6.283); ctx.fill();
    label(ctx, 'mi-l', 'MOTOR', 0, -290, 34, PALE, u, t, 'center');
  } else if (step === 1) {                                                               // the transformer: laminated core block with copper windings on its outer legs
    ctx.fillStyle = '#20242e'; ctx.fillRect(-240, -160, 480, 320);
    ctx.fillStyle = '#3a4150'; ctx.fillRect(-150, -120, 300, 240);                       // the laminated core
    ctx.strokeStyle = '#1c2029'; ctx.lineWidth = 3;
    for (let s = 0; s < 8; s++) { ctx.beginPath(); ctx.moveTo(-150, -114 + s * 34); ctx.lineTo(150, -114 + s * 34); ctx.stroke(); }
    ctx.fillStyle = '#8a6a3c'; ctx.fillRect(-214, -110, 92, 220); ctx.fillRect(122, -110, 92, 220);   // primary and secondary windings
    ctx.strokeStyle = '#5c4526'; ctx.lineWidth = 4;
    for (let s = 0; s < 11; s++) { ctx.beginPath(); ctx.moveTo(-214, -102 + s * 20); ctx.lineTo(-122, -102 + s * 20); ctx.moveTo(122, -102 + s * 20); ctx.lineTo(214, -102 + s * 20); ctx.stroke(); }
    label(ctx, 'mi-l', 'TRANSFORMER', 0, -290, 34, PALE, u, t, 'center');
  } else {                                                                               // the spark gap: light only, no sparks drawn as bolts
    ctx.fillStyle = '#20242e'; ctx.fillRect(-240, -120, 480, 260);
    const gap = 46, ph = 0.5 + 0.5 * Math.sin(t * 17);
    ctx.fillStyle = '#9aa2b0'; ctx.fillRect(-150 - 26, -40, 52, 150); ctx.fillRect(150 - 26, -40, 52, 150);
    if (ph > 0.35) glow(ctx, 0, -30, 260, '255,190,120', 0.4 * ph);
    ctx.fillStyle = `rgba(255,214,150,${0.5 * ph})`; ctx.beginPath(); ctx.arc(0, -30, 16, 0, 6.283); ctx.fill();
    label(ctx, 'mi-l', 'SPARK GAP', 0, -290, 34, PALE, u, t, 'center');
  }
  ctx.restore();
  label(ctx, 'mi-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawMastTilt(ctx, t, f) {                                                       // machine: the camera tilts up a mast to the wires between the two masts
  const hy = 640, dy = lerp(0, 420, ramp(f, 0.05, 0.9));                                 // the world slides down as the camera tilts up
  nightBase(ctx, t, hy);
  ctx.save(); ctx.translate(0, dy);
  ctx.fillStyle = '#141a29'; ctx.fillRect(-40, hy, W + 80, 320);
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(300, hy + 40); ctx.lineTo(280, 60); ctx.moveTo(1620, hy + 40); ctx.lineTo(1640, 80); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,214,236,0.55)'; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(286, 100 + k * 26); ctx.quadraticCurveTo(960, 210 + k * 30, 1634, 120 + k * 26); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,208,140,0.8)'; ctx.fillRect(760, hy - 220, 90, 110);         // the wireless room's lit window high on the deck
  glow(ctx, 805, hy - 165, 240, '255,208,140', 0.13);
  ctx.restore();
  label(ctx, 'mt-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawReachCircle(ctx, t) {                                                       // machine: the 250-mile circle, no positions, no scale
  drawSchedBg(ctx);
  const c1 = ramp(t, cueT(4, cueFind(4, /^He put his own set/), 0), cueT(4, cueFind(4, /^He put his own set/), 0) + 1.2), c2 = ramp(t, cueT(4, cueFind(4, /^The Titanic, he understood/), 0), cueT(4, cueFind(4, /^The Titanic, he understood/), 0) + 1.2);
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(680, 500, 300, 0, 6.283 * clamp(c1, 0.01, 1)); ctx.stroke();
  schShip(ctx, 680, 500, 220, t, 1, { col: '#1a2336' });                                 // both ships sit on the chart from the first frame
  label(ctx, 'rc-evans', 'EVANS', 680, 640, 34, '#ffd9a8', c1, t, 'center');
  label(ctx, 'rc-nocape1', 'COULD NOT HEAR', 680, 380, 30, PALE, c1, t, 'center');
  label(ctx, 'rc-nocape2', 'CAPE RACE', 680, 424, 30, PALE, c1, t, 'center');
  schShip(ctx, 1480, 500, 320, t, 1, {});
  label(ctx, 'rc-ttn', 'TITANIC', 1480, 700, 34, '#ffd9a8', c2, t, 'center');
  label(ctx, 'rc-nts', 'NOT TO SCALE \u00b7 NO POSITIONS SHOWN', 170, 856, 30, PALE, 0.9, t, 'left');
  label(ctx, 'rc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCaptainsTable(ctx, t) {                                                     // warnings: Captain Lord writes the slip at his table, then hands it over
  drawSchedBg(ctx);
  ctx.fillStyle = '#2a2320'; ctx.fillRect(0, 0, W, 500);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 500, W, 300);
  ctx.strokeStyle = 'rgba(18,12,6,0.5)'; ctx.lineWidth = 4;
  for (let x = 40; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x, 790); ctx.stroke(); }
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 800, W, H - 800);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 600, 800, 26);
  ctx.fillStyle = '#33261a'; ctx.fillRect(390, 626, 30, 190); ctx.fillRect(1100, 626, 30, 190);
  const u = ramp(shotAt(t).f, 0.15, 0.75);
  const slipX = lerp(700, 1060, u), slipY = 596;
  ctx.save(); ctx.translate(slipX, slipY); ctx.rotate(-0.05);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(-50, -18, 100, 36);
  ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-38, -10 + k * 8, 80, 3);
  ctx.restore();
  const L = { zl: 1, sx: v => v, sy: v => v };
  figAt(ctx, L, 560, 700, PAL_OFF, POSE('stand'), { psi: 0, gx: 0.95, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  if (u > 0.5) figAt(ctx, L, 1260, 700, PAL_EVANS, POSE('stand'), { psi: 0, gx: 0.25, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  label(ctx, 'ct-lord', 'CAPTAIN LORD', 250, 396, 30, PALE, 0.9, t, 'left');
  if (u > 0.5) label(ctx, 'ct-evans', 'EVANS', 250, 444, 30, PALE, 0.9, t, 'left');
  label(ctx, 'ct-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawAntillian(ctx, t) {                                                         // warnings: the key, then the line out to the Antillian
  drawSchedBg(ctx);
  const y = 520;
  schShip(ctx, 420, y, 280, t, 1, { col: '#1a2336' });
  schShip(ctx, 1500, y, 280, t, 1, {});
  label(ctx, 'an-c', 'CALIFORNIAN', 420, y - 160, 34, PALE, 1, t, 'center');
  label(ctx, 'an-a', 'ANTILLIAN', 1500, y - 160, 34, PALE, 1, t, 'center');
  const u = ramp(t, cueT(5, 4, 0.4), cueT(5, 5, 0) + 0.6);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(560, y - 40); ctx.lineTo(560 + (1360 - 0) * clamp(u, 0, 1), y - 40); ctx.stroke();
  if (u > 0.9) arrow(ctx, 1830, y - 40, 1870, y - 40, 0.9);
  label(ctx, 'an-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawInquirySplit(ctx, t) {                                                      // warnings: the two inquiries, the slip reaching two different hands
  drawSchedBg(ctx);
  const half = (x0, title, who, live) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, 950, H); ctx.clip();
    ctx.fillStyle = '#161d2e'; ctx.fillRect(x0, 0, 950, H);
    ctx.fillStyle = '#1f2739'; ctx.fillRect(x0 + 140, 300, 660, 330);
    ctx.strokeStyle = '#3c465e'; ctx.lineWidth = 8; ctx.strokeRect(x0 + 140, 300, 660, 330);
    const sx = x0 + 470, sy = lerp(500, 610, ramp(t, cueT(5, live ? 9 : 11, 0), cueT(5, live ? 10 : 12, 0)));
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.05);
    ctx.fillStyle = '#f4efe2'; ctx.fillRect(-80, -26, 160, 52);
    ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-62, -14 + k * 12, 124, 4);
    ctx.restore();
    const L = { zl: 1, sx: v => v, sy: v => v };
    figAt(ctx, L, sx + 120, sy + 4, live ? PAL_OFF : PAL_CREW, POSE('stand'), { psi: 0, gx: 0.2, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.72);
    label(ctx, 'iq-w' + x0, who, x0 + 470, 780, 30, PALE, 0.95, t, 'center');
    ctx.restore();
    label(ctx, 'iq-t' + x0, title, x0 + 470, 86, 36, '#ffd9a8', 1, t, 'center');
  };
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4;
  half(10, 'AMERICAN INQUIRY', 'THE CAPTAIN', 1);
  half(960, 'BRITISH INQUIRY', 'THE OFFICER ON THE BRIDGE', 0);
  ctx.beginPath(); ctx.moveTo(960, 60); ctx.lineTo(960, H - 60); ctx.stroke();
  label(ctx, 'iq-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawDetector(ctx, t) {                                                          // answer: the magnetic detector with its wind-up key, still
  drawSchedBg(ctx);
  ctx.fillStyle = '#232833'; ctx.fillRect(310, 330, 1300, 380);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 6; ctx.strokeRect(310, 330, 1300, 380);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 10;                                       // the crank, turning slowly
  ctx.save(); ctx.translate(470, 520); ctx.rotate(t * 1.6);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(90, 0); ctx.lineTo(90, -34); ctx.stroke();
  ctx.restore();
  const ca = t * 1.6, hx = 470 + 90 * Math.cos(ca), hy = 520 + 90 * Math.sin(ca);        // a hand keeps the crank wound: upper arm + forearm from the shoulder
  const shx = 430, shy = 780, L1 = 190, L2 = 190;
  let adx = hx - shx, ady = (hy + 12) - shy, ad = Math.hypot(adx, ady);
  const dm = Math.min(ad, L1 + L2 - 6);
  if (ad > dm) { adx *= dm / ad; ady *= dm / ad; ad = dm; }
  const ea = Math.acos(clamp((L1 * L1 + ad * ad - L2 * L2) / (2 * L1 * ad), -1, 1)), ba = Math.atan2(ady, adx);
  const ex = shx + Math.cos(ba + ea) * L1, ey = shy + Math.sin(ba + ea) * L1;            // elbow bows away from the machine
  ctx.strokeStyle = '#33405c'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(shx, shy); ctx.lineTo(ex, ey); ctx.lineTo(shx + adx, shy + ady + 12); ctx.stroke();
  ctx.fillStyle = '#2a3247'; ctx.beginPath(); ctx.arc(shx, shy, 30, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(hx, hy + 8, 20, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(470, 520, 26, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#151922'; ctx.fillRect(600, 430, 620, 60);                            // the glass tube with its wire loop
  ctx.fillStyle = '#454b58'; for (let k = 0; k < 24; k++) ctx.fillRect(620 + k * 25, 438, 8, 44);
  ctx.strokeStyle = '#9aa2b0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(620, 460); ctx.lineTo(520, 460); ctx.moveTo(1200, 460); ctx.lineTo(1300, 460); ctx.stroke();
  label(ctx, 'dt-l', 'THE DETECTOR \u00b7 WOUND BY HAND', 960, 168, 34, PALE, 1, t, 'center');
  label(ctx, 'dt-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCaptainCabin(ctx, t) {                                                      // listened: the Carpathia's captain writes the position, Cottam takes it
  drawSchedBg(ctx);
  ctx.fillStyle = '#2a2320'; ctx.fillRect(0, 0, W, 520);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 520, W, 280);
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 800, W, H - 800);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(420, 590, 900, 26);
  ctx.fillStyle = '#33261a'; ctx.fillRect(450, 616, 30, 200); ctx.fillRect(1260, 616, 30, 200);
  const u = ramp(shotAt(t).f, 0.2, 0.8);
  const slipX = lerp(760, 1180, u);
  ctx.save(); ctx.translate(slipX, 586); ctx.rotate(-0.05);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(-50, -18, 100, 36);
  ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-38, -10 + k * 8, 80, 3);
  ctx.restore();
  const L = { zl: 1, sx: v => v, sy: v => v };
  figAt(ctx, L, 620, 700, PAL_OFF, POSE('stand'), { psi: 0, gx: 0.95, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  if (u > 0.5) figAt(ctx, L, 1320, 700, PAL_COTTAM, POSE('stand'), { psi: 0, gx: 0.25, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  label(ctx, 'cc-cap', 'THE CAPTAIN', 250, 700, 30, PALE, 0.9, t, 'left');
  if (u > 0.5) label(ctx, 'cc-cot', 'COTTAM', 250, 748, 30, PALE, 0.9, t, 'left');
  label(ctx, 'cc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawClockShips(ctx, t) {                                                        // the rule: three ships staggered, each with its own clock dial
  drawSchedBg(ctx);
  const names = ['CALIFORNIAN', 'TITANIC', 'CARPATHIA'];
  const lit = ramp(t, cueT(9, 2, 0), cueT(9, 2, 0) + 1.2);
  label(ctx, 'cs-24', 'MANNED AROUND THE CLOCK', 960, 130, 34, '#ffd9a8', lit, t, 'center');
  for (let i = 0; i < 3; i++) {
    const x = 400 + i * 560, y = 430 + (i % 2) * 150;
    schShip(ctx, x, y + 60, 240, t, 1, { col: '#1a2336' });
    label(ctx, 'cs-n' + i, names[i], x, y + 240, 30, PALE, 0.95, t, 'center');
    const on = lit > 0.01;
    ctx.strokeStyle = on ? '#ffb066' : '#4a5062'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(x, y - 180, 80, 0, 6.283 * (on ? clamp(lit, 0.02, 1) : 0.02)); ctx.stroke();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 180, 98, 0, 6.283); ctx.stroke();
  }
  label(ctx, 'cs-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBunkWake(ctx, cam, t, f) {                                                  // rota: Bride gets up at midnight, a clock reads 12, he sits at the desk
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: 0, stack: 5 });
  drawBunk(ctx, L);
  const S = L.sx, Y = L.sy, z = L.zl;
  const cx = 1560, cy = -700, r = 70;                                                    // the clock reads midnight
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4 * z; ctx.stroke();
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx), Y(cy - r * 0.62)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx + r * 0.5), Y(cy - r * 0.28)); ctx.stroke();
  label(ctx, 'bw-12', 'MIDNIGHT', S(cx), Y(cy + r + 52), 30, PALE, 0.9, t, 'center');
  if (f < 0.55) {                                                                        // up from the bunk, jacket on, walking to the desk
    const wx = lerp(880, 460, ramp(f, 0.1, 0.55));
    figure(ctx, L, wx, 0, PAL_ASST, POSE('walkL'), { psi: 0, pitch: 0.06, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 212, vx: -212 });
  } else {
    const d = figKey(ctx, L, OPX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.1, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
  }
}
function drawEvansStops(ctx, cam, t, f) {                                                // answer: Evans sets the phones down, stands, the lamp goes out
  const L = layer(cam, 1);
  const lit = Math.max(0.3, 1 - ramp(f, 0.55, 0.95));
  drawCabin(ctx, L, t, { lit, ship: 'RMS CALIFORNIAN' });
  drawStool(ctx, L, OPX);
  if (f > 0.3) drawPhonesOnDesk(ctx, L, 30, t);
  const k = ramp(f, 0.12, 0.3);
  const target = [lerp(KEYB.knob[0], 10, k), lerp(KEYB.knob[1], -160, k)];
  if (f < 0.55) {
    const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, target);
    if (f <= 0.3) drawHeadphones(ctx, L, d, t);
  } else {
    const u = ramp(f, 0.55, 0.9);
    figure(ctx, L, lerp(OPX, OPX + 120, u), 0, PAL_EVANS, POSE('stand'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 40, vx: 40 });
  }
}
function drawFiveInserts(ctx, t, f) {                                                    // ending: five quick inserts, cut on each item
  const i = clamp(Math.floor(f * 5), 0, 4);
  if (i === 0) drawLedgerScene(ctx, camAt(t), t, 0);
  else if (i === 1) drawBridgeExterior(ctx, t);                                        // the wheelhouse from the wing - not the deck walk again
  else if (i === 2) drawMastTilt(ctx, t, 0.5);                                          // the tilted-yard insert, not the warning icons again
  else if (i === 3) drawOpenSet(ctx, camAt(t), t);
  else drawBridgeHandoff(ctx, t, 0.9);
}
function drawSc0(ctx, cam, t) {                                                          // hook: the calif among ice, evans alone, the titanic, phones down, glide in
  const st = shotAt(t), shot = st.shot, f = st.f;
  if (shot === 0) {                                                                      // 1: dusk on the stopped Californian, light fades to night
    shipNight(ctx, t, { ice: true, id: 'californian', small: true, funnels: 1, masts: 4, dark: true });
    label(ctx, 'hook-ship', 'THE CALIFORNIAN \u00b7 STOPPED FOR THE NIGHT', 150, 116, 30, PALE, 0.9, t, 'left');
    ctx.fillStyle = `rgba(4,6,14,${(0.25 * ramp(f, 0.3, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    return;
  }
  if (shot === 1) {                                                                      // 2: Evans alone at the desk, his hand taps the key
    const L = layer(cam, 1);
    drawCabin(ctx, L, t, { lit: 1, live: true, ship: 'RMS CALIFORNIAN' });
    drawStool(ctx, L, OPX);
    const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
    return;
  }
  if (shot === 2) { drawTitanicNight(ctx, t); return; }                                  // 3: the Titanic at night, no ice near her
  if (shot === 3) { drawEvansStops(ctx, cam, t, f * 0.8); return; }                      // 4: the phones come off, the lamp goes out
  const dip = 1 - Math.abs(f - 0.5) * 2;                                                 // 5: glide from the ship into the lit Marconi room
  if (f < 0.5) { drawTitanicNight(ctx, t); ctx.fillStyle = `rgba(4,6,14,${(0.75 * clamp(dip * 1.4, 0, 1)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  else {
    const L = layer(cam, 1);
    drawWirelessRoom(ctx, L, t, { stack: 5 });
    drawStool(ctx, L, OPX);
    ctx.fillStyle = `rgba(4,6,14,${(0.75 * clamp(dip * 1.4, 0, 1)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  }
}
function drawSc1(ctx, cam, t) {                                                          // map: three rooms, the two men, the dark ship with the questions
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) { drawThreeRooms(ctx, t); return; }
  if (shot === 2) { drawTitanicNight(ctx, t); return; }
  const { L } = drawRoomPair(ctx, cam, t, { live: 1 });
  label(ctx, 'map-chief', 'CHIEF', L.sx(OPX), L.sy(-516), 30, PALE, 0.9, t, 'center');
  label(ctx, 'map-asst', 'ASSISTANT', L.sx(ASX), L.sy(-516), 30, PALE, 0.9, t, 'center');
}
function drawSc2(ctx, cam, t) {                                                          // rota: the bar, the handover, the midnight walk, the accounts
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawRotaBars(ctx, t, st.f);
  else if (shot === 1) drawHandover(ctx, cam, t);
  else if (shot === 2) drawBunkWake(ctx, cam, t, st.f);
  else {
    const L = layer(cam, 1);
    drawWirelessRoom(ctx, L, t, { live: 0, stack: 5 });
    drawStool(ctx, L, ASX);
    const d = figKey(ctx, L, ASX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.16, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, [740, -165]);
    drawHeadphones(ctx, L, d, t);
    drawAccountBook(ctx, L, t);
  }
}
function drawSc3(ctx, cam, t) {                                                          // traffic: the rack, the hand and form, the strip map, the boat deck
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawRack(ctx, t, st.f);
  else if (shot === 1) drawFormHand(ctx, t);
  else if (shot === 2) drawStripMap(ctx, t);
  else drawDeckWalkAsst(ctx, t);
}
function drawSc4(ctx, cam, t) {                                                          // machine: the silent room, inserts, the mast tilt, the reach, the repair
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawSilentRoom(ctx, t);
  else if (shot === 1) drawMachineInserts(ctx, t);
  else if (shot === 2) drawMastTilt(ctx, t, st.f);
  else if (shot === 3) drawReachCircle(ctx, t);
  else drawOpenSet(ctx, cam, t);
}
function drawSc5(ctx, cam, t) {                                                          // warnings: icons, lord's table, antillian, phillips, the walk, inquiries, mesaba
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawWarningIcons(ctx, t, st.f, 0);
  else if (shot === 1) drawCaptainsTable(ctx, t);
  else if (shot === 2) drawAntillian(ctx, t);
  else if (shot === 3) drawRoomPair(ctx, cam, t, { live: 1, asstGx: 0.25 });
  else if (shot === 4) {
    const { L } = drawRoomPair(ctx, cam, t, { live: 0, asstWalks: st.f > 0.12 });
    if (st.f > 0.12) {
      const wx = lerp(ASX, 1250, ramp(st.f, 0.12, 0.85));
      const d3 = figure(ctx, L, wx, 0, PAL_ASST, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 265, vx: 265, armSwing: 0.35 });
      drawSlipAtHand(ctx, L, wx, d3, t);
    }
  }
  else if (shot === 5) drawInquirySplit(ctx, t);
  else drawWarningIcons(ctx, t, 1, bump(t, cueT(5, 16, 0), cueEnd(5, 16), 0.2));
}
function drawSc6(ctx, cam, t) {                                                          // other desk: one chair, the day filling, the two six-hour bars
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) {
    const L = layer(cam, 1);
    drawCabin(ctx, L, t, { lit: 1, ship: 'RMS CALIFORNIAN' });
    drawStool(ctx, L, OPX);
    const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
  }
  else if (shot === 1) drawEvansDay(ctx, t, st.f);
  else drawWatchCompare(ctx, t, st.f);
}
function drawSc7(ctx, cam, t) {                                                          // answer: the split, the three replies, evans stops, the detector, the dark ship
  const st = shotAt(t), shot = st.shot;
  if (shot === 0 || shot === 1) drawSplitDesks(ctx, t, st.f);
  else if (shot === 2) drawEvansStops(ctx, cam, t, st.f);
  else if (shot === 3) drawDetector(ctx, t);
  else drawCalifornianNight(ctx, t);
}
function drawSc8(ctx, cam, t) {                                                          // listened: the carpathia, cottam's cabin, the captain, the turn, CQD
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawCarpathiaUnderway(ctx, t);
  else if (shot >= 1 && shot <= 3) drawCottamCabin(ctx, cam, t, 0);
  else if (shot === 4) {                                                                 // cottam stands and walks out of the cabin
    const L = layer(cam, 1);
    drawCabin(ctx, L, t, { lit: 1, live: true, wall: WALL_CARP, ship: 'RMS CARPATHIA' });
    const u = ramp(st.f, 0.08, 0.9), wx = lerp(OPX, 1300, u);
    figure(ctx, L, wx, 0, PAL_COTTAM, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 194, vx: 194 });
  }
  else if (shot === 5) drawCaptainCabin(ctx, t);
  else if (shot === 6) drawCarpathiaUnderway(ctx, t);
  else if (shot === 7) drawRoomPair(ctx, cam, t, { live: 1, asstGx: 0.2 });
  else {                                                                                 // the calls go on: the clock moves, the lamp dims, no water
    const L = layer(cam, 1);
    drawWirelessRoom(ctx, L, t, { live: 1, stack: 5 });
    drawStool(ctx, L, OPX);
    const d = figDesk(ctx, L, OPX, keeperPal(t), keeperPose(t), keeperFace(t), t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
    const S = L.sx, Y = L.sy, z = L.zl, cx = 1560, cy = -700, r = 70;                    // a wall clock: about 2 o'clock, the minute hand still moving
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * z, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4 * z; ctx.stroke();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx + r * 0.45), Y(cy - r * 0.42)); ctx.stroke();
    const ma = 6.283 * (0.62 + (st.f % 1) * 0.08);
    ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx + r * 0.8 * Math.cos(ma)), Y(cy + r * 0.8 * Math.sin(ma) * -1)); ctx.stroke();
    ctx.fillStyle = `rgba(5,8,16,${(0.3 * ramp(st.f, 0.1, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  }
}
function drawSc9(ctx, cam, t) {                                                          // rule: the Act on paper, then three ships ringed by full clocks
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawActPage(ctx, t, st.f);
  else drawClockShips(ctx, t);
}
function drawSc10(ctx, cam, t) {                                                         // ending: the quiet desk, five inserts, the ship at night + end card
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawQuietDesk(ctx, cam, t, 0);
  else if (shot === 1) drawFiveInserts(ctx, t, st.f);
  else drawQuietWater(ctx, t);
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
