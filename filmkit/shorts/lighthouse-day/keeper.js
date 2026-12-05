'use strict';
// THE KEEPER OF THE TOWER — what a Roman lighthouse keeper does all day. Tower of Hercules, ~12 min, 16:9 (fog.js one-file architecture)
//   node keeper.js still deep|flat 3,12,30   node keeper.js video deep|flat    node keeper.js audio | assets | check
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
const TIM = require('./timings.json');
const W = 1920, H = 1080, FPS = 30, DUR = TIM.dur, SR = 44100;
const NARR = require('./narration.json');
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
const BLINKS = []; for (let b = 1.1; b < 4000; b += 2.6 + 2.2 * Math.abs(Math.sin(b * 12.9898))) BLINKS.push(b);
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


// ── world: acts, captions, day phase ─────────────────────────────────────────
const S = TIM.sections, NS = S.length;
const actAt = t => { for (let i = 0; i < NS; i++) if (t < S[i].t1) return i; return NS - 1; };
const actU = t => { const a = actAt(t); return clamp((t - S[a].t0) / (S[a].t1 - S[a].t0), 0, 1); };
const span = i => S[i].t1 - S[i].t0;
function splitCaps(txt) {
  const sents = txt.replace(/\u2014/g, '\u2014 ').split(/(?<=[.?!]) +/);
  const out = []; let cur = '';
  for (let s of sents) { s = s.replace(/\u2014 /g, '\u2014').trim(); if (!s) continue;
    if ((cur + ' ' + s).trim().length <= 88) cur = (cur ? cur + ' ' : '') + s; else { if (cur) out.push(cur); cur = s; } }
  if (cur) out.push(cur); return out;
}
const LINES = [];
for (let i = 0; i < NS; i++) {
  const lines = splitCaps(NARR[i]), w = lines.map(l => l.length), tot = w.reduce((a, b) => a + b, 0);
  const win0 = S[i].t0 + 0.5, win1 = S[i].t1 - 0.4, win = win1 - win0;
  let ct = win0;
  lines.forEach((ln, j) => { const d = win * w[j] / tot; LINES.push({ t: +ct.toFixed(2), max: +(d + (j < lines.length - 1 ? 0.1 : 0.6)).toFixed(2), txt: ln }); ct += d; });
}

const GY = 0, TWX = 0, TWH = 3140, TOPY = -TWH - 30, CHY = -1000;
const HUTX = -950, PILEX = -680;
const RAMP = [[TWX + 330, GY], [TWX - 300, -1050], [TWX + 300, -2100], [TWX - 230, -TWH]];
const RS = (() => { const seg = []; let tot = 0;
  for (let i = 0; i < RAMP.length - 1; i++) { const dx = RAMP[i + 1][0] - RAMP[i][0], dy = RAMP[i + 1][1] - RAMP[i][1], l = Math.hypot(dx, dy); seg.push({ x0: RAMP[i][0], y0: RAMP[i][1], dx, dy, l, a: tot }); tot += l; }
  return { seg, tot }; })();
function rampPos(d) {
  d = clamp(d, 0, RS.tot);
  for (const s of RS.seg) if (d <= s.a + s.l) { const k = (d - s.a) / s.l; return [s.x0 + s.dx * k, s.y0 + s.dy * k]; }
  return RAMP[RAMP.length - 1];
}
const IGN_T = S[6].t0 + span(6) * 0.52;
const fireI = t => {
  if (t < IGN_T) return 0;
  const a = actAt(t);
  if (t < IGN_T + 5) return ramp(t, IGN_T, IGN_T + 5) * 0.85;
  if (a === 6 || a === 7) return clamp(0.82 + 0.16 * Math.sin(t * 2.7) + 0.08 * Math.sin(t * 13), 0, 1);
  if (a === 8) return (1 - ramp(t, S[8].t0 + span(8) * 0.5, S[8].t1 - 4)) * (0.55 + 0.12 * Math.sin(t * 2.2));
  return 0;
};
const wind = t => { const a = actAt(t);
  return a === 5 ? lerp(0.55, 1, ramp(t, S[5].t0 + span(5) * 0.2, S[5].t0 + span(5) * 0.7))
    : (a === 6 || a === 7) ? 0.5 : a === 8 ? 0.4 : a === 1 ? 0.3 : 0.25; };
const rainA = t => actAt(t) === 5 ? ramp(t, S[5].t0 + span(5) * 0.3, S[5].t0 + span(5) * 0.5) * (1 - ramp(t, S[5].t1 - span(5) * 0.12, S[5].t1)) : 0;
const stormy = t => actAt(t) === 5 ? ramp(t, S[5].t0 + span(5) * 0.25, S[5].t0 + span(5) * 0.55) : 0;
const LB0 = [0.32, 0.1, 0.5, 0.58, 0.62, 0.4, 0.24, 0.03, 0.05], LB1 = [0.1, 0.5, 0.58, 0.62, 0.4, 0.26, 0.05, 0.04, 0.45];
const light = t => { const a = actAt(t); return clamp(lerp(LB0[a], LB1[a], actU(t)), 0, 1); };

