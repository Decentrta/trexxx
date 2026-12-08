'use strict';
// EPISODE 1 — "What did a lighthouse keeper actually do all day?" (Point Reyes, c. 1888) — 16:9, ~10-12 min.
// One-file fog_2_5d architecture: engine cut from fog.js (kit), story layer rebuilt. rig.js NEVER edited.
//   node keeper.js still deep|flat 12,130,300      node keeper.js video deep|flat      node keeper.js check | audio | assets
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let canvasLib; try { canvasLib = require('@napi-rs/canvas'); } catch (e) { canvasLib = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }
const { createCanvas, GlobalFonts } = canvasLib;
const rig = require('./rig.js');
const { clamp, mulberry32, kfVal, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt } = rig;
for (const fp of [path.join(__dirname, '../../../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']) { try { if (fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CapFont'); break; } } catch (e) {} }
const W = 1920, H = 1080, FPS = 30, SR = 44100;
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const MODE = process.argv[3] === 'flat' ? 'flat' : 'deep', DEEP = MODE === 'deep';
const sm = x => x * x * (3 - 2 * x), ramp = (t, a, b) => sm(clamp((t - a) / (b - a), 0, 1));
const lerp = (a, b, k) => a + (b - a) * k, bump = (t, a, b, e = 0.3) => ramp(t, a, a + e) * (1 - ramp(t, b - e, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// ── people (verbatim engine block from fog.js) ──
function mix(col, amt) {
  const m = /^#?([0-9a-f]{6})$/i.exec(col); if (!m) return col;
  const n = parseInt(m[1], 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, a = Math.abs(amt);
  return `rgb(${Math.round(r + (t - r) * a)},${Math.round(g + (t - g) * a)},${Math.round(b + (t - b) * a)})`;
}
const BLINKS = []; { let i = 0; for (let t = 1.2; t < 900; t += 1.6 + 2.6 * hash(i++)) BLINKS.push(t); }
const blinkAmt = t => BLINKS.reduce((m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.085), 0);
function drawHead(tg, x, y, r, s, F, o) {
  const th = F.psi * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), dir = c >= 0 ? 1 : -1;
  tg.save(); tg.translate(x, y); tg.rotate(-(F.pitch || 0) * dir);
  if (o.hood !== 0) { tg.fillStyle = o.shirtD; tg.beginPath(); tg.ellipse(-0.18 * r * c, r * 0.98, r * 0.82, r * 0.34, 0, 0, 6.283); tg.fill(); }
  if (DEEP) { const g = tg.createRadialGradient(-r * 0.38 * dir, -r * 0.42, r * 0.05, 0, 0, r * 1.12); g.addColorStop(0, mix(o.skin, 0.3)); g.addColorStop(0.55, o.skin); g.addColorStop(1, mix(o.skin, -0.38)); tg.fillStyle = g; } else tg.fillStyle = o.skin;
  tg.beginPath(); tg.arc(0, 0, r, 0, 6.283); tg.fill();
  tg.fillStyle = o.hair; tg.beginPath(); tg.ellipse(-c * r * 0.5, -r * 0.06, r * (0.34 + 0.2 * Math.abs(c)), r * 0.66, 0, 0, 6.283); tg.fill();
  if (o.bun) { tg.fillStyle = o.hair; tg.beginPath(); tg.arc(-c * r * 0.85, -r * 0.25, r * 0.42, 0, 6.283); tg.fill(); }
  if (o.cap) { tg.fillStyle = o.cap; tg.beginPath(); tg.arc(0, -r * 0.12, r * 1.07, Math.PI * 1.1, Math.PI * 1.9); tg.closePath(); tg.fill();
    tg.beginPath(); tg.ellipse(c * 0.6 * r, -r * 0.43, r * (0.85 - 0.42 * Math.abs(c)), r * 0.09, 0, 0, 6.283); tg.fillStyle = mix(o.cap, -0.3); tg.fill(); }
  else { tg.fillStyle = o.hair; tg.beginPath(); tg.arc(0, -r * 0.2, r * 1.06, Math.PI * 1.05, Math.PI * 1.95); tg.closePath(); tg.fill(); tg.beginPath(); tg.ellipse(c * 0.3 * r, -r * 0.4, r * 0.6, r * 0.13, 0, 0, 6.283); tg.fill(); }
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
  if (sn > -0.35 && Math.abs(c) > 0.4) {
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
  if (o.apron) { tg.fillStyle = o.apron; tg.beginPath(); tg.moveTo(x - 11 * s, y - 8 * s); tg.lineTo(x + 11 * s, y - 8 * s); tg.lineTo(x + 15 * s + (o.windSh || 0) * 0.5 * s, y + 40 * s); tg.quadraticCurveTo(x, y + 46 * s, x - 15 * s, y + 40 * s); tg.closePath(); tg.fill(); }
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
  if (o.rim) {
    const c2 = off.getContext('2d'); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, W, H);
    paint(c2, 1);
    ctx.save(); ctx.globalAlpha = P.alpha == null ? 1 : P.alpha; ctx.shadowColor = 'rgba(150,185,255,0.9)';
    if (DEEP) { ctx.shadowBlur = 16; ctx.drawImage(off, 0, 0); ctx.shadowBlur = 4; ctx.drawImage(off, 0, 0); }
    else { ctx.shadowColor = 'rgba(8,12,22,0.6)'; ctx.shadowBlur = 8; ctx.drawImage(off, 0, 0); }
    ctx.restore();
  } else paint(ctx, P.alpha == null ? 1 : P.alpha);
  const w = p => [P.x + p[0], P.y + p[1]];
  return { head: w(dbg.head), hip: w(dbg.hip), neck: w(dbg.neck), handL: w(dbg.handL), handR: w(dbg.handR) };
}
// smaller/larger person at the same baseline (children): rescale the layer around (x, y)
function scaleL(L, x, y, f) { return { zl: L.zl * f, sx: wx => L.sx(x + (wx - x) * f), sy: wy => L.sy(y + (wy - y) * f) }; }

// ── timing: sections from measured Kokoro voice durations (narration-first) ──
const LEAD = 1, GAP = 1.1, OUTRO = 8;
const TAILS = [6, 6, 8, 8, 9, 8, 12, 8, 8, 8];                                         // visual beats after each voice segment
const CDUR = [
  [2.17,4.13,1.88,3.63,4.18,1.04,1.25,2.14,6.03,4.49],
  [5.46,1.49,5.64,2.98,5.02,2.46,2.64,4.28,1.15,3.79,5.09,1.46],
  [3.81,5.28,2.01,5.98,3.55,0.89,1.07,1.23,1.54,1.28,3.40,5.36,2.77,1.49,3.87,1.62,4.39,1.52,1.62,2.22,3.76,2.56],
  [2.87,5.28,3.68,12.77,1.93,3.40,3.89,3.60,1.04,3.97,4.60,3.13,4.62,3.00,4.75,2.25,4.60],
  [2.38,4.15,3.45,4.94,1.83,4.75,3.34,1.04,5.07,3.06,2.85,6.22,1.59,3.68,1.83,6.06,2.93,3.29,1.75],
  [3.50,5.12,6.09,1.54,5.49,1.78,3.84,4.52,6.97,2.19,4.62,5.75,4.70,3.94,1.91],
  [3.55,3.92,3.58,5.98,2.32,2.66,5.20,3.68,4.70,2.19,1.83,4.34,4.94,5.22,4.86,5.09,5.38,2.69,3.06,1.15,1.12,4.31,2.87,3.84,3.97,1.57],
  [2.74,1.33,6.40,2.48,5.72,2.19,2.61,4.34,3.32,4.39,4.62,2.25,4.57,5.15,2.25],
  [4.13,4.88,4.81,3.24,2.38,7.84,4.81,4.10,4.83,4.39,4.49,5.30,2.59,2.46],
  [4.10,6.90,6.48,1.96,3.84,4.70,4.47,4.83,2.90,5.85,2.74]
];
const ICGAP = 0.12;                                                                    // gap between caption-cue clips
const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * ICGAP);   // measured per-cue (Kokoro bm_george @ 0.8, vcp/vc_*.mp3)
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + GAP; } }
const DUR = SEC[SEC.length - 1].t1 + OUTRO;
const AS = i => (i === 0 ? 0 : SEC[i].t0 - GAP / 2), AE = i => (i === SEC.length - 1 ? DUR : SEC[i].t1 + GAP / 2);
function sceneAt(t) { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return SEC.length - 1; }
// ── captions built from the narration (word-proportional cue timing, ≤12 words per cue) ──
const NARR = require('./narration.json');
function splitCues(text, maxW = 11) {
  const sentences = text.match(/[^.!?\u2014]+[.!?\u2014]+["')\]]*\s*|\S+$/g) || [text];
  const cues = [];
  for (let s of sentences) {
    s = s.trim(); if (!s) continue;
    const ws = s.split(/\s+/);
    if (ws.length <= maxW) { cues.push(s); continue; }
    let cur = [];
    for (const w of ws) { cur.push(w); if (cur.length >= maxW - 1 && /\u2014|,|;|:$/.test(w)) { cues.push(cur.join(' ')); cur = []; } }
    while (cur.length > maxW) { cues.push(cur.slice(0, maxW).join(' ')); cur = cur.slice(maxW); }
    if (cur.length) { if (cur.length <= 2 && cues.length) cues[cues.length - 1] += ' ' + cur.join(' '); else cues.push(cur.join(' ')); }
  }
  return cues;
}
function makeLines(i) {
  const cues = splitCues(NARR[i]);
  const durs = CDUR[i];
  if (cues.length !== durs.length) throw new Error(`cue count mismatch sec ${i}: ${cues.length} text vs ${durs.length} measured`);
  const t0 = SEC[i].t0; let cum = 0; const out = [];
  for (let k = 0; k < cues.length; k++) {
    const st = t0 + cum;
    cum += durs[k] + (k + 1 < cues.length ? ICGAP : 0);
    const en = k + 1 < cues.length ? t0 + cum - ICGAP + 0.24 : t0 + cum + 0.4;
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], hot: /follow for more|forgotten jobs/i.test(cues[k]) ? 1 : 0 });
  }
  return out;
}
const LINES = [];
for (let i = 0; i < NARR.length; i++) LINES.push(...makeLines(i));
const ttlCue = LINES.find(l => /I'll show you/i.test(l.txt)) || LINES[Math.min(8, LINES.length - 1)];
const TT0 = ttlCue.t - 0.3, TT1 = TT0 + 1.6;

// ── shots (fractions of each section window) ──
const SHOTF = [[0, .13, .27, .42, .58, .78, 1], [0, .55, 1], [0, .14, .27, .40, .52, .64, .78, 1], [0, .17, .33, .49, .65, .82, 1],
  [0, .2, .4, .6, .8, 1], [0, .16, .33, .5, .66, .84, 1], null, [0, .2, .4, .6, .8, 1], [0, .2, .4, .6, .8, 1], [0, .4, .7, .88, 1]];
const S6_BOUNDS = [0, 9, 16.5, 29, 36, 47, 56];                          // fog port lives in fog-time ft 0..56 (section 6)
const K6 = () => (AE(6) - AS(6)) / 56;
const f6 = t => (t - AS(6)) / K6();
function shotAt(t) {
  const sec = sceneAt(t);
  if (sec === 6) { const ft = f6(t); let sh = 0; for (let i = 1; i < S6_BOUNDS.length; i++) if (ft >= S6_BOUNDS[i]) sh = i; return { sec, shot: sh, ft, f: ft / 56 }; }
  const f = clamp((t - AS(sec)) / (AE(sec) - AS(sec)), 0, 1);
  const fb = SHOTF[sec]; let shot = 0; while (shot + 1 < fb.length - 1 && f >= fb[shot + 1]) shot++;
  const f0 = fb[shot], f1 = fb[shot + 1];
  return { sec, shot, f, ft: (f - f0) / (f1 - f0) };
}
// ── camera ──
const cy0 = z => -320 / z;                                               // floor line lands at screen y≈860
function camAt(t) {
  const { sec, shot, f, ft } = shotAt(t);
  const C = (z, x, y) => ({ z, x, y });
  if (sec === 0) {                                                        // S1 clockwork room (hook)
    if (shot === 0) return C(1.0, 760, -430);
    if (shot === 1) { const u = ramp(f, 0.15, 0.26); return C(lerp(1.02, 1.22, u), lerp(740, 880, u), lerp(-420, -500, u)); }
    if (shot === 2) { const u = ramp(f, 0.30, 0.42); return C(lerp(1.5, 1.62, u), -660, lerp(-300, -350, u)); }
    if (shot === 3) { const u = ramp(f, 0.45, 0.58); return C(lerp(0.82, 0.74, u), lerp(340, 430, u), lerp(-450, -480, u)); }
    if (shot === 4) { const u = ramp(f, 0.60, 0.78); return C(lerp(1.12, 1.2, u), lerp(820, 880, u), -310); }
    { const u = ramp(f, 0.82, 0.98); return C(lerp(0.9, 0.58, u), lerp(600, 280, u), lerp(-340, -420, u)); }
  }
  if (sec === 1) {                                                        // S2 dawn exterior
    if (shot === 0) { const u = ramp(t, AS(1), AS(1) + 20); return C(0.48, lerp(-320, -60, u), cy0(0.48) - 160); }
    { const u = ramp(t, AS(1) + 34, AS(1) + 48); return C(lerp(0.6, 0.92, u), lerp(SX - 460, SX - 300, u), lerp(cy0(0.6) - 120, cy0(0.92), u)); }
  }
  if (sec === 2) {                                                        // S3 lantern room
    const z = [0.8, 1.5, 1.8, 1.6, 0.95, 1.35, 1.3][shot], x = [300, 240, 480, 430, 380, 560, 480][shot], y = [-380, -300, -430, -400, -400, -430, -450][shot];
    if (shot === 6) return C(lerp(1.25, 1.5, ft), x, y);
    if (shot === 1) { const u = ramp(ft, 0.2, 0.9); return C(lerp(1.45, 1.55, u), x, y); }
    return C(z, x, y);
  }
  if (sec === 3) {                                                        // S4 Cape Lookout
    if (shot === 0) return C(0.45, -260, -1050);
    if (shot === 1) { const k = k4(t); return C(0.62, k.x + 150, k.y - 260); }
    if (shot === 2) { const k = k4(t); return C(1.5, k.x + 120, k.y - 170); }
    if (shot === 3) { const k = k4(t); return C(1.32, k.x + 130, k.y - 190); }
    if (shot === 4) return C(0.6, -260, -1120);
    return C(1.3, 430, -320);
  }
  if (sec === 4) {                                                        // S5 workshop day
    if (shot === 0) return C(1.0, SX - 10, cy0(1.0));
    if (shot === 1) return C(0.62, SX - 40, -680);
    if (shot === 2) { const u = ramp(ft, 0.3, 1); return C(lerp(1.22, 1.02, u), lerp(SX + 150, SX + 60, u), lerp(-500, -400, u)); }
    if (shot === 3) return C(0.85, 0, -430);
    return C(1.0, SX + 490, cy0(1.0));
  }
  if (sec === 5) {                                                        // S6 sunset / night
    if (shot === 0) return C(0.5, -80, -830);
    if (shot === 1) return C(1.3, TWX + 150, -1390);
    if (shot === 2) { const u = ramp(ft, 0.15, 0.9); return C(lerp(1.6, 1.75, u), TWX, -1420); }
    if (shot === 3) { const u = ramp(ft, 0, 0.8); return C(lerp(1.15, 0.5, u), lerp(TWX + 220, 0, u), lerp(-1050, -760, u)); }
    if (shot === 4) return C(0.55, TWX + 260, -560);
    return C(1.8, TWX + 30, -1420);
  }
  if (sec === 7) {                                                        // S8 earthquake (lantern room)
    const z = [1.2, 1.2, 1.1, 1.05, 0.75][shot], x = [470, 470, 480, 380, 320][shot], y = [-430, -430, -420, -400, -430][shot];
    if (shot === 4) { const u = ramp(ft, 0.1, 0.9); return C(lerp(0.8, 0.6, u), lerp(320, 280, u), lerp(-440, -420, u)); }
    if (shot === 0) { const u = ramp(ft, 0, 1); return C(lerp(1.15, 1.24, u), x, y); }
    return C(z, x, y);
  }
  if (sec === 8) {                                                        // S9 Robbins Reef
    if (shot === 0) return C(0.6, 480, -560);
    if (shot === 1) return C(1.2, 520, -330);
    if (shot === 2) return C(1.6, 430, -390);
    if (shot === 3) return C(1.35, 470, -440);
    return C(0.85, 820, -390);
  }
  if (sec === 9) {                                                        // S10 conclusion
    if (shot === 0) return C(0.9, 480, -430);
    if (shot === 1) { const u = ramp(ft, 0, 1); return C(lerp(0.55, 0.46, u), lerp(-60, -120, u), lerp(-880, -930, u)); }
    return C(1.05, 480, -430);
  }
  return C(1, 0, cy0(1));
}
// ── sky / sea / ground / fog (kit recipes, parameterised by section colour script) ──
function lerpHex(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#0a1124', '#17233d', '#0a1124', '#17233d'],
  ['#2c3f77', '#f2a878', '#5f8fd2', '#f8d9a4'],
  ['#5f8fd2', '#f8d9a4', '#3c84d8', '#cfe7f8'],
  ['#3c84d8', '#cfe7f8', '#3c84d8', '#cfe7f8'],
  ['#4a80c0', '#cfe4f6', '#6f9ccf', '#d8e9f8'],
  null,
  ['#2f3c78', '#f28b4c', '#0b1130', '#3d2c5c'],
  ['#0b1130', '#3d2c5c', '#0b1130', '#3d2c5c'],
  ['#141c33', '#42506b', '#141c33', '#42506b'],
  ['#2c3f77', '#f2a878', '#5f8fd2', '#f8d9a4']];
function skyAt(t) {
  const sec = sceneAt(t), s = SKY_SEC[sec]; if (!s) return { top: '#0a1124', bot: '#17233d' };
  const u = clamp((t - AS(sec)) / (AE(sec) - AS(sec)), 0, 1);
  return { top: lerpHex(s[0], s[2], u), bot: lerpHex(s[1], s[3], u) };
}
const nightAmt = t => { const sec = sceneAt(t); if (sec === 0) return 1; if (sec === 1) return 1 - ramp(t, AS(1) + (AE(1) - AS(1)) * 0.2, AS(1) + (AE(1) - AS(1)) * 0.6); if (sec === 5) return ramp(t, SEC[5].t0 + SEC[5].dur * 0.45, SEC[5].t1); if (sec === 7 || sec === 8) return 1; if (sec === 9) return 1 - ramp(t, SEC[9].t0 + (AE(9) - AS(9)) * 0.42, SEC[9].t0 + (AE(9) - AS(9)) * 0.62); return 0; };
function stars(ctx, t, hy, amt) { if (amt < 0.02) return; for (let i = 0; i < 90; i++) { const a = amt * (0.3 + 0.7 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); if (a < 0.02) continue; ctx.fillStyle = `rgba(235,240,255,${a})`; ctx.fillRect(hash(i) * W, hash(i + 50) * Math.max(0, hy - 40), 2.4, 2.4); } }
function drawSun(ctx, t, hy, u, sinking) {                                             // u 0..1 across the sky run
  if (u <= 0.003 || u >= 0.997 || hy <= 0) return;
  const sx = W * (0.14 + 0.72 * u), sy = hy - 1000 * Math.sin(Math.PI * u) - 6;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hy); ctx.clip();
  const low = 1 - Math.sin(Math.PI * u), col = [255, lerp(244, 150, low) | 0, lerp(210, 70, low) | 0];
  if (DEEP) { const gl = ctx.createRadialGradient(sx, sy, 6, sx, sy, 460); gl.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.65)`); gl.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gl; ctx.fillRect(sx - 470, sy - 470, 940, 940); }
  ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; ctx.beginPath(); ctx.arc(sx, sy, 58, 0, 6.283); ctx.fill(); ctx.restore();
}
function drawMoon(ctx, t, hy, u) {
  const mx = W * (0.12 + 0.7 * u), my = clamp(hy - 720, 80, 600);
  if (DEEP) { const gl = ctx.createRadialGradient(mx, my, 6, mx, my, 340); gl.addColorStop(0, 'rgba(210,225,255,0.5)'); gl.addColorStop(1, 'rgba(210,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(mx - 350, my - 350, 700, 700); }
  ctx.fillStyle = 'rgba(232,238,252,0.95)'; ctx.beginPath(); ctx.arc(mx, my, 50, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(150,165,195,0.35)'; for (const [dx, dy, r] of [[-13, -9, 11], [16, 11, 8], [5, -22, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.283); ctx.fill(); }
}
function drawClouds(ctx, t, hy, night) {
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 290 + t * (5 + i)) % (W + 700)) - 350, cyy = Math.max(120, Math.min(hy, 1100)) * (0.2 + 0.09 * (i % 4)) + (i % 3) * 30, sz = 150 + 60 * (i % 3);
    const al = 0.42 * (1 - night * 0.85);
    const sk = skyAt(t);
    ctx.fillStyle = DEEP ? `rgba(${lerp(255, 205, 0.3) | 0},${lerp(255, 205, 0.3) | 0},${lerp(255, 215, 0.3) | 0},${al})` : `rgba(255,255,255,${al * 0.8})`;
    for (const [dx, dy, rx, ry] of [[0, 0, sz, sz * 0.2], [-sz * 0.5, 8, sz * 0.6, sz * 0.15], [sz * 0.55, 10, sz * 0.5, sz * 0.14]]) { ctx.beginPath(); ctx.ellipse(cx + dx, cyy + dy, rx, ry, 0, 0, 6.283); ctx.fill(); }
  }
}
function drawSea(ctx, t, hy, night, glitX) {
  if (hy >= H) return;
  const sk = skyAt(t);
  if (DEEP) { const g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, '#26405e'); g.addColorStop(1, '#09111f'); ctx.fillStyle = g; } else ctx.fillStyle = '#16283f';
  ctx.fillRect(0, hy, W, Math.max(0, H - hy));
  ctx.lineWidth = 2; ctx.strokeStyle = `rgba(190,210,240,${0.10 * (1 - night * 0.8)})`;
  for (let r = 0; r < 14; r++) { const y = hy + 8 + r * r * 3.4 + r * 7; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.03 + t * 1.0 + r * 2.1) * (1.2 + r * 0.3); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
  if (DEEP && glitX != null) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const k = i / 22, y = hy + 6 + k * k * 300, w = 8 + k * 110 * hash(i + Math.floor(t * 3)); if (y > H) break; ctx.fillStyle = `rgba(255,220,160,${0.16 * (1 - k) * (1 - night)})`; ctx.fillRect(glitX - w / 2 + (hash(i * 3 + Math.floor(t * 2)) - 0.5) * 50 * k, y, w, 3); } ctx.restore(); }
}
function drawShip(ctx, x, y, s, t, lit) {
  const bob = Math.sin(t * 1.3 + x) * 2 * s;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = '#3b2a22'; ctx.beginPath(); ctx.moveTo(-46 * s, -10 * s); ctx.quadraticCurveTo(0, 14 * s, 50 * s, -14 * s); ctx.lineTo(44 * s, -4 * s); ctx.quadraticCurveTo(0, 18 * s, -42 * s, 2 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b1e18'; ctx.fillRect(-2 * s, -62 * s, 3.5 * s, 54 * s);
  ctx.fillStyle = lit ? '#f1e4bd' : '#d9ccaa'; ctx.beginPath(); ctx.moveTo(-26 * s, -58 * s); ctx.quadraticCurveTo(0, -48 * s, 28 * s, -58 * s); ctx.lineTo(24 * s, -16 * s); ctx.quadraticCurveTo(0, -8 * s, -22 * s, -16 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9a3b2c'; ctx.fillRect(-23 * s, -40 * s, 48 * s, 4 * s);
  ctx.restore();
}
function drawGround(ctx, cam, t) {
  const L = layer(cam, 1), y = L.sy(0); if (y >= H) return;
  let g; if (DEEP) { g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#46553d'); g.addColorStop(0.14, '#2c3a2c'); g.addColorStop(1, '#0e130f'); ctx.fillStyle = g; } else ctx.fillStyle = '#2d3a2d';
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = '#5c6f4a'; ctx.fillRect(0, y - 6 * L.zl, W, 12 * L.zl);
  ctx.fillStyle = 'rgba(150,135,100,0.28)'; ctx.fillRect(0, y + 14 * L.zl, W, 20 * L.zl);
  const w = wind(t);
  ctx.strokeStyle = '#6f8458'; ctx.lineWidth = Math.max(1.5, 2.5 * L.zl); ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const wx = (i * 137.3 % 4400) - 2200 + Math.floor(cam.x / 4400) * 4400, sx = L.sx(wx); if (sx < -20 || sx > W + 20) continue; ctx.beginPath(); for (const o of [-6, 0, 6]) { ctx.moveTo(sx + o * L.zl, y - 5 * L.zl); ctx.quadraticCurveTo(sx + o * L.zl + 3 * w * L.zl, y - 18 * L.zl, sx + o * L.zl + (8 + 16 * w + 4 * Math.sin(t * 5 + i)) * L.zl, y - (22 + 8 * hash(i)) * L.zl); } ctx.stroke(); }
  if (DEEP && L.zl > 0.7) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 24; i++) { const wx = (i * 211.7 % 4400) - 2200 + Math.floor(cam.x / 4400) * 4400, rx = L.sx(wx), ry = y + 50 * L.zl + hash(i + 7) * (H - y - 60), rr = (10 + hash(i + 3) * 28) * L.zl; ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.5, rr * 0.5, 0, 0, 6.283); ctx.fill(); } }
}
// global wind / fog amount, dispatched by section (S6 has its own ft-domain versions)
const wind = t => { const sec = sceneAt(t); if (sec === 6) return wind6(f6(t)); if (sec === 0) return 0.1; if (sec === 5) return 0.25; if (sec === 8) return 0.3; return 0.22 + 0.1 * Math.sin(t * 0.1); };
const fogD = t => { const sec = sceneAt(t); if (sec === 6) return fogD6(f6(t)); return sec === 8 ? 0.08 : 0.03; };
function fogLayer(ctx, cam, t, o) {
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
// ── generic helpers (kit) ──
function glow(ctx, x, y, r, rgb, a) { if (!DEEP) { ctx.fillStyle = `rgba(${rgb},${a * 0.35})`; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.283); ctx.fill(); return; } ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); }
function Lline(ctx, L, x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w * L.zl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L.sx(x0), L.sy(y0)); ctx.lineTo(L.sx(x1), L.sy(y1)); ctx.stroke(); }
function hgrad(ctx, x0, x1, stops, flat) { if (!DEEP) return flat; const g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function vgrad(ctx, y0, y1, stops, flat) { if (!DEEP) return flat; const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function drawFire(ctx, L, x, y, I, t, sc) {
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
function drawSmoke(ctx, L, t, x, y, k) {
  const wv = wind(t);
  for (let i = 0; i < 14; i++) { const age = ((t / 3.4 + i / 14) % 1), px = L.sx(x + age * (90 + 520 * wv) + 14 * Math.sin(age * 9 + i)), py = L.sy(y - age * 330), r = (16 + 80 * age) * L.zl; if (DEEP) { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(185,195,212,${0.4 * k * (1 - age)})`); g.addColorStop(1, 'rgba(185,195,212,0)'); ctx.fillStyle = g; ctx.fillRect(px - r, py - r, 2 * r, 2 * r); } else { ctx.fillStyle = `rgba(190,200,215,${0.3 * k * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r * 0.7, 0, 6.283); ctx.fill(); } }
}
// ── camera layer (kit) ──
function layer(cam, p) { const pe = DEEP ? p : 1, cx = cam.x * pe, zl = cam.z; return { zl, sx: wx => (wx - cx) * zl + W / 2, sy: wy => (wy - cam.y) * zl + H / 2 }; }

// ── lighthouse tower + beam (kit copy: fog.js) ──
const SX = 520, TWX = -430, TWH = 1250, LANT = { x: TWX, y: -TWH - 110 };
const beamAng = t => t * 1.15;
function drawTower(ctx, cam, t) {
  const L = layer(cam, 1), z = L.zl, S = L.sx, Y = L.sy, bw = 150, tw = 105, yb = 0, yt = -TWH;
  if (S(TWX + 260) < 0 || S(TWX - 260) > W) return;
  ctx.save(); ctx.globalAlpha = clamp(1 - 0.78 * fogD(t), 0.18, 1);
  let f = '#9c98a0'; if (DEEP) { const g = ctx.createLinearGradient(S(TWX - bw), 0, S(TWX + bw), 0); g.addColorStop(0, '#d9d6d8'); g.addColorStop(0.55, '#a9a6ae'); g.addColorStop(1, '#595b6a'); f = g; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(S(TWX - bw), Y(yb)); ctx.lineTo(S(TWX + bw), Y(yb)); ctx.lineTo(S(TWX + tw), Y(yt)); ctx.lineTo(S(TWX - tw), Y(yt)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,60,0.25)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let k = 1; k < 25; k++) { const wy = -k * 50, hw = lerp(bw, tw, k * 50 / TWH); ctx.moveTo(S(TWX - hw), Y(wy)); ctx.lineTo(S(TWX + hw), Y(wy)); } ctx.stroke();
  ctx.fillStyle = '#2a2d3b'; ctx.fillRect(S(TWX - bw - 10), Y(-60), (2 * bw + 20) * z, 60 * z);
  for (const [wy, ww] of [[-300, 38], [-640, 32], [-980, 28]]) { ctx.fillStyle = '#10131f'; ctx.fillRect(S(TWX - ww / 2), Y(wy - 80), ww * z, 80 * z); ctx.fillStyle = `rgba(255,200,110,${0.35 * LIT(t)})`; ctx.fillRect(S(TWX - ww / 2 + 5), Y(wy - 72), (ww - 10) * z, 64 * z); }
  ctx.fillStyle = '#7b2f2f'; for (const wy of [-420, -840]) { const hw = lerp(bw, tw, -wy / TWH); ctx.beginPath(); ctx.moveTo(S(TWX - hw), Y(wy)); ctx.lineTo(S(TWX + hw), Y(wy)); ctx.lineTo(S(TWX + hw - 4), Y(wy - 90)); ctx.lineTo(S(TWX - hw + 4), Y(wy - 90)); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#2b2e3d'; ctx.fillRect(S(TWX - 150), Y(yt - 12), 300 * z, 20 * z);
  ctx.strokeStyle = '#2b2e3d'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.moveTo(S(TWX - 150), Y(yt - 50)); ctx.lineTo(S(TWX + 150), Y(yt - 50)); for (let x = -150; x <= 150; x += 30) { ctx.moveTo(S(TWX + x), Y(yt - 12)); ctx.lineTo(S(TWX + x), Y(yt - 50)); } ctx.stroke();
  const lx0 = TWX - 85, lx1 = TWX + 85, ly0 = yt - 50, ly1 = yt - 190; const pulse = 0.5 + 0.5 * Math.cos(beamAng(t));
  ctx.fillStyle = `rgb(${200 + 55 * pulse | 0},${160 + 60 * pulse | 0},${80 + 40 * pulse | 0})`; ctx.fillRect(S(lx0), Y(ly1), (lx1 - lx0) * z, (ly0 - ly1) * z);
  ctx.strokeStyle = '#20222f'; ctx.lineWidth = Math.max(2, 5 * z); ctx.strokeRect(S(lx0), Y(ly1), (lx1 - lx0) * z, (ly0 - ly1) * z); ctx.beginPath(); for (const x of [-42, 0, 42]) { ctx.moveTo(S(TWX + x), Y(ly1)); ctx.lineTo(S(TWX + x), Y(ly0)); } ctx.stroke();
  ctx.fillStyle = '#5b2530'; ctx.beginPath(); ctx.moveTo(S(lx0 - 14), Y(ly1)); ctx.lineTo(S(lx1 + 14), Y(ly1)); ctx.quadraticCurveTo(S(TWX), Y(ly1 - 120), S(TWX), Y(ly1 - 105)); ctx.quadraticCurveTo(S(TWX), Y(ly1 - 120), S(lx0 - 14), Y(ly1)); ctx.fill();
  ctx.fillStyle = '#2b2e3d'; ctx.beginPath(); ctx.arc(S(TWX), Y(ly1 - 112), 9 * z, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawBeam(ctx, cam, t, vis) {
  const L = layer(cam, 1), x = L.sx(LANT.x), y = L.sy(-TWH - 120), c = Math.cos(beamAng(t)), vv = vis == null ? 1 - fogD(t) * 0.88 : vis; if (x < -2500 || x > W + 2500) return;
  const len = 2200 * L.zl * Math.abs(c), wd = (60 + 140 * (1 - Math.abs(c))) * L.zl;
  ctx.save(); if (DEEP) ctx.globalCompositeOperation = 'lighter';
  for (const dir of [1, -1]) {
    const ex = x + dir * len * Math.sign(c || 1); let g; if (DEEP) { g = ctx.createLinearGradient(x, y, ex, y); g.addColorStop(0, `rgba(255,236,170,${0.55 * vv})`); g.addColorStop(1, 'rgba(255,236,170,0)'); } else g = `rgba(255,236,170,${0.25 * vv})`;
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 10 * L.zl); ctx.lineTo(ex, y - wd * 1.6); ctx.lineTo(ex, y + wd * 1.6); ctx.lineTo(x, y + 10 * L.zl); ctx.closePath(); ctx.fill();
  }
  if (DEEP) { const r = (240 + 160 * (1 - Math.abs(c))) * L.zl, g = ctx.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, `rgba(255,230,160,${(0.35 + 0.4 * (1 - Math.abs(c))) * (0.4 + 0.6 * vv)})`); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.restore();
}
const LIT = t => { const sec = sceneAt(t); return [1, 0.3, 0.25, 0.25, 0.25, 0, 1, 1, 0.4, 1][sec]; };
// ── fog-signal horns (kit copy, parameterised) ──
const HORN = { S: -130, N: 110 };
function hornAmp6(id, tc) { let a = 0; for (const [b0, b1] of BL6[id]) a = Math.max(a, ramp(tc, b0, b0 + 0.12) * (1 - ramp(tc, b1 - 0.1, b1 + 0.1))); return a; }
function hornGeom(hx, hy) { const dir = -0.42, T0 = [hx + 30, hy - 36], M = [T0[0] + Math.cos(dir) * 165, T0[1] + Math.sin(dir) * 165]; return { dir, T0, M }; }
function drawHornG(ctx, L, id, t, roofY, amp, dead, sputter, wv) {
  const S = L.sx, Y = L.sy, z = L.zl, hx = SX + HORN[id];
  const jx = sputter ? Math.sin(t * 80) * 3 : 0, jy = sputter ? Math.cos(t * 67) * 2 : 0, g = hornGeom(hx + jx, roofY + jy);
  const nx = -Math.sin(g.dir), ny = Math.cos(g.dir);
  const brass = dead ? ['#4c4a47', '#7b7770', '#33322f'] : ['#8a6422', '#e8c466', '#5a3f14'];
  ctx.fillStyle = vgrad(ctx, Y(roofY - 56), Y(roofY), ['#7d8798', '#4b5463', '#2f3643'], '#4b5463'); ctx.fillRect(S(hx + jx - 40), Y(roofY + jy - 56), 80 * z, 56 * z);
  ctx.fillStyle = '#2a303b'; ctx.fillRect(S(hx + jx - 48), Y(roofY + jy - 8), 96 * z, 12 * z);
  ctx.fillStyle = '#9aa5b6'; for (const dx of [-30, 0, 30]) { ctx.beginPath(); ctx.arc(S(hx + jx + dx), Y(roofY + jy - 28), 3.2 * z, 0, 6.283); ctx.fill(); }
  const P = (c, off, w) => [S(c[0] + nx * w * off), Y(c[1] + ny * w * off)];
  const a0 = P(g.T0, -1, 11), a1 = P(g.T0, 1, 11), b0 = P(g.M, 1, 40), b1 = P(g.M, -1, 40);
  let f = brass[1]; if (DEEP) { const gr = ctx.createLinearGradient(S(g.T0[0] - nx * 40), Y(g.T0[1] - ny * 40), S(g.T0[0] + nx * 40), Y(g.T0[1] + ny * 40)); gr.addColorStop(0, brass[0]); gr.addColorStop(0.35, brass[1]); gr.addColorStop(1, brass[2]); f = gr; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b1[0], b1[1]); ctx.lineTo(b0[0], b0[1]); ctx.lineTo(a1[0], a1[1]); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,8,0.5)'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,190,0.35)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); const h0 = P(g.T0, -0.5, 11), h1 = P(g.M, -0.5, 40); ctx.moveTo(h0[0], h0[1]); ctx.lineTo(h1[0], h1[1]); ctx.stroke();
  ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.ellipse(S(g.M[0]), Y(g.M[1]), 10 * z, 40 * z, g.dir, 0, 6.283); ctx.fill();
  ctx.strokeStyle = brass[1]; ctx.lineWidth = Math.max(2, 5 * z); ctx.stroke();
  if (amp > 0.02 && DEEP) glow(ctx, S(g.M[0]), Y(g.M[1]), 150 * z, '255,230,170', 0.2 * amp);
  const src = id === 'S' ? BL6.S : BL6.N;
  for (const [b0t, b1t] of src) for (let k = 0; b0t + k * 0.3 < b1t; k++) {
    const age = t - (b0t + k * 0.3); if (age < 0 || age > 1.9 || (dead && b0t > JAM6)) continue; const u = age / 1.9, r = (40 + age * 520) * z;
    ctx.strokeStyle = `rgba(235,244,255,${0.5 * Math.pow(1 - u, 1.3)})`; ctx.lineWidth = Math.max(1.5, (7 - 5 * u) * z); ctx.beginPath(); ctx.arc(S(g.M[0]), Y(g.M[1]), r, g.dir - 0.75, g.dir + 0.75); ctx.stroke();
  }
  const steam = sputter ? 1 : dead ? 0.7 * (1 - ramp(t, JAM6 + 1.5, JAM6 + 6)) + 0.12 : 0;
  if (steam > 0.02) for (let i = 0; i < 10; i++) { const age = ((t * 0.9 + hash(i * 3.7)) % 1), px = S(hx + jx + 20) + (age * (90 + 260 * wv) + (hash(i) - 0.5) * 20) * z, py = Y(roofY - 56) - age * 170 * z, r = (10 + 46 * age) * z; ctx.fillStyle = `rgba(235,240,248,${0.4 * steam * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.283); ctx.fill(); }
}
// ── the station (kit copy, lit + wind parameterised) ──
function drawStationG(ctx, cam, t, wv, lit) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, X = SX; if (S(X + 760) < 0 || S(X - 760) > W) return;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(S(x), Y(y), w * z, h * z); };
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(S(X), Y(6), 360 * z, 22 * z, 0, 0, 6.283); ctx.fill();
  R(X - 300, -34, 600, 34, '#59606b'); ctx.strokeStyle = 'rgba(15,20,30,0.45)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let x = -300; x < 300; x += 62) { ctx.moveTo(S(X + x), Y(-34)); ctx.lineTo(S(X + x), Y(0)); } ctx.moveTo(S(X - 300), Y(-17)); ctx.lineTo(S(X + 300), Y(-17)); ctx.stroke();
  ctx.fillStyle = hgrad(ctx, S(X - 290), S(X + 290), ['#6b5a46', '#86705a', '#6b5a46'], '#7a6650'); ctx.fillRect(S(X - 290), Y(-240), 580 * z, 206 * z);
  ctx.strokeStyle = 'rgba(25,18,10,0.38)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -240; y < -34; y += 26) { ctx.moveTo(S(X - 290), Y(y)); ctx.lineTo(S(X + 290), Y(y)); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,0.07)'; ctx.beginPath(); for (let y = -238; y < -34; y += 26) { ctx.moveTo(S(X - 290), Y(y + 3)); ctx.lineTo(S(X + 290), Y(y + 3)); } ctx.stroke();
  R(X - 300, -244, 14, 212, '#3b3128'); R(X + 286, -244, 14, 212, '#3b3128');
  R(X - 252, -214, 124, 214, '#120e0b'); if (DEEP) { const g = ctx.createLinearGradient(0, Y(-214), 0, Y(0)); g.addColorStop(0, `rgba(255,140,60,0)`); g.addColorStop(1, `rgba(255,150,70,${0.55 * lit})`); ctx.fillStyle = g; ctx.fillRect(S(X - 252), Y(-214), 124 * z, 214 * z); } else R(X - 252, -90, 124, 90, `rgba(255,140,60,${0.4 * lit})`);
  ctx.fillStyle = '#4a3a2c'; ctx.beginPath(); ctx.moveTo(S(X - 252), Y(-214)); ctx.lineTo(S(X - 300), Y(-205)); ctx.lineTo(S(X - 300), Y(-4)); ctx.lineTo(S(X - 252), Y(0)); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(S(X - 128), Y(-214)); ctx.lineTo(S(X - 90), Y(-205)); ctx.lineTo(S(X - 90), Y(-4)); ctx.lineTo(S(X - 128), Y(0)); ctx.closePath(); ctx.fill();
  R(X - 262, -224, 144, 12, '#2c231b'); R(X - 262, -224, 144, 3, 'rgba(255,230,190,0.18)');
  R(X - 262, -14, 144, 14, '#6b7380'); R(X - 238, -28, 96, 14, '#7c8492');
  glow(ctx, S(X - 190), Y(-70), 330 * z, '255,150,70', (0.30 + 0.06 * Math.sin(t * 9)) * lit);
  for (const wx of [-40, 100]) { R(X + wx - 6, -204, 92, 118, '#2a2218'); R(X + wx, -198, 80, 106, lit > 0.6 ? '#ffd88a' : '#bcd0e0'); if (DEEP) { const g = ctx.createLinearGradient(0, Y(-198), 0, Y(-92)); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(1, `rgba(255,120,40,${0.25 * lit})`); ctx.fillStyle = g; ctx.fillRect(S(X + wx), Y(-198), 80 * z, 106 * z); } R(X + wx + 38, -198, 5, 106, '#2a2218'); R(X + wx, -148, 80, 5, '#2a2218'); R(X + wx - 10, -88, 100, 9, '#46382a'); glow(ctx, S(X + wx + 40), Y(-145), 230 * z, '255,200,110', 0.34 * lit); }
  ctx.fillStyle = vgrad(ctx, Y(-240), Y(-200), ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)'], 'rgba(0,0,0,0.25)'); ctx.fillRect(S(X - 290), Y(-240), 580 * z, 40 * z);
  ctx.fillStyle = vgrad(ctx, Y(-306), Y(-240), ['#566176', '#3a4457', '#2a3242'], '#3a4457'); ctx.beginPath(); ctx.moveTo(S(X - 330), Y(-236)); ctx.lineTo(S(X - 262), Y(-306)); ctx.lineTo(S(X + 262), Y(-306)); ctx.lineTo(S(X + 330), Y(-236)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,14,24,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -290; y < -240; y += 16) { const k = (y + 306) / 66, x0 = lerp(-262, -330, k), x1 = lerp(262, 330, k); ctx.moveTo(S(X + x0), Y(y)); ctx.lineTo(S(X + x1), Y(y)); } ctx.stroke();
  R(X - 334, -240, 668, 8, '#20262f'); R(X - 262, -310, 524, 5, 'rgba(190,205,230,0.35)');
  R(X + 190, -520, 76, 214, hgrad(ctx, S(X + 190), S(X + 266), ['#9c5a46', '#7d4636', '#5a3226'], '#7d4636')); ctx.fillStyle = hgrad(ctx, S(X + 190), S(X + 266), ['#9c5a46', '#7d4636', '#5a3226'], '#7d4636'); ctx.fillRect(S(X + 190), Y(-520), 76 * z, 214 * z);
  ctx.strokeStyle = 'rgba(30,14,10,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -520; y < -306; y += 22) { ctx.moveTo(S(X + 190), Y(y)); ctx.lineTo(S(X + 266), Y(y)); } ctx.stroke(); R(X + 180, -536, 96, 18, '#3a2a24'); R(X + 180, -536, 96, 4, 'rgba(255,220,200,0.2)');
  drawSmoke(ctx, L, t, X + 228, -540, 0.95 * (0.4 + 0.6 * lit));
  drawHornG(ctx, L, 'S', t, -306, 0, false, false, wv); drawHornG(ctx, L, 'N', t, -306, 0, false, false, wv);
  Lline(ctx, L, X - 300, -300, X - 300, -470, 5, '#2a2f3a'); ctx.fillStyle = '#c63b32'; ctx.beginPath(); const fx = S(X - 297), fy = Y(-468), fl = (60 + 80 * wv) * z; ctx.moveTo(fx, fy); for (let i = 0; i <= 8; i++) ctx.lineTo(fx + fl * i / 8, fy + Math.sin(t * 8 - i * 0.9) * 7 * z * wv + 2 * i * z); for (let i = 8; i >= 0; i--) ctx.lineTo(fx + fl * i / 8, fy + 34 * z + Math.sin(t * 8 - i * 0.9) * 7 * z * wv + 2 * i * z); ctx.closePath(); ctx.fill();
  const bx = X + 360; ctx.fillStyle = '#5d4630'; ctx.beginPath(); ctx.moveTo(S(bx - 60), Y(-90)); ctx.lineTo(S(bx + 60), Y(-90)); ctx.lineTo(S(bx + 42), Y(-40)); ctx.lineTo(S(bx - 40), Y(-40)); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#15171c'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(S(bx - 48 + i * 12), Y(-92 - 8 * hash(i + 4)), (11 + 5 * hash(i)) * z, 0, 6.283); ctx.fill(); } ctx.fillStyle = '#2a2018'; ctx.beginPath(); ctx.arc(S(bx - 10), Y(-24), 22 * z, 0, 6.283); ctx.fill(); ctx.fillStyle = '#6f7480'; ctx.beginPath(); ctx.arc(S(bx - 10), Y(-24), 7 * z, 0, 6.283); ctx.fill(); Lline(ctx, L, bx + 40, -76, bx + 130, -110, 7, '#4a3a28');
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(S(bx), Y(2), 70 * z, 8 * z, 0, 0, 6.283); ctx.fill();
}
// ── S6 fog sequence: fog.js story layer copied into fog-time domain (tc 0..56) ──
const T6 = { s2: 7, s3: 15, s3b: 20.4, s4: 29, s5: 43, s6: 48.6 };
const JAM6 = 46.5;
const BL6 = { S: [[11.0, 12.9], [17.6, 19.5], [24.2, 26.1], [30.0, 31.9], [35.9, 37.8], [41.5, 43.2], [43.6, 45.2], [45.55, 45.95], [46.1, 46.4]], N: [[49.8, 51.7], [53.9, 55.8]] };
const wind6 = tc => tc < T6.s2 ? 0.25 : tc < T6.s3 ? 0.3 : tc < T6.s4 ? 0.2 : tc < T6.s5 ? lerp(0.35, 1.0, ramp(tc, 29, 38.5)) : tc < T6.s6 ? 0.6 : 0.5;
const fogD6 = tc => 0.12 + 0.8 * ramp(tc, 0.5, 6.8);
const CP6 = 3.4;
const tau6 = tc => tc < T6.s3b ? tc - T6.s3 : (T6.s3b - T6.s3) + (tc - T6.s3b) * 2.2;
const THROW_PH6 = 1.75;
const THROWS6 = []; for (let k = 0; k < 12; k++) { const ta = THROW_PH6 + k * CP6; const tt = ta < (T6.s3b - T6.s3) ? T6.s3 + ta : T6.s3b + (ta - (T6.s3b - T6.s3)) / 2.2; if (tt < T6.s4) THROWS6.push(tt); }
const PICKS6 = []; for (let k = 0; k < 12; k++) { const ta = 0.3 + k * CP6; const tt = ta < (T6.s3b - T6.s3) ? T6.s3 + ta : T6.s3b + (ta - (T6.s3b - T6.s3)) / 2.2; if (tt < T6.s4) PICKS6.push(tt); }
const S4X06 = SX - 1380;
function x46(tc) { const a = Math.min(tc, 34.5) - 29, b = clamp(tc - 34.5, 0, 4.1), c = Math.max(0, tc - 38.6); return S4X06 + 100 * Math.max(0, a) + 60 * b + 40 * Math.min(c, 4.4); }
function shotAt6(tc) { return tc < T6.s2 ? 1 : tc < T6.s3 ? 2 : tc < T6.s4 ? 3 : tc < T6.s5 ? 4 : tc < T6.s6 ? 5 : 6; }
function kpos6(tc) {
  const s = shotAt6(tc);
  if (s === 2) return { x: tc < 9.7 ? SX - 790 + (tc - 7) * (420 / 2.7) : SX - 370, y: 0, vis: 1, shot: 2 };
  if (s === 3) return { x: kfValSmooth(XK36, tau6(tc) % CP6, -210), y: 0, vis: 1, shot: 3 };
  if (s === 4) return { x: x46(tc), y: 0, vis: 1, shot: 4 };
  if (s === 6) return { x: SX - 372, y: 0, vis: 1, shot: 6 };
  return { x: 0, y: 0, vis: 0, shot: s };
}
const XK36 = [[0, -210], [0.5, -210], [1.4, 150], [1.95, 170], [2.0, 170], [2.9, -210], [3.4, -210]];
function kspeed6(tc) { const a = kpos6(tc - 0.03), b = kpos6(tc + 0.03); if (a.shot !== b.shot) { const c = kpos6(tc), d = a.shot === c.shot ? a : b; return (c.x - d.x) / (a.shot === c.shot ? 0.03 : -0.03); } return (b.x - a.x) / 0.06; }
const GP6 = (() => { const dt = 1 / FPS, n = Math.ceil(58 / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed6(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
const CARRY6 = { Ls: 40, Le: 48, Rs: 42, Re: 48 };
const KF36 = [[0, 'pick', {}], [0.5, 'pick', {}], [0.72, 'walk', { ...CARRY6, lean: 0.05 }], [1.3, 'walk', { ...CARRY6, lean: 0.05 }], [1.56, 'strike', {}], [2.0, 'strike', {}], [2.22, 'walkL', {}], [2.85, 'walkL', {}], [3.15, 'pick', {}], [3.4, 'pick', {}]];
function keeperPose6(tc) {
  const s = shotAt6(tc);
  if (s === 2) { if (tc < 9.7) return poseAt([[0, 'walk', { lean: 0.1 }]], 0); const a = ramp(tc, 9.8, 10.4), b = ramp(tc, 10.9, 11.5); return poseAt([[0, 'stand', {}], [1, 'lever', {}]], a * (1 - b)); }
  if (s === 3) return poseAt(KF36, tau6(tc) % CP6);
  if (s === 4) { const g = ramp(tc, 31, 34.5); return poseAt([[0, 'walk', { lean: 0.2 + 0.2 * g, Ls: -22, Le: 34, Rs: 24, Re: 38 }]], 0); }
  if (s === 6) { const a = ramp(tc, 49.0, 49.6), b = ramp(tc, 50.2, 50.9); return poseAt([[0, 'stand', {}], [1, 'lever', {}]], a * (1 - b)); }
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace6(tc) {
  const s = shotAt6(tc), ph = tau6(tc) % CP6;
  let psi = 0, pitch = 0, gx = 0.9, gy = 0, fear = 0;
  if (s === 3) psi = 2 * (ramp(ph, 2.0, 2.25) - ramp(ph, 2.9, 3.15));
  if (s === 2 && tc > 11.6) { pitch = 0.25; gy = -0.4; }
  if (s === 4) { fear = 0.25 * ramp(tc, 34, 38); pitch = -0.1 * ramp(tc, 34.5, 38.6); }
  if (s === 6) { pitch = 0.18; gy = -0.4; }
  return { psi, pitch, gx, gy, blink: blinkAmt(tc), fear, smile: 0 };
}
function camAt6(tc) {
  const s = shotAt6(tc);
  if (s === 1) { const u = ramp(tc, 0, 7); return { z: lerp(0.62, 0.8, u), x: lerp(-520, -330, u), y: -(860 - 540) / lerp(0.62, 0.8, u) }; }
  if (s === 2) { const z = lerp(1.05, 1.3, ramp(tc, T6.s2, T6.s3)); return { z, x: SX - 330, y: -(860 - 540) / z }; }
  if (s === 3) return { z: 1.3, x: 80, y: -(860 - 540) / 1.3 };
  if (s === 4) { const k = kpos6(tc); return { z: 1.3, x: k.x + 300, y: -(860 - 540) / 1.3 }; }
  if (s === 5) { const z = lerp(1.2, 1.32, ramp(tc, T6.s5, T6.s6)); return { z, x: SX - 10, y: -(860 - 540) / z }; }
  const u = ramp(tc, T6.s6, 56), z = lerp(1.32, 1.0, u); return { z, x: lerp(SX - 90, SX - 140, u), y: -(860 - 540) / z };
}
function fireI6(tc) { let I = 0.5 + 0.06 * Math.sin(tc * 9); for (const tt of THROWS6) if (tc >= tt && tc < tt + 0.9) I += 0.55 * Math.pow(1 - (tc - tt) / 0.9, 1.6); return I; }
function drawInterior6(ctx, cam, tc) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(S(x), Y(y), w * z, h * z); };
  ctx.fillStyle = vgrad(ctx, 0, H, ['#1d1914', '#2e251c', '#1a1510'], '#2a2118'); ctx.fillRect(0, 0, W, H);
  for (let x = -1400; x < 1600; x += 64) R(x, -900, 4, 900, 'rgba(0,0,0,0.35)');
  for (let x = -1400; x < 1600; x += 64) R(x + 4, -900, 2, 900, 'rgba(255,220,170,0.04)');
  R(-1400, -700, 3000, 56, '#16110c'); R(-1400, -648, 3000, 5, 'rgba(255,220,170,0.12)');
  R(-470, -520, 170, 220, '#0f0d0a'); ctx.fillStyle = vgrad(ctx, Y(-510), Y(-310), ['#34455f', '#7c8aa2'], '#5d6d86'); ctx.fillRect(S(-460), Y(-510), 150 * z, 200 * z);
  ctx.save(); ctx.beginPath(); ctx.rect(S(-460), Y(-510), 150 * z, 200 * z); ctx.clip(); for (let i = 0; i < 5; i++) { const fx = S(-460 + ((hash(i) * 300 + tc * 40) % 300) - 80), fy = Y(-480 + 70 * i), r = 90 * z; if (DEEP) { const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r); g.addColorStop(0, 'rgba(210,222,240,0.5)'); g.addColorStop(1, 'rgba(210,222,240,0)'); ctx.fillStyle = g; ctx.fillRect(fx - r, fy - r, 2 * r, 2 * r); } else { ctx.fillStyle = 'rgba(210,222,240,0.3)'; ctx.beginPath(); ctx.ellipse(fx, fy, r * 0.8, r * 0.3, 0, 0, 6.283); ctx.fill(); } } ctx.restore();
  R(-464, -412, 158, 6, '#0f0d0a'); R(-392, -516, 6, 212, '#0f0d0a');
  Lline(ctx, L, -40, -700, -40, -600, 3, '#0d0b09'); R(-62, -600, 44, 56, '#2a2118'); R(-54, -594, 28, 44, '#ffd88a'); glow(ctx, S(-40), Y(-570), 520 * z, '255,190,100', 0.28);
  R(-200, -150, 280, 150, '#4b3826'); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (const y of [-100, -50]) { ctx.moveTo(S(-200), Y(y)); ctx.lineTo(S(80), Y(y)); } ctx.stroke(); R(-206, -156, 292, 10, '#6b5238');
  ctx.fillStyle = '#17181d'; ctx.beginPath(); ctx.moveTo(S(-190), Y(-150)); ctx.quadraticCurveTo(S(-100), Y(-300), S(-20), Y(-270)); ctx.quadraticCurveTo(S(40), Y(-240), S(70), Y(-150)); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) { const k = hash(i + 1), x = -180 + 250 * k, top = -150 - 120 * Math.sin(Math.PI * clamp((x + 190) / 270, 0, 1)) * (0.6 + 0.4 * hash(i + 9)), y = lerp(-150, top, hash(i + 4)), r = (8 + 9 * hash(i + 6)) * z; ctx.fillStyle = hash(i + 11) > 0.8 ? '#4a4d58' : '#101217'; ctx.beginPath(); ctx.moveTo(S(x) - r, Y(y)); ctx.lineTo(S(x) - r * 0.3, Y(y) - r * 0.9); ctx.lineTo(S(x) + r * 0.8, Y(y) - r * 0.4); ctx.lineTo(S(x) + r * 0.5, Y(y) + r * 0.6); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#14161b'; ctx.beginPath(); ctx.moveTo(S(-250), Y(0)); ctx.quadraticCurveTo(S(-180), Y(-70), S(-120), Y(-78)); ctx.quadraticCurveTo(S(-60), Y(-60), S(-10), Y(0)); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) { const x = -235 + 215 * hash(i + 31), top = -78 * Math.sin(Math.PI * clamp((x + 250) / 240, 0, 1)), y = -hash(i + 41) * Math.max(8, -top), r = (7 + 7 * hash(i + 51)) * z; ctx.fillStyle = hash(i + 61) > 0.75 ? '#4a4d58' : '#0c0d11'; ctx.beginPath(); ctx.moveTo(S(x) - r, Y(y)); ctx.lineTo(S(x) - r * 0.3, Y(y) - r * 0.9); ctx.lineTo(S(x) + r * 0.8, Y(y) - r * 0.4); ctx.lineTo(S(x) + r * 0.5, Y(y) + r * 0.6); ctx.closePath(); ctx.fill(); }
  R(300, -260, 270, 260, hgrad(ctx, S(300), S(570), ['#6b3e32', '#8a5040', '#4c2a22'], '#7a4638')); ctx.fillStyle = hgrad(ctx, S(300), S(570), ['#6b3e32', '#8a5040', '#4c2a22'], '#7a4638'); ctx.fillRect(S(300), Y(-260), 270 * z, 260 * z);
  ctx.strokeStyle = 'rgba(20,8,6,0.45)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -260; y < 0; y += 26) { ctx.moveTo(S(300), Y(y)); ctx.lineTo(S(570), Y(y)); const off2 = (y / 26 % 2) ? 34 : 0; for (let x = 300 + off2; x < 570; x += 68) { ctx.moveTo(S(x), Y(y)); ctx.lineTo(S(x), Y(y + 26)); } } ctx.stroke();
  const dr = Y(-545), dh = 285 * z; ctx.fillStyle = vgrad(ctx, Y(-545), Y(-255), ['#a9b4c4', '#6d7a8d', '#2c333e'], '#5f6b7c'); ctx.fillRect(S(330), dr, 800 * z, dh);
  ctx.beginPath(); ctx.ellipse(S(330), dr + dh / 2, 38 * z, dh / 2, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(10,14,20,0.5)'; ctx.lineWidth = Math.max(2, 4 * z); ctx.stroke();
  ctx.fillStyle = 'rgba(10,14,20,0.55)'; for (const x of [480, 640, 800, 960]) { ctx.fillRect(S(x), dr, 14 * z, dh); ctx.fillStyle = '#b8c3d3'; for (let r = 0; r < 7; r++) { ctx.beginPath(); ctx.arc(S(x + 7), dr + (r + 0.5) * dh / 7, 2.8 * z, 0, 6.283); ctx.fill(); } ctx.fillStyle = 'rgba(10,14,20,0.55)'; }
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(S(330), dr + dh * 0.12, 800 * z, 10 * z);
  R(700, -740, 70, 200, '#3a4250'); R(690, -748, 90, 14, '#252b36');
  const gx = S(410), gy = Y(-400); ctx.fillStyle = '#e9e6dc'; ctx.beginPath(); ctx.arc(gx, gy, 40 * z, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#2a2f3a'; ctx.lineWidth = Math.max(2, 6 * z); ctx.stroke(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = Math.max(2, 5 * z); ctx.beginPath(); ctx.arc(gx, gy, 31 * z, -0.5, 0.8); ctx.stroke();
  const na = -2.2 + 1.5 * (0.5 + 0.5 * Math.sin(tc * 1.3)) + 0.04 * Math.sin(tc * 17); ctx.strokeStyle = '#161a22'; ctx.lineWidth = Math.max(2, 4 * z); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * 30 * z, gy + Math.sin(na) * 30 * z); ctx.stroke();
  Lline(ctx, L, 880, -545, 880, -600, 9, '#3a4250'); ctx.strokeStyle = '#b02d2d'; ctx.lineWidth = Math.max(2, 6 * z); ctx.beginPath(); ctx.arc(S(880), Y(-612), 22 * z, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.moveTo(S(858), Y(-612)); ctx.lineTo(S(902), Y(-612)); ctx.moveTo(S(880), Y(-634)); ctx.lineTo(S(880), Y(-590)); ctx.stroke();
  for (let i = 0; i < 6; i++) { const age = ((tc * 0.7 + i / 6) % 1); ctx.fillStyle = `rgba(230,236,245,${0.35 * (1 - age)})`; ctx.beginPath(); ctx.arc(S(880 + 20 * age), Y(-640 - 120 * age), (8 + 34 * age) * z, 0, 6.283); ctx.fill(); }
  const I = fireI6(tc); R(318, -200, 110, 150, '#0b0605'); ctx.save(); ctx.beginPath(); ctx.rect(S(326), Y(-194), 94 * z, 138 * z); ctx.clip(); { const eg = ctx.createLinearGradient(0, Y(-194), 0, Y(-56)); eg.addColorStop(0, 'rgba(120,30,10,0.9)'); eg.addColorStop(1, `rgba(255,${110 + 50 * I | 0},40,0.95)`); ctx.fillStyle = DEEP ? eg : '#e2661f'; ctx.fillRect(S(326), Y(-194), 94 * z, 138 * z); } for (const dx of [-26, 0, 26]) drawFire(ctx, L, 373 + dx, -62, 0.4 + 0.42 * I, tc + dx * 0.1, 0.8); ctx.restore();
  R(310, -208, 126, 12, '#24272e'); R(310, -56, 126, 10, '#24272e'); R(310, -208, 12, 160, '#24272e'); R(424, -208, 12, 160, '#24272e'); Lline(ctx, L, 436, -130, 462, -130, 6, '#9aa4b4');
  glow(ctx, S(380), Y(-110), (480 + 240 * I) * z, '255,140,60', 0.28 + 0.2 * I);
  ctx.fillStyle = `rgba(255,130,50,${0.15 + 0.15 * I})`; ctx.beginPath(); ctx.ellipse(S(330), Y(4), 280 * z, 26 * z, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = vgrad(ctx, Y(0), H, ['#3a2d20', '#1c150e'], '#2a2018'); ctx.fillRect(0, Y(0), W, H - Y(0)); R(-1400, -6, 3000, 8, '#6b5238');
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let x = -1400; x < 1600; x += 190) { ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x - 40), H); } ctx.stroke();
  for (let i = 0; i < 9; i++) { ctx.fillStyle = '#101217'; ctx.beginPath(); ctx.ellipse(S(-60 + hash(i) * 420), Y(14 + 16 * hash(i + 3)), (7 + 7 * hash(i + 5)) * z, 4 * z, 0, 0, 6.283); ctx.fill(); }
}
function drawLumps6(ctx, cam, tc) {
  const L = layer(cam, 1);
  for (const tt of THROWS6) { const age = tc - tt; if (age < 0 || age > 0.6) continue; for (let i = 0; i < 6; i++) { const v = 230 + 80 * hash(i + 1), x = 262 + v * age * 0.55 + i * 4, y = -176 + (-130 + 40 * hash(i + 3)) * age + 620 * age * age; ctx.fillStyle = '#0b0c10'; ctx.beginPath(); ctx.arc(L.sx(x), L.sy(y), (7 + 5 * hash(i + 9)) * L.zl, 0, 6.283); ctx.fill(); }
    if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = age * (1 + hash(i)), x = 340 + (hash(i + 2) - 0.2) * 160 * age, y = -120 - 240 * age * hash(i + 5) + 300 * age * age; ctx.fillStyle = `rgba(255,${150 + 80 * hash(i)},70,${1 - age / 0.6})`; ctx.beginPath(); ctx.arc(L.sx(x), L.sy(y), 3 * L.zl, 0, 6.283); ctx.fill(); } ctx.restore(); } }
}
// ── S6 assembly + keeper/crawler/shovel ──
function tcOf(ft) {
  const B = S6_BOUNDS, R = [[0, 7], [7, 15], [15, 29], [29, 36], [36, 43], [43, 56]];
  for (let i = 0; i < B.length - 1; i++) if (ft <= B[i + 1] || i === B.length - 2) { const u = clamp((ft - B[i]) / (B[i + 1] - B[i]), 0, 1); return lerp(R[i][0], R[i][1], u); }
  return 56;
}
function drawSc6(ctx, t) {
  const ft = f6(t), tc = tcOf(ft), cam = camAt6(tc); if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
  const s = shotAt6(tc);
  if (s === 3) {
    drawInterior6(ctx, cam, tc);
    if (tc >= T6.s3b) { drawKeeper6(ctx, cam, tc, 0.12, 0.24); drawKeeper6(ctx, cam, tc, 0.22, 0.12); }
    drawKeeper6(ctx, cam, tc, 1, 0); drawLumps6(ctx, cam, tc);
    if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, W * 0.6, H * 0.62, 900, '255,130,50', 0.06 + 0.08 * fireI6(tc)); ctx.restore(); }
  } else if (s === 4 && ft >= S6_BOUNDS[3] && ft < S6_BOUNDS[4] && ft < 36) {
    // log-cards beat (6.4): dark fog ambience behind cards
    const cam2 = { z: 0.62, x: SX - 200, y: -420 };
    drawSky6(ctx, cam2, tc); drawGround6(ctx, cam2, tc); drawTower(ctx, cam2, tc); drawStation6(ctx, cam2, tc);
    fogLayer6(ctx, cam2, tc, FOGB[0]); fogLayer6(ctx, cam2, tc, FOGB[1]);
  } else {
    drawSky6(ctx, cam, tc); fogLayer6(ctx, cam, tc, FOGB[0]); drawGround6(ctx, cam, tc);
    if (s === 1 || s === 2 || s === 4) { drawTower(ctx, cam, tc); drawBeam(ctx, cam, tc); }
    fogLayer6(ctx, cam, tc, FOGB[1]);
    if (s === 2 || s === 4 || s === 5 || s === 6) drawStation6(ctx, cam, tc);
    drawKeeper6(ctx, cam, tc, 1, 0);
    fogLayer6(ctx, cam, tc, FOGF[0]);
    if (s === 4) { const g = bump(tc, 36.1, 37.4, 0.4); if (g > 0.01) { ctx.fillStyle = `rgba(175,192,218,${0.62 * g})`; ctx.fillRect(0, 0, W, H); } }
    windStreaks(ctx, tc, wind6(tc) * (s === 4 ? 1 : 0.5)); fogLayer6(ctx, cam, tc, FOGX[0]);
  }
}
function drawSky6(ctx, cam, tc) {
  const L = layer(cam, 1), hy = clamp(L.sy(-330), -300, H + 300), fd = fogD6(tc);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, '#060b1b'); g.addColorStop(0.7, '#17233d'); g.addColorStop(1, lerpHex('#2d4466', '#4a5d7a', fd)); ctx.fillStyle = g; } else ctx.fillStyle = '#16213a';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const a = (1 - fd) * (0.3 + 0.7 * hash(i + 9)) * (0.7 + 0.3 * Math.sin(tc * 2 + i)); if (a < 0.02) continue; ctx.fillStyle = `rgba(230,236,255,${a})`; ctx.fillRect(hash(i) * W, hash(i + 50) * Math.max(0, hy - 40), 2.4, 2.4); }
  const mx = 1500 - L.sx(0) * 0.02, my = Math.min(hy - 160, 170);
  if (DEEP) { const gl = ctx.createRadialGradient(mx, my, 6, mx, my, 360); gl.addColorStop(0, `rgba(210,225,255,${0.5 - 0.3 * fd})`); gl.addColorStop(1, 'rgba(210,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(mx - 370, my - 370, 740, 740); }
  ctx.fillStyle = `rgba(232,238,252,${0.95 - 0.5 * fd})`; ctx.beginPath(); ctx.arc(mx, my, 54, 0, 6.283); ctx.fill();
  ctx.fillStyle = `rgba(150,165,195,${0.35 * (1 - 0.5 * fd)})`; for (const [dx, dy, r] of [[-14, -10, 12], [18, 12, 9], [6, -24, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = '#1a2538'; ctx.beginPath(); ctx.moveTo(0, hy + 2); for (let x = 0; x <= W + 60; x += 60) ctx.lineTo(x, hy - 14 - 40 * (0.5 + 0.5 * Math.sin(x * 0.009 + 1.3) * Math.sin(x * 0.0037 + 0.4))); ctx.lineTo(W + 60, hy + 2); ctx.closePath(); ctx.fill();
  if (DEEP) { g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, '#26405e'); g.addColorStop(1, '#09111f'); ctx.fillStyle = g; } else ctx.fillStyle = '#16283f';
  ctx.fillRect(0, hy, W, Math.max(0, H - hy));
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,210,240,0.10)';
  for (let r = 0; r < 14; r++) { const y = hy + 8 + r * r * 3.4 + r * 7; if (y > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.03 + tc * 1.0 + r * 2.1) * (1.2 + r * 0.3); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const k = i / 22, y = hy + 6 + k * k * 300, w = 8 + k * 110 * hash(i + Math.floor(tc * 3)); if (y > H) break; ctx.fillStyle = `rgba(200,220,255,${0.16 * (1 - k) * (1 - 0.5 * fd)})`; ctx.fillRect(mx - w / 2 + (hash(i * 3 + Math.floor(tc * 2)) - 0.5) * 50 * k, y, w, 3); } ctx.restore(); }
}
function drawGround6(ctx, cam, tc) {
  const L = layer(cam, 1), y = L.sy(0); if (y >= H) return;
  let g; if (DEEP) { g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#46553d'); g.addColorStop(0.14, '#2c3a2c'); g.addColorStop(1, '#0e130f'); ctx.fillStyle = g; } else ctx.fillStyle = '#2d3a2d';
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = '#5c6f4a'; ctx.fillRect(0, y - 6 * L.zl, W, 12 * L.zl);
  ctx.fillStyle = 'rgba(150,135,100,0.28)'; ctx.fillRect(0, y + 14 * L.zl, W, 20 * L.zl);
  const w = wind6(tc);
  ctx.strokeStyle = '#6f8458'; ctx.lineWidth = Math.max(1.5, 2.5 * L.zl); ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const wx = (i * 137.3 % 4400) - 2200 + Math.floor(cam.x / 4400) * 4400, sx = L.sx(wx); if (sx < -20 || sx > W + 20) continue; ctx.beginPath(); for (const o of [-6, 0, 6]) { ctx.moveTo(sx + o * L.zl, y - 5 * L.zl); ctx.quadraticCurveTo(sx + o * L.zl + 3 * w * L.zl, y - 18 * L.zl, sx + o * L.zl + (8 + 16 * w + 4 * Math.sin(tc * 5 + i)) * L.zl, y - (22 + 8 * hash(i)) * L.zl); } ctx.stroke(); }
  if (DEEP && L.zl > 0.7) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 24; i++) { const wx = (i * 211.7 % 4400) - 2200 + Math.floor(cam.x / 4400) * 4400, rx = L.sx(wx), ry = y + 50 * L.zl + hash(i + 7) * (H - y - 60), rr = (10 + hash(i + 3) * 28) * L.zl; ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.5, rr * 0.5, 0, 0, 6.283); ctx.fill(); } }
}
function fogLayer6(ctx, cam, tc, o) {
  const L = layer(cam, o.p), d = fogD6(tc) * (o.dens == null ? 1 : o.dens), wv = wind6(tc), span = 4600;
  for (let i = 0; i < o.n; i++) {
    const drift = tc * (o.sp + 260 * wv * o.p), wx = ((hash(o.seed + i) * span + drift) % span + span) % span - span / 2 + Math.round(cam.x * (o.p) / span) * span;
    const sx = L.sx(wx), sy = L.sy(o.y + (hash(o.seed + i * 3.1) - 0.5) * o.h), rx = (o.rx0 + hash(o.seed + i * 7.7) * o.rx1) * L.zl, ry = rx * o.sq; if (sx + rx < 0 || sx - rx > W) continue;
    const a = o.a * d * (0.6 + 0.4 * hash(o.seed + i * 5.3));
    if (DEEP) { ctx.save(); ctx.translate(sx, sy); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${o.c},${a})`); g.addColorStop(0.55, `rgba(${o.c},${a * 0.55})`); g.addColorStop(1, `rgba(${o.c},0)`); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx); ctx.restore(); }
    else { ctx.fillStyle = `rgba(${o.c},${a * 0.5})`; ctx.beginPath(); ctx.ellipse(sx, sy, rx * 0.8, ry * 0.8, 0, 0, 6.283); ctx.fill(); }
  }
}
function drawStation6(ctx, cam, tc) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, X = SX; if (S(X + 760) < 0 || S(X - 760) > W) return;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(S(x), Y(y), w * z, h * z); };
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(S(X), Y(6), 360 * z, 22 * z, 0, 0, 6.283); ctx.fill();
  R(X - 300, -34, 600, 34, '#59606b'); ctx.strokeStyle = 'rgba(15,20,30,0.45)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let x = -300; x < 300; x += 62) { ctx.moveTo(S(X + x), Y(-34)); ctx.lineTo(S(X + x), Y(0)); } ctx.moveTo(S(X - 300), Y(-17)); ctx.lineTo(S(X + 300), Y(-17)); ctx.stroke();
  ctx.fillStyle = hgrad(ctx, S(X - 290), S(X + 290), ['#6b5a46', '#86705a', '#6b5a46'], '#7a6650'); ctx.fillRect(S(X - 290), Y(-240), 580 * z, 206 * z);
  ctx.strokeStyle = 'rgba(25,18,10,0.38)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -240; y < -34; y += 26) { ctx.moveTo(S(X - 290), Y(y)); ctx.lineTo(S(X + 290), Y(y)); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,0.07)'; ctx.beginPath(); for (let y = -238; y < -34; y += 26) { ctx.moveTo(S(X - 290), Y(y + 3)); ctx.lineTo(S(X + 290), Y(y + 3)); } ctx.stroke();
  R(X - 300, -244, 14, 212, '#3b3128'); R(X + 286, -244, 14, 212, '#3b3128');
  R(X - 252, -214, 124, 214, '#120e0b'); if (DEEP) { const g = ctx.createLinearGradient(0, Y(-214), 0, Y(0)); g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(1, 'rgba(255,150,70,0.55)'); ctx.fillStyle = g; ctx.fillRect(S(X - 252), Y(-214), 124 * z, 214 * z); } else R(X - 252, -90, 124, 90, 'rgba(255,140,60,0.4)');
  ctx.fillStyle = '#4a3a2c'; ctx.beginPath(); ctx.moveTo(S(X - 252), Y(-214)); ctx.lineTo(S(X - 300), Y(-205)); ctx.lineTo(S(X - 300), Y(-4)); ctx.lineTo(S(X - 252), Y(0)); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(S(X - 128), Y(-214)); ctx.lineTo(S(X - 90), Y(-205)); ctx.lineTo(S(X - 90), Y(-4)); ctx.lineTo(S(X - 128), Y(0)); ctx.closePath(); ctx.fill();
  R(X - 262, -224, 144, 12, '#2c231b'); R(X - 262, -224, 144, 3, 'rgba(255,230,190,0.18)');
  R(X - 262, -14, 144, 14, '#6b7380'); R(X - 238, -28, 96, 14, '#7c8492');
  glow(ctx, S(X - 190), Y(-70), 330 * z, '255,150,70', 0.30 + 0.06 * Math.sin(tc * 9));
  for (const wx of [-40, 100]) { R(X + wx - 6, -204, 92, 118, '#2a2218'); R(X + wx, -198, 80, 106, '#ffd88a'); if (DEEP) { const g = ctx.createLinearGradient(0, Y(-198), 0, Y(-92)); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,120,40,0.25)'); ctx.fillStyle = g; ctx.fillRect(S(X + wx), Y(-198), 80 * z, 106 * z); } R(X + wx + 38, -198, 5, 106, '#2a2218'); R(X + wx, -148, 80, 5, '#2a2218'); R(X + wx - 10, -88, 100, 9, '#46382a'); glow(ctx, S(X + wx + 40), Y(-145), 230 * z, '255,200,110', 0.34); }
  ctx.fillStyle = vgrad(ctx, Y(-240), Y(-200), ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)'], 'rgba(0,0,0,0.25)'); ctx.fillRect(S(X - 290), Y(-240), 580 * z, 40 * z);
  ctx.fillStyle = vgrad(ctx, Y(-306), Y(-240), ['#566176', '#3a4457', '#2a3242'], '#3a4457'); ctx.beginPath(); ctx.moveTo(S(X - 330), Y(-236)); ctx.lineTo(S(X - 262), Y(-306)); ctx.lineTo(S(X + 262), Y(-306)); ctx.lineTo(S(X + 330), Y(-236)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,14,24,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -290; y < -240; y += 16) { const k = (y + 306) / 66, x0 = lerp(-262, -330, k), x1 = lerp(262, 330, k); ctx.moveTo(S(X + x0), Y(y)); ctx.lineTo(S(X + x1), Y(y)); } ctx.stroke();
  R(X - 334, -240, 668, 8, '#20262f'); R(X - 262, -310, 524, 5, 'rgba(190,205,230,0.35)');
  R(X + 190, -520, 76, 214, hgrad(ctx, S(X + 190), S(X + 266), ['#9c5a46', '#7d4636', '#5a3226'], '#7d4636')); ctx.fillStyle = hgrad(ctx, S(X + 190), S(X + 266), ['#9c5a46', '#7d4636', '#5a3226'], '#7d4636'); ctx.fillRect(S(X + 190), Y(-520), 76 * z, 214 * z);
  ctx.strokeStyle = 'rgba(30,14,10,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); for (let y = -520; y < -306; y += 22) { ctx.moveTo(S(X + 190), Y(y)); ctx.lineTo(S(X + 266), Y(y)); } ctx.stroke(); R(X + 180, -536, 96, 18, '#3a2a24'); R(X + 180, -536, 96, 4, 'rgba(255,220,200,0.2)');
  drawSmoke6(ctx, L, tc, X + 228, -540, 0.95);
  const sput = tc > 45.4 && tc < JAM6, dead = tc >= JAM6;
  drawHornG(ctx, L, 'S', tc, -306, hornAmp6('S', tc), dead, sput, wind6(tc)); drawHornG(ctx, L, 'N', tc, -306, hornAmp6('N', tc), false, false, wind6(tc));
  Lline(ctx, L, X - 300, -300, X - 300, -470, 5, '#2a2f3a'); ctx.fillStyle = '#c63b32'; ctx.beginPath(); const fx = S(X - 297), fy = Y(-468), fl = (60 + 80 * wind6(tc)) * z; ctx.moveTo(fx, fy); for (let i = 0; i <= 8; i++) ctx.lineTo(fx + fl * i / 8, fy + Math.sin(tc * 8 - i * 0.9) * 7 * z * wind6(tc) + 2 * i * z); for (let i = 8; i >= 0; i--) ctx.lineTo(fx + fl * i / 8, fy + 34 * z + Math.sin(tc * 8 - i * 0.9) * 7 * z * wind6(tc) + 2 * i * z); ctx.closePath(); ctx.fill();
}
function drawSmoke6(ctx, L, tc, x, y, k) {
  const wv = wind6(tc);
  for (let i = 0; i < 14; i++) { const age = ((tc / 3.4 + i / 14) % 1), px = L.sx(x + age * (90 + 520 * wv) + 14 * Math.sin(age * 9 + i)), py = L.sy(y - age * 330), r = (16 + 80 * age) * L.zl; if (DEEP) { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(185,195,212,${0.4 * k * (1 - age)})`); g.addColorStop(1, 'rgba(185,195,212,0)'); ctx.fillStyle = g; ctx.fillRect(px - r, py - r, 2 * r, 2 * r); } else { ctx.fillStyle = `rgba(190,200,215,${0.3 * k * (1 - age)})`; ctx.beginPath(); ctx.arc(px, py, r * 0.7, 0, 6.283); ctx.fill(); } }
}
function drawShovel(ctx, L, d, loaded) {
  const a = d.handL, b = d.handR; let dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy); if (m < 8) { dx = 1; dy = 0.3; m = Math.hypot(dx, dy); } dx /= m; dy /= m;
  const p0 = [a[0] - dx * 30, a[1] - dy * 30], p1 = [b[0] + dx * 80, b[1] + dy * 80]; Lline(ctx, L, p0[0], p0[1], p1[0], p1[1], 8, '#8a6a42'); Lline(ctx, L, p0[0], p0[1], p0[0] + dx * 18, p0[1] + dy * 18, 14, '#6b4e2e');
  const nx = -dy, ny = dx; ctx.fillStyle = '#9aa4b2'; ctx.beginPath(); ctx.moveTo(L.sx(p1[0] + nx * 10), L.sy(p1[1] + ny * 10)); ctx.lineTo(L.sx(p1[0] - nx * 10), L.sy(p1[1] - ny * 10)); ctx.lineTo(L.sx(p1[0] + dx * 52 - nx * 24), L.sy(p1[1] + dy * 52 - ny * 24)); ctx.lineTo(L.sx(p1[0] + dx * 64), L.sy(p1[1] + dy * 64)); ctx.lineTo(L.sx(p1[0] + dx * 52 + nx * 24), L.sy(p1[1] + dy * 52 + ny * 24)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(20,24,32,0.6)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl); ctx.stroke();
  if (loaded) { ctx.fillStyle = '#0d0e12'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(L.sx(p1[0] + dx * (28 + 8 * i) + nx * (i % 2 ? 9 : -9)), L.sy(p1[1] + dy * (28 + 8 * i) + ny * (i % 2 ? 9 : -9)) - 5 * L.zl, (9 + 3 * hash(i)) * L.zl, 0, 6.283); ctx.fill(); } }
}
const mixc2 = (hex, amt) => mix(hex, amt);
function limb(ctx, a, b, c, w) { ctx.lineCap = 'round'; if (DEEP) { for (const [col, k] of [[mixc2(c, -0.42), 1], [mixc2(c, -0.06), 0.78], [mixc2(c, 0.26), 0.3]]) { ctx.strokeStyle = col; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } } else { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
function drawCrawler(ctx, L, x, y, ph, t, F, alpha, o) {
  const s = 280 / 300, w = arguments.length > 9 ? arguments[9] : 0.4;
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.translate(L.sx(x), L.sy(y)); ctx.scale(L.zl, L.zl);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(10 * s, 3, 130 * s, 9 * s, 0, 0, 6.283); ctx.fill();
  const dip = 5 * Math.sin(ph * 2), hip = [-62 * s, -112 * s + dip * 0.4], sh = [46 * s, -108 * s + 8 * w - dip * 0.6];
  const arm = (k, far) => { const q = ph + k * Math.PI, hnd = [sh[0] + (44 + 40 * Math.sin(q)) * s, -7 * s - 24 * s * Math.max(0, Math.cos(q))], el = [(sh[0] + hnd[0]) / 2 + 10 * s, (sh[1] + hnd[1]) / 2 + 4 * s]; limb(ctx, sh, el, far ? o.shirtD : o.shirt, 24 * s); limb(ctx, el, hnd, far ? o.shirtD : o.shirt, 21 * s); ctx.fillStyle = far ? o.skinD : o.skin; ctx.beginPath(); ctx.arc(hnd[0], hnd[1], 8 * s, 0, 6.283); ctx.fill(); };
  const leg = (k, far) => { const q = ph + k * Math.PI, kn = [hip[0] - (20 - 30 * Math.sin(q)) * s, -9 * s - 20 * s * Math.max(0, Math.cos(q))], ft = [kn[0] - 78 * s, -7 * s - 12 * s * Math.max(0, Math.cos(q))]; limb(ctx, hip, kn, far ? o.pantsD : o.pants, 26 * s); limb(ctx, kn, ft, far ? o.pantsD : o.pants, 22 * s); ctx.fillStyle = o.shoe; ctx.beginPath(); ctx.ellipse(ft[0] - 6 * s, ft[1] + 2 * s, 14 * s, 8 * s, 0, 0, 6.283); ctx.fill(); };
  arm(1, true); leg(0, true);
  limb(ctx, hip, sh, o.shirt, 58 * s);
  ctx.fillStyle = DEEP ? mixc2(o.shirt, -0.12) : o.shirt; ctx.beginPath(); ctx.moveTo(hip[0] + 6 * s, hip[1] - 28 * s); ctx.quadraticCurveTo(hip[0] - 26 * s - 30 * w * s, hip[1] - 14 * s, hip[0] - 40 * s - 46 * w * s, hip[1] + 30 * s + 4 * Math.sin(t * 9)); ctx.lineTo(hip[0] + 10 * s, hip[1] + 28 * s); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = o.belt; ctx.lineWidth = 6 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hip[0] + 14 * s, hip[1] - 28 * s); ctx.lineTo(hip[0] + 14 * s, hip[1] + 28 * s); ctx.stroke();
  arm(0, false); leg(1, false);
  drawHead(ctx, sh[0] + 48 * s, sh[1] - 22 * s, 32 * s, s, Object.assign({}, F, { psi: 0, pitch: -0.22, gy: 0.5, fear: Math.max(F.fear || 0, 0.3) }), o);
  ctx.restore();
}
function drawKeeper6(ctx, cam, tc, alpha, tOff) {
  const tt = tc - (tOff || 0), k = kpos6(tt); if (!k.vis) return null; const L = layer(cam, 1), s = shotAt6(tt), ph = gaitPhAt(GP6, tt), F = keeperFace6(tt);
  KEEPO.windSh = (s === 4 || s === 2 || s === 6 ? 1 : 0.2) * wind6(tt) * (14 + 6 * Math.sin(tt * 6));
  if (s === 4 && tt >= 36.4) { drawCrawler(ctx, L, k.x, k.y, ph * 0.5, tt, F, alpha, KEEPO, wind6(tt)); return null; }
  const sp = kspeed6(tt), d = drawPerson(ctx, L, { x: k.x, y: k.y, pose: keeperPose6(tt), face: F, o: KEEPO, t: tt, speed: Math.abs(sp), vx: sp, gaitPh: ph, tremble: 0, sweat: 0, seed: 5, alpha });
  if (s === 3 && (alpha == null || alpha >= 1)) { const phc = tau6(tt) % CP6; drawShovel(ctx, L, d, phc > 0.55 && phc < 1.62); }
  return d;
}
function stepTimes6(t0, t1) {
  const out = []; let last = null;
  for (let tc = t0; tc < t1; tc += 1 / FPS) { const sp = Math.abs(kspeed6(tc)); if (sp < 12 || !kpos6(tc).vis) { last = null; continue; } const k = Math.floor((gaitPhAt(GP6, tc) - Math.PI / 2) / Math.PI); if (last != null && k !== last) out.push(tc); last = k; }
  return out;
}
// ── keeper palettes (colour script) ──
const BASEP = { skin: '#d8b08a', skinD: '#b58c66', hair: '#2b211b', shoe: '#2a211c', torsoW: 26, legW: 11, armW: 10, hood: 0, skirt: 1, trim: '#8a6a1c', belt: '#3a2a22', windSh: 0 };
const PALS = {
  night: { ...BASEP, shirt: '#9aa2b0', shirtD: '#767e8c', pants: '#6a7080', pantsD: '#4e5460', trim: '#5a6070', belt: '#3a3f4c' },
  tunic: { ...BASEP, shirt: '#dccca4', shirtD: '#b6a47a', pants: '#5a5344', pantsD: '#423d32', cap: '#2d3a5c', trim: '#8a3b2c', belt: '#5a2f22' },
  navy:  { ...BASEP, shirt: '#2d3f66', shirtD: '#22304c', pants: '#22304c', pantsD: '#182238', cap: '#1c2942', trim: '#8a6a1c' },
  brown: { ...BASEP, shirt: '#7a5a3a', shirtD: '#5c4429', pants: '#4a3a28', pantsD: '#372b1e', cap: '#3a2c20', trim: '#8a6a1c' },
  oil:   { ...BASEP, shirt: '#d7b244', shirtD: '#a9872a', pants: '#3a4660', pantsD: '#2a3249', cap: '#2d4678', trim: '#8a6a1c' },
  grey2: { ...BASEP, shirt: '#b0b6c0', shirtD: '#8c929c', pants: '#5a6070', pantsD: '#424754', trim: '#5a6070' },
  kate:  { ...BASEP, shirt: '#2b3a6b', shirtD: '#202c50', pants: '#232f52', pantsD: '#1a2340', hair: '#4a3526', bun: 1, trim: '#d8d8e0', belt: '#1a2340', apron: '#e8e6df' },
};
const KEEPO = { ...PALS.oil };
const PALSEC = ['night', 'tunic', 'tunic', 'navy', 'brown', 'tunic', 'oil', 'night', 'kate', 'oil'];
const keeperPal = t => PALSEC[sceneAt(t)] === 'oil' ? KEEPO : PALS[PALSEC[sceneAt(t)]];

// ── keeper paths / poses / faces per section ──
const CRANK = { x: 950, y: -260 };
function k4(t) {   // Cape Lookout stair climb, cutaway
  const { f } = shotAt(t);
  let p = 0;
  if (f < 0.33) p = ramp(f, 0.17, 0.33) * 0.62; else if (f < 0.49) p = 0.62 + ramp(f, 0.33, 0.49) * 0.30; else p = 0.92 + ramp(f, 0.49, 0.62) * 0.08;
  return { x: lerp(-415, -225, p), y: lerp(-70, -1490, p), p, carry: f < 0.6 };
}
function kpos(t) {
  const { sec, shot, f, ft } = shotAt(t);
  if (sec === 0) {
    if (f < 0.20) return { x: -700, y: 0, vis: 1 };
    if (f < 0.27) return { x: -688, y: 0, vis: 1 };
    if (f < 0.42) return { x: -640, y: 0, vis: 1 };
    if (f < 0.52) { const u = ramp(f, 0.42, 0.52); return { x: lerp(-640, CRANK.x - 110, u), y: 0, vis: 1 }; }
    return { x: CRANK.x - 110, y: 0, vis: 1 };
  }
  if (sec === 1) {
    if (shot === 0) { const x = -1500 + (t - AS(1)) * 80; return { x, y: 0, vis: x < 500 }; }
    return { x: SX - 380, y: 0, vis: 1 };
  }
  if (sec === 2) {
    const x = [240, 240, 380, 400, 200, 520, 140][shot];
    return { x, y: 0, vis: 1 };
  }
  if (sec === 3) { if (shotAt(t).shot === 5) return { x: 430, y: 0, vis: 1 }; const k = k4(t); return { x: k.x, y: k.y, vis: 1, k4: k }; }
  if (sec === 4) {
    if (shot === 0) return { x: SX - 120, y: 0, vis: 1 };
    if (shot === 1) return { x: -80, y: 0, vis: 1 };
    if (shot === 2) return { x: SX + 40, y: 0, vis: 1 };
    if (shot === 3) return { x: 0, y: 0, vis: 1 };
    return { x: SX + 430, y: 0, vis: 1 };
  }
  if (sec === 5) {
    if (shot === 1 || shot === 2) return { x: TWX + 70, y: -1250, vis: 1 };
    if (shot === 4) { const u = ramp(ft, 0.2, 0.8), w = Math.sin(u * Math.PI * 4); return { x: TWX + 330 + w * 30, y: 0, vis: 1 }; }
    if (shot === 5) return { x: TWX + 40, y: -1250, vis: 1 };
    return { x: TWX + 60, y: -1250, vis: 1 };
  }
  if (sec === 7) {
    if (shot <= 1) return { x: 240, y: 0, vis: 1 };
    if (shot === 2) return { x: 320, y: 0, vis: 1, shock: 1 };
    if (shot === 3) return { x: 320, y: 0, vis: 1 };
    return { x: 200, y: 0, vis: 1 };
  }
  if (sec === 8) {
    if (shot === 0) return { x: 430, y: 0, vis: 1 };
    if (shot === 1) return { x: 445, y: 0, vis: 1 };
    if (shot === 2) return { x: 440, y: 0, vis: 1 };
    if (shot === 3) return { x: 480, y: 0, vis: 1 };
    return { x: 540, y: 0, vis: 1 };
  }
  if (sec === 9) {
    if (shot === 0) return { x: 480, y: 0, vis: 1 };
    if (shot === 1) return { x: 470, y: 0, vis: 1 };
    if (shot === 2) return { x: 430, y: 0, vis: 1 };
    if (shot === 3) return { x: 470, y: 0, vis: 1 };
    return { x: 560, y: 0, vis: 1 };
  }
  return { x: 480, y: -160, vis: 1 };
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
const CARRY = { Ls: 40, Le: 48, Rs: 42, Re: 48 };
function k1pose(t) {
  const { f } = shotAt(t);
  if (f < 0.16) return poseAt([[0, 'lieBed', {}]], 0);
  if (f < 0.27) { const u = ramp(f, 0.16, 0.24); return poseAt([[0, 'lieBed', {}], [1, 'sitBed', {}]], u); }
  if (f < 0.42) { const u = ramp(f, 0.28, 0.33); return poseAt([[0, 'sitBed', {}], [1, 'stand', {}]], u); }
  if (f < 0.52) return poseAt([[0, 'walk', { ...CARRY, lean: 0.06 }]], 0);
  return poseAt([[0, 'stand', { Rs: 70, Re: 20 }], [0.5, 'lever', {}], [1, 'stand', { Rs: 70, Re: 20 }]], (f - 0.42) / 0.16 % 1);
}
function k3pose(t) {
  const { shot, ft } = shotAt(t);
  if (shot === 0) return poseAt([[0, 'stand', {}]], 0);
  if (shot === 1) return poseAt([[0, 'back', {}]], 0);
  if (shot === 2) return poseAt([[0, 'reachR', { Rs: 96, Re: -20 }], [0.5, 'reachR', { Rs: 80, Re: -8 }], [1, 'reachR', { Rs: 96, Re: -20 }]], ft * 2 % 1);
  if (shot === 3) return poseAt([[0, 'reachR', { Rs: 90, Re: -30 }], [0.35, 'stand', { Rs: 60, Re: 30 }], [0.7, 'reachR', { Rs: 90, Re: -30 }]], ft * 3 % 1);
  if (shot === 4) return poseAt([[0, 'stand', {}]], 0);
  if (shot === 5) return poseAt([[0, 'reachR', { Rs: 100, Re: -24 }], [0.5, 'reachR', { Rs: 78, Re: -6 }], [1, 'reachR', { Rs: 100, Re: -24 }]], ft * 2.4 % 1);
  return poseAt([[0, 'stand', { Rs: 50, Re: 40 }]], 0);
}
function k5pose(t) {
  const { shot, ft } = shotAt(t);
  if (shot === 0) { const k = Math.floor(ft * 4); return poseAt([[0, 'stand', { Rs: 60, Re: 30 }], [0.4, 'reachR', {}], [0.7, 'stand', { Rs: 60, Re: 30 }]], ft * 4 % 1); }
  if (shot === 1) return poseAt([[0, 'write', {}]], 0);
  if (shot === 2) return poseAt([[0, 'stand', {}], [0.4, 'strike', {}], [0.7, 'stand', {}]], ft * 2 % 1);
  if (shot === 3) { const ph = ft * 8 % 1; return poseAt([[0, 'reachR', { Rs: 92, Re: -20 }], [0.5, 'stand', { Rs: 60, Re: 20 }], [1, 'reachR', { Rs: 92, Re: -20 }]], ph); }
  { const ph = ft * 3 % 1; return poseAt([[0, 'reachR', { Rs: 70, Re: -10 }], [0.4, 'pick', {}], [0.7, 'reachR', { Rs: 70, Re: -10 }]], ph); }
}
function k7pose(t) {
  const { shot, ft } = shotAt(t);
  if (shot === 0) return poseAt([[0, 'stand', { ...CARRY }]], 0);
  if (shot === 1) { const ph = ft * 2 % 1; return poseAt([[0, 'reachR', { Rs: 90, Re: -20 }], [0.5, 'stand', { Rs: 60, Re: 30 }], [1, 'reachR', { Rs: 90, Re: -20 }]], ph); }
  if (shot === 4) { const ph = (t % 6) / 6; return poseAt([[0, 'stand', { Rs: 70, Re: 10 }], [0.4, 'lever', {}], [0.8, 'stand', { Rs: 70, Re: 10 }]], ph); }
  if (shot === 5) return poseAt([[0, 'reachR', { Rs: 96, Re: -18 }], [0.5, 'reachR', { Rs: 76, Re: -4 }], [1, 'reachR', { Rs: 96, Re: -18 }]], ft * 2 % 1);
  return poseAt([[0, 'stand', {}]], 0);
}
function k8pose(t) {
  const { shot, ft } = shotAt(t);
  if (shot === 0 || shot === 1) return poseAt([[0, 'stand', {}]], 0);
  if (shot === 2) return poseAt([[0, 'shock', {}]], 0);
  if (shot === 3) { const ph = ft * 2.4 % 1; return poseAt([[0, 'press', {}], [0.5, 'stand', { Ls: 30, Le: 10, Rs: 34, Re: 12 }], [1, 'press', {}]], ph); }
  return poseAt([[0, 'stand', { Rs: 50, Re: 40 }]], 0);
}
function k9pose(t) {
  const { shot, ft } = shotAt(t);
  if (shot === 0) return poseAt([[0, 'stand', {}]], 0);
  if (shot === 1) return poseAt([[0, 'stand', { psi2: 0 }], [0.5, 'reachR', { Rs: 80, Re: -10 }], [1, 'stand', {}]], ft * 1.4 % 1);
  if (shot === 2) { const ph = ft * 2 % 1; return poseAt([[0, 'stand', { Rs: 70, Re: 10 }], [0.4, 'lever', {}], [0.8, 'stand', { Rs: 70, Re: 10 }]], ph); }
  if (shot === 3) { const ph = ft * 2.6 % 1; return poseAt([[0, 'reachR', { Rs: 100, Re: -30 }], [0.4, 'stand', { Rs: 60, Re: 20 }], [1, 'reachR', { Rs: 100, Re: -30 }]], ph); }
  { const ph = (t * 0.9) % 1; return poseAt([[0, 'stand', { ...CARRY, lean: -0.06 }], [0.5, 'back', {}], [1, 'stand', { ...CARRY, lean: -0.06 }]], ph); }
}
function keeperPose(t) {
  const sec = sceneAt(t);
  if (sec === 0) return k1pose(t);
  if (sec === 1) return shotAt(t).shot === 0 ? poseAt([[0, 'walk', { lean: 0.08 }]], 0) : poseAt([[0, 'stand', {}]], 0);
  if (sec === 2) return k3pose(t);
  if (sec === 3) return shotAt(t).shot === 5 ? poseAt([[0, 'write', {}]], 0) : poseAt([[0, 'walk', { ...CARRY, lean: 0.12 }]], 0);
  if (sec === 4) return k5pose(t);
  if (sec === 5) return k7pose(t);
  if (sec === 7) return k8pose(t);
  if (sec === 8) return k9pose(t);
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace(t) {
  const { sec, shot, f, ft } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0) { if (f < 0.27) { F.gx = 0; F.gy = -0.6; F.psi = 1; } if (f >= 0.42 && f < 0.58) { F.psi = 0; F.gx = 0.9; } }
  if (sec === 2) { if (shot === 2 || shot === 3 || shot === 5) { F.psi = 0; F.pitch = 0.1; F.gx = 0.7; } if (shot === 6) { F.psi = 2; F.gx = -0.8; F.smile = 0.3; } }
  if (sec === 3) { F.psi = f < 0.62 ? 0 : 0; F.pitch = 0.15 * ramp(f, 0.49, 0.56); F.fear = 0; if (f > 0.49 && f < 0.62) F.psi = 1; }
  if (sec === 4) { if (shot === 2) { F.psi = 1; F.pitch = 0.2; } if (shot === 4) { F.psi = 1; F.gx = 0.5; } }
  if (sec === 5) { if (shot === 2) { F.psi = 0; F.pitch = 0.22; F.gy = -0.4; } if (shot === 4) { F.psi = 1; F.gy = -0.5; } }
  if (sec === 7) { if (shot === 2) { F.fear = 0.7; F.psi = 1; F.gy = -0.4; } if (shot >= 3) { F.psi = 1; F.fear = 0.15; } }
  if (sec === 8) { if (shot === 3) { F.psi = 0; F.gx = 0.9; } if (shot === 4) { F.psi = 2; F.smile = 0.3; } }
  if (sec === 9) { if (shot === 3) { F.psi = 1; F.gx = 0.6; } }
  return F;
}
// ── generic figure wrapper + crowd ──
function figure(ctx, L, x, y, pal, pose, face, t, opt) {
  const o = opt || {}, L2 = o.f ? scaleL(L, x, y, o.f) : L, f2 = o.f || 1;
  const sp = o.speed || 0, vx = o.vx || 0;
  return drawPerson(ctx, L2, { x, y, pose, face, o: pal, t, speed: sp * f2, vx: vx * f2, gaitPh: o.gaitPh || 0, armSwing: o.armSwing, tremble: 0, sweat: 0, seed: o.seed || 5, alpha: o.alpha });
}
// ── overlay HUD + scene worlds + renderFrame ──
const ORG = '#ff8a4c', PALE = '#c9d4e8';
const RECTS = [];
function claim(name, x, y, w, h, t) {
  if (x > W || x + w < 0 || y > H) return;
  for (const r of RECTS) if (x < r.x + r.w && r.x < x + w && y < r.y + r.h && r.y < y + h) throw new Error(`text overlap at t=${t.toFixed(2)}: "${name}" vs "${r.name}"`);
  RECTS.push({ name, x, y, w, h });
}
function outlined(ctx, txt, x, y, size, col, align, alpha) { ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.font = `bold ${size}px CapFont`; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.restore(); }
function label(ctx, name, txt, x, y, size, col, a, t, align) { if (a < 0.02) return; ctx.font = `bold ${size}px CapFont`; const w = ctx.measureText(txt).width; const x0 = align === 'center' ? x - w / 2 - 8 : x - 8; if (a > 0.15) claim(name, x0, y - size * 0.6, w + 16, size * 1.2, t); outlined(ctx, txt, x, y, size, col, align || 'left', a); }
function wrap(ctx, txt, maxW) { const ws = txt.split(' '), out = []; let cur = ''; for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; } out.push(cur); return out; }
function captions(ctx, t) {
  for (const c of LINES) {
    if (t < c.t || t >= c.t + c.max) continue; const a = clamp(Math.min((t - c.t) / 0.12, (c.t + c.max - 0.24 - t) / 0.18), 0, 1); if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 54px CapFont';
    const ls = wrap(ctx, c.txt, 1500), y0 = 968 - (ls.length - 1) * 33;
    ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * 66); ctx.fillStyle = c.hot ? ORG : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 66); });
    ctx.restore();
  }
}

