'use strict';
// THE FOG SHIFT — "Then the fog arrived." 56 s, 16:9, Point Reyes fog-signal sequence (same engine/style as lighthouse.js)
//   node fog.js still deep|flat 3,12,30      node fog.js video deep|flat      node fog.js audio | assets
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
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
const W = 1920, H = 1080, FPS = 30, SR = 44100;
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


// ── story: narration → section windows → shots → captions (voice fits the picture, §4) ──
const NARR = require('./narration.json');
const ffprobeBin = (() => { try { return require('@ffprobe-installer/ffprobe').path; } catch (e) { return 'ffprobe'; } })();
const mp3Dur = (() => { const c = {}; return f => { if (c[f] !== undefined) return c[f]; let d = null; try { d = parseFloat(execFileSync(ffprobeBin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()); } catch (e) {} c[f] = d; return d; }; })();
const LEAD = 0.6, GAP = 1.1, TAIL = 0.5, OUTRO = 6.0, CPS = 0.0588, PAUSE = 0.9;
const SEC = NARR.map((txt, i) => { const vf = path.join(__dirname, `voice_${i + 1}.mp3`); const d = mp3Dur(vf); return { txt, dur: d || txt.length * CPS + PAUSE, est: d == null, t0: 0, t1: 0 }; });
let Tacc = 0; for (const s of SEC) { s.t0 = +Tacc.toFixed(2); s.t1 = +(Tacc + LEAD + s.dur + TAIL).toFixed(2); Tacc = s.t1 + GAP; }
const DUR = +(Tacc - GAP + OUTRO).toFixed(2);
const AS = i => (i <= 0 ? 0 : i >= SEC.length ? DUR : SEC[i].t0 - GAP / 2), AE = i => (i >= SEC.length - 1 ? DUR : SEC[i + 1].t0 - GAP / 2);
// 17 shots across the 8 acts: [f0, f1, kind] fractions of each act window
const SHOT_F = [
  [[0, 0.5, 'wideDawn'], [0.5, 1, 'title']],
  [[0, 0.45, 'walkIn'], [0.45, 0.78, 'skyWatch'], [0.78, 1, 'tally']],
  [[0, 0.16, 'rampReveal'], [0.16, 0.4, 'cutaway'], [0.4, 1, 'rampClimb']],
  [[0, 0.6, 'tlHaul'], [0.6, 0.82, 'chores'], [0.82, 1, 'stackWatch']],
  [[0, 0.42, 'duskWide'], [0.42, 1, 'ignite']],
  [[0, 0.45, 'nightWide'], [0.45, 0.75, 'summitFeed'], [0.75, 1, 'nightWide2']],
  [[0, 0.38, 'dawnSummit'], [0.38, 1, 'pullBack']],
  [[0, 0.5, 'modernWide'], [0.5, 1, 'modernClose']],
];
const SHOTS = [];
SHOT_F.forEach((fr, i) => fr.forEach(([f0, f1, kind]) => SHOTS.push({ t0: AS(i) + (AE(i) - AS(i)) * f0, t1: AS(i) + (AE(i) - AS(i)) * f1, kind, act: i })));
const shotAt = t => { for (const s of SHOTS) if (t >= s.t0 && t < s.t1) return s; return SHOTS[SHOTS.length - 1]; };
// story beats
const IGN_T = AS(4) + (AE(4) - AS(4)) * 0.62;                       // he touches flame to the stack
const TL0 = AS(3) + (AE(3) - AS(3)) * 0.05, TL1 = AS(3) + (AE(3) - AS(3)) * 0.58;   // the time-lapse haul montage
const CHORES0 = AS(3) + (AE(3) - AS(3)) * 0.63, CHORES1 = AS(3) + (AE(3) - AS(3)) * 0.80;
const SF0 = AS(5) + (AE(5) - AS(5)) * 0.47, SF1 = AS(5) + (AE(5) - AS(5)) * 0.73;   // feeding the fire at night
const EMBER0 = AS(6) + (AE(6) - AS(6)) * 0.1, EMBER1 = AS(6) + (AE(6) - AS(6)) * 0.3;
const tau = t => (t < TL0 || t > TL1 ? t : TL0 + (t - TL0) * 3);    // keeper time ×3 inside the montage
const fireI = t => { if (t < IGN_T) return 0; return ramp(t, IGN_T, IGN_T + 1.4) * (1 - ramp(t, EMBER0, EMBER1)) * (0.82 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 3.1)); };
const SHIP0 = AS(5) + (AE(5) - AS(5)) * 0.05, SHIP1 = AE(5) - 4;
const wind = t => t < AS(1) ? 0.2 : t < AS(4) ? 0.3 : t < AS(5) ? 0.45 : t < AS(7) ? 0.52 : t < AS(8) ? 0.3 : 0.18;
const fogD = t => t < AS(1) ? 0.28 : t < AS(4) ? 0.16 : t < AS(5) ? 0.28 : t < AS(7) ? 0.36 : t < AS(8) ? 0.24 : 0.18;
// sky palettes, lerped between anchors as the day turns
const PAL = {
  predawn: { top: '#0a1124', mid: '#1c2c4a', hor: '#6a4a44', sea0: '#1c2e44', sea1: '#081020', star: 0.55, moon: 1, city: 0 },
  day:     { top: '#2a4166', mid: '#476080', hor: '#93a7ba', sea0: '#2c4a66', sea1: '#0e1828', star: 0, moon: 0, city: 0 },
  dusk:    { top: '#2b3550', mid: '#5c4a60', hor: '#c07a48', sea0: '#3a3a52', sea1: '#0c1320', star: 0.05, moon: 0, city: 0 },
  night:   { top: '#050810', mid: '#0d1626', hor: '#2e2832', sea0: '#0e1828', sea1: '#04080f', star: 0.95, moon: 0.5, city: 0 },
  dawn2:   { top: '#16223a', mid: '#39466a', hor: '#a8845e', sea0: '#24384e', sea1: '#0a1220', star: 0.12, moon: 0, city: 0 },
  modern:  { top: '#0b1528', mid: '#1e2f4e', hor: '#4a3c4a', sea0: '#14243a', sea1: '#060c16', star: 0.3, moon: 0, city: 1 },
};
const hexMix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); const h = v => ('0' + v.toString(16)).slice(-2); return '#' + h(c(16)) + h(c(8)) + h(c(0)); };
const ANCH = [];
[[0, 'predawn'], [AS(1), 'day'], [AS(4) - 8, 'day'], [AS(4) + 26, 'dusk'], [AS(5), 'night'], [EMBER0 - 10, 'night'], [EMBER0 + 16, 'dawn2'], [AS(7) - 6, 'day'], [AS(7), 'modern'], [DUR, 'modern']].forEach(([tt, kk]) => ANCH.push([tt, PAL[kk]]));
function skyPal(t) {
  if (t <= ANCH[0][0]) return ANCH[0][1];
  for (let i = 1; i < ANCH.length; i++) if (t <= ANCH[i][0]) {
    const k = (t - ANCH[i - 1][0]) / Math.max(0.01, ANCH[i][0] - ANCH[i - 1][0]), A = ANCH[i - 1][1], B = ANCH[i][1];
    return { top: hexMix(A.top, B.top, k), mid: hexMix(A.mid, B.mid, k), hor: hexMix(A.hor, B.hor, k), sea0: hexMix(A.sea0, B.sea0, k), sea1: hexMix(A.sea1, B.sea1, k), star: lerp(A.star, B.star, k), moon: lerp(A.moon, B.moon, k), city: lerp(A.city, B.city, k) };
  }
  return ANCH[ANCH.length - 1][1];
}
// captions: narration split into ≤95-char lines, spread across each voice window proportionally
function splitCaps(txt) {
  const sents = txt.replace(/\u2014/g, '\u2014 ').split(/(?<=[.?!]) +/);
  const out = []; let cur = '';
  for (let s of sents) { s = s.replace(/\u2014 /g, '\u2014').trim(); if (!s) continue; if ((cur + ' ' + s).trim().length <= 95) cur = (cur ? cur + ' ' : '') + s; else { if (cur) out.push(cur); cur = s; } }
  if (cur) out.push(cur); return out;
}
const LINES = [];
for (let i = 0; i < SEC.length; i++) {
  const s = SEC[i], lines = splitCaps(s.txt), w = lines.map(l => l.length), W2 = w.reduce((a, b) => a + b, 0), win0 = s.t0 + LEAD, win1 = s.t1;
  let ct = win0;
  for (let j = 0; j < lines.length; j++) { const d = (win1 - win0) * w[j] / W2; LINES.push({ t: +ct.toFixed(2), max: +(j === lines.length - 1 ? win1 - ct : d - 0.12).toFixed(2), txt: lines[j] }); ct += d; }
}
const blink2 = (() => { const bs = []; for (let i = 0; i < DUR / 2.7; i++) bs.push(0.8 + i * 2.7 + hash(i + 31) * 1.8); return bs; })();
const blinkAmt2 = t => blink2.reduce((m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.085), 0);

