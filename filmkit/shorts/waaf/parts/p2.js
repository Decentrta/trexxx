// @@SKY@@
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#141a28', '#1c2436', '#1c2436', '#2a3146'],
  ['#1a2030', '#232c40', '#232c40', '#303a52'],
  ['#2a2438', '#3a3048', '#3a3048', '#4a3c50'],                                          // radar: dusk teal/orange handled in-scene
  ['#181c2a', '#20263a', '#20263a', '#2c3248'],
  ['#1a2030', '#232c40', '#232c40', '#303a52'],
  ['#1a2030', '#232c40', '#232c40', '#303a52'],
  ['#151a28', '#1d2436', '#1d2436', '#2a3146'],
  ['#1e1c26', '#282432', '#282432', '#343044'],
  ['#242c3c', '#303c50', '#303c50', '#3e4a5e'],
  ['#2e3446', '#3c4256', '#3c4256', '#4a5064'],
  ['#3a4254', '#4a5264', '#4a5264', '#5a6274']];
// @@NIGHT@@
const nightAmt = t => { const s = sceneAt(t); return s <= 1 ? 1 : s >= 9 ? 0.15 : 0.75; };
// @@WIND@@
const wind = t => 0.05 + 0.03 * Math.sin(t * 0.17);
// @@FOG@@
const fogD = t => 0.02;
// @@SKYFN@@
// ── sky (kept for the shared engine; this episode is rooms, the table and diagrams) ──
function drawSky(ctx, cam, t) {
  const L = layer(cam, 0.2), hy = clamp(L.sy(-340), 60, H + 200), sk = skyAt(t), night = nightAmt(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, sk.top); g.addColorStop(1, sk.bot); ctx.fillStyle = g; } else ctx.fillStyle = sk.bot;
  ctx.fillRect(0, 0, W, hy);
  stars(ctx, t, hy, night);
  drawClouds(ctx, t, hy, night);
  return hy;
}
// @@POSES@@
// ── the shared-engine keeper hook: this episode draws every figure explicitly in the scenes ──
function kpos(t) { return { x: 0, y: 0, vis: 0 }; }
function kspeed(t) { return 0; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n); return { dt, arr }; })();
function keeperPose(t) { return poseAt([[0, 'stand', {}]], 0); }
function keeperFace(t) { return { psi: 0, pitch: 0, gx: 0.8, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }; }
