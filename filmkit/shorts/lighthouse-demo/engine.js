'use strict';
// ═══ THE LIGHTHOUSE KEEPER — 58 s vertical daylight explainer ═══
// Tower of Hercules: Roman, c. 1st–2nd century AD, ~57 m tall, outer spiral
// ramp (fuel likely carried up it), three levels × four chambers, ramp lost
// by the 14th century. Roman fuel is not documented — wood is the guess.
// Same rig + dressed()/drawHead() system as the car film; beats/captions from
// story.js via renderFrame(ctx, t, S).
const rig = require('./rig.js');
const { TAU, clamp, lerp, mulberry32, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt } = rig;

const W = 1080, H = 1920, FPS = 30, DUR = 58;
let SC = null, T = null, LINES = [];
const ramp = (t, a, b) => { const p = clamp((t - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));

function rgbOf(col) {
  if (Array.isArray(col)) return col;
  let m = /^#?([0-9a-f]{6})$/i.exec(col);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(col);
  if (m) return [+m[1], +m[2], +m[3]];
  return null;
}
function mix(col, amt) {
  const o = rgbOf(col); if (!o) return col;
  const tg2 = amt < 0 ? 0 : 255, a = Math.abs(amt);
  return `rgb(${Math.round(o[0] + (tg2 - o[0]) * a)},${Math.round(o[1] + (tg2 - o[1]) * a)},${Math.round(o[2] + (tg2 - o[2]) * a)})`;
}
function mixC(a, b, p) {
  const A = rgbOf(a), B = rgbOf(b); if (!A || !B) return a;
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * p)},${Math.round(A[1] + (B[1] - A[1]) * p)},${Math.round(A[2] + (B[2] - A[2]) * p)})`;
}

const BLINKS = [1.8, 5.2, 9.1, 13.4, 17.8, 21.5, 26.3, 30.8, 34.6, 37.3, 41.2, 43.5, 47.0, 50.6, 53.2, 56.0];
const blinkAmt = t => BLINKS.reduce((m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.085), 0);

// head: yaw psi (0 = profile right, 1 = frontal, 2 = profile left), pitch (+ = up)
function drawHead(tg, x, y, r, s, F, o) {
  const th = F.psi * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), dir = c >= 0 ? 1 : -1;
  tg.save(); tg.translate(x, y); tg.rotate(-(F.pitch || 0) * dir);
  if (o.hood) { tg.fillStyle = o.shirtD; tg.beginPath(); tg.ellipse(-0.18 * r * c, r * 0.98, r * 0.82, r * 0.34, 0, 0, 6.283); tg.fill(); }
  const g = tg.createRadialGradient(-r * 0.38 * dir, -r * 0.42, r * 0.05, 0, 0, r * 1.12);
  g.addColorStop(0, mix(o.skin, 0.3)); g.addColorStop(0.55, o.skin); g.addColorStop(1, mix(o.skin, -0.38));
  tg.fillStyle = g; tg.beginPath(); tg.arc(0, 0, r, 0, 6.283); tg.fill();
  if (o.cap) {
    tg.fillStyle = o.hair; tg.beginPath(); tg.ellipse(-c * r * 0.5, -r * 0.06, r * (0.34 + 0.2 * Math.abs(c)), r * 0.66, 0, 0, 6.283); tg.fill();
    tg.fillStyle = o.cap; tg.beginPath(); tg.arc(0, -r * 0.12, r * 1.07, Math.PI * 1.1, Math.PI * 1.9); tg.closePath(); tg.fill();
    tg.beginPath(); tg.ellipse(c * 0.6 * r, -r * 0.43, r * (0.85 - 0.42 * Math.abs(c)), r * 0.09, 0, 0, 6.283); tg.fillStyle = mix(o.cap, -0.3); tg.fill();
  } else {
    tg.fillStyle = o.hair; tg.beginPath();
    tg.arc(-c * r * 0.12, -r * 0.04, r * 1.02, Math.PI * 0.97, Math.PI * 2.06);
    tg.closePath(); tg.fill();
  }
  const open = 1 - 0.92 * (F.blink || 0), wide = 1 + 0.3 * (F.fear || 0);
  for (const off2 of [0.55, -0.55]) {
    const az = th + off2, vis = Math.sin(az);
    if (vis < 0.06) continue;
    const ex = r * 0.62 * Math.cos(az), ey = -r * 0.04, ew = 6.8 * s * (0.4 + 0.6 * vis);
    tg.fillStyle = '#f7f3ea'; tg.beginPath(); tg.ellipse(ex, ey, ew, 7.4 * s * open * wide, 0, 0, 6.283); tg.fill();
    const px = ex + (F.gx || 0) * 2.3 * s * dir * (vis > 0.9 ? 0.7 : 1), py = ey + (F.gy || 0) * 2.4 * s;
    tg.fillStyle = '#15171d'; tg.beginPath(); tg.ellipse(px, py, 3.3 * s * (F.fear > 0.8 ? 0.75 : 1), 3.5 * s * open * (F.fear > 0.8 ? 0.8 : 1), 0, 0, 6.283); tg.fill();
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    const by = -r * 0.29 - (F.fear || 0) * r * 0.06, k = off2 > 0 ? 1 : -1;
    tg.beginPath(); tg.moveTo(ex - ew * 1.1, by + (F.fear || 0) * r * 0.05 * k); tg.lineTo(ex + ew * 1.1, by - (F.fear || 0) * r * 0.1 * k * dir); tg.stroke();
  }
  if (sn > -0.35 && Math.abs(c) > 0.4) {
    tg.fillStyle = o.skin; tg.beginPath(); tg.moveTo(dir * r * 0.94, -r * 0.08); tg.lineTo(dir * r * 1.17, r * 0.16); tg.lineTo(dir * r * 0.95, r * 0.25); tg.closePath(); tg.fill();
  } else if (sn > 0.2) {
    tg.strokeStyle = mix(o.skin, -0.3); tg.lineWidth = 2 * s; tg.beginPath(); tg.moveTo(c * r * 0.8, r * 0.02); tg.lineTo(c * r * 0.8 - 4 * s, r * 0.26); tg.lineTo(c * r * 0.8 + 3 * s, r * 0.27); tg.stroke();
  }
  if (sn > -0.2) {
    const xm = c * 0.7 * r, hl = r * (0.1 + 0.24 * Math.max(0, sn)), my = r * 0.5, sm2 = F.smile || 0;
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    if ((F.fear || 0) > 0.75) { tg.fillStyle = '#2a1519'; tg.beginPath(); tg.ellipse(xm, my + 2, 4.2 * s, 6 * s, 0, 0, 6.283); tg.fill(); }
    else { tg.beginPath(); tg.moveTo(xm - hl, my - 0.06 * r * sm2); tg.quadraticCurveTo(xm, my + r * (0.02 + 0.3 * sm2), xm + hl, my - 0.06 * r * sm2); tg.stroke(); }
  }
  tg.restore();
}

// this folder's rig strokes: torso 12s, legs 11.5s, arms 11s; head r = 24s
// (normalized to the 32s the custom head expects). Face strokes < 4 px and the
// shoulder hint are suppressed.
function dressed(ctx, pal, s, F, o) {
  let lastArc = null, headArc = null;
  return new Proxy(ctx, {
    get(tg, prop) {
      if (prop === 'arc') return (x, y, r, a0, a1, ccw) => { lastArc = [x, y, r, a0, a1]; return tg.arc(x, y, r, a0, a1, ccw); };
      if (prop === 'stroke') return () => {
        const w = tg.lineWidth, col = tg.strokeStyle;
        if (w < 4) return;
        const back = col === pal.dark, near = a => Math.abs(w - a * s) < 0.15;
        let c = col, Wd = w;
        if (near(12)) { c = o.shirt; Wd = o.torsoW * s; }
        else if (near(11.5)) { c = back ? o.pantsD : o.pants; Wd = o.legW * s; }
        else if (near(11)) { c = back ? o.shirtD : o.shirt; Wd = o.armW * s; }
        else return;
        tg.strokeStyle = mix(c, -0.42); tg.lineWidth = Wd; tg.stroke();
        tg.strokeStyle = mix(c, -0.06); tg.lineWidth = Wd * 0.78; tg.stroke();
        tg.strokeStyle = mix(c, 0.26); tg.lineWidth = Wd * 0.30; tg.stroke();
        tg.strokeStyle = col; tg.lineWidth = w;
      };
      if (prop === 'fill') return (...a) => {
        const col = tg.fillStyle;
        if (col === pal.face) return;
        if (col === pal.line && lastArc && Math.abs(lastArc[4] - lastArc[3] - 6.283) < 0.05) { headArc = [lastArc[0], lastArc[1], lastArc[2] * (32 / 24)]; return; }
        if (col === pal.dark && lastArc && lastArc[2] > 20 && headArc) { drawHead(tg, headArc[0], headArc[1], headArc[2], s, F, o); return; }
        return tg.fill(...a);
      };
      const v = tg[prop]; return typeof v === 'function' ? v.bind(tg) : v;
    },
    set(tg, prop, val) { tg[prop] = val; return true; },
  });
}

// draws one person, baseline (x, y) in world px; returns world key points + .loc
function drawPerson(ctx, L, P) {
  const s = 280 / 300, o = P.o, pal = { line: o.skin, dark: o.skinD, face: '#1b1d23' };
  const st = { h: 280, speed: P.speed || 0, vx: P.vx || 0, gaitPh: P.gaitPh || 0, acc: P.acc || ['hair'], noStep: !!P.noStep, tremble: P.tremble || 0, sweat: P.sweat || 0, seed: P.seed || 5 };
  let dbg;
  ctx.save();
  ctx.globalAlpha = P.alpha == null ? 1 : P.alpha;
  ctx.translate(L.sx(P.x), L.sy(P.y)); ctx.scale(L.zl, L.zl);
  const m = ctx.getTransform();
  dbg = drawStick(dressed(ctx, pal, s, P.face, o), st, P.pose, pal, P.t);
  ctx.setTransform(m);
  if (o.tunic) {
    const n = dbg.neck, p = dbg.hip;
    let ux = p[0] - n[0], uy = p[1] - n[1];
    const ul = Math.max(1, Math.hypot(ux, uy)); ux /= ul; uy /= ul;
    const vx = -uy, vy = ux;
    const hemX = p[0] + ux * 58 * s, hemY = p[1] + uy * 58 * s;
    ctx.fillStyle = o.tunic.body;
    ctx.beginPath();
    ctx.moveTo(n[0] + vx * 22 * s, n[1] + vy * 22 * s);
    ctx.lineTo(hemX + vx * 48 * s, hemY + vy * 48 * s);
    ctx.quadraticCurveTo(hemX, hemY + 8 * s, hemX - vx * 48 * s, hemY - vy * 48 * s);
    ctx.lineTo(n[0] - vx * 22 * s, n[1] - vy * 22 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(60,50,30,0.16)';
    ctx.beginPath();
    ctx.moveTo(n[0] - vx * 22 * s, n[1] - vy * 22 * s);
    ctx.lineTo(hemX - vx * 48 * s, hemY - vy * 48 * s);
    ctx.quadraticCurveTo(hemX - vx * 16 * s, hemY - vy * 16 * s + 6 * s, n[0] - vx * 4 * s, n[1] - vy * 4 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = o.tunic.stripe; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(n[0] + ux * 4 * s, n[1] + uy * 4 * s);
    ctx.lineTo(hemX + ux * 2 * s, hemY + uy * 2 * s); ctx.stroke();
    const bx = p[0] + ux * 10 * s, by = p[1] + uy * 10 * s;
    ctx.strokeStyle = o.tunic.belt; ctx.lineWidth = 9 * s;
    ctx.beginPath(); ctx.moveTo(bx + vx * 30 * s, by + vy * 30 * s);
    ctx.lineTo(bx - vx * 30 * s, by - vy * 30 * s); ctx.stroke();
  }
  if (P.bundle) {
    const nk = dbg.neck;
    ctx.lineCap = 'round';
    for (const [dx, c2, w2] of [[-14, '#6b4a2a', 8], [-22, '#7a5834', 8], [-30, '#5c3f22', 7]]) {
      ctx.strokeStyle = c2; ctx.lineWidth = w2;
      ctx.beginPath(); ctx.moveTo(nk[0] + dx, nk[1] - 26); ctx.lineTo(nk[0] + dx - 12, nk[1] + 58); ctx.stroke();
    }
    ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(nk[0] - 33, nk[1] - 8); ctx.lineTo(nk[0] - 9, nk[1] - 16); ctx.stroke();
  }
  const circ = (p, r2, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r2, 0, 6.283); ctx.fill(); };
  if (!P.noHands) { circ(dbg.handL, o.armW * s * 0.6, o.skinD); circ(dbg.handR, o.armW * s * 0.6, o.skin); }
  for (const [f, col] of [[dbg.footL, mix(o.shoe, 0.08)], [dbg.footR, o.shoe]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(f[0] + 8 * s, f[1] - 3 * s, 15 * s, 6.5 * s, 0, 0, 6.283); ctx.fill(); }
  ctx.restore();
  const wp = p => [P.x + p[0], P.y + p[1]];
  return { head: wp(dbg.head), hip: wp(dbg.hip), neck: wp(dbg.neck), handL: wp(dbg.handL), handR: wp(dbg.handR), loc: dbg };
}

// ── world: 1.6 px per cm; ground GY = 1000, summit platform 9000 px up ────
const GY = 1000, PLAT = GY - 9000;
const WID = [900, 900, 750, 750, 600, 600];   // ramp half-width per turn (tower tapers)
function rampPos(p) {
  const k = Math.min(5, Math.floor(p / 4)), f = p - 4 * Math.floor(p / 4), fc = Math.min(f, 1);
  return { vis: f < 1, x: -WID[k] + 2 * WID[k] * fc, y: GY - 1800 * k - 450 * fc, k };
}
const pB = t => (t - T.ramp0) / (T.ramp1 - T.ramp0), pLapse = t => 1 + 19 * ramp(t, T.ramp1, T.lapse1);
const SUM_X = [[24.0, -600], [25.2, -330], [28.2, -120], [29.0, 150], [31.4, 150], [33.4, -330], [37.4, -330], [38.4, 120], [39.8, 150], [70, 150]];
function keeperPos(t) {
  if (t < T.ramp0) return { x: Math.min(-905, -1700 + 190 * t), y: GY, vis: 1, seg: 'A' };
  if (t < T.ramp1) { const r = rampPos(pB(t)); return { x: r.x, y: r.y, vis: 1, seg: 'B' }; }
  if (t < T.lapse1) { const r = rampPos(pLapse(t)); return { x: r.x, y: r.y, vis: r.vis, seg: 'L' }; }
  return { x: kfValSmooth(SUM_X, t, 150), y: PLAT, vis: 1, seg: 'C' };
}
const gaitXY = t => { const k = keeperPos(t < T.ramp1 - 0.01 ? t : (t < T.lapse1 ? T.ramp1 - 0.01 : t)); return [k.x, k.y]; };
let kgait = null;
function ensureGait() {
  if (kgait) return;
  kgait = { h: 280, xk: [], yk: [] };
  for (let u = 0; u <= DUR + 1; u += 0.2) { const k = gaitXY(u); kgait.xk.push([+u.toFixed(2), k[0]]); kgait.yk.push([+u.toFixed(2), k[1]]); }
  kgait._gp = gaitPhase(kgait, DUR, FPS);
}
function keeperMove(t) {
  const [x, y] = gaitXY(t), [px, py] = gaitXY(t - 0.05), vx = (x - px) / 0.05, vy = (y - py) / 0.05;
  return { x, y, vx, speed: Math.hypot(vx, vy), gaitPh: gaitPhAt(kgait._gp, t) };
}

// ── keeper poses + face ───────────────────────────────────────────────────
const KFS = [
  [0, 'walk', {}], [4.1, 'walk', {}], [4.6, 'arrive', { headTurn: 0.15 }],
  [10.5, 'arrive', { headTurn: 0.15 }],
  [10.9, 'walk', { lean: 0.1 }], [19.25, 'walk', { lean: 0.1 }],
  [24.05, 'walk', { lean: 0.06 }], [25.15, 'walk', { lean: 0.06 }],
  [25.6, 'walk', { lean: 0.04 }], [28.15, 'walk', { lean: 0.04 }],
  [28.5, 'walk', { lean: 0.08 }], [28.95, 'walk', { lean: 0.08 }],
  [29.15, 'pick', {}], [29.85, 'reachR', { lean: 0.05 }],
  [30.35, 'pick', {}], [30.95, 'reachR', { lean: 0.05 }],
  [31.45, 'walkL', {}], [33.35, 'walkL', {}],
  [33.75, 'stare', {}], [37.6, 'stare', {}],
  [38.1, 'stand', {}], [38.55, 'walk', {}], [39.45, 'walk', {}],
  [39.75, 'reachR', { lean: 0.12 }], [40.5, 'reachR', { lean: 0.12 }],
  [40.9, 'stand', {}], [45.55, 'stand', {}],
];
function keeperFace(t) {
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0, smile = 0;
  if (t >= 4.6 && t < 10.7) { pitch = 0.30; gx = 0.7; }
  if (t >= 10.9 && t < 24.0) pitch = 0.08;
  if (t >= 29.0 && t < 31.5) { pitch = -0.28; gx = 0.5; }
  if (t >= 31.5 && t < 33.35) psi = 2;
  if (t >= 33.75 && t < 38.2) { psi = 0.12; gx = 1.0; smile = 0.10; }
  if (t >= 38.5 && t < 40.6) { pitch = -0.24; gx = 0.45; }
  if (t >= 39.0 && t < 41.5) fear = 0.30 * bump(t, 39.0, 41.5, 0.8);
  if (t >= 40.9) { pitch = -0.04; gx = 0.7; smile = 0.16; }
  return { psi, pitch, gx, gy, blink: blinkAmt(t), fear, smile };
}
const KEEPER_O = { skin: '#eedcbb', skinD: '#c6b191', shirt: '#d9cfb4', shirtD: '#b9ac8e', pants: '#a8825c', pantsD: '#7d5f40', hair: '#3a2c20', cap: null, shoe: '#6b5232', torsoW: 25, legW: 11, armW: 10,
  tunic: { body: '#d9cfb4', shade: '#b9ac8e', belt: '#4f3a20', stripe: '#8a6b46' } };

// ── camera ────────────────────────────────────────────────────────────────
function getCam(t) {
  const sh = SC.shots, xs = [], ys = [], zs = [];
  for (const r of sh) { xs.push([r[0], r[1]]); ys.push([r[0], r[2]]); zs.push([r[0], r[3]]); }
  const cam = { x: kfValSmooth(xs, t, 0), y: kfValSmooth(ys, t, 0), z: kfValSmooth(zs, t, 1) };
  cam.x += 2.2 * Math.sin(t * 0.8); cam.y += 1.8 * Math.sin(t * 1.15 + 1);
  return cam;
}
const layer = cam => ({ zl: cam.z, sx: wx => (wx - cam.x) * cam.z + W / 2, sy: wy => (wy - cam.y) * cam.z + H / 2 });

// ── light phases: day → dusk (33–39) → night (39+); modern-day shot 49.1–51.4
function lightPhase(t) {
  if (t >= 49.05 && t < T.fade1) return { day: 1, dusk: 0, night: 0, modern: 1 };
  const dusk = ramp(t, 30, 38.5), night = ramp(t, 38.6, 41.5);
  return { day: 1 - dusk, dusk, night, modern: t >= T.fade1 ? 1 : 0 };
}

// ── sky, sun/moon, stars ──────────────────────────────────────────────────
function drawSky(ctx, t, L, LP) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixC(mixC('#6d95b5', '#544a70', LP.dusk), '#0a0e1c', LP.night));
  g.addColorStop(1, mixC(mixC('#cfd9d6', '#e0854a', LP.dusk), '#1b2434', LP.night));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (LP.night > 0.02) {
    const r = mulberry32(99);
    for (let i = 0; i < 110; i++) {
      const wx = -3200 + r() * 6400, wy = -8400 + r() * 9300;
      if (wy > 980) continue;
      const a = LP.night * (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.3))) * (0.4 + 0.6 * r());
      ctx.fillStyle = `rgba(220,230,255,${a.toFixed(3)})`;
      ctx.fillRect(L.sx(wx), L.sy(wy), 3, 3);
    }
  }
  const ySun = t < 49 ? lerp(-4500, 350, ramp(t, 24, 39.2)) : (LP.modern && !LP.night ? -3200 : 2200);
  if (ySun < 1100 && LP.night < 0.9) {
    const x = L.sx(2300), y = L.sy(ySun), r0 = 190 * L.zl;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(x, y, r0 * 0.4, x, y, r0 * 3.2);
    gg.addColorStop(0, `rgba(255,230,170,${0.35 * (1 - LP.night)})`); gg.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = gg; ctx.fillRect(x - r0 * 3.2, y - r0 * 3.2, r0 * 6.4, r0 * 6.4);
    ctx.restore();
    ctx.fillStyle = mixC('#fff3cf', '#ff9d4a', LP.dusk);
    ctx.beginPath(); ctx.arc(x, y, r0, 0, TAU); ctx.fill();
  }
  if (LP.night > 0.05) {
    const x = L.sx(2500), y = L.sy(-3900), r0 = 130 * L.zl;
    ctx.save(); ctx.globalAlpha = LP.night;
    ctx.fillStyle = '#e8ecf4'; ctx.beginPath(); ctx.arc(x, y, r0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(160,170,190,0.5)';
    ctx.beginPath(); ctx.arc(x - r0 * 0.3, y - r0 * 0.2, r0 * 0.18, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r0 * 0.25, y + r0 * 0.3, r0 * 0.12, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

// ── sea + glitter + ships ─────────────────────────────────────────────────
const HY = 1160;
function drawSea(ctx, t, L, LP) {
  const y0 = L.sy(HY);
  if (y0 > H) return;
  ctx.fillStyle = mixC(mixC('#41707e', '#54506a', LP.dusk), '#0d1526', LP.night);
  ctx.fillRect(0, Math.max(0, y0), W, H - Math.max(0, y0));
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(0, y0, W, 2);
  const gc = LP.night > 0.5 ? '200,215,255' : (LP.dusk > 0.5 ? '255,180,100' : '255,255,255');
  const r = mulberry32(31);
  for (let i = 0; i < 80; i++) {
    const wx = -3400 + r() * 6800, wy = HY + 20 + r() * r() * 1500;
    const sx = L.sx(wx), sy = L.sy(wy + Math.sin(t * 1.3 + i * 2.1) * 8);
    if (sx < -20 || sx > W + 20 || sy > H + 10 || sy < y0) continue;
    const a = (0.08 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7))) * (0.5 + 0.5 * (1 - (wy - HY) / 1500));
    ctx.fillStyle = `rgba(${gc},${a.toFixed(3)})`;
    ctx.fillRect(sx - 6, sy, 12 + r() * 10, 2);
  }
}
const SHIPS = [[1750, 1148, 1.0], [2450, 1168, 0.8], [3050, 1138, 1.15]];
function drawShips(ctx, t, L, LP) {
  SHIPS.forEach(([wx, wy, sc], i) => {
    const x = L.sx(wx), y = L.sy(wy + Math.sin(t * 0.8 + i * 2.4) * 5), z = L.zl * sc;
    if (x < -90 || x > W + 90 || y < -90 || y > H + 90) return;
    const hull = mixC('#2c2a26', '#2b3247', LP.night);
    ctx.fillStyle = hull;
    ctx.beginPath(); ctx.moveTo(x - 34 * z, y); ctx.quadraticCurveTo(x, y + 15 * z, x + 34 * z, y); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2 * z, y - 46 * z, 3.5 * z, 46 * z);
    ctx.beginPath(); ctx.moveTo(x + 3 * z, y - 44 * z); ctx.lineTo(x + 27 * z, y - 10 * z); ctx.lineTo(x + 3 * z, y - 10 * z); ctx.closePath(); ctx.fill();
    if (LP.night > 0.3) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gx = x - 2 * z, gy = y - 49 * z, gr = 16 * z + 6;
      const gg = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
      gg.addColorStop(0, `rgba(255,214,140,${0.5 * LP.night})`); gg.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = gg; ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      ctx.restore();
      ctx.fillStyle = `rgba(255,232,180,${0.85 * LP.night})`; ctx.beginPath(); ctx.arc(gx, gy, 2.6 * z + 1.2, 0, TAU); ctx.fill();
    }
  });
}
function drawHeadland(ctx, t, L, LP) {
  const col = mixC('#6a5f49', '#141824', LP.night * 0.9 + LP.dusk * 0.22);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(L.sx(-3400), L.sy(1700));
  ctx.lineTo(L.sx(-1500), L.sy(GY + 60));
  ctx.lineTo(L.sx(-1100), L.sy(GY));
  ctx.lineTo(L.sx(1100), L.sy(GY));
  ctx.lineTo(L.sx(1500), L.sy(GY + 60));
  ctx.lineTo(L.sx(3400), L.sy(1700));
  ctx.closePath(); ctx.fill();
}

// ── tower body, courses, spiral ramp, summit, lantern ────────────────────
const halfW = y => lerp(780, 470, clamp((GY - y) / 9000, 0, 1));
function stoneCol(LP) { return mixC('#9a8a6d', '#171c2a', LP.night * 0.86 + LP.dusk * 0.18); }
function drawRamp(ctx, t, L, LP) {
  const band = mixC('#ab9a78', '#1e2434', LP.night * 0.86 + LP.dusk * 0.18);
  for (let k = 0; k < 6; k++) {
    const yk = GY - 1800 * k, yTop = yk - 450, w = WID[k];
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.moveTo(L.sx(-w), L.sy(yk + 42));
    ctx.lineTo(L.sx(w), L.sy(yTop + 42));
    ctx.lineTo(L.sx(w), L.sy(yTop - 42));
    ctx.lineTo(L.sx(-w), L.sy(yk - 42));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1, 4 * L.zl);
    ctx.beginPath(); ctx.moveTo(L.sx(-w), L.sy(yk - 42)); ctx.lineTo(L.sx(w), L.sy(yTop - 42)); ctx.stroke();
  }
}
function drawSummit(ctx, t, L, LP) {
  const stone = mixC('#a89a78', '#1a2030', LP.night * 0.86 + LP.dusk * 0.18);
  const dark = mixC('#6a5f49', '#10141f', LP.night * 0.86);
  ctx.fillStyle = dark;
  ctx.fillRect(L.sx(-560), L.sy(PLAT - 300), 1120 * L.zl, 260 * L.zl);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(L.sx(-560), L.sy(PLAT - 300), 1120 * L.zl, 6 * L.zl);
  ctx.fillStyle = stone;
  ctx.fillRect(L.sx(-560), L.sy(PLAT - 40), 1120 * L.zl, 44 * L.zl);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(L.sx(-560), L.sy(PLAT - 6), 1120 * L.zl, 8 * L.zl);
  const bronze = mixC('#4a4136', '#0c0f18', LP.night * 0.8);
  ctx.fillStyle = bronze;
  ctx.fillRect(L.sx(172), L.sy(PLAT - 42), 66 * L.zl, 42 * L.zl);
  ctx.beginPath(); ctx.ellipse(L.sx(205), L.sy(PLAT - 95), 52 * L.zl, 28 * L.zl, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = mixC('#5c5044', '#141824', LP.night * 0.8);
  ctx.fillRect(L.sx(151), L.sy(PLAT - 100), 108 * L.zl, 8 * L.zl);
  if (t < T.ignite) {
    for (const [lx, ly, rot] of [[185, -108, 0.15], [215, -110, -0.2], [200, -122, 0.05], [228, -118, 0.3], [176, -120, -0.12]]) {
      ctx.save(); ctx.translate(L.sx(lx), L.sy(PLAT + ly)); ctx.rotate(rot);
      ctx.fillStyle = '#6b4a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 17 * L.zl, 7 * L.zl, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a6a3c'; ctx.beginPath(); ctx.arc(14 * L.zl, 0, 3.2 * L.zl, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
}
function drawLantern(ctx, t, L, LP) {
  const night = LP.night;
  ctx.fillStyle = mixC('#5a5344', '#0e121c', night * 0.85);
  ctx.fillRect(L.sx(-560), L.sy(PLAT - 40), 1120 * L.zl, 36 * L.zl);
  ctx.strokeStyle = mixC('#3c3730', '#0a0d15', night * 0.85); ctx.lineWidth = Math.max(1, 5 * L.zl);
  ctx.beginPath(); ctx.moveTo(L.sx(-560), L.sy(PLAT - 120)); ctx.lineTo(L.sx(560), L.sy(PLAT - 120)); ctx.stroke();
  for (let x = -540; x <= 540; x += 90) { ctx.beginPath(); ctx.moveTo(L.sx(x), L.sy(PLAT - 40)); ctx.lineTo(L.sx(x), L.sy(PLAT - 120)); ctx.stroke(); }
  if (night > 0.4) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(L.sx(0), L.sy(PLAT - 260), 10, L.sx(0), L.sy(PLAT - 260), 500 * L.zl);
    gg.addColorStop(0, `rgba(255,225,150,${0.4 * night})`); gg.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = gg; ctx.fillRect(L.sx(0) - 500 * L.zl, L.sy(PLAT - 260) - 500 * L.zl, 1000 * L.zl, 1000 * L.zl);
    ctx.restore();
  }
  ctx.fillStyle = night > 0.4 ? '#ffdf9a' : '#253846';
  ctx.fillRect(L.sx(-300), L.sy(PLAT - 400), 600 * L.zl, 280 * L.zl);
  ctx.strokeStyle = mixC('#2a2620', '#0a0d15', night * 0.85); ctx.lineWidth = Math.max(1, 6 * L.zl);
  ctx.strokeRect(L.sx(-300), L.sy(PLAT - 400), 600 * L.zl, 280 * L.zl);
  for (const xm of [-100, 100]) { ctx.beginPath(); ctx.moveTo(L.sx(xm), L.sy(PLAT - 400)); ctx.lineTo(L.sx(xm), L.sy(PLAT - 120)); ctx.stroke(); }
  ctx.fillStyle = mixC('#3a352c', '#0b0e17', night * 0.85);
  ctx.beginPath(); ctx.moveTo(L.sx(-340), L.sy(PLAT - 400)); ctx.lineTo(L.sx(0), L.sy(PLAT - 540)); ctx.lineTo(L.sx(340), L.sy(PLAT - 400)); ctx.closePath(); ctx.fill();
}
function drawTower(ctx, t, L, LP) {
  ctx.fillStyle = stoneCol(LP);
  ctx.beginPath();
  ctx.moveTo(L.sx(-780), L.sy(GY)); ctx.lineTo(L.sx(-470), L.sy(PLAT));
  ctx.lineTo(L.sx(470), L.sy(PLAT)); ctx.lineTo(L.sx(780), L.sy(GY));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.beginPath(); ctx.moveTo(L.sx(-780), L.sy(GY)); ctx.lineTo(L.sx(-470), L.sy(PLAT));
  ctx.lineTo(L.sx(-140), L.sy(PLAT)); ctx.lineTo(L.sx(-260), L.sy(GY));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = Math.max(1, 3 * L.zl);
  for (let y = GY - 450; y > PLAT + 200; y -= 450) {
    const hw = halfW(y);
    ctx.beginPath(); ctx.moveTo(L.sx(-hw), L.sy(y)); ctx.lineTo(L.sx(hw), L.sy(y)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = Math.max(1, 6 * L.zl);
  for (let k = 1; k < 5; k++) {
    const y = GY - 1800 * k, hw = halfW(y);
    ctx.beginPath(); ctx.moveTo(L.sx(-hw), L.sy(y)); ctx.lineTo(L.sx(hw), L.sy(y)); ctx.stroke();
  }
  if (!LP.modern) drawRamp(ctx, t, L, LP);
  if (LP.modern) drawLantern(ctx, t, L, LP);
  else drawSummit(ctx, t, L, LP);
}

// ── fire in the basin + light beams ───────────────────────────────────────
function drawFire(ctx, t, L, LP) {
  if (t < T.ignite || LP.modern) return;
  const lit = ramp(t, T.ignite, T.ignite + 0.6);
  const x = L.sx(205), y = L.sy(PLAT - 100);
  const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 5.3);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r1 = (820 + 140 * fl) * L.zl;
  let g = ctx.createRadialGradient(x, y, 10, x, y, r1);
  g.addColorStop(0, `rgba(255,150,60,${0.38 * lit * fl})`); g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r1, y - r1, 2 * r1, 2 * r1);
  const r2 = 2600 * L.zl;
  g = ctx.createRadialGradient(x, y, 10, x, y, r2);
  g.addColorStop(0, `rgba(255,140,60,${0.16 * lit})`); g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r2, y - r2, 2 * r2, 2 * r2);
  ctx.restore();
  const rnd = mulberry32(Math.floor(t * 24));
  for (let i = 0; i < 6; i++) {
    const fx = x + (rnd() - 0.5) * 92 * L.zl, h = (120 + rnd() * 210) * lit * L.zl, w2 = (26 + rnd() * 22) * L.zl;
    const grd = ctx.createLinearGradient(fx, y, fx, y - h);
    grd.addColorStop(0, 'rgba(255,120,30,0.9)'); grd.addColorStop(0.6, 'rgba(255,190,70,0.85)'); grd.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.moveTo(fx - w2, y);
    ctx.quadraticCurveTo(fx - w2 * 0.4, y - h * 0.55, fx + (rnd() - 0.5) * 8, y - h);
    ctx.quadraticCurveTo(fx + w2 * 0.5, y - h * 0.5, fx + w2, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = `rgba(255,200,110,${0.75 * lit})`;
  for (let i = 0; i < 8; i++) { ctx.fillRect(x + (rnd() - 0.5) * 150 * L.zl, y - (30 + rnd() * 330) * L.zl, 3, 3); }
  ctx.fillStyle = `rgba(150,150,160,${0.05 * lit})`;
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.35 + i * 0.33) % 1;
    ctx.beginPath(); ctx.arc(x + Math.sin(p * 9 + i) * 30 * L.zl, y - (80 + p * 420) * L.zl, (14 + p * 42) * L.zl, 0, TAU); ctx.fill();
  }
}
function drawBeams(ctx, t, L, LP) {
  if (!(LP.modern && LP.night > 0.3)) return;
  const x = L.sx(0), y = L.sy(PLAT - 260);
  const th = -0.7 + t * 0.5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const off2 of [0, Math.PI]) {
    const a = th + off2, ex = Math.cos(a), ey = Math.sin(a), len = 6800 * L.zl, hw = 150 * L.zl;
    const g = ctx.createLinearGradient(x, y, x + ex * len, y + ey * len);
    g.addColorStop(0, `rgba(255,240,200,${0.16 * LP.night})`); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + ex * len - ey * hw, y + ey * len + ex * hw);
    ctx.lineTo(x + ex * len + ey * hw, y + ey * len - ex * hw);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ── height marker (57 m) during the timelapse ────────────────────────────
function drawMarker(ctx, t, L) {
  const a = bump(t, 19.8, 24.35, 0.4); if (a <= 0.01) return;
  const x = -1450;
  ctx.strokeStyle = `rgba(216,210,192,${0.8 * a})`; ctx.lineWidth = Math.max(1.5, 26 * L.zl);
  ctx.beginPath(); ctx.moveTo(L.sx(x), L.sy(GY)); ctx.lineTo(L.sx(x), L.sy(PLAT)); ctx.stroke();
  ctx.lineWidth = Math.max(1, 16 * L.zl);
  for (let k = 0; k <= 5; k++) {
    const y = GY - 1800 * k;
    ctx.beginPath(); ctx.moveTo(L.sx(x), L.sy(y)); ctx.lineTo(L.sx(x + 110), L.sy(y)); ctx.stroke();
  }
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = '#e5dfcf'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'left';
  ctx.fillText('57 m', L.sx(x) + 30, L.sy(PLAT) + 10);
  ctx.fillText('0 m', L.sx(x) + 30, L.sy(GY) + 10);
  const km = keeperMove(Math.min(t, T.lapse1 - 0.01));
  const ay = L.sy(km.y);
  ctx.fillStyle = '#ff6a5e';
  ctx.beginPath(); ctx.moveTo(L.sx(x) - 44, ay); ctx.lineTo(L.sx(x) - 14, ay - 13); ctx.lineTo(L.sx(x) - 14, ay + 13); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ── chambers diagram (screen space, 24.4–28.2) ───────────────────────────
function drawChambers(ctx, t) {
  const a = ramp(t, 24.4, 24.8) * (1 - ramp(t, 27.9, 28.2));
  ctx.fillStyle = '#0b0e16'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = a;
  const cx2 = 540, y0 = 330, y1 = 1560, hw0 = 230, hw1 = 165;
  const hwAt = y => lerp(hw0, hw1, (y - y0) / (y1 - y0));
  ctx.fillStyle = '#161c2a'; ctx.strokeStyle = '#8f8474'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx2 - hw0, y0); ctx.lineTo(cx2 - hw1, y1); ctx.lineTo(cx2 + hw1, y1); ctx.lineTo(cx2 + hw0, y0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  const lvA = Math.floor((t - 24.6) / 0.9) % 3;
  for (let l2 = 0; l2 < 3; l2++) {
    const ya = y0 + (y1 - y0) * l2 / 3, yb = y0 + (y1 - y0) * (l2 + 1) / 3;
    const act = l2 === lvA;
    if (l2 > 0) {
      ctx.strokeStyle = act ? '#e8d9a8' : '#5a5346'; ctx.lineWidth = act ? 4 : 2;
      const hw = hwAt(ya);
      ctx.beginPath(); ctx.moveTo(cx2 - hw, ya); ctx.lineTo(cx2 + hw, ya); ctx.stroke();
    }
    const ym = (ya + yb) / 2, sp = (hwAt(ym) * 2 * 0.84) / 4, aw = sp * 0.72;
    for (let j = 0; j < 4; j++) {
      const ax = cx2 + (j - 1.5) * sp, ah = Math.min(120, (yb - ya) * 0.52), ay2 = yb - 14;
      ctx.fillStyle = act ? '#0d1420' : '#0c101b';
      ctx.strokeStyle = act ? '#e8d9a8' : '#6a6152'; ctx.lineWidth = act ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay2); ctx.lineTo(ax - aw / 2, ay2 - ah * 0.55);
      ctx.arc(ax, ay2 - ah * 0.55, aw / 2, Math.PI, 0);
      ctx.lineTo(ax + aw / 2, ay2); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(207,200,180,0.30)'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 8]);
  for (let l2 = 0; l2 < 6; l2++) {
    const ya = y1 - (y1 - y0) * l2 / 6 - 20, yb2 = y1 - (y1 - y0) * (l2 + 1) / 6 + 20;
    const sgn = l2 % 2 ? 1 : -1, hw = hwAt((ya + yb2) / 2) * 0.92;
    ctx.beginPath(); ctx.moveTo(cx2 - sgn * hw, ya); ctx.lineTo(cx2 + sgn * hw, yb2); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = '#9fb6c9'; ctx.font = 'bold 34px Arial'; ctx.textAlign = 'left';
  ctx.fillText('3 LEVELS', 96, 620);
  ctx.font = 'bold 28px Arial'; ctx.fillStyle = '#777f8a';
  ctx.fillText('4 CHAMBERS', 96, 668);
  ctx.fillText('PER LEVEL', 96, 702);
  ctx.fillStyle = '#9fb6c9'; ctx.font = 'bold 34px Arial'; ctx.textAlign = 'right';
  ctx.fillText('THE RAMP', W - 96, 1180);
  ctx.font = 'bold 26px Arial'; ctx.fillStyle = '#777f8a';
  ctx.fillText('outer spiral', W - 96, 1216);
  ctx.restore();
}

// ── end card ──────────────────────────────────────────────────────────────
function drawCard(ctx, t) {
  const a = ramp(t, T.card, T.card + 0.7);
  ctx.fillStyle = `rgba(7,9,13,${a.toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  if (a < 0.02) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
  ctx.fillStyle = '#e5dfcf'; ctx.font = 'bold 92px Arial';
  ctx.fillText('THE LIGHTHOUSE', W / 2, 740);
  ctx.fillText('KEEPER', W / 2, 850);
  ctx.strokeStyle = '#8f8474'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 240, 910); ctx.lineTo(W / 2 + 240, 910); ctx.stroke();
  ctx.fillStyle = '#9fb6c9'; ctx.font = 'bold 34px Arial';
  ctx.fillText('TOWER OF HERCULES · A CORUÑA, SPAIN', W / 2, 975);
  ctx.fillStyle = '#777f8a'; ctx.font = '26px Arial';
  ctx.fillText('Roman, c. 1st–2nd century AD · still lit today', W / 2, 1022);
  ctx.restore();
}

