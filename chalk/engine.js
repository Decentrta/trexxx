// ═══════════════════════════════════════════════════════════════════════
// CHALK RULES — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
//   One world: the night school. A dark blue-grey corridor (0..1500) with
//   lockers, the janitor closet alcove (330..510) and the moving red stain;
//   a wall face (1500..1700) holding door 12; the classroom (1700..3000)
//   with desks, the chalkboard and the wall of chalk janitors. Red is used
//   ONLY for danger: the stain, the word STAYING, the ERROR card.
//   Ending signature: the room becomes a chalk drawing, a giant hand lifts
//   the eraser, a 1-second ERROR card, then the frame loops to t=0.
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
const CORR_X1 = 1500;                   // corridor ends at the room-12 wall
const DOOR12 = { x0: 1520, x1: 1660, top: 552 };
const ROOM_X1 = 3000;                   // classroom back wall
const CLOSET = { x0: 330, x1: 510, top: 560 };
const CLOCK = { x: 420, y: 512 };
const FOUNTAIN = { x: 1380 };
const WETSIGN = { x: 1180 };
const BOARD = { x0: 2060, x1: 2560, y0: 470, y1: 690 };
const FIGX = 2610;                      // the chalk janitors, on the wall
const TDESC = { x0: 2600, x1: 2740, top: 756 }; // teacher desk
const OUTLINE = { x: 2790 };            // the chalk outline on the floor
const DESKS = [[1930, 780], [2110, 780], [2290, 780], [2470, 780], [2040, 852], [2400, 852]];
const TUBES_C = [300, 1100];            // corridor tubes
const TUBES_R = [2000, 2700];           // classroom tubes
const SWITCH12 = { x: 1685, y: 648 };
const BUCKET = { x: 470, y: 866 };

// the stain creeps toward the closet all night (world x of its centre)
const STAIN_XK = [[0, 1250], [95, 1250], [100, 1120], [150, 1120], [162, 940], [200, 640], [233, 560], [360, 560]];
function stainX(t) { return kfValSmooth(STAIN_XK, t, 1250); }

