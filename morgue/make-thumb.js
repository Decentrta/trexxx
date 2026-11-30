'use strict';
// THE MORGUE SHIFT (DRAWER 0) — thumbnails, per the locked spec:
//   LONG  1280x720 : LEFT Sam kneeling in the dark with the stolen brass key (BLUE badge),
//                    RIGHT chained black Drawer 0 cracked open — two white fingers +
//                    glowing RED badge pushing a paper tag out that reads HELP ME.
//                    Massive hook text "SOMEONE INSIDE", brightness-lifted for the shelf.
//   SHORT 1080x1920: same composition, vertical crop tight on Drawer 0, red light readable tiny.
//   node make-thumb.js   -> thumb-long.png + thumb-short.png
const fs = require('fs'), path = require('path');
const { Canvas, FontLibrary } = require('skia-canvas');
const engine = require('./engine');
const story = require('./story');
const ttf = n => path.join(__dirname, '../node_modules/dejavu-fonts-ttf/ttf', n);
FontLibrary.use('Arial', ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansCondensed-Bold.ttf'].map(ttf));

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// custom freeze-frame state: the exact spec composition, no cards/captions/collector
function thumbState() {
  const S = Object.assign({}, story);
  S.rules = []; S.chapters = []; S.captions = []; S.noteCards = []; S.fx = []; S.knocks = [];
  S.shots = [{ t0: 0, t1: 99, world: 'morgue', cx: 1160, z: 1.22 }];
  // room state: 5:58 AM, lights on low, drawer 0 cracked open, chains gone, key still in hand
  S.clockMin = [[0, 358]];
  S.power = [[0, 0.72]];
  S.countN = [[0, 0]];
  S.doorsOpen = [[0, 0]];
  S.exitGlow = [[0, 0.35]];
  S.drawerOpen = [[0, 0.62]];   // cracked ~2 inches — tray just peeking out
  S.chainOff = [[0, 1]];
  S.keyTaken = [[0, 1]];
  S.tagHang = [[0, 0]];
  S.tagVis = [[0, 0]];
  S.note1 = [[0, 0]]; S.note2 = [[0, 0]];
  S.clipboard = [[0, 1]];
  S.cctvLive = [[0, 0.6]]; S.cctvAlert = [[0, 0]]; S.monSil = [[0, 1]];
  S.cctvX = [[0, 340]]; S.cctvWalk = [[0, 0]]; S.cctvDir = [[0, -1]]; S.cctvStamp = [[0, 0]];
  S.cctvKey = [[0, 0]]; S.cctvZoom = [[0, 1]]; S.cctvFx = [[0, 960]]; S.cctvFy = [[0, 520]];
  S.gurneyPark = [[0, 1180]];   // parked gurney beside the desk, key gone from its hook
  S.samHide = [[0, 0]];
  S.engrave = [[0, 0]]; S.penlight = [[0, 0]];
  S.povShake = [[0, 0]]; S.povLeoX = [[0, -999]]; S.povColX = [[0, -999]];
  S.chars = {
    // Sam kneeling at the padlock side, blue badge, brass key in hand
    sam: {
      h: 300, x: 1020, y: 880, acc: ['cap', 'coat', 'key'],
      badgeKf: [[0, 1]], facing: [[0, 1]], vis: [[0, 1]],
      xk: [[0, 1020]], yk: [[0, 880]],
      kfs: [[0, 'crouch', { crouch: 0.85, headTilt: 0.42, headTurn: 0.2, Ls: 46, Le: 52, Rs: 30, Re: 18 }]],
    },
    // Leo inside the cracked drawer — only his arm reaches out (drawn by hand below)
    leo: { h: 285, x: 1440, y: 880, acc: ['coat'], badgeKf: [[0, 0]], vis: [[0, 0]], xk: [[0, 1440]], kfs: [[0, 'lie']] },
  };
  return S;
}

// the white fingers + glowing RED badge + paper tag pushing out of the crack
function drawFingers(ctx, bx, by, sc) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(0.06);
  // paper tag
  ctx.fillStyle = '#d9d2bf';
  ctx.fillRect(-18 * sc, -14 * sc, 118 * sc, 78 * sc);
  ctx.strokeStyle = 'rgba(122,110,88,0.6)'; ctx.lineWidth = 2.5 * sc;
  ctx.strokeRect(-18 * sc, -14 * sc, 118 * sc, 78 * sc);
  ctx.strokeStyle = 'rgba(120,60,52,0.7)'; ctx.lineWidth = 2 * sc;
  ctx.beginPath(); ctx.moveTo(-8 * sc, 2 * sc); ctx.lineTo(88 * sc, 2 * sc); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8 * sc, 18 * sc); ctx.lineTo(70 * sc, 18 * sc); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8 * sc, 34 * sc); ctx.lineTo(80 * sc, 34 * sc); ctx.stroke();
  ctx.fillStyle = '#8c2f28';
  ctx.font = 'bold ' + Math.round(24 * sc) + 'px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('HELP ME', 40 * sc, -22 * sc);
  // two white fingers reaching past the tag
  ctx.strokeStyle = '#f0f3f6'; ctx.lineCap = 'round'; ctx.lineWidth = 11 * sc;
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 8 * sc;
  ctx.beginPath(); ctx.moveTo(2 * sc, 44 * sc); ctx.lineTo(-66 * sc, 52 * sc); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2 * sc, 66 * sc); ctx.lineTo(-58 * sc, 80 * sc); ctx.stroke();
  ctx.shadowBlur = 0;
  // the RED badge glowing on the wrist
  ctx.shadowColor = 'rgba(255,60,45,0.95)'; ctx.shadowBlur = 34 * sc;
  ctx.fillStyle = '#d93434';
  ctx.fillRect(-96 * sc, 34 * sc, 30 * sc, 42 * sc);
  ctx.strokeStyle = 'rgba(255,220,215,0.85)'; ctx.lineWidth = 2.4 * sc;
  ctx.strokeRect(-96 * sc, 34 * sc, 30 * sc, 42 * sc);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2 * sc;
  ctx.beginPath(); ctx.moveTo(-90 * sc, 44 * sc); ctx.lineTo(-72 * sc, 44 * sc); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-90 * sc, 54 * sc); ctx.lineTo(-72 * sc, 54 * sc); ctx.stroke();
  ctx.restore();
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

