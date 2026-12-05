'use strict';
// EPISODE 2 thumbnail — dark sea, giant sub silhouette, small crewman, "ALL DAY?"
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const fs = require('fs');
const eng = require('./engine.js');
const kit = require('./kit.js');
const { W, H } = eng;
const { txt, drawPerson, pose, faceOf, TAU } = kit;
const { SAILOR_O } = eng;
const { hullSide } = eng;

const cv = new Canvas(1280, 720), ctx = cv.getContext('2d');
const sx = 1280 / W;
ctx.save(); ctx.scale(sx, sx);
// deep underwater gradient
const g = ctx.createLinearGradient(0, 0, 0, 1080);
g.addColorStop(0, '#101d2c'); g.addColorStop(0.5, '#0a1420'); g.addColorStop(1, '#04080e');
ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
// light shafts from above
ctx.save(); ctx.globalCompositeOperation = 'lighter';
for (const [x0, w2, a] of [[300, 220, 0.05], [900, 320, 0.04], [1400, 180, 0.03]]) {
  const lg = ctx.createLinearGradient(x0, 0, x0 + 140, 1080);
  lg.addColorStop(0, `rgba(143,176,201,${a})`); lg.addColorStop(1, 'rgba(143,176,201,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + w2, 0); ctx.lineTo(x0 + w2 + 420, 1080); ctx.lineTo(x0 + 420, 1080); ctx.closePath(); ctx.fill();
}
ctx.restore();
// giant sub silhouette crossing the frame
ctx.save(); ctx.translate(120, 700); ctx.rotate(-0.045);
hullSide(ctx, 0, 0, 1750, 260, '#1a2530');
ctx.fillStyle = '#1a2530'; ctx.fillRect(430, -400, 260, 190);
ctx.strokeStyle = 'rgba(214,210,196,0.25)'; ctx.lineWidth = 6; ctx.strokeRect(430, -400, 260, 190);
ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
ctx.beginPath(); ctx.moveTo(560, -400); ctx.lineTo(560, -490); ctx.lineTo(620, -490); ctx.stroke();
ctx.restore();
// hull ripples
ctx.strokeStyle = 'rgba(143,176,201,0.12)'; ctx.lineWidth = 4;
for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.moveTo(0, 500 + k * 40); ctx.quadraticCurveTo(480, 480 + k * 40 + 18 * Math.sin(k * 2), 960, 500 + k * 40); ctx.quadraticCurveTo(1440, 520 + k * 40 - 18 * Math.sin(k), 1920, 500 + k * 40); ctx.stroke(); }
// bubbles
const rnd = (s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)(7);
for (let k = 0; k < 26; k++) {
  ctx.fillStyle = `rgba(143,176,201,${0.1 + rnd() * 0.2})`;
  ctx.beginPath(); ctx.arc(rnd() * W, 200 + rnd() * 800, 3 + rnd() * 10, 0, TAU); ctx.fill();
}
// small crewman on deck, carrying gear
const o = Object.assign({}, SAILOR_O, { shirt: '#46545f', coat: true });
drawPerson(ctx, { x: 1490, y: 545, h: 150, pose: pose('walk', { crouch: 0.1, lean: 0.12 }), face: faceOf(2, { psi: 0.3 }), o, t: 3, speed: 40, vx: 1, seed: 5 });
// title
ctx.save();
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.font = 'bold 190px Arial'; ctx.lineJoin = 'round';
ctx.lineWidth = 34; ctx.strokeStyle = 'rgba(3,6,10,0.95)'; ctx.strokeText('ALL DAY?', 620, 220);
const tg = ctx.createLinearGradient(0, 140, 0, 300);
tg.addColorStop(0, '#f2efe6'); tg.addColorStop(1, '#ffb347');
ctx.fillStyle = tg; ctx.fillText('ALL DAY?', 620, 220);
ctx.font = 'bold 64px Arial';
ctx.lineWidth = 18; ctx.strokeText('U-BoAT CREWMAN', 620, 388);
ctx.fillStyle = '#d6d2c4'; ctx.fillText('U-BoAT CREWMAN', 620, 388);
ctx.restore();
ctx.restore();
fs.writeFileSync(__dirname + '/thumbnail.jpg', cv.toBufferSync('image/jpeg', 0.9));
console.log('thumbnail.jpg written');
