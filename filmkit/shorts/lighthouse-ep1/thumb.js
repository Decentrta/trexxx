'use strict';
// thumbnail 1920x1080: dark ocean, small keeper with oil can, giant glowing
// lens, one orange beam, "ALL DAY?" — per the brief, max 3 major objects
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const fs = require('fs');
const kit = require('./kit.js');
const { W, H, PAL, TAU } = kit;

const cv = new Canvas(W, H), ctx = cv.getContext('2d');
// ocean night
const g = ctx.createLinearGradient(0, 0, 0, H);
g.addColorStop(0, '#05070d'); g.addColorStop(0.55, '#0a101c'); g.addColorStop(1, '#0d1526');
ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
// giant lens right
const lx = 1430, ly = 520, R = 400;
ctx.save(); ctx.globalCompositeOperation = 'lighter';
const gg = ctx.createRadialGradient(lx, ly, 40, lx, ly, R * 2.4);
gg.addColorStop(0, 'rgba(255,179,71,0.55)'); gg.addColorStop(1, 'rgba(255,179,71,0)');
ctx.fillStyle = gg; ctx.fillRect(lx - R * 2.4, ly - R * 2.4, R * 4.8, R * 4.8);
ctx.restore();
kit.lensDrum(ctx, lx, ly, R, 0.3, 10, { lit: 1, t: 1.2 });
// beam crossing
kit.beamCone(ctx, lx, ly, Math.PI + 0.22, 1500, 190, 0.22);
// small exhausted keeper, left, with oil can
kit.drawPerson(ctx, {
  x: 460, y: 950, h: 300,
  pose: kit.pose('stand', { lean: 0.14, headTilt: 0.3, headTurn: 0.35, crouch: 0.08 }),
  face: kit.faceOf(1.1, { psi: 1, gx: -0.4, fear: 0.25 }),
  o: kit.KEEPER_O, t: 1.1, tool: 'oilcan', noStep: true, seed: 7,
});
// shadow ground
ctx.fillStyle = 'rgba(4,6,10,0.7)';
ctx.beginPath(); ctx.ellipse(460, 966, 190, 26, 0, 0, TAU); ctx.fill();
// title
ctx.save();
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.font = 'bold 230px Arial';
ctx.lineJoin = 'round'; ctx.lineWidth = 34; ctx.strokeStyle = 'rgba(4,6,10,0.95)';
ctx.strokeText('ALL DAY?', 880, 260);
ctx.fillStyle = PAL.cream; ctx.fillText('ALL DAY?', 880, 260);
ctx.restore();
// grain + vignette
kit.grain(ctx);
const vg = ctx.createRadialGradient(W / 2, H * 0.5, 500, W / 2, H * 0.5, 1500);
vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,7,0.5)');
ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
fs.writeFileSync('thumbnail.jpg', cv.toBufferSync('image/jpeg', 0.9));
console.log('thumbnail.jpg written');
