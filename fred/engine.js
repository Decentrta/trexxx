// ═══════════════════════════════════════════════════════════════════════════
// THE FRED PROBLEM — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
//   One world: an open-plan call center, interior 0-2500. Floor GY 880,
//   ceiling CEIL 464. Main exit door + badge reader on the left wall, staff
//   corridor door right, window wall 1560-2160. Light bars, monitors, the
//   desk phones with their green TRANSFER buttons, the found cassette, the
//   manual, the log are all world geometry; the headset and handsets glue to
//   rig debug points. Emissives (light bars, screen glow, clock, badge,
//   buttons, silhouettes, red strips) draw AFTER the darkness grade.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL,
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
const X2 = 2500;
const DESK_TOP = 752;                 // desk height ≈ 0.75 m
const SEAT = 806;
const LIGHT_X = [450, 950, 1450, 1950];
const WIN = { x0: 1560, x1: 2160, y0: 505, y1: 635 };
const CLOCK = { cx: 1182, y0: 500, y1: 550 };
const DOOR_L = { x0: 90, x1: 230, top: 550 };
const DOOR_R = { x0: 2280, x1: 2420, top: 550 };
const BADGE = { x0: 225, x1: 265, y0: 685, y1: 745 };
const WELCOME = { x0: 150, x1: 330, y0: 495, y1: 545 };
const PHONE_A = { x0: 712, x1: 778, btn: [724, 730] };
const PHONE_B = { x0: 1385, x1: 1445, btn: [1402, 735] };
const MON_A = { x0: 640, x1: 710, y0: 668, y1: 742 };
const MON_B = { x0: 1420, x1: 1480, y0: 668, y1: 742 };
const DESKS = [[440, 780], [880, 1080], [1160, 1340], [1380, 1620], [1680, 1860], [2000, 2240]];
const EMPTY_MONS = [[950, 1010], [1220, 1280], [1740, 1800]];

const UI = [
  'QUEUE: 1 CALLER · LINE 1 · REC',
  'QUEUE: 1 CALLER · HOLD 0:34:12',
  'QUEUE: 34 CALLERS · LINE: INT-14',
  'QUEUE: 1 CALLER · HOLDING: 34 YRS',
  'CALL TRANSFERRED — LINE 1 RELEASED',
  'QUEUE: —',
  'QUEUE: 1 CALLER',
];

// fade helper for step flags (inserts, hook): ramps at both ends of a segment
function segAlpha(kfs, t, fade = 0.35) {
  let t0 = -1e9, t1 = 1e9, v = 0;
  for (let i = 0; i < kfs.length; i++) {
    if (t >= kfs[i][0]) { t0 = kfs[i][0]; v = kfs[i][1]; t1 = i + 1 < kfs.length ? kfs[i + 1][0] : 1e9; }
  }
  if (!v) return 0;
  return clamp(Math.min((t - t0) / fade, (t1 - t) / fade, 1), 0, 1);
}

