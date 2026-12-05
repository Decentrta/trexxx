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


function lerpHex(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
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
const FOGF = [{ p: 1.0, y: -150, h: 160, n: 14, sp: 30, rx0: 320, rx1: 420, sq: 0.2, a: 0.42, c: '170,188,214', seed: 3 }];
const FOGX = [{ p: 1.35, y: -60, h: 200, n: 9, sp: 60, rx0: 380, rx1: 480, sq: 0.24, a: 0.28, c: '185,200,225', seed: 4 }];
function windStreaks(ctx, t, amt) {
  if (amt < 0.3) return; ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const sp = 1700 + 1900 * hash(i + 2), len = 160 + 380 * hash(i + 3), x = ((hash(i) * (W + 900) + t * sp) % (W + 900)) - 450, y = 40 + hash(i + 5) * 840; ctx.strokeStyle = `rgba(215,228,250,${(0.07 + 0.16 * hash(i + 9)) * amt})`; ctx.lineWidth = 1.5 + 2 * hash(i + 4); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + 6 * Math.sin(t * 3 + i)); ctx.stroke(); }
  ctx.restore();
}
function glow(ctx, x, y, r, rgb, a) { if (!DEEP) { ctx.fillStyle = `rgba(${rgb},${a * 0.35})`; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.283); ctx.fill(); return; } ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); }
function Lline(ctx, L, x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w * L.zl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L.sx(x0), L.sy(y0)); ctx.lineTo(L.sx(x1), L.sy(y1)); ctx.stroke(); }
function hgrad(ctx, x0, x1, stops, flat) { if (!DEEP) return flat; const g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function vgrad(ctx, y0, y1, stops, flat) { if (!DEEP) return flat; const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }

function drawSmoke(ctx, L, t, x, y, k) {
  const wv = wind(t);
  for (let i = 0; i < 14; i++) { const age = ((t / 3.4 + i / 14) % 1), px = L.sx(x + age * (90 + 520 * wv) + 14 * Math.sin(age * 9 + i)), py = L.sy(y - age * 330), r = (16 + 80 * age) * L.zl; if (DEEP) { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(185,195,212,${0.4 * k * (1 - age)})`); g.addColorStop(1, 'rgba(185,195,212,0)'); ctx.fillStyle = g; ctx.fillRect(px - r, py - r, 2 * r, 2 * r); } else { ctx.fillStyle = `rgba(190,200,215,${0.3 * k * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r * 0.7, 0, 6.283); ctx.fill(); } }
}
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


// ── story: narration → section windows → shots → captions (voice fits the picture, §4) ──
const NARR = require('./narration.json');
const ffprobeBin = (() => { try { return require('@ffprobe-installer/ffprobe').path; } catch (e) { return 'ffprobe'; } })();
const mp3Dur = (() => { const c = {}; return f => { if (c[f] !== undefined) return c[f]; let d = null; try { d = parseFloat(execFileSync(ffprobeBin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()); } catch (e) {} c[f] = d; return d; }; })();
const LEAD = 0.6, GAP = 1.1, TAIL = 0.5, OUTRO = 6.0, CPS = 0.0588, PAUSE = 0.9;
const SEC = NARR.map((txt, i) => { const vf = path.join(__dirname, `voice_${i + 1}.mp3`); const d = mp3Dur(vf); return { txt, dur: d || txt.length * CPS + PAUSE, est: d == null, t0: 0, t1: 0 }; });
let Tacc = 0; for (const s of SEC) { s.t0 = +Tacc.toFixed(2); s.t1 = +(Tacc + LEAD + s.dur + TAIL).toFixed(2); Tacc = s.t1 + GAP; }
const DUR = +(Tacc - GAP + OUTRO).toFixed(2);
const AS = i => (i <= 0 ? 0 : i >= SEC.length ? DUR : SEC[i].t0 - GAP / 2), AE = i => (i >= SEC.length - 1 ? DUR : SEC[i + 1].t0 - GAP / 2);
const AW = i => AE(i) - AS(i);
// 21 shots across the 7 sequences: [f0, f1, kind] fractions of each act window
const SHOT_F = [
  [[0, 0.30, 'dockWide'], [0.30, 0.62, 'board'], [0.62, 1, 'title']],
  [[0, 0.28, 'packPush'], [0.28, 0.55, 'lookout'], [0.55, 1, 'besetWide']],
  [[0, 0.26, 'mush'], [0.26, 0.50, 'sealHunt'], [0.50, 0.74, 'ridgeHaul'], [0.74, 1, 'campTent']],
  [[0, 0.40, 'strain'], [0.40, 0.68, 'abandon'], [0.68, 1, 'sink']],
  [[0, 0.28, 'oceanCamp'], [0.28, 0.62, 'rowBoats'], [0.62, 1, 'landfall']],
  [[0, 0.30, 'cairdStorm'], [0.30, 0.50, 'sextant'], [0.50, 0.78, 'glacier'], [0.78, 1, 'stromness']],
  [[0, 0.45, 'rollCall'], [0.45, 0.82, 'dockEmpty'], [0.82, 1, 'endCard']],
];
const SHOTS = [];
for (let i = 0; i < SHOT_F.length; i++) for (const [a, b, kind] of SHOT_F[i]) SHOTS.push({ t0: +(AS(i) + AW(i) * a).toFixed(2), t1: +(AS(i) + AW(i) * b).toFixed(2), kind, act: i });
const shotAt = t => { for (const s of SHOTS) if (t >= s.t0 && t < s.t1) return s; return SHOTS[SHOTS.length - 1]; };
// act-anchored events
const SINK_T = AS(3) + AW(3) * 0.74;                       // stern rises, she goes down
const CRACKS = []; for (let i = 0; i < 26; i++) { const t = AS(1) + (AE(4) - AS(1)) * hash(i + 61); if (t > AS(1) + 8 && (t < AS(2) || t > AS(3))) CRACKS.push(+t.toFixed(2)); }
const SHRIEK0 = AS(3) + AW(3) * 0.06, SHRIEK1 = AS(3) + AW(3) * 0.4;   // timbers shrieking under pressure
const ROW0 = AS(4) + AW(4) * 0.30, ROW1 = AS(4) + AW(4) * 0.60;        // six days in the boats
const ROLL0 = AS(6), ROLL1 = AS(6) + AW(6) * 0.38;                     // names light up
const wind = t => t < AS(1) ? 0.25 : t < AS(2) ? 0.42 : t < AS(3) ? 0.5 : t < AS(4) ? 0.62 : t < AS(5) ? 0.78 : t < AS(6) ? 0.9 : 0.22;
const fogD = t => t < AS(1) ? 0.1 : t < AS(2) ? 0.18 : t < AS(3) ? 0.14 : t < AS(4) ? 0.24 : t < AS(5) ? 0.32 : t < AS(6) ? 0.45 : t < AS(6) + AW(6) * 0.45 ? 0.1 : 0.08;
// palettes: dock day → pack grey → emergency cold → storm → polar night → dawn → south georgia → roll call
const PAL = {
  dock:       { top: '#7d97b5', mid: '#a3b6c9', hor: '#c9d4dc', sea0: '#3d5871', sea1: '#152638', star: 0, moon: 0, city: 0 },
  pack:       { top: '#9fb2c4', mid: '#c2ced8', hor: '#dfe5e8', sea0: '#8b9aa8', sea1: '#3a4a58', star: 0, moon: 0, city: 0 },
  emergency:  { top: '#7e95ac', mid: '#a9c0d2', hor: '#dbe6ec', sea0: '#7c93a6', sea1: '#2c3e50', star: 0, moon: 0, city: 0 },
  storm:      { top: '#3c4a58', mid: '#5c6b78', hor: '#8b969e', sea0: '#46525c', sea1: '#161f28', star: 0, moon: 0, city: 0 },
  night:      { top: '#050810', mid: '#0d1626', hor: '#252b36', sea0: '#0e1828', sea1: '#04080f', star: 0.95, moon: 0.6, city: 0 },
  dawn:       { top: '#33475f', mid: '#6a7891', hor: '#d9a86c', sea0: '#41526a', sea1: '#101c2c', star: 0.08, moon: 0, city: 0 },
  southg:     { top: '#5d7d94', mid: '#8aa3ae', hor: '#c2c8b8', sea0: '#3d5871', sea1: '#152638', star: 0, moon: 0, city: 0 },
  roll:       { top: '#0a1124', mid: '#141f38', hor: '#2c3050', sea0: '#101c30', sea1: '#060a14', star: 0.5, moon: 0, city: 0 },
};
const hexMix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); const h = v => v.toString(16).padStart(2, '0'); return `#${h(c(16))}${h(c(8))}${h(c(0))}`; };
const ANCH = [[0, 'dock'], [AS(1), 'pack'], [AS(3), 'emergency'], [AS(3) + AW(3) * 0.35, 'storm'], [AS(4), 'night'], [AS(4) + AW(4) * 0.55, 'dawn'], [AS(5), 'storm'], [AS(5) + AW(5) * 0.6, 'dawn'], [AS(6), 'roll'], [AS(6) + AW(6) * 0.45, 'dock'], [DUR, 'dock']];
function skyPal(t) {
  if (t <= ANCH[0][0]) return PAL[ANCH[0][1]];
  for (let i = 1; i < ANCH.length; i++) if (t <= ANCH[i][0]) {
    const k = (t - ANCH[i - 1][0]) / Math.max(0.01, ANCH[i][0] - ANCH[i - 1][0]), A = PAL[ANCH[i - 1][1]], B = PAL[ANCH[i][1]];
    return { top: hexMix(A.top, B.top, k), mid: hexMix(A.mid, B.mid, k), hor: hexMix(A.hor, B.hor, k), sea0: hexMix(A.sea0, B.sea0, k), sea1: hexMix(A.sea1, B.sea1, k), star: lerp(A.star, B.star, k), moon: lerp(A.moon, B.moon, k), city: lerp(A.city, B.city, k) };
  }
  return PAL[ANCH[ANCH.length - 1][1]];
}
// captions: narration split into ≤95-char lines, spread across each voice window proportionally
function splitCaps(txt) {
  const sents = txt.replace(/—/g, '— ').split(/(?<=[.?!]) +/);
  const out = []; let cur = '';
  for (let s of sents) { s = s.replace(/— /g, '—').trim(); if (!s) continue; if ((cur + ' ' + s).trim().length <= 95) cur = (cur ? cur + ' ' : '') + s; else { if (cur) out.push(cur); cur = s; } }
  if (cur) out.push(cur); return out;
}
const LINES = [];
for (let i = 0; i < SEC.length; i++) {
  const s = SEC[i], lines = splitCaps(s.txt), w = lines.map(l => l.length), W2 = w.reduce((a, b) => a + b, 0), win0 = s.t0 + LEAD, win1 = s.t1 - 0.25;
  let ct = win0; for (let j = 0; j < lines.length; j++) { const d = (win1 - win0) * w[j] / W2; LINES.push({ t: +ct.toFixed(2), max: +(j === lines.length - 1 ? win1 - ct : d - 0.12).toFixed(2), txt: lines[j] }); ct += d; }
}
const blink2 = (() => { const bs = []; for (let i = 0; i < DUR / 2.7; i++) bs.push(0.8 + i * 2.7 + hash(i + 31) * 1.8); return bs; })();
const blinkAmt2 = t => blink2.reduce((m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.085), 0);

// ── world constants (people ground plane; sea level y = 0, up is negative) ─────────────────────────────
const WY = 0, ICE_Y = -30, DOCK_Y = -40, DOCK_X0 = -1600, DOCK_X1 = -200, SHIP_X0 = 250, SHIP_X1 = 1150, SHIP_DECK = -150;
const GANG0 = { x: -180, y: -40 }, GANG1 = { x: 260, y: -150 };
const NEST_Y = -640, BOAT_X = 0, BOAT_SEAT = -95, BEACH_X = 950;

// ── camera ─────────────────────────────────────────────────────────────────────────────────────────────
function layer(cam, p) { const pe = DEEP ? p : 1, cx = cam.x * pe, zl = cam.z; return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cam.y) * zl + H / 2 }; }
function camAt(t) {
  const s = shotAt(t), k = s.kind, u = ramp(t, s.t0, s.t1);
  if (k === 'dockWide') { const z = lerp(0.30, 0.34, u); return { z, x: lerp(-280, -200, u), y: -330 }; }
  if (k === 'board') { const z = 0.75; return { z, x: 40, y: -270 }; }
  if (k === 'title') { const z = lerp(0.4, 0.46, u); return { z, x: lerp(60, 160, u), y: -360 }; }
  if (k === 'packPush') { const z = 0.3; return { z, x: lerp(-100, 120, u), y: -430 }; }
  if (k === 'lookout') { const z = 1.1; return { z, x: 130, y: NEST_Y - 292 / z }; }
  if (k === 'besetWide') { const z = lerp(0.15, 0.17, u); return { z, x: lerp(60, 140, u), y: -540 }; }
  if (k === 'mush') { const hp = heroAt(t), z = 0.55; return { z, x: hp.x + 170, y: ICE_Y - 290 / z }; }
  if (k === 'sealHunt') { const z = 1.0; return { z, x: heroAt(t).x + 130, y: ICE_Y - 250 / z }; }
  if (k === 'ridgeHaul') { const hp = heroAt(t), z = 0.6; return { z, x: hp.x + 190, y: ICE_Y - 290 / z }; }
  if (k === 'campTent') { const z = 0.8; return { z, x: heroAt(t).x + 60, y: ICE_Y - 300 / z }; }
  if (k === 'strain') { const z = 0.85; return { z, x: heroAt(t).x + 110, y: SHIP_DECK - 320 / z }; }
  if (k === 'abandon') { const hp = heroAt(t), z = 0.4; return { z, x: hp.x + 150, y: ICE_Y - 290 / z }; }
  if (k === 'sink') { const z = 0.22; return { z, x: lerp(-80, 60, u), y: -490 }; }
  if (k === 'oceanCamp') { const z = 0.3; return { z, x: lerp(-60, 40, u), y: -460 }; }
  if (k === 'rowBoats') { const z = 0.7; return { z, x: lerp(-40, 30, u), y: BOAT_SEAT - 300 / z }; }
  if (k === 'landfall') { const z = 0.35; return { z, x: lerp(620, 720, u), y: -350 }; }
  if (k === 'cairdStorm') { const z = 0.3; return { z, x: BOAT_X + lerp(-30, 40, u), y: -430 }; }
  if (k === 'sextant') { const z = 1.15; return { z, x: 90, y: BOAT_SEAT - 260 / z }; }
  if (k === 'glacier') { const hp = heroAt(t), z = 0.5; return { z, x: hp.x + 150, y: hp.y - 290 / z }; }
  if (k === 'stromness') { const z = 0.4; return { z, x: lerp(820, 1080, u), y: -380 }; }
  if (k === 'rollCall') return { z: 1, x: 0, y: 0 };
  if (k === 'dockEmpty') { const z = lerp(0.2, 0.23, u); return { z, x: lerp(-300, -220, u), y: -330 }; }
  if (k === 'endCard') { const z = lerp(0.26, 0.3, u); return { z, x: lerp(-160, -60, u), y: -360 }; }
  return { z: 0.5, x: 0, y: -400 };
}