// ── 24-hour clock (top-right, 160 px) ──
const CLOCK_LBL = ['MIDNIGHT', 'SUNRISE', 'MORNING', 'MIDDAY', 'AFTERNOON', 'SUNSET', 'FOG', 'APR 18 1906', 'ROBBINS REEF', 'TODAY'];
const CLOCK_PROG = [0.083, 0.25, 0.35, 0.5, 0.62, 0.8, 0.083, 0.21, 0.5, 0.1];
function drawClock24(ctx, cx, cy, r, prog, lbl, a, t) {
  if (a < 0.02) return; claim('clock', cx - r - 12, cy - r - 12, 2 * r + 24, 2 * r + 24, t); ctx.save(); ctx.globalAlpha = a;
  let f = '#10182b'; if (DEEP) { const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, '#26324f'); g.addColorStop(1, '#0b1122'); f = g; } ctx.fillStyle = f; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = ORG; ctx.lineWidth = r * 0.13; ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, -Math.PI / 2, -Math.PI / 2 + 6.283 * prog); ctx.stroke();
  for (let i = 0; i < 24; i++) { const an = -Math.PI / 2 + i * 6.283 / 24, big = i % 6 === 0; ctx.strokeStyle = big ? '#ffffff' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = big ? 4 : 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r * (big ? 0.88 : 0.93), cy + Math.sin(an) * r * (big ? 0.88 : 0.93)); ctx.lineTo(cx + Math.cos(an) * r * 0.99, cy + Math.sin(an) * r * 0.99); ctx.stroke(); }
  ctx.strokeStyle = '#cfd8e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
  const an = -Math.PI / 2 + 6.283 * prog; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * r * 0.7, cy + Math.sin(an) * r * 0.7); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 6.283); ctx.fill(); ctx.restore();
  label(ctx, 'clocklbl', lbl, cx, cy + r + 30, 30, PALE, a, t, 'center');
}

