'use strict';
// SECOND PASSENGER — 55 s vertical horror short, two looks from one script.
//   node second.js still deep|flat 3,15.5,24       node second.js video deep|flat      node second.js audio | assets
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let canvasLib; try { canvasLib = require('@napi-rs/canvas'); } catch (e) { canvasLib = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }
const { createCanvas, GlobalFonts } = canvasLib;
const rig = require('./rig.js');
const { clamp, mulberry32, kfVal, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt } = rig;
for (const fp of ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']) { try { if (fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CapFont'); break; } } catch (e) {} }
const W = 1080, H = 1920, FPS = 30, DUR = 55, SR = 44100;
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const MODE = process.argv[3] === 'flat' ? 'flat' : 'deep', DEEP = MODE === 'deep';
const sm = x => x * x * (3 - 2 * x), ramp = (t, a, b) => sm(clamp((t - a) / (b - a), 0, 1));
const lerp = (a, b, k) => a + (b - a) * k, bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const stut = (t, seed, rate = 24) => hash(Math.floor(t * rate) + seed) > 0.45 ? 1 : 0;

// ── world: 1.6 px per cm (175 cm person = 280 px), road is y = 880 ────────
const FLOOR = 858, ROAD = 880, V0 = 11 * 160;            // 11 m/s = 40 km/h
const T = { mir1: 3.4, pass: 15.0, mir2: 21.6, flash: 24.0, cab2: 26.4, gone: 33.0, brake: 35.0, stop: 39.2, engOff: 40.4,
  door: 41.2, rise: 41.5, walk0: 42.9, walk1: 44.5, rearOpen: 45.0, rearShut: 46.6, ret0: 47.0, twin: 47.8, headTurn: 49.4, close: 50.7, lock: 51.7, end: 54.4 };
const LINES = [
  { t: 0.4, max: 2.9, txt: 'The mirror shows two people in the car.' },
  { t: 3.8, max: 1.8, txt: "Only I'm in the car." },
  { t: 6.2, max: 2.8, txt: 'I checked the seat beside me. Empty.' },
  { t: 10.2, max: 2.4, txt: 'I turned on the radio. Static.' },
  { t: 13.3, max: 1.6, txt: 'A streetlight passed.' },
  { t: 15.5, max: 2.4, txt: 'And he was sitting next to me.' },
  { t: 18.4, max: 2.8, txt: "He didn't speak. He didn't move." },
  { t: 21.9, max: 1.6, txt: 'I looked in the mirror.' },
  { t: 24.2, max: 1.9, txt: 'He was in the back seat.' },
  { t: 26.8, max: 3.0, txt: 'Close enough to breathe on my neck.' },
  { t: 30.4, max: 1.6, txt: "I didn't turn around." },
  { t: 33.3, max: 2.0, txt: 'Then... he was gone.', hot: 1 },
  { t: 36.0, max: 2.4, txt: 'I pulled over. I needed air.' },
  { t: 45.2, max: 2.2, txt: 'I checked the back seat. Nobody.' },
  { t: 47.9, max: 2.6, txt: 'I turned back. Someone was in my seat.' },
  { t: 50.7, max: 1.0, txt: 'It was me.', hot: 1 },
  { t: 52.0, max: 2.4, txt: 'The doors were locked. From the outside.', hot: 1 },
];
// motion
const D = T.stop - T.brake;
const vel = t => t < T.brake ? V0 : t < T.stop ? V0 * (T.stop - t) / D : 0;
function dist(t) { if (t < T.brake) return V0 * t; const u = Math.min(t, T.stop) - T.brake; return V0 * T.brake + V0 * (u - u * u / (2 * D)); }
const CARC = 378, LAMP_SP = 5280;                          // lamps every 33 m; one passes the car centre at t = 3k
const lampX = (k, t) => CARC + LAMP_SP * k - dist(t);
function lampLight(t) { let m = 0; for (let k = 0; k < 14; k++) m = Math.max(m, Math.exp(-Math.pow((lampX(k, t) - CARC) / 300, 2))); return m; }
const hazardOn = t => t >= 39.4 && ((t - 39.4) % 0.667) < 0.333 && t < T.lock + 0.2;
const brakeOn = t => t >= T.brake - 0.05 && t < T.engOff;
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
  // hood bulge behind the neck (hoodie)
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
  for (const off of [0.55, -0.55]) {
    const az = th + off, vis = Math.sin(az);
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
      const by = -r * 0.29 - (F.fear || 0) * r * 0.06, k = off > 0 ? 1 : -1;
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
        if (col === pal.line && lastArc && Math.abs(lastArc[4] - lastArc[3] - 6.283) < 0.05) { headArc = [lastArc[0], lastArc[1], lastArc[2]]; return; }
        if (col === pal.dark && lastArc && lastArc[2] > 20 && headArc) { drawHead(tg, headArc[0], headArc[1], headArc[2], s, F, o); return; }
        return tg.fill(...a);
      };
      const v = tg[prop]; return typeof v === 'function' ? v.bind(tg) : v;
    },
    set(tg, prop, val) { tg[prop] = val; return true; },
  });
}
// draws one person with the baseline at (x, y) in world px; returns world-space key points
const off = createCanvas(W, H);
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
    else { ctx.shadowBlur = 0; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { ctx.shadowOffsetX = dx; ctx.shadowOffsetY = dy; ctx.drawImage(off, 0, 0); } ctx.shadowOffsetX = ctx.shadowOffsetY = 0; ctx.drawImage(off, 0, 0); }
    ctx.restore();
  } else paint(ctx, P.alpha == null ? 1 : P.alpha);
  const w = p => [P.x + p[0], P.y + p[1]];
  return { head: w(dbg.head), hip: w(dbg.hip), neck: w(dbg.neck), handL: w(dbg.handL), handR: w(dbg.handR) };
}