// ── camera ───────────────────────────────────────────────────────────────────
const SUBS = [
  [{ u0: 0, u1: 0.55, z: 0.26, m: 'g', ax: 0 }, { u0: 0.55, u1: 1, z: 0.34, m: 'g', ax: -80 }],
  [{ u0: 0, u1: 0.42, z: 1.05, m: 'x', ax: -920 }, { u0: 0.42, u1: 1, z: 0.6, m: 'x', ax: -780 }],
  [{ u0: 0, u1: 0.3, z: 0.26, m: 'g', ax: 0 }, { u0: 0.3, u1: 0.68, z: 0.85, m: 'f' }, { u0: 0.68, u1: 1, z: 1.5, m: 'f' }],
  [{ u0: 0, u1: 1, z: 1.35, m: 'int' }],
  [{ u0: 0, u1: 0.5, z: 1.35, m: 'x', ax: -620 }, { u0: 0.5, u1: 1, z: 0.95, m: 'x', ax: -460 }],
  [{ u0: 0, u1: 0.4, z: 0.3, m: 'g', ax: 0 }, { u0: 0.4, u1: 1, z: 1.0, m: 'f' }],
  [{ u0: 0, u1: 0.32, z: 1.05, m: 'f' }, { u0: 0.32, u1: 0.62, z: 1.7, m: 'f' }, { u0: 0.62, u1: 1, z: 0.34, m: 'p' }],
  [{ u0: 0, u1: 0.38, z: 1.15, m: 'f' }, { u0: 0.38, u1: 0.72, z: 0.26, m: 'g', ax: 260 }, { u0: 0.72, u1: 1, z: 1.6, m: 'f' }],
  [{ u0: 0, u1: 0.42, z: 0.28, m: 'g', ax: 0 }, { u0: 0.42, u1: 0.78, z: 0.95, m: 'f' }, { u0: 0.78, u1: 1, z: 0.24, m: 'g', ax: 0 }],
];
function camAt(t) {
  const a = actAt(t), u = actU(t), subs = SUBS[a];
  let sb = subs[subs.length - 1];
  for (const s2 of subs) if (u >= s2.u0 && u < s2.u1) { sb = s2; break; }
  const k = kpos(t);
  if (sb.m === 'int') return { z: sb.z, x: 60, y: CHY - (830 - 540) / sb.z };
  if (sb.m === 'f') return { z: sb.z, x: k.x + (sb.ax || 0), y: k.y - (620 - 540) / sb.z };
  if (sb.m === 'p') return { z: sb.z, x: (sb.ax || 0), y: TOPY - ((sb.py || 620) - 540) / sb.z };
  return { z: sb.z, x: sb.ax || 0, y: -(920 - 540) / sb.z };
}
function layer(cam, p) { const pe = DEEP ? p : 1, cx = cam.x * pe, zl = cam.z; return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cam.y) * zl + H / 2 }; }

// ── keeper path, pose, face ──────────────────────────────────────────────────
const CP3 = 22, FUP = 11 / 22, FDM = 1.6 / 22, FDN = 8.5 / 22;
function haulD(p) {
  const up = CP3 * FUP, dm = CP3 * FDM, dn = CP3 * FDN;
  if (p < up) return RS.tot * sm(p / up);
  if (p < up + dm) return RS.tot;
  if (p < up + dm + dn) return RS.tot * (1 - sm((p - up - dm) / dn));
  return 0;
}
const CP8 = 7;
function platPos(p) {                                   // stack (x 230) → basket (x -20) → back
  const w = 2.6, dm = 1.2;
  if (p < w) { const k = sm(p / w); return [lerp(230, -20, k), 1]; }
  if (p < w + dm) return [-20, 0];
  if (p < w + dm + w) { const k = sm((p - w - dm) / w); return [lerp(-20, 230, k), 0]; }
  return [230, 0];
}
const CARRY = { Ls: 40, Le: 48, Rs: 42, Re: 48 };
const KF4 = [[0, 'pick', {}], [0.5, 'pick', {}], [0.72, 'walkL', { lean: 0.05 }], [1.3, 'walkL', { lean: 0.05 }], [1.56, 'strike', {}], [2.0, 'strike', {}], [2.22, 'walk', {}], [2.85, 'walk', {}], [3.15, 'pick', {}], [3.4, 'pick', {}]];
function kpos(t) {
  const a = actAt(t), u = actU(t);
  if (a === 1) { if (u < 0.42) return { x: HUTX + 60, y: 0, vis: 0, shot: a }; const x = lerp(HUTX + 60, PILEX, ramp(u, 0.42, 0.72)); return { x, y: 0, vis: 1, shot: a, carry: 0 }; }
  if (a === 2) { const p = ((t - S[2].t0) * 2.2) % CP3; const [x, y] = rampPos(haulD(p)); return { x, y, vis: 1, shot: a, carry: p < CP3 * (FUP + FDM) ? 1 : 0 }; }
  if (a === 3) { const p = ((t - S[3].t0) * 1.6) % 3.4; const x = kfValSmooth([[0, -150], [0.5, -150], [1.4, 60], [1.95, 80], [2.0, 80], [2.9, -150], [3.4, -150]], p, -150); return { x, y: CHY, vis: 1, shot: a, carry: 0 }; }
  if (a === 4) { if (u < 0.5) return { x: -620, y: 0, vis: 1, shot: a, sit: 1 }; return { x: -540, y: 0, vis: 1, shot: a }; }
  if (a === 5) { const d = RS.tot * ramp(u, 0.32, 0.98); const [x, y] = rampPos(d); return { x, y, vis: 1, shot: a, carry: 1 }; }
  if (a === 6) {
    if (u < 0.28) { const [x, y] = rampPos(RS.tot * ramp(u, 0, 0.28) * 0.06); return { x, y, vis: 1, shot: a }; }
    if (u < 0.34) return { x: lerp(RAMP[3][0], -20, ramp(u, 0.28, 0.34)), y: TOPY, vis: 1, shot: a };
    if (u < 0.56) return { x: -20, y: TOPY, vis: 1, shot: a, kneel: ramp(u, 0.34, 0.4) - ramp(u, 0.5, 0.56) };
    return { x: lerp(-20, 110, ramp(u, 0.56, 0.68)), y: TOPY, vis: 1, shot: a };
  }
  if (a === 7) { const p = ((t - S[7].t0) * 2.5) % CP8; const [x, carry] = platPos(p); return { x, y: TOPY, vis: 1, shot: a, carry }; }
  if (a === 8) {
    if (u < 0.5) { const [x, y] = rampPos(RS.tot * (1 - sm(ramp(u, 0.03, 0.48)))); return { x, y, vis: 1, shot: a }; }
    if (u < 0.82) { const x = lerp(RAMP[0][0], -1250, ramp(u, 0.5, 0.8)); return { x, y: 0, vis: 1, shot: a }; }
    return { x: -1250, y: 0, vis: 0, shot: a };
  }
  return { x: 0, y: 0, vis: 0, shot: a };
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); if (!a.vis || !b.vis) return 0; return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0;
  for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; }
  return { dt, arr }; })();
