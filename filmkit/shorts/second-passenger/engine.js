// ═══════════════════════════════════════════════════════════════════════
// SECOND PASSENGER v5 — 2.5D side-cutaway port of the standalone build.
//
// Contract with story.js / render.js / probe1.js (DO NOT CHANGE):
//   renderFrame(ctx, t, S)   draws one 1080×1920 frame
//   module.exports = { renderFrame, W, H }
//   S._dbg = { t, cam, hands: {name: {head, neck, hip, handL, handR,
//             footL, footR, kneeL, kneeR}} }  ← LOCAL points, probe1 adds
//             S._chars[who].x/y to get world coordinates
//   S._chars = { name: {x, y, pose, ...} }
//
// rig.js is untouched: the dressed() canvas Proxy recolours the rig's strokes
// into clothes by line width, suppresses the rig face, and hands the head
// over to drawHead() (yaw/pitch/gaze/blink/fear). Physics is real: the car
// moves by dist(t) (11 m/s cruise, linear brake), streetlights every 33 m so
// a lamp passes the cabin at t = 3 s, wheel spokes rotate by distance/radius,
// and the world (dashes, poles, skyline) all derive from the same dist(t).
// ═══════════════════════════════════════════════════════════════════════
'use strict';
const rig = require('./rig.js');
const { TAU, clamp, lerp, mulberry32, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt } = rig;

const W = 1080, H = 1920, FPS = 30;
const DEEP = (typeof process !== 'undefined' && process.env && process.env.FILMKIT_LOOK === 'flat') ? false : true; // 2.5D: parallax planes + shading + glow (FILMKIT_LOOK=flat -> 2D flat)

// scratch canvas for the rim-lit shadow figures (browser-safe fallback)
let _createCanvas = null;
try { const m = require('skia-canvas'); _createCanvas = m.createCanvas || ((w, h) => new m.Canvas(w, h)); } catch (e) {}
const off = (typeof document !== 'undefined')
  ? (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; })()
  : _createCanvas(W, H);

// ── small helpers ──
const sm = x => x * x * (3 - 2 * x);
const ramp = (t, a, b) => sm(clamp((t - a) / (b - a), 0, 1));
const bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const stut = (t, seed, rate = 24) => hash(Math.floor(t * rate) + seed) > 0.45 ? 1 : 0;

// ── world: 1.6 px per cm (175 cm person = 280 px), road is y = 880 ────────
const FLOOR = 858, ROAD = 880, V0 = 11 * 160;            // 11 m/s = 40 km/h
const CARC = 378, LAMP_SP = 5280;                        // lamps every 33 m; one passes the car centre at t = 3k
const RY = 628;                                          // roof line
const FD = { x0: 352, x1: 578, glass: '#111627', handle: 546 };   // front door span (hinge at x1)
const RD = { x0: 196, x1: 352, glass: '#0f1422', handle: 300 };   // rear door span (hinge at x1)
const SEAT = '#232a3e', SEATL = '#333b54', BODY = '#46526a';

// story handles (set on every renderFrame)
let SC = null, B = null, LINES = [], D = 1;
let drv = null, TWIN_POSE = null, MIR1 = null, MIR2 = null;

// ── drive model ──
function vel(t) { return t < B.brake ? V0 : t < B.stop ? V0 * (B.stop - t) / D : 0; }
function dist(t) {
  if (t < B.brake) return V0 * t;
  const u = Math.min(t, B.stop) - B.brake;
  return V0 * B.brake + V0 * (u - u * u / (2 * D));
}
function lampX(k, t) { return CARC + LAMP_SP * k - dist(t); }
function lampLight(t) { let m = 0; for (let k = 0; k < 14; k++) m = Math.max(m, Math.exp(-Math.pow((lampX(k, t) - CARC) / 300, 2))); return m; }
const hazardOn = t => t >= 39.4 && ((t - 39.4) % 0.667) < 0.333 && t < B.lock + 0.2;
const brakeOn = t => t >= B.brake - 0.05 && t < B.engOff;
const wiperU = t => (t % 1.7) / 1.7;

