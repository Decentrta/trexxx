'use strict';
// ============================================================
// EPISODE 2 — What Did a WWII U-Boat Crewman Actually Do All Day?
// Engine (sections s0–s3; s4–s7 in scenes.js).
// Every section fn: (ctx, u, td, t, S) — u 0..1 gates sequencing,
// td = seconds since section start drives continuous motion.
// ============================================================
const kit = require('./kit.js');
const {
  TAU, W, H, clamp, lerp, ramp, bump, mulberry32, PAL, mixC, mix, txt, txtW,
  numReveal, panel, sourceCard, factChip, grain, pose, drawPerson, IL, faceOf, clockDial,
} = kit;
const SCN = require('./scenes.js');

const ST = { S: null, sec: null, fig: {}, shake: 0, shakeNext: 0 };
function _shake(v) { ST.shakeNext = Math.max(ST.shakeNext, v); }

function secAt(t) {
  const S = ST.S, ss = S.sections;
  for (let i = 0; i < ss.length; i++) {
    if (t >= ss[i].t0 && t < ss[i].t1) {
      return { i, t0: ss[i].t0, t1: ss[i].t1, u: clamp((t - ss[i].t0) / (ss[i].t1 - ss[i].t0), 0, 1), td: t - ss[i].t0 };
    }
  }
  return null;
}
function fig(ctx, P) {
  const dbg = drawPerson(ctx, P);
  if (P.name) ST.fig[P.name] = { x: P.x, y: P.y, loc: dbg, pose: P.pose && P.pose.name };
  return dbg;
}
const lin = (u, a, b) => clamp((u - a) / (b - a), 0, 1);

// ── wardrobe: Kriegsmarine ratings ────────────────────────────────────────
const SAILOR_O = {
  skin: '#e8d4b4', skinD: '#bfa887', shirt: '#3d4956', shirtD: '#2a333d',
  pants: '#333d4a', pantsD: '#232b34', hair: '#4a3222', cap: '#2e3947',
  shoe: '#2a2620', torsoW: 25, legW: 11.5, armW: 10.5,
};
const SAILOR2_O = {
  skin: '#d9c2a2', skinD: '#b09878', shirt: '#46545f', shirtD: '#333d47',
  pants: '#3a444f', pantsD: '#28303a', hair: '#2a1c12', cap: '#333f4e',
  shoe: '#2a2620', torsoW: 26, legW: 12, armW: 11,
};
const OIL_O = Object.assign({}, SAILOR_O, { shirt: '#4a5560', shirtD: '#333c46', coat: true, cap: '#39445c' });
const OFFICER_O = Object.assign({}, SAILOR_O, { shirt: '#39445c', shirtD: '#28304a', cap: '#232b3d' });