// ── giant number cards (top-left), comparison chips, log cards ──
const CARDS = [
  { sec: 0, f0: 0.08, f1: 0.22, kind: 'num', main: () => '170-POUND WEIGHT', sub: 'PULLS THE CLOCKWORK', col: ORG, bar: true },
  { sec: 0, f0: 0.25, f1: 0.34, kind: 'num', main: () => 'REWIND EVERY 2 H 20 MIN', sub: 'ALL NIGHT, EVERY NIGHT', col: '#ffffff' },
  { sec: 1, f0: 0.05, f1: 0.14, kind: 'quote', txt: '"A spring broke."', src: 'KEEPER\'S LOG, 1888' },
  { sec: 1, f0: 0.16, f1: 0.25, kind: 'quote', txt: '"The siren jammed."', src: 'KEEPER\'S LOG, 1888' },
  { sec: 1, f0: 0.27, f1: 0.36, kind: 'quote', txt: '"Worked till 12 mid."', src: 'KEEPER\'S LOG, 1888' },
  { sec: 1, f0: 0.40, f1: 0.56, kind: 'num', main: () => '4 KEEPERS × 6-HOUR WATCHES', sub: 'A HEAD KEEPER AND THREE ASSISTANTS', col: '#ffffff' },
  { sec: 1, f0: 0.63, f1: 0.74, kind: 'q', txt: 'ONE DAY OF LIGHT?' },
  { sec: 1, f0: 0.76, f1: 0.85, kind: 'q', txt: 'WHAT BREAKS?' },
  { sec: 1, f0: 0.87, f1: 0.98, kind: 'q', txt: 'THE DAY EVERYTHING DOES?' },
  { sec: 2, f0: 0.14, f1: 0.30, kind: 'num', main: () => '24 PANELS · 6,000-POUND LENS', sub: 'THE BIGGEST OBJECT IN THE STATION', col: ORG },
  { sec: 2, f0: 0.32, f1: 0.48, kind: 'num', main: p => ['ROUGE', 'WHITING', 'BUFFSKINS', 'CLOTHS'].slice(0, clamp(Math.floor(p * 5), 1, 4)).join(' · '), sub: 'APPROVED TO TOUCH THE LENS — NOTHING ELSE', col: '#ffffff' },
  { sec: 2, f0: 0.52, f1: 0.66, kind: 'num', main: () => 'WICKS TRIMMED EVERY 4 HOURS', sub: 'OR OFTENER IF NECESSARY — DAY AND NIGHT', col: '#ffffff' },
  { sec: 2, f0: 0.72, f1: 0.88, kind: 'num', main: () => 'LENS CLEANED 3 TIMES', sub: 'BRIGHTWORK 7 TIMES', col: ORG, tag: 'ONE DAY, 21 OCT 1888' },
  { sec: 3, f0: 0.17, f1: 0.34, kind: 'num', main: p => `${Math.round(216 * clamp(p * 1.6, 0, 1))} STEPS`, sub: 'CARRIED UP BY HAND', col: ORG },
  { sec: 3, f0: 0.36, f1: 0.50, kind: 'num', main: () => '2 × 5-GALLON CANS', sub: 'ABOUT 45 POUNDS EACH', col: '#ffffff' },
  { sec: 3, f0: 0.54, f1: 0.64, kind: 'stamp', txt: 'MAY HAVE' },
  { sec: 3, f0: 0.66, f1: 0.74, kind: 'small', txt: '1,000+ GLASS PRISMS' },
  { sec: 3, f0: 0.78, f1: 0.92, kind: 'quote', txt: '"He shall keep a daily journal of the quantity of oil expended"', src: 'LIGHT-HOUSE BOARD INSTRUCTIONS' },
  { sec: 4, f0: 0.16, f1: 0.34, kind: 'quote', txt: '"At 4 am a spring broke in cup of S. S. piston."', src: '20 JUL 1888' },
  { sec: 4, f0: 0.36, f1: 0.54, kind: 'quote', txt: '"Siren broke on 1st asst. about 5 pm and the Keeper worked till 12 mid repairing."', src: '1 SEP 1888' },
  { sec: 4, f0: 0.56, f1: 0.70, kind: 'quote', txt: '"At 6:30 pm S. siren shafting got heated up and She would not work."', src: '6 SEP 1888' },
  { sec: 4, f0: 0.74, f1: 0.90, kind: 'num', main: () => '226 SACKS OF COAL', sub: 'THE LOG DOES NOT SAY WHAT A SACK WEIGHED', col: '#ffffff', tag: 'ONE ENTRY, 16 MARCH 1888' },
  { sec: 5, f0: 0.14, f1: 0.30, kind: 'num', main: () => '1 REVOLUTION EVERY 2 MINUTES', sub: '24 PANELS OF GLASS AND BRASS', col: ORG },
  { sec: 5, f0: 0.32, f1: 0.46, kind: 'num', main: () => 'ONE FLASH EVERY 5 SECONDS', sub: 'THE SIGNATURE OF POINT REYES', col: '#ffffff' },
  { sec: 5, f0: 0.52, f1: 0.66, kind: 'num', main: () => '170-POUND WEIGHT, LIFTED 9 FEET', sub: 'THEN WOUND AGAIN, AND AGAIN', col: ORG },
  { sec: 5, f0: 0.68, f1: 0.82, kind: 'num', main: () => 'ABOUT 5 TIMES ON A 12-HOUR NIGHT', sub: 'SLEEP HAPPENS TO OTHER PEOPLE', col: '#ffffff' },
  { sec: 6, f0: 0.285, f1: 0.35, kind: 'quote', txt: '"Very foggy."', src: '1 JUN 1888' },
  { sec: 6, f0: 0.36, f1: 0.45, kind: 'quote', txt: '"At 2 am the south siren got bunged up on Hussey and changed off to right one."', src: '2 JUN 1888' },
  { sec: 6, f0: 0.46, f1: 0.56, kind: 'quote', txt: '"Took steam cutter off south siren, it had four cogs broke, cleaned lens."', src: '5 JUN 1888' },
  { sec: 6, f0: 0.60, f1: 0.67, kind: 'num', main: () => '60 MPH COMMON', sub: 'WIND ON THE POINT', col: ORG },
  { sec: 6, f0: 0.68, f1: 0.75, kind: 'num', main: () => '133 MPH RECORDED', sub: 'THE HIGHEST EVER', col: '#ffffff' },
  { sec: 6, f0: 0.78, f1: 0.90, kind: 'quote', txt: '"No work. Fog in. Asst. complaining off doing too much work."', src: '14 JUN 1888' },
  { sec: 7, f0: 0.22, f1: 0.40, kind: 'num', main: () => 'ABOUT 24 FEET', sub: 'GREATEST DISPLACEMENT IN THE AREA — NPS', col: ORG },
  { sec: 7, f0: 0.42, f1: 0.53, kind: 'num', main: () => 'ONLY DAMAGE: LENS OFF ITS TRACKS', sub: 'THE TOWER HELD', col: '#ffffff' },
  { sec: 7, f0: 0.55, f1: 0.61, kind: 'small', txt: 'HOW IS NOT RECORDED' },
  { sec: 7, f0: 0.63, f1: 0.80, kind: 'num', main: () => 'ONLY 13 MINUTES OFFLINE', sub: 'AFTER THE GROUND MOVED 24 FEET', col: ORG },
  { sec: 8, f0: 0.17, f1: 0.34, kind: 'num', main: () => '35 YEARS AT ROBBINS REEF', sub: 'RETIRED 1919, AGED 73', col: ORG },
  { sec: 8, f0: 0.44, f1: 0.58, kind: 'num', main: () => 'WOUND EVERY 3 HOURS', sub: 'RATED FOR 5', col: '#ffffff' },
  { sec: 8, f0: 0.60, f1: 0.76, kind: 'quote', txt: '"So as to take no chances."', src: 'KATE WALKER — NEW YORK TIMES' },
  { sec: 8, f0: 0.80, f1: 0.94, kind: 'num', main: () => '≈ 50 RESCUES', sub: 'SHE ESTIMATED', col: ORG },
  { sec: 9, f0: 0.55, f1: 0.75, kind: 'num', main: () => 'ONE FLASH EVERY 5 SECONDS', sub: 'A PROMISE, KEPT BY HAND', col: ORG },
];
function drawNum(ctx, n, a, t, t0, t1) {
  const p = clamp((t - t0) / Math.max(0.1, t1 - t0), 0, 1);
  ctx.font = 'bold 92px CapFont'; const mw = ctx.measureText(n.main(p)).width;
  label(ctx, 'num' + n.sec + n.f0, n.main(p), 80, 150, Math.min(92, Math.floor(92 * 1240 / Math.max(1, mw))), n.col, a, t);
  ctx.font = 'bold 40px CapFont'; const sw = ctx.measureText(n.sub).width;
  label(ctx, 'numsub' + n.sec + n.f0, n.sub, 86, 240, Math.min(40, Math.floor(40 * 1000 / Math.max(1, sw))), PALE, a, t);
  if (n.tag) { ctx.font = 'bold 30px CapFont'; const tw = ctx.measureText(n.tag).width; label(ctx, 'numtag' + n.sec + n.f0, n.tag, 86, 292, Math.min(30, Math.floor(30 * 900 / Math.max(1, tw))), ORG, a, t); }
  if (n.bar) {
    const rem = 140 * (1 - p), hh = Math.floor(rem / 60), mm = Math.floor(rem % 60), ss = Math.floor((rem * 60) % 60);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,14,26,0.8)'; ctx.fillRect(84, 322, 380, 40); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(84, 322, 380, 40); ctx.fillStyle = ORG; ctx.fillRect(88, 326, 372 * (1 - p), 32); ctx.restore();
    claim('numbar' + n.sec, 84, 318, 380, 48, t);
    outlined(ctx, `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} TO THE FLOOR`, 480, 342, 26, PALE, 'left', a);
  }
}
const CMPS = [{ sec: 3, f0: 0.03, f1: 0.15, txt: 'COMPARISON — CAPE LOOKOUT, NORTH CAROLINA' }, { sec: 8, f0: 0.03, f1: 0.15, txt: 'COMPARISON — ROBBINS REEF, NEW YORK HARBOR' }];
function drawCmp(ctx, c, a, t) {
  ctx.font = 'bold 40px CapFont'; const w = ctx.measureText(c.txt).width;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,16,30,0.72)'; ctx.fillRect(72, 108, w + 44, 76); ctx.strokeStyle = ORG; ctx.lineWidth = 3; ctx.strokeRect(72, 108, w + 44, 76); ctx.restore();
  claim('cmp' + c.sec, 72, 100, w + 44, 92, t); outlined(ctx, c.txt, 94, 146, 40, '#ffd9a8', 'left', a);
}
function drawQuoteCard(ctx, c, a, t) {
  ctx.font = 'bold 50px CapFont'; const ls = wrap(ctx, c.txt, 1300);
  const bh = 66 + ls.length * 60 + 64, by = 380;
  ctx.save(); ctx.globalAlpha = a * 0.82; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(W / 2 - 740, by, 1480, bh); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 740, by, 1480, bh); ctx.restore();
  claim('qc' + c.sec + c.f0, W / 2 - 740, by - 8, 1480, bh + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, by + 62 + k * 60, 50, '#ffe9c4', 'center', a));
  outlined(ctx, '— ' + c.src, W / 2, by + bh - 30, 26, PALE, 'center', a * 0.9);
}
function drawQCard(ctx, c, a, t) {
  ctx.font = 'bold 96px CapFont'; const w0 = ctx.measureText(c.txt).width;
  label(ctx, 'q' + c.sec + c.f0, c.txt, W / 2, 470, Math.min(96, Math.floor(96 * 1400 / Math.max(1, w0))), '#ffd9a8', a, t, 'center');
}
function drawStamp(ctx, c, a, t) {
  ctx.save(); ctx.translate(W / 2, 440); ctx.rotate(-0.07);
  ctx.font = 'bold 150px CapFont'; ctx.textBaseline = 'middle'; const w0 = ctx.measureText(c.txt).width;
  ctx.globalAlpha = a; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,122,72,0.95)'; ctx.lineWidth = 12; ctx.strokeRect(-w0 / 2 - 44, -104, w0 + 88, 208);
  ctx.lineWidth = 16; ctx.strokeText(c.txt, 0, 0);
  ctx.fillStyle = 'rgba(255,138,92,0.5)'; ctx.fillText(c.txt, 0, 0);
  ctx.restore();
  claim('stamp' + c.sec, W / 2 - w0 / 2 - 110, 300, w0 + 220, 290, t);
}
function drawSmall(ctx, c, a, t) { label(ctx, 'small' + c.sec + c.f0, c.txt, 84, 160, 44, PALE, a, t); }
function drawLowerThird(ctx, a, t) {
  ctx.font = 'bold 26px CapFont';
  const ls = wrap(ctx, 'A REPRESENTATIVE DAY BASED ON OFFICIAL U.S. LIGHT-HOUSE BOARD INSTRUCTIONS AND SURVIVING STATION RECORDS, C. 1870–1905.', 1240);
  const bh = ls.length * 36 + 28, by = 884 - bh;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(90, by, 1290, bh); ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(90, by, 1290, bh); ctx.restore();
  claim('lthird', 90, by - 6, 1290, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 110, by + 30 + k * 36, 26, '#f2ecdc', 'left', a));
}
function drawQTimer(ctx, f, t) {
  const a = ramp(f, 0.42, 0.46) * (1 - ramp(f, 0.80, 0.84)); if (a < 0.02) return;
  const p = clamp((f - 0.44) / 0.36, 0, 1), mm = Math.floor(13 * p), ss = Math.floor(780 * p) % 60;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(1640, 806, 226, 90); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(1640, 806, 226, 90); ctx.restore();
  claim('qtimer', 1640, 798, 226, 106, t);
  outlined(ctx, 'THE LIGHT, DARK FOR', 1753, 826, 22, PALE, 'center', a);
  outlined(ctx, `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 1753, 868, 44, '#ffd9a8', 'center', a);
}
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.font = 'bold 84px CapFont';
  const ls = wrap(ctx, 'WHAT DID A LIGHTHOUSE KEEPER ACTUALLY DO ALL DAY?', 1500);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 96 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 96, 84, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'POINT REYES · 1888', W / 2, y0 + ls.length * 96 + 28, 40, ORG, a, t, 'center');
}
function drawColdOpen(ctx, t) {
  ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
  if (t > 0.3) {
    const a = 1 - ramp(t, 0.3, 1.0), fx = lerp(-300, W + 300, ramp(t, 0.3, 0.95));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(fx - 260, 0, fx + 260, 0);
    g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(0.5, `rgba(255,170,70,${0.55 * a})`); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}
function overlays(ctx, t) {
  if (t < 1.2) return;
  const sec = sceneAt(t), span = AE(sec) - AS(sec), f = clamp((t - AS(sec)) / span, 0, 1);
  drawTitleCard(ctx, t);
  const endCard = sec === 9 && f > 0.86;
  const ca = endCard ? 1 - ramp(f, 0.86, 0.92) : t < 2.2 ? ramp(t, 1.6, 2.2) : 1;
  if (ca > 0.02) drawClock24(ctx, 1690, 205, 84, sec === 9 ? f : CLOCK_PROG[sec], CLOCK_LBL[sec], ca, t);
  for (const c of CMPS) { const a = bump(t, AS(c.sec) + c.f0 * (AE(c.sec) - AS(c.sec)), AS(c.sec) + c.f1 * (AE(c.sec) - AS(c.sec)), 0.35); if (a > 0.02) drawCmp(ctx, c, a, t); }
  for (const c of CARDS) {
    if (c.sec !== sec) continue;
    const t0 = AS(sec) + c.f0 * span, t1 = AS(sec) + c.f1 * span, a = bump(t, t0, t1, Math.min(0.35, (t1 - t0) * 0.3));
    if (a < 0.02) continue;
    if (c.kind === 'num') drawNum(ctx, c, a, t, t0, t1);
    else if (c.kind === 'quote') drawQuoteCard(ctx, c, a, t);
    else if (c.kind === 'q') drawQCard(ctx, c, a, t);
    else if (c.kind === 'stamp') drawStamp(ctx, c, a, t);
    else drawSmall(ctx, c, a, t);
  }
  if (sec === 1) { const a = bump(t, AS(1) + 0.42 * span, AS(1) + 0.58 * span, 0.4); if (a > 0.02) drawLowerThird(ctx, a, t); }
  if (sec === 6) { const ra = bump(t, AS(6) + 36.5 / 56 * span, AS(6) + 43 / 56 * span, 0.5); if (ra > 0.02) label(ctx, 'recon', 'RECONSTRUCTION', 1840, 850, 30, PALE, ra, t, 'right'); }
  if (sec === 7) {
    drawQTimer(ctx, f, t);
    const pa = bump(t, AS(7) + 0.58 * span, AS(7) + 0.72 * span, 0.4); if (pa > 0.02) label(ctx, 'prob', 'PROBABLY', 250, 800, 34, PALE, pa, t);
  }
}

// ── sky (exterior sections) ──
function drawSky(ctx, cam, t) {
  const L = layer(cam, 0.2), hy = clamp(L.sy(-340), 60, H + 200), sk = skyAt(t), night = nightAmt(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, sk.top); g.addColorStop(1, sk.bot); ctx.fillStyle = g; } else ctx.fillStyle = sk.bot;
  ctx.fillRect(0, 0, W, hy);
  stars(ctx, t, hy, night);
  const sec = sceneAt(t), f = clamp((t - AS(sec)) / (AE(sec) - AS(sec)), 0, 1);
  let glitX = null;
  if (sec === 1) { const u = 0.06 + 0.34 * f; drawSun(ctx, t, hy, u, 0); glitX = W * (0.14 + 0.72 * u); }
  if (sec === 5) { const u = 0.46 - 0.32 * f; drawSun(ctx, t, hy, u, 1); glitX = W * (0.14 + 0.72 * u); }
  if (sec === 9 && f > 0.35) { const u = 0.1 + 0.24 * clamp((f - 0.35) / 0.5, 0, 1); drawSun(ctx, t, hy, u, 0); glitX = W * (0.14 + 0.72 * u); }
  if (night > 0.15) drawMoon(ctx, t, hy, 0.75);
  drawClouds(ctx, t, hy, night);
  drawSea(ctx, t, hy, night, glitX);
  return hy;
}
function gulls(ctx, t, hy, n) {
  for (let i = 0; i < (n || 3); i++) {
    const gx = ((hash(i + 40) * W + t * (40 + 30 * hash(i))) % (W + 300)) - 150, gy = (hy || 500) - 140 - 120 * hash(i + 3) + 20 * Math.sin(t * 1.7 + i), fl = Math.sin(t * 9 + i * 2) * 12;
    ctx.strokeStyle = 'rgba(25,30,45,0.7)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx - 16, gy - fl); ctx.quadraticCurveTo(gx, gy + 6, gx, gy); ctx.quadraticCurveTo(gx, gy + 6, gx + 16, gy - fl); ctx.stroke();
  }
}
function drawKeeperMain(ctx, cam, t, opt) {
  const k = kpos(t); if (!k.vis) return;
  const L = layer(cam, 1), sp = kspeed(t), F = keeperFace(t);
  return drawPerson(ctx, L, { x: k.x, y: k.y, pose: keeperPose(t), face: F, o: keeperPal(t), t, speed: Math.abs(sp), vx: sp, gaitPh: gaitPhAt(GP, t), tremble: 0, sweat: 0, seed: 5, alpha: opt && opt.alpha });
}

// ── S1: the clockwork room, 2 a.m. ──
function drawGear(ctx, x, y, r, teeth, ang, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col;
  for (let i = 0; i < teeth; i++) { const a = i * 6.283 / teeth; ctx.save(); ctx.rotate(a); ctx.fillRect(r - 4, -7, 16, 14); ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#141824'; ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawS1(ctx, cam, t) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, { f } = shotAt(t);
  let g = vgrad(ctx, Y(-980), Y(0), ['#3c4157', '#2a2f42', '#1c202f'], '#2c3144'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Math.max(0, Y(0)));
  ctx.fillStyle = 'rgba(255,220,170,0.04)'; ctx.fillRect(0, Y(-980), W, 200 * z);
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#4a4034', '#2c241b', '#17110c'], '#332a20'); ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(18,12,8,0.55)'; ctx.lineWidth = 2;
  for (let x = -2200; x < 4000; x += 160) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x - 70), Y(0) + 300 * z); ctx.stroke(); }
  ctx.fillStyle = 'rgba(120,100,70,0.14)'; ctx.fillRect(0, Y(0), W, 26 * z);
  // window with night + faint beam glimpse
  ctx.fillStyle = '#0d1526'; ctx.fillRect(S(1180), Y(-760), 220 * z, 380 * z);
  ctx.fillStyle = 'rgba(190,210,240,0.14)'; ctx.fillRect(S(1180), Y(-760), 220 * z, 120 * z);
  ctx.strokeStyle = '#1f2434'; ctx.lineWidth = Math.max(2, 8 * z); ctx.strokeRect(S(1180), Y(-760), 220 * z, 380 * z);
  ctx.beginPath(); ctx.moveTo(S(1290), Y(-760)); ctx.lineTo(S(1290), Y(-380)); ctx.stroke();
  // wall diagram poster
  ctx.fillStyle = '#cfc4a8'; ctx.fillRect(S(320), Y(-700), 210 * z, 300 * z); ctx.strokeStyle = '#4a3d28'; ctx.lineWidth = Math.max(2, 7 * z); ctx.strokeRect(S(320), Y(-700), 210 * z, 300 * z);
  ctx.strokeStyle = '#5a4a30'; ctx.lineWidth = Math.max(1.5, 3 * z);
  ctx.beginPath(); ctx.moveTo(S(352), Y(-440)); ctx.lineTo(S(388), Y(-660)); ctx.lineTo(S(462), Y(-660)); ctx.lineTo(S(498), Y(-440)); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(S(425), Y(-560), 34 * z, 92 * z, 0, 0, 6.283); ctx.stroke();
  // weight shaft + rope + weight
  ctx.fillStyle = '#191d2b'; ctx.fillRect(S(737), Y(-880), 46 * z, 640 * z);
  ctx.strokeStyle = '#232838'; ctx.lineWidth = Math.max(1, 3 * z); ctx.beginPath(); ctx.moveTo(S(760), Y(-880)); ctx.lineTo(S(760), Y(-240)); ctx.stroke();
  const yW = f < 0.52 ? -300 - 60 * (0.5 + 0.5 * Math.sin(f * 30)) : lerp(-360, -830, ramp(f, 0.52, 0.78));
  ctx.fillStyle = '#3d4356'; ctx.beginPath(); ctx.moveTo(S(742), Y(yW)); ctx.lineTo(S(778), Y(yW)); ctx.lineTo(S(770), Y(yW + 110)); ctx.lineTo(S(750), Y(yW + 110)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2f40'; ctx.fillRect(S(748), Y(yW - 8), 24 * z, 12 * z);
  ctx.strokeStyle = '#4a412f'; ctx.lineWidth = Math.max(1.5, 3.4 * z); ctx.beginPath(); ctx.moveTo(S(760), Y(yW)); ctx.lineTo(S(760), Y(-880)); ctx.lineTo(S(950), Y(-880)); ctx.stroke();
  // gears + drum + crank
  const gr = f > 0.52 ? t * 2.2 : t * 0.5;
  drawGear(ctx, S(1060), Y(-420), 62 * z, 12, gr, '#4d5568'); drawGear(ctx, S(1160), Y(-330), 44 * z, 10, -gr * 1.5, '#454c5e');
  ctx.fillStyle = '#3a4050'; ctx.fillRect(S(902), Y(-330), 96 * z, 90 * z);
  ctx.save(); ctx.translate(S(950), Y(-260)); ctx.rotate(f > 0.52 ? (f - 0.52) * 44 : t * 0.25);
  ctx.fillStyle = '#5a5142'; ctx.beginPath(); ctx.arc(0, 0, 55 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#2c261d'; ctx.lineWidth = Math.max(2, 9 * z); for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * 2.094); ctx.beginPath(); ctx.moveTo(-52 * z, 0); ctx.lineTo(52 * z, 0); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = '#7d6f52'; ctx.beginPath(); ctx.arc(55 * z, 0, 13 * z, 0, 6.283); ctx.fill(); ctx.restore();
  // bed (left)
  ctx.fillStyle = '#3a2c20'; ctx.fillRect(S(-820), Y(-160), 250 * z, 26 * z); ctx.fillRect(S(-820), Y(-160), 18 * z, 160 * z); ctx.fillRect(S(-590), Y(-160), 18 * z, 160 * z);
  ctx.fillStyle = '#5a5f72'; ctx.fillRect(S(-800), Y(-190), 214 * z, 34 * z);
  ctx.fillStyle = '#8a8468'; ctx.fillRect(S(-806), Y(-214), 70 * z, 28 * z);
  // small oil lamp
  ctx.fillStyle = '#4c4438'; ctx.fillRect(S(1345), Y(-160), 44 * z, 34 * z); ctx.fillRect(S(1360), Y(-215), 14 * z, 55 * z);
  drawFire(ctx, L, 1367, -225, 0.55, t, 0.22);
  if (DEEP) glow(ctx, S(1367), Y(-230), 120 * z, '255,190,110', 0.24);
  drawKeeperMain(ctx, cam, t);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.26 : 0.12})`; ctx.fillRect(0, 0, W, H);
}

// ── S2: dawn walk to the tower ──
function drawSc2(ctx, cam, t) {
  const hy = drawSky(ctx, cam, t);
  drawTower(ctx, cam, t);
  drawGround(ctx, cam, t);
  drawStationG(ctx, cam, t, wind(t), 0.3);
  const k = kpos(t), L = layer(cam, 1), ph = gaitPhAt(GP, t);
  if (k.vis && shotAt(t).shot === 0) {
    figure(ctx, L, k.x - 170, 0, PALS.grey2, poseAt([[0, 'walk', {}]], 0), { psi: 0, blink: blinkAmt(t), gx: 0.9 }, t, { speed: 80, vx: 80, gaitPh: ph - 2.1 });
    figure(ctx, L, k.x - 330, 0, PALS.tunic, poseAt([[0, 'walk', {}]], 0), { psi: 0, blink: blinkAmt(t), gx: 0.9 }, t, { speed: 80, vx: 80, gaitPh: ph - 4.2 });
  }
  drawKeeperMain(ctx, cam, t);
  fogLayer(ctx, cam, t, FOGF[0]); windStreaks(ctx, t, wind(t) * 0.4); gulls(ctx, t, hy, 3);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.16 : 0.1})`; ctx.fillRect(0, 0, W, H);
}

// ── Fresnel lens drum (brass frame, prism rings, sweeping bright panel) ──
function drawLens(ctx, cam, t, lit) {
  const L = layer(cam, 1), X = 480, z = L.zl, S = L.sx, Y = L.sy;
  if (S(X - 340) > W || S(X + 340) < 0) return;
  const yTop = -560, yBot = -146, h = yBot - yTop, R = 195, NP = 8, PR = 7;
  const rot = beamAng(t) * 0.5;
  ctx.fillStyle = vgrad(ctx, Y(-150), Y(0), ['#4a5062', '#2c3240'], '#3a4050'); ctx.fillRect(S(X - 90), Y(-150), 180 * z, 150 * z);
  ctx.fillStyle = '#232837'; ctx.fillRect(S(X - 112), Y(-164), 224 * z, 18 * z);
  ctx.fillStyle = '#8f9aad'; ctx.fillRect(S(X - 30), Y(-440), 60 * z, 280 * z);
  if (DEEP) glow(ctx, S(X), Y((yTop + yBot) / 2), 540 * z, '255,205,125', 0.10 + 0.24 * (lit || 0));
  for (let i = 0; i < NP; i++) {
    const a = rot + i * 6.283 / NP, c = Math.cos(a); if (c < -0.25) continue;
    const px = X + Math.sin(a) * R * 0.92, pw = (30 + 40 * Math.max(0, c)) * (c > 0 ? 1 : 0.55);
    const hot = 0.22 + 0.78 * Math.pow(Math.max(0, c), 3);
    for (let q = 0; q < PR; q++) {
      const qy = yTop + 8 + (q + 0.5) * (h - 16) / PR, qh = (h - 16) / PR;
      const glass = DEEP ? hgrad(ctx, S(px - pw), S(px + pw), [`rgba(150,190,230,${0.10 + 0.12 * hot})`, `rgba(235,248,255,${0.30 + 0.45 * hot})`, `rgba(150,190,230,${0.10 + 0.12 * hot})`], `rgba(200,228,250,${0.24 + 0.3 * hot})`) : `rgba(205,232,252,${0.30 + 0.42 * hot})`;
      ctx.fillStyle = glass; ctx.beginPath(); ctx.ellipse(S(px), Y(qy), pw * z, qh * 0.62 * z, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = `rgba(240,250,255,${0.26 + 0.4 * hot})`; ctx.lineWidth = Math.max(1, 2 * z); ctx.stroke();
    }
  }
  for (let i = 0; i <= NP; i++) {
    const a = rot + i * 6.283 / NP, c = Math.cos(a); if (c < -0.3) continue;
    const px = X + Math.sin(a) * R * 0.98, w = Math.max(3, 7 * Math.max(0.25, c));
    ctx.fillStyle = '#8a6a2c'; ctx.fillRect(S(px - w), Y(yTop), 2 * w * z, h * z);
    ctx.fillStyle = '#c9a44a'; ctx.fillRect(S(px - w), Y(yTop), Math.max(1, w * 0.4) * z, h * z);
  }
  for (const ry of [yTop, yBot]) { ctx.fillStyle = '#8a6a2c'; ctx.fillRect(S(X - R - 14), Y(ry - 8), (2 * R + 28) * z, 16 * z); ctx.fillStyle = '#c9a44a'; ctx.fillRect(S(X - R - 14), Y(ry - 8), (2 * R + 28) * z, 4 * z); }
  const gk = 0.5 + 0.5 * Math.sin(beamAng(t));
  ctx.fillStyle = `rgba(255,240,190,${0.14 * gk * (lit || 0)})`; ctx.fillRect(S(X - R), Y(yTop), 2 * R * z, h * z);
  if (lit > 0.02) { drawFire(ctx, L, X, -430, 0.8 * lit, t, 0.85); if (DEEP) glow(ctx, S(X), Y(-400), 460 * z, '255,200,120', 0.32 * lit); }
}

// ── S3 / S8: inside the lantern room ──
function drawLantern(ctx, cam, t, st) {
  drawSky(ctx, cam, t);
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, sec = sceneAt(t);
  let g = vgrad(ctx, Y(0), Y(280), ['#4a4033', '#2e261d', '#1a140e'], '#3a3128'); ctx.fillStyle = g; ctx.fillRect(0, Math.max(0, Y(0)), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(210,225,245,0.16)'; ctx.lineWidth = Math.max(1, 4 * z);
  for (let x = -2400; x < 4200; x += 300) { ctx.beginPath(); ctx.moveTo(S(x), 0); ctx.lineTo(S(x), Y(0)); ctx.stroke(); }
  for (const wy of [-640, -150]) { ctx.fillStyle = 'rgba(140,150,170,0.32)'; ctx.fillRect(0, Y(wy), W, Math.max(2, 10 * z)); }
  drawLens(ctx, cam, t, LIT(t));
  drawKeeperMain(ctx, cam, t);
  if (sec === 7) {
    const { shot, ft } = st;
    if (shot === 2 && ft < 0.2) { const a = 1 - ft / 0.2; ctx.strokeStyle = `rgba(240,250,255,${0.75 * a})`; ctx.lineWidth = 4; ctx.beginPath(); let cx = S(-340), cy = 0; ctx.moveTo(cx, cy); for (let k = 1; k < 7; k++) { cx += 24 * ((k % 2) ? 1 : -1); cy += 150; ctx.lineTo(cx, cy); } ctx.stroke(); }
    if (shot >= 1) { ctx.fillStyle = 'rgba(180,190,205,0.5)'; for (let i = 0; i < 12; i++) { const dy = ((t * 130 + i * 97) % 700); ctx.fillRect(S(200 + hash(i) * 500), dy * z, 3, 5); } }
  }
  fogLayer(ctx, cam, t, { p: 1, y: -120, h: 120, n: 6, sp: 20, rx0: 260, rx1: 320, sq: 0.2, a: 0.22, c: '170,188,214', seed: 9 });
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.2 : 0.12})`; ctx.fillRect(0, 0, W, H);
}

