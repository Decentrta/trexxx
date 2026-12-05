'use strict';
// ============================================================
// EPISODE 3 — What Did a Polar Expedition Crewman Actually Do All Day?
// Engine (sections s0–s3; s4–s6 in scenes.js).
// Every section fn: (ctx, u, td, t, S) — u 0..1 gates sequencing,
// td = seconds since section start drives continuous motion.
// Physics rule: gait speed (px/s) must equal actual displacement speed;
// walkers use linear position tracks (kit.lin), never smoothstep.
// ============================================================
const kit = require('./kit.js');
const {
  TAU, W, H, clamp, lerp, ramp, bump, lin, mulberry32, PAL, CUR, mixC, mix, txt, txtW,
  numReveal, panel, sourceCard, factChip, grain, pose, drawPerson, IL, faceOf, clockDial,
  floeGround, shipSide, dogSide, boatSide, tentShape, snowFall, flame, windStreaks,
  EXPLO_O, EXPLO2_O, CAPTAIN_O, SAILOR3_O,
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
  if (CUR.dark > 0.55 && !P.rim) {
    P = Object.assign({}, P, { rim: 1, face: Object.assign({}, P.face, { glow: 1 }) });
  }
  const dbg = drawPerson(ctx, P);
  if (P.name) ST.fig[P.name] = { x: P.x, y: P.y, loc: dbg, pose: P.pose && P.pose.name };
  return dbg;
}

