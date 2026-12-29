'use strict';
// cast_sheet.js — the lamp-look character sheet: every figure the film casts, standing, lit by the
// same kind of lamp the film uses. The picture goes to the preview branch (a review artefact, not a render).
//   node cast_sheet.js            → out/cast_sheet.png (1920×1080)
const fs = require('fs'), path = require('path');
function loadCanvas() {
  for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} }
  throw new Error('@napi-rs/canvas is not installed');
}
const CL = loadCanvas();
for (const fp of [require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'])
  if (fs.existsSync(fp)) { CL.GlobalFonts.registerFromPath(fp, 'CapFont'); break; }

const U = require('../../util.js'), R = require('../../rig2.js'), PE = require('../../people.js'), LT = require('../../light.js');
const CAST = require('./cast.js');
const W = 1920, H = 1080;

const who = (id, look) => R.character({ id, look, proportions: CAST.PROPORTIONS });
const CASTLIST = [
  [who('phillips', CAST.PHILLIPS), 'JACK PHILLIPS · 25', 'senior operator, Titanic'],
  [who('bride', CAST.BRIDE), 'HAROLD BRIDE · 22', 'junior operator, Titanic'],
  [who('evans', CAST.EVANS), 'CYRIL EVANS · 20', 'sole operator, Californian'],
  [who('cottam', CAST.COTTAM), 'HAROLD COTTAM · 21', 'sole operator, Carpathia'],
  [who('officer', CAST.OFFICER), 'THE BRIDGE OFFICER', 'Titanic (no cap: not the captain)'],
  [who('rostron', CAST.ROSTRON), 'CAPT. ROSTRON · 42', 'Carpathia (background scale)'],
];

const cv = CL.createCanvas(W, H), c = cv.getContext('2d');
c.fillStyle = '#1b130c'; c.fillRect(0, 0, W, H);
c.fillStyle = '#ffe2b8'; c.font = 'bold 44px CapFont'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
c.fillText('ON WATCH — titanic_wireless · cast, lamp look (proportions: documentary, heights est. 1.73 m)', 60, 72);
c.fillStyle = '#c9b48e'; c.font = '26px CapFont';
c.fillText('Marconi company uniform (sourced) — cut and colours est.; skins/hair est. to the portrait references in CAST.md', 60, 108);

const cols = 3, cw = W / cols, rows = 2, ch = (H - 150) / rows;
CASTLIST.forEach(([C, name, role], i) => {
  const col = i % cols, row = (i / cols) | 0, cx = cw * col + cw / 2, top = 150 + row * ch;
  const fl = top + ch - 96, k = 1.25, m = 300 * k / CAST.HEIGHT_M;
  const lamp = LT.lamp(0.6, { x: cx + 120, y: top + 60, r: 640, flicker: 0.12, warm: '#ffc27a', amb: 0.5 });
  LT.glow(c, lamp, 0.85);
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(cx - cw / 2 + 14, fl + 2, cw - 28, 3);
  const M = R.motion({ x: cx, y: fl, k, yaw: 24, heightM: CAST.HEIGHT_M,
    pose: () => R.resolvePose({ base: 'stand', lean: 2, neck: 3, headTilt: 2, handN: 'open', handF: 'open' }),
    face: 'neutral', lookAt: [cx + 200, fl - 1.5 * m] });
  PE.figure(c, C, 0.6, M, { name: C.id, framing: 'medium', hooks: { light: lamp } });
  c.textAlign = 'center';
  c.fillStyle = '#ffe2b8'; c.font = 'bold 30px CapFont'; c.fillText(name, cx, fl + 40);
  c.fillStyle = '#c9b48e'; c.font = '24px CapFont'; c.fillText(role, cx, fl + 72);
});
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'out', 'cast_sheet.png'), cv.toBuffer('image/png'));
console.log('wrote out/cast_sheet.png (1920×1080)');
