'use strict';
// ============================================================
// EPISODE 1 — scenes s5–s9 (fog, sunset watch, earthquake, Kate, close)
// ============================================================
const kit = require('./kit.js');
const {
  TAU, W, H, clamp, lerp, ramp, bump, mulberry32, PAL, mixC, txt, txtW,
  numReveal, panel, sourceCard, pose, drawPerson, KEEPER_O, KATE_O, CHILD_O,
  faceOf, lensDrum, flame, beamCone, clockDial, fogBank, windStreaks,
} = kit;

function fig(ctx, P) {
  return require('./engine.js')._fig(ctx, P);
}

// ── S5 — fog: the furnace shift ─────────────────────────────────────────
function s5(ctx, u, td, t, S) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a101c'); g.addColorStop(1, '#141d30');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // lighthouse beam swallowed by fog
  const tx = 350, ty = 300;
  ctx.fillStyle = '#1a2334';
  ctx.beginPath(); ctx.moveTo(tx - 90, 940); ctx.lineTo(tx - 40, 220); ctx.lineTo(tx + 40, 220); ctx.lineTo(tx + 90, 940); ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 60, 160, 120, 66);
  flame(ctx, tx, 190, 16, t, 1);
  const beamA = 0.3 * (1 - ramp(u, 0.04, 0.14));
  if (beamA > 0.01) beamCone(ctx, tx, 190, -0.35 + 0.5 * Math.sin(t * 0.9), 1700, 130, beamA);
  fogBank(ctx, t, 0.4 + 0.5 * ramp(u, 0.02, 0.12), 480);
  txt(ctx, 'IN FOG, THE STATION NEEDS SOUND', 1180, 240, 40, 'rgba(214,210,196,0.8)');
  // fog-signal building + boiler
  const bA = ramp(u, 0.12, 0.17);
  if (bA > 0) {
    ctx.save(); ctx.globalAlpha = bA;
    ctx.fillStyle = '#232b3d'; ctx.fillRect(980, 640, 620, 300);
    ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 5; ctx.strokeRect(980, 640, 620, 300);
    ctx.fillStyle = '#12161f'; ctx.fillRect(1060, 760, 90, 180);
    ctx.fillRect(1160, 760, 90, 180);
    const gl = 0.5 + 0.3 * Math.sin(t * 6);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(1105, 940, 10, 1105, 940, 150);
    gg.addColorStop(0, `rgba(255,120,40,${0.5 * gl})`); gg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gg; ctx.fillRect(955, 790, 300, 150);
    ctx.restore();
    // steam pistons
    for (const px of [1330, 1450]) {
      const cy = 800 + 26 * Math.sin(t * 7 + px);
      ctx.fillStyle = '#39445c'; ctx.fillRect(px - 26, 760, 52, 120);
      ctx.fillStyle = '#8b97a6'; ctx.fillRect(px - 12, cy - 20, 24, 44);
      ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(px - 26, 760, 52, 120);
    }
    // steam
    const r = mulberry32(Math.floor(t * 8));
    ctx.fillStyle = 'rgba(180,196,220,0.16)';
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.5 + i * 0.2) % 1;
      ctx.beginPath(); ctx.arc(1400 + Math.sin(p * 8 + i) * 40, 700 - p * 220, 16 + p * 60, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // coal counters
  if (u > 0.24) {
    numReveal(ctx, '140 LB / HOUR', 'COAL FOR THE BOILER', 420, 300, 80, ramp(u, 0.24, 0.28), td);
    if (u > 0.4) numReveal(ctx, '3,360 LB / 24 H', '\u2248 1.68 TONS A DAY', 420, 560, 66, ramp(u, 0.4, 0.45), td);
    const pile = 24 + Math.floor(10 * Math.sin(t * 2));
    ctx.fillStyle = '#12161f';
    ctx.beginPath(); ctx.moveTo(280, 940); ctx.lineTo(340 + (u > 0.4 ? 60 : 0), 830); ctx.lineTo(420, 940); ctx.closePath(); ctx.fill();
    txt(ctx, 'COAL', 370, 975, 24, 'rgba(214,210,196,0.5)');
  }
  // lever pull
  if (u > 0.1 && u < 0.2) {
    const lx = 760, ly = 690, an = lerp(-0.7, 0.7, ramp(u, 0.13, 0.18));
    ctx.strokeStyle = '#8b97a6'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.sin(an) * 130, ly - Math.cos(an) * 130); ctx.stroke();
    ctx.fillStyle = PAL.rust; ctx.beginPath(); ctx.arc(lx + Math.sin(an) * 130, ly - Math.cos(an) * 130, 16, 0, TAU); ctx.fill();
    fig(ctx, { name: 'keeper', x: lx + 190, y: 880, pose: pose('lever', { headTurn: -0.3 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, noStep: true, seed: 7 });
    txt(ctx, 'STEAM FOG SIGNAL \u2014 ENGAGED', 1100, 590, 30, 'rgba(214,210,196,0.7)');
  } else if (u >= 0.2 && u < 0.56) {
    fig(ctx, { name: 'keeper', x: 1650, y: 980, pose: pose('stand', { lean: 0.1 + 0.05 * Math.sin(t * 3) }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, tool: 'shovel', noStep: true, seed: 7 });
  }
  // wind + crawl
  if (u > 0.52) {
    windStreaks(ctx, t, 0.7, -1);
    txt(ctx, '60 MPH COMMON', 420, 760, 34, 'rgba(214,210,196,0.7)');
    txt(ctx, '133 MPH RECORDED', 420, 812, 34, PAL.rust);
    if (u < 0.62) {
      const bend = ramp(u, 0.52, 0.6);
      fig(ctx, { name: 'keeper', x: 1300, y: 980, pose: pose('walk', { lean: 0.06 + 0.55 * bend, crouch: 0.1 * bend }), face: faceOf(t, { psi: 0 }), o: KEEPER_O, t, speed: 40 + 60 * bend, gaitPh: td * 6, seed: 7 });
    } else {
      fig(ctx, { name: 'keeper', x: 1300 - 30 * (u - 0.62), y: 990, pose: pose('pick', { lean: 0.55, crouch: 0.6, headTurn: 0.1 }), face: faceOf(t, { psi: 0 }), o: KEEPER_O, t, noStep: true, seed: 7 });
      txt(ctx, 'HANDS AND KNEES BETWEEN BUILDINGS', 1300, 1050, 26, 'rgba(214,210,196,0.6)');
    }
  }
  // 2 AM cog break → switch sirens
  if (u > 0.7) {
    const a = ramp(u, 0.7, 0.74);
    ctx.save(); ctx.globalAlpha = a;
    clockDial(ctx, 340, 200, 110, 8.33 / 24, null, { t });
    txt(ctx, '02:00', 340, 350, 34, PAL.rust);
    const bx = 900, by = 480;
    ctx.save(); ctx.translate(bx, by);
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 70, 0.3, 5.4); ctx.stroke();
    ctx.strokeStyle = PAL.rust; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(70 * Math.cos(0.9), 70 * Math.sin(0.9)); ctx.lineTo(110 * Math.cos(0.9) + 26, 110 * Math.sin(0.9) - 18); ctx.stroke();
    ctx.restore();
    txt(ctx, 'COG BROKEN \u2014 SWITCH TO THE SECOND SIREN', 900, 610, 30, PAL.cream);
    ctx.restore();
    if (u > 0.74 && u < 0.78) require('./engine.js')._shake(5);
    // N→S lever
    if (u > 0.8) {
      const an = lerp(-0.6, 0.6, ramp(u, 0.8, 0.85));
      const lx = 1450, ly = 700;
      ctx.strokeStyle = '#8b97a6'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.sin(an) * 120, ly - Math.cos(an) * 120); ctx.stroke();
      txt(ctx, 'N', lx - 60, ly + 40, 30, 'rgba(214,210,196,0.6)');
      txt(ctx, 'S', lx + 60, ly + 40, 30, PAL.rust);
      fig(ctx, { name: 'keeper2', x: lx + 170, y: 880, pose: pose('lever', { headTurn: -0.3 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t: t + 5, noStep: true, seed: 13 });
    }
  }
  sourceCard(ctx, 'NPS: Historic Point Reyes Lighthouse \u00b7 1888 Log', bump(u, 0.9, 0.995, 0.04));
}

// ── S6 — sunset: start the machine again ────────────────────────────────
function s6(ctx, u, td, t, S) {
  // dusk sky
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixC('#2a2440', '#0a0e1c', ramp(u, 0.3, 0.8)));
  g.addColorStop(1, mixC('#c96a3a', '#101a2c', ramp(u, 0.25, 0.7)));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sy = lerp(620, 760, ramp(u, 0, 0.4));
  if (u < 0.45) {
    const gg = ctx.createRadialGradient(320, sy, 20, 320, sy, 360);
    gg.addColorStop(0, 'rgba(255,157,74,0.55)'); gg.addColorStop(1, 'rgba(255,157,74,0)');
    ctx.fillStyle = gg; ctx.fillRect(0, sy - 360, 680, 720);
    ctx.fillStyle = '#ffca7a'; ctx.beginPath(); ctx.arc(320, sy, 96, 0, TAU); ctx.fill();
  }
  if (u > 0.55) {
    const mx = lerp(500, 1500, ramp(u, 0.55, 1)), my = lerp(200, 130, ramp(u, 0.55, 1));
    ctx.save(); ctx.globalAlpha = ramp(u, 0.55, 0.62);
    ctx.fillStyle = '#e8ecf4'; ctx.beginPath(); ctx.arc(mx, my, 54, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(160,170,190,0.5)';
    ctx.beginPath(); ctx.arc(mx - 16, my - 10, 10, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 14, my + 16, 7, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // sea + ships
  ctx.fillStyle = mixC('#3a3550', '#0d1526', ramp(u, 0.25, 0.65));
  ctx.fillRect(0, 700, W, H - 700);
  for (const [sx, ss2] of [[900, 1], [1250, 0.8], [1560, 1.1]]) {
    const yb = 720 + ss2 * 14 + Math.sin(t * 0.8 + sx) * 4;
    ctx.fillStyle = '#1c2434';
    ctx.beginPath(); ctx.moveTo(sx - 36 * ss2, yb); ctx.quadraticCurveTo(sx, yb + 15, sx + 36 * ss2, yb); ctx.closePath(); ctx.fill();
    ctx.fillRect(sx - 2, yb - 46 * ss2, 3.5, 46 * ss2);
    if (u > 0.32) {
      ctx.fillStyle = 'rgba(255,232,180,0.85)';
      ctx.beginPath(); ctx.arc(sx - 2, yb - 49 * ss2, 2.6, 0, TAU); ctx.fill();
    }
  }
  // lantern room: platform + lens
  const lx = 620, ly = 430;
  ctx.fillStyle = '#232b3d'; ctx.fillRect(lx - 260, ly + 240, 520, 60);
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 5; ctx.strokeRect(lx - 260, ly + 240, 520, 60);
  ctx.fillStyle = '#1c2436'; ctx.fillRect(lx - 150, ly + 300, 300, 340);
  // covers off
  const cov = u < 0.1 ? 1 - ramp(u, 0.04, 0.1) : 0;
  if (cov > 0) {
    ctx.save(); ctx.globalAlpha = cov; ctx.fillStyle = '#3a4256';
    ctx.fillRect(lx - 210, ly - 210, 420, 420);
    ctx.strokeStyle = '#8f8c80'; ctx.lineWidth = 5; ctx.strokeRect(lx - 210, ly - 210, 420, 420);
    ctx.restore();
  }
  // ignite + 24 panels assemble
  const lit = ramp(u, 0.1, 0.16);
  const panels = Math.floor(ramp(u, 0.13, 0.3) * 24.99);
  lensDrum(ctx, lx, ly, 170, t * (TAU / 120) * (u > 0.3 ? 1 : 0.2), panels, { lit, t });
  txt(ctx, `${panels} / 24 PANELS`, lx, ly + 340, 30, 'rgba(214,210,196,0.7)');
  // beam sweep over ships
  if (u > 0.3) beamCone(ctx, lx, ly - 20, Math.sin(t * 1.4) * 0.6 + -0.15, 1500, 120, 0.16 * ramp(u, 0.3, 0.36));
  if (u > 0.34) numReveal(ctx, '6,000-POUND LENS', '1 REVOLUTION / 2 MINUTES', 1380, 260, 58, ramp(u, 0.34, 0.4), td);
  // weight cutaway
  if (u > 0.48 && u < 0.66) {
    const a = bump(u, 0.48, 0.64, 0.03);
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, 1300, 380, 460, 460, 14, 'rgba(10,14,24,0.92)', 'rgba(214,210,196,0.35)', 3);
    txt(ctx, 'GRAVITY DRIVES THE CLOCKWORK', 1530, 430, 26, 'rgba(214,210,196,0.75)');
    ctx.strokeStyle = '#5a6478'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(1400, 470); ctx.lineTo(1400, 470 + 240 * ramp(u, 0.5, 0.62)); ctx.stroke();
    ctx.fillStyle = '#39445c';
    const wy = 470 + 240 * ramp(u, 0.5, 0.62);
    ctx.fillRect(1400 - 40, wy, 80, 80);
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(1560, 640, 44, 0, TAU); ctx.stroke();
    for (let k = 0; k < 8; k++) { const ga = t * 2 + (k / 8) * TAU; ctx.beginPath(); ctx.moveTo(1560 + Math.cos(ga) * 44, 640 + Math.sin(ga) * 44); ctx.lineTo(1560 + Math.cos(ga) * 56, 640 + Math.sin(ga) * 56); ctx.stroke(); }
    ctx.restore();
  }
  // winding ×5 with the moon
  if (u > 0.6 && u < 0.82) {
    const winds = Math.min(5, 1 + Math.floor((u - 0.6) / 0.045));
    numReveal(ctx, `WIND ${winds} / 5`, 'EVERY 2 H 20 MIN ALL NIGHT', 1500, 300, 60, 1, td);
    const cx = 1150, cy = 800;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(td * 2.4);
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 100, 0.4, 5.6); ctx.stroke();
    ctx.restore();
    fig(ctx, { name: 'keeper', x: cx + 220, y: 950, pose: pose('lever', { headTurn: -0.3 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, noStep: true, seed: 7 });
  }
  // wick soot → trim → bright
  if (u > 0.78) {
    const soot = 1 - ramp(u, 0.86, 0.92);
    if (soot > 0.02) {
      ctx.fillStyle = `rgba(30,30,34,${0.5 * soot})`;
      const r = mulberry32(Math.floor(t * 6));
      for (let i = 0; i < 10; i++) { const p = (t * 0.4 + i * 0.1) % 1; ctx.beginPath(); ctx.arc(lx + Math.sin(p * 7 + i) * 30, ly - 60 - p * 260, 12 + p * 34, 0, TAU); ctx.fill(); }
      txt(ctx, 'BURNED WICK \u2192 SOOT ON THE LENS', 620, 860, 30, 'rgba(214,210,196,0.75)');
    }
    if (u > 0.86 && u < 0.94) {
      fig(ctx, { name: 'trimmer', x: 900, y: 700, h: 220, pose: pose('pick', { headTurn: -0.3 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, tool: 'cloth', noStep: true, seed: 17 });
      txt(ctx, 'TRIM EVERY 4 HOURS', 900, 760, 28, 'rgba(214,210,196,0.75)');
    }
    if (u >= 0.94) {
      txt(ctx, '\u201cWickies.\u201d', 620, 880, 96, PAL.amber);
      ctx.fillStyle = '#9fd8a8'; ctx.beginPath(); ctx.arc(880, 866, 10, 0, TAU); ctx.fill();
    }
  }
}

// ── S7 — earthquake ─────────────────────────────────────────────────────
function s7(ctx, u, td, t, S) {
  const shake = (u > 0.2 && u < 0.3) ? 14 : (u > 0.3 && u < 0.42) ? 6 : 0;
  if (shake) require('./engine.js')._shake(shake);
  ctx.fillStyle = '#0d1322'; ctx.fillRect(0, 0, W, H);
  const shift = ramp(u, 0.22, 0.28) * 90;
  ctx.save(); ctx.translate(-shift, 0);
  // lens + track
  const off = ramp(u, 0.3, 0.36) * 46;
  ctx.strokeStyle = '#8f8c80'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(360, 620); ctx.lineTo(1560, 620); ctx.stroke();
  ctx.save(); ctx.translate(960 + off, 470); ctx.rotate(u > 0.3 && u < 0.62 ? 0.16 : 0);
  lensDrum(ctx, 0, 0, 200, t * 0.3 * (u > 0.3 && u < 0.66 ? 0 : 1) + 0.4, 12, { lit: u > 0.7 ? 0.9 : 0.25, t });
  ctx.restore();
  if (u > 0.3 && u < 0.62) txt(ctx, 'LENS OFF ITS TRACK', 960 + off, 760, 40, PAL.rust);
  ctx.restore();
  // crack across the scene
  if (u > 0.2) {
    const cp = ramp(u, 0.2, 0.26);
    ctx.strokeStyle = PAL.rust; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 640);
    for (let x = 0; x <= 1920 * cp; x += 160) ctx.lineTo(x, 640 + ((x / 160) % 2 ? 26 : -22));
    ctx.stroke();
  }
  if (u > 0.22 && u < 0.4) numReveal(ctx, '18 FEET', 'PENINSULA SHIFTED \u00b7 APRIL 18, 1906', 420, 240, 86, ramp(u, 0.22, 0.27), td);
  // keepers push / lift
  if (u > 0.36 && u < 0.78) {
    fig(ctx, { name: 'keeper', x: 1290 + off, y: 900, pose: pose('press', { headTurn: -0.3 }), face: faceOf(t, { psi: 2, fear: 0.4 }), o: KEEPER_O, t, noStep: true, seed: 7 });
    fig(ctx, { name: 'crew2', x: 1620 + off, y: 900, pose: pose('reachR', { headTurn: -0.35 }), face: faceOf(t + 3, { psi: 2 }), o: KEEPER_O, t: t + 3, noStep: true, seed: 13 });
  }
  // timer 00:00 → 13:00
  if (u > 0.32) {
    const m = Math.floor(ramp(u, 0.34, 0.74) * 13), s2 = Math.floor((ramp(u, 0.34, 0.74) * 13 % 1) * 60);
    ctx.save(); ctx.globalAlpha = ramp(u, 0.32, 0.36);
    panel(ctx, 1210, 130, 500, 150, 14, 'rgba(10,14,24,0.92)', 'rgba(214,210,196,0.4)', 3);
    txt(ctx, `LIGHT OFFLINE \u2014 ${String(m).padStart(2, '0')}:${String(s2).padStart(2, '0')}`, 1460, 205, 44, u > 0.72 ? '#9fd8a8' : PAL.rust);
    ctx.restore();
    if (u > 0.74) numReveal(ctx, 'ONLY 13 MINUTES OFFLINE', 'REPAIRED AND RESTORED THE SAME DAY', 960, 940, 62, ramp(u, 0.76, 0.82), td);
  }
  if (u > 0.7) {
    beamCone(ctx, 960 + 46, 450, Math.sin(t * 1.3) * 0.5 - 0.2, 1200, 110, 0.16 * ramp(u, 0.7, 0.78));
    txt(ctx, 'THE BEAM RETURNS', 420, 480, 38, '#9fd8a8');
  }
}

// ── S8 — Kate Walker, Robbins Reef ──────────────────────────────────────
function s8(ctx, u, td, t, S) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0c1220'); g.addColorStop(1, '#16233a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0d1322'; ctx.fillRect(0, 880, W, H - 880);
  // Robbins Reef: small tower on a spit
  ctx.fillStyle = '#1c2436';
  ctx.beginPath(); ctx.ellipse(430, 900, 260, 44, 0, 0, TAU); ctx.fill();
  ctx.fillRect(390, 560, 80, 330);
  ctx.fillRect(370, 500, 120, 64);
  flame(ctx, 430, 510, 12, t, 1);
  // Kate
  fig(ctx, { name: 'kate', x: 1150, y: 920, pose: pose(u > 0.3 && u < 0.45 ? 'stand' : u > 0.45 && u < 0.56 ? 'write' : 'stand', { headTurn: -0.2 }), face: faceOf(t, { psi: 2, smile: 0.3 }), o: KATE_O, t, tool: u > 0.3 && u < 0.45 ? 'cloth' : u > 0.45 && u < 0.56 ? 'log' : null, noStep: true, seed: 21 });
  txt(ctx, 'KATE WALKER \u00b7 ROBBINS REEF', 1150, 1010, 30, 'rgba(214,210,196,0.7)');
  // two children
  if (u > 0.12) {
    for (const [dx, h, sd] of [[-190, 150, 31], [-80, 120, 37]]) {
      fig(ctx, { name: null, x: 1150 + dx, y: 930, h, pose: pose('idle', { headTurn: 0.2 }), face: faceOf(t + sd, { psi: 0, smile: 0.5 }), o: CHILD_O, t: t + sd, noStep: true, seed: sd });
    }
    txt(ctx, '\u2014 RAISING TWO CHILDREN \u2014', 1050, 1010, 24, 'rgba(214,210,196,0.5)');
  }
  // clock 5H → 3H
  if (u > 0.14) {
    const p = ramp(u, 0.14, 0.26);
    clockDial(ctx, 380, 260, 150, p < 0.5 ? 5 / 24 : 3 / 24, null, { t });
    txt(ctx, p < 0.5 ? 'RATED: 5 HOURS' : 'SHE WOUND IT EVERY 3 HOURS', 380, 460, 30, p < 0.5 ? 'rgba(214,210,196,0.7)' : PAL.rust);
  }
  // brass polish sparkles
  if (u > 0.3 && u < 0.45) {
    const r = mulberry32(Math.floor(t * 9));
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const x = 1150 + (r() - 0.5) * 200, y = 700 + (r() - 0.5) * 160, s2 = 7 + r() * 10;
      ctx.beginPath(); ctx.moveTo(x - s2, y); ctx.lineTo(x + s2, y); ctx.moveTo(x, y - s2); ctx.lineTo(x, y + s2); ctx.stroke();
    }
    txt(ctx, 'BRASS DAILY \u00b7 LENSES 2 DAYS A MONTH', 1150, 640, 26, 'rgba(214,210,196,0.6)');
  }
  // bell rings by hand
  if (u > 0.56 && u < 0.72) {
    const bx = 1620, by = 430, sw = Math.sin(t * 6) * 0.3 * ramp(u, 0.56, 0.6);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(sw);
    ctx.strokeStyle = '#8f8c80'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#a8863c';
    ctx.beginPath(); ctx.moveTo(-46, 60); ctx.quadraticCurveTo(0, -46, 46, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6b2f'; ctx.beginPath(); ctx.arc(0, 66, 9, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = `rgba(214,210,196,${0.5 * Math.abs(Math.sin(t * 6))})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(bx, by + 40, 90 + 14 * Math.sin(t * 6), -0.7, 0.7); ctx.stroke();
    txt(ctx, 'FOG MACHINERY FAILS \u2014 THE BELL RINGS BY HAND', 1620, 600, 26, 'rgba(214,210,196,0.7)');
  }
  // rescue boat
  if (u > 0.7) {
    const bx = 480, by = 760 + Math.sin(t * 1.4) * 12;
    ctx.fillStyle = '#2a3142';
    ctx.beginPath(); ctx.moveTo(bx - 70, by); ctx.quadraticCurveTo(bx, by + 30, bx + 70, by); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 4; ctx.stroke();
    fig(ctx, { name: null, x: bx, y: by - 6, h: 130, pose: pose('run', { lean: 0.1 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, speed: 30, gaitPh: td * 6, seed: 23 });
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(143,176,201,0.4)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(bx - 120 + i * 110, by + 44 + i * 12);
      ctx.quadraticCurveTo(bx - 80 + i * 110, by + 30 + i * 12, bx - 40 + i * 110, by + 44 + i * 12); ctx.stroke();
    }
    const resc = Math.floor(ramp(u, 0.72, 0.86) * 50);
    numReveal(ctx, `${resc}`, 'RESCUED FROM THE WATER', 960, 240, 96, ramp(u, 0.72, 0.76), td);
  }
  if (u > 0.86) numReveal(ctx, '19 YEARS', 'THE LIGHT NEVER FAILED', 960, 400, 64, ramp(u, 0.86, 0.9), td);
  sourceCard(ctx, 'NPS: Kate Walker and Robbins Reef Lighthouse', bump(u, 0.88, 0.995, 0.04));
}

// ── S9 — conclusion ─────────────────────────────────────────────────────
function s9(ctx, u, td, t, S) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#101a2c'); g.addColorStop(1, mixC('#1c2740', '#3a3550', ramp(u, 0, 0.3)));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // callback strip of task icons
  if (u < 0.28) {
    const icons = ['cloth', 'wrench', 'shovel', 'log', 'oilcan'];
    const n = Math.min(icons.length, 1 + Math.floor(u / 0.055));
    icons.slice(0, n).forEach((k, i) => {
      const x = 480 + i * 240, y = 220 + Math.sin(t * 2 + i) * 6;
      ctx.save(); ctx.globalAlpha = 0.85;
      kit.drawToolIcon(ctx, k, x, y, 2.2);
      ctx.restore();
      txt(ctx, ['CLEAN', 'REPAIR', 'SHOVEL', 'RECORD', 'FILL'][i], x, y + 80, 26, 'rgba(214,210,196,0.7)');
    });
  }
  // keeper + lens at sunrise
  const lx = 960, ly = 520;
  const sun = ramp(u, 0.16, 0.34);
  if (sun > 0) {
    const gg = ctx.createRadialGradient(960, 900, 30, 960, 900, 700);
    gg.addColorStop(0, `rgba(255,179,71,${0.4 * sun})`); gg.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = gg; ctx.fillRect(260, 200, 1400, 880);
  }
  const k = lerp(1.25, 0.7, ramp(u, 0.3, 0.6));
  ctx.save(); ctx.translate(960, 800); ctx.scale(k, k); ctx.translate(-960, -800);
  lensDrum(ctx, lx, ly, 170, t * 0.2, 12, { lit: 0.9, t });
  ctx.fillStyle = '#1c2436'; ctx.fillRect(lx - 140, ly + 300, 280, 300);
  fig(ctx, { name: 'keeper', x: 1300, y: 950, pose: pose('stand', { headTurn: -0.3, lean: 0 }), face: faceOf(t, { psi: 2, smile: 0.2 }), o: KEEPER_O, t, noStep: true, seed: 7 });
  ctx.restore();
  // single flash + 5-second count
  if (u > 0.58) {
    const ph = (t * 0.9) % 1;
    beamCone(ctx, lx, ly - 20, -0.4 + 0.8 * ph, 1300, 130, 0.14 * (1 - ramp(ph, 0.5, 0.8)));
  }
  if (u > 0.64) {
    const n = 5 - Math.floor((u - 0.64) / 0.052);
    if (n >= 1) numReveal(ctx, String(clamp(n, 1, 5)), 'ONE FLASH EVERY FIVE SECONDS', 1560, 300, 150, 1, td);
  }
  // end card
  if (u > 0.82) {
    const a = ramp(u, 0.82, 0.88);
    ctx.fillStyle = `rgba(4,6,10,${0.92 * a})`; ctx.fillRect(0, 0, W, H);
    if (a > 0.5) {
      ctx.save(); ctx.globalAlpha = (a - 0.5) * 2;
      txt(ctx, 'THE NEXT SHIFT STARTS SOON.', 960, 470, 72, PAL.cream);
      txt(ctx, 'Subscribe for the next forgotten job.', 960, 580, 36, 'rgba(214,210,196,0.6)');
      ctx.restore();
    }
  }
}

module.exports = { s5, s6, s7, s8, s9 };