// ── scene systems ───────────────────────────────────────────
// London dock, 1914: warehouse silhouettes, quay, moored water
function dockBG(ctx, t, opts = {}) {
  const d = opts.dark || 0;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixC('#b9c5ce', PAL.night, d * 0.85));
  g.addColorStop(0.62, mixC('#d5dde3', PAL.storm, d * 0.8));
  g.addColorStop(1, mixC('#8fa0ac', PAL.night, d * 0.85));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // warehouse skyline
  ctx.fillStyle = mixC('#7c8894', PAL.storm, 0.35 + d * 0.4);
  ctx.fillRect(0, 120, W, 380);
  ctx.fillStyle = mixC('#8f9aa5', PAL.storm, 0.45 + d * 0.35);
  for (const [bx, bw, bh] of [[0, 260, 250], [270, 200, 330], [480, 300, 220], [790, 240, 300], [1040, 320, 240], [1370, 240, 320], [1620, 300, 230]]) {
    ctx.fillRect(bx, 500 - bh, bw, bh + 10);
    ctx.fillStyle = mixC('#6d7883', PAL.storm, 0.4 + d * 0.4);
    for (let wx = bx + 24; wx < bx + bw - 30; wx += 52) {
      ctx.fillStyle = mixC('#5f6a75', PAL.storm, 0.45 + d * 0.4);
      ctx.fillRect(wx, 500 - bh + 26, 26, 40);
    }
    ctx.fillStyle = mixC('#8f9aa5', PAL.storm, 0.45 + d * 0.35);
  }
  // crane
  ctx.strokeStyle = mixC('#4f5a64', PAL.night, d * 0.5); ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1210, 500); ctx.lineTo(1210, 210); ctx.lineTo(1470, 260); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1440, 258); ctx.lineTo(1440, 420); ctx.stroke();
  // evening: a scattering of lit warehouse windows
  if (d > 0.45) {
    const lr = mulberry32(77);
    for (let k = 0; k < 22; k++) {
      const wx2 = lr() * W, wy2 = 220 + lr() * 240;
      ctx.fillStyle = `rgba(255,206,120,${(0.2 + 0.35 * lr()).toFixed(3)})`;
      ctx.fillRect(wx2, wy2, 26, 40);
    }
  }
  // gulls working the quay
  for (let i = 0; i < 3; i++) {
    const gx = ((i * 640 + t * (26 + i * 9)) % (W + 300)) - 150, gy = 150 + 40 * Math.sin(t * 0.7 + i * 2) + i * 46;
    const wv = Math.sin(t * 7 + i) * 6;
    ctx.strokeStyle = `rgba(24,32,40,${(0.55 - d * 0.3).toFixed(3)})`; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx - 14, gy - wv); ctx.quadraticCurveTo(gx, gy + 6, gx + 14, gy - wv); ctx.stroke();
  }
  // dock water below quay
  ctx.fillStyle = mixC(PAL.sea, PAL.seaN, d * 0.7); ctx.fillRect(0, 560, W, H - 560);
  for (let i = 0; i < 8; i++) {
    const wx = ((i * 240 + t * (14 + i * 5)) % (W + 200)) - 100;
    ctx.strokeStyle = `rgba(214,228,236,${0.16 + (i % 3) * 0.05})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wx, 590 + (i % 4) * 40); ctx.quadraticCurveTo(wx + 80, 584 + (i % 4) * 40, wx + 160, 590 + (i % 4) * 40); ctx.stroke();
  }
  // lamplight sheen on the water
  const sheen = ctx.createLinearGradient(W * 0.72, 560, W * 0.72, H);
  sheen.addColorStop(0, `rgba(255,224,160,${(0.12 - d * 0.06).toFixed(3)})`); sheen.addColorStop(1, 'rgba(255,224,160,0)');
  ctx.fillStyle = sheen; ctx.fillRect(W * 0.72 - 70, 560, 140, H - 560);
}
// ship beset: floes packed tight around the hull
function besetField(ctx, t, opts = {}) {
  const d = opts.dark || 0, hor = 560;
  const g = ctx.createLinearGradient(0, 0, 0, hor);
  g.addColorStop(0, mixC(PAL.sky, PAL.night, d * 0.9)); g.addColorStop(1, mixC(mixC(PAL.skyD, PAL.storm, d * 0.85), '#d98a54', kit.duskK(d)));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor);
  kit.nightSky(ctx, t, d, hor);
  if (d < 0.55) kit.sunGlow(ctx, t, d, W * 0.3, 130 + Math.sin(t * 0.04) * 14);
  kit.clouds(ctx, t, d);
  ctx.fillStyle = mixC(PAL.sea, PAL.seaN, d * 0.7); ctx.fillRect(0, hor - 10, W, H - hor + 10);
  // packed floes: irregular white plates with dark leads
  const rnd = mulberry32(opts.seed || 53);
  for (let i = 0; i < 26; i++) {
    const fx = rnd() * W, fy = hor + 30 + rnd() * (H - hor - 80), fw = 130 + rnd() * 320, fh = 40 + rnd() * 60;
    ctx.fillStyle = mixC('#eef4f8', PAL.iceDD, 0.2 + d * 0.5);
    ctx.beginPath();
    ctx.moveTo(fx - fw / 2, fy);
    ctx.lineTo(fx - fw * 0.2, fy - fh * 0.5); ctx.lineTo(fx + fw * 0.25, fy - fh * 0.42);
    ctx.lineTo(fx + fw / 2, fy); ctx.lineTo(fx + fw * 0.2, fy + fh * 0.55); ctx.lineTo(fx - fw * 0.25, fy + fh * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(126,153,169,${0.4 - d * 0.2})`; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(0.5 - d * 0.3).toFixed(3)})`; ctx.lineWidth = 2;   // top-lit edge
    ctx.beginPath(); ctx.moveTo(fx - fw * 0.2, fy - fh * 0.5); ctx.lineTo(fx + fw * 0.25, fy - fh * 0.42); ctx.stroke();
  }
  // snow sparkle, twinkling
  const spk = mulberry32((opts.seed || 53) + 5);
  for (let i = 0; i < 40; i++) {
    const sx2 = spk() * W, sy2 = hor + 40 + spk() * (H - hor - 60);
    const tw = 0.4 + 0.6 * Math.sin(t * (1.5 + spk() * 2) + i * 1.7);
    ctx.fillStyle = `rgba(255,255,255,${(0.35 * tw * (1 - d * 0.7)).toFixed(3)})`;
    ctx.fillRect(sx2, sy2, 3, 3);
  }
  // pressure ridge wall in the far field
  ctx.fillStyle = mixC('#dde7ee', PAL.slate, 0.3 + d * 0.4);
  ctx.beginPath(); ctx.moveTo(0, hor + 6);
  for (let x = 0; x <= W; x += 120) ctx.lineTo(x, hor + 6 - (x % 240 === 0 ? 44 : 12));
  ctx.lineTo(W, hor + 6); ctx.lineTo(0, hor + 6); ctx.closePath(); ctx.fill();
}
// Antarctica map with dotted crossing route
function antMap(ctx, a, done = 0) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = PAL.night; ctx.fillRect(0, 0, W, H);
  // continent silhouette
  ctx.fillStyle = '#dde7ee';
  ctx.beginPath();
  ctx.moveTo(660, 380); ctx.quadraticCurveTo(820, 300, 1020, 330); ctx.quadraticCurveTo(1240, 300, 1360, 390);
  ctx.quadraticCurveTo(1450, 470, 1330, 560); ctx.quadraticCurveTo(1420, 640, 1250, 700);
  ctx.quadraticCurveTo(1050, 780, 860, 720); ctx.quadraticCurveTo(640, 700, 610, 580);
  ctx.quadraticCurveTo(560, 470, 660, 380);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 4; ctx.stroke();
  // route: Weddell-side landing to Ross-side, dotted
  ctx.setLineDash([16, 14]); ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.strokeStyle = done > 0.5 ? PAL.rust : PAL.amber;
  ctx.beginPath(); ctx.moveTo(880, 640); ctx.quadraticCurveTo(1000, 500, 1150, 480); ctx.stroke();
  ctx.setLineDash([]);
  txt(ctx, 'LAND oN THE WEDDELL SEA CoAST', 880, 700, 30, 'rgba(214,210,196,0.75)');
  txt(ctx, 'CROSS oN FooT \u2192 THE OTHER SIDE', 1300, 440, 30, 'rgba(214,210,196,0.75)');
  txt(ctx, 'SoUTH PoLE', 1010, 560, 26, 'rgba(214,210,196,0.5)');
  ctx.restore();
}

// ── S0 — departure ──────────────────────────────────────────
function s0(ctx, u, td, t, S) {
  CUR.dark = 0.05;
  ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  // close: boots on the quay
  if (u < 0.17) {
    const a = ramp(u, 0.02, 0.05) * (1 - ramp(u, 0.14, 0.17));
    ctx.save(); ctx.globalAlpha = a;
    dockBG(ctx, t, { dark: 0 });
    // stone quay foreground
    ctx.fillStyle = '#9aa6b0'; ctx.fillRect(0, 640, W, H - 640);
    ctx.strokeStyle = 'rgba(74,90,102,0.5)'; ctx.lineWidth = 4;
    for (let x = -40; x < W + 80; x += 120) { ctx.beginPath(); ctx.moveTo(x, 640); ctx.lineTo(x - 30, H); ctx.stroke(); }
    const step = Math.sin(td * 5);
    for (const [dx, ph] of [[-40, 0], [40, Math.PI]]) {
      const lift = Math.max(0, Math.sin(td * 5 + ph)) * 14;
      ctx.fillStyle = '#2a2620';
      ctx.beginPath(); ctx.ellipse(960 + dx + step * 10 * Math.cos(ph), 780 - lift, 44, 15, 0, 0, TAU); ctx.fill();
    }
    txt(ctx, 'LoNDoN DoCKs \u2014 AUGUST 1914', 960, 200, 42, 'rgba(16,24,32,0.75)');
    ctx.restore();
  }
  // wide: Endurance at the berth, queue boarding, dogs, workers
  if (u >= 0.15 && u < 0.55) {
    const a = ramp(u, 0.15, 0.19);
    ctx.save(); ctx.globalAlpha = a;
    const z = lerp(1.4, 0.82, ramp(u, 0.18, 0.5));
    ctx.translate(960, 700); ctx.scale(z, z); ctx.translate(-960, -700);
    dockBG(ctx, t, { dark: 0 });
    // ship moored right of frame, waterline 780
    shipSide(ctx, 1020, 790, 820, t, { dark: 0 });
    // gangplank quay -> deck (queue feet track this line)
    ctx.strokeStyle = '#5c4a34'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(400, 890); ctx.lineTo(870, 778); ctx.stroke();
    // boarding queue: 452 px path / 6.25 s loop = 72 px/s
    for (let k = 0; k < 5; k++) {
      const p = ((td * 0.16 + k * 0.19) % 1);
      const fx = lerp(420, 860, p), fy = lerp(884, 782, p);
      if (p > 0.98) continue;
      fig(ctx, { x: fx, y: fy, h: 240, pose: pose('walk', { crouch: 0.04 }), face: faceOf(t, { psi: 0.2 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k * 3, speed: 72, vx: 1, seed: 10 + k, alpha: ramp(p, 0, 0.06) * (1 - ramp(p, 0.9, 0.98)) });
    }
    // kennels + dogs on the quay
    for (const kx of [240, 360]) {
      ctx.fillStyle = '#8a6b46'; ctx.fillRect(kx - 70, 830, 140, 74);
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4; ctx.strokeRect(kx - 70, 830, 140, 74);
      ctx.beginPath(); ctx.moveTo(kx - 78, 830); ctx.lineTo(kx, 788); ctx.lineTo(kx + 78, 830); ctx.stroke();
    }
    dogSide(ctx, 180, 920, 0.85, t, { dir: 1 }); dogSide(ctx, 560, 928, 0.8, t + 2, { dir: -1 });
    // dock workers for scale
    fig(ctx, { x: 700, y: 916, h: 205, pose: pose('stand'), face: faceOf(t, { psi: 1 }), o: SAILOR3_O, t, seed: 31 });
    fig(ctx, { x: 1650, y: 912, h: 210, pose: pose('idle', { headTurn: -0.2 }), face: faceOf(t, { psi: 2 }), o: SAILOR3_O, t: t + 2, seed: 32 });
    ctx.restore();
    numReveal(ctx, '28 MEN', 'SHIP\u2019S CoMPANY oF THE ENDURANCE', 1470, 260, 84, ramp(u, 0.26, 0.3), td);
    numReveal(ctx, '69 DoGs', 'CANADIAN SLEDGE TEAMS, DECKED IN KENNELS', 560, 200, 62, ramp(u, 0.36, 0.4), td);
    numReveal(ctx, '1 CAT', 'MRs. CHIPPY \u2014 THE CARPENTER\u2019s CAT', 560, 330, 56, ramp(u, 0.44, 0.48), td);
  }
  // the plan: map diagram
  if (u >= 0.5 && u < 0.74) {
    const a = ramp(u, 0.5, 0.54) * (1 - ramp(u, 0.71, 0.74));
    antMap(ctx, a);
    if (a > 0.05) {
      CUR.dark = 0.9;
      numReveal(ctx, '1,800 MILES', 'oN FooT \u2014 A CROSSING No oNE HAD EVER MADE', 960, 880, 76, ramp(u, 0.56, 0.6), td);
    }
  }
  // sailing south
  if (u >= 0.72) {
    const a = ramp(u, 0.72, 0.76);
    ctx.save(); ctx.globalAlpha = a;
    const d2 = lerp(0.15, 0.45, ramp(u, 0.72, 0.95));
    CUR.dark = d2;
    ctx.fillStyle = mixC(PAL.paper, PAL.night, d2 * 0.9); ctx.fillRect(0, 0, W, H);
    const hy = 600;
    ctx.fillStyle = mixC(PAL.sea, PAL.seaN, d2 * 0.8); ctx.fillRect(0, hy, W, H - hy);
    ctx.strokeStyle = `rgba(214,210,196,${0.4})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
    const sx2 = lerp(1250, 820, ramp(u, 0.74, 0.97));
    shipSide(ctx, sx2, hy + 8, 300, t, { dark: d2, tilt: Math.sin(t * 0.8) * 0.02 });
    // gulls
    const rnd = mulberry32(11);
    ctx.strokeStyle = `rgba(16,24,32,${0.5 - d2 * 0.3})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const gx = ((rnd() * W + t * (30 + rnd() * 40)) % (W + 100)) - 50, gy = 200 + rnd() * 260;
      ctx.beginPath(); ctx.moveTo(gx - 14, gy); ctx.quadraticCurveTo(gx, gy - 9, gx + 14, gy); ctx.stroke();
    }
    txt(ctx, 'DECEMBER 5, 1914 \u2014 ENDURANCE SAILS FRoM SoUTH GEoRGIA', 960, 150, 36, mix('#101820', '#f2efe6', d2));
    ctx.restore();
  }
}

// ── S1 — the trap ───────────────────────────────────────────
function s1(ctx, u, td, t, S) {
  const D = S.sections[1].t1 - S.sections[1].t0;
  // pushing through loose pack, lookout aloft
  if (u < 0.2) {
    CUR.dark = 0.1;
    const a = ramp(u, 0.01, 0.04);
    ctx.save(); ctx.globalAlpha = a;
    const z = lerp(1.15, 0.95, ramp(u, 0.05, 0.18));
    ctx.translate(960, 620); ctx.scale(z, z); ctx.translate(-960, -620);
    // loose pack: dark leads between plates; the ship noses through
    ctx.fillStyle = mixC(PAL.sky, PAL.storm, 0.15); ctx.fillRect(0, 0, W, 560);
    ctx.fillStyle = PAL.sea; ctx.fillRect(0, 550, W, H - 550);
    const rnd = mulberry32(71);
    for (let i = 0; i < 20; i++) {
      const fx = ((i * 213 + 40) % (W + 300)) - 150, fy = 590 + rnd() * (H - 640), fw = 160 + rnd() * 260;
      ctx.fillStyle = mixC('#eef4f8', PAL.iceDD, 0.25);
      ctx.beginPath(); ctx.moveTo(fx - fw / 2, fy);
      ctx.lineTo(fx - fw * 0.2, fy - 22); ctx.lineTo(fx + fw * 0.3, fy - 18);
      ctx.lineTo(fx + fw / 2, fy); ctx.lineTo(fx - fw * 0.15, fy + 26);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(126,153,169,0.4)'; ctx.lineWidth = 2.6; ctx.stroke();
    }
    const shipX = lerp(1150, 780, ramp(u, 0.02, 0.19));
    shipSide(ctx, shipX, 610, 620, t, { dark: 0, tilt: 0.02 });
    // lookout in the crow's nest on the mainmast
    const mastX = shipX + 620 * 0.52, nestY = 610 - 620 * 0.13 * 3.6;
    ctx.fillStyle = '#5c4a34'; ctx.fillRect(mastX - 26, nestY, 52, 34);
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4; ctx.strokeRect(mastX - 26, nestY, 52, 34);
    fig(ctx, { x: mastX, y: nestY + 6, h: 150, pose: pose('reachR', { lean: 0.02 }), face: faceOf(t, { psi: 0 }), o: CAPTAIN_O, t, noStep: true, seed: 41, alpha: a });
    txt(ctx, 'THE WEDDELL SEA \u2014 WEAVING THE LEADS', 960, 140, 40, 'rgba(16,24,32,0.7)');
    ctx.restore();
  }
  // January 18: the leads close
  if (u >= 0.18 && u < 0.44) {
    CUR.dark = lerp(0.1, 0.45, ramp(u, 0.34, 0.44));
    const a = ramp(u, 0.18, 0.22);
    ctx.save(); ctx.globalAlpha = a;
    besetField(ctx, t, { dark: CUR.dark });
    shipSide(ctx, 660, 640, 700, t, { dark: CUR.dark, tilt: Math.sin(t * 0.7) * 0.015 });
    // floes pressing against the hull
    for (const [px, dir2] of [[430, 1], [1420, -1]]) {
      const push = 14 * Math.sin(t * 0.9);
      ctx.fillStyle = mixC('#eef4f8', PAL.iceDD, 0.3 + CUR.dark * 0.4);
      ctx.beginPath(); ctx.moveTo(px + push * dir2, 700);
      ctx.lineTo(px + dir2 * -120, 640); ctx.lineTo(px + dir2 * -60, 620);
      ctx.lineTo(px + dir2 * 150, 660); ctx.lineTo(px + dir2 * 190, 720);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(126,153,169,0.45)'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
    numReveal(ctx, 'BESET', 'JANUARY 18, 1915 \u2014 FRoZEN IN, SoLID WHITE To THE HoRIZoN', 960, 250, 110, ramp(u, 0.24, 0.28), td);
    numReveal(ctx, '1 DAY\u2019s SAIL', 'FRoM THE ANTARCTIC CoAST SHE WAS AIMED AT', 1440, 700, 58, ramp(u, 0.33, 0.37), td);
  }
  // the fist closes: pressure on the hull
  if (u >= 0.44 && u < 0.66) {
    CUR.dark = lerp(0.45, 0.72, ramp(u, 0.5, 0.62));
    const a = ramp(u, 0.44, 0.48);
    ctx.save(); ctx.globalAlpha = a;
    besetField(ctx, t, { dark: CUR.dark, seed: 97 });
    const lift = Math.sin(td * 1.4) * 8;
    shipSide(ctx, 620, 660 - lift, 760, t, { dark: CUR.dark, tilt: 0.05 + Math.sin(td * 1.4) * 0.02 });
    // pressure ridge slamming the bow
    const slm = Math.max(0, Math.sin(td * 1.4));
    ctx.fillStyle = mixC('#e3ebf1', PAL.slate, 0.35 + CUR.dark * 0.4);
    ctx.beginPath(); ctx.moveTo(300, 700);
    ctx.lineTo(420 - slm * 60, 560 - slm * 40); ctx.lineTo(520, 700);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(126,153,169,0.5)'; ctx.lineWidth = 3.4; ctx.stroke();
    if (slm > 0.92) { ctx.fillStyle = `rgba(255,255,255,${0.4 * (slm - 0.92) * 12})`; ctx.fillRect(0, 0, W, H); }
    fig(ctx, { name: 'deck1', x: 1180, y: 780, h: 200, pose: pose('shock', { lean: 0.08 }), face: faceOf(t, { psi: 2, fear: slm }), o: EXPLO_O, t, noStep: true, seed: 51, alpha: a });
    fig(ctx, { name: 'deck2', x: 1330, y: 788, h: 195, pose: pose('stare', { headTurn: 0.4 }), face: faceOf(t, { psi: 2, fear: slm * 0.6 }), o: EXPLO2_O, t: t + 1, noStep: true, seed: 52, alpha: a });
    ctx.restore();
    txt(ctx, 'THE ICE LIFTS HER, TWIsTs HER, AND LETS HER FALL', 960, 160, 42, mix('#101820', '#f2efe6', CUR.dark), 'center');
    numReveal(ctx, '3oo ToNs', 'oF WooD HELD IN A FIsT oF ICE', 960, 880, 66, ramp(u, 0.52, 0.56), td);
  }
  // polar night: football on the floe by moonlight
  if (u >= 0.66) {
    CUR.dark = 0.85;
    const a = ramp(u, 0.66, 0.7);
    ctx.save(); ctx.globalAlpha = a;
    floeGround(ctx, t, { dark: 0.85, hor: 620, seed: 15 });
    shipSide(ctx, 1220, 660, 620, t, { dark: 0.85 });
    // two men, football
    const kick = Math.sin(td * 2.2);
    fig(ctx, { name: 'foot1', x: 760, y: 920, h: 210, pose: pose('strike', { lean: kick * 0.1 }), face: faceOf(t, { psi: 0, smile: 0.6 }), o: EXPLO_O, t, noStep: true, seed: 61, alpha: a });
    fig(ctx, { name: 'foot2', x: 1060, y: 924, h: 208, pose: pose('run', { lean: 0.1 }), face: faceOf(t, { psi: 2 }), o: EXPLO2_O, t: t + 1, noStep: true, seed: 62, alpha: a });
    const bx = 900 + kick * 40, by = 912 - Math.abs(kick) * 46;
    ctx.fillStyle = '#1a222c'; ctx.beginPath(); ctx.arc(bx, by, 14, 0, TAU); ctx.fill();
    tentShape(ctx, 480, 880, 150, 110, 0.85);
    ctx.restore();
    txt(ctx, 'PoLAR NIGHT \u2014 THE SUN WiLL NoT RIsE FoR MoNTHs', 960, 150, 42, '#f2efe6');
    txt(ctx, 'CoNCERTs. A NEWsPAPER. FooTBALL BY MooNLIGHT.', 960, 210, 30, 'rgba(242,239,230,0.65)');
  }
}

// ── S2 — the actual daily job ───────────────────────────────
function s2(ctx, u, td, t, S) {
  const D = S.sections[2].t1 - S.sections[2].t0;
  // dog teams + sledge crossing the floe
  if (u < 0.24) {
    CUR.dark = 0.08;
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    floeGround(ctx, t, { dark: 0.08, hor: 520, sun: 1, seed: 23 });
    // team travels right; distance 2300 px over the beat window at u 0.02..0.21
    const prog = lin(u, 0.02, 0.21);
    const spd = Math.round(2300 / (0.19 * D));
    const bx = lerp(-350, 1950, prog);
    kit.heroCam(ctx, ramp(u, 0.03, 0.1), 1.26, clamp(bx + 200, 500, 1420), 880);
    // sledge
    ctx.save(); ctx.translate(bx + 130, 950);
    ctx.fillStyle = '#7a5c3a'; ctx.fillRect(-90, -18, 180, 12);
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4; ctx.strokeRect(-90, -18, 180, 12);
    ctx.strokeStyle = '#8a97a3'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-90, -6); ctx.quadraticCurveTo(-120, 8, -150, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(90, -6); ctx.quadraticCurveTo(120, 8, 150, 10); ctx.stroke();
    // cargo
    ctx.fillStyle = '#b3a68e'; ctx.fillRect(-60, -52, 120, 34);
    ctx.strokeStyle = '#6b5a42'; ctx.lineWidth = 3; ctx.strokeRect(-60, -52, 120, 34);
    ctx.restore();
    // 4 dogs in tandem ahead of the sledge
    for (let k = 0; k < 4; k++) dogSide(ctx, bx - 60 - k * 120, 952 - (k % 2) * 4, 0.9, t + k * 0.35, { dir: 1, run: 1 });
    // two men hauling behind + one driving
    fig(ctx, { name: 'haul1', x: bx + 330, y: 956, h: 200, pose: pose('run', { lean: 0.16 }), face: faceOf(t, { psi: 0 }), o: EXPLO_O, t, speed: spd, vx: 1, seed: 71, alpha: a });
    fig(ctx, { name: 'haul2', x: bx + 470, y: 960, h: 196, pose: pose('run', { lean: 0.16 }), face: faceOf(t, { psi: 0 }), o: EXPLO2_O, t: t + 0.4, speed: spd, vx: 1, seed: 72, alpha: a });
    ctx.restore();
    txt(ctx, 'DAWN WATCH \u2014 ExERCisE THE TEAMS, WHAT YOU DROw', 960, 140, 38, 'rgba(16,24,32,0.7)');
    numReveal(ctx, '8,0oo LBS', 'oF SLEDGE, GEAR, AND WILL PoWERED BY DoGs', 1600, 260, 64, ramp(u, 0.1, 0.14), td);
  }
  // seal hunt: fresh meat + blubber fuel
  if (u >= 0.24 && u < 0.5) {
    CUR.dark = 0.1;
    const a = ramp(u, 0.24, 0.28);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.28, 0.34), 1.22, 1000, 880);
    floeGround(ctx, t, { dark: 0.1, hor: 560, sun: 1, seed: 37 });
    snowFall(ctx, t, 0.35);
    // seal hauled out on the floe
    const sy2 = 930;
    ctx.fillStyle = '#6b7d89';
    ctx.beginPath(); ctx.ellipse(1150, sy2 - 26, 150, 46, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1280, sy2 - 44, 42, 30, -0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a5a66'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(1310, sy2 - 58); ctx.lineTo(1330, sy2 - 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1030, sy2 - 20); ctx.quadraticCurveTo(970, sy2 - 6, 950, sy2); ctx.stroke();
    // hunter approaching low
    const hx = lerp(760, 900, ramp(u, 0.28, 0.42));
    fig(ctx, { name: 'hunter', x: hx, y: 950, h: 210, pose: pose(ramp(u, 0.28, 0.4) > 0.9 ? 'pick' : 'walk', { crouch: ramp(u, 0.28, 0.4) * 0.35, lean: 0.2 }), face: faceOf(t, { psi: 0 }), o: EXPLO2_O, t, speed: ramp(u, 0.28, 0.4) > 0.9 ? 0 : Math.round(1400 / (0.12 * D)), vx: 1, seed: 81, alpha: a });
    fig(ctx, { name: 'spotter', x: 600, y: 940, h: 195, pose: pose('kneel', { lean: 0.15 }), face: faceOf(t, { psi: 0 }), o: EXPLO_O, t: t + 1, noStep: true, seed: 82, alpha: a });
    ctx.restore();
    txt(ctx, 'HUNT PARTIEs \u2014 SEAL MEAT AND BLUBBER, oR SCURVY WINS', 960, 150, 38, 'rgba(16,24,32,0.7)');
    numReveal(ctx, 'BLUBBER', 'FUEL FoR THE STovE. MEAT AGAINsT SCURVY.', 560, 300, 60, ramp(u, 0.36, 0.4), td);
  }
  // food mathematics
  if (u >= 0.5 && u < 0.76) {
    CUR.dark = 0.12;
    const a = ramp(u, 0.5, 0.54);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = mixC(PAL.paper, PAL.night, 0.75); ctx.fillRect(0, 0, W, H);
    // two ration bars
    const bw = 1100, x0 = 410;
    const w1 = bw * lerp(0.1, 1, ramp(u, 0.54, 0.64)), w2v = bw * lerp(0.1, 0.453, ramp(u, 0.62, 0.72));
    ctx.fillStyle = PAL.amber; ctx.fillRect(x0, 380, w1, 110);
    ctx.strokeStyle = '#6e4a10'; ctx.lineWidth = 4; ctx.strokeRect(x0, 380, Math.max(w1, 4), 110);
    ctx.fillStyle = PAL.slate; ctx.fillRect(x0, 610, w2v, 110);
    ctx.strokeStyle = '#3f4a52'; ctx.lineWidth = 4; ctx.strokeRect(x0, 610, Math.max(w2v, 4), 110);
    txt(ctx, '5,512 CAL \u2014 SLEDGING RATIoN, PER MAN, PER DAY', x0 + 20, 435, 44, '#101820', 'left');
    txt(ctx, '2,500 CAL \u2014 AN oRDINARY DAY AT HoME', x0 + 20, 665, 40, '#f2efe6', 'left');
    txt(ctx, 'HAULING A SLEDGE IN PoLAR CoLD BURNs A FURNACE LoAD', 960, 820, 34, 'rgba(242,239,230,0.7)');
    ctx.restore();
    numReveal(ctx, '\u00D72.2', 'THE SLEDGING RATIoN WAS MoRE THAN DoUBLE A NoRMAL DAY', 1520, 500, 88, ramp(u, 0.66, 0.7), td);
  }
  // the stores get counted
  if (u >= 0.76) {
    CUR.dark = 0.14;
    const a = ramp(u, 0.76, 0.8);
    ctx.save(); ctx.globalAlpha = a;
    floeGround(ctx, t, { dark: 0.14, hor: 500, sun: 1, seed: 41 });
    // flour sacks
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) {
      const sx2 = 500 + c * 130 + r * 65, sy2 = 900 - r * 62;
      ctx.fillStyle = '#cbbfa4';
      ctx.beginPath(); ctx.ellipse(sx2, sy2, 62, 34, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#a5987c'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(sx2 - 20, sy2 - 26); ctx.quadraticCurveTo(sx2, sy2 - 44, sx2 + 20, sy2 - 26); ctx.stroke();
    }
    // ration crates
    for (const [cx2, cy2] of [[1050, 905], [1180, 905], [1115, 835]]) {
      ctx.fillStyle = '#8a6b46'; ctx.fillRect(cx2 - 60, cy2 - 66, 120, 66);
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4; ctx.strokeRect(cx2 - 60, cy2 - 66, 120, 66);
      ctx.beginPath(); ctx.moveTo(cx2 - 60, cy2 - 66); ctx.lineTo(cx2 + 60, cy2); ctx.moveTo(cx2 + 60, cy2 - 66); ctx.lineTo(cx2 - 60, cy2); ctx.stroke();
    }
    // cook with the single cup
    fig(ctx, { name: 'cook', x: 1560, y: 920, h: 215, pose: pose('stand', { headTilt: 0.12 }), face: faceOf(t, { psi: 2, smile: 0.2 }), o: EXPLO_O, t, tool: 'cup', noStep: true, seed: 91, alpha: a });
    ctx.restore();
    numReveal(ctx, '10 WEEKs', 'oF FLoUR LEFT', 500, 300, 64, ramp(u, 0.8, 0.84), td);
    numReveal(ctx, '3 MoNTHs', 'oF SLEDGING RATIoNs', 1180, 300, 64, ramp(u, 0.86, 0.9), td);
    numReveal(ctx, '1 CUP', 'oF TEA PER MAN, PER MoRNING \u2014 To STRETCH THE FUEL', 1560, 430, 62, ramp(u, 0.92, 0.96), td);
  }
}

// ── S3 — EMERGENCY: the ship dies ───────────────────────────
function s3(ctx, u, td, t, S) {
  const dark = lerp(0.2, 0.92, ramp(u, 0.18, 0.42));
  CUR.dark = dark;
  // the pressure comes in waves
  if (u < 0.2) {
    const a = ramp(u, 0.01, 0.05);
    ctx.save(); ctx.globalAlpha = a;
    besetField(ctx, t, { dark: dark * 0.7, seed: 131 });
    const wav = Math.sin(td * 2.1);
    _shake(3 + Math.max(0, wav) * 7);
    shipSide(ctx, 580, 680 - Math.max(0, wav) * 22, 780, t, { dark: dark * 0.7, tilt: 0.07 + wav * 0.035 });
    // crushing ridges both sides
    for (const [px, dir2] of [[300, 1], [1560, -1]]) {
      const push = 30 * Math.max(0, Math.sin(td * 2.1 + (dir2 > 0 ? 0 : 1.2)));
      ctx.fillStyle = mixC('#dfe8ef', PAL.slate, 0.35 + dark * 0.4);
      ctx.beginPath(); ctx.moveTo(px, 760);
      ctx.lineTo(px + dir2 * (170 + push), 560); ctx.lineTo(px + dir2 * (300 + push), 760);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(126,153,169,0.5)'; ctx.lineWidth = 3.4; ctx.stroke();
    }
    if (wav > 0.9) { ctx.fillStyle = `rgba(240,248,255,${(wav - 0.9) * 3})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    txt(ctx, 'oCToBER 24, 1915 \u2014 THE SHIP SCREAMED', 960, 150, 46, mix('#101820', '#f2efe6', dark));
    txt(ctx, 'THE ICE LIFTS HER BoDILY, TWIsTs HER, AND SNAPs HER SPINE', 960, 214, 30, mix('#101820', 'rgba(242,239,230,0.7)', dark));
  }
  // crew fight to save her: pumping, shoring
  if (u >= 0.2 && u < 0.4) {
    const a = ramp(u, 0.2, 0.24) * (1 - ramp(u, 0.37, 0.4));
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.22, 0.3), 1.24, 1300, 780);
    besetField(ctx, t, { dark, seed: 149 });
    shipSide(ctx, 520, 660, 780, t, { dark, tilt: 0.06 });
    // pump chain + shoring party
    fig(ctx, { name: 'pump1', x: 1160, y: 800, h: 210, pose: pose('pound', { lean: 0.24 }), face: faceOf(t, { psi: 0, fear: 0.4 }), o: EXPLO_O, t, noStep: true, seed: 101, alpha: a });
    fig(ctx, { name: 'pump2', x: 1330, y: 806, h: 205, pose: pose('lever', { lean: 0.2 }), face: faceOf(t, { psi: 0, fear: 0.3 }), o: EXPLO2_O, t: t + 0.5, noStep: true, seed: 102, alpha: a });
    fig(ctx, { name: 'shorer', x: 1490, y: 812, h: 200, pose: pose('press', { lean: 0.3 }), face: faceOf(t, { psi: 0, fear: 0.5 }), o: EXPLO_O, t: t + 1, noStep: true, seed: 103, alpha: a });
    // shoring timbers against the hull
    ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1240, 830); ctx.lineTo(1330, 700); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1400, 836); ctx.lineTo(1490, 706); ctx.stroke();
    ctx.restore();
    txt(ctx, 'PUMPS. SHoREs. CHIPPING THE ICE ouT FRoM AROUND HER.', 960, 170, 40, mix('#101820', '#f2efe6', dark));
  }
  // abandon ship
  if (u >= 0.4 && u < 0.62) {
    const a = ramp(u, 0.4, 0.44);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.46, 0.56), 1.26, 1250, 870);
    floeGround(ctx, t, { dark, hor: 560, seed: 163 });
    shipSide(ctx, 500, 640, 700, t, { dark, tilt: 0.09 });
    tentShape(ctx, 1250, 880, 170, 120, dark);
    tentShape(ctx, 1460, 890, 150, 104, dark);
    // men walking off with what they can carry
    for (let k = 0; k < 4; k++) {
      const p = lin(u, 0.44 + k * 0.02, 0.58 + k * 0.02);
      const spd = Math.round(1250 / (0.14 * (S.sections[3].t1 - S.sections[3].t0)));
      const fx = lerp(980, 1700, p);
      if (p <= 0 || p >= 1) continue;
      fig(ctx, { x: fx, y: 900 + (k % 2) * 14, h: 195, pose: pose('walk', { crouch: 0.05 }), face: faceOf(t, { psi: 0 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k * 2, speed: spd, vx: 1, bundle: 1, seed: 110 + k, alpha: a });
    }
    ctx.restore();
    numReveal(ctx, '281 DAYs', 'TRAPPED IN THE ICE WHEN THE oRDER CAME', 960, 260, 96, ramp(u, 0.46, 0.5), td);
    numReveal(ctx, 'ABANDoN SHIP', 'oCToBER 27, 1915 \u2014 28 MEN WALK oNTo THE FRoZEN SEA', 960, 420, 72, ramp(u, 0.53, 0.57), td);
  }
  // ocean camp, then the sinking
  if (u >= 0.62 && u < 0.82) {
    const a = ramp(u, 0.62, 0.66);
    ctx.save(); ctx.globalAlpha = a;
    floeGround(ctx, t, { dark, hor: 540, seed: 181 });
    shipSide(ctx, 1360, 620, 560, t, { dark, tilt: -0.05 });
    tentShape(ctx, 620, 860, 180, 130, dark);
    tentShape(ctx, 860, 872, 150, 106, dark);
    // blubber stove
    ctx.fillStyle = '#5c4a34'; ctx.fillRect(1010, 810, 90, 60);
    ctx.strokeStyle = '#3a2f20'; ctx.lineWidth = 4; ctx.strokeRect(1010, 810, 90, 60);
    flame(ctx, 1055, 800, 12, t, 1);
    fig(ctx, { name: 'campCook', x: 1130, y: 900, h: 195, pose: pose('sitFloor', { lean: 0.02 }), face: faceOf(t, { psi: 2 }), o: EXPLO2_O, t, noStep: true, seed: 121, alpha: a });
    // dog lines
    for (let k = 0; k < 3; k++) dogSide(ctx, 380 + k * 110, 940, 0.75, t + k, { dir: 1, run: 0.15, dark });
    fig(ctx, { name: 'watch', x: 1600, y: 900, h: 190, pose: pose('stare', { headTurn: 0.4 }), face: faceOf(t, { psi: 2 }), o: EXPLO_O, t: t + 2, noStep: true, seed: 122, alpha: a });
    ctx.restore();
    txt(ctx, 'oCEAN CAMP \u2014 A SMALL FREEZING ToWN oN A DRIFTING FLoE', 960, 150, 38, mix('#101820', '#f2efe6', dark));
    numReveal(ctx, '25 DAYs', 'AFTER THE ABANDoNMENT, THE WRECK CoNVULsED AGAIN', 480, 320, 60, ramp(u, 0.7, 0.74), td);
  }
  // the ship goes down
  if (u >= 0.82) {
    const a = ramp(u, 0.82, 0.86);
    ctx.save(); ctx.globalAlpha = a;
    kit.heroCam(ctx, ramp(u, 0.84, 0.92), 1.22, 550, 830);
    floeGround(ctx, t, { dark: Math.max(dark, 0.8), hor: 540, seed: 199 });
    const sp = ramp(u, 0.84, 0.98);
    const sink = sp * 210, tilt2 = -sp * 0.42;
    shipSide(ctx, 1300, 620 + sink, 560, t, { dark: 0.9, tilt: tilt2 });
    // sea swallowing the bow
    ctx.fillStyle = mixC(PAL.sea, PAL.seaN, 0.8);
    ctx.beginPath(); ctx.moveTo(980, 640);
    ctx.quadraticCurveTo(1400, 610 + sp * 60, 1920, 660 + sp * 40);
    ctx.lineTo(1920, 700); ctx.lineTo(980, 700); ctx.closePath(); ctx.fill();
    // crew watching from the floe edge
    for (let k = 0; k < 3; k++) {
      fig(ctx, { name: 'witness' + k, x: 420 + k * 130, y: 910 + (k % 2) * 8, h: 190, pose: pose('stand', { headTilt: -0.06 }), face: faceOf(t, { psi: 0, fear: 0.2 }), o: k % 2 ? EXPLO2_O : EXPLO_O, t: t + k, noStep: true, seed: 130 + k, alpha: a });
    }
    if (sp > 0.97) { ctx.fillStyle = `rgba(6,10,16,${(sp - 0.97) * 20})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    numReveal(ctx, 'NoVEMBER 21, 1915', 'ENDURANCE GOEs DoWN. THE ENTRY READs: SHIP LoST.', 760, 300, 62, ramp(u, 0.86, 0.9), td);
  }
}

// ── captions (dark-aware) ───────────────────────────────────
const CAP_KW = ['one thousand eight hundred miles', 'five thousand five hundred and twelve calories', 'four hundred and ninety seven days', 'two hundred and eighty one days', 'twenty five hundred calories', 'twenty five days', 'twenty eight men', 'twenty eight came home', 'twenty eight', 'twenty two months', 'twenty two foot', 'twenty two feet', 'twenty two of them', 'twenty seven men', 'sixty nine', 'sixteen days', 'six days', 'sixty miles', 'seventeen miles', 'ten weeks', 'one hundred percent', 'one cup of tea', 'single cup of tea', 'eight hundred miles', 'four clear sextant readings', 'four sextant', 'fifty feet of rope', 'forty feet', 'thirty six hours', 'ten miles', 'minus twenty degrees', 'minus thirty', 'three months', 'january eighteenth', 'january eighteen', 'october twenty seventh', 'october twenty fourth', 'november twenty first', 'august the thirtieth', 'september the third', 'mrs. chippy', 'james caird', 'ocean camp', 'endurance', 'elephant island', 'south georgia', 'southern ocean', 'drake passage', 'scurvy', 'stowaway', 'museum piece', 'city blocks'];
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
// per-section darkness for text layers
const FN_DARK = [
  u => 0.05,
  u => (u < 0.66 ? 0.1 : lerp(0.1, 0.85, ramp(u, 0.66, 0.8))),
  u => (u < 0.5 ? 0.1 : 0.12),
  u => lerp(0.2, 0.92, ramp(u, 0.18, 0.42)),
  u => (u < 0.28 ? 0.3 : u < 0.45 ? lerp(0.3, 0.85, ramp(u, 0.28, 0.4)) : u < 0.78 ? 0.8 : lerp(0.8, 0.35, ramp(u, 0.78, 0.92))),
  u => (u > 0.75 ? lerp(0.85, 0.55, ramp(u, 0.75, 0.9)) : 0.85),
  u => 0.15,
];
function darkAt(t) {
  const sec = secAt(t);
  return sec ? FN_DARK[sec.i](sec.u) : 0.2;
}
function captions(ctx, t) {
  for (const c of ST.S.captions) {
    if (t < c.t0 || t >= c.t1) continue;
    const al = clamp(Math.min((t - c.t0) / 0.14, (c.t1 - t) / 0.2), 0, 1);
    let size = 44, ls = null;
    for (;;) {
      ctx.font = `bold ${size}px Arial`;
      ls = kit.wrap(ctx, c.txt, 1300 + (44 - size) * 12);
      if (ls.length <= 3 || size <= 30) break;
      size -= 4;
    }
    const lh = Math.round(size * 1.3);
    ctx.save(); ctx.globalAlpha = al;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const y0 = 1006 - (ls.length - 1) * lh;
    ls.forEach((ln, i) => {
      const y = y0 + i * lh;
      const seg = capSegs(ln);
      ctx.font = `bold ${size}px Arial`;
      let x = -0;
      const ws2 = [];
      for (const [s2] of seg) { ws2.push(ctx.measureText(s2).width); x += ws2[ws2.length - 1]; }
      x = W / 2 - x / 2;
      for (let k = 0; k < seg.length; k++) {
        const [s2, hot] = seg[k];
        ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(7, size * 0.22);
        ctx.strokeStyle = 'rgba(4,7,12,0.9)';
        ctx.strokeText(s2, x, y);
        ctx.fillStyle = hot ? '#ffb86a' : '#ffffff';
        ctx.fillText(s2, x, y);
        x += ws2[k];
      }
    });
    ctx.restore();
  }
}
// high-info callouts: window = section id + fractions (survives re-timing)
const FACTS = [
  { sec: 's0', f0: 0.3, f1: 0.5, label: '28 MEN \u00B7 69 DoGS', body: 'Plus Mrs. Chippy, the carpenter\u2019s cat \u2014 the only crew member who never signed anything.' },
  { sec: 's1', f0: 0.24, f1: 0.42, label: 'JAN 18, 1915', body: 'Endurance frozen into heavy pack ice \u2014 one full day\u2019s sail from the intended landfall.' },
  { sec: 's2', f0: 0.5, f1: 0.72, label: '5,512 CAL/DAY', body: 'The planned sledging ration \u2014 more than double the 2,500 calories of an ordinary working man.' },
  { sec: 's3', f0: 0.46, f1: 0.6, label: '25 DAYs', body: 'From abandoning ship (Oct 27) to the Endurance sinking beneath the ice (Nov 21, 1915).' },
  { sec: 's4', f0: 0.8, f1: 0.96, label: '497 DAYs', body: 'Days since the crew last stood on ground that did not drift. Landfall: Elephant Island.' },
  { sec: 's5', f0: 0.38, f1: 0.58, label: '4 SIGHTINGs', body: 'Clear sextant fixes in 800 miles of ocean. A 60-mile error meant dying within sight of the answer.' },
  { sec: 's6', f0: 0.3, f1: 0.52, label: '28 / 28 HoME', body: 'A 100% survival rate \u2014 on an expedition that failed every one of its stated goals.' },
];
function drawFacts(ctx, t) {
  for (const f of FACTS) {
    const s = ST.S.sections.find(x => x.id === f.sec);
    if (!s) continue;
    const t0 = s.t0 + (s.t1 - s.t0) * f.f0, t1 = s.t0 + (s.t1 - s.t0) * f.f1;
    if (t < t0 || t >= t1) continue;
    factChip(ctx, f.label, f.body, clamp(Math.min((t - t0) / 0.45, (t1 - t) / 0.45), 0, 1), t - t0);
  }
}
const SOURCES = [
  { sec: 's0', f0: 0.34, f1: 0.52, s: 'AMNH \u00B7 SHACKLEToN EXHIBITIoN' },
  { sec: 's1', f0: 0.3, f1: 0.46, s: 'HISToRY.CoM \u00B7 THE STUNNING SURVIVAL SToRY' },
  { sec: 's2', f0: 0.5, f1: 0.7, s: 'ISoBEL WILLIAMS \u00B7 SHACKLEToN\u2019s SCURVY' },
  { sec: 's3', f0: 0.5, f1: 0.72, s: 'CooL ANTARCTICA \u00B7 SHACKLEToN\u2019s SoUTH!' },
  { sec: 's4', f0: 0.5, f1: 0.76, s: 'PBS NoVA \u00B7 VoYAGE oF ENDURANCE' },
  { sec: 's5', f0: 0.3, f1: 0.56, s: 'WIKIPEDIA \u00B7 FRANK WoRSLEY' },
  { sec: 's6', f0: 0.3, f1: 0.52, s: 'ALL THAT\u2019s INTERESTING \u00B7 ENDURANCE' },
];
function drawSources(ctx, t) {
  for (const c of SOURCES) {
    const s = ST.S.sections.find(x => x.id === c.sec);
    if (!s) continue;
    const t0 = s.t0 + (s.t1 - s.t0) * c.f0, t1 = s.t0 + (s.t1 - s.t0) * c.f1;
    if (t < t0 || t >= t1) continue;
    const a = clamp(Math.min((t - t0) / 0.4, (t1 - t) / 0.4), 0, 1) * 0.95;
    const w = txtW(ctx, c.s, 22) + 64, x1 = W - 54, y0 = 56;
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, x1 - w, y0, w, 48, 10, 'rgba(10,16,24,0.85)', 'rgba(214,210,196,0.3)', 2);
    ctx.strokeStyle = PAL.brass; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x1 - w + 18, y0 + 12); ctx.lineTo(x1 - w + 18, y0 + 36); ctx.stroke();
    txt(ctx, c.s, x1 - w + 34, y0 + 24, 22, PAL.cream, 'left');
    ctx.restore();
  }
}

// ── frame ───────────────────────────────────────────────────
const FN = [s0, s1, s2, s3, (c, u, td, t, S) => SCN.s4(c, u, td, t, S), (c, u, td, t, S) => SCN.s5(c, u, td, t, S), (c, u, td, t, S) => SCN.s6(c, u, td, t, S)];

// lighthouse-style colour washes keyed to the story clock: London morning amber,
// cold blue day on the pack, rust dusk as the ship sinks, indigo polar night
function tintPass(ctx, t, d, sec) {
  if (!sec) return;
  const wash = (col, a) => { if (a > 0.004) { ctx.fillStyle = col.replace('A', a.toFixed(3)); ctx.fillRect(0, 0, W, H); } };
  const i = sec.i, u = sec.u;
  if (i === 0) wash('rgba(255,178,110,A)', 0.09 * (1 - u));
  else if (i === 1) wash('rgba(150,190,235,A)', 0.08 * (1 - d));
  else if (i === 3) wash('rgba(255,110,55,A)', 0.13 * ramp(u, 0.45, 0.75) * (1 - ramp(u, 0.85, 1)));
  else if (i === 4) wash('rgba(30,55,110,A)', 0.1 * d);
  else if (i === 5) wash('rgba(25,45,95,A)', 0.09 * d);
  if (d > 0.55) wash('rgba(5,9,32,A)', 0.1 * (d - 0.55) / 0.45);
}

function renderFrame(ctx, t, S) {
  ST.S = S; ST.fig = {};
  ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  const sec = secAt(t);
  const d = CUR.dark = darkAt(t);
  const shk = ST.shake; ST.shake = 0;
  if (sec) {
    ctx.save();
    if (shk > 0.01) {
      const r = mulberry32(Math.floor(t * 60));
      ctx.translate((r() - 0.5) * 2 * shk, (r() - 0.5) * 2 * shk);
    }
    if (d > 0.5) { const k = (d - 0.5) / 0.5; ctx.translate(3.2 * k * Math.sin(t * 0.9), 2.6 * k * Math.sin(t * 1.23 + 1)); }
    FN[sec.i](ctx, sec.u, sec.td, t, S);
    ctx.restore();
  }
  grain(ctx);
  tintPass(ctx, t, d, sec);
  if (sec && sec.i >= 1 && sec.i <= 5) {
    const par = d > 0.5 ? (d - 0.5) / 0.5 : 0;
    ctx.save();
    ctx.translate(par * 3.2 * Math.sin(t * 0.9) * -0.7, par * 2.6 * Math.sin(t * 1.23 + 1) * -0.7);
    const fog = ctx.createLinearGradient(0, H * 0.62, 0, H);
    fog.addColorStop(0, 'rgba(214,226,236,0)');
    fog.addColorStop(1, `rgba(214,226,236,${(0.1 + 0.1 * d).toFixed(3)})`);
    ctx.fillStyle = fog; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    const r = mulberry32(909);
    for (let i = 0; i < 26; i++) {
      const sp = 240 + r() * 420, ph = r() * 8, sz = 7 + r() * 13;
      const x = ((r() * (W + 300) + Math.sin(t * 0.6 + ph) * 60 - t * sp * 0.22) % (W + 300) + (W + 300)) % (W + 300) - 150;
      const y = ((r() * (H + 200) + t * sp) % (H + 200)) - 100;
      ctx.fillStyle = `rgba(236,244,252,${(0.16 + 0.16 * r()).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, sz, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
  let dip = 0;
  if (sec) {
    const ss = S.sections;
    for (const b of ss) dip = Math.max(dip, bump(t, b.t0 - 0.14, b.t0 + 0.14, 0.14));
  }
  if (dip > 0) { ctx.fillStyle = `rgba(6,10,16,${(0.9 * dip).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, 620, W / 2, H * 0.5, 1500);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, d > 0.5 ? 'rgba(2,4,8,0.42)' : 'rgba(40,62,80,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  drawFacts(ctx, t);
  drawSources(ctx, t);
  captions(ctx, t);
  const fi = 1 - ramp(t, 0, 0.7), fo = ramp(t, S.duration - 1.2, S.duration - 0.05);
  const f = Math.max(fi, fo);
  if (f > 0) { ctx.fillStyle = `rgba(4,8,14,${f.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  ST.shake = ST.shakeNext; ST.shakeNext = 0;
  S._chars = {}; S._dbg = { t, cam: {}, hands: {} };
  for (const k in ST.fig) {
    const f2 = ST.fig[k];
    S._chars[k] = { x: f2.x, y: f2.y, pose: f2.pose };
    S._dbg.hands[k] = f2.loc;
  }
}

module.exports = { renderFrame, W, H, _fig: fig, _shake, EXPLO_O, EXPLO2_O, CAPTAIN_O, SAILOR3_O, dockBG, besetField, darkAt };
