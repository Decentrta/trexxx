'use strict';
// ============================================================
// EPISODE 3 shared kit — palette, helpers, figures, props.
// Polar look: white ice, cold sea, ink lines, amber accent.
// CUR.dark: 0 = bright ice day (ink text), 1 = night/storm
// (cream text) — numReveal + captions adapt automatically.
// ============================================================
const TAU = Math.PI * 2;
const W = 1920, H = 1080;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const ramp = (t, a, b) => { const p = clamp((t - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const bump = (t, a, b, e = 0.06) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
const lin = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const PAL = {
  paper: '#e9eef2', ice: '#f6f9fb', iceD: '#cfdce4', iceDD: '#a9c0cd', iceDDD: '#7e99a9',
  sky: '#dfe7ec', skyD: '#b9c9d4', ink: '#101820', shadow: '#4a5a66', slate: '#6b7d89',
  sea: '#3f6c8c', seaD: '#2c4f68', seaN: '#16283a',
  night: '#141f2c', deep: '#0b131d', storm: '#3a4754',
  cream: '#f2efe6', creamD: '#8f8c80',
  amber: '#ffb347', amberD: '#a05f0e', rust: '#c1452f', rustD: '#8a2f1f',
  brass: '#a8863c', wood: '#7a5c3a', woodD: '#4a3826', hull: '#2a2620',
  fur: '#d8cfc2', steel: '#3d4956',
};
// global brightness flag for text layers (set by section fns / captions)
const CUR = { dark: 0 };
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
// big rust number reveal; text/stroke colours follow CUR.dark
function numReveal(ctx, big, small, x, y, size, a, tsec) {
  if (a <= 0.01) return;
  const pop = 1 + 0.18 * Math.exp(-tsec * 6) * Math.sin(tsec * 22);
  const d = CUR.dark;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.font = `bold ${size}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = mix('#f6f9fb', '#050a12', d);
  ctx.strokeText(big, 0, 0);
  ctx.fillStyle = d > 0.55 ? PAL.rust : PAL.rustD;
  ctx.fillText(big, 0, 0);
  if (small) txt(ctx, small, 0, size * 0.78, size * 0.34, mix('#101820', '#f2efe6', d));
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
// source card, bottom-left — dark panel works on any background
function sourceCard(ctx, s, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  const w = txtW(ctx, s, 30) + 76;
  panel(ctx, 54, H - 128, w, 74, 12, 'rgba(10,16,24,0.88)', 'rgba(214,210,196,0.35)', 2);
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(72, H - 106); ctx.lineTo(72, H - 76); ctx.stroke();
  txt(ctx, 'SOURCE', 92, H - 106, 17, PAL.amber, 'left');
  txt(ctx, s, 92, H - 80, 27, PAL.cream, 'left', 'bold');
  ctx.restore();
}
// amber "did you know" callout, top-left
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
  panel(ctx, 0, 0, w, h, 10, 'rgba(10,16,24,0.9)', 'rgba(255,179,71,0.5)', 2);
  ctx.strokeStyle = PAL.amber; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(18, 16); ctx.lineTo(18, h - 16); ctx.stroke();
  txt(ctx, label, 40, 26, size + 6, PAL.amber, 'left');
  bl.forEach((s, i) => txt(ctx, s, 40, 58 + i * 34, size, 'rgba(233,228,214,0.95)', 'left'));
  ctx.restore();
}
// static grain, 2.5%
let grainCv = null;
function grain(ctx) {
  if (!grainCv) grainCv = documentlessGrain();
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

// ── figures ─────────────────────────────────────────────────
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
    if (o.glow || F.glow) {
      tg.save(); tg.shadowColor = 'rgba(190,215,255,0.95)'; tg.shadowBlur = 14 * s; tg.fillStyle = '#e3eeff';
      tg.beginPath(); tg.ellipse(ex, ey, ew * 1.02, 6.6 * s, 0, 0, TAU); tg.fill(); tg.restore();
      continue;
    }
    tg.fillStyle = '#f7f3ea'; tg.beginPath(); tg.ellipse(ex, ey, ew, 7.4 * s * open * wide, 0, 0, TAU); tg.fill();
    const px = ex + (F.gx || 0) * 2.3 * s * dir * (vis > 0.9 ? 0.7 : 1), py = ey + (F.gy || 0) * 2.4 * s;
    const pr = 3.3 * s * ((F.fear || 0) > 0.8 ? 0.75 : 1);
    tg.fillStyle = '#15171d'; tg.beginPath(); tg.ellipse(px, py, pr, pr * 1.06 * open, 0, 0, TAU); tg.fill();
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    const by = -r * 0.29 - (F.fear || 0) * r * 0.06, k = off > 0 ? 1 : -1;
    tg.beginPath(); tg.moveTo(ex - ew * 1.1, by + (F.fear || 0) * r * 0.05 * k); tg.lineTo(ex + ew * 1.1, by - (F.fear || 0) * r * 0.1 * k * dir); tg.stroke();
  }
  if (sn > -0.35 && Math.abs(c) > 0.4) { // profile nose
    tg.fillStyle = o.skin; tg.beginPath();
    tg.moveTo(dir * r * 0.94, -r * 0.08); tg.lineTo(dir * r * 1.17, r * 0.16); tg.lineTo(dir * r * 0.95, r * 0.25);
    tg.closePath(); tg.fill();
    tg.strokeStyle = mix(o.skin, -0.34); tg.lineWidth = 1.6 * s; tg.lineJoin = 'round'; tg.stroke();
  } else if (sn > 0.2) { // frontal nose
    tg.strokeStyle = mix(o.skin, -0.3); tg.lineWidth = 2 * s; tg.lineCap = 'round';
    tg.beginPath(); tg.moveTo(c * r * 0.8, r * 0.02); tg.lineTo(c * r * 0.8 - 4 * s, r * 0.26); tg.lineTo(c * r * 0.8 + 3 * s, r * 0.27); tg.stroke();
  }
  if (sn > -0.2) {
    const xm = c * 0.7 * r, hl = r * (0.1 + 0.24 * Math.max(0, sn)), my = r * 0.5, sm = F.smile || 0;
    tg.strokeStyle = '#2a2420'; tg.lineWidth = 2.1 * s; tg.lineCap = 'round';
    if ((F.fear || 0) > 0.75) { tg.fillStyle = '#2a1519'; tg.beginPath(); tg.ellipse(xm, my + 2, 4.2 * s, 6 * s, 0, 0, TAU); tg.fill(); }
    else { tg.beginPath(); tg.moveTo(xm - hl, my - 0.06 * r * sm); tg.quadraticCurveTo(xm, my + r * (0.02 + 0.3 * sm), xm + hl, my - 0.06 * r * sm); tg.stroke(); }
  }
  tg.restore();
}
// rig stroke recolourer — torso 12s, legs 11.5s, arms 11s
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
const IL = { zl: 1, sx: x => x, sy: y => y };
// gait phase accumulator: rig.js freezes its stride unless st.gaitPh advances at
// the no-slip cadence, so derive that phase from (t, speed) per figure here —
// deterministic forward in time, reset on seeks so sweeps stay sane.
const _gaitAcc = new Map();
function gaitPhFor(P, st, t) {
  const spd = st.speed || 0;
  if (spd <= 8 || st.noStep) return P.gaitPh || 0;
  const L = (78 + 70) * ((st.h || 280) / 300);
  const swing = 23 + clamp((spd - 150) * 0.04, 0, 7);
  const cycRaw = (Math.PI * spd) / Math.max(1, 2 * L * Math.sin((swing * Math.PI) / 180));
  const cyc = cycRaw < 1.2 ? 1.2 : Math.min(cycRaw, 11);
  const key = (P.name || '') + '#' + (P.seed || 5);
  const rec = _gaitAcc.get(key);
  if (rec && t >= rec.t && t - rec.t <= 0.5) {
    rec.ph += cyc * (t - rec.t);
    rec.t = t;
    return rec.ph;
  }
  _gaitAcc.set(key, { t, ph: P.gaitPh || 0 });
  return P.gaitPh || 0;
}
// one figure; P = {x, y, h, pose, face, o, t, speed, vx, gaitPh, acc, coat, apron,
// skirt, bundle, cans, tool, alpha, seed, tremble, sweat, noStep}
// figure with optional lighthouse-style rim halo (dark scenes): the whole
// figure is painted once with a cool glow shadow behind every stroke, giving
// the 2.5D "lit from behind" silhouette read
function drawPerson(ctx, P) {
  if (!P.rim) return paintPerson(ctx, P);
  ctx.save();
  ctx.globalAlpha = (P.alpha == null ? 1 : P.alpha) * 0.9;
  ctx.shadowColor = 'rgba(185,212,250,0.9)'; ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 2;
  const dbg = paintPerson(ctx, P);
  ctx.restore();
  return dbg;
}
function paintPerson(ctx, P) {
  const hs = (P.h || 280) / 300;
  const o = P.o, pal = { line: o.skin, dark: o.skinD, face: '#1b1d23' };
  const st = { h: P.h || 280, speed: P.speed || 0, vx: P.vx || 0, gaitPh: P.gaitPh || 0, acc: P.acc || ['hair'], noStep: !!P.noStep, tremble: P.tremble || 0, sweat: P.sweat || 0, seed: P.seed || 5 };
  st.gaitPh = P.gaitPh != null ? P.gaitPh : gaitPhFor(P, st, P.t || 0);
  let dbg;
  ctx.save();
  ctx.globalAlpha = P.alpha == null ? 1 : P.alpha;
  ctx.translate(P.x, P.y); ctx.scale(hs, hs);
  if (P.shadow !== 0) {
    const sg = ctx.createRadialGradient(6 * hs, 2 * hs, 2, 6 * hs, 2 * hs, 42 * hs);
    sg.addColorStop(0, 'rgba(8,14,22,0.26)'); sg.addColorStop(1, 'rgba(8,14,22,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(6 * hs, 2 * hs, 42 * hs, 9 * hs, 0, 0, TAU); ctx.fill();
  }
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
  if (kind === 'adze') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-8 * s, -20 * s); ctx.lineTo(10 * s, 12 * s); ctx.stroke(); ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(8 * s, 10 * s); ctx.lineTo(22 * s, 18 * s); ctx.lineTo(18 * s, 26 * s); ctx.closePath(); ctx.fill(); }
  else if (kind === 'shovel') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-10 * s, -26 * s); ctx.lineTo(10 * s, 16 * s); ctx.stroke(); ctx.fillStyle = '#7d8797'; ctx.beginPath(); ctx.ellipse(14 * s, 22 * s, 9 * s, 7 * s, 0.5, 0, TAU); ctx.fill(); }
  else if (kind === 'bucket') { ctx.fillStyle = '#8b97a6'; ctx.beginPath(); ctx.moveTo(-9 * s, -4 * s); ctx.lineTo(9 * s, -4 * s); ctx.lineTo(6 * s, 14 * s); ctx.lineTo(-6 * s, 14 * s); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5c6673'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.arc(0, -6 * s, 9 * s, Math.PI, TAU); ctx.stroke(); }
  else if (kind === 'log') { ctx.fillStyle = '#c9c2ae'; ctx.fillRect(0, -10 * s, 24 * s, 30 * s); ctx.strokeStyle = '#6f695a'; ctx.lineWidth = 2 * s; ctx.strokeRect(0, -10 * s, 24 * s, 30 * s); ctx.beginPath(); ctx.moveTo(4 * s, -2 * s); ctx.lineTo(20 * s, -2 * s); ctx.moveTo(4 * s, 4 * s); ctx.lineTo(20 * s, 4 * s); ctx.moveTo(4 * s, 10 * s); ctx.lineTo(16 * s, 10 * s); ctx.stroke(); }
  else if (kind === 'sextant') { ctx.fillStyle = '#a8863c'; ctx.beginPath(); ctx.moveTo(-14 * s, 8 * s); ctx.lineTo(6 * s, -16 * s); ctx.lineTo(14 * s, 6 * s); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#6e5626'; ctx.lineWidth = 2.4 * s; ctx.stroke(); ctx.fillStyle = '#8fb0c9'; ctx.beginPath(); ctx.arc(-6 * s, -4 * s, 4.5 * s, 0, TAU); ctx.fill(); }
  else if (kind === 'lantern') { ctx.fillStyle = '#a8863c'; ctx.fillRect(-7 * s, -10 * s, 14 * s, 20 * s); ctx.strokeStyle = '#6e5626'; ctx.lineWidth = 2.4 * s; ctx.strokeRect(-7 * s, -10 * s, 14 * s, 20 * s); ctx.fillStyle = `rgba(255,220,150,${0.7 + 0.3 * Math.sin(t * 6)})`; ctx.beginPath(); ctx.arc(0, 0, 3.6 * s, 0, TAU); ctx.fill(); }
  else if (kind === 'broom') { ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 4.5 * s; ctx.beginPath(); ctx.moveTo(-6 * s, -20 * s); ctx.lineTo(6 * s, 12 * s); ctx.stroke(); ctx.strokeStyle = '#b09878'; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.moveTo(4 * s, 12 * s); ctx.lineTo(10 * s, 22 * s); ctx.stroke(); }
  else if (kind === 'cup') { ctx.fillStyle = '#d9d5cb'; ctx.fillRect(2 * s, 0, 10 * s, 12 * s); ctx.strokeStyle = '#9a927e'; ctx.lineWidth = 2 * s; ctx.strokeRect(2 * s, 0, 10 * s, 12 * s); const g = ctx.createLinearGradient(2 * s, -10 * s, 6 * s, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(220,220,220,0.5)'); ctx.fillStyle = g; ctx.fillRect(4 * s, -12 * s, 4 * s, 12 * s); }
  ctx.restore();
}
// wardrobe presets — 1914 polar expedition
const EXPLO_O = {
  skin: '#e8d4b4', skinD: '#bfa887', shirt: '#3b342c', shirtD: '#28221c',
  pants: '#4a4034', pantsD: '#332c24', hair: '#3a2c20', cap: '#c9bda8',
  shoe: '#2a2620', torsoW: 27, legW: 12, armW: 11, coat: true,
};
const EXPLO2_O = {
  skin: '#d9c2a2', skinD: '#b09878', shirt: '#4a4436', shirtD: '#332e24',
  pants: '#3b342c', pantsD: '#282219', hair: '#2a1c12', cap: '#b3a68e',
  shoe: '#2a2620', torsoW: 26, legW: 11.5, armW: 10.5, coat: true,
};
const CAPTAIN_O = {
  skin: '#eedcbb', skinD: '#c6b191', shirt: '#39445c', shirtD: '#28304a',
  pants: '#2e3947', pantsD: '#202a34', hair: '#4a4038', cap: '#232b3d',
  shoe: '#2a2620', torsoW: 26, legW: 11.5, armW: 10.5, coat: true,
};
const SAILOR3_O = {
  skin: '#e8d4b4', skinD: '#bfa887', shirt: '#5c5a50', shirtD: '#413f38',
  pants: '#4a4436', pantsD: '#332e24', hair: '#2a1c12', cap: '#6b6a5e',
  shoe: '#2a2620', torsoW: 25, legW: 11.5, armW: 10.5,
};
function faceOf(t, o = {}) {
  const bl = rig.kfValSmooth([[1.8, 0], [1.86, 1], [1.92, 0], [9.1, 0], [9.16, 1], [9.22, 0], [17.8, 0], [17.86, 1], [17.92, 0], [26.3, 0], [26.36, 1], [26.42, 0], [35, 0], [35.06, 1], [35.12, 0], [43.5, 0], [43.56, 1], [43.62, 0], [52, 0], [52.06, 1], [52.12, 0]], t % 60, 0);
  return Object.assign({ blink: bl, psi: 0.5, gx: 0, gy: 0, pitch: 0, fear: 0, smile: 0 }, o);
}

// ── polar props ─────────────────────────────────────────────
// ice-floe ground: white plain, pressure ridges, cracks; dark=0 day, 1 night
// night sky system (lighthouse-demo grade): twinkling stars, aurora australis
// ribbons in 'lighter' mode, pale moon with soft halo - fades in with darkness
function nightSky(ctx, t, d, hor) {
  if (d <= 0.45) return;
  const k = ramp(d, 0.45, 0.75);
  const rnd = mulberry32(777);
  for (let i = 0; i < 70; i++) {
    const sx = rnd() * W, sy = rnd() * Math.max(40, hor - 70), tw = 0.35 + 0.65 * Math.sin(t * (1.2 + rnd() * 2) + i * 1.7);
    ctx.fillStyle = `rgba(235,240,255,${(k * tw * 0.7).toFixed(3)})`;
    ctx.fillRect(sx, sy, 2.4, 2.4);
  }
  if (d > 0.62) {
    const a = ramp(d, 0.62, 0.8);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [yy, col, amp] of [[175, 'rgba(80,255,190,', 30], [248, 'rgba(120,220,255,', 38], [118, 'rgba(165,145,255,', 22]]) {
      const g = ctx.createLinearGradient(0, yy - amp - 40, 0, yy + 70);
      g.addColorStop(0, col + '0)'); g.addColorStop(0.5, col + (0.22 * a).toFixed(3) + ')'); g.addColorStop(1, col + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) ctx.lineTo(x, yy + Math.sin(x * 0.006 + t * 0.5 + yy) * amp + Math.sin(x * 0.0023 - t * 0.23) * 30);
      for (let x = W; x >= 0; x -= 24) ctx.lineTo(x, yy + 46 + Math.sin(x * 0.006 + t * 0.5 + yy + 0.7) * amp);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  if (d > 0.65) {
    const mx = W * 0.3, my = 118, a = ramp(d, 0.65, 0.85);
    ctx.save(); ctx.globalAlpha = a * 0.9;
    const mg = ctx.createRadialGradient(mx, my, 6, mx, my, 150);
    mg.addColorStop(0, 'rgba(226,234,244,0.5)'); mg.addColorStop(1, 'rgba(226,234,244,0)');
    ctx.fillStyle = mg; ctx.fillRect(mx - 150, my - 150, 300, 300);
    ctx.fillStyle = '#e6ecf4'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(186,196,210,0.55)';
    ctx.beginPath(); ctx.arc(mx - 8, my - 6, 7, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 9, my + 8, 5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 5, my - 12, 4, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
// dusk warm blend factor for sky gradients: peaks in mid-darkness
const duskK = d => clamp(1 - Math.abs(d - 0.42) / 0.24, 0, 1) * 0.55;

function floeGround(ctx, t, opts = {}) {
  const d = opts.dark || 0, hor = opts.hor == null ? 640 : opts.hor;
  const skyTop = opts.dawn ? '#8fa3b5' : mixC(PAL.sky, PAL.night, d * 0.92);
  const g = ctx.createLinearGradient(0, 0, 0, hor);
  g.addColorStop(0, skyTop); g.addColorStop(1, mixC(mixC(PAL.skyD, PAL.storm, d * 0.8), '#d98a54', duskK(d)));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor);
  nightSky(ctx, t, d, hor);
  const wantSun = opts.sun != null ? !!opts.sun : d < 0.55;
  if (d < 0.7 && wantSun) sunGlow(ctx, t, d, W * 0.76, 150 + Math.sin(t * 0.05) * 12);
  clouds(ctx, t, d);
  ctx.fillStyle = mixC(PAL.sea, PAL.seaN, d * 0.75); ctx.fillRect(0, hor - 26, W, 40);
  if (d < 0.7 && wantSun) {          // sun glitter shimmering on the water
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - d) * 0.55;
    for (let i = 0; i < 14; i++) {
      const gy2 = hor - 22 + i * 2.8, gw2 = 30 + i * 9 + Math.sin(t * 2.2 + i * 1.7) * 10;
      ctx.fillStyle = 'rgba(255,206,130,0.4)';
      ctx.fillRect(W * 0.76 - gw2 / 2 + Math.sin(t * 1.3 + i) * 6, gy2, gw2, 2.4);
    }
    ctx.restore();
  }
  ctx.fillStyle = mixC(PAL.ice, PAL.iceDD, d * 0.62); ctx.fillRect(0, hor + 8, W, H - hor);
  ctx.fillStyle = mixC('#ffffff', PAL.iceDD, d * 0.55);
  ctx.beginPath(); ctx.moveTo(0, hor + 8);
  for (let x = 0; x <= W; x += 90) ctx.lineTo(x, hor + 8 + Math.sin(x * 0.011) * 9 - 6);
  ctx.lineTo(W, hor + 26); ctx.lineTo(0, hor + 26); ctx.closePath(); ctx.fill();
  const rnd = mulberry32(opts.seed || 31);
  for (let i = 0; i < 9; i++) {
    const rx = rnd() * W, rw = 180 + rnd() * 420, rh = 14 + rnd() * 30;
    ctx.fillStyle = mixC(PAL.iceD, PAL.iceDD, d * 0.5);
    ctx.beginPath(); ctx.moveTo(rx - rw / 2, hor + 40 + rnd() * (H - hor - 120));
    ctx.quadraticCurveTo(rx, hor + 6 + rnd() * (H - hor - 160), rx + rw / 2, hor + 40 + rnd() * (H - hor - 120));
    ctx.lineTo(rx + rw / 2, H); ctx.lineTo(rx - rw / 2, H); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = `rgba(126,153,169,${0.5 - d * 0.25})`; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const cx0 = rnd() * W, cy0 = hor + 60 + rnd() * (H - hor - 100);
    ctx.beginPath(); ctx.moveTo(cx0, cy0);
    for (let k = 1; k <= 5; k++) ctx.lineTo(cx0 + k * 70 - 35, cy0 + (rnd() - 0.5) * 46);
    ctx.stroke();
  }
  for (const [bx, bw, bh] of [[190, 210, 90], [1760, 230, 110], [860, 140, 60]]) {
    ctx.fillStyle = mixC('#eef4f8', PAL.slate, 0.25 + d * 0.35);
    ctx.beginPath(); ctx.moveTo(bx - bw / 2, hor - 4); ctx.lineTo(bx - bw * 0.18, hor - bh); ctx.lineTo(bx + bw * 0.14, hor - bh * 0.66); ctx.lineTo(bx + bw / 2, hor - 4); ctx.closePath(); ctx.fill();
  }
}
// Endurance: three-masted barquentine with funnel; side view, waterline at y
function shipSide(ctx, x, y, L, t, opts = {}) {
  const d = opts.dark || 0, Hh = L * 0.13;
  ctx.save();
  const tilt = opts.tilt || 0;
  ctx.translate(x + L / 2, y); ctx.rotate(tilt); ctx.translate(-L / 2, 0);
  ctx.fillStyle = mixC(PAL.hull, PAL.night, d * 0.4);
  ctx.beginPath();
  ctx.moveTo(-L * 0.06, 0);
  ctx.quadraticCurveTo(L * 0.03, -Hh * 0.9, L * 0.14, -Hh);
  ctx.lineTo(L * 0.88, -Hh);
  ctx.quadraticCurveTo(L * 1.0, -Hh * 0.86, L * 1.06, -Hh * 0.2);
  ctx.lineTo(L * 1.03, 0);
  ctx.quadraticCurveTo(L * 0.5, Hh * 0.3, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(214,210,196,${0.5 - d * 0.2})`; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = mixC('#5c4a34', '#3a2f20', d); ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(L * 0.1, -Hh + 10); ctx.lineTo(L * 0.94, -Hh + 10); ctx.stroke();
  ctx.fillStyle = `rgba(255,220,150,${0.75 - d * 0.25})`;
  for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(L * (0.2 + k * 0.09), -Hh * 0.45, 5.4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = mixC('#8a7a5e', '#4a4030', d);
  ctx.fillRect(L * 0.62, -Hh - 34, L * 0.16, 34);
  ctx.fillRect(L * 0.24, -Hh - 22, L * 0.1, 22);
  ctx.fillStyle = '#3a352c'; ctx.fillRect(L * 0.44, -Hh - 62, L * 0.045, 62);
  const rnd = mulberry32(Math.floor(t * 3) + 7);
  ctx.fillStyle = `rgba(200,200,196,${0.3 - d * 0.12})`;
  for (let k = 0; k < 6; k++) {
    const sx2 = L * 0.46 + k * 26 + rnd() * 18, sy2 = -Hh - 66 - k * 26 - rnd() * 12;
    ctx.beginPath(); ctx.arc(sx2 + Math.sin(t + k) * 8, sy2, 14 + k * 7, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = mixC('#5c4a34', '#33291c', d); ctx.lineCap = 'round';
  for (const mx of [0.2, 0.52, 0.82]) {
    const mhh = Hh * (mx === 0.52 ? 4.6 : 3.9);
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(L * mx, -Hh + 6); ctx.lineTo(L * mx, -Hh - mhh); ctx.stroke();
    ctx.lineWidth = 5;
    for (const yf of [0.32, 0.56, 0.78]) {
      const yv = -Hh - mhh * yf, spr = L * 0.13 * (1.15 - yf * 0.5);
      ctx.beginPath(); ctx.moveTo(L * mx - spr, yv); ctx.lineTo(L * mx + spr, yv); ctx.stroke();
    }
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(L * mx, -Hh - mhh); ctx.lineTo(L * (mx - 0.09), -Hh + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L * mx, -Hh - mhh); ctx.lineTo(L * (mx + 0.09), -Hh + 6); ctx.stroke();
  }
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(L * 1.02, -Hh * 0.8); ctx.lineTo(L * 1.16, -Hh * 1.5); ctx.stroke();
  ctx.strokeStyle = `rgba(143,176,201,${0.4 - d * 0.2})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-L * 0.1, 4); ctx.lineTo(L * 1.1, 4); ctx.stroke();
  ctx.restore();
}
// sledge dog, side view, trot cycle; face dir=+1 right
function dogSide(ctx, x, y, s, t, opts = {}) {
  const dir = opts.dir || 1, run = opts.run == null ? 1 : opts.run;
  const ph = t * 9 * run;
  const c = mixC('#3f342a', PAL.night, (opts.dark || 0) * 0.7);
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, -34, 34, 15, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(36, -44, 12, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(44, -44); ctx.lineTo(58, -40); ctx.lineTo(44, -37); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(32, -53); ctx.lineTo(29, -63); ctx.lineTo(38, -55); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, -40); ctx.quadraticCurveTo(-48, -52 - Math.sin(ph) * 6, -52, -34 + Math.sin(ph * 1.3) * 8); ctx.lineWidth = 7; ctx.strokeStyle = c; ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [px, p2] of [[-20, 0], [22, Math.PI], [-24, Math.PI], [26, 0]]) {
    const sw = Math.sin(ph + p2) * 12 * run, lift = Math.max(0, Math.cos(ph + p2)) * 7 * run;
    ctx.beginPath(); ctx.moveTo(px, -26);
    ctx.lineTo(px + sw, -13 - lift); ctx.lineTo(px + sw * 1.4, -lift);
    ctx.stroke();
  }
  ctx.strokeStyle = mixC('#8a6b46', '#4a3826', (opts.dark || 0) * 0.5); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-6, -48); ctx.lineTo(-6, -20); ctx.stroke();
  ctx.restore();
}
// open boat (James Caird class), side view
function boatSide(ctx, x, y, L, t, opts = {}) {
  const d = opts.dark || 0, Hh = L * 0.24;
  ctx.save(); ctx.translate(x, y);
  const rock = opts.rock == null ? 0.05 : opts.rock;
  ctx.rotate(Math.sin(t * (opts.storm ? 2.4 : 1.1)) * rock + (opts.tilt || 0));
  ctx.fillStyle = mixC(PAL.wood, '#3a2f20', d * 0.5);
  ctx.beginPath();
  ctx.moveTo(-L / 2, -Hh * 0.4);
  ctx.quadraticCurveTo(-L / 2 - L * 0.04, -Hh * 0.9, -L / 2 + L * 0.08, -Hh);
  ctx.lineTo(L / 2 - L * 0.08, -Hh);
  ctx.quadraticCurveTo(L / 2 + L * 0.04, -Hh * 0.9, L / 2, -Hh * 0.4);
  ctx.quadraticCurveTo(L * 0.3, Hh * 0.34, 0, Hh * 0.3);
  ctx.quadraticCurveTo(-L * 0.3, Hh * 0.34, -L / 2, -Hh * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(214,210,196,${0.5 - d * 0.2})`; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.strokeStyle = mixC('#8a6b46', '#4a3826', d * 0.5); ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-L / 2 + L * 0.05, -Hh * 0.82); ctx.lineTo(L / 2 - L * 0.05, -Hh * 0.82); ctx.stroke();
  for (const thx of [-0.26, 0, 0.26]) { ctx.beginPath(); ctx.moveTo(L * thx, -Hh * 0.8); ctx.lineTo(L * thx, -Hh * 0.3); ctx.stroke(); }
  if (opts.sail) {
    ctx.strokeStyle = mixC('#5c4a34', '#33291c', d * 0.5); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -Hh); ctx.lineTo(0, -Hh * 4.1); ctx.stroke();
    ctx.fillStyle = mixC('#c9c2ae', PAL.slate, 0.3 + d * 0.35);
    const bill = Math.sin(t * 2.2) * L * 0.035;
    ctx.beginPath();
    ctx.moveTo(L * 0.01, -Hh * 3.9); ctx.lineTo(L * 0.3, -Hh * 2.2 + bill); ctx.lineTo(L * 0.02, -Hh * 1.6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(214,210,196,${0.4 - d * 0.2})`; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = mixC('#5c4a34', '#33291c', d * 0.5); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -Hh * 3.9); ctx.lineTo(L * 0.3, -Hh * 2.2 + bill); ctx.stroke();
  }
  ctx.restore();
}
// tent (polar canvas pyramid)
function tentShape(ctx, x, y, w, h, dark = 0) {
  ctx.fillStyle = mixC('#cfc8b4', PAL.slate, 0.2 + dark * 0.45);
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = mixC('#8a8474', PAL.storm, dark * 0.5); ctx.lineWidth = 3.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w * 0.06, y); ctx.stroke();
}
// falling snow (slow, sparse)
function snowFall(ctx, t, a, dir = 1) {
  if (a <= 0.01) return;
  const rnd = mulberry32(Math.floor(t * 12));
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 40; i++) {
    const sp = 40 + rnd() * 90;
    const x = ((rnd() * W + t * dir * sp) % (W + 80)) - 40;
    const y = ((rnd() * H + t * sp * 0.5) % (H + 60)) - 30;
    ctx.fillStyle = `rgba(240,246,250,${0.35 + rnd() * 0.4})`;
    ctx.beginPath(); ctx.arc(x, y + Math.sin(t + i) * 8, 2.2 + rnd() * 2.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// 24h clock dial
function clockDial(ctx, cx, cy, R, frac, arcs, opts = {}) {
  ctx.save();
  ctx.fillStyle = opts.face || 'rgba(16,24,32,0.92)';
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
// small flame (blubber stove, lamp)
function flame(ctx, x, y, s, t, lit = 1) {
  if (lit <= 0.02) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 5.3);
  const r1 = s * (2.6 + 0.5 * fl);
  const g = ctx.createRadialGradient(x, y, 2, x, y, r1);
  g.addColorStop(0, `rgba(255,150,60,${0.34 * lit * fl})`); g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r1, y - r1, 2 * r1, 2 * r1);
  ctx.restore();
  const rnd = mulberry32(Math.floor(t * 24));
  for (let i = 0; i < 4; i++) {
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
function windStreaks(ctx, t, a, dir = 1) {
  if (a <= 0.01) return;
  const rnd = mulberry32(Math.floor(t * 14));
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(220,232,240,0.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const y = rnd() * H, x = ((rnd() * W + t * dir * (500 + rnd() * 500)) % (W + 300)) - 150;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * (60 + rnd() * 120), y + (rnd() - 0.5) * 12); ctx.stroke();
  }
  ctx.restore();
}
const pose = (name, ov) => rig.poseAt([[0, name, ov]], 0);
const drawToolIcon = (ctx, kind, x, y, s) => drawTool(ctx, kind, { x, y }, {}, s, 0);
// lighthouse-style hero camera: slow push-in about a focal point. Call inside a
// beat's save() block, before the scene draws; k 0..1 drives the push.
function heroCam(ctx, k, zMax, fx, fy) {
  const z = 1 + (zMax - 1) * clamp(k, 0, 1);
  if (z > 1.001) { ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy); }
  return z;
}
// drifting cloud bands, tinted for daylight; shared by the polar skies
function clouds(ctx, t, d, alpha = 1) {
  const cl = alpha * (1 - d) * 0.55;
  if (cl <= 0.03) return;
  for (let i = 0; i < 6; i++) {
    const cx2 = ((i * 340 + t * (8 + i * 3)) % (W + 500)) - 250;
    const cy2 = 90 + (i % 3) * 90 + Math.sin(i * 2.2) * 20, sz = 130 + (i % 3) * 60;
    ctx.fillStyle = `rgba(148,166,186,${(cl * 0.5).toFixed(3)})`;
    for (const [dx, dy, rx, ry] of [[0, 9, sz, sz * 0.22], [-sz * 0.55, 16, sz * 0.6, sz * 0.16], [sz * 0.55, 17, sz * 0.5, sz * 0.15]]) {
      ctx.beginPath(); ctx.ellipse(cx2 + dx, cy2 + dy, rx, ry, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = `rgba(252,253,255,${(cl * (0.95 + 0.2 * (i % 2))).toFixed(3)})`;
    for (const [dx, dy, rx, ry] of [[0, 0, sz, sz * 0.22], [-sz * 0.55, 6, sz * 0.6, sz * 0.16], [sz * 0.55, 7, sz * 0.5, sz * 0.15]]) {
      ctx.beginPath(); ctx.ellipse(cx2 + dx, cy2 + dy, rx, ry, 0, 0, TAU); ctx.fill();
    }
  }
}
// low polar sun with a big soft glow (lighthouse demo look)
function sunGlow(ctx, t, d, x, y) {
  ctx.save(); ctx.globalAlpha = (1 - d) * 0.9;
  const rg = ctx.createRadialGradient(x, y, 10, x, y, 300);
  rg.addColorStop(0, 'rgba(255,238,190,0.75)'); rg.addColorStop(0.35, 'rgba(255,214,150,0.28)'); rg.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = rg; ctx.fillRect(x - 300, y - 300, 600, 600);
  ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(x, y, 40, 0, TAU); ctx.fill();
  ctx.restore();
}

module.exports = {
  nightSky, duskK,
  TAU, W, H, clamp, lerp, ramp, bump, lin, mulberry32, PAL, CUR, rgbOf, mixC, mix, pose, drawToolIcon, heroCam, clouds, sunGlow,
  txt, txtW, wrap, numReveal, panel, sourceCard, factChip, grain,
  rig, poseAt, drawStick, drawHead, dressed, drawPerson, IL, faceOf,
  floeGround, shipSide, dogSide, boatSide, tentShape, snowFall, clockDial, flame, windStreaks,
  EXPLO_O, EXPLO2_O, CAPTAIN_O, SAILOR3_O,
};
