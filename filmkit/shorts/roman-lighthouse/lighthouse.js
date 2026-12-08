'use strict';
// THE KEEPER — "What did a Roman lighthouse keeper actually do all day?" 58 s vertical short.
//   node lighthouse.js still deep|flat 3,12,30      node lighthouse.js video deep|flat      node lighthouse.js audio | assets
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let canvasLib; try { canvasLib = require('@napi-rs/canvas'); } catch (e) { canvasLib = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }
const { createCanvas, GlobalFonts } = canvasLib;
const rig = require('./rig.js');
const { clamp, mulberry32, kfVal, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt } = rig;
for (const fp of ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']) { try { if (fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CapFont'); break; } } catch (e) {} }
const W = 1080, H = 1920, FPS = 30, DUR = 58, SR = 44100;
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const MODE = process.argv[3] === 'flat' ? 'flat' : 'deep', DEEP = MODE === 'deep';
const sm = x => x * x * (3 - 2 * x), ramp = (t, a, b) => sm(clamp((t - a) / (b - a), 0, 1));
const lerp = (a, b, k) => a + (b - a) * k, bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// ── people ────────────────────────────────────────────────────────────────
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
  if (o.hood !== 0) { tg.fillStyle = o.shirtD; tg.beginPath(); tg.ellipse(-0.18 * r * c, r * 0.98, r * 0.82, r * 0.34, 0, 0, 6.283); tg.fill(); }
  // skin disc
  if (DEEP) { const g = tg.createRadialGradient(-r * 0.38 * dir, -r * 0.42, r * 0.05, 0, 0, r * 1.12); g.addColorStop(0, mix(o.skin, 0.3)); g.addColorStop(0.55, o.skin); g.addColorStop(1, mix(o.skin, -0.38)); tg.fillStyle = g; } else tg.fillStyle = o.skin;
  tg.beginPath(); tg.arc(0, 0, r, 0, 6.283); tg.fill();
  // hair at the back + cap
  tg.fillStyle = o.hair; tg.beginPath(); tg.ellipse(-c * r * 0.5, -r * 0.06, r * (0.34 + 0.2 * Math.abs(c)), r * 0.66, 0, 0, 6.283); tg.fill();
  if (o.cap) { tg.fillStyle = o.cap; tg.beginPath(); tg.arc(0, -r * 0.12, r * 1.07, Math.PI * 1.1, Math.PI * 1.9); tg.closePath(); tg.fill();
    tg.beginPath(); tg.ellipse(c * 0.6 * r, -r * 0.43, r * (0.85 - 0.42 * Math.abs(c)), r * 0.09, 0, 0, 6.283); tg.fillStyle = mix(o.cap, -0.3); tg.fill(); }
  else { tg.fillStyle = o.hair; tg.beginPath(); tg.arc(0, -r * 0.2, r * 1.06, Math.PI * 1.05, Math.PI * 1.95); tg.closePath(); tg.fill(); tg.beginPath(); tg.ellipse(c * 0.3 * r, -r * 0.4, r * 0.6, r * 0.13, 0, 0, 6.283); tg.fill(); }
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
function drawSkirt(tg, hip, s, o) {
  const x = hip[0], y = hip[1];
  tg.save();
  let fill = o.shirt;
  if (DEEP) { const g = tg.createLinearGradient(x - 20 * s, 0, x + 22 * s, 0); g.addColorStop(0, mix(o.shirt, -0.2)); g.addColorStop(0.45, o.shirt); g.addColorStop(1, mix(o.shirt, -0.38)); fill = g; }
  tg.fillStyle = fill; tg.beginPath(); tg.moveTo(x - 14 * s, y - 12 * s); tg.lineTo(x + 14 * s, y - 12 * s); tg.lineTo(x + 23 * s, y + 54 * s); tg.quadraticCurveTo(x, y + 61 * s, x - 21 * s, y + 54 * s); tg.closePath(); tg.fill();
  tg.strokeStyle = o.trim; tg.lineWidth = 4 * s; tg.beginPath(); tg.moveTo(x - 20 * s, y + 50 * s); tg.quadraticCurveTo(x, y + 57 * s, x + 22 * s, y + 50 * s); tg.stroke();
  tg.strokeStyle = o.belt; tg.lineWidth = 6 * s; tg.lineCap = 'round'; tg.beginPath(); tg.moveTo(x - 14 * s, y - 10 * s); tg.lineTo(x + 14 * s, y - 10 * s); tg.stroke();
  tg.restore();
}
function dressed(ctx, pal, s, F, o) {
  let lastArc = null, headArc = null, pts = [];
  return new Proxy(ctx, {
    get(tg, prop) {
      if (prop === 'beginPath') return () => { pts = []; return tg.beginPath(); };
      if (prop === 'moveTo') return (x, y) => { pts = [[x, y]]; return tg.moveTo(x, y); };
      if (prop === 'lineTo') return (x, y) => { pts.push([x, y]); return tg.lineTo(x, y); };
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
        if (o.skirt && near(8.5) && pts[0]) drawSkirt(tg, pts[0], s, o);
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


// ── facts used (all hedged on screen / in the voice-over) ────────────────────
// Tower of Hercules, A Coruña (Spain): Roman, c. 1st–2nd century AD; ~57 m tall today (Britannica); an outer spiral ramp wound round
// the tower and fuel for the light was "likely carried up this ramp"; three levels, four chambers per level, chambers may have held
// supplies or sheltered the keepers; the ramp was lost by the 14th century (A Coruña City Council). Roman fuel is not documented: wood is the likely guess.
const GY = 1000, PLAT = GY - 9000;                      // ground y, platform y (world px, 1.6 px per cm => 56 m)
const T = { ramp0: 10.6, ramp1: 19.3, lapse1: 24.0, diag1: 28.2, ignite: 39.0, out0: 45.6, out1: 49.0, fade0: 49.0, fade1: 51.4, card: 54.6 };
const LINES = [
  { t: 0.4, max: 3.6, txt: 'What did a Roman lighthouse keeper actually do all day?' },
  { t: 4.2, max: 2.7, txt: 'This is the Tower of Hercules, in Spain.' },
  { t: 7.1, max: 3.5, txt: 'Roman-built. Nearly 57 metres tall. Still lit today.' },
  { t: 11.0, max: 3.8, txt: 'No one recorded the fuel. Wood is the likely guess.' },
  { t: 15.2, max: 4.2, txt: 'A ramp spiralled around the tower. Fuel was likely carried up it.' },
  { t: 19.8, max: 2.9, txt: 'Nearly 57 metres of climbing. Every load.' },
  { t: 24.4, max: 3.7, txt: 'Three levels. Four chambers each. Supplies, maybe. Or the keepers.' },
  { t: 28.9, max: 3.6, txt: 'At the top, he stacked the wood and waited for dusk.' },
  { t: 33.6, max: 3.4, txt: 'Nothing to do but watch the horizon.' },
  { t: 38.0, max: 2.2, txt: 'Dusk. He lights the fire.' },
  { t: 41.0, max: 2.9, txt: 'Out at sea, ships steered by that light.' },
  { t: 44.9, max: 2.6, txt: 'All night. Every night. For years.' },
  { t: 49.0, max: 2.0, txt: 'Today the ramp is gone.' },
  { t: 51.6, max: 2.3, txt: 'The tower still shines.', hot: 1 },
  { t: 55.0, max: 2.6, txt: 'Follow for more forgotten jobs.', card: 1 },
];

// ── keeper path, pose, face ────────────────────────────────────────────────
const WID = [900, 900, 750, 750, 600, 600];
function rampPos(p) { const k = Math.min(5, Math.floor(p / 4)), f = p - 4 * Math.floor(p / 4), fc = Math.min(f, 1); return { vis: f < 1, x: f < 1 ? -WID[k] + 2 * WID[k] * fc : WID[k] - 2 * WID[k] * Math.min(1, (f - 1) / 3), y: GY - 1800 * k - 450 * fc, k }; }
const pB = t => (t - T.ramp0) / (T.ramp1 - T.ramp0), pLapse = t => 1 + 19 * ramp(t, T.ramp1, T.lapse1);
const SUM_X = [[24.0, -600], [25.2, -330], [28.2, -120], [29.0, 150], [31.4, 150], [33.4, -170], [37.4, -170], [38.4, 120], [39.8, 150], [41.8, 150], [43.4, 40], [70, 40]];
function keeperPos(t) {
  if (t < T.ramp0) return { x: Math.min(-905, -1700 + 190 * t), y: GY, vis: 1, seg: 'A' };
  if (t < T.ramp1) { const r = rampPos(pB(t)); return { x: r.x, y: r.y, vis: 1, seg: 'B' }; }
  if (t < T.lapse1) { const r = rampPos(pLapse(t)); return { x: r.x, y: r.y, vis: r.vis, seg: 'L' }; }
  return { x: kfValSmooth(SUM_X, t, 150), y: PLAT, vis: 1, seg: 'C' };
}
const gaitXY = t => { const k = keeperPos(Math.min(t, T.ramp1 - 0.01 > t ? t : (t < T.lapse1 ? T.ramp1 - 0.01 : t))); return [k.x, k.y]; };
const kgait = { h: 280, xk: [], yk: [] };
for (let t = 0; t <= DUR + 1; t += 0.2) { const [x, y] = gaitXY(t); kgait.xk.push([t, x]); kgait.yk.push([t, y]); }
kgait._gp = gaitPhase(kgait, DUR, FPS);
function keeperMove(t) {
  const [x, y] = gaitXY(t), [px, py] = gaitXY(t - 0.05), vx = (x - px) / 0.05, vy = (y - py) / 0.05;
  return { x, y, vx, speed: Math.hypot(vx, vy), gaitPh: gaitPhAt(kgait._gp, t) };
}
const CARRY = { Ls: 40, Le: 48, Rs: 42, Re: 48 };
const SUM_KFS = [
  [24, 'walk', { ...CARRY }], [28.4, 'walk', { ...CARRY }], [29.2, 'stand', { ...CARRY }], [29.7, 'pick', { Ls: 50, Le: 20, Rs: 54, Re: 20 }], [30.7, 'pick', { Ls: 50, Le: 20, Rs: 54, Re: 20 }],
  [31.3, 'stand', {}], [31.7, 'walkL', {}], [33.2, 'walkL', {}], [33.7, 'stand', {}], [34.4, 'sitFloor', {}], [37.0, 'sitFloor', {}], [37.7, 'stand', {}], [38.3, 'walk', {}],
  [38.9, 'stand', { Rs: 70, Re: 20 }], [39.2, 'reachR', { Rs: 80, Re: -10 }], [40.2, 'reachR', { Rs: 80, Re: -10 }], [40.8, 'stand', {}], [42.2, 'stand', { Rs: 60, Re: 50 }], [43.0, 'stand', {}], [44.4, 'stand', { Rs: 60, Re: 50 }], [45.2, 'stand', {}],
];
function keeperPose(t) {
  if (t < 4.18) return poseAt([[0, 'walk', { ...CARRY, lean: 0.05 }]], 0);
  if (t < T.ramp0) return poseAt([[0, 'stand', { ...CARRY }]], 0);
  if (t < T.ramp1) return poseAt([[0, 'walk', { ...CARRY, lean: 0.1 }]], 0);
  if (t < T.lapse1) return poseAt([[0, 'run', { lean: 0.12 }]], 0);
  return poseAt(SUM_KFS, t);
}
function keeperFace(t) {
  const psi = 2 * bump(t, 31.5, 33.6, 0.25), pitch = 0.2 * bump(t, 34.4, 37.2, 0.5) + 0.1 * bump(t, 41, 44, 1);
  return { psi, pitch, gx: 0.9, gy: -0.3 * bump(t, 34.4, 37.2, 0.5), blink: blinkAmt(t), fear: 0, smile: 0.35 * ramp(t, 41.5, 43) };
}
const KEEP = { skin: '#d8b08a', skinD: '#b58c66', shirt: '#dccca4', shirtD: '#b6a47a', pants: '#cfa57d', pantsD: '#a98260', hair: '#3a2a20', shoe: '#5b3d27', torsoW: 24, legW: 10, armW: 9, hood: 0, skirt: 1, trim: '#8a3b2c', belt: '#5a2f22' };

// ── camera ─────────────────────────────────────────────────────────────────
function camAt(t) {
  if (t < 3.4) { const k = keeperPos(t); return { z: 1.15, x: k.x + 220, y: GY - 339 }; }
  if (t < 9.4) { const u = ramp(t, 3.4, 9.4), k = keeperPos(3.4); return { z: 1.15 * Math.pow(0.2 / 1.15, u), x: lerp(k.x + 220, 0, u), y: lerp(GY - 339, GY - 4400, u) }; }
  if (t < T.ramp0) return { z: 0.2, x: 0, y: GY - 4400 };
  if (t < T.ramp1) { const k = keeperPos(t); return { z: 1.45, x: k.x + 170, y: k.y - 110 }; }
  if (t < T.lapse1) { const alt = GY - 450 * pLapse(t); return { z: 0.5, x: 0, y: alt - 250 }; }
  if (t < T.out0) { const u = ramp(t, T.diag1, T.out0), z = lerp(1.22, 1.4, u); return { z, x: lerp(40, 120, u), y: PLAT - 390 / z }; }
  if (t < T.out1) { const u = ramp(t, T.out0, T.out1), z0 = 1.4; return { z: z0 * Math.pow(0.2 / z0, u), x: lerp(120, 0, u), y: lerp(PLAT - 390 / 1.4, GY - 4400, u) }; }
  return { z: 0.2 + 0.035 * ramp(t, T.out1, T.card), x: 0, y: GY - 4400 };
}
function layer(cam, p) {
  const pe = DEEP ? p : 1, zl = 1 + (cam.z - 1) * pe, cx = cam.x * pe + 560 * (1 - pe), cy = cam.y * pe + 660 * (1 - pe);
  return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cy) * zl + H / 2 };
}
function eyeY(t) {
  if (t < T.ramp0) return GY;
  const alt = t < T.ramp1 ? 450 * pB(t) : t < T.lapse1 ? 450 * pLapse(t) : 9000;
  const e = GY - alt; return t < T.out0 ? e : lerp(e, GY, ramp(t, T.out0, T.out1));
}

// ── sky / sea / land ───────────────────────────────────────────────────────
const SKYK = [[0, [43, 47, 94], [244, 165, 106]], [7, [95, 143, 210], [248, 217, 164]], [20, [60, 132, 216], [207, 231, 248]], [34, [74, 128, 200], [246, 220, 174]],
  [40, [47, 60, 120], [242, 139, 76]], [46, [11, 17, 48], [61, 44, 92]], [52, [5, 8, 22], [20, 28, 60]], [58, [3, 4, 12], [10, 16, 40]]];
const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
function skyAt(t) { for (let i = 1; i < SKYK.length; i++) if (t <= SKYK[i][0]) { const k = (t - SKYK[i - 1][0]) / (SKYK[i][0] - SKYK[i - 1][0]); return { top: mixc(SKYK[i - 1][1], SKYK[i][1], k), bot: mixc(SKYK[i - 1][2], SKYK[i][2], k) }; } const l = SKYK[SKYK.length - 1]; return { top: l[1], bot: l[2] }; }
const nightAmt = t => ramp(t, 40, 47);
function drawShip(ctx, x, y, s, t, lit) {
  const bob = Math.sin(t * 1.3 + x) * 2 * s;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = '#3b2a22'; ctx.beginPath(); ctx.moveTo(-46 * s, -10 * s); ctx.quadraticCurveTo(0, 14 * s, 50 * s, -14 * s); ctx.lineTo(44 * s, -4 * s); ctx.quadraticCurveTo(0, 18 * s, -42 * s, 2 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b1e18'; ctx.fillRect(-2 * s, -62 * s, 3.5 * s, 54 * s);
  ctx.fillStyle = lit ? '#f1e4bd' : '#d9ccaa'; ctx.beginPath(); ctx.moveTo(-26 * s, -58 * s); ctx.quadraticCurveTo(0, -48 * s, 28 * s, -58 * s); ctx.lineTo(24 * s, -16 * s); ctx.quadraticCurveTo(0, -8 * s, -22 * s, -16 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9a3b2c'; ctx.fillRect(-23 * s, -40 * s, 48 * s, 4 * s);
  ctx.restore();
}
function drawBackdrop(ctx, cam, t) {
  const L1 = layer(cam, 1), sk = skyAt(t), hy = clamp(L1.sy(eyeY(t) - 260), -400, H + 400), night = nightAmt(t);
  let g;
  if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 300)); g.addColorStop(0, rgb(sk.top)); g.addColorStop(1, rgb(sk.bot)); ctx.fillStyle = g; } else ctx.fillStyle = rgb(mixc(sk.top, sk.bot, 0.5));
  ctx.fillRect(0, 0, W, H);
  if (night > 0.02) for (let i = 0; i < 90; i++) { const sx = hash(i) * W, sy = hash(i + 50) * Math.max(0, hy - 30), a = night * (0.3 + 0.7 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); ctx.fillStyle = `rgba(235,240,255,${a})`; ctx.fillRect(sx, sy, 2.4, 2.4); }
  // sun
  const s = clamp(t / 43, 0, 1), sx = W * (0.14 + 0.72 * s), sy = hy - 1000 * Math.sin(Math.PI * s) - 6;
  if (s > 0.003 && s < 0.997 && hy > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hy); ctx.clip();
    const low = 1 - Math.sin(Math.PI * s), col = [255, lerp(244, 150, low), lerp(210, 70, low)];
    if (DEEP) { const gl = ctx.createRadialGradient(sx, sy, 6, sx, sy, 460); gl.addColorStop(0, `rgba(${col[0]},${col[1] | 0},${col[2] | 0},0.65)`); gl.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gl; ctx.fillRect(sx - 470, sy - 470, 940, 940); }
    ctx.fillStyle = rgb(col); ctx.beginPath(); ctx.arc(sx, sy, 58, 0, 6.283); ctx.fill(); ctx.restore();
  }
  // clouds
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 290 + t * (5 + i)) % (W + 700)) - 350, cy = Math.max(120, Math.min(hy, 1100)) * (0.2 + 0.09 * (i % 4)) + (i % 3) * 30, sz = 150 + 60 * (i % 3);
    const al = 0.42 * (1 - night * 0.85);
    ctx.fillStyle = DEEP ? `rgba(${lerp(255, sk.bot[0], 0.35) | 0},${lerp(255, sk.bot[1], 0.35) | 0},${lerp(255, sk.bot[2], 0.35) | 0},${al})` : `rgba(255,255,255,${al * 0.8})`;
    for (const [dx, dy, rx, ry] of [[0, 0, sz, sz * 0.2], [-sz * 0.5, 8, sz * 0.6, sz * 0.15], [sz * 0.55, 10, sz * 0.5, sz * 0.14]]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 6.283); ctx.fill(); }
  }
  // far coast
  const coast = mixc(sk.bot, [40, 54, 86], 0.55); ctx.fillStyle = rgb(coast); ctx.beginPath(); ctx.moveTo(0, hy + 2);
  for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x - cam.x * 0.01, hy - 16 - 46 * (0.5 + 0.5 * Math.sin(x * 0.011 + 1.3) * Math.sin(x * 0.0043 + 0.4)) - (DEEP ? 0 : 6));
  ctx.lineTo(W + 60, hy + 2); ctx.closePath(); ctx.fill();
  // sea
  const seaT = mixc(sk.bot, [38, 92, 124], 0.55), seaB = mixc(sk.top, [14, 38, 62], 0.55);
  if (DEEP) { g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, rgb(seaT)); g.addColorStop(1, rgb(seaB)); ctx.fillStyle = g; } else ctx.fillStyle = rgb(mixc(seaT, seaB, 0.35));
  ctx.fillRect(0, hy, W, Math.max(0, H - hy));
  if (hy < H) {
    ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,255,255,${0.13 * (1 - night * 0.8)})`;
    for (let r = 0; r < 18; r++) { const y = hy + 8 + r * r * 3.1 + r * 6; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 36) { const yy = y + Math.sin(x * 0.03 + t * 1.1 + r * 2.1) * (1.2 + r * 0.35); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
    if (DEEP && s > 0.01 && s < 0.99 && night < 0.9) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const k = i / 26, y = hy + 6 + k * k * 420, w = 8 + k * 120 * hash(i + Math.floor(t * 3)); if (y > H) break; ctx.fillStyle = `rgba(255,220,160,${0.22 * (1 - k) * (1 - night)})`; ctx.fillRect(sx - w / 2 + (hash(i * 3 + Math.floor(t * 2)) - 0.5) * 60 * k, y, w, 3); } ctx.restore(); }
    // ships
    const hs = Math.max(0.55, Math.min(1.2, (H - hy) / 700));
    if (t < 10.5 || t > 40) drawShip(ctx, W * (0.80 - 0.0035 * t), hy + 20, 0.9 * hs, t, night < 0.5);
    if (t > 41) drawShip(ctx, W * (0.16 + 0.011 * (t - 41)), hy + 52 * hs, 1.25 * hs, t, true);
  }
}
function drawLand(ctx, cam, t) {
  const L = layer(cam, 1), y = L.sy(GY); if (y >= H) return;
  let g; if (DEEP) { g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#8a7a5c'); g.addColorStop(0.2, '#6b5d45'); g.addColorStop(1, '#3a3126'); ctx.fillStyle = g; } else ctx.fillStyle = '#6f6149';
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = '#6d7d45'; ctx.fillRect(0, y - 8 * L.zl, W, 16 * L.zl);
  if (DEEP && L.zl > 0.4) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 40; i++) { const rx = hash(i) * W, ry = y + 20 * L.zl + hash(i + 7) * (H - y), rr = (8 + hash(i + 3) * 26) * L.zl; ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.4, rr * 0.5, 0, 0, 6.283); ctx.fill(); } }
}

// ── tower, ramp, platform ──────────────────────────────────────────────────
const TIER = [{ y0: GY, y1: GY - 3200, w: 900 }, { y0: GY - 3200, y1: GY - 6400, w: 750 }, { y0: GY - 6400, y1: PLAT, w: 600 }];
const WIN = [[[-420, 1500], [420, 1500], [0, 2700]], [[-300, 4300], [300, 4300], [0, 5600]], [[-200, 7300], [200, 7300], [0, 8300]]];
function arch(ctx, L, x, y, w, h, fill) { const x0 = L.sx(x - w / 2), x1 = L.sx(x + w / 2), yb = L.sy(y), yt = L.sy(y - h), r = (x1 - x0) / 2; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0, yt + r); ctx.arc((x0 + x1) / 2, yt + r, r, Math.PI, 0); ctx.lineTo(x1, yb); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
function drawTower(ctx, cam, t) {
  const L = layer(cam, 1), wy0 = (0 - H / 2) / L.zl + cam.y, wy1 = (H - H / 2) / L.zl + cam.y, wx0 = (0 - W / 2) / L.zl + cam.x, wx1 = (W - W / 2) / L.zl + cam.x;
  ctx.fillStyle = '#7d6e52'; ctx.fillRect(L.sx(-980), L.sy(GY - 130), 1960 * L.zl, 130 * L.zl);                          // plinth
  TIER.forEach((tr, ti) => {
    const x0 = L.sx(-tr.w), x1 = L.sx(tr.w), y0 = L.sy(tr.y1), y1 = L.sy(tr.y0); if (y1 < 0 || y0 > H) return;
    if (DEEP) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#dccda4'); g.addColorStop(0.5, '#bfae86'); g.addColorStop(1, '#8c7c5e'); ctx.fillStyle = g; } else ctx.fillStyle = '#bfae86';
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (L.zl > 0.1) {
      ctx.strokeStyle = 'rgba(70,56,36,0.28)'; ctx.lineWidth = Math.max(1, 2 * L.zl); ctx.beginPath();
      const ys = Math.ceil(Math.max(tr.y1, wy0) / 60) * 60, ye = Math.min(tr.y0, wy1);
      for (let wy = ys; wy < ye; wy += 60) {
        ctx.moveTo(x0, L.sy(wy)); ctx.lineTo(x1, L.sy(wy));
        if (L.zl > 0.45) { const off = (Math.round(wy / 60) % 2) * 50; for (let wx = Math.ceil((Math.max(-tr.w, wx0) - off) / 100) * 100 + off; wx < Math.min(tr.w, wx1); wx += 100) { ctx.moveTo(L.sx(wx), L.sy(wy)); ctx.lineTo(L.sx(wx), L.sy(wy + 60)); } }
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#7a6a4c'; ctx.fillRect(x0 - 14 * L.zl, y0, x1 - x0 + 28 * L.zl, 46 * L.zl);                      // cornice
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x0 - 14 * L.zl, y0 + 46 * L.zl, x1 - x0 + 28 * L.zl, 4 * L.zl);
    for (const [wx, up] of WIN[ti]) arch(ctx, L, wx, GY - up + 0, 86, 170, '#17120d');
  });
  arch(ctx, L, -690, GY, 170, 250, '#120e0a');                                                                    // door
}
function drawRamp(ctx, cam, t) {
  const al = 1 - ramp(t, T.fade0, T.fade1); if (al < 0.01) return;
  const L = layer(cam, 1); ctx.save(); ctx.globalAlpha = al;
  for (let k = 0; k < 5; k++) {
    const Wk = WID[k], y0 = GY - 1800 * k; if (L.sy(y0 + 100) < 0 || L.sy(y0 - 560) > H) continue;
    const A = [-Wk, y0], B = [Wk, y0 - 450];
    if (DEEP) { ctx.fillStyle = 'rgba(40,30,18,0.28)'; ctx.beginPath(); ctx.moveTo(L.sx(A[0]), L.sy(A[1] + 70)); ctx.lineTo(L.sx(B[0]), L.sy(B[1] + 70)); ctx.lineTo(L.sx(B[0]), L.sy(B[1] + 150)); ctx.lineTo(L.sx(A[0]), L.sy(A[1] + 150)); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#a89870'; ctx.beginPath(); ctx.moveTo(L.sx(A[0]), L.sy(A[1])); ctx.lineTo(L.sx(B[0]), L.sy(B[1])); ctx.lineTo(L.sx(B[0]), L.sy(B[1] + 70)); ctx.lineTo(L.sx(A[0]), L.sy(A[1] + 70)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e6dab8'; ctx.lineWidth = Math.max(2, 7 * L.zl); ctx.beginPath(); ctx.moveTo(L.sx(A[0]), L.sy(A[1])); ctx.lineTo(L.sx(B[0]), L.sy(B[1])); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,46,28,0.35)'; ctx.lineWidth = Math.max(1, 2 * L.zl); ctx.beginPath(); ctx.moveTo(L.sx(A[0]), L.sy(A[1] + 70)); ctx.lineTo(L.sx(B[0]), L.sy(B[1] + 70)); ctx.stroke();
  }
  ctx.restore();
}
const BASIN_X = 250;
function drawSummitBack(ctx, cam, t) {
  const L = layer(cam, 1); if (L.sy(PLAT + 200) < 0 || L.sy(PLAT - 400) > H) return;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(L.sx(x), L.sy(y), w * L.zl, h * L.zl); };
  R(-640, PLAT - 100, 1280, 100, '#a39370');                                                                       // rear wall
  for (let x = -620; x < 620; x += 170) R(x, PLAT - 148, 92, 48, '#a39370');                                       // merlons
  ctx.strokeStyle = 'rgba(70,56,36,0.3)'; ctx.lineWidth = Math.max(1, 2 * L.zl); ctx.beginPath(); for (let x = -620; x < 620; x += 100) { ctx.moveTo(L.sx(x), L.sy(PLAT - 100)); ctx.lineTo(L.sx(x), L.sy(PLAT)); } ctx.moveTo(L.sx(-640), L.sy(PLAT - 50)); ctx.lineTo(L.sx(640), L.sy(PLAT - 50)); ctx.stroke();
  R(-660, PLAT, 1320, 64, '#c2b28b'); R(-660, PLAT, 1320, 8, '#e4d8b6');                                           // floor slab
  R(BASIN_X - 70, PLAT - 92, 140, 92, '#8d7d5d');                                                                  // pedestal
  ctx.fillStyle = '#7a6a4d'; ctx.beginPath(); ctx.moveTo(L.sx(BASIN_X - 85), L.sy(PLAT - 92)); ctx.lineTo(L.sx(BASIN_X + 85), L.sy(PLAT - 92)); ctx.lineTo(L.sx(BASIN_X + 125), L.sy(PLAT - 170)); ctx.lineTo(L.sx(BASIN_X - 125), L.sy(PLAT - 170)); ctx.closePath(); ctx.fill();
  R(BASIN_X - 135, PLAT - 182, 270, 16, '#a89874');
  if (t >= 30.0) { ctx.strokeStyle = '#5a3d26'; ctx.lineCap = 'round'; ctx.lineWidth = 17 * L.zl; for (const [a, b, c, d] of [[-80, -176, 70, -184], [-60, -194, 90, -196], [-90, -204, 40, -206], [-30, -218, 80, -214]]) { ctx.beginPath(); ctx.moveTo(L.sx(BASIN_X + a), L.sy(PLAT + b)); ctx.lineTo(L.sx(BASIN_X + c), L.sy(PLAT + d)); ctx.stroke(); } }
}
const FI = t => ramp(t, T.ignite + 0.1, T.ignite + 2.6) * (1 - 0.35 * ramp(t, T.card, DUR));
function drawFire(ctx, L, x, y, I, t) {
  if (I < 0.02) return;
  const sx = L.sx(x), sy = L.sy(y), z = Math.max(L.zl, 0.0), fl = (a, b) => 0.5 + 0.5 * Math.sin(t * a + b);
  const sz = Math.max(z, 0.42), h = (170 + 70 * fl(11, 0) + 34 * fl(23, 1)) * I * sz, w = (100 + 16 * fl(9, 2)) * I * sz, sw = 14 * Math.sin(t * 7) * sz;
  const drop = (cx, cy, ww, hh, sway) => { ctx.beginPath(); ctx.moveTo(cx - ww, cy); ctx.bezierCurveTo(cx - ww * 1.1, cy - hh * 0.35, cx - ww * 0.3 + sway, cy - hh * 0.7, cx + sway, cy - hh); ctx.bezierCurveTo(cx + ww * 0.3 + sway, cy - hh * 0.7, cx + ww * 1.1, cy - hh * 0.35, cx + ww, cy); ctx.closePath(); };
  ctx.save();
  if (DEEP) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [k, c] of [[1, 'rgba(255,100,28,0.8)'], [0.72, 'rgba(255,168,48,0.85)'], [0.44, 'rgba(255,236,170,0.95)']]) { ctx.fillStyle = c; drop(sx, sy, w * k, h * k, sw * k); ctx.fill(); }
    for (const [dx, k] of [[-0.55, 0.55], [0.5, 0.62]]) { ctx.fillStyle = 'rgba(255,120,30,0.7)'; drop(sx + dx * w, sy, w * 0.4, h * k, sw * 1.4); ctx.fill(); }
    for (let i = 0; i < 18; i++) { const ph = hash(i * 7.1), age = (t * 0.85 + ph) % 1, px = sx + (hash(i * 3.3) - 0.5) * 140 * sz + Math.sin(age * 6 + ph * 9) * 34 * sz * age, py = sy - 20 * sz - age * 600 * sz * I; ctx.fillStyle = `rgba(255,${190 + 40 * age | 0},100,${(1 - age) * I})`; ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, 4 * sz * (1 - age)), 0, 6.283); ctx.fill(); }
  } else {
    ctx.fillStyle = '#e8541c'; drop(sx, sy, w, h, sw); ctx.fill(); ctx.fillStyle = '#f6a21e'; drop(sx, sy, w * 0.7, h * 0.72, sw * 0.7); ctx.fill(); ctx.fillStyle = '#ffe27a'; drop(sx, sy, w * 0.42, h * 0.44, sw * 0.4); ctx.fill();
  }
  ctx.restore();
}
function fireLight(ctx, cam, t) {
  const I = FI(t); if (I < 0.02) return; const L = layer(cam, 1), x = L.sx(BASIN_X), y = L.sy(PLAT - 190), r = Math.max(1100 * L.zl, 230) * I, night = nightAmt(t);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (DEEP) { const g = ctx.createRadialGradient(x, y, 10, x, y, r); g.addColorStop(0, `rgba(255,170,80,${(0.30 + 0.25 * night) * I})`); g.addColorStop(0.4, `rgba(255,130,50,${0.1 * I})`); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  else { ctx.fillStyle = `rgba(255,170,80,${0.12 * I})`; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, 6.283); ctx.fill(); }
  ctx.restore();
}

// ── keeper drawing + props ────────────────────────────────────────────────
function Lline(ctx, L, x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w * L.zl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L.sx(x0), L.sy(y0)); ctx.lineTo(L.sx(x1), L.sy(y1)); ctx.stroke(); }
function drawLogs(ctx, L, a, b) {
  const cx = (a[0] + b[0]) / 2 + 6, cy = (a[1] + b[1]) / 2 - 6;
  for (let i = 0; i < 5; i++) { const ox = i % 2 ? 8 : -4, oy = -18 + i * 9; Lline(ctx, L, cx - 30 + ox, cy + oy, cx + 30 + ox, cy + oy + (i % 2 ? 2 : -2), 10, i % 2 ? '#6b4a2e' : '#7a5636'); ctx.fillStyle = '#d2ac70'; ctx.beginPath(); ctx.arc(L.sx(cx + 30 + ox), L.sy(cy + oy + (i % 2 ? 2 : -2)), 4.2 * L.zl, 0, 6.283); ctx.fill(); }
}
function drawKeeper(ctx, cam, t) {
  const L = layer(cam, 1), kp = keeperPos(t);
  if (!kp.vis) {   // time-lapse: while he is round the back of the tower, show a faint ghost so he never just vanishes
    drawPerson(ctx, L, { x: kp.x, y: kp.y, pose: keeperPose(t), face: keeperFace(t), o: KEEP, t, speed: 0, vx: 0, gaitPh: 0, noStep: true, tremble: 0, sweat: 0, seed: 5, alpha: 0.22 });
    return null;
  }
  const mv = keeperMove(t), lap = kp.seg === 'L', pose = keeperPose(t);
  const draw = (dx, alpha) => drawPerson(ctx, L, { x: kp.x - dx, y: kp.y, pose, face: keeperFace(t), o: KEEP, t, speed: lap ? 0 : mv.speed, vx: lap ? 0 : mv.vx, gaitPh: mv.gaitPh, noStep: lap, tremble: 0, sweat: 0, seed: 5, alpha });
  if (lap && DEEP) { draw(160, 0.18); draw(80, 0.32); }
  const d = draw(0, 1);
  if (t < 29.9 && !lap && t > 0) drawLogs(ctx, L, d.handL, d.handR);
  if (t > 38.2 && t < 40.4) { // torch
    const [hx, hy] = d.handR; Lline(ctx, L, hx, hy + 6, hx + 24, hy - 70, 8, '#5a3d26');
    drawFire(ctx, L, hx + 24, hy - 70, 0.28, t);
  }
  return d;
}

// ── chambers diagram (24.0–28.2) ──────────────────────────────────────────
function drawDiagram(ctx, t) {
  const u = t - T.lapse1; let g;
  if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1530'); g.addColorStop(1, '#1d2748'); ctx.fillStyle = g; } else ctx.fillStyle = '#141c38';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 58px CapFont';
  ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; const ta = ramp(u, 0.05, 0.5); ctx.globalAlpha = ta; ctx.strokeText('3 LEVELS · 4 CHAMBERS EACH', W / 2, 300); ctx.fillStyle = '#ffffff'; ctx.fillText('3 LEVELS · 4 CHAMBERS EACH', W / 2, 300); ctx.globalAlpha = 1;
  const widths = [880, 740, 600];
  for (let i = 0; i < 3; i++) {
    const k = ramp(u, 0.3 + 0.8 * i, 0.9 + 0.8 * i), w = widths[i], h = 300, cx = W / 2, yb = 1470 - i * 360 + (1 - k) * 60;
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = '#c3b38c'; ctx.fillRect(cx - w / 2 - 14, yb - h - 14, w + 28, h + 28);
    ctx.fillStyle = '#262b42'; ctx.fillRect(cx - w / 2, yb - h, w, h);
    const rw = w / 4;
    for (let r = 0; r < 4; r++) {
      const rx = cx - w / 2 + r * rw;
      if (r) { ctx.fillStyle = '#c3b38c'; ctx.fillRect(rx - 7, yb - h, 14, h * 0.3); ctx.fillRect(rx - 7, yb - h * 0.34, 14, h * 0.34); }   // generic schematic: every divider has a doorway
      const px = rx + rw / 2, py = yb - 18;
      if ((i + r) % 3 === 0) { ctx.fillStyle = '#7b5a3a'; ctx.fillRect(px - 36, py - 56, 72, 56); ctx.strokeStyle = '#4a3622'; ctx.lineWidth = 4; ctx.strokeRect(px - 36, py - 56, 72, 56); ctx.beginPath(); ctx.moveTo(px - 36, py - 56); ctx.lineTo(px + 36, py); ctx.stroke(); }
      else if ((i + r) % 3 === 1) { ctx.fillStyle = '#b4623a'; ctx.beginPath(); ctx.ellipse(px, py - 38, 26, 38, 0, 0, 6.283); ctx.fill(); ctx.fillRect(px - 8, py - 92, 16, 26); ctx.beginPath(); ctx.ellipse(px, py - 94, 14, 6, 0, 0, 6.283); ctx.fill(); }
      else { ctx.fillStyle = '#9a8559'; ctx.beginPath(); ctx.ellipse(px, py - 22, 54, 22, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#6d5b38'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px - 40, py - 22); ctx.lineTo(px + 40, py - 22); ctx.stroke(); }
    }
    ctx.restore();
  }
  // the lamp room glow
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gl = ctx.createRadialGradient(W / 2, 1470 - 720 - 100, 10, W / 2, 1470 - 720 - 100, 520); gl.addColorStop(0, 'rgba(255,170,80,0.18)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

// ── overlays ──────────────────────────────────────────────────────────────
function outlined(ctx, txt, x, y, size, col, align) { ctx.font = `bold ${size}px CapFont`; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.22; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); }
function overlays(ctx, cam, t) {
  const L = layer(cam, 1);
  const a = bump(t, 4.2, 7.0, 0.3); if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; outlined(ctx, 'TOWER OF HERCULES', W / 2, 200, 50, '#ffffff'); outlined(ctx, 'A CORUÑA · SPAIN', W / 2, 262, 34, '#ffd9a0'); ctx.restore(); }
  const m = bump(t, 7.4, 10.5, 0.4); if (m > 0.01) {
    ctx.save(); ctx.globalAlpha = m; const x = L.sx(1180), yb = L.sy(GY), yt = L.sy(PLAT);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x, yt); ctx.moveTo(x - 26, yb); ctx.lineTo(x + 26, yb); ctx.moveTo(x - 26, yt); ctx.lineTo(x + 26, yt); ctx.stroke();
    outlined(ctx, '≈ 57 m', x - 18, (yb + yt) / 2, 52, '#ffffff', 'right');
    const px = L.sx(1500), ph = 280 * L.zl; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, yb - ph + 8, 7, 0, 6.283); ctx.moveTo(px, yb - ph + 15); ctx.lineTo(px, yb - ph * 0.4); ctx.moveTo(px, yb - ph * 0.4); ctx.lineTo(px - 8, yb); ctx.moveTo(px, yb - ph * 0.4); ctx.lineTo(px + 8, yb); ctx.stroke();
    outlined(ctx, 'you: 1.75 m', px, yb + 40, 34, '#ffd9a0'); ctx.restore();
  }
}
function wrap(ctx, txt, maxW) { const ws = txt.split(' '), out = []; let cur = ''; for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; } out.push(cur); return out; }
function captions(ctx, t) {
  for (const c of LINES) {
    if (c.card || t < c.t || t >= c.t + c.max) continue;
    const a = clamp(Math.min((t - c.t) / 0.12, (c.t + c.max - t) / 0.18), 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 66px CapFont';
    const ls = wrap(ctx, c.txt, 900), y0 = 1700 - (ls.length - 1) * 42;
    ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * 84); ctx.fillStyle = c.hot ? '#ffb86a' : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 84); });
    ctx.restore();
  }
}
function tint(ctx, t) {
  const dawn = 0.18 * (1 - ramp(t, 0, 9)), dusk = 0.2 * bump(t, 34, 46, 5), n = 0.5 * nightAmt(t);
  if (dawn > 0.005) { ctx.fillStyle = `rgba(255,170,110,${dawn})`; ctx.fillRect(0, 0, W, H); }
  if (dusk > 0.005) { ctx.fillStyle = `rgba(255,110,50,${dusk})`; ctx.fillRect(0, 0, W, H); }
  if (n > 0.005) { ctx.fillStyle = `rgba(6,10,40,${n})`; ctx.fillRect(0, 0, W, H); }
}
function dust(ctx, cam, t) {
  if (!DEEP) return; const rnd = mulberry32(77);
  for (let i = 0; i < 18; i++) { const sx = (((rnd() * 1500 + Math.sin(t * 0.4 + i) * 40 + t * 12) % 1500) + 1500) % 1500 - 200, sy = (((rnd() * 2300 + t * 20 * (0.6 + rnd())) % 2300) + 2300) % 2300 - 150; ctx.fillStyle = `rgba(255,240,210,${0.07 + 0.07 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 3 + rnd() * 5, 0, 6.283); ctx.fill(); }
}

