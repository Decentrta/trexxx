'use strict';
// ============================================================
// EPISODE 1 — engine (sections s0–s4; s5–s9 in scenes.js)
// Every section fn: (ctx, u, td, t, S) — u 0..1 gates sequencing,
// td = seconds since section start drives continuous motion.
// ============================================================
const kit = require('./kit.js');
const {
  TAU, W, H, clamp, lerp, ramp, bump, mulberry32, PAL, mixC, mix, txt, txtW,
  numReveal, panel, sourceCard, grain, pose, drawPerson, IL, KEEPER_O, KATE_O,
  CHILD_O, faceOf, lensDrum, flame, beamCone, clockDial, fogBank, windStreaks,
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
// interior wall backdrop: big mid-tone shapes, window with sky, plank floor
function roomBG(ctx, t, opts = {}) {
  ctx.fillStyle = PAL.mid; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, W, 120);
  ctx.fillStyle = mixC(PAL.mid, PAL.deep, 0.35); ctx.fillRect(0, H - 140, W, 140);
  ctx.strokeStyle = 'rgba(6,10,18,0.5)'; ctx.lineWidth = 3;
  for (let x = 0; x < W; x += 132) { ctx.beginPath(); ctx.moveTo(x, H - 140); ctx.lineTo(x, H); ctx.stroke(); }
  const wx = opts.win == null ? 1460 : opts.win;
  if (wx > 0) {
    const sky = opts.sky || PAL.sea2;
    ctx.fillStyle = sky;
    ctx.beginPath(); ctx.moveTo(wx - 190, H - 140); ctx.lineTo(wx - 190, 250); ctx.quadraticCurveTo(wx, 130, wx + 190, 250); ctx.lineTo(wx + 190, H - 140); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 8; ctx.stroke();
    ctx.strokeStyle = 'rgba(214,210,196,0.25)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(wx, 150); ctx.lineTo(wx, H - 140); ctx.stroke();
    for (let y = 330; y < H - 140; y += 210) { ctx.beginPath(); ctx.moveTo(wx - 190, y); ctx.lineTo(wx + 190, y); ctx.stroke(); }
  }
  ctx.fillStyle = 'rgba(255,179,71,0.05)';
  ctx.fillRect(0, 0, W, H);
}