// ── S4: Cape Lookout — 216 steps (cutaway) ──
function drawTowerCL(ctx, cam, t) {
  const L = layer(cam, 1), z = L.zl, S = L.sx, Y = L.sy, X = -300, h = 1560, bw = 170, tw = 118;
  if (S(X + bw + 80) < 0 || S(X - bw - 80) > W) return;
  ctx.save(); ctx.globalAlpha = clamp(1 - 0.6 * fogD(t), 0.3, 1);
  let f = '#8d5a44'; if (DEEP) { const g = ctx.createLinearGradient(S(X - bw), 0, S(X + bw), 0); g.addColorStop(0, '#c98d6f'); g.addColorStop(0.55, '#9c6650'); g.addColorStop(1, '#54301f'); f = g; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(S(X - bw), Y(0)); ctx.lineTo(S(X + bw), Y(0)); ctx.lineTo(S(X + tw), Y(-h)); ctx.lineTo(S(X - tw), Y(-h)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(45,20,10,0.3)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let k = 1; k < 30; k++) { const wy = -k * 52, hw = lerp(bw, tw, k * 52 / h); ctx.moveTo(S(X - hw), Y(wy)); ctx.lineTo(S(X + hw), Y(wy)); } ctx.stroke();
  ctx.fillStyle = '#17181f'; for (const [wy, hh] of [[-320, 200], [-900, 200]]) { const hw = lerp(bw, tw, -wy / h); ctx.beginPath(); ctx.moveTo(S(X - hw * 0.9), Y(wy)); ctx.lineTo(S(X + hw * 0.9), Y(wy)); ctx.lineTo(S(X), Y(wy - hh)); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#26202c'; ctx.fillRect(S(X - tw - 6), Y(-h - 14), (2 * tw + 12) * z, 18 * z);
  const ly0 = -h - 14, ly1 = -h - 150; ctx.fillStyle = `rgba(255,214,140,${0.4 * LIT(t) * 0 + 0.25})`; ctx.fillRect(S(X - 70), Y(ly1), 140 * z, (ly0 - ly1) * z);
  ctx.fillStyle = '#31202a'; ctx.beginPath(); ctx.moveTo(S(X - 84), Y(ly1)); ctx.lineTo(S(X + 84), Y(ly1)); ctx.quadraticCurveTo(S(X), Y(ly1 - 90), S(X), Y(ly1 - 78)); ctx.quadraticCurveTo(S(X), Y(ly1 - 90), S(X - 84), Y(ly1)); ctx.fill();
  ctx.restore();
}
function drawCutaway(ctx, cam, t, st) {
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, X = -310;
  ctx.fillStyle = '#6b4a38'; ctx.fillRect(S(X - 170), Y(-1560), 340 * z, 1560 * z);
  ctx.fillStyle = DEEP ? '#e8dccb' : '#d8cbb8'; ctx.fillRect(S(X - 130), Y(-1540), 260 * z, 1520 * z);
  ctx.strokeStyle = 'rgba(90,60,40,0.4)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let wy = -1540; wy < -60; wy += 110) { ctx.moveTo(S(X - 130), Y(wy)); ctx.lineTo(S(X + 130), Y(wy)); } ctx.stroke();
  ctx.fillStyle = '#5a3d2c'; ctx.fillRect(S(X - 12), Y(-1540), 24 * z, 1520 * z);
  const i0 = Math.max(0, Math.floor((L._yTop = cam.y - H / z / 2 - 100) / -6.8) - 10), i1 = Math.min(214, i0 + Math.ceil(H / z / 6.8) + 40);
  for (let i = i0; i < i1; i++) {
    const ang = i * 0.55, sy = -i * 6.8, sx = X + Math.cos(ang) * 92, sw = 34 + 26 * Math.sin(ang);
    const k = (ang % 6.283) / 6.283;
    ctx.fillStyle = k < 0.5 ? '#8a6242' : '#6e4c32'; ctx.fillRect(S(sx - sw / 2), Y(sy - 7), sw * z, 7 * z);
  }
  ctx.strokeStyle = '#4a412f'; ctx.lineWidth = Math.max(2, 6 * z); ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = i0; i < i1; i += 2) { const ang = i * 0.55, sy = -i * 6.8 - 66, sx = X + Math.cos(ang) * 132; i === i0 ? ctx.moveTo(S(sx), Y(sy)) : ctx.lineTo(S(sx), Y(sy)); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(74,65,47,0.7)'; ctx.lineWidth = Math.max(1.5, 3.4 * z); ctx.beginPath();
  for (let i = i0; i < i1; i += 6) { const ang = i * 0.55, sy = -i * 6.8, sx = X + Math.cos(ang) * 112; ctx.moveTo(S(sx), Y(sy)); ctx.lineTo(S(X + Math.cos(ang) * 132), Y(sy - 66)); }
  ctx.stroke();
  for (let i = Math.max(0, Math.ceil(i0 / 54) * 54); i < i1; i += 54) {
    const ang = i * 0.55, sy = -i * 6.8, side = Math.cos(ang) > 0 ? 1 : -1;
    ctx.fillStyle = 'rgba(255,236,190,0.45)'; ctx.fillRect(S(X + side * 96), Y(sy - 130), 36 * z, 92 * z);
    ctx.strokeStyle = '#5a3d2c'; ctx.lineWidth = Math.max(1.5, 4 * z); ctx.strokeRect(S(X + side * 96), Y(sy - 130), 36 * z, 92 * z);
    if (DEEP) glow(ctx, S(X + side * 114), Y(sy - 84), 110 * z, '255,230,170', 0.2);
  }
  ctx.fillStyle = '#3a2a20'; ctx.fillRect(S(X - 176), Y(-1568), 352 * z, 20 * z);
  ctx.fillStyle = '#2b2e3d'; ctx.fillRect(S(X - 150), Y(-1568), 300 * z, 10 * z);
  ctx.fillStyle = '#2b2e3d'; ctx.fillRect(S(X - 96), Y(-1780), 192 * z, 212 * z);
  const pulse = 0.5 + 0.5 * Math.cos(beamAng(t));
  ctx.fillStyle = `rgb(${200 + 55 * pulse | 0},${160 + 60 * pulse | 0},${80 + 40 * pulse | 0})`; ctx.fillRect(S(X - 78), Y(-1762), 156 * z, 176 * z);
  ctx.strokeStyle = '#20222f'; ctx.lineWidth = Math.max(2, 5 * z); ctx.strokeRect(S(X - 78), Y(-1762), 156 * z, 176 * z); ctx.beginPath(); for (const dx of [-39, 0, 39]) { ctx.moveTo(S(X + dx), Y(-1762)); ctx.lineTo(S(X + dx), Y(-1586)); } ctx.stroke();
  ctx.fillStyle = '#5b2530'; ctx.beginPath(); ctx.moveTo(S(X - 88), Y(-1780)); ctx.lineTo(S(X + 88), Y(-1780)); ctx.quadraticCurveTo(S(X), Y(-1856), S(X), Y(-1848)); ctx.quadraticCurveTo(S(X), Y(-1856), S(X - 88), Y(-1780)); ctx.fill();
  if (DEEP) glow(ctx, S(X), Y(-1674), 240 * z, '255,220,150', 0.22 + 0.2 * pulse);
  if (st.shot >= 3) {
    const cu = ramp(st.ft, 0.15, 0.95), cy2 = lerp(-80, -1300, cu);
    ctx.strokeStyle = '#4a412f'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.moveTo(S(X + 120), Y(cy2 - 60)); ctx.lineTo(S(X + 120), Y(-1560)); ctx.stroke();
    for (const dx of [-40, 40]) { ctx.fillStyle = '#31435f'; ctx.beginPath(); ctx.ellipse(S(X + 120 + dx), Y(cy2 - 20), 26 * z, 34 * z, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#1d2a3d'; ctx.lineWidth = Math.max(1, 2.4 * z); ctx.stroke(); ctx.fillStyle = '#c9a44a'; ctx.fillRect(S(X + 120 + dx - 10), Y(cy2 - 58), 20 * z, 12 * z); }
    ctx.fillStyle = '#5a3d2c'; ctx.fillRect(S(X + 96), Y(-60), 48 * z, 60 * z);
  }
}
function drawSc4(ctx, cam, t, st) {
  const { shot } = st;
  if (shot === 0) {
    drawSky(ctx, cam, t);
    const L = layer(cam, 1), y = L.sy(0);
    if (y < H) { ctx.fillStyle = DEEP ? '#3f5340' : '#37502f'; ctx.fillRect(0, y, W, H - y); }
    drawTowerCL(ctx, cam, t); drawShip(ctx, L.sx(-900), L.sy(-250), 0.8, t, 0); gulls(ctx, t, L.sy(-340), 4);
    ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.14 : 0.1})`; ctx.fillRect(0, 0, W, H);
    return;
  }
  if (shot === 5) {
    let g = vgrad(ctx, 0, H, ['#3c4157', '#2a2f42', '#1c202f'], '#2c3144'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl;
    ctx.fillStyle = vgrad(ctx, Y(-900), Y(0), ['#444a60', '#31364a', '#232839'], '#2c3144'); ctx.fillRect(0, 0, W, Math.max(0, Y(0)));
    ctx.strokeStyle = 'rgba(16,20,32,0.5)'; ctx.lineWidth = Math.max(1, 2.4 * z);
    for (let x = -2200; x < 4000; x += 150) { ctx.beginPath(); ctx.moveTo(S(x), Y(-900)); ctx.lineTo(S(x - 60), Y(0)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,214,150,0.05)'; ctx.fillRect(0, Y(-900), W, 90 * z);
    ctx.fillStyle = '#0e1626'; ctx.fillRect(S(-310), Y(-780), 260 * z, 420 * z);
    ctx.fillStyle = 'rgba(255,190,120,0.30)'; ctx.fillRect(S(-298), Y(-700), 236 * z, 330 * z);
    if (DEEP) glow(ctx, S(-180), Y(-560), 300 * z, '255,190,120', 0.30);
    ctx.strokeStyle = '#242c40'; ctx.lineWidth = Math.max(2, 9 * z); ctx.strokeRect(S(-310), Y(-780), 260 * z, 420 * z);
    ctx.beginPath(); ctx.moveTo(S(-180), Y(-780)); ctx.lineTo(S(-180), Y(-360)); ctx.stroke();
    ctx.fillStyle = '#4c3a26'; ctx.fillRect(S(950), Y(-430), 220 * z, 14 * z);
    ctx.fillStyle = '#31435f'; for (const dx of [0, 60]) { ctx.beginPath(); ctx.ellipse(S(990 + dx), Y(-462), 24 * z, 30 * z, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#1d2a3d'; ctx.lineWidth = Math.max(1, 2 * z); ctx.stroke(); ctx.fillStyle = '#c9a44a'; ctx.fillRect(S(980 + dx), Y(-500), 20 * z, 11 * z); ctx.fillStyle = '#31435f'; }
    ctx.strokeStyle = '#3a3226'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.moveTo(S(1240), Y(-900)); ctx.lineTo(S(1240), Y(-700)); ctx.stroke();
    ctx.fillStyle = '#6b7380'; ctx.beginPath(); ctx.moveTo(S(1218), Y(-700)); ctx.lineTo(S(1262), Y(-700)); ctx.lineTo(S(1256), Y(-560)); ctx.lineTo(S(1224), Y(-560)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a4152'; ctx.fillRect(0, Y(-360), W, Math.max(0, Y(0) - Y(-360)));
    ctx.fillStyle = 'rgba(122,132,156,0.5)'; ctx.fillRect(0, Y(-366), W, 7 * z);
    ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#4a4034', '#2c241b'], '#332a20'); ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
    ctx.strokeStyle = 'rgba(18,12,8,0.55)'; ctx.lineWidth = 2;
    for (let x = -2200; x < 4000; x += 160) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x - 70), Y(0) + 300 * z); ctx.stroke(); }
    ctx.fillStyle = 'rgba(120,100,70,0.14)'; ctx.fillRect(0, Y(0), W, 26 * z);
    ctx.fillStyle = '#4c3a26'; ctx.fillRect(S(300), Y(-170), 300 * z, 22 * z); ctx.fillRect(S(320), Y(-148), 20 * z, 148 * z); ctx.fillRect(S(560), Y(-148), 20 * z, 148 * z);
    ctx.fillStyle = '#e4dcbc'; ctx.save(); ctx.translate(S(450), Y(-172)); ctx.rotate(-0.06); ctx.fillRect(-90 * z, -8 * z, 180 * z, 16 * z); ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 2; ctx.strokeRect(-90 * z, -8 * z, 180 * z, 16 * z); ctx.restore();
    ctx.strokeStyle = '#2a2118'; ctx.lineWidth = Math.max(2, 4 * z); ctx.beginPath(); ctx.moveTo(S(430), Y(-180)); ctx.quadraticCurveTo(S(470), Y(-196), S(505), Y(-184)); ctx.stroke();
    ctx.fillStyle = '#4c4438'; ctx.fillRect(S(660), Y(-160), 44 * z, 34 * z); drawFire(ctx, L, 682, -215, 0.5, t, 0.2);
    if (DEEP) glow(ctx, S(682), Y(-220), 170 * z, '255,190,110', 0.26);
    ctx.fillStyle = '#31435f'; ctx.beginPath(); ctx.ellipse(S(880), Y(-190), 26 * z, 32 * z, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#1d2a3d'; ctx.lineWidth = Math.max(1, 2.4 * z); ctx.stroke(); ctx.fillStyle = '#c9a44a'; ctx.fillRect(S(870), Y(-228), 20 * z, 12 * z);
    drawKeeperMain(ctx, cam, t);
    ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.24 : 0.12})`; ctx.fillRect(0, 0, W, H);
    return;
  }
  drawCutaway(ctx, cam, t, st);
  drawKeeperMain(ctx, cam, t);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.2 : 0.12})`; ctx.fillRect(0, 0, W, H);
}

// ── S5: the afternoon jobs ──
function drawSc5(ctx, cam, t, st) {
  const hy = drawSky(ctx, cam, t), L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, { shot, ft } = st;
  drawGround(ctx, cam, t);
  drawStationG(ctx, cam, t, wind(t), 0.25);
  if (shot === 0) { ctx.fillStyle = '#4c3a26'; ctx.fillRect(S(SX - 260), Y(-120), 260 * z, 20 * z); ctx.fillRect(S(SX - 250), Y(-100), 16 * z, 100 * z); ctx.fillRect(S(SX - 40), Y(-100), 16 * z, 100 * z); for (const dx of [0, 70, 140]) { ctx.fillStyle = '#31435f'; ctx.beginPath(); ctx.ellipse(S(SX - 240 + dx), Y(-160), 24 * z, 30 * z, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#c9a44a'; ctx.fillRect(S(SX - 250 + dx), Y(-196), 20 * z, 12 * z); } }
  if (shot === 1) { ctx.fillStyle = '#4c3a26'; ctx.fillRect(S(-180), Y(-160), 200 * z, 18 * z); ctx.fillRect(S(-168), Y(-142), 16 * z, 142 * z); ctx.fillRect(S(-24), Y(-142), 16 * z, 142 * z); ctx.fillStyle = '#e4dcbc'; ctx.save(); ctx.translate(S(-80), Y(-162)); ctx.rotate(-0.05); ctx.fillRect(-70 * z, -6 * z, 140 * z, 12 * z); ctx.restore(); }
  if (shot === 2) { ctx.save(); ctx.translate(S(SX + 60), Y(-90)); ctx.rotate(ft * 3); ctx.fillStyle = '#7d8288'; ctx.beginPath(); ctx.arc(0, 0, 62 * z, 0, 6.283); ctx.fill(); ctx.fillStyle = '#5d6268'; ctx.beginPath(); ctx.arc(0, 0, 16 * z, 0, 6.283); ctx.fill(); ctx.restore(); ctx.fillStyle = '#3a3f4a'; ctx.fillRect(S(SX + 40), Y(-70), 40 * z, 70 * z); }
  if (shot === 3) { ctx.fillStyle = '#8a6a2c'; ctx.beginPath(); ctx.arc(S(40), Y(-150), 44 * z, 0, 6.283); ctx.fill(); ctx.fillStyle = '#c9a44a'; ctx.beginPath(); ctx.arc(S(40), Y(-150), 44 * z, 0, 6.283); ctx.fill(); ctx.fillStyle = '#3a4050'; ctx.fillRect(S(24), Y(-120), 32 * z, 120 * z); }
  if (shot === 4) { ctx.fillStyle = '#ded9cc'; ctx.fillRect(S(SX + 540), Y(-360), 200 * z, 360 * z); ctx.fillStyle = '#7a7468'; ctx.fillRect(S(SX + 540), Y(-360), 200 * z, 16 * z); ctx.fillStyle = '#6b6455'; ctx.fillRect(S(SX + 560), Y(-380), 160 * z, 24 * z); ctx.fillStyle = '#9aa4ad'; ctx.beginPath(); ctx.ellipse(S(SX + 430), Y(-40), 34 * z, 22 * z, 0, 0, 6.283); ctx.fill(); }
  drawKeeperMain(ctx, cam, t);
  fogLayer(ctx, cam, t, FOGF[0]); windStreaks(ctx, t, wind(t) * 0.5); gulls(ctx, t, hy, 2);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.14 : 0.1})`; ctx.fillRect(0, 0, W, H);
}

