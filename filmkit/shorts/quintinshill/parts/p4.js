// @@SCENERY@@
// ── Quintinshill realism pass: ONE world scale (man = 280 u = 1.7 m), scaled trains,
// Caledonian signal box from elevation/plan, all props in the room, hands on contacts. ──
const MAN_H = 280;                                                                       // 1.7 m
const U_M = MAN_H / 1.7;                                                                 // units per metre
const RAIL_Y = 150;                                                                      // top of rail (world)
const LOCO_H = Math.round(2.25 * MAN_H);                                                 // ≈ 630 u above rail
const LOCO_L = Math.round(12.7 * U_M), TEND_L = Math.round(7.6 * U_M);
const CARR_L = 9 * MAN_H, CARR_H = Math.round(2.6 * U_M);
const WHEEL_R = Math.round(0.95 * U_M);                                                  // driver radius
const LEVX = [-100, -20, 60, 140, 220, 300, 380], COLX = 300, LEVER_L = 230;
const FRAME = { x0: -140, x1: 420 };
const DESK = { x0: -300, x1: 20, top: -130 }, PAPER = { x0: -250, x1: -70, y: -152 };
const BELL_X = 140, STOVE_X = 1060, WALL_L = -1000, WALL_R = 1150;
const WALLI = { x: -1100, y: -920, w: 2350, h: 860 };
const WINI = [{ x: -150, y: -880, w: 220, h: 260 }, { x: 110, y: -880, w: 220, h: 260 }, { x: 560, y: -880, w: 290, h: 260 }];
const BOXE = { x0: -420, x1: 480, baseH: 180, bodyH: 640, roofH: 170 };
const BOXE_WIN = [{ x: -370, y: -780, w: 190, h: 240 }, { x: -130, y: -780, w: 190, h: 240 }, { x: 110, y: -780, w: 190, h: 240 }];
const BOXE_DOOR = { x: 350, y: -560, w: 90, h: 380 };
function inRect(w, r, m) { return w.x >= r.x + m && w.x + w.w <= r.x + r.w - m && w.y >= r.y + m && w.y + w.h <= r.y + r.h - m; }
for (const w of BOXE_WIN) if (!inRect(w, { x: BOXE.x0, y: -(BOXE.baseH + BOXE.bodyH), w: BOXE.x1 - BOXE.x0, h: BOXE.bodyH }, 30)) throw new Error('exterior window outside wall bounds');
if (!inRect(BOXE_DOOR, { x: BOXE.x0, y: -(BOXE.baseH + BOXE.bodyH), w: BOXE.x1 - BOXE.x0, h: BOXE.bodyH + 20 }, 20)) throw new Error('exterior door outside wall bounds');
for (const w of WINI) if (!inRect(w, WALLI, 30)) throw new Error('interior window outside wall bounds');
function collarOn(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) return 1;
  if (sec === 3) return f > 0.42;
  if (sec === 5) return 0;
  if (sec === 6) return 0;
  if (sec === 9) return 0;
  return 1;
}
const BELL_EV = [cueT(1, 13, 0) + 0.35, cueT(2, 0, 0) + 0.35, cueT(2, 4, 0) + 0.3, cueT(2, 5, 0) + 0.3, cueT(2, 6, 0) + 0.3, cueT(2, 7, 0) + 0.3, cueT(6, 7, 0) + 0.3, cueT(6, 9, 0) + 0.3, cueT(6, 12, 0) + 0.3, cueT(9, 1, 0) + 0.3, cueT(9, 2, 0) + 0.3];
function bellAmp(t) { let m = 0; for (const b of BELL_EV) m = Math.max(m, bump(t, b, b + 1.15, 0.14)); return m; }
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
let THROUGH_WINDOW = false;                                                              // train-in-building rule
function exteriorNow(t) { const st = shotAt(t); return (st.sec === 1 && st.shot <= 1) || (st.sec === 5 && st.shot === 0) || (st.sec === 6 && st.shot >= 3 && st.shot <= 5) || (st.sec === 9 && st.shot === 0); }
function leverGrip(i, t) { const pulled = (i % 3 === 1 ? -0.28 : 0.22) + 0.05 * Math.sin(t * 0.7 + i * 2.1); return { x: LEVX[i] + Math.sin(pulled) * 70, y: -16 - Math.cos(pulled) * LEVER_L, pulled }; }
let SNAPC = null;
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
function drawCollarP(ctx, x, y, r, t, glow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.06);
  ctx.lineWidth = r * 0.34; ctx.strokeStyle = glow ? '#ffb066' : '#b98a4a';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
  ctx.lineWidth = r * 0.1; ctx.strokeStyle = '#5a3c1c'; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#8a6a34'; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.09, 0, 6.283); ctx.fill(); }
  ctx.restore();
}
function drawLeverFrame(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#242028'; ctx.fillRect(S(FRAME.x0), Y(-46), (FRAME.x1 - FRAME.x0) * z, 42 * z);
  ctx.fillStyle = '#181420'; ctx.fillRect(S(FRAME.x0), Y(-4), (FRAME.x1 - FRAME.x0) * z, 16 * z);
  ctx.fillStyle = '#2e2a34'; ctx.fillRect(S(FRAME.x0 - 26), Y(-40), 26 * z, 56 * z); ctx.fillRect(S(FRAME.x1), Y(-40), 26 * z, 56 * z);
  for (let i = 0; i < LEVX.length; i++) {
    const g = leverGrip(i, t), isCol = LEVX[i] === COLX;
    ctx.fillStyle = '#11121a'; ctx.fillRect(S(LEVX[i] - 13), Y(-46), 26 * z, 20 * z);
    ctx.strokeStyle = '#9a9eaa'; ctx.lineWidth = 9 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(S(LEVX[i]), Y(-30)); ctx.lineTo(S(g.x), Y(g.y)); ctx.stroke();
    ctx.fillStyle = isCol ? '#c8482c' : (i % 2 ? '#c8b898' : '#5c6878');
    ctx.beginPath(); ctx.arc(S(g.x), Y(g.y), 16 * z, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2 * z; ctx.stroke();
    if (isCol && collarOn(t)) drawCollarP(ctx, S(g.x), Y(g.y) + 34 * z, 30 * z, t, isBlack(t));
  }
}
function drawBellG(ctx, L, x, y, t) {
  const S = L.sx, Y = L.sy, z = L.zl, amp = bellAmp(t);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(x - 90), Y(y + 60), 180 * z, 16 * z);
  ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 7 * z; ctx.beginPath(); ctx.moveTo(S(x), Y(y - 130)); ctx.lineTo(S(x), Y(y + 60)); ctx.stroke();
  ctx.fillStyle = '#7a6234';
  ctx.beginPath(); ctx.moveTo(S(x - 56), Y(y + 40)); ctx.quadraticCurveTo(S(x), Y(y - 110), S(x + 56), Y(y + 40)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8843c'; ctx.fillRect(S(x - 66), Y(y + 40), 132 * z, 16 * z);
  ctx.fillStyle = '#5a4626'; ctx.beginPath(); ctx.arc(S(x), Y(y + 62), 14 * z, 0, 6.283); ctx.fill();
  if (amp > 0.02) { ctx.strokeStyle = `rgba(255,214,150,${0.75 * amp})`; ctx.lineWidth = 5 * z; for (let k = 1; k <= 3; k++) { const rr = (80 + k * 46 + 26 * Math.sin(t * 18)) * z; ctx.beginPath(); ctx.arc(S(x), Y(y - 20), rr, -2.5, -0.65); ctx.stroke(); ctx.beginPath(); ctx.arc(S(x), Y(y - 20), rr, 0.65, 2.5); ctx.stroke(); } }
}
function drawDeskReg(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(DESK.x0), Y(DESK.top), (DESK.x1 - DESK.x0) * z, 22 * z);
  ctx.fillStyle = '#33261a';
  ctx.fillRect(S(DESK.x0 + 14), Y(DESK.top + 22), 34 * z, (-(DESK.top) - 22) * z); ctx.fillRect(S(DESK.x1 - 48), Y(DESK.top + 22), 34 * z, (-(DESK.top) - 22) * z);
  ctx.fillStyle = '#2c2118'; ctx.fillRect(S(DESK.x0 + 52), Y(DESK.top + 40), (DESK.x1 - DESK.x0 - 104) * z, 26 * z);
  ctx.fillStyle = '#e6dfcc'; ctx.fillRect(S(PAPER.x0), Y(PAPER.y), (PAPER.x1 - PAPER.x0) * z, 34 * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(PAPER.x0), Y(PAPER.y), (PAPER.x1 - PAPER.x0) * z, 30 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.5)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(S(PAPER.x0 + 12), Y(PAPER.y + i * 8)); ctx.lineTo(S(PAPER.x1 - 12), Y(PAPER.y + i * 8)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,60,50,0.55)'; ctx.beginPath(); ctx.moveTo(S(PAPER.x0 + 34), Y(PAPER.y - 2)); ctx.lineTo(S(PAPER.x0 + 34), Y(PAPER.y + 30)); ctx.stroke();
}
function drawInstrumentsWall(ctx, L) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(575), Y(-640), 260 * z, 16 * z);
  for (const ix of [635, 765]) {
    ctx.fillStyle = '#5c4630'; ctx.fillRect(S(ix - 52), Y(-800), 104 * z, 150 * z);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(S(ix - 52), Y(-800), 104 * z, 12 * z);
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(ix), Y(-720), 38 * z, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(S(ix), Y(-720), 38 * z, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(S(ix), Y(-720)); ctx.lineTo(S(ix + Math.cos(-2.1) * 28), Y(-720 + Math.sin(-2.1) * 28)); ctx.stroke();
  }
}
function drawStove(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#1c1c22'; ctx.fillRect(S(x - 44), Y(-230), 88 * z, 230 * z);
  ctx.fillStyle = '#101016'; ctx.fillRect(S(x - 18), Y(-920), 36 * z, 690 * z);
  ctx.fillStyle = '#0c0c12'; ctx.fillRect(S(x - 30), Y(-120), 60 * z, 24 * z);
  glow(ctx, S(x), Y(-140), 90 * z, '255,150,60', 0.12);
}
function drawPenInHand(ctx, L, h) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save(); ctx.translate(S(h[0]), Y(h[1])); ctx.rotate(0.72);
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(-3 * z, -34 * z, 6 * z, 38 * z);
  ctx.fillStyle = '#c8b898'; ctx.beginPath(); ctx.moveTo(-3 * z, 4 * z); ctx.lineTo(3 * z, 4 * z); ctx.lineTo(0, 12 * z); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawBoxInt(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  let g = vgrad(ctx, Y(-920), Y(0), ['#3a3f52', '#2c3042', '#1f2330'], '#2c3042');
  ctx.fillStyle = g; ctx.fillRect(0, Math.max(-2, Y(-920)), W, Math.max(0, Math.min(H, Y(0)) - Math.max(-2, Y(-920))));
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#4a4034', '#2c241b', '#17110c'], '#332a20');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(18,12,8,0.5)'; ctx.lineWidth = 2;
  for (let x = -2200; x < 4200; x += 170) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x - 60), Y(0) + 300 * z); ctx.stroke(); }
  ctx.fillStyle = 'rgba(120,100,70,0.14)'; ctx.fillRect(0, Y(0), W, 24 * z);
  const sk = skyAt(t), night = 1 - clamp((sk.bot.charCodeAt(1) - 48) / 8, 0, 1);
  ctx.fillStyle = 'rgba(10,8,14,0.5)'; ctx.fillRect(S(WALL_L), Y(-920), 30 * z, 920 * z); ctx.fillRect(S(WALL_R - 30), Y(-920), 30 * z, 920 * z);
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(950), Y(-350), 90 * z, 350 * z);
  ctx.fillStyle = '#3a2f24'; ctx.fillRect(S(958), Y(-342), 74 * z, 342 * z);
  for (const w of WINI) {
    ctx.fillStyle = '#151a26'; ctx.fillRect(S(w.x - 12), Y(w.y - 12), (w.w + 24) * z, (w.h + 24) * z);
    ctx.fillStyle = sk.bot; ctx.fillRect(S(w.x), Y(w.y), w.w * z, w.h * z);
    ctx.fillStyle = 'rgba(52,62,80,0.9)'; ctx.fillRect(S(w.x), Y(w.y + w.h * 0.55), w.w * z, w.h * 0.45 * z);
    if (w.x >= 500) { ctx.strokeStyle = 'rgba(30,34,44,0.8)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(w.x), Y(w.y + w.h * 0.82)); ctx.lineTo(S(w.x + w.w), Y(w.y + w.h * 0.82)); ctx.stroke(); }
    ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * z;
    ctx.beginPath(); ctx.moveTo(S(w.x + w.w / 2), Y(w.y + w.h)); ctx.lineTo(S(w.x + w.w / 2), Y(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(w.x), Y(w.y + w.h / 2)); ctx.lineTo(S(w.x + w.w), Y(w.y + w.h / 2)); ctx.stroke();
    ctx.fillStyle = `rgba(255,190,110,${0.22 + 0.3 * night})`; ctx.fillRect(S(w.x + 6), Y(w.y + 6), (w.w - 12) * z, (w.h - 12) * z);
    ctx.fillStyle = 'rgba(16,14,20,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(S(w.x + 18 + i * 38), Y(w.y + w.h - 34), 8 * z, 26 * z);
  }
  drawInstrumentsWall(ctx, L);
  drawStove(ctx, L, STOVE_X);
  drawBellG(ctx, L, BELL_X, -560, t);
  drawDeskReg(ctx, L, t);
  glow(ctx, S(240), Y(-700), 340 * z, '255,190,110', 0.1);
}
function drawBoxExt(ctx, cam, t) {
  drawSky(ctx, cam, t);
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#5a6248', '#3a4230', '#1e2419'], '#3d452f');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.fillStyle = '#6a7258'; ctx.fillRect(0, Y(0), W, 14 * z);
  for (let i = 0; i < 40; i++) { const gx = -2400 + i * 130 + (hash(i) * 60); ctx.strokeStyle = 'rgba(70,80,55,0.5)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(gx), Y(6)); ctx.lineTo(S(gx + 8), Y(6) - 26 * z * (0.6 + hash(i + 3))); ctx.stroke(); }
  const sk = skyAt(t), night = 1 - clamp((sk.bot.charCodeAt(1) - 48) / 8, 0, 1);
  const by0 = Y(0), bH = BOXE.baseH * z, bodyY = Y(-(BOXE.baseH + BOXE.bodyH)), bodyH = BOXE.bodyH * z;
  ctx.fillStyle = '#6a4a3c'; ctx.fillRect(S(BOXE.x0), by0 - bH, (BOXE.x1 - BOXE.x0) * z, bH);
  ctx.fillStyle = '#5a3e32'; for (let i = 0; i < 6; i++) ctx.fillRect(S(BOXE.x0), by0 - bH + i * (bH / 6), (BOXE.x1 - BOXE.x0) * z, 2.5 * z);
  ctx.fillStyle = '#a08a66'; ctx.fillRect(S(BOXE.x0), bodyY, (BOXE.x1 - BOXE.x0) * z, bodyH);
  ctx.fillStyle = '#8a7656'; for (let i = 0; i < 8; i++) ctx.fillRect(S(BOXE.x0), bodyY + i * (bodyH / 8), (BOXE.x1 - BOXE.x0) * z, 2 * z);
  ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 7 * z;
  ctx.strokeRect(S(BOXE.x0), bodyY, (BOXE.x1 - BOXE.x0) * z, bodyH);
  ctx.beginPath(); ctx.moveTo(S(BOXE.x0), bodyY + bodyH * 0.12); ctx.lineTo(S(BOXE.x1), bodyY + bodyH * 0.12); ctx.stroke();
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(S(BOXE.x0 - 26), bodyY + bodyH, (BOXE.x1 - BOXE.x0 + 52) * z, 18 * z);
  for (const bx of [BOXE.x0 - 20, BOXE.x1 - 8]) { ctx.beginPath(); ctx.moveTo(S(bx), bodyY + bodyH); ctx.lineTo(S(bx + 14), bodyY + bodyH + 34 * z); ctx.lineTo(S(bx - 28), bodyY + bodyH); ctx.closePath(); ctx.fill(); }
  for (const w of BOXE_WIN) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(S(w.x - 10), Y(w.y - 10), (w.w + 20) * z, (w.h + 20) * z);
    ctx.fillStyle = night > 0.5 ? '#2a2418' : '#39424e'; ctx.fillRect(S(w.x), Y(w.y), w.w * z, w.h * z);
    ctx.fillStyle = `rgba(255,190,110,${0.25 + 0.55 * night})`; ctx.fillRect(S(w.x + 8), Y(w.y + 8), (w.w - 16) * z, (w.h - 16) * z);
    ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(S(w.x + w.w / 2), Y(w.y + w.h)); ctx.lineTo(S(w.x + w.w / 2), Y(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(w.x), Y(w.y + w.h / 2)); ctx.lineTo(S(w.x + w.w), Y(w.y + w.h / 2)); ctx.stroke();
    ctx.fillStyle = 'rgba(16,14,20,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(S(w.x + 16 + i * 36), Y(w.y + w.h - 30), 7 * z, 22 * z);
  }
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(BOXE_DOOR.x), Y(BOXE_DOOR.y), BOXE_DOOR.w * z, BOXE_DOOR.h * z);
  ctx.fillStyle = '#3a2f24'; ctx.fillRect(S(BOXE_DOOR.x + 8), Y(BOXE_DOOR.y + 8), (BOXE_DOOR.w - 16) * z, (BOXE_DOOR.h - 16) * z);
  ctx.fillStyle = '#5c4a34'; ctx.fillRect(S(330), Y(-180), 150 * z, 14 * z);
  ctx.fillStyle = '#4a3a28'; ctx.fillRect(S(338), Y(-180), 12 * z, 180 * z); ctx.fillRect(S(462), Y(-180), 12 * z, 180 * z);
  ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = 3 * z;
  ctx.strokeRect(S(330), Y(-180), 150 * z, 14 * z);
  ctx.fillStyle = '#6a4e34';
  ctx.beginPath(); ctx.moveTo(S(484), Y(-168)); ctx.lineTo(S(682), Y(-12)); ctx.lineTo(S(682), Y(0)); ctx.lineTo(S(484), Y(-144)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = 3 * z; ctx.stroke();
  for (let k = 0; k < 3; k++) {
    const ty = -180 + (k + 1) * 60, x0 = 480 + k * 70, x1 = 480 + (k + 1) * 70 + 14;
    ctx.fillStyle = '#6a4e34'; ctx.fillRect(S(x0), Y(-180 + k * 60), 12 * z, 60 * z);
    ctx.fillStyle = '#96744e'; ctx.fillRect(S(x0 - 6), Y(ty), (x1 - x0 + 6) * z, 16 * z);
    ctx.fillStyle = '#b08a5e'; ctx.fillRect(S(x0 - 6), Y(ty), (x1 - x0 + 6) * z, 4 * z);
    ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = 2.5 * z; ctx.strokeRect(S(x0 - 6), Y(ty), (x1 - x0 + 6) * z, 16 * z);
    ctx.strokeStyle = 'rgba(62,46,30,0.5)'; ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(S(x0 + 14), Y(ty) + 9 * z); ctx.lineTo(S(x1 - 18), Y(ty) + 9 * z); ctx.stroke();
  }
  ctx.fillStyle = '#3e4652';
  ctx.beginPath(); ctx.moveTo(S(BOXE.x0 - 30), bodyY); ctx.lineTo(S(30), Y(-(BOXE.baseH + BOXE.bodyH + BOXE.roofH))); ctx.lineTo(S(BOXE.x1 + 30), bodyY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e3540'; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.moveTo(S(BOXE.x0 - 30), bodyY); ctx.lineTo(S(30), Y(-(BOXE.baseH + BOXE.bodyH + BOXE.roofH))); ctx.lineTo(S(BOXE.x1 + 30), bodyY); ctx.stroke();
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(40), Y(-(BOXE.baseH + BOXE.bodyH + BOXE.roofH + 90)), 26 * z, 100 * z);
  for (const px of [-760, 560, 1460]) {
    ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 10 * z; ctx.beginPath(); ctx.moveTo(S(px), Y(0)); ctx.lineTo(S(px), Y(-640)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(px - 40), Y(-560)); ctx.lineTo(S(px + 40), Y(-560)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,26,22,0.7)'; ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(S(-760), Y(-600)); ctx.quadraticCurveTo(S(-100), Y(-560), S(560), Y(-600)); ctx.quadraticCurveTo(S(1000), Y(-620), S(1460), Y(-600)); ctx.stroke();
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(700), Y(-720), 14 * z, 720 * z);
  const off = ramp(t, cueT(6, 13, 0), cueT(6, 13, 0) + 0.9);
  ctx.save(); ctx.translate(S(707), Y(-560)); ctx.rotate(off ? 0.78 : 0);
  ctx.fillStyle = '#b03824'; ctx.fillRect(0, -10 * z, 150 * z, 20 * z); ctx.fillStyle = '#e8e2d2'; ctx.fillRect(0, -10 * z, 60 * z, 20 * z);
  ctx.restore();
  drawTrackW(ctx, L, t, RAIL_Y);
  if (DEEP && L.zl > 0.5) fogLayer(ctx, cam, t, FOGF[0]);
}
function drawTrackW(ctx, L, t, fy) {
  const S = L.sx, Y = L.sy, z = L.zl, y = Y(fy);
  ctx.fillStyle = '#3a3a3e'; ctx.fillRect(0, y - 34 * z, W, 70 * z);
  ctx.fillStyle = '#4a4238';
  for (let x = -2400; x < 4400; x += 120) ctx.fillRect(S(x), y - 30 * z, 46 * z, 60 * z);
  ctx.strokeStyle = '#8a8e96'; ctx.lineWidth = 7 * z;
  ctx.beginPath(); ctx.moveTo(0, y - 16 * z); ctx.lineTo(W, y - 16 * z); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, y + 16 * z); ctx.lineTo(W, y + 16 * z); ctx.stroke();
}
function wheel(ctx, cx, cy, r, z, ang, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#787c86'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#3a3d46'; ctx.lineWidth = Math.max(1.5, r * 0.1);
  for (let k = 0; k < 2; k++) { const a = ang + k * 1.5708; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * r * 0.9, cy - Math.sin(a) * r * 0.9); ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); ctx.stroke(); }
}
function drawLoco(ctx, L, x, t, col) {
  const S = L.sx, Y = L.sy, z = L.zl, ry = Y(RAIL_Y), ang = x / WHEEL_R;
  const nl = LOCO_L, tl = TEND_L;
  ctx.fillStyle = '#14161c';
  ctx.fillRect(S(x - nl - tl - 80), ry - 40 * z, (nl + tl + 80) * z, 44 * z);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(S(x - nl + 60), ry - LOCO_H * 0.79 * z, (nl - 260) * z, 290 * z, 26 * z); ctx.fill();
  ctx.fillStyle = mix(col, -0.35); ctx.beginPath(); ctx.roundRect(S(x - 260), ry - LOCO_H * 0.79 * z, 260 * z, 290 * z, 30 * z); ctx.fill();
  ctx.fillStyle = mix(col, -0.5); ctx.beginPath(); ctx.arc(S(x - 60), ry - LOCO_H * 0.44 * z, 145 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1a1c24'; ctx.beginPath(); ctx.arc(S(x - 60), ry - LOCO_H * 0.44 * z, 60 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(S(x - nl), ry - LOCO_H * z, (nl - 60) * z, (LOCO_H - 180) * z);
  ctx.fillStyle = mix(col, -0.3); ctx.fillRect(S(x - nl), ry - LOCO_H * z, (nl - 60) * z, 26 * z);
  ctx.fillStyle = '#171a22'; ctx.fillRect(S(x - nl + 10), ry - LOCO_H * 0.72 * z, 110 * z, 120 * z);
  ctx.fillStyle = 'rgba(255,190,110,0.75)'; ctx.fillRect(S(x - nl + 26), ry - LOCO_H * 0.68 * z, 78 * z, 84 * z);
  ctx.fillStyle = '#14161c'; ctx.fillRect(S(x - nl - 40), ry - LOCO_H * 0.79 * z, (nl + 40) * z, 26 * z);
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(x - 300), ry - (LOCO_H + 70) * z, 62 * z, (LOCO_H * 0.45 + 70) * z);
  ctx.fillStyle = '#262b36'; ctx.fillRect(S(x - 322), ry - (LOCO_H + 70) * z - 14 * z, 106 * z, 22 * z);
  ctx.fillStyle = '#c8b028'; ctx.beginPath(); ctx.arc(S(x - 900), ry - LOCO_H * 0.79 * z, 62 * z, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c8b028'; ctx.fillRect(S(x - 1210), ry - LOCO_H * 0.92 * z, 90 * z, 80 * z);
  ctx.fillStyle = '#1a1d26'; ctx.fillRect(S(x - 560), ry - 250 * z, 190 * z, 150 * z);
  ctx.fillStyle = '#8a8e96';
  for (const wx of [x - 450 - 2 * WHEEL_R * 1.15, x - 450 - WHEEL_R * 1.15, x - 450]) wheel(ctx, S(wx), ry - WHEEL_R * z, WHEEL_R * z, z, ang, '#101218');
  wheel(ctx, S(x - 220), ry - 80 * z, 80 * z, z, ang * 1.4, '#101218');
  ctx.strokeStyle = '#b8bcc6'; ctx.lineWidth = 10 * z; ctx.lineCap = 'round';
  const pinX = x - 450 - WHEEL_R * 1.15 + Math.cos(ang) * WHEEL_R * 0.55, pinY = RAIL_Y - WHEEL_R + Math.sin(ang) * WHEEL_R * 0.55;
  ctx.beginPath(); ctx.moveTo(S(x - 500), Y(-190)); ctx.lineTo(S(pinX), Y(pinY)); ctx.stroke();
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(x - 1650), ry - LOCO_H * 0.9 * z, 30 * z, 40 * z);
  ctx.fillStyle = '#26221c';
  ctx.beginPath(); ctx.roundRect(S(x - nl - 80 - tl), ry - 560 * z, tl * z, 340 * z, 14 * z); ctx.fill();
  ctx.fillStyle = '#14161c';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(S(x - nl - 80 - 120 - i * 230), ry - 560 * z, 60 * z, Math.PI, 0); ctx.fill(); }
  for (const wx of [x - nl - 80 - 280, x - nl - 80 - 620, x - nl - 80 - 960, x - nl - 80 - 1100]) wheel(ctx, S(wx), ry - 100 * z, 100 * z, z, ang * 0.66, '#101218');
}
function drawCarriage(ctx, L, x, t, col, lit, ang, litA) {
  const S = L.sx, Y = L.sy, z = L.zl, ry = Y(RAIL_Y);
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(S(x - CARR_L), ry - CARR_H * z - 60 * z, CARR_L * z, CARR_H * z, 16 * z); ctx.fill();
  ctx.fillStyle = mix(col, 0.22); ctx.fillRect(S(x - CARR_L + 20), ry - CARR_H * z - 120 * z, (CARR_L - 40) * z, 62 * z);
  ctx.fillStyle = mix(col, -0.3); ctx.fillRect(S(x - CARR_L), ry - 190 * z, CARR_L * z, 26 * z);
  const nw = 6, ww = 150, gap = (CARR_L - 220 - nw * ww) / (nw - 1);
  for (let i = 0; i < nw; i++) {
    const wx = x - CARR_L + 110 + i * (ww + gap);
    ctx.fillStyle = '#171a24'; ctx.fillRect(S(wx), ry - 470 * z, ww * z, 130 * z);
    ctx.fillStyle = '#171a24'; ctx.fillRect(S(wx), ry - 300 * z, ww * z, 100 * z);
    if (lit) { const la = litA == null ? 1 : litA; ctx.fillStyle = `rgba(255,196,120,${Math.min(1, (0.55 + 0.2 * hash(i + Math.floor(x))) * la)})`; ctx.fillRect(S(wx + 10), ry - 458 * z, (ww - 20) * z, 112 * z); ctx.fillStyle = `rgba(255,196,120,${Math.min(1, 0.3 * hash(i + 7) * la)})`; ctx.fillRect(S(wx + 10), ry - 292 * z, (ww - 20) * z, 84 * z); }
  }
  for (const bx of [x - 480, x - CARR_L + 480]) for (const wx of [bx - 170, bx + 170]) wheel(ctx, S(wx), ry - 58 * z, 58 * z, z, ang * 1.5, '#101218');
  ctx.fillStyle = '#14161c'; ctx.fillRect(S(x - CARR_L - 60), ry - 190 * z, 60 * z, 60 * z);
  ctx.fillStyle = '#8a1e14'; ctx.fillRect(S(x - CARR_L - 52), ry - 180 * z, 44 * z, 18 * z);
}
function drawTrainW(ctx, L, x, t, col, kind, railOverride, litA) {
  const st = shotAt(t);
  if (!exteriorNow(t) && !THROUGH_WINDOW) throw new Error('train drawn off the track layer (inside a building) at t=' + t.toFixed(2));
  const S = L.sx, Y = L.sy, z = L.zl, ry = Y(railOverride == null ? RAIL_Y : railOverride), ang = x / WHEEL_R;
  ctx.fillStyle = 'rgba(8,10,16,0.4)'; ctx.fillRect(S(x - 16000), ry + 8 * z, 16400 * z, 16 * z);
  drawLoco(ctx, L, x, t, col);
  let vx = x - LOCO_L - 80;
  vx -= TEND_L + 80;
  const n = kind === 'express' ? 4 : kind === 'local' ? 2 : kind === 'goods' ? 6 : 8;
  for (let i = 0; i < n; i++) {
    if (kind === 'goods' || kind === 'coal') {
      const wl = 1600, wh = kind === 'coal' ? 210 : 300;
      ctx.fillStyle = i % 2 ? '#4a4438' : '#3e3a30'; ctx.fillRect(S(vx - wl), ry - wh * z, wl * z, (wh + 60) * z);
      ctx.fillStyle = '#14161c'; ctx.fillRect(S(vx - wl), ry - 60 * z, wl * z, 24 * z);
      for (const wx of [vx - 380, vx - 1220]) { wheel(ctx, S(wx), ry - 62 * z, 62 * z, z, ang, '#101218'); }
      if (kind === 'coal') { ctx.fillStyle = '#191a20'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(S(vx - 260 - k * 380), ry - wh * z, 70 * z, Math.PI, 0); ctx.fill(); } }
      vx -= wl + 80;
    } else {
      drawCarriage(ctx, L, vx, t, col, kind === 'express' || kind === 'local', ang, litA);
      vx -= CARR_L + 80;
    }
  }
}
function drawSchedBg(ctx) {
  ctx.fillStyle = DEEP ? '#0d1220' : '#16203a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,140,180,0.05)';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 96, W, 2);
}
function schTrack(ctx, y, x0, x1, col, w) {
  ctx.strokeStyle = col || '#8a94a6'; ctx.lineWidth = w || 5; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,24,36,0.9)'; ctx.lineWidth = (w || 5) * 0.5; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
}
function schTrain(ctx, x, y, w, col, lbl, t, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = col; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  const r = 12; ctx.beginPath(); ctx.roundRect(x, y - 26, w, 52, r); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0e121c'; for (let i = 0; i < Math.max(1, Math.floor(w / 90)); i++) ctx.fillRect(x + 14 + i * 90, y - 14, 46, 28);
  ctx.restore();
  if (lbl) { ctx.font = 'bold 30px CapFont'; const lw = ctx.measureText(lbl).width; label(ctx, 'scht' + x + y, lbl, clamp(x + w / 2, lw / 2 + 24, W - lw / 2 - 24), y - 48, 30, '#ffd9a8', a == null ? 1 : a, t, 'center'); }
}
function schBox(ctx, x, y, t, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = '#5c4a34'; ctx.fillRect(x - 34, y - 60, 68, 46);
  ctx.beginPath(); ctx.moveTo(x - 40, y - 60); ctx.lineTo(x, y - 88); ctx.lineTo(x + 40, y - 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9a8'; ctx.fillRect(x - 20, y - 48, 14, 14); ctx.fillRect(x + 6, y - 48, 14, 14);
  ctx.restore();
}
function drawSchematic(ctx, t, mode) {
  drawSchedBg(ctx);
  const sec = sceneAt(t), { f } = shotAt(t);
  if (sec === 1) {
    if (mode === 'map') {
      schTrack(ctx, 300, 120, 1800, '#6a7690'); schTrack(ctx, 470, 120, 1800);
      schTrack(ctx, 700, 120, 1800);
      schTrack(ctx, 620, 300, 1620, '#6a7690');
      ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(300, 470); ctx.lineTo(430, 300); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1490, 470); ctx.lineTo(1620, 300); ctx.stroke();
      schBox(ctx, 960, 640, t);
      label(ctx, 'schl5', 'QUINTINSHILL \u00b7 CALEDONIAN RAILWAY', 960, 380, 40, '#f4ecd8', bump(t, cueT(1, 5, 0), cueT(1, 8, 0), 0.2), t, 'center');
      label(ctx, 'schl6', 'GLASGOW \u2194 CARLISLE, NEAR GRETNA', 960, 880, 40, '#c9d4e8', bump(t, cueT(1, 6, 0), cueEnd(1, 7), 0.2), t, 'center');
      label(ctx, 'schl3', 'TWO MAIN LINES \u00b7 TWO PASSING LOOPS', 960, 380, 40, '#f4ecd8', bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), t, 'center');
      label(ctx, 'schl4', 'A CROSSOVER BETWEEN THEM', 960, 880, 40, '#c9d4e8', bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), t, 'center');
    } else {
      ctx.globalAlpha = 0.55; schTrack(ctx, 300, 120, 1800, '#6a7690'); schTrack(ctx, 470, 120, 1800); schTrack(ctx, 700, 120, 1800); schTrack(ctx, 620, 300, 1620, '#6a7690'); schBox(ctx, 960, 640, t); ctx.globalAlpha = 1;
      schTrain(ctx, lerp(200, 1500, f), 470, 150, '#7a4a3a', null, t);
    }
  }
  if (sec === 2) {
    if (mode === 'line') {
      const bx = [360, 960, 1560];
      schTrack(ctx, 480, 160, 1760);
      for (let i = 0; i < 3; i++) schBox(ctx, bx[i], 480, t);
      label(ctx, 'schl7', 'THE LINE IS CUT INTO SECTIONS', 960, 250, 40, '#f4ecd8', 1, t, 'center');
      const hi = clamp(f * 3, 0, 2.99), k = Math.floor(hi);
      ctx.strokeStyle = `rgba(255,138,76,${0.5 + 0.4 * Math.sin(t * 5)})`; ctx.lineWidth = 8;
      const x0 = k === 0 ? 360 : k === 1 ? 960 : 1560, x1 = k === 0 ? 960 : 1560;
      ctx.beginPath(); ctx.moveTo(x0, 480); ctx.lineTo(x1, 480); ctx.stroke();
      label(ctx, 'schl8', 'ONE TRAIN PER SECTION \u2014 EVER', 960, 640, 40, '#ffd9a8', 1, t, 'center');
    } else {
      drawInstruments(ctx, t, bellAmp(t));
      label(ctx, 'schl9', 'EACH BOX ASKS THE NEXT BOX \u2014 BY BELL CODE', 960, 880, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 3 && mode === 'rule55') {
    schTrack(ctx, 700, 140, 1780);
    schTrain(ctx, 300, 700, 420, '#7a4a3a', null, t);
    schBox(ctx, 1240, 700, t);
    label(ctx, 'schla', 'TRAIN STANDING ON THE MAIN LINE', 960, 560, 40, '#f4ecd8', 1, t, 'center');
    const wx = lerp(740, 1180, ramp(f, 0.15, 0.55));
    ctx.fillStyle = '#c9d4e8'; ctx.beginPath(); ctx.arc(wx, 730, 16, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx, 746); ctx.lineTo(wx, 790); ctx.stroke();
    label(ctx, 'schlb', 'THE DRIVER SENDS A FIREMAN TO THE BOX', 960, 470, 40, '#ffd9a8', ramp(f, 0.2, 0.3), t, 'center');
  }
  if (sec === 4) {
    if (mode === 'map') {
      schTrack(ctx, 480, 200, 1720);
      schBox(ctx, 340, 480, t); schBox(ctx, 1580, 480, t);
      label(ctx, 'schlc', 'GRETNA', 340, 580, 36, '#c9d4e8', 1, t, 'center');
      label(ctx, 'schld', 'QUINTINSHILL BOX', 1240, 400, 40, '#f4ecd8', 1, t, 'center');
      const tx = lerp(420, 1240, ramp(f, 0.2, 0.7));
      schTrain(ctx, tx, 480, 150, '#7a6a3a', null, t);
      label(ctx, 'schle', 'A MILE AND A HALF ON FOOT \u2014 OR A TRAIN RIDE', 960, 820, 40, '#ffd9a8', ramp(f, 0.3, 0.4), t, 'center');
    } else if (mode === 'scrap') {
      ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.04); ctx.fillRect(-320, -220, 640, 440); ctx.restore();
      ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(700, 380 + i * 44); ctx.lineTo(1220, 380 + i * 44); ctx.stroke(); }
      label(ctx, 'schlf', 'MEAKIN\u2019S PAPER NOTES', 960, 240, 44, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schlg', 'NOT THE REGISTER', 960, 850, 40, '#ff8a4c', 1, t, 'center');
      ctx.fillStyle = '#2a2a30'; ctx.save(); ctx.translate(1150 + Math.sin(t * 7) * 8, 420); ctx.rotate(0.8); ctx.fillRect(-6, -50, 12, 70); ctx.restore();
    } else {
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(640, 330, 640, 440);
      ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(680, 380 + i * 44); ctx.lineTo(1240, 380 + i * 44); ctx.stroke(); }
      label(ctx, 'schlh', 'COPIED IN, IN TINSLEY\u2019S HANDWRITING', 960, 240, 44, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schli', 'SO THE BOOK LOOKS AS IF HE WAS ON TIME', 960, 850, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 5) {
    if (mode === 'late') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const t1 = lerp(180, 1500, ramp(f, 0.1, 0.9));
      schTrain(ctx, t1, 420, 300, '#3a4a6a', 'NIGHT SLEEPER \u2014 LATE', t);
      const t2 = lerp(1760, 1300, ramp(f, 0.3, 0.95));
      schTrain(ctx, t2, 420, 260, '#3a4a6a', null, t);
      label(ctx, 'schlj', 'TWO NIGHT SLEEPERS FROM LONDON, RUNNING LATE', 960, 200, 40, '#f4ecd8', 1, t, 'center');
    } else if (mode === 'shunt') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690'); schTrack(ctx, 830, 220, 1700, '#6a7690');
      schBox(ctx, 960, 560, t);
      ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(600, 640); ctx.lineTo(760, 830); ctx.stroke();
      const lx = lerp(960, 380, ramp(f, 0.1, 0.5)), cx = lerp(1760, 1000, ramp(f, 0.45, 0.85));
      schTrain(ctx, lx, 640, 260, '#7a6a3a', 'THE LOCAL', t);
      schTrain(ctx, cx, 830, 300, '#4a4a52', 'EMPTY COAL TRAIN', t);
    } else if (mode === 'stand') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690'); schTrack(ctx, 830, 220, 1700, '#6a7690');
      schBox(ctx, 960, 560, t);
      schTrain(ctx, 700, 640, 320, '#7a6a3a', null, t);
      schTrain(ctx, 980, 830, 300, '#4a4a52', null, t);
      const pu = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(255,138,76,${0.4 + 0.4 * pu})`; ctx.lineWidth = 7;
      ctx.strokeRect(688, 600, 344, 80);
      label(ctx, 'schll', 'A TRAIN IS STANDING ON THE MAIN LINE', 960, 200, 44, '#ff8a4c', bump(t, cueT(5, 6, 0), cueEnd(5, 8), 0.2), t, 'center');
      label(ctx, 'schlm', 'NO BELL SAYS SO', 960, 320, 40, '#c9d4e8', bump(t, cueT(5, 7, 0), cueEnd(5, 8), 0.2), t, 'center');
    } else {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const ex = lerp(-500, 2300, ramp(f, 0.05, 0.85));
      schTrain(ctx, ex, 420, 380, '#3a4a6a', t >= cueT(5, 13, 0) ? 'THE 6:38 EXPRESS' : 'UP EXPRESS', t, 0.95);
      ctx.strokeStyle = `rgba(255,255,255,${0.2 * (1 - ramp(f, 0.85, 0.95))})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(960, 460); ctx.lineTo(960, 180); ctx.stroke();
    }
  }
  if (sec === 6 && (mode === 'approach' || mode === 'approach2')) {
    schTrack(ctx, 480, 120, 1800);
    schBox(ctx, 1560, 480, t);
    const s = mode === 'approach' ? f : 1;
    const tx = lerp(200, 1120, s);
    schTrain(ctx, tx, 480, 420, '#7a3a2a', 'TROOP TRAIN \u00b7 ABOUT 500 MEN', t);
    ctx.strokeStyle = `rgba(255,80,50,${0.5 + 0.4 * Math.sin(t * 6)})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(1600, 480); ctx.lineTo(1800, 480); ctx.stroke();
    label(ctx, 'schlp', 'THE SIGNAL IS OFF \u2014 THE LINE IS NOT CLEAR', 960, 660, 40, '#ff8a4c', bump(t, cueT(6, 13, 0), cueEnd(6, 13), 0.2), t, 'center');
  }
  if (sec === 9 && mode === 'callbacks') {
    const k = clamp(Math.floor(f * 4.4), 0, 3);
    if (k === 0) { drawBellCU(ctx, t); }
    else if (k === 1) { drawLeverCU(ctx, t, 0.5 + 0.5 * Math.sin(t * 2.4)); }
    else if (k === 2) { ctx.fillStyle = '#e8e2d2'; ctx.fillRect(660, 360, 600, 400); ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(700, 430 + i * 46); ctx.lineTo(1220, 430 + i * 46); ctx.stroke(); } ctx.fillStyle = '#2a2a30'; ctx.save(); ctx.translate(1140 + Math.sin(t * 8) * 10, 470); ctx.rotate(0.8); ctx.fillRect(-7, -60, 14, 84); ctx.restore(); }
    else { drawCollarP(ctx, 960, 540, 150, t, 1); label(ctx, 'cb3', 'THE COLLAR', 960, 850, 40, '#ffd9a8', 1, t, 'center'); }
  }
  if (sec === 9 && mode === 'objects') {
    drawCollarP(ctx, 460, 520, 110, t, 1);
    ctx.fillStyle = '#6a2a24'; ctx.fillRect(830, 420, 260, 200); ctx.fillStyle = '#e8d8a8'; ctx.fillRect(860, 450, 200, 140);
    label(ctx, 'obj1', 'RULE 55', 960, 660, 34, '#f4ecd8', 1, t, 'center');
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1230, 430, 300, 190);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1260, 490 + i * 36); ctx.lineTo(1500, 490 + i * 36); ctx.stroke(); }
    label(ctx, 'obj2', 'THE COLLAR', 460, 700, 34, '#c9d4e8', 1, t, 'center');
    label(ctx, 'obj3', 'THE REGISTER', 1380, 700, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawBellCU(ctx, t) {
  ctx.save(); ctx.translate(960, 480); const sc = 1 + bellAmp(t) * 0.03; ctx.scale(3.2 * sc, 3.2 * sc);
  ctx.fillStyle = '#7a6234'; ctx.beginPath(); ctx.moveTo(-56, 40); ctx.quadraticCurveTo(0, -110, 56, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8843c'; ctx.fillRect(-66, 40, 132, 16);
  ctx.fillStyle = '#5a4626'; ctx.beginPath(); ctx.arc(0, 62, 14, 0, 6.283); ctx.fill();
  ctx.restore();
  const amp = bellAmp(t);
  if (amp > 0.02) { ctx.strokeStyle = `rgba(255,214,150,${0.7 * amp})`; ctx.lineWidth = 6; for (let k = 1; k <= 3; k++) { const rr = 150 + k * 80 + 40 * Math.sin(t * 18); ctx.beginPath(); ctx.arc(960, 470, rr, -2.5, -0.65); ctx.stroke(); ctx.beginPath(); ctx.arc(960, 470, rr, 0.65, 2.5); ctx.stroke(); } }
  label(ctx, 'cb0', 'THE BELL', 960, 850, 40, '#c9d4e8', 1, t, 'center');
}
function drawLeverCU(ctx, t, ang) {
  ctx.save(); ctx.translate(760, 800); ctx.rotate(-ang * 0.5);
  ctx.strokeStyle = '#8a8e9a'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(420, -420); ctx.stroke();
  ctx.fillStyle = '#c8482c'; ctx.fillRect(380, -500, 80, 66);
  ctx.restore();
  drawCollarP(ctx, 1150, 320, 90, t, 1);
  label(ctx, 'cb1', 'THE LEVER', 960, 850, 40, '#c9d4e8', 1, t, 'center');
}
function drawInstruments(ctx, t, amp) {
  for (const [ix, dir] of [[700, 'LINE NORTH'], [1220, 'LINE SOUTH']]) {
    ctx.fillStyle = '#4a3826'; ctx.fillRect(ix - 130, 300, 260, 380);
    ctx.fillStyle = '#33261a'; ctx.fillRect(ix - 110, 320, 220, 300);
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(ix, 470, 88, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ix, 470, 88, 0, 6.283); ctx.stroke();
    const na = -2.4 + (amp > 0.02 ? 1.2 + 1.2 * Math.sin(t * 14) : 1.2);
    ctx.strokeStyle = amp > 0.02 ? '#ff8a4c' : '#8a94a6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ix, 470); ctx.lineTo(ix + Math.cos(na) * 70, 470 + Math.sin(na) * 70); ctx.stroke();
    label(ctx, 'inst' + ix, dir, ix, 760, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawRouteMap(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.strokeStyle = '#6a7690'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(300, 460); ctx.lineTo(1000, 460); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1140, 460); ctx.quadraticCurveTo(1400, 420, 1660, 460); ctx.stroke();
  label(ctx, 'rt1', 'LARBERT', 300, 560, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'rt2', 'LIVERPOOL', 1000, 560, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'rt3', 'GALLIPOLI', 1660, 560, 40, '#f4ecd8', 1, t, 'center');
  const tx = lerp(320, 960, ramp(f, 0.1, 0.5));
  schTrain(ctx, tx, 460, 160, '#7a3a2a', null, t);
    const sx = lerp(1140, 1660, ramp(f, 0.55, 0.95));
  ctx.fillStyle = '#4a5a7a'; ctx.beginPath(); ctx.moveTo(sx - 60, 460); ctx.lineTo(sx + 60, 460); ctx.lineTo(sx + 30, 510); ctx.lineTo(sx - 30, 510); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d4e8'; ctx.fillRect(sx - 16, 410, 32, 44);
}
function drawCarriageCard(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(360, 420, 1200, 240);
  ctx.fillStyle = '#4a3828'; ctx.fillRect(360, 420, 1200, 26); ctx.fillRect(360, 634, 1200, 26);
  for (let i = 0; i < 8; i++) {
    const wx = 420 + i * 140;
    ctx.fillStyle = '#1a140e'; ctx.fillRect(wx, 480, 90, 90);
    const lit = 0.4 + 0.6 * hash(i + 2);
    glow(ctx, wx + 45, 525, 80, '255,190,110', 0.12 * lit);
    ctx.fillStyle = `rgba(255,214,150,${0.25 * lit})`; ctx.fillRect(wx + 8, 488, 74, 74);
  }
  ctx.fillStyle = '#101014'; ctx.beginPath(); ctx.arc(480, 680, 34, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.arc(1440, 680, 34, 0, 6.283); ctx.fill();
  label(ctx, 'crg2', 'GAS RESERVOIRS UNDER THE FLOOR', 960, 830, 40, '#f4ecd8', ramp(f, 0.4, 0.55), t, 'center');
}
function drawCount(ctx, t, f, col) {
  drawSchedBg(ctx);
  ctx.font = 'bold 150px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  const nw = ctx.measureText('226 \u2013 230').width;
  claim('cnt1', 960 - nw / 2 - 16, 340, nw + 32, 170, t);
  ctx.strokeText('226 \u2013 230', 960, 425); ctx.fillStyle = col; ctx.fillText('226 \u2013 230', 960, 425);
  label(ctx, 'cnt2', 'DEAD \u00b7 COUNTS DIFFER \u00b7 THE ROLL WAS LOST', 960, 545, 36, '#f4ecd8', 1, t, 'center');
}
function drawPlaque(ctx, t, a) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2c3654'); g.addColorStop(0.62, '#242e49'); g.addColorStop(1, '#1f2840');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const sx = hash(i) * W, sy = hash(i + 40) * 360, tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1); ctx.fillStyle = `rgba(214,226,248,${0.18 + 0.3 * tw})`; ctx.fillRect(sx, sy, 3, 3); }
  ctx.fillStyle = '#2a3450'; ctx.fillRect(0, 640, W, H - 640);
  ctx.fillStyle = '#333d5c'; ctx.fillRect(0, 640, W, 10);
  ctx.strokeStyle = '#4a5678'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(300, 640); ctx.lineTo(300, 280); ctx.stroke();
  glow(ctx, 300, 286, 110, '255,224,160', 0.22);
  ctx.fillStyle = '#ffe0a0'; ctx.beginPath(); ctx.arc(300, 286, 13, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#3a445e'; ctx.fillRect(920, 560, 20, 80);
  ctx.fillStyle = '#4a5470'; ctx.fillRect(820, 360, 280, 200);
  ctx.fillStyle = '#5a647e'; ctx.fillRect(836, 376, 248, 168);
  ctx.fillStyle = '#8a94a6'; ctx.fillRect(860, 400, 200, 12); ctx.fillRect(860, 424, 200, 12); ctx.fillRect(860, 448, 150, 12);
  label(ctx, 'plq', 'REMEMBERED AT LARBERT STATION', 960, 620, 44, '#f4ecd8', a, t, 'center');
}
function drawChairs(ctx, t) {
  drawSchedBg(ctx);
  for (const [cx, lean] of [[820, -0.05], [1100, 0.05]]) {
    ctx.save(); ctx.translate(cx, 660); ctx.rotate(lean);
    ctx.strokeStyle = '#9aa0ac'; ctx.fillStyle = '#7c828e'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(-58, -210); ctx.moveTo(-58, -210); ctx.lineTo(52, -210); ctx.moveTo(52, -210); ctx.lineTo(52, -60); ctx.stroke();
    ctx.fillRect(-70, -22, 150, 20);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-64, 120); ctx.moveTo(56, 0); ctx.lineTo(70, 120); ctx.moveTo(-30, -10); ctx.lineTo(-38, 118); ctx.moveTo(34, -10); ctx.lineTo(44, 118); ctx.stroke();
    ctx.strokeStyle = '#6a7080'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-58, -150); ctx.lineTo(52, -150); ctx.moveTo(-58, -90); ctx.lineTo(52, -90); ctx.stroke();
    ctx.restore();
  }
  glow(ctx, 960, 400, 500, '200,215,240', 0.07);
}
function drawTrackCircuit(ctx, t, f) {
  drawSchedBg(ctx);
  schTrack(ctx, 620, 260, 1660);
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 4; ctx.setLineDash([22, 18]); ctx.lineDashOffset = -t * 120;
  ctx.beginPath(); ctx.moveTo(300, 620); ctx.lineTo(300, 620); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1660, 620); ctx.lineTo(1660, 620); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#4a5a7a'; ctx.fillRect(250, 560, 100, 130);
  label(ctx, 'tc1', 'BATTERY', 300, 780, 36, '#c9d4e8', 1, t, 'center');
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(1620, 620, 60, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1620, 620, 60, 0, 6.283); ctx.stroke();
  const na = -2.2 + 1.4 * clamp(f * 2, 0, 1);
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1620, 620); ctx.lineTo(1620 + Math.cos(na) * 46, 620 + Math.sin(na) * 46); ctx.stroke();
  label(ctx, 'tc2', 'RELAY', 1620, 780, 36, '#c9d4e8', 1, t, 'center');
  ctx.strokeStyle = 'rgba(255,217,168,0.75)'; ctx.lineWidth = 4; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(300, 560); ctx.lineTo(300, 500); ctx.lineTo(1660, 500); ctx.lineTo(1660, 556); ctx.stroke(); ctx.setLineDash([]);

}
function drawPages(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 12; i++) { const yy = 700 - i * 22; ctx.fillStyle = i % 2 ? '#e8e2d2' : '#f0ead8'; ctx.fillRect(700, yy - 14, 520, 20); }
  ctx.font = 'bold 44px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40,40,48,0.8)'; ctx.fillText('...', 960, 300);
}
function drawGates(ctx, t, f) {
  drawSchedBg(ctx);
  schTrack(ctx, 560, 200, 1720);
  const op = ramp(f, 0.2, 0.8);
  for (const gx of [760, 1160]) {
    ctx.save(); ctx.translate(gx, 620); ctx.rotate(-op * 1.35);
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(430, 0); ctx.stroke();
    ctx.lineWidth = 12;
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#c9d4e8' : '#c8482c'; ctx.beginPath(); ctx.moveTo(i * 120 - 60, -16); ctx.lineTo(i * 120 + 60, 16); ctx.stroke(); }
    ctx.fillStyle = '#8a8e9a'; ctx.beginPath(); ctx.arc(-90, 0, 26, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#5a6070'; ctx.fillRect(-104, -8, 28, 130);
    ctx.restore();
  }
}
function drawChairG(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(S(x - 30), Y(-104), 60 * z, 12 * z);
  ctx.fillRect(S(x - 30), Y(-104), 10 * z, 104 * z);
  ctx.fillRect(S(x + 20), Y(-104), 10 * z, 104 * z);
  ctx.fillRect(S(x + 20), Y(-226), 10 * z, 122 * z);
  ctx.fillRect(S(x - 30), Y(-226), 60 * z, 10 * z);
}
function drawSc0(ctx, cam, t) {
  drawBoxInt(ctx, layer(cam, 1), t);
  const L = layer(cam, 1), { sec, shot, f } = shotAt(t);
  const F = keeperFace(t), pal = keeperPal(t);
  if (shot === 1) {
    const g = leverGrip(LEVX.indexOf(COLX), t);
    figAt(ctx, L, g.x, g.y, pal, POSE('lever'), F, t);
    drawLeverFrame(ctx, L, t);
  } else if (shot === 3) {
    fig(ctx, L, 40, 0, pal, keeperPose(t), F, t);
    drawLeverFrame(ctx, L, t);
  } else if (shot === 2) {
    drawChairG(ctx, L, kpos(t).x);
    fig(ctx, L, kpos(t).x, 0, pal, keeperPose(t), F, t);
    fig(ctx, L, kpos(t).x + 260, 0, PALS.brown, POSE('stand'), { psi: 0, gx: 0.5, blink: blinkAmt(t) }, t);
  } else {
    drawLeverFrame(ctx, L, t);
  }
}
function drawSc1(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot <= 1) { drawBoxExt(ctx, cam, t); if (shot === 0 || shot === 1) { const L = layer(cam, 1), sp = kspeed(t); figure(ctx, L, kpos(t).x, 0, keeperPal(t), keeperPose(t), keeperFace(t), t, { f: clamp(1.043 / Math.max(0.4, L.zl), 0.5, 2.2), speed: Math.abs(sp), vx: sp, gaitPh: gaitPhAt(GP, t) }); } }
  else drawSchematic(ctx, t, shot === 2 ? 'map' : 'why');
}
function drawSc2(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot <= 2) drawSchematic(ctx, t, shot === 0 ? 'inst' : 'line');
  else {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    if (shot >= 4) {
      const w = WINI[1];
      const s = 0.20 * L.zl, wcx = L.sx(w.x + w.w / 2), railY = L.sy(w.y + w.h * 0.55);
      const Lw = { zl: s, sx: wx => wcx + (wx - (w.x + w.w / 2)) * s, sy: wy => railY + (wy - RAIL_Y) * s };
      ctx.save(); ctx.beginPath(); ctx.rect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl); ctx.clip();
      ctx.fillStyle = '#0a0e18'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
      THROUGH_WINDOW = true;
      drawTrainW(ctx, Lw, 5844, t, '#55402f', 'local');
      THROUGH_WINDOW = false;
      ctx.fillStyle = 'rgba(255,196,120,0.10)'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
      ctx.restore();
      ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * L.zl;
      ctx.beginPath(); ctx.moveTo(L.sx(w.x + w.w / 2), L.sy(w.y + w.h)); ctx.lineTo(L.sx(w.x + w.w / 2), L.sy(w.y)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L.sx(w.x), L.sy(w.y + w.h / 2)); ctx.lineTo(L.sx(w.x + w.w), L.sy(w.y + w.h / 2)); ctx.stroke();
    }
    if (keeperPose(t).name === 'write') {
      const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), keeperPose(t), keeperFace(t), t);
      drawPenInHand(ctx, L, d.handR);
    } else {
      fig(ctx, L, kpos(t).x, 0, keeperPal(t), keeperPose(t), keeperFace(t), t);
    }
  }
}
function drawSc3(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot === 0 || shot === 1) { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); const g = leverGrip(LEVX.indexOf(COLX), t); figAt(ctx, L, g.x, g.y, keeperPal(t), POSE('lever'), keeperFace(t), t); drawLeverFrame(ctx, L, t); }
  else if (shot === 2) drawSchematic(ctx, t, 'rule55');
  else if (shot === 3) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), keeperPose(t), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
  }
  else {
    drawSchedBg(ctx);
    drawCollarP(ctx, 460, 520, 110, t, 1);
    ctx.fillStyle = '#6a2a24'; ctx.fillRect(830, 420, 260, 200); ctx.fillStyle = '#e8d8a8'; ctx.fillRect(860, 450, 200, 140);
    label(ctx, 'obj1b', 'RULE 55', 960, 660, 34, '#f4ecd8', 1, t, 'center');
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1230, 430, 300, 190);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1260, 490 + i * 36); ctx.lineTo(1500, 490 + i * 36); ctx.stroke(); }
    label(ctx, 'obj2b', 'THE COLLAR', 460, 700, 34, '#c9d4e8', 1, t, 'center');
    label(ctx, 'obj3b', 'THE REGISTER', 1380, 700, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawSc4(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot <= 1) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const Me = { psi: 1, gx: 0.5, blink: blinkAmt(t) }, Ti = { psi: 0, gx: -0.5, blink: blinkAmt(t) };
    const g = leverGrip(LEVX.indexOf(COLX), t);
    figAt(ctx, L, g.x, g.y, PALS.night, POSE('lever'), Me, t);
    fig(ctx, L, 880, 0, PALS.brown, shot === 0 ? POSE('stand') : POSE('stare'), Ti, t);
    drawLeverFrame(ctx, L, t);
  } else if (shot === 2) drawSchematic(ctx, t, 'map');
  else if (shot === 3) drawSchematic(ctx, t, 'map');
  else if (shot === 4 || shot === 5) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), POSE('write'), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
  }
  else {
    drawBoxInt(ctx, layer(cam, 1), t); ctx.fillStyle = 'rgba(6,9,18,0.45)'; ctx.fillRect(0, 0, W, H); const L = layer(cam, 1);
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), POSE('write'), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
  }
}
function drawSc5(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot === 0) { drawBoxExt(ctx, cam, t); const L = layer(cam, 1); fig(ctx, L, 760, 0, keeperPal(t), keeperPose(t), keeperFace(t), t); drawTrainW(ctx, L, lerp(-1000, 6520, ramp(st.f, 0.06, 0.9)), t, '#3a4a6a', 'express'); }
  else if (shot === 1) drawSchematic(ctx, t, 'late');
  else if (shot === 2) drawSchematic(ctx, t, 'shunt');
  else if (shot === 3) drawSchematic(ctx, t, 'stand');
  else if (shot === 4) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const w = WINI[1];
    const s = 0.20 * L.zl, wcx = L.sx(w.x + w.w / 2), railY = L.sy(w.y + w.h * 0.55);
    const Lw = { zl: s, sx: wx => wcx + (wx - (w.x + w.w / 2)) * s, sy: wy => railY + (wy - RAIL_Y) * s };
    ctx.save(); ctx.beginPath(); ctx.rect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl); ctx.clip();
    ctx.fillStyle = '#0a0e18'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    THROUGH_WINDOW = true;
    drawTrainW(ctx, Lw, 5844, t, '#55402f', 'local');
    THROUGH_WINDOW = false;
    ctx.fillStyle = 'rgba(255,196,120,0.10)'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    ctx.restore();
    ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * L.zl;
    ctx.beginPath(); ctx.moveTo(L.sx(w.x + w.w / 2), L.sy(w.y + w.h)); ctx.lineTo(L.sx(w.x + w.w / 2), L.sy(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.sx(w.x), L.sy(w.y + w.h / 2)); ctx.lineTo(L.sx(w.x + w.w), L.sy(w.y + w.h / 2)); ctx.stroke();
    fig(ctx, L, -920, 0, PALS.brown, POSE('stare'), { psi: 0, gx: 0.5, blink: blinkAmt(t) }, t);
    fig(ctx, L, -840, 0, PALS.grey2, POSE('stand'), { psi: 0, gx: 0.4, blink: blinkAmt(t) }, t);
    fig(ctx, L, 1080, 0, PALS.night, POSE('stand'), { psi: 0, gx: -0.5, blink: blinkAmt(t) }, t);
    fig(ctx, L, 40, 0, PALS.brown, POSE('stare'), keeperFace(t), t);
    drawLeverFrame(ctx, L, t);
    label(ctx, 'schln', 'TINSLEY ARRIVES ON THAT VERY TRAIN', 960, 840, 40, '#f4ecd8', bump(t, cueT(5, 9, 0), cueEnd(5, 9), 0.2), t, 'center');
  }
  else if (shot === 5) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const w = WINI[1];
    const s = 0.20 * L.zl, wcx = L.sx(w.x + w.w / 2), railY = L.sy(w.y + w.h * 0.55);
    const Lw = { zl: s, sx: wx => wcx + (wx - (w.x + w.w / 2)) * s, sy: wy => railY + (wy - RAIL_Y) * s };
    const ex638 = lerp(2200, -2400, ramp(t, cueT(5, 13, 0), cueT(5, 13, 0) + 3.4));
    ctx.save(); ctx.beginPath(); ctx.rect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl); ctx.clip();
    ctx.fillStyle = '#0a0e18'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    THROUGH_WINDOW = true;
    drawTrainW(ctx, Lw, ex638, t, '#3a4a6a', 'express');
    THROUGH_WINDOW = false;
    ctx.fillStyle = 'rgba(255,196,120,0.10)'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    ctx.restore();
    ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * L.zl;
    ctx.beginPath(); ctx.moveTo(L.sx(w.x + w.w / 2), L.sy(w.y + w.h)); ctx.lineTo(L.sx(w.x + w.w / 2), L.sy(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.sx(w.x), L.sy(w.y + w.h / 2)); ctx.lineTo(L.sx(w.x + w.w), L.sy(w.y + w.h / 2)); ctx.stroke();
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), POSE('write'), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
    label(ctx, 'schlo', 'IT RUNS THROUGH THE SECTION \u2014 SAFELY', 960, 840, 40, '#f4ecd8', bump(t, cueT(5, 13, 0), cueEnd(5, 13), 0.2), t, 'center');
  }
  else drawSchematic(ctx, t, 'express');
}
function drawSc6(ctx, cam, t, st) {
  const sst = shotAt(t);
  if (sst.shot === 0) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const g = leverGrip(0, t);
    figAt(ctx, L, g.x, g.y, PALS.brown, POSE('lever'), keeperFace(t), t);
    fig(ctx, L, -920, 0, PALS.grey2, POSE('stand'), { psi: 0, gx: 0.5, blink: blinkAmt(t) }, t);
    drawLeverFrame(ctx, L, t);
  } else if (sst.shot <= 2) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const g = leverGrip(0, t);
    figAt(ctx, L, g.x, g.y, PALS.brown, POSE('lever'), keeperFace(t), t);
    drawLeverFrame(ctx, L, t);
  } else if (sst.shot >= 3 && sst.shot <= 5) {
    drawBoxExt(ctx, cam, t);
    const L = layer(cam, 1), z2 = L.zl * 0.52;
    const Lf = { zl: z2, sx: wx => 960 + (wx - cam.x) * z2, sy: wy => L.sy(RAIL_Y - 260) + (wy - RAIL_Y) * z2 };
    drawTrainW(ctx, Lf, 10200, t, '#55402f', 'local', null, 1.5);
    const s6 = AE(6) - AS(6);
    drawTrainW(ctx, L, lerp(-1900, 1400, ramp(t, AS(6) + 0.37 * s6, AS(6) + 0.68 * s6)), t, '#4a3f30', 'troop');
  } else drawSchematic(ctx, t, 'approach2');
}
function drawSc7(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawRouteMap(ctx, t, f);
  else if (shot === 1) drawCarriageCard(ctx, t, f);
  else if (shot === 2) drawCount(ctx, t, f, '#ff8a4c');
  else drawPlaque(ctx, t, bump(t, cueT(7, 10, 0) - 1.2, AE(7) - 0.1, 0.2));
}
function drawSc8(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0 || shot === 1) drawChairs(ctx, t);
  else if (shot === 2 || shot === 3) {
    if (t >= cueT(8, 12, 0) - 0.25 && t <= cueEnd(8, 13) + 0.1) {
      ctx.fillStyle = '#0c101c'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1a2233'; ctx.fillRect(0, 700, W, 60);
      ctx.strokeStyle = '#3a4356'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 722); ctx.lineTo(W, 722); ctx.moveTo(0, 740); ctx.lineTo(W, 740); ctx.stroke();
    } else drawTrackCircuit(ctx, t, f);
  }
  else if (shot === 4) drawPages(ctx, t, f);
  else drawGates(ctx, t, f);
}
function drawSc9(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawBoxExt(ctx, cam, t); }
  else if (shot === 1) drawSchematic(ctx, t, 'callbacks');
  else if (shot === 2) drawSchematic(ctx, t, 'objects');
  else if (shot === 3) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const g = leverGrip(LEVX.indexOf(COLX), t);
    drawLeverFrame(ctx, L, t);
    drawCollarP(ctx, L.sx(g.x), L.sy(g.y) + 34 * L.zl, 30 * L.zl, t, 1);
  }
  else { drawBoxInt(ctx, layer(cam, 1), t); ctx.fillStyle = 'rgba(6,9,18,0.55)'; ctx.fillRect(0, 0, W, H); }
}
// @@RENDERFRAME@@
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  THROUGH_WINDOW = false;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (isBlack(t)) {
    ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
    overlays(ctx, t);
    captions(ctx, t);
    return;
  }
  if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
  const ext = exteriorNow(t);
  ctx.fillStyle = ext ? skyAt(t).bot : '#3a3f52'; ctx.fillRect(0, 0, W, H);
  if (sec === 0) drawSc0(ctx, cam, t);
  else if (sec === 1) drawSc1(ctx, cam, t);
  else if (sec === 2) drawSc2(ctx, cam, t);
  else if (sec === 3) drawSc3(ctx, cam, t, st);
  else if (sec === 4) drawSc4(ctx, cam, t, st);
  else if (sec === 5) drawSc5(ctx, cam, t, st);
  else if (sec === 6) drawSc6(ctx, cam, t, st);
  else if (sec === 7) drawSc7(ctx, cam, t, st);
  else if (sec === 8) drawSc8(ctx, cam, t, st);
  else drawSc9(ctx, cam, t, st);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const sx = (((hash(i) * 2300 + t * (30 + 300 * wind(t) * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.06 + 0.06 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 9) drawEndCardText(ctx, t);
  captions(ctx, t);
  const fo = ramp(t, DUR - 1.0, DUR); if (fo > 0) { ctx.fillStyle = `rgba(3,5,12,${fo})`; ctx.fillRect(0, 0, W, H); }
}