// ── hero: path, gait, pose, face ───────────────────────────────────────────────────────────────────────
function heroAt(t) {
  const s = shotAt(t), k = s.kind, e = t - s.t0;
  if (k === 'board') { if (e < 1.2) return { x: GANG0.x - 240, y: GANG0.y, vis: 0 }; const u = ramp(t, s.t0 + 1.6, s.t1 - 1.5); return { x: lerp(GANG0.x, GANG1.x, u), y: lerp(GANG0.y, GANG1.y, u), vis: 1 }; }
  if (k === 'mush') return { x: -760 + e * 165, y: ICE_Y, vis: 1 };
  if (k === 'ridgeHaul') return { x: -560 + e * 92, y: ICE_Y, vis: 1 };
  if (k === 'sealHunt') return { x: -40, y: ICE_Y, vis: 1 };
  if (k === 'campTent') return { x: -20, y: ICE_Y, vis: 1 };
  if (k === 'strain') return { x: 460, y: SHIP_DECK, vis: 1 };
  if (k === 'abandon') return { x: 1350 + e * 74, y: ICE_Y, vis: 1 };
  if (k === 'sink') return { x: -420, y: ICE_Y, vis: 1 };
  if (k === 'oceanCamp') return { x: -80, y: ICE_Y, vis: 1 };
  if (k === 'rowBoats') return { x: 0, y: BOAT_SEAT, vis: 0 };
  if (k === 'landfall') return { x: 660 + 26 * Math.sin(e * 1.4), y: DOCK_Y, vis: 1 };
  if (k === 'cairdStorm') return { x: 0, y: BOAT_SEAT, vis: 0 };
  if (k === 'sextant') return { x: 60, y: BOAT_SEAT, vis: 1 };
  if (k === 'glacier') { const u = ramp(t, s.t0 + 0.8, s.t1 - 1.2); return { x: 560 + 70 * u, y: lerp(-60, -620, u), vis: 1 }; }
  if (k === 'stromness') { const u = ramp(t, s.t0 + 0.6, s.t1 - 2.2); return { x: lerp(660, 1210, u), y: DOCK_Y, vis: 1 }; }
  if (k === 'lookout') return { x: 70, y: NEST_Y, vis: 1 };
  return { x: 0, y: 0, vis: 0 };
}
function hspeed(t) {
  const c = heroAt(t); if (!c.vis) return 0;
  const a = heroAt(t - 0.03), b = heroAt(t + 0.03);
  if (!a.vis || !b.vis) return 0;
  const dx = (b.x - a.x) / 0.06, dy = (b.y - a.y) / 0.06;
  if (Math.abs(dx) > 420 || Math.abs(dy) > 420) return 0;
  return Math.hypot(dx, dy);
}
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(hspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();

// the 14 spec poses: base + override merged by normPose (rig untouched)
const OV_BOARD = { lean: 0.1, Ls: -46, Le: 66, Rs: 30, Re: 40 };
const OV_MUSH = { lean: 0.4, Ls: 55, Le: 85, Rs: 48, Re: 92 };
const OV_LOOKOUT = { headTurn: 0.45, Rs: 150, Re: -50 };
const OV_SEXTANT = { Ls: 118, Le: -58, Rs: 122, Re: -54, headTurn: 0.15 };
const OV_HAUL = { lean: 0.5, crouch: 0.12, Ls: 68, Le: 28, Rs: 62, Re: 34 };
const OV_SEAL = { crouch: 0.72, lean: 0.55, headTilt: 0.4 };
const OV_HUDDLE = { Ls: -60, Le: -110, Rs: -58, Re: -106, headTilt: 0.3 };
const OV_STRAIN = { lean: -0.22, Ls: 150, Le: -30, Rs: 142, Re: -24 };
const OV_COLLAPSE = { crouch: 0.8, lean: 0.55, headTilt: 0.5, Ls: -40, Le: -80, Rs: -36, Re: -76 };
const OV_GLACIER = { lean: 0.32, cycle: 3.2, crouch: 0.12 };
const OV_ADZE = { crouch: 0.3, lean: 0.5 };
const OV_CARRY = { lean: 0.14, Ls: 44, Le: 52, Rs: 46, Re: 50 };
const rowOv = ph => ({ Ls: lerp(70, -30, ph), Le: lerp(-30, -90, ph), Rs: lerp(-30, 70, ph), Re: lerp(-90, -30, ph), lean: 0.1 + 0.12 * Math.sin(ph * 6.283) });
const bailOv = c => ({ crouch: 0.5, Ls: 90 - 50 * c, Rs: 95 - 55 * c, lean: 0.35, headTilt: 0.35 });
function heroPose(t) {
  const s = shotAt(t), k = s.kind, e = t - s.t0;
  if (k === 'board') return poseAt([[0, 'walk', OV_BOARD]], 0);
  if (k === 'mush') return poseAt([[0, 'run', OV_MUSH]], 0);
  if (k === 'ridgeHaul' || k === 'landfall') return poseAt([[0, 'walkL', OV_HAUL]], 0);
  if (k === 'sealHunt') { const c = ((e % 3.4) / 3.4); return poseAt([[0, 'pick', OV_SEAL], [0.7, 'pick', { ...OV_SEAL, lean: 0.62 }], [1, 'pick', OV_SEAL]], c); }
  if (k === 'campTent') return poseAt([[0, 'sitFloor', OV_HUDDLE]], 0);
  if (k === 'strain') return poseAt([[0, 'stand', OV_STRAIN]], 0);
  if (k === 'abandon') return poseAt([[0, 'walk', OV_CARRY]], 0);
  if (k === 'sink') return poseAt([[0, 'stand', { headTilt: 0.32, Ls: 10, Le: 16, Rs: 8, Re: 14 }]], 0);
  if (k === 'oceanCamp') { const c = (e % 2.8) / 2.8; return poseAt([[0, 'kneel', { lean: 0.3 }], [0.5, 'pound', {}], [0.75, 'kneel', { lean: 0.3 }]], c); }
  if (k === 'sextant') { const b = 0.5 + 0.5 * Math.sin(e * 0.9); return poseAt([[0, 'stand', { ...OV_SEXTANT, Le: -58 + 6 * b }]], 0); }
  if (k === 'glacier') { const c = (e % 2.6) / 2.6; return c < 0.72 ? poseAt([[0, 'climb', OV_GLACIER]], 0) : poseAt([[0, 'climb', OV_GLACIER], [0.5, 'strike', OV_ADZE]], (c - 0.72) / 0.28); }
  if (k === 'stromness') { const u = ramp(t, s.t0 + 0.6, s.t1 - 2.4); return poseAt([[0, 'walk', {}], [1, 'arrive', {}]], u); }
  if (k === 'lookout') { const sw = 0.5 + 0.5 * Math.sin(e * 0.5); return poseAt([[0, 'stand', { ...OV_LOOKOUT, headTurn: 0.2 + 0.4 * sw }]], 0); }
  return poseAt([[0, 'stand', {}]], 0);
}
function heroFace(t) {
  const s = shotAt(t), k = s.kind;
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0, smile = 0;
  if (k === 'board' || k === 'mush' || k === 'abandon' || k === 'stromness') psi = 0;
  if (k === 'ridgeHaul' || k === 'landfall') psi = 2;
  if (k === 'sealHunt' || k === 'campTent' || k === 'oceanCamp') { psi = 0; pitch = 0.3; gy = 0.5; }
  if (k === 'strain' || k === 'sink') { psi = 1; pitch = -0.05; fear = k === 'sink' ? 0.4 : 0.2; }
  if (k === 'sextant') { psi = 0; pitch = 0.12; gy = -0.3; }
  if (k === 'glacier') { psi = 0; pitch = 0.25; gy = -0.4; }
  if (k === 'stromness') { const u = ramp(t, s.t1 - 3.6, s.t1 - 2.6); smile = 0.5 * u; }
  if (k === 'lookout') { psi = 1; pitch = 0.2; gy = -0.35; }
  return { psi, pitch, gx, gy, blink: blinkAmt2(t), fear, smile };
}

// ── crew palettes: polar parkas (hood 1, coat skirt) ──────────────────────────────────────────────────
const POL = [
  { skin: '#d8b08a', skinD: '#b58c66', shirt: '#3d4a5c', shirtD: '#2a3442', pants: '#33302e', pantsD: '#232120', hair: '#2c231b', shoe: '#1e1a16', torsoW: 30, legW: 11, armW: 11, hood: 1, skirt: 1, trim: '#5a4a34', belt: '#2a2118', windSh: 0 },
  { skin: '#c99b72', skinD: '#a67a55', shirt: '#5a4a3a', shirtD: '#3e3328', pants: '#3a3630', pantsD: '#282522', hair: '#1e1812', shoe: '#1e1a16', torsoW: 29, legW: 11, armW: 10, hood: 1, skirt: 1, trim: '#6b5a42', belt: '#2a2118', windSh: 0 },
  { skin: '#e0c09a', skinD: '#bd9a74', shirt: '#4a4440', shirtD: '#332f2c', pants: '#2e2c30', pantsD: '#201e20', hair: '#3a2c22', shoe: '#1e1a16', torsoW: 31, legW: 12, armW: 11, hood: 1, skirt: 1, trim: '#7a6a50', belt: '#2a2118', windSh: 0 },
  { skin: '#d0a67e', skinD: '#ac835c', shirt: '#2f3a44', shirtD: '#212a32', pants: '#36322c', pantsD: '#252320', hair: '#241c14', shoe: '#1e1a16', torsoW: 30, legW: 11, armW: 10, hood: 1, skirt: 1, trim: '#4e4030', belt: '#2a2118', windSh: 0 },
];
const STATION = { skin: '#d8b08a', skinD: '#b58c66', shirt: '#6a6258', shirtD: '#4a443c', pants: '#3a3630', pantsD: '#282522', hair: '#3a2c22', shoe: '#2e2318', torsoW: 26, legW: 11, armW: 10, hood: 0, skirt: 0, trim: '#7a7264', belt: '#3a2a1a', windSh: 0 };

// ── crew arrays per shot kind (everyone except the hero) ───────────────────────────────────────────────
function crewAt(t) {
  const s = shotAt(t), k = s.kind, e = t - s.t0, out = [];
  const add = (x, y, pose, face, o, i, extra) => out.push({ x, y, pose, face: face || crewFace(t, i || out.length, x), o: o || POL[(i || out.length) % POL.length], seed: 3 + ((i || out.length) % 7), alpha: 1, ...(extra || {}) });
  const u = ramp(t, s.t0, s.t1);
  if (k === 'dockWide') {
    for (let i = 0; i < 12; i++) { const wx = DOCK_X0 + 80 + (i * 97) % 1180, wob = Math.sin(t * 0.7 + i * 2.1) * 6; add(wx, DOCK_Y + (i % 3) * 4 + wob, i % 5 === 0 ? 'idle' : 'stand', { psi: i % 3, pitch: 0, gx: 0.9, gy: i % 2 ? 0.3 : -0.2, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[i % POL.length], i, { speed: 0, gaitPh: 0 }); }
    for (let i = 0; i < 4; i++) add(GANG0.x - 320 + i * 46, GANG0.y, 'walk', { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[i % POL.length], 20 + i, { speed: 120, gaitPh: t * 5.2 + i * 1.3 });
  }
  if (k === 'board') {
    for (let i = 0; i < 5; i++) { const q = ramp(t, s.t0 + 1.0 + i * 0.9, s.t1 - 0.4); const gx2 = lerp(GANG0.x, GANG1.x, q) - i * 62 * (1 - q * 0.3), gy2 = lerp(GANG0.y, GANG1.y, q); add(gx2, gy2, 'walk', { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[i % POL.length], i, { speed: 105, gaitPh: t * 5.2 + i * 1.31 }); }
    add(GANG0.x - 210, GANG0.y, 'idle', { psi: 0, pitch: 0, gx: 0.9, gy: 0.2, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 9);
    add(SHIP_X0 + 210, SHIP_DECK, 'reachR', { psi: 0, pitch: 0.1, gx: 0.9, gy: -0.2, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[2], 10);
    add(SHIP_X0 + 420, SHIP_DECK, 'stand', { psi: 2, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[3], 11);
  }
  if (k === 'title') { add(SHIP_X0 + 300, SHIP_DECK, 'stand', { psi: 1, pitch: 0.12, gx: 0.9, gy: -0.3, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[0], 0); add(SHIP_X0 + 560, SHIP_DECK, 'walk', { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 1, { speed: 90, gaitPh: t * 5.0 }); }
  if (k === 'packPush') { for (let i = 0; i < 3; i++) add(SHIP_X0 + 260 + i * 210, SHIP_DECK, i === 2 ? 'lever' : 'stand', { psi: i % 2 ? 2 : 0, pitch: 0.1, gx: 0.9, gy: -0.2, blink: blinkAmt2(t), fear: 0.1, smile: 0 }, POL[i % POL.length], i); }
  if (k === 'besetWide') { for (let i = 0; i < 4; i++) add(420 + i * 150, ICE_Y, i === 3 ? 'walk' : 'stand', { psi: i % 2, pitch: 0.08, gx: 0.9, gy: -0.1, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[i % POL.length], i, i === 3 ? { speed: 80, gaitPh: t * 4.6 } : {}); }
  if (k === 'sealHunt') add(heroAt(t).x + 230, ICE_Y, 'pick', { psi: 0, pitch: 0.32, gx: 0.9, gy: 0.5, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 1);
  if (k === 'ridgeHaul') add(heroAt(t).x - 175, ICE_Y, 'walkL', { psi: 2, pitch: 0.06, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 1, { speed: 92, gaitPh: t * 5.0 + 0.9 });
  if (k === 'campTent') { add(heroAt(t).x + 150, ICE_Y, 'sitFloor', { psi: 1, pitch: 0.28, gx: 0.9, gy: 0.45, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 1); add(heroAt(t).x + 280, ICE_Y, 'write', { psi: 1, pitch: 0.3, gx: 0.9, gy: 0.5, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[2], 2); }
  if (k === 'strain') add(heroAt(t).x - 210, SHIP_DECK, 'stand', { psi: 1, pitch: -0.02, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0.3, smile: 0 }, POL[1], 1);
  if (k === 'abandon') { for (let i = 0; i < 4; i++) add(heroAt(t).x - 150 - i * 135, ICE_Y, 'walk', { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0.1, smile: 0 }, POL[i % POL.length], i, { speed: 74, gaitPh: t * 4.4 + i * 1.2 }); }
  if (k === 'sink') { for (let i = 0; i < 5; i++) add(-640 + i * 110, ICE_Y, i === 4 ? poseAt([[0, 'kneel', OV_COLLAPSE]], 0) : 'stand', { psi: 0, pitch: 0.18, gx: 0.9, gy: -0.2, blink: blinkAmt2(t), fear: 0.35, smile: 0 }, POL[i % POL.length], i); }
  if (k === 'oceanCamp') { add(heroAt(t).x + 170, ICE_Y, 'sitFloor', { psi: 1, pitch: 0.3, gx: 0.9, gy: 0.45, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 1); add(heroAt(t).x + 310, ICE_Y, 'sitFloor', { psi: 2, pitch: 0.26, gx: 0.9, gy: 0.4, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[2], 2); add(heroAt(t).x - 200, ICE_Y, 'pick', { psi: 0, pitch: 0.34, gx: 0.9, gy: 0.5, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[3], 3); }
  if (k === 'rowBoats') {
    const ph = (t * 0.62) % 1;
    for (let i = 0; i < 5; i++) add(BOAT_X - 220 + i * 110, BOAT_SEAT, poseAt([[0, 'sit', rowOv((ph + i * 0.18) % 1)]], 0), { psi: 2, pitch: 0.05, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0.15, smile: 0 }, POL[i % POL.length], i, { noStep: 1 });
    add(BOAT_X + 390, BOAT_SEAT, poseAt([[0, 'kneel', bailOv((t * 1.3) % 1)]], 0), { psi: 1, pitch: 0.3, gx: 0.9, gy: 0.45, blink: blinkAmt2(t), fear: 0.3, smile: 0 }, POL[1], 6, { noStep: 1 });
    add(BOAT_X - 420, BOAT_SEAT + 6, 'sit', { psi: 0, pitch: 0.08, gx: 0.9, gy: -0.25, blink: blinkAmt2(t), fear: 0.1, smile: 0 }, POL[2], 7, { noStep: 1 });
  }
  if (k === 'cairdStorm') {
    const ph = (t * 0.5) % 1;
    add(BOAT_X - 120, BOAT_SEAT, poseAt([[0, 'sit', rowOv(ph)]], 0), { psi: 2, pitch: 0.1, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0.3, smile: 0 }, POL[0], 0, { noStep: 1 });
    add(BOAT_X + 20, BOAT_SEAT, poseAt([[0, 'sit', rowOv((ph + 0.5) % 1)]], 0), { psi: 2, pitch: 0.1, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0.3, smile: 0 }, POL[1], 1, { noStep: 1 });
    add(BOAT_X + 190, BOAT_SEAT + 6, 'sit', { psi: 0, pitch: 0.12, gx: 0.9, gy: -0.2, blink: blinkAmt2(t), fear: 0.35, smile: 0 }, POL[2], 2, { noStep: 1 });
  }
  if (k === 'landfall') { add(BEACH_X + 150, DOCK_Y, 'walkL', { psi: 2, pitch: 0.05, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[1], 1, { speed: 70, gaitPh: t * 4.6 + 0.7 }); add(BEACH_X + 260, DOCK_Y, 'sitFloor', { psi: 1, pitch: 0.3, gx: 0.9, gy: 0.45, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[2], 2); }
  if (k === 'glacier') { const hp = heroAt(t); add(hp.x - 95, hp.y + 75, 'climb', { psi: 0, pitch: 0.24, gx: 0.9, gy: -0.3, blink: blinkAmt2(t), fear: 0.2, smile: 0 }, POL[1], 1, { speed: 40, gaitPh: t * 3.4 }); add(hp.x - 185, hp.y + 150, 'climb', { psi: 0, pitch: 0.22, gx: 0.9, gy: -0.3, blink: blinkAmt2(t), fear: 0.2, smile: 0 }, POL[2], 2, { speed: 38, gaitPh: t * 3.2 + 1.1 }); }
  if (k === 'stromness') {
    const hp = heroAt(t);
    for (let i = 0; i < 2; i++) add(hp.x - 130 - i * 120, DOCK_Y, 'walk', { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }, POL[(i + 1) % POL.length], i, { speed: 96, gaitPh: t * 5.1 + i * 1.3 });
    add(1430, DOCK_Y, 'shock', { psi: 2, pitch: -0.06, gx: 0.9, gy: -0.3, blink: blinkAmt2(t), fear: 0.25, smile: 0 }, STATION, 8);
    add(1560, DOCK_Y, 'stand', { psi: 2, pitch: -0.04, gx: 0.9, gy: -0.3, blink: blinkAmt2(t), fear: 0.2, smile: 0 }, STATION, 9);
  }
  return out;
}
function crewFace(t, i, x) { return { psi: i % 3, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt2(t), fear: 0, smile: 0 }; }

// ── sled dogs: simple two-leg-shadow quadruped, baseline (x, y) = front paws ───────────────────────────
function drawDog(ctx, L, x, y, t, phase, col) {
  const c = col || '#2c2620', z = L.zl;
  const bob = Math.sin(phase * 6.283) * 3, gallop = Math.sin(phase * 12.566) * 5;
  ctx.save(); ctx.translate(L.sx(x), L.sy(y)); ctx.scale(z, z); ctx.globalAlpha *= 1;
  ctx.strokeStyle = c; ctx.lineCap = 'round';
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-58, -34 + bob); ctx.quadraticCurveTo(-30, -40 + bob, 0, -36 + bob); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-50, -34 + bob); ctx.lineTo(-50 - 16 * Math.sin(phase * 6.283), gallop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-34, -34 + bob); ctx.lineTo(-34 + 16 * Math.sin(phase * 6.283 + 1.5), gallop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -36 + bob); ctx.lineTo(6 + 18 * Math.sin(phase * 6.283 + 3.1), gallop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(22, -36 + bob); ctx.lineTo(22 - 18 * Math.sin(phase * 6.283 + 4.6), gallop); ctx.stroke();
  ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(0, -36 + bob); ctx.lineTo(26, -58 + bob + gallop * 0.4); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(34, -62 + bob + gallop * 0.4, 15, 9.5, 0.35, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.moveTo(40, -68 + bob + gallop * 0.4); ctx.lineTo(46, -80 + bob + gallop * 0.4); ctx.lineTo(50, -66 + bob + gallop * 0.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, -70 + bob + gallop * 0.4); ctx.lineTo(20, -82 + bob + gallop * 0.4); ctx.lineTo(30, -72 + bob + gallop * 0.4); ctx.fill();
  ctx.strokeStyle = mix(c, -0.25); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-58, -32 + bob); ctx.quadraticCurveTo(-76, -28 + bob, -84, -40 + gallop * 0.5); ctx.stroke();
  ctx.restore();
}

// ── sky, sea and light (palette-driven, fog_2_5d) ──────────────────────────────────────────────────────
const HORIZON = -140;
function drawSky(ctx, cam, t) {
  const L = layer(cam, 1), P = skyPal(t), hy = clamp(L.sy(HORIZON), -400, H + 400), fd = fogD(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, P.top); g.addColorStop(0.7, P.mid); g.addColorStop(1, P.hor); ctx.fillStyle = g; } else ctx.fillStyle = P.mid;
  ctx.fillRect(0, 0, W, H);
  if (P.star > 0.02) for (let i = 0; i < 90; i++) { const a2 = P.star * (0.3 + 0.7 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); if (a2 < 0.02) continue; ctx.fillStyle = `rgba(230,236,255,${a2})`; ctx.fillRect(hash(i) * W, hash(i + 50) * Math.max(0, Math.min(hy, H) - 40), 2.4, 2.4); }
  if (P.moon > 0.02) { const mx = 1450 - L.sx(0) * 0.02, my = Math.min(hy - 180, 170);
    if (DEEP) { const gl = ctx.createRadialGradient(mx, my, 6, mx, my, 340); gl.addColorStop(0, `rgba(210,225,255,${0.45 * P.moon})`); gl.addColorStop(1, 'rgba(210,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(mx - 350, my - 350, 700, 700); }
    ctx.fillStyle = `rgba(232,238,252,${0.9 * P.moon})`; ctx.beginPath(); ctx.arc(mx, my, 50, 0, 6.283); ctx.fill(); }
  if (hy < H) {
    if (DEEP) { g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, P.sea0); g.addColorStop(1, P.sea1); ctx.fillStyle = g; } else ctx.fillStyle = P.sea0;
    ctx.fillRect(0, hy, W, Math.max(0, H - hy));
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,210,240,0.10)';
    for (let r = 0; r < 14; r++) { const y = hy + 8 + r * r * 3.4 + r * 7; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.03 + t * 1.0 + r * 2.1) * (1.4 + r * 0.4); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
  }
}

// ── the Endurance: 3-masted barquentine, world-px pivot at waterline ───────────────────────────────────
function shipAttitude(t) {
  const strainU = ramp(t, AS(3), SINK_T);
  const sinkU = ramp(t, SINK_T, SINK_T + 14);
  return { list: 0.03 * strainU + 0.34 * sinkU, sink: 300 * sinkU * sinkU, gone: t > SINK_T + 15.5 };
}
function drawEndurance(ctx, cam, t, smoke) {
  const L = layer(cam, 1), A = shipAttitude(t); if (A.gone) return;
  const piv = { x: (SHIP_X0 + SHIP_X1) / 2, y: -60 };
  ctx.save(); ctx.translate(L.sx(piv.x), L.sy(piv.y)); ctx.scale(L.zl, L.zl); ctx.rotate(A.list); ctx.translate(-piv.x, -piv.y + A.sink);
  const X0 = SHIP_X0, X1 = SHIP_X1, dk = SHIP_DECK;
  ctx.fillStyle = '#241d15'; ctx.beginPath(); ctx.moveTo(X0 - 90, 40); ctx.quadraticCurveTo(X0 - 20, -20, X0 + 40, dk + 30); ctx.lineTo(X1 - 60, dk + 30); ctx.quadraticCurveTo(X1 + 70, -10, X1 + 130, 50); ctx.lineTo(X1 + 110, 96); ctx.lineTo(X0 - 70, 96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2f21'; ctx.fillRect(X0 - 10, dk + 8, X1 - X0 + 130, 26);
  ctx.fillStyle = '#2a2118'; ctx.fillRect(X0 + 10, dk, X1 - X0 + 60, 12);
  for (let i = 0; i < 9; i++) { const wx = X0 + 60 + i * 102; ctx.fillStyle = '#171310'; ctx.fillRect(wx, dk - 16, 16, 16); }
  ctx.fillStyle = '#4a3a28'; ctx.fillRect(X0 + 150, dk - 44, 200, 44);
  ctx.fillStyle = '#171310'; ctx.fillRect(X0 + 150, dk - 44, 200, 8);
  const mast = (mx, top, yards) => { ctx.strokeStyle = '#241d15'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(mx, dk + 10); ctx.lineTo(mx, top); ctx.stroke(); for (const yy of yards) { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx - 120, yy); ctx.lineTo(mx + 120, yy); ctx.stroke(); } };
  mast(420, -740, [-320, -520]); mast(700, -820, [-300, -480, -660]); mast(980, -600, [-260, -430]);
  ctx.strokeStyle = 'rgba(30,24,16,0.75)'; ctx.lineWidth = 3;
  for (const [mx, top] of [[420, -740], [700, -820], [980, -600]]) { ctx.beginPath(); ctx.moveTo(mx, top); ctx.lineTo(X0 - 40, dk + 6); ctx.moveTo(mx, top); ctx.lineTo(X1 + 100, dk + 6); ctx.stroke(); }
  ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(420 + i * 280, -300 - i * 60); ctx.lineTo(420 + i * 280 + 90, dk + 4); ctx.stroke(); }
  ctx.fillStyle = '#1c1610'; ctx.fillRect(830, dk - 130, 34, 130);
  ctx.fillStyle = '#8a2430'; ctx.fillRect(X1 + 96, -560, 4, 60); ctx.fillRect(X1 + 100, -560, 42, 30);
  ctx.restore();
  if (smoke && !A.gone) { const Lx = layer(cam, 1), fx = 847, fy = SHIP_DECK - 130; drawSmoke(ctx, Lx, t, piv.x + (fx - piv.x) * Math.cos(A.list), piv.y + A.sink + (fy - piv.y), 0.5); }
}

// ── London dock, 1914: pier, bollards, crates, kennels, gangplank, Mrs. Chippy ─────────────────────────
function drawDock(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy;
  ctx.fillStyle = '#141a24'; ctx.fillRect(S(-3600), Y(-720), 1500 * L.zl, 700 * L.zl);
  ctx.fillStyle = '#0e131b'; for (let i = 0; i < 8; i++) ctx.fillRect(S(-3560 + i * 180), Y(-560 - (i % 3) * 90), 120 * L.zl, 560 * L.zl);
  for (let i = 0; i < 14; i++) { const wx = -3500 + i * 150; ctx.fillStyle = `rgba(255,214,140,${0.14 + 0.1 * Math.sin(t * 1.3 + i * 2.1)})`; ctx.fillRect(S(wx), Y(-420 + (i % 4) * 80), 10 * L.zl, 10 * L.zl); }
  ctx.fillStyle = '#3d3226'; ctx.fillRect(S(DOCK_X0), Y(DOCK_Y), (DOCK_X1 - DOCK_X0) * L.zl, 34 * L.zl);
  ctx.fillStyle = '#2c241a'; ctx.fillRect(S(DOCK_X0), Y(DOCK_Y + 34), (DOCK_X1 - DOCK_X0) * L.zl, 20 * L.zl);
  ctx.strokeStyle = '#241d15'; ctx.lineWidth = Math.max(2, 12 * L.zl); ctx.beginPath();
  for (let px = DOCK_X0 + 90; px < DOCK_X1; px += 170) { ctx.moveTo(S(px), Y(DOCK_Y + 50)); ctx.lineTo(S(px), Y(150)); } ctx.stroke();
  for (const bx of [-1450, -700, -260]) { ctx.fillStyle = '#1a1510'; ctx.beginPath(); ctx.arc(S(bx), Y(DOCK_Y - 16), 16 * L.zl, 0, 6.283); ctx.fill(); ctx.fillRect(S(bx - 7), Y(DOCK_Y - 16), 14 * L.zl, 18 * L.zl); }
  for (const [cx0, n] of [[-1520, 3], [-360, 2]]) for (let i = 0; i < n; i++) { const cy = DOCK_Y - 26 - i * 30; ctx.fillStyle = i % 2 ? '#4a3826' : '#5a4630'; ctx.fillRect(S(cx0 + i * 8), Y(cy - 26), 54 * L.zl, 26 * L.zl); ctx.strokeStyle = '#241d15'; ctx.lineWidth = 2; ctx.strokeRect(S(cx0 + i * 8), Y(cy - 26), 54 * L.zl, 26 * L.zl); }
  ctx.fillStyle = '#2e261c'; ctx.fillRect(S(-1240), Y(DOCK_Y - 96), 130 * L.zl, 96 * L.zl); ctx.beginPath(); ctx.moveTo(S(-1256), Y(DOCK_Y - 96)); ctx.lineTo(S(-1175), Y(DOCK_Y - 148)); ctx.lineTo(S(-1094), Y(DOCK_Y - 96)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#171310'; ctx.beginPath(); ctx.arc(S(-1205), Y(DOCK_Y - 60), 14 * L.zl, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(58,46,32,0.9)'; ctx.lineWidth = Math.max(2, 9 * L.zl); ctx.beginPath(); ctx.moveTo(S(GANG0.x), Y(GANG0.y)); ctx.lineTo(S(GANG1.x), Y(GANG1.y)); ctx.stroke();
  ctx.lineWidth = Math.max(1, 3 * L.zl); ctx.beginPath(); ctx.moveTo(S(GANG0.x + 6), Y(GANG0.y - 44)); ctx.lineTo(S(GANG1.x + 6), Y(GANG1.y - 44)); ctx.stroke();
  for (let i = 1; i < 8; i++) { const q = i / 8, gx2 = lerp(GANG0.x, GANG1.x, q), gy2 = lerp(GANG0.y, GANG1.y, q); ctx.beginPath(); ctx.moveTo(S(gx2), Y(gy2)); ctx.lineTo(S(gx2 + 6), Y(gy2 - 44)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(30,24,18,0.8)'; ctx.lineWidth = Math.max(1.5, 4 * L.zl); ctx.beginPath(); ctx.moveTo(S(-700), Y(DOCK_Y - 26)); ctx.quadraticCurveTo(S(60), Y(20), S(SHIP_X0 - 40), Y(SHIP_DECK + 20)); ctx.stroke();
  ctx.fillStyle = '#1c1712'; ctx.beginPath(); ctx.ellipse(S(-980), Y(DOCK_Y - 9), 15 * L.zl, 9 * L.zl, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(S(-966), Y(DOCK_Y - 15), 6.5 * L.zl, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#1c1712'; ctx.lineWidth = 2.5 * L.zl; ctx.beginPath(); ctx.moveTo(S(-994), Y(DOCK_Y - 10)); ctx.quadraticCurveTo(S(-1006), Y(DOCK_Y - 16), S(-1000), Y(DOCK_Y - 26)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(-962), Y(DOCK_Y - 21)); ctx.lineTo(S(-958), Y(DOCK_Y - 27)); ctx.moveTo(S(-970), Y(DOCK_Y - 21)); ctx.lineTo(S(-968), Y(DOCK_Y - 28)); ctx.stroke();
}

// ── pack ice: sheets, pressure ridges, leads, cracking flashes ─────────────────────────────────────────
function drawPack(ctx, cam, t, mode) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, top = Y(ICE_Y);
  if (mode === 'floes') {
    for (let i = 0; i < 16; i++) { const fx = ((i * 480 - 1300) + (t * 14) % 480), fxx = fx + Math.sin(t * 0.3 + i) * 20; const sx = S(fxx), sy = Y(-6 + (i % 3) * 5), fw = (140 + hash(i + 4) * 130) * L.zl; if (sx < -fw || sx > W + fw) continue; ctx.fillStyle = i % 2 ? '#dde5ea' : '#cfdae2'; ctx.beginPath(); ctx.ellipse(sx, sy, fw, fw * 0.22, 0, 0, 6.283); ctx.fill(); }
  }
  let g; if (DEEP) { g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#e8eef2'); g.addColorStop(0.25, '#cfdbe4'); g.addColorStop(1, '#8fa2b4'); ctx.fillStyle = g; } else ctx.fillStyle = '#cfdbe4';
  ctx.beginPath(); ctx.moveTo(0, top + 14 * L.zl);
  for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x, top - 8 * L.zl - 16 * L.zl * (0.5 + 0.5 * Math.sin((x / L.zl + cam.x) * 0.004) * Math.sin((x / L.zl + cam.x) * 0.0013 + 2)));
  ctx.lineTo(W + 60, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,140,160,0.5)'; ctx.lineWidth = Math.max(1, 2 * L.zl);
  for (let i = 0; i < 10; i++) { const rx = ((i * 470 - 2000) - cam.x * 0.9) % 4200, sx = rx < -2100 ? rx + 4200 : rx, x0 = sx + 960; if (x0 < -300 || x0 > W + 300) continue; const y0 = top + (30 + hash(i + 8) * 160) * L.zl; ctx.beginPath(); ctx.moveTo(x0, y0); for (let q = 0; q <= 6; q++) ctx.lineTo(x0 + q * 26 * L.zl, y0 - (q % 2 ? 10 : 16) * L.zl); ctx.stroke(); }
  for (let i = 0; i < 7; i++) { const lx = ((i * 640 - 900) - cam.x * 0.95) % 4600, sx = lx < -2300 ? lx + 4600 : lx, x0 = sx + 1150; if (x0 < -200 || x0 > W + 200) continue; ctx.fillStyle = 'rgba(20,34,48,0.75)'; ctx.fillRect(x0, top + (10 + hash(i) * 60) * L.zl, (24 + hash(i + 2) * 40) * L.zl, (H - top) * 0.5); }
  for (const ct of CRACKS) { const a = bump(t, ct - 0.25, ct + 1.1, 0.3); if (a <= 0.02) continue; const cx0 = ((hash(ct * 13) * 3000) - 1500) - cam.x; const x0 = S(cx0); if (x0 < -100 || x0 > W + 100) continue; const y0 = top + 60 * L.zl; ctx.strokeStyle = `rgba(10,20,30,${0.8 * a})`; ctx.lineWidth = Math.max(2, 5 * L.zl); ctx.beginPath(); ctx.moveTo(x0 - 300 * L.zl, y0); for (let q = 0; q <= 10; q++) ctx.lineTo(x0 + (q - 5) * 60 * L.zl, y0 + (q % 2 ? -1 : 1) * (10 + hash(ct + q) * 34) * L.zl); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${0.5 * a})`; ctx.lineWidth = Math.max(1, 1.5 * L.zl); ctx.stroke(); }
}
function drawIceField(ctx, cam, t) {
  const L = layer(cam, 1), top = L.sy(ICE_Y);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#e6edf2'); g.addColorStop(0.3, '#d2dee6'); g.addColorStop(1, '#a4b6c4'); ctx.fillStyle = g; } else ctx.fillStyle = '#d2dee6';
  ctx.beginPath(); ctx.moveTo(0, top + 10 * L.zl);
  for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x, top - 6 * L.zl - 10 * L.zl * (0.5 + 0.5 * Math.sin((x / L.zl + cam.x) * 0.0035)));
  ctx.lineTo(W + 60, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 6; i++) { const bx = ((i * 520 - 1200) - cam.x * 0.92) % 5200, sx = (bx < -2600 ? bx + 5200 : bx) + 1300, bw = (90 + hash(i + 17) * 150) * L.zl, bh = (60 + hash(i + 23) * 130) * L.zl, bxx = sx + 960; if (bxx < -bw || bxx > W + bw) continue; const byy = top - 6 * L.zl; ctx.fillStyle = '#cdd9e2'; ctx.beginPath(); ctx.moveTo(bxx - bw, byy); ctx.lineTo(bxx - bw * 0.55, byy - bh); ctx.lineTo(bxx + bw * 0.1, byy - bh * 0.75); ctx.lineTo(bxx + bw * 0.5, byy - bh * 0.3); ctx.lineTo(bxx + bw, byy); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(bxx - bw * 0.55, byy - bh); ctx.lineTo(bxx + bw * 0.1, byy - bh * 0.75); ctx.lineTo(bxx - bw * 0.1, byy); ctx.lineTo(bxx - bw * 0.55, byy); ctx.closePath(); ctx.fill(); }
  const ridgeX = 1500, rx = L.sx(ridgeX); ctx.fillStyle = '#c3d1dc';
  ctx.beginPath(); ctx.moveTo(rx - 500 * L.zl, top + 8 * L.zl); ctx.lineTo(rx - 260 * L.zl, top - 90 * L.zl); ctx.lineTo(rx - 100 * L.zl, top - 40 * L.zl); ctx.lineTo(rx + 80 * L.zl, top - 130 * L.zl); ctx.lineTo(rx + 300 * L.zl, top - 30 * L.zl); ctx.lineTo(rx + 520 * L.zl, top - 70 * L.zl); ctx.lineTo(rx + 700 * L.zl, top + 8 * L.zl); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, 2.5 * L.zl); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,132,152,0.35)'; ctx.lineWidth = Math.max(1, 1.6 * L.zl);
  for (let i = 0; i < 12; i++) { const sx = ((i * 430 - 1600) - cam.x) % 4600, x0 = (sx < -2300 ? sx + 4600 : sx) + 1150; if (x0 < -80 || x0 > W + 80) continue; const y0 = top + (26 + hash(i + 3) * 180) * L.zl; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + 60 * L.zl, y0 - 8 * L.zl, x0 + 130 * L.zl, y0 + 4 * L.zl); ctx.stroke(); }
}
function drawOceanFloe(ctx, cam, t) {
  const L = layer(cam, 1), cx = 0, top = L.sy(ICE_Y);
  ctx.fillStyle = '#dde6ec'; ctx.beginPath(); ctx.ellipse(L.sx(cx), top + 130 * L.zl, 1250 * L.zl, 210 * L.zl, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#c6d4de'; ctx.beginPath(); ctx.ellipse(L.sx(cx), top + 150 * L.zl, 1150 * L.zl, 165 * L.zl, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl); ctx.beginPath(); ctx.ellipse(L.sx(cx), top + 130 * L.zl, 1250 * L.zl, 210 * L.zl, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 9; i++) { const bx = cx - 900 + i * 230 + hash(i + 11) * 90, by = top + (40 + hash(i) * 130) * L.zl; ctx.save(); ctx.translate(L.sx(bx), by); ctx.rotate((hash(i + 5) - 0.5) * 0.5); ctx.fillRect(-22 * L.zl, -8 * L.zl, 44 * L.zl, 14 * L.zl); ctx.restore(); }
}
function drawTents(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, base = ICE_Y;
  const tent = (tx, sc) => { ctx.fillStyle = '#c8c2b2'; ctx.beginPath(); ctx.moveTo(S(tx - 120 * sc), Y(base)); ctx.lineTo(S(tx), Y(base - 190 * sc)); ctx.lineTo(S(tx + 120 * sc), Y(base)); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#a29c8c'; ctx.beginPath(); ctx.moveTo(S(tx), Y(base - 190 * sc)); ctx.lineTo(S(tx + 120 * sc), Y(base)); ctx.lineTo(S(tx + 42 * sc), Y(base)); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#171310'; ctx.beginPath(); ctx.moveTo(S(tx - 34 * sc), Y(base)); ctx.lineTo(S(tx - 6 * sc), Y(base - 76 * sc)); ctx.lineTo(S(tx + 22 * sc), Y(base)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5a544a'; ctx.lineWidth = Math.max(1, 2 * L.zl); ctx.beginPath(); ctx.moveTo(S(tx), Y(base - 190 * sc)); ctx.lineTo(S(tx - 170 * sc), Y(base)); ctx.moveTo(S(tx), Y(base - 190 * sc)); ctx.lineTo(S(tx + 170 * sc), Y(base)); ctx.stroke(); };
  tent(-440, 0.85); tent(520, 0.95);
  ctx.strokeStyle = '#2c261e'; ctx.lineWidth = Math.max(1.5, 3.5 * L.zl); ctx.beginPath(); ctx.moveTo(S(-820), Y(base - 30)); ctx.lineTo(S(-240), Y(base - 30)); ctx.stroke();
}
function drawCampOnIce(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, base = ICE_Y;
  ctx.fillStyle = '#cfc9b8'; ctx.beginPath(); ctx.moveTo(S(-260), Y(base)); ctx.lineTo(S(-120), Y(base - 150)); ctx.lineTo(S(30), Y(base)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8a292'; ctx.beginPath(); ctx.moveTo(S(-120), Y(base - 150)); ctx.lineTo(S(30), Y(base)); ctx.lineTo(S(-50), Y(base)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#171310'; ctx.beginPath(); ctx.moveTo(S(-70), Y(base)); ctx.lineTo(S(-118), Y(base - 60)); ctx.lineTo(S(-160), Y(base)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2c261e'; ctx.lineWidth = Math.max(1, 3 * L.zl); ctx.beginPath(); ctx.moveTo(S(160), Y(base - 26)); ctx.lineTo(S(560), Y(base - 26)); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#4a3826' : '#5a4630'; ctx.fillRect(S(300 + i * 66), Y(base - 30 - (i % 2) * 22), 40 * L.zl, 22 * L.zl); }
}
function drawSledge(ctx, L, x, y, tilt) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save(); ctx.translate(S(x), Y(y)); ctx.scale(z, z); ctx.rotate(tilt || 0);
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-70, -8); ctx.lineTo(80, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-70, -8); ctx.quadraticCurveTo(-86, -4, -88, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(80, -8); ctx.quadraticCurveTo(96, -4, 98, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-56, -8); ctx.lineTo(-56, -44); ctx.moveTo(64, -8); ctx.lineTo(64, -44); ctx.moveTo(-60, -44); ctx.lineTo(68, -44); ctx.stroke();
  ctx.fillStyle = '#5a4630'; ctx.fillRect(-44, -74, 96, 30); ctx.strokeStyle = '#241d15'; ctx.lineWidth = 2.5; ctx.strokeRect(-44, -74, 96, 30);
  ctx.strokeStyle = '#8a8272'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-44, -62); ctx.lineTo(52, -74); ctx.moveTo(-44, -74); ctx.lineTo(52, -62); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,32,22,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-88, -30); ctx.lineTo(-150, -26); ctx.stroke();
  ctx.restore();
}
function drawSeal(ctx, L, x, y, t) {
  const S = L.sx, Y = L.sy, z = L.zl, br = Math.sin(t * 1.1) * 2;
  ctx.save(); ctx.translate(S(x), Y(y)); ctx.scale(z, z);
  ctx.fillStyle = '#6a7178'; ctx.beginPath(); ctx.ellipse(0, -26 + br, 95, 30, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#565d64'; ctx.beginPath(); ctx.ellipse(-70, -30 + br, 34, 22, -0.3, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(-98, -40 + br, 15, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#171310'; ctx.beginPath(); ctx.arc(-104, -44 + br, 2.6, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#565d64'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(60, -18 + br); ctx.quadraticCurveTo(80, -8, 96, -12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -4); ctx.lineTo(-30, 0); ctx.stroke();
  ctx.restore();
}

// ── open water + the boats (rowBoats / cairdStorm / landfall / sextant) ────────────────────────────────
function drawBoat(ctx, L, x, y, oars, rowPh, tilt) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save(); ctx.translate(S(x), Y(y)); ctx.scale(z, z); ctx.rotate(tilt || 0);
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const [ox, ph] of oars) { const sw = Math.sin((rowPh + ph) % 1 * 6.283); ctx.beginPath(); ctx.moveTo(ox, -34); ctx.lineTo(ox + 150, 26 + sw * 26); ctx.stroke(); }
  ctx.fillStyle = '#4a3826'; ctx.beginPath(); ctx.moveTo(-470, -30); ctx.quadraticCurveTo(-500, 10, -440, 44); ctx.quadraticCurveTo(0, 78, 440, 44); ctx.quadraticCurveTo(500, 10, 470, -30); ctx.quadraticCurveTo(0, -4, -470, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4630'; ctx.beginPath(); ctx.moveTo(-470, -30); ctx.quadraticCurveTo(0, -4, 470, -30); ctx.quadraticCurveTo(0, -22, -470, -30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#241d15'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-470, -30); ctx.quadraticCurveTo(0, -4, 470, -30); ctx.stroke();
  for (const tx of [-320, -110, 110, 320]) { ctx.fillStyle = '#3a2c1c'; ctx.fillRect(tx - 8, -26, 16, 12); }
  ctx.strokeStyle = '#2c2117'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-470, -46); ctx.lineTo(470, -46); ctx.stroke();
  ctx.fillStyle = '#3a2c1c'; ctx.fillRect(-480, -56, 22, 14); ctx.fillRect(458, -56, 22, 14);
  ctx.restore();
}
function drawSwell(ctx, cam, t, amt) {
  const L = layer(cam, 1), base = L.sy(-40);
  ctx.lineWidth = Math.max(2, 4 * L.zl); ctx.lineCap = 'round';
  for (let r = 0; r < 5; r++) { const y = base + r * 46 * L.zl, a = 0.30 - r * 0.05; ctx.strokeStyle = `rgba(10,18,28,${a})`; ctx.beginPath(); for (let x = -20; x <= W + 20; x += 46) { const yy = y + (12 + r * 5) * Math.sin(x * 0.012 + t * (1.4 + r * 0.2) + r * 2.4) * amt; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); ctx.strokeStyle = `rgba(215,228,245,${a * 0.5})`; ctx.beginPath(); for (let x = -20; x <= W + 20; x += 46) { const yy = y + (12 + r * 5) * Math.sin(x * 0.012 + t * (1.4 + r * 0.2) + r * 2.4) * amt; x ? ctx.lineTo(x, yy - 5 * L.zl) : ctx.moveTo(x, yy - 5 * L.zl); } ctx.stroke(); }
  if (amt > 0.7 && DEEP) for (let i = 0; i < 14; i++) { const sx = ((hash(i + 30) * W + t * (500 + hash(i) * 400)) % (W + 200)) - 100, sy = base + hash(i + 8) * 140 * L.zl; ctx.fillStyle = `rgba(230,240,252,${0.25 * amt})`; ctx.beginPath(); ctx.arc(sx, sy, (2 + hash(i + 3) * 5) * L.zl, 0, 6.283); ctx.fill(); }
}
function boatBob(t, amt) { return Math.sin(t * 1.15) * 9 * amt + Math.sin(t * 2.3 + 1) * 4 * amt; }

// ── South Georgia: glacier slope, crevasse, Stromness whaling station ──────────────────────────────────
function drawGlacier(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy;
  ctx.fillStyle = '#b9c8d4'; ctx.beginPath(); ctx.moveTo(0, Y(-660)); ctx.lineTo(S(380), Y(-560)); ctx.lineTo(S(700), Y(-240)); ctx.lineTo(S(980), Y(200)); ctx.lineTo(0, Y(200)); ctx.closePath(); ctx.fill();
  let g; if (DEEP) { g = ctx.createLinearGradient(0, Y(-660), 0, Y(200)); g.addColorStop(0, '#d5e2ec'); g.addColorStop(0.5, '#b9c8d4'); g.addColorStop(1, '#8fa4b6'); ctx.fillStyle = g; } else ctx.fillStyle = '#b9c8d4';
  ctx.beginPath(); ctx.moveTo(0, Y(-660)); ctx.lineTo(S(380), Y(-560)); ctx.lineTo(S(700), Y(-240)); ctx.lineTo(S(980), Y(200)); ctx.lineTo(0, Y(200)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16222e'; ctx.beginPath(); ctx.moveTo(S(240), Y(-430)); ctx.quadraticCurveTo(S(420), Y(-380), S(560), Y(-300)); ctx.quadraticCurveTo(S(430), Y(-330), S(250), Y(-395)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl);
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(S(60 + i * 90), Y(-620 + i * 90)); ctx.quadraticCurveTo(S(200 + i * 110), Y(-560 + i * 95), S(330 + i * 120), Y(-480 + i * 100)); ctx.stroke(); }
}
function drawStromness(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, base = DOCK_Y;
  ctx.fillStyle = '#3d4650'; ctx.beginPath(); ctx.moveTo(0, Y(-560)); ctx.lineTo(S(600), Y(-430)); ctx.lineTo(S(1250), Y(-320)); ctx.lineTo(S(1250), Y(base)); ctx.lineTo(0, Y(base)); ctx.closePath(); ctx.fill();
  const shed = (sx0, w2, h2) => { ctx.fillStyle = '#3a3128'; ctx.fillRect(S(sx0), Y(base - h2), w2 * L.zl, h2 * L.zl); ctx.fillStyle = '#241d15'; ctx.beginPath(); ctx.moveTo(S(sx0 - 12), Y(base - h2)); ctx.lineTo(S(sx0 + w2 / 2), Y(base - h2 - 46)); ctx.lineTo(S(sx0 + w2 + 12), Y(base - h2)); ctx.closePath(); ctx.fill(); ctx.fillStyle = `rgba(255,214,140,${0.25 + 0.12 * Math.sin(t * 1.7 + sx0)})`; ctx.fillRect(S(sx0 + w2 * 0.3), Y(base - h2 * 0.6), 14 * L.zl, 14 * L.zl); };
  shed(1300, 190, 130); shed(1520, 150, 100); shed(1700, 210, 150);
  ctx.strokeStyle = '#241d15'; ctx.lineWidth = 8 * L.zl; ctx.beginPath(); ctx.moveTo(S(1640), Y(base)); ctx.lineTo(S(1640), Y(base - 330)); ctx.stroke();
  ctx.fillStyle = '#8a2430'; ctx.fillRect(S(1640), Y(base - 330), 52 * L.zl, 32 * L.zl);
  ctx.fillStyle = 'rgba(90,110,130,0.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(S(1380 + i * 74), Y(base - 26), 30 * L.zl, 26 * L.zl);
}

// ── crew + dogs dispatch ───────────────────────────────────────────────────────────────────────────────
function drawCrew(ctx, cam, t) {
  const L = layer(cam, 1), s = shotAt(t), k = s.kind, hp = heroAt(t);
  const dph = i => (t * 3.1 + i * 1.7) % 1;
  if (k === 'dockWide') { drawDog(ctx, L, -1130, DOCK_Y, t, dph(0)); drawDog(ctx, L, -1040, DOCK_Y + 6, t, dph(1)); drawDog(ctx, L, -950, DOCK_Y, t, 0.5, '#3a322a'); }
  if (k === 'board') { const q = ramp(t, s.t0 + 1.4, s.t1 - 0.6); drawDog(ctx, L, lerp(GANG0.x - 60, GANG1.x - 40, q), lerp(GANG0.y, GANG1.y, q), t, dph(2)); drawDog(ctx, L, GANG0.x - 130, GANG0.y, t, dph(3)); }
  if (k === 'mush') {
    for (let i = 0; i < 5; i++) drawDog(ctx, L, hp.x + 300 + i * 78, ICE_Y - (i % 2) * 5, t, dph(i), i % 2 ? '#2c2620' : '#3a322a');
    drawSledge(ctx, L, hp.x + 150, ICE_Y, Math.sin(t * 3.1) * 0.03);
    ctx.strokeStyle = 'rgba(40,32,22,0.85)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl); ctx.beginPath(); ctx.moveTo(L.sx(hp.x + 100), L.sy(ICE_Y - 46)); ctx.lineTo(L.sx(hp.x + 226), L.sy(ICE_Y - 40)); ctx.stroke();
  }
  if (k === 'ridgeHaul') {
    drawSledge(ctx, L, hp.x - 340, ICE_Y, 0.05);
    ctx.strokeStyle = 'rgba(40,32,22,0.85)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl); ctx.beginPath(); ctx.moveTo(L.sx(hp.x - 292), L.sy(ICE_Y - 34)); ctx.lineTo(L.sx(hp.x - 24), L.sy(ICE_Y - 78)); ctx.stroke();
  }
  if (k === 'sealHunt') drawSeal(ctx, L, hp.x + 430, ICE_Y, t);
  if (k === 'oceanCamp') { drawDog(ctx, L, hp.x - 380, ICE_Y + 4, t, 0.5); drawDog(ctx, L, hp.x - 300, ICE_Y + 8, t, 0.42, '#3a322a'); }
  if (k === 'glacier') {
    const pts = [hp, ...crewAt(t).slice(0, 2)];
    ctx.strokeStyle = 'rgba(200,60,50,0.9)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl); ctx.beginPath();
    pts.forEach((p, i) => { const px = L.sx(p.x + 26), py = L.sy(p.y - 150); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke();
    if (k === 'glacier') { const c = ((t - s.t0) % 2.6) / 2.6; if (c >= 0.72) { const sw = (c - 0.72) / 0.28; ctx.save(); ctx.translate(L.sx(hp.x + 30), L.sy(hp.y - 170)); ctx.rotate(-0.6 + sw * 1.5); ctx.strokeStyle = '#5a4630'; ctx.lineWidth = Math.max(2, 5 * L.zl); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52 * L.zl, 0); ctx.stroke(); ctx.fillStyle = '#8a8f96'; ctx.beginPath(); ctx.moveTo(52 * L.zl, -6 * L.zl); ctx.lineTo(70 * L.zl, 0); ctx.lineTo(52 * L.zl, 6 * L.zl); ctx.closePath(); ctx.fill(); ctx.restore(); } }
  }
  if (k === 'stromness') { ctx.fillStyle = 'rgba(60,70,60,0.35)'; ctx.beginPath(); ctx.ellipse(L.sx(hp.x), L.sy(DOCK_Y + 4), 60 * L.zl, 10 * L.zl, 0, 0, 6.283); ctx.fill(); }
  if (hp.vis) drawPerson(ctx, L, { x: hp.x, y: hp.y + (k === 'sextant' ? boatBob(t, 0.5) : 0), pose: heroPose(t), face: heroFace(t), o: POL[0], t, speed: hspeed(t), vx: hspeed(t), gaitPh: gaitPhAt(GP, t), seed: 5 });
  const inBoat = k === 'rowBoats' || k === 'cairdStorm' || k === 'sextant';
  for (const c of crewAt(t)) drawPerson(ctx, L, { x: c.x, y: c.y + (inBoat ? boatBob(t, k === 'rowBoats' ? 0.6 : k === 'cairdStorm' ? 1.15 : 0.5) : 0), pose: c.pose, face: c.face, o: c.o, t, speed: c.speed || 0, vx: c.speed || 0, gaitPh: c.gaitPh || 0, seed: c.seed, alpha: c.alpha, noStep: c.noStep });
  if (k === 'rowBoats') {
    const bob = boatBob(t, 0.6), oars = []; for (let i = 0; i < 5; i++) oars.push([BOAT_X - 220 + i * 110, i * 0.18]);
    drawBoat(ctx, L, BOAT_X, bob, oars, (t * 0.62) % 1, Math.sin(t * 0.9) * 0.03);
    if (DEEP) for (const [ox] of oars) { ctx.fillStyle = 'rgba(220,235,250,0.5)'; ctx.beginPath(); ctx.ellipse(L.sx(ox + 130), L.sy(bob + 42), 16 * L.zl, 5 * L.zl, 0, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = 'rgba(230,242,255,0.6)'; ctx.beginPath(); ctx.ellipse(L.sx(BOAT_X + 390), L.sy(bob + 36), 14 * L.zl, 6 * L.zl, 0, 0, 6.283); ctx.fill();
  }
  if (k === 'cairdStorm') {
    const bob = boatBob(t, 1.15);
    drawBoat(ctx, L, BOAT_X, bob, [[BOAT_X - 120, 0], [BOAT_X + 20, 0.5]], (t * 0.5) % 1, Math.sin(t * 1.05) * 0.09);
    if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,235,252,0.4)'; for (let i = 0; i < 8; i++) { const sx = L.sx(BOAT_X) + (hash(i + Math.floor(t * 4)) - 0.5) * 600 * L.zl, sy = L.sy(bob - 60) - hash(i * 3) * 120 * L.zl; ctx.beginPath(); ctx.arc(sx, sy, (2 + hash(i) * 6) * L.zl, 0, 6.283); ctx.fill(); } ctx.restore(); }
  }
  if (k === 'landfall') { drawBoat(ctx, L, BEACH_X, -14, [], 0, 0.16); ctx.fillStyle = 'rgba(60,70,60,0.4)'; ctx.beginPath(); ctx.ellipse(L.sx(BEACH_X), L.sy(DOCK_Y + 4), 260 * L.zl, 16 * L.zl, 0, 0, 6.283); ctx.fill(); }
  if (k === 'sextant') { const bob = boatBob(t, 0.5); drawBoat(ctx, L, 0, bob, [], 0, Math.sin(t * 0.8) * 0.02); }
}

// ── HUD overlays: title, per-act fact strips, calendar, roll call, log card ────────────────────────────
function strip(ctx, txt, y, size) { outlined(ctx, txt, 60, y, size || 27); }
function overlays(ctx, t) {
  const s = shotAt(t), k = s.kind, u = (t - s.t0) / (s.t1 - s.t0);
  if (k === 'title') {
    const a = bump(t, s.t0 + 0.6, s.t1 - 0.6, 0.9);
    if (a > 0.02) { ctx.save(); ctx.globalAlpha = a; outlined(ctx, 'THE POLAR CREW', W / 2, 360, 58, 'center'); outlined(ctx, 'ENDURANCE \u00b7 IMPERIAL TRANS-ANTARCTIC EXPEDITION \u00b7 1914\u20131916', W / 2, 452, 28, 'center'); outlined(ctx, 'WHAT DID A SHACKLETON CREWMAN ACTUALLY DO ALL DAY?', W / 2, 516, 24, 'center'); ctx.restore(); }
    if (u > 0.55) strip(ctx, '28 MEN \u00b7 69 DOGS \u00b7 ONE CAT \u00b7 1,800-MILE GOAL');
  } else if (k === 'dockWide') strip(ctx, 'LONDON \u00b7 AUGUST 1914 \u00b7 THE SHIP IS NAMED ENDURANCE');
  else if (k === 'board') strip(ctx, 'CREW OF 28 \u00b7 69 SLEDGING DOGS \u00b7 MRS. CHIPPY THE CAT');
  else if (k === 'packPush') strip(ctx, 'THE WEDDELL SEA PACK \u00b7 SUMMER 1914\u201315');
  else if (k === 'lookout') strip(ctx, 'CROW\u2019S NEST WATCH \u00b7 LOOKING FOR A LANE SOUTH');
  else if (k === 'besetWide') {
    strip(ctx, 'BESET \u2014 FROZEN INTO HEAVY PACK ICE');
    const a = bump(t, s.t0 + 1.2, s.t1 - 0.8, 0.9);
    if (a > 0.02) { ctx.save(); ctx.globalAlpha = a; const cx0 = 1310, cy0 = 108; claim(cx0, cy0 - 30, 560, 96, 'calendar'); ctx.fillStyle = 'rgba(8,10,16,0.82)'; ctx.fillRect(cx0, cy0 - 30, 560, 96); ctx.strokeStyle = '#8fa0c0'; ctx.lineWidth = 2.5; ctx.strokeRect(cx0, cy0 - 30, 560, 96); ctx.fillStyle = '#e9eef8'; ctx.font = 'bold 34px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('JANUARY 18, 1915', cx0 + 280, cy0 - 22); ctx.font = 'bold 21px CapFont'; ctx.fillStyle = '#aebad0'; ctx.fillText('ONE DAY\u2019S SAIL FROM LANDFALL', cx0 + 280, cy0 + 24); ctx.restore(); }
  } else if (k === 'mush') strip(ctx, 'DOG TEAMS HAUL EVERYTHING \u00b7 THE SLEDGE IS THE TRUCK');
  else if (k === 'sealHunt') strip(ctx, 'HUNTING PARTIES \u00b7 FRESH MEAT KEEPS THE DOGS FED');
  else if (k === 'ridgeHaul') strip(ctx, 'MAN-HAULING WHEN THE ICE TURNS AGAINST THE SLEDGE');
  else if (k === 'campTent') {
    strip(ctx, 'SLEDGING DIET: 5,512 CAL/DAY \u00b7 A MAN USUALLY NEEDS 2,500');
    if (u > 0.35) strip(ctx, '10 WEEKS OF FLOUR \u00b7 3 MONTHS OF RATIONS \u00b7 ONE CUP OF TEA A DAY', 100, 24);
  } else if (k === 'strain') strip(ctx, 'OCTOBER 27, 1915 \u2014 THE PRESSURE BECOMES UNBEARABLE');
  else if (k === 'abandon') strip(ctx, 'ABANDON SHIP \u00b7 281 DAYS SINCE THE ICE CLOSED');
  else if (k === 'sink') strip(ctx, 'NOVEMBER 21, 1915 \u2014 25 DAYS LATER, SHE GOES DOWN');
  else if (k === 'oceanCamp') strip(ctx, 'ADRIFT ON THE PACK \u00b7 NO RADIO \u00b7 \u221220\u00b0F');
  else if (k === 'rowBoats') strip(ctx, 'SIX DAYS IN OPEN BOATS \u00b7 40-FOOT WAVES');
  else if (k === 'landfall') strip(ctx, 'ELEPHANT ISLAND \u00b7 497 DAYS WITHOUT SOLID GROUND');
  else if (k === 'cairdStorm') strip(ctx, 'THE JAMES CAIRD \u00b7 22 FEET \u00b7 6 MEN \u00b7 800 MILES');
  else if (k === 'sextant') strip(ctx, '4 CLEAR SEXTANT READINGS IN 16 DAYS \u00b7 LANDED 10 MILES OFF');
  else if (k === 'glacier') strip(ctx, 'SHACKLETON, WORSLEY, CREAN \u00b7 50 FT OF ROPE \u00b7 AN ADZE FOR AN AXE');
  else if (k === 'stromness') strip(ctx, 'A 36-HOUR CROSSING \u00b7 SOUTH GEORGIA \u00b7 MAY 1916');
  else if (k === 'rollCall') {
    strip(ctx, 'THE FINAL MUSTER \u00b7 PUNTA ARENAS \u00b7 SEPTEMBER 3, 1916', 46, 30);
    const lit = Math.floor(clamp((t - ROLL0) / Math.max(0.1, ROLL1 - ROLL0), 0, 1) * 28);
    const gx0 = W / 2 - 660, gy0 = 210, cw = 180, ch = 150;
    claim(gx0 - 30, gy0 - 40, 7 * cw + 60, 4 * ch + 30, 'rollgrid');
    for (let i = 0; i < 28; i++) {
      const col = i % 7, row = Math.floor(i / 7), fx = gx0 + col * cw + cw / 2, fy = gy0 + row * ch;
      const on = i < lit, glowA = on ? 0.75 + 0.25 * Math.sin(t * 3 + i) : 0.12;
      ctx.save(); ctx.translate(fx, fy);
      if (on && DEEP) { const gg = ctx.createRadialGradient(0, -60, 4, 0, -60, 90); gg.addColorStop(0, `rgba(255,224,150,${0.5 * glowA})`); gg.addColorStop(1, 'rgba(255,224,150,0)'); ctx.fillStyle = gg; ctx.fillRect(-90, -150, 180, 200); }
      ctx.strokeStyle = on ? `rgba(255,226,158,${glowA})` : 'rgba(120,132,158,0.35)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -108, 15, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -93); ctx.lineTo(0, -38); ctx.moveTo(0, -84); ctx.lineTo(-17, -56); ctx.moveTo(0, -84); ctx.lineTo(17, -56); ctx.moveTo(0, -38); ctx.lineTo(-13, 0); ctx.moveTo(0, -38); ctx.lineTo(13, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#e9eef8'; ctx.font = 'bold 44px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    claim(W / 2 - 130, 824, 260, 48, 'rollcount');
    ctx.fillText(`${lit} / 28`, W / 2, 824);
  } else if (k === 'dockEmpty') strip(ctx, '22 MONTHS AFTER SHE SAILED \u00b7 28 OF 28 CAME HOME');
  else if (k === 'endCard') strip(ctx, 'THE JOB WAS NEVER THE CROSSING. IT WAS BRINGING EVERY MAN HOME.', 46, 30);
}
function drawLogCard(ctx, L, t) {
  const a = bump(t, AS(2) + 4, AS(3) - 2, 1.2); if (a <= 0.02) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(L.sx(1520), L.sy(-560)); ctx.scale(L.zl, L.zl); ctx.rotate(0.02);
  ctx.fillStyle = 'rgba(238,230,210,0.92)'; ctx.fillRect(-130, -80, 260, 160);
  ctx.strokeStyle = 'rgba(60,50,36,0.8)'; ctx.lineWidth = 3; ctx.strokeRect(-130, -80, 260, 160);
  ctx.fillStyle = '#3a3226'; ctx.font = 'bold 24px CapFont'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('SHIP\u2019S LOG', -110, -64); ctx.fillText('\u2014 ice holding \u2014', -110, -26); ctx.fillText('\u2014 dogs fed \u2014', -110, 8); ctx.fillText('\u2014 watch set \u2014', -110, 42);
  ctx.restore();
}

// ── frame composer ─────────────────────────────────────────────────────────────────────────────────────
function renderFrame(ctx, t) {
  const s = shotAt(t), k = s.kind, cam0 = camAt(t);
  let sx = 0, sy = 0;
  if (k === 'strain') { const a = 3 + 9 * ramp(t, AS(3), SINK_T); sx = Math.sin(t * 17.3) * a; sy = Math.cos(t * 13.1) * a * 0.7; }
  if (k === 'sink') { const a = 10 * (1 - ramp(t, SINK_T, SINK_T + 4)); sx = Math.sin(t * 15.7) * a; sy = Math.cos(t * 11.9) * a * 0.7; }
  if (k === 'rowBoats' || k === 'cairdStorm') { const a = k === 'cairdStorm' ? 14 : 6; sx = Math.sin(t * 1.15) * a; sy = Math.abs(Math.cos(t * 1.4)) * a * 0.6; }
  const cam = { z: cam0.z, x: cam0.x + sx / cam0.z, y: cam0.y + sy / cam0.z };
  ctx.fillStyle = '#04060c'; ctx.fillRect(0, 0, W, H);
  drawSky(ctx, cam, t);
  if (k === 'dockWide' || k === 'board' || k === 'title') { drawEndurance(ctx, cam, t, t < AS(1) + 10); drawDock(ctx, cam, t); }
  if (k === 'dockEmpty' || k === 'endCard') drawDock(ctx, cam, t);
  if (k === 'packPush' || k === 'lookout' || k === 'besetWide' || k === 'strain' || k === 'abandon' || k === 'sink') {
    drawEndurance(ctx, cam, t, t < AS(2) + 6);
    drawPack(ctx, cam, t, k === 'packPush' ? 'floes' : 'sheet');
    if (k === 'strain' || k === 'abandon') drawCampOnIce(ctx, cam, t);
  }
  if (k === 'mush' || k === 'sealHunt' || k === 'ridgeHaul' || k === 'campTent') { drawIceField(ctx, cam, t); if (k === 'campTent') drawCampOnIce(ctx, cam, t); }
  if (k === 'oceanCamp') { drawOceanFloe(ctx, cam, t); drawTents(ctx, cam, t); }
  if (k === 'rowBoats' || k === 'cairdStorm') drawSwell(ctx, cam, t, k === 'cairdStorm' ? 1.5 : 0.8);
  if (k === 'landfall') { drawSwell(ctx, cam, t, 0.5); const by = layer(cam, 1).sy(DOCK_Y - 6); let bg; if (DEEP) { bg = ctx.createLinearGradient(0, by, 0, H); bg.addColorStop(0, '#8a9280'); bg.addColorStop(0.3, '#6a7466'); bg.addColorStop(1, '#3a4438'); ctx.fillStyle = bg; } else ctx.fillStyle = '#6a7466'; ctx.fillRect(0, by, W, Math.max(0, H - by)); ctx.fillStyle = 'rgba(220,228,238,0.5)'; ctx.fillRect(0, by, W, 14 * layer(cam, 1).zl); }
  if (k === 'glacier') drawGlacier(ctx, cam, t);
  if (k === 'stromness') { drawStromness(ctx, cam, t); const by2 = layer(cam, 1).sy(DOCK_Y - 6); let bg2; if (DEEP) { bg2 = ctx.createLinearGradient(0, by2, 0, H); bg2.addColorStop(0, '#6a6a5c'); bg2.addColorStop(0.4, '#4c4c42'); bg2.addColorStop(1, '#2c2c26'); ctx.fillStyle = bg2; } else ctx.fillStyle = '#4c4c42'; ctx.fillRect(0, by2, W, Math.max(0, H - by2)); ctx.fillStyle = 'rgba(210,218,228,0.4)'; ctx.fillRect(0, by2, W, 10 * layer(cam, 1).zl); }
  for (const o of FOGB) fogLayer(ctx, cam, t, o);
  const L = layer(cam, 1);
  if (k !== 'rollCall') { drawCrew(ctx, cam, t); if (k === 'campTent' || k === 'oceanCamp') drawLogCard(ctx, L, t); }
  for (const o of FOGF) fogLayer(ctx, cam, t, o);
  windStreaks(ctx, t, wind(t));
  for (const o of FOGX) fogLayer(ctx, cam, t, o);
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, 420, W / 2, H * 0.5, 1150); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,3,7,${DEEP ? 0.46 : 0.3})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  RECTS.length = 0;
  overlays(ctx, t);
  captions(ctx, t);
  const fo = Math.max(1 - ramp(t, 0, 0.5), ramp(t, DUR - 1.2, DUR - 0.2));
  if (fo > 0) { ctx.fillStyle = `rgba(2,3,8,${fo})`; ctx.fillRect(0, 0, W, H); }
}

// ── sound (procedural, mono) ───────────────────────────────────────────────────────────────────────────
function stepTimes() {
  const out = []; let last = null;
  for (let i = 0; i < GP.arr.length; i++) {
    const t = i * GP.dt;
    if (!heroAt(t).vis || Math.abs(hspeed(t)) < 8) { last = null; continue; }
    const k = Math.floor(GP.arr[i] / Math.PI);
    if (last != null && k !== last) out.push(t);
    last = k;
  }
  return out;
}
function synth() {
  const N = SR * DUR, a = new Float32Array(N), rnd = mulberry32(9200), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k >= 0; k++) { const ii = i0 + k; if (ii >= N) break; a[ii] += fn(k / SR, k); } };
  const far = t => { const k = shotAt(t).kind; return (k === 'dockWide' || k === 'besetWide' || k === 'sink' || k === 'oceanCamp' || k === 'title' || k === 'dockEmpty' || k === 'endCard') ? 0.4 : 1; };
  let lp1 = 0, lp2 = 0, lp3 = 0, lp4 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, w = wind(t);
    lp1 += (n - lp1) * 0.02; lp2 += (lp1 - lp2) * 0.06;
    const gust = 0.6 + 0.4 * Math.sin(t * 0.5 + 2 * Math.sin(t * 0.13));
    a[i] += (lp1 - lp2) * (0.1 + 0.85 * w) * gust * 1.5;
    lp3 += (n - lp3) * 0.004; a[i] += lp3 * 0.5 * (0.7 + 0.3 * Math.sin(t * 0.23));
    const ocean = (t >= AS(4) && t < AS(6) + AW(6) * 0.3) ? 1 : 0;
    if (ocean) { const wash = 0.5 + 0.5 * Math.sin(t * 0.95 + Math.sin(t * 0.31) * 2); lp4 += (n - lp4) * 0.013; a[i] += (lp4 - lp3) * wash * 0.9 * far(t); }
  }
  for (const ct of CRACKS) {
    const j = hash(ct * 57);
    burst(ct, 2.2, u => { const env = Math.min(1, u / 0.5) * Math.exp(-u * 1.1); const f = 84 - 34 * (u / 2.2); return 0.11 * far(ct) * env * Math.sin(TAU * f * u + 1.8 * Math.sin(u * 9)); });
    burst(ct + j * 0.2, 0.5, u => { const env = Math.exp(-u * 9); let v = 0; let lp = 0; for (let q = 0; q < 4; q++) { } return 0.1 * far(ct) * env * (rnd() * 2 - 1); });
  }
  for (const st of [SHRIEK0, SHRIEK1]) {
    burst(st, 2.8, u => { const env = Math.min(1, u / 0.35) * (1 - Math.exp(-(2.8 - u) * 1.4)); const f = 620 - 320 * (u / 2.8) + 60 * Math.sin(u * 21); return 0.075 * far(st) * env * Math.sin(TAU * f * u + 3 * Math.sin(u * 47)); });
    burst(st + 0.3, 2.0, u => 0.05 * far(st) * Math.min(1, u / 0.4) * Math.exp(-u * 1.3) * Math.sin(TAU * (70 - 30 * u) * u));
  }
  burst(SINK_T, 5.0, u => { const env = Math.min(1, u / 0.9) * Math.exp(-u * 0.75); return 0.16 * (0.7 * Math.sin(TAU * (46 - 22 * u) * u) + 0.5 * (rnd() * 2 - 1) * Math.exp(-u * 2.2)); });
  burst(SINK_T + 1.2, 3.0, u => 0.09 * Math.exp(-u * 1.1) * Math.sin(TAU * (38 - 14 * u) * u));
  const gull = (t0, f0) => burst(t0, 0.5, u => { const env = Math.exp(-u * 6) * Math.min(1, u / 0.04); const f = f0 * (1 - 0.5 * u); return 0.05 * env * Math.sin(TAU * f * u + 2.6 * Math.sin(u * 24)); });
  for (const [tt, ff] of [[AS(0) + 7, 1500], [AS(0) + 15, 1720], [AS(0) + 27, 1600], [AS(6) + AW(6) * 0.84 + 4, 1500], [AS(6) + AW(6) * 0.84 + 11, 1700]]) gull(tt, ff);
  const bark = (t0, f0) => burst(t0, 0.16, u => { const env = Math.exp(-u * 22) * Math.min(1, u / 0.012); return 0.09 * env * (Math.sin(TAU * f0 * u) * 0.6 + (rnd() * 2 - 1) * 0.5); });
  for (const sh of SHOTS) {
    if (sh.kind !== 'dockWide' && sh.kind !== 'board' && sh.kind !== 'mush' && sh.kind !== 'oceanCamp') continue;
    const per = sh.kind === 'mush' ? 2.4 : 5.2;
    for (let tt = sh.t0 + 1.5 + hash(sh.t0) * 2; tt < sh.t1 - 1; tt += per * (0.7 + hash(tt) * 0.7)) { bark(tt, 260 + hash(tt * 3) * 140); if (hash(tt * 7) < 0.45) bark(tt + 0.22, 240 + hash(tt * 5) * 150); }
  }
  const rowShots = SHOTS.filter(x => x.kind === 'rowBoats' || x.kind === 'cairdStorm');
  for (const sh of rowShots) {
    const per = sh.kind === 'rowBoats' ? 1 / 0.62 : 1 / 0.5;
    for (let tt = sh.t0 + 0.4; tt < sh.t1 - 0.3; tt += per) {
      burst(tt, 0.7, u => { const env = Math.exp(-u * 4.5) * Math.min(1, u / 0.03); let lp = 0; const n2 = rnd() * 2 - 1; lp = n2 * 0.5 + lp * 0.5; return 0.085 * env * (n2 * 0.7 + Math.sin(TAU * (500 - 300 * u) * u) * 0.3); });
      if (sh.kind === 'cairdStorm' && DEEP !== false) burst(tt + 0.5 * per, 0.4, u => 0.04 * Math.exp(-u * 7) * (rnd() * 2 - 1));
    }
  }
  for (let tt = AS(3) + 1; tt < AE(4); tt += 3.1 + hash(tt) * 2.4) burst(tt, 1.2, u => { const env = Math.min(1, u / 0.25) * Math.exp(-u * 2.4); return 0.05 * far(tt) * env * Math.sin(TAU * (55 + 26 * Math.sin(u * 5)) * u); });
  for (const st of stepTimes()) { let lp = 0; burst(st, 0.24, u => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.26; const env = Math.exp(-u * 22) + 0.4 * Math.exp(-Math.pow((u - 0.05) / 0.012, 2)) * (rnd() < 0.5 ? 1 : 0); return 0.15 * env * (lp * 1.8 + 0.3 * n); }); }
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

// ── assets ─────────────────────────────────────────────────────────────────────────────────────────────
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'polar-crew_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'THE POLAR CREW \u2014 what did a Shackleton crewman actually do all day?\nDelivery: warm documentary voice, measured, a little wonder. Open on the actual job, not the glamour. The final line lands soft.\n\n';
  SEC.forEach((s, i) => { cue += `voice_${i + 1}.mp3  starts ${s.t0.toFixed(1)}s (+0.6s lead)  window ${(s.t1 - s.t0).toFixed(1)}s  ${s.txt.length} chars ${s.est ? '[ESTIMATED \u2014 no voice_N.mp3 yet]' : '[real TTS]'}\n`; });
  cue += '\nFACT STATUS: Imperial Trans-Antarctic Expedition 1914\u201316; 28 men, 69 Canadian sledging dogs, Mrs. Chippy the cat; goal \u2014 first full foot-crossing of Antarctica (~1,800 miles); beset Jan 18 1915; abandoned Oct 27 1915; sank Nov 21 1915 (25 days later); sledging diet 5,512 cal/day vs 2,500 usual; James Caird: 22 ft, 6 men, 800 miles, 16 days, 4 sextant sights, ~10 mi landfall; South Georgia crossing 36 hours with 50 ft of rope and a carpenter\u2019s adze; all 28 rescued, Punta Arenas, Sept 3 1916; 497 days from last solid ground; total ~22 months.\n';
  fs.writeFileSync(path.join(OUT, 'polar-crew_voiceover_cues.txt'), cue);
}

// ── CLI ─────────────────────────────────────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of String(arg || '3,12,30').split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `pc_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, PNG(canvas)); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'polar-crew_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'sections') { SEC.forEach((s, i) => console.log(Math.round((s.t0 + LEAD) * 1000))); return; }
  if (cmd === 'info') { console.log(`DUR=${DUR} shots=${SHOTS.length} lines=${LINES.length} est=${SEC.some(s => s.est)}`); console.log('act boundaries:', SHOT_F.map((f, i) => `${i + 1}:${AS(i).toFixed(0)}-${AE(i).toFixed(0)}`).join('  ')); return; }
  if (cmd === 'video') {
    const wav = path.join(OUT, 'polar-crew_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `polar-crew_${DEEP ? '2_5d' : '2d'}.mp4`);
    let FFBIN = 'ffmpeg'; try { FFBIN = require('ffmpeg-static') || FFBIN; } catch (e) {}
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(RAW(canvas))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 900 === 0) console.log('frame', i, Math.round(i / FPS) + 's'); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