// ── S7: dusk — lighting up ──
function drawSc7(ctx, cam, t, st) {
  const hy = drawSky(ctx, cam, t), L = layer(cam, 1), { shot, ft } = st;
  if (shot === 0 || shot === 3) { drawShip(ctx, L.sx(TWX - 700), L.sy(-260), 0.9, t, shot === 3 ? 1 : 0); drawShip(ctx, L.sx(TWX + 900), L.sy(-290), 0.7, t, 1); }
  drawGround(ctx, cam, t);
  drawTower(ctx, cam, t);
  drawStationG(ctx, cam, t, wind(t), 0.35);
  const ign = shot === 2 ? ramp(ft, 0.3, 0.55) : shot > 2 && shot !== 4 ? 1 : 0;
  if (shot === 1 || shot === 2 || shot === 5) {
    for (let i = -2; i <= 2; i++) { const px = TWX + i * 36, w = (i === 0 ? 30 : 22) * (1 - Math.abs(i) * 0.12);
      ctx.fillStyle = `rgba(225,242,255,${0.22 + 0.14 * ign})`; ctx.fillRect(L.sx(px - w), L.sy(-1440), 2 * w * L.zl, 140 * L.zl);
      ctx.strokeStyle = 'rgba(235,245,255,0.5)'; ctx.lineWidth = Math.max(1, 2 * L.zl); ctx.strokeRect(L.sx(px - w), L.sy(-1440), 2 * w * L.zl, 140 * L.zl); }
    ctx.fillStyle = '#8f9aad'; ctx.fillRect(L.sx(TWX - 26), L.sy(-1400), 52 * L.zl, 100 * L.zl);
    drawFire(ctx, L, TWX, -1385, 0.2 + 0.8 * ign, t, 0.9);
    if (DEEP && ign > 0.05) glow(ctx, L.sx(TWX), L.sy(-1380), 520 * L.zl, '255,190,110', 0.34 * ign);
    ctx.strokeStyle = 'rgba(255,236,180,0.5)'; ctx.lineWidth = Math.max(1.5, 3 * L.zl);
    ctx.beginPath(); ctx.moveTo(L.sx(TWX - 150), L.sy(-1262)); ctx.lineTo(L.sx(TWX + 150), L.sy(-1262)); ctx.stroke();
  }
  if (shot === 4) { ctx.fillStyle = '#3a4050'; ctx.fillRect(L.sx(TWX + 300), L.sy(-240), 90 * L.zl, 240 * L.zl); ctx.save(); ctx.translate(L.sx(TWX + 345), L.sy(-250)); ctx.rotate((t % 6) / 6 * 9); ctx.fillStyle = '#5a5142'; ctx.beginPath(); ctx.arc(0, 0, 34 * L.zl, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#2c261d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-30 * L.zl, 0); ctx.lineTo(30 * L.zl, 0); ctx.stroke(); ctx.restore(); }
  drawKeeperMain(ctx, cam, t);
  if (shot === 3) drawBeam(ctx, cam, t, 0.9 * ramp(ft, 0.1, 0.4));
  fogLayer(ctx, cam, t, FOGF[0]); windStreaks(ctx, t, wind(t)); gulls(ctx, t, hy, shot === 0 ? 3 : 1);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.18 : 0.1})`; ctx.fillRect(0, 0, W, H);
}

// ── S9: Robbins Reef — Kate's rock ──
function drawTowerRR(ctx, cam, t) {
  const L = layer(cam, 1), z = L.zl, S = L.sx, Y = L.sy, X = 480, base = -160, h = 640;
  if (S(X + 120) < 0 || S(X - 120) > W) return;
  let f = '#c9cdd4'; if (DEEP) { const g = ctx.createLinearGradient(S(X - 70), 0, S(X + 70), 0); g.addColorStop(0, '#eef1f4'); g.addColorStop(0.6, '#b9bec7'); g.addColorStop(1, '#6d727c'); f = g; }
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(S(X - 78), Y(base)); ctx.lineTo(S(X + 78), Y(base)); ctx.lineTo(S(X + 52), Y(base - h)); ctx.lineTo(S(X - 52), Y(base - h)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,45,60,0.25)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath();
  for (let k = 1; k < 12; k++) { const wy = base - k * 52, hw = lerp(78, 52, k / 12); ctx.moveTo(S(X - hw), Y(wy)); ctx.lineTo(S(X + hw), Y(wy)); } ctx.stroke();
  ctx.fillStyle = '#2b2e3d'; ctx.fillRect(S(X - 66), Y(base - h - 12), 132 * z, 16 * z);
  ctx.fillStyle = `rgb(${200 + 55 * (0.5 + 0.5 * Math.cos(beamAng(t))) | 0},${160 + 60 * (0.5 + 0.5 * Math.cos(beamAng(t))) | 0},110)`; ctx.fillRect(S(X - 44), Y(base - h - 120), 88 * z, 108 * z);
  ctx.strokeStyle = '#20222f'; ctx.lineWidth = Math.max(2, 4 * z); ctx.strokeRect(S(X - 44), Y(base - h - 120), 88 * z, 108 * z);
  ctx.fillStyle = '#5b2530'; ctx.beginPath(); ctx.moveTo(S(X - 52), Y(base - h - 120)); ctx.lineTo(S(X + 52), Y(base - h - 120)); ctx.quadraticCurveTo(S(X), Y(base - h - 200), S(X), Y(base - h - 190)); ctx.quadraticCurveTo(S(X), Y(base - h - 200), S(X - 52), Y(base - h - 120)); ctx.fill();
  if (DEEP) glow(ctx, S(X), Y(base - h - 70), 260 * z, '255,220,150', 0.3 * LIT(t));
}
function drawSc9(ctx, cam, t, st) {
  drawSky(ctx, cam, t);
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl, { shot } = st;
  const Lw = layer(cam, 0.4), wy = clamp(Lw.sy(-150), 30, H + 100);
  if (Y(-150) < H) { let g; if (DEEP) { g = ctx.createLinearGradient(0, Y(-150), 0, H); g.addColorStop(0, '#26405e'); g.addColorStop(1, '#0a1220'); ctx.fillStyle = g; } else ctx.fillStyle = '#16283f'; ctx.fillRect(0, Y(-150), W, H - Y(-150)); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,210,240,0.12)'; for (let r = 0; r < 10; r++) { const yy = Y(-150) + 10 + r * r * 4; if (yy > H) break; ctx.beginPath(); for (let x = 0; x <= W; x += 44) { const y2 = yy + Math.sin(x * 0.03 + t + r) * 2; x ? ctx.lineTo(x, y2) : ctx.moveTo(x, y2); } ctx.stroke(); } }
  ctx.fillStyle = vgrad(ctx, Y(-160), Y(0), ['#7a7d84', '#565a62', '#34373d'], '#5a5e66');
  ctx.beginPath(); ctx.moveTo(S(180), Y(-150)); ctx.quadraticCurveTo(S(300), Y(-230), S(430), Y(-186)); ctx.lineTo(S(430), Y(-160)); ctx.lineTo(S(620), Y(-160)); ctx.quadraticCurveTo(S(700), Y(-200), S(800), Y(-150)); ctx.lineTo(S(760), Y(40)); ctx.lineTo(S(220), Y(40)); ctx.closePath(); ctx.fill();
  drawTowerRR(ctx, cam, t);
  ctx.fillStyle = '#6b5a46'; ctx.fillRect(S(250), Y(-310), 170 * z, 150 * z);
  ctx.fillStyle = '#4a3a2c'; ctx.beginPath(); ctx.moveTo(S(238), Y(-310)); ctx.lineTo(S(432), Y(-310)); ctx.lineTo(S(335), Y(-392)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = LIT(t) > 0.5 ? '#ffd88a' : '#33404e'; ctx.fillRect(S(300), Y(-272), 34 * z, 40 * z);
  ctx.fillStyle = '#3a3226'; ctx.fillRect(S(620), Y(-420), 12 * z, 260 * z);
  ctx.strokeStyle = '#8a6a2c'; ctx.lineWidth = Math.max(2, 7 * z); ctx.beginPath(); ctx.arc(S(626), Y(-408), 26 * z, 0.3, 2.84); ctx.stroke();
  const kids = shot <= 1;
  if (kids) {
    figure(ctx, L, 545, -160, PALS.grey2, poseAt([[0, 'stand', { Rs: 50, Re: 30 }], [0.5, 'reachR', { Rs: 90, Re: -10 }], [1, 'stand', { Rs: 50, Re: 30 }]], (t * 0.8) % 1), { psi: 0, blink: blinkAmt(t), smile: 0.4 }, t, { f: 0.52, seed: 8 });
    figure(ctx, L, 585, -160, PALS.tunic, poseAt([[0, 'stand', {}], [0.5, 'reachR', { Rs: 80, Re: 0 }], [1, 'stand', {}]], (t * 0.8 + 0.4) % 1), { psi: 2, blink: blinkAmt(t), smile: 0.4 }, t, { f: 0.48, seed: 9 });
  }
  if (shot >= 3) {
    const bob = Math.sin(t * 1.4) * 5, bx = 880, by = -120 + bob;
    ctx.fillStyle = '#4a3524'; ctx.beginPath(); ctx.moveTo(S(bx - 90), S(0) * 0 + Y(by)); ctx.quadraticCurveTo(S(bx), Y(by + 34), S(bx + 90), Y(by - 6)); ctx.lineTo(S(bx + 82), Y(by + 8)); ctx.quadraticCurveTo(S(bx), Y(by + 40), S(bx - 84), Y(by + 10)); ctx.closePath(); ctx.fill();
    const kp = poseAt([[0, 'reachR', { Rs: 92, Re: -20 }], [0.5, 'reachR', { Rs: 70, Re: 10 }], [1, 'reachR', { Rs: 92, Re: -20 }]], (t * 1.1) % 1);
    figure(ctx, L, bx - 6, by - 4, PALS.kate, kp, { psi: 2, blink: blinkAmt(t) }, t, {});
    Lline(ctx, L, bx - 30, by - 60, bx - 150, by + 40, 6, '#6b4e2e'); Lline(ctx, L, bx + 20, by - 60, bx + 140, by + 44, 6, '#6b4e2e');
  }
  drawKeeperMain(ctx, cam, t);
  fogLayer(ctx, cam, t, FOGF[0]); windStreaks(ctx, t, wind(t) * 0.4); gulls(ctx, t, wy - 100, 3);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.16 : 0.1})`; ctx.fillRect(0, 0, W, H);
}

