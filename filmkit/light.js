'use strict';
// filmkit/light.js — lamps, darkness, dust and textured surfaces for the 'lamp' look. Canvas 2D only, deterministic,
// no offscreen canvases (they leak in @napi-rs/canvas), so it is safe inside any depth layer.
//
//   const LT = require('../../light.js');
//   const lamp = LT.lamp(t, { x: 620, y: 560, r: 900 });      // flickers; pass it to R.draw / PE.figure as { light: lamp }
//   LT.rock(ctx, [0, 0, 1920, 760], { seed: 3 });              // surfaces first
//   LT.glow(ctx, lamp); … figures … LT.dark(ctx, lamp);        // glow on the wall, then everything far from the lamp falls away
//   LT.motes(ctx, t, lamp);                                    // dust that shows only in the light
const { hash, noise, clamp, lerp, shade, mulberry32 } = require('./util.js');
const TAU = Math.PI * 2;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

function lamp(t, o = {}) {                                       // a flame: slow breathing plus small fast flicker (a = 0 for electric light)
  const a = o.flicker != null ? o.flicker : 1, f = 1 + a * (0.05 * noise(t * 1.7, o.seed || 1) + 0.03 * noise(t * 9, (o.seed || 1) + 7));
  return Object.assign({ r: 900, warm: '#ffb866', amb: 0.42, power: 1 }, o, { f, x: o.x + a * 2 * noise(t * 5, 21), y: o.y + a * 1.5 * noise(t * 6, 22) });
}
function glow(ctx, L, k = 1) {                                   // light landing on a surface
  const r = L.r * L.f, g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, r), p = 0.42 * L.power * k;
  g.addColorStop(0, rgba(L.warm, p)); g.addColorStop(0.18, rgba(L.warm, p * 0.62)); g.addColorStop(0.45, rgba(L.warm, p * 0.24)); g.addColorStop(1, rgba(L.warm, 0));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(L.x - r, L.y - r, 2 * r, 2 * r); ctx.restore();
}
function dark(ctx, L, o = {}) {                                  // what the lamp does not reach
  const r = L.r * L.f * (o.reach || 1.25), g = ctx.createRadialGradient(L.x, L.y, r * 0.18, L.x, L.y, r), c = o.color || '#06040a', a = o.a != null ? o.a : 0.86;
  g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.4, rgba(c, a * 0.22)); g.addColorStop(0.75, rgba(c, a * 0.7)); g.addColorStop(1, rgba(c, a));
  ctx.fillStyle = g; ctx.fillRect(-200, -200, 2320, 1480);
}
function flame(ctx, L, s = 1) {                                  // the flame itself
  const h = 34 * s * L.f, w = 9 * s, sway = 4 * s * (L.f - 1) * 20, tip = [L.x + sway, L.y - h];
  const drop = (k, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(tip[0], L.y - h * k); ctx.quadraticCurveTo(L.x + w * 1.5 * k, L.y - h * 0.25 * k, L.x, L.y + 4 * s * k); ctx.quadraticCurveTo(L.x - w * 1.5 * k, L.y - h * 0.25 * k, tip[0], L.y - h * k); ctx.fill(); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(L.x, L.y - h * 0.4, 0, L.x, L.y - h * 0.4, 90 * s); g.addColorStop(0, 'rgba(255,196,120,0.42)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(L.x - 90 * s, L.y - h - 90 * s, 180 * s, 200 * s); ctx.restore();
  drop(1, '#ff9d3c'); drop(0.72, '#ffd071'); drop(0.42, '#fff4d2');
}
function motes(ctx, t, L, o = {}) {
  const n = o.n || 60, r = L.r * 0.75;
  for (let i = 0; i < n; i++) {
    const sp = 6 + 14 * hash(i + 0.3), x = L.x + (hash(i * 3.1) * 2 - 1) * r + 24 * noise(t * 0.3, i), y = L.y - r * 0.7 + ((hash(i * 7.7) * r * 1.4 - t * sp) % (r * 1.4) + r * 1.4) % (r * 1.4);
    const d = Math.hypot(x - L.x, y - L.y) / r, a = clamp(1 - d, 0, 1) * (0.25 + 0.5 * hash(i * 1.9)); if (a < 0.03) continue;
    ctx.fillStyle = rgba(L.warm, a * 0.7); ctx.beginPath(); ctx.arc(x, y, 1 + 1.6 * hash(i * 5.3), 0, TAU); ctx.fill();
  }
}
// chips and dust thrown by a blow at (x, y), `age` seconds ago; dir = −1 flies left, +1 right
function chips(ctx, x, y, age, o = {}) {
  if (age < 0 || age > 0.9) return; const n = o.n || 12, dir = o.dir || 1, seed = o.seed || 1;
  for (let i = 0; i < n; i++) { const v = 120 + 260 * hash(i + seed * 13), an = -0.2 - 1.3 * hash(i * 2.3 + seed), px = x + dir * Math.cos(an) * v * age, py = y + Math.sin(an) * v * age + 620 * age * age, s = 2 + 4 * hash(i * 4.1 + seed);
    ctx.fillStyle = shade(o.color || '#d9c8a4', 0.7 + 0.4 * hash(i)); ctx.save(); ctx.globalAlpha = clamp((0.9 - age) * 3, 0, 1); ctx.translate(px, py); ctx.rotate(age * 9 * (hash(i) - 0.5) * 4); ctx.fillRect(-s / 2, -s / 3, s, s * 0.66); ctx.restore(); }
  const g = ctx.createRadialGradient(x, y, 0, x, y, 30 + 110 * age); g.addColorStop(0, `rgba(222,204,168,${0.3 * (1 - age / 0.9)})`); g.addColorStop(1, 'rgba(222,204,168,0)'); ctx.fillStyle = g; ctx.fillRect(x - 150, y - 150, 300, 300);
}

// ── surfaces: a base colour, then seeded marks. box = [x, y, w, h] ──
const clipBox = (ctx, b, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(b[0], b[1], b[2], b[3]); ctx.clip(); fn(); ctx.restore(); };
function rock(ctx, b, o = {}) {                                   // dressed limestone with chisel marks and a few cracks
  const c = o.color || '#8f7a5c', R = mulberry32(o.seed || 1);
  clipBox(ctx, b, () => {
    ctx.fillStyle = c; ctx.fillRect(...b);
    for (let i = 0; i < 26; i++) { const x = b[0] + R() * b[2], y = b[1] + R() * b[3], w = 120 + 320 * R(), h = 40 + 120 * R(); ctx.fillStyle = shade(c, 0.93 + 0.14 * R()); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(x, y, w, h, (R() - 0.5) * 0.6, 0, TAU); ctx.fill(); }
    ctx.lineCap = 'round';
    for (let i = 0; i < (o.marks || 520); i++) { const x = b[0] + R() * b[2], y = b[1] + R() * b[3], l = 12 + 30 * R(), an = -0.95 + 0.35 * (R() - 0.5), dx = Math.cos(an) * l, dy = Math.sin(an) * l;
      ctx.globalAlpha = 0.1 + 0.16 * R(); ctx.lineWidth = 1.5 + 2.5 * R(); ctx.strokeStyle = shade(c, 0.62); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke(); ctx.strokeStyle = shade(c, 1.28); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + dx + 2, y + dy + 2); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { let x = b[0] + R() * b[2], y = b[1]; ctx.globalAlpha = 0.3; ctx.strokeStyle = shade(c, 0.45); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - 0.5) * 70; y += 40 + 60 * R(); ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.globalAlpha = 1;
  });
}
function planks(ctx, b, o = {}) {                                 // vertical (default) or horizontal boards with grain
  const c = o.color || '#5e3a26', n = o.n || 14, R = mulberry32(o.seed || 1), hz = !!o.horizontal, sz = (hz ? b[3] : b[2]) / n;
  clipBox(ctx, b, () => { for (let i = 0; i < n; i++) {
    const x = hz ? b[0] : b[0] + i * sz, y = hz ? b[1] + i * sz : b[1], w = hz ? b[2] : sz, h = hz ? sz : b[3];
    ctx.fillStyle = shade(c, 0.9 + 0.2 * R()); ctx.fillRect(x, y, w + 1, h + 1);
    ctx.strokeStyle = shade(c, 0.72); ctx.lineWidth = 1.2; ctx.globalAlpha = 0.45;
    for (let k = 0; k < 4; k++) { const q = (0.15 + 0.7 * R()) * sz, d = (R() - 0.5) * sz * 0.3; ctx.beginPath(); if (hz) { ctx.moveTo(x, y + q); ctx.bezierCurveTo(x + w * 0.3, y + q + d, x + w * 0.6, y + q - d, x + w, y + q); } else { ctx.moveTo(x + q, y); ctx.bezierCurveTo(x + q + d, y + h * 0.3, x + q - d, y + h * 0.6, x + q, y + h); } ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = shade(c, 0.45); hz ? ctx.fillRect(x, y, w, 2.5) : ctx.fillRect(x, y, 2.5, h); ctx.fillStyle = 'rgba(255,220,170,0.09)'; hz ? ctx.fillRect(x, y + 2.5, w, 2) : ctx.fillRect(x + 2.5, y, 2, h);
  } });
}
function floor(ctx, y0, y1, o = {}) {                             // boards or packed ground running to a vanishing point
  const c = o.color || '#4a3224', W = 1920, vx = o.vx != null ? o.vx : 960, n = o.n || 22, R = mulberry32(o.seed || 5), g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(c, 0.7)); g.addColorStop(1, shade(c, 1.1)); ctx.fillStyle = g; ctx.fillRect(-200, y0, W + 400, y1 - y0);
  if (o.boards === false) { for (let i = 0; i < 260; i++) { const v = R(), y = lerp(y0, y1, v * v), s = 1 + 5 * v; ctx.fillStyle = shade(c, 0.6 + 0.9 * R()); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(-100 + R() * 2120, y, s * 1.6, s * 0.6, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; return; }
  ctx.strokeStyle = shade(c, 0.45); ctx.lineWidth = 2.5; for (let i = -n; i <= n; i++) { ctx.beginPath(); ctx.moveTo(vx + i * 90, y0); ctx.lineTo(vx + i * 190, y1); ctx.stroke(); }
}
function paper(ctx, b, o = {}) {                                  // aged paper or papyrus: fibres, stains, darker edge
  const c = o.color || '#e6d6ac', R = mulberry32(o.seed || 2); clipBox(ctx, b, () => {
    ctx.fillStyle = c; ctx.fillRect(...b); ctx.lineWidth = 1;
    if (o.papyrus) for (let i = 0; i < b[3] / 5; i++) { const y = b[1] + i * 5; ctx.globalAlpha = 0.08 + 0.12 * R(); ctx.strokeStyle = shade(c, R() < 0.5 ? 0.7 : 1.12); ctx.beginPath(); ctx.moveTo(b[0], y); ctx.lineTo(b[0] + b[2], y + (R() - 0.5) * 4); ctx.stroke(); }
    if (o.papyrus) for (let i = 0; i < b[2] / 14; i++) { const x = b[0] + i * 14; ctx.globalAlpha = 0.07; ctx.strokeStyle = shade(c, 0.6); ctx.beginPath(); ctx.moveTo(x, b[1]); ctx.lineTo(x + (R() - 0.5) * 6, b[1] + b[3]); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { ctx.globalAlpha = 0.07; ctx.fillStyle = '#7a4f20'; ctx.beginPath(); ctx.ellipse(b[0] + R() * b[2], b[1] + R() * b[3], 30 + 110 * R(), 20 + 70 * R(), R(), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; const m = Math.min(b[2], b[3]) * 0.08; for (const [x, y, w, h, gx, gy] of [[b[0], b[1], b[2], m, 0, 1], [b[0], b[1] + b[3] - m, b[2], m, 0, -1], [b[0], b[1], m, b[3], 1, 0], [b[0] + b[2] - m, b[1], m, b[3], -1, 0]]) { const g = ctx.createLinearGradient(gx < 0 ? x + w : x, gy < 0 ? y + h : y, gx < 0 ? x : gx ? x + w : x, gy < 0 ? y : gy ? y + h : y); g.addColorStop(0, 'rgba(70,40,12,0.28)'); g.addColorStop(1, 'rgba(70,40,12,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
  });
}
module.exports = { lamp, glow, dark, flame, motes, chips, rock, planks, floor, paper };