// ── captions ──────────────────────────────────────────────────────────────
function wrap(ctx, txt, maxW) {
  const ws = txt.split(' '), out = []; let cur = '';
  for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; }
  out.push(cur); return out;
}
function captions(ctx, t) {
  for (const c of LINES) {
    if (t < c[0] || t >= c[0] + c[2]) continue;
    const al = clamp(Math.min((t - c[0]) / 0.12, (c[0] + c[2] - t) / 0.18), 0, 1);
    ctx.save(); ctx.globalAlpha = al; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 66px Arial';
    const ls = wrap(ctx, c[1], 900), y0 = 1700 - (ls.length - 1) * 42;
    ls.forEach((ln, i) => {
      ctx.lineJoin = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.strokeText(ln, W / 2, y0 + i * 84);
      ctx.fillStyle = c[3] ? '#ff6a5e' : '#ffffff';
      ctx.fillText(ln, W / 2, y0 + i * 84);
    });
    ctx.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────
function drawWorld(ctx, t) {
  const cam = getCam(t), L = layer(cam), LP = lightPhase(t);
  drawSky(ctx, t, L, LP);
  drawSea(ctx, t, L, LP);
  drawShips(ctx, t, L, LP);
  drawHeadland(ctx, t, L, LP);
  drawTower(ctx, t, L, LP);
  let dbg = null, km = null;
  if (t < 45.55) {
    km = keeperMove(t);
    const kp = keeperPos(t);
    if (kp.vis) {
      const pose = poseAt(KFS, t);
      dbg = drawPerson(ctx, L, { x: km.x, y: km.y, pose, face: keeperFace(t), o: KEEPER_O, t, speed: km.speed, vx: km.vx, gaitPh: km.gaitPh, bundle: t >= 10.6 && t < 31.35, seed: 7 });
    }
  }
  drawFire(ctx, t, L, LP);
  drawBeams(ctx, t, L, LP);
  drawMarker(ctx, t, L);
  const dip = bump(t, 48.75, 49.45, 0.3);
  if (dip > 0) { ctx.fillStyle = `rgba(4,6,10,${dip.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  const fi = 1 - ramp(t, 0, 0.6);
  if (fi > 0) { ctx.fillStyle = `rgba(4,6,10,${fi.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  SC._chars = { keeper: km ? { x: km.x, y: km.y, pose: poseAt(KFS, t).name } : {} };
  SC._dbg = { t, cam: { cx: cam.x, cy: cam.y, z: cam.z }, hands: dbg ? { keeper: dbg.loc } : {} };
}
function renderFrame(ctx, t, S) {
  SC = S; T = S.beats; LINES = S.captions; ensureGait();
  if (t >= T.card) { drawWorld(ctx, t); drawCard(ctx, t); }
  else if (t >= 24.4 && t < T.diag1) drawChambers(ctx, t);
  else drawWorld(ctx, t);
  const ef = ramp(t, 57.2, 57.9);
  if (ef > 0) { ctx.fillStyle = `rgba(2,3,5,${ef.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 620, W / 2, H * 0.5, 1300);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,7,0.24)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  captions(ctx, t);
}

if (typeof module !== 'undefined') module.exports = { renderFrame, W, H, kgait: () => kgait };
