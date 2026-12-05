'use strict';
// ============================================================
// EPISODE 3 — scenes s4–s6 (adrift / James Caird / roll call).
// Resolves engine exports lazily to avoid the circular import.
// ============================================================
const kit = require('./kit.js');
const { PAL, CUR, TAU, W, H, clamp, lerp, ramp, lin, mulberry32, mixC, mix, txt, txtW, numReveal, panel, faceOf, pose, floeGround, shipSide, boatSide, tentShape, dogSide, snowFall, flame, windStreaks } = kit;
let _E = null;
const E = () => (_E = _E || require('./engine.js'));

// ── S4 — adrift: Ocean Camp, the breakup, open boats ────────
function s4(ctx, u, td, t, S) {
  
  const fig = E()._fig;
  
  const { EXPLO_O, EXPLO2_O, CAPTAIN_O } = kit;

  // Ocean Camp daily life
  if (u < 0.28) {
    CUR.dark = 0.3;
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.06, 0.16), 1.2, 1000, 850);
    floeGround(ctx, t, { dark: 0.3, hor: 520, seed: 211 });
    // tents
    tentShape(ctx, 480, 850, 200, 145, 0.3);
    tentShape(ctx, 730, 862, 160, 116, 0.3);
    // upturned boat as hut
    ctx.save(); ctx.translate(1300, 860); ctx.rotate(Math.PI);
    kit.boatSide(ctx, 0, 0, 300, t, { dark: 0.3 });
    ctx.restore();
    // blubber stove + cook
    ctx.fillStyle = '#5c4a34'; ctx.fillRect(950, 800, 90, 62);
    ctx.strokeStyle = '#3a2f20'; ctx.lineWidth = 4; ctx.strokeRect(950, 800, 90, 62);
    flame(ctx, 995, 790, 12, t, 1);
    fig(ctx, { name: 'cook', x: 1060, y: 892, h: 195, pose: pose('sitFloor'), face: faceOf(t, { psi: 2, smile: 0.1 }), o: EXPLO2_O, t, noStep: true, seed: 141, alpha: a });
    // dog picket lines
    for (let k = 0; k < 4; k++) dogSide(ctx, 320 + k * 95, 930 - (k % 2) * 6, 0.72, t + k * 1.3, { dir: 1, run: 0.2, dark: 0.3 });
    // watchman at the floe edge
    fig(ctx, { name: 'watch', x: 1650, y: 900, h: 200, pose: pose('stare', { headTurn: 0.4 }), face: faceOf(t, { psi: 0 }), o: EXPLO_O, t: t + 2, noStep: true, seed: 142, alpha: a });
    snowFall(ctx, t, 0.4);
    ctx.restore();
    txt(ctx, 'oCEAN CAMP \u2014 WATCHES, KoNNELs, A BLUBBER STovE, A SMALL FREEZING ToWN', 960, 150, 36, mix('#101820', '#f2efe6', 0.3));
    txt(ctx, 'MINus 20\u00B0F \u00B7 No RADio \u00B7 No REsCUE CoMING', 960, 208, 30, 'rgba(16,24,32,0.6)');
    numReveal(ctx, '\u221220\u00B0F', 'AND THE GROUND THEMSELVES DRIFTED', 500, 300, 66, ramp(u, 0.12, 0.16), td);
  }
  // the floe breaks up at night -> launch
  if (u >= 0.28 && u < 0.46) {
    CUR.dark = 0.85;
    const a = ramp(u, 0.28, 0.32);
    ctx.save(); ctx.globalAlpha = a;
    floeGround(ctx, t, { dark: 0.88, hor: 500, seed: 229 });
    // the camp splits: a widening lead of black water through the middle
    const crack = ramp(u, 0.32, 0.42) * 90;
    ctx.fillStyle = mixC(PAL.seaN, '#050a12', 0.5);
    ctx.beginPath();
    ctx.moveTo(960 - 24 - crack, H);
    for (let y = H; y >= 760; y -= 40) ctx.lineTo(960 + Math.sin(y * 0.02) * 30 - crack, y);
    for (let y = 760; y <= H; y += 40) ctx.lineTo(960 + Math.sin(y * 0.02 + 1) * 30 + crack, y);
    ctx.closePath(); ctx.fill();
    // men grabbing gear, boats dragged to the edge
    fig(ctx, { name: 'grab1', x: 640, y: 880, h: 200, pose: pose('shock', { lean: 0.12 }), face: faceOf(t, { psi: 0, fear: 0.7 }), o: EXPLO_O, t, noStep: true, seed: 151, alpha: a });
    fig(ctx, { name: 'grab2', x: 1180, y: 890, h: 196, pose: pose('cower', { lean: 0.05 }), face: faceOf(t, { psi: 2, fear: 0.8 }), o: EXPLO2_O, t: t + 1, noStep: true, seed: 152, alpha: a });
    boatSide(ctx, 1560, 900, 300, t, { dark: 0.88, rock: 0.02 });
    E()._shake(2.5 * ramp(u, 0.3, 0.34));
    ctx.restore();
    txt(ctx, 'THE ICE UNDER THE WATCHMAN BEGAN To HUM', 960, 150, 42, '#f2efe6');
    txt(ctx, 'THE GROUND THEY HAD TRUSTED FOR HALF A YEAR STOPPED EXISTING', 960, 208, 28, 'rgba(242,239,230,0.7)');
  }
  // six days in open boats, 40-foot waves
  if (u >= 0.46 && u < 0.78) {
    CUR.dark = 0.75;
    const a = ramp(u, 0.46, 0.5);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.5, 0.62), 1.18, 960, 760);
    // storm sea
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixC('#2c3a48', '#0a111a', 0.5)); g.addColorStop(0.55, '#233240'); g.addColorStop(1, '#101c26');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // big waves
    const waveY = 700 + Math.sin(t * 0.9) * 60;
    ctx.fillStyle = '#2c4a60';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 60) ctx.lineTo(x, waveY + Math.sin(x * 0.006 + t * 1.4) * 90);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(238,244,248,0.25)';
    for (let i = 0; i < 8; i++) {
      const cx2 = ((i * 260 + t * 120) % (W + 300)) - 150;
      ctx.beginPath(); ctx.arc(cx2, waveY - 40, 26 + (i % 3) * 14, 0, TAU); ctx.fill();
    }
    // the boat with rowers
    const rock = 0.14;
    boatSide(ctx, 960, 760, 460, t, { dark: 0.75, storm: 1, rock, sail: 1 });
    // oars + rowers (posed on the boat, no gait)
    for (let k = 0; k < 3; k++) {
      const rx = 830 + k * 110;
      fig(ctx, { name: 'rower' + k, x: rx, y: 742 + k * 2, h: 150, pose: pose('lever', { lean: -0.1 - Math.sin(t * 2.2 + k) * 0.06 }), face: faceOf(t, { psi: k === 1 ? 1 : 0, fear: 0.4 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k * 0.3, noStep: true, seed: 161 + k, alpha: a });
      // oar shaft
      const oa = -0.5 + Math.sin(t * 2.2 + k) * 0.25;
      ctx.save(); ctx.translate(rx, 730); ctx.rotate(oa);
      ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-140, 0); ctx.lineTo(150, 0); ctx.stroke();
      ctx.fillStyle = '#7a5c3a'; ctx.beginPath(); ctx.ellipse(165, 0, 26, 10, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // bailer
    fig(ctx, { name: 'bailer', x: 1130, y: 736, h: 140, pose: pose('pick', { lean: 0.3 }), face: faceOf(t, { psi: 2, fear: 0.6 }), o: EXPLO_O, t: t + 0.6, noStep: true, seed: 165, alpha: a });
    snowFall(ctx, t, 0.5);
    ctx.restore();
    txt(ctx, 'SIx DAYs IN OPEN BoATs \u2014 THE SouTHERN OcEAN', 960, 150, 44, '#f2efe6');
    numReveal(ctx, '40 FT', 'RoUTINE WAVE HEIGHT. WATER JusT ABOVE FREEZING.', 500, 300, 66, ramp(u, 0.56, 0.6), td);
    numReveal(ctx, '6 DAYs', 'oF ROWING, SAILING, AND BAILING', 1450, 290, 60, ramp(u, 0.66, 0.7), td);
  }
  // Elephant Island landfall
  if (u >= 0.78) {
    CUR.dark = lerp(0.8, 0.35, ramp(u, 0.78, 0.9));
    const d = CUR.dark;
    const a = ramp(u, 0.78, 0.82);
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixC('#8fa3b5', '#101c26', d * 0.9)); g.addColorStop(1, mixC('#c2cfd8', '#233240', d * 0.9));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Elephant Island: dark cliffs
    ctx.fillStyle = mixC('#3f4a52', '#101820', d * 0.6);
    ctx.beginPath();
    ctx.moveTo(1150, 620); ctx.lineTo(1330, 330); ctx.lineTo(1470, 380); ctx.lineTo(1600, 300);
    ctx.lineTo(1920, 560); ctx.lineTo(1920, 1080); ctx.lineTo(1150, 1080);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,228,236,0.3)'; ctx.lineWidth = 3; ctx.stroke();
    // surf line
    ctx.fillStyle = mixC(PAL.sea, PAL.seaN, d * 0.7); ctx.fillRect(0, 620, W, H - 620);
    for (let i = 0; i < 6; i++) {
      const wx = ((i * 300 + t * 90) % (W + 300)) - 150;
      ctx.fillStyle = 'rgba(238,244,248,0.4)';
      ctx.beginPath(); ctx.ellipse(wx, 640 + (i % 3) * 26, 90, 12, 0, 0, TAU); ctx.fill();
    }
    // boats reaching the beach, men wading ashore
    boatSide(ctx, 700, 780, 380, t, { dark: d, rock: 0.06 });
    const wp = lin(u, 0.82, 0.94);
    const spd = Math.round(900 / (0.12 * (S.sections[4].t1 - S.sections[4].t0)));
    if (wp > 0 && wp < 1) {
      fig(ctx, { name: 'wader', x: lerp(820, 1100, wp), y: 900 - wp * 30, h: 190, pose: pose('walk', { crouch: 0.08 }), face: faceOf(t, { psi: 0, smile: 0.4 }), o: EXPLO_O, t, speed: spd, vx: 1, seed: 171, alpha: a });
    }
    fig(ctx, { name: 'kneeler', x: 500, y: 930, h: 185, pose: pose('kneel', { lean: -0.1, headTilt: -0.2 }), face: faceOf(t, { psi: 0, smile: 0.5 }), o: EXPLO2_O, t: t + 1, noStep: true, seed: 172, alpha: a });
    ctx.restore();
    numReveal(ctx, '497 DAYs', 'sINCE THEY LAsT STooD oN GROUND THAT DID NoT DRIFT', 620, 260, 62, ramp(u, 0.84, 0.88), td);
  }
}

