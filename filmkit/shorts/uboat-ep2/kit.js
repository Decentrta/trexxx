'use strict';
// ============================================================
// EPISODE 1 shared kit — palette, helpers, figures, props.
// Dark lighthouse-demo look: night navy, cream lines, rust accent.
// Flat 2D, layered parallax, everything code-drawn.
// ============================================================
const TAU = Math.PI * 2;
const W = 1920, H = 1080;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const ramp = (t, a, b) => { const p = clamp((t - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const bump = (t, a, b, e = 0.06) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const PAL = {
  night: '#0a0e18', deep: '#060a12', cream: '#d6d2c4', creamD: '#8f8c80',
  ink: '#12161f', mid: '#232b3d', mid2: '#323c55', mid3: '#46536f',
  rust: '#c1452f', rustD: '#8a2f1f', amber: '#ffb347', fire: '#ff7828',
  sea: '#0d1526', sea2: '#16233a', brass: '#a8863c', glass: '#8fb0c9',
  steel: '#3d4956', steelD: '#2a333d', steelL: '#57646f', pipe: '#5f6b78',
  hull: '#222c38', brine: '#13202c', krieg: '#2e3a4c',
};
function rgbOf(col) {
  if (col[0] === '#') { const h = col.slice(1); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  const m = col.match(/rgba?\(([^)]+)\)/);
  if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2]]; }
  return [128, 128, 128];
}
const mixC = (a, b, p) => {
  const A = rgbOf(a), B = rgbOf(b);
  return `rgb(${Math.round(lerp(A[0], B[0], p))},${Math.round(lerp(A[1], B[1], p))},${Math.round(lerp(A[2], B[2], p))})`;
};
const mix = (col, amt) => { const c = rgbOf(col); const f = v => clamp(Math.round(v + 255 * amt), 0, 255); return `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`; };