function hookText(ctx, W, big) {
  // massive hook text on one solid panel — nothing from the scene bleeds between words
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const px = big ? 150 : 128;
  const lines = ['SOMEONE', 'INSIDE'];
  ctx.font = 'bold ' + px + 'px Arial';
  let maxw = 0;
  for (const txt of lines) maxw = Math.max(maxw, ctx.measureText(txt).width);
  ctx.font = 'bold ' + Math.round(px * 0.72) + 'px Arial';
  maxw = Math.max(maxw, ctx.measureText('DRAWER 0').width);
  const lh = px * 1.16, y0 = big ? 200 : 330;
  const panelW = maxw + 130, panelH = lh * 2 + px * 0.95 + 90;
  ctx.fillStyle = 'rgba(2,4,8,0.78)';
  ctx.fillRect(W / 2 - panelW / 2, y0 - lh * 0.62, panelW, panelH);
  ctx.strokeStyle = 'rgba(224,52,52,0.55)'; ctx.lineWidth = 5;
  ctx.strokeRect(W / 2 - panelW / 2, y0 - lh * 0.62, panelW, panelH);
  ctx.font = 'bold ' + px + 'px Arial';
  let y = y0;
  for (const txt of lines) {
    ctx.fillStyle = '#f2f4f8';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 22;
    ctx.fillText(txt, W / 2, y);
    y += lh;
  }
  ctx.fillStyle = '#e03434';
  ctx.shadowColor = 'rgba(224,52,52,0.8)'; ctx.shadowBlur = 18;
  ctx.fillText('DRAWER 0', W / 2, y + 6);
  ctx.restore();
}

(async () => {
  const S = thumbState();
  const t = 12.5; // arbitrary — state is static, t only drives seeded grain
  // ── LONG 1280x720 ──
  {
    const c = new Canvas(1920, 1080), x = c.getContext('2d');
    engine.renderFrame(x, t, S);
    // fingers + tag out of the drawer crack (drawer face spans x 1290..1520, top 690)
    drawFingers(x, 1338, 742, 1.25);
    lift(x, 1920, 1080, 1.16);
    const out = new Canvas(1280, 720), ox = out.getContext('2d');
    ox.drawImage(c, 0, 0, 1280, 720);
    hookText(ox, 1280, true);
    fs.writeFileSync(path.join(__dirname, 'thumb-long.png'), out.toBufferSync('png'));
    console.log('thumb-long.png');
  }
  // ── SHORT 1080x1920 — vertical crop tight on Drawer 0 + Sam ──
  {
    const c = new Canvas(1920, 1080), x = c.getContext('2d');
    engine.renderFrame(x, t, S);
    drawFingers(x, 1338, 742, 1.25);
    lift(x, 1920, 1080, 1.2);
    const out = new Canvas(1080, 1920), ox = out.getContext('2d');
    // crop 608-wide window tight on Drawer 0 — the fingers + red badge are the hook
    const winW = 608, cx = 1220;
    const x0 = clamp(Math.round(cx - winW / 2), 0, 1920 - winW);
    ox.drawImage(c, x0, 0, winW, 1080, 0, 0, 1080, 1920);
    hookText(ox, 1080, false);
    fs.writeFileSync(path.join(__dirname, 'thumb-short.png'), out.toBufferSync('png'));
    console.log('thumb-short.png');
  }
})();