// ── props (screen space, glued to rig debug points) ──
function drawCassette(ctx, x, y, ang, z) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = '#101318';
  ctx.strokeStyle = '#04060a';
  ctx.lineWidth = Math.max(1, 1.6 * z);
  const w = 24 * z, h = 14 * z;
  ctx.fillRect(-w, -h, w * 2, h * 2);
  ctx.strokeRect(-w, -h, w * 2, h * 2);
  ctx.fillStyle = '#cfc7ae';
  ctx.fillRect(-w + 3 * z, -h + 3 * z, w * 2 - 6 * z, 10 * z);
  ctx.fillStyle = '#a02020';
  ctx.fillRect(-w + 3 * z, -h + 10 * z, w * 2 - 6 * z, 2 * z);
  ctx.fillStyle = '#05070a';
  for (const rx of [-10, 10]) {
    ctx.beginPath(); ctx.arc(rx * z, 7 * z, 4.4 * z, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawHandset(ctx, x, y, ang, z, cordTo) {
  if (cordTo) {
    ctx.strokeStyle = '#0a0d12';
    ctx.lineWidth = Math.max(1.2, 2.2 * z);
    ctx.beginPath();
    ctx.moveTo(cordTo[0], cordTo[1]);
    ctx.quadraticCurveTo((cordTo[0] + x) / 2, Math.max(cordTo[1], y) + 46 * z, x, y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI / 2);
  ctx.fillStyle = '#0b0e13';
  ctx.strokeStyle = '#04060a';
  ctx.lineWidth = Math.max(1, 1.4 * z);
  const rw = 7 * z, rh = 24 * z;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-rw, -rh, rw * 2, rh * 2, 5 * z);
  else ctx.rect(-rw, -rh, rw * 2, rh * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#141922';
  for (const cy of [-rh + 5 * z, rh - 5 * z]) {
    ctx.beginPath(); ctx.arc(0, cy, 4.4 * z, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawHeadset(ctx, hx, hy, r, z, toS, toY) {
  ctx.strokeStyle = '#0d1118';
  ctx.lineWidth = Math.max(1.6, 4.2 * z);
  ctx.beginPath();
  ctx.arc(hx, hy, r * 1.14, -Math.PI * 0.97, -Math.PI * 0.03);
  ctx.stroke();
  ctx.fillStyle = '#0d1118';
  for (const ex of [hx - r * 1.05, hx + r * 1.05]) {
    ctx.beginPath(); ctx.ellipse(ex, hy + r * 0.15, 4.5 * z, 7 * z, 0, 0, TAU); ctx.fill();
  }
  ctx.lineWidth = Math.max(1.2, 2.8 * z);
  ctx.beginPath();
  ctx.moveTo(hx + r * 1.02, hy + r * 0.2);
  ctx.quadraticCurveTo(hx + r * 1.25, hy + r * 0.75, hx + r * 0.45, hy + r * 0.95);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, 1.8 * z);
  ctx.beginPath();
  ctx.moveTo(hx + r * 0.45, hy + r * 1.0);
  ctx.quadraticCurveTo(hx + r * 2.4, hy + 130 * z, toS(728), toY(734));
  ctx.stroke();
}

// ── the call center ──
function drawOffice(ctx, t, S, R, toS, toY, z) {
  const day = R.day > 0.5;
  // ceiling + back wall + floor
  ctx.fillStyle = day ? '#1b2026' : '#090c11';
  ctx.fillRect(toS(0), toY(CEIL) - 500 * z, X2 * z, 500 * z);
  ctx.fillStyle = day ? '#272d33' : '#12171f';
  ctx.fillRect(toS(0), toY(CEIL), X2 * z, (GY - CEIL) * z);
  ctx.fillStyle = day ? '#232830' : '#0c1015';
  ctx.fillRect(toS(0), toY(GY), X2 * z, 600 * z);
  ctx.strokeStyle = day ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2 * z;
  for (let x = 250; x < X2; x += 250) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(CEIL + 8)); ctx.lineTo(toS(x), toY(GY)); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(toS(0), toY(GY)); ctx.lineTo(toS(X2), toY(GY)); ctx.stroke();
  ctx.strokeStyle = day ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.05)';
  for (let x = 100; x < X2; x += 220) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x + 70), toY(GY + 16)); ctx.stroke();
  }

  // light bar housings (tubes themselves are emissive)
  for (const lx of LIGHT_X) {
    ctx.strokeStyle = '#1a1f26';
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(toS(lx - 70), toY(CEIL)); ctx.lineTo(toS(lx - 70), toY(468));
    ctx.moveTo(toS(lx + 70), toY(CEIL)); ctx.lineTo(toS(lx + 70), toY(468));
    ctx.stroke();
    ctx.fillStyle = '#171b21';
    ctx.fillRect(toS(lx - 110), toY(468), 220 * z, 9 * z);
  }

  // windows
  ctx.fillStyle = day ? '#b2b9bd' : '#04070c';
  ctx.fillRect(toS(WIN.x0), toY(WIN.y0), (WIN.x1 - WIN.x0) * z, (WIN.y1 - WIN.y0) * z);
  if (day) {
    ctx.fillStyle = 'rgba(255,255,250,0.35)';
    ctx.fillRect(toS(WIN.x0), toY(WIN.y0), (WIN.x1 - WIN.x0) * z, 26 * z);
  }
  ctx.fillStyle = day ? '#3a4046' : '#151a21';
  for (const mx of [WIN.x0, 1710, 1860, 2010, WIN.x1]) {
    ctx.fillRect(toS(mx) - 3 * z, toY(WIN.y0), 6 * z, (WIN.y1 - WIN.y0) * z);
  }
  ctx.fillRect(toS(WIN.x0) - 10 * z, toY(WIN.y1), (WIN.x1 - WIN.x0) * z + 20 * z, 9 * z);

  // clock housing (digits are emissive)
  ctx.fillStyle = '#0a0d12';
  ctx.fillRect(toS(CLOCK.cx - 28), toY(CLOCK.y0), 56 * z, (CLOCK.y1 - CLOCK.y0) * z);
  ctx.strokeStyle = '#1e242c';
  ctx.lineWidth = 2.5 * z;
  ctx.strokeRect(toS(CLOCK.cx - 28), toY(CLOCK.y0), 56 * z, (CLOCK.y1 - CLOCK.y0) * z);

  // PA speaker dome
  ctx.fillStyle = '#1a2027';
  ctx.beginPath(); ctx.arc(toS(1700), toY(481), 22 * z, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#10151b';
  ctx.beginPath(); ctx.arc(toS(1700), toY(481), 13 * z, Math.PI, 0); ctx.fill();

  // doors
  for (const d of [DOOR_L, DOOR_R]) {
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(toS(d.x0) - 6 * z, toY(d.top), (d.x1 - d.x0 + 12) * z, (GY - d.top) * z);
    ctx.fillStyle = '#1a212b';
    ctx.fillRect(toS(d.x0), toY(d.top + 6), (d.x1 - d.x0) * z, (GY - d.top - 6) * z);
    ctx.strokeStyle = '#232c37';
    ctx.lineWidth = 2.5 * z;
    ctx.strokeRect(toS(d.x0), toY(d.top + 6), (d.x1 - d.x0) * z, (GY - d.top - 6) * z);
    ctx.fillStyle = '#2c3743';
    ctx.beginPath(); ctx.arc(toS(d.x1 - 18), toY(720), 5 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#12161c';
    ctx.fillRect(toS(d.x0), toY(d.top), (d.x1 - d.x0) * z, 8 * z);
  }

  // badge reader + welcome display housings
  ctx.fillStyle = '#141a21';
  ctx.fillRect(toS(BADGE.x0), toY(BADGE.y0), (BADGE.x1 - BADGE.x0) * z, (BADGE.y1 - BADGE.y0) * z);
  ctx.strokeStyle = '#232c37'; ctx.lineWidth = 2 * z;
  ctx.strokeRect(toS(BADGE.x0), toY(BADGE.y0), (BADGE.x1 - BADGE.x0) * z, (BADGE.y1 - BADGE.y0) * z);
  ctx.fillStyle = '#0d1116';
  ctx.fillRect(toS(WELCOME.x0), toY(WELCOME.y0), (WELCOME.x1 - WELCOME.x0) * z, (WELCOME.y1 - WELCOME.y0) * z);
  ctx.strokeStyle = '#1e242c'; ctx.lineWidth = 2 * z;
  ctx.strokeRect(toS(WELCOME.x0), toY(WELCOME.y0), (WELCOME.x1 - WELCOME.x0) * z, (WELCOME.y1 - WELCOME.y0) * z);

  // desks + chairs + set dressing
  for (const [dx0, dx1] of DESKS) {
    ctx.fillStyle = day ? '#39404a' : '#1b222c';
    ctx.fillRect(toS(dx0), toY(DESK_TOP), (dx1 - dx0) * z, 12 * z);
    ctx.fillStyle = day ? '#2c333c' : '#131920';
    ctx.fillRect(toS(dx0 + 8), toY(DESK_TOP + 12), (dx1 - dx0 - 16) * z, 8 * z);
    ctx.fillStyle = day ? '#333a44' : '#171e27';
    ctx.fillRect(toS(dx0 + 10), toY(DESK_TOP + 12), 10 * z, (GY - DESK_TOP - 12) * z);
    ctx.fillRect(toS(dx1 - 20), toY(DESK_TOP + 12), 10 * z, (GY - DESK_TOP - 12) * z);
  }
  for (const ch of [[545, 615, 545], [1485, 1555, 1555], [2060, 2130, 2130]]) {
    const [cx0, cx1, bx] = ch;
    ctx.fillStyle = '#12171e';
    ctx.fillRect(toS(cx0), toY(SEAT), (cx1 - cx0) * z, 9 * z);
    ctx.fillRect(toS(bx), toY(SEAT - 74), 8 * z, 74 * z);
    ctx.fillRect(toS(cx0 + 8), toY(SEAT + 9), 6 * z, (GY - SEAT - 9) * z);
    ctx.fillRect(toS(cx1 - 14), toY(SEAT + 9), 6 * z, (GY - SEAT - 9) * z);
  }

  // monitors (screens glow in the emissive pass)
  for (const [mx0, mx1] of [...EMPTY_MONS, [MON_A.x0, MON_A.x1], [MON_B.x0, MON_B.x1]]) {
    ctx.fillStyle = '#0d1116';
    ctx.fillRect(toS(mx0), toY(668), (mx1 - mx0) * z, 74 * z);
    ctx.strokeStyle = '#1d242d'; ctx.lineWidth = 2 * z;
    ctx.strokeRect(toS(mx0), toY(668), (mx1 - mx0) * z, 74 * z);
    ctx.fillRect(toS((mx0 + mx1) / 2 - 8), toY(742), 16 * z, 10 * z);
    ctx.fillRect(toS((mx0 + mx1) / 2 - 26), toY(750), 52 * z, 3 * z);
  }

  // desk phones with TRANSFER buttons (buttons glow in the emissive pass)
  for (const ph of [PHONE_A, PHONE_B]) {
    ctx.fillStyle = '#10151b';
    ctx.fillRect(toS(ph.x0), toY(724), (ph.x1 - ph.x0) * z, (DESK_TOP - 724) * z);
    ctx.strokeStyle = '#1d242d'; ctx.lineWidth = 2 * z;
    ctx.strokeRect(toS(ph.x0), toY(724), (ph.x1 - ph.x0) * z, (DESK_TOP - 724) * z);
    ctx.fillStyle = '#0a0e13';
    ctx.fillRect(toS(ph.x0 + 8), toY(730), 14 * z, 16 * z);
  }

  // rookie's manual (red booklet) + transfer log
  ctx.fillStyle = '#6e1a1a';
  ctx.fillRect(toS(450), toY(740), 55 * z, 12 * z);
  ctx.fillStyle = '#8a2222';
  ctx.fillRect(toS(450), toY(740), 55 * z, 3 * z);
  ctx.fillStyle = '#cfc9b8';
  ctx.fillRect(toS(515), toY(742), 50 * z, 10 * z);
  ctx.strokeStyle = '#8f897a'; ctx.lineWidth = 1.2 * z;
  ctx.strokeRect(toS(515), toY(742), 50 * z, 10 * z);

  // the log flips itself (270-274)
  if (t > 269.5 && t < 275) {
    const p = clamp((t - 270) / 2.2, 0, 1);
    const ang = -Math.sin(Math.PI * p) * 2.1;
    ctx.save();
    ctx.translate(toS(540), toY(742));
    ctx.rotate(ang);
    ctx.fillStyle = '#d8d2c0';
    ctx.fillRect(-25 * z, -5 * z, 50 * z, 6 * z);
    ctx.restore();
  }

  // supervisor desk: tape deck, manual stack, log
  ctx.fillStyle = '#151b22';
  ctx.fillRect(toS(2085), toY(724), 50 * z, (DESK_TOP - 724) * z);
  ctx.strokeStyle = '#232c37'; ctx.lineWidth = 1.6 * z;
  ctx.strokeRect(toS(2085), toY(724), 50 * z, (DESK_TOP - 724) * z);
  const tapeActive = (t > 97.5 && t < 118.5) || (t > 251.5 && t < 262.5);
  for (const rx of [2098, 2122]) {
    ctx.fillStyle = '#05070a';
    ctx.beginPath(); ctx.arc(toS(rx), toY(736), 6 * z, 0, TAU); ctx.fill();
    if (tapeActive) {
      const a = t * 5 + rx;
      ctx.strokeStyle = '#3a4550'; ctx.lineWidth = 1.4 * z;
      ctx.beginPath();
      ctx.moveTo(toS(rx), toY(736));
      ctx.lineTo(toS(rx + Math.cos(a) * 5), toY(736 + Math.sin(a) * 5));
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#cfc9b8';
  ctx.fillRect(toS(2160), toY(736), 52 * z, 16 * z);
  ctx.fillStyle = '#6e1a1a';
  ctx.fillRect(toS(2230), toY(740), 50 * z, 12 * z);

  // radio box on the empty desk (dies with the lights-out)
  ctx.fillStyle = '#10141a';
  ctx.fillRect(toS(940), toY(722), 55 * z, (DESK_TOP - 722) * z);
  ctx.strokeStyle = '#1d242d'; ctx.lineWidth = 1.6 * z;
  ctx.strokeRect(toS(940), toY(722), 55 * z, (DESK_TOP - 722) * z);
  ctx.strokeStyle = '#0a0d12'; ctx.lineWidth = 1.4 * z;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(toS(948), toY(730 + i * 5)); ctx.lineTo(toS(975), toY(730 + i * 5));
    ctx.stroke();
  }
}

// ── emissive pass: drawn AFTER the darkness grade so it burns through ──
function drawEmissives(ctx, t, S, R) {
  const cam = S._dbg.cam;
  if (!cam) return;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const z = cam.z;
  const day = R.day > 0.5;

  // light bars
  for (let i = 0; i < LIGHT_X.length; i++) {
    const lx = LIGHT_X[i];
    if (toS(lx) < -320 || toS(lx) > W + 320) continue;
    const on = day || R['l' + (i + 1)] > 0.5;
    if (on) {
      const fl = 0.82 + 0.18 * Math.sin(t * 31) * Math.sin(t * 7.3);
      const g = ctx.createRadialGradient(toS(lx), toY(510), 8, toS(lx), toY(510), 360 * z);
      g.addColorStop(0, `rgba(255,240,205,${0.15 * fl})`);
      g.addColorStop(1, 'rgba(255,240,205,0)');
      ctx.fillStyle = g;
      ctx.fillRect(toS(lx - 360), toY(510) - 100 * z, 720 * z, 560 * z);
      ctx.fillStyle = `rgba(255,244,216,${0.92 * fl})`;
      ctx.fillRect(toS(lx - 104), toY(470), 208 * z, 7 * z);
    } else {
      ctx.fillStyle = 'rgba(26,30,36,0.95)';
      ctx.fillRect(toS(lx - 104), toY(470), 208 * z, 7 * z);
    }
  }

  // monitor glow
  const mons = [[MON_A.x0, MON_A.x1], [MON_B.x0, MON_B.x1]];
  for (let i = 0; i < mons.length; i++) {
    const [mx0, mx1] = mons[i];
    if (toS(mx0) < -100 || toS(mx1) > W + 100) continue;
    const a = day ? 0.05 : 0.09 + 0.03 * Math.sin(t * 2.7 + i * 2);
    ctx.fillStyle = `rgba(140,225,170,${a})`;
    ctx.fillRect(toS(mx0 + 4), toY(672), (mx1 - mx0 - 8) * z, 66 * z);
    const g = ctx.createRadialGradient(toS((mx0 + mx1) / 2), toY(705), 4, toS((mx0 + mx1) / 2), toY(705), 110 * z);
    g.addColorStop(0, `rgba(140,225,170,${a * 1.4})`);
    g.addColorStop(1, 'rgba(140,225,170,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(mx0 - 80), toY(620), (mx1 - mx0 + 160) * z, 190 * z);
  }

  // radio LED — dies with the broadcast
  if (toS(967) > -60 && toS(967) < W + 60) {
    const stutter = R.radioDie > 0.5 ? Math.sin(t * 45) > -0.3 : true;
    if (R.radio > 0.5 && stutter && !day) {
      ctx.fillStyle = 'rgba(120,230,140,0.9)';
      ctx.beginPath(); ctx.arc(toS(990), toY(730), 3.4 * z, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(toS(990), toY(730), 1, toS(990), toY(730), 26 * z);
      g.addColorStop(0, 'rgba(120,230,140,0.35)');
      g.addColorStop(1, 'rgba(120,230,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(toS(964), toY(704), 52 * z, 52 * z);
    }
  }

  // clock digits
  if (toS(CLOCK.cx) > -80 && toS(CLOCK.cx) < W + 80) {
    const txt = day ? '08:04' : R.clockFix > 0.5 ? '03:33' : '22:12';
    const g = ctx.createRadialGradient(toS(CLOCK.cx), toY(527), 2, toS(CLOCK.cx), toY(527), 70 * z);
    g.addColorStop(0, 'rgba(255,60,50,0.13)');
    g.addColorStop(1, 'rgba(255,60,50,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(CLOCK.cx - 70), toY(527) - 45 * z, 140 * z, 90 * z);
    ctx.font = `bold ${Math.max(8, 22 * z)}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,66,54,0.95)';
    ctx.fillText(txt, toS(CLOCK.cx), toY(536));
    ctx.textAlign = 'center';
  }

  // welcome display + badge LED
  if (toS(240) > -260 && toS(240) < W + 260) {
    if (R.welcome > 0.5) {
      const al = segAlpha(S.flags.welcome, t, 0.3);
      ctx.fillStyle = `rgba(18,64,36,${0.88 * al})`;
      ctx.fillRect(toS(WELCOME.x0 + 3), toY(WELCOME.y0 + 3),
        (WELCOME.x1 - WELCOME.x0 - 6) * z, (WELCOME.y1 - WELCOME.y0 - 6) * z);
      ctx.fillStyle = `rgba(120,235,150,${0.95 * al})`;
      ctx.font = `${Math.max(7, 15 * z)}px Arial`;
      ctx.fillText('WELCOME BACK,', toS(240), toY(516));
      ctx.font = `bold ${Math.max(9, 24 * z)}px Arial`;
      ctx.fillText('FRED', toS(240), toY(540));
      ctx.fillStyle = 'rgba(120,235,150,0.9)';
      ctx.beginPath(); ctx.arc(toS(245), toY(700), 4 * z, 0, TAU); ctx.fill();
    } else if (R.doorsLocked > 0.5) {
      const bl = 0.5 + 0.5 * Math.sin(t * 5);
      ctx.fillStyle = `rgba(217,52,52,${0.45 + 0.5 * bl})`;
      ctx.beginPath(); ctx.arc(toS(245), toY(700), 4 * z, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(toS(245), toY(700), 1, toS(245), toY(700), 24 * z);
      g.addColorStop(0, `rgba(217,52,52,${0.3 * bl})`);
      g.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = g;
      ctx.fillRect(toS(221), toY(676), 48 * z, 48 * z);
    }
  }

  // TRANSFER button glow — the film's icon
  for (const ph of [PHONE_A, PHONE_B]) {
    if (toS(ph.btn[0]) < -80 || toS(ph.btn[0]) > W + 80) continue;
    const pulse = R.transfer > 0.5 ? 0.9 : 0.55 + 0.2 * Math.sin(t * 2.2);
    ctx.fillStyle = `rgba(90,225,130,${pulse})`;
    ctx.fillRect(toS(ph.btn[0] - 8), toY(ph.btn[1] - 5), 16 * z, 10 * z);
    const g = ctx.createRadialGradient(toS(ph.btn[0]), toY(ph.btn[1]), 1, toS(ph.btn[0]), toY(ph.btn[1]), 40 * z);
    g.addColorStop(0, `rgba(90,225,130,${0.28 * pulse})`);
    g.addColorStop(1, 'rgba(90,225,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(ph.btn[0] - 40), toY(ph.btn[1] - 40), 80 * z, 80 * z);
  }

  // figures in the windows
  if (R.silhouettes > 0.5 && !day) {
    const al = segAlpha(S.flags.silhouettes, t, 0.6);
    const rnd = mulberry32(77);
    for (let i = 0; i < 4; i++) {
      if (i === 2) continue; // one pane empty — worse that way
      const cx = 1635 + i * 150 + (rnd() - 0.5) * 26;
      const rr = (9 + rnd() * 4) * z;
      const hy = (588 + rnd() * 8);
      ctx.fillStyle = `rgba(6,10,16,${0.94 * al})`;
      ctx.beginPath(); ctx.ellipse(toS(cx), toY(hy + 30), 15 * z, 24 * z, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(toS(cx), toY(hy), rr, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(150,180,210,${0.12 * al})`;
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath(); ctx.arc(toS(cx), toY(hy), rr, 0, TAU); ctx.stroke();
    }
  }

  // emergency red strips
  if (R.emergency > 0.5) {
    const p = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(217,52,52,${0.20 + 0.26 * p})`;
    ctx.fillRect(toS(0), toY(498), X2 * z, 6 * z);
    ctx.fillRect(toS(0), toY(640), X2 * z, 6 * z);
    for (const lx of LIGHT_X) {
      if (toS(lx) < -320 || toS(lx) > W + 320) continue;
      const g = ctx.createRadialGradient(toS(lx), toY(560), 10, toS(lx), toY(560), 300 * z);
      g.addColorStop(0, `rgba(217,52,52,${0.11 * p})`);
      g.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = g;
      ctx.fillRect(toS(lx - 300), toY(560) - 260 * z, 600 * z, 520 * z);
    }
  }
}

// ── phone-system UI strip (the EAS analog) ──
function drawUI(ctx, t, S, R) {
  const v = Math.round(R.uiState);
  const txt = UI[v];
  if (!txt) return;
  let t0 = 0;
  for (const k of S.flags.uiState) if (t >= k[0]) t0 = k[0];
  const a = clamp((t - t0) / 0.35, 0, 1);
  ctx.fillStyle = `rgba(4,6,9,${0.78 * a})`;
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = `rgba(217,162,60,${0.30 * a})`;
  ctx.fillRect(0, 58, W, 2);
  ctx.font = 'bold 26px Arial';
  ctx.fillStyle = v === 4 ? `rgba(217,52,52,${0.95 * a})` : `rgba(217,162,60,${0.92 * a})`;
  tracked(ctx, txt, 960, 40, 3);
  if (v === 0 && Math.sin(t * 4) > -0.2) {
    ctx.fillStyle = `rgba(217,52,52,${a})`;
    ctx.beginPath(); ctx.arc(56, 29, 7, 0, TAU); ctx.fill();
  }
}

// ── the cold-open macro: the button, the hand (also the final insert) ──
function drawMacro(ctx, t, a, withTitle) {
  ctx.fillStyle = `rgba(3,4,6,${0.88 * a})`;
  ctx.fillRect(0, 0, W, H);
  // phone body, huge
  ctx.fillStyle = `rgba(16,20,26,${a})`;
  ctx.fillRect(360, 640, 1200, 440);
  ctx.strokeStyle = `rgba(40,50,62,${0.8 * a})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(360, 640, 1200, 440);
  ctx.fillStyle = `rgba(10,13,18,${a})`;
  for (let i = 0; i < 5; i++) ctx.fillRect(430, 700 + i * 26, 300, 8);
  // the green button
  const pulse = 0.7 + 0.3 * Math.sin(t * 2.4);
  const g = ctx.createRadialGradient(960, 800, 10, 960, 800, 340);
  g.addColorStop(0, `rgba(90,225,130,${0.30 * pulse * a})`);
  g.addColorStop(1, 'rgba(90,225,130,0)');
  ctx.fillStyle = g;
  ctx.fillRect(620, 460, 680, 620);
  ctx.fillStyle = `rgba(20,58,34,${a})`;
  ctx.fillRect(810, 720, 300, 150);
  ctx.strokeStyle = `rgba(110,226,154,${0.9 * a})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(810, 720, 300, 150);
  ctx.font = 'bold 44px Arial';
  ctx.fillStyle = `rgba(111,226,154,${a})`;
  tracked(ctx, 'TRANSFER', 960, 812, 5);
  // her forearm, trembling, from bottom-right
  const jt = Math.sin(t * 13) * 3 + Math.sin(t * 7.7) * 2;
  ctx.strokeStyle = `rgba(214,210,196,${a})`;
  ctx.lineCap = 'round';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(1800, 1160);
  ctx.lineTo(1330 + jt, 900 + jt * 0.5);
  ctx.stroke();
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(1330 + jt, 900 + jt * 0.5);
  ctx.lineTo(1128 + jt * 1.4, 830 + jt);
  ctx.stroke();
  if (withTitle) {
    ctx.font = 'bold 34px Arial';
    ctx.fillStyle = `rgba(217,162,60,${0.9 * a})`;
    tracked(ctx, 'THE FRED PROBLEM', 960, 190, 8);
    ctx.font = '22px Arial';
    ctx.fillStyle = `rgba(150,156,148,${0.8 * a})`;
    tracked(ctx, 'NIGHT SHIFT — TRAINING NIGHT', 960, 240, 5);
  }
}

// ── full-frame inserts ──
function paperBG(ctx, a, tint = '#d5cdb4') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, tint);
  g.addColorStop(1, '#b9b099');
  ctx.globalAlpha = a;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(960, 540, 300, 960, 540, 1100);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(40,32,20,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}
function centerLines(ctx, lines, y0, fs, tr, col, gap = 1.5) {
  ctx.font = `bold ${fs}px Arial`;
  ctx.fillStyle = col;
  let y = y0;
  for (const ln of lines) { tracked(ctx, ln, 960, y, tr); y += fs * gap; }
  return y;
}

function insertManual(ctx, t, a) {
  paperBG(ctx, a);
  ctx.globalAlpha = a;
  ctx.font = 'bold 30px Arial';
  ctx.fillStyle = '#57503f';
  tracked(ctx, 'CALL HANDLING MANUAL', 960, 150, 6);
  ctx.font = '20px Arial';
  ctx.fillStyle = '#847c66';
  tracked(ctx, 'NIGHT SHIFT — TRAINING COPY · PAGE 34', 960, 192, 4);
  ctx.fillStyle = '#6e1a1a';
  ctx.fillRect(760, 214, 400, 3);
  let y = centerLines(ctx, ['RULE ONE'], 320, 26, 6, '#847c66');
  y = centerLines(ctx, ['IF A CALLER ASKS FOR "FRED,"', 'CONVINCE THEM FRED IS NOT HERE.'], y + 46, 42, 3, '#2a2620', 1.4);
  y = centerLines(ctx, ['RULE TWO'], y + 60, 26, 6, '#847c66');
  y = centerLines(ctx, ['YOU MAY LIE. YOU MAY SCREAM.'], y + 46, 42, 3, '#2a2620', 1.4);
  y = centerLines(ctx, ['RULE THREE'], y + 60, 26, 6, '#847c66');
  ctx.font = 'bold 48px Arial';
  ctx.fillStyle = '#8a1d1d';
  tracked(ctx, 'DO NOT TRANSFER THE CALL.', 960, y + 52, 3);
  ctx.fillStyle = '#8a1d1d';
  const w = trackedWidth(ctx, 'DO NOT TRANSFER THE CALL.', 3);
  ctx.fillRect(960 - w / 2, y + 68, w, 4);
  ctx.globalAlpha = 1;
}

function insertTape(ctx, t, a) {
  ctx.fillStyle = `rgba(6,8,11,${0.94 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  ctx.fillStyle = '#181c23';
  ctx.strokeStyle = '#04060a';
  ctx.lineWidth = 4;
  ctx.fillRect(505, 350, 910, 390);
  ctx.strokeRect(505, 350, 910, 390);
  ctx.fillStyle = '#d6cfb6';
  ctx.fillRect(580, 400, 760, 190);
  ctx.font = 'bold 52px Arial';
  ctx.fillStyle = '#2a2620';
  tracked(ctx, 'DESK 14 — NIGHTS', 960, 470, 4);
  ctx.font = 'bold 30px Arial';
  ctx.fillStyle = '#8a1d1d';
  tracked(ctx, 'SIDE B · DO NOT ERASE', 960, 540, 5);
  ctx.fillStyle = '#0c0f13';
  ctx.fillRect(760, 620, 400, 90);
  for (const rx of [835, 1085]) {
    ctx.fillStyle = '#1d242d';
    ctx.beginPath(); ctx.arc(rx, 665, 30, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a5560';
    ctx.lineWidth = 3;
    const ra = t * 3 + rx;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(rx, 665);
      ctx.lineTo(rx + Math.cos(ra + k * TAU / 3) * 26, 665 + Math.sin(ra + k * TAU / 3) * 26);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#2c333c';
  for (const [sx, sy] of [[530, 375], [1390, 375], [530, 715], [1390, 715]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function insertInk(ctx, t, a) {
  paperBG(ctx, a, '#ddd6c0');
  ctx.globalAlpha = a;
  ctx.save();
  ctx.translate(960, 560);
  ctx.rotate(-0.035);
  ctx.font = 'bold 96px Arial';
  ctx.shadowColor = 'rgba(110,20,20,0.7)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#6e1414';
  tracked(ctx, 'YOU WILL KNOW WHEN.', 0, 0, 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#5e1010';
  for (const [dx, ln] of [[-330, 70], [40, 110], [290, 46]]) {
    ctx.fillRect(dx, 24, 5, ln);
    ctx.beginPath(); ctx.arc(dx + 2.5, 24 + ln, 5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function insertFinal(ctx, t, a) {
  ctx.fillStyle = `rgba(9,11,15,${0.96 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(255,255,255,${0.09 * a})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 90, W - 180, H - 180);
  ctx.globalAlpha = a;
  centerLines(ctx, ['IF A CALLER ASKS FOR YOU', 'BY NAME…'], 420, 46, 4, '#cfd4c9', 1.5);
  ctx.font = 'bold 116px Arial';
  ctx.shadowColor = 'rgba(217,52,52,0.8)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#d93434';
  tracked(ctx, 'HANG UP.', 960, 660, 8);
  ctx.shadowBlur = 0;
  ctx.font = '22px Arial';
  ctx.fillStyle = '#7d848c';
  tracked(ctx, 'ADDED IN HAND — NOT IN ANY PRINTED EDITION', 960, 940, 4);
  ctx.globalAlpha = 1;
}

function drawInserts(ctx, t, S, R) {
  const ins = Math.round(R.insert);
  const ia = segAlpha(S.flags.insert, t);
  if (ia > 0.01) {
    if (ins === 1) insertManual(ctx, t, ia);
    else if (ins === 2) insertTape(ctx, t, ia);
    else if (ins === 3) insertInk(ctx, t, ia);
    else if (ins === 4) insertFinal(ctx, t, ia);
    else if (ins === 5) drawMacro(ctx, t, ia, false);
  }
  if (R.hook > 0.5) {
    const ha = segAlpha(S.flags.hook, t, 0.4);
    if (ha > 0.01) drawMacro(ctx, t, ha, true);
  }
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

  drawOffice(ctx, t, S, R, toS, toY, cam.z);

  const names = S.chars.map((c) => c.name);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PAL[c.pal] || PAL.hero;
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

  const wp = (name, pt) => {
    const c = S._chars[name];
    const hd = S._dbg.hands[name];
    if (!c || !hd) return null;
    const mx = hd.mirror ? -1 : 1;
    return [toS(c.x + pt[0] * mx), toY(c.y + pt[1]), hd.mirror ? Math.PI - (pt[2] || 0) : (pt[2] || 0)];
  };

  // headsets + handsets
  for (const name of ['rookie', 'desiree', 'newhire']) {
    const c = S._chars[name];
    const hd = S._dbg.hands[name];
    if (!c || !hd) continue;
    if (name === 'rookie') {
      const head = wp(name, hd.dbg.head);
      if (R.headset > 0.5 && R.headsetOff < 0.5 && head) {
        drawHeadset(ctx, head[0], head[1], 32 * hd.dbg.s * cam.z, cam.z, toS, toY);
      } else if (R.headsetOff > 0.5) {
        const hr = wp(name, hd.dbg.handR);
        if (hr) drawHandset(ctx, hr[0], hr[1], hr[2], cam.z * 0.8, null), (() => {
          ctx.save();
          ctx.translate(hr[0], hr[1]);
          ctx.rotate(hr[2]);
          ctx.strokeStyle = '#0d1118';
          ctx.lineWidth = Math.max(1.4, 4 * cam.z);
          ctx.beginPath();
          ctx.arc(hr[0], hr[1], 14 * cam.z, -Math.PI * 0.9, Math.PI * 0.25);
          ctx.stroke();
          ctx.restore();
        })();
      }
    }
    if (c.pose.name === 'phone' || c.pose.name === 'phoneL') { // (phoneL kept for rig compat)
      const hand = wp(name, c.mirror ? hd.dbg.handL : hd.dbg.handR);
      const ph = name === 'rookie' ? PHONE_A : PHONE_B;
      if (hand && Math.abs(c.x - (ph.x0 + ph.x1) / 2) < 260) {
        drawHandset(ctx, hand[0], hand[1], hand[2] + (c.mirror ? Math.PI : 0), cam.z, [toS(ph.x0 + 16), toY(738)]);
      }
    }
  }

  // a second tape — found behind desk 14 — in the new hire's hands
  const nh = S._chars.newhire, hNh = S._dbg.hands.newhire;
  if (nh && hNh && t > 322 && t < 333 && nh.pose.name.startsWith('holdTape')) {
    const a2 = wp('newhire', hNh.dbg.handL), b2 = wp('newhire', hNh.dbg.handR);
    if (a2 && b2) drawCassette(ctx, (a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2 - 4, 0.1, cam.z);
  }

  // the cassette: super carries it, hands it over, it lands on the rookie's desk
  const sup = S._chars.super, rok = S._chars.rookie;
  const hSup = S._dbg.hands.super, hRok = S._dbg.hands.rookie;
  if (sup && hSup && rok && hRok) {
    let pos = null;
    if (t >= 92 && t < 105) pos = wp('super', hSup.dbg.handR);
    else if (t >= 105 && t < 110) pos = wp('super', hSup.dbg.handL);
    else if (t >= 110 && t < 112) {
      const a2 = wp('super', hSup.dbg.handL), b2 = wp('rookie', hRok.dbg.handR);
      const p = clamp((t - 110) / 2, 0, 1);
      if (a2 && b2) pos = [lerp(a2[0], b2[0], p), lerp(a2[1], b2[1], p), lerp(a2[2], b2[2], p)];
    } else if (t >= 112 && t < 115) pos = wp('rookie', hRok.dbg.handR);
    else if (t >= 115 && t < 117) {
      const a3 = wp('rookie', hRok.dbg.handR), p2 = clamp((t - 115) / 2, 0, 1);
      pos = [lerp(a3[0], toS(582), p2), lerp(a3[1], toY(744), p2), 0.06];
    } else if (t >= 117) pos = [toS(582), toY(744), 0.06];
    if (pos) drawCassette(ctx, pos[0], pos[1], pos[2], cam.z);
  }
}

// ── frame composer ──
function renderFrame(ctx, t, S) {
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
  ctx.fillStyle = '#020304';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  const day = R.day > 0.5, emerg = R.emergency > 0.5;
  ctx.fillStyle = day ? 'rgba(70,74,78,0.10)' : emerg ? 'rgba(3,5,10,0.52)' : 'rgba(5,8,14,0.34)';
  ctx.fillRect(0, 0, W, H);
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(210,225,235,0.04)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(2,3,6,${day ? 0.42 : 0.52})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawEmissives(ctx, t, S, R);
  drawUI(ctx, t, S, R);
  drawInserts(ctx, t, S, R);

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
      ctx.fillStyle = `rgba(150,200,160,${0.05 * amt})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,250,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flicker' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      const fl = Math.sin(p * Math.PI) * f.a * (Math.sin(t * 60) > 0 ? 1 : 0.3);
      ctx.fillStyle = `rgba(2,4,8,${clamp(fl, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      const red = c.col === '#d93434';
      const col = c.col || '#cfd4c9';
      const up = c.txt.toUpperCase();
      const fs = 40, tr = 4, rise = (1 - clamp((t - c.t) / 0.4, 0, 1)) * 14;
      ctx.font = `bold ${fs}px Arial`;
      const tw = trackedWidth(ctx, up, tr);
      const by = 1006 + rise;
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#010203';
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
  for (const ch0 of S.chapters || []) {
    const ch = Array.isArray(ch0) ? { t: ch0[0], txt: ch0[1], sub: ch0[2], d: ch0[3], red: ch0[4], noHead: ch0[5] } : ch0;
    if (t >= ch.t && t < ch.t + (ch.d || 3.4)) {
      const p = clamp((t - ch.t) / 0.5, 0, 1);
      const out = clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1);
      ctx.fillStyle = ch.noHead ? `rgba(2,3,4,${0.94 * Math.min(1, p * 1.6) * out})` : `rgba(2,3,4,${0.55 * p * out})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = p;
      const red = !!ch.red;
      let fs = ch.noHead ? 74 : 58;
      const tr = 6;
      ctx.font = `bold ${fs}px Arial`;
      const up = ch.txt.toUpperCase();
      while (fs > 30 && trackedWidth(ctx, up, tr) > W * 0.88) { fs -= 3; ctx.font = `bold ${fs}px Arial`; }
      ctx.shadowColor = red ? 'rgba(217,52,52,0.85)' : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = red ? 26 : 14;
      ctx.fillStyle = red ? '#d93434' : '#e5e0d1';
      tracked(ctx, up, 960, ch.noHead ? 512 : 462, tr);
      ctx.shadowBlur = 0;
      if (red) {
        ctx.fillStyle = '#d93434';
        ctx.fillRect(930, (ch.noHead ? 540 : 490), 60, 4);
      }
      if (ch.sub) {
        let fs2 = 30, tr2 = 5;
        ctx.font = `${fs2}px Arial`;
        const up2 = ch.sub.toUpperCase();
        while (fs2 > 18 && trackedWidth(ctx, up2, tr2) > W * 0.88) { fs2 -= 2; ctx.font = `${fs2}px Arial`; }
        ctx.fillStyle = '#8d968f';
        tracked(ctx, up2, 960, ch.noHead ? 580 : 528, tr2);
      }
      ctx.globalAlpha = 1;
    }
  }
  if (R.black > 0.5) { ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H); }
  for (const f of S.fx || []) {
    if (f.type === 'iris' && t >= f.t && t < f.t + f.d) {
      const p = f.close ? clamp((t - f.t) / f.d, 0, 1) : 1 - clamp((t - f.t) / f.d, 0, 1);
      const rr2 = p * 1300;
      ctx.fillStyle = '#020304';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(960, 540, Math.max(1, rr2), 0, TAU, true);
      ctx.fill('evenodd');
    }
  }
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
