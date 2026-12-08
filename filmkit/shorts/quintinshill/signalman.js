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

// ── timing: sections from measured Kokoro cue durations (narration-first) ──
const LEAD = 1, GAP = 1.0, OUTRO = 6;
const TAILS = [3, 4, 4, 4, 5, 4, 6, 4, 5, 5];                                           // visual beats after each section
const CDUR = [[1.253878,2.507755,1.410612,3.892245,3.63102,3.552653,1.227755,1.515102,4.937143,3.84,2.220408,3.787755],[2.194286,1.985306,1.48898,0.757551,4.989388,2.220408,4.231837,2.795102,3.683265,1.985306,3.395918,3.004082,3.683265,2.821224],[1.567347,2.377143,2.089796,3.578776,4.127347,1.358367,1.697959,1.38449,5.067755,4.754286,2.742857,3.291429,2.298776,1.436735],[4.231837,1.149388,2.638367,4.336327,1.776327,3.474286,2.821224,4.414694,2.35102,2.951837,4.754286],[1.38449,2.586122,2.716735,2.873469,2.063673,3.186939,2.246531,2.951837,3.761633,1.776327,1.097143,2.76898,4.649796,3.395918,3.213061,2.66449,4.571429],[2.612245,4.623673,2.821224,3.892245,4.780408,3.265306,4.101224,1.436735,3.030204,4.127347,1.48898,3.657143,5.01551,3.578776,2.220408],[1.044898,3.213061,2.037551,2.690612,5.093878,2.037551,1.358367,2.795102,2.011429,4.179592,1.48898,2.35102,2.847347,1.619592,3.813878,1.38449,3.892245],[4.858776,5.093878,3.422041,4.806531,2.56,1.28,1.750204,3.866122,5.799184,2.847347,3.395918],[2.168163,5.433469,2.194286,4.101224,3.082449,4.414694,2.220408,4.440816,2.063673,3.056327,3.787755,4.257959,7.732245,2.037551,6.112653,3.578776],[2.873469,4.127347,3.291429,4.153469,2.403265,5.22449,2.586122,4.414694]];
const ICGAP = 0.08;                                                                     // short pause between caption cues
const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * ICGAP);
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + GAP; } }
const DUR = SEC[SEC.length - 1].t1 + OUTRO;
const AS = i => (i === 0 ? 0 : SEC[i].t0 - GAP / 2), AE = i => (i === SEC.length - 1 ? DUR : SEC[i].t1 + GAP / 2);
function sceneAt(t) { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return SEC.length - 1; }
// ── captions locked to the measured cue clips (one cue list for captions AND cards) ──
const NARR = require('./narration.json');
function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of text.split(/\s+/)) {
    if (!tok) continue;
    cur.push(tok);
    if (/[.!?]["')\]]?$/.test(tok)) { sents.push(cur); cur = []; }
  }
  if (cur.length) sents.push(cur);
  const cues = [];
  const emit = ws => {
    if (ws.length <= maxW) { cues.push(ws.join(' ')); return; }
    const bounds = [];
    for (let i = 0; i < ws.length - 1; i++) if (/[,;:—]$/.test(ws[i])) bounds.push(i);
    if (!bounds.length) { cues.push(ws.join(' ')); return; }
    let best = bounds[0], bd = Infinity;
    for (const b of bounds) { const d = Math.abs(b + 1 - (ws.length - b - 1)); if (d < bd) { bd = d; best = b; } }
    emit(ws.slice(0, best + 1)); emit(ws.slice(best + 1));
  };
  for (const ws of sents) emit(ws);
  return cues;
}
const CUES = NARR.map(t => splitCues(t));
const cueFind = (sec, re) => { const i = CUES[sec].findIndex(c => re.test(c)); if (i < 0) throw new Error('cue not found in sec ' + sec + ': ' + re); return i; };
const EXTRA = { ['6:' + cueFind(6, /^Six forty-nine\.$/)]: 1.8 };                          // one deliberate silence before 6:49
function makeLines(i) {
  const cues = CUES[i];
  const norm = s => s.replace(/\s+/g, ' ').trim();
  if (norm(cues.join(' ')) !== norm(NARR[i])) throw new Error('cue text mismatch sec ' + i + ' - caption diff would not be empty');
  const durs = CDUR[i];
  if (cues.length !== durs.length) throw new Error(`cue count mismatch sec ${i}: ${cues.length} text vs ${durs.length} measured`);
  const t0 = SEC[i].t0; let cum = 0; const out = [];
  for (let k = 0; k < cues.length; k++) {
    cum += EXTRA[i + ':' + k] || 0;
    const st = t0 + cum;
    cum += durs[k] + (k + 1 < cues.length ? ICGAP : 0);
    const en = k + 1 < cues.length ? t0 + cum - ICGAP + 0.24 : t0 + cum + 0.4;
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], hot: /follow for more|forgotten jobs|subscribe/i.test(cues[k]) ? 1 : 0 });
  }
  return out;
}
const LINES = [];
for (let i = 0; i < NARR.length; i++) LINES.push(...makeLines(i));
const CUE_T = LINES.map(l => l.t);
const CUE_SEC = []; for (let i = 0; i < NARR.length; i++) for (let k = 0; k < CDUR[i].length; k++) CUE_SEC.push(i);
const G = (sec, cue) => CUE_SEC.indexOf(sec) + cue;                                     // global cue index
const cueT = (sec, cue, off) => CUE_T[G(sec, cue)] + (off || 0);
const cueEnd = (sec, cue) => { const g = G(sec, cue); return g + 1 < LINES.length && CUE_SEC[g + 1] === sec ? CUE_T[g + 1] - 0.24 : CUE_T[g] + LINES[g].max + 2.2; };
const TT0 = cueT(0, cueFind(0, /^Stay for one shift/), 0), TT1 = TT0 + 3.2;               // title card, 3 s
const BLACK_T = cueT(6, cueFind(6, /^Six forty-nine\.$/), 0);                             // 6:49 — cut to black
const isBlack = t => sceneAt(t) === 6 && t >= BLACK_T;
// ── shots (fractions of each section window) ──
const SHOTF = [[0, .16, .34, .56, .80, 1], [0, .20, .38, .58, .86, 1], [0, .10, .37, .44, .62, .84, 1], [0, .14, .34, .58, .78, 1],
  [0, .10, .24, .40, .58, .76, .90, 1], [0, .11, .26, .40, .49, .72, .88, 1], [0, .13, .25, .37, .50, .68, .88, 1],
  [0, .22, .46, .76, 1], [0, .15, .34, .54, .72, .90, 1], [0, .20, .38, .56, .78, 1]];
function shotAt(t) {
  const sec = sceneAt(t);
  const arr = SHOTF[sec];
  if (!arr) return { sec, shot: 0, f: 0, ft: 0 };
  const span = AE(sec) - AS(sec), ft = clamp((t - AS(sec)) / span, 0, 1);
  let shot = 0; for (let i = 0; i < arr.length - 1; i++) if (ft >= arr[i]) shot = i;
  const f = clamp((ft - arr[shot]) / Math.max(1e-6, arr[shot + 1] - arr[shot]), 0, 1);
  return { sec, shot, f, ft };
}
// ── camera ──
const cy0 = z => -320 / z;
function camAt(t) {
  const { sec, shot, f, ft } = shotAt(t);
  const C = (z, x, y) => ({ z, x, y });
  if (sec === 0) {                                                                       // hook: the lever
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(2.05, 2.25, u), lerp(230, 260, u), lerp(-250, -270, u)); }
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.0, u), lerp(-40, 20, u), lerp(-330, -360, u)); }
    if (shot === 2) return C(1.0, 40, -340);
    { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 0.7, u), lerp(60, 240, u), lerp(-350, -430, u)); }
  }
  if (sec === 1) {                                                                       // map: dawn exterior + schematic
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.9, 0.94, u), lerp(400, 360, u), cy0(0.92) - 150); }
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.0, u), 620, cy0(0.95) - 80); }
    return C(1.0, 960, -540);
  }
  if (sec === 2) {                                                                       // ch1 bells: schematic, then register + interior
    if (shot <= 2) return C(1.0, 960, -540);
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.05, u), lerp(-260, -180, u), lerp(-420, -450, u)); }
    if (shot === 4) return C(1.05, 20, -430);
    { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.06, u), lerp(520, 600, u), lerp(-420, -450, u)); }
  }
  if (sec === 3) {                                                                       // ch2 reminders
    if (shot === 0) return C(1.15, 60, -430);
    if (shot === 1) { const u = ramp(f, 0.1, 0.9); return C(lerp(2.0, 2.1, u), lerp(280, 310, u), lerp(-290, -300, u)); }
    if (shot === 2) return C(1.0, 960, -540);
    if (shot === 3) return C(1.0, -260, -430);
    return C(0.92, 240, -460);
  }
  if (sec === 4) {                                                                       // ch3 arrangement
    if (shot === 0 || shot === 1) return C(1.0, 300, -430);
    if (shot >= 4) return C(1.02, -240, -435);
    return C(1.0, 960, -540);
  }
  if (sec === 5) {                                                                       // ch4 the morning
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.22, 0.26, u), lerp(200, 260, u), cy0(0.22) - 140); }
    if (shot === 4 || shot === 5) return C(0.95, -70, -354);
    if (shot === 6) return C(1.0, 960, -540);
    return C(1.0, 960, -540);
  }
  if (sec === 6) {                                                                       // ch5 seven minutes
    if (shot === 0) return C(0.95, -120, -420);
    if (shot === 1 || shot === 2) return C(1.05, -240, -440);
    if (shot >= 3 && shot <= 5) { const s6 = AE(6) - AS(6), u = ramp(t, AS(6) + 0.37 * s6, AS(6) + 0.68 * s6); return C(lerp(0.38, 0.46, u), lerp(150, 320, u), cy0(0.52) - 140); }
    return C(1.0, 960, -540);
  }
  if (sec === 7) return C(1.0, 960, -540);                                               // ch6 numbers (screen-space)
  if (sec === 8) return C(1.0, 960, -540);                                               // ch7 (screen-space)
  if (sec === 9) {                                                                       // ending
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.52, 0.6, u), lerp(680, 640, u), cy0(0.55) - 130); }
    if (shot === 2) { const u = ramp(f, 0.1, 0.9); return C(lerp(0.95, 1.05, u), lerp(-1050, -980, u), lerp(-460, -480, u)); }
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.15, 1.25, u), lerp(-140, -110, u), lerp(-280, -300, u)); }
    return C(1.0, 960, -540);
  }
  return C(1.0, 960, -540);
}
// ── sky / sea / ground / fog (kit recipes, parameterised by section colour script) ──
function lerpHex(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#1a2233', '#2c3448', '#3a4258', '#545d72'],
  ['#3a4258', '#545d72', '#6a7484', '#82889a'],
  ['#6a7484', '#82889a', '#727c8c', '#8a90a0'],
  ['#727c8c', '#8a90a0', '#727c8c', '#8a90a0'],
  ['#76808f', '#8e94a3', '#828c9a', '#9aa0ae'],
  ['#8a94a2', '#a2a8b4', '#98a2ae', '#aeb4bf'],
  ['#98a2ae', '#aeb4bf', '#a2acb8', '#b4bac4'],
  ['#0a0e1a', '#141a28', '#0a0e1a', '#141a28'],
  ['#0a0e1a', '#141a28', '#0a0e1a', '#141a28'],
  ['#2a3346', '#4a5468', '#6a7488', '#82889a']];

function skyAt(t) {
  const sec = sceneAt(t), s = SKY_SEC[sec]; if (!s) return { top: '#0a1124', bot: '#17233d' };
  const u = clamp((t - AS(sec)) / (AE(sec) - AS(sec)), 0, 1);
  return { top: lerpHex(s[0], s[2], u), bot: lerpHex(s[1], s[3], u) };
}
const nightAmt = t => 0;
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
const wind = t => { const sec = sceneAt(t); if (sec === 6) return 0.08; if (sec === 5) return 0.12; return 0.16 + 0.08 * Math.sin(t * 0.13); };
const fogD = t => 0.02;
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

// ── (Ep1 lighthouse scenery removed — Ep2 uses the box, the line and the schematics) ──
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
const PALSEC = ['night', 'navy', 'tunic', 'brown', 'navy', 'tunic', 'navy', 'night', 'navy', 'tunic'];
const keeperPal = t => PALSEC[sceneAt(t)] === 'oil' ? KEEPO : PALS[PALSEC[sceneAt(t)]];