// ── boat drawing systems ──────────────────────────────────────────────────
// side silhouette of a Type VIIC: long low hull, conning tower, deck gun
function hullSide(ctx, x, y, L, Hh, col, opts = {}) {
  ctx.save();
  const bowUp = opts.bowUp == null ? 0.10 * Hh : opts.bowUp;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y - bowUp);
  ctx.quadraticCurveTo(x + L * 0.05, y - Hh * 0.62, x + L * 0.22, y - Hh * 0.55);
  ctx.lineTo(x + L * 0.86, y - Hh * 0.5);
  ctx.quadraticCurveTo(x + L * 0.985, y - Hh * 0.4, x + L, y);
  ctx.quadraticCurveTo(x + L * 0.5, y + Hh * 0.34, x, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(214,210,196,0.45)'; ctx.lineWidth = 3.2; ctx.stroke();
  // conning tower
  const cx = x + L * 0.30;
  ctx.fillStyle = mix(col, 0.08);
  ctx.fillRect(cx, y - Hh * 0.55 - Hh * 0.34, L * 0.115, Hh * 0.4);
  ctx.strokeRect(cx, y - Hh * 0.55 - Hh * 0.34, L * 0.115, Hh * 0.4);
  // periscope
  ctx.strokeStyle = 'rgba(214,210,196,0.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx + L * 0.055, y - Hh * 0.89); ctx.lineTo(cx + L * 0.055, y - Hh * 1.02); ctx.lineTo(cx + L * 0.09, y - Hh * 1.02); ctx.stroke();
  // deck gun
  ctx.strokeStyle = 'rgba(214,210,196,0.6)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + L * 0.55, y - Hh * 0.5); ctx.lineTo(x + L * 0.62, y - Hh * 0.72); ctx.stroke();
  // waterline
  ctx.strokeStyle = 'rgba(143,176,201,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 20, y + Hh * 0.08); ctx.lineTo(x + L + 20, y + Hh * 0.08); ctx.stroke();
  ctx.restore();
}
// interior: riveted steel wall, pipe runs, cable, valves, dim lanterns
function pipeWall(ctx, t, opts = {}) {
  const dark = opts.dark || 0;
  ctx.fillStyle = mixC(PAL.hull, PAL.deep, dark * 0.6); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = mixC(PAL.steelD, PAL.deep, dark * 0.5); ctx.fillRect(0, H - 170, W, 170);
  // rivet courses
  ctx.strokeStyle = 'rgba(214,210,196,0.14)'; ctx.lineWidth = 3;
  for (let y = 130; y < H - 170; y += 190) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(214,210,196,0.1)';
  for (let y = 130; y < H - 170; y += 190) for (let x = 30; x < W; x += 96) { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
  // main pipe runs
  ctx.lineCap = 'round';
  for (const [py, pw, col] of [[96, 26, PAL.pipe], [156, 16, '#4a5560'], [206, 10, '#57646f']]) {
    ctx.strokeStyle = mix(col, -dark * 0.4); ctx.lineWidth = pw;
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    ctx.strokeStyle = mix(col, 0.14 - dark * 0.3); ctx.lineWidth = pw * 0.3;
    ctx.beginPath(); ctx.moveTo(0, py - pw * 0.22); ctx.lineTo(W, py - pw * 0.22); ctx.stroke();
    for (let x = 210; x < W; x += 640) { // flanges
      ctx.fillStyle = mix(col, -0.18); ctx.fillRect(x - 12, py - pw / 2 - 6, 24, pw + 12);
    }
  }
  // valves + gauges on wall
  for (const [vx, vy] of [[300, 330], [1560, 360], [1090, 300]]) {
    ctx.strokeStyle = mix(PAL.pipe, -0.1); ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(vx, vy, 30, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(vx - 42, vy - 42); ctx.lineTo(vx + 42, vy + 42); ctx.stroke();
  }
  // hanging lanterns (amber pools)
  for (const lx of (opts.lanterns || [430, 960, 1490])) {
    const sw = Math.sin(t * 0.9 + lx) * 6;
    ctx.strokeStyle = 'rgba(214,210,196,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 60); ctx.lineTo(lx + sw, 236); ctx.stroke();
    ctx.fillStyle = PAL.brass; ctx.beginPath(); ctx.ellipse(lx + sw, 252, 22, 30, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(lx + sw, 258, 6, lx + sw, 258, 260);
    g.addColorStop(0, `rgba(255,179,71,${0.30 - dark * 0.24})`); g.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = g; ctx.fillRect(lx + sw - 260, 0, 520, 560);
    ctx.fillStyle = `rgba(255,220,150,${0.85 - dark * 0.4})`;
    ctx.beginPath(); ctx.arc(lx + sw, 252, 9, 0, TAU); ctx.fill();
  }
}
// pressure hatch (round door) in a bulkhead
function hatchDoor(ctx, x, y, R) {
  ctx.fillStyle = PAL.steelD;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, R * 0.66, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#57646f';
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.4; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * 0.83, y + Math.sin(a) * R * 0.83, 11, 0, TAU); ctx.fill(); }
  ctx.fillStyle = PAL.pipe; ctx.fillRect(x - 8, y - R - 22, 16, 26);
}
// round gauge with needle; danger zone above dFrac
function gauge(ctx, x, y, R, frac, label, dangerFrac) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,24,0.94)'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = R * 0.07; ctx.stroke();
  if (dangerFrac != null) {
    ctx.strokeStyle = PAL.rust; ctx.lineWidth = R * 0.13;
    ctx.beginPath(); ctx.arc(x, y, R * 0.72, dangerFrac * TAU * 0.75 - Math.PI * 0.875, TAU * 0.75 - Math.PI * 0.875); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(214,210,196,0.55)'; ctx.lineWidth = 3;
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * TAU * 0.75 - Math.PI * 0.875;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62);
    ctx.lineTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); ctx.stroke();
  }
  const na = clamp(frac, 0, 1) * TAU * 0.75 - Math.PI * 0.875;
  ctx.strokeStyle = frac > (dangerFrac || 2) ? PAL.rust : '#f2efe6'; ctx.lineWidth = R * 0.06; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - Math.cos(na) * R * 0.14, y - Math.sin(na) * R * 0.14);
  ctx.lineTo(x + Math.cos(na) * R * 0.68, y + Math.sin(na) * R * 0.68); ctx.stroke();
  ctx.fillStyle = PAL.creamD; ctx.beginPath(); ctx.arc(x, y, R * 0.06, 0, TAU); ctx.fill();
  if (label) txt(ctx, label, x, y + R * 0.52, R * 0.28, 'rgba(214,210,196,0.65)');
  ctx.restore();
}
// stacked bunks (n levels)
function bunkStack(ctx, x, y, n, w) {
  for (let i = 0; i < n; i++) {
    const by = y - i * 92;
    ctx.fillStyle = '#333d47'; ctx.fillRect(x - w / 2, by, w, 14);
    ctx.strokeStyle = 'rgba(214,210,196,0.35)'; ctx.lineWidth = 3; ctx.strokeRect(x - w / 2, by, w, 14);
    ctx.fillStyle = '#7a6f58'; ctx.fillRect(x - w / 2 + 8, by - 20, w - 16, 20);
    ctx.strokeStyle = '#4a4034'; ctx.lineWidth = 2.4; ctx.strokeRect(x - w / 2 + 8, by - 20, w - 16, 20);
  }
  ctx.strokeStyle = '#3a3228'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 4, y + 6); ctx.lineTo(x - w / 2 + 4, y - (n - 1) * 92 - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 4, y + 6); ctx.lineTo(x + w / 2 - 4, y - (n - 1) * 92 - 26); ctx.stroke();
}
// torpedo on a rack / loading rail
function torpedo(ctx, x, y, len, ang = 0, col = '#57646f') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-len / 2, -13); ctx.lineTo(len / 2 - 26, -13);
  ctx.quadraticCurveTo(len / 2, -13, len / 2, 0);
  ctx.quadraticCurveTo(len / 2, 13, len / 2 - 26, 13);
  ctx.lineTo(-len / 2, 13); ctx.quadraticCurveTo(-len / 2 - 16, 0, -len / 2, -13);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(214,210,196,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-len / 2 + 20, -6); ctx.lineTo(len / 2 - 30, -6); ctx.stroke();
  ctx.restore();
}
// big diesel engine block with spinning flywheel
function diesel(ctx, x, y, t, scale = 1, run = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#333d47'; ctx.fillRect(-150, -180, 300, 240);
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 4; ctx.strokeRect(-150, -180, 300, 240);
  ctx.strokeStyle = '#57646f'; ctx.lineWidth = 9;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-110 + k * 73, -180); ctx.lineTo(-110 + k * 73, -120 + Math.abs(Math.sin(t * 9 + k)) * (16 * run)); ctx.stroke(); }
  ctx.fillStyle = '#2a333d';
  ctx.beginPath(); ctx.arc(-40, 110, 78, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 7;
  ctx.save(); ctx.rotate(t * 5.4 * run);
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52); ctx.lineTo(Math.cos(a) * 78, Math.sin(a) * 78); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PAL.pipe; ctx.fillRect(150, -120, 240, 34);
  ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 3; ctx.strokeRect(150, -120, 240, 34);
  ctx.restore();
}
// sea horizon with drifting waves + optional convoy silhouettes
function seaHorizon(ctx, t, opts = {}) {
  const hy = opts.hy || 640, dark = opts.dark || 0;
  const skyTop = opts.dawn ? mixC(PAL.steelD, '#8a7a68', 0.35) : PAL.night;
  const g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, mixC(skyTop, PAL.deep, dark * 0.6)); g.addColorStop(1, mixC(PAL.brine, PAL.steelD, 0.25));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = mixC(PAL.sea, PAL.deep, dark * 0.4); ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const wx = ((i * 260 + t * (18 + i * 7)) % (W + 240)) - 120;
    ctx.strokeStyle = `rgba(143,176,201,${0.14 + (i % 3) * 0.05})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wx, hy + 26 + (i % 4) * 46); ctx.quadraticCurveTo(wx + 90, hy + 18 + (i % 4) * 46, wx + 180, hy + 26 + (i % 4) * 46); ctx.stroke();
  }
  if (opts.convoy) for (const [sx, sc] of opts.convoy) {
    const sy = hy - 2;
    ctx.fillStyle = 'rgba(18,24,32,0.92)';
    ctx.fillRect(sx, sy - 34 * sc, 120 * sc, 26 * sc);
    ctx.fillRect(sx + 30 * sc, sy - 58 * sc, 34 * sc, 26 * sc);
    ctx.fillRect(sx + 40 * sc, sy - 74 * sc, 8 * sc, 18 * sc);
    ctx.fillStyle = `rgba(255,220,150,${0.35 + 0.2 * Math.sin(t * 3 + sx)})`;
    ctx.fillRect(sx + 44 * sc, sy - 70 * sc, 4 * sc, 5 * sc);
  }
}
// concrete U-boat pen facade
function penBG(ctx, t, opts = {}) {
  const dawn = opts.dawn == null ? 1 : opts.dawn;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixC(PAL.steelD, '#6a6154', 0.30 * dawn)); g.addColorStop(1, mixC(PAL.deep, PAL.hull, 0.3));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // concrete slab wall with arch openings
  ctx.fillStyle = mixC('#4a5058', PAL.deep, 0.35);
  ctx.fillRect(0, 90, W, H - 90);
  ctx.strokeStyle = 'rgba(214,210,196,0.16)'; ctx.lineWidth = 4;
  for (let x = 0; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 90); ctx.lineTo(x, H); ctx.stroke(); }
  for (let i = 0; i < 4; i++) {
    const ax = 130 + i * 460;
    ctx.fillStyle = mixC(PAL.deep, PAL.hull, 0.5);
    ctx.beginPath(); ctx.moveTo(ax, H); ctx.lineTo(ax, 400); ctx.quadraticCurveTo(ax + 160, 300, ax + 320, 400); ctx.lineTo(ax + 320, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 6; ctx.stroke();
  }
  // boat nose in one pen
  hullSide(ctx, 700, H - 40, 520, 120, mixC(PAL.hull, PAL.deep, 0.15));
  // wet floor reflection
  ctx.fillStyle = 'rgba(143,176,201,0.05)'; ctx.fillRect(0, H - 60, W, 60);
}

// ── S0 — departure ────────────────────────────────────────────────────────
function s0(ctx, u, td, t, S) {
  ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, W, H);
  const fl = bump(u, 0.012, 0.045);
  if (fl > 0) { ctx.fillStyle = `rgba(255,179,71,${0.45 * fl})`; ctx.fillRect(0, 0, W, H); }
  // close: boots on wet concrete, dawn
  if (u < 0.17) {
    const a = ramp(u, 0.02, 0.05) * (1 - ramp(u, 0.14, 0.17));
    ctx.save(); ctx.globalAlpha = a;
    penBG(ctx, t, { dawn: 1 });
    const step = Math.sin(td * 5);
    for (const [dx, ph] of [[-40, 0], [40, Math.PI]]) {
      const lift = Math.max(0, Math.sin(td * 5 + ph)) * 14;
      ctx.fillStyle = '#2a2620';
      ctx.beginPath(); ctx.ellipse(960 + dx + step * 10 * Math.cos(ph), 700 - lift, 44, 15, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(143,176,201,0.08)'; ctx.fillRect(0, 720, W, 360);
    txt(ctx, 'LORIENT, OCCUPIED FRANCE \u2014 BEFORE DAWN', 960, 180, 40, 'rgba(214,210,196,0.7)');
    ctx.restore();
  }
  // wide: pen + crew filing aboard, dock workers for scale
  if (u >= 0.15 && u < 0.55) {
    const a = ramp(u, 0.15, 0.19);
    ctx.save(); ctx.globalAlpha = a;
    const z = lerp(1.45, 0.8, ramp(u, 0.18, 0.5));
    ctx.translate(960, 700); ctx.scale(z, z); ctx.translate(-960, -700);
    penBG(ctx, t, { dawn: 1 - ramp(u, 0.3, 0.55) * 0.4 });
    // gangplank from dock to deck — the queue's feet track this line
    ctx.strokeStyle = '#5c4a34'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(400, 890); ctx.lineTo(870, 778); ctx.stroke();
    // crew filing aboard (queue walking; speed 72 px/s = the path length / loop period)
    for (let k = 0; k < 5; k++) {
      const p = ((td * 0.16 + k * 0.19) % 1);
      const fx = lerp(420, 860, p), fy = lerp(884, 782, p);
      if (p > 0.98) continue;
      fig(ctx, { x: fx, y: fy, h: 240, pose: pose('walk', { crouch: 0.06 }), face: faceOf(t, { psi: 0.2 }), o: k % 2 ? SAILOR2_O : SAILOR_O, t: t + k * 3, speed: 72, vx: 1, seed: 10 + k, alpha: ramp(p, 0, 0.06) * (1 - ramp(p, 0.9, 0.98)) });
    }
    // dock workers for scale (idle, smaller)
    fig(ctx, { x: 300, y: 905, h: 205, pose: pose('stand'), face: faceOf(t, { psi: 1 }), o: SAILOR2_O, t, seed: 31 });
    fig(ctx, { x: 1520, y: 912, h: 210, pose: pose('idle', { headTurn: -0.2 }), face: faceOf(t, { psi: 2 }), o: SAILOR_O, t: t + 2, seed: 32 });
    ctx.restore();
    numReveal(ctx, '50 MEN', 'CREW OF A TYPE VIIC', 1560, 300, 86, ramp(u, 0.26, 0.3), td);
    numReveal(ctx, 'ABoUT 40,000 WILL SERVE', null, 620, 220, 40, ramp(u, 0.4, 0.44), td);
  }
  // hull comparison diagram
  if (u >= 0.5 && u < 0.72) {
    const a = ramp(u, 0.5, 0.54) * (1 - ramp(u, 0.69, 0.72));
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
    hullSide(ctx, 260, 560, 1400, 200, PAL.hull);
    // fuselage outline above
    ctx.strokeStyle = 'rgba(214,210,196,0.55)'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(340, 330); ctx.quadraticCurveTo(420, 270, 620, 266); ctx.lineTo(1280, 266);
    ctx.quadraticCurveTo(1480, 270, 1560, 330); ctx.lineTo(1480, 384); ctx.lineTo(420, 384);
    ctx.quadraticCurveTo(360, 370, 340, 330); ctx.closePath(); ctx.stroke();
    txt(ctx, 'PRESSURE HULL \u2248 AIRLINER FUSELAGE', 960, 220, 40, 'rgba(214,210,196,0.75)');
    txt(ctx, '\u2026BUT ALMOST NONE OF IT IS LIVING SPACE', 960, 660, 42, PAL.amber);
    for (let k = 0; k < 6; k++) torpedo(ctx, 400 + k * 210, 790, 150, 0, '#3d4956');
    txt(ctx, 'ENGINES \u00B7 BATTERIES \u00B7 TORPEDOES \u00B7 GEAR', 960, 880, 32, 'rgba(214,210,196,0.55)');
    ctx.restore();
  }
  // the number nobody mentions
  if (u >= 0.7) {
    const a = ramp(u, 0.7, 0.75);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, W, H);
    // rows of small crew figures, 3 of 4 fade
    const rnd = mulberry32(77);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
      const gone = rnd() < 0.75;
      const px = 380 + c * 128, py = 300 + r * 150;
      const o = Object.assign({}, SAILOR_O);
      drawPerson(ctx, { x: px, y: py, h: 150, pose: pose('stand'), face: faceOf(t, { psi: 1 }), o, t: 1 + r * 2 + c, alpha: a * 0.92, seed: r * 10 + c, noHands: false });
      if (gone) { ctx.fillStyle = `rgba(6,10,18,${0.72 * a})`; ctx.beginPath(); ctx.arc(px, py - 58, 46, 0, TAU); ctx.fill(); }
    }
    numReveal(ctx, '75%', 'OF U-BoAT MEN WILL NOT COME HOME', 960, 790, 130, ramp(u, 0.74, 0.79), td);
    ctx.restore();
  }
}

// ── S1 — learning the boat: hot bunking ───────────────────────────────────
function s1(ctx, u, td, t, S) {
  const dark = u > 0.62 ? ramp(u, 0.62, 0.75) * 0.55 : 0;
  pipeWall(ctx, t, { dark });
  // duck through the hatch
  if (u < 0.2) {
    const a = ramp(u, 0.01, 0.04) * (1 - ramp(u, 0.17, 0.2));
    ctx.save(); ctx.globalAlpha = a;
    hatchDoor(ctx, 960, 420, 150);
    const duck = Math.sin(clamp(u / 0.16, 0, 1) * Math.PI);
    fig(ctx, { name: 'crew1', x: 960, y: 620 - duck * 40, h: 280, pose: pose('pick', { crouch: 0.35 + 0.25 * duck, lean: 0.1 }), face: faceOf(t, { psi: 1, gx: 0.2 }), o: SAILOR_O, t, noStep: true, seed: 5 });
    txt(ctx, 'DUCK THE LIP. EVERY TIME.', 960, 850, 40, 'rgba(214,210,196,0.7)');
    ctx.restore();
  }
  // corridor squeeze past pipes
  if (u >= 0.17 && u < 0.4) {
    const a = ramp(u, 0.17, 0.2) * (1 - ramp(u, 0.37, 0.4));
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = mixC(PAL.hull, PAL.deep, 0.2); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = mixC(PAL.steelD, PAL.deep, 0.2); ctx.fillRect(0, 760, W, 320);
    ctx.strokeStyle = PAL.pipe; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 250); ctx.lineTo(W, 190); ctx.stroke();
    ctx.strokeStyle = '#4a5560'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(0, 330); ctx.lineTo(W, 300); ctx.stroke();
    // two men moving bent over, opposite directions (linear position, gait speed matched)
    const dur1 = S.sections[1].t1 - S.sections[1].t0;
    const x1 = lerp(2100, -200, lin(u, 0.19, 0.38));
    fig(ctx, { name: 'crew2', x: x1, y: 830, h: 270, pose: pose('walk', { crouch: 0.42, lean: 0.3, headTilt: 0.3 }), face: faceOf(t, { psi: 0 }), o: SAILOR_O, t, speed: Math.round(2300 / (0.19 * dur1)), vx: -1, seed: 6 });
    const x2 = lerp(-300, 2100, lin(u, 0.2, 0.39));
    fig(ctx, { name: 'crew3', x: x2, y: 850, h: 265, pose: pose('walkL', { crouch: 0.4, lean: -0.28, headTilt: 0.28 }), face: faceOf(t, { psi: 2 }), o: SAILOR2_O, t: t + 4, speed: Math.round(2400 / (0.19 * dur1)), vx: 1, seed: 7 });
    txt(ctx, 'MEN MOVE BENT OVER \u2014 ONE HAND ON THE PIPES', 960, 170, 40, 'rgba(214,210,196,0.7)');
    ctx.restore();
  }
  // torpedo room = bedroom: bunks among weapons, hot-bunk swap
  if (u >= 0.38 && u < 0.78) {
    const a = ramp(u, 0.38, 0.42);
    ctx.save(); ctx.globalAlpha = a;
    pipeWall(ctx, t, { dark: dark + 0.1, lanterns: [560, 1360] });
    torpedo(ctx, 300, 330, 560, 0, '#46536f'); torpedo(ctx, 300, 500, 560, 0, '#3d4956');
    torpedo(ctx, 1620, 330, 560, 0, '#46536f'); torpedo(ctx, 1620, 500, 560, 0, '#3d4956');
    txt(ctx, 'TORPEDO ROOM', 300, 250, 30, 'rgba(214,210,196,0.5)');
    bunkStack(ctx, 860, 920, 3, 360); bunkStack(ctx, 1330, 920, 3, 360);
    // hot-bunk handoff: one climbing out (bends forward), one sliding in
    const sw = ramp(u, 0.5, 0.62);
    const outP = pose('sitBed', { lean: 0.1 - 0.9 * sw, hipDrop: 94 - 60 * sw });
    fig(ctx, { name: 'outMan', x: 900, y: 905 - sw * 20, h: 250, pose: outP, face: faceOf(t, { psi: 1, gy: -0.2 }), o: SAILOR_O, t, noStep: true, seed: 8, alpha: a });
    const inP = pose('lieBed', { lean: -1.34 + 0.2 * sw });
    fig(ctx, { name: 'inMan', x: 1360, y: 902 - (1 - sw) * 30, h: 250, pose: inP, face: faceOf(t + 9, { psi: 1, blink: 1 }), o: SAILOR2_O, t, noStep: true, seed: 9, alpha: a });
    txt(ctx, 'HoT BUNKING', 1120, 300, 44, PAL.amber);
    txt(ctx, 'HE CLIMBS OUT \u2014 THE NEXT MAN CLIMBS IN. STILL WARM.', 1120, 370, 30, 'rgba(214,210,196,0.65)');
    numReveal(ctx, '14 TORPEDOES', '4 BOW TUBES \u00B7 1 STERN', 300, 640, 64, ramp(u, 0.55, 0.59), td);
    ctx.restore();
  }
  // engine room: diesels dwarf the men
  if (u >= 0.74) {
    const a = ramp(u, 0.74, 0.78);
    ctx.save(); ctx.globalAlpha = a;
    pipeWall(ctx, t, { dark: 0.25, lanterns: [700, 1220] });
    diesel(ctx, 480, 700, t, 1.25, 1); diesel(ctx, 1440, 700, t + 2, 1.25, 1);
    fig(ctx, { name: 'eng1', x: 900, y: 950, h: 265, pose: pose('write', { crouch: 0.2, headTilt: 0.2, Rs: 96, Re: -20 }), face: faceOf(t, { psi: 0.3 }), o: SAILOR2_O, t, noStep: true, seed: 11 });
    fig(ctx, { name: 'eng2', x: 1180, y: 955, h: 258, pose: pose('pickL', { crouch: 0.3 }), face: faceOf(t + 1, { psi: 2 }), o: SAILOR_O, t: t + 3, noStep: true, seed: 12 });
    txt(ctx, 'TWO DIESELS SHARE THE AIR WITH FIFTY MEN', 960, 200, 40, 'rgba(214,210,196,0.7)');
    txt(ctx, 'NO FRESH AIR AT DEPTH. NO WINDOW. NO QUIET.', 960, 990, 34, 'rgba(214,210,196,0.55)');
    ctx.restore();
  }
}

// ── S2 — the watch rotation ───────────────────────────────────────────────
function s2(ctx, u, td, t, S) {
  ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
  // the two clocks
  if (u < 0.38) {
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    txt(ctx, 'TWO CLOCKS RAN THIS BoAT AT THE SAME TIME', 960, 150, 46, PAL.cream);
    // day clock: 0800-2000, 3x4h
    const frac = (td * 0.05) % 1;
    const arcsDay = [[8 / 24, 12 / 24, 'rgba(255,179,71,0.55)'], [12 / 24, 16 / 24, 'rgba(255,179,71,0.35)'], [16 / 24, 20 / 24, 'rgba(255,179,71,0.55)']];
    clockDial(ctx, 620, 520, 250, frac, arcsDay, { face: 'rgba(10,14,24,0.95)' });
    txt(ctx, 'DAY 0800\u20132000', 620, 830, 40, PAL.amber);
    txt(ctx, '3 \u00D7 4-HOUR WATCHES', 620, 884, 34, 'rgba(214,210,196,0.75)');
    // night clock: 2000-0800, 2x6h
    const arcsN = [[20 / 24, 1, 'rgba(143,176,201,0.5)'], [0, 8 / 24, 'rgba(143,176,201,0.3)']];
    clockDial(ctx, 1300, 520, 250, frac, arcsN, { face: 'rgba(10,14,24,0.95)' });
    txt(ctx, 'NIGHT 2000\u20130800', 1300, 830, 40, PAL.glass);
    txt(ctx, '2 \u00D7 6-HOUR WATCHES (SPECIALISTS)', 1300, 884, 34, 'rgba(214,210,196,0.75)');
    numReveal(ctx, 'SEAMEN: 3 \u00D7 8 HOURS', 'ONE WATCH SLEEPS \u2014 TWO SHARE THE DUTIES', 960, 218, 44, ramp(u, 0.24, 0.28), td);
    ctx.restore();
  }
  // bridge lookout in oilskins
  if (u >= 0.34 && u < 0.58) {
    const a = ramp(u, 0.34, 0.38) * (1 - ramp(u, 0.55, 0.58));
    ctx.save(); ctx.globalAlpha = a;
    seaHorizon(ctx, t, { hy: 700, dark: 0.25, convoy: [[1250, 0.7]] });
    // bridge deck of the conning tower
    ctx.fillStyle = '#2a333d'; ctx.fillRect(180, 640, 700, 320);
    ctx.strokeStyle = 'rgba(214,210,196,0.35)'; ctx.lineWidth = 5; ctx.strokeRect(180, 640, 700, 320);
    fig(ctx, { name: 'lookout', x: 500, y: 790, h: 290, pose: pose('stand', { headTurn: 0.4 + 0.1 * Math.sin(td * 0.7), Le: 14, Re: 14 }), face: faceOf(t, { psi: 0.6, gx: 0.5 }), o: OIL_O, t, noStep: true, seed: 13, coat: true });
    fig(ctx, { name: 'officer', x: 740, y: 795, h: 275, pose: pose('stare', { headTurn: 0.5 }), face: faceOf(t + 5, { psi: 0.5 }), o: OFFICER_O, t, noStep: true, seed: 14 });
    txt(ctx, 'A LOOKOUT STARES AT EMPTY WATER FOR HOURS', 530, 200, 38, 'rgba(214,210,196,0.75)');
    txt(ctx, 'THE CONVoY IS ALSO HUNTING HIM', 530, 258, 32, PAL.rust);
    ctx.restore();
  }
  // radio room
  if (u >= 0.54 && u < 0.78) {
    const a = ramp(u, 0.54, 0.58) * (1 - ramp(u, 0.75, 0.78));
    ctx.save(); ctx.globalAlpha = a;
    pipeWall(ctx, t, { dark: 0.4, lanterns: [960] });
    // radio bench + receiver
    ctx.fillStyle = '#333d47'; ctx.fillRect(700, 640, 520, 200);
    ctx.strokeStyle = 'rgba(214,210,196,0.35)'; ctx.lineWidth = 4; ctx.strokeRect(700, 640, 520, 200);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = '#222b36'; ctx.fillRect(760 + k * 140, 680, 100, 70); ctx.strokeStyle = '#57646f'; ctx.lineWidth = 3; ctx.strokeRect(760 + k * 140, 680, 100, 70); gauge(ctx, 810 + k * 140, 715, 26, 0.3 + 0.4 * Math.abs(Math.sin(t * 2 + k)), null, null); }
    // headphones on the operator
    const op = { x: 960, y: 900, h: 280 };
    fig(ctx, Object.assign({ name: 'radioOp', pose: pose('sit', { Rs: 60, Re: 40, Ls: -20, Le: 10, headTurn: 0.1, headTilt: 0.12 }), face: faceOf(t, { psi: 1, gy: 0.1 }), o: SAILOR_O, t, noStep: true, seed: 15 }, op));
    const loc = ST.fig.radioOp && ST.fig.radioOp.loc;
    if (loc) { // headset band + cans at head pos
      const hd = loc.head;
      ctx.strokeStyle = '#1a2028'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(hd[0], hd[1] - 4, 52, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#1a2028';
      ctx.beginPath(); ctx.ellipse(hd[0] - 50, hd[1] + 2, 16, 24, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hd[0] + 50, hd[1] + 2, 16, 24, 0, 0, TAU); ctx.fill();
    }
    // morse light blips
    const bl = Math.sin(td * 6) > 0.3;
    if (bl) { ctx.fillStyle = 'rgba(255,179,71,0.8)'; ctx.beginPath(); ctx.arc(1160, 700, 8, 0, TAU); ctx.fill(); }
    txt(ctx, 'RADIO: HEADPHONES AROUND THE CLOCK', 960, 200, 40, 'rgba(214,210,196,0.75)');
    txt(ctx, 'CoPYING MESSAGES NO ONE MAY ANSWER', 960, 258, 32, 'rgba(214,210,196,0.5)');
    ctx.restore();
  }
  // engine room never sleeps
  if (u >= 0.74) {
    const a = ramp(u, 0.74, 0.78);
    ctx.save(); ctx.globalAlpha = a;
    pipeWall(ctx, t, { dark: 0.3, lanterns: [960] });
    diesel(ctx, 700, 660, t, 1.35, 1);
    fig(ctx, { name: 'engWatch', x: 1250, y: 950, h: 270, pose: pose('listen', { headTilt: 0.1 }), face: faceOf(t, { psi: 0.4 }), o: SAILOR2_O, t, noStep: true, seed: 16 });
    txt(ctx, 'THE ENGINE ROOM NEVER SLEEPS AT ALL', 960, 220, 44, 'rgba(214,210,196,0.8)');
    ctx.restore();
  }
}

// ── S3 — diesel food and the water problem ────────────────────────────────
function s3(ctx, u, td, t, S) {
  pipeWall(ctx, t, { dark: u > 0.8 ? 0.4 : 0.1, lanterns: [700, 1300] });
  // galley nook: cans floor to ceiling, man eating crouched
  if (u < 0.42) {
    const a = ramp(u, 0.01, 0.05) * (1 - ramp(u, 0.39, 0.42));
    ctx.save(); ctx.globalAlpha = a;
    // shelving with cans
    for (let sh = 0; sh < 5; sh++) {
      const sy = 300 + sh * 130;
      ctx.fillStyle = '#333d47'; ctx.fillRect(140, sy + 90, 560, 16);
      for (let k = 0; k < 7; k++) { const bx = 160 + k * 76; ctx.fillStyle = sh % 2 ? '#57646f' : '#6b7683'; ctx.fillRect(bx, sy + 30, 56, 60); ctx.strokeStyle = 'rgba(214,210,196,0.25)'; ctx.lineWidth = 2; ctx.strokeRect(bx, sy + 30, 56, 60); }
    }
    txt(ctx, 'GALLEY', 420, 200, 36, 'rgba(214,210,196,0.5)');
    // small stove + steam
    ctx.fillStyle = '#3a3228'; ctx.fillRect(880, 700, 220, 240);
    ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 3; ctx.strokeRect(880, 700, 220, 240);
    for (let k = 0; k < 3; k++) {
      const sy2 = 660 - ((td * 40 + k * 60) % 180);
      ctx.fillStyle = `rgba(214,210,196,${0.2 * (1 - ((td * 40 + k * 60) % 180) / 180)})`;
      ctx.beginPath(); ctx.arc(960 + Math.sin(td * 2 + k) * 18, sy2, 14 + k * 4, 0, TAU); ctx.fill();
    }
    fig(ctx, { name: 'eater', x: 1300, y: 930, h: 270, pose: pose('sitFloor', { Rs: 30, Re: -60, headTilt: 0.3 }), face: faceOf(t, { psi: 1, gy: 0.2 }), o: SAILOR_O, t, noStep: true, seed: 17 });
    ctx.fillStyle = '#6b7683'; ctx.fillRect(1394, 800, 46, 34);
    txt(ctx, 'DIESEL FooD', 1360, 520, 62, PAL.rust);
    txt(ctx, 'EVERY MEAL TASTES OF THE MACHINE THAT CARRIES IT', 960, 990, 34, 'rgba(214,210,196,0.6)');
    ctx.restore();
  }
  // tanks diagram: water vs diesel
  if (u >= 0.38 && u < 0.72) {
    const a = ramp(u, 0.38, 0.42) * (1 - ramp(u, 0.69, 0.72));
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
    txt(ctx, 'EVERY TANK MATTERS', 960, 160, 48, PAL.cream);
    for (const [tx, label, col, lvl] of [[560, 'DRINKING WATER', PAL.glass, 0.32], [1360, 'DIESEL (RANGE!)', PAL.amber, 0.88]]) {
      ctx.fillStyle = '#2a333d'; ctx.fillRect(tx - 200, 280, 400, 520);
      ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(tx - 200, 280, 400, 520);
      ctx.fillStyle = col; ctx.globalAlpha = a * 0.5;
      ctx.fillRect(tx - 192, 800 - 500 * lvl, 384, 500 * lvl);
      ctx.globalAlpha = a;
      txt(ctx, label, tx, 240, 40, col);
    }
    numReveal(ctx, 'FRESH WATER: DRINKING ONLY', 'SOME BoATS SWEPT A TANK FOR DIESEL', 960, 860, 46, ramp(u, 0.5, 0.54), td);
    ctx.restore();
  }
  // hygiene beat — one quick tasteful gag
  if (u >= 0.68 && u < 0.86) {
    const a = ramp(u, 0.68, 0.71) * (1 - ramp(u, 0.83, 0.86));
    ctx.save(); ctx.globalAlpha = a;
    pipeWall(ctx, t, { dark: 0.3, lanterns: [960] });
    hatchDoor(ctx, 300, 480, 130);
    // one silhouette crossing with towel over shoulder + queue of two waiting
    const dur3 = S.sections[3].t1 - S.sections[3].t0;
    const qx = lerp(2200, -300, lin(u, 0.7, 0.85));
    fig(ctx, { name: 'towel', x: qx, y: 900, h: 270, pose: pose('walk', { crouch: 0.12 }), face: faceOf(t, { psi: 0 }), o: SAILOR_O, t, speed: Math.round(2500 / (0.15 * dur3)), vx: -1, seed: 18, bundle: true });
    fig(ctx, { name: 'q1', x: 1500, y: 920, h: 265, pose: pose('stand', { lean: -0.06, Le: 30, Re: 26 }), face: faceOf(t + 2, { psi: 0.3, gy: 0.2 }), o: SAILOR2_O, t, noStep: true, seed: 19 });
    fig(ctx, { name: 'q2', x: 1700, y: 925, h: 262, pose: pose('idle', { Le: 40, Re: 40, headTilt: 0.2 }), face: faceOf(t + 4, { psi: 0.4 }), o: SAILOR_O, t, noStep: true, seed: 20 });
    numReveal(ctx, '1 ToILET', 'FoR ABoUT 50 MEN \u2014 AT PATROL START', 1180, 300, 84, ramp(u, 0.7, 0.74), td);
    ctx.restore();
  }
  // patrol length
  if (u >= 0.82) {
    const a = ramp(u, 0.82, 0.86);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
    numReveal(ctx, '36 DAYS', 'AVERAGE PATROL AT SEA', 560, 430, 120, ramp(u, 0.84, 0.88), td);
    numReveal(ctx, '3 WEEKS \u2013 6 MONTHS', 'THE RANGE BETWEEN PENS', 1440, 430, 62, ramp(u, 0.9, 0.94), td);
    txt(ctx, 'HYGIENE IS A SCHEDULING PRoBLEM.', 960, 700, 42, 'rgba(214,210,196,0.7)');
    txt(ctx, 'STAYING ALIVE CoMES BEFORE STAYING CLEAN.', 960, 770, 42, PAL.amber);
    ctx.restore();
  }
}

// ── registry ──────────────────────────────────────────────────────────────
const FN = [s0, s1, s2, s3, SCN.s4, SCN.s5, SCN.s6, SCN.s7];

// ── captions ──────────────────────────────────────────────────────────────
const CAP_KW = ['thirty thousand and three', 'thirty thousand', 'forty thousand', 'seventy five percent', 'seventy five days', 'seventy two hours', 'two hundred twenty five days', 'two hundred twenty rounds', 'two hundred fifty', 'two hundred', 'one hundred eighty meters', 'one hundred twenty', 'one hundred meters', 'six hundred feet', 'thirty six days', 'fourteen torpedoes', 'four bow tubes', 'one stern tube', 'five tubes', 'eighty eight millimeter', 'eight-hour shifts', 'six-hour watches', 'four-hour watches', 'zero eight hundred', 'twenty hundred', 'hot bunking', 'diesel food', 'type seven c', 'type nine', 'airliner fuselage', 'three weeks', 'six months', 'one working toilet', 'still warm', 'fifty men', 'forty four'];
function capSegs(line) {
  const lower = line.toLowerCase(), marks = [];
  for (const kw of CAP_KW) {
    let idx = 0;
    while ((idx = lower.indexOf(kw, idx)) !== -1) { marks.push([idx, idx + kw.length]); idx += kw.length; }
  }
  if (!marks.length) return [[line, 0]];
  marks.sort((x, y) => x[0] - y[0]);
  const mg = [];
  for (const m of marks) { const l = mg[mg.length - 1]; if (l && m[0] < l[1]) l[1] = Math.max(l[1], m[1]); else mg.push([m[0], m[1]]); }
  const out = []; let pos = 0;
  for (const [a, b] of mg) { if (a > pos) out.push([line.slice(pos, a), 0]); out.push([line.slice(a, b), 1]); pos = b; }
  if (pos < line.length) out.push([line.slice(pos), 0]);
  return out;
}
// bottom-anchored, shrink-to-fit (max 4 lines), key numbers/terms highlighted amber
function captions(ctx, t) {
  for (const c of ST.S.captions) {
    if (t < c.t0 || t >= c.t1) continue;
    const al = clamp(Math.min((t - c.t0) / 0.14, (c.t1 - t) / 0.2), 0, 1);
    let size = 46, ls = null;
    for (;;) {
      ctx.font = `bold ${size}px Arial`;
      ls = kit.wrap(ctx, c.txt, 1420 + (46 - size) * 12);
      if (ls.length <= 4 || size <= 30) break;
      size -= 4;
    }
    const lh = Math.round(size * 1.26), yb = 1040;
    ctx.save(); ctx.globalAlpha = al; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ls.forEach((ln, i) => {
      const y = yb - (ls.length - 1 - i) * lh;
      const seg = capSegs(ln);
      ctx.font = `bold ${size}px Arial`;
      let total = 0;
      for (const s of seg) total += ctx.measureText(s[0]).width;
      let x = W / 2 - total / 2;
      for (const [s2, hot] of seg) {
        ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(7, size * 0.22); ctx.strokeStyle = 'rgba(4,6,10,0.92)';
        ctx.strokeText(s2, x, y);
        ctx.fillStyle = hot ? PAL.amber : '#f2efe6';
        ctx.fillText(s2, x, y);
        x += ctx.measureText(s2).width;
      }
    });
    ctx.restore();
  }
}
// high-info callouts: numerals for what the voice only says in words
const FACTS = [
  { t0: 8.2, t1: 15.6, label: 'DID YoU KNoW', body: 'A patrol could last three weeks \u2014 or six months. ABoUT 50 MEN aboard, every single time.' },
  { t0: 26.5, t1: 30.3, label: '30,003', body: 'The exact figure historians still quote for the men who never came home.' },
  { t0: 257.6, t1: 263.6, label: '36 DAYS', body: 'The average patrol at sea. U.S. fleet boats were designed for 75-day patrols.' },
  { t0: 400.9, t1: 406.0, label: '44 MEN \u00B7 72 HoURS', body: 'The rated limit of submerged life: one air budget, no surfacing, no wasted breath.' },
  { t0: 528.4, t1: 536.0, label: '225 DAYS', body: 'The longest patrol of the war \u2014 a Type IXD2 boat. The average was 36 days.' },
];
function drawFacts(ctx, t) {
  for (const f of FACTS) {
    if (t < f.t0 || t >= f.t1) continue;
    factChip(ctx, f.label, f.body, clamp(Math.min((t - f.t0) / 0.45, (f.t1 - t) / 0.45), 0, 1), t - f.t0);
  }
}
const SOURCES = [
  { t0: 20.1, t1: 30.3, s: 'UBoAT.NET \u00B7 CASUALTY STATISTICS' },
  { t0: 89.1, t1: 101.4, s: 'UBoAT.NET \u00B7 TYPE VIIC/41 SPECS' },
  { t0: 101.5, t1: 114.4, s: 'UNDERWATER360 \u00B7 WWII WINGS' },
  { t0: 147.9, t1: 163.2, s: 'UBoAT.NET \u00B7 THE RADIO CREW' },
  { t0: 257.4, t1: 263.8, s: 'WARFARE HISToRY NETWoRK \u00B7 U-47' },
  { t0: 326.7, t1: 342.4, s: 'UBoAT.NET \u00B7 TYPE VIIC/41 SPECS' },
  { t0: 439.9, t1: 458.3, s: 'WAR HISToRY oNLINE \u00B7 U-607' },
];
function drawSources(ctx, t) {
  for (const c of SOURCES) {
    if (t < c.t0 || t >= c.t1) continue;
    const a = clamp(Math.min((t - c.t0) / 0.4, (c.t1 - t) / 0.4), 0, 1) * 0.95;
    const w = txtW(ctx, c.s, 22) + 64, x1 = W - 54, y0 = 56;
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, x1 - w, y0, w, 48, 10, 'rgba(6,10,18,0.85)', 'rgba(214,210,196,0.3)', 2);
    ctx.strokeStyle = PAL.brass; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x1 - w + 18, y0 + 12); ctx.lineTo(x1 - w + 18, y0 + 36); ctx.stroke();
    txt(ctx, c.s, x1 - w + 34, y0 + 24, 22, PAL.cream, 'left');
    ctx.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────
function renderFrame(ctx, t, S) {
  ST.S = S; ST.fig = {};
  ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, W, H);
  const sec = secAt(t);
  const shk = ST.shake; ST.shake = 0;
  if (sec) {
    ctx.save();
    if (shk > 0.01) {
      const r = mulberry32(Math.floor(t * 60));
      ctx.translate((r() - 0.5) * 2 * shk, (r() - 0.5) * 2 * shk);
    }
    FN[sec.i](ctx, sec.u, sec.td, t, S);
    ctx.restore();
  }
  grain(ctx);
  let dip = 0;
  if (sec) {
    const ss = S.sections;
    for (const b of ss) dip = Math.max(dip, bump(t, b.t0 - 0.14, b.t0 + 0.14, 0.14));
  }
  if (dip > 0) { ctx.fillStyle = `rgba(4,6,10,${(0.9 * dip).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, 620, W / 2, H * 0.5, 1500);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,7,0.4)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  drawFacts(ctx, t);
  drawSources(ctx, t);
  captions(ctx, t);
  const fi = 1 - ramp(t, 0, 0.7), fo = ramp(t, S.duration - 1.2, S.duration - 0.05);
  const f = Math.max(fi, fo);
  if (f > 0) { ctx.fillStyle = `rgba(2,3,5,${f.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  ST.shake = ST.shakeNext; ST.shakeNext = 0;
  S._chars = {}; S._dbg = { t, cam: {}, hands: {} };
  for (const k in ST.fig) {
    const f2 = ST.fig[k];
    S._chars[k] = { x: f2.x, y: f2.y, pose: f2.pose };
    S._dbg.hands[k] = f2.loc;
  }
}

module.exports = { renderFrame, W, H, _fig: fig, _shake, SAILOR_O, SAILOR2_O, OIL_O, OFFICER_O, pipeWall, gauge, diesel, torpedo, seaHorizon, hatchDoor, hullSide, penBG };
