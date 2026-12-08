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
const TAILS = [4, 4, 4, 4, 4, 4, 5, 5, 5, 4, 6];                                       // visual beats after each section
const CDUR = [[3.657143,6.164898,3.474286,1.802449,3.552653,3.73551,2.690612,3.134694,3.134694,3.265306],[5.459592,4.91102,4.702041,1.906939,3.94449,1.985306,1.776327,2.847347,2.847347,1.671837],[1.724082,3.787755,3.213061,2.298776,4.231837,3.317551,3.552653,2.403265,3.970612],[3.787755,3.84,1.906939,4.284082,3.866122,3.134694,3.866122,0.705306,1.436735],[2.168163,3.526531,6.452245,5.172245,3.892245,2.246531,3.970612,4.153469,2.873469,2.272653,2.115918,5.198367,4.153469,4.257959],[2.56,5.642449,2.403265,4.623673,2.142041,2.377143,3.578776,3.657143,3.004082,2.194286,4.075102,1.593469,3.265306,2.324898,2.66449,2.481633,4.493061],[4.101224,3.395918,3.813878,0.888163,2.951837,1.828571,2.377143,0.600816,3.343673,3.004082,4.989388,2.35102],[5.511837,2.821224,3.030204,2.089796,3.343673,4.231837,3.787755,3.134694,1.880816,2.690612,2.403265,3.160816,2.011429,1.906939,2.899592,4.675918,2.037551,3.709388,4.04898],[4.963265,0.888163,3.186939,2.246531,3.291429,1.802449,2.873469,2.246531,0.653061,0.600816,2.847347,1.828571,3.892245,3.709388,1.515102,4.179592,4.284082,2.377143,3.265306,2.272653],[3.657143,8.646531,2.45551],[4.04898,1.28,3.395918,3.970612,2.821224,5.302857,2.272653,4.414694]];
const ICGAP = 0.08;                                                                    // short pause between caption cues
const VDUR = CDUR.map(cs => cs.reduce((a, b) => a + b, 0) + (cs.length - 1) * ICGAP);
const SEC = []; { let acc = LEAD; for (let i = 0; i < VDUR.length; i++) { const t0 = acc, t1 = t0 + VDUR[i] + TAILS[i]; SEC.push({ t0, t1, dur: VDUR[i] }); acc = t1 + GAP; } }
const DUR = SEC[SEC.length - 1].t1 + OUTRO;
const AS = i => (i === 0 ? 0 : SEC[i].t0 - GAP / 2), AE = i => (i === SEC.length - 1 ? DUR : SEC[i].t1 + GAP / 2);
function sceneAt(t) { for (let i = 0; i < SEC.length; i++) if (t < AE(i)) return i; return SEC.length - 1; }
// ── captions locked to the measured cue clips (one cue list for captions AND cards) ──
const NARR = require('./narration.json');
function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of text.split(/\s+/)) { if (!tok) continue; cur.push(tok); if (/[.!?]["')\]]?$/.test(tok) && !/^(Mr|Mrs|Dr|St|No)\.$/.test(tok)) { sents.push(cur); cur = []; } }
  if (cur.length) sents.push(cur);
  const cues = [];
  const emit = ws => { if (ws.length <= maxW) { cues.push(ws.join(' ')); return; } const bounds = []; for (let i = 0; i < ws.length - 1; i++) if (/[,;:\u2014]$/.test(ws[i])) bounds.push(i); if (!bounds.length) { cues.push(ws.join(' ')); return; } let best = bounds[0], bd = Infinity; for (const b of bounds) { const d = Math.abs(b + 1 - (ws.length - b - 1)); if (d < bd) { bd = d; best = b; } } emit(ws.slice(0, best + 1)); emit(ws.slice(best + 1)); };
  for (const ws of sents) emit(ws);
  return cues;
}
const CUES = NARR.map(t => splitCues(t));
const cueFind = (sec, re) => { const i = CUES[sec].findIndex(c => re.test(c)); if (i < 0) throw new Error('cue not found in sec ' + sec + ': ' + re); return i; };
function makeLines(i) {
  const cues = CUES[i];
  const norm = s => s.replace(/\s+/g, ' ').trim();
  if (norm(cues.join(' ')) !== norm(NARR[i])) throw new Error('cue text mismatch sec ' + i + ' - caption diff would not be empty');
  const durs = CDUR[i];
  if (cues.length !== durs.length) throw new Error(`cue count mismatch sec ${i}: ${cues.length} text vs ${durs.length} measured`);
  const t0 = SEC[i].t0; let cum = 0; const out = [];
  for (let k = 0; k < cues.length; k++) {
    const st = t0 + cum;
    cum += durs[k] + (k + 1 < cues.length ? ICGAP : 0);
    const en = k + 1 < cues.length ? t0 + cum - ICGAP + 0.24 : t0 + cum + 0.4;
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], hot: /forgotten jobs|subscribe/i.test(cues[k]) ? 1 : 0 });
  }
  return out;
}
const LINES = [];
for (let i = 0; i < NARR.length; i++) LINES.push(...makeLines(i));
const CUE_T = LINES.map(l => l.t);
const CUE_SEC = []; for (let i = 0; i < NARR.length; i++) for (let k = 0; k < CDUR[i].length; k++) CUE_SEC.push(i);
const G = (sec, cue) => CUE_SEC.indexOf(sec) + cue;                                    // global cue index
const cueT = (sec, cue, off) => CUE_T[G(sec, cue)] + (off || 0);
const cueEnd = (sec, cue) => { const g = G(sec, cue); return g + 1 < LINES.length && CUE_SEC[g + 1] === sec ? CUE_T[g + 1] - 0.24 : CUE_T[g] + LINES[g].max + 2.2; };
const TT0 = cueT(0, cueFind(0, /^Stay for one day/), 0), TT1 = AS(1) - 0.35; // title card, holds over the hook tail
const isBlack = t => false;                                                            // no dead section in this episode
// ── shots: boundaries snap to the first word of a cue (picture = function of the cue list) ──
const SHOT_CUES = [[0, 2, 3, 5, 8], [0, 3, 5], [0, 4, 5, 7], [0, 1, 2, 5], [0, 3, 4, 5, 12], [0, 2, 4, 5, 8, 9, 15], [0, 1, 9], [0, 1, 8, 12, 18], [0, 1, 4, 5, 10, 13, 15, 16, 18], [0, 2], [0, 1, 5]]; // 50 shots, each starting on the first word of its brief row
const SHOTF = SHOT_CUES.map((cues, sec) => {
  const durs = CDUR[sec], tot = VDUR[sec];
  const span = AE(sec) - AS(sec);                                                        // fractions are of the full span so boundaries land exactly on cue starts
  return cues.map(c => { let acc = 0; for (let k = 0; k < c; k++) acc += durs[k] + ICGAP; return clamp((GAP / 2 + acc) / span, 0, 1); }).concat([1]);
});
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
function camAt(t) {
  const { sec, shot, f } = shotAt(t);
  const C = (z, x, y) => ({ z, x, y });
  const wide = C(1.0, 960, -540);                                                       // diagrams, exteriors, the quiet desk
  const cab = C(1.0, 452, -300);                                                        // one operator at a cabin desk (feet clear of the captions)
  const room = C(1.0, 430, -300);                                                       // the wireless room, both operators in frame
  if (sec === 0) {                                                                      // hook: calif exterior, evans cabin, titanic night, evans close, glide to the room
    if (shot === 1 || shot === 3) return cab;
    if (shot === 4) return room;
    return wide;
  }
  if (sec === 1) return shot === 1 ? room : wide;                                       // three-room cutaway, the pair, pan along the dark ship
  if (sec === 2) return shot === 0 ? wide : room;                                       // rota bars, handover, bunk-to-desk, ledger insert
  if (sec === 3) return wide;                                                           // forms, hand insert, strip map, boat deck (all screen-space)
  if (sec === 4) return shot === 4 ? room : wide;                                       // silent room, inserts, mast tilt, reach circle, the repair
  if (sec === 5) return (shot === 3 || shot === 4) ? room : wide;                       // icons, lord's table, antillian, phillips, slip walk, inquiries, mesaba
  if (sec === 6) return shot === 0 || shot === 1 ? cab : wide;                          // one desk one chair, sun crossing + bar, compare bars
  if (sec === 7) return shot === 2 ? cab : wide;                                        // split, reply cards, evans stops, detector insert, dark calif
  if (sec === 8) return shot >= 1 && shot <= 4 || shot === 7 ? cab : wide;              // carpathia, cottam cabin, inserts, captain, turn, CQD room
  if (sec === 9) return wide;                                                           // the Act page, three clocks
  if (sec === 10) {                                                                     // ending: the quiet desk, five inserts, the ship at night
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.1, 1.16, u), lerp(260, 220, u), lerp(-380, -350, u)); }
    return wide;
  }
  return wide;
}
// ── sky / sea / ground / fog (kit recipes, parameterised by section colour script) ──
function lerpHex(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44'],
  ['#101626', '#182034', '#182034', '#232c44']];

function skyAt(t) {
  const sec = sceneAt(t), s = SKY_SEC[sec]; if (!s) return { top: '#0a1124', bot: '#17233d' };
  const u = clamp((t - AS(sec)) / (AE(sec) - AS(sec)), 0, 1);
  return { top: lerpHex(s[0], s[2], u), bot: lerpHex(s[1], s[3], u) };
}
const nightAmt = t => 1;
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
const wind = t => 0.05 + 0.03 * Math.sin(t * 0.17);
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

// ── (Ep1 lighthouse scenery removed — Ep4 uses cabins, the wireless room and schematics) ──
// ── keeper palettes (colour script) ──
const BASEP = { skin: '#d8b08a', skinD: '#b58c66', hair: '#2b211b', shoe: '#2a211c', torsoW: 26, legW: 11, armW: 10, hood: 0, skirt: 1, trim: '#8a6a1c', belt: '#3a2a22', windSh: 0 };
const PALS = {
  marconi: { ...BASEP, shirt: '#ece6d8', shirtD: '#c9c2b2', pants: '#343941', pantsD: '#272b32', vest: '#2c313b', trim: '#8a7a4c', belt: '#1d2126' },   // 1912 Marconi civilian dress: white shirt, dark waistcoat and trousers, no cap

  night: { ...BASEP, shirt: '#9aa2b0', shirtD: '#767e8c', pants: '#6a7080', pantsD: '#4e5460', trim: '#5a6070', belt: '#3a3f4c' },
  tunic: { ...BASEP, shirt: '#dccca4', shirtD: '#b6a47a', pants: '#5a5344', pantsD: '#423d32', cap: '#2d3a5c', trim: '#8a3b2c', belt: '#5a2f22' },
  navy:  { ...BASEP, shirt: '#2d3f66', shirtD: '#22304c', pants: '#22304c', pantsD: '#182238', cap: '#1c2942', trim: '#8a6a1c' },
  brown: { ...BASEP, shirt: '#7a5a3a', shirtD: '#5c4429', pants: '#4a3a28', pantsD: '#372b1e', cap: '#3a2c20', trim: '#8a6a1c' },
  oil:   { ...BASEP, shirt: '#d7b244', shirtD: '#a9872a', pants: '#3a4660', pantsD: '#2a3249', cap: '#2d4678', trim: '#8a6a1c' },
  grey2: { ...BASEP, shirt: '#b0b6c0', shirtD: '#8c929c', pants: '#5a6070', pantsD: '#424754', trim: '#5a6070' },
  kate:  { ...BASEP, shirt: '#2b3a6b', shirtD: '#202c50', pants: '#232f52', pantsD: '#1a2340', hair: '#4a3526', bun: 1, trim: '#d8d8e0', belt: '#1a2340', apron: '#e8e6df' },
};
const KEEPO = { ...PALS.oil };
const PALSEC = ['marconi', 'marconi', 'marconi', 'marconi', 'marconi', 'marconi', 'marconi', 'marconi', 'marconi', 'marconi', 'marconi'];
const keeperPal = t => PALSEC[sceneAt(t)] === 'oil' ? KEEPO : PALS[PALSEC[sceneAt(t)]];

// ── operator paths / poses / faces per section ──
const OPEX = -100;                                                                       // seated operator x in the cabin / wireless-room world
const ASSTX = 430;                                                                       // the second operator (assistant) x in the wireless room
function kpos(t) {
  const { sec, shot } = shotAt(t);
  if (sec === 0) return shot === 1 || shot === 3 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };   // evans alone in his cabin
  if (sec === 1) return shot === 1 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };                 // the pair in the Marconi room
  if (sec === 2) return shot === 1 ? { x: OPEX, y: 0, vis: 1 } : shot === 2 ? { x: 880, y: 0, vis: 1 } : shot === 3 ? { x: 650, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };   // 650 = ASX (p4 const, not yet initialised at load time)
  if (sec === 3) return { x: OPEX, y: 0, vis: 0 };                                       // traffic: screen-space inserts and the deck walk
  if (sec === 4) return shot === 4 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 5) return shot === 3 || shot === 4 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 6) return shot === 0 || shot === 1 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };   // evans at his own desk
  if (sec === 7) return shot === 2 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 8) return shot >= 1 && shot <= 4 || shot === 7 || shot === 8 ? { x: OPEX, y: 0, vis: 1 } : { x: OPEX, y: 0, vis: 0 };
  if (sec === 9) return { x: OPEX, y: 0, vis: 0 };
  if (sec === 10) return { x: OPEX, y: 0, vis: 0 };                                     // ending: the quiet desk, no figure
  return { x: OPEX, y: 0, vis: 0 };
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const { sec, shot, f } = shotAt(t);
  const WRITE = poseAt([[0, 'sit', { Rs: 60, Re: 14 }], [0.5, 'sit', { Rs: 70, Re: 8 }], [1, 'sit', { Rs: 60, Re: 14 }]], f * 2 % 1);   // pen on the page
  const SEND = poseAt([[0, 'sit', { Rs: 55, Re: 20 }], [0.5, 'sit', { Rs: 45, Re: 26 }], [1, 'sit', { Rs: 55, Re: 20 }]], f * 2 % 1);   // fingers on the key
  const STILL = poseAt([[0, 'sit', {}]], 0);
  if (sec === 0) return shot === 1 || shot === 3 ? SEND : STILL;                        // evans listens and taps, then the phones come down
  if (sec === 1) return SEND;
  if (sec === 2) return shot === 1 ? WRITE : STILL;                                     // handover, then the midnight walk, then the assistant writes
  if (sec === 3) return STILL;
  if (sec === 4) return shot === 4 ? SEND : STILL;                                      // the repair
  if (sec === 5) return shot === 3 || shot === 4 ? SEND : STILL;                        // phillips tilts his head and taps a short reply
  if (sec === 6) return shot === 0 || shot === 1 ? SEND : STILL;                        // evans on watch
  if (sec === 7) return shot === 2 ? STILL : SEND;
  if (sec === 8) return shot === 2 || shot === 3 ? WRITE : SEND;                        // cottam turns his head and writes on a pad
  if (sec === 9) return STILL;
  if (sec === 10) return STILL;
  return STILL;
}
function keeperFace(t) {
  const { sec, shot } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.8, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0 && shot >= 1) { F.gx = 0.6 + 0.2 * Math.sin(t * 0.7); F.gy = 0.12 * Math.sin(t * 0.41); }
  if (sec === 1) { F.psi = 0; F.gx = 0.7; }
  if (sec === 2 && shot === 1) { F.psi = 0; F.pitch = 0.14; F.gx = 0.6; }
  if (sec === 4) { F.psi = 0; F.gx = 0.5; }
  if (sec === 7 && shotAt(t).f > 0.75) { F.psi = 0; F.gx = 0.3; }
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
  const fOut = 0.12;
  const a = clamp(Math.min((t - c.t) / 0.08, (tEnd - t) / fOut, 1), 0, 1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let cfs = 30, ls = null;
  for (const fs of [54, 48, 42, 36, 30]) {
    ctx.font = 'bold ' + fs + 'px CapFont';
    const l = c.br || wrap(ctx, c.txt, 1500);
    const wide = c.br ? Math.max(...l.map(ln => ctx.measureText(ln).width)) > 1520 : false;
    if (l.length <= 2 && !wide) { cfs = fs; ls = l; break; }
  }
  if (!ls) { ctx.font = 'bold 30px CapFont'; ls = wrap(ctx, c.txt, 1500); }
  ctx.font = 'bold ' + cfs + 'px CapFont';
  const lh = Math.round(cfs * 1.22), y0 = 968 - (ls.length - 1) * Math.round(lh / 2);
  ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * lh); ctx.fillStyle = c.hot ? ORG : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * lh); });
  ctx.restore();
}