// ── S0 — cold open: the mechanism is stopping ───────────────────────────
function s0(ctx, u, td, t, S) {
  ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, W, H);
  const fl = bump(u, 0.012, 0.045);
  if (fl > 0) { ctx.fillStyle = `rgba(255,179,71,${0.5 * fl})`; ctx.fillRect(0, 0, W, H); }
  // weight close-up
  if (u < 0.24) {
    const a = ramp(u, 0.02, 0.05) * (1 - ramp(u, 0.2, 0.24));
    ctx.save(); ctx.globalAlpha = a;
    const wy = 180 + Math.min(td, 5) * 34;
    ctx.strokeStyle = '#5a6478'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    for (let y = -60; y < wy - 26; y += 26) { ctx.beginPath(); ctx.ellipse(1450, y, 14, 9, 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#39445c';
    ctx.beginPath(); ctx.moveTo(1450 - 70, wy); ctx.lineTo(1450 + 70, wy); ctx.lineTo(1450 + 52, wy + 120); ctx.lineTo(1450 - 52, wy + 120); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#232b3d'; ctx.fillRect(1450 - 90, wy + 120, 180, 26);
    ctx.strokeStyle = '#8f8c80'; ctx.lineWidth = 3;
    for (let y = wy - 20; y < wy + 140; y += 14) { ctx.beginPath(); ctx.moveTo(1560, y); ctx.lineTo(1590, y - 8); ctx.stroke(); }
    numReveal(ctx, '170-POUND', 'CLOCKWORK WEIGHT', 1150, 300, 92, ramp(u, 0.05, 0.08), td);
    ctx.restore();
  }
  // keeper eyes open
  if (u >= 0.2 && u < 0.31) {
    const a = ramp(u, 0.2, 0.22) * (1 - ramp(u, 0.28, 0.31));
    ctx.save(); ctx.globalAlpha = a;
    const o = Object.assign({}, KEEPER_O, { cap: null });
    kit.drawHead(ctx, 960, 460, 170, 5.2, faceOf(t, { psi: 1, blink: ramp(u, 0.215, 0.235), gx: 0.4, fear: ramp(u, 0.24, 0.28) * 0.5 }), o);
    txt(ctx, '02:14', 960, 760, 54, 'rgba(214,210,196,0.55)');
    ctx.restore();
  }
  // mechanism diagram: weight → gears → lens → beam
  if (u >= 0.28 && u < 0.52) {
    const a = ramp(u, 0.28, 0.31) * (1 - ramp(u, 0.49, 0.52));
    ctx.save(); ctx.globalAlpha = a;
    const ys = 430, xs = [330, 750, 1170, 1590];
    ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 5; ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -td * 60;
    ctx.beginPath(); ctx.moveTo(xs[0] + 60, ys); ctx.lineTo(xs[3] - 80, ys); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#39445c';
    ctx.beginPath(); ctx.moveTo(xs[0] - 34, ys - 90); ctx.lineTo(xs[0] + 34, ys - 90); ctx.lineTo(xs[0] + 26, ys + 40); ctx.lineTo(xs[0] - 26, ys + 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3.4; ctx.stroke();
    for (const [gx, gr, sp] of [[xs[1] - 36, 56, 1.4], [xs[1] + 40, 42, -1.9]]) {
      ctx.save(); ctx.translate(gx, ys); ctx.rotate(td * sp);
      ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 7;
      for (let k = 0; k < 10; k++) { const ga = (k / 10) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(ga) * gr * 0.8, Math.sin(ga) * gr * 0.8); ctx.lineTo(Math.cos(ga) * gr * 1.14, Math.sin(ga) * gr * 1.14); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, gr * 0.8, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    lensDrum(ctx, xs[2], ys, 74, td * 1.1, 10, { lit: 0.8, t });
    beamCone(ctx, xs[3], ys - 10, -0.42, 420, 60, 0.16 * (0.6 + 0.4 * Math.sin(td * 2.4)));
    for (const [x, l1, l2] of [[xs[0], 'WEIGHT', 'falls'], [xs[1], 'GEARS', 'turn'], [xs[2], 'LENS', 'rotates'], [xs[3], 'BEAM', 'out to sea']])
      txt(ctx, l1, x, ys + 150, 34, PAL.cream), txt(ctx, l2, x, ys + 196, 26, 'rgba(214,210,196,0.55)');
    numReveal(ctx, '1 FLASH / 5 SEC', 'THE LIGHT\u2019S SIGNATURE', 960, 780, 74, ramp(u, 0.36, 0.4), td);
    numReveal(ctx, 'REWIND EVERY 2 H 20 MIN', null, 960, 920, 44, ramp(u, 0.44, 0.48), td);
    ctx.restore();
  }
  // lens slows
  if (u >= 0.49 && u < 0.64) {
    const a = ramp(u, 0.49, 0.52) * (1 - ramp(u, 0.61, 0.64));
    ctx.save(); ctx.globalAlpha = a;
    const dec = 1 - 0.85 * ramp(u, 0.52, 0.62);
    lensDrum(ctx, 820, 470, 190, td * 0.5 * dec + 0.4, 12, { lit: 0.85, t });
    txt(ctx, dec > 0.6 ? 'ROTATING' : 'SLOWING\u2026', 1450, 470, 46, dec > 0.6 ? 'rgba(214,210,196,0.7)' : PAL.rust);
    ctx.restore();
  }
  // keeper winds the crank
  if (u >= 0.61 && u < 0.76) {
    const a = ramp(u, 0.61, 0.64) * (1 - ramp(u, 0.73, 0.76));
    ctx.save(); ctx.globalAlpha = a;
    roomBG(ctx, t, { win: 0 });
    // machinery wall: big gear train behind the crank
    ctx.fillStyle = '#1c2436'; ctx.fillRect(80, 130, 700, 700);
    ctx.strokeStyle = 'rgba(214,210,196,0.25)'; ctx.lineWidth = 6; ctx.strokeRect(80, 130, 700, 700);
    for (const [gx, gy, gr, sp] of [[280, 330, 110, 0.5], [470, 480, 150, -0.32], [660, 300, 90, 0.7]]) {
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(td * sp);
      ctx.strokeStyle = '#46536f'; ctx.lineWidth = 10;
      for (let k = 0; k < 12; k++) { const ga = (k / 12) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(ga) * gr * 0.82, Math.sin(ga) * gr * 0.82); ctx.lineTo(Math.cos(ga) * gr * 1.12, Math.sin(ga) * gr * 1.12); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, gr * 0.82, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, gr * 0.2, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    const cx = 760, cy = 560;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(td * 2.6);
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 20; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 190, 0.4, 5.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(190 * Math.cos(0.4), 190 * Math.sin(0.4)); ctx.lineTo(224 * Math.cos(0.4), 224 * Math.sin(0.4)); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#39445c'; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, TAU); ctx.fill();
    fig(ctx, { name: 'keeper', x: cx + 340, y: 940, h: 310, pose: pose('lever', { headTurn: -0.3 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, noStep: true, seed: 7 });
    numReveal(ctx, 'HAUL THE WEIGHT UP', '2 H 20 MIN OF ROTATION PER WIND', 1380, 280, 66, ramp(u, 0.64, 0.68), td);
    ctx.restore();
  }
  // pull back: storm, cliff, tower
  if (u >= 0.73) {
    const a = ramp(u, 0.73, 0.78);
    ctx.save(); ctx.globalAlpha = a;
    const k = lerp(1.7, 0.62, ramp(u, 0.73, 0.95));
    ctx.save(); ctx.translate(960, 1080); ctx.scale(k, k); ctx.translate(-960, -1080);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#05070d'); g.addColorStop(1, '#101828');
    ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
    ctx.fillStyle = '#0b101c';
    ctx.beginPath(); ctx.moveTo(-400, 950); ctx.lineTo(500, 760); ctx.lineTo(1500, 880); ctx.lineTo(2300, 820); ctx.lineTo(2300, 1500); ctx.lineTo(-400, 1500); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a2334';
    ctx.beginPath(); ctx.moveTo(1150, 890); ctx.lineTo(1210, 470); ctx.lineTo(1270, 470); ctx.lineTo(1330, 890); ctx.closePath(); ctx.fill();
    ctx.fillRect(1180, 380, 120, 96);
    ctx.strokeStyle = 'rgba(214,210,196,0.5)'; ctx.lineWidth = 4; ctx.strokeRect(1180, 380, 120, 96);
    const bx = 1240, by = 420;
    flame(ctx, bx, by, 22, t, 1);
    beamCone(ctx, bx, by, -0.5 + 0.55 * Math.sin(t * 0.9), 1500, 110, 0.14);
    ctx.restore();
    windStreaks(ctx, t, 0.5, 1);
    for (let i = 0; i < 60; i++) {
      const r = mulberry32(i * 77)();
      const ry = ((t * (500 + r * 300) + r * 2000) % (H + 200)) - 100;
      ctx.strokeStyle = 'rgba(140,160,190,0.25)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r * W, ry); ctx.lineTo(r * W - 8, ry + 26); ctx.stroke();
    }
    ctx.restore();
  }
  // disclaimer card
  if (u >= 0.92) {
    const a = ramp(u, 0.92, 0.945);
    ctx.fillStyle = `rgba(4,6,10,${0.94 * a})`; ctx.fillRect(0, 0, W, H);
    if (a > 0.5) {
      ctx.globalAlpha = (a - 0.5) * 2;
      txt(ctx, 'A representative day based on official U.S. lighthouse', 960, 470, 40, PAL.cream);
      txt(ctx, 'instructions and surviving station records, c. 1870\u20131905.', 960, 530, 40, PAL.cream);
      txt(ctx, 'Points where records differ are marked on screen.', 960, 620, 28, 'rgba(214,210,196,0.55)');
      ctx.globalAlpha = 1;
    }
  }
  if (u < 0.03) { ctx.fillStyle = `rgba(4,6,10,${1 - ramp(u, 0, 0.03)})`; ctx.fillRect(0, 0, W, H); }
}

// ── S1 — four keepers, six-hour shifts ──────────────────────────────────
function s1(ctx, u, td, t, S) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0c1220'); g.addColorStop(1, '#131b2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0d1322'; ctx.fillRect(0, 860, W, H - 860);
  ctx.strokeStyle = 'rgba(6,10,18,0.6)'; ctx.lineWidth = 3;
  for (let x = 0; x < W; x += 132) { ctx.beginPath(); ctx.moveTo(x, 860); ctx.lineTo(x, H); ctx.stroke(); }
  clockDial(ctx, 560, 470, 320, (td / 5) % 1, u > 0.42 ? [[0, 0.25, 'rgba(193,69,47,0.55)'], [0.25, 0.5, 'rgba(193,69,47,0.4)'], [0.5, 0.75, 'rgba(193,69,47,0.55)'], [0.75, 1, 'rgba(193,69,47,0.4)']] : null, { t });
  txt(ctx, '24 HOURS', 560, 470, 52, PAL.cream);
  txt(ctx, 'THE LIGHT NEVER STOPS', 560, 850, 30, 'rgba(214,210,196,0.6)');
  // keeper splits into four
  const n = 1 + Math.floor(ramp(u, 0.3, 0.5) * 3.99);
  const spots = [[1210, 880], [1500, 880], [1355, 620], [1650, 620]];
  for (let i = 0; i < Math.min(n, 4); i++) {
    const [x, y] = spots[i];
    fig(ctx, { name: i === 0 ? 'keeper' : `crew${i}`, x, y, h: i === 0 ? 280 : 230, pose: pose(i % 2 ? 'stand' : 'idle', { headTurn: -0.2 }), face: faceOf(t + i, { psi: 2 }), o: KEEPER_O, t: t + i * 3, noStep: true, seed: 7 + i, alpha: ramp(u, 0.3 + i * 0.06, 0.36 + i * 0.06) });
  }
  numReveal(ctx, '4 KEEPERS \u00d7 6-HOUR SHIFTS', 'PRINCIPAL + THREE ASSISTANTS', 1340, 250, 76, ramp(u, 0.52, 0.57) * (1 - ramp(u, 0.78, 0.84)), td);
  // sun rises
  const sy = lerp(1000, 560, ramp(u, 0.62, 0.8));
  if (u > 0.62) {
    ctx.save(); ctx.globalAlpha = ramp(u, 0.62, 0.68);
    const gg = ctx.createRadialGradient(300, sy, 20, 300, sy, 320);
    gg.addColorStop(0, 'rgba(255,179,71,0.5)'); gg.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = gg; ctx.fillRect(0, sy - 320, 620, 640);
    ctx.fillStyle = '#ffca7a'; ctx.beginPath(); ctx.arc(300, sy, 92, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // the cleaning checklist drops
  if (u > 0.78) {
    const a = ramp(u, 0.78, 0.84);
    const dy = lerp(-700, 0, ramp(u, 0.78, 0.86));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, dy);
    panel(ctx, 640, 60, 640, 470, 16, '#e8e2d0', '#8f8c80', 5);
    txt(ctx, 'AT SUNRISE \u2014 THE WORK BEGINS', 960, 120, 34, '#12161f');
    ctx.strokeStyle = '#8a8474'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(700, 150); ctx.lineTo(1220, 150); ctx.stroke();
    const items = ['Polish the lens', 'Clean lantern glass', 'Fill the lamp', 'Trim the wicks', 'Brass \u00b7 machinery \u00b7 floors', 'Stairs \u00b7 balcony \u00b7 passages'];
    items.forEach((s2, i) => {
      const y = 200 + i * 56;
      ctx.strokeStyle = '#12161f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.strokeRect(700, y - 12, 26, 26);
      if (ramp(u, 0.86 + i * 0.018, 0.88 + i * 0.018) > 0.5) {
        ctx.beginPath(); ctx.moveTo(704, y + 1); ctx.lineTo(712, y + 9); ctx.lineTo(726, y - 9); ctx.stroke();
      }
      txt(ctx, s2, 746, y + 1, 30, '#1b2434', 'left');
    });
    ctx.restore();
  }
}

// ── S2 — sunrise: put out the light and clean everything ────────────────
function s2(ctx, u, td, t, S) {
  roomBG(ctx, t, { win: 1460, sky: mixC('#1a2334', '#4a5a78', ramp(u, 0, 0.3)) });
  // lens with covers
  const cloudy = u < 0.6 ? lerp(0.15, 1, ramp(u, 0.42, 0.52)) * (1 - ramp(u, 0.6, 0.75)) : 0;
  const lit = 1 - ramp(u, 0, 0.06);
  const rot = td * 0.55 * (1 - ramp(u, 0, 0.08));
  lensDrum(ctx, 820, 470, 210, rot, 12, { lit: lit * 0.9, cloudy, t });
  // canvas covers
  const cov = u < 0.06 ? 1 - ramp(u, 0.02, 0.06) : 0;
  if (cov > 0) {
    ctx.save(); ctx.globalAlpha = cov;
    ctx.fillStyle = '#3a4256';
    ctx.fillRect(820 - 250, 470 - 230, 500, 460);
    ctx.strokeStyle = '#8f8c80'; ctx.lineWidth = 5; ctx.strokeRect(820 - 250, 470 - 230, 500, 460);
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(820 - 250 + i * 125, 470 - 230); ctx.lineTo(820 - 250 + i * 125, 470 + 230); ctx.stroke(); }
    ctx.restore();
  }
  // keeper actions
  const kx = 1355;
  let pName = 'stand', tool = null, apron = u > 0.1;
  if (u < 0.1) { pName = 'reachL'; }
  else if (u < 0.22) { pName = 'stand'; }
  else if (u < 0.38) { pName = 'reachR'; tool = 'cloth'; }
  else if (u < 0.5) { pName = 'reachR'; tool = 'brush'; }
  else if (u < 0.62) { pName = 'reachR'; tool = 'cloth'; }
  else if (u < 0.74) { pName = 'stand'; tool = 'cloth'; }
  else { pName = 'stand'; tool = null; }
  const wipe = (tool === 'cloth' || tool === 'brush') ? Math.sin(td * 7) : 0;
  fig(ctx, { name: 'keeper', x: kx + wipe * 8, y: 900, pose: pose(pName, { headTurn: -0.35, lean: wipe * 0.03 }), face: faceOf(t, { psi: 2, gx: -0.4 }), o: Object.assign({}, KEEPER_O), t, apron, tool, noStep: true, seed: 7 });
  if (apron) txt(ctx, 'LINEN APRON \u2014 NO BUTTONS NEAR THE GLASS', 1355, 990, 26, 'rgba(214,210,196,0.55)');
  // dust motes while brushing
  if (u >= 0.22 && u < 0.38) {
    const r = mulberry32(Math.floor(t * 12));
    ctx.fillStyle = 'rgba(214,210,196,0.5)';
    for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc(820 + (r() - 0.5) * 420, 470 + (r() - 0.5) * 380, 2.4, 0, TAU); ctx.fill(); }
    txt(ctx, 'DUSTED FIRST', 820, 800, 30, 'rgba(214,210,196,0.6)');
  }
  // polish sparkles
  if (u >= 0.38 && u < 0.5) {
    const r = mulberry32(Math.floor(t * 9));
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x = 820 + (r() - 0.5) * 380, y = 470 + (r() - 0.5) * 340, s2 = 8 + r() * 12;
      ctx.beginPath(); ctx.moveTo(x - s2, y); ctx.lineTo(x + s2, y); ctx.moveTo(x, y - s2); ctx.lineTo(x, y + s2); ctx.stroke();
    }
    txt(ctx, 'FRESH-WATER WASH \u00b7 LINEN ONLY', 820, 800, 30, 'rgba(214,210,196,0.6)');
  }
  // cotton rag approaches — NO stamp
  if (u >= 0.5 && u < 0.62) {
    const ap = ramp(u, 0.5, 0.56);
    const ragx = lerp(1400, 900, ap), ragy = lerp(880, 500, ap);
    ctx.fillStyle = '#b9ac8e';
    ctx.beginPath(); ctx.ellipse(ragx, ragy, 44, 28, 0.4, 0, TAU); ctx.fill();
    const st = ramp(u, 0.56, 0.585);
    if (st > 0) {
      const sc = 1 + 0.5 * Math.exp(-(u - 0.56) * 30);
      ctx.save(); ctx.translate(820, 440); ctx.rotate(-0.12); ctx.scale(sc, sc); ctx.globalAlpha = st;
      ctx.strokeStyle = PAL.rust; ctx.lineWidth = 16;
      ctx.strokeRect(-190, -95, 380, 190);
      txt(ctx, 'NO', 0, 4, 150, PAL.rust);
      txt(ctx, 'COTTON SCRATCHES GLASS', 0, 150, 30, PAL.cream);
      ctx.restore();
      if (u > 0.56 && u < 0.6) _shake(6);
    }
  }
  // salt spray outside
  if (u >= 0.62 && u < 0.78) {
    const r = mulberry32(Math.floor(t * 10));
    ctx.strokeStyle = 'rgba(143,176,201,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const x = 1270 + r() * 380, y = 200 + r() * 600;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 22, y + 40); ctx.stroke();
    }
    txt(ctx, 'SALT SPRAY \u2014 WIPED DAY AND NIGHT', 1460, 950, 28, 'rgba(214,210,196,0.6)');
    txt(ctx, cloudy > 0.4 ? 'GLASS CLOUDING' : 'GLASS BRILLIANT', 820, 130, 40, cloudy > 0.4 ? PAL.rust : '#9fd8a8');
  }
  if (u >= 0.78) {
    txt(ctx, 'THE PRODUCT IS NOT FLAME.', 960, 880, 44, PAL.cream);
    txt(ctx, 'IT IS VISIBILITY.', 960, 945, 58, PAL.rust);
  }
  sourceCard(ctx, 'U.S. Light-House Board, Instructions to Light Keepers (1871)', bump(u, 0.88, 0.995, 0.04));
}

// ── S3 — moving the fuel: 216 steps ─────────────────────────────────────
function s3(ctx, u, td, t, S) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#101a2c'); g.addColorStop(1, '#1c2740');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // ground + tower
  ctx.fillStyle = '#0d1322'; ctx.fillRect(0, 930, W, H - 930);
  const tx = 1230, tw0 = 240, tw1 = 150, ty0 = 930, ty1 = 150;
  ctx.fillStyle = '#2a3142';
  ctx.beginPath(); ctx.moveTo(tx - tw0, ty0); ctx.lineTo(tx - tw1, ty1); ctx.lineTo(tx + tw1, ty1); ctx.lineTo(tx + tw0, ty0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(214,210,196,0.35)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#39445c'; ctx.fillRect(tx - 90, ty1 - 60, 180, 66);
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 4; ctx.strokeRect(tx - 90, ty1 - 60, 180, 66);
  // cutaway zigzag stairs
  ctx.save(); ctx.beginPath(); ctx.rect(tx - tw0 + 20, ty1, tw0 * 2 - 40, ty0 - ty1); ctx.clip();
  ctx.strokeStyle = 'rgba(214,210,196,0.4)'; ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const y = ty0 - 40 - i * 62;
    ctx.beginPath(); ctx.moveTo(tx - (i % 2 ? tw1 - 20 : tw0 - 40), y); ctx.lineTo(tx + (i % 2 ? tw0 - 40 : tw1 - 20), y); ctx.stroke();
  }
  ctx.restore();
  // climbing keeper with cans
  const cyc = clamp((u - 0.06) / 0.62, 0, 1);
  const steps = Math.floor(cyc * 216);
  const cy = ty0 - 60 - cyc * (ty0 - ty1 - 140), cx = tx + (Math.floor(cyc * 12) % 2 ? 60 : -60) * lerp(1, 0.55, cyc);
  if (u > 0.04 && u < 0.72) {
    const dir = Math.floor(cyc * 12) % 2 ? -1 : 1;
    fig(ctx, { name: 'climber', x: cx, y: cy, h: 250, pose: pose(dir > 0 ? 'walk' : 'walkL', { lean: 0.16 * dir }), face: faceOf(t, { psi: dir > 0 ? 0 : 2 }), o: KEEPER_O, t, speed: 60, gaitPh: td * 7, cans: true, seed: 11 });
  }
  numReveal(ctx, `${steps}`, 'STEPS \u2014 CAPE LOOKOUT', 380, 260, 120, ramp(u, 0.08, 0.12), td);
  txt(ctx, '2 \u00d7 5-GALLON CANS \u00b7 \u2248 45 LB EACH', 380, 420, 34, 'rgba(214,210,196,0.75)');
  txt(ctx, '\u2248 90 LB OF FUEL, EVERY DAY', 380, 470, 28, 'rgba(214,210,196,0.5)');
  // rope-and-horse inset
  if (u > 0.42 && u < 0.62) {
    const a = bump(u, 0.44, 0.6, 0.03);
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, 120, 560, 560, 320, 14, 'rgba(10,14,24,0.9)', 'rgba(214,210,196,0.35)', 3);
    txt(ctx, 'IF CARRYING FAILS \u2014 ROPES AND HORSES', 400, 600, 26, 'rgba(214,210,196,0.7)');
    ctx.strokeStyle = '#8f8c80'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(180, 820); ctx.lineTo(180, 660); ctx.lineTo(560, 660); ctx.stroke();
    ctx.fillStyle = '#46536f';
    ctx.fillRect(500, 700, 90, 44); ctx.fillRect(530, 670, 26, 34);
    ctx.beginPath(); ctx.ellipse(585, 722, 20, 12, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // logbook: oil recorded
  if (u > 0.62) {
    const a = ramp(u, 0.62, 0.66);
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, 140, 600, 500, 330, 14, '#e8e2d0', '#8f8c80', 5);
    txt(ctx, 'OIL RECEIVED \u00b7 CONSUMED \u00b7 REMAINING', 390, 650, 24, '#12161f');
    for (let i = 0; i < 4; i++) {
      const y = 700 + i * 54;
      txt(ctx, ['RECEIVED', 'CONSUMED', 'REMAINING', 'SIGNED'][i], 180, y, 26, '#1b2434', 'left');
      ctx.strokeStyle = '#8a8474'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(360, y + 10); ctx.lineTo(590, y + 10); ctx.stroke();
      if (i < 3) { ctx.fillStyle = '#39445c'; ctx.fillRect(370, y - 14, 90 + i * 46, 18); }
    }
    ctx.restore();
  }
  if (u > 0.8) numReveal(ctx, '1,000+ GLASS PRISMS', 'IN A FIRST-ORDER LENS', 960, 200, 64, ramp(u, 0.8, 0.85), td);
  sourceCard(ctx, 'NPS: Cape Lookout Lighthouse Keepers', bump(u, 0.88, 0.995, 0.04));
}

// ── S4 — the industrial workshop ────────────────────────────────────────
function s4(ctx, u, td, t, S) {
  roomBG(ctx, t, { win: 1600, sky: '#1a2334' });
  // tool board
  ctx.fillStyle = '#1c2436'; ctx.fillRect(160, 150, 420, 420);
  ctx.strokeStyle = 'rgba(214,210,196,0.3)'; ctx.lineWidth = 5; ctx.strokeRect(160, 150, 420, 420);
  const sil = [['wrench', 250, 260], ['brush', 360, 260], ['shovel', 470, 270], ['cloth', 250, 420], ['log', 400, 420]];
  for (const [k, x, y] of sil) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 0.35;
    drawToolShape(ctx, k); ctx.restore();
  }
  txt(ctx, 'MECHANIC \u00b7 CARPENTER \u00b7 PAINTER \u00b7 PLUMBER', 370, 620, 28, 'rgba(214,210,196,0.6)');
  // keeper with swapping tool
  const seq = [[0.06, 'cloth', 'CLEANING CLOTH'], [0.2, 'wrench', 'WRENCH'], [0.34, 'brush', 'PAINTBRUSH'], [0.48, 'shovel', 'SHOVEL'], [0.62, 'log', 'LOGBOOK']];
  let tool = 'cloth', lbl = '';
  for (const [u0, k, l] of seq) if (u >= u0) { tool = k; lbl = l; }
  const swT = seq.find(s2 => s2[0] === tool && false);
  fig(ctx, { name: 'keeper', x: 1100, y: 900, pose: pose(u > 0.62 ? 'write' : 'stand', { headTurn: -0.25 }), face: faceOf(t, { psi: 2 }), o: KEEPER_O, t, tool, noStep: true, seed: 7 });
  if (lbl) txt(ctx, lbl, 1100, 990, 30, 'rgba(214,210,196,0.7)');
  // siren explodes into cogs
  if (u > 0.68 && u < 0.9) {
    const a = ramp(u, 0.68, 0.72);
    ctx.save(); ctx.globalAlpha = a;
    const bx = 1560, by = 420;
    ctx.fillStyle = '#46536f';
    ctx.beginPath(); ctx.ellipse(bx, by - 60, 90, 60, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 4; ctx.stroke();
    const r = mulberry32(7);
    for (let i = 0; i < 6; i++) {
      const dx = Math.cos(i) * (60 + r() * 140), dy = Math.sin(i * 2) * (40 + r() * 120);
      ctx.save(); ctx.translate(bx + dx, by + dy); ctx.rotate(td * (0.8 + i * 0.3));
      ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 6;
      const gr = 16 + r() * 18;
      for (let k = 0; k < 8; k++) { const ga = (k / 8) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(ga) * gr * 0.7, Math.sin(ga) * gr * 0.7); ctx.lineTo(Math.cos(ga) * gr, Math.sin(ga) * gr); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, gr * 0.7, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    txt(ctx, 'SIREN DOWN \u2014 REPAIRS UNTIL MIDNIGHT', 1560, 620, 30, PAL.rust);
    ctx.restore();
    // clock racing to midnight
    clockDial(ctx, 1660, 850, 130, ramp(u, 0.72, 0.88), null, { t });
    txt(ctx, 'MIDNIGHT', 1660, 1010, 26, 'rgba(214,210,196,0.6)');
    if (u > 0.7 && u < 0.74) _shake(5);
  }
  numReveal(ctx, 'LENS 3\u00d7 \u00b7 BRIGHTWORK 7\u00d7', 'CLEANED IN ONE OCTOBER ENTRY', 620, 850, 56, ramp(u, 0.52, 0.57), td);
  sourceCard(ctx, 'Point Reyes Lighthouse Keeper\u2019s Log (1888)', bump(u, 0.9, 0.995, 0.04));
}
function drawToolShape(ctx, k) {
  if (k === 'wrench') { ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(16, 26); ctx.stroke(); }
  else if (k === 'brush') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(12, 18); ctx.stroke(); ctx.fillStyle = PAL.rust; ctx.beginPath(); ctx.ellipse(15, 22, 9, 6, 0.5, 0, TAU); ctx.fill(); }
  else if (k === 'shovel') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-12, -30); ctx.lineTo(12, 20); ctx.stroke(); ctx.fillStyle = '#7d8797'; ctx.beginPath(); ctx.ellipse(16, 26, 11, 8, 0.5, 0, TAU); ctx.fill(); }
  else if (k === 'cloth') { ctx.fillStyle = '#cfc8b4'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0.5, 0, TAU); ctx.fill(); }
  else if (k === 'log') { ctx.fillStyle = '#c9c2ae'; ctx.fillRect(-12, -12, 30, 34); }
}