// ── characters over time ──────────────────────────────────────────────────
const GRIP = { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60 };
const DRV_KFS = [
  [0, 'sit', { ...GRIP, lean: 0.04, headTurn: 0.1 }], [14.8, 'sit', { ...GRIP, lean: 0.04, headTurn: 0.1 }], [15.5, 'sit', { ...GRIP, lean: -0.02, headTurn: 0.1 }],
  [33.2, 'sit', { ...GRIP, lean: -0.02, headTurn: 0.1 }], [34.4, 'sit', { ...GRIP, lean: 0.06, headTurn: 0.1 }], [41.0, 'sit', { ...GRIP, lean: 0.06, headTurn: 0.1 }],
  [41.6, 'sit', { Rs: 50, Re: 30, Ls: 46, Le: 30, hipDrop: 60, lean: 0.24 }], [42.5, 'stand', { lean: 0.1, Rs: 10, Re: 10, Ls: 10, Le: 10 }],
  [43.0, 'walkL', {}], [44.3, 'walkL', {}], [44.8, 'stand', { headTurn: 0.1 }],
  [45.1, 'stand', { Rs: 52, Re: 4, Ls: 12, Le: 10, lean: 0.04 }], [45.5, 'stand', { Rs: 92, Re: -8, Ls: 12, Le: 10, lean: 0.1 }],
  [45.9, 'stand', { Rs: 28, Re: 56, Ls: 14, Le: 12, lean: 0.3 }], [46.4, 'stand', { Rs: 28, Re: 56, Ls: 14, Le: 12, lean: 0.3 }],
  [46.7, 'stand', { Rs: 84, Re: -6, Ls: 12, Le: 10, lean: 0.12 }], [47.0, 'stand', { Rs: 8, Re: 10, Ls: 8, Le: 10, lean: 0.04 }],
  [47.2, 'walk', {}], [47.8, 'walk', {}], [48.1, 'shock', {}], [49.5, 'back', { headTurn: 0.1 }],
  [51.9, 'back', { headTurn: 0.1 }], [52.3, 'reachR', { Rs: 44, Re: 4, lean: 0.06 }], [52.6, 'reachR', { Rs: 62, Re: -6, lean: 0.1 }], [52.9, 'reachR', { Rs: 46, Re: 6, lean: 0.06 }],
  [53.2, 'reachR', { Rs: 64, Re: -6, lean: 0.1 }], [53.6, 'reachR', { Rs: 48, Re: 6, lean: 0.05 }],
];
const DRV_X = [[0, 385], [41.5, 385], [42.5, 410], [43.0, 408], [44.4, 194], [47.0, 194], [47.8, 256], [49.5, 256], [52.1, 262], [52.6, 300], [54.5, 300]];
const drv = { xk: DRV_X, yk: [[0, FLOOR], [42.4, FLOOR], [42.7, ROAD], [60, ROAD]], h: 280 };
drv._gp = gaitPhase(drv, DUR, FPS);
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
  const u = ramp(t, T.headTurn, T.headTurn + 0.9);
  return { psi: 2 * u, pitch: 0, gx: 0.9, gy: 0, blink: 0, fear: 0, smile: ramp(t, 50.3, 52.0) };
}
const TWIN_POSE = { ...poseAt([[0, 'sit', { ...GRIP, lean: 0.03, headTurn: 0.1 }]], 0) };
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
  if (t < T.twin) return 0;
  if (t < T.twin + 0.3) return stut(t, 9.1, 28);
  return 1;
}
const frontDoorAng = t => (65 * ramp(t, T.door, T.door + 0.8) * (1 - ramp(t, T.close, T.close + 0.28))) * Math.PI / 180;
const rearDoorAng = t => (72 * ramp(t, T.rearOpen, T.rearOpen + 0.65) * (1 - ramp(t, T.rearShut, T.rearShut + 0.4))) * Math.PI / 180;

// ── camera ────────────────────────────────────────────────────────────────
const camZ = t => kfValSmooth([[0, 2.35], [13.4, 2.35], [15.1, 2.62], [16.6, 2.42], [26.4, 2.3], [34.4, 2.4], [36.9, 1.42], [40.4, 1.5], [41.8, 1.85], [47.2, 1.85], [48.4, 2.0], [49.8, 2.3], [54.4, 2.75]], t, 2.4);
const camX = t => kfValSmooth([[0, 372], [26.4, 355], [34.4, 372], [36.9, 352], [40.4, 350], [41.8, 340], [47.2, 335], [49.8, 322], [54.4, 322]], t, 372);
const camY = t => kfValSmooth([[0, 788], [34.4, 788], [36.9, 782], [40.4, 770], [41.8, 735], [47.2, 735], [49.8, 728], [54.4, 722]], t, 788);
function layer(cam, p) {
  const pe = DEEP ? p : 1, zl = 1 + (cam.z - 1) * pe, cx = cam.x * pe + 560 * (1 - pe), cy = cam.y * pe + 660 * (1 - pe);
  return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cy) * zl + H / 2 };
}
function repeat(period, scroll, x0, x1, fn) { const off = -(((scroll % period) + period) % period), base = Math.floor(scroll / period); for (let i = 0, wx = x0; wx < x1; i++, wx += period) fn(wx + off, i + base); }