function keeperPose(t) {
  const a = actAt(t), u = actU(t), k = kpos(t);
  if (a === 1) { if (u > 0.72) { const b = 0.5 + 0.5 * Math.sin(t * 2.1); return poseAt([[0, 'stand', {}], [1, 'pick', {}]], b * 0.5); } return poseAt([[0, 'walk', { lean: 0.08 }]], 0); }
  if (a === 2) { const p = ((t - S[2].t0) * 2.2) % CP3; if (p >= CP3 * FUP && p < CP3 * (FUP + FDM)) return poseAt([[0, 'pick', {}]], 0); return poseAt([[0, 'walk', { ...CARRY, lean: 0.14 }]], 0); }
  if (a === 3) return poseAt(KF4, ((t - S[3].t0) * 1.6) % 3.4);
  if (a === 4) { if (k.sit) return poseAt([[0, 'sit', { Rs: 14, Re: 22, Ls: 12, Le: 20, hipDrop: 60, lean: 0.22 + 0.03 * Math.sin(t * 1.3) }]], 0); return poseAt([[0, 'stand', {}]], 0); }
  if (a === 5) return poseAt([[0, 'walk', { ...CARRY, lean: 0.25, Ls: -18, Le: 30, Rs: 26, Re: 36 }]], 0);
  if (a === 6) {
    if (u < 0.28) return poseAt([[0, 'walk', { lean: 0.1 }]], 0);
    if (k.kneel > 0.01) { const kk = poseAt([[0, 'stand', {}], [1, 'kneel', { lean: 0.5 }]], k.kneel); if (u > 0.47 && u < 0.53) { const s2 = (Math.sin(t * 26) > 0 ? 1 : 0); return poseAt([[0, 'kneel', { lean: 0.5, Rs: s2 ? 60 : 34, Re: s2 ? 80 : 60 }]], 1); } return kk; }
    return poseAt([[0, 'walk', { lean: 0.06 }]], 0);
  }
  if (a === 7) { const p = ((t - S[7].t0) * 2.5) % CP8; if (p >= 2.6 && p < 3.8) return poseAt([[0, 'pick', {}]], 0); return poseAt([[0, 'walk', { ...CARRY, lean: 0.12 }]], 0); }
  if (a === 8) return poseAt([[0, 'walk', { lean: 0.05 }]], 0);
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace(t) {
  const a = actAt(t), u = actU(t), k = kpos(t), v = kspeed(t);
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0;
  if (v > 10) psi = 0; else if (v < -10) psi = 2;
  if (a === 2 || a === 5) { const seg = Math.floor(clamp(RS.tot > 0 ? 0 : 0, 0, 0)); psi = k.x < TWX ? 0 : 2; }
  if (a === 3) psi = 0;
  if (a === 4) { psi = k.sit ? 1 : 0; if (!k.sit) { gx = 1; pitch = 0.05; } }
  if (a === 6 && u > 0.3 && u < 0.62) { pitch = 0.3; gx = 0.5; }
  if (a === 7) { pitch = 0.18; gx = -0.6; psi = 0; }
  if (a === 5) fear = 0.2;
  return { psi, pitch, gx, gy, blink: blinkAmt(t), fear, smile: 0 };
}
const KEEP = { skin: '#c9a06e', skinD: '#a37c50', shirt: '#cfc3a2', shirtD: '#a89a76', pants: '#b98d5f', pantsD: '#96704a', hair: '#241a12', shoe: '#6b4a2c', torsoW: 24, legW: 10, armW: 9, hood: 0, skirt: 1, trim: '#7a6a45', belt: '#5b3d22', cap: 0, rim: 1 };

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


// ── sky, sea, headland ───────────────────────────────────────────────────────
function lerpHex(a, b, k) { const P = s => { if (s[0] === '#') return parseInt(s.slice(1), 16); const m = s.match(/\d+/g); return (parseInt(m[0]) << 16) | (parseInt(m[1]) << 8) | parseInt(m[2]); }; const pa = P(a), pb = P(b); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
function skyCols(t) {
  const l = light(t), st = stormy(t);
  let top, bot;
  if (l < 0.22) { top = lerpHex('#050910', '#1b2438', l / 0.22); bot = lerpHex('#0d1524', '#3d4a66', l / 0.22); }
  else if (l < 0.42) { const k = (l - 0.22) / 0.2; top = lerpHex('#1b2438', '#5a7694', k); bot = lerpHex('#3d4a66', lerpHex('#c78a52', '#7d94ae', k), k); }
  else { const k = (l - 0.42) / 0.58; top = lerpHex('#5a7694', '#87aecb', k); bot = lerpHex('#7d94ae', '#b8cdd9', k); }
  if (st > 0) { top = lerpHex(top, '#232830', st * 0.75); bot = lerpHex(bot, '#2c333c', st * 0.7); }
  return [top, bot];
}
function drawSky(ctx, cam, t) {
  const L = layer(cam, 1), [top, bot] = skyCols(t), l = light(t), hy = L.sy(-360);
  let g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, H * 0.4)); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (l < 0.3) for (let i = 0; i < 90; i++) { const a = (1 - l / 0.3) * (0.25 + 0.6 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(t * 1.7 + i)); if (a < 0.02) continue; ctx.fillStyle = `rgba(230,236,255,${a})`; ctx.fillRect(hash(i * 3.7) * W, hash(i + 50) * Math.max(0, hy - 60) * 0.8, 2.2, 2.2); }
  const warm = clamp(1 - Math.abs(l - 0.14) / 0.16, 0, 1) + clamp(1 - Math.abs(l - 0.3) / 0.18, 0, 1) * 0.6;
  if (warm > 0.03) { const gx = l < 0.35 ? W * 0.16 : W * 0.8, gy2 = Math.max(hy - 60, 80); const r = 620; const gg = ctx.createRadialGradient(gx, gy2, 8, gx, gy2, r); gg.addColorStop(0, `rgba(255,${150 + 40 * l | 0},70,${0.34 * warm})`); gg.addColorStop(1, 'rgba(255,150,70,0)'); ctx.fillStyle = gg; ctx.fillRect(gx - r, gy2 - r, 2 * r, 2 * r); }
  if (l > 0.3 && l < 0.75 && actAt(t) !== 5) { const sx = lerp(-300, W + 300, (l - 0.3) / 0.45), sy2 = L.sy(-300) - 60; ctx.fillStyle = `rgba(255,238,190,${0.5 + 0.4 * (1 - Math.abs(l - 0.5))})`; ctx.beginPath(); ctx.arc(sx, sy2, 40, 0, 6.283); ctx.fill(); glow(ctx, sx, sy2, 260, '255,225,160', 0.35); }
  if (l <= 0.3 && l > 0.02) { const mx = W * 0.72, my = Math.max(120, hy - 420); ctx.fillStyle = 'rgba(226,233,246,0.9)'; ctx.beginPath(); ctx.arc(mx, my, 46, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(160,172,196,0.5)'; for (const [dx, dy, r] of [[-13, -9, 11], [16, 12, 8], [5, -22, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.283); ctx.fill(); } glow(ctx, mx, my, 330, '210,222,245', 0.28); }
}
function drawSea(ctx, cam, t) {
  const L = layer(cam, 1), l = light(t), st = stormy(t), hy = L.sy(-360);
  if (hy < -60) return;
  const c0 = lerpHex('#0a1420', '#3f6c8e', l), c1 = lerpHex('#050b12', '#12273d', l);
  let g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, lerpHex(c0, '#2c3640', st * 0.7)); g.addColorStop(1, lerpHex(c1, '#141a20', st * 0.6)); ctx.fillStyle = g; ctx.fillRect(0, Math.max(0, hy), W, H - Math.max(0, hy));
  ctx.lineWidth = 2; ctx.strokeStyle = `rgba(200,220,245,${0.08 + 0.06 * l})`;
  for (let r = 0; r < 14; r++) { const y = hy + 8 + r * r * 3.4 + r * 7; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.03 + t * 1.0 + r * 2.1) * (1.2 + r * 0.3 + st * 2.2); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
  if (DEEP && l > 0.25) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 20; i++) { const k = i / 20, y = hy + 6 + k * k * 300, w2 = 8 + k * 110 * hash(i + Math.floor(t * 3)); if (y > H) break; ctx.fillStyle = `rgba(220,235,255,${0.14 * (1 - k) * l})`; ctx.fillRect(hash(i * 3 + Math.floor(t * 2)) * W, y, w2, 3); } ctx.restore(); }
  const fi = fireI(t);                                  // fire reflection column on the water at night
  if (fi > 0.05 && l < 0.4 && hy > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const fx = L.sx(TWX - 20);
    for (let i = 0; i < 26; i++) { const u = i / 26, y = hy + 6 + u * u * (Math.min(H, L.sy(0)) - hy), wob = Math.sin(t * 5 + i * 1.7) * (6 + 40 * u), w2 = (10 + 70 * u) * (0.5 + 0.5 * Math.sin(t * 9 + i * 2.3)); ctx.fillStyle = `rgba(255,${150 + 60 * (1 - u) | 0},60,${0.16 * fi * (1 - u)})`; ctx.fillRect(fx - w2 / 2 + wob, y, w2, 3.4); } ctx.restore(); }
}
function drawGround(ctx, cam, t) {
  const L = layer(cam, 1), y = L.sy(0); if (y >= H) return;
  let g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#4b5243'); g.addColorStop(0.2, '#333a30'); g.addColorStop(1, '#10140f'); ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = '#5c6b4d'; ctx.fillRect(0, y - 6 * L.zl, W, 12 * L.zl);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 20; i++) { const rx = ((i * 211.7 % 3400) - 1700 + Math.floor(cam.x / 3400) * 3400), sx = L.sx(rx), ry = y + 30 * L.zl + hash(i + 7) * (H - y - 40), rr = (12 + hash(i + 3) * 30) * L.zl; ctx.beginPath(); ctx.ellipse(sx, ry, rr * 1.6, rr * 0.45, 0, 0, 6.283); ctx.fill(); }
  ctx.strokeStyle = '#66774f'; ctx.lineWidth = Math.max(1.5, 2.5 * L.zl); ctx.lineCap = 'round'; const w = wind(t);
  for (let i = 0; i < 70; i++) { const wx = (i * 137.3 % 3400) - 1700 + Math.floor(cam.x / 3400) * 3400, sx = L.sx(wx); if (sx < -20 || sx > W + 20) continue; ctx.beginPath(); for (const o of [-6, 0, 6]) { ctx.moveTo(sx + o * L.zl, y - 5 * L.zl); ctx.quadraticCurveTo(sx + o * L.zl + 3 * w * L.zl, y - 16 * L.zl, sx + o * L.zl + (8 + 15 * w + 4 * Math.sin(t * 5 + i)) * L.zl, y - (20 + 8 * hash(i)) * L.zl); } ctx.stroke(); }
}

