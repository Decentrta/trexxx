'use strict';
// cast_sheet.js — renders qa/cast_sheet.png: every CAST.md look standing at 1.73 m on one scale,
// with the desk props from refs/ drawn at the same scale beside them. Run: node cast_sheet.js
const fs = require('fs'), path = require('path');
const R = require('../../rig2.js'), PR = require('../../props.js');
const CL = (() => { for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} } throw new Error('npm i @napi-rs/canvas'); })();
try { CL.GlobalFonts.registerFromPath(require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'), 'DejaVu Sans'); } catch (e) {}
const FONT = 'DejaVu Sans, Arial, sans-serif';

const MARCONI = { top: '#1d2740', bottomColor: '#1d2740', buttons: '#c9a64a', jacket: 0.14, collar: 'shirt', shirt: '#f2efe6',
  tie: '#16161a', shoes: '#141210', hat: 'peaked', hatColor: '#1d2740', facialHair: 'none' };
const CAST = [
  { id: 'phillips', name: 'JACK PHILLIPS · 25', note: 'senior operator · headphones', look: { ...MARCONI, hair: '#2e231c', hairStyle: 'sidepart', skin: R.SKINS[1], accessories: ['headset'], hat: 'none' }, build: 'slim', face: 'focus' },
  { id: 'bride', name: 'HAROLD BRIDE · 22', note: 'junior operator · cap on deck', look: { ...MARCONI, hair: '#5a4030', hairStyle: 'short', skin: R.SKINS[0] }, build: 'slim', face: 'neutral', pose: 'carry' },
  { id: 'evans', name: 'CYRIL EVANS · ~20', note: 'Californian · tired, tie loose', look: { ...MARCONI, hat: 'none', tie: '#3a3a40', hair: '#3a2a20', hairStyle: 'short', skin: R.SKINS[1] }, build: 'average', face: 'tired' },
  { id: 'cottam', name: 'HAROLD COTTAM · 21', note: 'Carpathia · coat off', look: { ...MARCONI, top: '#f2efe6', jacket: 0, vest: '#2a2c36', buttons: null, hat: 'none', hair: '#3b2c22', hairStyle: 'sidepart', accessories: ['headset'] }, build: 'slim', face: 'alert' },
  { id: 'smith', name: 'CAPT. SMITH · 62', note: 'Titanic · white beard', look: { top: '#1e2a44', buttons: '#c9a64a', jacket: 0.14, bottomColor: '#1e2a44', shoes: '#141210', hat: 'peaked', hatColor: '#1e2a44', hairStyle: 'short', hair: '#e6e2da', facialHair: 'beard', skin: R.SKINS[0] }, build: 'stocky', face: 'neutral' },
];

const W = 2400, H = 1100, baseY = 860, pxPerM = 380, SC = PR.scene({ pxPerM, x0: 0, baseY });
const cv = CL.createCanvas(W, H), ctx = cv.getContext('2d');
ctx.fillStyle = '#10141f'; ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
for (let m = 0; m <= 1.76; m += 0.25) { const y = baseY - m * pxPerM; ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W - 40, y); ctx.stroke();
  if (Math.abs(m % 0.5) < 1e-6) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = `20px ${FONT}`; ctx.fillText(m.toFixed(1) + ' m', 46, y - 6); } }
ctx.fillStyle = '#2a2420'; ctx.fillRect(0, baseY, W, H - baseY);
ctx.fillStyle = '#f3efe6'; ctx.font = `bold 40px ${FONT}`; ctx.fillText('ON WATCH · Titanic wireless — cast at real scale (1.73 m each, estimated)', 60, 70);
ctx.font = `22px ${FONT}`; ctx.fillStyle = '#c9c4b8'; ctx.fillText('One scale for everyone: 380 px per metre. Desk props from refs/ (sourced sizes) on the 0.76 m desk.', 60, 108);

CAST.forEach((c, i) => {
  const C = R.character({ id: c.id, look: c.look, build: c.build, proportions: 'explainer' });
  const x = 220 + i * 330;
  R.draw(ctx, C, 0, R.motion({ x, y: baseY, k: SC.figureK(1.73), yaw: 20, pose: c.pose || 'stand', face: c.face }));
  ctx.textAlign = 'center'; ctx.fillStyle = '#f3efe6'; ctx.font = `bold 24px ${FONT}`; ctx.fillText(c.name, x, baseY + 50);
  ctx.fillStyle = '#c9c4b8'; ctx.font = `20px ${FONT}`; ctx.fillText(c.note, x, baseY + 80); ctx.textAlign = 'left';
});

// the desk with props, same scale
const dx = 1800, deskTop = baseY - 0.76 * pxPerM, deskW = 1.45 * pxPerM;
ctx.fillStyle = '#5a3320'; ctx.fillRect(dx, deskTop, deskW, 0.04 * pxPerM);
ctx.fillRect(dx + 10, deskTop, 0.05 * pxPerM, 0.76 * pxPerM); ctx.fillRect(dx + deskW - 0.05 * pxPerM - 10, deskTop, 0.05 * pxPerM, 0.76 * pxPerM);
const top = deskTop, put = (id, xM) => { const S2 = PR.scene({ pxPerM, x0: dx + xM * pxPerM, baseY: top }); S2.draw(ctx, PR.load(id), { atM: 0 }); };
put('multiple_tuner', 0.03); put('magnetic_detector', 0.55); put('morse_key', 1.12);
ctx.textAlign = 'center'; ctx.fillStyle = '#f3efe6'; ctx.font = `bold 24px ${FONT}`; ctx.fillText('DESK 0.76 m (est.)', dx + deskW / 2, baseY + 50);
ctx.fillStyle = '#c9c4b8'; ctx.font = `20px ${FONT}`; ctx.fillText('tuner · Maggie · Morse key (sourced sizes)', dx + deskW / 2, baseY + 80); ctx.textAlign = 'left';

fs.mkdirSync(path.join(__dirname, 'qa'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'qa', 'cast_sheet.png'), cv.toBuffer('image/png'));
console.log('qa/cast_sheet.png');