// ── exterior ──────────────────────────────────────────────────────────────
function drawExterior(ctx, cam, t) {
  const sc = dist(t), L1 = layer(cam, 1);
  const hy = L1.sy(790);
  let g;
  if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#04060c'); g.addColorStop(1, '#16203a'); ctx.fillStyle = g; } else ctx.fillStyle = '#0c1226';
  ctx.fillRect(0, 0, W, H);
  if (DEEP) { // town glow far left on the horizon + low cloud bands
    const gl = ctx.createRadialGradient(80, hy, 10, 80, hy, 700); gl.addColorStop(0, 'rgba(255,150,70,0.30)'); gl.addColorStop(1, 'rgba(255,150,70,0)'); ctx.fillStyle = gl; ctx.fillRect(0, hy - 700, 900, 760);
  }
  const tree = (L, per, sp, base, h0, hv, hseed, col) => {
    ctx.fillStyle = col; ctx.fillRect(0, L.sy(base), W, H - L.sy(base));
    repeat(per, sc * sp, -400, 1700, (wx, id) => {
      const h = h0 + hash(id + hseed) * hv, w = 52 + hash(id + hseed + 5) * 30;
      ctx.beginPath(); ctx.moveTo(L.sx(wx - w), L.sy(base + 4)); ctx.lineTo(L.sx(wx), L.sy(base - h)); ctx.lineTo(L.sx(wx + w), L.sy(base + 4)); ctx.fill();
    });
  };
  if (DEEP) { tree(layer(cam, 0.25), 90, 0.18, 772, 220, 190, 0, '#0a0e1a'); tree(layer(cam, 0.45), 130, 0.38, 786, 190, 160, 20, '#0d1220'); }
  else tree(L1, 130, 0.35, 790, 190, 170, 20, '#0e1426');
  // far guardrail + lamp poles (poles scroll with the real lamp positions)
  const Lg = layer(cam, DEEP ? 0.85 : 1);
  ctx.strokeStyle = 'rgba(150,160,185,0.5)'; ctx.lineWidth = 5 * Lg.zl / 2; ctx.beginPath(); ctx.moveTo(0, Lg.sy(842)); ctx.lineTo(W, Lg.sy(842)); ctx.stroke();
  repeat(48, sc, -300, 1700, wx => { ctx.fillStyle = '#242a3a'; ctx.fillRect(Lg.sx(wx) - 3 * Lg.zl / 2, Lg.sy(842), 6 * Lg.zl / 2, 40 * Lg.zl / 2); });
  for (let k = 0; k < 14; k++) {
    const lx = lampX(k, t); if (lx < -500 || lx > 1400) continue;
    ctx.fillStyle = '#1b2030'; ctx.fillRect(Lg.sx(lx) - 5 * Lg.zl / 2, Lg.sy(470), 10 * Lg.zl / 2, 372 * Lg.zl / 2); ctx.fillRect(Lg.sx(lx) - 5 * Lg.zl / 2, Lg.sy(470), 74 * Lg.zl / 2, 8 * Lg.zl / 2);
    const gx = Lg.sx(lx + 68), gy = Lg.sy(482);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (DEEP) { const lg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 300 * Lg.zl / 2); lg.addColorStop(0, 'rgba(255,205,130,0.95)'); lg.addColorStop(0.1, 'rgba(255,190,110,0.5)'); lg.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = lg; ctx.fillRect(gx - 340, gy - 340, 680, 680); }
    else { ctx.fillStyle = 'rgba(255,200,120,0.55)'; ctx.beginPath(); ctx.arc(gx, gy, 26 * Lg.zl / 2, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }
  // road: far lane edge, dashed centre, near edge, gravel shoulder
  const yR = L1.sy(872); ctx.fillStyle = '#0b0c11'; ctx.fillRect(0, yR, W, H - yR);
  if (DEEP) { g = ctx.createLinearGradient(0, yR, 0, H); g.addColorStop(0, '#12141c'); g.addColorStop(0.4, '#0a0b10'); g.addColorStop(1, '#06070a'); ctx.fillStyle = g; ctx.fillRect(0, yR, W, H - yR); }
  ctx.fillStyle = 'rgba(215,220,235,0.5)'; ctx.fillRect(0, L1.sy(872), W, 5 * L1.zl);
  repeat(1920, sc, -600, 1600, wx => ctx.fillRect(L1.sx(wx), L1.sy(1010), 480 * L1.zl, 9 * L1.zl));
  ctx.fillStyle = 'rgba(215,220,235,0.35)'; ctx.fillRect(0, L1.sy(1180), W, 6 * L1.zl);
  ctx.fillStyle = '#15171d'; ctx.fillRect(0, L1.sy(1186), W, H);
  if (DEEP) { // wet-road lamp reflections
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 14; k++) { const lx = lampX(k, t); if (lx < -400 || lx > 1400) continue; const x = L1.sx(lx + 68), rg = ctx.createLinearGradient(0, yR, 0, yR + 520 * L1.zl / 2); rg.addColorStop(0, 'rgba(255,190,110,0.28)'); rg.addColorStop(1, 'rgba(255,190,110,0)'); ctx.fillStyle = rg; ctx.fillRect(x - 26 * L1.zl / 2, yR, 52 * L1.zl / 2, 520 * L1.zl / 2); }
    ctx.restore();
  }
}

// ── car ───────────────────────────────────────────────────────────────────
function poly(ctx, L, pts, fill, stroke, lw) {
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(L.sx(x), L.sy(y)) : ctx.moveTo(L.sx(x), L.sy(y))); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}
function rr(ctx, L, x, y, w, h, r, fill) {
  const x0 = L.sx(x), y0 = L.sy(y), ww = w * L.zl, hh = h * L.zl, q = Math.min(r * L.zl, ww / 2, hh / 2);
  ctx.beginPath(); ctx.moveTo(x0 + q, y0); ctx.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, q); ctx.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, q); ctx.arcTo(x0, y0 + hh, x0, y0, q); ctx.arcTo(x0, y0, x0 + ww, y0, q); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, L, x0, y0, x1, y1, w, col, cap) { ctx.strokeStyle = col; ctx.lineWidth = w * L.zl; ctx.lineCap = cap || 'round'; ctx.beginPath(); ctx.moveTo(L.sx(x0), L.sy(y0)); ctx.lineTo(L.sx(x1), L.sy(y1)); ctx.stroke(); }
