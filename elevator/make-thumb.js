'use strict';
// THE ELEVATOR: 280 KG — thumbnails, per the locked spec:
//   LONG  1280x720 : the guard alone on the outlined mat, staring up at the huge red
//                    280 KG display — above him three dark hands grip the ceiling bars
//                    (thumbnail license: the invisible made visible). Brightness-lifted
//                    for the shelf. Hook panel: "I WAS NOT / ALONE / 280 KG".
//   SHORT 1080x1920: same moment, vertical crop tight on guard + display + hands.
//   node make-thumb.js   -> thumb-long.png + thumb-short.png
const fs = require('fs'), path = require('path');
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const story = require('./story');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// custom freeze-frame state: the exact spec composition, no cards/captions
function thumbState() {
  const S = Object.assign({}, story);
  S.rules = []; S.chapters = []; S.captions = []; S.noteCards = []; S.fx = []; S.knocks = [];
  S.shots = [{ t0: 0, t1: 99, world: 'cabin', cx: 1000, z: 1.12 }];
  // cabin state: powder down, creature prints, 280 KG red, doors locked, no rides
  S.clockMin = [[0, 236]];                       // ~03:56 AM
  S.kg = [[0, 280]]; S.kgLabels = [[0, 'LOBBY LOCKED']]; S.kgSubs = [[0, null]];
  S.fl = [[0, 0]]; S.doorOpen = [[0, 0]]; S.atG = [[0, 0]];
  S.powder = [[0, 1]];
  S.printN = [[0, 3]];
  S.printX = [[[0, 660]], [[0, 1085]], [[0, 1250]]];
  S.printLift = [[[0, 0]], [[0, 0]], [[0, 0]]];
  S.smear = [[0, 0]]; S.plaque = [[0, 0]]; S.hold = [[0, 0]]; S.rumble = [[0, 0]];
  S.barsBend = [[0, 0.75]];                      // bars sag under the hidden load
  S.camMounted = [[0, 0]]; S.irRec = [[0, 0]];
  S.lockerOpen = [[0, 0]]; S.hasP = [[0, 0]]; S.hasC = [[0, 0]]; S.hasW = [[0, 0]];
  S.corDoors = [[0, 0]]; S.drop = [[0, 0]]; S.dropThru = [[0, 0]];
  S.cdVis = [[0, 0]]; S.vestCam = [[0, 0]];
  S.chars = {
    // the guard on the mat, face tipped up toward the bars / display
    guard: {
      h: 300, x: 900, y: 880, acc: ['vest', 'cap'],
      vis: [[0, 1]],
      xk: [[0, 900]], yk: [[0, 880]],
      kfs: [[0, 'stare', { headTilt: -0.34, lean: 0.06, sweat: 0.9 }]],
      facingKf: [[0, -1]],
    },
    c1: { vis: [[0, 0]], xk: [[0, 660]], kfs: [[0, 'idle']] },
    c2: { vis: [[0, 0]], xk: [[0, 1080]], kfs: [[0, 'idle']] },
    c3: { vis: [[0, 0]], xk: [[0, 1250]], kfs: [[0, 'idle']] },
  };
  return S;
}

