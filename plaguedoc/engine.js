// ═══════════════════════════════════════════════════════════════════════════
// THE PLAGUE DOCTOR DVD — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
// Worlds (one camera axis via S.shots):
//   apartment x 300-1800 — couch 560-900 (seat 792), TV 1150-1420 (screen
//   620-780), mail mat 1500, door 1620-1690, dim hanging bulb at 900.
//   asylum footage x 2200-4200 — corridor, doors, wheelchair, the doctor.
//   street ~3000 — his own building door (the footage leaks).
// The TV is the light source and the trap: full-frame footage flashes for the
// hidden photographs, the street cut, and the final selfie.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL,
} = require('./rig.js');

const TV = { x: 1150, y: 608, w: 290, h: 184 };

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

// ── the plague doctor mask; watcher pose drawn inside the left lens ──
function drawMask(ctx, cx, cy, s, watcher, t) {
  ctx.save();
  ctx.fillStyle = '#191b20';
  ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.44, s * 0.62, s * 0.1, 0, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.34, cy - s * 0.46);
  ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 1.04, cx, cy - s * 1.06);
  ctx.quadraticCurveTo(cx + s * 0.3, cy - s * 1.04, cx + s * 0.34, cy - s * 0.46);
  ctx.closePath(); ctx.fill();
  const mg = ctx.createLinearGradient(cx - s * 0.4, cy, cx + s * 0.4, cy);
  mg.addColorStop(0, '#948d7d'); mg.addColorStop(0.45, '#c2bcac'); mg.addColorStop(1, '#6f6a5d');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.02, s * 0.4, s * 0.52, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#111318'; ctx.lineWidth = Math.max(1.5, s * 0.012); ctx.stroke();
  ctx.fillStyle = '#a49d8d';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.16, cy + s * 0.2);
  ctx.quadraticCurveTo(cx + s * 0.04, cy + s * 0.66, cx + s * 0.34, cy + s * 0.84);
  ctx.quadraticCurveTo(cx + s * 0.16, cy + s * 0.42, cx + s * 0.2, cy + s * 0.18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#111318'; ctx.stroke();
  for (const ex of [cx - s * 0.17, cx + s * 0.13]) {
    ctx.fillStyle = '#07090c';
    ctx.beginPath(); ctx.arc(ex, cy - s * 0.12, s * 0.115, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#23262c'; ctx.lineWidth = Math.max(1, s * 0.008); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,210,235,0.22)';
    ctx.beginPath(); ctx.arc(ex, cy - s * 0.12, s * 0.075, -2.4, -1.1); ctx.stroke();
  }
  if (watcher) {
    const lx = cx - s * 0.17, ly = cy - s * 0.12, lr = s * 0.115;
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, lr * 0.96, 0, TAU); ctx.clip();
    ctx.fillStyle = 'rgba(16,20,26,0.9)'; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    ctx.translate(lx, ly + lr * 0.9);
    const sc = (lr * 1.8) / 300;
    ctx.scale(sc, sc);
    drawStick(ctx, watcher.st, watcher.pose, PAL.hero, t);
    ctx.restore();
    ctx.strokeStyle = 'rgba(190,210,235,0.18)';
    ctx.lineWidth = Math.max(1, s * 0.006);
    ctx.beginPath(); ctx.arc(lx, ly, lr * 0.96, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// ── plague doctor head overlay (hat + bone beaked mask, glued to rig head) ──
function drawDoctorHead(ctx, hx, hy, dir, s) {
  ctx.fillStyle = '#14161b';
  ctx.beginPath(); ctx.ellipse(hx, hy - 24 * s, 46 * s, 7 * s, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx, hy - 36 * s, 24 * s, 15 * s, 0, 0, TAU); ctx.fill();
  const mg = ctx.createLinearGradient(hx - 26 * s, hy, hx + 26 * s, hy);
  mg.addColorStop(0, '#8f8a7b'); mg.addColorStop(0.45, '#b5af9f'); mg.addColorStop(1, '#6c675a');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.ellipse(hx, hy + 4 * s, 24 * s, 28 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#0d0f13'; ctx.lineWidth = 2 * s; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - dir * 12 * s, hy + 8 * s);
  ctx.quadraticCurveTo(hx - dir * 40 * s, hy + 14 * s, hx - dir * 58 * s, hy + 34 * s);
  ctx.quadraticCurveTo(hx - dir * 30 * s, hy + 22 * s, hx - dir * 8 * s, hy + 22 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const ex of [hx - dir * 11 * s, hx + dir * 11 * s]) {
    ctx.fillStyle = '#06080b';
    ctx.beginPath(); ctx.arc(ex, hy - 6 * s, 7 * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(190,210,235,0.25)'; ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.arc(ex, hy - 6 * s, 4.5 * s, -2.4, -1.1); ctx.stroke();
  }
}

// ── asylum corridor (drawn full-frame or inside the TV via transform) ──
function drawCorridor(ctx, t, toS, toY, z, docVis, doctor) {
  ctx.fillStyle = '#0d1016'; ctx.fillRect(toS(2200), toY(CEIL), 2000 * z, (GY - CEIL) * z);
  ctx.fillStyle = '#07090c'; ctx.fillRect(toS(2200), toY(GY), 2000 * z, 600 * z);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(2200), toY(GY)); ctx.lineTo(toS(4200), toY(GY)); ctx.stroke();
  ctx.fillStyle = '#0a0d12';
  for (const dx of [2500, 2760, 3020, 3350, 3900]) ctx.fillRect(toS(dx), toY(880), 130 * z, (GY - 570) * z);
  ctx.strokeStyle = '#161b22'; ctx.lineWidth = 2 * z;
  for (const dx of [2500, 2760, 3020, 3350, 3900]) ctx.strokeRect(toS(dx), toY(880), 130 * z, (GY - 570) * z);
  const fl = 0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 7.3);
  ctx.fillStyle = `rgba(210,225,235,${0.5 * fl})`;
  ctx.fillRect(toS(3500), toY(500), 220 * z, 6 * z);
  const tg = ctx.createRadialGradient(toS(3610), toY(560), 4, toS(3610), toY(560), 420 * z);
  tg.addColorStop(0, `rgba(200,215,230,${0.12 * fl})`); tg.addColorStop(1, 'rgba(200,215,230,0)');
  ctx.fillStyle = tg; ctx.fillRect(toS(2200), toY(CEIL), 2000 * z, 600 * z);
  ctx.strokeStyle = '#181d24'; ctx.lineWidth = 3.5 * z;
  ctx.beginPath(); ctx.arc(toS(2660), toY(806), 36 * z, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(toS(2740), toY(812), 24 * z, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(2660), toY(842)); ctx.lineTo(toS(2688), toY(760));
  ctx.lineTo(toS(2748), toY(756)); ctx.stroke();
  if (docVis && doctor) {
    ctx.save();
    ctx.translate(toS(doctor.x), toY(doctor.y));
    ctx.scale(z, z);
    const dbg = drawStick(ctx, doctor, doctor.pose, PAL.drowned, t);
    if (dbg && dbg.head) {
      const dir = doctor.vx != null && doctor.vx < 0 ? -1 : 1;
      drawDoctorHead(ctx, dbg.head[0], dbg.head[1], dir, (doctor.h || 300) / 300);
    }
    ctx.restore();
  }
}

// ── street clip: his own building door ──
function drawStreet(ctx, t, toS, toY, z) {
  ctx.fillStyle = '#1e242e'; ctx.fillRect(toS(2400), toY(CEIL), 1400 * z, (GY - CEIL) * z);
  ctx.fillStyle = '#10141a'; ctx.fillRect(toS(2400), toY(GY), 1400 * z, 600 * z);
  ctx.strokeStyle = 'rgba(200,215,235,0.08)'; ctx.lineWidth = 2 * z;
  for (const bx of [2500, 3300]) {
    ctx.beginPath(); ctx.moveTo(toS(bx), toY(CEIL)); ctx.lineTo(toS(bx), toY(GY)); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200,215,235,0.08)';
  for (const wy of [640, 700, 760]) {
    ctx.fillRect(toS(2560), toY(wy), 60 * z, 44 * z);
    ctx.fillRect(toS(3360), toY(wy), 60 * z, 44 * z);
  }
  const dx = toS(2980), dw = 68 * z, dy = toY(880), dh = toY(570) - toY(880);
  ctx.fillStyle = '#3a2e1c'; ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = '#1c1610'; ctx.lineWidth = 2.4;
  ctx.strokeRect(dx, dy, dw, dh);
  ctx.fillStyle = '#5a4a2c'; ctx.fillRect(dx + dw * 0.78, dy + dh * 0.48, dw * 0.1, 7 * z);
  ctx.strokeStyle = '#241d16'; ctx.lineWidth = 4 * z;
  ctx.strokeRect(dx - 4 * z, dy - 4 * z, dw + 8 * z, dh + 4 * z);
  const lg = ctx.createRadialGradient(toS(3120), toY(500), 4, toS(3120), toY(500), 320 * z);
  lg.addColorStop(0, 'rgba(210,218,196,0.32)'); lg.addColorStop(1, 'rgba(210,218,196,0)');
  ctx.fillStyle = lg; ctx.fillRect(toS(2400), toY(CEIL), 1400 * z, 700 * z);
  ctx.fillStyle = 'rgba(235,238,222,0.85)';
  ctx.beginPath(); ctx.ellipse(toS(3120), toY(505), 9 * z, 5 * z, 0, 0, TAU); ctx.fill();
  const pg = ctx.createRadialGradient(toS(3120), toY(880), 4, toS(3120), toY(880), 150 * z);
  pg.addColorStop(0, 'rgba(205,212,190,0.12)'); pg.addColorStop(1, 'rgba(205,212,190,0)');
  ctx.fillStyle = pg; ctx.fillRect(toS(2900), toY(880), 440 * z, 120 * z);
}

// ── hidden photograph panel (full-frame) ──
const PHOTOS = [
  { name: 'D. HOLT', year: 'MISSING · 2019', hgt: 1.0 },
  { name: 'M. VANCE', year: 'MISSING · 2021', hgt: 0.92 },
  { name: 'K. OYELARAN', year: 'MISSING · 2023', hgt: 0.78 },
];
function drawPhotoPanel(ctx, t, idx) {
  const p = PHOTOS[idx - 1] || PHOTOS[0];
  const rnd = mulberry32(Math.floor(t * 30) * 71 + idx * 13);
  ctx.fillStyle = '#0a0c0f'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = `rgba(180,190,200,${0.015 + rnd() * 0.02})`;
    ctx.fillRect(rnd() * W, rnd() * H, 3, 3);
  }
  const cx = 960, baseY = 800, hgt = 430 * p.hgt;
  ctx.fillStyle = '#2e353d';
  ctx.beginPath(); ctx.arc(cx, baseY - hgt * 0.82, hgt * 0.13, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - hgt * 0.3, baseY);
  ctx.quadraticCurveTo(cx - hgt * 0.26, baseY - hgt * 0.6, cx - hgt * 0.12, baseY - hgt * 0.66);
  ctx.lineTo(cx + hgt * 0.12, baseY - hgt * 0.66);
  ctx.quadraticCurveTo(cx + hgt * 0.26, baseY - hgt * 0.6, cx + hgt * 0.3, baseY);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Arial';
  ctx.shadowColor = '#d93434'; ctx.shadowBlur = 22;
  ctx.fillStyle = '#d93434';
  tracked(ctx, 'MISSING', 960, 210, 12);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 62px Arial';
  ctx.fillStyle = '#cfc9b8';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 10;
  tracked(ctx, p.name, 960, 282, 3);
  ctx.font = '28px Arial'; ctx.fillStyle = '#79828d';
  tracked(ctx, p.year, 960, 330, 5);
  ctx.shadowBlur = 0;
  ctx.font = '19px Arial'; ctx.fillStyle = '#5a626d';
  tracked(ctx, 'PHOTOGRAPH RECOVERED FROM THE AUDIO TRACK', 960, 1006, 2);
}

// ── apartment ──
function drawApartment(ctx, t, S, R, toS, toY, z) {
  ctx.fillStyle = '#0c0f15'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  ctx.strokeStyle = 'rgba(255,255,255,0.03)'; ctx.lineWidth = 2;
  for (const sx of [500, 1100, 1550]) {
    ctx.beginPath(); ctx.moveTo(toS(sx), toY(CEIL)); ctx.lineTo(toS(sx), toY(GY)); ctx.stroke();
  }
  ctx.strokeStyle = '#0a0d11'; ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(toS(900), toY(CEIL)); ctx.lineTo(toS(900), toY(585)); ctx.stroke();
  ctx.fillStyle = 'rgba(255,244,218,0.85)';
  ctx.beginPath(); ctx.arc(toS(900), toY(595), 6 * z, 0, TAU); ctx.fill();
  const bg = ctx.createRadialGradient(toS(900), toY(600), 4, toS(900), toY(600), 260 * z);
  bg.addColorStop(0, 'rgba(255,240,210,0.16)'); bg.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#10141b'; ctx.fillRect(toS(1440), toY(878), 200 * z, 6 * z);
  if (R.envelope > 0.5) {
    ctx.fillStyle = 'rgba(210,204,186,0.75)';
    ctx.fillRect(toS(1500), toY(874), 54 * z, 34 * z);
    ctx.strokeStyle = '#0a0906'; ctx.lineWidth = 1.6;
    ctx.strokeRect(toS(1500), toY(874), 54 * z, 34 * z);
  }
  if (R.envelope2 > 0.5) {
    const slide = clamp((t - 330) / 0.8, 0, 1);
    ctx.fillStyle = 'rgba(214,208,190,0.82)';
    ctx.fillRect(toS(1568 + 26 * (1 - slide)), toY(872), 54 * z, 34 * z);
    ctx.strokeStyle = '#0a0906'; ctx.lineWidth = 1.6;
    ctx.strokeRect(toS(1568 + 26 * (1 - slide)), toY(872), 54 * z, 34 * z);
  }

  ctx.fillStyle = '#131920';
  ctx.fillRect(toS(560), toY(806), 340 * z, 74 * z);
  ctx.fillRect(toS(560), toY(700), 26 * z, 180 * z);
  ctx.fillRect(toS(540), toY(806), 360 * z, 14 * z);
  ctx.fillRect(toS(884), toY(712), 16 * z, 168 * z);

  ctx.fillStyle = '#0f1319'; ctx.fillRect(toS(1120), toY(792), 330 * z, 88 * z);
  ctx.fillStyle = '#161b22'; ctx.fillRect(toS(TV.x - 12), toY(TV.y - 12), (TV.w + 24) * z, (TV.h + 24) * z);
  ctx.fillStyle = '#020304'; ctx.fillRect(toS(TV.x), toY(TV.y), TV.w * z, TV.h * z);
  ctx.strokeStyle = '#0a0d12'; ctx.lineWidth = 2;
  ctx.strokeRect(toS(TV.x), toY(TV.y), TV.w * z, TV.h * z);

  const dx = toS(1620), dw = 70 * z, dy = toY(880), dh = toY(560) - toY(880);
  ctx.fillStyle = '#100d09'; ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = '#060504'; ctx.lineWidth = 2.4;
  ctx.strokeRect(dx, dy, dw, dh);
  ctx.fillStyle = '#1c1710'; ctx.fillRect(dx + dw * 0.76, dy + dh * 0.48, dw * 0.1, 7 * z);
}

// ── content inside the TV screen (clip + mini camera on the asylum) ──
function drawTVContent(ctx, t, S, R, toS, toY, z) {
  const sx = toS(TV.x), sy = toY(TV.y), sw = TV.w * z, sh = TV.h * z;
  if (R.tvOn < 0.5) {
    ctx.fillStyle = '#050608'; ctx.fillRect(sx, sy, sw, sh);
    return;
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
  if (R.tvSelfie > 0.5) {
    const rnd = mulberry32(Math.floor(t * 30) * 83 + 5);
    ctx.fillStyle = '#050608'; ctx.fillRect(sx, sy, sw, sh);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(170,185,200,${0.02 + rnd() * 0.03})`;
      ctx.fillRect(sx + rnd() * sw, sy + rnd() * sh, 2, 2);
    }
    if (S._chars && S._chars.hero) {
      const h = S._chars.hero;
      drawMask(ctx, sx + sw * 0.5, sy + sh * 0.56, sh * 1.06,
        { st: { h: 280, speed: h.speed, gaitPh: h.gaitPh, tremble: h.tremble, seed: h.seed }, pose: h.pose }, t);
    }
  } else if (R.streetCut > 0.5) {
    const mz = sh / 560;
    const mcx = 3020;
    const toM = (wx) => (wx - mcx) * mz + sx + sw * 0.5;
    const toMY = (wy) => (wy - 680) * mz + sy + sh * 0.5;
    drawStreet(ctx, t, toM, toMY, mz);
  } else {
    const doc = S._chars ? S._chars.doctor : null;
    const docX = doc ? doc.x : 3820;
    const mz = sh / 620;
    const mcx = docX + 190;
    const toM = (wx) => (wx - mcx) * mz + sx + sw * 0.5;
    const toMY = (wy) => (wy - 690) * mz + sy + sh * 0.52;
    drawCorridor(ctx, t, toM, toMY, mz, !!doc, doc);
  }
  const rnd2 = mulberry32(Math.floor(t * 30) * 97 + 3);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(190,205,220,${0.02 + rnd2() * 0.035})`;
    ctx.fillRect(sx + rnd2() * sw, sy + rnd2() * sh, 2 + rnd2() * 14, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let yy = sy; yy < sy + sh; yy += 4) ctx.fillRect(sx, yy, sw, 1.5);
  ctx.font = `${Math.max(9, 12 * z)}px Arial`;
  ctx.fillStyle = 'rgba(200,210,220,0.75)';
  ctx.textAlign = 'left';
  const secs = Math.floor(t * 7) % 60, mins = Math.floor(t * 7 / 60) % 60;
  ctx.fillText(`PLAY ▶ 00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, sx + 8 * z, sy + 16 * z);
  ctx.restore();
}

// ── full-frame footage moments ──
function drawFootageFull(ctx, t, S, R, toS, toY, z, doctor) {
  const rnd = mulberry32(Math.floor(t * 30) * 41 + 7);
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(170,185,200,${0.015 + rnd() * 0.025})`;
    ctx.fillRect(rnd() * W, rnd() * H, 3, 3);
  }
  if (R.selfie > 0.5) {
    if (S._chars && S._chars.hero) {
      const h = S._chars.hero;
      drawMask(ctx, 960, 570, 620,
        { st: { h: 280, speed: h.speed, gaitPh: h.gaitPh, tremble: h.tremble, seed: h.seed }, pose: h.pose }, t);
    }
    ctx.textAlign = 'center';
    ctx.font = '20px Arial'; ctx.fillStyle = '#5a626d';
    ctx.fillText('final frame · photograph recovered from the audio track', 960, 1006);
  } else if (R.streetCut > 0.5) {
    drawStreet(ctx, t, toS, toY, z);
    ctx.fillStyle = 'rgba(160,175,195,0.05)';
    ctx.fillRect(0, 0, W, H);
  } else if (R.photo > 0.5) {
    drawPhotoPanel(ctx, t, Math.round(R.photo));
  } else if (doctor) {
    drawCorridor(ctx, t, toS, toY, z, false, null);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let yy = 0; yy < H; yy += 5) ctx.fillRect(0, yy, W, 1.6);
  ctx.strokeStyle = '#0a0c10'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);
}

// ── props glue to the rig's hand debug points ──
function drawProps(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.hero : null;
  const hv = S._dbg && S._dbg.hands ? S._dbg.hands.hero : null;
  if (v && hv && t > 21.7 && t < 24.5 && v.pose.name === 'reachR') {
    const rx = toS(v.x + hv.handR[0]), ry = toY(v.y + hv.handR[1]);
    ctx.fillStyle = 'rgba(190,200,215,0.8)';
    ctx.beginPath(); ctx.ellipse(rx, ry, 13 * z, 13 * z, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0a0c10';
    ctx.beginPath(); ctx.ellipse(rx, ry, 4 * z, 4 * z, 0.4, 0, TAU); ctx.fill();
  }
}

// ── world switch + camera + character drawing ──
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

  const inFootage = cam.cx > 2000 || R.footageFull > 0.5;
  if (!inFootage) {
    drawApartment(ctx, t, S, R, toS, toY, cam.z);
    drawTVContent(ctx, t, S, R, toS, toY, cam.z);
  } else {
    drawFootageFull(ctx, t, S, R, toS, toY, cam.z, S._chars.doctor);
  }

  const names = Object.keys(S.chars);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PAL[c.pal] || PAL.hero;
    if (name === 'hero' && inFootage) continue;
    if (name === 'doctor' && (!inFootage || R.streetCut > 0.5 || R.photo > 0.5 || R.selfie > 0.5)) continue;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    if (name === 'doctor' && dbg && dbg.head) {
      const dir = c.vx != null && c.vx < 0 ? -1 : 1;
      drawDoctorHead(ctx, dbg.head[0], dbg.head[1], dir, (c.h || 300) / 300);
    }
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }
  drawProps(ctx, t, S, R, toS, toY, cam.z);
}

// ── frame composer ──
function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = { scene: kfStep(S.scene, t, 0) };
  for (const key of Object.keys(S.flags || {})) R[key] = kfVal(S.flags[key], t, 0);

  const chars = {};
  for (const name of Object.keys(S.chars)) {
    const c = S.chars[name];
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    const x = kfValSmooth(c.xk, t, c.x0 || 0);
    const y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const px = kfValSmooth(c.xk, t - 0.05, x), py = kfValSmooth(c.yk, t - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = require('./rig.js').gaitPhase(c, S.duration, S.fps || 30);
    chars[name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: require('./rig.js').gaitPhAt(c._gp, t),
      pose: poseAt(c.kfs, t),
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
  ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  ctx.fillStyle = 'rgba(5,8,14,0.16)'; ctx.fillRect(0, 0, W, H);
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(210,225,235,0.04)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,6,0.52)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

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
      ctx.fillStyle = `rgba(150,200,160,${0.05 * amt})`; ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,250,${clamp(f.a * (1 - p), 0, 1)})`;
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