// ── S10: montage → sunrise → end card ──
function drawSc10(ctx, cam, t, st) {
  const { shot, ft } = st;
  if (shot === 0) {
    const sub = Math.min(2, Math.floor(ft * 3));
    if (sub === 0) drawS1(ctx, cam, AS(0) + (AE(0) - AS(0)) * 0.7);
    else if (sub === 1) { drawInterior6(ctx, cam, 24); drawLumps6(ctx, cam, 24); }
    else { ctx.fillStyle = '#141a2c'; ctx.fillRect(0, 0, W, H); drawLens(ctx, cam, t, 0.6); }
    if (ft * 3 % 1 < 0.08) { ctx.fillStyle = 'rgba(210,225,245,0.4)'; ctx.fillRect(0, 0, W, H); }
    return;
  }
  if (shot === 3) { ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H); drawFire(ctx, { zl: 1, sx: x => x, sy: y => y }, W / 2, 640, 0.9, t, 1.1); return; }
  const hy = drawSky(ctx, cam, t);
  drawTower(ctx, cam, t);
  if (shot === 1) drawBeam(ctx, cam, t, 1 - ramp(ft, 0.25, 0.8));
  drawGround(ctx, cam, t);
  drawStationG(ctx, cam, t, 0.2, 0.9);
  drawKeeperMain(ctx, cam, t);
  fogLayer(ctx, cam, t, FOGF[0]); gulls(ctx, t, hy, 3);
  ctx.fillStyle = `rgba(8,14,34,${DEEP ? 0.12 : 0.08})`; ctx.fillRect(0, 0, W, H);
}
function drawEndCardText(ctx, t) {
  const f = shotAt(t), span = AE(9) - AS(9), u = ramp(f.f, 0.88, 0.93);
  if (u < 0.02) return;
  claim('end0', 300, 560, 1320, 60, t); outlined(ctx, 'The next job is much stranger.', W / 2, 590, 44, PALE, 'center', u * 0.95);
  claim('end1', 300, 660, 1320, 106, t); outlined(ctx, 'Follow for more', W / 2, 712, 96, '#f4ecd8', 'center', u);
  claim('end2', 300, 774, 1320, 106, t); outlined(ctx, 'forgotten jobs.', W / 2, 826, 96, ORG, 'center', u);
  claim('end3', 140, 900, 1640, 38, t); outlined(ctx, 'SOURCES: NPS — LIGHTHOUSE HISTORY AT POINT REYES · THE KEEPERS\' LOG · CAPE LOOKOUT KEEPERS · KATE WALKER', W / 2, 919, 22, PALE, 'center', u * 0.85);
  claim('end4', 140, 938, 1640, 38, t); outlined(ctx, 'GEOLOGIC ACTIVITY AT POINT REYES · U.S. LIGHT-HOUSE BOARD INSTRUCTIONS TO KEEPERS', W / 2, 957, 22, PALE, 'center', u * 0.85);
  claim('end5', 140, 976, 1640, 38, t); outlined(ctx, 'SOME SCENES ARE RECONSTRUCTIONS.', W / 2, 995, 22, PALE, 'center', u * 0.85);
}

