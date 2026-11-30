// ═══════════════════════════════════════════════════════════════════════
// THE FIFTH CORNER — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
//   One world: a small bedroom (0..2100). A back wall with four vertical
//   corner seams (330 / 780 / 1450 / 1860) — and, after night 2, a fifth:
//   a pitch-black breathing crease split into the wall right where the
//   marker text "4 CORNERS ONLY" was written (1580..1780). Furniture: bed
//   with blanket, nightstand + red digital alarm clock, desk + chair,
//   phone on a tripod (REC), heavy wardrobe with white tape L-marks, door.
//   Palette: charcoal #0e1218, one white stickman #e8ecf4, red #ff2222
//   ONLY for danger (3:33 digits, the 5 ?, the ERROR card). No narrator —
//   the wall card, the big corner numbers, the phone recording, the clock.
//   Ends with the 1-second ERROR card ("ERROR 0334: STORAGE FULL.") and a
//   cut back to the first frame.
// ═══════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, P,
} = require('./rig.js');

// ── type system: uppercase + letter-tracking (suspense captions/cards) ──
function trackedWidth(ctx, txt, tr) {
  const chars = [...txt];
  return chars.reduce((s, ch) => s + ctx.measureText(ch).width, 0) + tr * Math.max(0, chars.length - 1);
}
function tracked(ctx, txt, x, y, tr) {
  const chars = [...txt];
  let cx = x - trackedWidth(ctx, txt, tr) / 2;
  const prev = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + tr;
  }
  ctx.textAlign = prev;
}

// ── world constants (true scale: 300 px ≈ 1.8 m) ──
const SEAMS = [330, 780, 1450, 1860];           // the four counted corners
const NUM_POS = [[330, 560], [780, 560], [1450, 560], [1860, 560]];
const FIVE = { x: 1680, y: 560 };               // the 5 ?
const CREASE = { a: 1560, b: 1800, c: 1680 };   // the split wall (fold center 1680)
const WINDOW = { x0: 240, x1: 420, y0: 520, y1: 680 };
const DESK = { x0: 520, x1: 740, top: 742 };
const NSTAND = { x0: 790, x1: 875, top: 770 };
const CLOCK = { x: 832, y: 742 };               // digital alarm clock
const BED = { x0: 910, x1: 1300, top: 812 };    // mattress top
const PILLOW = { x0: 925, x1: 1035 };
const WARD = { x0: 1370, x1: 1530, top: 470 };
const TAPE_L = 1365, TAPE_R = 1535;             // the white tape L-marks
const MARK = { x: 1665, y: 762 };               // "4 CORNERS ONLY" in marker (write-hand height)
const DOOR = { x0: 1890, x1: 2030, top: 540 };
const ROOM_X1 = 2100;
const COPIES = [1620, 1680, 1740];              // NIGHT 1 · 2 · 3 inside the crease
const TRIPOD = { x: 700, y: 742 };              // the phone on the desk tripod

const PALC = {
  hero:   { line: '#e8ecf4', dark: '#a7adba', face: '#0b0e13', blush: null },
  dim:    { line: '#9aa0ac', dark: '#6a707c', face: '#0b0e13', blush: null },
};

// fade helper for step flags (inserts): ramps at both ends of a segment
function segAlpha(kfs, t, fade = 0.35) {
  let t0 = -1e9, t1 = 1e9, v = 0;
  for (let i = 0; i < kfs.length; i++) {
    if (t >= kfs[i][0]) { t0 = kfs[i][0]; v = kfs[i][1]; t1 = i + 1 < kfs.length ? kfs[i + 1][0] : 1e9; }
  }
  if (!v) return 0;
  return clamp(Math.min((t - t0) / fade, (t1 - t) / fade, 1), 0, 1);
}

// first time a STEP flag reaches value v (for number pop animation)
function popTimeOf(kfs, v) {
  for (const k of kfs) if (k[1] === v) return k[0];
  return -99;
}

// ── clock label ──
function clockLabel(phase) {
  return phase === 0 ? '3:32' : phase === 1 ? '3:33' : '3:34';
}