// ── frame ──────────────────────────────────────────────────────────────────
function renderFrame(ctx, t) {
  if (t >= T.lapse1 && t < T.diag1) { drawDiagram(ctx, t); }
  else {
    const cam = camAt(t); if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
    drawBackdrop(ctx, cam, t); drawLand(ctx, cam, t); drawTower(ctx, cam, t); drawRamp(ctx, cam, t); drawSummitBack(ctx, cam, t);
    drawKeeper(ctx, cam, t);
    tint(ctx, t);
    const L = layer(cam, 1), I = FI(t);
    drawFire(ctx, L, BASIN_X, PLAT - 176, I, t); fireLight(ctx, cam, t);
    dust(ctx, cam, t); overlays(ctx, cam, t);
  }
  for (const ft of [T.ramp0, T.ramp1, T.lapse1, T.diag1]) if (t >= ft && t < ft + 0.1) { ctx.fillStyle = `rgba(255,248,230,${0.5 * (1 - (t - ft) / 0.1)})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 520, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(8,6,16,${DEEP ? 0.34 : 0.18})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  captions(ctx, t);
  const ca = ramp(t, T.card, T.card + 0.8);
  if (ca > 0) {
    ctx.fillStyle = `rgba(5,7,15,${ca})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = ca;
    if (DEEP) { ctx.globalCompositeOperation = 'lighter'; const gl = ctx.createRadialGradient(W / 2, 760, 10, W / 2, 760, 520); gl.addColorStop(0, 'rgba(255,150,60,0.35)'); gl.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    const Lc = { zl: 1.1, sx: x => (x - 250) * 1.1 + W / 2, sy: y => (y - (PLAT - 176)) * 1.1 + 820 }; drawFire(ctx, Lc, 250, PLAT - 176, 1.0 * (0.8 + 0.2 * Math.sin(t * 3)), t);
    outlined(ctx, 'Follow for more', W / 2, 1120, 70, '#ffffff'); outlined(ctx, 'forgotten jobs.', W / 2, 1210, 70, '#ffb86a');
    outlined(ctx, 'Sources: Britannica · A Coruña City Council', W / 2, 1690, 32, '#9fb0cf');
    outlined(ctx, 'The keeper\u2019s daily routine is a reconstruction.', W / 2, 1740, 30, '#9fb0cf');
    ctx.restore();
  }
}

// ── sound (procedural, mono) ─────────────────────────────────────────────
function stepTimes(t0, t1) {
  const out = []; let last = null;
  for (let t = t0; t < t1; t += 1 / FPS) { const m = keeperMove(t); if (m.speed < 12 || keeperPos(t).seg === 'L') { last = null; continue; } const k = Math.floor((m.gaitPh - Math.PI / 2) / Math.PI); if (last != null && k !== last) out.push(t); last = k; }
  return out;
}
function synth() {
  const N = SR * DUR, a = new Float32Array(N), rnd = mulberry32(8080), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) a[i0 + k] += fn(k / SR, k); };
  // beds: sea swell + hiss, wind, soft pad
  let l1 = 0, l2 = 0, l3 = 0, w1 = 0, w2 = 0;
  const PAD = [73.4, 110, 146.8, 220];
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, hi = t < T.ramp1 ? 1 : lerp(1, 0.45, ramp(t, T.ramp1, T.lapse1)) * (t > T.out0 ? lerp(1, 2.2, ramp(t, T.out0, T.out1)) : 1);
    l1 += (n - l1) * 0.012; l2 += (n - l2) * 0.10; l3 += (n - l3) * 0.35;
    const sw = Math.pow(0.5 + 0.5 * Math.sin(TAU * t / 7.3 + 1), 2), sw2 = Math.pow(0.5 + 0.5 * Math.sin(TAU * t / 5.1 + 3), 2);
    a[i] += (0.75 * l1 * (0.35 + 0.65 * sw) * 2.4 + 0.22 * (l2 - l1) * (0.15 + 0.85 * sw2) * 2) * 0.1 * hi;
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03;
    a[i] += (w1 - w2) * 3.2 * (0.012 + 0.05 * ramp(t, T.ramp1, T.lapse1 + 2)) * (0.6 + 0.4 * Math.sin(TAU * t * 0.17 + 2));
    let pad = 0; for (let k = 0; k < PAD.length; k++) pad += Math.sin(TAU * PAD[k] * t + 0.5 * Math.sin(TAU * (0.11 + 0.03 * k) * t)) / (1 + k * 0.7);
    a[i] += pad * 0.028 * (0.5 + 0.5 * ramp(t, 0, 6)) * (1 + 0.6 * bump(t, 36, 48, 5));
  }
  // gulls
  const gull = (t0, f0) => burst(t0, 0.5, (u) => { const env = Math.sin(Math.PI * Math.min(1, u / 0.5)) ** 1.5, f = f0 + 800 * Math.sin(Math.PI * u / 0.5) - 300 * u + 40 * Math.sin(u * 60); return 0.05 * env * (Math.sin(TAU * f * u) + 0.4 * Math.sin(TAU * 2 * f * u)); });
  for (const [t0, f] of [[1.6, 1500], [2.2, 1700], [5.4, 1450], [12.2, 1600], [15.7, 1500], [16.3, 1750], [30.8, 1650], [31.4, 1500], [35.2, 1550]]) gull(t0, f);
  // footsteps: sandals on gravel (dawn), on stone (ramp, platform)
  for (const st of stepTimes(0, T.ramp1)) { let lp = 0; const gravel = st < T.ramp0; burst(st, 0.2, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * (gravel ? 0.35 : 0.15); return (gravel ? 0.16 : 0.2) * (lp * 1.5 * Math.exp(-u * (gravel ? 22 : 40)) + (gravel ? 0 : 0.8) * Math.sin(TAU * 95 * u) * Math.exp(-u * 30)); }); }
  for (const st of stepTimes(T.lapse1, T.out0)) { let lp = 0; burst(st, 0.2, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.15; return 0.2 * (lp * 1.5 * Math.exp(-u * 40) + 0.8 * Math.sin(TAU * 95 * u) * Math.exp(-u * 30)); }); }
  // time-lapse: one whoosh each time he crosses the front of the tower
  { let last = null; for (let t = T.ramp1; t < T.lapse1; t += 1 / FPS) { const p = pLapse(t), k = Math.floor((p - 0.5) / 4); if (last != null && k !== last) { let lp = 0; burst(t, 0.3, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * (0.05 + 0.5 * u); return 0.2 * Math.sin(Math.PI * u / 0.3) * (n - lp); }); } last = k; } }
  burst(T.ramp1, T.lapse1 - T.ramp1, (u) => 0.035 * Math.sin(TAU * (180 + 90 * u) * u) * ramp(u, 0, 0.5));
  // chamber reveals: soft stone bells
  for (const t0 of [24.3, 25.1, 25.9]) burst(t0, 1.4, (u) => 0.08 * (Math.sin(TAU * 523 * u) + 0.5 * Math.sin(TAU * 784 * u) + 0.2 * Math.sin(TAU * 1568 * u)) * Math.exp(-u * 3.2));
  // logs: drop and stack
  const clonk = (t0, amp, f) => { burst(t0, 0.25, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 24) + 0.45 * Math.sin(TAU * f * 2.3 * u) * Math.exp(-u * 32))); burst(t0, 0.02, (u) => amp * 0.7 * (rnd() * 2 - 1) * Math.exp(-u * 160)); };
  clonk(29.55, 0.3, 160); clonk(29.95, 0.22, 190); clonk(30.3, 0.2, 175); clonk(30.6, 0.18, 200);
  // ignition whoosh + fire bed
  { let lp = 0; burst(T.ignite, 1.8, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * (0.02 + 0.3 * Math.min(1, u / 1.2)); return 0.3 * Math.sin(Math.PI * Math.min(1, u / 1.8)) ** 1.2 * lp * 2; }); }
  { let lp = 0; for (let i = Math.floor(T.ignite * SR); i < N; i++) { const t = i / SR, I = FI(t), n = rnd() * 2 - 1; lp += (n - lp) * 0.04; a[i] += 0.11 * I * (lp * 1.6) * (0.7 + 0.3 * Math.sin(TAU * 2.3 * t)); if (rnd() < 0.0012 * I) { const j0 = i, ln = Math.floor(0.012 * SR * (1 + rnd() * 2)), am = 0.12 * (0.4 + rnd()); for (let k = 0; k < ln && j0 + k < N; k++) a[j0 + k] += am * (rnd() * 2 - 1) * Math.exp(-k / ln * 5); } } }
  // ships: rope and timber creaks, water lap
  const creak = (t0, d, amp, f0) => burst(t0, d, (u) => { const f = f0 + 40 * Math.sin(u * 9) + 25 * Math.sin(u * 27); const p = TAU * f * u; return amp * (Math.sign(Math.sin(p)) * 0.4 + 0.6 * Math.sin(p * 1.5)) * Math.sin(Math.PI * u / d); });
  creak(42.4, 0.9, 0.025, 240); creak(46.8, 1.1, 0.022, 200);
  // final: the light swells
  for (const [f, g] of [[146.8, 1], [220, 0.8], [293.7, 0.7], [370, 0.5], [440, 0.4]]) burst(T.fade1 + 0.2, 6.2, (u) => 0.05 * g * Math.sin(TAU * f * u) * Math.min(1, u / 0.9) * Math.exp(-u * 0.32));
  burst(T.fade1 + 0.2, 4, (u) => 0.018 * Math.sin(TAU * 1760 * u + 3 * Math.sin(u * 7)) * Math.min(1, u / 1.2) * Math.exp(-u * 0.9));
  // duck gently under narration
  for (const L of LINES) { const i0 = Math.floor(L.t * SR), i1 = Math.floor((L.t + L.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  // fade out
  for (let i = Math.floor((DUR - 1.5) * SR); i < N; i++) a[i] *= clamp((N - i) / (1.5 * SR), 0, 1);
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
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
  fs.writeFileSync(path.join(OUT, 'lighthouse_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'THE KEEPER (Tower of Hercules) — voice-over cue sheet, 58 s\nDelivery: calm, curious documentary narrator. Warm, unhurried, plain words.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s – ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFacts: Tower of Hercules (A Coruña, Spain) is Roman, nearly 57 m tall today (Britannica). An outer spiral ramp wound round the tower and fuel was likely carried up it; three levels with four chambers each, which may have held supplies or sheltered the keepers; the ramp was lost by the 14th century (A Coruña City Council).\nThe Roman fuel is not documented — "wood" is the likely guess, and the keeper\'s daily routine is an informed reconstruction, not a record.\n';
  fs.writeFileSync(path.join(OUT, 'lighthouse_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'lighthouse_mix_voice.sh'), `#!/bin/sh
# usage: ./lighthouse_mix_voice.sh lighthouse_2d.mp4 my_voice.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[0:a]asplit[bed][bedsc];[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[bed][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
}

// ── CLI ───────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of arg.split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `lighthouse_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, canvas.toBuffer('image/png')); console.log(f); } return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'lighthouse_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const wav = path.join(OUT, 'lighthouse_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `lighthouse_${DEEP ? '2_5d' : '2d'}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(canvas.data())) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