// ── world constants ──────────────────────────────────────────────────────────
const TWX = -430, TWH = 9120, PLAT = -TWH, TURN = 1140, HORIZON = -170;
const FX = TWX + 30, FY = PLAT - 6;

// ── camera ──────────────────────────────────────────────────────────────────
function layer(cam, p) { const pe = DEEP ? p : 1, cx = cam.x * pe, zl = cam.z; return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cam.y) * zl + H / 2 }; }
function camAt(t) {
  const s = shotAt(t), k = s.kind, u = ramp(t, s.t0, s.t1);
  if (k === 'wideDawn') { const z = lerp(0.105, 0.118, u); return { z, x: lerp(700, 620, u), y: lerp(-4600, -4460, u) }; }
  if (k === 'title') { const z = lerp(0.46, 0.54, u); return { z, x: lerp(-260, -180, u), y: lerp(-2900, -2600, u) }; }
  if (k === 'walkIn') { const kp = kpos(t), z = 1.05; return { z, x: kp.x + 240, y: -(860 - 540) / z }; }
  if (k === 'skyWatch') { const z = 1.18; return { z, x: 880, y: -(860 - 540) / z }; }
  if (k === 'tally') { const z = 1.22; return { z, x: 1120, y: -(860 - 540) / z }; }
  if (k === 'rampReveal') { const z = 0.5; return { z, x: TWX + 140, y: lerp(-2100, -3500, u) - 320 / z }; }
  if (k === 'rampClimb') { const kp = kpos(t), z = 0.9; return { z, x: kp.x + 300, y: kp.y - 320 / z }; }
  if (k === 'tlHaul') { const z = 0.98; return { z, x: -20, y: -(860 - 540) / z }; }
  if (k === 'chores') { const z = 1.28; return { z, x: 1150, y: -(860 - 540) / z }; }
  if (k === 'stackWatch') { const z = 1.02; return { z, x: TWX + 10, y: PLAT - 320 / z }; }
  if (k === 'duskWide') { const z = lerp(0.105, 0.118, u); return { z, x: lerp(560, 620, u), y: lerp(-4600, -4740, u) }; }
  if (k === 'ignite') { const z = 1.06; return { z, x: TWX + 60, y: PLAT - 320 / z }; }
  if (k === 'nightWide') { const z = 0.1; return { z, x: lerp(560, 640, u), y: -4750 }; }
  if (k === 'summitFeed') { const z = 1.06; return { z, x: TWX + 50, y: PLAT - 320 / z }; }
  if (k === 'nightWide2') { const z = lerp(0.1, 0.11, u); return { z, x: lerp(640, 560, u), y: -4750 }; }
  if (k === 'dawnSummit') { const z = 1.1; return { z, x: TWX + 40, y: PLAT - 320 / z }; }
  if (k === 'pullBack') { const z = lerp(0.5, 0.125, u); return { z, x: TWX + 120, y: lerp(PLAT - 320 / 0.5, -5150, sm(u)) }; }
  if (k === 'modernWide') { const z = lerp(0.105, 0.118, u); return { z, x: lerp(620, 700, u), y: -4820 }; }
  if (k === 'modernClose') { const z = lerp(0.55, 0.68, u); return { z, x: TWX + 90, y: PLAT - 430 / z }; }
  return { z: 0.5, x: 0, y: -1000 };
}