// ── the room ──
function drawRoom(ctx, t, S, R, toS, toY, z) {
  const s = (wx) => toS(wx), sy = (wy) => toY(wy);
  // back wall + floor + ceiling
  ctx.fillStyle = '#0b0e13'; ctx.fillRect(s(-200), sy(CEIL - 300), (ROOM_X1 + 400) * z, 300 * z);
  ctx.fillStyle = '#12161f'; ctx.fillRect(s(-200), sy(CEIL), (ROOM_X1 + 400) * z, (GY - CEIL) * z);
  ctx.fillStyle = '#0d1016'; ctx.fillRect(s(-200), sy(GY), (ROOM_X1 + 400) * z, 260 * z);
  // floor boards
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5 * z;
  for (let fx = 60; fx < ROOM_X1; fx += 130) {
    ctx.beginPath(); ctx.moveTo(s(fx), sy(GY)); ctx.lineTo(s(fx) - 14 * z, sy(GY + 230)); ctx.stroke();
  }
  // baseboard
  ctx.fillStyle = '#171c26'; ctx.fillRect(s(-200), sy(GY), (ROOM_X1 + 400) * z, 10 * z);
  // the four corner seams (the counted corners)
  for (const sx of SEAMS) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(s(sx) - 1.5 * z, sy(CEIL), 3 * z, (GY - CEIL) * z);
    ctx.fillStyle = 'rgba(190,200,215,0.05)';
    ctx.fillRect(s(sx) + 2 * z, sy(CEIL), 1.5 * z, (GY - CEIL) * z);
  }
  // window (night: faint blue; morning: grey light)
  const wd = { x: s(WINDOW.x0), y: sy(WINDOW.y0), w: (WINDOW.x1 - WINDOW.x0) * z, h: (WINDOW.y1 - WINDOW.y0) * z };
  ctx.fillStyle = '#1a2029'; ctx.fillRect(wd.x - 8 * z, wd.y - 8 * z, wd.w + 16 * z, wd.h + 16 * z);
  ctx.fillStyle = R.morning > 0.5 ? '#31383f' : '#0a101c';
  ctx.fillRect(wd.x, wd.y, wd.w, wd.h);
  if (R.morning <= 0.5) {
    const mg = ctx.createLinearGradient(wd.x, wd.y, wd.x, wd.y + wd.h);
    mg.addColorStop(0, 'rgba(120,150,190,0.16)'); mg.addColorStop(1, 'rgba(120,150,190,0)');
    ctx.fillStyle = mg; ctx.fillRect(wd.x, wd.y, wd.w, wd.h);
  }
  ctx.strokeStyle = '#1a2029'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(wd.x + wd.w / 2, wd.y); ctx.lineTo(wd.x + wd.w / 2, wd.y + wd.h);
  ctx.moveTo(wd.x, wd.y + wd.h / 2); ctx.lineTo(wd.x + wd.w, wd.y + wd.h / 2); ctx.stroke();

  // ── the fifth corner ──
  const br = R.crease > 0.5 ? Math.sin(t * 1.1) * 12 : 0;   // it breathes
  if (R.crease > 0.5) {
    // the recess: pitch black, edges expanding/contracting ±12 px
    ctx.fillStyle = '#020306';
    ctx.fillRect(s(CREASE.a - br), sy(CEIL), (CREASE.b - CREASE.a + 2 * br) * z, (GY - CEIL) * z);
    // torn wall edges — rough, with a faint wet sheen
    const g2 = mulberry32(900 + Math.floor(t * 3));
    ctx.fillStyle = '#0a0d14';
    for (let yy = CEIL; yy < GY; yy += 26) {
      const j = g2() * 7;
      ctx.fillRect(s(CREASE.a - br) - j * z, sy(yy), j * z, 26 * z);
      ctx.fillRect(s(CREASE.b + br), sy(yy), j * z, 26 * z);
    }
  } else {
    // closed: an ordinary corner fold at CREASE.c
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(s(CREASE.c) - 2 * z, sy(CEIL), 4 * z, (GY - CEIL) * z);
    ctx.fillStyle = 'rgba(160,175,195,0.04)';
    ctx.fillRect(s(CREASE.c) - 26 * z, sy(CEIL), 24 * z, (GY - CEIL) * z);
  }
  // the marker line split down the middle when the wall opens
  if (R.markerText > 0.5) {
    ctx.save();
    ctx.translate(s(MARK.x), sy(MARK.y)); ctx.rotate(-0.012);
    ctx.font = `bold ${Math.round(30 * z)}px Arial`;
    ctx.fillStyle = '#dfe3ea';
    if (R.crease > 0.5) {
      ctx.textAlign = 'right'; ctx.fillText('4 CORNERS', -br * 1.2, 0);
      ctx.textAlign = 'left'; ctx.fillText('ONLY', br * 1.2, 0);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText('4 CORNERS ONLY', 0, 0);
    }
    ctx.restore();
  }

  // ── furniture ──
  // desk + chair
  ctx.fillStyle = '#1a2029'; ctx.fillRect(s(DESK.x0), sy(DESK.top), (DESK.x1 - DESK.x0) * z, 14 * z);
  ctx.fillStyle = '#12161e';
  ctx.fillRect(s(DESK.x0 + 8), sy(DESK.top + 14), 8 * z, (GY - DESK.top - 14) * z);
  ctx.fillRect(s(DESK.x1 - 16), sy(DESK.top + 14), 8 * z, (GY - DESK.top - 14) * z);
  ctx.strokeStyle = '#1a2029'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(s(614), sy(GY)); ctx.lineTo(s(614), sy(660)); ctx.lineTo(s(668), sy(660)); ctx.stroke();
  // nightstand + the digital clock
  ctx.fillStyle = '#1c222c'; ctx.fillRect(s(NSTAND.x0), sy(NSTAND.top), (NSTAND.x1 - NSTAND.x0) * z, (GY - NSTAND.top) * z);
  ctx.fillStyle = '#12161e'; ctx.fillRect(s(NSTAND.x0 + 10), sy(NSTAND.top + 20), (NSTAND.x1 - NSTAND.x0 - 20) * z, 6 * z);
  const cw = 74 * z, ch = 44 * z;
  ctx.fillStyle = '#0e1118'; ctx.fillRect(s(CLOCK.x) - cw / 2, sy(CLOCK.y) - ch, cw, ch);
  ctx.fillStyle = '#1a212b'; ctx.fillRect(s(CLOCK.x) - cw / 2 - 4 * z, sy(CLOCK.y) + 4 * z, cw + 8 * z, 8 * z);
  // bed: frame + headboard + mattress (blanket drawn AFTER the sleeper)
  ctx.fillStyle = '#171c26';
  ctx.fillRect(s(BED.x0), sy(700), 10 * z, (GY - 700) * z);              // headboard
  ctx.fillRect(s(BED.x0), sy(BED.top + 26), (BED.x1 - BED.x0) * z, 16 * z);
  ctx.fillRect(s(BED.x1 - 10), sy(BED.top + 26), 10 * z, (GY - BED.top - 26) * z);
  ctx.fillStyle = '#232a35'; ctx.fillRect(s(BED.x0 + 6), sy(BED.top), (BED.x1 - BED.x0 - 12) * z, 26 * z);
  ctx.fillStyle = '#2a3140'; ctx.fillRect(s(PILLOW.x0), sy(795), (PILLOW.x1 - PILLOW.x0) * z, 22 * z);
  // wardrobe (heavy; slides 33 px left of its tape after night 2)
  const woff = R.wardrobeOff > 0.5 ? -33 : 0;
  ctx.fillStyle = '#161b25'; ctx.fillRect(s(WARD.x0 + woff), sy(WARD.top), (WARD.x1 - WARD.x0) * z, (GY - WARD.top) * z);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2 * z;
  ctx.strokeRect(s(WARD.x0 + woff) + 6 * z, sy(WARD.top + 8), (WARD.x1 - WARD.x0 - 12) * z, (GY - WARD.top - 16) * z);
  ctx.beginPath(); ctx.moveTo(s((WARD.x0 + WARD.x1) / 2 + woff), sy(WARD.top + 8)); ctx.lineTo(s((WARD.x0 + WARD.x1) / 2 + woff), sy(GY - 8)); ctx.stroke();
  ctx.fillStyle = '#3a4250';
  ctx.fillRect(s(WARD.x0 + woff + (WARD.x1 - WARD.x0) / 2 - 10), sy(650), 4 * z, 30 * z);
  ctx.fillRect(s(WARD.x0 + woff + (WARD.x1 - WARD.x0) / 2 + 6), sy(650), 4 * z, 30 * z);
  // the white tape L-marks on the floor
  if (R.tapeDone > 0.5) {
    ctx.fillStyle = 'rgba(235,240,248,0.92)';
    ctx.fillRect(s(TAPE_L - 6), sy(876), 30 * z, 5 * z); ctx.fillRect(s(TAPE_L - 6), sy(860), 5 * z, 21 * z);
    ctx.fillRect(s(TAPE_R - 24), sy(876), 30 * z, 5 * z); ctx.fillRect(s(TAPE_R + 19), sy(860), 5 * z, 21 * z);
  }
  // the measured gap, written on the floor between tape and wardrobe
  if (R.gapText > 0.5) {
    ctx.font = `bold ${Math.round(46 * z)}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(235,240,248,0.9)';
    ctx.fillText('20 CM', s(1516), sy(942));
  }
  // the door
  ctx.fillStyle = '#1a2029'; ctx.fillRect(s(DOOR.x0) - 6 * z, sy(DOOR.top), (DOOR.x1 - DOOR.x0 + 12) * z, (GY - DOOR.top) * z);
  ctx.fillStyle = '#141922'; ctx.fillRect(s(DOOR.x0), sy(DOOR.top + 6), (DOOR.x1 - DOOR.x0) * z, (GY - DOOR.top - 6) * z);
  ctx.fillStyle = '#3a4250'; ctx.beginPath(); ctx.arc(s(DOOR.x1 - 22), sy(710), 5 * z, 0, TAU); ctx.fill();
  // the phone on its tripod (REC while it watches the bed)
  if (R.phoneSt === 1) {
    ctx.strokeStyle = '#2c333f'; ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(s(TRIPOD.x), sy(TRIPOD.y)); ctx.lineTo(s(TRIPOD.x - 14), sy(TRIPOD.y - 26));
    ctx.moveTo(s(TRIPOD.x), sy(TRIPOD.y)); ctx.lineTo(s(TRIPOD.x + 14), sy(TRIPOD.y - 26));
    ctx.moveTo(s(TRIPOD.x), sy(TRIPOD.y)); ctx.lineTo(s(TRIPOD.x), sy(TRIPOD.y - 24));
    ctx.stroke();
    ctx.fillStyle = '#0a0d13'; ctx.fillRect(s(TRIPOD.x) - 11 * z, sy(TRIPOD.y - 58), 22 * z, 34 * z);
  }
  if (R.phoneSt === 3) {   // dropped on the desk after the recording
    ctx.fillStyle = '#0a0d13';
    ctx.save(); ctx.translate(s(TRIPOD.x + 6), sy(TRIPOD.y - 6)); ctx.rotate(0.5);
    ctx.fillRect(-16 * z, -30 * z, 20 * z, 36 * z); ctx.restore();
  }
}

// ── the big corner numbers (white, pop) + the red 5 ? ──
function drawNumbers(ctx, t, S, R, toS, toY, z) {
  ctx.textAlign = 'center';
  const tracks = Array.isArray(R.count) ? R.count : [];
  for (let n = 1; n <= 4; n++) {
    if (!((tracks[n - 1] || 0) > 0.5)) continue;
    const pt = popTimeOf(((S.flags.count || [[0, 0]])[n - 1]) || [[0, 0]], 1);
    const pop = clamp((t - pt) / 0.3, 0, 1);
    const sc = 1 + 0.5 * (1 - pop) * (1 - pop);
    ctx.globalAlpha = 0.25 + 0.75 * pop;
    ctx.font = `bold ${Math.round(140 * z * sc)}px Arial`;
    ctx.shadowColor = 'rgba(225,232,244,0.7)'; ctx.shadowBlur = 18 * z;
    ctx.fillStyle = '#e8ecf4';
    ctx.fillText(String(n), toS(NUM_POS[n - 1][0]), toY(NUM_POS[n - 1][1]));
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  // the 5 ? — night 3 only, when the wall splits at the marker text
  if (R.crease > 0.5 && R.inside <= 0.5 && R.blackout <= 0.5 && t >= 138.2 && t < 200) {
    const pop = clamp((t - 139.9) / 0.3, 0, 1);
    const pulse = 1 + 0.04 * Math.sin(t * 6);
    ctx.globalAlpha = 0.3 + 0.7 * pop;
    ctx.font = `bold ${Math.round(180 * z * pulse * (1 + 0.3 * (1 - pop)))}px Arial`;
    ctx.shadowColor = 'rgba(255,34,34,0.85)'; ctx.shadowBlur = 26 * z;
    ctx.fillStyle = '#ff2222';
    ctx.fillText('5 ?', toS(FIVE.x), toY(FIVE.y));
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
}

// ── the copies: NIGHT 1 · 2 · 3, motionless, eyes closed, breathing in sync ──
function drawCopies(ctx, t, S, R, toS, toY, z) {
  if (R.copies <= 0.5 || R.crease <= 0.5) return;
  const lit = R.flashOn > 0.5;
  const pal = lit ? PALC.hero : PALC.dim;
  for (let i = 0; i < COPIES.length; i++) {
    const br = Math.sin(t * 0.9 + i * 2.1) * 1.2;      // slow, in sync
    ctx.save();
    ctx.translate(toS(COPIES[i]), toY(GY + br));
    ctx.scale(z, z);
    const st = { x: 0, y: 0, h: 290, speed: 0, vx: 0, tremble: 0, sweat: 0, seed: 40 + i };
    const dbg = drawStick(ctx, st, P.stand, pal, t);
    // eyes closed — two soft lid strokes
    const hp = dbg.head, s2 = dbg.s;
    ctx.strokeStyle = 'rgba(10,13,19,0.9)'; ctx.lineWidth = 2.6 * s2;
    ctx.beginPath(); ctx.moveTo(hp[0] - 9 * s2, hp[1] - 1 * s2); ctx.lineTo(hp[0] - 1 * s2, hp[1] - 1 * s2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hp[0] + 2 * s2, hp[1] - 1 * s2); ctx.lineTo(hp[0] + 10 * s2, hp[1] - 1 * s2); ctx.stroke();
    ctx.restore();
    // the label on the chest
    ctx.font = `bold ${Math.round(24 * z)}px Arial`;
    ctx.textAlign = 'center';
    const lx = toS(COPIES[i]), ly = toY(GY - 300 * 0.62 + br);
    const tw = ctx.measureText(`NIGHT ${i + 1}`).width;
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = 'rgba(4,6,10,0.75)'; ctx.fillRect(lx - tw / 2 - 10 * z, ly - 20 * z, tw + 20 * z, 28 * z);
    ctx.fillStyle = lit ? '#e8ecf4' : '#b9bfc9';
    ctx.fillText(`NIGHT ${i + 1}`, lx, ly);
    ctx.globalAlpha = 1;
  }
}

// ── the new one: NIGHT 4, waking in the bed ──
function drawSwap(ctx, t, S, R, toS, toY, z) {
  if (R.swap <= 0.5 || R.blackout > 0.5) return;
  const stretch = clamp((t - 261.3) / 2.2, 0, 1);
  ctx.save();
  ctx.translate(toS(1180), toY(851));
  ctx.scale(z, z);
  const st = { x: 0, y: 0, h: 290, speed: 0, vx: 0, tremble: 0, sweat: 0, seed: 77 };
  const pose = Object.assign({}, P.sitUp, {
    Ls: P.sitUp.Ls - 50 * stretch * (0.6 + 0.4 * Math.sin(t * 2.2)),
    Rs: P.sitUp.Rs - 55 * stretch * (0.6 + 0.4 * Math.sin(t * 2.2 + 1)),
    headTilt: P.sitUp.headTilt + (t > 278.4 ? -0.18 : 0.08 * Math.sin(t * 0.7)),
  });
  const dbg = drawStick(ctx, st, pose, PALC.hero, t);
  // eyes: rubbing (261-278) → then open, and at 278.4 they find the camera
  const hp = dbg.head, s2 = dbg.s;
  if (t < 278.4) {
    ctx.strokeStyle = 'rgba(10,13,19,0.9)'; ctx.lineWidth = 2.6 * s2;
    const rub = t > 263 && t < 268 ? Math.sin(t * 9) * 2 * s2 : 0;
    ctx.beginPath(); ctx.moveTo(hp[0] - 9 * s2, hp[1] - 1 * s2 + rub); ctx.lineTo(hp[0] - 1 * s2, hp[1] - 1 * s2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hp[0] + 2 * s2, hp[1] - 1 * s2); ctx.lineTo(hp[0] + 10 * s2, hp[1] - 1 * s2 + rub); ctx.stroke();
  } else {
    ctx.fillStyle = '#f2f5fa';
    ctx.beginPath(); ctx.arc(hp[0] - 6 * s2, hp[1] - 3 * s2, 2.1 * s2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(hp[0] + 7 * s2, hp[1] - 3 * s2, 2.1 * s2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ── blanket over the sleeper (drawn after the character) ──
function drawBlanket(ctx, t, S, R, toS, toY, z) {
  const c = S._chars && S._chars.man;
  if (!c || !c.pose || !c.pose.name) return;
  const lying = c.pose.name === 'lieBed', sitting = c.pose.name === 'sitUp';
  if (!lying && !sitting) return;
  const cx0 = lying ? 1052 : 1150, cx1 = lying ? 1306 : 1310;
  const cy0 = 788, cy1 = lying ? 858 : 848;
  ctx.fillStyle = '#1b222d';
  const bx = toS(cx0), by = toY(cy0), bw = Math.abs(toS(cx1) - toS(cx0)), bh = (cy1 - cy0) * z;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2 * z;
  const steps = lying ? 4 : 2;
  for (let i = 1; i <= steps; i++) {
    const fx = cx0 + i * ((cx1 - cx0) / (steps + 1));
    ctx.beginPath(); ctx.moveTo(toS(fx), by + 6 * z); ctx.lineTo(toS(fx) - 8 * z, by + bh); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(150,165,190,0.08)';
  ctx.fillRect(bx, by, bw, 7 * z);
}

// ── the 5th corner folds shut like box flaps, swallowing whoever stands inside ──
function drawFlaps(ctx, t, S, R, toS, toY, z) {
  if (!(R.flaps > 0.01) || !(R.crease > 0.5) || R.inside > 0.5) return;
  const fl = clamp(R.flaps, 0, 1);                       // 0 open → 1 fully closed
  const top = toY(CEIL), bot = toY(GY);
  const jitter = (n, salt) => {
    const r = mulberry32(900 + salt * 131 + Math.floor(t * 3) * 17 + n);
    return (r() - 0.5) * 14 * z;
  };
  ctx.fillStyle = '#05070c';
  // left flap: from the left crease wall sweeping right toward the center
  const li = toS(CREASE.a) - 4 * z, lc = toS(CREASE.a + (CREASE.c - CREASE.a) * fl);
  ctx.beginPath();
  ctx.moveTo(li + jitter(0, 1), top + jitter(1, 1));
  ctx.lineTo(lc + jitter(2, 1), top + jitter(3, 1));
  ctx.lineTo(lc + jitter(4, 1), bot + jitter(5, 1));
  ctx.lineTo(li + jitter(6, 1), bot + jitter(7, 1));
  ctx.closePath(); ctx.fill();
  // right flap: mirrored
  const ri = toS(CREASE.b) + 4 * z, rc = toS(CREASE.b - (CREASE.b - CREASE.c) * fl);
  ctx.beginPath();
  ctx.moveTo(ri + jitter(0, 2), top + jitter(1, 2));
  ctx.lineTo(rc + jitter(2, 2), top + jitter(3, 2));
  ctx.lineTo(rc + jitter(4, 2), bot + jitter(5, 2));
  ctx.lineTo(ri + jitter(6, 2), bot + jitter(7, 2));
  ctx.closePath(); ctx.fill();
  // faint fold highlight on the leading edges
  ctx.strokeStyle = 'rgba(140,150,170,0.14)'; ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(lc, top); ctx.lineTo(lc, bot); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rc, top); ctx.lineTo(rc, bot); ctx.stroke();
}

// ── hand props: tape measure, marker, phone, flashlight ──
function drawHandProps(ctx, t, S, R) {
  const h = S._dbg.hands.man;
  if (!h || !h.dbg) return;
  const { dbg, mirror } = h;
  const mx = mirror ? -1 : 1;
  const hand = dbg.handR, s2 = dbg.s;
  const px = hand[0] * mx;
  // tape measure (night 2, the 20 cm)
  if (t >= 92 && t < 102) {
    ctx.save(); ctx.translate(px, hand[1]);
    ctx.fillStyle = '#c9a23c'; ctx.fillRect(-6 * s2, -5 * s2, 12 * s2, 10 * s2);
    ctx.fillStyle = '#8a6f22'; ctx.fillRect(-1 * s2, 5 * s2, 2 * s2, 6 * s2);
    ctx.restore();
  }
  // marker (writing the rule on the wall)
  if (t >= 111.5 && t < 118.5) {
    ctx.save(); ctx.translate(px, hand[1]); ctx.rotate(0.5);
    ctx.fillStyle = '#dfe3ea'; ctx.fillRect(-2.5 * s2, -14 * s2, 5 * s2, 18 * s2);
    ctx.fillStyle = '#8d939e'; ctx.fillRect(-2.5 * s2, 4 * s2, 5 * s2, 4 * s2);
    ctx.restore();
  }
  // phone in hand (watching the recording)
  if (R.phoneSt === 2) {
    ctx.save(); ctx.translate(px, hand[1]); ctx.rotate(-0.5);
    ctx.fillStyle = '#0a0d13'; ctx.fillRect(-9 * s2, -17 * s2, 18 * s2, 34 * s2);
    ctx.fillStyle = 'rgba(140,190,200,0.25)'; ctx.fillRect(-7 * s2, -15 * s2, 14 * s2, 30 * s2);
    ctx.restore();
  }
  // flashlight (night 4 + act 5, still gripped while trapped)
  if (t >= 194.5 && R.phoneSt !== 2) {
    ctx.save(); ctx.translate(px, hand[1]);
    const aim = R.flashOn > 0.5 ? 0.12 : 0.5;
    ctx.rotate(aim);
    ctx.fillStyle = '#3c4450'; ctx.fillRect(0, -5 * s2, 26 * s2, 10 * s2);
    ctx.fillStyle = '#565f6d'; ctx.fillRect(22 * s2, -5.6 * s2, 6 * s2, 11.2 * s2);
    if (R.flashOn > 0.5) {
      ctx.fillStyle = '#eef3fa'; ctx.beginPath(); ctx.arc(29 * s2, 0, 4 * s2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

// ── the flashlight beam (after characters: light over the dark) ──
function drawBeam(ctx, t, S, R, toS, toY, z) {
  if (R.flashOn <= 0.5 || R.blackout > 0.5 || R.inside > 0.5) return;
  const h = S._dbg.hands.man;
  if (!h || !h.dbg) return;
  const s2 = h.dbg.s;
  const tipx = toS(h.dbg.handR[0] * (h.mirror ? -1 : 1)), tipy = toY(h.dbg.handR[1]);
  const jit = (S._chars.man && S._chars.man.tremble > 0.5 ? (mulberry32(Math.floor(t * 24))() - 0.5) * 14 : 0);
  const tx = toS(CREASE.c), ty = toY(640);
  const grad = ctx.createLinearGradient(tipx, tipy, tx, ty);
  grad.addColorStop(0, 'rgba(215,228,242,0.20)');
  grad.addColorStop(1, 'rgba(215,228,242,0.05)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(tipx, tipy - 4 * s2 * z);
  ctx.lineTo(tx + 150 * z + jit, ty - 260 * z);
  ctx.lineTo(tx + 150 * z + jit, ty + 300 * z);
  ctx.closePath(); ctx.fill();
  // dust in the beam
  const g2 = mulberry32(Math.floor(t * 8) * 31 + 7);
  ctx.fillStyle = 'rgba(220,230,245,0.18)';
  for (let i = 0; i < 14; i++) {
    const p = g2();
    ctx.fillRect(tipx + (tx - tipx) * p, tipy + (ty - tipy) * p + (g2() - 0.5) * 200 * p * z, 2, 2);
  }
}

// ── sweat beads (the panic tells) ──
function drawSweat(ctx, t, S, R) {
  const c = S._chars.man;
  if (!c || c.sweat <= 0.03) return;
  const h = S._dbg.hands.man;
  if (!h || !h.dbg) return;
  const hp = h.dbg.head, s2 = h.dbg.s, mx = h.mirror ? -1 : 1;
  const n = c.sweat > 0.6 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const ph = (t * (0.5 + 0.13 * i) + i * 0.37) % 1;
    const sx = hp[0] + (10 + 3 * i) * s2 * mx;
    const sy = hp[1] - 6 * s2 + ph * 26 * s2;
    ctx.globalAlpha = clamp(1.2 - ph, 0, 1) * 0.8;
    ctx.fillStyle = '#bcd6de';
    ctx.beginPath(); ctx.arc(sx, sy, 1.7 * s2, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ── world (camera + characters) ──
function drawWorld(ctx, t, S, R) {
  const shots = S.shots;
  let cam = { cx: shots[0][1], cy: shots[0][2], z: shots[0][3] };
  for (let i = 0; i < shots.length; i++) {
    if (t >= shots[i][0]) {
      const drift = 0, zg = 1 + 0.003 * i;
      cam = { cx: shots[i][1] + drift, cy: shots[i][2], z: shots[i][3] * zg };
    }
  }
  S._dbg.cam = cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  drawRoom(ctx, t, S, R, toS, toY, cam.z);
  drawCopies(ctx, t, S, R, toS, toY, cam.z);
  drawSwap(ctx, t, S, R, toS, toY, cam.z);

  const names = S.chars.map((c) => c.name);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PALC[c.pal] || PALC.hero;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    if (c.mirror) ctx.scale(-1, 1);
    const st = c.mirror ? Object.assign({}, c, { vx: c.vx == null ? c.vx : -c.vx }) : c;
    const dbg = drawStick(ctx, st, c.pose, pal, t);
    // eyes-shut lids (the rule: close your eyes till 3:34)
    if (R.eyesShut > 0.5 && R.blackout <= 0.5) {
      const hp = dbg.head, s2 = dbg.s;
      ctx.strokeStyle = 'rgba(10,13,19,0.9)'; ctx.lineWidth = 2.6 * s2;
      ctx.beginPath(); ctx.moveTo(hp[0] - 9 * s2, hp[1] - 1 * s2); ctx.lineTo(hp[0] - 1 * s2, hp[1] - 1 * s2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hp[0] + 2 * s2, hp[1] - 1 * s2); ctx.lineTo(hp[0] + 10 * s2, hp[1] - 1 * s2); ctx.stroke();
    }
    // NIGHT 4 fades onto HIS chest (act 5: he is stored)
    if (R.label4 > 0.5) {
      ctx.font = `bold ${Math.round(22)}px Arial`;
      ctx.textAlign = 'center';
      const ly = (dbg.neck[1] + dbg.hip[1]) / 2;
      const tw = ctx.measureText('NIGHT 4').width;
      const a = segAlpha(S.flags.label4, t, 1.2);
      ctx.globalAlpha = c.alpha * 0.85 * a;
      ctx.fillStyle = 'rgba(4,6,10,0.75)'; ctx.fillRect(-tw / 2 - 9, ly - 18, tw + 18, 26);
      ctx.fillStyle = '#e8ecf4'; ctx.fillText('NIGHT 4', 0, ly);
      ctx.globalAlpha = c.alpha;
    }
    ctx.restore();
    S._dbg.hands[name] = { dbg, mirror: c.mirror };
  }

  drawBlanket(ctx, t, S, R, toS, toY, cam.z);
  drawHandProps(ctx, t, S, R);
  drawBeam(ctx, t, S, R, toS, toY, cam.z);
  drawSweat(ctx, t, S, R);
  drawNumbers(ctx, t, S, R, toS, toY, cam.z);
  drawFlaps(ctx, t, S, R, toS, toY, cam.z);
}

// ── POV from INSIDE the closing corner, looking out through the gap ──
function drawPOV(ctx, t, S, R) {
  ctx.fillStyle = '#020306'; ctx.fillRect(0, 0, W, H);
  const flap = clamp(R.flaps, 0, 1);
  const gapW = 60 + (1 - flap) * 1150;
  const g2 = mulberry32(4400 + Math.floor(t * 6));
  ctx.save();
  ctx.beginPath();
  ctx.rect(960 - gapW / 2, -10, gapW, H + 20);
  ctx.clip();
  // the room seen from inside: big, slightly high, the bed far across
  const cam = { cx: 1240, cy: 600, z: 1.5 };
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  ctx.fillStyle = '#12161f'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0d1016'; ctx.fillRect(0, toY(GY), W, H);
  // the wall the numbers land on
  for (const sx of SEAMS) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(toS(sx) - 2, toY(CEIL), 4, (GY - CEIL) * cam.z);
  }
  // bed + the new one counting
  ctx.fillStyle = '#171c26'; ctx.fillRect(toS(BED.x0), toY(700), 10 * cam.z, (GY - 700) * cam.z);
  ctx.fillStyle = '#232a35'; ctx.fillRect(toS(BED.x0 + 6), toY(BED.top), (BED.x1 - BED.x0 - 12) * cam.z, 26 * cam.z);
  ctx.fillStyle = '#2a3140'; ctx.fillRect(toS(PILLOW.x0), toY(795), (PILLOW.x1 - PILLOW.x0) * cam.z, 22 * cam.z);
  drawSwap(ctx, t, S, R, toS, toY, cam.z);
  ctx.restore();
  // the flaps themselves — rough dark slabs closing from both edges
  const edgeJ = () => (g2() - 0.5) * 16;
  ctx.fillStyle = '#05070c';
  ctx.beginPath();
  ctx.moveTo(-20, -20); ctx.lineTo(960 - gapW / 2 + edgeJ(), -20);
  for (let yy = 0; yy <= H; yy += H / 8) ctx.lineTo(960 - gapW / 2 + edgeJ(), yy);
  ctx.lineTo(-20, H + 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#05070c';
  ctx.beginPath();
  ctx.moveTo(W + 20, -20); ctx.lineTo(960 + gapW / 2 + edgeJ(), -20);
  for (let yy = 0; yy <= H; yy += H / 8) ctx.lineTo(960 + gapW / 2 + edgeJ(), yy);
  ctx.lineTo(W + 20, H + 20); ctx.closePath(); ctx.fill();
  // faint wet sheen along the flap edges
  ctx.fillStyle = 'rgba(140,160,190,0.05)';
  ctx.fillRect(960 - gapW / 2 - 3, 0, 3, H);
  ctx.fillRect(960 + gapW / 2, 0, 3, H);
}

// ── emissives: drawn AFTER the grade so they burn through the dark ──
function drawEmissives(ctx, t, S, R) {
  if (R.blackout > 0.5) return;
  // POV: the new one counts 1..4 — one number at a time, centered in the gap,
  // drawn AFTER the grade so it burns through the dark
  if (R.inside > 0.5) {
    const tracks = Array.isArray(R.count) ? R.count : [];
    ctx.textAlign = 'center';
    for (let n = 1; n <= 4; n++) {
      if (!((tracks[n - 1 + 12] || 0) > 0.5)) continue;   // the act-5 POV count tracks
      const pt = popTimeOf(((S.flags.count || [[0, 0]])[n - 1 + 12]) || [[0, 0]], 1);
      const pop = clamp((t - pt) / 0.3, 0, 1);
      const sc = 1 + 0.5 * (1 - pop) * (1 - pop);
      ctx.globalAlpha = 0.25 + 0.75 * pop;
      ctx.font = `bold ${Math.round(150 * sc)}px Arial`;
      ctx.shadowColor = 'rgba(225,232,244,0.7)'; ctx.shadowBlur = 20;
      ctx.fillStyle = '#e8ecf4';
      ctx.fillText(String(n), 960, 430);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    return;
  }
  const cam = S._dbg.cam || { cx: 960, cy: 540, z: 1 };
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const z = cam.z;
  // the clock digits — red, they are the danger
  const alarm = (Array.isArray(R.alarm) ? R.alarm : [R.alarm]).some((v) => v > 0.5);
  const phase = Array.isArray(R.clockPhase) ? R.clockPhase[0] : R.clockPhase;
  const fl = alarm ? (Math.sin(t * 22) > 0 ? 1 : 0.35) : 1;
  const jx = alarm ? (mulberry32(Math.floor(t * 30))() - 0.5) * 2 * z : 0;
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(26 * z)}px Arial`;
  ctx.shadowColor = 'rgba(255,34,34,0.9)'; ctx.shadowBlur = 14 * z;
  ctx.fillStyle = `rgba(255,34,34,${0.55 + 0.45 * fl})`;
  ctx.fillText(clockLabel(Math.round(phase)), toS(CLOCK.x) + jx, toY(CLOCK.y - 12));
  ctx.shadowBlur = 0;
  // the REC dot on the tripod phone
  if (R.phoneSt === 1 && Math.sin(t * 4.4) > 0) {
    ctx.fillStyle = '#ff2222';
    ctx.shadowColor = 'rgba(255,34,34,0.8)'; ctx.shadowBlur = 8 * z;
    ctx.beginPath(); ctx.arc(toS(TRIPOD.x + 4), toY(TRIPOD.y - 50), 2.6 * z, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // window: a thin morning spill on the floor
  if (R.morning > 0.5) {
    const g = ctx.createLinearGradient(0, toY(GY), 0, toY(GY) + 200 * z);
    g.addColorStop(0, 'rgba(120,130,145,0.10)'); g.addColorStop(1, 'rgba(120,130,145,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(WINDOW.x0 - 60), toY(GY), (WINDOW.x1 - WINDOW.x0 + 120) * z, 200 * z);
  }
}

// ── the blackout: eyes shut — only the red clock ticks in the corner ──
function drawBlackout(ctx, t, S, R) {
  if (R.blackout <= 0.5) return;
  ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, W, H);
  const sec = Math.round(R.clockSec);
  const label = sec >= 20 ? '3:34:00' : `3:33:${String(40 + sec).padStart(2, '0')}`;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Arial';
  ctx.shadowColor = 'rgba(255,34,34,0.9)'; ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(255,34,34,0.85)';
  ctx.fillText(label, 1660, 120);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px Arial';
  ctx.fillStyle = 'rgba(255,60,60,0.5)';
  tracked(ctx, 'EYES CLOSED', 1660, 156, 5);
}

// ── insert 1: the wall card — the rule, typewriter ──
function insertRule(ctx, t, ia) {
  const w = 1240, h = 460, x = 960 - w / 2, y = 540 - h / 2;
  ctx.globalAlpha = ia;
  ctx.fillStyle = 'rgba(3,5,9,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#141922'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#2a3242'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = 'rgba(200,212,232,0.05)'; ctx.fillRect(x, y, w, 10);
  const lines = [
    ['IF YOU WAKE AT 3:33, DO NOT MOVE.', '#e8ecf4'],
    ['COUNT THE CORNERS. THERE ARE 4.', '#e8ecf4'],
    ['IF 5, CLOSE EYES TILL 3:34.', '#ff2222'],
  ];
  const t0 = 6.2, cps = 34;
  let shown = Math.floor((t - t0) * cps);
  ctx.textAlign = 'center';
  let ly = y + 130;
  for (const [txt, col] of lines) {
    ctx.font = 'bold 44px Arial';
    const n = clamp(shown, 0, txt.length);
    ctx.fillStyle = col;
    if (col === '#ff2222') { ctx.shadowColor = 'rgba(255,34,34,0.7)'; ctx.shadowBlur = 14; }
    tracked(ctx, txt.slice(0, n), 960, ly, 3);
    ctx.shadowBlur = 0;
    if (n > 0 && n < txt.length && Math.sin(t * 14) > 0) {
      const wPrev = trackedWidth(ctx, txt.slice(0, n), 3);
      ctx.fillStyle = col; ctx.fillRect(960 + wPrev / 2 + 6, ly - 34, 20, 40);
    }
    shown -= txt.length + 3;
    ly += 118;
  }
  ctx.globalAlpha = 1;
}

// ── insert 2: the phone recording (the clue) ──
function insertPhone(ctx, t, ia) {
  const pw = 640, ph = 1020, px = 960 - pw / 2, py = 540 - ph / 2;
  ctx.globalAlpha = ia;
  ctx.fillStyle = '#04060a'; ctx.fillRect(0, 0, W, H);
  // phone body + screen
  ctx.fillStyle = '#11141b'; ctx.fillRect(px - 14, py - 14, pw + 28, ph + 28);
  ctx.fillStyle = '#070a0f'; ctx.fillRect(px, py, pw, ph);
  // header
  const pb = clamp((t - 173.3) / 12.2, 0, 1);          // playback position 0..1
  const secs = 20 + Math.round(pb * 38);               // 03:33:20 → 03:33:58
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px Arial'; ctx.fillStyle = '#9aa2b2';
  ctx.fillText('VID_0333.MP4', px + 26, py + 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ff2222' : '#7a1a1a';
  ctx.beginPath(); ctx.arc(px + pw - 60, py + 38, 7, 0, TAU); ctx.fill();
  ctx.font = 'bold 26px Arial'; ctx.fillStyle = '#c6ccd8';
  ctx.fillText('PLAY', px + pw - 26, py + 46);
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Arial';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText(`03:33:${String(secs).padStart(2, '0')} AM`, px + pw / 2, py + 110);
  // the recording: the bedroom from the tripod — him asleep, IT standing
  const sx = px + 30, sy2 = py + 150, sw = pw - 60, sh = 700;
  ctx.save();
  ctx.beginPath(); ctx.rect(sx, sy2, sw, sh); ctx.clip();
  ctx.fillStyle = '#0b0e14'; ctx.fillRect(sx, sy2, sw, sh);
  ctx.fillStyle = '#10141c'; ctx.fillRect(sx, sy2 + sh * 0.28, sw, sh * 0.5);   // wall band
  ctx.fillStyle = '#0a0d13'; ctx.fillRect(sx, sy2 + sh * 0.78, sw, sh * 0.22);  // floor
  // the crease, far right — open, dark, breathing
  const cxs = sx + sw * 0.78;
  const br = Math.sin(t * 1.1) * 4;
  ctx.fillStyle = '#020306'; ctx.fillRect(cxs - 30 + br, sy2, 74 - 2 * br, sh * 0.78);
  // the bed + the sleeper
  const bxs = sx + sw * 0.12;
  ctx.fillStyle = '#1b222d'; ctx.fillRect(bxs, sy2 + sh * 0.62, sw * 0.52, sh * 0.13);
  ctx.fillStyle = '#2a3140'; ctx.fillRect(bxs + 6, sy2 + sh * 0.585, sw * 0.14, sh * 0.05);
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath(); ctx.arc(bxs + 30, sy2 + sh * 0.60, 13, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(10,13,19,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bxs + 24, sy2 + sh * 0.60); ctx.lineTo(bxs + 29, sy2 + sh * 0.60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bxs + 33, sy2 + sh * 0.60); ctx.lineTo(bxs + 38, sy2 + sh * 0.60); ctx.stroke();
  // IT — standing in the crease, staring at the bed
  const ix = cxs + 8, igy = sy2 + sh * 0.78;
  ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ix, igy); ctx.lineTo(ix, igy - 92); ctx.stroke();      // body
  ctx.beginPath(); ctx.arc(ix, igy - 108, 17, 0, TAU); ctx.stroke();                 // head
  ctx.beginPath(); ctx.moveTo(ix, igy - 88); ctx.lineTo(ix - 22, igy - 52); ctx.moveTo(ix, igy - 88); ctx.lineTo(ix + 22, igy - 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ix, igy - 30); ctx.lineTo(ix - 15, igy); ctx.moveTo(ix, igy - 30); ctx.lineTo(ix + 15, igy); ctx.stroke();
  // the eyes — two bright points, fixed on the bed (they never blink)
  ctx.fillStyle = '#f2f5fa';
  ctx.beginPath(); ctx.arc(ix - 6, igy - 110, 2.6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + 7, igy - 110, 2.6, 0, TAU); ctx.fill();
  // handheld micro-shake + grain
  const g2 = mulberry32(Math.floor(t * 24) * 7 + 3);
  ctx.fillStyle = 'rgba(190,205,225,0.05)';
  for (let i = 0; i < 60; i++) ctx.fillRect(sx + g2() * sw, sy2 + g2() * sh, 2, 2);
  ctx.restore();
  ctx.strokeStyle = '#232a35'; ctx.strokeRect(sx, sy2, sw, sh);
  // timeline
  ctx.fillStyle = '#1c222c'; ctx.fillRect(px + 26, py + ph - 74, pw - 52, 8);
  ctx.fillStyle = '#c6ccd8'; ctx.fillRect(px + 26, py + ph - 74, (pw - 52) * pb, 8);
  ctx.beginPath(); ctx.arc(px + 26 + (pw - 52) * pb, py + ph - 70, 9, 0, TAU); ctx.fill();
  ctx.font = '18px Arial'; ctx.fillStyle = '#5d6470';
  ctx.textAlign = 'left';
  ctx.fillText('03:33:20', px + 26, py + ph - 26);
  ctx.textAlign = 'right';
  ctx.fillText('00:38', px + pw - 44, py + ph - 26);
  ctx.globalAlpha = 1;
}

// ── the ERROR card — 1 second, then the loop ──
function drawErrorCard(ctx, t, S) {
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);
  const g = mulberry32(Math.floor(t * 60) * 13 + 5);
  for (let i = 0; i < 5; i++) {
    const sy = g() * H, sh = 6 + g() * 30, off = (g() - 0.5) * 60;
    try {
      const img = ctx.getImageData(0, sy, W, Math.min(sh, H - sy));
      ctx.putImageData(img, off, sy);
    } catch (e) {}
  }
  ctx.textAlign = 'center';
  const jx = (g() - 0.5) * 10;
  ctx.font = 'bold 170px Arial';
  ctx.shadowColor = 'rgba(255,34,34,0.9)'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#ff2222';
  tracked(ctx, 'ERROR', 960 + jx, 560, 14);
  ctx.shadowBlur = 0;
  ctx.font = '30px Arial';
  ctx.fillStyle = '#7d8492';
  tracked(ctx, S.errorText || 'ERROR.', 960, 660, 6);
  ctx.fillStyle = '#ff2222';
  ctx.fillRect(860, 706, 200, 4);
}

// ── the composer ──
function renderFrame(ctx, time, S) {
  const origT = time;
  const t = origT >= (S.loopT || 1e9) ? 0 : origT;
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = {};
  // multi-track flags (count / clockPhase / alarm) evaluate per track
  const MULTI = ['count', 'clockPhase', 'alarm'];
  for (const key of Object.keys(S.flags || {})) {
    R[key] = MULTI.includes(key)
      ? S.flags[key].map((tr) => kfVal(tr, t, 0))
      : kfVal(S.flags[key], t, 0);
  }
  if (S.flags.flaps) R.flaps = kfValLin(S.flags.flaps, t, 0);   // the fold is gradual

  const chars = {};
  for (const c of S.chars) {
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    const x = kfValSmooth(c.xk, t, c.x0 || 0);
    const y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const px = kfValSmooth(c.xk, t - 0.05, x), py = kfValSmooth(c.yk, t - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = require('./rig.js').gaitPhase(c, S.duration, S.fps || 30);
    const pose = poseAt(c.pk, t);
    chars[c.name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: require('./rig.js').gaitPhAt(c._gp, t),
      pose,
      mirror: kfVal(c.mk, t, c.mirror ? 1 : 0) > 0.5 || !!pose._m,
      acc: c.acc, pal: c.pal || 'hero',
      noStep: !!c.noStep,
      tremble: kfVal(c.tremble, t, 0),
      sweat: kfVal(c.sweat, t, 0),
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#020305';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.a * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  if (R.inside > 0.5) drawPOV(ctx, t, S, R);
  else drawWorld(ctx, t, S, R);
  ctx.restore();

  // the grade — dark blue-grey night (the formula); a breath of grey morning
  const morning = clamp(R.morning, 0, 1);
  if (morning > 0.02) {
    ctx.fillStyle = `rgba(${Math.round(4 + 66 * morning)},${Math.round(7 + 67 * morning)},${Math.round(12 + 66 * morning)},${(0.4 - 0.26 * morning).toFixed(3)})`;
  } else {
    ctx.fillStyle = 'rgba(4,7,12,0.4)';
  }
  ctx.fillRect(0, 0, W, H);
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(205,218,236,0.035)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,4,9,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawEmissives(ctx, t, S, R);
  drawBlackout(ctx, t, S, R);

  const ins = Math.round(R.insert);
  const ia = segAlpha((S.flags && S.flags.insert) || S.insert || [[0, 0]], t);
  if (ia > 0.01) {
    if (ins === 1) insertRule(ctx, t, ia);
    else if (ins === 2) insertPhone(ctx, t, ia);
  }

  for (const f of S.fx || []) {
    if (f.type === 'glitch' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d, amt = Math.sin(Math.PI * p);
      const g2 = mulberry32(Math.floor(t * 60) * 17 + 3);
      const n = Math.round(4 + 8 * amt);
      for (let i = 0; i < n; i++) {
        const sy = g2() * H, sh2 = 8 + g2() * 42, off = (g2() - 0.5) * 90 * amt;
        try {
          const img = ctx.getImageData(0, sy, W, Math.min(sh2, H - sy));
          ctx.putImageData(img, off, sy);
        } catch (e) {}
      }
      ctx.fillStyle = `rgba(160,180,220,${0.05 * amt})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // the ERROR card — 1 second, then the loop
  if (origT >= (S.errorT || 1e9) && origT < (S.loopT || 1e9)) drawErrorCard(ctx, origT, S);
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