// ── 24-hour clock (top-right, 160 px) ──
const CLOCK_LBL = ['', 'THE WIRELESS SUITE', 'THE ROTA', 'THE TRAFFIC', 'THE MACHINE', 'THE WARNINGS', 'THE OTHER DESK', 'THE ANSWER', 'THE ONE WHO LISTENED', 'THE RULE', '']; // the writer doc's section titles
const atMin = m => m / (24 * 60);
function clockMin(t) { return atMin(0); }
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
// The 46 card texts from the builder brief section G - the only allowed on-screen card texts.
// Each card starts on the first word of its own sentence; spans cover multi-cue sentences.
const CARDS = [
  { sec: 0, cue: 2, kind: 'quote', txt: '"SAY, OLD MAN, WE ARE STOPPED AND SURROUNDED BY ICE."' },
  { sec: 0, cue: 4, kind: 'quote', txt: '"SHUT UP, SHUT UP, I AM BUSY; I AM WORKING CAPE RACE."' },
  { sec: 0, cue: 6, kind: 'small', txt: 'ONE OPERATOR \u00b7 ON DUTY SINCE 7 AM' },
  { sec: 1, cue: 1, span: 2, kind: 'small', txt: 'THE WIRELESS SUITE \u00b7 SILENT ROOM \u00b7 MARCONI ROOM \u00b7 BED ROOM \u00b7 ONE SUMMARY, SOURCE UNNAMED' },
  { sec: 1, cue: 4, kind: 'small', txt: 'TWO OPERATORS \u00b7 JACK PHILLIPS, CHIEF \u00b7 HAROLD BRIDE, ASSISTANT' },
  { sec: 1, cue: 6, span: 3, kind: 'q', txt: '1 \u00b7 WHAT WAS THE WIRELESS ROOM FOR? | 2 \u00b7 WHY DID A FRIENDLY WARNING SOUND LIKE NOISE? | 3 \u00b7 WHAT DID THE SAME JOB LOOK LIKE ON THE OTHER SHIP?' },
  { sec: 2, cue: 1, span: 3, kind: 'small', txt: 'A WATCH OF SIX HOURS \u00b7 PHILLIPS 8 PM TO 2 AM \u00b7 BRIDE 2 AM TO 8 AM' },
  { sec: 2, cue: 5, kind: 'small', txt: 'BRIDE TOOK OVER AT MIDNIGHT \u00b7 TWO HOURS EARLY' },
  { sec: 2, cue: 8, kind: 'quote', txt: '"I WAS WRITING UP THE ACCOUNTS."', src: 'HAROLD BRIDE' },
  { sec: 3, cue: 1, kind: 'small', txt: 'MARCONIGRAMS \u00b7 PASSENGERS\u2019 PERSONAL MESSAGES' },
  { sec: 3, cue: 2, span: 3, kind: 'small', txt: 'ABOUT 250 TELEGRAMS \u00b7 SOUTHAMPTON TO CAPE RACE \u00b7 BRIDE' },
  { sec: 3, cue: 6, span: 2, kind: 'quote', txt: '"I WAS DELIVERING THEM FOR MR. PHILLIPS."', src: 'BRIDE' },
  { sec: 3, cue: 7, span: 2, kind: 'small', txt: 'MESSAGES FOR THE CAPTAIN CAME THROUGH \u201cALL THE TIME\u201d' },
  { sec: 4, cue: 1, span: 2, kind: 'quote', txt: '"IT WAS A 5 KILOWATT, THE DISK DISCHARGER FITTED WITH MAGNETIC DETECTOR AND VALVE AND RECEIVER AND EMERGENCY GEARS."', src: 'BRIDE' },
  { sec: 4, cue: 4, kind: 'small', txt: 'THE AERIAL \u00b7 WIRES BETWEEN THE TWO MASTS' },
  { sec: 4, cue: 7, span: 3, kind: 'small', txt: 'EVANS \u00b7 FURTHEST REACH 250 MILES \u00b7 60-VOLT DYNAMO' },
  { sec: 4, cue: 11, kind: 'small', txt: 'TITANIC \u00b7 HIGHER AERIAL \u00b7 MORE SENSITIVE DETECTOR \u00b7 EVANS\u2019S UNDERSTANDING' },
  { sec: 4, cue: 12, span: 2, kind: 'small', txt: 'NEARLY SIX HOURS TO REPAIR THE SET \u00b7 BRIDE\u2019S LETTER' },
  { sec: 5, cue: 0, span: 2, kind: 'small', txt: 'ICE WARNINGS \u00b7 LA TOURAINE \u00b7 CARONIA \u00b7 NOORDAM \u00b7 AMERIKA \u00b7 BALTIC \u00b7 CALIFORNIAN' },
  { sec: 5, cue: 3, kind: 'quote', top: true, txt: '"THREE LARGE BERGS FIVE MILES TO SOUTHWARD OF US."', src: 'THE CALIFORNIAN\u2019S MESSAGE' },
  { sec: 5, cue: 6, span: 2, kind: 'quote', txt: '\u201cIT IS ALL RIGHT. I HEARD YOU SENDING IT TO THE \u2018ANTILLIAN,\u2019 AND I HAVE GOT IT.\u201d', src: 'EVANS' },
  { sec: 5, cue: 9, span: 2, kind: 'quote', top: true, txt: 'AMERICAN INQUIRY \u00b7 \u201cI RECEIVED THAT MESSAGE MYSELF AND DELIVERED IT TO THE CAPTAIN.\u201d', src: 'BRIDE' },
  { sec: 5, cue: 11, span: 3, kind: 'small', txt: 'BRITISH INQUIRY \u00b7 DELIVERED TO THE OFFICER ON THE BRIDGE \u00b7 ABOUT TWO MINUTES \u00b7 BRIDE' },
  { sec: 5, cue: 15, span: 2, kind: 'small', txt: 'MESABA WARNING \u00b7 REACHED THE BRIDGE? NOT CLEAR' },
  { sec: 6, cue: 0, kind: 'small', txt: 'ONE OPERATOR \u00b7 NO ASSISTANT' },
  { sec: 6, cue: 1, span: 8, kind: 'small', txt: 'ON WATCH \u00b7 7:00 TO 8:30 \u00b7 9:00 TO 12:30 \u00b7 1:00 TO 3:00 \u00b7 3:00 TO 5:30 \u00b7 6:00 TO 11:20 \u00b7 BREAKFAST AND DINNER' },
  { sec: 6, cue: 9, kind: 'small', txt: 'NEARLY 15 HOURS ON WATCH \u00b7 ADDED UP FROM EVANS\u2019S OWN TIMES' },
  { sec: 6, cue: 10, span: 2, kind: 'small', txt: 'AT NIGHT \u00b7 TITANIC\u2019S PAIR \u00b7 6 HOURS EACH' },
  { sec: 7, cue: 3, kind: 'quote', narrow: true, txt: '\u201cSHUT UP, SHUT UP, I AM BUSY.\u201d', src: 'US INQUIRY' },
  { sec: 7, cue: 4, kind: 'quote', narrow: true, txt: '\u201cKEEP OUT.\u201d', src: 'BRITISH INQUIRY' },
  { sec: 7, cue: 5, span: 3, kind: 'quote', narrow: true, txt: '\u201cDDD\u201d \u00b7 READ AS \u201cKEEP OUT; I AM WORKING CAPE RACE\u201d', src: 'WIKIPEDIA\u2019S ACCOUNT' },
  { sec: 7, cue: 9, span: 2, kind: 'small', txt: 'ABOUT 11:30 PM \u00b7 SHIP\u2019S TIME \u00b7 PHONES DOWN' },
  { sec: 7, cue: 11, kind: 'quote', txt: '\u201cAS A RULE. IT ALL DEPENDS WHERE WE ARE.\u201d', src: 'EVANS' },
  { sec: 7, cue: 17, kind: 'quote', txt: '\u201cAND, OF COURSE, YOU CANNOT DO THAT WHEN YOU ARE ASLEEP IN BED?\u201d \u201cNO.\u201d', src: 'EVANS' },
  { sec: 7, cue: 18, kind: 'small', txt: 'HE NEVER RECEIVED THE CALL FOR HELP \u00b7 EVANS, US INQUIRY' },
  { sec: 8, cue: 0, kind: 'small', txt: 'CARPATHIA \u00b7 HAROLD COTTAM \u00b7 MARCONI OPERATOR' },
  { sec: 8, cue: 4, kind: 'quote', txt: '\u201cI WAS WAITING FOR THE PARISIAN.\u201d', src: 'COTTAM' },
  { sec: 8, cue: 6, span: 4, kind: 'quote', top: true, txt: '\u201cCOME AT ONCE. IT IS A DISTRESS MESSAGE; C. Q. D.\u201d', src: 'COTTAM' },
  { sec: 8, cue: 12, kind: 'quote', txt: '\u201cA MATTER OF A COUPLE OF MINUTES.\u201d', src: 'COTTAM' },
  { sec: 8, cue: 13, span: 2, kind: 'small', txt: 'THE CAPTAIN WROTE THE POSITION ON \u201cA LITTLE SLIP OF PAPER\u201d' },
  { sec: 8, cue: 16, kind: 'small', txt: 'CQD \u00b7 MARCONI OPERATORS, 1904' },
  { sec: 8, cue: 17, kind: 'small', txt: 'SOS \u00b7 RATIFIED 1908' },
  { sec: 8, cue: 18, span: 2, kind: 'small', txt: 'ABOUT 2 AM \u00b7 POWER ALMOST GONE' },
  { sec: 9, cue: 1, kind: 'small', txt: 'RADIO ACT OF 1912 \u00b7 SHIPS TO MAN DISTRESS FREQUENCIES AROUND THE CLOCK (SINGLE SOURCE)' },
  { sec: 10, cue: 0, kind: 'small', txt: 'WHAT DID A TITANIC WIRELESS OPERATOR ACTUALLY DO ALL DAY?' },
  { sec: 10, cue: 5, span: 2, kind: 'small', txt: 'A TELEGRAM OFFICE WITH A LIFELINE ATTACHED.' }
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
  const top = !!c.top, fs = top ? 40 : 46, lh = top ? 50 : 58;
  const cx = c.side === 'L' ? 510 : c.side === 'R' ? 1410 : W / 2;
  let pw = c.side ? 880 : c.narrow ? 760 : 1280;
  if (top) {                                                                           // keep the top band clear of the date chip
    const clbl = CLOCK_LBL[sceneAt(t)];
    if (clbl) {
      ctx.font = 'bold 30px CapFont';
      const cbx = Math.max(40, W - 40 - (ctx.measureText(clbl).width + 76)) - 6;
      if (cx + pw / 2 > cbx - 12) pw = Math.max(480, 2 * (cbx - 12 - cx));
    }
  }
  ctx.font = 'bold ' + fs + 'px CapFont';
  const ls = wrap(ctx, c.txt, pw - 80);
  const hasSrc = c.src && c.src.length;
  const bh = (top ? 54 : 62) + ls.length * lh + (hasSrc ? (top ? 62 : 70) : (top ? 44 : 48)), by = top ? 116 : 268;
  ctx.save(); ctx.globalAlpha = a * 0.82; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(cx - pw / 2, by, pw, bh); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(cx - pw / 2, by, pw, bh); ctx.restore();
  claim('qc' + c.sec + c.cue, cx - pw / 2, by - 8, pw, bh + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, cx, by + (top ? 52 : 58) + k * lh, fs, '#ffe9c4', 'center', a));
  if (hasSrc) outlined(ctx, '— ' + c.src, cx, by + bh - (top ? 28 : 32), 30, PALE, 'center', a * 0.9);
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
  let fs = Math.max(30, Math.min(44, Math.floor(44 * 980 / Math.max(1, w0))));
  ctx.font = 'bold ' + fs + 'px CapFont';
  let ls = [c.txt], w = ctx.measureText(c.txt).width;
  if (w > 980) { fs = 30; ctx.font = 'bold 30px CapFont'; ls = wrap(ctx, c.txt, 980); w = Math.max(...ls.map(l => ctx.measureText(l).width)); }
  claim('spanel' + c.sec + c.cue, 50, 110, w + 68, ls.length > 1 ? 154 + (ls.length - 2) * 44 : 100, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 84, 160 + k * 44, fs, PALE, 'left', a));
}
function drawLowerThird(ctx, a, t) {
  ctx.font = 'bold 30px CapFont';
  const ls = wrap(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS.', 1240);
  const bh = ls.length * 40 + 28, by = 110;                                              // top strip: clears the labels and the caption zone
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(90, by, 1290, bh); ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(90, by, 1290, bh); ctx.restore();
  claim('lthird', 90, by - 6, 1290, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 110, by + 34 + k * 40, 34, '#f2ecdc', 'left', a));
}
function drawQTimer(ctx, f, t) { return; }
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 78px CapFont';
  const ls = wrap(ctx, 'WHAT DID THE TITANIC\u2019S WIRELESS OPERATORS ACTUALLY DO ALL DAY?', 1240);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 92 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 92, 78, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'THE NORTH ATLANTIC \u00b7 APRIL 1912', W / 2, y0 + ls.length * 92 + 28, 40, ORG, a, t, 'center');
}
function drawColdOpen(ctx, t) {
  ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
  if (t > 0.3) {
    const a = 1 - ramp(t, 0.3, 1.0), fx = lerp(-300, W + 300, ramp(t, 0.3, 0.95));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(fx - 260, 0, fx + 260, 0);
    g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(0.5, `rgba(120,170,255,${0.45 * a})`); g.addColorStop(1, 'rgba(120,150,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}
function drawDateChip(ctx, t) {
  const sec = sceneAt(t), ca = t < 2.2 ? ramp(t, 1.6, 2.2) : 1;
  if (ca < 0.02 || (sec === 10 && shotAt(t).ft > 0.76)) return;
  const lbl = CLOCK_LBL[sec];
  if (!lbl) return;
  ctx.font = 'bold 30px CapFont'; const w = ctx.measureText(lbl).width;
  const bx = Math.max(40, W - 40 - (w + 76));
  ctx.save(); ctx.globalAlpha = ca * 0.9; ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(bx, 150, w + 76, 64); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(bx, 150, w + 76, 64); ctx.restore();
  claim('chip', bx - 6, 144, w + 88, 76, t);
  outlined(ctx, lbl, bx + 38, 182, 30, PALE, 'left', ca);
}
function overlays(ctx, t) {
  if (t < 1.2) return;
  const sec = sceneAt(t);
  drawDateChip(ctx, t);
  drawTitleCard(ctx, t);
  for (const c of CARDS) {
    if (c.sec !== sec) continue;
    const t0 = CUE_T[G(c.sec, c.cue)];
    let t1 = cueEnd(c.sec, c.cue + (c.span ? c.span - 1 : 0));
    const ci = CARDS.indexOf(c);
    if (ci >= 0 && ci + 1 < CARDS.length) t1 = Math.min(t1, CUE_T[G(CARDS[ci + 1].sec, CARDS[ci + 1].cue)]);
    if (t1 <= t0 + 0.25) continue;
    const a = bump(t, t0, t1, Math.min(0.2, (t1 - t0) * 0.3));
    if (a < 0.02) continue;
    if (c.kind === 'num') drawNum(ctx, c, a, t, t0, t1);
    else if (c.kind === 'quote') drawQuoteCard(ctx, c, a, t);
    else if (c.kind === 'q') drawQCardMap(ctx, c, a, t);
    else if (c.kind === 'stamp') drawStamp(ctx, c, a, t);
    else drawSmall(ctx, c, a, t);
  }
}
function drawQCardMap(ctx, c, a, t) {                                                     // one card, up to three lines (' | ' separated)
  const lines = c.txt.split(' | ');
  ctx.font = 'bold 44px CapFont';
  const ls = [];
  for (const ln of lines) { const w = wrap(ctx, ln, 1340); ls.push(...(w.length > 1 ? w : [ln])); }
  const bh = 44 + ls.length * 58 + 30, by = 560;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(W / 2 - 760, by, 1520, bh); ctx.strokeStyle = 'rgba(255,217,168,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 760, by, 1520, bh); ctx.restore();
  claim('q3' + c.sec, W / 2 - 760, by - 6, 1520, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, by + 44 + k * 58, 44, '#ffd9a8', 'center', a));
}
function drawEndCardText(ctx, t) {
  const st = shotAt(t); if (st.sec !== 10 || st.shot !== 2) return;                      // the end card rides the last shot only
  const t0 = cueT(10, cueFind(10, /^On one night/), 0);                                  // the card waits for the final voice-over line
  const a = ramp(t, t0 - 0.15, t0 + 0.85);
  const y0 = 330;
  ctx.save(); ctx.globalAlpha = a * 0.78; ctx.fillStyle = 'rgba(6,9,18,0.85)'; ctx.fillRect(0, y0 - 96, W, 470); ctx.restore();
  claim('endcard', 0, y0 - 96, W, 470, t);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 - 40, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 36, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS', W / 2, y0 + 126, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: US SENATE AND BRITISH INQUIRY TRANSCRIPTS (TITANICINQUIRY.ORG)', W / 2, y0 + 166, 30, PALE, 'center', a);
  outlined(ctx, 'RADIO ACT OF 1912: WIKIPEDIA SUMMARY', W / 2, y0 + 206, 30, PALE, 'center', a);
}
// ── sky (kept for the shared engine; this episode is cabins, the wireless room and schematics) ──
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

// ── Titanic wireless world: ONE world scale (figure 280 u = 1.7 m), desks, key, receivers, bunk ──
const DESK = { x0: -20, x1: 620, top: -150 };
const KEYB = { x0: 0, x1: 100, knob: [24, -196] };                                       // the key at the desk's left end, within the seated operator's reach
const OPX = -70, ASX = 650;                                                              // stool positions: each operator sits BESIDE a desk end, hip on the seat
const WALLI = { x: -1100, y: -1000, w: 2560, h: 1000 };
const BUNK = { x0: 760, x1: 1080, y0: -350, y1: -80 };
const MORSE_EV = [[0, 2, 0.3], [0, 4, 0.3], [5, 6, 0.2], [7, 5, 0.3], [8, 6, 0.3], [8, 17, 0.3]]; // writer v2: evans's hello, the shut-up reply, the antillian ack, DDD, CQD, SOS
function keyTap(t) { let m = 0; for (const [s, c, o] of MORSE_EV) m = Math.max(m, bump(t, cueT(s, c, o), cueT(s, c, o) + 1.4, 0.08)); return m; }
function cardActive(t, sec) {                                                           // a card is up in this section — labels stand down
  for (let i = 0; i < CARDS.length; i++) {
    const c = CARDS[i]; if (c.sec !== sec) continue;
    const t0 = CUE_T[G(c.sec, c.cue)];
    let t1 = cueEnd(c.sec, c.cue + (c.span ? c.span - 1 : 0));
    if (i + 1 < CARDS.length) t1 = Math.min(t1, CUE_T[G(CARDS[i + 1].sec, CARDS[i + 1].cue)]);
    if (t1 > t0 + 0.25 && t >= t0 - 0.1 && t <= t1) return true;
  }
  return false;
}
let SNAPC = null;
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
const PAL_ASST = { ...PALS.marconi, shirt: '#8d7f68', shirtD: '#6e6250', pants: '#3c3831', pantsD: '#2d2a25', vest: '#4a3b2a' };   // the assistant: tweed jacket
const PAL_OFF = { ...PALS.marconi, shirt: '#33405c', shirtD: '#27314a', pants: '#27314a', pantsD: '#1d2537', vest: '#33405c' };     // the officer: dark uniform jacket
const PAL_COTTAM = { ...PALS.marconi, shirt: '#44523a', shirtD: '#333e2b', vest: '#5a4632', pants: '#2b2f3a', pantsD: '#20232c' };  // Cottam: his own clothes, not the Titanic pair's
const PAL_EVANS = { ...PALS.marconi, shirt: '#5a5348', shirtD: '#443e35', vest: '#3a3630', pants: '#2e3138', pantsD: '#22252b' };   // Evans: brown jersey, clearly not the Titanic pair
const WALL_CARP = ['#3d4a41', '#2f3a33', '#202823'];
const PAL_PAX = { ...PALS.marconi, shirt: '#6e5f4b', shirtD: '#54483a', pants: '#2e2a24', pantsD: '#221f1a', vest: '#3d3428' };    // a passenger: brown lounge suit, no cap
const PAL_CREW = { ...PALS.marconi, shirt: '#4a4438', shirtD: '#37332a', pants: '#27241d', pantsD: '#1c1a15', vest: '#332f26' };   // a crewman: dark working jacket
function drawWaistcoat(ctx, d, pal) {                                                    // 1912 civilian operator: dark waistcoat over a white shirt, no cap
  if (!pal || !pal.vest || !d || !d.neckS || !d.hipS || !isFinite(d.neckS[0] + d.neckS[1] + d.hipS[0] + d.hipS[1])) return;
  const [nx, ny] = d.neckS, [hx, hy] = d.hipS, len = Math.hypot(hx - nx, hy - ny);
  if (len < 10) return;
  const ux = (hx - nx) / len, uy = (hy - ny) / len, px = -uy, py = ux;
  const a = 0.14, b = 0.99, wA = len * 0.21, wB = len * 0.175;
  const ax = nx + ux * len * a, ay = ny + uy * len * a, bx = nx + ux * len * b, by = ny + uy * len * b;
  ctx.save();
  ctx.fillStyle = pal.vest;
  ctx.beginPath();
  ctx.moveTo(ax + px * wA, ay + py * wA); ctx.lineTo(bx + px * wB, by + py * wB);
  ctx.lineTo(bx - px * wB, by - py * wB); ctx.lineTo(ax - px * wA, ay - py * wA);
  ctx.closePath(); ctx.fill();
  if (DEEP) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(ax + px * wA, ay + py * wA); ctx.lineTo(ax + px * wA * 0.3, ay + py * wA * 0.3); ctx.lineTo(bx + px * wB * 0.3, by + py * wB * 0.3); ctx.lineTo(bx + px * wB, by + py * wB); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#f2ecdc';                                                             // the shirt showing in a V at the collar
  ctx.beginPath();
  ctx.moveTo(ax + px * wA * 0.8, ay + py * wA * 0.8); ctx.lineTo(nx + ux * len * 0.34, ny + uy * len * 0.34);
  ctx.lineTo(ax - px * wA * 0.8, ay - py * wA * 0.8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8a44c';                                                             // waistcoat buttons
  for (let i = 0; i < 3; i++) { const u = 0.46 + i * 0.16; ctx.beginPath(); ctx.arc(nx + ux * len * u, ny + uy * len * u, Math.max(1.5, len * 0.028), 0, 6.283); ctx.fill(); }
  ctx.restore();
}
const SITF = 1.28;                                                                       // seated figures: hip lands exactly on the stool seat (-134)
function fig(ctx, L, x, y, pal, pose, F, t, f) {
  const ff = f != null ? f : (pose && pose.name === 'sit' ? SITF : clamp(1.30 / Math.max(0.4, L.zl), 0.5, 2.2));
  if (pose && pose.name === 'sit') pose = Object.assign({}, pose, { hipDrop: 112, thighL: 76, shinL: 78 });   // hip ON the seat, feet on the floor via the leg IK
  const d = figure(ctx, L, x, y, pal, pose, F, t, { f: ff });
  const rw = p => [L.sx(x + (p[0] - x) * ff), L.sy(y + (p[1] - y) * ff)];                // dbg points are unscaled local units — map to the rendered screen pos
  d.headS = rw(d.head); d.neckS = rw(d.neck); d.hipS = rw(d.hip);
  d.rend = p => rw(p);
  d.ff = ff;
  drawWaistcoat(ctx, d, pal);
  return d;
}
function figAt(ctx, L, tx, ty, pal, pose, F, t, f) {                                     // snap the rendered hand onto a contact point
  const ff = f != null ? f : (pose && pose.name === 'sit' ? SITF : clamp(1.30 / Math.max(0.4, L.zl), 0.5, 2.2));
  if (!SNAPC) SNAPC = createCanvas(W, H);
  const sc = SNAPC.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
  const d0 = fig(sc, L, 0, 0, pal, pose, F, t, ff);
  const x = tx - d0.handR[0] * ff, y = ty - d0.handR[1] * ff;
  if (!isFinite(x) || !isFinite(y)) throw new Error('figAt snap failed (NaN) at t=' + t.toFixed(2));
  const d = fig(ctx, L, x, y, pal, pose, F, t, ff);
  TOUCH.push({ x: x + d0.handR[0] * ff, y: y + d0.handR[1] * ff, tx, ty, z: L.zl });
  return d;
}
function figKey(ctx, L, x, y, pal, pose, F, t, f, target) {                              // seat the figure, then solve the arm so the rendered hand lands on target
  const ff = f == null ? SITF : f;
  if (pose && pose.name === 'sit') pose = Object.assign({}, pose, { hipDrop: 112, thighL: 76, shinL: 78 });
  const s = 280 / 300, UL = 56 * s, FA = 52 * s;
  if (!SNAPC) SNAPC = createCanvas(W, H);
  const sc = SNAPC.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, H);
  const d0 = fig(sc, L, x, y, pal, pose, F, t, ff);
  const hip = [d0.hip[0] - x, d0.hip[1] - y];                                            // post-rotation local units (pseudo-world minus origin)
  const vx = d0.neck[0] - d0.hip[0], vy = d0.neck[1] - d0.hip[1], vl = Math.hypot(vx, vy);
  if (!(vl > 4) || !isFinite(vl)) return fig(ctx, L, x, y, pal, pose, F, t, ff);
  const c = -vy / vl, sn = vx / vl;                                                      // lean rotation R(lean) = [[c,-sn],[sn,c]]
  const p = [(target[0] - x) / ff, (target[1] - y) / ff];                                // target: rendered world -> post-rotation local
  const rel = [p[0] - hip[0], p[1] - hip[1]];
  const tx = c * rel[0] + sn * rel[1] + hip[0], ty = -sn * rel[0] + c * rel[1] + hip[1]; // pre-rotation local frame (where the arm angles live)
  const shx = 10 * s, shy = hip[1] - 72 * s;
  let dx = tx - shx, dy = ty - shy, dist = Math.hypot(dx, dy);
  const dM = (UL + FA) * 0.995, dm = Math.abs(UL - FA) + 6;
  if (dist > dM) { dx *= dM / dist; dy *= dM / dist; dist = dM; }
  if (dist < dm) { const u = dm / Math.max(0.001, dist); dx *= u; dy *= u; dist = dm; }
  const phi = Math.atan2(dx, dy), psi = Math.acos(clamp((UL * UL + dist * dist - FA * FA) / (2 * UL * dist), -1, 1));
  const elbow = aS => { const ex = shx + Math.sin(aS) * UL, ey = shy + Math.cos(aS) * UL; return [aS, ex, ey, Math.atan2(tx - ex, ty - ey) - aS]; };
  const e1 = elbow(phi - psi), e2 = elbow(phi + psi), pick = e1[2] > e2[2] ? e1 : e2;    // the elbow that hangs lower reads naturally
  let Rs = pick[0] * 180 / Math.PI, Re = pick[3] * 180 / Math.PI;
  Re = ((Re + 540) % 360) - 180 + 1.6 * Math.sin(t * 2.1);                               // a small live beat at the key
  const d = fig(ctx, L, x, y, pal, Object.assign({}, pose, { Rs, Re }), F, t, ff);
  TOUCH.push({ x: x + (d.handR[0] - x) * ff, y: y + (d.handR[1] - y) * ff, tx: target[0], ty: target[1], z: L.zl });
  return d;
}
function figDesk(ctx, L, x, pal, pose, F, t, f, target) {                                // seated: solve the arm, hip on the stool; standing: keep the hand snap
  if (pose && pose.name === 'sit') return figKey(ctx, L, x, 0, pal, pose, F, t, f, target);
  return figAt(ctx, L, target[0], target[1], pal, pose, F, t, f);
}
const POSE = name => poseAt([[0, name, {}]], 0);
function rivets(ctx, x0, x1, y, n, z) { ctx.fillStyle = 'rgba(160,175,200,0.35)'; for (let i = 0; i < n; i++) { const rx = x0 + (i + 0.5) * (x1 - x0) / n; ctx.beginPath(); ctx.arc(rx, y, 3.5 * z, 0, 6.283); ctx.fill(); } }
function drawStool(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(x - 34), Y(-134), 68 * z, 12 * z);
  ctx.fillRect(S(x - 28), Y(-134), 9 * z, 134 * z);
  ctx.fillRect(S(x + 19), Y(-134), 9 * z, 134 * z);
  ctx.fillStyle = '#4a5162'; ctx.fillRect(S(x - 34), Y(-134), 68 * z, 5 * z);
}
function drawKey(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl, tap = keyTap(t);
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(KEYB.x0), Y(-186), (KEYB.x1 - KEYB.x0) * z, 36 * z);
  ctx.fillStyle = '#2c313e'; ctx.fillRect(S(KEYB.x0 + 4), Y(-186), (KEYB.x1 - KEYB.x0 - 8) * z, 8 * z);
  const ang = -0.16 + 0.12 * Math.sin(t * 26) * tap;
  const px = KEYB.x1 - 14, py = -196;
  const kx = px + Math.cos(Math.PI + ang) * 62, ky = py - Math.sin(ang) * 62;
  ctx.strokeStyle = '#9aa2b0'; ctx.lineWidth = 7 * z; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(S(px), Y(py)); ctx.lineTo(S(kx), Y(ky)); ctx.stroke();
  ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(S(px), Y(py), 8 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#151922'; ctx.beginPath(); ctx.arc(S(kx), Y(ky), 15 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#c8b028'; ctx.beginPath(); ctx.arc(S(kx), Y(ky), 4 * z, 0, 6.283); ctx.fill();
}
function drawReceiver(ctx, L, x0, w, h, t, live) {
  const S = L.sx, Y = L.sy, z = L.zl, x1 = x0 + w;
  ctx.fillStyle = '#232833'; ctx.fillRect(S(x0), Y(-150 - h), w * z, h * z);
  ctx.fillStyle = '#2c313e'; ctx.fillRect(S(x0), Y(-150 - h), w * z, 8 * z);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(x0), Y(-150 - h), w * z, h * z);
  const dcx = x0 + w * 0.38, dcy = -150 - h * 0.52, dr = Math.min(w, h) * 0.30;
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), dr * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = live > 0.02 ? '#ffb066' : '#8a94a6'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), dr * z, 0, 6.283); ctx.stroke();
  const na = -2.4 + (live > 0.02 ? 0.9 + 0.5 * Math.sin(t * 11) : 0.7);
  ctx.strokeStyle = live > 0.02 ? '#ff8a4c' : '#9aa2b0'; ctx.lineWidth = 3.5 * z;
  ctx.beginPath(); ctx.moveTo(S(dcx), Y(dcy)); ctx.lineTo(S(dcx + Math.cos(na) * dr * 0.82), Y(dcy + Math.sin(na) * dr * 0.82)); ctx.stroke();
  ctx.fillStyle = '#14181f';
  ctx.beginPath(); ctx.arc(S(x0 + w * 0.78), Y(dcy - dr * 0.5), 10 * z, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(S(x0 + w * 0.78), Y(dcy + dr * 0.7), 10 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1a1f29'; ctx.fillRect(S(x0 + w * 0.12), Y(-150 - h * 0.18), w * 0.76 * z, h * 0.09 * z);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i === 0 && live > 0.02 ? '#ffb066' : '#3a4150'; ctx.fillRect(S(x0 + 10 + i * 14), Y(-150 - h * 0.82), 8 * z, 8 * z); }
}
function drawTransmitter(ctx, L, x0, w, h, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(x0), Y(-150 - h), w * z, h * z);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(x0), Y(-150 - h), w * z, h * z);
  ctx.fillStyle = '#151922';
  for (let i = 0; i < 4; i++) ctx.fillRect(S(x0 + 12 + i * 16), Y(-150 - h * 0.75), 8 * z, h * 0.5 * z);
  const dcx = x0 + w * 0.72, dcy = -150 - h * 0.42;
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), w * 0.16 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2.5 * z; ctx.beginPath(); ctx.arc(S(dcx), Y(dcy), w * 0.16 * z, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#2c313e'; ctx.fillRect(S(x0 + w * 0.16), Y(-150 - h * 0.14), w * 0.5 * z, 10 * z);
}
function drawHeadphones(ctx, L, d, t) {
  const z = L.zl, [hx, hy] = d.headS || [L.sx(d.head[0]), L.sy(d.head[1])], r = 44;
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 9 * z;
  ctx.beginPath(); ctx.arc(hx, hy + 6 * z, r * z, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#2a2e38';
  ctx.beginPath(); ctx.arc(hx - r * 0.92 * z, hy + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + r * 0.92 * z, hy + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(hx - r * 0.92 * z, hy + 24 * z); ctx.quadraticCurveTo(hx - (r + 30) * z, hy + 130 * z, hx - r * 0.3 * z, hy + 190 * z); ctx.stroke();
}
function drawRoomShell(ctx, L, t, o) {                                                   // shared cabin/room walls, floor, porthole inside the wall
  const S = L.sx, Y = L.sy, z = L.zl;
  const wc = (o && o.wall) || ['#39404f', '#2b3140', '#1e2330'];                         // each ship gets its own wall tone
  let g = vgrad(ctx, Y(-1000), Y(0), wc, wc[1]);
  ctx.fillStyle = g; ctx.fillRect(0, Math.max(-2, Y(-1000)), W, Math.max(0, Math.min(H, Y(0)) - Math.max(-2, Y(-1000))));
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#3c3a36', '#282623', '#14120f'], '#2e2c29');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(12,10,8,0.5)'; ctx.lineWidth = 2;
  for (let x = -2400; x < 4400; x += 150) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x + 40), Y(0) + 300 * z); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(140,155,180,0.16)'; ctx.lineWidth = 2 * z;
  for (let y = -940; y < -100; y += 120) { ctx.beginPath(); ctx.moveTo(S(WALLI.x), Y(y)); ctx.lineTo(S(WALLI.x + WALLI.w), Y(y)); ctx.stroke(); }
  ctx.fillStyle = 'rgba(160,175,200,0.35)';
  for (let y = -880; y < -100; y += 120) rivets(ctx, WALLI.x + 20, WALLI.x + WALLI.w - 20, y, 26, z);
  if (o && o.wood) {                                                                     // the Marconi room: wood wainscot panelling
    ctx.fillStyle = '#4a3826'; ctx.fillRect(S(WALLI.x), Y(-470), WALLI.w * z, 470 * z);
    ctx.fillStyle = 'rgba(18,12,6,0.45)';
    for (let x = WALLI.x + 60; x < WALLI.x + WALLI.w; x += 240) ctx.fillRect(S(x), Y(-440), 6 * z, 410 * z);
    ctx.fillStyle = '#5c4632'; ctx.fillRect(S(WALLI.x), Y(-486), WALLI.w * z, 16 * z);
    ctx.fillStyle = 'rgba(255,220,160,0.05)'; ctx.fillRect(S(WALLI.x), Y(-470), WALLI.w * z, 470 * z);
  }
  if (o && o.door) {                                                                     // the Silent Room door, sign on the upper panel
    const dx0 = 1120, dx1 = 1360;
    ctx.fillStyle = '#5c4632'; ctx.fillRect(S(dx0 - 10), Y(-830), (dx1 - dx0 + 20) * z, 830 * z);
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(S(dx0), Y(-810), (dx1 - dx0) * z, 810 * z);
    ctx.fillStyle = 'rgba(18,12,6,0.5)'; ctx.fillRect(S(dx0 + 26), Y(-780), (dx1 - dx0 - 52) * z, 180 * z);
    ctx.fillRect(S(dx0 + 26), Y(-460), (dx1 - dx0 - 52) * z, 380 * z);
    ctx.fillStyle = '#8a94a6'; ctx.beginPath(); ctx.arc(S(dx1 - 28), Y(-420), 7 * z, 0, 6.283); ctx.fill();
    const sgx = S(dx0 + (dx1 - dx0) / 2);
    const pl = S(dx0 + 22), pr = S(dx1 - 22);
    if (pl > 40 && pr < W - 40) {                                                        // plaque + sign hide together instead of clipping
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(S(dx0 + 22), Y(-606), (dx1 - dx0 - 44) * z, 92 * z);
      ctx.strokeStyle = 'rgba(60,50,30,0.8)'; ctx.lineWidth = 2 * z; ctx.strokeRect(S(dx0 + 22), Y(-606), (dx1 - dx0 - 44) * z, 92 * z);
      if (o && o.noSignClaim) outlined(ctx, 'SILENT ROOM', sgx, Y(-560), 30, '#20242c', 'center', 1);
      else label(ctx, 'silentroom', 'SILENT ROOM', sgx, Y(-560), 30, '#20242c', 1, t, 'center');
    }
  }
  if (o && o.ship) label(ctx, 'ship-' + o.ship.slice(4, 8), o.ship, 60, 802, 30, PALE, 0.9, t, 'left');
  ctx.fillStyle = '#10141f';                                                             // porthole, fully inside the wall
  ctx.beginPath(); ctx.arc(S(1900), Y(-640), 95 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#5a6272'; ctx.lineWidth = 10 * z; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,140,180,0.25)'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(S(1900), Y(-640), 62 * z, 0, 6.283); ctx.stroke();
}
function drawBunk(ctx, L) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), (BUNK.x1 - BUNK.x0) * z, 10 * z);
  ctx.fillStyle = '#4a4238'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 56 * z);
  ctx.fillStyle = '#5c5346'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 8 * z);
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z); ctx.fillRect(S(BUNK.x1 - 10), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z);
}
function drawDeskBase(ctx, L, x0, x1, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(x0), Y(DESK.top), (x1 - x0) * z, 20 * z);
  ctx.fillStyle = '#33261a';
  ctx.fillRect(S(x0 + 12), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z); ctx.fillRect(S(x1 - 42), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(x0 + 150), Y(DESK.top - 4), 100 * z, 12 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.55)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(S(x0 + 156), Y(DESK.top - 4 + i * 3.4)); ctx.lineTo(S(x0 + 244), Y(DESK.top - 4 + i * 3.4)); ctx.stroke(); }
}
function drawLamp(ctx, L, x, t, lit) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(S(x), Y(DESK.top)); ctx.lineTo(S(x), Y(DESK.top - 120)); ctx.stroke();
  ctx.fillStyle = lit > 0.02 ? '#caa54a' : '#2a2e38';
  ctx.beginPath(); ctx.ellipse(S(x + 26), Y(DESK.top - 128), 44 * z, 20 * z, -0.35, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 3 * z; ctx.stroke();
  if (lit > 0.02) glow(ctx, S(x + 30), Y(DESK.top - 160), 300 * z, '255,200,130', 0.16 * lit);
}
function drawPhonesOnDesk(ctx, L, x, t) {                                                // headphones resting on the desk
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.lineWidth = 11 * z; ctx.strokeStyle = '#3c414c';
  ctx.save(); ctx.translate(S(x), Y(DESK.top - 6));
  ctx.beginPath(); ctx.arc(0, 0, 52 * z, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#1c2028'; ctx.beginPath(); ctx.ellipse(-52 * z, 12 * z, 17 * z, 26 * z, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(52 * z, 12 * z, 17 * z, 26 * z, 0, 0, 6.283); ctx.fill();
  ctx.restore();
}
function marconigram(ctx, w, h, seed) {                                                  // a 1912 Marconi form: cream paper, dark header band, ruled blocks
  const sd = seed == null ? 0 : seed;
  ctx.fillStyle = sd % 2 ? '#efe7d3' : '#f3ecdb';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(96,84,60,0.55)'; ctx.lineWidth = Math.max(1, h * 0.012); ctx.strokeRect(-w / 2, -h / 2, w, h);
  const hb = h * 0.24;
  ctx.fillStyle = '#20242c'; ctx.fillRect(-w / 2 + w * 0.02, -h / 2 + h * 0.03, w * 0.96, hb);
  ctx.fillStyle = '#f3ecdb'; ctx.font = 'bold ' + Math.round(Math.max(30, h * 0.20)) + 'px CapFont';
  const tw = ctx.measureText('MARCONIGRAM').width;
  ctx.save(); ctx.translate(0, -h / 2 + h * 0.03 + hb / 2); if (tw > w * 0.88) ctx.scale((w * 0.88) / tw, 1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('MARCONIGRAM', 0, 0); ctx.restore();
  ctx.strokeStyle = 'rgba(96,84,60,0.5)'; ctx.lineWidth = Math.max(1, h * 0.010);
  for (let i = 1; i <= 3; i++) { const yy = -h / 2 + h * 0.03 + hb + (h * 0.70) * i / 4; ctx.beginPath(); ctx.moveTo(-w / 2 + w * 0.10, yy); ctx.lineTo(w / 2 - w * 0.10, yy); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -h / 2 + h * 0.03 + hb); ctx.lineTo(0, h / 2 - h * 0.06); ctx.stroke();
}
function marconigramW(ctx, L, x, y, w, h, rot, seed) {                                   // world-space form; header stays 30 px or more on screen
  const z = L.zl;
  ctx.save(); ctx.translate(L.sx(x), L.sy(y)); ctx.rotate(rot || 0);
  marconigram(ctx, w * z, h * z, seed);
  ctx.restore();
}
// ── cabins ──
function drawCabin(ctx, L, t, o) {                                                       // the Californian / Carpathia cabin: small desk, bunk, lamp
  const o2 = o || {};
  drawRoomShell(ctx, L, t, { wall: o2.wall, ship: o2.ship });
  drawBunk(ctx, L);
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 5 * L.zl;
  ctx.beginPath(); ctx.moveTo(L.sx(240), L.sy(-150)); ctx.quadraticCurveTo(L.sx(180), L.sy(-40), L.sx(60), L.sy(-60)); ctx.stroke();
  drawDeskBase(ctx, L, DESK.x0, DESK.x1, t);
  drawReceiver(ctx, L, 240, 190, 200, t, o2.live ? keyTap(t) : 0);
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 700, t, o2.lit == null ? 1 : o2.lit);
  if (o2.phonesDown) drawPhonesOnDesk(ctx, L, 610, t);
}
function drawWirelessRoom(ctx, L, t, o) {                                                // the Titanic's room: long desk, two sets, two operators
  const o2 = o || {};
  drawRoomShell(ctx, L, t, { wood: 1, door: 1, noSignClaim: o2.noSignClaim, ship: 'RMS TITANIC' });
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.strokeStyle = '#4a5162'; ctx.lineWidth = 14 * z;                                   // overhead shelf/wire run
  ctx.beginPath(); ctx.moveTo(S(-700), Y(-905)); ctx.lineTo(S(2200), Y(-905)); ctx.stroke();
  drawDeskBase(ctx, L, DESK.x0, 1000, t);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(700), Y(DESK.top), 360 * z, 20 * z);         // assistant's writing desk, clear of the chief's stool
  ctx.fillStyle = '#33261a'; ctx.fillRect(S(720), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z); ctx.fillRect(S(990), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z);
  drawReceiver(ctx, L, 240, 190, 200, t, o2.live ? 1 : 0);
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 960, t, 1);
  const stack = o2.stack == null ? 3 : o2.stack;                                         // Marconigram forms propped on the assistant desk
  for (let i = 0; i < stack; i++) marconigramW(ctx, L, 820 + (i % 2) * 12, DESK.top - 74 - Math.floor(i / 2) * 22, 200, 140, (hash(i * 3 + 1) - 0.5) * 0.08, i);
  glow(ctx, S(300), Y(-360), 260 * z, '255,190,110', 0.1);
}
// ── schematic helpers (screen-space) ──
function drawSchedBg(ctx) {
  ctx.fillStyle = '#152036'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,140,180,0.05)';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 96, W, 2);
}
function schBox(ctx, x, y, w, h, txt, t, a, fs) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); ctx.restore();
  if (txt) outlined(ctx, txt, x + w / 2, y + h / 2, fs || 30, PALE, 'center', a == null ? 1 : a);
}
function arrow(ctx, x0, y0, x1, y1, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const dx = x1 - x0, dy = y1 - y0, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * 16, y1 - uy * 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * 22 - uy * 10, y1 - uy * 22 + ux * 10); ctx.lineTo(x1 - ux * 22 + uy * 10, y1 - uy * 22 - ux * 10); ctx.closePath(); ctx.fillStyle = '#8a94a6'; ctx.fill();
  ctx.restore();
}
function schShip(ctx, x, y, s, t, a, opts) {                                             // steamer icon: hull, superstructure, funnels, masts + aerial
  const o = opts || {};
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  const bob = 3 * Math.sin(t * 0.8 + x * 0.01);
  ctx.translate(x, y + bob);
  const L = s, H2 = L * 0.085;
  ctx.fillStyle = o.col || '#0d1322';
  ctx.beginPath();                                                                       // hull: long, low
  ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.lineTo(L / 2 - L * 0.06, H2); ctx.lineTo(-L / 2 + L * 0.05, H2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = o.col || '#0d1322';
  ctx.fillRect(-L * 0.30, -H2 * 1.1, L * 0.46, H2 * 1.1);                                // superstructure
  ctx.fillRect(-L * 0.10, -H2 * 1.9, L * 0.10, H2 * 0.8);                                // bridge
  for (let i = 0; i < 4; i++) { const fx = -L * 0.24 + i * L * 0.13; ctx.fillRect(fx, -H2 * 2.6, L * 0.055, H2 * 1.5); }   // four funnels
  ctx.strokeStyle = o.col || '#0d1322'; ctx.lineWidth = Math.max(2, L * 0.012);          // two masts
  ctx.beginPath(); ctx.moveTo(-L * 0.38, 0); ctx.lineTo(-L * 0.38, -H2 * 3.4); ctx.moveTo(L * 0.40, 0); ctx.lineTo(L * 0.40, -H2 * 3.2); ctx.stroke();
  ctx.lineWidth = Math.max(1, L * 0.006);
  ctx.beginPath(); ctx.moveTo(-L * 0.38, -H2 * 3.3); ctx.quadraticCurveTo(0, -H2 * 2.7, L * 0.40, -H2 * 3.1); ctx.stroke();  // aerial between the masts
  ctx.restore();
  return { left: x - L / 2, right: x + L / 2, top: y - H2 * 3.4 };
}
function shipNight(ctx, t, o) {                                                          // outside shot: a 1912 liner at night - black hull with sheer and clipper bow, white superstructure, raked buff-topped funnels, masts + aerial, lit portholes; optional ice field
  const o2 = o || {};
  const hy = 560;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#0d1424'); g.addColorStop(0.72, '#1d2539'); g.addColorStop(1, '#272e42');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(150,158,172,0.28)';
  for (let i = 0; i < 3; i++) { const cx = (i * 760 + 260 + t * 6) % (W + 700) - 350, cy = 110 + i * 50; ctx.beginPath(); ctx.ellipse(cx, cy, 230 - i * 22, 30 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#182238'); sg.addColorStop(1, '#0a0e1a');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  const hg = ctx.createLinearGradient(0, hy - 90, 0, hy + 30);                          // moonlight lying along the horizon
  hg.addColorStop(0, 'rgba(150,170,210,0)'); hg.addColorStop(0.7, 'rgba(150,170,210,0.15)'); hg.addColorStop(1, 'rgba(150,170,210,0)');
  ctx.fillStyle = hg; ctx.fillRect(0, hy - 90, W, 120);
  if (o2.ice) {                                                                          // the ice field: bergs on the horizon, floes drifting near the camera
    const berg = (bx, bw, bh, seed) => {
      ctx.fillStyle = '#6d7c9a';
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, hy + 8);
      ctx.lineTo(bx - bw * 0.34, hy + 8 - bh * (0.55 + 0.2 * hash(seed)));
      ctx.lineTo(bx - bw * 0.05, hy + 8 - bh);
      ctx.lineTo(bx + bw * 0.22, hy + 8 - bh * (0.62 + 0.2 * hash(seed + 3)));
      ctx.lineTo(bx + bw * 0.48, hy + 8 - bh * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(205,218,240,0.85)'; ctx.lineWidth = 3;                     // moonlit rim on the lit faces
      ctx.beginPath(); ctx.moveTo(bx - bw * 0.34, hy + 8 - bh * (0.55 + 0.2 * hash(seed))); ctx.lineTo(bx - bw * 0.05, hy + 8 - bh); ctx.lineTo(bx + bw * 0.22, hy + 8 - bh * (0.62 + 0.2 * hash(seed + 3))); ctx.stroke();
    };
    berg(230, 340, 120, 1); berg(1560, 430, 150, 7); berg(1080, 200, 58, 13);
    for (let i = 0; i < 16; i++) {
      const fx = (hash(i * 5 + 2) * 2200 + t * 2.5) % 2200 - 140, fy = hy + 26 + hash(i * 9 + 4) * 320, fw = 44 + hash(i * 3) * 120;
      ctx.fillStyle = i % 3 ? 'rgba(158,174,202,0.8)' : 'rgba(198,210,232,0.85)';
      ctx.beginPath(); ctx.ellipse(fx, fy, fw, fw * 0.22, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(210,222,244,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx - fw * 0.7, fy - fw * 0.12); ctx.quadraticCurveTo(fx, fy - fw * 0.3, fx + fw * 0.7, fy - fw * 0.12); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(200,214,236,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 30 + i * 52, wo = 30 * Math.sin(t * 0.9 + i * 1.6); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
  const heave = 10 * Math.sin(t * 0.6), turn = o2.turn ? ramp(o2.turn, 0, 1) * 0.05 : 0;
  ctx.save(); ctx.translate(960, hy + 14 + heave); ctx.rotate(turn * 0.3);
  const L = o2.small ? 640 : 940, H2 = L * 0.075;                                        // hull side ~1/13 of the hull length: low, long, like the real liner
  const NF = o2.funnels == null ? 4 : o2.funnels;
  ctx.fillStyle = '#0a0e18';                                                             // the hull: black, sheer rising to a clipper bow, counter stern
  ctx.beginPath();
  ctx.moveTo(L * 0.5, -H2 * 1.95);
  ctx.quadraticCurveTo(L * 0.508, -H2 * 0.9, L * 0.485, H2 * 0.35);
  ctx.lineTo(-L * 0.45, H2 * 0.62);
  ctx.quadraticCurveTo(-L * 0.5, H2 * 0.3, -L * 0.5, -H2 * 0.35);
  ctx.lineTo(-L * 0.455, -H2 * 0.95);
  ctx.quadraticCurveTo(-L * 0.1, -H2 * 1.02, L * 0.3, -H2 * 1.1);
  ctx.lineTo(L * 0.3, -H2 * 1.48);
  ctx.quadraticCurveTo(L * 0.42, -H2 * 1.52, L * 0.47, -H2 * 1.6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(175,195,230,0.4)'; ctx.lineWidth = 2.5;                       // moonlit edge along the sheer
  ctx.beginPath(); ctx.moveTo(-L * 0.455, -H2 * 0.95); ctx.quadraticCurveTo(-L * 0.1, -H2 * 1.02, L * 0.3, -H2 * 1.1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L * 0.3, -H2 * 1.48); ctx.quadraticCurveTo(L * 0.42, -H2 * 1.52, L * 0.47, -H2 * 1.6); ctx.stroke();
  ctx.fillStyle = '#3d4557';                                                             // white superstructure, reading dim under night sky
  ctx.fillRect(-L * 0.30, -H2 * 1.8, L * 0.57, H2 * 0.72);                               // main deckhouse
  ctx.fillStyle = '#4d566b';
  ctx.fillRect(-L * 0.30, -H2 * 1.8, L * 0.57, H2 * 0.07);
  ctx.fillStyle = '#39415a';
  ctx.fillRect(-L * 0.26, -H2 * 2.35, L * 0.46, H2 * 0.55);                              // boat deck tier
  ctx.fillStyle = '#141a28';                                                             // lifeboats on their davits
  for (let bx = L * 0.15; bx > -L * 0.24; bx -= L * 0.048) ctx.fillRect(bx - L * 0.017, -H2 * 2.35 - H2 * 0.22, L * 0.034, H2 * 0.22);
  ctx.fillStyle = '#434c60';                                                             // the bridge, forward of the funnels
  ctx.beginPath(); ctx.moveTo(L * 0.14, -H2 * 2.35); ctx.lineTo(L * 0.24, -H2 * 2.35); ctx.lineTo(L * 0.235, -H2 * 2.8); ctx.lineTo(L * 0.155, -H2 * 2.8); ctx.closePath(); ctx.fill();
  for (let i = 0; i < NF; i++) {                                                         // raked funnels, buff with black tops (or Cunard red)
    const cx0 = NF === 4 ? L * 0.06 - i * L * 0.13 : NF === 2 ? L * 0.02 - i * L * 0.26 : NF === 1 ? -L * 0.02 : -L * 0.08;
    const fw = NF === 1 ? L * 0.03 : L * 0.021, fb = -H2 * 2.35, ft = -H2 * 3.9, rake = L * 0.016;
    ctx.fillStyle = o2.redFunnel ? '#7a2f26' : '#6b5124';
    ctx.beginPath(); ctx.moveTo(cx0 - fw, fb); ctx.lineTo(cx0 + fw, fb); ctx.lineTo(cx0 + fw * 0.92 - rake, ft); ctx.lineTo(cx0 - fw * 0.92 - rake, ft); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a0e18';
    ctx.beginPath(); ctx.moveTo(cx0 - fw * 0.92 - rake, ft + (fb - ft) * 0.24); ctx.lineTo(cx0 + fw * 0.92 - rake, ft + (fb - ft) * 0.24); ctx.lineTo(cx0 + fw * 0.92 - rake, ft); ctx.lineTo(cx0 - fw * 0.92 - rake, ft); ctx.closePath(); ctx.fill();
  }
  const NM = o2.masts == null ? 2 : o2.masts;                                            // Titanic: two masts; Californian/Carpathia: four, with cranes
  ctx.strokeStyle = '#0a0e18'; ctx.lineWidth = Math.max(4, L * 0.006);                   // raked masts, with stays and the aerial between them
  const mastXs = NM === 2 ? [L * 0.245, -L * 0.38] : [L * 0.40, L * 0.13, -L * 0.20, -L * 0.44];
  const mastTop = mastXs.map((mx, i) => [mx - L * 0.02, (NM === 2 ? (i === 0 ? -H2 * 4.6 : -H2 * 4.3) : -H2 * (3.9 + 0.15 * (i % 2))) ]);
  ctx.beginPath();
  mastXs.forEach((mx, i) => { const base = NM === 2 ? (i === 0 ? -H2 * 2.35 : -H2 * 0.95) : -H2 * 1.1; ctx.moveTo(mx, base); ctx.lineTo(mastTop[i][0], mastTop[i][1]); });
  ctx.stroke();
  if (NM === 4) {                                                                        // cargo derricks at the masts
    ctx.lineWidth = Math.max(2.5, L * 0.004);
    ctx.beginPath();
    mastXs.forEach((mx, i) => { const ty = mastTop[i][1]; ctx.moveTo(mx, ty + H2 * 0.8); ctx.lineTo(mx + L * 0.045, ty + H2 * 1.3); ctx.moveTo(mx, ty + H2 * 0.8); ctx.lineTo(mx - L * 0.045, ty + H2 * 1.3); });
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,214,236,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mastTop[0][0], mastTop[0][1]); ctx.lineTo(L * 0.5, -H2 * 1.95); ctx.moveTo(mastTop[mastTop.length - 1][0], mastTop[mastTop.length - 1][1]); ctx.lineTo(-L * 0.47, -H2 * 0.95); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(mastTop[0][0], mastTop[0][1]); ctx.quadraticCurveTo((mastTop[0][0] + mastTop[mastTop.length - 1][0]) / 2, Math.min(mastTop[0][1], mastTop[mastTop.length - 1][1]) + H2 * 1.1, mastTop[mastTop.length - 1][0], mastTop[mastTop.length - 1][1]); ctx.stroke();
  if (!o2.dark) {                                                                        // lit portholes and deckhouse windows
    ctx.fillStyle = 'rgba(255,196,120,0.85)';
    for (const py of [-H2 * 0.75, -H2 * 0.4]) for (let px = -L * 0.4; px < L * 0.36; px += L * 0.045) { ctx.beginPath(); ctx.arc(px, py, Math.max(2.2, L * 0.0026), 0, 6.283); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,208,140,0.75)';
    for (let px = -L * 0.27; px < L * 0.24; px += L * 0.05) ctx.fillRect(px, -H2 * 1.62, L * 0.014, H2 * 0.3);
    for (let px = -L * 0.23; px < L * 0.17; px += L * 0.05) ctx.fillRect(px, -H2 * 2.12, L * 0.014, H2 * 0.26);
    glow(ctx, 0, -H2 * 1.8, L * 0.45, '255,200,130', o2.dim ? 0.05 : 0.10);
  }
  ctx.restore();
  if (o2.dark) { ctx.fillStyle = 'rgba(5,8,16,0.10)'; ctx.fillRect(0, 0, W, H); }        // a light veil only - the ice and the silhouette must read
  label(ctx, (o2.id || 'ship') + '-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8 * (o2.label == null ? 1 : o2.label), t, 'right');
}
function drawCalifornianNight(ctx, t) {                                                  // the plain night sea - no ice in any frame near the end
  shipNight(ctx, t, { dark: true, id: 'californian', small: true, funnels: 1, masts: 4 });
  label(ctx, 'cal-night', 'THE CALIFORNIAN \u00b7 TURNED IN', 1830, 824, 30, PALE, 0.9, t, 'right');
}
function drawTitanicNight(ctx, t) { shipNight(ctx, t, { id: 'titanic' }); }
function drawTwoShips(ctx, t) {                                                          // the Californian dark, the Titanic lit, plain sea between them
  shipNight(ctx, t, { id: 'twoships' });
  ctx.fillStyle = 'rgba(5,8,16,0.30)'; ctx.fillRect(0, 0, 620, H);                       // the Californian side goes dark, the ice still reads
  label(ctx, 'two-dark', 'CALIFORNIAN \u00b7 DARK', 300, 640, 30, PALE, 0.85, t, 'center');
  label(ctx, 'two-lit', 'TITANIC \u00b7 LIGHTS ON', 1620, 640, 30, PALE, 0.85, t, 'center');
}
// @@RENDERFRAME-HELPERS@@
function drawRotaBars(ctx, t, f) {                                                       // ch1: a 24-hour bar, two night blocks fill
  drawSchedBg(ctx);
  const x0 = 260, x1 = 1660, y0 = 430, bh = 96;
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0, x1 - x0, bh);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, x1 - x0, bh);
  for (let i = 1; i < 24; i++) { const tx = x0 + (x1 - x0) * i / 24; ctx.strokeStyle = 'rgba(138,148,166,0.35)'; ctx.lineWidth = i % 6 === 0 ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(tx, y0); ctx.lineTo(tx, y0 + bh); ctx.stroke(); }
  const at = h => x0 + (x1 - x0) * h / 24;
  const b1 = ramp(t, cueT(2, 1, 0), cueT(2, 1, 0) + 1.2), b2 = ramp(t, cueT(2, 2, 0), cueT(2, 2, 0) + 1.2);
  const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
  ctx.strokeStyle = 'rgba(138,148,166,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);   // both night watches outlined from the start, so the chart never looks bare
  ctx.strokeRect(at(20), y0 + 10, at(24) - at(20), bh - 20); ctx.strokeRect(at(0), y0 + 10, at(2) - at(0), bh - 20); ctx.strokeRect(at(2), y0 + 10, at(8) - at(2), bh - 20);
  ctx.setLineDash([]);
  ctx.fillStyle = `rgba(255,138,76,${(0.85 * pulse).toFixed(3)})`;                          // Phillips 8 pm-2 am, wrapped over midnight
  ctx.fillRect(at(20), y0 + 10, (at(24) - at(20)) * b1, bh - 20); ctx.fillRect(at(0), y0 + 10, (at(2) - at(0)) * b1, bh - 20);
  ctx.fillStyle = `rgba(201,212,232,${(0.8 * pulse).toFixed(3)})`; ctx.fillRect(at(2), y0 + 10, (at(8) - at(2)) * b2, bh - 20);
  label(ctx, 'rota-h1', '8 PM', at(20), y0 + bh + 42, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-h3', '2 AM', at(2), y0 + bh + 42, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-h4', '8 AM', at(8), y0 + bh + 42, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-p', 'PHILLIPS', at(22), y0 - 14, 30, '#ffd9a8', b1, t, 'center');
  label(ctx, 'rota-b', 'BRIDE', at(5), y0 - 14, 30, '#c9d4e8', b2, t, 'center');
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0 - 78, x1 - x0, 56);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0 - 78, x1 - x0, 56);
  label(ctx, 'rota-scale', 'ONE DAY \u00b7 24 HOURS', (x0 + x1) / 2, y0 - 50, 30, PALE, 0.9, t, 'center');
  label(ctx, 'rota-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
  if (f > 0.7) { ctx.fillStyle = `rgba(12,19,34,${(0.4 * ramp(f, 0.7, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
}
function drawLedgerScene(ctx, cam, t, live) {                                            // ch1: two men shared one desk - one at the key, one writing up the accounts
  const L = layer(cam, 1);
  drawCabin(ctx, L, t, { lit: 1, live: live ? 1 : 0, ship: 'RMS TITANIC' });
  drawStool(ctx, L, 640); drawStool(ctx, L, OPX);
  const d = figKey(ctx, L, 640, 0, keeperPal(t), keeperPose(t), keeperFace(t), t, null, [560, -170]);
  drawHeadphones(ctx, L, d, t);
  const d2 = figKey(ctx, L, OPX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.1, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, KEYB.knob);
  drawHeadphones(ctx, L, d2, t);
}
function drawRack(ctx, t, f) {                                                           // ch2: the pigeonhole rack fills with Marconigrams
  drawSchedBg(ctx);
  const drift = 8 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(drift, 5 * Math.sin(t * 0.4 + 1));
  const rx = 420, ry = 262, cw = 300, ch = 190;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(rx - 30, ry - 28, 3 * cw + 60, 2 * ch + 92);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(rx - 30, ry - 28, 3 * cw + 60, 16);
  const fill = ramp(f, 0.06, 0.9);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const cx = rx + c * cw, cy = ry + r * ch;
    ctx.fillStyle = '#2c2118'; ctx.fillRect(cx + 8, cy + 8, cw - 16, ch - 16);
    const cell = clamp(fill * 6 - (r * 3 + c), 0, 1);
    const n = Math.floor(cell * 2.2);
    for (let k = 0; k < n; k++) { ctx.save(); ctx.translate(cx + cw / 2 - k * 16, cy + ch / 2 + 4 - k * 5); ctx.rotate((hash(r * 7 + c * 3 + k) - 0.5) * 0.12); marconigram(ctx, 232, 150, r * 3 + c * 2 + k); ctx.restore(); }
  }
  ctx.fillStyle = '#4a3826'; ctx.fillRect(300, 700, 1320, 26);                           // the desk under the rack, forms piling up
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(330, 726, 46, 90); ctx.fillRect(1614, 726, 46, 90);
  const pile = Math.floor(clamp(fill, 0, 1) * 9);
  for (let k = 0; k < pile; k++) { ctx.save(); ctx.translate(620 + (hash(k) - 0.5) * 180, 664 - k * 5); ctx.rotate((hash(k + 30) - 0.5) * 0.2); marconigram(ctx, 210, 132, k); ctx.restore(); }
  ctx.restore();
  label(ctx, 'rack-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCapeRace(ctx, t, f) {                                                       // ch2: ship to a station on a coast
  drawSchedBg(ctx);
  const drift = 10 * Math.sin(t * 0.28);
  ctx.save(); ctx.translate(drift, 6 * Math.sin(t * 0.36));
  const seaY = 600;
  ctx.fillStyle = 'rgba(38,58,96,0.4)'; ctx.fillRect(120, seaY, 1680, 220);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(120, seaY); ctx.lineTo(1800, seaY); ctx.stroke();
  for (let x = 160; x < 1800; x += 170) { ctx.beginPath(); ctx.moveTo(x, seaY + 26); ctx.quadraticCurveTo(x + 42, seaY + 14, x + 86, seaY + 26); ctx.stroke(); }
  ctx.fillStyle = '#3a4152';                                                             // the coast
  ctx.beginPath(); ctx.moveTo(180, 520); ctx.quadraticCurveTo(360, 470, 520, 540); ctx.lineTo(560, 820); ctx.lineTo(180, 820); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3242'; ctx.fillRect(300, 440, 130, 100);                           // the station building with its mast
  ctx.fillStyle = '#232837'; ctx.beginPath(); ctx.moveTo(285, 440); ctx.lineTo(365, 395); ctx.lineTo(445, 440); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(365, 395); ctx.lineTo(365, 330); ctx.moveTo(340, 342); ctx.lineTo(390, 342); ctx.stroke();
  schShip(ctx, 1350, seaY + 4, 330, t, 1, {});
  ctx.strokeStyle = 'rgba(255,138,76,0.8)'; ctx.lineWidth = 5; ctx.setLineDash([16, 14]);
  const ph = 0.55 + 0.45 * Math.sin(t * 2.0);
  ctx.globalAlpha = ph;
  ctx.beginPath(); ctx.moveTo(1200, seaY - 60); ctx.quadraticCurveTo(800, 430, 460, 480); ctx.stroke();
  ctx.globalAlpha = 1; ctx.setLineDash([]);
  arrow(ctx, 500, 486, 440, 470, 0.9);
  ctx.restore();
  label(ctx, 'cr-cape', 'CAPE RACE', 400, 590, 34, PALE, 0.95, t, 'center');
  label(ctx, 'cr-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawOpenSet(ctx, cam, t) {                                                      // ch3: the set with its cover off, two figures, a lamp
  const L = layer(cam, 1);
  drawRoomShell(ctx, L, t, { wood: 1, door: 1 });                                        // the repair happens in the Marconi room
  drawDeskBase(ctx, L, DESK.x0, DESK.x1, t);
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save();                                                                            // the cover, off and leaning
  ctx.translate(S(330), Y(-330)); ctx.rotate(0.5);
  ctx.fillStyle = '#232833'; ctx.fillRect(-120 * z, -12 * z, 240 * z, 22 * z);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 3 * z; ctx.strokeRect(-120 * z, -12 * z, 240 * z, 22 * z);
  ctx.restore();
  drawReceiver(ctx, L, 240, 190, 200, t, 0.2 + 0.2 * Math.sin(t * 0.7));
  ctx.save(); ctx.translate(S(310), Y(-320)); ctx.rotate(-0.2);                          // transformer with scorched leads
  ctx.fillStyle = '#20242e'; ctx.fillRect(-70 * z, -50 * z, 140 * z, 90 * z);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 3 * z;
  for (const dx of [-40, 0, 40]) { ctx.beginPath(); ctx.moveTo(dx * z, -50 * z); ctx.quadraticCurveTo(dx * 1.4 * z, -84 * z, dx * 1.8 * z, -70 * z); ctx.stroke(); }
  ctx.restore();
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 700, t, 1);
  drawStool(ctx, L, OPX); drawStool(ctx, L, ASX);
  const d1 = figKey(ctx, L, OPX, 0, keeperPal(t), POSE('sit'), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d1, t);
  const d2 = fig(ctx, L, ASX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.1, gx: 0.4, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t);
  drawHeadphones(ctx, L, d2, t);
  if (!cardActive(t, 4)) {
    label(ctx, 'openchief', 'CHIEF', L.sx(OPX), L.sy(-516), 30, PALE, 0.9, t, 'center');
    label(ctx, 'openasst', 'ASSISTANT', L.sx(ASX), L.sy(-516), 30, PALE, 0.9, t, 'center');
  }
}
function drawWarningIcons(ctx, t, f, mesaba) {                                          // ch4: six named ships, then the Mesaba question mark
  drawSchedBg(ctx);
  const drift = 8 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(drift, 4 * Math.sin(t * 0.4));
  const names = ['LA TOURAINE', 'CARONIA', 'NOORDAM', 'AMERIKA', 'BALTIC', 'CALIFORNIAN'];
  for (let i = 0; i < 6; i++) {
    const x = 300 + (i % 3) * 480, y = 330 + Math.floor(i / 3) * 320;
    const lit = bump(t, cueT(5, 0, 0) + i * 0.45, cueEnd(5, 1), 0.2);
    schShip(ctx, x, y, 300, t, 0.9, { col: lit > 0.02 ? '#1a2336' : '#0d1322' });
    if (lit > 0.02) { ctx.save(); ctx.globalAlpha = 0.5 * lit; ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 20, 150, 0, 6.283); ctx.stroke(); ctx.restore(); }
    label(ctx, 'warn' + i, names[i], x, y + 120, 30, lit > 0.02 ? '#ffd9a8' : PALE, lit > 0.02 ? 1 : 0.85, t, 'center');
  }
  if (mesaba > 0.02) {
    ctx.save(); ctx.globalAlpha = mesaba;
    schShip(ctx, 960, 180, 240, t, 1, { col: '#1a2336' });
    ctx.font = 'bold 64px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd9a8'; ctx.fillText('?', 1050, 120);
    ctx.restore();
  }
  ctx.restore();
  label(ctx, 'warn-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBridgeHandoff(ctx, t, f) {                                                  // ch4: an officer takes the slip on the bridge
  drawSchedBg(ctx);
  ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, W, 720);                                 // bridge front: windows inside the wall
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 720, W, H - 720);
  ctx.fillStyle = '#232c44';                                                             // window wall (windows fully inside)
  for (const wx of [180, 620, 1060, 1500]) { ctx.fillRect(wx, 160, 260, 330); ctx.fillStyle = '#232c44'; ctx.strokeStyle = '#3c465e'; ctx.lineWidth = 8; ctx.strokeRect(wx, 160, 260, 330); ctx.fillStyle = '#232c44'; }
  ctx.strokeStyle = 'rgba(140,155,180,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(W, 560); ctx.stroke();                 // bridge rail
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 22);
  const slipX = 930, slipY = 640;
  ctx.save(); ctx.translate(slipX, slipY); ctx.rotate(-0.05);                            // the message slip, between the two figures
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(-80, -26, 160, 52);
  ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-62, -14 + k * 12, 124, 4);
  ctx.restore();
  const L = { zl: 1, sx: wx => wx, sy: wy => wy };                                      // screen-locked: hands meet the slip on the bridge floor line
  const d1 = figAt(ctx, L, slipX - 86, slipY + 2, keeperPal(t), POSE('stand'), { psi: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);
  const d2 = figAt(ctx, L, slipX + 86, slipY + 2, PAL_OFF, POSE('stand'), { psi: 0, gx: 0.2, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);
  drawHeadphones(ctx, L, d1, t);
  label(ctx, 'br-op', 'OPERATOR', 790, 370, 30, PALE, 0.9, t, 'center');
  label(ctx, 'br-off', 'OFFICER', 1070, 370, 30, PALE, 0.9, t, 'center');
  label(ctx, 'bridge-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawEvansDay(ctx, t, f) {                                                       // ch5: one cabin, one man, the day-bar fills
  const L = layer(camAt(t), 1);
  drawCabin(ctx, L, t, { lit: 1, ship: 'RMS CALIFORNIAN' });
  drawStool(ctx, L, OPX);
  const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
  const x0 = 300, x1 = 1620, y0 = 812, bh = 56;                                          // the 24-hour day-bar, clear of the caption zone
  ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(x0 - 14, y0 - 12, x1 - x0 + 28, bh + 24);
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y0, x1 - x0, bh);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, x1 - x0, bh);
  const at = h => x0 + (x1 - x0) * h / 24;
  for (let i = 0; i < 24; i += 2) { ctx.strokeStyle = 'rgba(138,148,166,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(at(i), y0); ctx.lineTo(at(i), y0 + bh); ctx.stroke(); }
  const blocks = [[7, 8.5], [9, 12.5], [13, 15], [15, 17.5], [18, 23.333]];
  blocks.forEach((b, k) => b[2] = k);                                                    // each block draws on its own sentence (cues 2..8)
  for (const [h0, h1, k] of blocks) {
    const p = ramp(t, cueT(6, Math.min(2 + k, 8), 0), cueT(6, Math.min(2 + k, 8), 0) + 0.9); if (p <= 0.01) continue;
    ctx.fillStyle = 'rgba(255,138,76,0.9)'; ctx.fillRect(at(h0), y0 + 8, (at(h1) - at(h0)) * p, bh - 16);
  }
  label(ctx, 'evans-day', 'EVANS \u00b7 ONE DAY', (x0 + x1) / 2, y0 - 34, 30, PALE, 0.9, t, 'center');
  label(ctx, 'evans-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawWatchCompare(ctx, t, f) {                                                   // ch5: nearly 15 hours vs 6 hours each
  drawSchedBg(ctx);
  const x0 = 280, x1 = 1640;
  const bar = (y, hrs, col, tag) => {
    const w = (x1 - x0) * hrs / 15;
    ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x0, y, x1 - x0, 84);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2; ctx.strokeRect(x0, y, x1 - x0, 84);
    ctx.fillStyle = col; ctx.fillRect(x0, y + 8, w, 68);
    label(ctx, 'wc' + y, tag, x0 + 16, y - 22, 30, PALE, 1, t, 'left');
  };
  const g1 = ramp(t, cueT(6, 9, 0), cueT(6, 9, 0) + 0.8);
  const g2 = ramp(t, cueT(6, 10, 0), cueT(6, 10, 0) + 0.8);
  ctx.save(); ctx.globalAlpha = g1; bar(320, 14.83, '#ff8a4c', 'EVANS \u00b7 NEARLY 15 HOURS'); ctx.restore();
  ctx.save(); ctx.globalAlpha = g2;
  bar(560, 6, '#c9d4e8', 'PHILLIPS \u00b7 6 HOURS');
  bar(740, 6, '#c9d4e8', 'BRIDE \u00b7 6 HOURS');
  ctx.restore();
  label(ctx, 'wc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSplitDesks(ctx, t, f) {                                                     // ch6: two desks side by side, the left one goes dark
  drawSchedBg(ctx);
  const darkL = ramp(t, cueT(7, 8, 0), cueT(7, 8, 0) + 0.9);                            // Evans gives up on 'Either way, Evans stopped'
  const half = (x0, litL, tapLive, pal) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, 950, H); ctx.clip();
    ctx.fillStyle = litL > 0.5 ? '#1a2030' : '#10141f'; ctx.fillRect(x0, 0, 950, H);
    const FL = { zl: 1, sx: v => v, sy: v => v };                                        // a figure works each desk, the left one gives up
    figAt(ctx, FL, x0 + 470, 586, pal, POSE('stand'), { psi: 0, gx: litL > 0.5 && tapLive > 0.02 ? 0.85 : 0.05, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.9);
    ctx.fillStyle = '#141a28'; ctx.fillRect(x0, 620, 950, 26);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(x0 + 150, 560, 640, 22);
    ctx.fillStyle = '#33261a'; ctx.fillRect(x0 + 180, 582, 34, 120); ctx.fillRect(x0 + 726, 582, 34, 120);
    ctx.fillStyle = '#232833'; ctx.fillRect(x0 + 260, 400, 200, 160); ctx.strokeStyle = '#151922'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 260, 400, 200, 160);
    ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(x0 + 330, 470, 44, 0, 6.283); ctx.fill();
    ctx.strokeStyle = tapLive > 0.02 ? '#ffb066' : (litL > 0.5 ? '#8a94a6' : '#4a5062'); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x0 + 330, 470, 44, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#20242e'; ctx.fillRect(x0 + 500, 420, 150, 130); ctx.strokeRect(x0 + 500, 420, 150, 130);
    ctx.fillStyle = '#20242e'; ctx.fillRect(x0 + 560, 508, 110, 34);                     // the key
    ctx.fillStyle = '#151922'; ctx.beginPath(); ctx.arc(x0 + 640, 496, 15, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#9aa2b0'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const ang = -0.2 + (tapLive > 0.02 ? 0.14 * Math.sin(t * 26) : 0);
    ctx.beginPath(); ctx.moveTo(x0 + 628, 500); ctx.lineTo(x0 + 628 + Math.cos(Math.PI + ang) * 56, 500 - Math.sin(ang) * 56); ctx.stroke();
    ctx.fillStyle = litL > 0.5 ? '#caa54a' : '#2a2e38';                                  // the lamp
    ctx.beginPath(); ctx.ellipse(x0 + 760, 520, 40, 18, -0.35, 0, 6.283); ctx.fill();
    if (litL > 0.5) glow(ctx, x0 + 764, 500, 240, '255,200,130', 0.14);
    ctx.lineWidth = 10; ctx.strokeStyle = litL > 0.5 ? '#3c414c' : '#2a2f38';            // headphones on the desk
    ctx.save(); ctx.translate(x0 + 430, 552); ctx.beginPath(); ctx.arc(0, 0, 46, Math.PI, 0); ctx.stroke(); ctx.restore();
    ctx.restore();
  };
  const tapT = keyTap(t);
  half(10, 1 - darkL, tapT, PAL_EVANS);                                                  // the Californian's desk
  half(960, 1, tapT, keeperPal(t));                                                      // the Titanic's desk
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, 60); ctx.lineTo(960, H - 60); ctx.stroke();
  label(ctx, 'spl-left', darkL > 0.5 ? 'CALIFORNIAN \u00b7 TURNED IN' : 'CALIFORNIAN', 485, 850, 30, PALE, 0.9, t, 'center');
  label(ctx, 'spl-right', 'TITANIC \u00b7 WORKING CAPE RACE', 1435, 850, 30, PALE, 0.9, t, 'center');
  label(ctx, 'split-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCottamCabin(ctx, cam, t, dim) {                                             // ch7: his own room - bunk, coat, two portholes, headphones ON
  const L = layer(cam, 1);
  drawCabin(ctx, L, t, { lit: dim ? ramp(t, cueT(8, 1, 0), cueT(8, 1, 0) + 1.4) : 1, live: true, wall: WALL_CARP, ship: 'RMS CARPATHIA' });
  const S = L.sx, Y = L.sy, z = L.zl;                                                    // second porthole, same style as the shell's
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(1450), Y(-640), 95 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#5a6272'; ctx.lineWidth = 10 * z; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,140,180,0.25)'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(S(1450), Y(-640), 62 * z, 0, 6.283); ctx.stroke();
  drawBunk(ctx, L);
  ctx.strokeStyle = '#5c4632'; ctx.lineWidth = 6 * z; ctx.beginPath(); ctx.moveTo(S(1700), Y(-560)); ctx.lineTo(S(1700), Y(-500)); ctx.stroke();
  ctx.fillStyle = '#4a4438'; ctx.beginPath(); ctx.moveTo(S(1650), Y(-500)); ctx.lineTo(S(1750), Y(-500)); ctx.lineTo(S(1730), Y(-280)); ctx.lineTo(S(1670), Y(-280)); ctx.closePath(); ctx.fill();
  drawStool(ctx, L, OPX);
  const d = figDesk(ctx, L, OPX, PAL_COTTAM, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
}
function drawCarpathiaUnderway(ctx, t) {                                                 // ch7: underway at night - ONE red funnel, four masts with cranes, the bow turns on its own sentence
  shipNight(ctx, t, { id: 'carpathia', turn: ramp(t, cueT(8, 15, 0), cueT(8, 15, 0) + 2.2), funnels: 1, redFunnel: true, masts: 4 });
}
function drawActPage(ctx, t, f) {                                                        // ch8: the Act, on paper
  drawSchedBg(ctx);
  const drift = 7 * Math.sin(t * 0.3);
  ctx.save(); ctx.translate(960 + drift, 520 + 5 * Math.sin(t * 0.4 + 1)); ctx.rotate(-0.015);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-440, -300, 880, 600);
  const p = ramp(f, 0.05, 0.9);                                                         // the Act's lines ink themselves in as the shot runs
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(-380, -220 + i * 52); ctx.lineTo(380, -220 + i * 52); ctx.stroke(); }
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const lw = 760 * clamp(p * 10 - i, 0, 1); if (lw < 6) break; ctx.beginPath(); ctx.moveTo(-380, -220 + i * 52); ctx.lineTo(-380 + lw, -220 + i * 52); ctx.stroke(); }
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(-380, -262, 560 * clamp(p * 4, 0.15, 1), 20);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 3;                                       // a plain seal circle, no text
  ctx.beginPath(); ctx.arc(290, -180, 52, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(290, -180, 38, 0, 6.283); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#33405c'; ctx.lineWidth = 26; ctx.lineCap = 'round';                // a hand holds the bottom-right corner of the page
  ctx.beginPath(); ctx.moveTo(1830, 1020); ctx.lineTo(1420, 800); ctx.stroke();
  ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(1408, 792, 22, 0, 6.283); ctx.fill();
  label(ctx, 'act-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawClockDesk(ctx, cam, t) {                                                    // ch8: a desk with a figure, the clock shows a full circle
  const L = layer(cam, 1);
  drawRoomShell(ctx, L, t);
  const S = L.sx, Y = L.sy, z = L.zl;
  const cx = 1050, cy = -520, r = 120;                                                  // the clock, fully manned: a full amber ring
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 6 * z; ctx.stroke();
  ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 12 * z;
  ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * 0.78 * z, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 24; i++) { const a = i * 0.2618; ctx.strokeStyle = 'rgba(138,148,166,0.7)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(cx + Math.cos(a) * r * 0.9), Y(cy + Math.sin(a) * r * 0.9)); ctx.lineTo(S(cx + Math.cos(a) * r), Y(cy + Math.sin(a) * r)); ctx.stroke(); }
  drawDeskBase(ctx, L, DESK.x0, DESK.x1, t);
  drawReceiver(ctx, L, 240, 190, 200, t, 0.5 + 0.5 * Math.sin(t * 1.1));
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  drawLamp(ctx, L, 700, t, 1);
  drawStool(ctx, L, OPX);
  const d = figKey(ctx, L, OPX, 0, keeperPal(t), POSE('sit'), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d, t);
  label(ctx, 'clock-24', 'MANNED AROUND THE CLOCK', S(cx), Y(cy + r + 56), 30, PALE, 0.9, t, 'center');
}
function drawQuietDesk(ctx, cam, t, dim) {                                               // ending: the Titanic desk, quiet
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: 0, stack: 8, noSignClaim: 1 });                    // the end-card panel covers the door sign, so it claims no text rect
  if (dim) { ctx.fillStyle = 'rgba(5,8,16,' + (0.55 * dim).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
}
// @@SCENES-DISPATCH@@
function drawHandover(ctx, cam, t) {                                                     // ch1: the midnight handover - the assistant comes in at the door
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: 0, stack: 5 });
  drawStool(ctx, L, OPX); drawStool(ctx, L, ASX);
  const d1 = figKey(ctx, L, OPX, 0, keeperPal(t), POSE('sit'), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d1, t);
  const u = ramp(shotAt(t).f, 0.05, 0.85), wx = lerp(1330, 1120, u);                     // the assistant walks in from the door
  figure(ctx, L, wx, 0, PAL_ASST, POSE('walkL'), { psi: 0, pitch: 0.08, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 42, vx: -42 });
}
function drawCounterScene(ctx, t) {                                                      // ch2: a passenger writes a Marconigram at the counter
  drawSchedBg(ctx);
  ctx.fillStyle = '#241d14'; ctx.fillRect(0, 0, W, 480);                                 // the purser's lobby wall
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 480, W, 280);                               // wood wainscot
  ctx.strokeStyle = 'rgba(18,12,6,0.5)'; ctx.lineWidth = 4;
  for (let x = 40; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x, 744); ctx.stroke(); }
  ctx.fillStyle = '#5c4632'; ctx.fillRect(0, 466, W, 14);
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 760, W, H - 760);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(120, 560, 1080, 30);                           // the counter
  ctx.fillStyle = '#33261a'; ctx.fillRect(150, 590, 26, 214); ctx.fillRect(1140, 590, 26, 214);
  ctx.save(); ctx.translate(650, 552); ctx.rotate(-0.04); marconigram(ctx, 220, 140, 4); ctx.restore();   // the form on the counter
  const L = { zl: 1, sx: wx => wx, sy: wy => wy };
  figAt(ctx, L, 612, 546, PAL_PAX, POSE('stand'), { psi: 0, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 1.0);   // hand resting on the form
  const cyc = Math.sin(t * 0.32), dir = Math.cos(t * 0.32) >= 0 ? 1 : -1;                // the crewman paces his run with the forms
  const wx = 1250 + 430 * cyc, spd = Math.abs(150 * Math.cos(t * 0.32));
  const d2 = figure(ctx, L, wx, 812, PAL_CREW, dir > 0 ? POSE('walk') : POSE('walkL'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: spd, vx: 150 * dir });
  if (d2 && d2.handR) {                                                                  // the forms in his hands, drawn at the hand so they stay held
    const hx = wx + d2.handR[0], hy = 812 + d2.handR[1];
    ctx.save(); ctx.translate(hx + 14, hy); ctx.rotate(0.1); marconigram(ctx, 96, 60, 9); ctx.rotate(-0.2); marconigram(ctx, 96, 60, 10); ctx.restore();
  }
  label(ctx, 'counter-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function nightBase(ctx, t, hy) {                                                         // shared night sky + sea for the deck exteriors
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#10182a'); g.addColorStop(0.72, '#1d2740'); g.addColorStop(1, '#252c40');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(200,214,236,0.5)';
  for (let i = 0; i < 46; i++) { const sx = (hash(i * 13) * 2100 + t * 3) % 2000 - 40, sy = hash(i * 7 + 2) * (hy - 80); ctx.fillRect(sx, sy, 2, 2); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#16203a'); sg.addColorStop(1, '#0a0e1a');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.14)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { const wy = hy + 34 + i * 60, wo = 26 * Math.sin(t * 0.8 + i * 1.7); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
}
function drawDeckWalk(ctx, t) {                                                          // ch3: the aerial run along the deck at night
  const hy = 700;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#141a29'; ctx.fillRect(0, hy, W, 150);                                // the deck planks
  ctx.strokeStyle = 'rgba(140,155,180,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(120 + i * 160, hy + 8); ctx.lineTo(20 + i * 160, hy + 148); ctx.stroke(); }
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 10;
  for (const mx of [220, 1700]) { ctx.beginPath(); ctx.moveTo(mx, hy); ctx.lineTo(mx, 190); ctx.stroke(); }                                // two masts
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(220, 205); ctx.quadraticCurveTo(960, 300, 1700, 210); ctx.stroke();   // the aerial, sagging
  ctx.strokeStyle = 'rgba(140,155,180,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();                 // the rail
  for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, hy); ctx.stroke(); }
  ctx.fillStyle = '#111726'; ctx.fillRect(760, 470, 400, 230);                           // a deckhouse
  ctx.fillStyle = 'rgba(255,196,120,0.8)'; ctx.fillRect(820, 520, 70, 90);               // one lit window
  glow(ctx, 855, 565, 200, '255,196,120', 0.12);
  const cyc = Math.sin(t * 0.36), dir = Math.cos(t * 0.36) >= 0 ? 1 : -1;                // a crewman on his walk along the deck
  const wx = 960 + 560 * cyc, spd = Math.abs(160 * Math.cos(t * 0.36));
  figure(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, hy - 2, PAL_CREW, dir > 0 ? POSE('walk') : POSE('walkL'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: spd, vx: 160 * dir });
  label(ctx, 'deckwalk-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBridgeExterior(ctx, t) {                                                    // ch4: the bridge from outside at night, one lamp on
  const hy = 620;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#0d1322'; ctx.fillRect(360, 250, 1200, 370);                          // the wheelhouse, seen from the wing
  ctx.strokeStyle = '#232c44'; ctx.lineWidth = 10; ctx.strokeRect(360, 250, 1200, 370);
  ctx.fillStyle = '#0a0f1c';                                                             // three windows, one lit
  ctx.fillRect(430, 310, 300, 220); ctx.fillRect(810, 310, 300, 220); ctx.fillRect(1190, 310, 300, 220);
  ctx.fillStyle = 'rgba(255,196,120,0.85)'; ctx.fillRect(818, 318, 284, 204);
  glow(ctx, 960, 420, 380, '255,196,120', 0.12);
  ctx.strokeStyle = 'rgba(140,155,180,0.4)'; ctx.lineWidth = 7;                          // the wing rail
  ctx.beginPath(); ctx.moveTo(0, 620); ctx.lineTo(W, 620); ctx.stroke();
  for (let x = 30; x < W; x += 150) { ctx.beginPath(); ctx.moveTo(x, 620); ctx.lineTo(x, 780); ctx.stroke(); }
  ctx.fillStyle = '#0e1422'; ctx.fillRect(0, 700, W, 26);                                // the wing deck edge
  label(ctx, 'brx-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCalifDeck(ctx, t) {                                                         // ch5: the Californian's deck at night, a single light
  const hy = 680;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#121828'; ctx.fillRect(0, hy, W, 170);                                // the deck
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1500, hy); ctx.lineTo(1500, 160); ctx.stroke();            // the mast
  ctx.strokeStyle = 'rgba(200,214,236,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1500, 175); ctx.quadraticCurveTo(960, 300, 300, 240); ctx.stroke();   // stays + aerial
  ctx.fillStyle = '#0d1322'; ctx.fillRect(180, 430, 420, 250);                           // the deckhouse, dark
  ctx.fillStyle = 'rgba(255,208,140,0.75)'; ctx.fillRect(240, 490, 64, 88);              // a single light
  glow(ctx, 272, 534, 240, '255,208,140', 0.14);
  ctx.strokeStyle = 'rgba(140,155,180,0.3)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 640); ctx.lineTo(W, 640); ctx.stroke();
  for (let x = 40; x < W; x += 170) { ctx.beginPath(); ctx.moveTo(x, 640); ctx.lineTo(x, hy); ctx.stroke(); }
  label(ctx, 'caldeck-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawQuietWater(ctx, t) {                                                       // ending: the ship on quiet water, lights low
  shipNight(ctx, t, { id: 'quiet', dim: true, label: 0 });                                              // the end card covers this shot - no ILLUSTRATION tag
  ctx.fillStyle = 'rgba(4,6,14,0.30)'; ctx.fillRect(0, 0, W, H);                        // a lighter veil than the wreck shots, so it never reads as black
}
function drawShoreAntenna(ctx, t) {                                                      // ch8: a shore station's antenna at night
  const hy = 640;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#131a10'; ctx.fillRect(0, hy, W, H - hy);                             // the headland
  ctx.fillStyle = '#0d1322'; ctx.fillRect(760, 430, 400, 230);                           // the station hut
  ctx.fillStyle = 'rgba(255,196,120,0.8)'; ctx.fillRect(830, 480, 80, 100);              // one lit window
  glow(ctx, 870, 530, 220, '255,196,120', 0.12);
  ctx.strokeStyle = '#0a0f1c'; ctx.lineWidth = 12;                                       // the antenna mast
  ctx.beginPath(); ctx.moveTo(1350, hy); ctx.lineTo(1350, 120); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(1230, hy); ctx.lineTo(1350, 260); ctx.moveTo(1470, hy); ctx.lineTo(1350, 260); ctx.stroke();   // guys
  ctx.strokeStyle = 'rgba(200,214,236,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1350, 140); ctx.quadraticCurveTo(900, 250, 430, 300); ctx.lineTo(430, 430); ctx.stroke();      // the wire down to the hut
  label(ctx, 'ant-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawRoomPair(ctx, cam, t, o) {                                                  // the Titanic's two men: the chief at the key, the assistant writing
  const o2 = o || {};
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: o2.live ? 1 : 0, stack: 5 });
  drawStool(ctx, L, OPX); drawStool(ctx, L, ASX);
  const d1 = figKey(ctx, L, OPX, 0, keeperPal(t), keeperPose(t), keeperFace(t), t, null, KEYB.knob);
  drawHeadphones(ctx, L, d1, t);
  let d2 = null;
  if (!o2.asstWalks) {
    d2 = figKey(ctx, L, ASX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.16, gx: o2.asstGx == null ? 0.55 : o2.asstGx, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, [740, -165]);
    drawHeadphones(ctx, L, d2, t);
  }
  return { L, d1, d2 };
}
function drawAccountBook(ctx, L, t) {                                                    // the accounts book, open under the assistant's hand
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.save(); ctx.translate(S(740), Y(-152)); ctx.scale(z, z); ctx.rotate(-0.03);
  ctx.fillStyle = '#6d3423'; ctx.fillRect(-96, -44, 192, 88);
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(-88, -38, 176, 76);
  ctx.strokeStyle = 'rgba(60,60,80,0.45)'; ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-74, -22 + k * 15); ctx.lineTo(74, -22 + k * 15); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,60,50,0.6)'; ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, 38); ctx.stroke();
  ctx.restore();
}
function drawSlipAtHand(ctx, L, wx, d, t) {                                              // a message slip held in a walking figure's hand
  if (!d || !d.handR) return;
  ctx.save(); ctx.translate(L.sx(wx + d.handR[0] + 14), L.sy(d.handR[1])); ctx.rotate(0.1); marconigram(ctx, 96, 60, 9); ctx.restore();
}
function drawSilentRoom(ctx, t) {                                                        // the separate room with the transmitting gear
  drawSchedBg(ctx);
  ctx.fillStyle = '#241d14'; ctx.fillRect(0, 0, W, 470);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 470, W, 330);
  ctx.strokeStyle = 'rgba(18,12,6,0.5)'; ctx.lineWidth = 4;
  for (let x = 40; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 490); ctx.lineTo(x, 790); ctx.stroke(); }
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 800, W, H - 800);
  const tx = 420, ty = 330, tw = 560, th = 330, tap = keyTap(t);                         // the transmitter cabinet
  ctx.fillStyle = '#20242e'; ctx.fillRect(tx, ty, tw, th);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 4; ctx.strokeRect(tx, ty, tw, th);
  ctx.fillStyle = '#2c313e'; ctx.fillRect(tx, ty, tw, 18);
  const dcx = tx + tw * 0.30, dcy = ty + th * 0.42, dr = 86;                             // the tuning dial, live when the key is down
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, 6.283); ctx.fill();
  ctx.strokeStyle = tap > 0.02 ? '#ffb066' : '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, 6.283); ctx.stroke();
  const na = -2.4 + (tap > 0.02 ? 0.9 + 0.5 * Math.sin(t * 11) : 0.7);
  ctx.strokeStyle = tap > 0.02 ? '#ff8a4c' : '#9aa2b0'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(dcx, dcy); ctx.lineTo(dcx + Math.cos(na) * dr * 0.8, dcy + Math.sin(na) * dr * 0.8); ctx.stroke();
  ctx.fillStyle = '#151922';
  for (let i = 0; i < 4; i++) ctx.fillRect(tx + tw * 0.55 + i * 52, ty + 40, 26, 120);   // the valves
  const fx = 1330, fy = 560, fr = 120;                                                   // the motor-generator flywheel, turning
  ctx.fillStyle = '#2c313e'; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.stroke();
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(t * 9);
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 10;
  for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(fr * 0.85, 0); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(fx, fy, 22, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3;                                       // the aerial lead to the insulator
  ctx.beginPath(); ctx.moveTo(tx + tw * 0.5, ty); ctx.quadraticCurveTo(960, 120, 1560, 150); ctx.stroke();
  ctx.fillStyle = '#c8b028'; ctx.fillRect(1552, 142, 16, 16);
  if (tap > 0.02) glow(ctx, dcx, dcy, 260, '255,176,102', 0.14);
  label(ctx, 'sil-title', 'THE SILENT ROOM \u00b7 TRANSMITTING GEAR', 150, 116, 30, PALE, 0.9, t, 'left');
  label(ctx, 'sil-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawIceRoute(ctx, t) {                                                          // one warning, with a specific route
  drawSchedBg(ctx);
  schBox(ctx, 140, 430, 380, 110, 'CALIFORNIAN', t, 1, 34);
  schBox(ctx, 770, 430, 380, 110, 'WIRELESS ROOM', t, 1, 34);
  schBox(ctx, 1400, 430, 380, 110, 'THE BRIDGE', t, 1, 34);
  arrow(ctx, 520, 485, 770, 485, 1);
  arrow(ctx, 1150, 485, 1400, 485, 1);
  const u = ramp(t, cueT(5, 3, 0), cueT(5, 4, 0) + 1.5);                                 // the copied slip travels the route, arriving at the bridge
  if (u > 0.01 && u < 0.99) { ctx.save(); ctx.translate(lerp(330, 1590, u), 396); ctx.rotate(-0.04); marconigram(ctx, 130, 78, 6); ctx.restore(); }
  label(ctx, 'ice-title', 'ICE REPORT \u00b7 APRIL 14', 150, 116, 30, PALE, 0.9, t, 'left');
  label(ctx, 'ice-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawThreeRooms(ctx, t) {                                                        // map: three rooms side by side, each lights as its name is said
  drawSchedBg(ctx);
  const rooms = [['SILENT ROOM', 'TRANSMITTING GEAR', 1], ['MARCONI ROOM', 'THE OPERATORS', 2], ['BED ROOM', 'THE BUNK', 2]];
  const lit = [ramp(t, cueT(1, 1, 0), cueT(1, 1, 0) + 0.7), ramp(t, cueT(1, 2, 0), cueT(1, 2, 0) + 0.7), ramp(t, cueT(1, 2, 0) + 0.9, cueT(1, 2, 0) + 1.6)];
  rooms.forEach((r, i) => {
    const x = 190 + i * 540, y = 300, w = 440, h = 380;
    ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * lit[i];
    ctx.fillStyle = i === 2 ? '#4a3826' : '#39404f'; ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    if (i === 0) {                                                                       // the transmitting cabinet inside the silent room
      ctx.fillStyle = '#20242e'; ctx.fillRect(x + 60, y + 120, 150, 200);
      ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(x + 135, y + 200, 52, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#151922'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 240 + k * 36, y + 140, 22, 110);
    } else if (i === 1) {                                                                // the desk, the key, the set
      ctx.fillStyle = '#4a3826'; ctx.fillRect(x + 50, y + 250, 340, 18);
      ctx.fillStyle = '#232833'; ctx.fillRect(x + 90, y + 140, 120, 100);
      ctx.fillStyle = '#20242e'; ctx.fillRect(x + 290, y + 190, 80, 50);
    } else {                                                                             // the bunk
      ctx.fillStyle = '#4a4238'; ctx.fillRect(x + 60, y + 200, 320, 60);
      ctx.fillStyle = '#5c5346'; ctx.fillRect(x + 60, y + 200, 320, 10);
      ctx.fillStyle = '#3a4050'; ctx.fillRect(x + 60, y + 260, 12, 120); ctx.fillRect(x + 368, y + 260, 12, 120);
    }
    if (lit[i] > 0.02) { ctx.save(); ctx.globalAlpha = 0.25 * lit[i]; glow(ctx, x + w / 2, y + h / 2, 320, '255,200,130', 0.5); ctx.restore(); }
    label(ctx, 'r3n' + i, r[0], x + w / 2, y + h + 56, 34, lit[i] > 0.5 ? '#ffd9a8' : PALE, 0.95, t, 'center');
  });
  const FL3 = { zl: 1, sx: v => v, sy: v => v };
  ctx.strokeStyle = 'rgba(200,214,236,0.45)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);   // the wire runs between the rooms
  ctx.beginPath(); ctx.moveTo(400, 430); ctx.quadraticCurveTo(600, 250, 820, 470); ctx.stroke(); ctx.setLineDash([]);
  if (lit[0] > 0.5) figAt(ctx, FL3, 320, 648, PAL_CREW, POSE('stand'), { psi: 0, gx: 0.85, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.8);
  if (lit[1] > 0.5) figAt(ctx, FL3, 900, 652, PAL_ASST, POSE('stand'), { psi: 0, gx: 0.9, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.8);
  label(ctx, 'r3-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawFormHand(ctx, t) {                                                          // traffic: a hand (no face) writes on a form and passes it along
  drawSchedBg(ctx);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(0, 620, W, 240);
  ctx.fillStyle = '#33261a'; ctx.fillRect(0, 860, W, H - 860);
  ctx.save(); ctx.translate(760, 470); ctx.rotate(-0.03); marconigram(ctx, 560, 350, 3); ctx.restore();
  const u = ramp(t, cueT(3, 1, 0.6), cueT(3, 2, 0));
  const L = { zl: 1, sx: v => v, sy: v => v };
  const px = lerp(760, 1500, clamp(u, 0, 1));
  if (u > 0.01) { ctx.save(); ctx.translate(px, lerp(470, 380, u)); ctx.rotate(-0.03); marconigram(ctx, 300, 190, 5); ctx.restore(); }
  figAt(ctx, L, 620, 540, PAL_CREW, POSE('stand'), { psi: 0, gx: 0.9, gy: 0.2, blink: 0, fear: 0, smile: 0 }, t, 1.0);
  label(ctx, 'fh-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawStripMap(ctx, t) {                                                          // traffic: Southampton to Cape Race, a slip stack between the labels
  drawSchedBg(ctx);
  const y = 580;                                                                         // the whole route sits low, clear of the top cards
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(260, y); ctx.lineTo(1660, y); ctx.stroke();
  for (let x = 300; x < 1660; x += 120) { ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.quadraticCurveTo(x + 30, y + 10, x + 60, y + 22); ctx.stroke(); }
  schShip(ctx, 960, y - 6, 300, t, 1, {});
  label(ctx, 'sm-a', 'SOUTHAMPTON', 260, y + 96, 34, PALE, 1, t, 'center');
  label(ctx, 'sm-b', 'CAPE RACE', 1660, y + 96, 34, PALE, 1, t, 'center');
  for (let k = 0; k < 7; k++) { ctx.save(); ctx.translate(930 + (hash(k) - 0.5) * 60, y - 175 - k * 14); ctx.rotate((hash(k + 9) - 0.5) * 0.16); marconigram(ctx, 190, 120, k); ctx.restore(); }
  label(ctx, 'sm-nts', 'NOT TO SCALE \u00b7 NO POSITIONS SHOWN', 960, 840, 30, PALE, 0.9, t, 'center');
  label(ctx, 'sm-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawDeckWalkAsst(ctx, t) {                                                      // traffic: Bride leaves the suite door with a slip, along the boat deck
  const hy = 700;
  nightBase(ctx, t, hy);
  ctx.fillStyle = '#141a29'; ctx.fillRect(0, hy, W, 150);
  ctx.strokeStyle = 'rgba(140,155,180,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(120 + i * 160, hy + 8); ctx.lineTo(20 + i * 160, hy + 148); ctx.stroke(); }
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 10;
  for (const mx of [220, 1700]) { ctx.beginPath(); ctx.moveTo(mx, hy); ctx.lineTo(mx, 190); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(200,214,236,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(220, 205); ctx.quadraticCurveTo(960, 300, 1700, 210); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,155,180,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();
  for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, hy); ctx.stroke(); }
  ctx.fillStyle = '#111726'; ctx.fillRect(560, 470, 400, 230);                           // the wireless suite deckhouse, one lit window
  ctx.fillStyle = 'rgba(255,196,120,0.8)'; ctx.fillRect(620, 520, 70, 90);
  glow(ctx, 655, 565, 200, '255,196,120', 0.12);
  const u = ramp(shotAt(t).f, 0.06, 0.92), wx = lerp(640, 1780, u);
  const d = figure(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, hy - 2, PAL_ASST, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 96, vx: 96 });
  drawSlipAtHand(ctx, { zl: 1, sx: v => v, sy: v => v }, wx, d, t);
  label(ctx, 'bdeck-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawMachineInserts(ctx, t) {                                                    // machine: motor, transformer coil, spark gap - one label at a time
  drawSchedBg(ctx);
  const k = cueFind(4, /^The transmitter/), u = ramp(t, cueT(4, k, 0), cueT(4, k, 0) + 0.8);
  const step = clamp(Math.floor((t - cueT(4, k, 0)) / 2.6), 0, 2);
  const cx = 960, cy = 480;
  ctx.save(); ctx.translate(cx, cy);
  if (step === 0) {                                                                      // the motor-generator: flywheel turning
    ctx.fillStyle = '#2c313e'; ctx.beginPath(); ctx.arc(0, 40, 210, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#151922'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 40, 210, 0, 6.283); ctx.stroke();
    ctx.save(); ctx.rotate(t * 9);
    ctx.strokeStyle = '#454b58'; ctx.lineWidth = 18;
    for (let s = 0; s < 4; s++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(178, 0); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(0, 40, 40, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#33405c'; ctx.lineWidth = 24; ctx.lineCap = 'round';              // a hand on the hub, so the wheel is worked, not decoration
    ctx.beginPath(); ctx.moveTo(470, 340); ctx.lineTo(16, 52); ctx.stroke();
    ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(10, 44, 22, 0, 6.283); ctx.fill();
    label(ctx, 'mi-l', 'MOTOR', 0, -290, 34, PALE, u, t, 'center');
  } else if (step === 1) {                                                               // the transformer with its coil windings
    ctx.fillStyle = '#20242e'; ctx.fillRect(-240, -160, 480, 320);
    ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 8;
    for (let s = 0; s < 5; s++) { ctx.beginPath(); ctx.arc(0, -100 + s * 52, 150 + s * 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    label(ctx, 'mi-l', 'TRANSFORMER', 0, -290, 34, PALE, u, t, 'center');
  } else {                                                                               // the spark gap: light only, no sparks drawn as bolts
    ctx.fillStyle = '#20242e'; ctx.fillRect(-240, -120, 480, 260);
    const gap = 46, ph = 0.5 + 0.5 * Math.sin(t * 17);
    ctx.fillStyle = '#9aa2b0'; ctx.fillRect(-150 - 26, -40, 52, 150); ctx.fillRect(150 - 26, -40, 52, 150);
    if (ph > 0.35) glow(ctx, 0, -30, 260, '255,190,120', 0.4 * ph);
    ctx.fillStyle = `rgba(255,214,150,${0.5 * ph})`; ctx.beginPath(); ctx.arc(0, -30, 16, 0, 6.283); ctx.fill();
    label(ctx, 'mi-l', 'SPARK GAP', 0, -290, 34, PALE, u, t, 'center');
  }
  ctx.restore();
  label(ctx, 'mi-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawMastTilt(ctx, t, f) {                                                       // machine: the camera tilts up a mast to the wires between the two masts
  const hy = 640, dy = lerp(0, 420, ramp(f, 0.05, 0.9));                                 // the world slides down as the camera tilts up
  nightBase(ctx, t, hy);
  ctx.save(); ctx.translate(0, dy);
  ctx.fillStyle = '#141a29'; ctx.fillRect(-40, hy, W + 80, 320);
  ctx.strokeStyle = '#0e1422'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(300, hy + 40); ctx.lineTo(280, 60); ctx.moveTo(1620, hy + 40); ctx.lineTo(1640, 80); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,214,236,0.55)'; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(286, 100 + k * 26); ctx.quadraticCurveTo(960, 210 + k * 30, 1634, 120 + k * 26); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,208,140,0.8)'; ctx.fillRect(760, hy - 220, 90, 110);         // the wireless room's lit window high on the deck
  glow(ctx, 805, hy - 165, 240, '255,208,140', 0.13);
  ctx.restore();
  label(ctx, 'mt-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawReachCircle(ctx, t) {                                                       // machine: the 250-mile circle, no positions, no scale
  drawSchedBg(ctx);
  const c1 = ramp(t, cueT(4, cueFind(4, /^He put his own set/), 0), cueT(4, cueFind(4, /^He put his own set/), 0) + 1.2), c2 = ramp(t, cueT(4, cueFind(4, /^The Titanic, he understood/), 0), cueT(4, cueFind(4, /^The Titanic, he understood/), 0) + 1.2);
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(680, 500, 300, 0, 6.283 * clamp(c1, 0.01, 1)); ctx.stroke();
  schShip(ctx, 680, 500, 220, t, 1, { col: '#1a2336' });                                 // both ships sit on the chart from the first frame
  label(ctx, 'rc-evans', 'EVANS', 680, 640, 34, '#ffd9a8', c1, t, 'center');
  label(ctx, 'rc-nocape1', 'COULD NOT HEAR', 680, 380, 30, PALE, c1, t, 'center');
  label(ctx, 'rc-nocape2', 'CAPE RACE', 680, 424, 30, PALE, c1, t, 'center');
  schShip(ctx, 1480, 500, 320, t, 1, {});
  label(ctx, 'rc-ttn', 'TITANIC', 1480, 700, 34, '#ffd9a8', c2, t, 'center');
  label(ctx, 'rc-nts', 'NOT TO SCALE \u00b7 NO POSITIONS SHOWN', 170, 856, 30, PALE, 0.9, t, 'left');
  label(ctx, 'rc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCaptainsTable(ctx, t) {                                                     // warnings: Captain Lord writes the slip at his table, then hands it over
  drawSchedBg(ctx);
  ctx.fillStyle = '#2a2320'; ctx.fillRect(0, 0, W, 500);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 500, W, 300);
  ctx.strokeStyle = 'rgba(18,12,6,0.5)'; ctx.lineWidth = 4;
  for (let x = 40; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x, 790); ctx.stroke(); }
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 800, W, H - 800);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 600, 800, 26);
  ctx.fillStyle = '#33261a'; ctx.fillRect(390, 626, 30, 190); ctx.fillRect(1100, 626, 30, 190);
  const u = ramp(shotAt(t).f, 0.15, 0.75);
  const slipX = lerp(700, 1060, u), slipY = 596;
  ctx.save(); ctx.translate(slipX, slipY); ctx.rotate(-0.05);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(-90, -30, 180, 60);
  ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-70, -16 + k * 14, 140, 5);
  ctx.restore();
  const L = { zl: 1, sx: v => v, sy: v => v };
  figAt(ctx, L, 560, 700, PAL_OFF, POSE('stand'), { psi: 0, gx: 0.95, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  if (u > 0.5) figAt(ctx, L, 1260, 700, PAL_EVANS, POSE('stand'), { psi: 0, gx: 0.25, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  label(ctx, 'ct-lord', 'CAPTAIN LORD', 250, 396, 30, PALE, 0.9, t, 'left');
  if (u > 0.5) label(ctx, 'ct-evans', 'EVANS', 250, 444, 30, PALE, 0.9, t, 'left');
  label(ctx, 'ct-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawAntillian(ctx, t) {                                                         // warnings: the key, then the line out to the Antillian
  drawSchedBg(ctx);
  const y = 520;
  schShip(ctx, 420, y, 280, t, 1, { col: '#1a2336' });
  schShip(ctx, 1500, y, 280, t, 1, {});
  label(ctx, 'an-c', 'CALIFORNIAN', 420, y - 160, 34, PALE, 1, t, 'center');
  label(ctx, 'an-a', 'ANTILLIAN', 1500, y - 160, 34, PALE, 1, t, 'center');
  const u = ramp(t, cueT(5, 4, 0.4), cueT(5, 5, 0) + 0.6);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(560, y - 40); ctx.lineTo(560 + (1360 - 0) * clamp(u, 0, 1), y - 40); ctx.stroke();
  if (u > 0.9) arrow(ctx, 1830, y - 40, 1870, y - 40, 0.9);
  label(ctx, 'an-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawInquirySplit(ctx, t) {                                                      // warnings: the two inquiries, the slip reaching two different hands
  drawSchedBg(ctx);
  const half = (x0, title, who, live) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, 950, H); ctx.clip();
    ctx.fillStyle = '#161d2e'; ctx.fillRect(x0, 0, 950, H);
    ctx.fillStyle = '#1f2739'; ctx.fillRect(x0 + 140, 300, 660, 330);
    ctx.strokeStyle = '#3c465e'; ctx.lineWidth = 8; ctx.strokeRect(x0 + 140, 300, 660, 330);
    const sx = x0 + 470, sy = lerp(500, 610, ramp(t, cueT(5, live ? 9 : 11, 0), cueT(5, live ? 10 : 12, 0)));
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.05);
    ctx.fillStyle = '#f4efe2'; ctx.fillRect(-80, -26, 160, 52);
    ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-62, -14 + k * 12, 124, 4);
    ctx.restore();
    const L = { zl: 1, sx: v => v, sy: v => v };
    figAt(ctx, L, sx + 120, sy + 4, live ? PAL_OFF : PAL_CREW, POSE('stand'), { psi: 0, gx: 0.2, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.72);
    label(ctx, 'iq-w' + x0, who, x0 + 470, 780, 30, PALE, 0.95, t, 'center');
    ctx.restore();
    label(ctx, 'iq-t' + x0, title, x0 + 470, 86, 36, '#ffd9a8', 1, t, 'center');
  };
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4;
  half(10, 'AMERICAN INQUIRY', 'THE CAPTAIN', 1);
  half(960, 'BRITISH INQUIRY', 'THE OFFICER ON THE BRIDGE', 0);
  ctx.beginPath(); ctx.moveTo(960, 60); ctx.lineTo(960, H - 60); ctx.stroke();
  label(ctx, 'iq-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawDetector(ctx, t) {                                                          // answer: the magnetic detector with its wind-up key, still
  drawSchedBg(ctx);
  ctx.fillStyle = '#232833'; ctx.fillRect(310, 330, 1300, 380);
  ctx.strokeStyle = '#151922'; ctx.lineWidth = 6; ctx.strokeRect(310, 330, 1300, 380);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 10;                                       // the crank, turning slowly
  ctx.save(); ctx.translate(470, 520); ctx.rotate(t * 1.6);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(90, 0); ctx.lineTo(90, -34); ctx.stroke();
  ctx.restore();
  const ca = t * 1.6, hx = 470 + 90 * Math.cos(ca), hy = 520 + 90 * Math.sin(ca);        // a hand keeps the crank wound
  ctx.strokeStyle = '#33405c'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(80, 1080); ctx.lineTo(hx, hy + 12); ctx.stroke();
  ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(hx, hy + 8, 20, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1a1e28'; ctx.beginPath(); ctx.arc(470, 520, 26, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#151922'; ctx.fillRect(600, 430, 620, 60);                            // the glass tube with its wire loop
  ctx.fillStyle = '#454b58'; for (let k = 0; k < 24; k++) ctx.fillRect(620 + k * 25, 438, 8, 44);
  ctx.strokeStyle = '#9aa2b0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(620, 460); ctx.lineTo(520, 460); ctx.moveTo(1200, 460); ctx.lineTo(1300, 460); ctx.stroke();
  label(ctx, 'dt-l', 'THE DETECTOR \u00b7 WOUND BY HAND', 960, 168, 34, PALE, 1, t, 'center');
  label(ctx, 'dt-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCaptainCabin(ctx, t) {                                                      // listened: the Carpathia's captain writes the position, Cottam takes it
  drawSchedBg(ctx);
  ctx.fillStyle = '#2a2320'; ctx.fillRect(0, 0, W, 520);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(0, 520, W, 280);
  ctx.fillStyle = '#101626'; ctx.fillRect(0, 800, W, H - 800);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(420, 590, 900, 26);
  ctx.fillStyle = '#33261a'; ctx.fillRect(450, 616, 30, 200); ctx.fillRect(1260, 616, 30, 200);
  const u = ramp(shotAt(t).f, 0.2, 0.8);
  const slipX = lerp(760, 1180, u);
  ctx.save(); ctx.translate(slipX, 586); ctx.rotate(-0.05);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(-90, -30, 180, 60);
  ctx.fillStyle = 'rgba(60,60,80,0.6)'; for (let k = 0; k < 3; k++) ctx.fillRect(-70, -16 + k * 14, 140, 5);
  ctx.restore();
  const L = { zl: 1, sx: v => v, sy: v => v };
  figAt(ctx, L, 620, 700, PAL_OFF, POSE('stand'), { psi: 0, gx: 0.95, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  if (u > 0.5) figAt(ctx, L, 1320, 700, PAL_COTTAM, POSE('stand'), { psi: 0, gx: 0.25, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, 0.85);
  label(ctx, 'cc-cap', 'THE CAPTAIN', 250, 700, 30, PALE, 0.9, t, 'left');
  if (u > 0.5) label(ctx, 'cc-cot', 'COTTAM', 250, 748, 30, PALE, 0.9, t, 'left');
  label(ctx, 'cc-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawClockShips(ctx, t) {                                                        // the rule: three ships staggered, each with its own clock dial
  drawSchedBg(ctx);
  const names = ['CALIFORNIAN', 'TITANIC', 'CARPATHIA'];
  const lit = ramp(t, cueT(9, 2, 0), cueT(9, 2, 0) + 1.2);
  label(ctx, 'cs-24', 'MANNED AROUND THE CLOCK', 960, 130, 34, '#ffd9a8', lit, t, 'center');
  for (let i = 0; i < 3; i++) {
    const x = 400 + i * 560, y = 430 + (i % 2) * 150;
    schShip(ctx, x, y + 60, 240, t, 1, { col: '#1a2336' });
    label(ctx, 'cs-n' + i, names[i], x, y + 240, 30, PALE, 0.95, t, 'center');
    const on = lit > 0.01;
    ctx.strokeStyle = on ? '#ffb066' : '#4a5062'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(x, y - 180, 80, 0, 6.283 * (on ? clamp(lit, 0.02, 1) : 0.02)); ctx.stroke();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 180, 98, 0, 6.283); ctx.stroke();
  }
  label(ctx, 'cs-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBunkWake(ctx, cam, t, f) {                                                  // rota: Bride gets up at midnight, a clock reads 12, he sits at the desk
  const L = layer(cam, 1);
  drawWirelessRoom(ctx, L, t, { live: 0, stack: 5 });
  drawBunk(ctx, L);
  const S = L.sx, Y = L.sy, z = L.zl;
  const cx = 1560, cy = -700, r = 70;                                                    // the clock reads midnight
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4 * z; ctx.stroke();
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx), Y(cy - r * 0.62)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx + r * 0.5), Y(cy - r * 0.28)); ctx.stroke();
  label(ctx, 'bw-12', 'MIDNIGHT', S(cx), Y(cy + r + 52), 30, PALE, 0.9, t, 'center');
  if (f < 0.55) {                                                                        // up from the bunk, jacket on, walking to the desk
    const wx = lerp(880, 460, ramp(f, 0.1, 0.55));
    figure(ctx, L, wx, 0, PAL_ASST, POSE('walkL'), { psi: 0, pitch: 0.06, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 60, vx: -60 });
  } else {
    const d = figKey(ctx, L, OPX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.1, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
  }
}
function drawEvansStops(ctx, cam, t, f) {                                                // answer: Evans sets the phones down, stands, the lamp goes out
  const L = layer(cam, 1);
  const lit = Math.max(0.3, 1 - ramp(f, 0.55, 0.95));
  drawCabin(ctx, L, t, { lit, ship: 'RMS CALIFORNIAN' });
  drawStool(ctx, L, OPX);
  if (f > 0.3) drawPhonesOnDesk(ctx, L, 30, t);
  const k = ramp(f, 0.12, 0.3);
  const target = [lerp(KEYB.knob[0], 10, k), lerp(KEYB.knob[1], -160, k)];
  if (f < 0.55) {
    const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, target);
    if (f <= 0.3) drawHeadphones(ctx, L, d, t);
  } else {
    const u = ramp(f, 0.55, 0.9);
    figure(ctx, L, lerp(OPX, OPX + 120, u), 0, PAL_EVANS, POSE('stand'), { psi: 0, gx: 0.5, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 40, vx: 40 });
  }
}
function drawFiveInserts(ctx, t, f) {                                                    // ending: five quick inserts, cut on each item
  const i = clamp(Math.floor(f * 5), 0, 4);
  if (i === 0) drawLedgerScene(ctx, camAt(t), t, 0);
  else if (i === 1) drawBridgeExterior(ctx, t);                                        // the wheelhouse from the wing - not the deck walk again
  else if (i === 2) drawMastTilt(ctx, t, 0.5);                                          // the tilted-yard insert, not the warning icons again
  else if (i === 3) drawOpenSet(ctx, camAt(t), t);
  else drawBridgeHandoff(ctx, t, 0.9);
}
function drawSc0(ctx, cam, t) {                                                          // hook: the calif among ice, evans alone, the titanic, phones down, glide in
  const st = shotAt(t), shot = st.shot, f = st.f;
  if (shot === 0) {                                                                      // 1: dusk on the stopped Californian, light fades to night
    shipNight(ctx, t, { ice: true, id: 'californian', small: true, funnels: 1, masts: 4, dark: true });
    label(ctx, 'hook-ship', 'THE CALIFORNIAN \u00b7 STOPPED FOR THE NIGHT', 150, 116, 30, PALE, 0.9, t, 'left');
    ctx.fillStyle = `rgba(4,6,14,${(0.25 * ramp(f, 0.3, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    return;
  }
  if (shot === 1) {                                                                      // 2: Evans alone at the desk, his hand taps the key
    const L = layer(cam, 1);
    drawCabin(ctx, L, t, { lit: 1, live: true, ship: 'RMS CALIFORNIAN' });
    drawStool(ctx, L, OPX);
    const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
    return;
  }
  if (shot === 2) { drawTitanicNight(ctx, t); return; }                                  // 3: the Titanic at night, no ice near her
  if (shot === 3) { drawEvansStops(ctx, cam, t, f * 0.8); return; }                      // 4: the phones come off, the lamp goes out
  const dip = 1 - Math.abs(f - 0.5) * 2;                                                 // 5: glide from the ship into the lit Marconi room
  if (f < 0.5) { drawTitanicNight(ctx, t); ctx.fillStyle = `rgba(4,6,14,${(0.75 * clamp(dip * 1.4, 0, 1)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  else {
    const L = layer(cam, 1);
    drawWirelessRoom(ctx, L, t, { stack: 5 });
    drawStool(ctx, L, OPX);
    ctx.fillStyle = `rgba(4,6,14,${(0.75 * clamp(dip * 1.4, 0, 1)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  }
}
function drawSc1(ctx, cam, t) {                                                          // map: three rooms, the two men, the dark ship with the questions
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) { drawThreeRooms(ctx, t); return; }
  if (shot === 2) { drawTitanicNight(ctx, t); return; }
  const { L } = drawRoomPair(ctx, cam, t, { live: 1 });
  label(ctx, 'map-chief', 'CHIEF', L.sx(OPX), L.sy(-516), 30, PALE, 0.9, t, 'center');
  label(ctx, 'map-asst', 'ASSISTANT', L.sx(ASX), L.sy(-516), 30, PALE, 0.9, t, 'center');
}
function drawSc2(ctx, cam, t) {                                                          // rota: the bar, the handover, the midnight walk, the accounts
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawRotaBars(ctx, t, st.f);
  else if (shot === 1) drawHandover(ctx, cam, t);
  else if (shot === 2) drawBunkWake(ctx, cam, t, st.f);
  else {
    const L = layer(cam, 1);
    drawWirelessRoom(ctx, L, t, { live: 0, stack: 5 });
    drawStool(ctx, L, ASX);
    const d = figKey(ctx, L, ASX, 0, PAL_ASST, POSE('sit'), { psi: 0, pitch: 0.16, gx: 0.55, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, null, [740, -165]);
    drawHeadphones(ctx, L, d, t);
    drawAccountBook(ctx, L, t);
  }
}
function drawSc3(ctx, cam, t) {                                                          // traffic: the rack, the hand and form, the strip map, the boat deck
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawRack(ctx, t, st.f);
  else if (shot === 1) drawFormHand(ctx, t);
  else if (shot === 2) drawStripMap(ctx, t);
  else drawDeckWalkAsst(ctx, t);
}
function drawSc4(ctx, cam, t) {                                                          // machine: the silent room, inserts, the mast tilt, the reach, the repair
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawSilentRoom(ctx, t);
  else if (shot === 1) drawMachineInserts(ctx, t);
  else if (shot === 2) drawMastTilt(ctx, t, st.f);
  else if (shot === 3) drawReachCircle(ctx, t);
  else drawOpenSet(ctx, cam, t);
}
function drawSc5(ctx, cam, t) {                                                          // warnings: icons, lord's table, antillian, phillips, the walk, inquiries, mesaba
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawWarningIcons(ctx, t, st.f, 0);
  else if (shot === 1) drawCaptainsTable(ctx, t);
  else if (shot === 2) drawAntillian(ctx, t);
  else if (shot === 3) drawRoomPair(ctx, cam, t, { live: 1, asstGx: 0.25 });
  else if (shot === 4) {
    const { L } = drawRoomPair(ctx, cam, t, { live: 0, asstWalks: st.f > 0.12 });
    if (st.f > 0.12) {
      const wx = lerp(ASX, 1250, ramp(st.f, 0.12, 0.85));
      const d3 = figure(ctx, L, wx, 0, PAL_ASST, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 98, vx: 98 });
      drawSlipAtHand(ctx, L, wx, d3, t);
    }
  }
  else if (shot === 5) drawInquirySplit(ctx, t);
  else drawWarningIcons(ctx, t, 1, bump(t, cueT(5, 16, 0), cueEnd(5, 16), 0.2));
}
function drawSc6(ctx, cam, t) {                                                          // other desk: one chair, the day filling, the two six-hour bars
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) {
    const L = layer(cam, 1);
    drawCabin(ctx, L, t, { lit: 1, ship: 'RMS CALIFORNIAN' });
    drawStool(ctx, L, OPX);
    const d = figDesk(ctx, L, OPX, PAL_EVANS, keeperPose(t), keeperFace(t), t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
  }
  else if (shot === 1) drawEvansDay(ctx, t, st.f);
  else drawWatchCompare(ctx, t, st.f);
}
function drawSc7(ctx, cam, t) {                                                          // answer: the split, the three replies, evans stops, the detector, the dark ship
  const st = shotAt(t), shot = st.shot;
  if (shot === 0 || shot === 1) drawSplitDesks(ctx, t, st.f);
  else if (shot === 2) drawEvansStops(ctx, cam, t, st.f);
  else if (shot === 3) drawDetector(ctx, t);
  else drawCalifornianNight(ctx, t);
}
function drawSc8(ctx, cam, t) {                                                          // listened: the carpathia, cottam's cabin, the captain, the turn, CQD
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawCarpathiaUnderway(ctx, t);
  else if (shot >= 1 && shot <= 3) drawCottamCabin(ctx, cam, t, 0);
  else if (shot === 4) {                                                                 // cottam stands and walks out of the cabin
    const L = layer(cam, 1);
    drawCabin(ctx, L, t, { lit: 1, live: true, wall: WALL_CARP, ship: 'RMS CARPATHIA' });
    const u = ramp(st.f, 0.08, 0.9), wx = lerp(OPX, 1300, u);
    figure(ctx, L, wx, 0, PAL_COTTAM, POSE('walk'), { psi: 0, pitch: 0.06, gx: 0.6, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 }, t, { f: 1.0, speed: 90, vx: 90 });
  }
  else if (shot === 5) drawCaptainCabin(ctx, t);
  else if (shot === 6) drawCarpathiaUnderway(ctx, t);
  else if (shot === 7) drawRoomPair(ctx, cam, t, { live: 1, asstGx: 0.2 });
  else {                                                                                 // the calls go on: the clock moves, the lamp dims, no water
    const L = layer(cam, 1);
    drawWirelessRoom(ctx, L, t, { live: 1, stack: 5 });
    drawStool(ctx, L, OPX);
    const d = figDesk(ctx, L, OPX, keeperPal(t), keeperPose(t), keeperFace(t), t, null, KEYB.knob);
    drawHeadphones(ctx, L, d, t);
    const S = L.sx, Y = L.sy, z = L.zl, cx = 1560, cy = -700, r = 70;                    // a wall clock: about 2 o'clock, the minute hand still moving
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(S(cx), Y(cy), r * z, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4 * z; ctx.stroke();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx + r * 0.45), Y(cy - r * 0.42)); ctx.stroke();
    const ma = 6.283 * (0.62 + (st.f % 1) * 0.08);
    ctx.beginPath(); ctx.moveTo(S(cx), Y(cy)); ctx.lineTo(S(cx + r * 0.8 * Math.cos(ma)), Y(cy + r * 0.8 * Math.sin(ma) * -1)); ctx.stroke();
    ctx.fillStyle = `rgba(5,8,16,${(0.3 * ramp(st.f, 0.1, 0.95)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  }
}
function drawSc9(ctx, cam, t) {                                                          // rule: the Act on paper, then three ships ringed by full clocks
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawActPage(ctx, t, st.f);
  else drawClockShips(ctx, t);
}
function drawSc10(ctx, cam, t) {                                                         // ending: the quiet desk, five inserts, the ship at night + end card
  const st = shotAt(t), shot = st.shot;
  if (shot === 0) drawQuietDesk(ctx, cam, t, 0);
  else if (shot === 1) drawFiveInserts(ctx, t, st.f);
  else drawQuietWater(ctx, t);
}
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
  ctx.fillStyle = '#1c2438'; ctx.fillRect(0, 0, W, H);
  if (sec === 0) drawSc0(ctx, cam, t);
  else if (sec === 1) drawSc1(ctx, cam, t);
  else if (sec === 2) drawSc2(ctx, cam, t);
  else if (sec === 3) drawSc3(ctx, cam, t);
  else if (sec === 4) drawSc4(ctx, cam, t);
  else if (sec === 5) drawSc5(ctx, cam, t);
  else if (sec === 6) drawSc6(ctx, cam, t);
  else if (sec === 7) drawSc7(ctx, cam, t);
  else if (sec === 8) drawSc8(ctx, cam, t);
  else if (sec === 9) drawSc9(ctx, cam, t);
  else drawSc10(ctx, cam, t);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const sx = (((hash(i) * 2300 + t * (22 + 160 * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.05 + 0.05 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 10) drawEndCardText(ctx, t);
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
  const N = Math.floor(SR * DUR), a = new Float32Array(N), rnd = mulberry32(1912), TAU = 2 * Math.PI;
  const burst = (t0, dur, fn) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); for (let k = 0; k < n && i0 + k < N; k++) if (i0 + k >= 0) a[i0 + k] += fn(k / SR, k); };
  const AMB = [0.5, 0.35, 0.25, 0.3, 0.4, 0.35, 0.35, 0.3, 0.35, 0.25, 0.2];
  let l1 = 0, w1 = 0, w2 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, sec = sceneAt(t);
    const inside = 1 - (sec === 1 || sec === 3 || sec === 7 || sec === 8 ? 0.5 : 0.12);
    if (isBlack(t)) {
      w1 += (n - w1) * 0.02; w2 += (w1 - w2) * 0.02; a[i] += (w1 - w2) * 0.006;
      a[i] += Math.sin(TAU * 44 * t) * 0.02;
      continue;
    }
    const eng = 0.9 + 0.1 * Math.sin(TAU * 0.29 * t);
    a[i] += Math.sin(TAU * 46 * t) * 0.016 * eng * AMB[sec] + Math.sin(TAU * 92 * t + 1) * 0.006 * eng * AMB[sec];
    l1 += (n - l1) * 0.012;
    a[i] += 0.6 * l1 * 2.4 * 0.05 * AMB[sec] * inside;
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03;
    a[i] += (w1 - w2) * 2.2 * 0.02 * AMB[sec] * inside;
    s1 += (n - s1) * (0.04 + 0.10 * wind(t)); s2 += (s1 - s2) * 0.5;
    const live = keyTap(t) > 0.02 ? 1.7 : 1;
    a[i] += (s1 - s2) * 0.020 * live * (sec === 0 || sec === 1 || sec === 4 || sec === 6 || sec === 7 || sec === 8 ? 1 : 0.45);
  }
  const morse = (t0) => { const seq = [1, 1, 3, 1, 3]; let u0 = 0; for (const dn of seq) { const d = 0.09 * dn; burst(t0 + u0, d, (u) => 0.055 * Math.sin(TAU * 600 * u) * Math.sin(Math.PI * Math.min(1, u / 0.012)) * (1 - Math.exp(-u * 30)) * Math.exp(-u * 6)); u0 += d + 0.09; } };
  for (const [s, c, o] of MORSE_EV) morse(cueT(s, c, o));
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  clunk(cueT(0, 0, 0) + 0.5, 0.10, 120);
  clunk(cueT(3, 2, 0) + 0.4, 0.07, 150);                                                // the strip map draws on
  clunk(cueT(4, 2, 0) + 0.3, 0.11, 130); clunk(cueT(4, 2, 0) + 1.0, 0.08, 105); clunk(cueT(4, 2, 0) + 2.1, 0.09, 150);
  clunk(cueT(6, 2, 0) + 0.6, 0.09, 95);                                                 // the first watch block fills
  clunk(cueT(9, 1, 0) + 0.4, 0.09, 110);                                                // the Act page
  const ping = (t0) => burst(t0, 1.4, (u) => 0.05 * Math.sin(TAU * 820 * u) * Math.exp(-u * 3.2) * Math.sin(Math.PI * Math.min(1, u / 0.02)));
  ping(cueT(5, 0, 0) + 0.6);
  ping(cueT(8, 5, 0) + 0.5);                                                            // 'Then the Titanic called'
  ping(cueT(7, 0, 0) + 0.5);                                                            // 'Then Evans called the Titanic again'
  const page = (t0, d) => { for (let u = 0; u < d; u += 0.11) { const tt = t0 + u; burst(tt, 0.06, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.045 * lp * Math.sin(Math.PI * Math.min(1, v / 0.06)); }); } };
  for (const [s, c] of [[2, 8], [3, 0], [3, 3], [4, 2], [5, 3], [8, 2]]) page(cueT(s, c, 0) + 0.2, Math.min(2.6, LINES[G(s, c)].max - 0.4));
  const whoosh = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, u / d))); return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)) * 1.8; }); };
  whoosh(cueT(0, 8, 0), 2.4, 0.3);                                                      // the glide from the ship into the Marconi room
  whoosh(cueT(8, 15, 0), 2.2, 0.26);                                                    // the Carpathia's bow swings
  whoosh(cueT(1, 0, 0), 2.4, 0.28);                                                     // the three-room reveal
  burst(0.15, 2.2, (u) => 0.045 * Math.sin(TAU * 52 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)));
  { const te = AS(10) + (AE(10) - AS(10)) * 0.86; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, u - 6.5) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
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
  fs.writeFileSync(path.join(OUT, 'titanic_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 4 \u2014 WHAT DID THE TITANIC\u2019S WIRELESS OPERATORS ACTUALLY DO ALL DAY? (the North Atlantic, April 1912) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the 11:30 pm phones-down line lands quietly; the last section is calm, not dramatic.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED \u2014 two operators aboard: Jack Phillips, chief, and Harold Bride, assistant; Marconigrams were passengers\u2019 personal messages; messages for the captain came \u201call the time\u201d; Cape Race was a wireless station ashore in Newfoundland; the Californian\u2019s ice warning reached the Titanic\u2019s bridge in about two minutes; Evans\u2019s own watch times (7:00\u20138:30, 9:00\u201312:30, 1:00\u20133:00, 3:00\u20135:30, 6:00\u201311:20) add up to nearly 15 hours on duty; at night the Titanic\u2019s pair worked 6 hours each; CQD was the Marconi distress call from 1904 and SOS was ratified in 1908; Harold Cottam of the Carpathia was awake and heard the distress call; the Carpathia headed for the scene; by about 2 am ship\u2019s time the Titanic\u2019s power was almost gone; the Radio Act of 1912 required ships to man distress frequencies around the clock.\nHEDGED ON SCREEN \u2014 the \u201cDDD\u201d reading of the Californian exchange is presented as Wikipedia\u2019s account and marked uncertain; whether the Mesaba warning reached the bridge is stated as not clear; Evans\u2019s \u201cKeep out; I am working Cape Race\u201d reading is marked uncertain on screen.\nNOT SHOWN \u2014 no sinking, no lifeboats, no people in the water, no impact with ice, no casualty count, no victim names, no count-up numbers; the episode ends where the power fails and the desk goes quiet.\n';
  fs.writeFileSync(path.join(OUT, 'titanic_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'titanic_mix_voice.sh'), `#!/bin/sh
# usage: ./titanic_mix_voice.sh titanic_2_5d.mp4 titanic_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'titanic_voice_build.sh'), `#!/bin/sh
# usage: ./titanic_voice_build.sh out/titanic_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
// ── CLI ──────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of arg.split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `titanic_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, canvas.toBuffer('image/png')); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'titanic_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const FFBIN = process.env.FFMPEG_BIN || 'ffmpeg';
    const wav = path.join(OUT, 'titanic_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `titanic_${DEEP ? '2_5d' : '2d'}.mp4`);
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(canvas.data())) await new Promise(r => ff.stdin.once('drain', r)); if (i % 500 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