function glow(ctx, x, y, r, col, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
const RY = 628, BODY = '#46526a', BODYD = '#262d3d', GLASS = 'rgba(120,150,200,0.16)', SEAT = '#2a2430', SEATL = '#3a3142';
function drawWheels(ctx, L, t) {
  const v = vel(t) / V0, a0 = dist(t) / 50;
  for (const wx of [120, 560]) {
    const cx = L.sx(wx), cy = L.sy(830), r = 50 * L.zl;
    ctx.fillStyle = '#05060a'; ctx.beginPath(); ctx.arc(L.sx(wx), L.sy(830), 59 * L.zl, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#050609'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#9aa3b6'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#323847'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, 6.283); ctx.fill();
    const sp = clamp(1 - v * 2.2, 0, 1);
    ctx.strokeStyle = `rgba(170,178,195,${0.25 + 0.75 * sp})`; ctx.lineWidth = 5 * L.zl / 2;
    for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6); ctx.stroke(); }
    ctx.fillStyle = '#7b8396'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.12, 0, 6.283); ctx.fill();
  }
}
function drawShell(ctx, L, t, cut) {
  const bc = DEEP ? (() => { return BODY; })() : BODY;
  poly(ctx, L, [[0, 848], [1, 800], [6, 752], [30, 735], [160, 728], [196, 728], [196, 846]], bc, BODYD, 2);
  poly(ctx, L, [[578, 728], [600, 728], [735, 750], [750, 780], [754, 816], [750, 848], [578, 848]], bc, BODYD, 2);
  poly(ctx, L, [[196, 836], [578, 836], [578, 850], [196, 850]], '#1c2130', BODYD, 2);                 // sill
  line(ctx, L, 165, 728, 258, RY, 17, '#1d2230'); line(ctx, L, 258, RY, 500, RY, 15, '#1d2230'); line(ctx, L, 500, RY, 600, 728, 17, '#1d2230');   // C-pillar, roof rail, A-pillar
  poly(ctx, L, [[258, RY - 7], [500, RY - 7], [496, RY + 8], [264, RY + 8]], '#252b3b');                            // roof slab
  if (DEEP) { ctx.fillStyle = 'rgba(210,225,255,0.16)'; ctx.fillRect(L.sx(30), L.sy(729), 130 * L.zl, 2.5 * L.zl); ctx.fillRect(L.sx(610), L.sy(730), 120 * L.zl, 2.5 * L.zl); }
  // lamps
  const bk = brakeOn(t), hz = hazardOn(t) || (t > T.lock && t < T.lock + 0.5 && Math.floor((t - T.lock) / 0.12) % 2 === 0);
  const lightsOn = t < T.engOff;
  poly(ctx, L, [[1, 758], [12, 754], [16, 790], [2, 794]], bk ? '#ff3b2e' : (t < T.engOff ? '#a02a24' : '#5a1d1a'));
  poly(ctx, L, [[748, 766], [753, 770], [750, 792], [742, 790]], lightsOn ? '#fff6dc' : '#bfc4cf');
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (bk) glow(ctx, L.sx(8), L.sy(775), 120 * L.zl / 2, 'rgba(255,60,40,A)', 0.8);
  if (hz) { glow(ctx, L.sx(10), L.sy(760), 130 * L.zl / 2, 'rgba(255,160,20,A)', 0.95); glow(ctx, L.sx(748), L.sy(772), 130 * L.zl / 2, 'rgba(255,160,20,A)', 0.95); }
  ctx.restore();
  if (lightsOn && t > 0) { // headlight beam (cone forward)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gx = L.sx(752), gy = L.sy(776), gg = ctx.createLinearGradient(gx, 0, gx + 700 * L.zl, 0);
    gg.addColorStop(0, `rgba(235,240,255,${DEEP ? 0.32 : 0.18})`); gg.addColorStop(1, 'rgba(235,240,255,0)'); ctx.fillStyle = gg;
    ctx.beginPath(); ctx.moveTo(gx, gy - 6 * L.zl); ctx.lineTo(gx + 700 * L.zl, L.sy(700)); ctx.lineTo(gx + 700 * L.zl, L.sy(930)); ctx.lineTo(gx, gy + 10 * L.zl); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
function drawDoor(ctx, L, t, hx, x0, x1, ang, alpha, glassPts, handleX) {
  // closed door shape scaled about its hinge edge (hx). Panel is opaque, glass translucent.
  const cp = Math.cos(ang), sp = Math.sin(ang), cyD = 780;
  const X = x => hx + (x - hx) * cp, Y = y => cyD + (y - cyD) * (1 + 0.07 * sp);
  ctx.save(); ctx.globalAlpha = alpha;
  const T2 = (pts) => pts.map(([x, y]) => [X(x), Y(y)]);
  poly(ctx, L, T2([[x0, 728], [x1, 728], [x1, 838], [x0, 838]]), BODY, BODYD, 2);
  poly(ctx, L, T2(glassPts), 'rgba(40,52,80,0.55)', '#1d2230', 5);
  if (DEEP) { poly(ctx, L, T2([[x0 + 4, 731], [x1 - 4, 731], [x1 - 4, 735], [x0 + 4, 735]]), 'rgba(220,232,255,0.2)'); poly(ctx, L, T2(glassPts.map(([x, y]) => [x, y])), null); }
  ctx.fillStyle = '#242a3a'; const hx0 = X(handleX), hw = 30 * cp; ctx.fillRect(L.sx(Math.min(hx0, hx0 + hw)), L.sy(Y(746)), Math.abs(hw) * L.zl, 7 * L.zl);
  ctx.restore();
}
const FD = { x0: 352, x1: 578, glass: [[366, 728], [366, RY + 14], [506, RY + 14], [572, 728]] }, RD = { x0: 196, x1: 352, glass: [[208, 728], [266, RY + 14], [342, RY + 14], [342, 728]] };

function seatBelt(ctx, L, P, anchor) {
  const nk = [P.neck[0] + 8, P.neck[1] + 16], hp = [P.hip[0] + 14, P.hip[1] + 4];
  ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 5 * L.zl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L.sx(anchor[0]), L.sy(anchor[1])); ctx.lineTo(L.sx(nk[0]), L.sy(nk[1])); ctx.lineTo(L.sx(hp[0]), L.sy(hp[1])); ctx.stroke();
}
function drawInterior(ctx, L, t, cam) {
  const F = { zl: L.zl, sx: L.sx, sy: wy => L.sy(wy - 22) };            // far side of the cabin sits a little higher (we look slightly down)
  const lampA = lampLight(t) * (t < T.brake + 3 ? 1 : 0);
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
  const mk = (x, dy, pose, face, alpha, lean) => drawPerson(ctx, dy ? F : L, { x, y: FLOOR, pose, face, o: DRK, t, noStep: true, alpha, tremble: 0, seed: 11 });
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
  // dash (far half) + rear-view mirror
  poly(ctx, F, [[520, 728], [600, 728], [616, 744], [604, 774], [520, 774]], '#10131b');
  // driver seat
  rr(ctx, L, 350, 806, 112, 26, 10, SEAT); line(ctx, L, 362, 804, 344, 704, 28, SEAT); rr(ctx, L, 328, 664, 26, 48, 10, SEATL);
  const ds = driverPersonState(t), inCar = t < T.rise + 0.05;
  let dbgD = null;
  if (inCar) {
    const pose = poseAt(DRV_KFS, t);
    const trem = 0.1 + 0.5 * ramp(t, 15, 20) * (1 - ramp(t, 34, 35)), swe = 0.8 * ramp(t, 15, 22) * (1 - ramp(t, 35, 38));
    dbgD = drawPerson(ctx, L, { x: ds.x, y: FLOOR, pose, face: driverFace(t), o: LIT, t, noStep: true, tremble: trem * (t > 14 ? 1 : 0.15), sweat: swe, seed: 5, noHands: true });
    seatBelt(ctx, L, dbgD, [352, 714]);
    // steering wheel over the torso/arms, hands re-drawn over the rim
    line(ctx, L, 528, 778, 494, 756, 11, '#0c0e14');
    ctx.save(); ctx.translate(L.sx(492), L.sy(757)); ctx.rotate(-0.35); ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 7 * L.zl; ctx.beginPath(); ctx.ellipse(0, 0, 6 * L.zl, 29 * L.zl, 0, 0, 6.283); ctx.stroke(); ctx.restore();
    const s = 280 / 300;
    for (const [hp, c] of [[dbgD.handL, LIT.skinD], [dbgD.handR, LIT.skin]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(L.sx(hp[0]), L.sy(hp[1]), LIT.armW * s * 0.6 * L.zl, 0, 6.283); ctx.fill(); }
  } else {
    line(ctx, L, 528, 778, 494, 756, 11, '#0c0e14');
    ctx.save(); ctx.translate(L.sx(492), L.sy(757)); ctx.rotate(-0.35); ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 7 * L.zl; ctx.beginPath(); ctx.ellipse(0, 0, 6 * L.zl, 29 * L.zl, 0, 0, 6.283); ctx.stroke(); ctx.restore();
  }
  // twin in the driver's seat (47.8 +)
  const tv = twinVis(t);
  if (tv) {
    const tw = drawPerson(ctx, L, { x: 385, y: FLOOR, pose: TWIN_POSE, face: twinFace(t), o: LIT, t, noStep: true, tremble: 0, seed: 21, noHands: true });
    seatBelt(ctx, L, tw, [352, 714]);
    line(ctx, L, 528, 778, 494, 756, 11, '#0c0e14');
    ctx.save(); ctx.translate(L.sx(492), L.sy(757)); ctx.rotate(-0.35); ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 7 * L.zl; ctx.beginPath(); ctx.ellipse(0, 0, 6 * L.zl, 29 * L.zl, 0, 0, 6.283); ctx.stroke(); ctx.restore();
    const s = 280 / 300; for (const [hp, c] of [[tw.handL, LIT.skinD], [tw.handR, LIT.skin]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(L.sx(hp[0]), L.sy(hp[1]), LIT.armW * s * 0.6 * L.zl, 0, 6.283); ctx.fill(); }
  }
  // dash near edge, interior mirror, radio glow
  poly(ctx, L, [[540, 744], [604, 744], [612, 752], [606, 776], [540, 776]], '#141821');
  line(ctx, L, 487, RY + 6, 487, 648, 3, '#0c0e14'); rr(ctx, L, 470, 646, 34, 14, 6, '#0c0e14');
  if (t >= 10.0 && t < 33.0) { const f = 0.7 + 0.3 * Math.sin(t * 31) * Math.sin(t * 13); glow(ctx, L.sx(560), L.sy(758), 40 * L.zl / 2, 'rgba(255,170,60,A)', 0.55 * f); }
  // wiper over the windshield (side view of an arc)
  if (t < T.engOff - 0.5) {
    const u = wiperU(t), a = u < 0.55 ? Math.sin(Math.PI * u / 0.55) : 0, len = 78 * a;
    if (a > 0.01) line(ctx, L, 606, 729, 606 - len * 0.86, 729 - len * 0.5, 3.2, '#06070a');
  }
  return dbgD;
}
function drawCar(ctx, cam, t, cut) {
  const L = layer(cam, 1);
  if (cut >= 0.5) drawWheels(ctx, L, t);
  drawShell(ctx, L, t, cut);
  const dbg = drawInterior(ctx, L, t, cam);
  // translucent window glass when doors are present (interior seen through glass)
  if (cut < 1) {
    const al = 1 - cut, fa = frontDoorAng(t), ra = rearDoorAng(t);
    drawDoor(ctx, L, t, 352, RD.x0, RD.x1, ra, al, RD.glass, 206);
    drawDoor(ctx, L, t, 578, FD.x0, FD.x1, fa, al, FD.glass, 372);
  }
  if (cut < 0.5) drawWheels(ctx, L, t);
  return L;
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
  if (t < T.door || t > 54.6) return;
  const L = layer(cam, 1), a = ramp(t, T.door, T.door + 0.3) * (0.8 + 0.2 * Math.sin(t * 3));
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
  if (t < T.rise + 0.05) return null;
  const L = layer(cam, 1), ds = driverPersonState(t), pose = poseAt(DRV_KFS, t), s = 280 / 300;
  const fear = 0.9 * ramp(t, 47.9, 48.4);
  const f = driverFace(t);
  const tr = 0.1 + 0.5 * ramp(t, 47.9, 49) + 0.2 * ramp(t, 52, 53);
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
const MIR1 = { t0: 0, shake: u => (u > 2.95 && u < 3.2) ? 7 * Math.sin(u * 140) : 1.2 * Math.sin(u * 9),
  fig: u => ({ x: 70 + 700, y: 690 + 330, s: 1, a: (u < 0.25 ? 0 : 1) * (u > 2.9 && u < 3.1 ? (Math.sin(u * 90) > 0 ? 1 : 0.2) : 1) }),
  eyes: u => ({ gx: u < 1.0 ? 0 : 1, gy: u < 1.0 ? 0 : 0.2, wide: ramp(u, 1.2, 2.6) }) };
const MIR2 = { t0: T.mir2, shake: u => (u > 2.3 && u < 2.55) ? 8 * Math.sin(u * 140) : 1.2 * Math.sin(u * 9),
  fig: u => { const t = u + T.mir2; const pre = t < T.flash - 0.08, fl = Math.abs(t - T.flash) < 0.18 ? (Math.sin(u * 95) > 0 ? 1 : 0.1) : 1;
    return pre ? { x: 770, y: 1020, s: 1, a: 1 } : { x: 540, y: 1075, s: 1.45, a: fl }; },
  eyes: u => { const t = u + T.mir2; return { gx: t < T.flash ? 1 : 0.2, gy: 0.1, wide: ramp(t, T.flash, T.flash + 0.6) }; } };

// ── HUD, captions ────────────────────────────────────────────────────────
function hud(ctx, t, mirror) {
  const secs = 2 * 3600 + 14 * 60 + 7 + Math.floor(t), pad = n => String(n).padStart(2, '0');
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 34px CapFont'; ctx.globalAlpha = 0.85;
  if (Math.floor(t * 1.6) % 2 === 0) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(70, 92, 11, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = '#eaeef7'; ctx.fillText(`${pad(Math.floor(secs / 3600))}:${pad(Math.floor(secs / 60) % 60)}:${pad(secs % 60)}`, 96, 93);
  ctx.restore();
  if (mirror || t >= T.engOff) return;
  // instrument cluster inset
  const x = 640, y = 62, w = 380, h = 150, live = t < T.engOff;
  ctx.save(); ctx.fillStyle = 'rgba(6,8,12,0.88)'; rrectPath(ctx, x, y, w, h, 26); ctx.fill(); ctx.strokeStyle = 'rgba(150,165,200,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  if (live) {
    const kmh = Math.round(vel(t) / 160 * 3.6);
    ctx.textAlign = 'center'; ctx.fillStyle = '#e8f1ff'; ctx.font = 'bold 74px CapFont'; ctx.fillText(String(kmh), x + 110, y + 70); ctx.font = 'bold 22px CapFont'; ctx.fillStyle = '#8fa0c0'; ctx.fillText('km/h', x + 110, y + 118);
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
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 66px CapFont';
    const ls = wrap(ctx, c.txt, 900), y0 = 1700 - (ls.length - 1) * 42;
    ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(ln, W / 2, y0 + i * 84); ctx.fillStyle = c.hot ? '#ff6a5e' : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 84); });
    ctx.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────
function darkEnd(ctx, t) {
  ctx.fillStyle = '#010102'; ctx.fillRect(0, 0, W, H);
}
function renderFrame(ctx, t) {
  const mir1 = t < T.mir1, mir2 = t >= T.mir2 && t < T.cab2;
  if (t >= T.end) { darkEnd(ctx, t); return; }
  if (mir1 || mir2) {
    drawMirror(ctx, t, mir1 ? MIR1 : MIR2);
    for (const ft of [T.mir1, T.mir2, T.cab2]) if (t >= ft - 0.0 && t < ft + 0.09) { ctx.fillStyle = `rgba(230,240,255,${0.5 * (1 - (t - ft) / 0.09)})`; ctx.fillRect(0, 0, W, H); }
  } else {
    const cam = { x: camX(t), y: camY(t), z: camZ(t) };
    if (DEEP) { cam.x += 3.5 * Math.sin(t * 0.9) * (vel(t) > 0 ? 1 : 0.2); cam.y += 3 * Math.sin(t * 1.3 + 1) * (vel(t) > 0 ? 1 : 0.2); }
    const cut = 1 - ramp(t, 35.2, 36.6);
    if (t > T.twin - 0.1 && t < T.twin + 0.4 && stut(t, 4.2, 30)) { cam.x += 3; }
    drawExterior(ctx, cam, t);
    drawCar(ctx, cam, t, cut);
    drawOutside(ctx, cam, t);
    lampsOnCar(ctx, cam, t); domeLight(ctx, cam, t); moonRim(ctx);
    dust(ctx, cam, t);
    rain(ctx, t, t > T.door ? 1 : 0.5);
    // dropout flashes at the reveal beats
    for (const ft of [T.pass, T.gone, T.cab2, T.twin]) if (t >= ft - 0.04 && t < ft + 0.1 && stut(t, ft, 30)) { ctx.fillStyle = 'rgba(210,225,255,0.10)'; ctx.fillRect(0, 0, W, H); }
    if (t >= T.lock && t < T.lock + 0.5 && Math.floor((t - T.lock) / 0.12) % 2 === 0) { ctx.fillStyle = 'rgba(255,170,40,0.10)'; ctx.fillRect(0, 0, W, H); }
    // final: slow fade to black with the last frame held
    const fo = ramp(t, 53.8, T.end - 0.05); if (fo > 0) { ctx.fillStyle = `rgba(1,1,2,${fo})`; ctx.fillRect(0, 0, W, H); }
  }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,3,7,${DEEP ? 0.46 : 0.3})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  hud(ctx, t, mir1 || mir2);
  captions(ctx, t);
}

// ── sound (procedural, mono) ─────────────────────────────────────────────
function stepTimes() { // foot plants, taken from the same gait phase that drives the legs
  const out = []; let last = null;
  for (let t = 41.5; t < 50; t += 1 / FPS) {
    const ds = driverPersonState(t); if (ds.speed < 12) { last = null; continue; }
    const k = Math.floor((ds.gaitPh - Math.PI / 2) / Math.PI);
    if (last != null && k !== last) out.push(t); last = k;
  }
  return out;
}
function synth() {
  const N = SR * DUR, a = new Float32Array(N), rnd = mulberry32(5150), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) a[i0 + k] += fn(k / SR, k); };
  const inCar = t => t < T.door, outAmb = t => ramp(t, T.door, T.door + 0.5);
  // continuous beds: engine, road, rain, wipers handled per sample
  let ph = 0, lpR = 0, lpT = 0, lpR2 = 0, lpRain = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, v = vel(t) / V0, n = rnd() * 2 - 1;
    // engine: 4-cyl firing frequency = rpm / 30, interior-muffled harmonic stack
    const eng = t < T.engOff ? 1 : Math.max(0, 1 - (t - T.engOff) / 0.9), rpm = (900 + 1300 * v) * (t < T.engOff ? 1 : Math.max(0.1, eng));
    ph += TAU * (rpm / 30) / SR;
    let e = 0; for (let k = 1; k <= 8; k++) e += Math.sin(ph * k + 0.4 * Math.sin(ph * 0.5)) * Math.exp(-k * 0.5) / k * 2.2;
    const eAmp = 0.115 * (0.6 + 0.4 * v) * eng * (1 - 0.45 * outAmb(t)) * (t >= T.engOff ? 1 : 1);
    a[i] += e * eAmp + n * 0.012 * eng;
    // road: low rumble tracks speed
    lpR += (n - lpR) * 0.025; lpT += (lpR - lpT) * 0.05;
    a[i] += (lpR - lpT) * 0.55 * v * 0.7 * (1 - 0.5 * outAmb(t));
    // rain: soft high hiss, louder outside
    lpRain += (n - lpRain) * 0.42;
    const rainAmp = 0.045 * (1 + 1.2 * outAmb(t)) * (0.8 + 0.2 * Math.sin(t * 0.6));
    a[i] += (n - lpRain) * rainAmp * (rnd() < 0.55 ? 1 : 0.6);
    // wind outside
    lpR2 += (n - lpR2) * 0.004; a[i] += lpR2 * 0.5 * outAmb(t) * (0.7 + 0.3 * Math.sin(t * 0.37));
  }
  // wipers: swish out/back + rubber thump at each turn, only while the engine runs
  for (let w = 0; w * 1.7 < T.engOff - 0.5; w++) {
    const t0 = w * 1.7; let lp = 0;
    burst(t0, 0.93, (u) => { const x = u / 0.93, env = Math.sin(Math.PI * Math.min(1, x / 0.58)) * (x < 0.58 ? 1 : 0); const n = rnd() * 2 - 1; lp += (n - lp) * (0.1 + 0.08 * env); return 0.05 * env * (n - lp) * 2.2; });
    burst(t0 + 0.935, 0.05, (u) => 0.08 * Math.sin(TAU * 90 * u) * Math.exp(-u * 70));
  }
  // road joints (soft thumps) while moving
  for (let t = 0.7; t < T.brake + 2; t += 1.12) { const v = vel(t) / V0; burst(t, 0.18, (u) => 0.07 * v * Math.sin(TAU * 52 * u) * Math.exp(-u * 24)); burst(t + 0.19, 0.18, (u) => 0.05 * v * Math.sin(TAU * 48 * u) * Math.exp(-u * 26)); }
  // radio: switch-on click, tuning sweep, static, murmur
  const RADIO0 = 10.0, RADIO1 = 33.0;
  burst(RADIO0, 0.03, (u) => 0.2 * (rnd() * 2 - 1) * Math.exp(-u * 150));
  { let lpa = 0, lpb = 0, pq = 0;
    for (let i = Math.floor(RADIO0 * SR); i < Math.floor(RADIO1 * SR); i++) {
      const t = i / SR, n = rnd() * 2 - 1; lpa += (n - lpa) * 0.5; lpb += (n - lpb) * 0.06;
      const band = (lpa - lpb), lvl = 0.05 * ramp(t, RADIO0, RADIO0 + 0.1) * (1 - 0.35 * ramp(t, 18, 20));
      const drop = (t > T.pass - 0.07 && t < T.pass + 0.25) || (t > T.flash - 0.07 && t < T.flash + 0.2) ? 0.15 : 1;
      let s = band * lvl * drop * 2.4;
      if (t < RADIO0 + 0.9) { const f = 400 + 2600 * (t - RADIO0) / 0.9; pq += TAU * f / SR; s += 0.035 * Math.sin(pq) * Math.sin(Math.PI * (t - RADIO0) / 0.9); }
      if (rnd() < 0.0009) s += 0.11 * (rnd() * 2 - 1);
      // faint murmur: syllable-rate modulated vowel formants, only while he is there
      const mm = bump(t, 18.5, 24, 1.2) * 0.9 + bump(t, 26.2, 32.6, 1.2);
      if (mm > 0.01) { const syl = Math.max(0, Math.sin(TAU * (3.1 + 0.8 * Math.sin(t * 0.7)) * t)) * (0.5 + 0.5 * Math.sin(TAU * 0.6 * t + 1)); const f0 = 120 + 14 * Math.sin(t * 1.7); const vw = Math.sin(TAU * f0 * t) + 0.7 * Math.sin(TAU * f0 * 2 * t) + 0.5 * Math.sin(TAU * (700 + 150 * Math.sin(t * 2.3)) * t) * Math.sin(TAU * f0 * t) + 0.4 * Math.sin(TAU * (1800 + 300 * Math.sin(t * 1.4)) * t) * Math.sin(TAU * f0 * t); s += 0.028 * mm * syl * vw * drop; }
      a[i] += s;
    }
  }
  // sub boom + dropouts at the reveal beats
  const boom = (t0, amp, f = 42) => burst(t0, 1.6, (u) => amp * Math.sin(TAU * (f + 22 * Math.exp(-u * 7)) * u) * Math.exp(-u * 3.2) * Math.min(1, u * 80));
  boom(T.pass + 0.02, 0.38); boom(T.flash + 0.02, 0.34, 38); boom(T.cab2 - 0.1, 0.2, 46); boom(T.twin + 0.02, 0.45, 36);
  for (const [d0, d1] of [[T.pass - 0.05, T.pass + 0.28], [T.flash - 0.05, T.flash + 0.2], [T.gone - 0.04, T.gone + 0.35]]) { const i0 = Math.floor(d0 * SR), i1 = Math.floor(d1 * SR); for (let i = i0; i < i1; i++) { const u = (i - i0) / (i1 - i0); a[i] *= 0.12 + 0.88 * Math.abs(2 * u - 1); } }
  // seat-belt chime (passenger seat), until he is gone
  for (let t = T.pass + 0.35; t < T.gone - 0.2; t += 1.05) { if (Math.abs(t - T.flash) < 0.2) continue; burst(t, 0.5, (u) => 0.1 * (Math.sin(TAU * 1180 * u) * Math.exp(-u * 8) + 0.45 * Math.sin(TAU * 2360 * u) * Math.exp(-u * 13) + 0.2 * Math.sin(TAU * 3540 * u) * Math.exp(-u * 20))); }
  // breath behind the driver
  for (let t0 = 26.7; t0 < T.gone - 0.6; t0 += 3.6) {
    let lp = 0, lp2 = 0; const amp = 0.07 + 0.06 * ramp(t0, 26.7, 31);
    burst(t0, 1.6, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.18; lp2 += (lp - lp2) * 0.5; const env = Math.pow(Math.sin(Math.PI * u / 1.6), 1.6); return amp * env * (lp - lp2) * 5 + 0.2 * amp * env * lp2; });
    burst(t0 + 1.8, 1.7, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.12; lp2 += (lp - lp2) * 0.4; const env = Math.pow(Math.sin(Math.PI * u / 1.7), 1.2) * Math.exp(-u * 0.5); return amp * 1.15 * env * (lp - lp2) * 5 + 0.2 * amp * env * lp2; });
  }
  // heartbeat
  const heart = (t0, t1, b0, b1, amp) => { for (let t = t0; t < t1; ) { const k = (t - t0) / (t1 - t0), A = amp * (0.7 + 0.3 * k); burst(t, 0.22, (u) => A * Math.sin(TAU * 52 * u) * Math.exp(-u * 24)); burst(t + 0.17, 0.22, (u) => A * 0.75 * Math.sin(TAU * 46 * u) * Math.exp(-u * 26)); t += 60 / lerp(b0, b1, k); } };
  heart(14.6, T.gone - 0.1, 64, 108, 0.22); heart(T.twin + 0.2, T.end - 0.2, 78, 138, 0.24);
  // relief: the car is suddenly just a car
  burst(T.gone + 0.5, 1.2, (u) => { let lp = 0; const n = rnd() * 2 - 1; return 0.05 * n * Math.sin(Math.PI * u / 1.2) * Math.exp(-u * 1.0); });
  // braking: pad hiss, tyre squeal tail, gravel on the shoulder, handbrake ratchet
  { let lp = 0; burst(T.brake, T.stop - T.brake, (u) => { const k = u / (T.stop - T.brake), n = rnd() * 2 - 1; lp += (n - lp) * 0.3; return 0.04 * (1 - k) * lp * Math.sin(Math.PI * Math.min(1, k * 4)); }); }
  burst(T.stop - 0.7, 0.7, (u) => 0.025 * Math.sin(TAU * (3100 - 500 * u) * u + 3 * Math.sin(u * 60)) * Math.exp(-u * 2.2) * ramp(u, 0, 0.1));
  { let lp = 0; burst(T.stop - 1.7, 1.9, (u) => { const k = u / 1.9, n = rnd() * 2 - 1; lp += (n - lp) * 0.22; const env = Math.max(0, Math.sin(TAU * 13 * u + 6 * Math.sin(u * 9))); return 0.12 * (1 - k * 0.9) * env * lp * (rnd() < 0.7 ? 1 : 0.3); }); }
  for (let i = 0; i < 5; i++) burst(T.stop + 0.35 + i * (0.05 + i * 0.025), 0.03, (u) => 0.13 * Math.sin(TAU * (900 + i * 70) * u) * Math.exp(-u * 110) + 0.05 * (rnd() * 2 - 1) * Math.exp(-u * 120));
  // engine off: shudder + clunk of the relay
  burst(T.engOff, 0.08, (u) => 0.1 * Math.sin(TAU * 140 * u) * Math.exp(-u * 60));
  // hazard flasher relay: tick-tock, 90 flashes a minute
  for (let t = 39.4, k = 0; t < T.lock + 0.2; t += 0.333, k++) {
    const f = k % 2 ? 2400 : 3200, amp = 0.15 * (1 + 0.5 * outAmb(t) - 0.0);
    burst(t, 0.03, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 260) + 0.6 * (rnd() * 2 - 1) * Math.exp(-u * 340))); burst(t, 0.07, (u) => amp * 0.8 * Math.sin(TAU * 520 * u) * Math.exp(-u * 70));
  }
  // door open: handle click, latch clack, hinge creak
  const click = (t0, amp) => { burst(t0, 0.02, (u) => amp * (rnd() * 2 - 1) * Math.exp(-u * 260)); burst(t0 + 0.012, 0.09, (u) => amp * 0.9 * Math.sin(TAU * 310 * u) * Math.exp(-u * 55)); };
  const creak = (t0, d, amp, f0) => burst(t0, d, (u) => { const f = f0 + 70 * Math.sin(u * 9) + 40 * Math.sin(u * 31) + 120 * u / d; const p = TAU * f * u; return amp * (Math.sign(Math.sin(p)) * 0.4 + 0.6 * Math.sin(p * 1.5)) * Math.sin(Math.PI * u / d) * (0.6 + 0.4 * Math.sin(u * 40)); });
  click(T.door - 0.05, 0.26); creak(T.door + 0.05, 0.7, 0.05, 620);
  burst(T.door + 0.75, 0.15, (u) => 0.16 * Math.sin(TAU * 70 * u) * Math.exp(-u * 30));
  // gravel footsteps from the real gait
  for (const st of stepTimes()) { let lp = 0; burst(st, 0.22, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.28; const env = Math.exp(-u * 24) + 0.5 * Math.exp(-Math.pow((u - 0.05) / 0.012, 2)) * (rnd() < 0.5 ? 1 : 0); return 0.2 * env * (lp * 1.6 + 0.3 * n); }); }
  burst(T.rise + 0.55, 0.2, (u) => 0.18 * (rnd() * 2 - 1) * Math.exp(-u * 18));      // foot meets gravel as he stands
  // rear door
  click(T.rearOpen + 0.05, 0.2); creak(T.rearOpen + 0.12, 0.6, 0.045, 700);
  burst(T.rearShut + 0.3, 0.2, (u) => 0.22 * Math.sin(TAU * 80 * u) * Math.exp(-u * 26) + 0.12 * (rnd() * 2 - 1) * Math.exp(-u * 60));
  // driver's door closes by itself
  burst(T.close + 0.22, 0.6, (u) => 0.5 * Math.sin(TAU * (78 - 20 * u) * u) * Math.exp(-u * 11) + 0.3 * (rnd() * 2 - 1) * Math.exp(-u * 70) + 0.07 * Math.sin(TAU * 1600 * u) * Math.exp(-u * 30));
  creak(T.close - 0.1, 0.3, 0.035, 540);
  // central locking: two actuator thunks, relay chirp
  for (const d of [0, 0.11]) { burst(T.lock + d, 0.12, (u) => 0.4 * Math.sin(TAU * (120 - 30 * u) * u) * Math.exp(-u * 40) + 0.22 * Math.sin(TAU * 1900 * u) * Math.exp(-u * 160) + 0.2 * (rnd() * 2 - 1) * Math.exp(-u * 130)); }
  burst(T.lock + 0.02, 0.09, (u) => 0.12 * Math.sin(TAU * 2600 * u) * Math.min(1, u * 300) * Math.exp(-u * 30));
  // rising dread under the twin reveal
  for (let i = Math.floor((T.twin - 0.2) * SR); i < Math.floor(T.end * SR); i++) { const t = i / SR, u = clamp((t - T.twin + 0.2) / (T.end - T.twin), 0, 1); a[i] += 0.09 * u * (Math.sin(TAU * 55 * t) + Math.sin(TAU * 58.3 * t)) + 0.02 * Math.max(0, u - 0.3) * Math.sin(TAU * (680 + 520 * u) * t) * (0.6 + 0.4 * Math.sin(TAU * 5.5 * t)); }
  // mirror hook: low tone + quick sting at the cut
  for (let i = 0; i < Math.floor(T.mir1 * SR); i++) { const t = i / SR; a[i] += 0.05 * Math.sin(TAU * 49 * t) * (0.4 + 0.6 * t / T.mir1) + 0.012 * Math.sin(TAU * (900 + 140 * Math.sin(t * 3)) * t) * ramp(t, 1.2, 2.8); }
  boom(T.mir1 - 0.02, 0.16, 50);
  // the end: everything stops, silence, one low sting
  const iCut = Math.floor((T.end - 0.12) * SR); for (let i = iCut; i < N; i++) a[i] = 0;
  burst(T.end + 0.18, 0.6, (u) => { const env = Math.exp(-u * 6) * Math.min(1, u * 300); let s = 0; for (const [f, g] of [[55, 1], [58, 0.9], [233, 0.5], [349, 0.35]]) s += g * Math.sin(TAU * f * u); return 0.32 * env * s + 0.12 * (rnd() * 2 - 1) * Math.exp(-u * 12); });
  // gentle ducking under the narration so the bed leaves room if a voice is laid on top
  for (const L of LINES) { const i0 = Math.floor(L.t * SR), i1 = Math.floor((L.t + L.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.35); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / pk; for (let i = 0; i < N; i++) a[i] *= g;
  return a;
}
function writeWav(file, f32) {
  const n = f32.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(clamp(f32[i], -1, 1) * 32767), 44 + i * 2);
  fs.writeFileSync(file, buf);
}
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'second_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'SECOND PASSENGER — voice-over cue sheet (55 s)\nDelivery: first person, low and flat, close to the mic. Never rush. Let the silences breathe.\nEach line must START at the time shown and fit inside the window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s – ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nSilent stretches (no voice, let the sound design carry): 38.4–45.2 s (pull-over, he steps out), 54.4 s on (black).\n';
  fs.writeFileSync(path.join(OUT, 'second_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'second_mix_voice.sh'), `#!/bin/sh
# Lay your recorded voice (one file, timed to the cue sheet, starting at 0:00) on top of a finished picture and duck the sound bed under it.
# usage: ./second_mix_voice.sh second_2_5d.mp4 my_voice.wav out.mp4
ffmpeg -y -i "$1" -i "$2" -filter_complex "[0:a]asplit[bed][bedsc];[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[bed][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
}

// ── CLI ───────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of arg.split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `second_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, canvas.toBuffer('image/png')); console.log(f); } return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'second_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const wav = path.join(OUT, 'second_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `second_${DEEP ? '2_5d' : '2d'}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(canvas.data())) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