function txt(ctx, str, x, y, size, col, align = 'center', weight = 'bold') {
  ctx.save(); ctx.fillStyle = col; ctx.font = `${weight} ${size}px Arial`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y); ctx.restore();
}
function txtW(ctx, str, size, weight = 'bold') {
  ctx.save(); ctx.font = `${weight} ${size}px Arial`; const w = ctx.measureText(str).width; ctx.restore(); return w;
}
function wrap(ctx, s, maxW) {
  const ws = s.split(' '), out = []; let cur = '';
  for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; }
  out.push(cur); return out;
}
// big rust number reveal: pops in with a small overshoot, holds
function numReveal(ctx, big, small, x, y, size, a, tsec) {
  if (a <= 0.01) return;
  const pop = 1 + 0.18 * Math.exp(-tsec * 6) * Math.sin(tsec * 22);
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.font = `bold ${size}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(4,6,10,0.9)';
  ctx.strokeText(big, 0, 0); ctx.fillStyle = PAL.rust; ctx.fillText(big, 0, 0);
  if (small) txt(ctx, small, 0, size * 0.78, size * 0.34, PAL.cream);
  ctx.restore();
}
function panel(ctx, x, y, w, h, r, fill, stroke, lw = 3) {
  ctx.save(); ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}
// source card, bottom-left, fades in/out with a
function sourceCard(ctx, s, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  const w = txtW(ctx, s, 30) + 76;
  panel(ctx, 54, H - 128, w, 74, 12, 'rgba(6,10,18,0.88)', 'rgba(214,210,196,0.35)', 2);
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(72, H - 106); ctx.lineTo(72, H - 76); ctx.stroke();
  txt(ctx, 'SOURCE', 92, H - 106, 17, PAL.brass, 'left');
  txt(ctx, s, 92, H - 80, 27, PAL.cream, 'left', 'bold');
  ctx.restore();
}
// amber "did you know" callout, top-left: brass rule, label, wrapped body
function factChip(ctx, label, body, a, t) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  const size = 26, x0 = 54, y0 = 56, maxW = 540;
  ctx.font = `bold ${size}px Arial`;
  const bl = wrap(ctx, body, maxW - 44).slice(0, 3);
  let w = txtW(ctx, label, size + 6);
  for (const s of bl) w = Math.max(w, txtW(ctx, s, size));
  w += 64;
  const h = 78 + (bl.length - 1) * 34;
  ctx.translate(x0, y0);
  panel(ctx, 0, 0, w, h, 10, 'rgba(6,10,18,0.9)', 'rgba(255,179,71,0.5)', 2);
  ctx.strokeStyle = PAL.amber; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(18, 16); ctx.lineTo(18, h - 16); ctx.stroke();
  txt(ctx, label, 40, 26, size + 6, PAL.amber, 'left');
  bl.forEach((s, i) => txt(ctx, s, 40, 58 + i * 34, size, 'rgba(233,228,214,0.95)', 'left'));
  ctx.restore();
}
// static paper grain, 2.5% — one pre-rendered tile, no moving specks
let grainCv = null;
function grain(ctx) {
  if (!grainCv) {
    grainCv = documentlessGrain();
  }
  ctx.save(); ctx.globalAlpha = 0.025;
  for (let y = 0; y < H; y += 512) for (let x = 0; x < W; x += 512) ctx.drawImage(grainCv, x, y);
  ctx.restore();
}
function documentlessGrain() {
  const { Canvas } = require('skia-canvas');
  const cv = new Canvas(512, 512), g = cv.getContext('2d');
  const im = g.createImageData(512, 512);
  const r = mulberry32(4242);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = r() < 0.5 ? 255 : 0;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}

// ── figures ─────────────────────────────────────────────────────────────
const rig = require('./rig.js');
const { poseAt, drawStick } = rig;
// head: yaw psi (0 profile right, 1 frontal, 2 profile left), pitch + = up
function drawHead(tg, x, y, r, s, F, o) {
  const th = F.psi * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), dir = c >= 0 ? 1 : -1;
  tg.save(); tg.translate(x, y); tg.rotate(-(F.pitch || 0) * dir);
  const g = tg.createRadialGradient(-r * 0.38 * dir, -r * 0.42, r * 0.05, 0, 0, r * 1.12);
  g.addColorStop(0, mix(o.skin, 0.3)); g.addColorStop(0.55, o.skin); g.addColorStop(1, mix(o.skin, -0.38));
  tg.fillStyle = g; tg.beginPath(); tg.arc(0, 0, r, 0, TAU); tg.fill();
  if (o.bun) {
    tg.fillStyle = o.hair; tg.beginPath(); tg.arc(-dir * r * 0.72, -r * 0.78, r * 0.4, 0, TAU); tg.fill();
  }
  if (o.cap) {
    tg.fillStyle = o.hair; tg.beginPath(); tg.ellipse(-c * r * 0.5, -r * 0.06, r * (0.34 + 0.2 * Math.abs(c)), r * 0.66, 0, 0, TAU); tg.fill();
    tg.fillStyle = o.cap; tg.beginPath(); tg.arc(0, -r * 0.12, r * 1.07, Math.PI * 1.1, Math.PI * 1.9); tg.closePath(); tg.fill();
    tg.beginPath(); tg.ellipse(c * 0.6 * r, -r * 0.43, r * (0.85 - 0.42 * Math.abs(c)), r * 0.09, 0, 0, TAU); tg.fillStyle = mix(o.cap, -0.3); tg.fill();
  } else {
    tg.fillStyle = o.hair; tg.beginPath();
    tg.arc(-c * r * 0.12, -r * 0.04, r * 1.02, Math.PI * 0.97, Math.PI * 2.06);
    tg.closePath(); tg.fill();
  }
  const open = 1 - 0.92 * (F.blink || 0), wide = 1 + 0.3 * (F.fear || 0);
  for (const off of [0.55, -0.55]) {
    const az = th + off, vis = Math.sin(az);
    if (vis < 0.06) continue;
    const ex = r * 0.62 * Math.cos(az), ey = -r * 0.04, ew = 6.8 * s * (0.4 + 0.6 * vis);
    tg.fillStyle = '#f7f3ea'; tg.beginPath(); tg.ellipse(ex, ey, ew, 7.4 * s * open * wide, 0, 0, TAU); tg.fill();
    const px = ex + (F.gx || 0) * 2.3 * s * dir * (vis > 0.9 ? 0.7 : 1), py = ey + (F.gy || 0) * 2.4 * s;
    tg.fillStyle = '#15171d'; tg.beginPath(); tg.ellipse(px, py, 3.3 * s, 3.5 * s * open, 0, 0, TAU); tg.fill();
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    const by = -r * 0.29 - (F.fear || 0) * r * 0.06, k = off > 0 ? 1 : -1;
    tg.beginPath(); tg.moveTo(ex - ew * 1.1, by + (F.fear || 0) * r * 0.05 * k); tg.lineTo(ex + ew * 1.1, by - (F.fear || 0) * r * 0.1 * k * dir); tg.stroke();
  }
  if (sn > -0.2) {
    const xm = c * 0.7 * r, hl = r * (0.1 + 0.24 * Math.max(0, sn)), my = r * 0.5, sm = F.smile || 0;
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    if ((F.fear || 0) > 0.75) { tg.fillStyle = '#2a1519'; tg.beginPath(); tg.ellipse(xm, my + 2, 4.2 * s, 6 * s, 0, 0, TAU); tg.fill(); }
    else { tg.beginPath(); tg.moveTo(xm - hl, my - 0.06 * r * sm); tg.quadraticCurveTo(xm, my + r * (0.02 + 0.3 * sm), xm + hl, my - 0.06 * r * sm); tg.stroke(); }
  }
  tg.restore();
}
// rig stroke recolourer — same trick as the demo: torso 12s, legs 11.5s, arms 11s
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
        if (col === pal.line && lastArc && Math.abs(lastArc[4] - lastArc[3] - TAU) < 0.05) { headArc = [lastArc[0], lastArc[1], lastArc[2] * (32 / 24)]; return; }
        if (col === pal.dark && headArc && lastArc && Math.abs(lastArc[2] - headArc[2] * 0.765) < headArc[2] * 0.22) { drawHead(tg, headArc[0], headArc[1], headArc[2], s, F, o); return; }
        return tg.fill(...a);
      };
      const v = tg[prop]; return typeof v === 'function' ? v.bind(tg) : v;
    },
    set(tg, prop, val) { tg[prop] = val; return true; },
  });
}
// identity screen-space layer
const IL = { zl: 1, sx: x => x, sy: y => y };
// one figure; P = {x, y, h, pose, face, o, t, speed, vx, gaitPh, acc, coat, apron,
// skirt, bundle, cans, tool, alpha, seed, tremble, sweat, noStep}
function drawPerson(ctx, P) {
  const hs = (P.h || 280) / 300;
  const o = P.o, pal = { line: o.skin, dark: o.skinD, face: '#1b1d23' };
  const st = { h: P.h || 280, speed: P.speed || 0, vx: P.vx || 0, gaitPh: P.gaitPh || 0, acc: P.acc || ['hair'], noStep: !!P.noStep, tremble: P.tremble || 0, sweat: P.sweat || 0, seed: P.seed || 5 };
  let dbg;
  ctx.save();
  ctx.globalAlpha = P.alpha == null ? 1 : P.alpha;
  ctx.translate(P.x, P.y); ctx.scale(hs, hs);
  const m = ctx.getTransform();
  dbg = drawStick(dressed(ctx, pal, hs, P.face, o), st, P.pose, pal, P.t);
  ctx.setTransform(m);
  const s = hs;
  if (o.coat || P.coat) {
    const n = dbg.neck, p = dbg.hip;
    let ux = p[0] - n[0], uy = p[1] - n[1];
    const ul = Math.max(1, Math.hypot(ux, uy)); ux /= ul; uy /= ul;
    const vx = -uy, vy = ux;
    ctx.fillStyle = mix(o.shirt, -0.12);
    ctx.beginPath();
    ctx.moveTo(n[0] + vx * 26 * s, n[1] + vy * 26 * s);
    ctx.lineTo(p[0] + ux * 26 * s + vx * 46 * s, p[1] + uy * 26 * s + vy * 46 * s);
    ctx.lineTo(p[0] + ux * 26 * s - vx * 46 * s, p[1] + uy * 26 * s - vy * 46 * s);
    ctx.lineTo(n[0] - vx * 26 * s, n[1] - vy * 26 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mix(o.shirt, -0.4); ctx.lineWidth = 2.4 * s; ctx.stroke();
    const by = n[0] + ux * 18 * s, byy = n[1] + uy * 18 * s;
    ctx.fillStyle = mix(o.shirt, -0.5);
    ctx.beginPath(); ctx.arc(by + vx * 12 * s, byy + vy * 12 * s, 2.6 * s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(by + vx * 34 * s, byy + vy * 34 * s, 2.6 * s, 0, TAU); ctx.fill();
  }
  if (o.skirt || P.skirt) {
    const n = dbg.hip;
    let ux = 1, uy = 0;
    ctx.fillStyle = o.shirtD;
    ctx.beginPath();
    ctx.moveTo(n[0] - 20 * s, n[1] - 14 * s);
    ctx.lineTo(n[0] + 20 * s, n[1] - 14 * s);
    ctx.lineTo(n[0] + 34 * s, n[1] + 62 * s);
    ctx.lineTo(n[0] - 34 * s, n[1] + 62 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mix(o.shirtD, -0.35); ctx.lineWidth = 2.2 * s; ctx.stroke();
  }
  if (o.apron || P.apron) {
    const n = dbg.neck, p = dbg.hip;
    ctx.fillStyle = 'rgba(214,210,196,0.92)';
    ctx.beginPath();
    ctx.moveTo(n[0] - 16 * s, n[1] + 16 * s);
    ctx.lineTo(n[0] + 16 * s, n[1] + 16 * s);
    ctx.lineTo(p[0] + 34 * s, p[1] + 8 * s);
    ctx.lineTo(p[0] - 34 * s, p[1] + 8 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,112,96,0.8)'; ctx.lineWidth = 1.8 * s; ctx.stroke();
  }
  if (P.bundle) {
    const nk = dbg.neck;
    ctx.lineCap = 'round';
    for (const [dx, c2, w2] of [[-14, '#6b4a2a', 8], [-22, '#7a5834', 8], [-30, '#5c3f22', 7]]) {
      ctx.strokeStyle = c2; ctx.lineWidth = w2 * s;
      ctx.beginPath(); ctx.moveTo(nk[0] + dx * s, nk[1] - 26 * s); ctx.lineTo(nk[0] + dx * s - 12 * s, nk[1] + 58 * s); ctx.stroke();
    }
  }
  if (P.cans) {
    const ha = dbg.handR;
    for (const dx of [-16, 14]) {
      ctx.fillStyle = '#7d6a4a';
      ctx.fillRect(ha[0] + dx * s - 11 * s, ha[1] - 4 * s, 22 * s, 26 * s);
      ctx.fillStyle = '#5c4e34';
      ctx.fillRect(ha[0] + dx * s - 11 * s, ha[1] + 2 * s, 22 * s, 3 * s);
      ctx.strokeStyle = '#4a3f2a'; ctx.lineWidth = 2.2 * s;
      ctx.beginPath(); ctx.moveTo(ha[0] + dx * s, ha[1] - 4 * s); ctx.lineTo(ha[0] + dx * s, ha[1] - 12 * s); ctx.stroke();
    }
  }
  if (P.tool) drawTool(ctx, P.tool, dbg.handR, o, s, P.t || 0);
  const circ = (p, r2, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r2, 0, TAU); ctx.fill(); };
  if (!P.noHands) { circ(dbg.handL, o.armW * s * 0.6, o.skinD); circ(dbg.handR, o.armW * s * 0.6, o.skin); }
  for (const [f, col] of [[dbg.footL, mix(o.shoe, 0.08)], [dbg.footR, o.shoe]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(f[0] + 8 * s, f[1] - 3 * s, 15 * s, 6.5 * s, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  return dbg;
}
function drawTool(ctx, kind, ha, o, s, t) {
  ctx.save(); ctx.translate(ha[0], ha[1]); ctx.rotate(0.5 + 0.04 * Math.sin(t * 2));
  if (kind === 'cloth') { ctx.fillStyle = '#cfc8b4'; ctx.beginPath(); ctx.ellipse(10 * s, 8 * s, 16 * s, 10 * s, 0.5, 0, TAU); ctx.fill(); }
  else if (kind === 'wrench') { ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8 * s, -14 * s); ctx.lineTo(14 * s, 22 * s); ctx.stroke(); ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.arc(-10 * s, -18 * s, 8 * s, 0.6, 4.2); ctx.stroke(); }
  else if (kind === 'brush') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-6 * s, -18 * s); ctx.lineTo(10 * s, 14 * s); ctx.stroke(); ctx.fillStyle = '#c1452f'; ctx.beginPath(); ctx.ellipse(13 * s, 19 * s, 8 * s, 5 * s, 0.5, 0, TAU); ctx.fill(); }
  else if (kind === 'shovel') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-10 * s, -26 * s); ctx.lineTo(10 * s, 16 * s); ctx.stroke(); ctx.fillStyle = '#7d8797'; ctx.beginPath(); ctx.ellipse(14 * s, 22 * s, 9 * s, 7 * s, 0.5, 0, TAU); ctx.fill(); }
  else if (kind === 'log') { ctx.fillStyle = '#c9c2ae'; ctx.fillRect(0, -10 * s, 24 * s, 30 * s); ctx.strokeStyle = '#6f695a'; ctx.lineWidth = 2 * s; ctx.strokeRect(0, -10 * s, 24 * s, 30 * s); ctx.beginPath(); ctx.moveTo(4 * s, -2 * s); ctx.lineTo(20 * s, -2 * s); ctx.moveTo(4 * s, 4 * s); ctx.lineTo(20 * s, 4 * s); ctx.moveTo(4 * s, 10 * s); ctx.lineTo(16 * s, 10 * s); ctx.stroke(); }
  else if (kind === 'oilcan') { ctx.fillStyle = '#8b97a6'; ctx.beginPath(); ctx.moveTo(-10 * s, 14 * s); ctx.lineTo(-10 * s, -8 * s); ctx.lineTo(10 * s, -8 * s); ctx.lineTo(10 * s, 14 * s); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5c6673'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(10 * s, -6 * s); ctx.lineTo(24 * s, -18 * s); ctx.stroke(); }
  ctx.restore();
}
// wardrobe presets
const KEEPER_O = {
  skin: '#eedcbb', skinD: '#c6b191', shirt: '#cfc8b4', shirtD: '#8f8c80',
  pants: '#7a7263', pantsD: '#565043', hair: '#3a2c20', cap: '#39445c',
  shoe: '#4a4034', torsoW: 26, legW: 11.5, armW: 10.5, coat: true,
};
const KATE_O = {
  skin: '#eed4bd', skinD: '#c6ad93', shirt: '#d9cfc0', shirtD: '#a09484',
  pants: '#a09484', pantsD: '#6f6558', hair: '#4a3222', cap: null, bun: true,
  skirt: true, shoe: '#4a4034', torsoW: 24, legW: 10, armW: 9,
};
const CHILD_O = {
  skin: '#f0dcc0', skinD: '#ccb492', shirt: '#c2b8a4', shirtD: '#8a8070',
  pants: '#6f6656', pantsD: '#4e473c', hair: '#3a2c20', cap: null,
  shoe: '#4a4034', torsoW: 20, legW: 9, armW: 8,
};
function faceOf(t, o = {}) {
  const bl = rig.kfValSmooth([[1.8, 0], [1.86, 1], [1.92, 0], [9.1, 0], [9.16, 1], [9.22, 0], [17.8, 0], [17.86, 1], [17.92, 0], [26.3, 0], [26.36, 1], [26.42, 0], [35, 0], [35.06, 1], [35.12, 0], [43.5, 0], [43.56, 1], [43.62, 0], [52, 0], [52.06, 1], [52.12, 0]], t % 60, 0);
  return Object.assign({ blink: bl, psi: 0.5, gx: 0, gy: 0, pitch: 0, fear: 0, smile: 0 }, o);
}

// ── props ───────────────────────────────────────────────────────────────
// Fresnel lens drum: n panel arcs between brass rings, central flame
function lensDrum(ctx, cx, cy, R, rot, n, opts = {}) {
  const lit = opts.lit == null ? 1 : opts.lit;
  const cloudy = opts.cloudy || 0;
  ctx.save();
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = R * 0.06;
  ctx.beginPath(); ctx.moveTo(cx - R * 1.15, cy - R * 1.02); ctx.lineTo(cx + R * 1.15, cy - R * 1.02); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - R * 1.15, cy + R * 1.02); ctx.lineTo(cx + R * 1.15, cy + R * 1.02); ctx.stroke();
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * TAU;
    const vis = Math.cos(a0);
    if (vis < -0.15) continue;
    const px = cx + Math.sin(a0) * R * 0.92;
    const w2 = R * 0.16 * (0.4 + 0.6 * vis);
    const glow = 0.25 + 0.75 * lit * clamp(vis + 0.15, 0, 1);
    ctx.fillStyle = cloudy > 0 ? mixC(PAL.glass, '#5a6256', cloudy) : PAL.glass;
    ctx.globalAlpha = 0.35 + 0.5 * glow;
    ctx.beginPath();
    ctx.ellipse(px, cy, w2, R * 0.94, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgba(214,210,196,${0.35 + 0.4 * vis})`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(px, cy, w2, R * 0.94, 0, 0, TAU); ctx.stroke();
  }
  if (lit > 0.02) flame(ctx, cx, cy + R * 0.12, R * 0.5, opts.t || 0, lit);
  ctx.restore();
}
// flame tongues + glow, height s px
function flame(ctx, x, y, s, t, lit = 1) {
  if (lit <= 0.02) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 5.3);
  const r1 = s * (2.6 + 0.5 * fl);
  let g = ctx.createRadialGradient(x, y, 2, x, y, r1);
  g.addColorStop(0, `rgba(255,150,60,${0.34 * lit * fl})`); g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r1, y - r1, 2 * r1, 2 * r1);
  ctx.restore();
  const rnd = mulberry32(Math.floor(t * 24));
  for (let i = 0; i < 5; i++) {
    const fx = x + (rnd() - 0.5) * s * 0.7, h = s * (0.9 + rnd() * 1.5) * lit, w2 = s * (0.16 + rnd() * 0.14);
    const grd = ctx.createLinearGradient(fx, y, fx, y - h);
    grd.addColorStop(0, 'rgba(255,120,30,0.9)'); grd.addColorStop(0.6, 'rgba(255,190,70,0.85)'); grd.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.moveTo(fx - w2, y);
    ctx.quadraticCurveTo(fx - w2 * 0.4, y - h * 0.55, fx + (rnd() - 0.5) * 6, y - h);
    ctx.quadraticCurveTo(fx + w2 * 0.5, y - h * 0.5, fx + w2, y);
    ctx.closePath(); ctx.fill();
  }
}
// rotating beam cone in screen space
function beamCone(ctx, x, y, ang, len, hw, alpha) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ex = Math.cos(ang), ey = Math.sin(ang);
  const g = ctx.createLinearGradient(x, y, x + ex * len, y + ey * len);
  g.addColorStop(0, `rgba(255,240,200,${alpha})`); g.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + ex * len - ey * hw, y + ey * len + ex * hw);
  ctx.lineTo(x + ex * len + ey * hw, y + ey * len - ex * hw);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