// ── keeper: path, gait, pose, face, costume ─────────────────────────────────
const CP4 = 6.0, CP5 = 3.4;
const XK4 = [[0, -20], [0.9, -20], [2.1, -192], [3.3, -168], [3.5, -168], [4.6, -110], [6.0, -20]];
const YK4 = [[0, 0], [2.1, 0], [3.3, -250], [3.5, -250], [4.6, 0], [6.0, 0]];
const XK5 = [[0, TWX - 95], [0.6, TWX - 95], [0.85, TWX - 30], [1.3, TWX - 30], [1.56, TWX + 5], [2.0, TWX + 5], [2.22, TWX - 30], [2.85, TWX - 30], [3.15, TWX - 95], [3.4, TWX - 95]];
const CARRY = { Ls: 40, Le: 48, Rs: 42, Re: 48 };
const KF4 = [[0, 'pick', {}], [0.55, 'pick', {}], [0.9, 'walk', { ...CARRY, lean: 0.1 }], [2.1, 'walk', { ...CARRY, lean: 0.14 }], [2.3, 'walk', { ...CARRY, lean: 0.16 }], [3.3, 'pick', {}], [3.5, 'pick', {}], [3.7, 'walkL', { lean: 0.05 }], [4.6, 'walkL', {}], [6.0, 'walkL', {}]];
const KF5 = [[0, 'pick', {}], [0.6, 'pick', {}], [0.85, 'walk', { ...CARRY, lean: 0.08 }], [1.3, 'walk', { ...CARRY, lean: 0.08 }], [1.56, 'strike', {}], [2.0, 'strike', {}], [2.22, 'walkL', {}], [2.85, 'walkL', {}], [3.15, 'pick', {}], [3.4, 'pick', {}]];
function kpos(t) {
  const s = shotAt(t), k = s.kind;
  if (k === 'walkIn') { if (t < s.t0 + 0.8) return { x: 1180, y: 0, vis: 0 }; const u = ramp(t, s.t0 + 1.2, s.t1 - 9); return { x: lerp(1180, 640, u), y: 0, vis: 1 }; }
  if (k === 'skyWatch') return { x: 640, y: 0, vis: 1 };
  if (k === 'tally') return { x: 930, y: 0, vis: 1 };
  if (k === 'rampClimb') { const u = ramp(t, s.t0 + 2, s.t1 - 3); const h = lerp(1750, 5400, u); const ph = h / TURN * 6.283, rr = lerp(210, 150, h / TWH); return { x: TWX + Math.cos(ph) * rr, y: -h, vis: 1, ramp: 1 }; }
  if (k === 'tlHaul') { const ph4 = tau(t) % CP4; return { x: kfValSmooth(XK4, ph4, -20), y: kfValSmooth(YK4, ph4, 0), vis: 1 }; }
  if (k === 'chores') return { x: 980, y: 0, vis: 1 };
  if (k === 'stackWatch') return { x: TWX - 165, y: PLAT, vis: 1 };
  if (k === 'ignite') return { x: TWX - 45, y: PLAT, vis: 1 };
  if (k === 'summitFeed') { const ph5 = (t - s.t0) % CP5; return { x: kfValSmooth(XK5, ph5, TWX - 95), y: PLAT, vis: 1 }; }
  if (k === 'dawnSummit') return { x: TWX - 175, y: PLAT, vis: 1 };
  return { x: 0, y: 0, vis: 0 };
}
function kspeed(t) {
  const c = kpos(t); if (!c.vis) return 0;
  const a = kpos(t - 0.03), b = kpos(t + 0.03);
  if (!a.vis || !b.vis) return c.ramp ? 62 : 0;
  const dx = (b.x - a.x) / 0.06, dy = (b.y - a.y) / 0.06;
  if (Math.abs(dx) > 420 || Math.abs(dy) > 420) return c.ramp ? 62 : 0;
  return Math.hypot(dx, dy);
}
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const s = shotAt(t), k = s.kind;
  if (k === 'walkIn') return poseAt([[0, 'walk', { lean: 0.08 }]], 0);
  if (k === 'skyWatch') { const a = ramp(t, s.t0 + 2.5, s.t0 + 3.5), b = ramp(t, s.t0 + 9, s.t0 + 10.5); return poseAt([[0, 'stand', {}], [1, 'stare', { headTilt: -0.14 }]], a * (1 - b)); }
  if (k === 'tally') { const cyc = ((t - s.t0) % 2.6) / 2.6; return poseAt([[0, 'kneel', { lean: 0.2 }], [0.55, 'pick', { lean: 0.4 }], [0.8, 'kneel', { lean: 0.2 }]], cyc); }
  if (k === 'rampClimb') return poseAt([[0, 'walk', { lean: 0.15 }]], 0);
  if (k === 'tlHaul') return poseAt(KF4, tau(t) % CP4);
  if (k === 'chores') { const cyc = ((t - s.t0) % 1.7) / 1.7; return poseAt([[0, 'pick', { lean: 0.42 }], [0.55, 'pick', { lean: 0.46 }], [0.8, 'strike', { lean: 0.5 }]], cyc); }
  if (k === 'stackWatch') return poseAt([[0, 'stand', { headTilt: -0.08 }]], 0);
  if (k === 'ignite') return poseAt([[0, 'kneel', { lean: 0.22 }], [1, 'stand', {}]], ramp(t, IGN_T - 0.8, IGN_T + 1.6));
  if (k === 'summitFeed') return poseAt(KF5, (t - s.t0) % CP5);
  if (k === 'dawnSummit') return poseAt([[0, 'stand', { headTilt: -0.1 }]], 0);
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace(t) {
  const s = shotAt(t), k = s.kind;
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0;
  if (k === 'walkIn') psi = 2;
  if (k === 'skyWatch') { psi = 1; pitch = 0.25 * ramp(t, s.t0 + 2.5, s.t0 + 3.5); gy = -0.4; }
  if (k === 'tally') { psi = 1; pitch = 0.3; gy = 0.5; }
  if (k === 'rampClimb') { const dxn = kpos(Math.min(t + 0.5, s.t1 - 0.1)).x - kpos(Math.max(t - 0.5, s.t0 + 0.1)).x; psi = dxn >= 0 ? 0 : 2; }
  if (k === 'tlHaul') { const ph4 = tau(t) % CP4; psi = 2 * (ramp(ph4, 3.6, 3.9) - ramp(ph4, 5.7, 6.0)); pitch = 0.18; }
  if (k === 'chores') { psi = 1; pitch = 0.28; gy = 0.5; }
  if (k === 'stackWatch' || k === 'dawnSummit') { psi = 0; pitch = 0.14; gy = -0.3; }
  if (k === 'ignite') { psi = 0; pitch = 0.2; gy = -0.3; }
  if (k === 'summitFeed') { const ph5 = (t - s.t0) % CP5; psi = 0; pitch = 0.2; gy = -0.3; }
  return { psi, pitch, gx, gy, blink: blinkAmt2(t), fear, smile: 0 };
}
const KEEP = { skin: '#d8b08a', skinD: '#b58c66', shirt: '#a8793f', shirtD: '#7d5829', pants: '#4a3a2c', pantsD: '#33271c', hair: '#3a2c22', shoe: '#2e2318', torsoW: 26, legW: 11, armW: 10, hood: 0, skirt: 1, trim: '#6b4a26', belt: '#3a2a1a', windSh: 0 };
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