// ── keeper paths / poses / faces per section (Quintinshill: two signalmen, one box) ──
function kpos(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) {                                                                       // hook — the box at 6:42, pre-dawn
    if (shot === 0) return { x: -620, y: 0, vis: 0 };
    if (shot === 1) return { x: -120, y: 0, vis: 1 };
    if (shot === 2) return { x: 40, y: 0, vis: 1 };
    return { x: -60, y: 0, vis: 1 };
  }
  if (sec === 1) {                                                                       // what the job looks like — dawn exterior, then schematic
    if (shot === 0) { const u = ramp(f, 0.15, 0.75); return { x: lerp(1150, 780, u), y: 0, vis: 1 }; }
    if (shot === 1) return { x: 780, y: 0, vis: 1 };
    return { x: 660, y: 0, vis: 0 };
  }
  if (sec === 2) {                                                                       // ch1: bells
    if (shot === 0) return { x: -80, y: 0, vis: 1 };
    if (shot === 1 || shot === 2) return { x: -80, y: 0, vis: 0 };
    if (shot === 3) return { x: -60, y: 0, vis: 1 };
    return { x: 80, y: 0, vis: 1 };
  }
  if (sec === 3) {                                                                       // ch2: the safeguards
    if (shot === 0) return { x: -180, y: 0, vis: 1 };
    if (shot === 1 || shot === 2 || shot === 4) return { x: -180, y: 0, vis: 0 };
    if (shot === 3) return { x: -60, y: 0, vis: 1 };
    return { x: 60, y: 0, vis: 0 };
  }
  if (sec === 4) {                                                                       // ch3: the two men
    if (shot === 0) return { x: -60, y: 0, vis: 1 };
    if (shot === 1) return { x: -160, y: 0, vis: 1 };
    if (shot === 2 || shot === 3) return { x: -160, y: 0, vis: 0 };
    if (shot === 4 || shot === 5) return { x: -60, y: 0, vis: 1 };
    return { x: -60, y: 0, vis: 0 };
  }
  if (sec === 5) {                                                                       // ch4: the morning
    if (shot <= 3) return { x: 60, y: 0, vis: 0 };
    if (shot === 4) return { x: 120, y: 0, vis: 1 };
    if (shot === 5) return { x: -40, y: 0, vis: 1 };
    return { x: -60, y: 0, vis: 0 };
  }
  if (sec === 6) {                                                                       // ch5: seven minutes
    if (shot === 0) return { x: -140, y: 0, vis: 1 };
    if (shot === 1) return { x: -140, y: 0, vis: 0 };
    if (shot === 2) return { x: -240, y: 0, vis: 1 };
    return { x: -240, y: 0, vis: 0 };
  }
  return { x: 0, y: 0, vis: 0 };                                                         // ch6/ch7: numbers and aftermath only
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const { sec, shot, f, ft } = shotAt(t);
  if (sec === 0) {
    if (shot === 1) return poseAt([[0, 'lever', {}], [0.55, 'stand', { Rs: 60, Re: 20 }], [1, 'lever', {}]], f * 3 % 1);
    if (shot === 2) return poseAt([[0, 'sit', {}]], 0);
    return poseAt([[0, 'stand', { Rs: 55, Re: 24 }]], 0);
  }
  if (sec === 1) { if (shot === 0) return poseAt([[0, 'walk', { lean: 0.06 }]], 0); return poseAt([[0, 'stand', {}]], 0); }
  if (sec === 2) {
    if (shot === 0) return poseAt([[0, 'listen', {}], [0.4, 'stand', { Rs: 70, Re: 20 }], [0.7, 'listen', {}]], f * 3 % 1);
    if (shot === 3) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'write', {}]], 0);
  }
  if (sec === 3) {
    if (shot === 0) return poseAt([[0, 'stand', {}], [0.4, 'frozen', {}], [0.75, 'stand', {}]], f * 2 % 1);
    if (shot === 3) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 4) {
    if (shot === 0) return poseAt([[0, 'stand', {}], [0.5, 'stare', {}], [1, 'stand', {}]], f * 2 % 1);
    if (shot === 1) return poseAt([[0, 'stand', {}]], 0);
    if (shot === 4 || shot === 5) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 5) {
    if (shot === 4) return poseAt([[0, 'stare', {}]], 0);
    if (shot === 5) return poseAt([[0, 'write', {}]], 0);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 6) {
    if (shot === 0) return poseAt([[0, 'stand', {}], [0.5, 'reachR', { Rs: 80, Re: -8 }], [1, 'stand', {}]], f * 2 % 1);
    if (shot === 2) return poseAt([[0, 'stand', { Rs: 70, Re: 10 }], [0.45, 'lever', {}], [0.8, 'stand', { Rs: 70, Re: 10 }]], f * 2 % 1);
    return poseAt([[0, 'stand', {}]], 0);
  }
  if (sec === 9) { if (shot === 3) return poseAt([[0, 'hands', {}]], 0); return poseAt([[0, 'stand', {}]], 0); }
  return poseAt([[0, 'stand', {}]], 0);
}
function keeperFace(t) {
  const { sec, shot, f } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0) { if (shot === 2) { F.psi = 1; F.gx = 0.6; } }
  if (sec === 2) { if (shot === 0 || shot === 4) { F.psi = 0; F.pitch = 0.12; F.gx = 0.7; } }
  if (sec === 3) { if (shot === 0 && f > 0.3 && f < 0.7) { F.psi = 1; F.gy = -0.3; } }
  if (sec === 4) { if (shot === 1) { F.psi = 1; F.gx = 0.5; } }
  if (sec === 5) { if (shot === 4) { F.psi = 0; F.pitch = 0.18; F.gy = -0.3; } }
  if (sec === 6) { if (shot === 2) { F.fear = 0.35; F.psi = 0; F.gx = 0.85; } }
  if (sec === 9) { if (shot === 3) { F.psi = 1; F.gx = 0.6; } }
  return F;
}
// ── generic figure wrapper + crowd ──
function figure(ctx, L, x, y, pal, pose, face, t, opt) {
  const o = opt || {}, L2 = o.f ? scaleL(L, x, y, o.f) : L, f2 = o.f || 1;
  const sp = o.speed || 0, vx = o.vx || 0;
  return drawPerson(ctx, L2, { x, y, pose, face, o: pal, t, speed: sp * f2, vx: vx * f2, gaitPh: o.gaitPh || 0, tremble: 0, sweat: 0, seed: o.seed || 5, alpha: o.alpha });
}
// ── overlay HUD + scene worlds + renderFrame ──
const ORG = '#ff8a4c', PALE = '#c9d4e8';
const RECTS = [];
function claim(name, x, y, w, h, t) {
  if (x > W || x + w < 0 || y > H) return;
  for (const r of RECTS) if (x < r.x + r.w && r.x < x + w && y < r.y + r.h && r.y < y + h) throw new Error(`text overlap at t=${t.toFixed(2)}: "${name}" vs "${r.name}"`);
  RECTS.push({ name, x, y, w, h });
}
function outlined(ctx, txt, x, y, size, col, align, alpha) { if (size < 30) throw new Error('text < 30px: ' + txt); ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.font = `bold ${size}px CapFont`; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.restore(); }
function label(ctx, name, txt, x, y, size, col, a, t, align) { if (a < 0.02) return; ctx.font = `bold ${size}px CapFont`; const w = ctx.measureText(txt).width; const x0 = align === 'center' ? x - w / 2 - 8 : x - 8; if (a > 0.15) claim(name, x0, y - size * 0.6, w + 16, size * 1.2, t); outlined(ctx, txt, x, y, size, col, align || 'left', a); }
function wrap(ctx, txt, maxW) { const ws = txt.split(' '), out = []; let cur = ''; for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; } out.push(cur); return out; }
function captions(ctx, t) {
  let act = -1;
  for (let i = 0; i < LINES.length; i++) { if (t >= LINES[i].t) act = i; else break; }
  if (act < 0) return;
  const c = LINES[act];
  const nextT = act + 1 < LINES.length ? LINES[act + 1].t : Infinity;
  const gap = nextT - (c.t + c.max);
  const tEnd = gap <= 5.8 ? Math.min(nextT - 0.18, c.t + c.max + 5.6) : c.t + c.max + 1.5;
  const fOut = 0.2;
  const a = clamp(Math.min((t - c.t) / 0.12, (tEnd - t) / fOut, 1), 0, 1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 54px CapFont';
  const ls = wrap(ctx, c.txt, 1500), y0 = 968 - (ls.length - 1) * 33;
  ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * 66); ctx.fillStyle = c.hot ? ORG : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 66); });
  ctx.restore();
}