// 24h clock dial, hand at frac (0..1 of day), optional filled shift arcs
function clockDial(ctx, cx, cy, R, frac, arcs, opts = {}) {
  ctx.save();
  ctx.fillStyle = opts.face || 'rgba(10,14,24,0.92)';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = opts.ring || 'rgba(214,210,196,0.55)'; ctx.lineWidth = R * 0.045;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU - Math.PI / 2, maj = i % 6 === 0;
    ctx.strokeStyle = maj ? 'rgba(214,210,196,0.8)' : 'rgba(214,210,196,0.3)';
    ctx.lineWidth = maj ? R * 0.035 : R * 0.018;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * (maj ? 0.8 : 0.86), cy + Math.sin(a) * R * (maj ? 0.8 : 0.86));
    ctx.lineTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94);
    ctx.stroke();
  }
  if (arcs) for (const [a0, a1, col] of arcs) {
    ctx.strokeStyle = col; ctx.lineWidth = R * 0.14; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.62, a0 * TAU - Math.PI / 2, a1 * TAU - Math.PI / 2); ctx.stroke();
  }
  const ha = frac * TAU - Math.PI / 2;
  ctx.strokeStyle = PAL.rust; ctx.lineWidth = R * 0.05; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - Math.cos(ha) * R * 0.18, cy - Math.sin(ha) * R * 0.18);
  ctx.lineTo(cx + Math.cos(ha) * R * 0.72, cy + Math.sin(ha) * R * 0.72); ctx.stroke();
  ctx.fillStyle = PAL.cream; ctx.beginPath(); ctx.arc(cx, cy, R * 0.06, 0, TAU); ctx.fill();
  ctx.restore();
}
// drifting fog banks across the frame
function fogBank(ctx, t, a, yBase = 620) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a;
  for (let l = 0; l < 3; l++) {
    const sp = 26 + l * 34, y = yBase + l * 110, sc = 1.4 - l * 0.25;
    ctx.fillStyle = `rgba(148,164,186,${0.16 - l * 0.035})`;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 337 + t * sp * (1 + (i % 3) * 0.3)) % (W + 700)) - 350;
      ctx.beginPath(); ctx.ellipse(x, y + Math.sin(t * 0.7 + i) * 16, 300 * sc, 74 * sc, 0, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}
function windStreaks(ctx, t, a, dir = 1) {
  if (a <= 0.01) return;
  const rnd = mulberry32(Math.floor(t * 14));
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(180,196,220,0.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const y = rnd() * H, x = ((rnd() * W + t * dir * (500 + rnd() * 500)) % (W + 300)) - 150;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * (60 + rnd() * 120), y + (rnd() - 0.5) * 12); ctx.stroke();
  }
  ctx.restore();
}
const pose = (name, ov) => rig.poseAt([[0, name, ov]], 0);

const drawToolIcon = (ctx, kind, x, y, s) => drawTool(ctx, kind, { x, y }, {}, s, 0);

module.exports = {
  TAU, W, H, clamp, lerp, ramp, bump, mulberry32, PAL, rgbOf, mixC, mix, pose, drawToolIcon,
  txt, txtW, wrap, numReveal, panel, sourceCard, factChip, grain,
  rig, poseAt, drawStick, drawHead, dressed, drawPerson, IL,
  KEEPER_O, KATE_O, CHILD_O, faceOf,
  lensDrum, flame, beamCone, clockDial, fogBank, windStreaks,
};