// ── S5 — EMERGENCY: the James Caird voyage ──────────────────
function s5(ctx, u, td, t, S) {
  const { PAL, CUR, W, H, clamp, lerp, ramp, lin, mulberry32, mixC, mix, txt, numReveal, faceOf, pose, boatSide, snowFall, flame } = kit;
  const fig = E()._fig;
  const { EXPLO_O, EXPLO2_O, CAPTAIN_O } = kit;

  // launch: 22 feet, six men, 800 miles
  if (u < 0.14) {
    CUR.dark = 0.5;
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#33424f'); g.addColorStop(0.6, '#22303c'); g.addColorStop(1, '#131f2a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, 0.5, 660);
    ctx.fillStyle = '#1d2e3c'; ctx.fillRect(0, 660, W, H - 660);
    for (let i = 0; i < 7; i++) {
      const wx = ((i * 250 + t * 60) % (W + 200)) - 100;
      ctx.strokeStyle = 'rgba(214,228,236,0.2)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(wx, 690 + (i % 3) * 40); ctx.quadraticCurveTo(wx + 80, 684 + (i % 3) * 40, wx + 160, 690 + (i % 3) * 40); ctx.stroke();
    }
    boatSide(ctx, 900, 760, 420, t, { dark: 0.5, rock: 0.07, sail: 1 });
    for (let k = 0; k < 3; k++) {
      fig(ctx, { name: 'crew' + k, x: 790 + k * 110, y: 742, h: 145, pose: pose(k ? 'sitFloor' : 'stare', { headTurn: 0.2 }), face: faceOf(t, { psi: 0 }), o: k === 1 ? CAPTAIN_O : (k % 2 ? EXPLO2_O : EXPLO_O), t: t + k, noStep: true, seed: 181 + k, alpha: a });
    }
    ctx.restore();
    numReveal(ctx, '22 FT', 'oF DoUBLED-UP MAsT AND SEAL-BLooD CAULKING', 480, 280, 70, ramp(u, 0.05, 0.09), td);
    numReveal(ctx, '6 MEN \u00B7 800 MILEs', 'THE WosT ocEAN oN EARTH, IN AP RIL GALEs', 1430, 270, 56, ramp(u, 0.09, 0.13), td);
  }
  // the gale
  if (u >= 0.14 && u < 0.36) {
    CUR.dark = 0.9;
    const a = ramp(u, 0.14, 0.18);
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d141d'); g.addColorStop(0.6, '#16222e'); g.addColorStop(1, '#0a121a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, 0.9, 700);
    // huge swell the boat rides on
    const sw = Math.sin(t * 0.7);
    const waveY = 760 + sw * 130;
    ctx.fillStyle = '#152634';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 50) ctx.lineTo(x, waveY + Math.sin(x * 0.005 + t * 1.6) * 120);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(238,244,248,0.2)';
    for (let i = 0; i < 10; i++) {
      const cx2 = ((i * 210 + t * 160) % (W + 300)) - 150;
      ctx.beginPath(); ctx.arc(cx2, waveY - 30, 30 + (i % 4) * 16, 0, TAU); ctx.fill();
    }
    E()._shake(2 + Math.max(0, sw) * 4);
    boatSide(ctx, 960, waveY - 20, 420, t, { dark: 0.9, storm: 1, rock: 0.2, sail: 1 });
    // men clinging low
    for (let k = 0; k < 3; k++) {
      fig(ctx, { name: 'clinger' + k, x: 850 + k * 115, y: waveY - 40, h: 140, pose: pose('cower', { lean: -0.12 }), face: faceOf(t, { psi: 1, fear: 0.9 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k * 0.4, noStep: true, seed: 191 + k, alpha: a });
    }
    // spray streaks
    const rnd = mulberry32(Math.floor(t * 16));
    ctx.strokeStyle = 'rgba(220,232,240,0.45)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x2 = rnd() * W, y2 = 300 + rnd() * 500;
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 90 - rnd() * 90, y2 + 18); ctx.stroke();
    }
    ctx.restore();
    txt(ctx, 'SAILING THROUGH THE SToRM \u2014 THErE WAs No ARoUND', 960, 150, 42, '#f2efe6');
  }
  // Worsley's four sextant sights
  if (u >= 0.36 && u < 0.6) {
    CUR.dark = 0.72;
    const a = ramp(u, 0.36, 0.4);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.4, 0.5), 1.18, 880, 720);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixC('#6a7d8c', '#16222e', 0.6)); g.addColorStop(1, '#1b2a36');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, 0.72, 620);
    // one break of sunlight
    ctx.save(); ctx.globalAlpha = 0.8;
    const rg = ctx.createRadialGradient(1420, 200, 10, 1420, 200, 320);
    rg.addColorStop(0, 'rgba(255,240,200,0.5)'); rg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = rg; ctx.fillRect(1100, 0, 640, 520);
    ctx.restore();
    ctx.fillStyle = '#1d2e3c'; ctx.fillRect(0, 640, W, H - 640);
    boatSide(ctx, 800, 750, 430, t, { dark: 0.72, rock: 0.09 });
    // Worsley with sextant, braced against the thwarts
    fig(ctx, { name: 'worsley', x: 810, y: 728, h: 160, pose: pose('reachR', { lean: 0.05, headTilt: -0.14 }), face: faceOf(t, { psi: 0, gx: 0.4, gy: -0.3 }), o: CAPTAIN_O, t, noStep: true, tool: 'sextant', seed: 201, alpha: a });
    ctx.restore();
    numReveal(ctx, '4', 'CLEAR SExTANT READINGs IN 800 MILEs oF ocEAN', 1420, 330, 120, ramp(u, 0.42, 0.46), td);
    numReveal(ctx, '60 MILEs', 'oF ERRoR MEANT DYING WITHIN SIGHT oF THE ANsWER', 1420, 470, 50, ramp(u, 0.5, 0.54), td);
  }
  // landfall: hurricane along the coast
  if (u >= 0.6 && u < 0.78) {
    CUR.dark = 0.8;
    const a = ramp(u, 0.6, 0.64);
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#22303c'); g.addColorStop(1, '#101a24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, 0.8, 690);
    // South Georgia coast: dark peaks
    ctx.fillStyle = mixC('#39434c', '#0d141c', 0.4);
    ctx.beginPath();
    ctx.moveTo(1000, 700); ctx.lineTo(1180, 330); ctx.lineTo(1300, 420); ctx.lineTo(1430, 280);
    ctx.lineTo(1560, 400); ctx.lineTo(1920, 640); ctx.lineTo(1920, 1080); ctx.lineTo(1000, 1080);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,228,236,0.28)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#16242f'; ctx.fillRect(0, 700, W, H - 700);
    // the little boat driven along the coast
    const along = ramp(u, 0.64, 0.76);
    boatSide(ctx, lerp(500, 1050, along), 810, 380, t, { dark: 0.8, storm: 1, rock: 0.12, sail: 1 });
    // rocks
    for (const [rx, ry, rw] of [[1240, 780, 90], [1420, 820, 70], [1600, 770, 110]]) {
      ctx.fillStyle = '#2a333c';
      ctx.beginPath(); ctx.moveTo(rx - rw / 2, 860); ctx.lineTo(rx, 760); ctx.lineTo(rx + rw / 2, 860); ctx.closePath(); ctx.fill();
    }
    E()._shake(2);
    ctx.restore();
    txt(ctx, 'MAY 8 \u2014 WITHIN 10 MILEs oF KING HAAKON BAY', 960, 140, 42, '#f2efe6');
    txt(ctx, 'THEN A HURRICANE DROVE THEM ALONG THE CoAST FoR Two DAYs', 960, 196, 28, 'rgba(242,239,230,0.7)');
  }
  // the crossing: 3 men, 50 feet of rope, 36 hours
  if (u >= 0.78) {
    CUR.dark = lerp(0.8, 0.45, ramp(u, 0.78, 0.9));
    const d = CUR.dark;
    const a = ramp(u, 0.78, 0.82);
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixC('#9fb0be', '#22303c', d * 0.9)); g.addColorStop(1, mixC('#d5dde3', '#2c3a48', d * 0.9));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, d, 680);
    // glacier slope
    ctx.fillStyle = mixC('#e8eef4', '#7e99a9', 0.2 + d * 0.4);
    ctx.beginPath(); ctx.moveTo(0, 1080); ctx.lineTo(0, 700); ctx.quadraticCurveTo(700, 560, 1200, 640);
    ctx.quadraticCurveTo(1650, 700, 1920, 880); ctx.lineTo(1920, 1080); ctx.closePath(); ctx.fill();
    // crevasse shadows
    const rnd = mulberry32(233);
    ctx.strokeStyle = `rgba(94,118,134,${0.5 - d * 0.2})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const cx2 = 200 + rnd() * 1500, cy2 = 760 + rnd() * 220;
      ctx.beginPath(); ctx.moveTo(cx2, cy2); ctx.quadraticCurveTo(cx2 + 80, cy2 - 30, cx2 + 170, cy2 - 10); ctx.stroke();
    }
    // three roped men climbing
    const climb = ramp(u, 0.82, 0.96);
    const ropeY = [905, 880, 858], ropeX = [760, 950, 1140];
    ctx.strokeStyle = '#b3a68e'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(ropeX[0] + 20, ropeY[0] - 60);
    ctx.quadraticCurveTo((ropeX[0] + ropeX[1]) / 2, ropeY[0] - 100, ropeX[1] - 20, ropeY[1] - 60);
    ctx.quadraticCurveTo((ropeX[1] + ropeX[2]) / 2, ropeY[1] - 100, ropeX[2] - 20, ropeY[2] - 60);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const px = ropeX[k] + climb * 60, py = ropeY[k] - climb * 26;
      fig(ctx, { name: 'climber' + k, x: px, y: py, h: 185, pose: pose(k === 0 ? 'press' : 'pick', { lean: 0.32, crouch: 0.42, headTilt: 0.2 }), face: faceOf(t, { psi: 0 }), o: k === 2 ? CAPTAIN_O : (k % 2 ? EXPLO2_O : EXPLO_O), t: t + k * 0.8, noStep: true, tool: k === 0 ? 'adze' : null, seed: 211 + k, alpha: a });
    }
    ctx.restore();
    numReveal(ctx, '36 HouRs', 'ACROSS UNMAPPED GLACIERs \u2014 50 FEET oF RoPE, AN ADZE, A BOX oF BIsCUITs', 760, 240, 56, ramp(u, 0.84, 0.88), td);
  }
}

// ── S6 — the math of the job: roll call inverted ────────────
function s6(ctx, u, td, t, S) {
  const { PAL, CUR, W, H, clamp, lerp, ramp, lin, mulberry32, mixC, mix, txt, numReveal, panel, faceOf, pose, shipSide, tentShape } = kit;
  const fig = E()._fig;
  const { EXPLO_O, EXPLO2_O, CAPTAIN_O } = kit;

  // roll call: 28 men, every one lights up
  if (u < 0.42) {
    CUR.dark = 0.88;
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#0a1119'; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, 0.88, 1000);
    const rnd = mulberry32(307);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const idx = r * 7 + c;
      const lit = clamp((u - 0.06 - idx * 0.008) * 8, 0, 1);
      const px = 400 + c * 190, py = 330 + r * 160;
      const o = Object.assign({}, idx % 3 ? EXPLO_O : EXPLO2_O);
      fig(ctx, { name: 'roll' + idx, x: px, y: py, h: 150, pose: pose('stand'), face: faceOf(t, { psi: 1 }), o, t: 1 + r * 2 + c, noStep: true, alpha: a * 0.95, seed: 300 + idx });
      if (lit > 0.02) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lit * a * 0.5;
        const rg = ctx.createRadialGradient(px, py - 70, 10, px, py - 70, 120);
        rg.addColorStop(0, 'rgba(255,179,71,0.5)'); rg.addColorStop(1, 'rgba(255,179,71,0)');
        ctx.fillStyle = rg; ctx.fillRect(px - 120, py - 190, 240, 240);
        ctx.restore();
      }
    }
    ctx.restore();
    const litCount = clamp(Math.round((u - 0.06) * 28 * 8), 0, 28);
    numReveal(ctx, litCount + ' / 28', 'THE RoLL CALL OF THE IMPERIAL TRANS-ANTARCTIC ExPEDITION', 960, 880, 72, a, td);
    if (u > 0.36) txt(ctx, 'EVERY NAME LIGHTs UP', 960, 960, 34, PAL.amber);
  }
  // the rescue: Yelcho, smoke on the horizon, every man off the beach
  if (u >= 0.42 && u < 0.72) {
    CUR.dark = lerp(0.85, 0.3, ramp(u, 0.42, 0.56));
    const d = CUR.dark;
    const a = ramp(u, 0.42, 0.46);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.5, 0.6), 1.22, 1050, 800);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixC('#7e93a5', '#16222e', d * 0.9)); g.addColorStop(1, mixC('#c2cfd8', '#2c3a48', d * 0.9));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    kit.nightSky(ctx, t, d, 600);
    // Elephant Island backdrop
    ctx.fillStyle = mixC('#3f4a52', '#101820', d * 0.6);
    ctx.beginPath(); ctx.moveTo(1350, 640); ctx.lineTo(1520, 340); ctx.lineTo(1660, 400); ctx.lineTo(1800, 320);
    ctx.lineTo(1920, 560); ctx.lineTo(1920, 1080); ctx.lineTo(1350, 1080); ctx.closePath(); ctx.fill();
    ctx.fillStyle = mixC(PAL.sea, PAL.seaN, d * 0.7); ctx.fillRect(0, 650, W, H - 650);
    // the Yelcho: small tug, smoke on the horizon
    const ty = 700, tx = lerp(300, 700, ramp(u, 0.5, 0.62));
    ctx.fillStyle = mixC('#1a222c', '#0a1016', d * 0.4);
    ctx.beginPath();
    ctx.moveTo(tx - 90, ty); ctx.lineTo(tx - 80, ty - 34); ctx.lineTo(tx + 70, ty - 38); ctx.lineTo(tx + 96, ty - 12); ctx.lineTo(tx + 90, ty);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(tx - 20, ty - 62, 26, 26);
    ctx.strokeStyle = 'rgba(238,244,248,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(tx - 20, ty - 62, 26, 26);
    // funnel smoke
    const rnd = mulberry32(Math.floor(t * 3) + 3);
    ctx.fillStyle = `rgba(60,70,80,${0.5 - d * 0.25})`;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(tx - 7 - k * 22, ty - 70 - k * 24, 12 + k * 6, 0, TAU); ctx.fill(); }
    // men on the beach waving
    for (let k = 0; k < 5; k++) {
      const wav = Math.sin(t * 4 + k * 1.1);
      fig(ctx, { name: 'beach' + k, x: 900 + k * 120, y: 900 - (k % 2) * 10, h: 175, pose: pose('reachR', { lean: -0.04 + wav * 0.03, Ls: -120, Rs: 130 }), face: faceOf(t, { psi: 2, smile: 0.7 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k, noStep: true, seed: 321 + k, alpha: a });
    }
    ctx.restore();
    txt(ctx, 'AUGUsT 30, 1916 \u2014 SMokE oN THE HoRIZoN', 960, 150, 42, mix('#101820', '#f2efe6', d));
    txt(ctx, 'THE FOURTH RESCUE SHIP. THE THrE BEFORE WERE TURNED BACK BY THE PACK.', 960, 208, 27, mix('#101820', 'rgba(242,239,230,0.7)', d));
    numReveal(ctx, 'ALL 22', 'oFF THE BEACH AND ALIVE, IN UNDER AN HouR', 480, 330, 62, ramp(u, 0.56, 0.6), td);
  }
  // Punta Arenas + the final accounting
  if (u >= 0.72 && u < 0.9) {
    CUR.dark = 0.25;
    const a = ramp(u, 0.72, 0.76);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.74, 0.84), 1.2, 800, 860);
    ctx.fillStyle = mixC('#dfe7ec', PAL.night, 0.12); ctx.fillRect(0, 0, W, H);
    // harbour
    ctx.fillStyle = mixC(PAL.sea, PAL.seaN, 0.25); ctx.fillRect(0, 700, W, H - 700);
    shipSide(ctx, 1200, 720, 460, t, { dark: 0.15 });
    // dock: the whole crew lined up
    for (let k = 0; k < 8; k++) {
      fig(ctx, { name: 'punta' + k, x: 300 + k * 130, y: 920 + (k % 2) * 8, h: 165, pose: pose(k % 3 ? 'stand' : 'idle'), face: faceOf(t, { psi: k % 2 ? 1 : 2, smile: 0.4 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k, noStep: true, seed: 341 + k, alpha: a });
    }
    ctx.restore();
    numReveal(ctx, 'PUNTA ARENAs', 'SEPTEMBER 3, 1916 \u2014 ALMosT Two YEARs AFTER THEY sAILED', 640, 300, 48, ramp(u, 0.76, 0.8), td);
    numReveal(ctx, '22 MoNTHs', 'oF SHIPWRECK, DRIFTING ICE, AND OPEN-BoAT ocEAN', 640, 430, 54, ramp(u, 0.82, 0.86), td);
  }
  // the empty dock bookend + subscribe card
  if (u >= 0.9) {
    CUR.dark = 0.4;
    const a = ramp(u, 0.9, 0.94);
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9fb0be'); g.addColorStop(1, '#5e7280');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = mixC(PAL.sea, PAL.seaN, 0.4); ctx.fillRect(0, 640, W, H - 640);
    ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 640); ctx.lineTo(W, 640); ctx.stroke();
    // ghost of the ship on the horizon
    ctx.save(); ctx.globalAlpha = a * 0.35;
    shipSide(ctx, 1180, 646, 420, t, { dark: 0.4 });
    ctx.restore();
    // quay, empty
    ctx.fillStyle = '#8a95a0'; ctx.fillRect(0, 880, W, H - 880);
    ctx.strokeStyle = 'rgba(74,90,102,0.5)'; ctx.lineWidth = 4;
    for (let x = -40; x < W + 80; x += 120) { ctx.beginPath(); ctx.moveTo(x, 880); ctx.lineTo(x - 30, H); ctx.stroke(); }
    txt(ctx, 'THE JOB WAs NEVER THE CROSSING.', 960, 320, 52, '#101820');
    txt(ctx, 'IT WAs BRINGING EVERY MAN HoME.', 960, 396, 52, '#8a2f1f');
    ctx.restore();
  }
}

module.exports = { s4, s5, s6 };