// ── people ────────────────────────────────────────────────────────────────
const LIT = { skin: '#f0e2cc', skinD: '#c9b99f', shirt: '#d6a23a', shirtD: '#a37a22', pants: '#34456e', pantsD: '#26345a', hair: '#2b2019', cap: '#1f2b4d', shoe: '#15171d', torsoW: 25, legW: 11, armW: 10 };
const DRK = { skin: '#0d0f16', skinD: '#08090e', shirt: '#10131c', shirtD: '#0a0c13', pants: '#0c0e15', pantsD: '#07080d', hair: '#06070b', cap: '#07080d', shoe: '#05060a', torsoW: 25, legW: 11, armW: 10, rim: 1, glow: 1 };
function mix(col, amt) {
  const m = /^#?([0-9a-f]{6})$/i.exec(col); if (!m) return col;
  const n = parseInt(m[1], 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, a = Math.abs(amt);
  return `rgb(${Math.round(r + (t - r) * a)},${Math.round(g + (t - g) * a)},${Math.round(b + (t - b) * a)})`;
}
const BLINKS = [2.2, 5.6, 9.3, 12.9, 17.4, 20.3, 36.7, 38.3, 42.2, 44.0, 46.1, 48.6, 50.2, 53.0];
const blinkAmt = t => BLINKS.reduce((m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.085), 0);

// head: yaw psi (0 = profile facing right, 1 = frontal to camera, 2 = profile facing left), pitch (+ = up)
function drawHead(tg, x, y, r, s, F, o) {
  const th = F.psi * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), dir = c >= 0 ? 1 : -1;
  tg.save(); tg.translate(x, y); tg.rotate(-(F.pitch || 0) * dir);
  // hood bulge behind the neck
  tg.fillStyle = o.shirtD; tg.beginPath(); tg.ellipse(-0.18 * r * c, r * 0.98, r * 0.82, r * 0.34, 0, 0, 6.283); tg.fill();
  // skin disc
  if (DEEP) { const g = tg.createRadialGradient(-r * 0.38 * dir, -r * 0.42, r * 0.05, 0, 0, r * 1.12); g.addColorStop(0, mix(o.skin, 0.3)); g.addColorStop(0.55, o.skin); g.addColorStop(1, mix(o.skin, -0.38)); tg.fillStyle = g; } else tg.fillStyle = o.skin;
  tg.beginPath(); tg.arc(0, 0, r, 0, 6.283); tg.fill();
  // hair at the back + cap
  tg.fillStyle = o.hair; tg.beginPath(); tg.ellipse(-c * r * 0.5, -r * 0.06, r * (0.34 + 0.2 * Math.abs(c)), r * 0.66, 0, 0, 6.283); tg.fill();
  tg.fillStyle = o.cap; tg.beginPath(); tg.arc(0, -r * 0.12, r * 1.07, Math.PI * 1.1, Math.PI * 1.9); tg.closePath(); tg.fill();
  tg.beginPath(); tg.ellipse(c * 0.6 * r, -r * 0.43, r * (0.85 - 0.42 * Math.abs(c)), r * 0.09, 0, 0, 6.283); tg.fillStyle = mix(o.cap, -0.3); tg.fill();
  // face
  const open = 1 - 0.92 * (F.blink || 0), wide = 1 + 0.3 * (F.fear || 0);
  for (const off2 of [0.55, -0.55]) {
    const az = th + off2, vis = Math.sin(az);
    if (vis < 0.06) continue;
    const ex = r * 0.62 * Math.cos(az), ey = -r * 0.04, ew = 6.8 * s * (0.4 + 0.6 * vis);
    if (o.glow) {
      tg.save(); tg.shadowColor = 'rgba(190,215,255,0.9)'; tg.shadowBlur = DEEP ? 14 * s : 0; tg.fillStyle = '#e3eeff';
      tg.beginPath(); tg.ellipse(ex, ey, ew * 1.05, 6.4 * s, 0, 0, 6.283); tg.fill(); tg.restore();
    } else {
      tg.fillStyle = '#f7f3ea'; tg.beginPath(); tg.ellipse(ex, ey, ew, 7.4 * s * open * wide, 0, 0, 6.283); tg.fill();
      const px = ex + (F.gx || 0) * 2.3 * s * dir * (vis > 0.9 ? 0.7 : 1), py = ey + (F.gy || 0) * 2.4 * s;
      tg.fillStyle = '#15171d'; tg.beginPath(); tg.ellipse(px, py, 3.3 * s * (F.fear > 0.8 ? 0.75 : 1), 3.5 * s * open * (F.fear > 0.8 ? 0.8 : 1), 0, 0, 6.283); tg.fill();
      tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
      const by = -r * 0.29 - (F.fear || 0) * r * 0.06, k = off2 > 0 ? 1 : -1;
      tg.beginPath(); tg.moveTo(ex - ew * 1.1, by + (F.fear || 0) * r * 0.05 * k); tg.lineTo(ex + ew * 1.1, by - (F.fear || 0) * r * 0.1 * k * dir); tg.stroke();
    }
  }
  if (sn > -0.35 && Math.abs(c) > 0.4) { // profile nose
    tg.fillStyle = o.skin; tg.beginPath(); tg.moveTo(dir * r * 0.94, -r * 0.08); tg.lineTo(dir * r * 1.17, r * 0.16); tg.lineTo(dir * r * 0.95, r * 0.25); tg.closePath(); tg.fill();
  } else if (sn > 0.2) { tg.strokeStyle = mix(o.skin, -0.3); tg.lineWidth = 2 * s; tg.beginPath(); tg.moveTo(c * r * 0.8, r * 0.02); tg.lineTo(c * r * 0.8 - 4 * s, r * 0.26); tg.lineTo(c * r * 0.8 + 3 * s, r * 0.27); tg.stroke(); }
  if (!o.glow && sn > -0.2) {
    const xm = c * 0.7 * r, hl = r * (0.1 + 0.24 * Math.max(0, sn)), my = r * 0.5, sm2 = F.smile || 0;
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    if ((F.fear || 0) > 0.75) { tg.fillStyle = '#2a1519'; tg.beginPath(); tg.ellipse(xm, my + 2, 4.2 * s, 6 * s, 0, 0, 6.283); tg.fill(); }
    else { tg.beginPath(); tg.moveTo(xm - hl, my - 0.06 * r * sm2); tg.quadraticCurveTo(xm, my + r * (0.02 + 0.3 * sm2), xm + hl, my - 0.06 * r * sm2); tg.stroke(); }
  }
  tg.restore();
}

// recolours the rig by line width into clothes, suppresses the rig face and
// hijacks the head-circle fills to draw the acting head instead
function dressed(ctx, pal, s, F, o) {
  let lastArc = null, headArc = null;
  return new Proxy(ctx, {
    get(tg, prop) {
      if (prop === 'arc') return (x, y, r, a0, a1, ccw) => { lastArc = [x, y, r, a0, a1]; return tg.arc(x, y, r, a0, a1, ccw); };
      if (prop === 'stroke') return () => {
        const w = tg.lineWidth, col = tg.strokeStyle;
        if (w < 3.2) return;
        const back = col === pal.dark, near = a => Math.abs(w - a * s) < 0.2;
        let c = col, Wd = w;
        if (near(8.5)) { c = o.shirt; Wd = o.torsoW * s; } else if (near(7)) { c = back ? o.pantsD : o.pants; Wd = o.legW * s; }
        else if (near(6.5)) { c = back ? o.shirtD : o.shirt; Wd = o.armW * s; } else if (near(6)) { c = o.shirt; Wd = o.armW * s; }
        if (DEEP) {
          tg.strokeStyle = mix(c, -0.42); tg.lineWidth = Wd; tg.stroke();
          tg.strokeStyle = mix(c, -0.06); tg.lineWidth = Wd * 0.78; tg.stroke();
          tg.strokeStyle = mix(c, 0.26); tg.lineWidth = Wd * 0.30; tg.stroke();
        } else { tg.strokeStyle = c; tg.lineWidth = Wd; tg.stroke(); }
        tg.strokeStyle = col; tg.lineWidth = w;
      };
      if (prop === 'fill') return (...a) => {
        const col = tg.fillStyle;
        if (col === pal.face) return;
        if (col === pal.line && lastArc && Math.abs(lastArc[4] - lastArc[3] - 6.283) < 0.05) { headArc = [lastArc[0], lastArc[1], lastArc[2] * 0.8]; return; }
        if (col === pal.dark && lastArc && lastArc[2] > 20 && headArc) { drawHead(tg, headArc[0], headArc[1], headArc[2], s, F, o); return; }
        return tg.fill(...a);
      };
      const v = tg[prop]; return typeof v === 'function' ? v.bind(tg) : v;
    },
    set(tg, prop, val) { tg[prop] = val; return true; },
  });
}