// chalk palettes — the formula: dark blue-grey rooms, a white stickman
const PALC = {
  chalk:  { line: '#e8ecf4', dark: '#a9b2c2', face: '#0b0f16', blush: null },
  ghost:  { line: 'rgba(232,236,244,0.55)', dark: 'rgba(169,178,194,0.4)', face: 'rgba(11,15,22,0.5)', blush: null },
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

// ── chalk lettering helper: rough double-stroke text ──
function chalkText(ctx, txt, x, y, fs, col, tr = 3, reveal = 1) {
  const full = [...txt];
  const n = Math.max(0, Math.min(full.length, Math.floor(full.length * reveal)));
  const s = full.slice(0, n).join('');
  ctx.font = `bold ${fs}px Arial`;
  ctx.fillStyle = col;
  tracked(ctx, s, x, y, tr);
  if (reveal >= 1) { // faint second pass = chalk texture
    ctx.globalAlpha *= 0.35;
    tracked(ctx, s, x + 1.5, y - 1.5, tr);
    ctx.globalAlpha /= 0.35;
  }
  return s;
}

// ── props ──
function drawBucket(ctx, x, y, z) {
  ctx.fillStyle = '#20262f';
  ctx.fillRect(x - 34 * z, y - 44 * z, 68 * z, 44 * z);
  ctx.strokeStyle = '#2e3642'; ctx.lineWidth = 2.4 * z;
  ctx.strokeRect(x - 34 * z, y - 44 * z, 68 * z, 44 * z);
  ctx.fillStyle = 'rgba(140,170,200,0.35)';
  ctx.fillRect(x - 28 * z, y - 36 * z, 56 * z, 10 * z); // water
  ctx.beginPath(); ctx.arc(x + 34 * z, y - 52 * z, 7 * z, Math.PI, TAU); ctx.stroke(); // handle
}
function drawWetSign(ctx, x, z, down) {
  ctx.save();
  ctx.translate(x, GY);
  if (down) ctx.rotate(1.35);
  ctx.strokeStyle = '#5a6472'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(-14 * z, 0); ctx.lineTo(0, -86 * z); ctx.lineTo(14 * z, 0); ctx.stroke();
  ctx.fillStyle = '#232a35';
  ctx.fillRect(-26 * z, -74 * z, 52 * z, 34 * z);
  ctx.fillStyle = '#c9ced6';
  ctx.font = `bold ${11 * z}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText('WET', 0, -60 * z); ctx.fillText('FLOOR', 0, -48 * z);
  ctx.restore();
}
function drawMop(ctx, x, y, ang, z, wet) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.strokeStyle = '#98a2b2'; ctx.lineWidth = 4.5 * z;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -300); ctx.stroke();
  ctx.strokeStyle = '#6b7482'; ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(0, -300); ctx.lineTo(0, -316); ctx.stroke();
  // the grey stringy head — damp end picks up no colour (never mopped the stain)
  ctx.strokeStyle = 'rgba(200,208,220,0.85)';
  ctx.lineWidth = 2.2 * z;
  const g = mulberry32(31);
  for (let i = 0; i < 12; i++) {
    const a = -0.5 + g();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(a * 26, 26, a * 44, 44 + g() * 18);
    ctx.stroke();
  }
  ctx.restore();
}
function drawBoardFrame(ctx, toS, toY, z) {
  ctx.fillStyle = '#171d29';
  ctx.fillRect(toS(BOARD.x0 - 14), toY(BOARD.y0 - 14), (BOARD.x1 - BOARD.x0 + 28) * z, (BOARD.y1 - BOARD.y0 + 28) * z);
  ctx.fillStyle = '#141c18';
  ctx.fillRect(toS(BOARD.x0), toY(BOARD.y0), (BOARD.x1 - BOARD.x0) * z, (BOARD.y1 - BOARD.y0) * z);
  ctx.strokeStyle = '#0c110e'; ctx.lineWidth = 2;
  ctx.strokeRect(toS(BOARD.x0), toY(BOARD.y0), (BOARD.x1 - BOARD.x0) * z, (BOARD.y1 - BOARD.y0) * z);
  // the tray + the eraser + a stub of chalk
  ctx.fillStyle = '#2a313c';
  ctx.fillRect(toS(BOARD.x0), toY(BOARD.y1 + 4), (BOARD.x1 - BOARD.x0) * z, 8 * z);
}
// old smudged writing that never fully wipes off
function drawBoardGhosts(ctx, toS, toY, z) {
  ctx.globalAlpha = 0.14;
  chalkText(ctx, 'GOOD NIGHT', toS(2170), toY(BOARD.y0 + 52), 26 * z, '#cfd4c9', 2);
  ctx.globalAlpha = 0.1;
  chalkText(ctx, 'HELLO AGAIN', toS(2280), toY(BOARD.y0 + 96), 22 * z, '#cfd4c9', 2);
  ctx.globalAlpha = 1;
}

// ── the corridor ──
function drawCorridor(ctx, t, S, R, toS, toY, z) {
  const xA = Math.max(0, Math.floor(((960 - 960) / z) * 0 + -400)), xB = CORR_X1;
  // wall + floor
  ctx.fillStyle = '#121826';
  ctx.fillRect(toS(-400), toY(CEIL), (CORR_X1 + 400) * z, (GY - CEIL) * z + 3000);
  ctx.fillStyle = '#0d1119';
  ctx.fillRect(toS(-400), toY(GY), (CORR_X1 + 400) * z, (H) * z);
  // floor tile seams
  ctx.strokeStyle = 'rgba(38,48,68,0.5)'; ctx.lineWidth = 1.5;
  for (let fx = -400; fx < CORR_X1; fx += 120) {
    ctx.beginPath(); ctx.moveTo(toS(fx), toY(GY)); ctx.lineTo(toS(fx) - 40 * z, toY(GY) + 300 * z); ctx.stroke();
  }
  for (let fy = 0; fy < 3; fy++) {
    ctx.beginPath(); ctx.moveTo(toS(-400), toY(GY + 40 + fy * 90)); ctx.lineTo(toS(CORR_X1), toY(GY + 40 + fy * 90)); ctx.stroke();
  }
  // ceiling + crown line
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(toS(-400), -2000, (CORR_X1 + 400) * z, (CEIL + 2000 - 464) * z + 2000);
  ctx.strokeStyle = 'rgba(40,52,74,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(toS(-400), toY(CEIL + 6)); ctx.lineTo(toS(CORR_X1), toY(CEIL + 6)); ctx.stroke();
  // lockers
  ctx.fillStyle = '#161d2c';
  ctx.fillRect(toS(80), toY(782), (1300 - 80) * z, 98 * z);
  ctx.strokeStyle = 'rgba(56,68,92,0.6)'; ctx.lineWidth = 1.5;
  for (let lx = 80; lx <= 1300; lx += 61) {
    ctx.beginPath(); ctx.moveTo(toS(lx), toY(782)); ctx.lineTo(toS(lx), toY(684)); ctx.stroke();
  }
  // fountain
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(toS(FOUNTAIN.x - 26), toY(GY - 110), 52 * z, 110 * z);
  ctx.fillStyle = '#232c3d';
  ctx.fillRect(toS(FOUNTAIN.x - 20), toY(GY - 116), 40 * z, 12 * z);
  // tube housings (glow handled in emissives)
  for (const tx of TUBES_C) {
    ctx.fillStyle = '#1c2331';
    ctx.fillRect(toS(tx - 90), toY(470), 180 * z, 10 * z);
  }
  // the janitor closet alcove
  ctx.fillStyle = '#0a0e16';
  ctx.fillRect(toS(CLOSET.x0), toY(CLOSET.top), (CLOSET.x1 - CLOSET.x0) * z, (GY - CLOSET.top) * z);
  ctx.strokeStyle = '#1c2434'; ctx.lineWidth = 3;
  ctx.strokeRect(toS(CLOSET.x0), toY(CLOSET.top), (CLOSET.x1 - CLOSET.x0) * z, (GY - CLOSET.top) * z);
  // sink + shelf
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(toS(CLOSET.x0 + 14), toY(788), 60 * z, 14 * z);
  ctx.fillRect(toS(CLOSET.x0 + 14), toY(700), 90 * z, 8 * z);
  // the rules board — the three rules, always in chalk
  ctx.fillStyle = '#121c18';
  ctx.fillRect(toS(CLOSET.x0 + 30), toY(CLOSET.top + 16), (CLOSET.x1 - CLOSET.x0 - 60) * z, 150 * z);
  ctx.strokeStyle = '#23301f'; ctx.lineWidth = 2;
  ctx.strokeRect(toS(CLOSET.x0 + 30), toY(CLOSET.top + 16), (CLOSET.x1 - CLOSET.x0 - 60) * z, 150 * z);
  const rbx = toS((CLOSET.x0 + CLOSET.x1) / 2);
  ctx.save(); ctx.textAlign = 'center';
  chalkText(ctx, 'RULE 1', rbx, toY(CLOSET.top + 48), 15 * z, '#aab2c2', 1);
  chalkText(ctx, 'NEVER MOP THE RED STAIN.', rbx, toY(CLOSET.top + 74), 13.5 * z, '#d0d6e0', 1);
  chalkText(ctx, 'RULE 2', rbx, toY(CLOSET.top + 102), 15 * z, '#aab2c2', 1);
  chalkText(ctx, 'LEAVE THE CLASSROOM LIGHT ON.', rbx, toY(CLOSET.top + 126), 12 * z, '#d0d6e0', 0.5);
  chalkText(ctx, 'RULE 3  IF THE CHALK WRITES BY ITSELF, STOP AND READ.', rbx, toY(CLOSET.top + 152), 10 * z, '#d0d6e0', 0);
  ctx.restore();
  // the clock
  ctx.strokeStyle = '#2a3242'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(toS(CLOCK.x), toY(CLOCK.y), 24 * z, 0, TAU); ctx.stroke();
  const h444 = R.clock444 > 0.5;
  const hAng = h444 ? (4 + 44 / 60) / 12 * TAU - Math.PI / 2 : (3 + 4 / 60) / 12 * TAU - Math.PI / 2;
  const mAng = h444 ? 44 / 60 * TAU - Math.PI / 2 : 4 / 60 * TAU - Math.PI / 2;
  ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(toS(CLOCK.x), toY(CLOCK.y)); ctx.lineTo(toS(CLOCK.x) + Math.cos(hAng) * 12 * z, toY(CLOCK.y) + Math.sin(hAng) * 12 * z); ctx.stroke();
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(CLOCK.x), toY(CLOCK.y)); ctx.lineTo(toS(CLOCK.x) + Math.cos(mAng) * 18 * z, toY(CLOCK.y) + Math.sin(mAng) * 18 * z); ctx.stroke();
  // the wet floor sign
  drawWetSign(ctx, WETSIGN.x, z, R.wetSign < 0.5);
  // chalk dust trail from room 12 (planted clue)
  if (R.dust > 0.5) {
    const g = mulberry32(913);
    ctx.fillStyle = 'rgba(220,226,238,0.35)';
    for (let i = 0; i < 90; i++) {
      const dx = 1150 + g() * 330;
      const dy = GY + 10 + g() * 26;
      if (g() < 0.72) ctx.fillRect(toS(dx), toY(dy), 2.4 * z, 2 * z);
    }
  }
  // the wall face between corridor and classroom, with door 12
  ctx.fillStyle = '#10141f';
  ctx.fillRect(toS(CORR_X1), toY(CEIL - 200), (ROOM_X1 - CORR_X1) * z, (GY - CEIL + 200) * z + 3000);
  // door 12 (open a crack after 130)
  const crack = R.doorCrack > 0.5;
  ctx.fillStyle = '#1a2130';
  if (!crack) ctx.fillRect(toS(DOOR12.x0), toY(DOOR12.top), (DOOR12.x1 - DOOR12.x0) * z, (GY - DOOR12.top) * z);
  else {
    ctx.fillRect(toS(DOOR12.x0), toY(DOOR12.top), (DOOR12.x1 - DOOR12.x0) * 0.18 * z, (GY - DOOR12.top) * z);
    ctx.fillStyle = '#070a12';
    ctx.fillRect(toS(DOOR12.x0) + (DOOR12.x1 - DOOR12.x0) * 0.18 * z, toY(DOOR12.top), (DOOR12.x1 - DOOR12.x0) * 0.82 * z, (GY - DOOR12.top) * z);
  }
  ctx.strokeStyle = '#262f42'; ctx.lineWidth = 2.5;
  ctx.strokeRect(toS(DOOR12.x0), toY(DOOR12.top), (DOOR12.x1 - DOOR12.x0) * z, (GY - DOOR12.top) * z);
  ctx.fillStyle = '#8d968f';
  ctx.beginPath(); ctx.arc(toS(DOOR12.x1 - 14), toY(720), 3.5 * z, 0, TAU); ctx.fill();
  // '12' placard
  ctx.fillStyle = '#c9ced6';
  ctx.font = `bold ${16 * z}px Arial`; ctx.textAlign = 'center';
  ctx.fillText('12', toS((DOOR12.x0 + DOOR12.x1) / 2), toY(DOOR12.top - 10));
  // the light switch (left of the door, classroom side)
  ctx.fillStyle = '#2a3242';
  ctx.fillRect(toS(SWITCH12.x - 7), toY(SWITCH12.y + 12), 14 * z, 24 * z);
  ctx.fillStyle = '#454f60';
  ctx.fillRect(toS(SWITCH12.x - 4), toY(SWITCH12.y + 6), 8 * z, 10 * z);
}

// ── the classroom ──
function drawClassroom(ctx, t, S, R, toS, toY, z) {
  // walls + floor
  ctx.fillStyle = '#141a29';
  ctx.fillRect(toS(ROOM_X1), toY(CEIL - 200), 900 * z, (GY - CEIL + 200) * z + 3000);
  ctx.fillStyle = '#0e1220';
  ctx.fillRect(toS(CORR_X1), toY(GY), (ROOM_X1 - CORR_X1) * z, H * z);
  ctx.strokeStyle = 'rgba(40,52,76,0.5)'; ctx.lineWidth = 1.5;
  for (let fx = CORR_X1; fx < ROOM_X1 + 900; fx += 110) {
    ctx.beginPath(); ctx.moveTo(toS(fx), toY(GY)); ctx.lineTo(toS(fx) - 30 * z, toY(GY) + 300 * z); ctx.stroke();
  }
  // ceiling + tubes
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(toS(CORR_X1), -2000, (ROOM_X1 - CORR_X1 + 900) * z, (CEIL + 2000 - 464) * z + 2000);
  for (const tx of TUBES_R) {
    ctx.fillStyle = '#1c2331';
    ctx.fillRect(toS(tx - 90), toY(470), 180 * z, 10 * z);
  }
  // the chalkboard
  drawBoardFrame(ctx, toS, toY, z);
  drawBoardGhosts(ctx, toS, toY, z);
  // the writing (rule 3: stop and read)
  const bx = toS((BOARD.x0 + BOARD.x1) / 2);
  if (R.chalkA > 0.5) {
    const rev = clamp((t - 258) / 5, 0, 1);
    chalkText(ctx, 'STOP AND READ', bx, toY(BOARD.y0 + 62), 30 * z, '#dfe4ec', 2.5, rev);
  }
  if (R.chalkB > 0.5) {
    const rev = clamp((t - 276) / 7, 0, 1);
    chalkText(ctx, 'THANK YOU FOR', bx, toY(BOARD.y0 + 120), 34 * z, '#eef1f6', 3, rev);
  }
  if (R.chalkC > 0.5) {
    const rev = clamp((t - 322) / 2.2, 0, 1);
    ctx.save();
    ctx.shadowColor = 'rgba(217,52,52,0.8)'; ctx.shadowBlur = 18;
    chalkText(ctx, 'STAYING.', bx, toY(BOARD.y0 + 178), 36 * z, '#d93434', 3, rev);
    ctx.restore();
  }
  // the floating chalk — a stub writing by itself, glued to the newest letter
  const lines = [];
  if (R.chalkA > 0.5 && (t - 258) < 5.6) lines.push({ txt: 'STOP AND READ', t0: 258, dur: 5, y: BOARD.y0 + 62, fs: 30 });
  if (R.chalkB > 0.5 && (t - 276) < 7.6) lines.push({ txt: 'THANK YOU FOR', t0: 276, dur: 7, y: BOARD.y0 + 120, fs: 34 });
  if (R.chalkC > 0.5 && (t - 322) < 2.8) lines.push({ txt: 'STAYING.', t0: 322, dur: 2.2, y: BOARD.y0 + 178, fs: 36 });
  if (lines.length) {
    const ln = lines[lines.length - 1];
    const rev = clamp((t - ln.t0) / ln.dur, 0.001, 1);
    const charsSoFar = Math.floor([...ln.txt].length * rev);
    const sub = [...ln.txt].slice(0, charsSoFar).join('');
    ctx.font = `bold ${ln.fs * z}px Arial`;
    const wSoFar = trackedWidth(ctx, sub, 3 * z);
    const cx0 = toS((BOARD.x0 + BOARD.x1) / 2) + wSoFar / 2 - (trackedWidth(ctx, ln.txt, 3 * z) / 2);
    const cy0 = toY(ln.y) - 8 * z - 4 * Math.sin(t * 7);
    ctx.save();
    ctx.translate(cx0, cy0);
    ctx.rotate(0.5 + 0.14 * Math.sin(t * 5));
    ctx.fillStyle = R.chalkC > 0.5 && ln.fs > 35 ? '#d93434' : '#eef1f6';
    ctx.fillRect(-2.4 * z, -11 * z, 4.8 * z, 22 * z);
    ctx.fillStyle = 'rgba(238,241,246,0.5)';
    ctx.fillRect(-2.4 * z, 11 * z, 4.8 * z, 5 * z); // the dust end
    ctx.restore();
  }
  // desks + chairs (chairs flip to face the board after event 1)
  const turned = R.desksTurned > 0.5;
  for (const [dx, dy] of DESKS) {
    ctx.fillStyle = '#1d2432';
    ctx.fillRect(toS(dx - 40), toY(dy - 34), 80 * z, 12 * z); // top
    ctx.fillStyle = '#161c28';
    ctx.fillRect(toS(dx - 34), toY(dy - 22), 8 * z, 22 * z);  // legs
    ctx.fillRect(toS(dx + 26), toY(dy - 22), 8 * z, 22 * z);
    // chair
    const cb = turned ? -1 : 1; // back side
    ctx.fillStyle = '#1a2130';
    ctx.fillRect(toS(dx + cb * 52 - 5), toY(dy - 58), 10 * z, 40 * z);
    ctx.fillRect(toS(dx + cb * 52 - 5), toY(dy - 22), 44 * z * (cb > 0 ? 1 : 1), 6 * z);
  }
  // teacher desk
  ctx.fillStyle = '#1e2634';
  ctx.fillRect(toS(TDESC.x0), toY(TDESC.top), (TDESC.x1 - TDESC.x0) * z, (GY - TDESC.top) * z);
  ctx.fillStyle = '#242e40';
  ctx.fillRect(toS(TDESC.x0 - 6), toY(TDESC.top - 4), (TDESC.x1 - TDESC.x0 + 12) * z, 10 * z);
  // the seven chalk janitors + the eighth drawing itself
  if (R.figures > 0.5) {
    const names = ['R. MERCER 1979', 'D. HALE 1984', 'P. SOYINKA 1991', 'M. BRANDT 1996', 'T. OKAFOR 2003', 'L. VASQUEZ 2011', 'C. PIKE 2018'];
    for (let i = 0; i < 7; i++) {
      const fx = FIGX + i * 52, fy = GY - 4;
      ctx.save();
      ctx.globalAlpha = 0.75;
      // tiny chalk stickman with a mop
      ctx.strokeStyle = 'rgba(232,236,244,0.85)'; ctx.lineWidth = 2.6;
      const hx = toS(fx), hy = toY(fy - 74), hip = toY(fy - 40);
      ctx.beginPath(); ctx.arc(hx, hy, 7, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx, hy + 7); ctx.lineTo(hx, hip); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx, hip); ctx.lineTo(hx - 10, toY(fy)); ctx.moveTo(hx, hip); ctx.lineTo(hx + 10, toY(fy)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx, hy + 16); ctx.lineTo(hx - 12, hip + 4); ctx.moveTo(hx, hy + 16); ctx.lineTo(hx + 14, hip - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 14, hip - 8); ctx.lineTo(hx + 18, toY(fy)); ctx.stroke(); // the mop
      ctx.fillStyle = 'rgba(169,178,194,0.8)';
      ctx.font = `${9}px Arial`; ctx.textAlign = 'center';
      ctx.fillText(names[i], hx, toY(fy) + 14 * z);
      ctx.restore();
    }
  }
  if (R.eighth > 0.5) {
    const rev = clamp((t - 312) / 8, 0, 1);
    const fx = FIGX + 7 * 52, fy = GY - 4;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * rev;
    ctx.strokeStyle = 'rgba(238,241,246,0.95)'; ctx.lineWidth = 3;
    const hx = toS(fx), hy = toY(fy - 74), hip = toY(fy - 40);
    ctx.globalAlpha *= rev > 0.2 ? 1 : 0;
    ctx.beginPath(); ctx.arc(hx, hy, 7.5, 0, TAU * clamp(rev * 3, 0, 1)); ctx.stroke();
    ctx.globalAlpha *= rev > 0.4 ? 1 : 0;
    ctx.beginPath(); ctx.moveTo(hx, hy + 7); ctx.lineTo(hx, hip); ctx.stroke();
    ctx.globalAlpha *= rev > 0.6 ? 1 : 0;
    ctx.beginPath(); ctx.moveTo(hx, hip); ctx.lineTo(hx - 10, toY(fy)); ctx.moveTo(hx, hip); ctx.lineTo(hx + 10, toY(fy)); ctx.stroke();
    ctx.globalAlpha *= rev > 0.8 ? 1 : 0;
    ctx.beginPath(); ctx.moveTo(hx, hy + 16); ctx.lineTo(hx - 12, hip + 4); ctx.moveTo(hx, hy + 16); ctx.lineTo(hx + 14, hip - 8); ctx.stroke();
    ctx.restore();
  }
  // the chalk outline on the floor — his size
  if (R.outline > 0.5) {
    const a = clamp((t - 292) / 1.2, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgba(238,241,246,0.9)'; ctx.lineWidth = 3.4;
    const ox = toS(OUTLINE.x), oy = toY(GY + 6);
    ctx.beginPath(); ctx.ellipse(ox, oy, 46 * z, 13 * z, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(ox + 58 * z, oy - 2 * z, 11 * z, 0, TAU); ctx.stroke(); // the head
    ctx.beginPath(); ctx.moveTo(ox - 20 * z, oy - 10 * z); ctx.lineTo(ox - 34 * z, oy - 22 * z); ctx.stroke(); // an arm out
    ctx.restore();
  }
}

// ── the red stain (world object; glow in emissives) ──
function drawStain(ctx, t, S, R, toS, toY, z) {
  const sx = stainX(t), sy = GY + 8;
  const pulse = R.stainPulse > 0.5 ? 1 + 0.1 * Math.sin(t * 6.2) : 1;
  const rr = 46 * pulse;
  ctx.fillStyle = '#3d0708';
  ctx.beginPath(); ctx.ellipse(toS(sx), toY(sy), rr * z, rr * 0.3 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#571012';
  ctx.beginPath(); ctx.ellipse(toS(sx), toY(sy), rr * 0.6 * z, rr * 0.19 * z, 0, 0, TAU); ctx.fill();
}

// ── emissives: drawn AFTER the grade so they burn through the dark ──
function drawEmissives(ctx, t, S, R) {
  const cam = S._dbg.cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const z = cam.z;

  // corridor tubes on — cold, a little green
  const flick = Math.sin(t * 47) > -0.92 ? 1 : 0.3;
  for (const tx of TUBES_C) {
    const g = ctx.createRadialGradient(toS(tx), toY(480), 4, toS(tx), toY(480), 340 * z);
    g.addColorStop(0, `rgba(190,205,225,${0.16 * flick})`);
    g.addColorStop(1, 'rgba(190,205,225,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(tx) - 340 * z, toY(480) - 340 * z, 680 * z, 680 * z);
    ctx.fillStyle = `rgba(214,226,240,${0.5 * flick})`;
    ctx.fillRect(toS(tx - 86), toY(472), 172 * z, 5 * z);
  }
  // classroom tubes — per the rule they are ON; they die in event 1
  if (R.classLight > 0.5) {
    const cf = R.chalkWorld > 0.5 ? 0.5 : flick;
    for (const tx of TUBES_R) {
      const g = ctx.createRadialGradient(toS(tx), toY(480), 4, toS(tx), toY(480), 380 * z);
      g.addColorStop(0, `rgba(196,208,228,${0.2 * cf})`);
      g.addColorStop(1, 'rgba(196,208,228,0)');
      ctx.fillStyle = g;
      ctx.fillRect(toS(tx) - 380 * z, toY(480) - 380 * z, 760 * z, 760 * z);
      ctx.fillStyle = `rgba(220,230,244,${0.55 * cf})`;
      ctx.fillRect(toS(tx - 86), toY(472), 172 * z, 5 * z);
    }
  }
  // light spilling under door 12 (off = dark; the crack shows a thin line)
  if (R.classLight > 0.5 || R.doorCrack > 0.5) {
    ctx.fillStyle = `rgba(210,220,238,${R.classLight > 0.5 ? 0.5 : 0.16})`;
    ctx.fillRect(toS(DOOR12.x0), toY(GY - 4), (DOOR12.x1 - DOOR12.x0) * z, 4 * z);
  }
  // THE STAIN — the only red in the world (danger)
  const pulse = R.stainPulse > 0.5 ? 1 + 0.12 * Math.sin(t * 6.2) : 1;
  const sx = stainX(t), sy = GY + 8;
  const gr = 200 * pulse * z;
  const g2 = ctx.createRadialGradient(toS(sx), toY(sy), 2, toS(sx), toY(sy), gr);
  g2.addColorStop(0, `rgba(217,52,52,${R.chalkWorld > 0.5 ? 0.34 * pulse : 0.26 * pulse})`);
  g2.addColorStop(1, 'rgba(217,52,52,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(toS(sx) - gr, toY(sy) - gr, gr * 2, gr * 2);
  // the water circle he poured around it
  if (t >= 214 && t < 238) {
    const a = 0.22 * clamp((t - 214) / 0.6, 0, 1);
    ctx.strokeStyle = `rgba(180,205,230,${a})`;
    ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.ellipse(toS(sx), toY(sy), 92 * z, 26 * z, 0, 0, TAU); ctx.stroke();
  }
  // the word STAYING burns red through the chalk world
  if (R.chalkC > 0.5 && R.chalkWorld > 0.5) {
    const bx = toS((BOARD.x0 + BOARD.x1) / 2), byy = toY(BOARD.y0 + 178);
    const g3 = ctx.createRadialGradient(bx, byy, 4, bx, byy, 190 * z);
    g3.addColorStop(0, 'rgba(217,52,52,0.2)');
    g3.addColorStop(1, 'rgba(217,52,52,0)');
    ctx.fillStyle = g3;
    ctx.fillRect(bx - 190 * z, byy - 190 * z, 380 * z, 380 * z);
  }
  // dust motes in the tube light
  const gm = mulberry32(Math.floor(t * 30) * 29 + 7);
  ctx.fillStyle = 'rgba(200,214,232,0.10)';
  for (let i = 0; i < 26; i++) {
    ctx.fillRect(toS(120 + gm() * 2760), toY(500 + gm() * 330), 2, 2);
  }
}

// ── the chalk world: the pull-out reveals the room is a drawing ──
function drawChalkWorld(ctx, t, S, R) {
  const cam = S._dbg.cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const z = cam.z;
  const a = R.chalkWorld;
  if (a < 0.01) return;

  // the board surface replaces the world
  ctx.fillStyle = `rgba(10,20,16,${0.9 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;

  // the room as chalk line art
  ctx.strokeStyle = 'rgba(232,236,244,0.9)';
  ctx.lineWidth = Math.max(1.5, 3 * z);
  // corridor wall + floor + ceiling lines
  ctx.beginPath(); ctx.moveTo(toS(-500), toY(GY)); ctx.lineTo(toS(CORR_X1), toY(GY)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(-500), toY(CEIL + 6)); ctx.lineTo(toS(CORR_X1), toY(CEIL + 6)); ctx.stroke();
  // room-12 wall + doorway
  ctx.beginPath(); ctx.moveTo(toS(CORR_X1), toY(CEIL + 6)); ctx.lineTo(toS(CORR_X1), toY(GY)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(DOOR12.x0), toY(GY)); ctx.lineTo(toS(DOOR12.x0), toY(DOOR12.top)); ctx.lineTo(toS(DOOR12.x1), toY(DOOR12.top)); ctx.lineTo(toS(DOOR12.x1), toY(GY)); ctx.stroke();
  // classroom walls + floor
  ctx.beginPath(); ctx.moveTo(toS(CORR_X1), toY(GY)); ctx.lineTo(toS(ROOM_X1 + 900), toY(GY)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(CORR_X1), toY(CEIL + 6)); ctx.lineTo(toS(ROOM_X1 + 900), toY(CEIL + 6)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(ROOM_X1 + 900), toY(CEIL + 6)); ctx.lineTo(toS(ROOM_X1 + 900), toY(GY)); ctx.stroke();
  // the board, desks, teacher desk as chalk rects
  ctx.strokeRect(toS(BOARD.x0), toY(BOARD.y0), (BOARD.x1 - BOARD.x0) * z, (BOARD.y1 - BOARD.y0) * z);
  for (const [dx, dy] of DESKS) {
    ctx.strokeRect(toS(dx - 40), toY(dy - 34), 80 * z, 12 * z);
    ctx.beginPath(); ctx.moveTo(toS(dx - 30), toY(dy - 22)); ctx.lineTo(toS(dx - 30), toY(GY)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(dx + 30), toY(dy - 22)); ctx.lineTo(toS(dx + 30), toY(GY)); ctx.stroke();
  }
  ctx.strokeRect(toS(TDESC.x0), toY(TDESC.top), (TDESC.x1 - TDESC.x0) * z, (GY - TDESC.top) * z);
  // the chalk text lives on (redrawn sharper)
  if (R.chalkA > 0.5) chalkText(ctx, 'STOP AND READ', toS((BOARD.x0 + BOARD.x1) / 2), toY(BOARD.y0 + 62), 30 * z, 'rgba(223,228,236,0.95)', 2.5);
  if (R.chalkB > 0.5) chalkText(ctx, 'THANK YOU FOR', toS((BOARD.x0 + BOARD.x1) / 2), toY(BOARD.y0 + 120), 34 * z, 'rgba(238,241,246,0.98)', 3);
  if (R.chalkC > 0.5) chalkText(ctx, 'STAYING.', toS((BOARD.x0 + BOARD.x1) / 2), toY(BOARD.y0 + 178), 36 * z, '#d93434', 3);
  // the stain as a red chalk smear (danger stays red)
  ctx.fillStyle = 'rgba(120,22,24,0.8)';
  ctx.beginPath(); ctx.ellipse(toS(stainX(t)), toY(GY + 8), 44 * z, 13 * z, 0, 0, TAU); ctx.fill();

  // the janitor, redrawn in chalk (slight double pass = chalk texture)
  const jan = S._chars.jan, hHd = S._dbg.hands.jan;
  if (jan && hHd) {
    ctx.save();
    ctx.translate(toS(jan.x), toY(jan.y));
    ctx.scale(z, z);
    if (jan.mirror) ctx.scale(-1, 1);
    const jp = Object.assign({}, jan.pose, {});
    drawStick(ctx, Object.assign({}, jan, { x: 0, y: 0 }), jp, PALC.ghost, t);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // THE HAND — giant, from outside the drawing, slightly shaded grey
  if (R.hand > 0.5) {
    const hp = clamp((t - 340) / 2.2, 0, 1);       // descend
    const grip = clamp((t - 343.4) / 1.2, 0, 1);   // fingers close on the eraser
    const lift = clamp((t - 346) / 3.4, 0, 1);     // the lift
    const ease = (p) => 1 - Math.pow(1 - p, 3);
    const hx = toS(2330 + 260 * (1 - ease(hp))), hy = toY(40 + 420 * ease(hp) - 300 * ease(lift) * 0.7);
    const HS = 1.15; // hand scale (world px per unit)
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(z * HS, z * HS);
    ctx.rotate(-0.12 + 0.1 * ease(lift));
    // the eraser (in hand once gripped; on the tray before)
    const hasIt = grip > 0.55;
    if (!hasIt) {
      ctx.fillStyle = 'rgba(40,54,66,0.9)';
      ctx.fillRect(toS(2380) - hx - 60, toY(BOARD.y1 + 10) - hy - 26, 170, 46);
      ctx.fillStyle = 'rgba(190,198,210,0.8)';
      ctx.fillRect(toS(2380) - hx - 60, toY(BOARD.y1 + 10) - hy - 26, 170, 14);
    }
    // palm + four fingers + thumb, filled grey with a chalk rim
    ctx.fillStyle = '#868c96';
    ctx.strokeStyle = 'rgba(238,241,246,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-110, -40); ctx.lineTo(110, -40); ctx.lineTo(120, 90); ctx.lineTo(-120, 90);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    const fy0 = -40, fl = 150 + 26 * (1 - grip);
    for (let i = 0; i < 4; i++) {
      const fxx = -84 + i * 56;
      ctx.fillStyle = '#8d939d';
      ctx.beginPath();
      ctx.roundRect ? null : null;
      ctx.beginPath();
      ctx.moveTo(fxx - 20, fy0);
      ctx.lineTo(fxx - 20, fy0 - fl + Math.abs(i - 1.2) * 18);
      ctx.quadraticCurveTo(fxx, fy0 - fl - 24 + Math.abs(i - 1.2) * 18, fxx + 20, fy0 - fl + Math.abs(i - 1.2) * 18);
      ctx.lineTo(fxx + 20, fy0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // thumb
    ctx.fillStyle = '#868c96';
    ctx.beginPath();
    ctx.moveTo(-110, 20);
    ctx.quadraticCurveTo(-190, 30 - 40 * grip, -185 - 20 * (1 - grip), 90);
    ctx.lineTo(-110, 90);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // the eraser, held
    if (hasIt) {
      ctx.fillStyle = '#2a3844';
      ctx.fillRect(-95, -fl - 8, 190, 52);
      ctx.fillStyle = '#b9c1cd';
      ctx.fillRect(-95, -fl - 8, 190, 16);
    }
    ctx.restore();
  }
}

// ── full-frame inserts ──
function darkBG(ctx, a) {
  ctx.fillStyle = `rgba(8,10,16,${0.96 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(255,255,255,${0.08 * a})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 90, W - 180, H - 180);
}
function insertLog(ctx, t, a) {
  darkBG(ctx, a);
  ctx.globalAlpha = a;
  // the night map page: the stain is marked at the FAR end, by the fountain
  ctx.save();
  ctx.translate(960, 500);
  ctx.rotate(-0.02);
  ctx.fillStyle = '#d8d4c6';
  ctx.fillRect(-330, -260, 660, 520);
  ctx.fillStyle = '#3a3f4c';
  ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center';
  ctx.fillText('NIGHT MAP — HALL B', 0, -190);
  ctx.font = '22px Arial';
  ctx.fillStyle = '#6a7080';
  ctx.fillText('shift 11 · initials: R.M.', 0, -150);
  // a little plan of the corridor
  ctx.strokeStyle = '#3a3f4c'; ctx.lineWidth = 3;
  ctx.strokeRect(-280, -100, 560, 200);
  ctx.font = '20px Arial'; ctx.fillStyle = '#3a3f4c';
  ctx.fillText('CLOSET', -230, 130); ctx.fillText('ROOM 12', 250, 130); ctx.fillText('FOUNTAIN', 230, -125);
  // the stain circle — drawn at the fountain end, small
  ctx.strokeStyle = '#3a3f4c';
  ctx.beginPath(); ctx.ellipse(220, -60, 16, 7, 0, 0, TAU); ctx.stroke();
  ctx.font = '16px Arial'; ctx.fillStyle = '#8a4848';
  ctx.fillText('stain — do not mop', 220, -84);
  ctx.restore();
  ctx.globalAlpha = 1;
}
function insertRule(ctx, t, a, n) {
  darkBG(ctx, a);
  ctx.globalAlpha = a;
  const rules = [
    ['RULE 1', 'NEVER MOP THE RED STAIN.'],
    ['RULE 2', 'LEAVE THE CLASSROOM LIGHT ON.'],
    ['RULE 3', 'IF THE CHALK WRITES BY ITSELF,'],
    ['RULE 3', 'STOP AND READ.'],
  ];
  const idx = n === 4 && t > 53.4 ? 3 : n - 2;
  const [head, line] = rules[idx];
  ctx.font = 'bold 46px Arial';
  ctx.fillStyle = '#8d968f';
  tracked(ctx, head, 960, 380, 8);
  // typewriter reveal with a caret
  const shown = clamp((t - [0, 25.9, 37.9, 49.9][n] - (n === 3 && t > 53.4 ? 3.5 : 0)) * 9, 0, line.length);
  const full = line.slice(0, Math.floor(shown));
  ctx.font = 'bold 72px Arial';
  ctx.shadowColor = 'rgba(232,236,244,0.5)'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#eef1f6';
  tracked(ctx, full + (shown < line.length ? '▌' : ''), 960, 540, 5);
  ctx.shadowBlur = 0;
  // the danger word in red — red only ever means danger
  if (n === 1 && shown >= 12) {
    ctx.fillStyle = '#d93434';
    ctx.font = 'bold 40px Arial';
    tracked(ctx, 'IT STAINS BACK.', 960, 660, 6);
  }
  if (n === 2 && shown >= line.length) {
    ctx.fillStyle = '#8d968f';
    ctx.font = '34px Arial';
    tracked(ctx, 'ROOM 12. EVERY NIGHT.', 960, 660, 5);
  }
  if (n === 3) {
    ctx.fillStyle = '#8d968f';
    ctx.font = '34px Arial';
    tracked(ctx, 'THE CHALK HAS NEVER LIED.', 960, 660, 5);
  }
  ctx.font = '22px Arial';
  ctx.fillStyle = '#5d6472';
  tracked(ctx, 'CLOSET BOARD — CHALK, NOT PRINT', 960, 930, 4);
  ctx.globalAlpha = 1;
}
function drawErrorCard(ctx, t) {
  // the signature: 1 second, red, glitching
  const p = clamp((t - S_errorT) / 1, 0, 1);
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);
  const g = mulberry32(Math.floor(t * 60) * 13 + 5);
  // glitch slices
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
  ctx.shadowColor = 'rgba(217,52,52,0.9)'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#d93434';
  tracked(ctx, 'ERROR', 960 + jx, 580, 14);
  ctx.shadowBlur = 0;
  ctx.font = '26px Arial';
  ctx.fillStyle = '#5d6472';
  tracked(ctx, 'SIGNAL LOST', 960, 660, 6);
  // a red rule under it
  ctx.fillStyle = '#d93434';
  ctx.fillRect(860, 700, 200, 4);
}
let S_errorT = 357.6;

// ── UI: one small grey label — the night, the time ──
function drawUI(ctx, t, S, R) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Arial';
  const label = R.clock444 > 0.5 ? 'NIGHT SHIFT · 4:44' : 'NIGHT SHIFT · 3:04';
  const red = R.clock444 > 0.5;
  ctx.fillStyle = 'rgba(1,2,4,0.55)';
  ctx.fillRect(38, 24, 268, 38);
  ctx.fillStyle = red ? '#d93434' : '#aab2c2';
  ctx.fillText(label, 52, 51);
  ctx.textAlign = 'center';
}

// ── world switch + camera + characters ──
function drawWorld(ctx, t, S, R) {
  const shots = S.shots;
  let cam = { cx: shots[0][1], cy: shots[0][2], z: shots[0][3] };
  for (let i = 0; i < shots.length; i++) {
    if (t >= shots[i][0]) {
      const drift = 8 * i, zg = 1 + 0.012 * i;
      cam = { cx: shots[i][1] + drift, cy: shots[i][2], z: shots[i][3] * zg };
    }
  }
  S._dbg.cam = cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  drawCorridor(ctx, t, S, R, toS, toY, cam.z);
  drawClassroom(ctx, t, S, R, toS, toY, cam.z);
  drawStain(ctx, t, S, R, toS, toY, cam.z);

  const names = S.chars.map((c) => c.name);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PALC[c.pal] || PALC.chalk;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    if (c.mirror) ctx.scale(-1, 1);
    const st = c.mirror ? Object.assign({}, c, { vx: c.vx == null ? c.vx : -c.vx }) : c;
    const dbg = drawStick(ctx, st, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = { dbg, mirror: c.mirror };
  }

  // props glued to hands (drawn from the rig debug points)
  const wp = (name, pt) => {
    const c = S._chars[name];
    const hd = S._dbg.hands[name];
    if (!c || !hd) return null;
    const mx = hd.mirror ? -1 : 1;
    return [toS(c.x + pt[0] * mx), toY(c.y + pt[1]), hd.mirror ? Math.PI - (pt[2] || 0) : (pt[2] || 0)];
  };
  const jan = S._chars.jan, hHd = S._dbg.hands.jan;
  if (jan && hHd && jan.visible > 0.5) {
    const poseName = jan.pose.name;
    // mop state: bucket (<24) · in hand (24–149) · at the wall by the door (149–213) · leaned in the closet (213+)
    if (t < 24) {
      drawMop(ctx, toS(CLOSET.x0 + 150), toY(GY - 6), 0.5, cam.z, false);
    } else if (t < 149 || (t >= 160 && t < 213)) {
      const h = wp('jan', hHd.mirror ? hHd.dbg.handL : hHd.dbg.handR);
      if (h) {
        const mopAng = poseName === 'pick' ? 0.9 * (hHd.mirror ? -1 : 1) + 0.18 * Math.sin(t * 3.1) : (hHd.mirror ? Math.PI - 0.55 : -0.55) + 0.06 * Math.sin(t * 2.2);
        drawMop(ctx, h[0], h[1], mopAng, cam.z, false);
      }
    } else if (t < 213) {
      drawMop(ctx, toS(SWITCH12.x - 30), toY(GY - 4), -0.28, cam.z, false);
    } else {
      drawMop(ctx, toS(CLOSET.x1 - 16), toY(GY - 4), -0.2, cam.z, false);
    }
    // the bucket pour (never on the stain — around it)
    if (t >= 213 && t < 238) {
      const hl = wp('jan', hHd.dbg.handL);
      if (hl) {
        ctx.save();
        ctx.translate(hl[0], hl[1] + 6 * cam.z);
        ctx.rotate(0.7 * clamp((t - 213) / 1.2, 0, 1));
        drawBucket(ctx, 0, 0, cam.z);
        ctx.restore();
        if (t < 228) {
          const sx = stainX(t);
          ctx.strokeStyle = 'rgba(180,205,230,0.5)';
          ctx.lineWidth = 2.6 * cam.z;
          ctx.beginPath();
          ctx.moveTo(hl[0] + 20 * cam.z, hl[1] + 10 * cam.z);
          ctx.quadraticCurveTo(toS(sx + 80), toY(GY - 40), toS(sx + 92), toY(GY + 4));
          ctx.stroke();
        }
      }
    }
  }
}

// ── the composer ──
function renderFrame(ctx, time, S) {
  // the loop signature: past loopT the film IS its first frame again
  const origT = time;
  const t = origT >= (S.loopT || 1e9) ? 0 : origT;
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = { scene: kfStep(S.scene, t, 0) };
  for (const key of Object.keys(S.flags || {})) R[key] = kfVal(S.flags[key], t, 0);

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
      acc: c.acc, pal: c.pal || 'chalk',
      noStep: !!c.noStep,
      tremble: kfVal(c.tremble, t, 0),
      sweat: kfVal(c.sweat, t, 0),
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  // the grade — dark blue-grey night (the formula: no warm palettes)
  ctx.fillStyle = 'rgba(5,8,16,0.42)';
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
  drawChalkWorld(ctx, t, S, R);
  drawUI(ctx, t, S, R);

  const ins = Math.round(R.insert);
  const ia = segAlpha(S.flags.insert, t);
  if (ia > 0.01) {
    if (ins === 1) insertLog(ctx, t, ia);
    else if (ins >= 2 && ins <= 4) insertRule(ctx, t, ia, ins);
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
    if (f.type === 'flicker' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      const fl = Math.sin(p * Math.PI) * f.a * (Math.sin(t * 60) > 0 ? 1 : 0.3);
      ctx.fillStyle = `rgba(2,4,9,${clamp(fl, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // captions — short words, big, center, red only for danger
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      const red = c.col === '#d93434';
      const col = c.col || '#e2e6ee';
      const up = c.txt.toUpperCase();
      const fs = 42, tr = 4, rise = (1 - clamp((t - c.t) / 0.4, 0, 1)) * 14;
      ctx.font = `bold ${fs}px Arial`;
      const tw = trackedWidth(ctx, up, tr);
      const by = 990 + rise;
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#010204';
      ctx.fillRect(960 - tw / 2 - 34, by - fs + 8, tw + 68, fs + 26);
      if (red) {
        ctx.fillStyle = '#d93434';
        ctx.fillRect(960 - tw / 2 - 34, by + fs + 20, 56, 3);
      }
      ctx.globalAlpha = a;
      ctx.shadowColor = red ? 'rgba(217,52,52,0.8)' : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = red ? 20 : 12;
      ctx.fillStyle = col;
      tracked(ctx, up, 960, by, tr);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  // the ERROR card — 1 second, then the loop
  if (origT >= (S.errorT || 1e9) && origT < (S.loopT || 1e9)) drawErrorCard(ctx, origT);
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