// three dark hands gripping the ceiling bars — the creatures, visible only here
function drawHands(ctx, cam, t, boost) {
  const sx = wx => (wx - cam.cx) * cam.z + 960;
  const sy = wy => 880 - (880 - wy) * cam.z;
  const barY = sy(172);
  const rnd = (i) => Math.sin(i * 127.3) * 0.5 + 0.5;
  for (let i = 0; i < 3; i++) {
    const wx = [620, 950, 1270][i] + (rnd(i) - 0.5) * 20;
    const x = sx(wx), sc = cam.z * (0.9 + rnd(i + 9) * 0.25) * (boost || 1);
    ctx.save();
    ctx.translate(x, barY);
    ctx.rotate((rnd(i + 4) - 0.5) * 0.16);
    // the bar itself, bent slightly under the grip
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 7 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52 * sc, 0); ctx.quadraticCurveTo(0, 3.5 * sc, 52 * sc, 0); ctx.stroke();
    // dark palm flattened over the bar
    ctx.fillStyle = '#05070b';
    ctx.strokeStyle = 'rgba(150,163,180,0.55)'; ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.ellipse(0, -6 * sc, 26 * sc, 15 * sc, 0, Math.PI, 0);
    ctx.fill(); ctx.stroke();
    // four fingers curling down past the bar + a thumb behind
    ctx.strokeStyle = '#05070b'; ctx.lineWidth = 9 * sc; ctx.lineCap = 'round';
    for (let f = 0; f < 4; f++) {
      const fx = (-15 + f * 10) * sc;
      ctx.beginPath();
      ctx.moveTo(fx, -2 * sc);
      ctx.quadraticCurveTo(fx + 3 * sc, 22 * sc, fx - 4 * sc, 34 * sc + rnd(i * 4 + f) * 8 * sc);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-20 * sc, -4 * sc); ctx.quadraticCurveTo(-30 * sc, 8 * sc, -24 * sc, 16 * sc); ctx.stroke();
    // one pale eye glinting between the wrists — the only bright thing up there
    ctx.shadowColor = 'rgba(240,245,250,0.95)'; ctx.shadowBlur = 12 * sc;
    ctx.fillStyle = '#eef3f8';
    ctx.beginPath(); ctx.arc(16 * sc, -13 * sc, 4 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

function lift(ctx, w, h, f) {
  const d = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = Math.min(255, d.data[i] * f + 6);
    d.data[i + 1] = Math.min(255, d.data[i + 1] * f + 6);
    d.data[i + 2] = Math.min(255, d.data[i + 2] * f + 6);
  }
  ctx.putImageData(d, 0, 0);
}

function hookText(ctx, pcx, y0, px) {
  // massive hook text on one solid panel — nothing from the scene bleeds between words
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = ['I WAS NOT', 'ALONE'];
  ctx.font = 'bold ' + px + 'px Arial';
  let maxw = 0;
  for (const txt of lines) maxw = Math.max(maxw, ctx.measureText(txt).width);
  ctx.font = 'bold ' + Math.round(px * 0.86) + 'px Arial';
  maxw = Math.max(maxw, ctx.measureText('280 KG').width);
  const lh = px * 1.16;
  const panelW = maxw + 130, panelH = lh * 2 + px * 1.0 + 80;
  ctx.fillStyle = 'rgba(2,4,8,0.78)';
  ctx.fillRect(pcx - panelW / 2, y0 - lh * 0.62, panelW, panelH);
  ctx.strokeStyle = 'rgba(224,52,52,0.55)'; ctx.lineWidth = 5;
  ctx.strokeRect(pcx - panelW / 2, y0 - lh * 0.62, panelW, panelH);
  ctx.font = 'bold ' + px + 'px Arial';
  let y = y0;
  for (const txt of lines) {
    ctx.fillStyle = '#f2f4f8';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 22;
    ctx.fillText(txt, pcx, y);
    y += lh;
  }
  ctx.fillStyle = '#e03434';
  ctx.shadowColor = 'rgba(224,52,52,0.8)'; ctx.shadowBlur = 18;
  ctx.fillText('280 KG', pcx, y + 4);
  ctx.restore();
}

(async () => {
  const S = thumbState();
  const cam = { cx: 1000, z: 1.12, world: 'cabin' };
  const t = 12.5; // arbitrary — state is static, t only drives seeded grain
  // ── LONG 1280x720 — panel sits on the right wall, below the display, clear of the guard ──
  {
    const c = new Canvas(1920, 1080), x = c.getContext('2d');
    engine.renderFrame(x, t, S);
    drawHands(x, cam, t, 1.45);
    lift(x, 1920, 1080, 1.42);
    const out = new Canvas(1280, 720), ox = out.getContext('2d');
    ox.drawImage(c, 0, 0, 1280, 720);
    // OUTPUT space (1280x720): guard at x≈565 y 363–587, display at 752–991 y 71–176,
    // hands at y 58–87, mat at 378–654 — panel goes bottom-right, clear of all four
    hookText(ox, 985, 400, 108);
    fs.writeFileSync(path.join(__dirname, 'thumb-long.png'), out.toBufferSync('png'));
    console.log('thumb-long.png');
  }
  // ── SHORT 1080x1920 — crop frames guard + display together; panel in the wall band between ──
  {
    const S2 = thumbState();
    S2.shots = [{ t0: 0, t1: 99, world: 'cabin', cx: 1060, z: 1.12 }];
    const cam2 = { cx: 1060, z: 1.12, world: 'cabin' };
    const c = new Canvas(1920, 1080), x = c.getContext('2d');
    engine.renderFrame(x, t, S2);
    drawHands(x, cam2, t, 1.1);
    lift(x, 1920, 1080, 1.3);
    const out = new Canvas(1080, 1920), ox = out.getContext('2d');
    const winW = 608, cx = 1056;
    const x0 = clamp(Math.round(cx - winW / 2), 0, 1920 - winW);
    ox.drawImage(c, x0, 0, winW, 1080, 0, 0, 1080, 1920);
    // OUTPUT space (1080x1920): guard at x≈52, display digits at 768–1029 y 338–470 —
    // panel in the mid band, clear of both
    hookText(ox, 540, 560, 56);
    fs.writeFileSync(path.join(__dirname, 'thumb-short.png'), out.toBufferSync('png'));
    console.log('thumb-short.png');
  }
})();