// ── 24-hour clock (top-right, 160 px) ──
const CLOCK_LBL = ['22 MAY 1915', 'QUINTINSHILL', 'THE BLOCK', 'THE SAFEGUARDS', 'THE ARRANGEMENT', 'THE MORNING', 'SEVEN MINUTES', '22 MAY 1915', 'SEPTEMBER 1915', 'TODAY'];
const atMin = m => m / (24 * 60);
function clockMin(t) {
  const { sec, f } = shotAt(t);
  if (sec === 0) {
    if (t < cueT(0, 7, 0)) return atMin(6 * 60 + 42);
    if (t < cueT(0, 9, 0)) return lerp(atMin(6 * 60 + 42), atMin(6 * 60 + 49), ramp(t, cueT(0, 7, 0), cueT(0, 9, 0)));
    return atMin(6 * 60);
  }
  if (sec === 1 || sec === 2 || sec === 3 || sec === 4) return lerp(atMin(6 * 60), atMin(6 * 60 + 30), f);
  if (sec === 5) return lerp(atMin(6 * 60 + 20), atMin(6 * 60 + 38), f);
  if (sec === 6) return lerp(atMin(6 * 60 + 40), atMin(6 * 60 + 49), clamp(f * 1.1, 0, 1));
  if (sec === 7) return atMin(9 * 60);
  if (sec === 8) return atMin(10 * 60);
  return atMin(7 * 60);
}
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
  { sec: 0, cue: 4, span: 2, kind: 'small', txt: '22 MAY 1915 \u00b7 QUINTINSHILL, NEAR GRETNA' },
  { sec: 0, cue: 7, span: 2, kind: 'num', main: () => '6:42 AM', sub: 'TROOP TRAIN OFFERED', col: ORG },
  { sec: 0, cue: 9, kind: 'num', main: () => '6:49 AM', sub: 'SEVEN MINUTES', col: '#ffffff' },
  { sec: 1, cue: 4, kind: 'small', txt: 'ONE TRAIN PER SECTION' },
  { sec: 1, cue: 7, kind: 'small', txt: 'ONE SIGNALMAN PER SHIFT' },
  { sec: 1, cue: 10, kind: 'q', txt: 'HOW DOES ONE MAN KEEP A STRETCH OF RAILWAY IN HIS HEAD?' },
  { sec: 1, cue: 11, kind: 'q', txt: 'WHAT WERE THE SAFEGUARDS?' },
  { sec: 1, cue: 12, kind: 'q', txt: 'WHAT HAPPENED TO EVERY ONE OF THEM?' },
  { sec: 2, cue: 5, kind: 'small', txt: 'IS THE LINE CLEAR?' },
  { sec: 2, cue: 6, kind: 'small', txt: 'TRAIN ENTERING SECTION' },
  { sec: 2, cue: 7, kind: 'small', txt: 'TRAIN OUT OF SECTION' },
  { sec: 2, cue: 8, kind: 'small', txt: 'THE TRAIN REGISTER' },
  { sec: 3, cue: 1, span: 3, kind: 'num', main: () => '1 \u00b7 THE COLLAR', sub: '', col: ORG },
  { sec: 3, cue: 4, span: 4, kind: 'num', main: () => '2 \u00b7 RULE 55', sub: '3 MINUTES', col: '#ffffff' },
  { sec: 3, cue: 8, span: 2, kind: 'num', main: () => 'THE RECORD', sub: '', col: ORG },
  { sec: 4, cue: 1, kind: 'small', txt: 'GEORGE MEAKIN \u00b7 NIGHT' },
  { sec: 4, cue: 2, kind: 'small', txt: 'JAMES TINSLEY \u00b7 DAY' },
  { sec: 4, cue: 3, kind: 'small', txt: '6:00 AM OFFICIAL CHANGE' },
  { sec: 4, cue: 5, kind: 'small', txt: '1.5 MILES ON FOOT' },
  { sec: 4, cue: 16, kind: 'quote', txt: 'want of discipline', src: 'BOARD OF TRADE INQUIRY' },
  { sec: 5, cue: 9, kind: 'small', txt: 'ABOUT 6:30 AM \u00b7 TINSLEY ARRIVES' },
  { sec: 5, cue: 13, kind: 'num', main: () => '6:38 AM', sub: 'FIRST EXPRESS: SAFE', col: ORG },
  { sec: 6, cue: 0, span: 3, kind: 'num', main: () => '6:40 AM', sub: 'RULE 55', col: ORG },
  { sec: 6, cue: 6, span: 3, kind: 'num', main: () => '6:42 AM', sub: 'TROOP TRAIN OFFERED', col: '#ffffff' },
  { sec: 6, cue: 10, kind: 'num', main: () => '6:47 AM', sub: 'SIGNAL OFF', col: '#ffffff' },
  { sec: 6, cue: 15, kind: 'num', main: () => '6:49 AM', sub: '', col: ORG },
  { sec: 7, cue: 0, span: 2, kind: 'num', main: () => '1/7TH ROYAL SCOTS', sub: 'ABOUT 500 MEN', col: ORG },
  { sec: 7, cue: 2, span: 2, kind: 'num', main: () => 'GAS LIGHTING', sub: '', col: '#ffffff' },
  { sec: 7, cue: 4, span: 1, kind: 'num', main: () => 'FIRE BURNED UNTIL NEXT MORNING', sub: '', col: '#ffffff' },
  { sec: 7, cue: 9, kind: 'num', main: () => '82 NOT IDENTIFIED', sub: '', col: '#ffffff' },
  { sec: 7, cue: 10, kind: 'small', txt: 'BRITAIN\u2019S WORST RAIL DISASTER' },
  { sec: 8, cue: 2, kind: 'num', main: () => 'MEAKIN 18 MONTHS', sub: '', col: ORG },
  { sec: 8, cue: 3, kind: 'num', main: () => 'TINSLEY 3 YEARS', sub: '', col: '#ffffff' },
  { sec: 8, cue: 6, span: 3, kind: 'num', main: () => 'TRACK CIRCUITS', sub: 'WOULD HAVE PREVENTED IT \u00b7 BOARD OF TRADE', col: '#ffffff' },
  { sec: 8, cue: 12, span: 2, kind: 'num', main: () => '30 SIMILAR INCIDENTS', sub: '1896 TO 1908 \u00b7 NONE PROSECUTED \u00b7 RAILWAY GAZETTE, 1915', col: ORG },
  { sec: 8, cue: 14, kind: 'small', txt: 'MAY HAVE' },
  { sec: 8, cue: 15, kind: 'small', txt: 'RELEASED 15 DEC 1916' },
];
function drawNum(ctx, n, a, t, t0, t1) {
  const p = clamp((t - t0) / Math.max(0.1, t1 - t0), 0, 1);
  ctx.font = 'bold 92px CapFont'; const mw = ctx.measureText(n.main(p)).width;
  const mfs = Math.min(92, Math.floor(92 * 1100 / Math.max(1, mw)));
  ctx.font = 'bold ' + mfs + 'px CapFont'; const mw2 = ctx.measureText(n.main(p)).width;
  let subLines = null, sfs = 40;
  if (n.sub) {
    ctx.font = 'bold 40px CapFont'; const sw = ctx.measureText(n.sub).width;
    sfs = Math.min(40, Math.floor(40 * 1000 / Math.max(1, sw)));
    if (sfs < 30) { sfs = 30; ctx.font = 'bold 30px CapFont'; subLines = wrap(ctx, n.sub, 940); }
  }
  const sw2 = subLines ? Math.max(...subLines.map(l => { ctx.font = 'bold 30px CapFont'; return ctx.measureText(l).width; })) : (n.sub ? (() => { ctx.font = 'bold ' + sfs + 'px CapFont'; return ctx.measureText(n.sub).width; })() : 0);
  const pw = Math.max((n.bar ? 500 : 0), mw2, sw2) + 76;
  const ph = n.bar ? 300 : subLines ? 150 + subLines.length * 40 : n.sub ? 190 : 120;
  ctx.save(); ctx.globalAlpha = a * 0.94; ctx.fillStyle = 'rgba(8,12,24,0.92)'; ctx.fillRect(56, 96, pw, ph); ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(56, 96, pw, ph); ctx.restore();
  claim('numpanel' + n.sec + n.cue, 56, 90, pw + 6, ph + 12, t);
  outlined(ctx, n.main(p), 84, 150, mfs, n.col, 'left', a);
  if (subLines) subLines.forEach((ln, k) => outlined(ctx, ln, 86, 236 + k * 40, 30, PALE, 'left', a));
  else if (n.sub) outlined(ctx, n.sub, 86, 240, sfs, PALE, 'left', a);
  if (n.bar) {
    const rem = (n.barMax || 140) * (1 - p), hh = Math.floor(rem / 60), mm = Math.floor(rem % 60), ss = Math.floor((rem * 60) % 60);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,14,26,0.8)'; ctx.fillRect(84, 322, 380, 40); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(84, 322, 380, 40); ctx.fillStyle = ORG; ctx.fillRect(88, 326, 372 * (1 - p), 32); ctx.restore();
    outlined(ctx, n.barLabel || (hh + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0')), 480, 342, 30, PALE, 'left', a);
  }
}
const CMPS = [];
function drawCmp(ctx, c, a, t) {
  ctx.font = 'bold 40px CapFont'; const w = ctx.measureText(c.txt).width;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,16,30,0.72)'; ctx.fillRect(72, 108, w + 44, 76); ctx.strokeStyle = ORG; ctx.lineWidth = 3; ctx.strokeRect(72, 108, w + 44, 76); ctx.restore();
  claim('cmp' + c.sec, 72, 100, w + 44, 92, t); outlined(ctx, c.txt, 94, 146, 40, '#ffd9a8', 'left', a);
}
function drawQuoteCard(ctx, c, a, t) {
  ctx.font = 'bold 50px CapFont'; const ls = wrap(ctx, c.txt, 1300);
  const bh = 66 + ls.length * 60 + 64, by = 380;
  ctx.save(); ctx.globalAlpha = a * 0.82; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(W / 2 - 740, by, 1480, bh); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 740, by, 1480, bh); ctx.restore();
  claim('qc' + c.sec + c.cue, W / 2 - 740, by - 8, 1480, bh + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, by + 62 + k * 60, 50, '#ffe9c4', 'center', a));
  outlined(ctx, '— ' + c.src, W / 2, by + bh - 30, 30, PALE, 'center', a * 0.9);
}
function drawQCard(ctx, c, a, t) {
  ctx.font = 'bold 96px CapFont'; const w0 = ctx.measureText(c.txt).width;
  label(ctx, 'q' + c.sec + c.cue, c.txt, W / 2, 470, Math.min(96, Math.floor(96 * 1400 / Math.max(1, w0))), '#ffd9a8', a, t, 'center');
}
function drawStamp(ctx, c, a, t) {
  ctx.save(); ctx.translate(W / 2, 500); ctx.rotate(-0.07);
  let fs = 150; ctx.font = 'bold ' + fs + 'px CapFont'; let w0 = ctx.measureText(c.txt).width;
  if (w0 > 1620) { fs = Math.floor(fs * 1620 / w0); ctx.font = 'bold ' + fs + 'px CapFont'; w0 = ctx.measureText(c.txt).width; }
  if (fs < 30) throw new Error('stamp text < 30px: ' + c.txt);
  ctx.textBaseline = 'middle'; ctx.globalAlpha = a; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,122,72,0.95)'; ctx.lineWidth = 12; ctx.strokeRect(-w0 / 2 - 44, -104, w0 + 88, 208);
  ctx.lineWidth = 16; ctx.strokeText(c.txt, 0, 0);
  ctx.fillStyle = 'rgba(255,138,92,0.5)'; ctx.fillText(c.txt, 0, 0);
  ctx.restore();
  claim('stamp' + c.sec, W / 2 - w0 / 2 - 110, 360, w0 + 220, 290, t);
}
function drawSmall(ctx, c, a, t) {
  ctx.font = 'bold 44px CapFont'; const w0 = ctx.measureText(c.txt).width;
  const fs = Math.max(30, Math.min(44, Math.floor(44 * 1240 / Math.max(1, w0))));
  ctx.font = 'bold ' + fs + 'px CapFont'; const w = ctx.measureText(c.txt).width;
  ctx.save(); ctx.globalAlpha = a * 0.94; ctx.fillStyle = 'rgba(8,12,24,0.92)'; ctx.fillRect(56, 116, w + 56, 88); ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(56, 116, w + 56, 88); ctx.restore();
  claim('spanel' + c.sec + c.cue, 50, 110, w + 68, 100, t);
  outlined(ctx, c.txt, 84, 160, fs, PALE, 'left', a);
}
function drawLowerThird(ctx, a, t) {
  ctx.font = 'bold 30px CapFont';
  const ls = wrap(ctx, 'BASED ON PUBLISHED ACCOUNTS OF THE INQUIRY AND TRIAL.', 1240);
  const bh = ls.length * 40 + 28, by = 884 - bh;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(90, by, 1290, bh); ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(90, by, 1290, bh); ctx.restore();
  claim('lthird', 90, by - 6, 1290, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 110, by + 34 + k * 40, 34, '#f2ecdc', 'left', a));
}
function drawQTimer(ctx, f, t) {
  const a = ramp(f, 0.42, 0.46) * (1 - ramp(f, 0.80, 0.84)); if (a < 0.02) return;
  const p = clamp((f - 0.44) / 0.36, 0, 1), mm = Math.floor(3 * p), ss = Math.floor(180 * p) % 60;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(1420, 796, 286, 110); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(1420, 796, 286, 110); ctx.restore();
  claim('qtimer', 1420, 788, 286, 126, t);
  outlined(ctx, 'RULE 55 · TRAIN STANDING', 1570, 824, 30, PALE, 'center', a);
  outlined(ctx, `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 1570, 872, 40, '#ffd9a8', 'center', a);
}
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 84px CapFont';
  const ls = wrap(ctx, 'WHAT DID A RAILWAY SIGNALMAN ACTUALLY DO ALL DAY?', 1180);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 96 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 96, 84, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'QUINTINSHILL \u00b7 22 MAY 1915', W / 2, y0 + ls.length * 96 + 28, 40, ORG, a, t, 'center');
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
  const sec = sceneAt(t);
  const ca = t < 2.2 ? ramp(t, 1.6, 2.2) : 1;
  const clbl = sec === 8 && t >= cueT(8, 15, 0) - 0.3 ? 'DEC 1916' : CLOCK_LBL[sec];
  if (ca > 0.02 && !(sec === 9 && shotAt(t).ft > 0.76)) drawClock24(ctx, 1690, 205, 84, clockMin(t), clbl, ca, t);
  drawTitleCard(ctx, t);
  for (const c of CARDS) {
    if (c.sec !== sec) continue;
    const t0 = CUE_T[G(c.sec, c.cue)], t1 = cueEnd(c.sec, c.cue + (c.span ? c.span - 1 : 0)), a = bump(t, t0, t1, Math.min(0.2, (t1 - t0) * 0.3));
    if (a < 0.02) continue;
    if (c.kind === 'num') drawNum(ctx, c, a, t, t0, t1);
    else if (c.kind === 'quote') drawQuoteCard(ctx, c, a, t);
    else if (c.kind === 'q') drawQCardMap(ctx, c, a, t);
    else if (c.kind === 'stamp') drawStamp(ctx, c, a, t);
    else drawSmall(ctx, c, a, t);
  }
  if (sec === 1 && shotAt(t).shot >= 4) { const a = bump(t, cueT(1, 13, 0), cueEnd(1, 13), 0.2); if (a > 0.02) drawLowerThird(ctx, a, t); }
  if (sec === 3 && shotAt(t).shot === 2) drawQTimer(ctx, shotAt(t).f, t);
  if (sec === 6 && !isBlack(t) && shotAt(t).shot === 3) label(ctx, 'recon', 'RECONSTRUCTION', 90, 340, 36, PALE, 0.85, t, 'left');
}
function drawQCardMap(ctx, c, a, t) {
  ctx.font = 'bold 64px CapFont'; const w0 = ctx.measureText(c.txt).width;
  label(ctx, 'q' + c.sec + c.cue, c.txt, W / 2, 750, Math.max(30, Math.min(64, Math.floor(64 * 1400 / Math.max(1, w0)))), '#ffd9a8', a, t, 'center');
}
function drawEndCardText(ctx, t) {
  const st = shotAt(t); if (st.sec !== 9 || st.ft < 0.80) return;
  const a = ramp(st.ft, 0.80, 0.87);
  const y0 = 330;
  ctx.save(); ctx.globalAlpha = a * 0.78; ctx.fillStyle = 'rgba(6,9,18,0.85)'; ctx.fillRect(0, y0 - 96, W, 590); ctx.restore();
  claim('endcard', 0, y0 - 96, W, 590, t);
  outlined(ctx, 'A PROMISE MADE BY MACHINERY,', W / 2, y0, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'KEPT BY MEMORY', W / 2, y0 + 78, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 + 186, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 262, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'BASED ON PUBLISHED ACCOUNTS OF THE INQUIRY AND TRIAL', W / 2, y0 + 322, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: NATIONAL RECORDS OF SCOTLAND \u00b7 THE NATIONAL ARCHIVES \u00b7 WIKIPEDIA (INQUIRY SUMMARY)', W / 2, y0 + 356, 30, PALE, 'center', a);
  outlined(ctx, 'REMEMBERED AT LARBERT STATION', W / 2, y0 + 402, 30, PALE, 'center', a);
  outlined(ctx, 'NO IMPACT, FIRE OR INJURIES ARE SHOWN', W / 2, y0 + 448, 30, PALE, 'center', a);
}
// ── sky (exterior sections) ──
function drawSky(ctx, cam, t) {
  const L = layer(cam, 0.2), hy = clamp(L.sy(-340), 60, H + 200), sk = skyAt(t), night = nightAmt(t);
  let g; if (DEEP) { g = ctx.createLinearGradient(0, 0, 0, Math.max(hy, 200)); g.addColorStop(0, sk.top); g.addColorStop(1, sk.bot); ctx.fillStyle = g; } else ctx.fillStyle = sk.bot;
  ctx.fillRect(0, 0, W, hy);
  stars(ctx, t, hy, night);
  drawClouds(ctx, t, hy, night);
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

// ── Quintinshill realism pass: ONE world scale (man = 280 u = 1.7 m), scaled trains,
// Caledonian signal box from elevation/plan, all props in the room, hands on contacts. ──
const MAN_H = 280;                                                                       // 1.7 m
const U_M = MAN_H / 1.7;                                                                 // units per metre
const RAIL_Y = 150;                                                                      // top of rail (world)
const LOCO_H = Math.round(2.25 * MAN_H);                                                 // ≈ 630 u above rail
const LOCO_L = Math.round(12.7 * U_M), TEND_L = Math.round(7.6 * U_M);
const CARR_L = 9 * MAN_H, CARR_H = Math.round(2.6 * U_M);
const WHEEL_R = Math.round(0.95 * U_M);                                                  // driver radius
const LEVX = [-100, -20, 60, 140, 220, 300, 380], COLX = 300, LEVER_L = 230;
const FRAME = { x0: -140, x1: 420 };
const DESK = { x0: -300, x1: 20, top: -130 }, PAPER = { x0: -250, x1: -70, y: -152 };
const BELL_X = 140, STOVE_X = 1060, WALL_L = -1000, WALL_R = 1150;
const WALLI = { x: -1100, y: -920, w: 2350, h: 860 };
const WINI = [{ x: -150, y: -880, w: 220, h: 260 }, { x: 110, y: -880, w: 220, h: 260 }, { x: 560, y: -880, w: 290, h: 260 }];
const BOXE = { x0: -420, x1: 480, baseH: 180, bodyH: 640, roofH: 170 };
const BOXE_WIN = [{ x: -370, y: -780, w: 190, h: 240 }, { x: -130, y: -780, w: 190, h: 240 }, { x: 110, y: -780, w: 190, h: 240 }];
const BOXE_DOOR = { x: 350, y: -560, w: 90, h: 380 };
function inRect(w, r, m) { return w.x >= r.x + m && w.x + w.w <= r.x + r.w - m && w.y >= r.y + m && w.y + w.h <= r.y + r.h - m; }
for (const w of BOXE_WIN) if (!inRect(w, { x: BOXE.x0, y: -(BOXE.baseH + BOXE.bodyH), w: BOXE.x1 - BOXE.x0, h: BOXE.bodyH }, 30)) throw new Error('exterior window outside wall bounds');
if (!inRect(BOXE_DOOR, { x: BOXE.x0, y: -(BOXE.baseH + BOXE.bodyH), w: BOXE.x1 - BOXE.x0, h: BOXE.bodyH + 20 }, 20)) throw new Error('exterior door outside wall bounds');
for (const w of WINI) if (!inRect(w, WALLI, 30)) throw new Error('interior window outside wall bounds');
function collarOn(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) return 1;
  if (sec === 3) return f > 0.42;
  if (sec === 5) return 0;
  if (sec === 6) return 0;
  if (sec === 9) return 0;
  return 1;
}
const BELL_EV = [cueT(1, 13, 0) + 0.35, cueT(2, 0, 0) + 0.35, cueT(2, 4, 0) + 0.3, cueT(2, 5, 0) + 0.3, cueT(2, 6, 0) + 0.3, cueT(2, 7, 0) + 0.3, cueT(6, 7, 0) + 0.3, cueT(6, 9, 0) + 0.3, cueT(6, 12, 0) + 0.3, cueT(9, 1, 0) + 0.3, cueT(9, 2, 0) + 0.3];
function bellAmp(t) { let m = 0; for (const b of BELL_EV) m = Math.max(m, bump(t, b, b + 1.15, 0.14)); return m; }
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
let THROUGH_WINDOW = false;                                                              // train-in-building rule
function exteriorNow(t) { const st = shotAt(t); return (st.sec === 1 && st.shot <= 1) || (st.sec === 5 && st.shot === 0) || (st.sec === 6 && st.shot >= 3 && st.shot <= 5) || (st.sec === 9 && st.shot === 0); }
function leverGrip(i, t) { const pulled = (i % 3 === 1 ? -0.28 : 0.22) + 0.05 * Math.sin(t * 0.7 + i * 2.1); return { x: LEVX[i] + Math.sin(pulled) * 70, y: -16 - Math.cos(pulled) * LEVER_L, pulled }; }
let SNAPC = null;
function fig(ctx, L, x, y, pal, pose, F, t, f) {
  const ff = f == null ? clamp(1.043 / Math.max(0.4, L.zl), 0.5, 2.2) : f;
  return figure(ctx, L, x, y, pal, pose, F, t, { f: ff });
}
function figAt(ctx, L, tx, ty, pal, pose, F, t, f) {                                     // snap handR onto a contact point
  if (!SNAPC) SNAPC = createCanvas(W, H);
  const sc = SNAPC.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
  const d0 = fig(sc, L, 0, 0, pal, pose, F, t, f);
  const x = tx - d0.handR[0], y = ty - d0.handR[1];
  if (!isFinite(x) || !isFinite(y)) throw new Error('figAt snap failed (NaN) at t=' + t.toFixed(2));
  const d = fig(ctx, L, x, y, pal, pose, F, t, f);
  TOUCH.push({ x: d.handR[0], y: d.handR[1], tx, ty, z: L.zl });
  return d;
}
const POSE = name => poseAt([[0, name, {}]], 0);
function drawCollarP(ctx, x, y, r, t, glow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.06);
  ctx.lineWidth = r * 0.34; ctx.strokeStyle = glow ? '#ffb066' : '#b98a4a';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
  ctx.lineWidth = r * 0.1; ctx.strokeStyle = '#5a3c1c'; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#8a6a34'; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.09, 0, 6.283); ctx.fill(); }
  ctx.restore();
}
function drawLeverFrame(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#242028'; ctx.fillRect(S(FRAME.x0), Y(-46), (FRAME.x1 - FRAME.x0) * z, 42 * z);
  ctx.fillStyle = '#181420'; ctx.fillRect(S(FRAME.x0), Y(-4), (FRAME.x1 - FRAME.x0) * z, 16 * z);
  ctx.fillStyle = '#2e2a34'; ctx.fillRect(S(FRAME.x0 - 26), Y(-40), 26 * z, 56 * z); ctx.fillRect(S(FRAME.x1), Y(-40), 26 * z, 56 * z);
  for (let i = 0; i < LEVX.length; i++) {
    const g = leverGrip(i, t), isCol = LEVX[i] === COLX;
    ctx.fillStyle = '#11121a'; ctx.fillRect(S(LEVX[i] - 13), Y(-46), 26 * z, 20 * z);
    ctx.strokeStyle = '#9a9eaa'; ctx.lineWidth = 9 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(S(LEVX[i]), Y(-30)); ctx.lineTo(S(g.x), Y(g.y)); ctx.stroke();
    ctx.fillStyle = isCol ? '#c8482c' : (i % 2 ? '#c8b898' : '#5c6878');
    ctx.beginPath(); ctx.arc(S(g.x), Y(g.y), 16 * z, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2 * z; ctx.stroke();
    if (isCol && collarOn(t)) drawCollarP(ctx, S(g.x), Y(g.y) + 34 * z, 30 * z, t, isBlack(t));
  }
}
function drawBellG(ctx, L, x, y, t) {
  const S = L.sx, Y = L.sy, z = L.zl, amp = bellAmp(t);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(x - 90), Y(y + 60), 180 * z, 16 * z);
  ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 7 * z; ctx.beginPath(); ctx.moveTo(S(x), Y(y - 130)); ctx.lineTo(S(x), Y(y + 60)); ctx.stroke();
  ctx.fillStyle = '#7a6234';
  ctx.beginPath(); ctx.moveTo(S(x - 56), Y(y + 40)); ctx.quadraticCurveTo(S(x), Y(y - 110), S(x + 56), Y(y + 40)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8843c'; ctx.fillRect(S(x - 66), Y(y + 40), 132 * z, 16 * z);
  ctx.fillStyle = '#5a4626'; ctx.beginPath(); ctx.arc(S(x), Y(y + 62), 14 * z, 0, 6.283); ctx.fill();
  if (amp > 0.02) { ctx.strokeStyle = `rgba(255,214,150,${0.75 * amp})`; ctx.lineWidth = 5 * z; for (let k = 1; k <= 3; k++) { const rr = (80 + k * 46 + 26 * Math.sin(t * 18)) * z; ctx.beginPath(); ctx.arc(S(x), Y(y - 20), rr, -2.5, -0.65); ctx.stroke(); ctx.beginPath(); ctx.arc(S(x), Y(y - 20), rr, 0.65, 2.5); ctx.stroke(); } }
}
function drawDeskReg(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(DESK.x0), Y(DESK.top), (DESK.x1 - DESK.x0) * z, 22 * z);
  ctx.fillStyle = '#33261a';
  ctx.fillRect(S(DESK.x0 + 14), Y(DESK.top + 22), 34 * z, (-(DESK.top) - 22) * z); ctx.fillRect(S(DESK.x1 - 48), Y(DESK.top + 22), 34 * z, (-(DESK.top) - 22) * z);
  ctx.fillStyle = '#2c2118'; ctx.fillRect(S(DESK.x0 + 52), Y(DESK.top + 40), (DESK.x1 - DESK.x0 - 104) * z, 26 * z);
  ctx.fillStyle = '#e6dfcc'; ctx.fillRect(S(PAPER.x0), Y(PAPER.y), (PAPER.x1 - PAPER.x0) * z, 34 * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(PAPER.x0), Y(PAPER.y), (PAPER.x1 - PAPER.x0) * z, 30 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.5)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(S(PAPER.x0 + 12), Y(PAPER.y + i * 8)); ctx.lineTo(S(PAPER.x1 - 12), Y(PAPER.y + i * 8)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,60,50,0.55)'; ctx.beginPath(); ctx.moveTo(S(PAPER.x0 + 34), Y(PAPER.y - 2)); ctx.lineTo(S(PAPER.x0 + 34), Y(PAPER.y + 30)); ctx.stroke();
}
function drawInstrumentsWall(ctx, L) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(575), Y(-640), 260 * z, 16 * z);
  for (const ix of [635, 765]) {
    ctx.fillStyle = '#5c4630'; ctx.fillRect(S(ix - 52), Y(-800), 104 * z, 150 * z);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(S(ix - 52), Y(-800), 104 * z, 12 * z);
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(ix), Y(-720), 38 * z, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(S(ix), Y(-720), 38 * z, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(S(ix), Y(-720)); ctx.lineTo(S(ix + Math.cos(-2.1) * 28), Y(-720 + Math.sin(-2.1) * 28)); ctx.stroke();
  }
}
function drawStove(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#1c1c22'; ctx.fillRect(S(x - 44), Y(-230), 88 * z, 230 * z);
  ctx.fillStyle = '#101016'; ctx.fillRect(S(x - 18), Y(-920), 36 * z, 690 * z);
  ctx.fillStyle = '#0c0c12'; ctx.fillRect(S(x - 30), Y(-120), 60 * z, 24 * z);
  glow(ctx, S(x), Y(-140), 90 * z, '255,150,60', 0.12);
}
function drawPenInHand(ctx, L, h) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save(); ctx.translate(S(h[0]), Y(h[1])); ctx.rotate(0.72);
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(-3 * z, -34 * z, 6 * z, 38 * z);
  ctx.fillStyle = '#c8b898'; ctx.beginPath(); ctx.moveTo(-3 * z, 4 * z); ctx.lineTo(3 * z, 4 * z); ctx.lineTo(0, 12 * z); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawBoxInt(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  let g = vgrad(ctx, Y(-920), Y(0), ['#3a3f52', '#2c3042', '#1f2330'], '#2c3042');
  ctx.fillStyle = g; ctx.fillRect(0, Math.max(-2, Y(-920)), W, Math.max(0, Math.min(H, Y(0)) - Math.max(-2, Y(-920))));
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#4a4034', '#2c241b', '#17110c'], '#332a20');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(18,12,8,0.5)'; ctx.lineWidth = 2;
  for (let x = -2200; x < 4200; x += 170) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x - 60), Y(0) + 300 * z); ctx.stroke(); }
  ctx.fillStyle = 'rgba(120,100,70,0.14)'; ctx.fillRect(0, Y(0), W, 24 * z);
  const sk = skyAt(t), night = 1 - clamp((sk.bot.charCodeAt(1) - 48) / 8, 0, 1);
  ctx.fillStyle = 'rgba(10,8,14,0.5)'; ctx.fillRect(S(WALL_L), Y(-920), 30 * z, 920 * z); ctx.fillRect(S(WALL_R - 30), Y(-920), 30 * z, 920 * z);
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(950), Y(-350), 90 * z, 350 * z);
  ctx.fillStyle = '#3a2f24'; ctx.fillRect(S(958), Y(-342), 74 * z, 342 * z);
  for (const w of WINI) {
    ctx.fillStyle = '#151a26'; ctx.fillRect(S(w.x - 12), Y(w.y - 12), (w.w + 24) * z, (w.h + 24) * z);
    ctx.fillStyle = sk.bot; ctx.fillRect(S(w.x), Y(w.y), w.w * z, w.h * z);
    ctx.fillStyle = 'rgba(52,62,80,0.9)'; ctx.fillRect(S(w.x), Y(w.y + w.h * 0.55), w.w * z, w.h * 0.45 * z);
    if (w.x >= 500) { ctx.strokeStyle = 'rgba(30,34,44,0.8)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(w.x), Y(w.y + w.h * 0.82)); ctx.lineTo(S(w.x + w.w), Y(w.y + w.h * 0.82)); ctx.stroke(); }
    ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * z;
    ctx.beginPath(); ctx.moveTo(S(w.x + w.w / 2), Y(w.y + w.h)); ctx.lineTo(S(w.x + w.w / 2), Y(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(w.x), Y(w.y + w.h / 2)); ctx.lineTo(S(w.x + w.w), Y(w.y + w.h / 2)); ctx.stroke();
    ctx.fillStyle = `rgba(255,190,110,${0.22 + 0.3 * night})`; ctx.fillRect(S(w.x + 6), Y(w.y + 6), (w.w - 12) * z, (w.h - 12) * z);
    ctx.fillStyle = 'rgba(16,14,20,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(S(w.x + 18 + i * 38), Y(w.y + w.h - 34), 8 * z, 26 * z);
  }
  drawInstrumentsWall(ctx, L);
  drawStove(ctx, L, STOVE_X);
  drawBellG(ctx, L, BELL_X, -560, t);
  drawDeskReg(ctx, L, t);
  glow(ctx, S(240), Y(-700), 340 * z, '255,190,110', 0.1);
}
function drawBoxExt(ctx, cam, t) {
  drawSky(ctx, cam, t);
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#5a6248', '#3a4230', '#1e2419'], '#3d452f');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.fillStyle = '#6a7258'; ctx.fillRect(0, Y(0), W, 14 * z);
  for (let i = 0; i < 40; i++) { const gx = -2400 + i * 130 + (hash(i) * 60); ctx.strokeStyle = 'rgba(70,80,55,0.5)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(gx), Y(6)); ctx.lineTo(S(gx + 8), Y(6) - 26 * z * (0.6 + hash(i + 3))); ctx.stroke(); }
  const sk = skyAt(t), night = 1 - clamp((sk.bot.charCodeAt(1) - 48) / 8, 0, 1);
  const by0 = Y(0), bH = BOXE.baseH * z, bodyY = Y(-(BOXE.baseH + BOXE.bodyH)), bodyH = BOXE.bodyH * z;
  ctx.fillStyle = '#6a4a3c'; ctx.fillRect(S(BOXE.x0), by0 - bH, (BOXE.x1 - BOXE.x0) * z, bH);
  ctx.fillStyle = '#5a3e32'; for (let i = 0; i < 6; i++) ctx.fillRect(S(BOXE.x0), by0 - bH + i * (bH / 6), (BOXE.x1 - BOXE.x0) * z, 2.5 * z);
  ctx.fillStyle = '#a08a66'; ctx.fillRect(S(BOXE.x0), bodyY, (BOXE.x1 - BOXE.x0) * z, bodyH);
  ctx.fillStyle = '#8a7656'; for (let i = 0; i < 8; i++) ctx.fillRect(S(BOXE.x0), bodyY + i * (bodyH / 8), (BOXE.x1 - BOXE.x0) * z, 2 * z);
  ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 7 * z;
  ctx.strokeRect(S(BOXE.x0), bodyY, (BOXE.x1 - BOXE.x0) * z, bodyH);
  ctx.beginPath(); ctx.moveTo(S(BOXE.x0), bodyY + bodyH * 0.12); ctx.lineTo(S(BOXE.x1), bodyY + bodyH * 0.12); ctx.stroke();
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(S(BOXE.x0 - 26), bodyY + bodyH, (BOXE.x1 - BOXE.x0 + 52) * z, 18 * z);
  for (const bx of [BOXE.x0 - 20, BOXE.x1 - 8]) { ctx.beginPath(); ctx.moveTo(S(bx), bodyY + bodyH); ctx.lineTo(S(bx + 14), bodyY + bodyH + 34 * z); ctx.lineTo(S(bx - 28), bodyY + bodyH); ctx.closePath(); ctx.fill(); }
  for (const w of BOXE_WIN) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(S(w.x - 10), Y(w.y - 10), (w.w + 20) * z, (w.h + 20) * z);
    ctx.fillStyle = night > 0.5 ? '#2a2418' : '#39424e'; ctx.fillRect(S(w.x), Y(w.y), w.w * z, w.h * z);
    ctx.fillStyle = `rgba(255,190,110,${0.25 + 0.55 * night})`; ctx.fillRect(S(w.x + 8), Y(w.y + 8), (w.w - 16) * z, (w.h - 16) * z);
    ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(S(w.x + w.w / 2), Y(w.y + w.h)); ctx.lineTo(S(w.x + w.w / 2), Y(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(w.x), Y(w.y + w.h / 2)); ctx.lineTo(S(w.x + w.w), Y(w.y + w.h / 2)); ctx.stroke();
    ctx.fillStyle = 'rgba(16,14,20,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(S(w.x + 16 + i * 36), Y(w.y + w.h - 30), 7 * z, 22 * z);
  }
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(BOXE_DOOR.x), Y(BOXE_DOOR.y), BOXE_DOOR.w * z, BOXE_DOOR.h * z);
  ctx.fillStyle = '#3a2f24'; ctx.fillRect(S(BOXE_DOOR.x + 8), Y(BOXE_DOOR.y + 8), (BOXE_DOOR.w - 16) * z, (BOXE_DOOR.h - 16) * z);
  ctx.fillStyle = '#5c4a34'; ctx.fillRect(S(330), Y(-180), 150 * z, 14 * z);
  ctx.fillStyle = '#4a3a28'; ctx.fillRect(S(338), Y(-180), 12 * z, 180 * z); ctx.fillRect(S(462), Y(-180), 12 * z, 180 * z);
  ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = 3 * z;
  ctx.strokeRect(S(330), Y(-180), 150 * z, 14 * z);
  ctx.fillStyle = '#6a4e34';
  ctx.beginPath(); ctx.moveTo(S(484), Y(-168)); ctx.lineTo(S(682), Y(-12)); ctx.lineTo(S(682), Y(0)); ctx.lineTo(S(484), Y(-144)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = 3 * z; ctx.stroke();
  for (let k = 0; k < 3; k++) {
    const ty = -180 + (k + 1) * 60, x0 = 480 + k * 70, x1 = 480 + (k + 1) * 70 + 14;
    ctx.fillStyle = '#6a4e34'; ctx.fillRect(S(x0), Y(-180 + k * 60), 12 * z, 60 * z);
    ctx.fillStyle = '#96744e'; ctx.fillRect(S(x0 - 6), Y(ty), (x1 - x0 + 6) * z, 16 * z);
    ctx.fillStyle = '#b08a5e'; ctx.fillRect(S(x0 - 6), Y(ty), (x1 - x0 + 6) * z, 4 * z);
    ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = 2.5 * z; ctx.strokeRect(S(x0 - 6), Y(ty), (x1 - x0 + 6) * z, 16 * z);
    ctx.strokeStyle = 'rgba(62,46,30,0.5)'; ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(S(x0 + 14), Y(ty) + 9 * z); ctx.lineTo(S(x1 - 18), Y(ty) + 9 * z); ctx.stroke();
  }
  ctx.fillStyle = '#3e4652';
  ctx.beginPath(); ctx.moveTo(S(BOXE.x0 - 30), bodyY); ctx.lineTo(S(30), Y(-(BOXE.baseH + BOXE.bodyH + BOXE.roofH))); ctx.lineTo(S(BOXE.x1 + 30), bodyY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e3540'; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.moveTo(S(BOXE.x0 - 30), bodyY); ctx.lineTo(S(30), Y(-(BOXE.baseH + BOXE.bodyH + BOXE.roofH))); ctx.lineTo(S(BOXE.x1 + 30), bodyY); ctx.stroke();
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(40), Y(-(BOXE.baseH + BOXE.bodyH + BOXE.roofH + 90)), 26 * z, 100 * z);
  for (const px of [-760, 560, 1460]) {
    ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 10 * z; ctx.beginPath(); ctx.moveTo(S(px), Y(0)); ctx.lineTo(S(px), Y(-640)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(px - 40), Y(-560)); ctx.lineTo(S(px + 40), Y(-560)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,26,22,0.7)'; ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(S(-760), Y(-600)); ctx.quadraticCurveTo(S(-100), Y(-560), S(560), Y(-600)); ctx.quadraticCurveTo(S(1000), Y(-620), S(1460), Y(-600)); ctx.stroke();
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(700), Y(-720), 14 * z, 720 * z);
  const off = ramp(t, cueT(6, 13, 0), cueT(6, 13, 0) + 0.9);
  ctx.save(); ctx.translate(S(707), Y(-560)); ctx.rotate(off ? 0.78 : 0);
  ctx.fillStyle = '#b03824'; ctx.fillRect(0, -10 * z, 150 * z, 20 * z); ctx.fillStyle = '#e8e2d2'; ctx.fillRect(0, -10 * z, 60 * z, 20 * z);
  ctx.restore();
  drawTrackW(ctx, L, t, RAIL_Y);
  if (DEEP && L.zl > 0.5) fogLayer(ctx, cam, t, FOGF[0]);
}
function drawTrackW(ctx, L, t, fy) {
  const S = L.sx, Y = L.sy, z = L.zl, y = Y(fy);
  ctx.fillStyle = '#3a3a3e'; ctx.fillRect(0, y - 34 * z, W, 70 * z);
  ctx.fillStyle = '#4a4238';
  for (let x = -2400; x < 4400; x += 120) ctx.fillRect(S(x), y - 30 * z, 46 * z, 60 * z);
  ctx.strokeStyle = '#8a8e96'; ctx.lineWidth = 7 * z;
  ctx.beginPath(); ctx.moveTo(0, y - 16 * z); ctx.lineTo(W, y - 16 * z); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, y + 16 * z); ctx.lineTo(W, y + 16 * z); ctx.stroke();
}
function wheel(ctx, cx, cy, r, z, ang, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#787c86'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#3a3d46'; ctx.lineWidth = Math.max(1.5, r * 0.1);
  for (let k = 0; k < 2; k++) { const a = ang + k * 1.5708; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * r * 0.9, cy - Math.sin(a) * r * 0.9); ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); ctx.stroke(); }
}
function drawLoco(ctx, L, x, t, col) {
  const S = L.sx, Y = L.sy, z = L.zl, ry = Y(RAIL_Y), ang = x / WHEEL_R;
  const nl = LOCO_L, tl = TEND_L;
  ctx.fillStyle = '#14161c';
  ctx.fillRect(S(x - nl - tl - 80), ry - 40 * z, (nl + tl + 80) * z, 44 * z);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(S(x - nl + 60), ry - LOCO_H * 0.79 * z, (nl - 260) * z, 290 * z, 26 * z); ctx.fill();
  ctx.fillStyle = mix(col, -0.35); ctx.beginPath(); ctx.roundRect(S(x - 260), ry - LOCO_H * 0.79 * z, 260 * z, 290 * z, 30 * z); ctx.fill();
  ctx.fillStyle = mix(col, -0.5); ctx.beginPath(); ctx.arc(S(x - 60), ry - LOCO_H * 0.44 * z, 145 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1a1c24'; ctx.beginPath(); ctx.arc(S(x - 60), ry - LOCO_H * 0.44 * z, 60 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(S(x - nl), ry - LOCO_H * z, (nl - 60) * z, (LOCO_H - 180) * z);
  ctx.fillStyle = mix(col, -0.3); ctx.fillRect(S(x - nl), ry - LOCO_H * z, (nl - 60) * z, 26 * z);
  ctx.fillStyle = '#171a22'; ctx.fillRect(S(x - nl + 10), ry - LOCO_H * 0.72 * z, 110 * z, 120 * z);
  ctx.fillStyle = 'rgba(255,190,110,0.75)'; ctx.fillRect(S(x - nl + 26), ry - LOCO_H * 0.68 * z, 78 * z, 84 * z);
  ctx.fillStyle = '#14161c'; ctx.fillRect(S(x - nl - 40), ry - LOCO_H * 0.79 * z, (nl + 40) * z, 26 * z);
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(x - 300), ry - (LOCO_H + 70) * z, 62 * z, (LOCO_H * 0.45 + 70) * z);
  ctx.fillStyle = '#262b36'; ctx.fillRect(S(x - 322), ry - (LOCO_H + 70) * z - 14 * z, 106 * z, 22 * z);
  ctx.fillStyle = '#c8b028'; ctx.beginPath(); ctx.arc(S(x - 900), ry - LOCO_H * 0.79 * z, 62 * z, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c8b028'; ctx.fillRect(S(x - 1210), ry - LOCO_H * 0.92 * z, 90 * z, 80 * z);
  ctx.fillStyle = '#1a1d26'; ctx.fillRect(S(x - 560), ry - 250 * z, 190 * z, 150 * z);
  ctx.fillStyle = '#8a8e96';
  for (const wx of [x - 450 - 2 * WHEEL_R * 1.15, x - 450 - WHEEL_R * 1.15, x - 450]) wheel(ctx, S(wx), ry - WHEEL_R * z, WHEEL_R * z, z, ang, '#101218');
  wheel(ctx, S(x - 220), ry - 80 * z, 80 * z, z, ang * 1.4, '#101218');
  ctx.strokeStyle = '#b8bcc6'; ctx.lineWidth = 10 * z; ctx.lineCap = 'round';
  const pinX = x - 450 - WHEEL_R * 1.15 + Math.cos(ang) * WHEEL_R * 0.55, pinY = RAIL_Y - WHEEL_R + Math.sin(ang) * WHEEL_R * 0.55;
  ctx.beginPath(); ctx.moveTo(S(x - 500), Y(-190)); ctx.lineTo(S(pinX), Y(pinY)); ctx.stroke();
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(x - 1650), ry - LOCO_H * 0.9 * z, 30 * z, 40 * z);
  ctx.fillStyle = '#26221c';
  ctx.beginPath(); ctx.roundRect(S(x - nl - 80 - tl), ry - 560 * z, tl * z, 340 * z, 14 * z); ctx.fill();
  ctx.fillStyle = '#14161c';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(S(x - nl - 80 - 120 - i * 230), ry - 560 * z, 60 * z, Math.PI, 0); ctx.fill(); }
  for (const wx of [x - nl - 80 - 280, x - nl - 80 - 620, x - nl - 80 - 960, x - nl - 80 - 1100]) wheel(ctx, S(wx), ry - 100 * z, 100 * z, z, ang * 0.66, '#101218');
}
function drawCarriage(ctx, L, x, t, col, lit, ang, litA) {
  const S = L.sx, Y = L.sy, z = L.zl, ry = Y(RAIL_Y);
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(S(x - CARR_L), ry - CARR_H * z - 60 * z, CARR_L * z, CARR_H * z, 16 * z); ctx.fill();
  ctx.fillStyle = mix(col, 0.22); ctx.fillRect(S(x - CARR_L + 20), ry - CARR_H * z - 120 * z, (CARR_L - 40) * z, 62 * z);
  ctx.fillStyle = mix(col, -0.3); ctx.fillRect(S(x - CARR_L), ry - 190 * z, CARR_L * z, 26 * z);
  const nw = 6, ww = 150, gap = (CARR_L - 220 - nw * ww) / (nw - 1);
  for (let i = 0; i < nw; i++) {
    const wx = x - CARR_L + 110 + i * (ww + gap);
    ctx.fillStyle = '#171a24'; ctx.fillRect(S(wx), ry - 470 * z, ww * z, 130 * z);
    ctx.fillStyle = '#171a24'; ctx.fillRect(S(wx), ry - 300 * z, ww * z, 100 * z);
    if (lit) { const la = litA == null ? 1 : litA; ctx.fillStyle = `rgba(255,196,120,${Math.min(1, (0.55 + 0.2 * hash(i + Math.floor(x))) * la)})`; ctx.fillRect(S(wx + 10), ry - 458 * z, (ww - 20) * z, 112 * z); ctx.fillStyle = `rgba(255,196,120,${Math.min(1, 0.3 * hash(i + 7) * la)})`; ctx.fillRect(S(wx + 10), ry - 292 * z, (ww - 20) * z, 84 * z); }
  }
  for (const bx of [x - 480, x - CARR_L + 480]) for (const wx of [bx - 170, bx + 170]) wheel(ctx, S(wx), ry - 58 * z, 58 * z, z, ang * 1.5, '#101218');
  ctx.fillStyle = '#14161c'; ctx.fillRect(S(x - CARR_L - 60), ry - 190 * z, 60 * z, 60 * z);
  ctx.fillStyle = '#8a1e14'; ctx.fillRect(S(x - CARR_L - 52), ry - 180 * z, 44 * z, 18 * z);
}
function drawTrainW(ctx, L, x, t, col, kind, railOverride, litA) {
  const st = shotAt(t);
  if (!exteriorNow(t) && !THROUGH_WINDOW) throw new Error('train drawn off the track layer (inside a building) at t=' + t.toFixed(2));
  const S = L.sx, Y = L.sy, z = L.zl, ry = Y(railOverride == null ? RAIL_Y : railOverride), ang = x / WHEEL_R;
  ctx.fillStyle = 'rgba(8,10,16,0.4)'; ctx.fillRect(S(x - 16000), ry + 8 * z, 16400 * z, 16 * z);
  drawLoco(ctx, L, x, t, col);
  let vx = x - LOCO_L - 80;
  vx -= TEND_L + 80;
  const n = kind === 'express' ? 4 : kind === 'local' ? 2 : kind === 'goods' ? 6 : 8;
  for (let i = 0; i < n; i++) {
    if (kind === 'goods' || kind === 'coal') {
      const wl = 1600, wh = kind === 'coal' ? 210 : 300;
      ctx.fillStyle = i % 2 ? '#4a4438' : '#3e3a30'; ctx.fillRect(S(vx - wl), ry - wh * z, wl * z, (wh + 60) * z);
      ctx.fillStyle = '#14161c'; ctx.fillRect(S(vx - wl), ry - 60 * z, wl * z, 24 * z);
      for (const wx of [vx - 380, vx - 1220]) { wheel(ctx, S(wx), ry - 62 * z, 62 * z, z, ang, '#101218'); }
      if (kind === 'coal') { ctx.fillStyle = '#191a20'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(S(vx - 260 - k * 380), ry - wh * z, 70 * z, Math.PI, 0); ctx.fill(); } }
      vx -= wl + 80;
    } else {
      drawCarriage(ctx, L, vx, t, col, kind === 'express' || kind === 'local', ang, litA);
      vx -= CARR_L + 80;
    }
  }
}
function drawSchedBg(ctx) {
  ctx.fillStyle = DEEP ? '#0d1220' : '#16203a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,140,180,0.05)';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 96, W, 2);
}
function schTrack(ctx, y, x0, x1, col, w) {
  ctx.strokeStyle = col || '#8a94a6'; ctx.lineWidth = w || 5; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,24,36,0.9)'; ctx.lineWidth = (w || 5) * 0.5; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
}
function schTrain(ctx, x, y, w, col, lbl, t, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = col; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  const r = 12; ctx.beginPath(); ctx.roundRect(x, y - 26, w, 52, r); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0e121c'; for (let i = 0; i < Math.max(1, Math.floor(w / 90)); i++) ctx.fillRect(x + 14 + i * 90, y - 14, 46, 28);
  ctx.restore();
  if (lbl) { ctx.font = 'bold 30px CapFont'; const lw = ctx.measureText(lbl).width; label(ctx, 'scht' + x + y, lbl, clamp(x + w / 2, lw / 2 + 24, W - lw / 2 - 24), y - 48, 30, '#ffd9a8', a == null ? 1 : a, t, 'center'); }
}
function schBox(ctx, x, y, t, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = '#5c4a34'; ctx.fillRect(x - 34, y - 60, 68, 46);
  ctx.beginPath(); ctx.moveTo(x - 40, y - 60); ctx.lineTo(x, y - 88); ctx.lineTo(x + 40, y - 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9a8'; ctx.fillRect(x - 20, y - 48, 14, 14); ctx.fillRect(x + 6, y - 48, 14, 14);
  ctx.restore();
}
function drawSchematic(ctx, t, mode) {
  drawSchedBg(ctx);
  const sec = sceneAt(t), { f } = shotAt(t);
  if (sec === 1) {
    if (mode === 'map') {
      schTrack(ctx, 300, 120, 1800, '#6a7690'); schTrack(ctx, 470, 120, 1800);
      schTrack(ctx, 700, 120, 1800);
      schTrack(ctx, 620, 300, 1620, '#6a7690');
      ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(300, 470); ctx.lineTo(430, 300); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1490, 470); ctx.lineTo(1620, 300); ctx.stroke();
      schBox(ctx, 960, 640, t);
      label(ctx, 'schl5', 'QUINTINSHILL \u00b7 CALEDONIAN RAILWAY', 960, 380, 40, '#f4ecd8', bump(t, cueT(1, 5, 0), cueT(1, 8, 0), 0.2), t, 'center');
      label(ctx, 'schl6', 'GLASGOW \u2194 CARLISLE, NEAR GRETNA', 960, 880, 40, '#c9d4e8', bump(t, cueT(1, 6, 0), cueEnd(1, 7), 0.2), t, 'center');
      label(ctx, 'schl3', 'TWO MAIN LINES \u00b7 TWO PASSING LOOPS', 960, 380, 40, '#f4ecd8', bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), t, 'center');
      label(ctx, 'schl4', 'A CROSSOVER BETWEEN THEM', 960, 880, 40, '#c9d4e8', bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), t, 'center');
    } else {
      ctx.globalAlpha = 0.55; schTrack(ctx, 300, 120, 1800, '#6a7690'); schTrack(ctx, 470, 120, 1800); schTrack(ctx, 700, 120, 1800); schTrack(ctx, 620, 300, 1620, '#6a7690'); schBox(ctx, 960, 640, t); ctx.globalAlpha = 1;
      schTrain(ctx, lerp(200, 1500, f), 470, 150, '#7a4a3a', null, t);
    }
  }
  if (sec === 2) {
    if (mode === 'line') {
      const bx = [360, 960, 1560];
      schTrack(ctx, 480, 160, 1760);
      for (let i = 0; i < 3; i++) schBox(ctx, bx[i], 480, t);
      label(ctx, 'schl7', 'THE LINE IS CUT INTO SECTIONS', 960, 250, 40, '#f4ecd8', 1, t, 'center');
      const hi = clamp(f * 3, 0, 2.99), k = Math.floor(hi);
      ctx.strokeStyle = `rgba(255,138,76,${0.5 + 0.4 * Math.sin(t * 5)})`; ctx.lineWidth = 8;
      const x0 = k === 0 ? 360 : k === 1 ? 960 : 1560, x1 = k === 0 ? 960 : 1560;
      ctx.beginPath(); ctx.moveTo(x0, 480); ctx.lineTo(x1, 480); ctx.stroke();
      label(ctx, 'schl8', 'ONE TRAIN PER SECTION \u2014 EVER', 960, 640, 40, '#ffd9a8', 1, t, 'center');
    } else {
      drawInstruments(ctx, t, bellAmp(t));
      label(ctx, 'schl9', 'EACH BOX ASKS THE NEXT BOX \u2014 BY BELL CODE', 960, 880, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 3 && mode === 'rule55') {
    schTrack(ctx, 700, 140, 1780);
    schTrain(ctx, 300, 700, 420, '#7a4a3a', null, t);
    schBox(ctx, 1240, 700, t);
    label(ctx, 'schla', 'TRAIN STANDING ON THE MAIN LINE', 960, 560, 40, '#f4ecd8', 1, t, 'center');
    const wx = lerp(740, 1180, ramp(f, 0.15, 0.55));
    ctx.fillStyle = '#c9d4e8'; ctx.beginPath(); ctx.arc(wx, 730, 16, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx, 746); ctx.lineTo(wx, 790); ctx.stroke();
    label(ctx, 'schlb', 'THE DRIVER SENDS A FIREMAN TO THE BOX', 960, 470, 40, '#ffd9a8', ramp(f, 0.2, 0.3), t, 'center');
  }
  if (sec === 4) {
    if (mode === 'map') {
      schTrack(ctx, 480, 200, 1720);
      schBox(ctx, 340, 480, t); schBox(ctx, 1580, 480, t);
      label(ctx, 'schlc', 'GRETNA', 340, 580, 36, '#c9d4e8', 1, t, 'center');
      label(ctx, 'schld', 'QUINTINSHILL BOX', 1240, 400, 40, '#f4ecd8', 1, t, 'center');
      const tx = lerp(420, 1240, ramp(f, 0.2, 0.7));
      schTrain(ctx, tx, 480, 150, '#7a6a3a', null, t);
      label(ctx, 'schle', 'A MILE AND A HALF ON FOOT \u2014 OR A TRAIN RIDE', 960, 820, 40, '#ffd9a8', ramp(f, 0.3, 0.4), t, 'center');
    } else if (mode === 'scrap') {
      ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.04); ctx.fillRect(-320, -220, 640, 440); ctx.restore();
      ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(700, 380 + i * 44); ctx.lineTo(1220, 380 + i * 44); ctx.stroke(); }
      label(ctx, 'schlf', 'MEAKIN\u2019S PAPER NOTES', 960, 240, 44, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schlg', 'NOT THE REGISTER', 960, 850, 40, '#ff8a4c', 1, t, 'center');
      ctx.fillStyle = '#2a2a30'; ctx.save(); ctx.translate(1150 + Math.sin(t * 7) * 8, 420); ctx.rotate(0.8); ctx.fillRect(-6, -50, 12, 70); ctx.restore();
    } else {
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(640, 330, 640, 440);
      ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(680, 380 + i * 44); ctx.lineTo(1240, 380 + i * 44); ctx.stroke(); }
      label(ctx, 'schlh', 'COPIED IN, IN TINSLEY\u2019S HANDWRITING', 960, 240, 44, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schli', 'SO THE BOOK LOOKS AS IF HE WAS ON TIME', 960, 850, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 5) {
    if (mode === 'late') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const t1 = lerp(180, 1500, ramp(f, 0.1, 0.9));
      schTrain(ctx, t1, 420, 300, '#3a4a6a', 'NIGHT SLEEPER \u2014 LATE', t);
      const t2 = lerp(1760, 1300, ramp(f, 0.3, 0.95));
      schTrain(ctx, t2, 420, 260, '#3a4a6a', null, t);
      label(ctx, 'schlj', 'TWO NIGHT SLEEPERS FROM LONDON, RUNNING LATE', 960, 200, 40, '#f4ecd8', 1, t, 'center');
    } else if (mode === 'shunt') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690'); schTrack(ctx, 830, 220, 1700, '#6a7690');
      schBox(ctx, 960, 560, t);
      ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(600, 640); ctx.lineTo(760, 830); ctx.stroke();
      const lx = lerp(960, 380, ramp(f, 0.1, 0.5)), cx = lerp(1760, 1000, ramp(f, 0.45, 0.85));
      schTrain(ctx, lx, 640, 260, '#7a6a3a', 'THE LOCAL', t);
      schTrain(ctx, cx, 830, 300, '#4a4a52', 'EMPTY COAL TRAIN', t);
    } else if (mode === 'stand') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690'); schTrack(ctx, 830, 220, 1700, '#6a7690');
      schBox(ctx, 960, 560, t);
      schTrain(ctx, 700, 640, 320, '#7a6a3a', null, t);
      schTrain(ctx, 980, 830, 300, '#4a4a52', null, t);
      const pu = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(255,138,76,${0.4 + 0.4 * pu})`; ctx.lineWidth = 7;
      ctx.strokeRect(688, 600, 344, 80);
      label(ctx, 'schll', 'A TRAIN IS STANDING ON THE MAIN LINE', 960, 200, 44, '#ff8a4c', bump(t, cueT(5, 6, 0), cueEnd(5, 8), 0.2), t, 'center');
      label(ctx, 'schlm', 'NO BELL SAYS SO', 960, 320, 40, '#c9d4e8', bump(t, cueT(5, 7, 0), cueEnd(5, 8), 0.2), t, 'center');
    } else {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const ex = lerp(-500, 2300, ramp(f, 0.05, 0.85));
      schTrain(ctx, ex, 420, 380, '#3a4a6a', t >= cueT(5, 13, 0) ? 'THE 6:38 EXPRESS' : 'UP EXPRESS', t, 0.95);
      ctx.strokeStyle = `rgba(255,255,255,${0.2 * (1 - ramp(f, 0.85, 0.95))})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(960, 460); ctx.lineTo(960, 180); ctx.stroke();
    }
  }
  if (sec === 6 && (mode === 'approach' || mode === 'approach2')) {
    schTrack(ctx, 480, 120, 1800);
    schBox(ctx, 1560, 480, t);
    const s = mode === 'approach' ? f : 1;
    const tx = lerp(200, 1120, s);
    schTrain(ctx, tx, 480, 420, '#7a3a2a', 'TROOP TRAIN \u00b7 ABOUT 500 MEN', t);
    ctx.strokeStyle = `rgba(255,80,50,${0.5 + 0.4 * Math.sin(t * 6)})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(1600, 480); ctx.lineTo(1800, 480); ctx.stroke();
    label(ctx, 'schlp', 'THE SIGNAL IS OFF \u2014 THE LINE IS NOT CLEAR', 960, 660, 40, '#ff8a4c', bump(t, cueT(6, 13, 0), cueEnd(6, 13), 0.2), t, 'center');
  }
  if (sec === 9 && mode === 'callbacks') {
    const k = clamp(Math.floor(f * 4.4), 0, 3);
    if (k === 0) { drawBellCU(ctx, t); }
    else if (k === 1) { drawLeverCU(ctx, t, 0.5 + 0.5 * Math.sin(t * 2.4)); }
    else if (k === 2) { ctx.fillStyle = '#e8e2d2'; ctx.fillRect(660, 360, 600, 400); ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(700, 430 + i * 46); ctx.lineTo(1220, 430 + i * 46); ctx.stroke(); } ctx.fillStyle = '#2a2a30'; ctx.save(); ctx.translate(1140 + Math.sin(t * 8) * 10, 470); ctx.rotate(0.8); ctx.fillRect(-7, -60, 14, 84); ctx.restore(); }
    else { drawCollarP(ctx, 960, 540, 150, t, 1); label(ctx, 'cb3', 'THE COLLAR', 960, 850, 40, '#ffd9a8', 1, t, 'center'); }
  }
  if (sec === 9 && mode === 'objects') {
    drawCollarP(ctx, 460, 520, 110, t, 1);
    ctx.fillStyle = '#6a2a24'; ctx.fillRect(830, 420, 260, 200); ctx.fillStyle = '#e8d8a8'; ctx.fillRect(860, 450, 200, 140);
    label(ctx, 'obj1', 'RULE 55', 960, 660, 34, '#f4ecd8', 1, t, 'center');
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1230, 430, 300, 190);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1260, 490 + i * 36); ctx.lineTo(1500, 490 + i * 36); ctx.stroke(); }
    label(ctx, 'obj2', 'THE COLLAR', 460, 700, 34, '#c9d4e8', 1, t, 'center');
    label(ctx, 'obj3', 'THE REGISTER', 1380, 700, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawBellCU(ctx, t) {
  ctx.save(); ctx.translate(960, 480); const sc = 1 + bellAmp(t) * 0.03; ctx.scale(3.2 * sc, 3.2 * sc);
  ctx.fillStyle = '#7a6234'; ctx.beginPath(); ctx.moveTo(-56, 40); ctx.quadraticCurveTo(0, -110, 56, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8843c'; ctx.fillRect(-66, 40, 132, 16);
  ctx.fillStyle = '#5a4626'; ctx.beginPath(); ctx.arc(0, 62, 14, 0, 6.283); ctx.fill();
  ctx.restore();
  const amp = bellAmp(t);
  if (amp > 0.02) { ctx.strokeStyle = `rgba(255,214,150,${0.7 * amp})`; ctx.lineWidth = 6; for (let k = 1; k <= 3; k++) { const rr = 150 + k * 80 + 40 * Math.sin(t * 18); ctx.beginPath(); ctx.arc(960, 470, rr, -2.5, -0.65); ctx.stroke(); ctx.beginPath(); ctx.arc(960, 470, rr, 0.65, 2.5); ctx.stroke(); } }
  label(ctx, 'cb0', 'THE BELL', 960, 850, 40, '#c9d4e8', 1, t, 'center');
}
function drawLeverCU(ctx, t, ang) {
  ctx.save(); ctx.translate(760, 800); ctx.rotate(-ang * 0.5);
  ctx.strokeStyle = '#8a8e9a'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(420, -420); ctx.stroke();
  ctx.fillStyle = '#c8482c'; ctx.fillRect(380, -500, 80, 66);
  ctx.restore();
  drawCollarP(ctx, 1150, 320, 90, t, 1);
  label(ctx, 'cb1', 'THE LEVER', 960, 850, 40, '#c9d4e8', 1, t, 'center');
}
function drawInstruments(ctx, t, amp) {
  for (const [ix, dir] of [[700, 'LINE NORTH'], [1220, 'LINE SOUTH']]) {
    ctx.fillStyle = '#4a3826'; ctx.fillRect(ix - 130, 300, 260, 380);
    ctx.fillStyle = '#33261a'; ctx.fillRect(ix - 110, 320, 220, 300);
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(ix, 470, 88, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ix, 470, 88, 0, 6.283); ctx.stroke();
    const na = -2.4 + (amp > 0.02 ? 1.2 + 1.2 * Math.sin(t * 14) : 1.2);
    ctx.strokeStyle = amp > 0.02 ? '#ff8a4c' : '#8a94a6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ix, 470); ctx.lineTo(ix + Math.cos(na) * 70, 470 + Math.sin(na) * 70); ctx.stroke();
    label(ctx, 'inst' + ix, dir, ix, 760, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawRouteMap(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.strokeStyle = '#6a7690'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(300, 460); ctx.lineTo(1000, 460); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1140, 460); ctx.quadraticCurveTo(1400, 420, 1660, 460); ctx.stroke();
  label(ctx, 'rt1', 'LARBERT', 300, 560, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'rt2', 'LIVERPOOL', 1000, 560, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'rt3', 'GALLIPOLI', 1660, 560, 40, '#f4ecd8', 1, t, 'center');
  const tx = lerp(320, 960, ramp(f, 0.1, 0.5));
  schTrain(ctx, tx, 460, 160, '#7a3a2a', null, t);
    const sx = lerp(1140, 1660, ramp(f, 0.55, 0.95));
  ctx.fillStyle = '#4a5a7a'; ctx.beginPath(); ctx.moveTo(sx - 60, 460); ctx.lineTo(sx + 60, 460); ctx.lineTo(sx + 30, 510); ctx.lineTo(sx - 30, 510); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d4e8'; ctx.fillRect(sx - 16, 410, 32, 44);
}
function drawCarriageCard(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(360, 420, 1200, 240);
  ctx.fillStyle = '#4a3828'; ctx.fillRect(360, 420, 1200, 26); ctx.fillRect(360, 634, 1200, 26);
  for (let i = 0; i < 8; i++) {
    const wx = 420 + i * 140;
    ctx.fillStyle = '#1a140e'; ctx.fillRect(wx, 480, 90, 90);
    const lit = 0.4 + 0.6 * hash(i + 2);
    glow(ctx, wx + 45, 525, 80, '255,190,110', 0.12 * lit);
    ctx.fillStyle = `rgba(255,214,150,${0.25 * lit})`; ctx.fillRect(wx + 8, 488, 74, 74);
  }
  ctx.fillStyle = '#101014'; ctx.beginPath(); ctx.arc(480, 680, 34, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.arc(1440, 680, 34, 0, 6.283); ctx.fill();
  label(ctx, 'crg2', 'GAS RESERVOIRS UNDER THE FLOOR', 960, 830, 40, '#f4ecd8', ramp(f, 0.4, 0.55), t, 'center');
}
function drawCount(ctx, t, f, col) {
  drawSchedBg(ctx);
  ctx.font = 'bold 150px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  const nw = ctx.measureText('226 \u2013 230').width;
  claim('cnt1', 960 - nw / 2 - 16, 340, nw + 32, 170, t);
  ctx.strokeText('226 \u2013 230', 960, 425); ctx.fillStyle = col; ctx.fillText('226 \u2013 230', 960, 425);
  label(ctx, 'cnt2', 'DEAD \u00b7 COUNTS DIFFER \u00b7 THE ROLL WAS LOST', 960, 545, 36, '#f4ecd8', 1, t, 'center');
}
function drawPlaque(ctx, t, a) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2c3654'); g.addColorStop(0.62, '#242e49'); g.addColorStop(1, '#1f2840');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const sx = hash(i) * W, sy = hash(i + 40) * 360, tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1); ctx.fillStyle = `rgba(214,226,248,${0.18 + 0.3 * tw})`; ctx.fillRect(sx, sy, 3, 3); }
  ctx.fillStyle = '#2a3450'; ctx.fillRect(0, 640, W, H - 640);
  ctx.fillStyle = '#333d5c'; ctx.fillRect(0, 640, W, 10);
  ctx.strokeStyle = '#4a5678'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(300, 640); ctx.lineTo(300, 280); ctx.stroke();
  glow(ctx, 300, 286, 110, '255,224,160', 0.22);
  ctx.fillStyle = '#ffe0a0'; ctx.beginPath(); ctx.arc(300, 286, 13, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#3a445e'; ctx.fillRect(920, 560, 20, 80);
  ctx.fillStyle = '#4a5470'; ctx.fillRect(820, 360, 280, 200);
  ctx.fillStyle = '#5a647e'; ctx.fillRect(836, 376, 248, 168);
  ctx.fillStyle = '#8a94a6'; ctx.fillRect(860, 400, 200, 12); ctx.fillRect(860, 424, 200, 12); ctx.fillRect(860, 448, 150, 12);
  label(ctx, 'plq', 'REMEMBERED AT LARBERT STATION', 960, 620, 44, '#f4ecd8', a, t, 'center');
}
function drawChairs(ctx, t) {
  drawSchedBg(ctx);
  for (const [cx, lean] of [[820, -0.05], [1100, 0.05]]) {
    ctx.save(); ctx.translate(cx, 660); ctx.rotate(lean);
    ctx.strokeStyle = '#9aa0ac'; ctx.fillStyle = '#7c828e'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(-58, -210); ctx.moveTo(-58, -210); ctx.lineTo(52, -210); ctx.moveTo(52, -210); ctx.lineTo(52, -60); ctx.stroke();
    ctx.fillRect(-70, -22, 150, 20);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-64, 120); ctx.moveTo(56, 0); ctx.lineTo(70, 120); ctx.moveTo(-30, -10); ctx.lineTo(-38, 118); ctx.moveTo(34, -10); ctx.lineTo(44, 118); ctx.stroke();
    ctx.strokeStyle = '#6a7080'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-58, -150); ctx.lineTo(52, -150); ctx.moveTo(-58, -90); ctx.lineTo(52, -90); ctx.stroke();
    ctx.restore();
  }
  glow(ctx, 960, 400, 500, '200,215,240', 0.07);
}
function drawTrackCircuit(ctx, t, f) {
  drawSchedBg(ctx);
  schTrack(ctx, 620, 260, 1660);
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 4; ctx.setLineDash([22, 18]); ctx.lineDashOffset = -t * 120;
  ctx.beginPath(); ctx.moveTo(300, 620); ctx.lineTo(300, 620); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1660, 620); ctx.lineTo(1660, 620); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#4a5a7a'; ctx.fillRect(250, 560, 100, 130);
  label(ctx, 'tc1', 'BATTERY', 300, 780, 36, '#c9d4e8', 1, t, 'center');
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(1620, 620, 60, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1620, 620, 60, 0, 6.283); ctx.stroke();
  const na = -2.2 + 1.4 * clamp(f * 2, 0, 1);
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1620, 620); ctx.lineTo(1620 + Math.cos(na) * 46, 620 + Math.sin(na) * 46); ctx.stroke();
  label(ctx, 'tc2', 'RELAY', 1620, 780, 36, '#c9d4e8', 1, t, 'center');
  ctx.strokeStyle = 'rgba(255,217,168,0.75)'; ctx.lineWidth = 4; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(300, 560); ctx.lineTo(300, 500); ctx.lineTo(1660, 500); ctx.lineTo(1660, 556); ctx.stroke(); ctx.setLineDash([]);

}
function drawPages(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 12; i++) { const yy = 700 - i * 22; ctx.fillStyle = i % 2 ? '#e8e2d2' : '#f0ead8'; ctx.fillRect(700, yy - 14, 520, 20); }
  ctx.font = 'bold 44px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40,40,48,0.8)'; ctx.fillText('...', 960, 300);
}
function drawGates(ctx, t, f) {
  drawSchedBg(ctx);
  schTrack(ctx, 560, 200, 1720);
  const op = ramp(f, 0.2, 0.8);
  for (const gx of [760, 1160]) {
    ctx.save(); ctx.translate(gx, 620); ctx.rotate(-op * 1.35);
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(430, 0); ctx.stroke();
    ctx.lineWidth = 12;
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#c9d4e8' : '#c8482c'; ctx.beginPath(); ctx.moveTo(i * 120 - 60, -16); ctx.lineTo(i * 120 + 60, 16); ctx.stroke(); }
    ctx.fillStyle = '#8a8e9a'; ctx.beginPath(); ctx.arc(-90, 0, 26, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#5a6070'; ctx.fillRect(-104, -8, 28, 130);
    ctx.restore();
  }
}
function drawChairG(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(S(x - 30), Y(-104), 60 * z, 12 * z);
  ctx.fillRect(S(x - 30), Y(-104), 10 * z, 104 * z);
  ctx.fillRect(S(x + 20), Y(-104), 10 * z, 104 * z);
  ctx.fillRect(S(x + 20), Y(-226), 10 * z, 122 * z);
  ctx.fillRect(S(x - 30), Y(-226), 60 * z, 10 * z);
}
function drawSc0(ctx, cam, t) {
  drawBoxInt(ctx, layer(cam, 1), t);
  const L = layer(cam, 1), { sec, shot, f } = shotAt(t);
  const F = keeperFace(t), pal = keeperPal(t);
  if (shot === 1) {
    const g = leverGrip(LEVX.indexOf(COLX), t);
    figAt(ctx, L, g.x, g.y, pal, POSE('lever'), F, t);
    drawLeverFrame(ctx, L, t);
  } else if (shot === 3) {
    fig(ctx, L, 40, 0, pal, keeperPose(t), F, t);
    drawLeverFrame(ctx, L, t);
  } else if (shot === 2) {
    drawChairG(ctx, L, kpos(t).x);
    fig(ctx, L, kpos(t).x, 0, pal, keeperPose(t), F, t);
    fig(ctx, L, kpos(t).x + 260, 0, PALS.brown, POSE('stand'), { psi: 0, gx: 0.5, blink: blinkAmt(t) }, t);
  } else {
    drawLeverFrame(ctx, L, t);
  }
}
function drawSc1(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot <= 1) { drawBoxExt(ctx, cam, t); if (shot === 0 || shot === 1) { const L = layer(cam, 1), sp = kspeed(t); figure(ctx, L, kpos(t).x, 0, keeperPal(t), keeperPose(t), keeperFace(t), t, { f: clamp(1.043 / Math.max(0.4, L.zl), 0.5, 2.2), speed: Math.abs(sp), vx: sp, gaitPh: gaitPhAt(GP, t) }); } }
  else drawSchematic(ctx, t, shot === 2 ? 'map' : 'why');
}
function drawSc2(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot <= 2) drawSchematic(ctx, t, shot === 0 ? 'inst' : 'line');
  else {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    if (shot >= 4) {
      const w = WINI[1];
      const s = 0.20 * L.zl, wcx = L.sx(w.x + w.w / 2), railY = L.sy(w.y + w.h * 0.55);
      const Lw = { zl: s, sx: wx => wcx + (wx - (w.x + w.w / 2)) * s, sy: wy => railY + (wy - RAIL_Y) * s };
      ctx.save(); ctx.beginPath(); ctx.rect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl); ctx.clip();
      ctx.fillStyle = '#0a0e18'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
      THROUGH_WINDOW = true;
      drawTrainW(ctx, Lw, 5844, t, '#55402f', 'local');
      THROUGH_WINDOW = false;
      ctx.fillStyle = 'rgba(255,196,120,0.10)'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
      ctx.restore();
      ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * L.zl;
      ctx.beginPath(); ctx.moveTo(L.sx(w.x + w.w / 2), L.sy(w.y + w.h)); ctx.lineTo(L.sx(w.x + w.w / 2), L.sy(w.y)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L.sx(w.x), L.sy(w.y + w.h / 2)); ctx.lineTo(L.sx(w.x + w.w), L.sy(w.y + w.h / 2)); ctx.stroke();
    }
    if (keeperPose(t).name === 'write') {
      const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), keeperPose(t), keeperFace(t), t);
      drawPenInHand(ctx, L, d.handR);
    } else {
      fig(ctx, L, kpos(t).x, 0, keeperPal(t), keeperPose(t), keeperFace(t), t);
    }
  }
}
function drawSc3(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot === 0 || shot === 1) { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); const g = leverGrip(LEVX.indexOf(COLX), t); figAt(ctx, L, g.x, g.y, keeperPal(t), POSE('lever'), keeperFace(t), t); drawLeverFrame(ctx, L, t); }
  else if (shot === 2) drawSchematic(ctx, t, 'rule55');
  else if (shot === 3) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), keeperPose(t), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
  }
  else {
    drawSchedBg(ctx);
    drawCollarP(ctx, 460, 520, 110, t, 1);
    ctx.fillStyle = '#6a2a24'; ctx.fillRect(830, 420, 260, 200); ctx.fillStyle = '#e8d8a8'; ctx.fillRect(860, 450, 200, 140);
    label(ctx, 'obj1b', 'RULE 55', 960, 660, 34, '#f4ecd8', 1, t, 'center');
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1230, 430, 300, 190);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1260, 490 + i * 36); ctx.lineTo(1500, 490 + i * 36); ctx.stroke(); }
    label(ctx, 'obj2b', 'THE COLLAR', 460, 700, 34, '#c9d4e8', 1, t, 'center');
    label(ctx, 'obj3b', 'THE REGISTER', 1380, 700, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawSc4(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot <= 1) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const Me = { psi: 1, gx: 0.5, blink: blinkAmt(t) }, Ti = { psi: 0, gx: -0.5, blink: blinkAmt(t) };
    const g = leverGrip(LEVX.indexOf(COLX), t);
    figAt(ctx, L, g.x, g.y, PALS.night, POSE('lever'), Me, t);
    fig(ctx, L, 880, 0, PALS.brown, shot === 0 ? POSE('stand') : POSE('stare'), Ti, t);
    drawLeverFrame(ctx, L, t);
  } else if (shot === 2) drawSchematic(ctx, t, 'map');
  else if (shot === 3) drawSchematic(ctx, t, 'map');
  else if (shot === 4 || shot === 5) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), POSE('write'), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
  }
  else {
    drawBoxInt(ctx, layer(cam, 1), t); ctx.fillStyle = 'rgba(6,9,18,0.45)'; ctx.fillRect(0, 0, W, H); const L = layer(cam, 1);
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), POSE('write'), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
  }
}
function drawSc5(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot === 0) { drawBoxExt(ctx, cam, t); const L = layer(cam, 1); fig(ctx, L, 760, 0, keeperPal(t), keeperPose(t), keeperFace(t), t); drawTrainW(ctx, L, lerp(-1000, 6520, ramp(st.f, 0.06, 0.9)), t, '#3a4a6a', 'express'); }
  else if (shot === 1) drawSchematic(ctx, t, 'late');
  else if (shot === 2) drawSchematic(ctx, t, 'shunt');
  else if (shot === 3) drawSchematic(ctx, t, 'stand');
  else if (shot === 4) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const w = WINI[1];
    const s = 0.20 * L.zl, wcx = L.sx(w.x + w.w / 2), railY = L.sy(w.y + w.h * 0.55);
    const Lw = { zl: s, sx: wx => wcx + (wx - (w.x + w.w / 2)) * s, sy: wy => railY + (wy - RAIL_Y) * s };
    ctx.save(); ctx.beginPath(); ctx.rect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl); ctx.clip();
    ctx.fillStyle = '#0a0e18'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    THROUGH_WINDOW = true;
    drawTrainW(ctx, Lw, 5844, t, '#55402f', 'local');
    THROUGH_WINDOW = false;
    ctx.fillStyle = 'rgba(255,196,120,0.10)'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    ctx.restore();
    ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * L.zl;
    ctx.beginPath(); ctx.moveTo(L.sx(w.x + w.w / 2), L.sy(w.y + w.h)); ctx.lineTo(L.sx(w.x + w.w / 2), L.sy(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.sx(w.x), L.sy(w.y + w.h / 2)); ctx.lineTo(L.sx(w.x + w.w), L.sy(w.y + w.h / 2)); ctx.stroke();
    fig(ctx, L, -920, 0, PALS.brown, POSE('stare'), { psi: 0, gx: 0.5, blink: blinkAmt(t) }, t);
    fig(ctx, L, -840, 0, PALS.grey2, POSE('stand'), { psi: 0, gx: 0.4, blink: blinkAmt(t) }, t);
    fig(ctx, L, 1080, 0, PALS.night, POSE('stand'), { psi: 0, gx: -0.5, blink: blinkAmt(t) }, t);
    fig(ctx, L, 40, 0, PALS.brown, POSE('stare'), keeperFace(t), t);
    drawLeverFrame(ctx, L, t);
    label(ctx, 'schln', 'TINSLEY ARRIVES ON THAT VERY TRAIN', 960, 840, 40, '#f4ecd8', bump(t, cueT(5, 9, 0), cueEnd(5, 9), 0.2), t, 'center');
  }
  else if (shot === 5) {
    drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1);
    const w = WINI[1];
    const s = 0.20 * L.zl, wcx = L.sx(w.x + w.w / 2), railY = L.sy(w.y + w.h * 0.55);
    const Lw = { zl: s, sx: wx => wcx + (wx - (w.x + w.w / 2)) * s, sy: wy => railY + (wy - RAIL_Y) * s };
    const ex638 = lerp(2200, -2400, ramp(t, cueT(5, 13, 0), cueT(5, 13, 0) + 3.4));
    ctx.save(); ctx.beginPath(); ctx.rect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl); ctx.clip();
    ctx.fillStyle = '#0a0e18'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    THROUGH_WINDOW = true;
    drawTrainW(ctx, Lw, ex638, t, '#3a4a6a', 'express');
    THROUGH_WINDOW = false;
    ctx.fillStyle = 'rgba(255,196,120,0.10)'; ctx.fillRect(L.sx(w.x), L.sy(w.y), w.w * L.zl, w.h * 0.55 * L.zl);
    ctx.restore();
    ctx.strokeStyle = '#151a26'; ctx.lineWidth = 10 * L.zl;
    ctx.beginPath(); ctx.moveTo(L.sx(w.x + w.w / 2), L.sy(w.y + w.h)); ctx.lineTo(L.sx(w.x + w.w / 2), L.sy(w.y)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.sx(w.x), L.sy(w.y + w.h / 2)); ctx.lineTo(L.sx(w.x + w.w), L.sy(w.y + w.h / 2)); ctx.stroke();
    const d = figAt(ctx, L, -140, PAPER.y - 2, keeperPal(t), POSE('write'), keeperFace(t), t);
    drawPenInHand(ctx, L, d.handR);
    label(ctx, 'schlo', 'IT RUNS THROUGH THE SECTION \u2014 SAFELY', 960, 840, 40, '#f4ecd8', bump(t, cueT(5, 13, 0), cueEnd(5, 13), 0.2), t, 'center');
  }
  else drawSchematic(ctx, t, 'express');
}
function drawSc6(ctx, cam, t, st) {
  const sst = shotAt(t);
  if (sst.shot === 0) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const g = leverGrip(0, t);
    figAt(ctx, L, g.x, g.y, PALS.brown, POSE('lever'), keeperFace(t), t);
    fig(ctx, L, -920, 0, PALS.grey2, POSE('stand'), { psi: 0, gx: 0.5, blink: blinkAmt(t) }, t);
    drawLeverFrame(ctx, L, t);
  } else if (sst.shot <= 2) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const g = leverGrip(0, t);
    figAt(ctx, L, g.x, g.y, PALS.brown, POSE('lever'), keeperFace(t), t);
    drawLeverFrame(ctx, L, t);
  } else if (sst.shot >= 3 && sst.shot <= 5) {
    drawBoxExt(ctx, cam, t);
    const L = layer(cam, 1), z2 = L.zl * 0.52;
    const Lf = { zl: z2, sx: wx => 960 + (wx - cam.x) * z2, sy: wy => L.sy(RAIL_Y - 260) + (wy - RAIL_Y) * z2 };
    drawTrainW(ctx, Lf, 10200, t, '#55402f', 'local', null, 1.5);
    const s6 = AE(6) - AS(6);
    drawTrainW(ctx, L, lerp(-1900, 1400, ramp(t, AS(6) + 0.37 * s6, AS(6) + 0.68 * s6)), t, '#4a3f30', 'troop');
  } else drawSchematic(ctx, t, 'approach2');
}
function drawSc7(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawRouteMap(ctx, t, f);
  else if (shot === 1) drawCarriageCard(ctx, t, f);
  else if (shot === 2) drawCount(ctx, t, f, '#ff8a4c');
  else drawPlaque(ctx, t, bump(t, cueT(7, 10, 0) - 1.2, AE(7) - 0.1, 0.2));
}
function drawSc8(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0 || shot === 1) drawChairs(ctx, t);
  else if (shot === 2 || shot === 3) {
    if (t >= cueT(8, 12, 0) - 0.25 && t <= cueEnd(8, 13) + 0.1) {
      ctx.fillStyle = '#0c101c'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1a2233'; ctx.fillRect(0, 700, W, 60);
      ctx.strokeStyle = '#3a4356'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 722); ctx.lineTo(W, 722); ctx.moveTo(0, 740); ctx.lineTo(W, 740); ctx.stroke();
    } else drawTrackCircuit(ctx, t, f);
  }
  else if (shot === 4) drawPages(ctx, t, f);
  else drawGates(ctx, t, f);
}
function drawSc9(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawBoxExt(ctx, cam, t); }
  else if (shot === 1) drawSchematic(ctx, t, 'callbacks');
  else if (shot === 2) drawSchematic(ctx, t, 'objects');
  else if (shot === 3) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const g = leverGrip(LEVX.indexOf(COLX), t);
    drawLeverFrame(ctx, L, t);
    drawCollarP(ctx, L.sx(g.x), L.sy(g.y) + 34 * L.zl, 30 * L.zl, t, 1);
  }
  else { drawBoxInt(ctx, layer(cam, 1), t); ctx.fillStyle = 'rgba(6,9,18,0.55)'; ctx.fillRect(0, 0, W, H); }
}
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  THROUGH_WINDOW = false;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (isBlack(t)) {
    ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
    overlays(ctx, t);
    captions(ctx, t);
    return;
  }
  if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
  const ext = exteriorNow(t);
  ctx.fillStyle = ext ? skyAt(t).bot : '#3a3f52'; ctx.fillRect(0, 0, W, H);
  if (sec === 0) drawSc0(ctx, cam, t);
  else if (sec === 1) drawSc1(ctx, cam, t);
  else if (sec === 2) drawSc2(ctx, cam, t);
  else if (sec === 3) drawSc3(ctx, cam, t, st);
  else if (sec === 4) drawSc4(ctx, cam, t, st);
  else if (sec === 5) drawSc5(ctx, cam, t, st);
  else if (sec === 6) drawSc6(ctx, cam, t, st);
  else if (sec === 7) drawSc7(ctx, cam, t, st);
  else if (sec === 8) drawSc8(ctx, cam, t, st);
  else drawSc9(ctx, cam, t, st);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const sx = (((hash(i) * 2300 + t * (30 + 300 * wind(t) * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.06 + 0.06 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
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
function synth() {
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(4242), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const AMB = [0.2, 0.55, 0.14, 0.2, 0.2, 0.4, 0.35, 0.1, 0.08, 0.5];
  let l1 = 0, w1 = 0, w2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, w = wind(t), sec = sceneAt(t);
    const inside = [1, 0, 1, 1, 1, 1, 1, 0, 0, 0][sec] || 0;
    if (isBlack(t)) { w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03; a[i] += (w1 - w2) * 0.008; continue; }
    l1 += (n - l1) * 0.012; const sw = Math.pow(0.5 + 0.5 * Math.sin(TAU * t / 7.3 + 1), 2);
    a[i] += 0.75 * l1 * (0.35 + 0.65 * sw) * 2.4 * 0.08 * AMB[sec] * (1 - inside * 0.8);
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03; const gust = 0.6 + 0.4 * Math.sin(TAU * t * 0.23 + 2) * Math.sin(TAU * t * 0.11 + 1);
    a[i] += (w1 - w2) * 3.4 * (0.015 + 0.13 * w * w) * gust * (1 - inside * 0.85);
    a[i] += Math.sin(TAU * (520 + 260 * w * gust) * t + 2 * Math.sin(TAU * 3 * t)) * 0.003 * w * w * w * (1 - inside * 0.9);
    if (sec === 0) a[i] += Math.sin(TAU * 58 * t) * 0.012 * (0.6 + 0.4 * Math.sin(TAU * 0.4 * t));
    if (sec === 6 && t > cueT(6, 10, 0)) { const u = clamp((t - cueT(6, 10, 0)) / Math.max(0.1, BLACK_T - cueT(6, 10, 0)), 0, 1); a[i] += Math.sin(TAU * 31 * t) * 0.16 * u * u + (rnd() * 2 - 1) * 0.02 * u * u; }
  }
  const bell = (t0, n) => { for (let k = 0; k < (n || 1); k++) burst(t0 + k * 0.42, 1.5, (u) => { let s = 0; for (const [f, g] of [[1244, 1], [1568, 0.6], [2093, 0.35]]) s += Math.sin(TAU * f * u) * g * Math.exp(-u * (2.6 + f / 900)); return 0.09 * s * Math.exp(-u * 1.2); }); };
  for (const b of BELL_EV) bell(b, b > cueT(2, 4, 0) - 0.01 && b < cueT(2, 8, 0) ? 2 : 1);
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  clunk(cueT(0, 0, 0) + 0.5, 0.12, 130);
  clunk(cueT(3, 1, 0) + 0.7, 0.14, 95); clunk(cueT(3, 1, 0) + 0.78, 0.09, 150);
  clunk(cueT(6, 13, 0) + 0.25, 0.2, 90); clunk(cueT(6, 13, 0) + 0.33, 0.1, 140);
  clunk(cueT(9, 3, 0) + 0.4, 0.1, 110);
  const pen = (t0, d) => { for (let u = 0; u < d; u += 0.09) { const tt = t0 + u; burst(tt, 0.07, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.05 * lp * Math.sin(Math.PI * Math.min(1, v / 0.07)); }); } };
  for (const [s, c] of [[2, 8], [4, 12], [4, 13], [5, 12], [6, 4]]) pen(cueT(s, c, 0) + 0.2, Math.min(3.2, LINES[G(s, c)].max - 0.4));
  const whoosh = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, u / d))); return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)) * 1.8; }); };
  whoosh(cueT(5, 13, 0), 3.2, 0.5);
  whoosh(BLACK_T + 0.8, 2.4, 0.32);
  whoosh(cueT(6, 11, 0), 3.4, 0.24);
  burst(0.15, 2.2, (u) => 0.05 * Math.sin(TAU * 49 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)));
  { const te = AS(9) + (AE(9) - AS(9)) * 0.86; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, u - 6.5) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
  for (const st of stepTimes(AS(1), AE(1))) { let lp = 0; burst(st, 0.2, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.3; return 0.12 * lp * 1.6 * Math.exp(-u * 24); }); }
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
  fs.writeFileSync(path.join(OUT, 'signalman_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 2 \u2014 WHAT DID A RAILWAY SIGNALMAN ACTUALLY DO ALL DAY? (Quintinshill, 22 May 1915) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the line "Six forty-nine." lands after a deliberate silence.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED \u2014 block system (one train per section, bell codes, train register); Rule 55 (three minutes, driver sends a man to remind the signalman); the shift arrangement (Tinsley rode the local, arrived about half past six, Meakin stayed on, movements on paper copied later); the local shunted to the southbound main and an empty coal train into the loop; 6:38 express passed safely; the Rule 55 fireman signed the register without reminding; 6:42 troop train offered and accepted; second express accepted; 6:47 signal pulled off; collision about 6:49; the 1/7th Royal Scots, about 500 men, Larbert to Liverpool en route to Gallipoli; gas-lit wooden carriages; soldiers\u2019 roll lost, dead counted from about 226 to 230; 82 not identified; worst railway disaster in Britain; verdicts \u2014 Meakin eighteen months, Tinsley three years, the fireman not guilty; the Board of Trade inquiry blamed "want of discipline" and said track circuits would have prevented it; a railway journal counted 30 similar incidents between 1896 and 1908, none prosecuted; both men released in December 1916.\nHEDGED ON SCREEN \u2014 Tinsley\u2019s epilepsy ("may have contributed" \u2014 his doctor\u2019s note); the death toll shown as a range; the trial month only ("September").\nNOT SHOWN \u2014 the impact, the fire, the injured or the dead; no soldier is named or drawn; the disaster is carried by a cut to black and the numbers.\n';
  fs.writeFileSync(path.join(OUT, 'signalman_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'signalman_mix_voice.sh'), `#!/bin/sh
# usage: ./signalman_mix_voice.sh signalman_2_5d.mp4 signalman_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'signalman_voice_build.sh'), `#!/bin/sh
# usage: ./signalman_voice_build.sh out/signalman_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
// ── CLI ──────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of arg.split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `signalman_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, canvas.toBuffer('image/png')); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'signalman_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const FFBIN = process.env.FFMPEG_BIN || 'ffmpeg';
    const wav = path.join(OUT, 'signalman_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `signalman_${DEEP ? '2_5d' : '2d'}.mp4`);
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(canvas.data())) await new Promise(r => ff.stdin.once('drain', r)); if (i % 500 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
