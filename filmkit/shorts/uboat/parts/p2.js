// @@SKY@@
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a']];
// @@NIGHT@@
const nightAmt = t => 1;
// @@WIND@@
const wind = t => 0.05 + 0.03 * Math.sin(t * 0.17);
// @@FOG@@
const fogD = t => 0.02;
// @@SKYFN@@
// ── sky (kept for the shared engine; the U-boat episode is interiors and schematics) ──
function drawSky(ctx, cam, t) {
  const L = layer(cam, 0.2), hy = clamp(L.sy(-340), 60, H + 200), sk = skyAt(t), night = nightAmt(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, sk.top); g.addColorStop(1, sk.bot); ctx.fillStyle = g; } else ctx.fillStyle = sk.bot;
  ctx.fillRect(0, 0, W, hy);
  stars(ctx, t, hy, night);
  drawClouds(ctx, t, hy, night);
  return hy;
}
// @@POSES@@
// ── operator paths / poses / faces per section (one radio operator, seated) ──
const OPEX = -100;                                                                       // operator (seated) x in the radio-room world
function kpos(t) {
  const { sec, shot } = shotAt(t);
  if (sec === 0) {                                                                       // hook — outside, through the boat, into the radio room
    if (shot === 3 || shot === 4) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 1) return { x: 160, y: 0, vis: 0 };                                        // questions only
  if (sec === 2) {                                                                       // ch1: listening, then the 38 °C room
    if (shot === 0 || shot === 4) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 3) {                                                                       // ch2: sending, 20 s on the air
    if (shot === 3) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 5) {                                                                       // ch4: every transmission a risk
    if (shot === 7) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 9) {                                                                       // ending: the whole job
    if (shot === 0 || shot === 2) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  return { x: OPEX, y: 0, vis: 0 };                                                       // paper/numbers/diaries/story: screen-space only
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) {
    if (shot === 3) {                                                                    // sending: uneven key taps, pauses between groups
      const ph = f * 3.4 % 1;
      return poseAt([[0, 'lever', {}], [0.18, 'lever', { Re: 64 }], [0.28, 'lever', { Re: 42 }], [0.5, 'lever', { Re: 62 }], [0.58, 'lever', { Re: 44 }], [0.86, 'lever', { Re: 56 }], [1, 'lever', {}]], ph);
    }
    return poseAt([[0, 'sit', { Rs: 60, Re: 18 }], [0.5, 'sit', { Rs: 45, Re: 26 }], [1, 'sit', { Rs: 60, Re: 18 }]], f * 2 % 1);
  }
  if (sec === 2) {
    if (shot === 0) return poseAt([[0, 'sit', { Rs: 55, Re: 20 }], [0.4, 'sit', { Rs: 70, Re: 8 }], [0.7, 'sit', { Rs: 55, Re: 20 }]], f * 3 % 1);
    return poseAt([[0, 'sit', {}]], 0);
  }
  if (sec === 3) { if (shot === 3) return poseAt([[0, 'lever', {}], [0.4, 'lever', {}], [0.8, 'sit', { Rs: 55, Re: 20 }]], f * 3 % 1); return poseAt([[0, 'sit', {}]], 0); }
  if (sec === 5) { if (shot === 7) return poseAt([[0, 'sit', {}], [0.5, 'sit', { Rs: 50, Re: 24 }], [1, 'sit', {}]], f * 2 % 1); return poseAt([[0, 'sit', {}]], 0); }
  if (sec === 9) { if (shot === 0) return poseAt([[0, 'sit', { Rs: 60, Re: 16 }], [0.5, 'sit', { Rs: 45, Re: 26 }], [1, 'sit', { Rs: 60, Re: 16 }]], f * 2 % 1); return poseAt([[0, 'sit', {}]], 0); }
  return poseAt([[0, 'sit', {}]], 0);
}
function keeperFace(t) {
  const { sec, shot } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.8, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0) { F.psi = 1; F.gx = 0.6 + 0.25 * Math.sin(t * 0.7); F.gy = 0.15 * Math.sin(t * 0.41); }
  if (sec === 2 && shot === 4) { F.psi = 0; F.pitch = 0.14; F.gx = 0.6; }
  if (sec === 3 && shot === 3) { F.psi = 0; F.gx = 0.9; }
  if (sec === 5 && shot === 5) { F.psi = 0; F.gx = 0.5; }
  if (sec === 9 && shot === 2) { F.psi = 0; F.gx = 0.7; }
  return F;
}
