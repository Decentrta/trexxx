'use strict';
// THE FOG SHIFT — "Then the fog arrived." 56 s, 16:9, Point Reyes fog-signal sequence (same engine/style as lighthouse.js)
//   node fog.js still deep|flat 3,12,30      node fog.js video deep|flat      node fog.js audio | assets
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let createCanvas, GlobalFonts, PNG, RAW;
try { const c = require('@napi-rs/canvas'); createCanvas = c.createCanvas; GlobalFonts = c.GlobalFonts; PNG = cv => cv.toBuffer('image/png'); RAW = cv => cv.data(); }
catch (e1) {
  try { const c = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); createCanvas = c.createCanvas; GlobalFonts = c.GlobalFonts; PNG = cv => cv.toBuffer('image/png'); RAW = cv => cv.data(); }
  catch (e2) {
    const skia = require('skia-canvas');                          // repo fallback (same engine the other shorts render with)
    createCanvas = (w, h) => new skia.Canvas(w, h);
    GlobalFonts = { registerFromPath: (p, alias) => skia.FontLibrary.use(alias, p) };
    PNG = cv => cv.toBufferSync('png'); RAW = cv => cv.toBufferSync('raw');
  }
}
const rig = require('./rig.js');
const { clamp, mulberry32, kfVal, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt } = rig;
for (const fp of [path.join(__dirname, '..', '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf', 'DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']) { try { if (fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CapFont'); break; } } catch (e) {} }
const W = 1920, H = 1080, FPS = 30, DUR = 56, SR = 44100;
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
const BLINKS = [1.1, 3.9, 8.4, 12.2, 16.6, 21.3, 26.1, 31.7, 34.2, 39.9, 41.6, 49.9, 52.4, 54.1];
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
  tg.fillStyle = fill; tg.beginPath(); tg.moveTo(x - 14 * s, y - 12 * s); tg.lineTo(x + 14 * s, y - 12 * s); tg.lineTo(x + 23 * s + (o.windSh || 0) * s, y + 54 * s); tg.quadraticCurveTo(x + (o.windSh || 0) * s * 0.5, y + 61 * s, x - 21 * s + (o.windSh || 0) * s, y + 54 * s); tg.closePath(); tg.fill();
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

// ── facts (NPS-verified: 2 a.m. siren jam 2 Jun 1888, other siren used; 60 mph common / 133 mph record; crawling in wind) ──
// NOT verified: the 140 lb/hour coal figure.  The log says the SOUTH siren got "bunged up" (jammed) and the keeper changed off to the other one — not a broken cog.
const GY = 0, SX = 520;                                  // ground y, station centre x (world px, 1.6 px per cm)
const T = { s2: 7, s3: 15, s3b: 20.4, s4: 29, s5: 43, s6: 48.6 };
const shotAt = t => t < T.s2 ? 1 : t < T.s3 ? 2 : t < T.s4 ? 3 : t < T.s5 ? 4 : t < T.s6 ? 5 : 6;
const LINES = [
  { t: 0.4, max: 2.0, txt: 'Then the fog arrived.' },
  { t: 2.6, max: 4.2, txt: 'A lighthouse beam was useful only if someone could see it.' },
  { t: 7.2, max: 3.5, txt: 'In thick fog, the station needed sound.' },
  { t: 10.9, max: 4.0, txt: 'At Point Reyes, that meant operating a steam-powered fog signal.' },
  { t: 15.3, max: 4.8, txt: 'The boiler consumed approximately 140 pounds of coal every hour.' },
  { t: 20.5, max: 5.0, txt: 'If the fog lasted a full twenty-four hours, simple multiplication gives us 3,360 pounds of coal' },
  { t: 25.6, max: 3.0, txt: '— about 1.68 tons — in a single day.' },
  { t: 29.2, max: 1.8, txt: 'Now add the wind.' },
  { t: 31.1, max: 3.3, txt: 'At Point Reyes, winds of 60 miles per hour are common,' },
  { t: 34.6, max: 3.8, txt: 'and the highest recorded wind speed reached 133 miles per hour.' },
  { t: 38.8, max: 3.9, txt: 'Keepers sometimes moved between buildings on their hands and knees.' },
  { t: 43.2, max: 5.0, txt: 'During one foggy night in June 1888, a siren failed at two in the morning.' },
  { t: 48.8, max: 5.8, txt: 'The keeper switched to the station’s other siren and kept the signal operating.' },
];
// fog-signal blasts: south horn (left) and north horn (right)
const BL = { S: [[11.0, 12.9], [17.6, 19.5], [24.2, 26.1], [30.0, 31.9], [35.9, 37.8], [41.5, 43.2], [43.6, 45.2], [45.55, 45.95], [46.1, 46.4]], N: [[49.8, 51.7], [53.9, 55.8]] };
const JAM_T = 46.5;                                      // south siren jams here
const wind = t => t < T.s2 ? 0.25 : t < T.s3 ? 0.3 : t < T.s4 ? 0.2 : t < T.s5 ? lerp(0.35, 1.0, ramp(t, 29, 38.5)) : t < T.s6 ? 0.6 : 0.5;
const fogD = t => 0.12 + 0.8 * ramp(t, 0.5, 6.8);

// ── camera ─────────────────────────────────────────────────────────────────
const KEEPER_H = 280;
function camAt(t) {
  const s = shotAt(t);
  if (s === 1) { const u = ramp(t, 0, 7); return { z: lerp(0.62, 0.8, u), x: lerp(-520, -330, u), y: -(860 - 540) / lerp(0.62, 0.8, u) }; }
  if (s === 2) { const z = lerp(1.05, 1.3, ramp(t, T.s2, T.s3)); return { z, x: SX - 330, y: -(860 - 540) / z }; }
  if (s === 3) { return { z: 1.3, x: 80, y: -(860 - 540) / 1.3 }; }
  if (s === 4) { const k = kpos(t); return { z: 1.3, x: k.x + 300, y: -(860 - 540) / 1.3 }; }
  if (s === 5) { const z = lerp(1.2, 1.32, ramp(t, T.s5, T.s6)); return { z, x: SX - 10, y: -(860 - 540) / z }; }
  const u = ramp(t, T.s6, DUR), z = lerp(1.32, 1.0, u); return { z, x: lerp(SX - 90, SX - 140, u), y: -(860 - 540) / z };
}
function layer(cam, p) { const pe = DEEP ? p : 1, cx = cam.x * pe, zl = cam.z; return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cam.y) * zl + H / 2 }; }

// ── keeper path, pose, face ─────────────────────────────────────────────────
const CP = 3.4;                                          // one shovel cycle (s of "keeper time")
const tau = t => t < T.s3b ? t - T.s3 : (T.s3b - T.s3) + (t - T.s3b) * 2.2;      // time-lapse x2.2 once the clock starts
const XK3 = [[0, -210], [0.5, -210], [1.4, 150], [1.95, 170], [2.0, 170], [2.9, -210], [3.4, -210]];
const THROW_PH = 1.75;
const THROWS = []; for (let k = 0; k < 12; k++) { const ta = THROW_PH + k * CP; const tt = ta < (T.s3b - T.s3) ? T.s3 + ta : T.s3b + (ta - (T.s3b - T.s3)) / 2.2; if (tt < T.s4) THROWS.push(tt); }
const PICKS = []; for (let k = 0; k < 12; k++) { const ta = 0.3 + k * CP; const tt = ta < (T.s3b - T.s3) ? T.s3 + ta : T.s3b + (ta - (T.s3b - T.s3)) / 2.2; if (tt < T.s4) PICKS.push(tt); }
const S4X0 = SX - 1380;
function x4(t) { const a = Math.min(t, 34.5) - 29, b = clamp(t - 34.5, 0, 4.1), c = Math.max(0, t - 38.6); return S4X0 + 100 * Math.max(0, a) + 60 * b + 40 * Math.min(c, 4.4); }
function kpos(t) {
  const s = shotAt(t);
  if (s === 2) return { x: t < 9.7 ? SX - 790 + (t - 7) * (420 / 2.7) : SX - 370, y: 0, vis: 1, shot: 2 };
  if (s === 3) return { x: kfValSmooth(XK3, tau(t) % CP, -210), y: 0, vis: 1, shot: 3 };
  if (s === 4) return { x: x4(t), y: 0, vis: 1, shot: 4 };
  if (s === 6) return { x: SX - 372, y: 0, vis: 1, shot: 6 };
  return { x: 0, y: 0, vis: 0, shot: s };
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); if (a.shot !== b.shot) { const c = kpos(t), d = a.shot === c.shot ? a : b; return (c.x - d.x) / (a.shot === c.shot ? 0.03 : -0.03); } return (b.x - a.x) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
const CARRY = { Ls: 40, Le: 48, Rs: 42, Re: 48 };
const KF3 = [[0, 'pick', {}], [0.5, 'pick', {}], [0.72, 'walk', { ...CARRY, lean: 0.05 }], [1.3, 'walk', { ...CARRY, lean: 0.05 }], [1.56, 'strike', {}], [2.0, 'strike', {}], [2.22, 'walkL', {}], [2.85, 'walkL', {}], [3.15, 'pick', {}], [3.4, 'pick', {}]];
function keeperPose(t) {
  const s = shotAt(t);
  if (s === 2) { if (t < 9.7) return poseAt([[0, 'walk', { lean: 0.1 }]], 0); const a = ramp(t, 9.8, 10.4), b = ramp(t, 10.9, 11.5); return poseAt([[0, 'stand', {}], [1, 'lever', {}]], 0.0 + a * (1 - b)); }
  if (s === 3) return poseAt(KF3, tau(t) % CP);
  if (s === 4) { if (t > 38.6) return poseAt([[0, 'kneel', { lean: 0.55, headTurn: 0.35, Ls: 34, Le: 66, Rs: 26, Re: 60 }]], 0); const g = ramp(t, 31, 34.5); return poseAt([[0, 'walk', { lean: 0.2 + 0.2 * g, Ls: -22, Le: 34, Rs: 24, Re: 38 }]], 0); }
  if (s === 6) { const a = ramp(t, 49.0, 49.6), b = ramp(t, 50.2, 50.9); return poseAt([[0, 'stand', {}], [1, 'lever', {}]], a * (1 - b)); }
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace(t) {
  const s = shotAt(t), ph = tau(t) % CP;
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0;
  if (s === 3) psi = 2 * (ramp(ph, 2.0, 2.25) - ramp(ph, 2.9, 3.15));
  if (s === 2 && t > 11.6) { pitch = 0.25; gy = -0.4; }
  if (s === 4) { fear = 0.25 * ramp(t, 34, 38); pitch = -0.1 * ramp(t, 34.5, 38.6); }
  if (s === 6) { pitch = 0.18; gy = -0.4; }
  return { psi, pitch, gx, gy, blink: blinkAmt(t), fear, smile: 0 };
}
const KEEP = { skin: '#d8b08a', skinD: '#b58c66', shirt: '#d7b244', shirtD: '#a9872a', pants: '#3a4660', pantsD: '#2a3249', hair: '#2b211b', shoe: '#2a211c', torsoW: 26, legW: 11, armW: 10, hood: 0, skirt: 1, trim: '#8a6a1c', belt: '#3a2a22', cap: '#2d4678', windSh: 0 };

// ── sky, sea, ground, fog ───────────────────────────────────────────────────
function drawSky(ctx, cam, t) {
  const L = layer(cam, 1), hy = clamp(L.sy(-330), -300, H + 300), fd = fogD(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, '#060b1b'); g.addColorStop(0.7, '#17233d'); g.addColorStop(1, lerpHex('#2d4466', '#4a5d7a', fd)); ctx.fillStyle = g; } else ctx.fillStyle = '#16213a';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const a = (1 - fd) * (0.3 + 0.7 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); if (a < 0.02) continue; ctx.fillStyle = `rgba(230,236,255,${a})`; ctx.fillRect(hash(i) * W, hash(i + 50) * Math.max(0, hy - 40), 2.4, 2.4); }
  const mx = 1500 - L.sx(0) * 0.02, my = Math.min(hy - 160, 170);
  if (DEEP) { const gl = ctx.createRadialGradient(mx, my, 6, mx, my, 360); gl.addColorStop(0, `rgba(210,225,255,${0.5 - 0.3 * fd})`); gl.addColorStop(1, 'rgba(210,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(mx - 370, my - 370, 740, 740); }
  ctx.fillStyle = `rgba(232,238,252,${0.95 - 0.5 * fd})`; ctx.beginPath(); ctx.arc(mx, my, 54, 0, 6.283); ctx.fill();
  ctx.fillStyle = `rgba(150,165,195,${0.35 * (1 - 0.5 * fd)})`; for (const [dx, dy, r] of [[-14, -10, 12], [18, 12, 9], [6, -24, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.283); ctx.fill(); }
  // far coast ridge
  ctx.fillStyle = '#1a2538'; ctx.beginPath(); ctx.moveTo(0, hy + 2); for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x, hy - 14 - 40 * (0.5 + 0.5 * Math.sin(x * 0.009 + 1.3) * Math.sin(x * 0.0037 + 0.4))); ctx.lineTo(W + 60, hy + 2); ctx.closePath(); ctx.fill();
  // sea
  if (DEEP) { g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, '#26405e'); g.addColorStop(1, '#09111f'); ctx.fillStyle = g; } else ctx.fillStyle = '#16283f';
  ctx.fillRect(0, hy, W, Math.max(0, H - hy));
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,210,240,0.10)';
  for (let r = 0; r < 14; r++) { const y = hy + 8 + r * r * 3.4 + r * 7; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.03 + t * 1.0 + r * 2.1) * (1.2 + r * 0.3); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const k = i / 22, y = hy + 6 + k * k * 300, w = 8 + k * 110 * hash(i + Math.floor(t * 3)); if (y > H) break; ctx.fillStyle = `rgba(200,220,255,${0.16 * (1 - k) * (1 - 0.5 * fd)})`; ctx.fillRect(mx - w / 2 + (hash(i * 3 + Math.floor(t * 2)) - 0.5) * 50 * k, y, w, 3); } ctx.restore(); }
}
function lerpHex(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
function drawGround(ctx, cam, t) {
  const L = layer(cam, 1), y = L.sy(0); if (y >= H) return;
  let g; if (DEEP) { g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#46553d'); g.addColorStop(0.14, '#2c3a2c'); g.addColorStop(1, '#0e130f'); ctx.fillStyle = g; } else ctx.fillStyle = '#2d3a2d';
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = '#5c6f4a'; ctx.fillRect(0, y - 6 * L.zl, W, 12 * L.zl);                                            // grass lip
  ctx.fillStyle = 'rgba(150,135,100,0.28)'; ctx.fillRect(0, y + 14 * L.zl, W, 20 * L.zl);                            // dirt path
  const w = wind(t);
  ctx.strokeStyle = '#6f8458'; ctx.lineWidth = Math.max(1.5, 2.5 * L.zl); ctx.lineCap = 'round';                      // grass tufts bending in the wind
  for (let i = 0; i < 90; i++) { const wx = Math.floor(cam.x / 2000 + i * 0.0) * 0 + (i * 137.3 % 4400) - 2200 + Math.floor(cam.x / 4400) * 4400, sx = L.sx(wx); if (sx < -20 || sx > W + 20) continue; ctx.beginPath(); for (const o of [-6, 0, 6]) { ctx.moveTo(sx + o * L.zl, y - 5 * L.zl); ctx.quadraticCurveTo(sx + o * L.zl + 3 * w * L.zl, y - 18 * L.zl, sx + o * L.zl + (8 + 16 * w + 4 * Math.sin(t * 5 + i)) * L.zl, y - (22 + 8 * hash(i)) * L.zl); } ctx.stroke(); }
  if (DEEP && L.zl > 0.7) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 24; i++) { const wx = (i * 211.7 % 4400) - 2200 + Math.floor(cam.x / 4400) * 4400, rx = L.sx(wx), ry = y + 50 * L.zl + hash(i + 7) * (H - y - 60), rr = (10 + hash(i + 3) * 28) * L.zl; ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.5, rr * 0.5, 0, 0, 6.283); ctx.fill(); } }
}
function fogLayer(ctx, cam, t, o) {            // soft drifting fog = rows of big radial-gradient blobs (2.5D) or flat translucent ovals (2D)
  const L = layer(cam, o.p), d = fogD(t) * (o.dens == null ? 1 : o.dens), wv = wind(t), span = 4600;
  for (let i = 0; i < o.n; i++) {
    const drift = t * (o.sp + 260 * wv * o.p), wx = ((hash(o.seed + i) * span + drift) % span + span) % span - span / 2 + Math.round(cam.x * (o.p) / span) * span;
    const sx = L.sx(wx), sy = L.sy(o.y + (hash(o.seed + i * 3.1) - 0.5) * o.h), rx = (o.rx0 + hash(o.seed + i * 7.7) * o.rx1) * L.zl, ry = rx * o.sq; if (sx + rx < 0 || sx - rx > W) continue;
    const a = o.a * d * (0.6 + 0.4 * hash(o.seed + i * 5.3));
    if (DEEP) { ctx.save(); ctx.translate(sx, sy); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${o.c},${a})`); g.addColorStop(0.55, `rgba(${o.c},${a * 0.55})`); g.addColorStop(1, `rgba(${o.c},0)`); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx); ctx.restore(); }
    else { ctx.fillStyle = `rgba(${o.c},${a * 0.5})`; ctx.beginPath(); ctx.ellipse(sx, sy, rx * 0.8, ry * 0.8, 0, 0, 6.283); ctx.fill(); }
  }
}
const FOGB = [{ p: 0.3, y: -360, h: 90, n: 12, sp: 10, rx0: 380, rx1: 420, sq: 0.18, a: 0.8, c: '150,170,200', seed: 1 }, { p: 0.6, y: -250, h: 150, n: 12, sp: 18, rx0: 360, rx1: 440, sq: 0.2, a: 0.85, c: '165,183,210', seed: 2 }];
const FOGF = [{ p: 1.0, y: -40, h: 160, n: 14, sp: 30, rx0: 320, rx1: 420, sq: 0.2, a: 0.6, c: '170,188,214', seed: 3 }];
const FOGX = [{ p: 1.35, y: -20, h: 200, n: 9, sp: 60, rx0: 380, rx1: 480, sq: 0.24, a: 0.36, c: '185,200,225', seed: 4 }];
function windStreaks(ctx, t, amt) {
  if (amt < 0.3) return; ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const sp = 1700 + 1900 * hash(i + 2), len = 160 + 380 * hash(i + 3), x = ((hash(i) * (W + 900) + t * sp) % (W + 900)) - 450, y = 40 + hash(i + 5) * 840; ctx.strokeStyle = `rgba(215,228,250,${(0.07 + 0.16 * hash(i + 9)) * amt})`; ctx.lineWidth = 1.5 + 2 * hash(i + 4); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + 6 * Math.sin(t * 3 + i)); ctx.stroke(); }
  ctx.restore();
}

// ── lighthouse tower + beam (shot 1) ────────────────────────────────────────
const TWX = -430, TWH = 1250, LANT = { x: TWX, y: -TWH - 110 };
function drawTower(ctx, cam, t) {
  const L = layer(cam, 1), z = L.zl, S = L.sx, Y = L.sy, bw = 150, tw = 105, yb = 0, yt = -TWH;
  if (S(TWX + 260) < 0 || S(TWX - 260) > W) return;
  ctx.save(); ctx.globalAlpha = clamp(1 - 0.78 * fogD(t), 0.18, 1);
  const body = (x0, x1, y0, y1, c0, c1, c2) => { let f = c1; if (DEEP) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, c0); g.addColorStop(0.5, c1); g.addColorStop(1, c2); f = g; } ctx.fillStyle = f; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); };
  // tapered tower
  let f = '#9c98a0'; if (DEEP) { const g = ctx.createLinearGradient(S(TWX - bw), 0, S(TWX + bw), 0); g.addColorStop(0, '#d9d6d8'); g.addColorStop(0.55, '#a9a6ae'); g.addColorStop(1, '#595b6a'); f = g; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(S(TWX - bw), Y(yb)); ctx.lineTo(S(TWX + bw), Y(yb)); ctx.lineTo(S(TWX + tw), Y(yt)); ctx.lineTo(S(TWX - tw), Y(yt)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,60,0.25)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let k = 1; k < 25; k++) { const wy = -k * 50, hw = lerp(bw, tw, k * 50 / TWH); ctx.moveTo(S(TWX - hw), Y(wy)); ctx.lineTo(S(TWX + hw), Y(wy)); } ctx.stroke();
  ctx.fillStyle = '#2a2d3b'; ctx.fillRect(S(TWX - bw - 10), Y(-60), (2 * bw + 20) * z, 60 * z);                                // plinth
  for (const [wy, ww] of [[-300, 38], [-640, 32], [-980, 28]]) { ctx.fillStyle = '#10131f'; ctx.fillRect(S(TWX - ww / 2), Y(wy - 80), ww * z, 80 * z); ctx.fillStyle = 'rgba(255,200,110,0.35)'; ctx.fillRect(S(TWX - ww / 2 + 5), Y(wy - 72), (ww - 10) * z, 64 * z); }
  ctx.fillStyle = '#7b2f2f'; for (const wy of [-420, -840]) { const hw = lerp(bw, tw, -wy / TWH); ctx.beginPath(); ctx.moveTo(S(TWX - hw), Y(wy)); ctx.lineTo(S(TWX + hw), Y(wy)); ctx.lineTo(S(TWX + hw - 4), Y(wy - 90)); ctx.lineTo(S(TWX - hw + 4), Y(wy - 90)); ctx.closePath(); ctx.fill(); }   // red bands
  // gallery + rail
  ctx.fillStyle = '#2b2e3d'; ctx.fillRect(S(TWX - 150), Y(yt - 12), 300 * z, 20 * z);
  ctx.strokeStyle = '#2b2e3d'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.moveTo(S(TWX - 150), Y(yt - 50)); ctx.lineTo(S(TWX + 150), Y(yt - 50)); for (let x = -150; x <= 150; x += 30) { ctx.moveTo(S(TWX + x), Y(yt - 12)); ctx.lineTo(S(TWX + x), Y(yt - 50)); } ctx.stroke();
  // lantern room: glass box, mullions, dome
  const lx0 = TWX - 85, lx1 = TWX + 85, ly0 = yt - 50, ly1 = yt - 190; const pulse = 0.5 + 0.5 * Math.cos(beamAng(t));
  ctx.fillStyle = `rgb(${200 + 55 * pulse | 0},${160 + 60 * pulse | 0},${80 + 40 * pulse | 0})`; ctx.fillRect(S(lx0), Y(ly1), (lx1 - lx0) * z, (ly0 - ly1) * z);
  ctx.strokeStyle = '#20222f'; ctx.lineWidth = Math.max(2, 5 * z); ctx.strokeRect(S(lx0), Y(ly1), (lx1 - lx0) * z, (ly0 - ly1) * z); ctx.beginPath(); for (const x of [-42, 0, 42]) { ctx.moveTo(S(TWX + x), Y(ly1)); ctx.lineTo(S(TWX + x), Y(ly0)); } ctx.stroke();
  ctx.fillStyle = '#5b2530'; ctx.beginPath(); ctx.moveTo(S(lx0 - 14), Y(ly1)); ctx.lineTo(S(lx1 + 14), Y(ly1)); ctx.quadraticCurveTo(S(TWX), Y(ly1 - 120), S(TWX), Y(ly1 - 105)); ctx.quadraticCurveTo(S(TWX), Y(ly1 - 120), S(lx0 - 14), Y(ly1)); ctx.fill();
  ctx.fillStyle = '#2b2e3d'; ctx.beginPath(); ctx.arc(S(TWX), Y(ly1 - 112), 9 * z, 0, 6.283); ctx.fill();
  ctx.restore();
}
const beamAng = t => t * 1.15;
function drawBeam(ctx, cam, t) {
  const L = layer(cam, 1), x = L.sx(LANT.x), y = L.sy(-TWH - 120), c = Math.cos(beamAng(t)), vis = 1 - fogD(t) * 0.88; if (x < -2500 || x > W + 2500) return;
  const len = 2200 * L.zl * Math.abs(c), wd = (60 + 140 * (1 - Math.abs(c))) * L.zl;
  ctx.save(); if (DEEP) ctx.globalCompositeOperation = 'lighter';
  for (const dir of [1, -1]) {
    const ex = x + dir * len * Math.sign(c || 1); let g; if (DEEP) { g = ctx.createLinearGradient(x, y, ex, y); g.addColorStop(0, `rgba(255,236,170,${0.55 * vis})`); g.addColorStop(1, 'rgba(255,236,170,0)'); } else g = `rgba(255,236,170,${0.25 * vis})`;
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 10 * L.zl); ctx.lineTo(ex, y - wd * 1.6); ctx.lineTo(ex, y + wd * 1.6); ctx.lineTo(x, y + 10 * L.zl); ctx.closePath(); ctx.fill();
  }
  if (DEEP) { const r = (240 + 160 * (1 - Math.abs(c))) * L.zl, g = ctx.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, `rgba(255,230,160,${(0.35 + 0.4 * (1 - Math.abs(c))) * (0.4 + 0.6 * vis)})`); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.restore();
}

// ── generic helpers ────────────────────────────────────────────────────────
function drawFire(ctx, L, x, y, I, t, sc) {                // three-layer teardrop flame, additive in 2.5D
  if (I < 0.02) return; const sx = L.sx(x), sy = L.sy(y), fl = (a, b) => 0.5 + 0.5 * Math.sin(t * a + b), sz = (sc || 1) * L.zl;
  const h = (170 + 70 * fl(11, 0) + 34 * fl(23, 1)) * I * sz, w = (100 + 16 * fl(9, 2)) * I * sz, sw = 14 * Math.sin(t * 7) * sz;
  const drop = (cx, cy, ww, hh, sway) => { ctx.beginPath(); ctx.moveTo(cx - ww, cy); ctx.bezierCurveTo(cx - ww * 1.1, cy - hh * 0.35, cx - ww * 0.3 + sway, cy - hh * 0.7, cx + sway, cy - hh); ctx.bezierCurveTo(cx + ww * 0.3 + sway, cy - hh * 0.7, cx + ww * 1.1, cy - hh * 0.35, cx + ww, cy); ctx.closePath(); };
  ctx.save();
  if (DEEP) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [k, c] of [[1, 'rgba(255,100,28,0.8)'], [0.72, 'rgba(255,168,48,0.85)'], [0.44, 'rgba(255,236,170,0.95)']]) { ctx.fillStyle = c; drop(sx, sy, w * k, h * k, sw * k); ctx.fill(); }
    for (let i = 0; i < 14; i++) { const ph = hash(i * 7.1), age = (t * 0.9 + ph) % 1, px = sx + (hash(i * 3.3) - 0.5) * 120 * sz + Math.sin(age * 6 + ph * 9) * 30 * sz * age, py = sy - 20 * sz - age * 420 * sz * I; ctx.fillStyle = `rgba(255,${190 + 40 * age | 0},100,${(1 - age) * I})`; ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, 4 * sz * (1 - age)), 0, 6.283); ctx.fill(); }
  } else { ctx.fillStyle = '#e8541c'; drop(sx, sy, w, h, sw); ctx.fill(); ctx.fillStyle = '#f6a21e'; drop(sx, sy, w * 0.7, h * 0.72, sw * 0.7); ctx.fill(); ctx.fillStyle = '#ffe27a'; drop(sx, sy, w * 0.42, h * 0.44, sw * 0.4); ctx.fill(); }
  ctx.restore();
}
function glow(ctx, x, y, r, rgb, a) { if (!DEEP) { ctx.fillStyle = `rgba(${rgb},${a * 0.35})`; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.283); ctx.fill(); return; } ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); }
function Lline(ctx, L, x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w * L.zl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L.sx(x0), L.sy(y0)); ctx.lineTo(L.sx(x1), L.sy(y1)); ctx.stroke(); }
function hgrad(ctx, x0, x1, stops, flat) { if (!DEEP) return flat; const g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function vgrad(ctx, y0, y1, stops, flat) { if (!DEEP) return flat; const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }

// ── fog-signal horns, sound rings, smoke ───────────────────────────────────
const HORN = { S: -130, N: 110 };                          // x offset from station centre
function hornAmp(id, t) { let a = 0; for (const [b0, b1] of BL[id]) a = Math.max(a, ramp(t, b0, b0 + 0.12) * (1 - ramp(t, b1 - 0.1, b1 + 0.1))); return a; }
function hornGeom(hx, hy) { const dir = -0.42, T0 = [hx + 30, hy - 36], M = [T0[0] + Math.cos(dir) * 165, T0[1] + Math.sin(dir) * 165]; return { dir, T0, M }; }
function drawHorn(ctx, L, id, t, roofY) {
  const S = L.sx, Y = L.sy, z = L.zl, hx = SX + HORN[id], dead = id === 'S' && t >= JAM_T, sputter = id === 'S' && t > 45.4 && t < JAM_T;
  const jx = sputter ? Math.sin(t * 80) * 3 : 0, jy = sputter ? Math.cos(t * 67) * 2 : 0, g = hornGeom(hx + jx, roofY + jy), amp = hornAmp(id, t);
  const nx = -Math.sin(g.dir), ny = Math.cos(g.dir);
  const brass = dead ? ['#4c4a47', '#7b7770', '#33322f'] : ['#8a6422', '#e8c466', '#5a3f14'];
  // housing + flange + pipe
  ctx.fillStyle = vgrad(ctx, Y(roofY - 56), Y(roofY), ['#7d8798', '#4b5463', '#2f3643'], '#4b5463'); ctx.fillRect(S(hx + jx - 40), Y(roofY + jy - 56), 80 * z, 56 * z);
  ctx.fillStyle = '#2a303b'; ctx.fillRect(S(hx + jx - 48), Y(roofY + jy - 8), 96 * z, 12 * z);
  ctx.fillStyle = '#9aa5b6'; for (const dx of [-30, 0, 30]) { ctx.beginPath(); ctx.arc(S(hx + jx + dx), Y(roofY + jy - 28), 3.2 * z, 0, 6.283); ctx.fill(); }   // rivets
  // horn bell
  const P = (c, off, w) => [S(c[0] + nx * w * off), Y(c[1] + ny * w * off)];
  const a0 = P(g.T0, -1, 11), a1 = P(g.T0, 1, 11), b0 = P(g.M, 1, 40), b1 = P(g.M, -1, 40);
  let f = brass[1]; if (DEEP) { const gr = ctx.createLinearGradient(S(g.T0[0] - nx * 40), Y(g.T0[1] - ny * 40), S(g.T0[0] + nx * 40), Y(g.T0[1] + ny * 40)); gr.addColorStop(0, brass[0]); gr.addColorStop(0.35, brass[1]); gr.addColorStop(1, brass[2]); f = gr; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b1[0], b1[1]); ctx.lineTo(b0[0], b0[1]); ctx.lineTo(a1[0], a1[1]); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,8,0.5)'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,190,0.35)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); const h0 = P(g.T0, -0.5, 11), h1 = P(g.M, -0.5, 40); ctx.moveTo(h0[0], h0[1]); ctx.lineTo(h1[0], h1[1]); ctx.stroke();
  ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.ellipse(S(g.M[0]), Y(g.M[1]), 10 * z, 40 * z, g.dir, 0, 6.283); ctx.fill();                       // dark mouth
  ctx.strokeStyle = brass[1]; ctx.lineWidth = Math.max(2, 5 * z); ctx.stroke();
  if (amp > 0.02 && DEEP) glow(ctx, S(g.M[0]), Y(g.M[1]), 150 * z, '255,230,170', 0.2 * amp);
  // sound rings
  for (const [b0t, b1t] of BL[id]) for (let k = 0; b0t + k * 0.3 < b1t; k++) {
    const age = t - (b0t + k * 0.3); if (age < 0 || age > 1.9 || (dead && b0t > JAM_T)) continue; const u = age / 1.9, r = (40 + age * 520) * z;
    ctx.strokeStyle = `rgba(235,244,255,${0.5 * Math.pow(1 - u, 1.3)})`; ctx.lineWidth = Math.max(1.5, (7 - 5 * u) * z); ctx.beginPath(); ctx.arc(S(g.M[0]), Y(g.M[1]), r, g.dir - 0.75, g.dir + 0.75); ctx.stroke();
  }
  // steam: jets while sputtering, a sad leak when dead
  const steam = sputter ? 1 : dead ? 0.7 * (1 - ramp(t, JAM_T + 1.5, JAM_T + 6)) + 0.12 : 0;
  if (steam > 0.02) for (let i = 0; i < 10; i++) { const age = ((t * 0.9 + hash(i * 3.7)) % 1), px = S(hx + jx + 20) + (age * (90 + wind(t) * 260) + (hash(i) - 0.5) * 20) * z, py = Y(roofY - 56) - age * 170 * z, r = (10 + 46 * age) * z; ctx.fillStyle = `rgba(235,240,248,${0.4 * steam * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.283); ctx.fill(); }
}
function drawSmoke(ctx, L, t, x, y, k) {
  const wv = wind(t);
  for (let i = 0; i < 14; i++) { const age = ((t / 3.4 + i / 14) % 1), px = L.sx(x + age * (90 + 520 * wv) + 14 * Math.sin(age * 9 + i)), py = L.sy(y - age * 330), r = (16 + 80 * age) * L.zl; if (DEEP) { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(185,195,212,${0.4 * k * (1 - age)})`); g.addColorStop(1, 'rgba(185,195,212,0)'); ctx.fillStyle = g; ctx.fillRect(px - r, py - r, 2 * r, 2 * r); } else { ctx.fillStyle = `rgba(190,200,215,${0.3 * k * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r * 0.7, 0, 6.283); ctx.fill(); } }
}
function leverAng(t) { const a = ramp(t, 10.0, 10.9) * (1 - ramp(t, 11.0, 11.01)), b = ramp(t, 49.0, 49.9); const k = t < 20 ? ramp(t, 10.0, 10.9) : ramp(t, 49.0, 49.9); return lerp(-1.35, 0.5, k) + 0 * (a + b); }

// ── the fog-signal station (exterior) ──────────────────────────────────────
function drawStation(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, X = SX; if (S(X + 760) < 0 || S(X - 760) > W) return;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(S(x), Y(y), w * z, h * z); };
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(S(X), Y(6), 360 * z, 22 * z, 0, 0, 6.283); ctx.fill();                       // contact shadow
  // foundation stones
  R(X - 300, -34, 600, 34, '#59606b'); ctx.strokeStyle = 'rgba(15,20,30,0.45)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let x = -300; x < 300; x += 62) { ctx.moveTo(S(X + x), Y(-34)); ctx.lineTo(S(X + x), Y(0)); } ctx.moveTo(S(X - 300), Y(-17)); ctx.lineTo(S(X + 300), Y(-17)); ctx.stroke();
  // wall: wood cladding
  ctx.fillStyle = hgrad(ctx, S(X - 290), S(X + 290), ['#6b5a46', '#86705a', '#6b5a46'], '#7a6650'); ctx.fillRect(S(X - 290), Y(-240), 580 * z, 206 * z);
  ctx.strokeStyle = 'rgba(25,18,10,0.38)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -240; y < -34; y += 26) { ctx.moveTo(S(X - 290), Y(y)); ctx.lineTo(S(X + 290), Y(y)); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,0.07)'; ctx.beginPath(); for (let y = -238; y < -34; y += 26) { ctx.moveTo(S(X - 290), Y(y + 3)); ctx.lineTo(S(X + 290), Y(y + 3)); } ctx.stroke();
  R(X - 300, -244, 14, 212, '#3b3128'); R(X + 286, -244, 14, 212, '#3b3128');                                                                         // corner boards
  // doorway (left), open double door, warm furnace light inside
  R(X - 252, -214, 124, 214, '#120e0b'); if (DEEP) { const g = ctx.createLinearGradient(0, Y(-214), 0, Y(0)); g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(1, 'rgba(255,150,70,0.55)'); ctx.fillStyle = g; ctx.fillRect(S(X - 252), Y(-214), 124 * z, 214 * z); } else R(X - 252, -90, 124, 90, 'rgba(255,140,60,0.4)');
  ctx.fillStyle = '#4a3a2c'; ctx.beginPath(); ctx.moveTo(S(X - 252), Y(-214)); ctx.lineTo(S(X - 300), Y(-205)); ctx.lineTo(S(X - 300), Y(-4)); ctx.lineTo(S(X - 252), Y(0)); ctx.closePath(); ctx.fill();   // door leaf
  ctx.beginPath(); ctx.moveTo(S(X - 128), Y(-214)); ctx.lineTo(S(X - 90), Y(-205)); ctx.lineTo(S(X - 90), Y(-4)); ctx.lineTo(S(X - 128), Y(0)); ctx.closePath(); ctx.fill();
  R(X - 262, -224, 144, 12, '#2c231b'); R(X - 262, -224, 144, 3, 'rgba(255,230,190,0.18)');                                                                // lintel
  R(X - 262, 0, 0, 0, '#000'); R(X - 262, -14, 144, 14, '#6b7380'); R(X - 238, -28, 96, 14, '#7c8492');
  // windows (warm lamplight inside, flickering with the fire)
  for (const wx of [X - 60, X + 120]) {
    R(wx, -196, 96, 74, '#241d14');
    const flick = 0.5 + 0.5 * Math.sin(t * 6.3 + wx);
    ctx.fillStyle = `rgba(255,168,74,${0.42 + 0.16 * flick})`; ctx.fillRect(S(wx + 6), Y(-190), 84 * z, 62 * z);
    ctx.strokeStyle = '#241d14'; ctx.lineWidth = Math.max(1, 4 * z); ctx.beginPath(); ctx.moveTo(S(wx + 48), Y(-190)); ctx.lineTo(S(wx + 48), Y(-128)); ctx.moveTo(S(wx + 6), Y(-159)); ctx.lineTo(S(wx + 90), Y(-159)); ctx.stroke();
    ctx.strokeStyle = '#3b3128'; ctx.lineWidth = Math.max(1, 5 * z); ctx.strokeRect(S(wx), Y(-196), 96 * z, 74 * z);
  }
  // roof + fascia
  R(X - 312, -278, 624, 36, '#2a2320'); R(X - 312, -246, 624, 6, 'rgba(255,230,190,0.06)');
  // chimney + cap + brick courses
  R(X + 286, -440, 62, 166, '#4a3a30');
  for (let cy = -424; cy < -280; cy += 30) R(X + 286, cy, 62, 3, '#33281f');
  R(X + 278, -452, 78, 14, '#241d18');
  // the two sirens on the roof
  drawHorn(ctx, L, 'S', t, -278);
  drawHorn(ctx, L, 'N', t, -278);
  // lever stand by the left corner (the keeper pulls this to change sirens)
  ctx.fillStyle = '#2a2f3a'; ctx.fillRect(S(SX - 308), Y(-80), 14 * z, 80 * z);
  ctx.save(); ctx.translate(S(SX - 301), Y(-80)); ctx.rotate(leverAng(t)); ctx.strokeStyle = '#5a6272'; ctx.lineWidth = Math.max(2, 6 * z); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -62 * z); ctx.stroke(); ctx.fillStyle = '#8a3030'; ctx.beginPath(); ctx.arc(0, -62 * z, 6.5 * z, 0, 6.283); ctx.fill(); ctx.restore();
  // roof-mounted sign board
  R(X - 80, -322, 144, 34, '#33291d'); ctx.strokeStyle = '#57452f'; ctx.lineWidth = Math.max(1, 2 * z); ctx.strokeRect(S(X - 80), Y(-322), 144 * z, 34 * z);
  ctx.save(); ctx.translate(S(X - 8), Y(-305)); ctx.scale(z, z); ctx.fillStyle = '#cfc2a4'; ctx.font = 'bold 17px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FOG SIGNAL', 0, 0); ctx.restore();
  // lamp over the door
  glow(ctx, S(X - 190), Y(-238), 70 * z, '255,190,110', 0.4);
  ctx.fillStyle = '#1a140e'; ctx.beginPath(); ctx.arc(S(X - 190), Y(-240), 7 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = `rgba(255,200,120,${0.7 + 0.12 * Math.sin(t * 5.1)})`; ctx.beginPath(); ctx.arc(S(X - 190), Y(-240), 4 * z, 0, 6.283); ctx.fill();
}

