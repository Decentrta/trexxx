// @@SKY@@
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44']];
// @@NIGHT@@
const nightAmt = t => 1;
// @@WIND@@
const wind = t => 0.05 + 0.03 * Math.sin(t * 0.17);
// @@FOG@@
const fogD = t => 0.02;
// @@SKYFN@@
// ── sky (kept for the shared engine; this episode is cabins, the wireless room and schematics) ──
function drawSky(ctx, cam, t) {
  const L = layer(cam, 0.2), hy = clamp(L.sy(-340), 60, H + 200), sk = skyAt(t), night = nightAmt(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, sk.top); g.addColorStop(1, sk.bot); ctx.fillStyle = g; } else ctx.fillStyle = sk.bot;
  ctx.fillRect(0, 0, W, hy);
  stars(ctx, t, hy, night);
  drawClouds(ctx, t, hy, night);
  return hy;
}
// @@POSES@@
// ── operator paths / poses / faces per section ──
const OPEX = -100;                                                                       // seated operator x in the cabin / wireless-room world
const ASSTX = 430;                                                                       // the second operator (assistant) x in the wireless room
function kpos(t) {
  const { sec, shot } = shotAt(t);
  if (sec === 0) return shot === 1 || shot === 3 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };   // evans alone in his cabin
  if (sec === 1) return shot === 1 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };                 // the pair in the Marconi room
  if (sec === 2) return shot === 1 ? { x: OPEX, y: 0, vis: 1 } : shot === 2 ? { x: 880, y: 0, vis: 1 } : shot === 3 ? { x: 650, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };   // 650 = ASX (p4 const, not yet initialised at load time)
  if (sec === 3) return { x: OPEX, y: 0, vis: 0 };                                       // traffic: screen-space inserts and the deck walk
  if (sec === 4) return shot === 4 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 5) return shot === 3 || shot === 4 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 6) return shot === 0 || shot === 1 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };   // evans at his own desk
  if (sec === 7) return shot === 2 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 8) return shot >= 1 && shot <= 4 || shot === 7 || shot === 8 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 9) return { x: OPEX, y: 0, vis: 0 };
  if (sec === 10) return { x: OPEX, y: 0, vis: 0 };                                     // ending: the quiet desk, no figure
  return { x: OPEX, y: 0, vis: 0 };
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const { sec, shot, f } = shotAt(t);
  const WRITE = poseAt([[0, 'sit', { Rs: 60, Re: 14 }], [0.5, 'sit', { Rs: 70, Re: 8 }], [1, 'sit', { Rs: 60, Re: 14 }]], f * 2 % 1);   // pen on the page
  const SEND = poseAt([[0, 'sit', { Rs: 55, Re: 20 }], [0.5, 'sit', { Rs: 45, Re: 26 }], [1, 'sit', { Rs: 55, Re: 20 }]], f * 2 % 1);   // fingers on the key
  const STILL = poseAt([[0, 'sit', {}]], 0);
  if (sec === 0) return shot === 1 || shot === 3 ? SEND : STILL;                        // evans listens and taps, then the phones come down
  if (sec === 1) return SEND;
  if (sec === 2) return shot === 1 ? WRITE : STILL;                                     // handover, then the midnight walk, then the assistant writes
  if (sec === 3) return STILL;
  if (sec === 4) return shot === 4 ? SEND : STILL;                                      // the repair
  if (sec === 5) return shot === 3 || shot === 4 ? SEND : STILL;                        // phillips tilts his head and taps a short reply
  if (sec === 6) return shot === 0 || shot === 1 ? SEND : STILL;                        // evans on watch
  if (sec === 7) return shot === 2 ? STILL : SEND;
  if (sec === 8) return shot === 2 || shot === 3 ? WRITE : SEND;                        // cottam turns his head and writes on a pad
  if (sec === 9) return STILL;
  if (sec === 10) return STILL;
  return STILL;
}
function keeperFace(t) {
  const { sec, shot } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.8, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0 && shot >= 1) { F.gx = 0.6 + 0.2 * Math.sin(t * 0.7); F.gy = 0.12 * Math.sin(t * 0.41); }
  if (sec === 1) { F.psi = 0; F.gx = 0.7; }
  if (sec === 2 && shot === 1) { F.psi = 0; F.pitch = 0.14; F.gx = 0.6; }
  if (sec === 4) { F.psi = 0; F.gx = 0.5; }
  if (sec === 7 && shotAt(t).f > 0.75) { F.psi = 0; F.gx = 0.3; }
  return F;
}