// draws one person with the baseline at (x, y) in world px; returns world-space
// key points (plus .loc with the raw LOCAL points for the probe contract)
function drawPerson(ctx, L, P) {
  const s = 280 / 300, o = P.o, pal = { line: o.skin, dark: o.skinD, face: '#1b1d23' };
  const st = { h: 280, speed: P.speed || 0, vx: P.vx || 0, gaitPh: P.gaitPh || 0, acc: ['hair'], noStep: !!P.noStep, tremble: P.tremble || 0, sweat: P.sweat || 0, seed: P.seed || 5 };
  let dbg;
  const paint = (c, alpha) => {
    c.save(); c.globalAlpha = alpha;
    c.translate(L.sx(P.x), L.sy(P.y)); c.scale(L.zl, L.zl);
    const m = c.getTransform();
    dbg = drawStick(dressed(c, pal, s, P.face, o), st, P.pose, pal, P.t);
    c.setTransform(m);
    const circ = (p, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, 6.283); c.fill(); };
    if (!P.noHands) { circ(dbg.handL, o.armW * s * 0.6, o.skinD); circ(dbg.handR, o.armW * s * 0.6, o.skin); }
    for (const [f, col] of [[dbg.footL, mix(o.shoe, 0.08)], [dbg.footR, o.shoe]]) { c.fillStyle = col; c.beginPath(); c.ellipse(f[0] + 8 * s, f[1] - 3 * s, 15 * s, 6.5 * s, 0, 0, 6.283); c.fill(); }
    c.restore();
  };
  if (o.rim) {                       // shadow person: paint to a scratch canvas, then composite with a pale silhouette edge
    const c2 = off.getContext('2d'); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, W, H);
    paint(c2, 1);
    ctx.save(); ctx.globalAlpha = P.alpha == null ? 1 : P.alpha; ctx.shadowColor = 'rgba(150,185,255,0.9)';
    if (DEEP) { ctx.shadowBlur = 16; ctx.drawImage(off, 0, 0); ctx.shadowBlur = 4; ctx.drawImage(off, 0, 0); }
    else { for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { ctx.shadowOffsetX = dx; ctx.shadowOffsetY = dy; ctx.drawImage(off, 0, 0); } ctx.shadowOffsetX = ctx.shadowOffsetY = 0; ctx.drawImage(off, 0, 0); }
    ctx.restore();
  } else paint(ctx, P.alpha == null ? 1 : P.alpha);
  const loc = { head: dbg.head, neck: dbg.neck, hip: dbg.hip, handL: dbg.handL, handR: dbg.handR, footL: dbg.footL, footR: dbg.footR, kneeL: dbg.kneeL, kneeR: dbg.kneeR };
  const world = {};
  for (const k in loc) world[k] = [P.x + loc[k][0], P.y + loc[k][1]];
  world.loc = loc;
  return world;
}

// ── characters over time ──────────────────────────────────────────────────
const GRIP = { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60 };
function driverFace(t) {
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0.8 * ramp(t, 14.6, 16.5) * (1 - ramp(t, 34.0, 35.0)) + 0.85 * ramp(t, 47.9, 48.5);
  const mirror = Math.max(bump(t, 4.3, 5.1, 0.2), bump(t, 12.0, 12.8, 0.2), bump(t, 20.7, 21.6, 0.2), bump(t, 36.2, 37.0, 0.2));
  pitch = 0.2 * mirror; gy = -0.9 * mirror;
  psi -= 0.85 * bump(t, 6.9, 8.7, 0.35);
  if (t > 15.5 && t < 34) { gx = 0.9 + 0.5 * Math.sin(t * 7.1); gy = 0.4 * Math.sin(t * 5.3); }
  if (t > 41.6 && t < 44.9) psi = 2 * (1 - ramp(t, 44.5, 44.9)) * ramp(t, 41.9, 42.3) + 0 * ramp(t, 41.6, 41.9);
  if (t > 41.6 && t < 42.3) psi = 2 * ramp(t, 41.6, 42.2);
  if (t >= 45.9 && t < 46.5) pitch = -0.32 * bump(t, 45.9, 46.5, 0.15);
  if (t >= 44.9 && t < 47.0) psi = 0;
  return { psi, pitch, gx, gy, blink: blinkAmt(t), fear, smile: 0 };
}
function driverPersonState(t) {
  const x = kfValSmooth(drv.xk, t, 385), y = kfValSmooth(drv.yk, t, FLOOR), px = kfValSmooth(drv.xk, t - 0.05, x), vx = (x - px) / 0.05;
  return { x, y, vx, speed: Math.abs(vx), gaitPh: gaitPhAt(drv._gp, t) };
}
function twinFace(t) {
  const u = ramp(t, B.headTurn, B.headTurn + 0.9);
  return { psi: 2 * u, pitch: 0, gx: 0.9, gy: 0, blink: 0, fear: 0, smile: ramp(t, 50.3, 52.0) };
}
// shadow passenger: front seat 15.0–24.0, back seat 24.0–33.0
function paxVis(t) {
  const f = stut(t, 3.3, 26);
  if (t < 14.92) return null;
  if (t < 15.2) return f ? 'front' : null;
  if (t < 23.9) return 'front';
  if (t < 24.1) return f ? 'front' : null;
  if (t < 24.25) return f ? 'rear' : null;
  if (t < 32.9) return 'rear';
  if (t < 33.1) return f ? 'rear' : null;
  return null;
}
function twinVis(t) {
  if (t < B.twin) return 0;
  if (t < B.twin + 0.3) return stut(t, 9.1, 28);
  return 1;
}
const frontDoorAng = t => (65 * ramp(t, B.door, B.door + 0.8) * (1 - ramp(t, B.close, B.close + 0.28))) * Math.PI / 180;
const rearDoorAng = t => (72 * ramp(t, B.rearOpen, B.rearOpen + 0.65) * (1 - ramp(t, B.rearShut, B.rearShut + 0.4))) * Math.PI / 180;

// ── camera ────────────────────────────────────────────────────────────────
function getCam(t) {
  const sh = SC.shots;
  return {
    x: kfValSmooth(sh.map(r => [r[0], r[1]]), t, 372),
    y: kfValSmooth(sh.map(r => [r[0], r[2]]), t, 788),
    z: kfValSmooth(sh.map(r => [r[0], r[3]]), t, 2.4),
  };
}
function layer(cam, p) {
  const pe = DEEP ? p : 1, zl = 1 + (cam.z - 1) * pe, cx = cam.x * pe + 560 * (1 - pe), cy = cam.y * pe + 660 * (1 - pe);
  return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cy) * zl + H / 2 };
}
function repeat(period, scroll, x0, x1, fn) { const o = -(((scroll % period) + period) % period), base = Math.floor(scroll / period); for (let i = 0, wx = x0; wx < x1; i++, wx += period) fn(wx + o, i + base); }