// ── sky (palette-driven) ────────────────────────────────────────────────────
function drawSky(ctx, cam, t) {
  const L = layer(cam, 1), P = skyPal(t), hy = clamp(L.sy(HORIZON), -400, H + 400), fd = fogD(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, P.top); g.addColorStop(0.7, P.mid); g.addColorStop(1, P.hor); ctx.fillStyle = g; } else ctx.fillStyle = P.mid;
  ctx.fillRect(0, 0, W, H);
  if (P.star > 0.02) for (let i = 0; i < 90; i++) { const a2 = P.star * (0.3 + 0.7 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); if (a2 < 0.02) continue; ctx.fillStyle = `rgba(230,236,255,${a2})`; ctx.fillRect(hash(i) * W, hash(i + 50) * Math.max(0, Math.min(hy, H) - 40), 2.4, 2.4); }
  if (P.moon > 0.02) { const mx = 1500 - L.sx(0) * 0.02, my = Math.min(hy - 160, 170);
    if (DEEP) { const gl = ctx.createRadialGradient(mx, my, 6, mx, my, 360); gl.addColorStop(0, `rgba(210,225,255,${0.5 * P.moon * (1 - 0.3 * fd)})`); gl.addColorStop(1, 'rgba(210,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(mx - 370, my - 370, 740, 740); }
    ctx.fillStyle = `rgba(232,238,252,${(0.95 - 0.5 * fd) * P.moon})`; ctx.beginPath(); ctx.arc(mx, my, 54, 0, 6.283); ctx.fill();
    ctx.fillStyle = `rgba(150,165,195,${0.35 * P.moon})`; for (const [dx, dy, r] of [[-14, -10, 12], [18, 12, 9], [6, -24, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.283); ctx.fill(); } }
  if (P.city > 0.02) for (let i = 0; i < 46; i++) { const lx = hash(i + 61) * W, ly = hy + 6 + hash(i + 71) * 10, tw2 = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.3); ctx.fillStyle = `rgba(255,214,140,${P.city * (0.25 + 0.5 * tw2)})`; ctx.fillRect(lx, ly, 3, 3); }
  ctx.fillStyle = '#141d2e'; ctx.beginPath(); ctx.moveTo(0, hy + 2); for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x, hy - 14 - 40 * (0.5 + 0.5 * Math.sin(x * 0.009 + 1.3) * Math.sin(x * 0.0037 + 0.4))); ctx.lineTo(W + 60, hy + 2); ctx.closePath(); ctx.fill();
  if (hy < H) {
    if (DEEP) { g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, P.sea0); g.addColorStop(1, P.sea1); ctx.fillStyle = g; } else ctx.fillStyle = P.sea0;
    ctx.fillRect(0, hy, W, Math.max(0, H - hy));
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,210,240,0.10)';
    for (let r = 0; r < 14; r++) { const y = hy + 8 + r * r * 3.4 + r * 7; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.03 + t * 1.0 + r * 2.1) * (1.2 + r * 0.3); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
    if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const k = i / 22, y = hy + 6 + k * k * 300, w2 = 8 + k * 110 * hash(i + Math.floor(t * 3)); if (y > H) break; ctx.fillStyle = `rgba(200,220,255,${0.16 * (1 - k) * (1 - 0.5 * fd)})`; ctx.fillRect(1500 - L.sx(0) * 0.02 - w2 / 2 + (hash(i * 3 + Math.floor(t * 2)) - 0.5) * 50 * k, y, w2, 3); } ctx.restore(); }
  }
}

