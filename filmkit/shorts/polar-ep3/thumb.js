'use strict';
// EPISODE 3 thumbnail — white pack ice, dark Endurance silhouette, small crewman, "ALL DAY?"
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const fs = require('fs');
const eng = require('./engine.js');
const kit = require('./kit.js');
const { W, H } = eng;
const { txt, drawPerson, pose, faceOf, TAU, shipSide } = kit;
const { EXPLO_O, dockBG } = eng;

const cv = new Canvas(1280, 720), ctx = cv.getContext('2d');
const sx = 1280 / W;
ctx.save(); ctx.scale(sx, sx);

// cold sky gradient
const g = ctx.createLinearGradient(0, 0, 0, 1080);
g.addColorStop(0, '#c3d4df'); g.addColorStop(0.55, '#e9eef2'); g.addColorStop(1, '#f6f9fb');
ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

// low pale sun + haze band
ctx.save(); ctx.globalAlpha = 0.5;
const sg = ctx.createRadialGradient(480, 210, 10, 480, 210, 320);
sg.addColorStop(0, 'rgba(255,244,214,0.9)'); sg.addColorStop(1, 'rgba(255,244,214,0)');
ctx.fillStyle = sg; ctx.fillRect(60, 0, 900, 560);
ctx.restore();

// sea strip
ctx.fillStyle = '#3f6c8c'; ctx.fillRect(0, 640, W, 180);
ctx.fillStyle = 'rgba(246,249,251,0.35)';
for (let k = 0; k < 8; k++) ctx.fillRect(0, 660 + k * 20 + 8 * Math.sin(k * 2.1), W, 5);

// distant pressure ridges (left + right), framing the ship
ctx.fillStyle = '#cfdce4';
const ridge = (x0, w2, h0, seed) => {
  ctx.beginPath(); ctx.moveTo(x0, 660);
  for (let i = 0; i <= 10; i++) {
    const x = x0 + (w2 * i) / 10, hgt = h0 * (0.5 + 0.5 * Math.sin(seed * 3 + i * 1.7));
    ctx.lineTo(x, 660 - hgt);
  }
  ctx.lineTo(x0 + w2, 660); ctx.closePath(); ctx.fill();
};
ridge(-40, 700, 150, 2); ridge(1300, 660, 170, 5);

// pack ice floes in the water
ctx.fillStyle = '#e9eef2';
for (const [fx, fw, fh] of [[150, 340, 26], [1250, 420, 30], [620, 260, 18]]) {
  ctx.beginPath(); ctx.ellipse(fx + fw / 2, 690, fw / 2, fh, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(fx, 690, fw, 26);
}

// THE ENDURANCE — dark hull, wedged in the ice, tilted by pressure
ctx.save(); ctx.translate(1060, 560); ctx.rotate(-0.06);
shipSide(ctx, 0, 0, 1150, 3.5, { dark: 1, tilt: 0.05 });
ctx.restore();

// crushed floe lip riding up against the hull
ctx.fillStyle = '#f6f9fb';
ctx.beginPath();
ctx.moveTo(700, 700); ctx.quadraticCurveTo(900, 620, 1180, 640);
ctx.quadraticCurveTo(1420, 660, 1560, 700); ctx.lineTo(700, 700); ctx.closePath(); ctx.fill();
ctx.strokeStyle = '#a9c0cd'; ctx.lineWidth = 7; ctx.lineCap = 'round';
ctx.beginPath(); ctx.moveTo(760, 690); ctx.lineTo(960, 645); ctx.moveTo(1050, 655); ctx.lineTo(1300, 662); ctx.stroke();

// pressure ridge spikes rising in front of the bow
ctx.fillStyle = '#e9eef2'; ctx.strokeStyle = '#7e99a9'; ctx.lineWidth = 6;
for (const [px, ph2] of [[1210, 130], [1310, 175], [1420, 120]]) {
  ctx.beginPath(); ctx.moveTo(px - 55, 700); ctx.lineTo(px, 700 - ph2); ctx.lineTo(px + 55, 700); ctx.closePath();
  ctx.fill(); ctx.stroke();
}

// snowfall
const rnd = (s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)(9);
for (let k = 0; k < 60; k++) {
  ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.5})`;
  ctx.beginPath(); ctx.arc(rnd() * W, rnd() * 900, 2 + rnd() * 6, 0, TAU); ctx.fill();
}

// foreground ice the crewman stands on
ctx.fillStyle = '#f6f9fb';
ctx.beginPath(); ctx.moveTo(0, 830); ctx.quadraticCurveTo(500, 790, 1100, 820);
ctx.quadraticCurveTo(1550, 840, 1920, 810); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080);
ctx.closePath(); ctx.fill();
ctx.strokeStyle = '#cfdce4'; ctx.lineWidth = 8;
ctx.beginPath(); ctx.moveTo(0, 828); ctx.quadraticCurveTo(500, 788, 1100, 818); ctx.stroke();

// cracks in the foreground ice
ctx.strokeStyle = 'rgba(127,153,169,0.55)'; ctx.lineWidth = 5;
ctx.beginPath(); ctx.moveTo(180, 980); ctx.lineTo(430, 900); ctx.lineTo(560, 950);
ctx.moveTo(1300, 960); ctx.lineTo(1480, 890); ctx.lineTo(1660, 940); ctx.stroke();

// small expedition crewman pulling a sled rope, back to camera, head down into wind
const o = Object.assign({}, EXPLO_O, { coat: true, parka: true });
drawPerson(ctx, { x: 520, y: 812, h: 158, pose: pose('walk', { lean: 0.3, crouch: 0.22, Ls: -50, Le: 20, Rs: 40, Re: -30, Lh: 26, Lk: -14, Rh: -20, Rk: 12 }), face: faceOf(2, { psi: 0 }), o, t: 3.2, speed: 46, vx: 1, seed: 5 });

// sled rope from his hands down-left
ctx.strokeStyle = '#4a3a24'; ctx.lineWidth = 6; ctx.lineCap = 'round';
ctx.beginPath(); ctx.moveTo(468, 700); ctx.quadraticCurveTo(380, 760, 300, 790); ctx.stroke();

// wind streaks
ctx.strokeStyle = 'rgba(169,192,205,0.5)'; ctx.lineWidth = 6;
for (const [wx, wy, wl] of [[700, 300, 260], [980, 420, 300], [520, 520, 220]]) {
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + wl / 2, wy - 26, wx + wl, wy); ctx.stroke();
}

// title
ctx.save();
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.font = 'bold 190px Arial'; ctx.lineJoin = 'round';
ctx.lineWidth = 34; ctx.strokeStyle = 'rgba(10,24,32,0.9)'; ctx.strokeText('ALL DAY?', 600, 190);
const tg = ctx.createLinearGradient(0, 110, 0, 270);
tg.addColorStop(0, '#101820'); tg.addColorStop(1, '#c1452f');
ctx.fillStyle = tg; ctx.fillText('ALL DAY?', 600, 190);
ctx.font = 'bold 64px Arial';
ctx.lineWidth = 18; ctx.strokeText('PoLAR EXPEDITION', 600, 380);
ctx.fillStyle = '#101820'; ctx.fillText('PoLAR EXPEDITION', 600, 380);
ctx.restore();

ctx.restore();
fs.writeFileSync(__dirname + '/thumbnail.jpg', cv.toBufferSync('image/jpeg', 0.9));
console.log('thumbnail.jpg written');