// ── registry ────────────────────────────────────────────────────────────
const FN = [s0, s1, s2, s3, s4, SCN.s5, SCN.s6, SCN.s7, SCN.s8, SCN.s9];

// ── captions ────────────────────────────────────────────────────────────
function captions(ctx, t) {
  for (const c of ST.S.captions) {
    if (t < c.t0 || t >= c.t1) continue;
    const al = clamp(Math.min((t - c.t0) / 0.14, (c.t1 - t) / 0.2), 0, 1);
    ctx.save(); ctx.globalAlpha = al; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px Arial';
    const ls = kit.wrap(ctx, c.txt, 1240), y0 = 1010 - (ls.length - 1) * 27;
    ls.forEach((ln, i) => {
      ctx.lineJoin = 'round'; ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(4,6,10,0.92)';
      ctx.strokeText(ln, W / 2, y0 + i * 58);
      ctx.fillStyle = '#f2efe6'; ctx.fillText(ln, W / 2, y0 + i * 58);
    });
    ctx.restore();
  }
}

// ── frame ───────────────────────────────────────────────────────────────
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
  // chapter dips at boundaries
  let dip = 0;
  if (sec) {
    const ss = S.sections;
    for (const b of ss) dip = Math.max(dip, bump(t, b.t0 - 0.14, b.t0 + 0.14, 0.14));
  }
  if (dip > 0) { ctx.fillStyle = `rgba(4,6,10,${(0.9 * dip).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, 620, W / 2, H * 0.5, 1500);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,7,0.4)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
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

module.exports = { renderFrame, W, H, _fig: fig, _shake };