// ── renderFrame ──
function renderFrame(ctx, t) {
  RECTS.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
  if (sec === 0) { drawS1(ctx, cam, t); if (t < LEAD) drawColdOpen(ctx, t); }
  else if (sec === 1) drawSc2(ctx, cam, t);
  else if (sec === 2 || sec === 7) drawLantern(ctx, cam, t, sec === 7 ? st : null);
  else if (sec === 3) drawSc4(ctx, cam, t, st);
  else if (sec === 4) drawSc5(ctx, cam, t, st);
  else if (sec === 5) drawSc7(ctx, cam, t, st);
  else if (sec === 6) drawSc6(ctx, t);
  else if (sec === 8) drawSc9(ctx, cam, t, st);
  else drawSc10(ctx, cam, t, st);
  if (DEEP && sec !== 6) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const sx = (((hash(i) * 2300 + t * (30 + 300 * wind(t) * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.06 + 0.06 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 9) drawEndCardText(ctx, t);
  captions(ctx, t);
  const fo = ramp(t, DUR - 1.0, DUR); if (fo > 0) { ctx.fillStyle = `rgba(3,5,12,${fo})`; ctx.fillRect(0, 0, W, H); }
}
// ── sound (procedural, mono) ─────────────────────────────────────────────
function stepTimes(t0, t1) {
  const out = []; let last = null;
  for (let t = t0; t < t1; t += 1 / FPS) { const sp = Math.abs(kspeed(t)); if (sp < 12 || !kpos(t).vis) { last = null; continue; } const k = Math.floor((gaitPhAt(GP, t) - Math.PI / 2) / Math.PI); if (last != null && k !== last) out.push(t); last = k; }
  return out;
}
const fAbs = tc => AS(6) + tc * K6();
function synth() {
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(4242), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const SEAA = [0.14, 0.6, 0.26, 0.42, 0.5, 0.72, 0.4, 0.3, 0.72, 0.5];
  let l1 = 0, w1 = 0, w2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, w = wind(t), sec = sceneAt(t);
    const inside = sec === 0 ? 1 : sec === 2 || sec === 7 ? 0.55 : sec === 3 && shotAt(t).shot >= 1 && shotAt(t).shot <= 4 ? 0.7 : 0;
    l1 += (n - l1) * 0.012; const sw = Math.pow(0.5 + 0.5 * Math.sin(TAU * t / 7.3 + 1), 2);
    a[i] += 0.75 * l1 * (0.35 + 0.65 * sw) * 2.4 * 0.08 * SEAA[sec] * (1 - inside * 0.75);
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03; const gust = 0.6 + 0.4 * Math.sin(TAU * t * 0.23 + 2) * Math.sin(TAU * t * 0.11 + 1);
    a[i] += (w1 - w2) * 3.4 * (0.015 + 0.13 * w * w) * gust * (1 - inside * 0.6);
    a[i] += Math.sin(TAU * (520 + 260 * w * gust) * t + 2 * Math.sin(TAU * 3 * t)) * 0.004 * w * w * w * (1 - inside * 0.8);
    if (sec === 7) { const q = ramp(t, AS(7) + (AE(7) - AS(7)) * 0.2, AS(7) + (AE(7) - AS(7)) * 0.32) * (1 - ramp(t, AS(7) + (AE(7) - AS(7)) * 0.62, AS(7) + (AE(7) - AS(7)) * 0.78)); if (q > 0) { a[i] += Math.sin(TAU * 27 * t) * 0.11 * q; let r2 = 0; for (let k = 0; k < 4; k++) r2 += Math.sin(TAU * (48 + 23 * k) * t + 1.3 * k); a[i] += r2 * 0.016 * q * (0.6 + 0.4 * Math.sin(TAU * 0.7 * t)); } }
    if (sec === 5) { const ign = t - (AS(5) + (AE(5) - AS(5)) * 0.4); if (ign > 0 && shotAt(t).shot !== 4) { const fl = 0.5 + 0.5 * Math.sin(TAU * 1.9 * t); a[i] += (rnd() * 2 - 1) * 0.014 * fl * Math.exp(-Math.max(0, ign) * 0.02) * Math.sin(Math.PI * clamp(ign / ((AE(5) - AS(5)) * 0.55), 0, 1)); } }
  }
  // fog horns (S6, ported from the kit blast table)
  const horn = (t0, d, f0, muf, amp) => {
    const tone = (ta, g) => burst(ta, d + 0.5, (u) => { const env = Math.min(1, u / 0.18) * (1 - Math.min(1, Math.max(0, (u - d) / 0.45))); const f = f0 * (1 + 0.004 * Math.sin(u * 22)); let s = 0; for (let h = 1; h <= 6; h++) s += Math.sin(TAU * f * h * u + h) * Math.pow(h === 1 ? 1 : 0.62, h - 1) * (h > 2 ? muf : 1) / h; return amp * g * env * (s * 0.5 + 0.06 * (rnd() * 2 - 1) * muf); });
    tone(t0, 1); tone(t0 + 0.45, 0.32 * muf); tone(t0 + 0.95, 0.15 * muf);
  };
  for (const [b0, b1] of BL6.S) { const tc = b0, muf = shotAt6(tc) === 3 ? 0.25 : 1; horn(fAbs(b0), b1 - b0 + 0.4, 98, muf, 0.16); }
  for (const [b0, b1] of BL6.N) horn(fAbs(b0), b1 - b0 + 0.4, 124, 1, 0.16);
  // footsteps per section surface
  const step = (st, amp, cut, tone) => { let lp = 0; burst(st, 0.2, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * cut; return amp * (lp * 1.6 * Math.exp(-u * 24) + (tone || 0) * Math.sin(TAU * 110 * u) * Math.exp(-u * 28)); }); };
  for (const st of stepTimes(AS(1), AE(1))) step(st, 0.12, 0.3, 0);
  for (const st of stepTimes(AS(2), AE(2))) step(st, 0.1, 0.2, 0.5);
  for (const st of stepTimes(AS(3) + (AE(3) - AS(3)) * 0.17, AS(3) + (AE(3) - AS(3)) * 0.8)) { step(st, 0.12, 0.28, 0.4); burst(st, 0.5, (u) => 0.03 * Math.sin(TAU * 320 * u) * Math.exp(-u * 14)); }
  for (const st of stepTimes(AS(4), AE(4))) step(st, 0.1, 0.3, 0);
  for (const tc of stepTimes6(T6.s2, T6.s3)) step(fAbs(tc), 0.12, 0.3, 0);
  for (const tc of stepTimes6(T6.s3, T6.s4)) step(fAbs(tc), 0.16, 0.15, 0.9);
  for (const tc of stepTimes6(T6.s4, 36.4)) step(fAbs(tc), 0.12, 0.28, 0);
  for (let tc = 36.5; tc < T6.s5; tc += 0.55) { let lp = 0; const t0 = fAbs(tc); burst(t0, 0.3, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.1; return 0.1 * lp * 1.8 * Math.sin(Math.PI * Math.min(1, u / 0.3)); }); }
  // generic props
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  const hiss = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.6; return amp * (n - lp) * Math.sin(Math.PI * Math.min(1, u / d)) ** 0.6; }); };
  const tick = (t0, amp, f) => burst(t0, 0.03, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 220) + 0.4 * (rnd() * 2 - 1) * Math.exp(-u * 260)));
  const swish = (t0, amp) => { let lp = 0; burst(t0, 0.35, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.18; return amp * lp * Math.sin(Math.PI * Math.min(1, u / 0.35)); }); };
  const gull = (t0) => burst(t0, 0.7, (u) => 0.05 * Math.sin(TAU * (1500 - 500 * u + 220 * Math.sin(u * 21)) * u) * Math.sin(Math.PI * Math.min(1, u / 0.7)) * Math.exp(-u * 1.2));
  // S1: clock ticks, bed creak, ratchet while winding
  for (let t0 = AS(0) + 2; t0 < AS(0) + 30; t0 += 1.0) tick(t0, 0.05, 900);
  burst(AS(0) + (AE(0) - AS(0)) * 0.18, 1.1, (u) => 0.07 * Math.sin(TAU * 70 * u) * Math.sin(Math.PI * u / 1.1) * (0.7 + 0.3 * Math.sin(u * 26)));
  { const s0 = AE(0) - AS(0); for (let k = 0; k < 8; k++) { clunk(AS(0) + s0 * (0.58 + k * 0.02), 0.16, 300 + 60 * k); tick(AS(0) + s0 * (0.585 + k * 0.02), 0.05, 1400); } }
  // S2: gulls, paper
  for (const k of [0.12, 0.48, 0.8]) gull(AS(1) + (AE(1) - AS(1)) * k);
  swish(AS(1) + (AE(1) - AS(1)) * 0.86, 0.1);
  // S3: polish cycles + squeak
  { const s = AE(2) - AS(2); for (let t0 = AS(2) + 3; t0 < AS(2) + s * 0.92; t0 += 1.1) { const sh = shotAt(t0).shot; if (sh === 1 || sh === 2 || sh === 3 || sh === 5) swish(t0, 0.08); } burst(AS(2) + s * 0.72, 0.6, (u) => 0.04 * Math.sin(TAU * (2400 - 800 * u) * u) * Math.sin(Math.PI * Math.min(1, u / 0.6))); }
  // S4: clanks, pen, hoist creak
  { const s = AE(3) - AS(3); clunk(AS(3) + s * 0.68, 0.2, 220); clunk(AS(3) + s * 0.72, 0.16, 180); burst(AS(3) + s * 0.55, 2.2, (u) => 0.045 * Math.sin(TAU * 58 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)) * (0.7 + 0.3 * Math.sin(u * 18))); for (let t0 = AS(3) + s * 0.84; t0 < AS(3) + s * 0.99; t0 += 0.42) swish(t0, 0.06); }
  // S5: clinks, grind, brush laps
  { const s = AE(4) - AS(4); for (let k = 0; k < 5; k++) tick(AS(4) + s * (0.1 + k * 0.035), 0.06, 700 + 90 * k); burst(AS(4) + s * 0.34, 2.4, (u) => 0.05 * Math.sign(Math.sin(TAU * (820 - 90 * u) * u)) * 0.5 * Math.sin(Math.PI * Math.min(1, u / 2.4))); clunk(AS(4) + s * 0.52, 0.16, 120); for (let t0 = AS(4) + s * 0.8; t0 < AS(4) + s * 0.98; t0 += 0.8) swish(t0, 0.09); }
  // S6: coal, jam, gust
  for (const tc of PICKS6) { const t0 = fAbs(tc); swish(t0, 0.09); for (let k = 0; k < 4; k++) clunk(t0 + 0.12 + k * 0.07, 0.04, 380 + 90 * k); }
  for (const tc of THROWS6) { const t0 = fAbs(tc); burst(t0, 0.5, (u) => 0.22 * Math.sin(TAU * 62 * u) * Math.exp(-u * 8)); let lp = 0; burst(t0, 0.6, (u) => { const n = rnd() * 2 - 1; lp += (n - lp) * 0.2; return 0.16 * lp * 1.6 * Math.exp(-u * 6); }); for (let k = 0; k < 6; k++) clunk(t0 + 0.12 + k * 0.05, 0.035, 300 + 70 * k); }
  burst(fAbs(45.4), 1.1, (u) => 0.08 * Math.sign(Math.sin(TAU * (160 - 60 * u / 1.1) * u)) * 0.4 * Math.sin(Math.PI * u / 1.1) * (0.6 + 0.4 * Math.sin(u * 60)));
  clunk(fAbs(JAM6), 0.4, 95); clunk(fAbs(JAM6) + 0.06, 0.22, 210); hiss(fAbs(JAM6), 3.2, 0.09);
  burst(fAbs(36), 1.6, (u) => 0.13 * Math.sin(Math.PI * u / 1.6) * Math.sin(TAU * 48 * u));
  // S7: ignition whoosh, winding ratchet
  { const s = AE(5) - AS(5), ti = AS(5) + s * 0.4; burst(ti, 1.4, (u) => 0.1 * (rnd() * 2 - 1) * (0.4 + 0.6 * u) * Math.sin(Math.PI * Math.min(1, u / 1.4))); for (let t0 = AS(5) + s * 0.66; t0 < AS(5) + s * 0.84; t0 += 0.5) tick(t0, 0.06, 1300); }
  // S8: crack, clunks, ticks, whoosh
  { const s = AE(7) - AS(7); burst(AS(7) + s * 0.2, 0.5, (u) => 0.14 * (rnd() * 2 - 1) * Math.exp(-u * 9)); clunk(AS(7) + s * 0.34, 0.2, 140); clunk(AS(7) + s * 0.46, 0.16, 190); clunk(AS(7) + s * 0.6, 0.14, 160); for (let t0 = AS(7) + s * 0.62; t0 < AS(7) + s * 0.78; t0 += 0.25) tick(t0, 0.045, 1000); burst(AS(7) + s * 0.8, 1.4, (u) => 0.08 * (rnd() * 2 - 1) * Math.sin(Math.PI * Math.min(1, u / 1.4))); }
  // S9: bell, oars, water, gulls
  { const s = AE(8) - AS(8); for (let k = 0; k < 6; k++) { const t0 = AS(8) + s * (0.34 + k * 0.055); burst(t0, 1.6, (u) => { let s2 = 0; for (const [f, g] of [[210, 1], [502, 0.6], [917, 0.4], [1408, 0.22]]) s2 += Math.sin(TAU * f * u) * g * Math.exp(-u * (2.2 + f / 700)); return 0.12 * s2 * Math.exp(-u * 1.4); }); } for (let k = 0; k < 7; k++) { const t0 = AS(8) + s * (0.52 + k * 0.035); burst(t0, 0.9, (u) => 0.05 * Math.sin(TAU * 52 * u) * Math.sin(Math.PI * Math.min(1, u / 0.9))); swish(t0 + 0.3, 0.05); } gull(AS(8) + s * 0.2); gull(AS(8) + s * 0.62); }
  // S10: soft swell under the end card
  { const s = AE(9) - AS(9), te = AS(9) + s * 0.88; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, (u - 6.5)) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
  // duck 30% under narration, fade out, soft clip, normalise
  for (const Ln of LINES) { const i0 = Math.floor(Ln.t * SR), i1 = Math.floor((Ln.t + Ln.max) * SR); for (let i = i0; i < i1 && i < N; i++) { const k = Math.min(1, (i - i0) / (0.15 * SR), (i1 - i) / (0.25 * SR)); a[i] *= 1 - 0.3 * clamp(k, 0, 1); } }
  for (let i = Math.floor((DUR - 1.5) * SR); i < N; i++) a[i] *= clamp((N - i) / (1.5 * SR), 0, 1);
  let pk = 0; for (let i = 0; i < N; i++) { a[i] = Math.tanh(a[i] * 1.4); pk = Math.max(pk, Math.abs(a[i])); }
  const g = 0.9 / pk; for (let i = 0; i < N; i++) a[i] *= g;
  return a;
}
function writeWav(file, f32) {
  const n = f32.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt32LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(clamp(f32[i], -1, 1) * 32767), 44 + i * 2);
  fs.writeFileSync(file, buf);
}
function writeAssets() {
  const ts = x => { const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  fs.writeFileSync(path.join(OUT, 'keeper_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 1 — WHAT DID A LIGHTHOUSE KEEPER ACTUALLY DO ALL DAY? (Point Reyes, c. 1888) — voice-over cue sheet\nDelivery: warm documentary voice, measured, a little wonder; the final line lands soft.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s – ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED — U.S. Light-House Board instructions and the surviving 1888 Point Reyes keeper\'s log: 4 keepers on 6-hour rotating watches; clockwork rotated the lens and was rewound about every 2 h 20 min; wicks trimmed every 4 hours; the 21 Oct 1888 entry — lens cleaned 3 times, brightwork 7 times; the 16 Mar 1888 entry — 226 sacks of coal; oil carried up by hand in 5-gallon cans; 60 mph winds common, 133 mph record; the June 1888 entries — "at 2 am the south siren got bunged up on Hussey and changed off to right one", "four cogs broke"; Sept 1 — "worked till 12 mid".\nRECONSTRUCTIONS (typical practice, not log-verified for Point Reyes) — the 216-step climb (Cape Lookout), canvas covers and apron routine, whitewash and grinding chores as shown.\nHEDGED ON SCREEN — the hoist ("may have"); salt spray on the panes ("keepers wrote"); the two keepers relifting the lens drum ("by one account"); the wake time ("after midnight"); Kate Walker\'s rescue count ("she estimated about 50").\nCUT AS UNSUBSTANTIATED — 140 lb/hour coal, 3,360 lb/day, 1.68 tons, an "18 feet" figure, "Wickies", a linen-apron rule, Kate Walker polishing brass or "her son" detail, "half hour before sunset" lighting rule, "repaired same day", a 2 a.m. cog break (the log jam is undated to the hour; the fog sequence is a reconstruction of a June 1888 night), fog lasting "days or weeks" (fog comes for many hours at a time).\n';
  fs.writeFileSync(path.join(OUT, 'keeper_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'keeper_mix_voice.sh'), `#!/bin/sh
# usage: ./keeper_mix_voice.sh keeper_2_5d.mp4 voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'keeper_voice_build.sh'), `#!/bin/sh
# usage: ./keeper_voice_build.sh out/keeper_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}

// ── CLI ──────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of arg.split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `keeper_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, canvas.toBuffer('image/png')); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'keeper_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const FFBIN = process.env.FFMPEG_BIN || 'ffmpeg';
    const wav = path.join(OUT, 'keeper_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const vox = path.join(OUT, 'voiceover.wav');                                        // when a narration wav is present, mix it in: SFX ducked and turned down under the voice
    const hasVox = fs.existsSync(vox);
    const FC = "[1:a]volume=0.10[sfx];[2:a]volume=2.0,asplit[vl][vsc];[sfx][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck];[duck][vl]amix=inputs=2:normalize=0[a]";   // input 0 is the frame pipe, 1 = SFX wav (quiet bed), 2 = narration wav (voice forward)
    const outp = path.join(OUT, `keeper_${DEEP ? '2_5d' : '2d'}.mp4`);
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, ...(hasVox ? ['-i', vox, '-filter_complex', FC, '-map', '0:v', '-map', '[a]'] : ['-map', '0:v', '-map', '1:a']), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(canvas.data())) await new Promise(r => ff.stdin.once('drain', r)); if (i % 500 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
