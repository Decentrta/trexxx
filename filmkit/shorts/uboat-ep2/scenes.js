'use strict';
// ============================================================
// EPISODE 2 — sections s4–s7 (hunt, silent running, depth
// charges, the math). Same contract as engine.js sections.
// ============================================================
const kit = require('./kit.js');
const {
  TAU, W, H, clamp, lerp, ramp, bump, mulberry32, PAL, mixC, mix, txt,
  numReveal, panel, sourceCard, pose, drawPerson, faceOf,
} = kit;
const eng = require('./engine.js');
// engine requires this module while it is still loading — resolve its exports lazily
let _E = null;
const E = () => (_E = _E || require('./engine.js'));
const fig = (ctx, P) => E()._fig(ctx, P);
const shake = v => E()._shake(v);

// ── S4 — the hunt ─────────────────────────────────────────────────────────
function s4(ctx, u, td, t, S) {
  const { SAILOR_O, SAILOR2_O, OIL_O, OFFICER_O, pipeWall, gauge, diesel, torpedo, seaHorizon, hatchDoor, hullSide } = E();
  // periscope POV
  if (u < 0.3) {
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#010203'; ctx.fillRect(0, 0, W, H);
    const R = 430, sway = Math.sin(td * 0.5) * 26, sway2 = Math.cos(td * 0.33) * 12;
    ctx.save();
    ctx.beginPath(); ctx.arc(960 + sway, 540 + sway2, R, 0, TAU); ctx.clip();
    seaHorizon(ctx, t, { hy: 600, dark: 0.1, convoy: [[1130, 0.5], [1300, 0.4]] });
    // bearing ticks + sweep
    const cx = 960 + sway, cy = 540 + sway2;
    ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 3;
    for (let k = 0; k < 24; k++) {
      const an = (k / 24) * TAU;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * R * 0.9, cy + Math.sin(an) * R * 0.9);
      ctx.lineTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); ctx.stroke();
    }
    const swA = (td * 0.7) % TAU;
    ctx.strokeStyle = 'rgba(255,179,71,0.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(swA) * R, cy + Math.sin(swA) * R); ctx.stroke();
    // crosshair
    ctx.strokeStyle = 'rgba(193,69,47,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 70, cy); ctx.lineTo(cx + 70, cy); ctx.moveTo(cx, cy - 70); ctx.lineTo(cx, cy + 70); ctx.stroke();
    ctx.restore();
    // scope ring
    ctx.strokeStyle = '#3a3228'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.arc(960 + sway, 540 + sway2, R + 13, 0, TAU); ctx.stroke();
    txt(ctx, 'PERISCoPE DEPTH \u2014 14 METERS', 960, 70, 34, 'rgba(214,210,196,0.6)');
    ctx.restore();
  }
  // torpedo room: loading drill
  if (u >= 0.27 && u < 0.55) {
    const a = ramp(u, 0.27, 0.31) * (1 - ramp(u, 0.52, 0.55));
    ctx.save(); ctx.globalAlpha = a;
    pipeWall(ctx, t, { dark: 0.15, lanterns: [520, 1400] });
    // tube at right, rails along floor
    ctx.fillStyle = '#2a333d'; ctx.fillRect(1560, 560, 420, 150);
    ctx.strokeStyle = 'rgba(214,210,196,0.45)'; ctx.lineWidth = 5; ctx.strokeRect(1560, 560, 420, 150);
    txt(ctx, 'BoW TUBE', 1770, 500, 32, 'rgba(214,210,196,0.6)');
    ctx.strokeStyle = '#4a4034'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(100, 850); ctx.lineTo(1600, 760); ctx.stroke();
    // torpedo sliding forward with the load
    const tp = ramp(u, 0.32, 0.5);
    torpedo(ctx, lerp(600, 1450, tp), 790, 480, -0.05);
    // four-man crouched load
    for (const [px, ph, o] of [[700, 0, SAILOR_O], [980, 0.5, SAILOR2_O], [1240, 1.2, SAILOR_O]]) {
      fig(ctx, { x: px, y: 940 - ph * 6, h: 268, pose: pose('pick', { crouch: 0.45, lean: 0.34, headTilt: 0.3, Rs: 40, Re: -30 }), face: faceOf(t + ph, { psi: 0.2 }), o, t, noStep: true, seed: 40 + ph * 3, alpha: a });
    }
    fig(ctx, { name: 'loader', x: 1430, y: 930, h: 265, pose: pose('pick', { crouch: 0.42, lean: 0.28, Rs: 80, Re: -30 }), face: faceOf(t, { psi: 0.1 }), o: SAILOR2_O, t, noStep: true, seed: 44, alpha: a });
    numReveal(ctx, '5 TUBES', '4 BoW \u00B7 1 STERN', 300, 260, 84, ramp(u, 0.36, 0.4), td);
    numReveal(ctx, '14 ToRPEDOES', 'TALLER THAN A MAN \u2014 HAND-CRANKED', 300, 420, 64, ramp(u, 0.44, 0.48), td);
    ctx.restore();
  }
  // deck gun topside
  if (u >= 0.51 && u < 0.82) {
    const a = ramp(u, 0.51, 0.55) * (1 - ramp(u, 0.79, 0.82));
    ctx.save(); ctx.globalAlpha = a;
    seaHorizon(ctx, t, { hy: 720, dark: 0.15, dawn: 1, convoy: [] });
    // deck
    ctx.fillStyle = '#2a333d';
    ctx.beginPath(); ctx.moveTo(0, 900); ctx.quadraticCurveTo(960, 830, 1920, 900); ctx.lineTo(1920, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 900); ctx.quadraticCurveTo(960, 830, 1920, 900); ctx.stroke();
    // gun + crew
    const fire = bump(td % 3.2, 0.4, 1.1, 0.15);
    const recoil = fire * 22;
    ctx.save(); ctx.translate(960, 880);
    ctx.fillStyle = '#46536f'; ctx.fillRect(-120, -60, 240, 70);
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(240 - recoil, -150); ctx.stroke();
    if (fire > 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(240 - recoil, -150, 4, 240 - recoil, -150, 130 * fire);
      fg.addColorStop(0, `rgba(255,220,150,${0.8 * fire})`); fg.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(240 - recoil, -150, 130 * fire, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    if (fire > 0.6) shake(6 * fire);
    fig(ctx, { name: 'gun1', x: 700, y: 940, h: 270, pose: pose('strike', { lean: 0.36, headTurn: 0.2 }), face: faceOf(t, { psi: 0.1 }), o: SAILOR_O, t, noStep: true, seed: 45, alpha: a });
    fig(ctx, { name: 'gun2', x: 1240, y: 945, h: 268, pose: pose('lever', { lean: 0.2 }), face: faceOf(t + 2, { psi: 0.3 }), o: SAILOR2_O, t, noStep: true, seed: 46, alpha: a });
    fig(ctx, { name: 'gun3', x: 1520, y: 950, h: 262, pose: pose('pick', { crouch: 0.5, lean: 0.3 }), face: faceOf(t + 4, { psi: 0.2 }), o: SAILOR_O, t, noStep: true, seed: 47, alpha: a });
    numReveal(ctx, '88 MM', 'SAME CALIBER AS THE ARMY\u2019S FAMoUS GUN', 420, 300, 84, ramp(u, 0.58, 0.62), td);
    numReveal(ctx, '220 RoUNDS', 'SMALL PREY \u2014 SAVE THE ToRPEDOES', 1500, 300, 64, ramp(u, 0.68, 0.72), td);
    ctx.restore();
  }
  // shot away: wake run
  if (u >= 0.79) {
    const a = ramp(u, 0.79, 0.83);
    ctx.save(); ctx.globalAlpha = a;
    seaHorizon(ctx, t, { hy: 520, dark: 0.3, convoy: [[1520, 0.8]] });
    // underwater band + torpedo streak
    ctx.fillStyle = 'rgba(8,14,22,0.9)'; ctx.fillRect(0, 520, W, H - 520);
    const wp = ramp(u, 0.8, 0.97);
    const tx = lerp(150, 1500, wp);
    torpedo(ctx, tx, 780, 220, 0, '#6b7683');
    const rnd = mulberry32(Math.floor(t * 20));
    for (let k = 0; k < 14; k++) {
      const bx = tx - 120 - rnd() * 500, by = 760 + (rnd() - 0.5) * 50;
      ctx.fillStyle = `rgba(143,176,201,${0.35 * a})`;
      ctx.beginPath(); ctx.arc(bx, by, 4 + rnd() * 8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

// ── S5 — silent running ───────────────────────────────────────────────────
function s5(ctx, u, td, t, S) {
  const { SAILOR_O, SAILOR2_O, OIL_O, OFFICER_O, pipeWall, gauge, diesel, torpedo, seaHorizon, hatchDoor, hullSide } = E();
  const dark = ramp(u, 0.02, 0.14) * 0.62;
  // klaxon flash at the very start
  if (u < 0.1) {
    const kl = bump(u, 0.01, 0.06, 0.02);
    if (kl > 0) { ctx.fillStyle = `rgba(193,69,47,${0.3 * kl})`; ctx.fillRect(0, 0, W, H); }
  }
  pipeWall(ctx, t, { dark: 0.25 + dark, lanterns: [700, 1300] });
  // bunks with men lying still
  bunkStackLocal(ctx, 320, 900, 3, 300, t, u);
  bunkStackLocal(ctx, 1560, 900, 3, 300, t, u);
  // hydrophone operator, headset, very still
  fig(ctx, { name: 'phones', x: 940, y: 920, h: 275, pose: pose('sit', { Rs: 55, Re: 38, Ls: -18, Le: 8, headTilt: 0.1, headTurn: 0.05, crouch: 0 }), face: faceOf(t, { psi: 1, gy: 0.15, blink: u > 0.4 ? 0.7 : 0 }), o: SAILOR2_O, t, noStep: true, seed: 50 });
  const dbg = S._dbg && S._dbg.hands && S._dbg.hands.phones;
  if (dbg) {
    const hd = dbg.head;
    ctx.strokeStyle = '#141a22'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hd[0], hd[1] - 4, 52, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#141a22';
    ctx.beginPath(); ctx.ellipse(hd[0] - 50, hd[1] + 2, 16, 24, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hd[0] + 50, hd[1] + 2, 16, 24, 0, 0, TAU); ctx.fill();
  }
  // O2 budget gauges
  gauge(ctx, 1180, 400, 120, clamp(0.72 - u * 0.35, 0.05, 1), 'AIR / Co2', 0.85);
  txt(ctx, '72 HoURS oF SUBMERGED LIFE', 1180, 580, 34, PAL.amber);
  // escort keel passing overhead
  const kp = ramp(u, 0.34, 0.62);
  if (kp > 0 && kp < 1) {
    const kx = lerp(-500, 2300, kp);
    ctx.fillStyle = 'rgba(4,7,11,0.95)';
    ctx.beginPath();
    ctx.moveTo(kx, 150); ctx.quadraticCurveTo(kx + 400, 60, kx + 1200, 150);
    ctx.lineTo(kx + 1200, 230); ctx.lineTo(kx, 230); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,210,196,0.15)'; ctx.lineWidth = 3; ctx.stroke();
    txt(ctx, 'LISTEN. ABovE US: A HULL, AND SCREWS.', 960, 300, 36, `rgba(214,210,196,${0.6 * (1 - Math.abs(2 * kp - 1))})`);
  }
  txt(ctx, 'SILENT RUNNING \u2014 NO TALKING. NO STEPS. NO CooKING.', 960, 236, 40, `rgba(214,210,196,${0.75 - dark * 0.5})`);
  numReveal(ctx, 'LIE STILL. SLoW YOUR BREATH.', 'EVERY BREATH SPENDS THE BUDGET', 960, 860, 46, ramp(u, 0.66, 0.7), td);
}
function bunkStackLocal(ctx, x, y, n, w, t, u) {
  const { SAILOR_O, SAILOR2_O } = E();
  // bunks + still sleepers (breathing barely)
  pipeBunks(ctx, x, y, n, w);
  for (let i = 0; i < n; i++) {
    const by = y - i * 92;
    fig(ctx, { x: x, y: by + 2, h: 150, pose: pose('lieBed', { lean: -1.34 }), face: faceOf(t + i * 7, { psi: 1, blink: 1 }), o: i % 2 ? SAILOR2_O : SAILOR_O, t, noStep: true, noHands: true, seed: 60 + i * 3 + x });
  }
}
function pipeBunks(ctx, x, y, n, w) {
  for (let i = 0; i < n; i++) {
    const by = y - i * 92;
    ctx.fillStyle = '#333d47'; ctx.fillRect(x - w / 2, by + 26, w, 12);
    ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 3; ctx.strokeRect(x - w / 2, by + 26, w, 12);
  }
  ctx.strokeStyle = '#3a3228'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 4, y + 34); ctx.lineTo(x - w / 2 + 4, y - (n - 1) * 92 - 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 4, y + 34); ctx.lineTo(x + w / 2 - 4, y - (n - 1) * 92 - 40); ctx.stroke();
}

// ── S6 — depth charges ────────────────────────────────────────────────────
function s6(ctx, u, td, t, S) {
  const { SAILOR_O, SAILOR2_O, OIL_O, OFFICER_O, pipeWall, gauge, diesel, torpedo, seaHorizon, hatchDoor, hullSide } = E();
  const dark = 0.35 + ramp(u, 0.05, 0.2) * 0.3;
  pipeWall(ctx, t, { dark, lanterns: u < 0.85 ? [960] : [700, 1300] });
  // lights flicker early
  if (u > 0.03 && u < 0.2) {
    const r = mulberry32(Math.floor(t * 30));
    if (r() < 0.4) { ctx.fillStyle = 'rgba(4,6,10,0.5)'; ctx.fillRect(0, 0, W, H); }
  }
  // detonations: 5 salvos across the section
  const hits = [0.1, 0.24, 0.42, 0.6, 0.8];
  for (const hh of hits) {
    const bo = bump(u, hh, hh + 0.09, 0.03);
    if (bo > 0) {
      ctx.fillStyle = `rgba(255,240,220,${0.5 * bo})`; ctx.fillRect(0, 0, W, H);
      shake(26 * bo);
    }
  }
  // falling debris after first hits
  if (u > 0.15 && u < 0.7) {
    const rnd = mulberry32(911);
    for (let k = 0; k < 16; k++) {
      const ph = (u * 2.4 + rnd()) % 1;
      const dx2 = rnd() * W, dy2 = 200 + ph * 700;
      ctx.fillStyle = `rgba(143,156,170,${0.5 * (1 - ph)})`;
      ctx.fillRect(dx2, dy2, 6 + rnd() * 10, 4 + rnd() * 6);
    }
  }
  // the big depth gauge, needle driven deep by the salvos
  const gp = clamp(0.52 + 0.46 * ramp(u, 0.18, 0.42) - 0.18 * ramp(u, 0.62, 0.85), 0.2, 0.99);
  gauge(ctx, 430, 430, 210, gp, 'DEPTH (METERS)', 0.62);
  txt(ctx, '120 M OPERATIONAL', 430, 700, 32, 'rgba(214,210,196,0.65)');
  numReveal(ctx, '180 M', 'U-607\u2019S oVERSHooT \u2014 600 FEET', 430, 780, 84, ramp(u, 0.3, 0.36), td);
  // crew bracing at handholds
  fig(ctx, { name: 'brace1', x: 950, y: 940, h: 272, pose: pose('cower', { lean: 0.14, hipDrop: 60, headTilt: 0.35 }), face: faceOf(t, { psi: 1, fear: clamp(u * 1.4, 0, 1), gy: -0.3 }), o: SAILOR_O, t, noStep: true, seed: 55 });
  fig(ctx, { name: 'brace2', x: 1250, y: 950, h: 268, pose: pose('hands', { crouch: 0.3, hipDrop: 30, headTilt: 0.4 }), face: faceOf(t + 3, { psi: 2, fear: clamp(u * 1.2, 0, 1) }), o: SAILOR2_O, t, noStep: true, seed: 56 });
  fig(ctx, { name: 'brace3', x: 1660, y: 930, h: 270, pose: pose('shock', { lean: -0.2, headTilt: -0.1 }), face: faceOf(t + 5, { psi: 2, fear: clamp(u, 0, 1) * 0.8 }), o: SAILOR_O, t, noStep: true, seed: 57 });
  // damage labels
  const dmg = [['GANGES SMASHED', 0.3], ['RUDDER DAMAGED', 0.4], ['ENGINES FAILING', 0.5], ['RADIOS oUT', 0.58]];
  let dy = 200;
  for (const [label, ta] of dmg) {
    const da = ramp(u, ta, ta + 0.05) * (u < 0.88 ? 1 : 1 - ramp(u, 0.88, 0.95));
    if (da > 0) txt(ctx, '\u2716 ' + label, 1550, dy, 36, `rgba(255,120,90,${0.8 * da})`);
    dy += 62;
  }
  // recovery: man wrestles the depth rudder wheel
  if (u > 0.62) {
    const a = ramp(u, 0.62, 0.67);
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(300, 640, 120, 0, TAU); ctx.stroke();
    ctx.lineWidth = 10;
    for (let k = 0; k < 6; k++) { const an = k * TAU / 6 + t * 1.4; ctx.beginPath(); ctx.moveTo(300 + Math.cos(an) * 40, 640 + Math.sin(an) * 40); ctx.lineTo(300 + Math.cos(an) * 118, 640 + Math.sin(an) * 118); ctx.stroke(); }
    fig(ctx, { name: 'helm', x: 560, y: 800, h: 270, pose: pose('lever', { lean: 0.22 + 0.1 * Math.sin(t * 2), Rs: 110, Re: 40 }), face: faceOf(t, { psi: 2, fear: 0.6, gx: -0.4 }), o: OFFICER_O, t, noStep: true, seed: 58 });
    ctx.restore();
  }
  if (u > 0.86) {
    const a = ramp(u, 0.86, 0.9);
    ctx.save(); ctx.globalAlpha = a;
    numReveal(ctx, '250 M', 'WHERE THE HULL WAS EXPECTED To FAIL', 1330, 780, 76, ramp(u, 0.87, 0.92), td);
    txt(ctx, 'BELoW THoSE NUMBERS, THE SEA DoES NoT NEGoTIATE.', 960, 900, 40, PAL.rust);
    ctx.restore();
  }
}

// ── S7 — the math of the job ──────────────────────────────────────────────
function s7(ctx, u, td, t, S) {
  const { SAILOR_O, SAILOR2_O, OIL_O, OFFICER_O, pipeWall, gauge, diesel, torpedo, seaHorizon, hatchDoor, hullSide, penBG } = E();
  // roll call
  if (u < 0.45) {
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, W, H);
    const rnd = mulberry32(40321);
    const cols = 14, rows = 4;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const gone = rnd() < 0.75;
      const px = 220 + c * 112, py = 250 + r * 140;
      const o = Object.assign({}, (r + c) % 2 ? SAILOR2_O : SAILOR_O);
      drawPerson(ctx, { x: px, y: py, h: 148, pose: pose('stand'), face: faceOf(t, { psi: 1 }), o, t: 1 + r + c * 0.3, seed: r * 10 + c, alpha: a * 0.92 });
      if (gone) { ctx.fillStyle = `rgba(6,10,18,${0.78 * a})`; ctx.beginPath(); ctx.arc(px, py - 52, 40, 0, TAU); ctx.fill(); }
    }
    numReveal(ctx, '40,000 SERVED', null, 430, 890, 60, ramp(u, 0.14, 0.18), td);
    numReveal(ctx, '\u2248 30,000 NEVER CAME HoME', null, 1490, 890, 44, ramp(u, 0.22, 0.26), td);
    numReveal(ctx, '75%', 'HIGHEST LoSS RATE oF ANY BRANCH', 960, 730, 110, ramp(u, 0.3, 0.34), td);
    ctx.restore();
  }
  // patrol arithmetic
  if (u >= 0.42 && u < 0.72) {
    const a = ramp(u, 0.42, 0.46) * (1 - ramp(u, 0.69, 0.72));
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
    numReveal(ctx, '36 DAYS', 'AVERAGE PATROL', 480, 420, 110, ramp(u, 0.46, 0.5), td);
    numReveal(ctx, '75 DAYS', 'U.S. FLEET BoAT DESIGN', 1440, 420, 84, ramp(u, 0.54, 0.58), td);
    numReveal(ctx, '225 DAYS', 'RECoRD \u2014 U-196, TYPE IXD2', 960, 700, 88, ramp(u, 0.62, 0.66), td);
    txt(ctx, 'A BoAT\u2019S WORKING LIFE: SINGLE-DIGIT PATRoLS.', 960, 880, 44, 'rgba(214,210,196,0.75)');
    ctx.restore();
  }
  // bookend: the empty dock
  if (u >= 0.69) {
    const a = ramp(u, 0.69, 0.75);
    ctx.save(); ctx.globalAlpha = a;
    penBG(ctx, t, { dawn: 0.25 });
    // same gangplank, nobody on it
    ctx.strokeStyle = '#4a3c2a'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(400, 890); ctx.lineTo(870, 778); ctx.stroke();
    // one small figure walking away (speed matched to his path)
    const dur7 = S.sections[7].t1 - S.sections[7].t0;
    const wx = lerp(1100, 1750, clamp((u - 0.72) / 0.26, 0, 1));
    fig(ctx, { name: 'lastMan', x: wx, y: 905, h: 235, pose: pose('walk'), face: faceOf(t, { psi: 0.2 }), o: SAILOR_O, t, speed: Math.round(650 / (0.26 * dur7)), vx: 1, seed: 70 });
    txt(ctx, 'THE JoB WAS NoT THE ToRPEDOES.', 960, 210, 46, 'rgba(214,210,196,0.8)');
    txt(ctx, 'IT WAS oUTLASTING THE AIR, THE WATER, AND THE oDDS.', 960, 278, 42, PAL.amber);
    ctx.restore();
  }
}

module.exports = { s4, s5, s6, s7 };