// ── tower, ramp, fire basket ─────────────────────────────────────────────────
function drawTower(ctx, cam, t) {
  const L = layer(cam, 1), Sx = L.sx, Y = L.sy, z = L.zl;
  if (Sx(TWX + 520) < -260 || Sx(TWX - 520) > W + 260) return;
  const bw = 420, tw = 300, l = light(t);
  let f = '#7d745e'; if (DEEP) { const g = ctx.createLinearGradient(Sx(TWX - bw), 0, Sx(TWX + bw), 0); g.addColorStop(0, lerpHex('#544d3e', '#39342a', 1 - l)); g.addColorStop(0.45, lerpHex('#948a72', '#4a453a', 1 - l)); g.addColorStop(1, lerpHex('#4e463a', '#241f19', 1 - l)); f = g; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(Sx(TWX - bw), Y(GY)); ctx.lineTo(Sx(TWX + bw), Y(GY)); ctx.lineTo(Sx(TWX + tw), Y(-TWH)); ctx.lineTo(Sx(TWX - tw), Y(-TWH)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,10,0.3)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let k = 1; k < 32; k++) { const wy = -k * TWH / 32, hw = lerp(bw, tw, k / 32); ctx.moveTo(Sx(TWX - hw), Y(wy)); ctx.lineTo(Sx(TWX + hw), Y(wy)); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.05)'; ctx.beginPath();
  for (let k = 1; k < 32; k += 2) { const wy = -k * TWH / 32, hw = lerp(bw, tw, k / 32); ctx.moveTo(Sx(TWX - hw), Y(wy - 6)); ctx.lineTo(Sx(TWX + hw), Y(wy - 6)); } ctx.stroke();
  for (const [wy, ww] of [[-1000, 150], [-1930, 120], [-2860, 95]]) {
    ctx.fillStyle = '#12101a'; ctx.fillRect(Sx(TWX - ww / 2), Y(wy - 110), ww * z, 110 * z);
    ctx.fillStyle = '#262130'; ctx.fillRect(Sx(TWX - ww / 2 - 10), Y(wy - 120), (ww + 20) * z, 12 * z);
  }
  ctx.lineCap = 'round'; ctx.strokeStyle = '#57503f'; ctx.lineWidth = 66 * z; ctx.beginPath();
  for (let i = 0; i < RAMP.length - 1; i++) { ctx.moveTo(Sx(RAMP[i][0]), Y(RAMP[i][1])); ctx.lineTo(Sx(RAMP[i + 1][0]), Y(RAMP[i + 1][1])); } ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (const s of RS.seg) { const n = Math.max(2, Math.floor(s.l / 90)); for (let k = 1; k < n; k++) { const k2 = k / n, px = s.x0 + s.dx * k2, py = s.y0 + s.dy * k2, nx = -s.dy / s.l, ny = s.dx / s.l; ctx.moveTo(Sx(px + nx * 33), Y(py + ny * 33)); ctx.lineTo(Sx(px - nx * 33), Y(py - ny * 33)); } } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.14)'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath();
  for (let i = 0; i < RAMP.length - 1; i++) { const s2 = RAMP[i], s3 = RAMP[i + 1]; ctx.moveTo(Sx(s2[0]), Y(s2[1] - 33)); ctx.lineTo(Sx(s3[0]), Y(s3[1] - 33)); } ctx.stroke();
  ctx.fillStyle = '#3a352c'; ctx.fillRect(Sx(TWX - tw - 40), Y(-TWH - 24), (2 * tw + 80) * z, 24 * z);
  ctx.fillStyle = '#2c2820'; ctx.fillRect(Sx(TWX - tw - 40), Y(-TWH - 58), 16 * z, 34 * z); ctx.fillRect(Sx(TWX + tw + 24), Y(-TWH - 58), 16 * z, 34 * z);
  const bx = TWX - 20, fi = fireI(t);
  ctx.fillStyle = '#1c1a16'; ctx.beginPath(); ctx.moveTo(Sx(bx - 55), Y(TOPY - 6)); ctx.lineTo(Sx(bx + 55), Y(TOPY - 6)); ctx.lineTo(Sx(bx + 38), Y(TOPY - 44)); ctx.lineTo(Sx(bx - 38), Y(TOPY - 44)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2620'; for (const dx of [-44, 0, 44]) ctx.fillRect(Sx(bx + dx - 4), Y(TOPY - 6), 8 * z, 14 * z);
  if (fi > 0.02) { drawFire(ctx, L, bx, TOPY - 40, fi, t, 2.1); glow(ctx, Sx(bx), Y(TOPY - 90), (300 + 260 * fi) * z, '255,170,70', 0.34 * fi); }
  const stack = clamp(fi > 0 ? 0.25 : 1 - (actAt(t) === 6 ? 0 : 0) - 0, 0, 1);
  for (let i = 0; i < 8; i++) { const ly = TOPY - 10 - Math.floor(i / 3) * 16, lx = TWX + 120 + (i % 3) * 26 - 26; ctx.fillStyle = i % 2 ? '#5e4630' : '#6f5540'; ctx.fillRect(Sx(lx), Y(ly), 30 * z, 13 * z); }
}
function drawHut(ctx, cam, t) {
  const L = layer(cam, 1), Sx = L.sx, Y = L.sy, z = L.zl, a = actAt(t);
  if (Sx(HUTX + 260) < -60 || Sx(HUTX - 260) > W + 60) return;
  const hw = 190, hh = 150, warmIn = a === 1 ? 1 - actU(t) * 0.7 : 0;
  ctx.fillStyle = DEEP ? hgrad(ctx, Sx(HUTX - hw), Sx(HUTX + hw), ['#4a4438', '#6e6654', '#3a352c'], '#57503f') : '#57503f';
  ctx.fillRect(Sx(HUTX - hw), Y(-hh), 2 * hw * z, hh * z);
  ctx.strokeStyle = 'rgba(20,16,10,0.35)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let yy = -hh + 26; yy < 0; yy += 26) { ctx.moveTo(Sx(HUTX - hw), Y(yy)); ctx.lineTo(Sx(HUTX + hw), Y(yy)); } ctx.stroke();
  ctx.fillStyle = '#3d3324'; ctx.beginPath(); ctx.moveTo(Sx(HUTX - hw - 26), Y(-hh)); ctx.lineTo(Sx(HUTX + hw + 26), Y(-hh)); ctx.lineTo(Sx(HUTX + hw * 0.5), Y(-hh - 92)); ctx.lineTo(Sx(HUTX - hw * 0.5), Y(-hh - 92)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,24,14,0.5)'; ctx.lineWidth = Math.max(1, 2.4 * z); ctx.beginPath();
  for (let k = 1; k < 6; k++) { ctx.moveTo(Sx(HUTX - hw - 26 + (2 * hw + 52) * k / 6), Y(-hh)); ctx.lineTo(Sx(HUTX - hw * 0.5 + hw * k / 6), Y(-hh - 92)); } ctx.stroke();
  ctx.fillStyle = '#0e0b09'; ctx.fillRect(Sx(HUTX - 34), Y(-104), 68 * z, 104 * z);
  if (warmIn > 0.02) { ctx.fillStyle = `rgba(255,150,60,${0.5 * warmIn})`; ctx.fillRect(Sx(HUTX - 34), Y(-104), 68 * z, 104 * z); glow(ctx, Sx(HUTX), Y(-50), 130 * z, '255,150,60', 0.3 * warmIn); }
  ctx.fillStyle = '#241f18'; ctx.fillRect(Sx(HUTX + hw - 52), Y(-TWH * 0 + -86), 26 * z, 60 * z);
}
function drawPile(ctx, cam, t) {
  const L = layer(cam, 1), Sx = L.sx, Y = L.sy, z = L.zl, a = actAt(t);
  const full = a < 2 ? 1 : a === 2 ? 1 - actU(t) * 0.75 : 0.25; if (full <= 0.02) return;
  const n = Math.round(3 + 9 * full);
  for (let i = 0; i < n; i++) { const row = Math.floor(i / 4), lx = PILEX - 60 + (i % 4) * 32 + row * 14, ly = -8 - row * 15; ctx.fillStyle = i % 2 ? '#5e4630' : '#6f5540'; ctx.fillRect(Sx(lx), Y(ly), 36 * z, 13 * z); ctx.strokeStyle = 'rgba(30,20,10,0.4)'; ctx.lineWidth = Math.max(1, z); ctx.strokeRect(Sx(lx), Y(ly), 36 * z, 13 * z); }
}
function drawShips(ctx, cam, t) {
  const L = layer(cam, 1), hy = L.sy(-360); if (hy < 0 || hy > H) return;
  for (const [ai, sp] of [[4, 1], [7, 0.8]]) {
    if (actAt(t) !== ai) continue;
    const u = actU(t), x = lerp(-2900, 2900, u), y = -352 + Math.sin(t * 1.1 + ai * 3) * 4, l = light(t), z = L.zl * sp;
    const Sx = L.sx, Y2 = L.sy, s = 1;
    ctx.fillStyle = lerpHex('#0c0f16', '#3a4352', l * 0.8);
    ctx.beginPath(); ctx.moveTo(Sx(x - 120 * s), Y2(y)); ctx.quadraticCurveTo(Sx(x), Y2(y + 34 * s), Sx(x + 120 * s), Y2(y)); ctx.closePath(); ctx.fill();
    ctx.fillRect(Sx(x - 6 * s), Y2(y - 150 * s), 12 * s * z / Math.max(z, 0.001) * z, 150 * s * z);
    ctx.fillStyle = lerpHex('#20242e', '#b8b2a2', l * 0.75);
    ctx.beginPath(); ctx.moveTo(Sx(x - 4), Y2(y - 140 * s)); ctx.quadraticCurveTo(Sx(x + 62 * s), Y2(y - 100 * s), Sx(x - 4), Y2(y - 42 * s)); ctx.closePath(); ctx.fill();
    if (l < 0.3) { ctx.fillStyle = 'rgba(255,190,90,0.85)'; ctx.beginPath(); ctx.arc(Sx(x + 40 * s), Y2(y - 10), 2.6, 0, 6.283); ctx.fill(); glow(ctx, Sx(x + 40 * s), Y2(y - 10), 14, '255,190,90', 0.5); }
  }
}
function drawMist(ctx, cam, t, p, y0, n, seed, a0) {
  const L = layer(cam, p), d = 0.5 + 0.5 * (1 - light(t)) + stormy(t) * 0.4, span2 = 4200, w = wind(t);
  for (let i = 0; i < n; i++) {
    const drift = t * (12 + 220 * w * p), wx = ((hash(seed + i) * span2 + drift) % span2 + span2) % span2 - span2 / 2 + Math.round(cam.x * p / span2) * span2;
    const sx = L.sx(wx), sy = L.sy(y0 + (hash(seed + i * 3.1) - 0.5) * 140), rx = (300 + hash(seed + i * 7.7) * 360) * L.zl;
    if (sx + rx < 0 || sx - rx > W) continue;
    const a = a0 * d * (0.6 + 0.4 * hash(seed + i * 5.3));
    if (DEEP) { ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.18); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(150,168,195,${a})`); g.addColorStop(1, 'rgba(150,168,195,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx); ctx.restore(); }
    else { ctx.fillStyle = `rgba(150,168,195,${a * 0.5})`; ctx.beginPath(); ctx.ellipse(sx, sy, rx * 0.8, rx * 0.15, 0, 0, 6.283); ctx.fill(); }
  }
}
function drawRain(ctx, t) {
  const amt = rainA(t); if (amt < 0.02) return;
  ctx.strokeStyle = `rgba(190,210,240,${0.1 + 0.08 * amt})`; ctx.lineWidth = 2;
  const r = mulberry32(31), n = Math.floor(50 + 60 * amt);
  for (let i = 0; i < n; i++) {
    const x0 = r() * (W + 400), y0 = r() * H, sp = 1500 + r() * 900;
    const x = ((x0 - t * sp * 0.22) % (W + 400) + (W + 400)) % (W + 400) - 100, y = ((y0 + t * sp) % (H + 200)) - 100;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y - 62); ctx.stroke();
  }
}
function drawStreaks(ctx, t) {
  const w = wind(t); if (w < 0.4) return;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const sp = 1500 + 1900 * hash(i + 2), len = 140 + 360 * hash(i + 3), x = ((hash(i) * (W + 900) + t * sp) % (W + 900)) - 450, y = 40 + hash(i + 5) * 860; ctx.strokeStyle = `rgba(215,228,250,${(0.05 + 0.12 * hash(i + 9)) * (w - 0.3)})`; ctx.lineWidth = 1.5 + 2 * hash(i + 4); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len * (0.5 + w * 0.7), y + 5 * Math.sin(t * 3 + i)); ctx.stroke(); }
  ctx.restore();
}

// ── chamber interior (act 4) ─────────────────────────────────────────────────
function drawChamber(ctx, cam, t) {
  const L = layer(cam, 1), Sx = L.sx, Y = L.sy, z = L.zl;
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#221d26'); g.addColorStop(0.6, '#171320'); g.addColorStop(1, '#0c0a12'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 2.2 * z); ctx.beginPath();
  for (let yy = -60; yy < H; yy += 54) { ctx.moveTo(0, yy); ctx.lineTo(W, yy + 8); }
  for (let xx = 40; xx < W; xx += 150) { ctx.moveTo(xx + ((xx / 150) % 2) * 75, 0); ctx.lineTo(xx + ((xx / 150) % 2) * 75, H); } ctx.stroke();
  const u = actU(t), cycles = Math.floor((t - S[3].t0) * 1.6 / 3.4);
  for (let i = 0; i < 3 + Math.min(9, cycles); i++) { const row = Math.floor(i / 4), lx = -230 + (i % 4) * 34 + row * 16, ly = CHY - 6 - row * 15; ctx.fillStyle = i % 2 ? '#5e4630' : '#6f5540'; ctx.fillRect(Sx(lx), Y(ly), 38 * z, 13 * z); }
  ctx.fillStyle = '#08070c'; ctx.beginPath(); ctx.moveTo(Sx(320), Y(CHY)); ctx.lineTo(Sx(320), Y(CHY - 190)); ctx.quadraticCurveTo(Sx(400), Y(CHY - 240), Sx(480), Y(CHY - 190)); ctx.lineTo(Sx(480), Y(CHY)); ctx.closePath(); ctx.fill();
  const lamp = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 3.7);
  glow(ctx, Sx(560), Y(CHY - 210), 300 * z, '255,180,90', 0.5 * lamp);
  ctx.fillStyle = '#3a3226'; ctx.fillRect(Sx(552), Y(CHY - 224), 16 * z, 26 * z);
  ctx.fillStyle = `rgba(255,${170 + 50 * lamp | 0},80,${0.9 * lamp})`; ctx.beginPath(); ctx.ellipse(Sx(560), Y(CHY - 214), 7 * z, 11 * z, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#4a3c2c'; ctx.lineWidth = 5 * z; ctx.beginPath(); ctx.arc(Sx(-320), Y(CHY - 150), 46 * z, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#12101a'; ctx.fillRect(Sx(820), Y(CHY - 320), 60 * z, 200 * z);
  const l2 = light(t);
  ctx.fillStyle = `rgba(${120 + 100 * l2 | 0},${140 + 90 * l2 | 0},${170 + 60 * l2 | 0},${0.25 + 0.5 * l2})`; ctx.fillRect(Sx(826), Y(CHY - 314), 48 * z, 188 * z);
  ctx.fillStyle = '#141018'; ctx.fillRect(0, Y(CHY), W, H - Y(CHY));
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(Sx(60), Y(CHY), 340 * z, 20 * z, 0, 0, 6.283); ctx.fill();
}

// ── HUD, layout guard, captions ──────────────────────────────────────────────
const RECTS = [];
function claim(x, y, w, h, tag) {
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
const TITLES = ['THE TOWER OF HERCULES', 'BEFORE DAWN', 'THE RAMP', 'THE CHAMBERS', 'MIDDAY', 'THE ATLANTIC WEATHER', 'DUSK', 'THE LONG NIGHT', 'SUNRISE'];
function overlays(ctx, t) {
  const a = actAt(t), u = actU(t);
  if (u < 0.07) outlined(ctx, TITLES[a], 60, 56, 34);
  if (a === 0 && u > 0.09 && u < 0.3) outlined(ctx, 'HISPANIA \u00b7 c. 100 AD \u00b7 THE OLDEST WORKING LIGHT ON EARTH', 60, 104, 22);
  if (a === 2) { const n = Math.min(99, Math.floor((t - S[2].t0) * 2.2 / CP3) + 1); outlined(ctx, 'LOADS UP TODAY \u00b7 ' + n, W - 70, 56, 28, 'right'); }
  if (a === 7) outlined(ctx, 'AN ARMFUL, EVERY FEW MINUTES \u00b7 ALL NIGHT', W - 70, 56, 24, 'right');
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

// ── frame ────────────────────────────────────────────────────────────────────
function renderFrame(ctx, t) {
  RECTS.length = 0;
  const cam = camAt(t), a = actAt(t);
  if (a === 3) {
    drawChamber(ctx, cam, t);
  } else {
    drawSky(ctx, cam, t);
    drawSea(ctx, cam, t);
    drawMist(ctx, cam, t, 0.5, -260, 8, 11, 0.3);
    drawShips(ctx, cam, t);
    drawGround(ctx, cam, t);
    drawHut(ctx, cam, t);
    drawPile(ctx, cam, t);
    drawTower(ctx, cam, t);
  }
  const k = kpos(t);
  if (k.vis) {
    const L = layer(cam, 1);
    const dbg = drawPerson(ctx, L, { x: k.x, y: k.y, pose: keeperPose(t), face: keeperFace(t), o: KEEP, t, speed: kspeed(t), vx: kspeed(t), gaitPh: gaitPhAt(GP, t), seed: 5 });
    if (k.carry) {
      const nk = dbg.neck, dir = keeperFace(t).psi === 2 ? -1 : 1;
      ctx.strokeStyle = '#5e4630'; ctx.lineWidth = 8 * L.zl; ctx.lineCap = 'round';
      for (const [dx, dy] of [[-5, -7], [1, -1], [7, 5]]) { ctx.beginPath(); ctx.moveTo(L.sx(nk[0] - 30 * dir + dx), L.sy(nk[1] + 18 + dy)); ctx.lineTo(L.sx(nk[0] + 22 * dir + dx), L.sy(nk[1] - 10 + dy)); ctx.stroke(); }
    }
  }
  if (a !== 3) { drawMist(ctx, cam, t, 1.25, -60, 6, 21, 0.22); drawStreaks(ctx, t); drawRain(ctx, t); }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,3,7,${DEEP ? 0.46 : 0.3})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  captions(ctx, t);
  const fo = t < 1.2 ? 1 - t / 1.2 : t > DUR - 2 ? clamp((t - (DUR - 2)) / 1.6, 0, 1) : 0;
  if (fo > 0) { ctx.fillStyle = `rgba(1,1,2,${fo})`; ctx.fillRect(0, 0, W, H); }
}

// ── sound (procedural, mono) ─────────────────────────────────────────────────
function stepTimes() {
  const out = []; let last = null;
  for (let i = 0; i < GP.arr.length; i++) {
    const t = i * GP.dt, spd = Math.abs(kspeed(t)); if (spd < 12) { last = null; continue; }
    const k = Math.floor((GP.arr[i] - Math.PI / 2) / Math.PI);
    if (last != null && k !== last) out.push(t); last = k;
  }
  return out;
}
function dumpTimes() {
  const out = [];
  for (let k = 0; ; k++) { const tt = S[2].t0 + (k * CP3 + CP3 * FUP + 0.5) / 2.2; if (tt > S[2].t1 - 0.5) break; out.push(tt); }
  for (let k = 0; ; k++) { const tt = S[7].t0 + (k * CP8 + 3.1) / 2.5; if (tt > S[7].t1 - 0.5) break; out.push(tt); }
  return out;
}
function synth() {
  const N = SR * DUR, a = new Float32Array(N), rnd = mulberry32(5150), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k >= 0 && i0 + k < N; k++) a[i0 + k] += fn(k / SR, k); };
  let lp1 = 0, lp2 = 0, lpW = 0, lpR = 0, lpF = 0, lpF2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1;
    lp1 += (n - lp1) * 0.03; lp2 += (lp1 - lp2) * 0.02;
    a[i] += (lp1 - lp2) * 0.34 * (0.7 + 0.5 * Math.sin(TAU * 0.09 * t) + 0.3 * Math.sin(TAU * 0.23 * t + 1.7)) * (0.8 + 0.5 * stormy(t));
    lpW += (n - lpW) * (0.002 + 0.02 * wind(t));
    a[i] += lpW * (0.35 + 0.85 * wind(t)) * 0.2;
    lpR += (n - lpR) * 0.45;
    a[i] += (n - lpR) * 0.055 * rainA(t);
    lpF += (n - lpF) * 0.09; lpF2 += (lpF - lpF2) * 0.03;
    a[i] += (lpF - lpF2) * 1.7 * fireI(t) * 0.09;
  }
  const r2 = mulberry32(910);
  for (let tc = 0.5; tc < DUR; ) { tc += 0.05 + 0.5 * r2() * r2(); const fi = fireI(tc); if (fi > 0.08) burst(tc, 0.035, u => (rnd() * 2 - 1) * Math.exp(-u * 150) * 0.06 * fi); }
  for (const st of stepTimes()) { const soft = kpos(st).y === 0 ? 1 : 0.8; burst(st, 0.16, u => (0.11 * soft) * (Math.sin(TAU * (soft > 0.9 ? 130 : 240) * u) * Math.exp(-u * 34) + 0.5 * (rnd() * 2 - 1) * Math.exp(-u * 60))); }
  for (const d of dumpTimes()) { burst(d, 0.3, u => 0.16 * Math.sin(TAU * 82 * u) * Math.exp(-u * 22) + 0.1 * (rnd() * 2 - 1) * Math.exp(-u * 40)); burst(d + 0.14, 0.22, u => 0.09 * Math.sin(TAU * 64 * u) * Math.exp(-u * 26)); }
  for (const [c0, g0] of [[IGN_T + 0.05, 0.16], [IGN_T + 0.42, 0.14], [IGN_T + 0.85, 0.15]]) burst(c0, 0.025, u => g0 * (rnd() * 2 - 1) * Math.exp(-u * 220));
  burst(IGN_T + 0.55, 3.2, u => 0.2 * Math.min(1, u * 1.6) * Math.exp(-u * 0.9) * (rnd() * 2 - 1) * 0.4 + 0.08 * Math.sin(TAU * 90 * u) * Math.exp(-u * 1.2) * Math.min(1, u * 3));
  for (const [a0, g0] of [[1, 6], [4, 22], [4, 27], [8, 12], [8, 19], [8, 33]]) { if (actAt(S[a0].t0 + span(a0) * g0 / 34) !== a0) continue; const t0 = S[a0].t0 + span(a0) * g0 / 34; burst(t0, 0.42, u => { const f = 1750 - 900 * u / 0.42 + 60 * Math.sin(u * 70); return 0.028 * Math.sin(TAU * f * u) * Math.exp(-u * 5.5) * (0.6 + 0.4 * Math.sin(u * 44)); }); }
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
  fs.writeFileSync(path.join(OUT, 'keeper_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'THE KEEPER OF THE TOWER — voice-over cue sheet (Kokoro bm_george takes = voice_1..9.mp3)\nEach voice_N.mp3 starts at section t0 + 0.6 s.\n\n';
  S.forEach((s, i) => { cue += `${i + 1}  ${s.t0.toFixed(1)}s – ${s.t1.toFixed(1)}s  (voice ${(s.dur).toFixed(1)}s)  ${NARR[i].slice(0, 90)}…\n`; });
  cue += '\nFact status: Tower of Hercules height (~57 m), Roman origin, spiral ramp (hypothesis from drawings/masonry scars), chambers (Roman lighthouse descriptions), continuing operation — all supported. Fuel load weights, keeper-living details, day-cycle specifics — plausible reconstruction, not directly attested.\n';
  fs.writeFileSync(path.join(OUT, 'keeper_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'keeper_mux.sh'), `#!/bin/sh
# usage: ./keeper_mux.sh keeper_2_5d.mp4 out_final.mp4   (run from this folder; needs voice_1..9.mp3)
cd "$(dirname "$0")"
FF=$(node -e "console.log(require('ffmpeg-static'))")
N=$(ls voice_*.mp3 2>/dev/null | grep -Ec '^voice_[0-9]+\\.mp3$')
echo N=$N
mapfile -t DELAYS < <(node -e "
const T=require('./timings.json');
for(let i=0;i<$N;i++) console.log(Math.round((T.sections[i].t0+0.6)*1000));
")
INPUTS="-i "$1""
for i in $(seq 1 "$N"); do INPUTS="$INPUTS -i voice_$i.mp3"; done
FC="[0:a]volume=0.5[bg];"
MIX="[bg]"
for i in $(seq 1 "$N"); do
  d=\${DELAYS[$((i-1))]}
  FC="$FC[$i:a]aformat=sample_rates=44100,adelay=\${d}|\${d},volume=1.5[v$i];"
  MIX="$MIX[v$i]"
done
FC="$FC\${MIX}amix=inputs=$((N+1)):duration=first:dropout_transition=0:normalize=0[a]"
"$FF" -y $INPUTS -filter_complex "$FC" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$2"
echo MUX_OK "$2"
`);
}

// ── CLI ──────────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of String(arg || '3,12,30').split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `keeper_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, PNG(canvas)); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'keeper_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const wav = path.join(OUT, 'keeper_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `keeper_${DEEP ? '2_5d' : '2d'}.mp4`);
    let FFBIN = 'ffmpeg'; try { FFBIN = require('ffmpeg-static') || FFBIN; } catch (e) {}
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(RAW(canvas))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 300 === 0) console.log('frame', i, 'of', Math.floor(FPS * DUR)); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