// ── draw primitives (world px via a layer) ───────────────────────────────
function poly(ctx, L, pts, fill, stroke, lw) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) { const x = L.sx(pts[i][0]), y = L.sy(pts[i][1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = (lw || 2) * L.zl; ctx.stroke(); }
}
function rr(ctx, L, x, y, w, h, r, fill) {
  const X = L.sx(x), Y = L.sy(y), Wd = w * L.zl, Ht = h * L.zl, R = Math.min(r * L.zl, Wd / 2, Ht / 2);
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(X + R, Y);
  ctx.arcTo(X + Wd, Y, X + Wd, Y + Ht, R); ctx.arcTo(X + Wd, Y + Ht, X, Y + Ht, R);
  ctx.arcTo(X, Y + Ht, X, Y, R); ctx.arcTo(X, Y, X + Wd, Y, R);
  ctx.closePath(); ctx.fill();
}
function line(ctx, L, x0, y0, x1, y1, w, col, cap) {
  ctx.strokeStyle = col; ctx.lineWidth = w * L.zl; ctx.lineCap = cap || 'round';
  ctx.beginPath(); ctx.moveTo(L.sx(x0), L.sy(y0)); ctx.lineTo(L.sx(x1), L.sy(y1)); ctx.stroke();
}
function glow(ctx, x, y, r, colT, a) {
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, colT.replace('A', a.toFixed(3))); g.addColorStop(1, colT.replace('A', '0'));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

// ── exterior ──────────────────────────────────────────────────────────────
function drawExterior(ctx, cam, t) {
  const L = layer(cam, 1);
  ctx.fillStyle = '#04060b'; ctx.fillRect(0, 0, W, H);           // night sky
  // far skyline
  const LS = layer(cam, 0.3);
  repeat(340, dist(t) * 0.3, -900, 3200, (wx, i) => {
    const bh = 140 + hash(i * 13.7) * 260, bw = 120 + hash(i * 7.3) * 120;
    poly(ctx, LS, [[wx, ROAD], [wx + bw, ROAD], [wx + bw, ROAD - bh], [wx, ROAD - bh]], '#070a12');
    for (let r2 = 0; r2 < 4; r2++) {
      const ly = ROAD - 40 - r2 * 46;
      if (ly < ROAD - bh + 20) continue;
      ctx.fillStyle = `rgba(255,190,110,${0.05 + 0.05 * hash(i * 3.1 + r2)})`;
      ctx.fillRect(LS.sx(wx + 16 + (r2 % 2) * 44), LS.sy(ly), 12 * LS.zl, 14 * LS.zl);
    }
  });
  // trees on the shoulder (mid parallax)
  const LT = layer(cam, 0.55);
  repeat(620, dist(t) * 0.55, -800, 2400, (wx, i) => {
    const th2 = 120 + hash(i * 5.9) * 90;
    line(ctx, LT, wx, ROAD, wx, ROAD - th2, 9, '#05070c');
    ctx.fillStyle = '#05070c';
    ctx.beginPath(); ctx.ellipse(LT.sx(wx), LT.sy(ROAD - th2 - 18), (46 + hash(i * 2.3) * 26) * LT.zl, (40 + hash(i * 4.1) * 22) * LT.zl, 0, 0, 6.283); ctx.fill();
  });
  // road surface + edge
  poly(ctx, L, [[-2600, ROAD], [4400, ROAD], [4400, 1700], [-2600, 1700]], '#0a0c12');
  line(ctx, L, -2600, ROAD + 4, 4400, ROAD + 4, 3, '#1a2030', 'butt');
  // lane dashes scroll with the car
  repeat(220, dist(t), -800, 2400, (wx) => {
    poly(ctx, L, [[wx, 962], [wx + 110, 962], [wx + 110, 970], [wx, 970]], '#28303f');
    poly(ctx, L, [[wx, 1064], [wx + 110, 1064], [wx + 110, 1076], [wx, 1076]], '#20263a');
  });
  // streetlight poles behind the car (light pool comes from lampsOnCar)
  for (let k = -1; k < 15; k++) {
    const lx = lampX(k, t); if (lx < -700 || lx > 2600) continue;
    line(ctx, L, lx, ROAD, lx, 648, 7, '#0b0e16');
    line(ctx, L, lx, 648, lx + 46, 648, 6, '#0b0e16');
    rr(ctx, L, lx + 34, 642, 26, 10, 5, '#0d1019');
    const a = Math.exp(-Math.pow((lx - CARC) / 300, 2));
    if (a > 0.03) glow(ctx, L.sx(lx + 46), L.sy(650), 90 * L.zl, 'rgba(255,200,130,A)', 0.45 * a);
  }
}

function drawWheels(ctx, L, t) {
  for (const wx of [120, 560]) {
    const y = 830, r = 50;
    ctx.fillStyle = '#05060a'; ctx.beginPath(); ctx.arc(L.sx(wx), L.sy(y), r * L.zl, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#1c2233'; ctx.lineWidth = 3 * L.zl;
    ctx.beginPath(); ctx.arc(L.sx(wx), L.sy(y), r * 0.62 * L.zl, 0, 6.283); ctx.stroke();
    const a0 = dist(t) / r;
    for (let sp = 0; sp < 3; sp++) {
      const a = a0 + sp * Math.PI / 3;
      line(ctx, L, wx, y, wx + Math.sin(a) * r * 0.62, y - Math.cos(a) * r * 0.62, 3, '#232a3d');
    }
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(L.sx(wx), L.sy(y), 6 * L.zl, 0, 6.283); ctx.fill();
  }
}

// cut = 1 → full cutaway (near doors absent), 0 → closed shell
function drawShell(ctx, L, t, cut) {
  // lower body
  rr(ctx, L, 2, 706, 752, 174, 26, BODY);
  // hood + trunk deck
  poly(ctx, L, [[578, 712], [740, 724], [754, 748], [578, 740]], '#3d4860');
  poly(ctx, L, [[2, 716], [150, 708], [150, 742], [2, 752]], '#3d4860');
  // roof
  rr(ctx, L, 150, RY, 452, 16, 8, '#3a455c');
  // pillars: A (front), B, C (rear)
  poly(ctx, L, [[612, 726], [632, 730], [588, RY + 8], [568, RY + 8]], '#39445a');
  poly(ctx, L, [[352, 728], [368, 728], [368, RY + 8], [352, RY + 8]], '#39445a');
  poly(ctx, L, [[214, 728], [190, 728], [172, RY + 10], [198, RY + 10]], '#39445a');
  // far-side glass band
  poly(ctx, L, [[218, RY + 12], [556, RY + 12], [556, 728], [218, 728]], '#0d1220');
  // windshield
  poly(ctx, L, [[586, RY + 10], [610, 726], [640, 730], [640, RY + 14]], '#0c1120');
  // bumpers + rocker shadow
  rr(ctx, L, 738, 782, 22, 62, 8, '#333d52');
  rr(ctx, L, -6, 782, 20, 62, 8, '#333d52');
  poly(ctx, L, [[150, 872], [620, 872], [620, 882], [150, 882]], '#11141d');
  // headlight + taillight
  rr(ctx, L, 742, 742, 16, 12, 4, vel(t) > 0.5 ? '#ffe9b0' : '#5a5548');
  if (vel(t) > 0.5 && t < B.engOff) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(L.sx(756), 0, L.sx(1400), 0);
    g.addColorStop(0, 'rgba(255,230,170,0.13)'); g.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(L.sx(752), L.sy(742)); ctx.lineTo(L.sx(1400), L.sy(806)); ctx.lineTo(L.sx(1400), L.sy(884)); ctx.lineTo(L.sx(752), L.sy(808)); ctx.closePath(); ctx.fill();
    ctx.restore();
    glow(ctx, L.sx(750), L.sy(748), 70 * L.zl, 'rgba(255,230,170,A)', 0.3);
  }
  const tail = brakeOn(t) || hazardOn(t);
  rr(ctx, L, 2, 742, 12, 12, 3, tail ? '#ff5a45' : '#6a3030');
  if (tail) glow(ctx, L.sx(8), L.sy(748), 60 * L.zl, 'rgba(255,70,50,A)', 0.32);
}

function drawDoor(ctx, L, t, hinge, x0, x1, ang, alpha, glass, handleX) {
  if (alpha < 0.02) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const k = Math.cos(ang), ex = hinge + (x0 - hinge) * k;   // free edge, foreshortened about the hinge
  const top = 728, bot = 876;
  poly(ctx, L, [[hinge, RY + 10], [ex, RY + 10], [ex, top], [hinge, top]], glass);
  poly(ctx, L, [[hinge, top], [ex, top], [ex, bot], [hinge, bot]], '#414c64', '#232a3b', 2);
  line(ctx, L, hinge, top, ex, top, 4, '#2a3245', 'butt');
  rr(ctx, L, hinge + (handleX - hinge) * k - 14, 742, 28, 8, 4, '#20263a');
  ctx.restore();
}

function seatBelt(ctx, L, P, anchor) {
  const nk = [P.neck[0] + 8, P.neck[1] + 16], hp = [P.hip[0] + 14, P.hip[1] + 4];
  ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 5 * L.zl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L.sx(anchor[0]), L.sy(anchor[1])); ctx.lineTo(L.sx(nk[0]), L.sy(nk[1])); ctx.lineTo(L.sx(hp[0]), L.sy(hp[1])); ctx.stroke();
}
function drawInterior(ctx, L, t, cam) {
  const F = { zl: L.zl, sx: L.sx, sy: wy => L.sy(wy - 22) };            // far side of the cabin sits a little higher (we look slightly down)
  // far wall: far door trim under the far windows + far pillars
  poly(ctx, F, [[205, 728], [578, 728], [578, 846], [205, 846]], '#171b26', '#222838', 2);
  poly(ctx, F, [[352, RY + 8], [370, RY + 8], [370, 728], [352, 728]], '#1a1e2a');                       // far B-pillar
  line(ctx, F, 165, 728, 258, RY, 11, '#1a1e2a', 'butt'); line(ctx, F, 500, RY, 600, 728, 11, '#1a1e2a', 'butt'); line(ctx, F, 258, RY, 500, RY, 10, '#1a1e2a', 'butt');
  // cabin floor
  poly(ctx, L, [[196, 856], [578, 856], [578, 870], [196, 870]], '#0d0f16');
  // rear seat + rear occupant
  rr(ctx, L, 232, 806, 100, 24, 10, SEAT); line(ctx, L, 242, 804, 224, 704, 26, SEAT);
  rr(ctx, L, 208, 664, 24, 46, 9, SEATL);
  const pv = paxVis(t);
  if (pv === 'rear') {
    const br = Math.sin(t * 1.7) * 0.012;
    const pose = Object.assign({}, poseAt([[0, 'sit', { Rs: 10, Re: 14, Ls: 10, Le: 14, hipDrop: 60, lean: 0.3 + br, headTurn: 0.12 }]], 0));
    drawPerson(ctx, L, { x: 265, y: FLOOR, pose, face: { psi: 0, pitch: -0.05, glow: 1 }, o: DRK, t, noStep: true, seed: 12 });
  }
  // front passenger (far side)
  rr(ctx, F, 410, 806, 112, 24, 10, SEAT); line(ctx, F, 422, 804, 404, 704, 26, SEAT); rr(ctx, F, 388, 664, 24, 46, 9, SEATL);
  if (pv === 'front') {
    const pose = Object.assign({}, poseAt([[0, 'sit', { Rs: 18, Re: 40, Ls: 14, Le: 44, hipDrop: 60, lean: 0.03, headTurn: 0.12 }]], 0));
    drawPerson(ctx, F, { x: 445, y: FLOOR, pose, face: { psi: 0, pitch: 0, glow: 1 }, o: DRK, t, noStep: true, seed: 13 });
  }
  // dash (far half) + rear-view mirror stem
  poly(ctx, F, [[520, 728], [600, 728], [616, 744], [604, 774], [520, 774]], '#10131b');
  // driver seat
  rr(ctx, L, 350, 806, 112, 26, 10, SEAT); line(ctx, L, 362, 804, 344, 704, 28, SEAT); rr(ctx, L, 328, 664, 26, 48, 10, SEATL);
  const ds = driverPersonState(t), inCar = t < B.rise + 0.05;
  let dbgD = null, out = { dbg: null, bx: ds.x, by: ds.y };
  // steering wheel (column + rim) drawn under then over the driver's arms
  const wheel = () => {
    line(ctx, L, 528, 778, 494, 756, 11, '#0c0e14');
    ctx.save(); ctx.translate(L.sx(492), L.sy(757)); ctx.rotate(-0.35); ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 7 * L.zl; ctx.beginPath(); ctx.ellipse(0, 0, 6 * L.zl, 29 * L.zl, 0, 0, 6.283); ctx.stroke(); ctx.restore();
  };
  if (inCar) {
    const pose = poseAt(drv.kfs, t);
    const trem = 0.1 + 0.5 * ramp(t, 15, 20) * (1 - ramp(t, 34, 35)), swe = 0.8 * ramp(t, 15, 22) * (1 - ramp(t, 35, 38));
    dbgD = drawPerson(ctx, L, { x: ds.x, y: FLOOR, pose, face: driverFace(t), o: LIT, t, noStep: true, tremble: trem * (t > 14 ? 1 : 0.15), sweat: swe, seed: 5, noHands: true });
    seatBelt(ctx, L, dbgD, [352, 714]);
    wheel();
    const s = 280 / 300;
    for (const [hp, c] of [[dbgD.handL, LIT.skinD], [dbgD.handR, LIT.skin]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(L.sx(hp[0]), L.sy(hp[1]), LIT.armW * s * 0.6 * L.zl, 0, 6.283); ctx.fill(); }
    out = { dbg: dbgD, bx: ds.x, by: FLOOR };
  } else {
    wheel();
  }
  // twin in the driver's seat (twin +)
  const tv = twinVis(t);
  if (tv) {
    const tw = drawPerson(ctx, L, { x: 385, y: FLOOR, pose: TWIN_POSE, face: twinFace(t), o: LIT, t, noStep: true, tremble: 0, seed: 21, noHands: true });
    seatBelt(ctx, L, tw, [352, 714]);
    wheel();
    const s = 280 / 300; for (const [hp, c] of [[tw.handL, LIT.skinD], [tw.handR, LIT.skin]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(L.sx(hp[0]), L.sy(hp[1]), LIT.armW * s * 0.6 * L.zl, 0, 6.283); ctx.fill(); }
  }
  // dash near edge, interior mirror, radio glow
  poly(ctx, L, [[540, 744], [604, 744], [612, 752], [606, 776], [540, 776]], '#141821');
  line(ctx, L, 487, RY + 6, 487, 648, 3, '#0c0e14'); rr(ctx, L, 470, 646, 34, 14, 6, '#0c0e14');
  if (t >= 10.0 && t < 33.0) { const f = 0.7 + 0.3 * Math.sin(t * 31) * Math.sin(t * 13); glow(ctx, L.sx(560), L.sy(758), 40 * L.zl / 2, 'rgba(255,170,60,A)', 0.55 * f); }
  // wiper over the windshield (side view of an arc)
  if (t < B.engOff - 0.5) {
    const u = wiperU(t), a = u < 0.55 ? Math.sin(Math.PI * u / 0.55) : 0, len = 78 * a;
    if (a > 0.01) line(ctx, L, 606, 729, 606 - len * 0.86, 729 - len * 0.5, 3.2, '#06070a');
  }
  return out;
}
function drawCar(ctx, cam, t, cut) {
  const L = layer(cam, 1);
  if (cut >= 0.5) drawWheels(ctx, L, t);
  drawShell(ctx, L, t, cut);
  const interior = drawInterior(ctx, L, t, cam);
  // doors fade in on the pull-back and swing about their hinge
  if (cut < 1) {
    const al = 1 - cut, fa = frontDoorAng(t), ra = rearDoorAng(t);
    drawDoor(ctx, L, t, 352, RD.x0, RD.x1, ra, al, RD.glass, RD.handle);
    drawDoor(ctx, L, t, 578, FD.x0, FD.x1, fa, al, FD.glass, FD.handle);
  }
  if (cut < 0.5) drawWheels(ctx, L, t);
  return interior;
}

// ── lighting passes ──────────────────────────────────────────────────────
function lampsOnCar(ctx, cam, t) {
  const L = layer(cam, 1);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 14; k++) {
    const lx = lampX(k, t); if (lx < -500 || lx > 1300) continue;
    const a = Math.exp(-Math.pow((lx - CARC) / 300, 2));
    if (a < 0.02) continue;
    if (DEEP) { const x = L.sx(lx + 40), y = L.sy(640), r = 420 * L.zl; const g = ctx.createRadialGradient(x, y, 20, x, y, r); g.addColorStop(0, `rgba(255,196,120,${0.42 * a})`); g.addColorStop(1, 'rgba(255,196,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
    else { ctx.fillStyle = `rgba(255,196,120,${0.16 * a})`; ctx.fillRect(0, 0, W, H); }
  }
  ctx.restore();
}
function domeLight(ctx, cam, t) {
  if (t < B.door || t > 54.6) return;
  const L = layer(cam, 1), a = ramp(t, B.door, B.door + 0.3) * (0.8 + 0.2 * Math.sin(t * 3));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const x = L.sx(420), y = L.sy(660), r = 300 * L.zl; const g = ctx.createRadialGradient(x, y, 10, x, y, r);
  g.addColorStop(0, `rgba(255,214,150,${(DEEP ? 0.42 : 0.22) * a})`); g.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  if (DEEP && frontDoorAng(t) > 0.05) { // warm spill onto the wet ground through the open door
    const gx = L.sx(440), gy = L.sy(880), gg = ctx.createRadialGradient(gx, gy, 10, gx, gy, 260 * L.zl); gg.addColorStop(0, `rgba(255,200,130,${0.3 * a})`); gg.addColorStop(1, 'rgba(255,200,130,0)'); ctx.fillStyle = gg; ctx.fillRect(gx - 300 * L.zl, gy - 80, 600 * L.zl, 300 * L.zl);
  }
  ctx.restore();
}
function moonRim(ctx) { // faint cool fill so the dark exterior scenes stay readable
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(40,56,96,0.12)'; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function rain(ctx, t, amt) {
  ctx.strokeStyle = `rgba(190,210,240,${0.12 + 0.06 * amt})`; ctx.lineWidth = 2;
  const r = mulberry32(31), n = Math.floor(40 + 30 * amt);
  for (let i = 0; i < n; i++) {
    const x0 = r() * (W + 400), y0 = r() * H, sp = 1500 + r() * 900, sl = vel(t) > 100 ? 0.35 : 0.12;
    const x = ((x0 - t * sp * sl) % (W + 400) + (W + 400)) % (W + 400) - 100, y = ((y0 + t * sp) % (H + 200)) - 100;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14 * (sl / 0.35 + 0.3), y - 70); ctx.stroke();
  }
}
function dust(ctx, cam, t) {
  if (!DEEP) return;
  const rnd = mulberry32(77);
  for (let i = 0; i < 20; i++) {
    const p = 1.5 + rnd() * 0.8, Fd = layer(cam, p), wx0 = rnd() * 1800, wy0 = rnd() * 900, ph = rnd() * 6.28;
    const sx = (((wx0 + Math.sin(t * 0.5 + ph) * 30 - cam.x * Fd.zl) % 1500) + 1500) % 1500 - 200;
    const sy = (((wy0 * 2 + t * 22 - cam.y * Fd.zl * 0.6) % 2300) + 2300) % 2300 - 150;
    ctx.fillStyle = `rgba(230,238,255,${0.07 + 0.1 * (0.6 + 0.4 * Math.sin(t * 2 + ph))})`; ctx.beginPath(); ctx.arc(sx, sy, 3 + rnd() * 6, 0, 6.283); ctx.fill();
  }
}

// ── outside-him (after the exit) ──────────────────────────────────────────
function drawOutside(ctx, cam, t) {
  if (t < B.rise + 0.05) return null;
  const L = layer(cam, 1), ds = driverPersonState(t), pose = poseAt(drv.kfs, t);
  const tr = 0.1 + 0.5 * ramp(t, 47.9, 49) + 0.2 * ramp(t, 52, 53);
  const f = driverFace(t);
  const dbg = drawPerson(ctx, L, { x: ds.x, y: ds.y, pose, face: f, o: LIT, t, speed: ds.speed, vx: ds.vx, gaitPh: ds.gaitPh, noStep: false, tremble: t > 47.8 ? tr : 0.05, sweat: t > 47.8 ? 0.9 : 0.3, seed: 5 });
  return dbg;
}

// ── mirror close-up (screen space) ───────────────────────────────────────
function rrectPath(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawMirror(ctx, t, cfg) {
  const u = t - cfg.t0, mx = 70, my = 690, mw = 940, mh = 540;
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
  const bk = mulberry32(5);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 11; i++) { const bx = bk() * W, by = 120 + bk() * 420 + (i % 3) * 700, br = 30 + bk() * 70; const g = ctx.createRadialGradient(bx, by, 2, bx, by, br); g.addColorStop(0, `rgba(255,${150 + (i % 3) * 30},80,${DEEP ? 0.28 : 0.16})`); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(bx - br, by - br, br * 2, br * 2); }
  ctx.restore();
  const sh = u < 0 ? 0 : cfg.shake ? cfg.shake(u) : 1.2 * Math.sin(t * 9);
  ctx.save(); ctx.translate(sh, sh * 0.6);
  line(ctx, { zl: 1, sx: x => x, sy: y => y }, W / 2, 360, W / 2, my, 26, '#0b0d13');
  ctx.fillStyle = '#0c0e14'; rrectPath(ctx, mx - 28, my - 28, mw + 56, mh + 56, 70); ctx.fill();
  ctx.save(); rrectPath(ctx, mx, my, mw, mh, 46); ctx.clip();
  const lamp = lampLight(t);
  let g = ctx.createLinearGradient(0, my, 0, my + mh); g.addColorStop(0, '#2b3656'); g.addColorStop(0.5, '#171d30'); g.addColorStop(1, '#0a0c13'); ctx.fillStyle = g; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = `rgba(130,160,220,${0.13 + 0.3 * lamp})`; ctx.beginPath(); ctx.moveTo(mx + 110, my + 30); ctx.lineTo(mx + 830, my + 30); ctx.lineTo(mx + 790, my + 240); ctx.lineTo(mx + 150, my + 240); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 3; i++) { const sx = mx + (((i * 330 - dist(t) * 0.35) % (mw + 200)) + (mw + 200)) % (mw + 200) - 100; ctx.fillStyle = 'rgba(255,190,110,0.2)'; ctx.fillRect(sx, my + 56, 24, 160); }
  ctx.fillStyle = '#181320'; ctx.fillRect(mx, my + 360, mw, 200);
  for (const hx of [mx + 150, mx + 650]) { ctx.fillStyle = '#211a29'; rrectPath(ctx, hx, my + 280, 140, 120, 38); ctx.fill(); }
  // second figure (frontal silhouette with cap, pale eyes that never blink)
  const fg = cfg.fig(u);
  if (fg && fg.a > 0.01) {
    const R = 74 * fg.s, fx = fg.x, fy = fg.y;
    ctx.save(); ctx.globalAlpha = fg.a;
    ctx.fillStyle = '#06070b'; ctx.beginPath(); ctx.ellipse(fx, fy + R * 2.15, R * 2.3, R * 1.45, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(fx, fy, R, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#0a0c12'; ctx.beginPath(); ctx.arc(fx, fy - R * 0.12, R * 1.08, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx, fy - R * 0.43, R * 0.9, R * 0.1, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(150,180,235,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, fy, R, 0.05, 6.2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(fx, fy + R * 2.15, R * 2.3, R * 1.45, 0, Math.PI, 0); ctx.stroke();
    ctx.save(); ctx.shadowColor = 'rgba(190,215,255,0.95)'; ctx.shadowBlur = DEEP ? 26 : 0; ctx.fillStyle = '#e8f1ff';
    for (const dx of [-0.38, 0.38]) { ctx.beginPath(); ctx.ellipse(fx + dx * R, fy - R * 0.02, R * 0.17, R * 0.12, 0, 0, 6.283); ctx.fill(); }
    ctx.restore(); ctx.restore();
  }
  // the driver's own eyes in the corner of the mirror
  const ex = mx + 215, ey = my + 128, ey2 = cfg.eyes(u);
  const wide = 1 + 0.4 * ey2.wide, bl = 1 - 0.9 * blinkAmt(t);
  for (const dx of [-62, 62]) {
    ctx.fillStyle = '#f6f2e6'; ctx.beginPath(); ctx.ellipse(ex + dx, ey, 46, 27 * wide * bl, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#16181f'; ctx.beginPath(); ctx.arc(ex + dx + ey2.gx * 17, ey + ey2.gy * 7, 12 - 4 * ey2.wide, 0, 6.283); ctx.fill();
  }
  ctx.strokeStyle = '#d9d4c6'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ex - 114, ey - 50 * wide); ctx.lineTo(ex - 20, ey - 57 * wide); ctx.moveTo(ex + 20, ey - 57 * wide); ctx.lineTo(ex + 114, ey - 50 * wide); ctx.stroke();
  const sg = ctx.createLinearGradient(mx, my, mx + mw, my + mh); sg.addColorStop(0, 'rgba(255,255,255,0.10)'); sg.addColorStop(0.35, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(mx, my, mw, mh);
  ctx.restore(); ctx.restore();
}

// ── HUD, captions ────────────────────────────────────────────────────────
function hud(ctx, t, mirror) {
  const secs = 2 * 3600 + 14 * 60 + 7 + Math.floor(t), pad = n => String(n).padStart(2, '0');
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 34px Arial'; ctx.globalAlpha = 0.85;
  if (Math.floor(t * 1.6) % 2 === 0) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(70, 92, 11, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = '#eaeef7'; ctx.fillText(`${pad(Math.floor(secs / 3600))}:${pad(Math.floor(secs / 60) % 60)}:${pad(secs % 60)}`, 96, 93);
  ctx.restore();
  if (mirror || t >= B.engOff) return;
  // instrument cluster inset
  const x = 640, y = 62, w = 380, h = 150, live = t < B.engOff;
  ctx.save(); ctx.fillStyle = 'rgba(6,8,12,0.88)'; rrectPath(ctx, x, y, w, h, 26); ctx.fill(); ctx.strokeStyle = 'rgba(150,165,200,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  if (live) {
    const kmh = Math.round(vel(t) / 160 * 3.6);
    ctx.textAlign = 'center'; ctx.fillStyle = '#e8f1ff'; ctx.font = 'bold 74px Arial'; ctx.fillText(String(kmh), x + 110, y + 70); ctx.font = 'bold 22px Arial'; ctx.fillStyle = '#8fa0c0'; ctx.fillText('km/h', x + 110, y + 118);
    const pv = paxVis(t) || (t > 14.9 && t < 33.0), on = pv && ((t - 15.3) % 1.05) < 0.55;
    ctx.strokeStyle = on ? '#ff3b30' : 'rgba(120,60,60,0.5)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + 292, y + 50, 10, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 292, y + 62); ctx.lineTo(x + 292, y + 98); ctx.moveTo(x + 266, y + 66); ctx.lineTo(x + 316, y + 96); ctx.stroke();
    if (on && DEEP) glow(ctx, x + 292, y + 78, 70, 'rgba(255,50,40,A)', 0.4);
  }
  ctx.restore();
}
function wrap(ctx, txt, maxW) { const ws = txt.split(' '), out = []; let cur = ''; for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; } out.push(cur); return out; }
function captions(ctx, t) {
  for (const c of LINES) {
    if (t < c.t || t >= c.t + c.max) continue;
    const a = clamp(Math.min((t - c.t) / 0.12, (c.t + c.max - t) / 0.18), 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 66px Arial';
    const ls = wrap(ctx, c.txt, 900), y0 = 1700 - (ls.length - 1) * 42;
    ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(ln, W / 2, y0 + i * 84); ctx.fillStyle = c.hot ? '#ff6a5e' : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 84); });
    ctx.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────
function ensureInit() {
  if (drv) return;
  const hero = SC.chars.hero;
  drv = { xk: hero.xk, yk: hero.yk, h: hero.h || 280, kfs: hero.kfs };
  drv._gp = gaitPhase(drv, (SC.duration || 55) + 1, FPS);
  TWIN_POSE = Object.assign({}, poseAt([[0, 'sit', { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: 0.03, headTurn: 0.1 }]], 0));
  MIR1 = { t0: 0, shake: u => (u > 2.95 && u < 3.2) ? 7 * Math.sin(u * 140) : 1.2 * Math.sin(u * 9),
    fig: u => ({ x: 770, y: 1020, s: 1, a: (u < 0.25 ? 0 : 1) * (u > 2.9 && u < 3.1 ? (Math.sin(u * 90) > 0 ? 1 : 0.2) : 1) }),
    eyes: u => ({ gx: u < 1.0 ? 0 : 1, gy: u < 1.0 ? 0 : 0.2, wide: ramp(u, 1.2, 2.6) }) };
  MIR2 = { t0: B.mir2, shake: u => (u > 2.3 && u < 2.55) ? 8 * Math.sin(u * 140) : 1.2 * Math.sin(u * 9),
    fig: u => { const t = u + B.mir2; const pre = t < B.flash - 0.08, fl = Math.abs(t - B.flash) < 0.18 ? (Math.sin(u * 95) > 0 ? 1 : 0.1) : 1;
      return pre ? { x: 770, y: 1020, s: 1, a: 1 } : { x: 540, y: 1075, s: 1.45, a: fl }; },
    eyes: u => { const t = u + B.mir2; return { gx: t < B.flash ? 1 : 0.2, gy: 0.1, wide: ramp(t, B.flash, B.flash + 0.6) }; } };
}
function darkEnd(ctx, t) {
  ctx.fillStyle = '#010102'; ctx.fillRect(0, 0, W, H);
}
function renderFrame(ctx, t, S) {
  SC = S || SC; B = SC.beats; D = B.stop - B.brake;
  LINES = (SC.captions || []).map(c => ({ t: c[0], txt: c[1], max: c[2], hot: c[3] }));
  ensureInit();
  SC._chars = {}; SC._dbg = { t, cam: null, hands: {} };
  const mir1 = t < B.mir1, mir2 = t >= B.mir2 && t < B.cab2;
  if (t >= B.end) { darkEnd(ctx, t); return; }
  if (mir1 || mir2) {
    drawMirror(ctx, t, mir1 ? MIR1 : MIR2);
    for (const ft of [B.mir1, B.mir2, B.cab2]) if (t >= ft && t < ft + 0.09) { ctx.fillStyle = `rgba(230,240,255,${0.5 * (1 - (t - ft) / 0.09)})`; ctx.fillRect(0, 0, W, H); }
  } else {
    const cam = getCam(t);
    cam.x += 3.5 * Math.sin(t * 0.9) * (vel(t) > 0 ? 1 : 0.2);
    cam.y += 3 * Math.sin(t * 1.3 + 1) * (vel(t) > 0 ? 1 : 0.2);
    const cut = 1 - ramp(t, 35.2, 36.6);
    if (t > B.twin - 0.1 && t < B.twin + 0.4 && stut(t, 4.2, 30)) cam.x += 3;
    drawExterior(ctx, cam, t);
    const interior = drawCar(ctx, cam, t, cut);
    const od = drawOutside(ctx, cam, t);
    lampsOnCar(ctx, cam, t); domeLight(ctx, cam, t); moonRim(ctx);
    dust(ctx, cam, t);
    rain(ctx, t, t > B.door ? 1 : 0.5);
    // dropout flashes at the reveal beats
    for (const ft of [B.pass, B.gone, B.cab2, B.twin]) if (t >= ft - 0.04 && t < ft + 0.1 && stut(t, ft, 30)) { ctx.fillStyle = 'rgba(210,225,255,0.10)'; ctx.fillRect(0, 0, W, H); }
    if (t >= B.lock && t < B.lock + 0.5 && Math.floor((t - B.lock) / 0.12) % 2 === 0) { ctx.fillStyle = 'rgba(255,170,40,0.10)'; ctx.fillRect(0, 0, W, H); }
    // final: slow fade to black with the last frame held
    const fo = ramp(t, 53.8, B.end - 0.05); if (fo > 0) { ctx.fillStyle = `rgba(1,1,2,${fo})`; ctx.fillRect(0, 0, W, H); }
    const hero = od ? { dbg: od, bx: driverPersonState(t).x, by: driverPersonState(t).y }
      : (interior.dbg ? { dbg: interior.dbg, bx: interior.bx, by: interior.by } : null);
    if (hero) {
      SC._chars.hero = { x: hero.bx, y: hero.by, pose: poseAt(drv.kfs, t) };
      SC._dbg.hands.hero = hero.dbg.loc;
    }
    SC._dbg.cam = { cx: cam.x, cy: cam.y, z: cam.z };
  }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,3,7,${DEEP ? 0.46 : 0.3})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  hud(ctx, t, mir1 || mir2);
  captions(ctx, t);
}

if (typeof module !== 'undefined') module.exports = { renderFrame, W, H };