// ── boiler-room interior (shot 3) ──────────────────────────────────────────
function fireI3(t) { let I = 0.78 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 3.1); for (const tt of THROWS) if (t > tt && t < tt + 0.6) I += 0.35 * (1 - (t - tt) / 0.6); return I; }
function drawLumps(ctx, L) {                             // the coal pile the keeper shovels from
  const P0 = [[-330, 0], [-300, -60], [-250, -104], [-180, -118], [-120, -96], [-70, -52], [-40, 0]];
  ctx.fillStyle = DEEP ? '#14171d' : '#101318'; ctx.beginPath(); P0.forEach((p, i) => { const x = L.sx(p[0]), y = L.sy(p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill();
  const r = mulberry32(9);
  for (let i = 0; i < 18; i++) {
    const lx = -315 + r() * 265, hh = Math.max(0, 1 - Math.pow((lx + 185) / 150, 2)), ly = -8 - r() * 100 * hh, rr = (6 + r() * 12) * L.zl;
    ctx.fillStyle = r() < 0.5 ? '#1d2129' : '#0c0f14'; ctx.beginPath(); ctx.ellipse(L.sx(lx), L.sy(ly), rr * 1.4, rr, 0, 0, 6.283); ctx.fill();
    if (DEEP) { ctx.fillStyle = 'rgba(160,175,200,0.14)'; ctx.beginPath(); ctx.ellipse(L.sx(lx) - rr * 0.4, L.sy(ly) - rr * 0.5, rr * 0.5, rr * 0.3, 0, 0, 6.283); ctx.fill(); }
  }
}
function drawInterior(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl, R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(S(x), Y(y), w * z, h * z); };
  // back wall: vertical planks + beams
  ctx.fillStyle = vgrad(ctx, Y(-580), Y(0), ['#181209', '#241b11', '#191209'], '#20180f'); ctx.fillRect(S(-720), Y(-580), 1640 * z, 580 * z);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let x = -720; x < 920; x += 46) { ctx.moveTo(S(x), Y(-580)); ctx.lineTo(S(x), Y(0)); }
  for (const by of [-110, -260, -410, -540]) { ctx.moveTo(S(-720), Y(by)); ctx.lineTo(S(920), Y(by)); } ctx.stroke();
  // high window: fog drifting past outside
  ctx.fillStyle = '#0d0c12'; ctx.fillRect(S(-560), Y(-520), 170 * z, 120 * z);
  ctx.save(); ctx.beginPath(); ctx.rect(S(-554), Y(-514), 158 * z, 108 * z); ctx.clip();
  const wv = wind(t);
  for (let i = 0; i < 4; i++) { const px = S(-554) + ((((t * (40 + 90 * wv) + i * 110) % 240) + 240) % 240 - 50) * z; ctx.fillStyle = `rgba(185,200,225,${0.3 + 0.1 * i})`; ctx.beginPath(); ctx.ellipse(px, Y(-462), 76 * z, 32 * z, 0, 0, 6.283); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = '#0b0906'; ctx.lineWidth = Math.max(2, 6 * z); ctx.strokeRect(S(-560), Y(-520), 170 * z, 120 * z);
  ctx.beginPath(); ctx.moveTo(S(-475), Y(-520)); ctx.lineTo(S(-475), Y(-400)); ctx.moveTo(S(-560), Y(-460)); ctx.lineTo(S(-390), Y(-460)); ctx.stroke();
  // steam pipe along the wall, with flanges
  R(-720, -556, 760, 18, '#39414f'); for (const fx of [-560, -380, -200]) R(fx, -560, 22, 26, '#2b323d');
  // the boiler: riveted shell, steam dome, firebox with the fire inside
  let bf = '#4c5563'; if (DEEP) { const g = ctx.createLinearGradient(S(60), 0, S(340), 0); g.addColorStop(0, '#39414d'); g.addColorStop(0.45, '#5d6878'); g.addColorStop(1, '#2c333e'); bf = g; }
  ctx.fillStyle = bf; ctx.beginPath(); ctx.moveTo(S(60), Y(0)); ctx.lineTo(S(60), Y(-400)); ctx.quadraticCurveTo(S(60), Y(-470), S(130), Y(-470)); ctx.lineTo(S(270), Y(-470)); ctx.quadraticCurveTo(S(340), Y(-470), S(340), Y(-400)); ctx.lineTo(S(340), Y(0)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#39414d'; ctx.beginPath(); ctx.ellipse(S(200), Y(-470), 60 * z, 34 * z, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(210,220,235,0.16)';
  for (let ry = -80; ry > -450; ry -= 62) for (let rx = 84; rx < 336; rx += 44) { ctx.beginPath(); ctx.arc(S(rx), Y(ry), 2.6 * z, 0, 6.283); ctx.fill(); }
  R(140, -506, 120, 26, '#2b323d');                                                                      // steam pipe off the dome
  // firebox opening + fire (clipped)
  ctx.fillStyle = '#0a0805'; ctx.fillRect(S(150), Y(-200), 104 * z, 130 * z);
  ctx.save(); ctx.beginPath(); ctx.rect(S(150), Y(-200), 104 * z, 130 * z); ctx.clip();
  drawFire(ctx, L, 202, -75, fireI3(t), t, 0.42);
  ctx.restore();
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(96), Y(-206), 40 * z, 140 * z); ctx.strokeStyle = '#15100b'; ctx.lineWidth = Math.max(1, 2 * z); ctx.strokeRect(S(96), Y(-206), 40 * z, 140 * z);   // door leaf swung open
  ctx.strokeStyle = '#0d0a07'; ctx.lineWidth = Math.max(2, 5 * z); ctx.strokeRect(S(150), Y(-200), 104 * z, 130 * z);
  R(140, -64, 132, 14, '#1a140d');                                                                       // ash sill
  // pressure gauge with a twitching needle
  ctx.fillStyle = '#c8b98a'; ctx.beginPath(); ctx.arc(S(290), Y(-330), 24 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#20180f'; ctx.lineWidth = Math.max(1, 3 * z); ctx.stroke();
  const na = -2.4 + 1.9 * (0.5 + 0.5 * Math.sin(t * 0.9)) + 0.06 * Math.sin(t * 9);
  ctx.strokeStyle = '#7a2020'; ctx.lineWidth = Math.max(1.5, 2.5 * z); ctx.beginPath(); ctx.moveTo(S(290), Y(-330)); ctx.lineTo(S(290 + Math.cos(na) * 17), Y(-330 + Math.sin(na) * 17)); ctx.stroke();
  // coal pile + plank floor
  drawLumps(ctx, L);
  ctx.fillStyle = '#120d08'; ctx.fillRect(S(-720), Y(0), 1640 * z, H);
  ctx.strokeStyle = 'rgba(255,220,170,0.05)'; ctx.lineWidth = Math.max(1, 3 * z); ctx.beginPath(); for (let x = -720; x < 920; x += 120) { ctx.moveTo(S(x), Y(4)); ctx.lineTo(S(x + 60), Y(40)); } ctx.stroke();
}
function drawShovel(ctx, L, t, d) {                      // shaft from the keeper's hand to a blade that follows the cycle
  const ph = tau(t) % CP, inFire = ph > 1.45 && ph < 2.35;
  const kfb = [[0, -175], [0.5, -140], [0.72, -40], [1.3, 110], [1.56, 175], [2.0, 185], [2.22, 40], [2.85, -110], [3.4, -175]];
  const bx = inFire ? 200 : kfValSmooth(kfb, ph, -175);
  const by = inFire ? -100 : (ph > 0.6 && ph < 1.45 ? -150 + 40 * Math.sin(ph * 6) : -20);
  ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = Math.max(2, 5 * L.zl); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L.sx(d.handR[0]), L.sy(d.handR[1])); ctx.lineTo(L.sx(bx), L.sy(by - 34)); ctx.stroke();
  ctx.fillStyle = '#5a616c'; ctx.beginPath(); ctx.moveTo(L.sx(bx - 12), L.sy(by - 34)); ctx.lineTo(L.sx(bx + 12), L.sy(by - 34)); ctx.lineTo(L.sx(bx + 7), L.sy(by)); ctx.lineTo(L.sx(bx - 7), L.sy(by)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#23272e'; ctx.lineWidth = Math.max(1, 1.5 * L.zl); ctx.stroke();
}
function drawKeeper(ctx, cam, t) {
  const kp = kpos(t); if (!kp.vis) return null;
  const L = layer(cam, 1), s = shotAt(t), crawl = s === 4 && t > 38.6;
  const d = drawPerson(ctx, L, { x: kp.x, y: kp.y, pose: keeperPose(t), face: keeperFace(t), o: KEEP, t, speed: kspeed(t), vx: kspeed(t), gaitPh: gaitPhAt(GP, t), noStep: crawl, seed: 5 });
  if (s === 3) drawShovel(ctx, L, t, d);
  return d;
}

// ── HUD, layout guard, captions ─────────────────────────────────────────────
const RECTS = [];
function claim(x, y, w, h, tag) {                        // overlays may never overlap each other or the caption zone
  if (y + h > 872) throw new Error('overlay enters caption zone: ' + tag);
  for (const r of RECTS) if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) throw new Error('overlay overlap: ' + tag + ' vs ' + r.tag);
  RECTS.push({ x, y, w, h, tag });
}
function outlined(ctx, txt, x, y, size, align) {
  ctx.save(); ctx.font = 'bold ' + size + 'px CapFont'; ctx.textAlign = align || 'left'; ctx.textBaseline = 'top';
  const w = ctx.measureText(txt).width;
  claim(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y - size * 0.25, w, size * 1.4, txt);
  ctx.lineJoin = 'round'; ctx.lineWidth = size / 4.5; ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.strokeText(txt, x, y); ctx.fillStyle = '#e9eef8'; ctx.fillText(txt, x, y);
  ctx.restore();
}
function drawClock(ctx, t) {                             // shot 3: the time-lapse dial
  const cx = W / 2, cy = 104, r = 44, e = Math.max(0, t - T.s3) * 2.2;
  ctx.save();
  claim(cx - r - 14, cy - r - 14, 2 * (r + 14), 2 * (r + 14) + 30, 'clock');
  ctx.fillStyle = 'rgba(8,10,16,0.82)'; ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8fa0c0'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(233,238,248,0.8)'; ctx.lineWidth = 2;
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke(); }
  const aH = -Math.PI / 2 + e * 0.35, aM = -Math.PI / 2 + e * 3.4;
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(aH) * r * 0.5, cy + Math.sin(aH) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(aM) * r * 0.8, cy + Math.sin(aM) * r * 0.8); ctx.stroke();
  ctx.fillStyle = '#e9eef8'; ctx.font = 'bold 19px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('TIME-LAPSE ×2.2', cx, cy + r + 16);
  ctx.restore();
}
function overlays(ctx, t) {
  const s = shotAt(t);
  if (s === 3) drawClock(ctx, t);
  if (s === 2 && t > 7.6 && t < 10.5) outlined(ctx, 'FOG-SIGNAL BUILDING', 60, 56, 30);
  if (s === 5 && t > JAM_T + 0.3) outlined(ctx, '2 A.M., 2 JUNE 1888 — SOUTH SIREN JAMS', 60, 56, 32);
}
function wrap(ctx, txt, maxW) { const ws = txt.split(' '), out = []; let cur = ''; for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; } out.push(cur); return out; }
function captions(ctx, t) {
  for (const c of LINES) {
    if (t < c.t || t >= c.t + c.max) continue;
    const a = clamp(Math.min((t - c.t) / 0.12, (c.t + c.max - t) / 0.18), 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 56px CapFont';
    const ls = wrap(ctx, c.txt, 1420), y0 = 968 - (ls.length - 1) * 62;
    ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(ln, W / 2, y0 + i * 62); ctx.fillStyle = '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 62); });
    ctx.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────
function drawBg(ctx, cam, t) { drawSky(ctx, cam, t); }
function renderFrame(ctx, t) {
  const s = shotAt(t), cam = camAt(t), L = layer(cam, 1);
  ctx.fillStyle = s === 3 ? '#0a0705' : '#04060c'; ctx.fillRect(0, 0, W, H);
  if (s === 3) {
    drawInterior(ctx, L, t);
    drawKeeper(ctx, cam, t);
    const I = fireI3(t);
    glow(ctx, L.sx(202), L.sy(-120), 280 * L.zl, '255,150,60', 0.3 * I);
    ctx.fillStyle = `rgba(255,140,60,${0.05 * I})`; ctx.fillRect(0, 0, W, H);
  } else {
    drawBg(ctx, cam, t);
    if (s === 1) { drawBeam(ctx, cam, t); drawTower(ctx, cam, t); }
    drawGround(ctx, cam, t);
    for (const o of FOGB) fogLayer(ctx, cam, t, o);
    drawStation(ctx, cam, t);
    drawKeeper(ctx, cam, t);
    drawSmoke(ctx, L, t, SX + 317, -450, 0.55);
    for (const o of FOGF) fogLayer(ctx, cam, t, o);
    windStreaks(ctx, t, wind(t));
    for (const o of FOGX) fogLayer(ctx, cam, t, o);
  }
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, 420, W / 2, H * 0.5, 1150); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,3,7,${DEEP ? 0.46 : 0.3})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  RECTS.length = 0;
  overlays(ctx, t);
  captions(ctx, t);
  const fo = Math.max(1 - ramp(t, 0, 0.5), ramp(t, DUR - 1.2, DUR - 0.2));
  if (fo > 0) { ctx.fillStyle = `rgba(2,3,8,${fo})`; ctx.fillRect(0, 0, W, H); }
}

// ── sound (procedural, mono) ─────────────────────────────────────────────
function stepTimes() {                                   // foot/knee plants, taken from the same gait phase that drives the legs
  const out = []; let last = null;
  for (let i = 0; i < GP.arr.length; i++) {
    const t = i * GP.dt;
    if (!kpos(t).vis || Math.abs(kspeed(t)) < 8) { last = null; continue; }
    const k = Math.floor(GP.arr[i] / Math.PI);
    if (last != null && k !== last) out.push(t);
    last = k;
  }
  return out;
}
function synth() {
  const N = SR * DUR, a = new Float32Array(N), rnd = mulberry32(5150), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k >= 0; k++) { const ii = i0 + k; if (ii >= N) break; a[ii] += fn(k / SR, k); } };
  const in3 = t => ramp(t, T.s3 - 0.25, T.s3) * (1 - ramp(t, T.s4 - 0.25, T.s4));   // inside the boiler room
  // continuous beds: wind, sea rumble, boiler roar + fire crackle
  let lp1 = 0, lp2 = 0, lp3 = 0, lpB = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, w = wind(t);
    lp1 += (n - lp1) * 0.02; lp2 += (lp1 - lp2) * 0.06;
    const gust = 0.6 + 0.4 * Math.sin(t * 0.5 + 2 * Math.sin(t * 0.13));
    a[i] += (lp1 - lp2) * (0.1 + 0.85 * w) * gust * 1.5;
    if (w > 0.55) a[i] += 0.018 * (w - 0.55) * Math.sin(TAU * (900 + 250 * Math.sin(t * 0.8)) * t) * (0.5 + 0.5 * Math.sin(t * 1.7));
    lp3 += (n - lp3) * 0.004; a[i] += lp3 * 0.5 * (0.7 + 0.3 * Math.sin(t * 0.23));
    const i3 = in3(t);
    lpB += (n - lpB) * 0.35;
    a[i] += (n - lpB) * 0.16 * i3 + 0.05 * i3 * Math.sin(TAU * 52 * t) + 0.03 * i3 * Math.sin(TAU * 104 * t + 1.3);
    if (i3 > 0.05 && rnd() < 0.0016 * i3) { const A = 0.05 + 0.12 * rnd(); for (let k = 0; k < 900; k++) { const ii = i + k; if (ii >= N) break; a[ii] += A * Math.exp(-k / 260) * (rnd() * 2 - 1); } }
  }
  // the sirens: south (78 Hz) and north (96 Hz), with the sputter gate before the jam
  const horn = (id, f0, gain) => {
    for (const [b0, b1] of BL[id]) {
      burst(b0, b1 - b0 + 0.2, (u) => {
        const t = b0 + u;
        let env = ramp(t, b0, b0 + 0.14) * (1 - ramp(t, b1 - 0.12, b1 + 0.1));
        if (id === 'S' && t > 45.4) env *= (0.25 + 0.75 * (Math.sin(TAU * 6.3 * t) > 0.1 ? 1 : 0.15)) * (1 - ramp(t, 45.4, JAM_T));
        if (id === 'S' && t >= JAM_T) env = 0;
        let s = 0;
        for (let h = 1; h <= 6; h++) s += Math.sin(TAU * f0 * h * t + 0.5 * h * Math.sin(t * 2.1)) * (1.2 / h);
        s += 0.35 * (rnd() * 2 - 1);
        return gain * env * s * 0.22;
      });
    }
  };
  horn('S', 78, 1.0); horn('N', 96, 0.9);
  // sputter steam puffs, then the jam: metallic clank + pressure leak
  for (let t = 45.4; t < JAM_T; t += 0.13) burst(t, 0.09, (u) => 0.12 * (rnd() * 2 - 1) * Math.exp(-u * 40));
  burst(JAM_T, 0.5, (u) => { const env = Math.exp(-u * 9); return env * (0.4 * Math.sin(TAU * 640 * u) + 0.3 * Math.sin(TAU * 1010 * u) + 0.3 * (rnd() * 2 - 1) * Math.exp(-u * 20)); });
  for (let i = Math.floor((JAM_T + 0.35) * SR); i < Math.floor((JAM_T + 6.5) * SR) && i < N; i++) { const t = i / SR; a[i] += 0.09 * (1 - ramp(t, JAM_T, JAM_T + 5.5)) * (0.4 + 0.6 * Math.sin(t * 2.2)) * (rnd() * 2 - 1); }
  // shovel work: scrape at the pile, whoosh + flare as the coal goes in
  for (const tt of PICKS) { let lp = 0; burst(tt, 0.32, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.3; const env = Math.sin(Math.PI * u / 0.32); return 0.14 * in3(tt) * env * (lp * 2.2 + 0.4 * n); }); }
  for (const tt of THROWS) {
    burst(tt, 0.22, (u) => 0.1 * in3(tt) * Math.sin(TAU * (300 - 200 * u) * u) * Math.exp(-u * 14));
    burst(tt + 0.22, 0.5, (u) => { const n = rnd() * 2 - 1; return 0.12 * in3(tt) * n * Math.sin(Math.PI * u / 0.5) * Math.exp(-u * 3.5); });
  }
  // lever clanks
  const clank = (t0, amp) => burst(t0, 0.35, (u) => { const env = Math.exp(-u * 12); return amp * env * (0.5 * Math.sin(TAU * 720 * u) + 0.35 * Math.sin(TAU * 1180 * u) + 0.25 * (rnd() * 2 - 1) * Math.exp(-u * 26)); });
  clank(10.35, 0.3); clank(49.35, 0.3);
  // gravel / board footsteps from the real gait (quieter on hands and knees)
  for (const st of stepTimes()) { let lp = 0, lp2 = 0; const crawl = st > 38.6 && st < 43; burst(st, 0.24, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.26; lp2 += (lp - lp2) * 0.5; const env = Math.exp(-u * 22) + 0.4 * Math.exp(-Math.pow((u - 0.05) / 0.012, 2)) * (rnd() < 0.5 ? 1 : 0); return (crawl ? 0.09 : 0.16) * env * (lp * 1.8 + 0.3 * n); }); }
  // gentle ducking under the narration so the bed leaves room if a voice is laid on top
  for (const L of LINES) { const i0 = Math.floor(L.t * SR), i1 = Math.floor((L.t + L.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.3); pk = Math.max(pk, Math.abs(a[i])); }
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
  fs.writeFileSync(path.join(OUT, 'fog_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'THE FOG SHIFT — voice-over cue sheet (56 s)\nDelivery: measured, documentary-low, close to the mic. Let the horns breathe.\nEach line must START at the time shown and fit inside the window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s – ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nSilent stretches (no voice, let the sound design carry): 26.5–29.0 s (horn blast), 45.5–48.6 s (the jam), 54.8 s on (fade).\n';
  cue += '\nFACT STATUS: verified from the Point Reyes keeper’s log — during the foggy night of 2 June 1888 the SOUTH siren got "bunged up" (jammed) around 2 a.m. and the keeper changed off to the station’s other siren. Winds of 60 mph common / 133 mph record and keepers crawling between buildings are NPS-verified. The 140 lb of coal per hour figure is NOT CONFIRMED — the script says "approximately"; treat it as illustrative.\n';
  fs.writeFileSync(path.join(OUT, 'fog_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'fog_mix_voice.sh'), `#!/bin/sh
# Lay your recorded voice (one file, timed to the cue sheet, starting at 0:00) on top of a finished picture and duck the sound bed under it.
# usage: ./fog_mix_voice.sh fog_2_5d.mp4 my_voice.wav out.mp4
ffmpeg -y -i "$1" -i "$2" -filter_complex "[0:a]asplit[bed][bedsc];[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[bed][bedsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
}

// ── CLI ───────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of String(arg || '3,12,30').split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `fog_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, PNG(canvas)); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'fog_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const wav = path.join(OUT, 'fog_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `fog_${DEEP ? '2_5d' : '2d'}.mp4`);
    let FFBIN = 'ffmpeg'; try { FFBIN = require('ffmpeg-static') || FFBIN; } catch (e) {}
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(RAW(canvas))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