// ── the Roman tower, its spiral ramp, the summit and the light ─────────────
function rampX(h) { const ph = h / TURN * 6.283, rr = lerp(212, 148, h / TWH) + 26; return { x: TWX + Math.cos(ph) * rr, ph }; }
function drawTower(ctx, cam, t, modern) {
  const L = layer(cam, 1), z = L.zl, S = L.sx, Y = L.sy, bw = 150, tw = 96, yb = 0, yt = PLAT;
  if (S(TWX + 340) < -80 || S(TWX - 340) > W + 80) return;
  ctx.save(); ctx.globalAlpha = clamp(1 - 0.6 * fogD(t), 0.3, 1);
  if (z < 0.55) { ctx.fillStyle = '#171d26'; ctx.beginPath(); ctx.moveTo(S(TWX - 780), Y(-30)); ctx.quadraticCurveTo(S(TWX - 420), Y(-110), S(TWX), Y(-70)); ctx.quadraticCurveTo(S(TWX + 460), Y(-30), S(TWX + 900), Y(300)); ctx.lineTo(S(TWX + 900), Y(600)); ctx.lineTo(S(TWX - 900), Y(600)); ctx.closePath(); ctx.fill(); }
  let f = modern ? '#9a9284' : '#9a8f7a'; if (DEEP) { const g = ctx.createLinearGradient(S(TWX - bw), 0, S(TWX + bw), 0); g.addColorStop(0, modern ? '#cfc4ae' : '#d5c9b0'); g.addColorStop(0.5, modern ? '#a89c86' : '#ac9f84'); g.addColorStop(1, modern ? '#5c5a52' : '#5e584a'); f = g; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(S(TWX - bw), Y(yb)); ctx.lineTo(S(TWX + bw), Y(yb)); ctx.lineTo(S(TWX + tw), Y(yt)); ctx.lineTo(S(TWX - tw), Y(yt)); ctx.closePath(); ctx.fill();
  if (z > 0.18) { ctx.strokeStyle = 'rgba(30,28,24,0.22)'; ctx.lineWidth = Math.max(1, 1.6 * z); ctx.beginPath(); const step = z > 0.5 ? 110 : 260; for (let wy = -step; wy > PLAT + 60; wy -= step) { const hw = lerp(bw, tw, -wy / TWH); ctx.moveTo(S(TWX - hw), Y(wy)); ctx.lineTo(S(TWX + hw), Y(wy)); } ctx.stroke(); }
  ctx.fillStyle = '#332f28'; ctx.fillRect(S(TWX - bw - 12), Y(-40), (2 * bw + 24) * z, 40 * z);
  if (z > 0.5 && !modern) { ctx.fillStyle = '#14110c'; ctx.fillRect(S(TWX - 40), Y(-110), 80 * z, 110 * z); ctx.beginPath(); ctx.arc(S(TWX), Y(-110), 40 * z, Math.PI, 0); ctx.fill(); }
  // the spiral ramp: back half behind the body, front half on top
  const rstep = z > 0.4 ? 56 : 130;
  const seg = (h0, h1, front) => { const a = rampX(h0), b = rampX(h1), mph = (a.ph + b.ph) / 2; if ((Math.sin(mph) > 0) !== front) return; const wd = 36; ctx.strokeStyle = front ? (modern ? 'rgba(0,0,0,0)' : '#b3a78e') : 'rgba(60,55,45,0.55)'; if (modern && front) return; ctx.lineWidth = wd * z; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(S(a.x - wd / 2), Y(-h0)); ctx.lineTo(S(b.x - wd / 2), Y(-h1)); ctx.lineTo(S(b.x + wd / 2), Y(-h1)); ctx.lineTo(S(a.x + wd / 2), Y(-h0)); ctx.closePath(); ctx.fillStyle = front ? '#b3a78e' : 'rgba(52,48,40,0.7)'; ctx.fill(); if (z > 0.35) { ctx.strokeStyle = 'rgba(40,36,30,0.3)'; ctx.lineWidth = Math.max(1, 1.4 * z); ctx.stroke(); } };
  for (let h = 0; h < TWH - rstep; h += rstep) seg(h, h + rstep, false);
  // chamber window slots at the three levels
  if (z > 0.3 && !modern) for (const lv of [0.2, 0.48, 0.76]) { const wy = -TWH * lv, hw = lerp(bw, tw, lv) * 0.4; ctx.fillStyle = '#171310'; ctx.fillRect(S(TWX - hw), Y(wy - 54), 2 * hw * z, 54 * z); }
  if (modern) {
    // gallery deck, lantern room with the electric lamp, dome
    ctx.fillStyle = '#2b2e3d'; ctx.fillRect(S(TWX - 150), Y(yt - 12), 300 * z, 20 * z);
    ctx.strokeStyle = '#2b2e3d'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.moveTo(S(TWX - 150), Y(yt - 50)); ctx.lineTo(S(TWX + 150), Y(yt - 50)); for (let x = -150; x <= 150; x += 30) { ctx.moveTo(S(TWX + x), Y(yt - 12)); ctx.lineTo(S(TWX + x), Y(yt - 50)); } ctx.stroke();
    const lx0 = TWX - 80, lx1 = TWX + 80, ly0 = yt - 50, ly1 = yt - 180, pulse = 0.5 + 0.5 * Math.cos(beamAng(t));
    ctx.fillStyle = `rgb(${190 + 60 * pulse | 0},${205 + 45 * pulse | 0},${235})`; ctx.fillRect(S(lx0), Y(ly1), (lx1 - lx0) * z, (ly0 - ly1) * z);
    ctx.strokeStyle = '#20222f'; ctx.lineWidth = Math.max(2, 5 * z); ctx.strokeRect(S(lx0), Y(ly1), (lx1 - lx0) * z, (ly0 - ly1) * z); ctx.beginPath(); for (const x of [-40, 0, 40]) { ctx.moveTo(S(TWX + x), Y(ly1)); ctx.lineTo(S(TWX + x), Y(ly0)); } ctx.stroke();
    ctx.fillStyle = '#5b2530'; ctx.beginPath(); ctx.moveTo(S(lx0 - 14), Y(ly1)); ctx.lineTo(S(lx1 + 14), Y(ly1)); ctx.quadraticCurveTo(S(TWX), Y(ly1 - 110), S(TWX), Y(ly1 - 96)); ctx.quadraticCurveTo(S(TWX), Y(ly1 - 110), S(lx0 - 14), Y(ly1)); ctx.fill();
  } else {
    // summit platform: parapet, wood store, laid stack (the fire bed)
    ctx.fillStyle = '#8f8878'; ctx.fillRect(S(TWX - tw - 26), Y(PLAT - 46), (2 * tw + 52) * z, 46 * z);
    ctx.fillStyle = '#6f695c'; ctx.fillRect(S(TWX - tw - 26), Y(PLAT - 54), (2 * tw + 52) * z, 8 * z);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const lx = TWX - 118 + c * 30, ly = PLAT - 8 - r * 15; ctx.fillStyle = r % 2 ? '#6e5230' : '#7e5f36'; ctx.fillRect(S(lx), Y(ly - 11), 26 * z, 11 * z); }
    ctx.fillStyle = '#4a443a'; ctx.beginPath(); ctx.ellipse(S(FX), Y(PLAT - 3), 52 * z, 11 * z, 0, 0, 6.283); ctx.fill();
  }
  for (let h = 0; h < TWH - rstep; h += rstep) seg(h, h + rstep, true);
  ctx.restore();
}
const beamAng = t => t * 1.15;
function drawBeam(ctx, cam, t) {
  const s = shotAt(t), k = s.kind, L = layer(cam, 1), x = L.sx(TWX), y = L.sy(PLAT - 120);
  if (x < -2600 || x > W + 2600) return;
  ctx.save();
  if (k === 'modernWide' || k === 'modernClose') {
    const c = Math.cos(beamAng(t)), len = 2300 * L.zl * Math.abs(c), wd = (46 + 110 * (1 - Math.abs(c))) * L.zl;
    if (DEEP) ctx.globalCompositeOperation = 'lighter';
    for (const dir of [1, -1]) { const ex = x + dir * len * Math.sign(c || 1); let g; if (DEEP) { g = ctx.createLinearGradient(x, y, ex, y); g.addColorStop(0, 'rgba(225,238,255,0.5)'); g.addColorStop(1, 'rgba(225,238,255,0)'); } else g = 'rgba(225,238,255,0.22)'; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 8 * L.zl); ctx.lineTo(ex, y - wd * 1.6); ctx.lineTo(ex, y + wd * 1.6); ctx.lineTo(x, y + 8 * L.zl); ctx.closePath(); ctx.fill(); }
    if (DEEP) { const r = (200 + 150 * (1 - Math.abs(c))) * L.zl, g = ctx.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, `rgba(235,242,255,${0.4 + 0.3 * (1 - Math.abs(c))})`); g.addColorStop(1, 'rgba(235,242,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  } else {
    const I = fireI(t);
    if (I > 0.02) {
      const fl = 0.5 + 0.5 * Math.sin(t * 2.3);
      if (DEEP) ctx.globalCompositeOperation = 'lighter';
      const c = Math.cos(t * 0.45), len = 1500 * L.zl, wd = (150 + 60 * fl) * L.zl;
      for (const dir of [1, -1]) { const ex = x + dir * len * Math.sign(c || 1); let g; if (DEEP) { g = ctx.createLinearGradient(x, y, ex, y); g.addColorStop(0, `rgba(255,190,110,${0.14 * I})`); g.addColorStop(1, 'rgba(255,190,110,0)'); } else g = `rgba(255,190,110,${0.06 * I})`; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 30 * L.zl); ctx.lineTo(ex, y - wd); ctx.lineTo(ex, y + wd); ctx.lineTo(x, y + 30 * L.zl); ctx.closePath(); ctx.fill(); }
      const r = (230 + 70 * fl) * L.zl, g2 = ctx.createRadialGradient(x, y, 4, x, y, r); g2.addColorStop(0, `rgba(255,190,110,${0.4 * I})`); g2.addColorStop(1, 'rgba(255,190,110,0)'); ctx.fillStyle = g2; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  ctx.restore();
}

// ── the ship that steers by the light ───────────────────────────────────────
function drawShips(ctx, cam, t) {
  const s = shotAt(t); if (s.kind !== 'nightWide' && s.kind !== 'nightWide2') return;
  if (t < SHIP0 || t > SHIP1 + 4) return;
  const L = layer(cam, 0.7), u = clamp((t - SHIP0) / (SHIP1 - SHIP0), 0, 1);
  const xw = lerp(TWX - 2500, TWX + 2700, u), bob = Math.sin(t * 0.8) * 5, yw = HORIZON + 46 + bob;
  const S = L.sx, Y = L.sy; if (S(xw) < -90 || S(xw) > W + 90) return;
  const sc = 0.5 * L.zl + 0.16;
  ctx.save(); ctx.translate(S(xw), Y(yw)); ctx.scale(sc, sc); ctx.globalAlpha = clamp(1 - 0.4 * fogD(t), 0.4, 1);
  ctx.fillStyle = '#0b0f16'; ctx.beginPath(); ctx.moveTo(-72, 0); ctx.quadraticCurveTo(0, 26, 72, 0); ctx.lineTo(58, -13); ctx.lineTo(-58, -13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0b0f16'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -100); ctx.stroke();
  ctx.fillStyle = '#111826'; ctx.beginPath(); ctx.moveTo(5, -96); ctx.quadraticCurveTo(50, -62, 9, -18); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ── the twelve chambers, cut open (act 3 diagram) ───────────────────────────
function drawCutaway(ctx, t) {
  const a = ramp(t, 0.4, 1.2), b = 1 - ramp(t, CHORES0, CHORES0 + 0.0001), al = a * Math.max(b, 1);
  const cx = W / 2, y0 = 200, hw0 = 215, hw1 = 168, h = 590, lvl = h / 3;
  ctx.save(); ctx.globalAlpha = al;
  ctx.fillStyle = '#26221a'; ctx.beginPath(); ctx.moveTo(cx - hw0, y0 + h); ctx.lineTo(cx - hw1, y0); ctx.lineTo(cx + hw1, y0); ctx.lineTo(cx + hw0, y0 + h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a4234'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#15130e'; ctx.lineWidth = 4;
  for (let i = 1; i < 3; i++) { const yy = y0 + lvl * i; const hw = lerp(hw0, hw1, yy - y0 === 0 ? 0 : (yy - y0) / h); ctx.beginPath(); ctx.moveTo(cx - hw, yy); ctx.lineTo(cx + hw, yy); ctx.stroke(); }
  for (let i = 0; i < 3; i++) { const yy = y0 + lvl * i, hwT = lerp(hw0, hw1, (yy - y0) / h), hwB = lerp(hw0, hw1, (yy + lvl - y0) / h); for (let j = 1; j < 4; j++) { const xx = cx + lerp(-hwB, hwB, j / 4); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + lvl); ctx.stroke(); } }
  for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const yy = y0 + lvl * i, hwT = lerp(hw0, hw1, (yy - y0) / h), hwB = lerp(hw0, hw1, (yy + lvl - y0) / h), xx = cx + lerp(-hwB, hwB, (j + 0.5) / 4), yc = yy + lvl / 2, fl2 = 0.5 + 0.5 * Math.sin(t * 5.3 + i * 2 + j); glow(ctx, xx, yc, 34 + 8 * fl2, '255,170,80', 0.4 + 0.2 * fl2); }
  ctx.fillStyle = '#0d0b08'; ctx.beginPath(); ctx.moveTo(cx - 34, y0 + h); ctx.lineTo(cx - 34, y0 + h - 74); ctx.arc(cx, y0 + h - 74, 34, Math.PI, 0); ctx.lineTo(cx + 34, y0 + h); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function cutawayLabels(ctx, t) {
  outlined(ctx, 'THE PLAN INSIDE', 60, 120, 27);
  outlined(ctx, 'THREE LEVELS', 60, 330, 25);
  outlined(ctx, 'FOUR CHAMBERS ON EACH LEVEL', 1860, 330, 25, 'right');
  outlined(ctx, 'TWELVE ROOMS IN ALL', 60, 790, 25);
}

// ── keeper + props (axe, wood bundle, torch) ────────────────────────────────
function drawAxe(ctx, L, t, d) {
  const cyc = ((t - shotAt(t).t0) % 1.7) / 1.7, up = cyc < 0.55;
  const hx = L.sx(d.handR[0]), hy = L.sy(d.handR[1]), bx = L.sx(1030), by = L.sy(-6);
  const ax = up ? hx + 26 * L.zl : bx - 6 * L.zl, ay = up ? hy + 34 * L.zl : by - 46 * L.zl;
  ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = Math.max(2, 5 * L.zl); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ax, ay); ctx.stroke();
  ctx.fillStyle = '#5a616c'; ctx.beginPath(); ctx.moveTo(ax - 4 * L.zl, ay - 16 * L.zl); ctx.lineTo(ax + 16 * L.zl, ay - 10 * L.zl); ctx.lineTo(ax + 12 * L.zl, ay + 2 * L.zl); ctx.lineTo(ax - 4 * L.zl, ay - 2 * L.zl); ctx.closePath(); ctx.fill();
}
function drawBundle(ctx, L, t, d, kp) {
  const sx = L.sx(d.neck[0] + 14), sy = L.sy(d.neck[1] - 6);
  ctx.fillStyle = '#6e5230'; ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.5); ctx.beginPath(); ctx.ellipse(0, 0, 26 * L.zl, 12 * L.zl, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#5a4326'; ctx.beginPath(); ctx.ellipse(-8 * L.zl, 3 * L.zl, 16 * L.zl, 8 * L.zl, 0.2, 0, 6.283); ctx.fill(); ctx.restore();
}
function drawTorch(ctx, L, t, d) {
  const sx = L.sx(d.handR[0]), sy = L.sy(d.handR[1]);
  ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = Math.max(2, 5 * L.zl); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 10 * L.zl, sy - 22 * L.zl); ctx.stroke();
  const fx = sx + 11 * L.zl, fy = sy - 30 * L.zl;
  glow(ctx, fx, fy, 46 * L.zl, '255,170,80', 0.5);
  ctx.fillStyle = '#ff9836'; ctx.beginPath(); ctx.moveTo(fx - 5 * L.zl, fy + 4 * L.zl); ctx.quadraticCurveTo(fx - 6 * L.zl, fy - 8 * L.zl, fx + Math.sin(t * 9) * 2 * L.zl, fy - 15 * L.zl); ctx.quadraticCurveTo(fx + 6 * L.zl, fy - 8 * L.zl, fx + 5 * L.zl, fy + 4 * L.zl); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(fx, fy - 2 * L.zl, 2.6 * L.zl, 0, 6.283); ctx.fill();
}
function drawWoodPile(ctx, cam, t) {           // work pile + chopping block at the ground station
  const k = shotAt(t).kind; if (k !== 'tally' && k !== 'chores') return;
  const L = layer(cam, 1);
  const log = (wx, wy, w, rot, col, colD) => { const x = L.sx(wx), y = L.sy(wy), lw = w * L.zl; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, lw, 7.5 * L.zl, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = colD; ctx.beginPath(); ctx.ellipse(-lw * 0.92, 0, 4.6 * L.zl, 6.2 * L.zl, 0, 0, 6.283); ctx.fill(); ctx.restore(); };
  const C1 = '#8a683c', C2 = '#745430', E1 = '#c9a86a', E2 = '#b3925a';
  if (k === 'tally') {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) log(1046 + i * 44 + r * 22, -12 - r * 13.5, 40, 0, r % 2 ? C2 : C1, r % 2 ? E2 : E1);
    log(988, -6, 42, 0.06, C2, E2); log(1104, -6, 40, -0.05, C1, E1);
  } else {
    ctx.fillStyle = '#6e5434'; ctx.beginPath(); ctx.ellipse(L.sx(1030), L.sy(-26), 17 * L.zl, 26 * L.zl, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#5c462b'; ctx.beginPath(); ctx.ellipse(L.sx(1030), L.sy(-52), 15 * L.zl, 5 * L.zl, 0, 0, 6.283); ctx.fill();
    log(962, -7, 38, 0.05, C1, E1); log(1096, -6, 36, -0.08, C2, E2); log(1120, -14, 34, 0.12, C1, E1); log(946, -16, 32, -0.1, C2, E2);
  }
}
function drawKeeper(ctx, cam, t) {
  const kp = kpos(t); if (!kp.vis) return null;
  const s = shotAt(t), k = s.kind, L0 = layer(cam, 1);
  let zl = L0.zl;
  if (k === 'rampClimb') { const ph = -kp.y / TURN * 6.283; zl *= 0.94 + 0.06 * (0.5 + 0.5 * Math.sin(ph)); }
  const L = { zl, sx: L0.sx, sy: L0.sy };
  const d = drawPerson(ctx, L, { x: kp.x, y: kp.y, pose: keeperPose(t), face: keeperFace(t), o: KEEP, t, speed: kspeed(t), vx: kspeed(t), gaitPh: gaitPhAt(GP, t), seed: 5 });
  if (k === 'chores') drawAxe(ctx, L, t, d);
  if (k === 'tlHaul' || k === 'rampClimb') drawBundle(ctx, L, t, d, kp);
  if (k === 'ignite' && t < IGN_T + 0.4) drawTorch(ctx, L, t, d);
  return d;
}
function drawSmoke(ctx, L, t, x, y, k) {
  const wv = wind(t);
  for (let i = 0; i < 14; i++) { const age = ((t / 3.4 + i / 14) % 1), px = L.sx(x + age * (90 + 520 * wv) + 14 * Math.sin(age * 9 + i)), py = L.sy(y - age * 330), r = (16 + 80 * age) * L.zl; if (DEEP) { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(185,195,212,${0.4 * k * (1 - age)})`); g.addColorStop(1, 'rgba(185,195,212,0)'); ctx.fillStyle = g; ctx.fillRect(px - r, py - r, 2 * r, 2 * r); } else { ctx.fillStyle = `rgba(190,200,215,${0.3 * k * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r * 0.7, 0, 6.283); ctx.fill(); } }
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

// ── HUD overlays: title cards, fact strips, the time-lapse dial ────────────
function drawClock(ctx, t) {
  const cx = W / 2, cy = 104, r = 44, e = Math.max(0, t - TL0) * 3;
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
  ctx.fillText('TIME-LAPSE ×3', cx, cy + r + 16);
  ctx.restore();
}
function overlays(ctx, t) {
  const s = shotAt(t), k = s.kind, u = (t - s.t0) / (s.t1 - s.t0);
  if (k === 'title') {
    const a = bump(t, s.t0 + 0.6, s.t1 - 0.6, 0.9);
    if (a > 0.02) { ctx.save(); ctx.globalAlpha = a; outlined(ctx, 'THE LIGHTHOUSE KEEPER', W / 2, 400, 58, 'center'); outlined(ctx, 'A DAY (AND NIGHT) IN THE LIFE', W / 2, 492, 28, 'center'); ctx.restore(); }
    if (u > 0.62) outlined(ctx, 'TOWER OF HERCULES · A CORUÑA · SPAIN', 60, 56, 27);
  }
  if (k === 'skyWatch') outlined(ctx, 'FIRST LIGHT — READ THE SKY, COUNT THE WOOD', 60, 56, 27);
  if (k === 'cutaway') cutawayLabels(ctx, t);
  if (k === 'rampClimb') outlined(ctx, 'FUEL WENT UP BY HAND, LIKELY ON THE RAMP', 60, 56, 27);
  if (k === 'tlHaul') drawClock(ctx, t);
  if (k === 'ignite' && t > IGN_T + 1.2) outlined(ctx, 'DUSK — HE LIGHTS THE FIRE', 60, 56, 27);
  if (k === 'nightWide2') outlined(ctx, 'ALL NIGHT · EVERY NIGHT · FOR YEARS', 60, 56, 27);
  if (k === 'pullBack') {
    if (u > 0.42 && u < 0.62) outlined(ctx, 'BY THE 14TH CENTURY, THE RAMP IS GONE', 60, 56, 27);
    if (u > 0.74) outlined(ctx, 'REBUILT AROUND THE ROMAN CORE', 60, 56, 27);
  }
  if (k === 'modernClose') outlined(ctx, 'STILL LIT TODAY', 60, 56, 27);
}

// ── frame composer (draw order per §2.8) ────────────────────────────────────
function renderFrame(ctx, t) {
  const s = shotAt(t), cam = camAt(t), L = layer(cam, 1), k = s.kind;
  ctx.fillStyle = k === 'cutaway' ? '#070609' : '#04060c'; ctx.fillRect(0, 0, W, H);
  if (k === 'cutaway') {
    drawCutaway(ctx, t);
  } else {
    drawSky(ctx, cam, t);
    drawShips(ctx, cam, t);
    if (cam.y > -1500) drawGround(ctx, cam, t);
    for (const o of FOGB) fogLayer(ctx, cam, t, o);
    const behind = k === 'rampClimb' && Math.sin(-kpos(t).y / TURN * 6.283) < -0.06;
    drawWoodPile(ctx, cam, t);
    if (behind) drawKeeper(ctx, cam, t);
    drawTower(ctx, cam, t, k === 'modernWide' || k === 'modernClose');
    if (!behind) drawKeeper(ctx, cam, t);
    const FI = fireI(t);
    if (FI > 0.02 && k !== 'cutaway') {
      drawFire(ctx, L, FX, FY, FI, t, clamp(L.zl * 1.1, 0.45, 1.2));
      glow(ctx, L.sx(FX), L.sy(FY - 60), (280 + 100 * FI) * L.zl, '255,150,60', 0.34 * FI);
      drawSmoke(ctx, L, t, FX + 50, FY - 150, 0.4 * FI);
    }
    drawBeam(ctx, cam, t);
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

// ── sound (procedural, mono) ────────────────────────────────────────────────
function stepTimes() {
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
  const N = SR * DUR, a = new Float32Array(N), rnd = mulberry32(7150), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k >= 0; k++) { const ii = i0 + k; if (ii >= N) break; a[ii] += fn(k / SR, k); } };
  const far = t => { const k = shotAt(t).kind; return (k === 'wideDawn' || k === 'duskWide' || k === 'nightWide' || k === 'nightWide2' || k === 'modernWide' || k === 'title') ? 0.35 : 1; };
  let lp1 = 0, lp2 = 0, lp3 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, w = wind(t);
    lp1 += (n - lp1) * 0.02; lp2 += (lp1 - lp2) * 0.06;
    const gust = 0.6 + 0.4 * Math.sin(t * 0.5 + 2 * Math.sin(t * 0.13));
    a[i] += (lp1 - lp2) * (0.1 + 0.85 * w) * gust * 1.5;
    lp3 += (n - lp3) * 0.004; a[i] += lp3 * 0.5 * (0.7 + 0.3 * Math.sin(t * 0.23));
    const FI = fireI(t) * far(t);
    if (FI > 0.03) {
      a[i] += 0.05 * FI * Math.sin(TAU * 54 * t) + 0.03 * FI * Math.sin(TAU * 108 * t + 1.3);
      if (rnd() < 0.0016 * FI) { const A = 0.05 + 0.12 * rnd(); for (let k = 0; k < 900; k++) { const ii = i + k; if (ii >= N) break; a[ii] += A * Math.exp(-k / 260) * (rnd() * 2 - 1); } }
    }
  }
  const gull = (t0, f0) => burst(t0, 0.5, u => { const env = Math.exp(-u * 6) * Math.min(1, u / 0.04); const f = f0 * (1 - 0.5 * u); return 0.05 * env * Math.sin(TAU * f * u + 2.6 * Math.sin(u * 24)); });
  for (const [tt, ff] of [[AS(1) + 6, 1500], [AS(1) + 13.5, 1750], [AS(2) + 9, 1600], [AS(6) + 5, 1500], [AS(6) + 12, 1700], [AS(6) + 26, 1550]]) gull(tt, ff);
  burst(IGN_T, 1.6, u => { const env = Math.min(1, u / 0.18) * Math.exp(-u * 1.8); return env * (0.16 * (rnd() * 2 - 1) + 0.1 * Math.sin(TAU * (70 + 40 * u) * u)); });
  burst(IGN_T, 0.8, u => Math.exp(-u * 5) * 0.12 * Math.sin(TAU * 48 * u));
  for (let ta = 1.2; ta < TL1 - TL0; ta += CP4) { const tt = TL0 + ta / 3; burst(tt, 0.3, u => 0.1 * Math.exp(-u * 16) * (0.5 * Math.sin(TAU * 180 * u) + (rnd() * 2 - 1))); burst(tt + 0.35, 0.25, u => 0.07 * Math.exp(-u * 22) * (rnd() * 2 - 1)); }
  for (let tt = CHORES0 + 0.8; tt < CHORES1; tt += 1.7) burst(tt, 0.22, u => 0.14 * Math.exp(-u * 26) * (0.6 * Math.sin(TAU * 240 * u) + 0.4 * (rnd() * 2 - 1)));
  for (let tt = SF0 + 1.7; tt < SF1; tt += CP5) burst(tt, 0.5, u => 0.1 * Math.sin(Math.PI * u / 0.5) * (rnd() * 2 - 1) * Math.exp(-u * 3));
  const i0n = Math.floor(AS(5) * SR), i1n = Math.floor(AE(6) * SR);
  for (let i = i0n; i < i1n && i < N; i++) { const t = i / SR; a[i] += 0.02 * Math.sin(TAU * 52 * t) * (0.6 + 0.4 * Math.sin(t * 0.11)); }
  for (const st of stepTimes()) { let lp = 0; burst(st, 0.24, u => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.26; const env = Math.exp(-u * 22) + 0.4 * Math.exp(-Math.pow((u - 0.05) / 0.012, 2)) * (rnd() < 0.5 ? 1 : 0); return 0.16 * env * (lp * 1.8 + 0.3 * n); }); }
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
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

// ── assets ──────────────────────────────────────────────────────────────────
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'lighthouse-keeper_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'THE LIGHTHOUSE KEEPER — a day (and night) in the life\nDelivery: warm documentary voice, measured, a little wonder. Open by actually asking the question. The final line lands soft.\n\n';
  SEC.forEach((s, i) => { cue += `voice_${i + 1}.mp3  starts ${s.t0.toFixed(1)}s (+0.6s lead)  window ${(s.t1 - s.t0).toFixed(1)}s  ${s.txt.length} chars ${s.est ? '[ESTIMATED — no voice_N.mp3 yet]' : '[real TTS]'}\n`; });
  cue += '\nFACT STATUS: Tower of Hercules, A Coruña — Roman, most likely 1st–2nd century AD; nearly 57 m tall; believed the oldest lighthouse still working. Interior: three levels, four chambers each (purpose unknown — hedged on screen). Outer spiral ramp carried the fuel by hand (likely — hedged). Ramp lost by the 14th century; tower rebuilt in the 18th century around the Roman core. Wood is the likely, undocumented fuel.\n';
  fs.writeFileSync(path.join(OUT, 'lighthouse-keeper_voiceover_cues.txt'), cue);
}

// ── CLI ─────────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of String(arg || '3,12,30').split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `lk_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, PNG(canvas)); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'lighthouse-keeper_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'sections') { SEC.forEach((s, i) => console.log(Math.round((s.t0 + LEAD) * 1000))); return; }
  if (cmd === 'info') { console.log(`DUR=${DUR} shots=${SHOTS.length} lines=${LINES.length} est=${SEC.some(s => s.est)}`); console.log('act boundaries:', SHOT_F.map((f, i) => `${i + 1}:${AS(i).toFixed(0)}-${AE(i).toFixed(0)}`).join('  ')); return; }
  if (cmd === 'video') {
    const wav = path.join(OUT, 'lighthouse-keeper_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `lighthouse-keeper_${DEEP ? '2_5d' : '2d'}.mp4`);
    let FFBIN = 'ffmpeg'; try { FFBIN = require('ffmpeg-static') || FFBIN; } catch (e) {}
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(RAW(canvas))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 900 === 0) console.log('frame', i, Math.round(i / FPS) + 's'); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
