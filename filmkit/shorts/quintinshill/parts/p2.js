// @@SKY@@
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#1a2233', '#2c3448', '#3a4258', '#545d72'],
  ['#3a4258', '#545d72', '#6a7484', '#82889a'],
  ['#6a7484', '#82889a', '#727c8c', '#8a90a0'],
  ['#727c8c', '#8a90a0', '#727c8c', '#8a90a0'],
  ['#76808f', '#8e94a3', '#828c9a', '#9aa0ae'],
  ['#8a94a2', '#a2a8b4', '#98a2ae', '#aeb4bf'],
  ['#98a2ae', '#aeb4bf', '#a2acb8', '#b4bac4'],
  ['#0a0e1a', '#141a28', '#0a0e1a', '#141a28'],
  ['#0a0e1a', '#141a28', '#0a0e1a', '#141a28'],
  ['#2a3346', '#4a5468', '#6a7488', '#82889a']];
// @@NIGHT@@
const nightAmt = t => 0;
// @@WIND@@
const wind = t => { const sec = sceneAt(t); if (sec === 6) return 0.08; if (sec === 5) return 0.12; return 0.16 + 0.08 * Math.sin(t * 0.13); };
// @@FOG@@
const fogD = t => 0.02;
// @@SKYFN@@
// ── sky (exterior sections) ──
function drawSky(ctx, cam, t) {
  const L = layer(cam, 0.2), hy = clamp(L.sy(-340), 60, H + 200), sk = skyAt(t), night = nightAmt(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, sk.top); g.addColorStop(1, sk.bot); ctx.fillStyle = g; } else ctx.fillStyle = sk.bot;
  ctx.fillRect(0, 0, W, hy);
  stars(ctx, t, hy, night);
  drawClouds(ctx, t, hy, night);
  return hy;
}
// @@POSES@@
// ── keeper paths / poses / faces per section (Quintinshill: two signalmen, one box) ──
function kpos(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) {                                                                       // hook — the box at 6:42, pre-dawn
    if (shot === 0) return { x: -620, y: 0, vis: 0 };
    if (shot === 1) return { x: -120, y: 0, vis: 1 };
    if (shot === 2) return { x: 40, y: 0, vis: 1 };
    return { x: -60, y: 0, vis: 1 };
  }
  if (sec === 1) {                                                                       // what the job looks like — dawn exterior, then schematic
    if (shot === 0) { const u = ramp(f, 0.15, 0.75); return { x: lerp(1150, 780, u), y: 0, vis: 1 }; }
    if (shot === 1) return { x: 660, y: 0, vis: 1 };
    return { x: 660, y: 0, vis: 0 };
  }
  if (sec === 2) {                                                                       // ch1: bells
    if (shot === 0) return { x: -80, y: 0, vis: 1 };
    if (shot === 1 || shot === 2) return { x: -80, y: 0, vis: 0 };
    if (shot === 3) return { x: 60, y: 0, vis: 1 };
    return { x: 80, y: 0, vis: 1 };
  }
  if (sec === 3) {                                                                       // ch2: the safeguards
    if (shot === 0) return { x: -180, y: 0, vis: 1 };
    if (shot === 1 || shot === 2 || shot === 4) return { x: -180, y: 0, vis: 0 };
    if (shot === 3) return { x: 60, y: 0, vis: 1 };
    return { x: 60, y: 0, vis: 0 };
  }
  if (sec === 4) {                                                                       // ch3: the two men
    if (shot === 0) return { x: -60, y: 0, vis: 1 };
    if (shot === 1) return { x: -160, y: 0, vis: 1 };
    if (shot === 2 || shot === 3) return { x: -160, y: 0, vis: 0 };
    if (shot === 4 || shot === 5) return { x: 40, y: 0, vis: 1 };
    return { x: 40, y: 0, vis: 0 };
  }
  if (sec === 5) {                                                                       // ch4: the morning
    if (shot <= 3) return { x: 60, y: 0, vis: 0 };
    if (shot === 4) return { x: 120, y: 0, vis: 1 };
    if (shot === 5) return { x: -40, y: 0, vis: 1 };
    return { x: 60, y: 0, vis: 0 };
  }
  if (sec === 6) {                                                                       // ch5: seven minutes
    if (shot === 0) return { x: -140, y: 0, vis: 1 };
    if (shot === 1) return { x: -140, y: 0, vis: 0 };
    if (shot === 2) return { x: -240, y: 0, vis: 1 };
    return { x: -240, y: 0, vis: 0 };
  }
  return { x: 0, y: 0, vis: 0 };                                                         // ch6/ch7: numbers and aftermath only
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const { sec, shot, f, ft } = shotAt(t);
  if (sec === 0) {
    if (shot === 1) return poseAt([[0, 'lever', {}], [0.55, 'stand', { Rs: 60, Re: 20 }], [1, 'lever', {}]], f * 3 % 1);
    if (shot === 2) return poseAt([[0, 'listen', {}], [0.5, 'stand', {}], [1, 'listen', {}]], f * 2 % 1);
    return poseAt([[0, 'stand', { Rs: 55, Re: 24 }]], 0);
  }
  if (sec === 1) { if (shot === 0) return poseAt([[0, 'walk', { lean: 0.06 }]], 0); return poseAt([[0, 'stand', {}]], 0); }
  if (sec === 2) {
    if (shot === 0) return poseAt([[0, 'listen', {}], [0.4, 'stand', { Rs: 70, Re: 20 }], [0.7, 'listen', {}]], f * 3 % 1);
    if (shot === 3) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'listen', {}], [0.3, 'write', {}], [0.65, 'lever', {}], [1, 'write', {}]], f * 4 % 1);
  }
  if (sec === 3) {
    if (shot === 0) return poseAt([[0, 'stand', {}], [0.4, 'frozen', {}], [0.75, 'stand', {}]], f * 2 % 1);
    if (shot === 3) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 4) {
    if (shot === 0) return poseAt([[0, 'stand', {}], [0.5, 'stare', {}], [1, 'stand', {}]], f * 2 % 1);
    if (shot === 1) return poseAt([[0, 'stand', {}]], 0);
    if (shot === 4 || shot === 5) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 5) {
    if (shot === 4) return poseAt([[0, 'stare', {}]], 0);
    if (shot === 5) return poseAt([[0, 'stand', {}], [0.5, 'stare', {}], [1, 'stand', {}]], f * 2 % 1);
    if (shot === 6) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 6) {
    if (shot === 0) return poseAt([[0, 'stand', {}], [0.5, 'reachR', { Rs: 80, Re: -8 }], [1, 'stand', {}]], f * 2 % 1);
    if (shot === 2) return poseAt([[0, 'stand', { Rs: 70, Re: 10 }], [0.45, 'lever', {}], [0.8, 'stand', { Rs: 70, Re: 10 }]], f * 2 % 1);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 9) { if (shot === 3) return poseAt([[0, 'hands', {}]], 0); return poseAt([[0, 'stand', {}]], 0); }
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace(t) {
  const { sec, shot, f } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0) { if (shot === 2) { F.psi = 1; F.gx = 0.6; } }
  if (sec === 2) { if (shot === 0 || shot === 4) { F.psi = 0; F.pitch = 0.12; F.gx = 0.7; } }
  if (sec === 3) { if (shot === 0 && f > 0.3 && f < 0.7) { F.psi = 1; F.gy = -0.3; } }
  if (sec === 4) { if (shot === 1) { F.psi = 1; F.gx = 0.5; } }
  if (sec === 5) { if (shot === 4 || shot === 5) { F.psi = 0; F.pitch = 0.18; F.gy = -0.3; } }
  if (sec === 6) { if (shot === 2) { F.fear = 0.35; F.psi = 0; F.gx = 0.85; } }
  if (sec === 9) { if (shot === 3) { F.psi = 1; F.gx = 0.6; } }
  return F;
}
