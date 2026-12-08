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
const CDUR = [[1.541224,3.813878,3.422041,1.933061,3.761633,3.970612,1.567347,1.17551,7.993469,1.567347,6.008163],[2.66449,0.731429,1.828571,2.272653,3.369796,4.022857,1.985306,1.48898,2.063673,3.94449,1.724082],[1.697959,3.082449,3.866122,4.388571,2.847347,1.906939,3.422041,2.429388,4.231837,1.933061,4.231837,2.925714,2.324898,0.888163,6.060408,4.806531],[4.205714,3.343673,2.324898,3.500408,2.847347,2.977959,2.690612,3.395918,3.761633,2.089796,5.041633,2.873469],[3.552653,4.623673,3.474286,4.571429,5.642449,3.892245,5.720816,3.892245,5.590204,3.73551],[2.56,3.474286,3.160816,3.892245,2.977959,1.854694,3.526531,3.134694,2.377143,3.448163,5.851429,3.108571,2.638367,4.414694],[2.377143,1.724082,7.288163,2.56,1.48898,4.414694,5.041633,1.671837,1.802449,1.828571,5.198367,2.66449,2.35102,4.440816,4.04898,4.127347,3.866122,4.466939,3.526531,6.164898],[1.645714,1.854694,2.66449,4.388571,5.877551],[2.899592,7.288163,1.332245,3.578776,3.317551,4.832653,4.414694,1.802449,3.030204,4.153469,3.030204,3.761633,4.440816,2.45551],[3.73551,1.776327,3.474286,3.787755,1.044898,3.918367,3.761633,4.414694]];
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
    for (let i = 0; i < ws.length - 1; i++) if (/[,;:\u2014]$/.test(ws[i])) bounds.push(i);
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
const EXTRA = { ['6:' + cueFind(6, /^Fifteen men were killed\.$/)]: 1.2 };              // one deliberate silence before the U-110 dead
const BR = {                                                                            // manual caption line breaks (max 2 lines)
  ['0:' + cueFind(0, /^and I'll show you/)]: ['and I\'ll show you how a man whose job was to send messages', 'learned to send as few as possible.'],
  ['6:' + cueFind(6, /^and with it an Enigma/)]: ['and with it an Enigma machine with up-to-date rotors, codebooks,', 'and communications equipment.'],
};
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
    out.push({ t: st, max: Math.max(1.2, en - st), txt: cues[k], br: BR[i + ':' + k] || null, hot: /more forgotten jobs|subscribe/i.test(cues[k]) ? 1 : 0 });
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
const TT0 = cueT(0, cueFind(0, /^Stay for one patrol/), 0), TT1 = AS(1) - 0.35;         // title card, holds over the hook tail
const BLACK_T = cueT(6, cueFind(6, /^According to one account/), 0);                    // the U-110 dead: captions only, on black
const BLACK_END = (() => { const g = G(6, cueFind(6, /^Thirty-two were captured\.$/)); return LINES[g].t + LINES[g].max + 0.9; })();
const isBlack = t => sceneAt(t) === 6 && t >= BLACK_T && t < BLACK_END;
// ── shots (fractions of each section window) ──
const SHOTF = [[0, .062, .155, .286, .474, .543, .735, 1], [0, 1], [0, .16, .34, .48, .60, .705, 1], [0, .30, .48, .68, 1],
  [0, .19, .30, .43, .53, .76, 1], [0, .13, .27, .43, .49, .56, .68, .79, 1], [0, .12, .21, .34, .44, .53, .64, 1],
  [0, .523, 1], [0, .14, .23, .46, .56, 1], [0, .32, .62, .80, 1]];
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
  if (sec === 0) {                                                                       // hook: opening exterior, diagrams, cutaway walk, radio room
    if (shot <= 5) return C(1.0, 960, -540);                                             // screen-space shots 0-5
    { const u = ramp(f, 0.1, 0.9); return C(lerp(1.12, 1.14, u), lerp(300, 260, u), lerp(-322, -318, u)); }
  }
  if (sec === 1) return C(1.0, 960, -540);                                               // compartment walk (screen-space)
  if (sec === 2) {                                                                       // ch1: the watch
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.06, u), lerp(260, 220, u), lerp(-420, -450, u)); }
    if (shot === 4) return C(1.0, 300, -430);
    if (shot === 5) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.12, 1.14, u), lerp(260, 240, u), lerp(-322, -320, u)); }
    return C(1.0, 960, -540);
  }
  if (sec === 3) {                                                                       // ch2: the machine
    if (shot === 3) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.0, 1.08, u), lerp(300, 260, u), lerp(-360, -338, u)); }
    return C(1.0, 960, -540);
  }
  if (sec === 4) return C(1.0, 960, -540);                                               // ch3: the paper (screen-space)
  if (sec === 5) {                                                                       // ch4: the problem
    if (shot === 7) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.12, 1.14, u), lerp(240, 300, u), lerp(-322, -318, u)); }
    return C(1.0, 960, -540);
  }
  if (sec === 6) return C(1.0, 960, -540);                                               // ch5: the story (screen-space + black)
  if (sec === 7) return C(1.0, 960, -540);                                               // ch6: numbers (screen-space)
  if (sec === 8) return C(1.0, 960, -540);                                               // ch7: diaries (screen-space)
  if (sec === 9) {                                                                       // ending
    if (shot === 0) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.12, 1.14, u), lerp(260, 220, u), lerp(-322, -318, u)); }
    if (shot === 1) return C(1.0, 960, -540);
    if (shot === 2) { const u = ramp(f, 0.1, 0.9); return C(lerp(1.14, 1.2, u), lerp(-260, -200, u), lerp(-318, -302, u)); }
    return C(1.0, 960, -540);
  }
  return C(1.0, 960, -540);
}
// ── sky / sea / ground / fog (kit recipes, parameterised by section colour script) ──
function lerpHex(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = i => Math.round(lerp((pa >> i) & 255, (pb >> i) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
const SKY_SEC = [                                                                        // [topStart, botStart, topEnd, botEnd] per section
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a'],
  ['#141a2a', '#1c2438', '#1c2438', '#28324a']];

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

// ── (Ep1 lighthouse scenery removed — Ep3 uses the radio room and schematics) ──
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
const PALSEC = ['navy', 'navy', 'navy', 'navy', 'navy', 'night', 'navy', 'night', 'navy', 'navy'];
const keeperPal = t => PALSEC[sceneAt(t)] === 'oil' ? KEEPO : PALS[PALSEC[sceneAt(t)]];

// ── operator paths / poses / faces per section (one radio operator, seated) ──
const OPEX = -100;                                                                       // operator (seated) x in the radio-room world
function kpos(t) {
  const { sec, shot } = shotAt(t);
  if (sec === 0) {                                                                       // hook — operator only in the final wide shot
    if (shot === 6) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 1) return { x: 160, y: 0, vis: 0 };                                        // questions only
  if (sec === 2) {                                                                       // ch1: listening, then the 38 °C room
    if (shot === 5) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 3) {                                                                       // ch2: sending, 20 s on the air
    if (shot === 3) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 5) {                                                                       // ch4: every transmission a risk
    if (shot === 7) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  if (sec === 9) {                                                                       // ending: the whole job
    if (shot === 0 || shot === 2) return { x: OPEX, y: 0, vis: 1 };
    return { x: OPEX, y: 0, vis: 0 };
  }
  return { x: OPEX, y: 0, vis: 0 };                                                       // paper/numbers/diaries/story: screen-space only
}
function kspeed(t) { const a = kpos(t - 0.03), b = kpos(t + 0.03); return Math.hypot(b.x - a.x, b.y - a.y) / 0.06; }
const GP = (() => { const dt = 1 / FPS, n = Math.ceil(DUR / dt) + 2, arr = new Float64Array(n), L = (78 + 70) * (280 / 300); let acc = 0; for (let i = 0; i < n; i++) { const spd = Math.abs(kspeed(i * dt)); if (spd > 8) { const swing = 19 + clamp((spd - 150) * 0.04, 0, 9); acc += Math.max(1.2, Math.min((Math.PI * spd) / Math.max(1, 2 * L * Math.sin(swing * Math.PI / 180)), 11)) * dt; } arr[i] = acc; } return { dt, arr }; })();
function keeperPose(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) {
    return poseAt([[0, 'sit', { Rs: 60, Re: 18 }], [0.5, 'sit', { Rs: 45, Re: 26 }], [1, 'sit', { Rs: 60, Re: 18 }]], f * 2 % 1);
  }
  if (sec === 2) {
    if (shot === 5) return poseAt([[0, 'sit', { Rs: 55, Re: 20 }], [0.4, 'sit', { Rs: 70, Re: 8 }], [0.7, 'sit', { Rs: 55, Re: 20 }]], f * 3 % 1);
    return poseAt([[0, 'sit', {}]], 0);
  }
  if (sec === 3) { if (shot === 3) return poseAt([[0, 'lever', {}], [0.4, 'lever', {}], [0.8, 'sit', { Rs: 55, Re: 20 }]], f * 3 % 1); return poseAt([[0, 'sit', {}]], 0); }
  if (sec === 5) { if (shot === 7) return poseAt([[0, 'sit', {}], [0.5, 'sit', { Rs: 50, Re: 24 }], [1, 'sit', {}]], f * 2 % 1); return poseAt([[0, 'sit', {}]], 0); }
  if (sec === 9) { if (shot === 0) return poseAt([[0, 'sit', { Rs: 60, Re: 16 }], [0.5, 'sit', { Rs: 45, Re: 26 }], [1, 'sit', { Rs: 60, Re: 16 }]], f * 2 % 1); return poseAt([[0, 'sit', {}]], 0); }
  return poseAt([[0, 'sit', {}]], 0);
}
function keeperFace(t) {
  const { sec, shot } = shotAt(t);
  const F = { psi: 0, pitch: 0, gx: 0.8, gy: 0, blink: blinkAmt(t), fear: 0, smile: 0 };
  if (sec === 0) { F.psi = 1; F.gx = 0.6 + 0.25 * Math.sin(t * 0.7); F.gy = 0.15 * Math.sin(t * 0.41); }
  if (sec === 2 && shot === 5) { F.psi = 0; F.pitch = 0.14; F.gx = 0.6; }
  if (sec === 3 && shot === 3) { F.psi = 0; F.gx = 0.9; }
  if (sec === 5 && shot === 5) { F.psi = 0; F.gx = 0.5; }
  if (sec === 9 && shot === 2) { F.psi = 0; F.gx = 0.7; }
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
const CLOCK_LBL = ['', 'THREE QUESTIONS', 'THE WATCH', 'THE MACHINE', 'THE PAPER', 'THE PROBLEM', 'THE STORY', 'THE NUMBERS', 'THE DIARIES', ''];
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
const CARDS = [
  { sec: 0, cue: 2, span: 2, kind: 'small', txt: 'WHO HEARD IT? ADMIRAL ASHORE / ENEMY LISTENER' },
  { sec: 0, cue: 4, span: 1, kind: 'num', main: () => '20 SECONDS', sub: 'TO SEND A SHORT SIGNAL', col: ORG },
  { sec: 0, cue: 5, span: 1, kind: 'num', main: () => 'ABOUT A MINUTE', sub: 'TO TAKE A BEARING', col: '#ffffff' },
  { sec: 0, cue: 8, span: 1, kind: 'small', txt: '24% OF U-BOATS SUNK, ONE ESTIMATE' },
  { sec: 1, cue: 6, span: 1, kind: 'small', txt: 'THREE QUESTIONS' },
  { sec: 1, cue: 7, kind: 'q', txt: 'WHAT WAS HE LISTENING FOR?' },
  { sec: 1, cue: 8, kind: 'q', txt: 'WHY WAS SENDING SO DANGEROUS?' },
  { sec: 1, cue: 9, kind: 'q', txt: 'WHAT HAPPENED WHEN THE ENEMY GOT THE MACHINE?' },
  { sec: 2, cue: 1, span: 2, kind: 'small', txt: 'HQ ASHORE DID THE TALKING' },
  { sec: 2, cue: 3, span: 1, kind: 'small', txt: 'BROADCAST TIMES \u00b7 HIGH FREQUENCY' },
  { sec: 2, cue: 5, span: 2, kind: 'small', txt: 'EVERY MESSAGE NUMBERED' },
  { sec: 2, cue: 8, kind: 'num', main: () => 'ON THE SURFACE', sub: 'TO RECEIVE ON HIGH FREQUENCY', col: ORG },
  { sec: 2, cue: 9, span: 2, kind: 'small', txt: 'SUBMERGED \u00b7 THE LOW-FREQUENCY LOOP' },
  { sec: 2, cue: 14, kind: 'small', txt: 'A DIARY FOUND ON U-505' },
  { sec: 2, cue: 15, kind: 'quote', txt: '"In the radio room it never gets below 38\u00b0 C [100\u00b0 F]."', src: 'U-505 DIARY, 1944 (TRANSLATION)' },
  { sec: 3, cue: 1, span: 2, kind: 'num', main: () => 'THE SHORT SIGNAL BOOK', sub: 'COMMON PHRASES \u2192 SHORT CODE', col: ORG },
  { sec: 3, cue: 3, kind: 'num', main: () => 'ABOUT 25 CHARACTERS', sub: 'A TYPICAL REPORT', col: '#ffffff' },
  { sec: 3, cue: 5, span: 1, kind: 'num', main: () => 'ENIGMA', sub: 'SCRAMBLED THE RESULT', col: ORG },
  { sec: 3, cue: 8, span: 2, kind: 'small', txt: 'OFF THE AIR BEFORE A BEARING' },
  { sec: 3, cue: 10, span: 2, kind: 'num', main: () => 'ABOUT 20 SECONDS', sub: 'A ROUTINE MESSAGE', col: '#ffffff' },
  { sec: 4, cue: 1, span: 1, kind: 'num', main: () => 'U-505 \u00b7 1944', sub: 'A FOLDER OF RADIO PAPERS', col: ORG },
  { sec: 4, cue: 2, span: 1, kind: 'small', txt: 'U-505 RADIO PAPERS, CAPTURED 1944' },
  { sec: 4, cue: 3, kind: 'small', txt: '8 JANUARY \u2013 18 FEBRUARY' },
  { sec: 4, cue: 4, kind: 'small', txt: 'SMALL STRIPS AND PIECES OF PAPER' },
  { sec: 4, cue: 5, kind: 'small', txt: 'EVERY MESSAGE: DATE + TIME' },
  { sec: 4, cue: 7, kind: 'small', txt: 'ATLANTIC \u00b7 AFRICA \u00b7 DIANA \u00b7 IRELAND' },
  { sec: 4, cue: 8, kind: 'small', txt: 'INSTRUCTIONS \u00b7 25 JANUARY' },
  { sec: 5, cue: 1, span: 2, kind: 'num', main: () => 'ABOUT A MINUTE', sub: 'OLD LOOP-ANTENNA BEARING', col: '#ffffff' },
  { sec: 5, cue: 3, span: 2, kind: 'num', main: () => 'HUFF-DUFF', sub: 'A BEARING ALMOST AT ONCE', col: ORG },
  { sec: 5, cue: 5, span: 1, kind: 'small', txt: 'CARRIED BY CONVOY ESCORTS' },
  { sec: 5, cue: 7, span: 2, kind: 'small', txt: 'RADAR ON THE SURFACE \u00b7 SONAR UNDER' },
  { sec: 5, cue: 9, span: 2, kind: 'small', txt: '20 SECONDS IS STILL TOO LONG' },
  { sec: 5, cue: 10, span: 1, kind: 'num', main: () => 'UNDER HALF A SECOND', sub: 'A WHOLE MESSAGE, BY MACHINE', col: '#ffffff' },
  { sec: 5, cue: 13, kind: 'small', txt: 'EVERY TRANSMISSION WAS A RISK' },
  { sec: 6, cue: 2, span: 1, kind: 'num', main: () => '9 MAY 1941', sub: 'U-110 \u00b7 CONVOY OB 318', col: ORG },
  { sec: 6, cue: 5, kind: 'num', main: () => 'ENIGMA + SHORT SIGNAL BOOK', sub: 'TAKEN FROM U-110', col: '#ffffff' },
  { sec: 6, cue: 12, span: 2, kind: 'num', main: () => 'SHARK', sub: 'FOUR-ROTOR KEY \u00b7 FEBRUARY 1942', col: ORG },
  { sec: 6, cue: 14, span: 2, kind: 'small', txt: 'BLACKED OUT UNTIL 30 OCTOBER' },
  { sec: 6, cue: 18, span: 2, kind: 'num', main: () => '4 JUNE 1944', sub: 'U-505 CAPTURED \u00b7 ROTORS, CODEBOOKS, RADIO GEAR', col: ORG },
  { sec: 7, cue: 2, span: 2, kind: 'num', main: () => '57 U-BOATS', sub: 'AT THE START \u00b7 AT LEAST 300 WANTED', col: '#ffffff' },
  { sec: 7, cue: 4, kind: 'num', main: () => 'ABOUT 700 LOST', sub: 'WITH ABOUT 30,000 CREWMEN \u00b7 ONE ESTIMATE', col: '#ffffff' },
  { sec: 8, cue: 1, span: 1, kind: 'num', main: () => 'HIRSCHFELD \u00b7 U-109', sub: 'SENIOR TELEGRAPHIST', col: ORG },
  { sec: 8, cue: 2, span: 2, kind: 'small', txt: 'A DIARY \u2014 A COURT-MARTIAL OFFENCE' },
  { sec: 8, cue: 4, span: 2, kind: 'small', txt: 'ANOTHER DIARY \u00b7 FOUND ON U-505' },
  { sec: 8, cue: 8, kind: 'quote', txt: '"We have already gone three evenings without sausage."', src: 'DIARY FOUND ON U-505' },
  { sec: 8, cue: 9, span: 2, kind: 'small', txt: 'A REPAIRED RECEIVER \u00b7 A CAKE IN TIN CANS' },
  { sec: 8, cue: 11, kind: 'quote', txt: '"I\u2019m not really in the mood to write anything."', src: 'DIARY FOUND ON U-505' },
  { sec: 8, cue: 12, kind: 'num', main: () => 'LAST ENTRY \u00b7 4 JUNE 1944', col: '#ffffff' },
  { sec: 8, cue: 13, kind: 'small', txt: 'THE DAY THE BOAT WAS CAPTURED' },
  { sec: 9, cue: 1, span: 3, kind: 'small', txt: 'LISTEN \u00b7 CHECK THE NUMBERS \u00b7 SEND \u00b7 WAIT' },
  { sec: 9, cue: 5, span: 1, kind: 'num', main: () => 'HIDDEN BY THE SEA', sub: 'GIVEN AWAY BY THE AIR', col: ORG },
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
  ctx.font = 'bold 50px CapFont'; const ls = wrap(ctx, c.txt, 1300);
  const bh = 66 + ls.length * 60 + 64, by = sceneAt(t) === 2 ? 265 : 380;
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
  claim('spanel' + c.sec + c.cue, 50, 110, w + 68, 100, t);
  outlined(ctx, c.txt, 84, 160, fs, PALE, 'left', a);
}
function drawLowerThird(ctx, a, t) {
  ctx.font = 'bold 30px CapFont';
  const ls = wrap(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS.', 1240);
  const bh = ls.length * 40 + 28, by = 110;                                             // top strip: clears the compartment labels and the caption zone
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(90, by, 1290, bh); ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(90, by, 1290, bh); ctx.restore();
  claim('lthird', 90, by - 6, 1290, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 110, by + 34 + k * 40, 34, '#f2ecdc', 'left', a));
}
function drawQTimer(ctx, f, t) { return; }
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 84px CapFont';
  const ls = wrap(ctx, 'WHAT DID A U-BOAT RADIO OPERATOR ACTUALLY DO ALL DAY?', 1180);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 96 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 96, 84, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'THE ATLANTIC \u00b7 1941\u20131944', W / 2, y0 + ls.length * 96 + 28, 40, ORG, a, t, 'center');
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
  if (ca < 0.02 || (sec === 9 && shotAt(t).ft > 0.76)) return;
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
  if (sec === 1) { const a = bump(t, cueT(1, 10, 0), cueEnd(1, 10), 0.2); if (a > 0.02) drawLowerThird(ctx, a, t); }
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
  outlined(ctx, 'HIDDEN BY THE SEA,', W / 2, y0, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'GIVEN AWAY BY THE AIR', W / 2, y0 + 78, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 + 186, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 262, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS', W / 2, y0 + 322, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: US NAVY HISTORY AND HERITAGE COMMAND \u00b7 U-BOAT ARCHIVE \u00b7 WIKIPEDIA', W / 2, y0 + 356, 30, PALE, 'center', a);
  outlined(ctx, 'NO FIGHTING OR CASUALTIES ARE SHOWN', W / 2, y0 + 402, 30, PALE, 'center', a);
}
// ── sky (kept for the shared engine; the U-boat episode is interiors and schematics) ──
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

// ── U-boat radio room: ONE world scale (figure 280 u = 1.7 m), desk, key, receivers, bunk, pipes ──
const DESK = { x0: -20, x1: 620, top: -150 };
const KEYB = { x0: 90, x1: 190, knob: [112, -212] };
const WALLI = { x: -1100, y: -1000, w: 2560, h: 1000 };
const BUNK = { x0: 760, x1: 1080, y0: -350, y1: -80 };
const MORSE_EV = [[0, 0, 0.4], [0, 1, 0.4], [3, 8, 0.3], [3, 9, 0.15], [3, 10, 0.25], [3, 11, 0.2], [9, 1, 0.4]];
function keyTap(t) { let m = 0; for (const [s, c, o] of MORSE_EV) m = Math.max(m, bump(t, cueT(s, c, o), cueT(s, c, o) + 1.4, 0.08)); return m; }
let SNAPC = null;
const TOUCH = [];                                                                        // hand-contact proofs (cleared each frame)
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
function rivets(ctx, x0, x1, y, n, z) { ctx.fillStyle = 'rgba(160,175,200,0.35)'; for (let i = 0; i < n; i++) { const rx = x0 + (i + 0.5) * (x1 - x0) / n; ctx.beginPath(); ctx.arc(rx, y, 3.5 * z, 0, 6.283); ctx.fill(); } }
function drawStool(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(x - 34), Y(-104), 68 * z, 12 * z);
  ctx.fillRect(S(x - 28), Y(-104), 9 * z, 104 * z);
  ctx.fillRect(S(x + 19), Y(-104), 9 * z, 104 * z);
  ctx.fillStyle = '#4a5162'; ctx.fillRect(S(x - 34), Y(-104), 68 * z, 5 * z);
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
  const S = L.sx, Y = L.sy, z = L.zl, [hx, hy] = d.head, r = 44;
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 9 * z;
  ctx.beginPath(); ctx.arc(S(hx), Y(hy) + 6 * z, r * z, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#2a2e38';
  ctx.beginPath(); ctx.arc(S(hx - r * 0.92), Y(hy) + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(S(hx + r * 0.92), Y(hy) + 10 * z, 15 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(S(hx - r * 0.92), Y(hy) + 24 * z); ctx.quadraticCurveTo(S(hx - r - 30), Y(hy) + 130 * z, S(hx - r * 0.3), Y(hy) + 190 * z); ctx.stroke();
}
function drawRadioInt(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  let g = vgrad(ctx, Y(-1000), Y(0), ['#39404f', '#2b3140', '#1e2330'], '#2b3140');
  ctx.fillStyle = g; ctx.fillRect(0, Math.max(-2, Y(-1000)), W, Math.max(0, Math.min(H, Y(0)) - Math.max(-2, Y(-1000))));
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#3c3a36', '#282623', '#14120f'], '#2e2c29');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(12,10,8,0.5)'; ctx.lineWidth = 2;
  for (let x = -2400; x < 4400; x += 150) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x + 40), Y(0) + 300 * z); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(140,155,180,0.16)'; ctx.lineWidth = 2 * z;
  for (let y = -940; y < -100; y += 120) { ctx.beginPath(); ctx.moveTo(S(WALLI.x), Y(y)); ctx.lineTo(S(WALLI.x + WALLI.w), Y(y)); ctx.stroke(); }
  ctx.fillStyle = 'rgba(160,175,200,0.35)';
  for (let y = -880; y < -100; y += 120) rivets(ctx, WALLI.x + 20, WALLI.x + WALLI.w - 20, y, 26, z);
  ctx.strokeStyle = '#4a5162'; ctx.lineWidth = 14 * z;
  ctx.beginPath(); ctx.moveTo(S(-700), Y(-905)); ctx.lineTo(S(1300), Y(-905)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(-700), Y(-858)); ctx.lineTo(S(1300), Y(-858)); ctx.stroke();
  ctx.fillStyle = '#5a6272';
  ctx.fillRect(S(180), Y(-935), 26 * z, 60 * z); ctx.fillRect(S(940), Y(-888), 26 * z, 60 * z);
  ctx.fillStyle = '#20242e'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), (BUNK.x1 - BUNK.x0) * z, 10 * z);
  ctx.fillStyle = '#4a4238'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 56 * z);
  ctx.fillStyle = '#5c5346'; ctx.fillRect(S(BUNK.x0), Y(BUNK.y0), (BUNK.x1 - BUNK.x0) * z, 8 * z);
  ctx.fillStyle = '#3a4050';
  ctx.fillRect(S(BUNK.x0), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z); ctx.fillRect(S(BUNK.x1 - 10), Y(BUNK.y1), 10 * z, (BUNK.y1 - 0) * z);
  ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(S(700), Y(-620), 62 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3.5 * z; ctx.beginPath(); ctx.arc(S(700), Y(-620), 62 * z, 0, 6.283); ctx.stroke();
  const na = -2.6 + 0.5 * Math.sin(t * 0.35);
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 4 * z;
  ctx.beginPath(); ctx.moveTo(S(700), Y(-620)); ctx.lineTo(S(700 + Math.cos(na) * 46), Y(-620 + Math.sin(na) * 46)); ctx.stroke();
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(S(240), Y(-150)); ctx.quadraticCurveTo(S(180), Y(-40), S(60), Y(-60)); ctx.stroke();
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(DESK.x0), Y(DESK.top), (DESK.x1 - DESK.x0) * z, 20 * z);
  ctx.fillStyle = '#33261a';
  ctx.fillRect(S(DESK.x0 + 12), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z); ctx.fillRect(S(DESK.x1 - 42), Y(DESK.top + 20), 30 * z, (-DESK.top - 20) * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(DESK.x0 + 46), Y(DESK.top - 4), 110 * z, 12 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.55)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(S(DESK.x0 + 52), Y(DESK.top - 4 + i * 3.4)); ctx.lineTo(S(DESK.x0 + 150), Y(DESK.top - 4 + i * 3.4)); ctx.stroke(); }
  drawReceiver(ctx, L, 240, 190, 200, t, keyTap(t));
  drawTransmitter(ctx, L, 470, 140, 180, t);
  drawKey(ctx, L, t);
  glow(ctx, S(300), Y(-360), 260 * z, '255,190,110', 0.1);
}
function drawInsignia(ctx, L, d, t) {                                                     // cap + badge, collar tabs, shoulder boards, chest device
  const S = L.sx, Y = L.sy, z = L.zl, [hx, hy] = d.head, [nx, ny] = d.neck, [px, py] = d.hip;
  const tx = px - nx, ty = py - ny, len = Math.hypot(tx, ty) || 1, ux = tx / len, uy = ty / len;
  const halfW = 21;
  ctx.save();
  ctx.fillStyle = '#2d3a5c';                                                              // cap crown
  ctx.beginPath(); ctx.ellipse(S(hx), Y(hy) - 24 * z, 48 * z, 30 * z, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#14192b';                                                              // cap band
  ctx.fillRect(S(hx) - 48 * z, Y(hy) - 30 * z, 96 * z, 11 * z);
  ctx.fillStyle = '#c8a84c';                                                              // round cap badge
  ctx.beginPath(); ctx.arc(S(hx), Y(hy) - 34 * z, 7 * z, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#8a6a1c'; ctx.beginPath(); ctx.arc(S(hx), Y(hy) - 34 * z, 3 * z, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#10141f'; ctx.lineWidth = 3 * z;                                     // chin strap
  ctx.beginPath(); ctx.moveTo(S(hx) - 46 * z, Y(hy) - 22 * z); ctx.quadraticCurveTo(S(hx), Y(hy) + 8 * z, S(hx) + 46 * z, Y(hy) - 22 * z); ctx.stroke();
  for (const sgn of [-1, 1]) {                                                            // shoulder boards: leading-telegraphist stripes
    const sx2 = nx + sgn * halfW * -uy, sy2 = ny + sgn * halfW * ux;
    ctx.strokeStyle = '#c8a84c'; ctx.lineWidth = 6 * z;
    ctx.beginPath(); ctx.moveTo(S(sx2 - ux * 6), Y(sy2 - uy * 6)); ctx.lineTo(S(sx2 + ux * 26), Y(sy2 + uy * 26)); ctx.stroke();
    ctx.strokeStyle = '#8a6a1c'; ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(S(sx2 - ux * 4), Y(sy2 - uy * 4)); ctx.lineTo(S(sx2 + ux * 24), Y(sy2 + uy * 24)); ctx.stroke();
  }
  ctx.fillStyle = '#2d3a5c';                                                              // collar tabs
  ctx.beginPath(); ctx.ellipse(S(nx - 16 * -uy - ux * 2), Y(ny - 16 * ux - uy * 2), 9 * z, 13 * z, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(S(nx + 16 * -uy - ux * 2), Y(ny + 16 * ux - uy * 2), 9 * z, 13 * z, 0, 0, 6.283); ctx.fill();
  const bxx = nx + ux * len * 0.34 + uy * 14, byy = ny + uy * len * 0.34 - ux * 14;       // chest device (laurel oval + anchor)
  ctx.fillStyle = 'rgba(16,21,36,0.9)';
  ctx.beginPath(); ctx.ellipse(S(bxx), Y(byy), 15 * z, 20 * z, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#d8b45a'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.ellipse(S(bxx), Y(byy), 14 * z, 19 * z, 0, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(bxx), Y(byy - 11 * z)); ctx.lineTo(S(bxx), Y(byy + 11 * z)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(bxx) - 6 * z, Y(byy + 7 * z)); ctx.quadraticCurveTo(S(bxx), Y(byy + 15 * z), S(bxx) + 6 * z, Y(byy + 7 * z)); ctx.stroke();
  ctx.restore();
}
function drawOperator(ctx, L, t) {
  const pal = keeperPal(t), pose = keeperPose(t), F = keeperFace(t);
  const tapping = pose.name === 'lever';
  let d;
  if (tapping) d = figAt(ctx, L, KEYB.knob[0], KEYB.knob[1], pal, pose, F, t);
  else d = fig(ctx, L, OPEX, 0, pal, pose, F, t);
  drawInsignia(ctx, L, d, t);
  drawHeadphones(ctx, L, d, t);
}
// ── schematic helpers (screen-space) ──
function drawSchedBg(ctx) {
  ctx.fillStyle = DEEP ? '#0c1322' : '#152036'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,140,180,0.05)';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 96, W, 2);
}
function schBox(ctx, x, y, w, h, txt, t, a, fs) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); ctx.restore();
}
function arrow(ctx, x0, y0, x1, y1, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const an = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an - 0.4) * 22, y1 - Math.sin(an - 0.4) * 22);
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an + 0.4) * 22, y1 - Math.sin(an + 0.4) * 22); ctx.stroke(); ctx.restore();
}
// —— one master boat (Type IXC proportions: L 76.76 m, beam 6.76 m -> ~11:1; draught 4.7 m, tower top ~4.9 m above WL).
// hull drawn 1000*s px long: freeboard 27*s, keel 61*s below the waterline, tower top 65*s above it. Deck gun forward of the tower.
function drawMasterBoat(ctx, wx, wy, s, o) {
  const o2 = o || {}, col = o2.col || '#0a0d18';
  const L = 1000 * s, free = 27 * s, keel = 61 * s, twL = 175 * s, twH = 38 * s;
  const y = wy + (o2.heave || 0), x = wx;
  ctx.fillStyle = col;
  ctx.beginPath();                                                                       // hull: flat deck, raked stem, rounded stern (bow right)
  ctx.moveTo(x - L * 0.48, y - free);
  ctx.lineTo(x + L * 0.44, y - free);
  ctx.quadraticCurveTo(x + L * 0.5, y - free * 0.55, x + L * 0.5, y);
  ctx.quadraticCurveTo(x + L * 0.47, y + keel * 0.6, x + L * 0.30, y + keel);
  ctx.lineTo(x - L * 0.33, y + keel);
  ctx.quadraticCurveTo(x - L * 0.46, y + keel * 0.75, x - L * 0.48, y - free);
  ctx.closePath(); ctx.fill();
  const tx = x - L * 0.05;                                                               // short rounded tower, no windows, no spire
  ctx.beginPath(); ctx.roundRect(tx - twL / 2, y - free - twH, twL, twH + free * 0.45, 12 * s); ctx.fill();
  const gx = tx + twL * 0.75 + 70 * s;                                                   // 10.5 cm deck gun, forward of the tower
  ctx.fillRect(gx - 24 * s, y - free - 9 * s, 48 * s, 9 * s);
  ctx.strokeStyle = col; ctx.lineWidth = 4.5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx + 6 * s, y - free - 11 * s); ctx.lineTo(gx + 74 * s, y - free - 27 * s); ctx.stroke();
  if (o2.lookouts) {                                                                     // tiny bridge figures (~1.7 m men)
    for (const dx of [-twL * 0.3, 0, twL * 0.3]) {
      const lx = tx + dx;
      ctx.fillRect(lx - 3.2 * s, y - free - twH - 19 * s, 6.4 * s, 19 * s);
      ctx.beginPath(); ctx.arc(lx, y - free - twH - 22 * s, 4.2 * s, 0, 6.283); ctx.fill();
    }
  }
  if (o2.wires) {                                                                        // antenna wires bow->tower->stern
    ctx.strokeStyle = col; ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.moveTo(x + L * 0.42, y - free); ctx.quadraticCurveTo(tx, y - free - twH - 16 * s, tx, y - free - twH);
    ctx.quadraticCurveTo(tx, y - free - twH, x - L * 0.46, y - free); ctx.stroke();
  }
}
function schBoat(ctx, x, y, s, t, a, opts) {                                             // long, low map icon — same master proportions
  const o = opts || {};
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  drawMasterBoat(ctx, x, y, 0.30 * s, { col: '#3f4a63' });
  if (o.loop) { ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.ellipse(x - 44 * s, y - 20 * s, 13 * s, 22 * s, 0.5, 0, 6.283); ctx.stroke(); }
  ctx.restore();
}
function drawEnigma(ctx, cx, cy, s, t, nrot, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = '#4a3826'; ctx.beginPath(); ctx.roundRect(-260, -170, 520, 340, 14); ctx.fill();
  ctx.fillStyle = '#3a2c1e'; ctx.beginPath(); ctx.roundRect(-260, -170, 520, 26, 14); ctx.fill();
  ctx.fillStyle = '#10141f'; ctx.fillRect(-220, -140, 440, 96);
  ctx.strokeStyle = '#2c313e'; ctx.lineWidth = 4; ctx.strokeRect(-220, -140, 440, 96);
  for (let i = 0; i < nrot; i++) {
    const rx = -160 + i * (320 / Math.max(1, nrot - 1)) - (nrot === 3 ? 0 : 160 / Math.max(1, nrot - 1)) * 0;
    ctx.fillStyle = '#2c313e'; ctx.beginPath(); ctx.arc(rx, -92, 34, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, -92, 34, 0, 6.283); ctx.stroke();
    const L = String.fromCharCode(65 + Math.floor(hash(i * 7 + Math.floor(t * 2)) * 26));
    ctx.fillStyle = '#ffd9a8'; ctx.font = 'bold 34px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(L, rx, -90);
  }
  ctx.fillStyle = '#1a1d26'; ctx.fillRect(-230, -28, 460, 62);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) {
    const kx = -207 + k * 46, ky = -8 + r * 26;
    ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(kx, ky, 9, 0, 6.283); ctx.fill();
    if (r === 1 && keyTap(t) > 0.02 && (k + Math.floor(t * 8)) % 7 === 0) { ctx.fillStyle = 'rgba(255,176,102,0.9)'; ctx.beginPath(); ctx.arc(kx, ky, 5, 0, 6.283); ctx.fill(); }
  }
  ctx.fillStyle = '#1a1d26'; ctx.fillRect(-230, 44, 460, 96);
  for (let k = 0; k < 10; k++) { ctx.fillStyle = '#0e1119'; ctx.beginPath(); ctx.arc(-207 + k * 46, 72, 10, 0, 6.283); ctx.fill(); }
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-207, 72); ctx.quadraticCurveTo(-120, 130, -69, 92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-161, 72); ctx.quadraticCurveTo(-40, 140, 70, 92); ctx.stroke();
  ctx.restore();
}
// ── schematics per section ──
function drawGapSchematic(ctx, t, f) {                                                   // two timer bars: 20 s signal inside the 60 s bearing
  drawSchedBg(ctx);
  const p20 = ramp(t, cueT(0, 4, 0), cueT(0, 5, 0)), p60 = ramp(t, cueT(0, 5, 0), cueEnd(0, 5));
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(360, 340, 1200, 130); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(360, 340, 1200, 130);
  ctx.fillStyle = 'rgba(28,36,54,0.9)'; ctx.fillRect(360, 520, 1200, 130); ctx.strokeStyle = '#8a94a6'; ctx.strokeRect(360, 520, 1200, 130);
  ctx.fillStyle = ORG; ctx.fillRect(396, 372, 1128 * p20, 66);
  ctx.fillStyle = '#5a6880'; ctx.fillRect(396, 552, 1128 * p60, 66);
  ctx.strokeStyle = 'rgba(201,212,232,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(396 + 1128 * (20 / 60), 340); ctx.lineTo(396 + 1128 * (20 / 60), 650); ctx.stroke();
  label(ctx, 'bar20', 'ABOUT 20 SECONDS', 1500, 405, 30, '#ffd9a8', 0.9, t, 'right');
  label(ctx, 'bar60', 'ABOUT 1 MINUTE', 1500, 585, 30, PALE, 0.9, t, 'right');
  label(ctx, 'ill-hook', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawBearingSnap(ctx, t, f) {                                                    // the bearing line snaps onto the boat at once
  drawSchedBg(ctx);
  ctx.strokeStyle = 'rgba(150,170,205,0.22)'; ctx.lineWidth = 2;
  for (let x = 120; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, H - 120); ctx.stroke(); }
  for (let y = 140; y < H - 120; y += 150) { ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(W - 80, y); ctx.stroke(); }
  schBox(ctx, 200, 260, 260, 96, null, t, 1);
  const hit = bump(t, cueT(0, 6, 0), cueEnd(0, 6), 0.2);
  ctx.strokeStyle = 'rgba(255,138,76,' + (0.5 + 0.5 * hit).toFixed(3) + ')'; ctx.lineWidth = 6; ctx.setLineDash([20, 14]);
  ctx.beginPath(); ctx.moveTo(420, 300); ctx.lineTo(1330, 700); ctx.stroke(); ctx.setLineDash([]);
  schBoat(ctx, 1380, 740, 1.1, t, 1, {});
  if (hit > 0.02) { ctx.strokeStyle = 'rgba(255,138,76,' + (0.8 * hit).toFixed(3) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(1380, 730, 60 + 40 * (1 - hit), 0, 6.283); ctx.stroke(); }
  label(ctx, 'ill-hook2', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawGrid24(ctx, t, f) {                                                         // 100 boat icons, 24 lit - one estimate
  drawSchedBg(ctx);
  for (let i = 0; i < 100; i++) {
    const col = i % 10, row = Math.floor(i / 10);
    const gx = 490 + col * 100, gy = 300 + row * 62;
    ctx.fillStyle = i < 24 ? 'rgba(255,138,76,0.9)' : 'rgba(90,104,128,0.4)';
    ctx.beginPath(); ctx.ellipse(gx, gy, 30, 5.5, 0, 0, 6.283); ctx.fill();
    ctx.fillRect(gx - 8, gy - 10, 16, 9);
  }
  label(ctx, 'ill-hook3', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawCutawayWalk(ctx, t, f) {                                                    // Type IXC bow-to-stern walk (US Navy S33 order); stops on the radio room
  drawSchedBg(ctx);
  const off = lerp(0, 2140, ramp(f, 0.02, 0.92));                                        // bow -> radio room centred, then hold
  const X = wx => wx - off, deck = 560, keel = 850;
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(40), deck); ctx.lineTo(X(4560), deck); ctx.stroke();
  ctx.fillStyle = 'rgba(12,19,34,0.6)';
  ctx.beginPath(); ctx.moveTo(X(40), deck); ctx.quadraticCurveTo(X(20), deck + 120, X(120), keel); ctx.lineTo(X(4460), keel); ctx.quadraticCurveTo(X(4600), deck + 120, X(4560), deck); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9d4e8';
  ctx.beginPath(); ctx.moveTo(X(40), deck); ctx.quadraticCurveTo(X(20), deck + 120, X(120), keel); ctx.lineTo(X(4460), keel); ctx.quadraticCurveTo(X(4600), deck + 120, X(4560), deck); ctx.stroke();
  const cx0 = 100, CW = 400;
  ctx.strokeStyle = 'rgba(138,148,166,0.8)'; ctx.lineWidth = 4;
  for (let k = 1; k < 11; k++) { const bx = cx0 + k * CW; if (bx > off - 60 && bx < off + W + 60) { ctx.beginPath(); ctx.moveTo(X(bx), deck); ctx.lineTo(X(bx), keel); ctx.stroke(); } }
  ctx.fillStyle = '#0a0d18';                                                             // tower over the control room + two periscopes
  const twx = X(2540);
  ctx.beginPath(); ctx.roundRect(twx, deck - 96, 380, 96, 14); ctx.fill();
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(X(2640), deck - 96); ctx.lineTo(X(2640), deck - 175); ctx.moveTo(X(2800), deck - 96); ctx.lineTo(X(2800), deck - 160); ctx.stroke();
  ctx.fillStyle = '#0a0d18'; ctx.fillRect(X(2240), deck - 9, 52, 9);                     // deck gun forward of the tower
  ctx.strokeStyle = '#0a0d18'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(X(2266), deck - 11); ctx.lineTo(X(2336), deck - 30); ctx.stroke();
  const vis = a2 => !(a2 + 420 < off || a2 - 20 > off + W);
  if (vis(cx0)) { for (const [ty, tx2] of [[620, 180], [700, 180], [620, 300], [700, 300]]) { ctx.fillStyle = '#26314a'; ctx.beginPath(); ctx.ellipse(X(tx2), ty, 46, 46, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.stroke(); } }
  if (vis(cx0 + CW)) { for (let r = 0; r < 2; r++) for (let b = 0; b < 3; b++) { ctx.fillStyle = '#26314a'; ctx.fillRect(X(560 + b * 100), 620 + r * 90, 84, 58); } }       // petty officers' bunks
  if (vis(cx0 + 2 * CW)) { for (let r = 0; r < 2; r++) for (let b = 0; b < 2; b++) { ctx.fillStyle = '#26314a'; ctx.fillRect(X(1000 + b * 130), 620 + r * 90, 100, 58); } }  // chiefs' bunks
  if (vis(cx0 + 3 * CW)) {                                                                 // galley: stove + pots
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(1420), 660, 180, 110); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(X(1420), 660, 180, 110);
    ctx.fillStyle = '#1c2438'; for (const px of [1450, 1510]) { ctx.beginPath(); ctx.arc(X(px + 20), 640, 22, Math.PI, 0); ctx.fill(); ctx.stroke(); }
  }
  if (vis(cx0 + 4 * CW)) {                                                                 // wardroom: table + benches
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(1830), 690, 240, 26); ctx.fillRect(X(1850), 716, 20, 60); ctx.fillRect(X(2030), 716, 20, 60);
    ctx.fillRect(X(1790), 640, 26, 50); ctx.fillRect(X(2084), 640, 26, 50);
  }
  if (vis(cx0 + 5 * CW)) { ctx.fillStyle = '#26314a'; ctx.fillRect(X(2260), 700, 200, 56); ctx.fillRect(X(2280), 620, 90, 46); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(X(2280), 620, 90, 46); }   // captain's stateroom: bunk + desk
  if (vis(cx0 + 6 * CW)) {                                                               // control room: helm + map table
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(X(2700), 680, 56, 0, 6.283); ctx.stroke();
    for (let a3 = 0; a3 < 6; a3++) { ctx.beginPath(); ctx.moveTo(X(2700), 680); ctx.lineTo(X(2700 + Math.cos(a3 * 1.047) * 56), 680 + Math.sin(a3 * 1.047) * 56); ctx.stroke(); }
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(2780), 740, 170, 52);
  }
  if (vis(cx0 + 7 * CW)) {                                                               // radio room: desk, receiver, key, headphones
    ctx.fillStyle = '#26314a'; ctx.fillRect(X(2960), 690, 280, 62);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(X(2960), 690, 280, 62);
    ctx.fillStyle = '#1c2438'; ctx.fillRect(X(2990), 610, 110, 76); ctx.strokeRect(X(2990), 610, 110, 76);
    ctx.beginPath(); ctx.arc(X(3045), 648, 22, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#1c2438'; ctx.fillRect(X(3130), 668, 44, 20); ctx.strokeRect(X(3130), 668, 44, 20);
    ctx.beginPath(); ctx.arc(X(3200), 620, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }
  if (vis(cx0 + 8 * CW)) { ctx.fillStyle = '#26314a'; for (const mx of [3420, 3540]) { ctx.beginPath(); ctx.ellipse(X(mx), 700, 52, 62, 0, 0, 6.283); ctx.fill(); } ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X(3590), 730); ctx.lineTo(X(4020), 730); ctx.stroke(); }
  if (vis(cx0 + 9 * CW)) { ctx.fillStyle = '#26314a'; for (const mx of [3830, 3950]) { ctx.beginPath(); ctx.ellipse(X(mx), 710, 40, 48, 0, 0, 6.283); ctx.fill(); } ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X(3990), 740); ctx.lineTo(X(4180), 740); ctx.stroke(); }
  if (vis(cx0 + 10 * CW)) { for (const [ty, tx2] of [[660, 4260], [660, 4380]]) { ctx.fillStyle = '#26314a'; ctx.beginPath(); ctx.ellipse(X(tx2), ty, 46, 46, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.stroke(); } }
  const NAMES = [['FORWARD', 'TORPEDO ROOM'], ['PETTY OFFICERS\u2019', 'QUARTERS'], ['CHIEFS\u2019', 'QUARTERS'], ['GALLEY'], ['WARDROOM'], ['CAPTAIN\u2019S', 'STATEROOM'], ['CONTROL ROOM'], ['RADIO ROOM'], ['DIESEL', 'ENGINE ROOM'], ['ELECTRIC', 'MOTOR ROOM'], ['AFT TORPEDO', 'ROOM']];
  const hotA = 0.5 + 0.5 * Math.sin(t * 3.4);                                            // radio-room highlight pulse
  if (f > 0.82 && vis(cx0 + 7 * CW)) {
    ctx.strokeStyle = 'rgba(255,217,168,' + (0.55 + 0.35 * hotA).toFixed(3) + ')'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(X(2900) + 6, deck + 6, CW - 12, keel - deck - 12, 16); ctx.stroke();
  }
  if (vis(cx0 + 6 * CW) || vis(cx0 + 7 * CW)) {                                          // voice tube: control room <-> radio room (Navy: only a voice-tube link)
    ctx.fillStyle = '#8a94a6';
    ctx.fillRect(X(2884), 630, 32, 24);
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(X(2884), 630, 32, 24);
    const vtx = X(2900);
    if (vtx > 150 && vtx < W - 150) label(ctx, 'vtube', 'VOICE TUBE', vtx, 600, 30, PALE, 0.85, t, 'center');
  }
  const qa = Math.max(bump(t, cueT(1, 7, 0), cueEnd(1, 7), 0.2), bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), bump(t, cueT(1, 9, 0), cueEnd(1, 9), 0.2));
  for (let k = 0; qa <= 0.02 && k < 11; k++) {
    const rawx = X(cx0 + k * CW + CW / 2);
    if (rawx < 110 || rawx > W - 110) continue;                                          // skip labels that would clip at the frame edge
    const nx = rawx;
    const hot2 = k === 7 ? 1 : 0;
    const nm = NAMES[k];
    if (nm.length === 1) label(ctx, 'cut' + k, nm[0], nx, 793, 30, hot2 ? '#ffd9a8' : PALE, hot2 ? 1 : 0.85, t, 'center');
    else { label(ctx, 'cut' + k + 'a', nm[0], nx, 775, 30, hot2 ? '#ffd9a8' : PALE, hot2 ? 1 : 0.85, t, 'center'); label(ctx, 'cut' + k + 'b', nm[1], nx, 811, 30, hot2 ? '#ffd9a8' : PALE, hot2 ? 1 : 0.85, t, 'center'); }
  }
  const veil = 0.72 * ramp(t, cueT(1, 6, 0) - 0.2, cueT(1, 6, 0) + 0.4) * (1 - ramp(t, cueT(1, 10, 0) - 0.3, cueT(1, 10, 0) + 0.3));
  if (veil > 0.02) { ctx.fillStyle = 'rgba(4,6,14,' + veil.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); drawQuestions(ctx, t, f, true); }
  label(ctx, 'cut-ill', 'SIMPLIFIED ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawPeriscopeView(ctx, t, f) {                                                  // round view, crosshairs, escort on the horizon, sinks away
  drawSchedBg(ctx);
  const cx = 960, cy = 520, R = 430, sink = ramp(f, 0.5, 1) * 150;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.clip();
  const hy = cy - 40 + sink;
  let g = ctx.createLinearGradient(0, cy - R, 0, cy + R);
  g.addColorStop(0, '#233150'); g.addColorStop(0.55, '#3c465e'); g.addColorStop(1, '#141c30');
  ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.fillStyle = '#141c30'; ctx.fillRect(cx - R, hy, 2 * R, cy + R - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 16 + i * 28, wo = 18 * Math.sin(t * 1.1 + i); ctx.beginPath(); ctx.moveTo(cx - R + wo, wy); ctx.quadraticCurveTo(cx + wo, wy - 6, cx + R + wo, wy); ctx.stroke(); }
  drawMasterBoat(ctx, cx + 230, hy + 3, 0.11, { col: '#0e1322' });                       // escort, far horizon
  ctx.restore();
  ctx.strokeStyle = 'rgba(201,212,232,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
  ctx.lineWidth = 2;
  for (const a4 of [-0.5, -0.25, 0.25, 0.5]) { ctx.beginPath(); ctx.moveTo(cx + Math.sin(a4) * R, cy - Math.cos(a4) * R); ctx.lineTo(cx + Math.sin(a4) * (R - 26), cy - Math.cos(a4) * (R - 26)); ctx.stroke(); }
  label(ctx, 'peri-ill', 'WHAT THE CAPTAIN WOULD SEE · ILLUSTRATION', 1830, 300, 30, PALE, 0.85, t, 'right');
}
function drawQuestions(ctx, t, f, noBg) {                                                // three boxes, question text inside, lit as each is read
  if (!noBg) drawSchedBg(ctx);
  const B = [[160, 240], [750, 240], [1340, 240]];
  const QT = ['WHAT WAS HE LISTENING FOR?', 'WHY WAS SENDING SO DANGEROUS?', 'WHAT HAPPENED WHEN THE ENEMY GOT THE MACHINE?'];
  const hot = [bump(t, cueT(1, 7, 0), cueEnd(1, 7), 0.2), bump(t, cueT(1, 8, 0), cueEnd(1, 8), 0.2), bump(t, cueT(1, 9, 0), cueEnd(1, 9), 0.2)];
  for (let k = 0; k < 3; k++) {
    const [bx, by] = B[k];
    ctx.fillStyle = hot[k] > 0.02 ? 'rgba(46,40,26,' + (0.75 + 0.25 * hot[k]).toFixed(3) + ')' : 'rgba(28,36,54,0.9)';
    ctx.fillRect(bx, by, 420, 340);
    ctx.strokeStyle = hot[k] > 0.02 ? '#ffd9a8' : '#8a94a6'; ctx.lineWidth = 3 + 2 * hot[k];
    ctx.strokeRect(bx, by, 420, 340);
    ctx.font = 'bold 30px CapFont';
    const ls = wrap(ctx, QT[k], 372);
    claim('qbox' + k, bx + 8, by + 8, 404, 56 + ls.length * 38, t);
    ls.forEach((ln, i) => outlined(ctx, ln, bx + 210, by + 46 + i * 38, 30, '#ffd9a8', 'center', Math.max(0.85, hot[k])));
  }
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 12;                                       // loop antenna
  ctx.beginPath(); ctx.ellipse(B[0][0] + 210, B[0][1] + 228, 56, 86, 0.35, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,212,232,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(B[0][0] + 210, B[0][1] + 228, 34, 64, 0.35, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(B[0][0] + 210, B[0][1] + 148); ctx.lineTo(B[0][0] + 210, B[0][1] + 176); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(B[0][0] + 160, B[0][1] + 310); ctx.lineTo(B[0][0] + 260, B[0][1] + 310); ctx.stroke();
  ctx.fillStyle = '#c9d4e8';                                                             // Morse key
  const kx = B[1][0] + 210, ky = B[1][1] + 264;
  ctx.fillRect(kx - 70, ky, 140, 22);
  ctx.fillRect(kx - 12, ky - 66, 24, 66);
  ctx.save(); ctx.translate(kx + 12, ky - 66); ctx.rotate(-0.35); ctx.fillRect(0, -14, 110, 16); ctx.restore();
  ctx.beginPath(); ctx.arc(kx - 46, ky + 26, 12, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 3;
  drawEnigma(ctx, B[2][0] + 210, B[2][1] + 218, 0.22, t, 3, 1);                          // cipher machine
}
function drawScheduleS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 520); ctx.rotate(-0.02); ctx.fillRect(-430, -260, 860, 520); ctx.restore();
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const yy = 330 + i * 52; ctx.beginPath(); ctx.moveTo(580, yy); ctx.lineTo(1340, yy); ctx.stroke(); }
  const hi = clamp(Math.floor(f * 8), 0, 7);
  ctx.fillStyle = 'rgba(255,138,76,0.35)'; ctx.fillRect(580, 330 + hi * 52 - 12, 760, 46);
}
function drawDepthCross(ctx, t, f, mode) {
  drawSchedBg(ctx);
  const seaY = 520;
  ctx.fillStyle = 'rgba(38,58,96,0.55)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 40, seaY - 10, x + 80, seaY); ctx.stroke(); }
  schBox(ctx, 160, 320, 260, 100, 'HQ ASHORE', t, 1, 32);
  if (mode === 'surface') {
    schBoat(ctx, 1150, seaY, 1.4, t, 1);
    for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.55 - k * 0.15})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(290, 370, 240 + k * 90 + 14 * Math.sin(t * 5 + k), -0.7, 0.7); ctx.stroke(); }
  } else {
    schBoat(ctx, 1150, 760, 1.4, t, 1, { mast: false, loop: true });
    for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(201,212,232,${0.5 - k * 0.13})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(290, 370, 300 + k * 130 + 16 * Math.sin(t * 3 + k), 0.75, 1.35); ctx.stroke(); }
  }
}
function drawU110Map(ctx, t, lblId) {                                                    // plain dark chart, one marker
  ctx.fillStyle = '#1a2440'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(150,170,205,0.16)'; ctx.lineWidth = 2;
  for (let x = 120; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, H - 60); ctx.stroke(); }
  for (let y = 90; y < H - 40; y += 150) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 60, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(201,212,232,0.4)'; ctx.lineWidth = 4; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.moveTo(240, 760); ctx.quadraticCurveTo(700, 620, 1080, 700); ctx.quadraticCurveTo(1380, 760, 1620, 640); ctx.stroke(); ctx.setLineDash([]);
  const u = (t * 0.02) % 1, seg = u < 0.5 ? 0 : 1, s2 = seg ? (u - 0.5) * 2 : u * 2;     // slow drift along the marked lane
  const P0 = seg ? [1080, 700] : [240, 760], P1 = seg ? [1380, 760] : [700, 620], P2 = seg ? [1620, 640] : [1080, 700];
  const mxy = [(1 - s2) * (1 - s2) * P0[0] + 2 * (1 - s2) * s2 * P1[0] + s2 * s2 * P2[0], (1 - s2) * (1 - s2) * P0[1] + 2 * (1 - s2) * s2 * P1[1] + s2 * s2 * P2[1]];
  ctx.fillStyle = 'rgba(255,138,76,0.75)'; ctx.beginPath(); ctx.arc(mxy[0], mxy[1], 10, 0, 6.283); ctx.fill();
  for (let k = 0; k < 3; k++) { const rp = ((t * 0.35 + k / 3) % 1); ctx.strokeStyle = 'rgba(255,138,76,' + (0.5 * (1 - rp)).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mxy[0], mxy[1], 20 + rp * 90, 0, 6.283); ctx.stroke(); }
  if (lblId) label(ctx, lblId, 'ILLUSTRATION', 1830, 300, 30, PALE, 0.85, t, 'right');
}
function drawStillLifeBox(ctx, t, stage) {                                               // cipher box + book on a table (+ pencil and worksheet)
  drawSchedBg(ctx);
  ctx.fillStyle = '#4a3826'; ctx.fillRect(360, 560, 1200, 40);
  ctx.fillStyle = '#33261a'; ctx.fillRect(380, 600, 30, 300); ctx.fillRect(1510, 600, 30, 300);
  drawEnigma(ctx, 760, 430, 0.62, t, 3, 1);                                              // the cipher box
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(1260, 540); ctx.rotate(-0.05); ctx.fillRect(-140, -90, 280, 180); ctx.restore();
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(1112, 450, 52, 180);                           // book spine/cover edge
  if (stage >= 1) {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(500, 640); ctx.lineTo(640, 600); ctx.stroke();           // pencil
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(560, 480); ctx.rotate(0.04); ctx.fillRect(-130, -170, 260, 340); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.5)'; ctx.lineWidth = 2;
    for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(450, 330 + i * 40); ctx.lineTo(670, 330 + i * 40); ctx.stroke(); }
  }
  label(ctx, 'still-ill' + stage, 'ILLUSTRATION', 1830, 300, 30, PALE, 0.85, t, 'right');
}
function drawU110Remembrance(ctx, t) {
  drawU110Map(ctx, t, 'rem-ill');
}
function drawRoom38(ctx, t) {
  ctx.fillStyle = '#0c1322'; ctx.fillRect(0, 0, W, H);
  const L = layer(camAt(t), 1);
  ctx.save(); ctx.translate(0, 0);
  drawRadioInt(ctx, L, t);
  drawStool(ctx, L, OPEX);
  drawOperator(ctx, L, t);
  ctx.restore();
  ctx.fillStyle = 'rgba(6,9,18,0.35)'; ctx.fillRect(0, 0, W, H);
  const gx = 350, gy = 180;
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(gx - 34, gy - 170, 68, 340);
  ctx.fillStyle = '#c8482c'; ctx.fillRect(gx - 8, gy + 130, 16, -250 * 0.92);
  ctx.beginPath(); ctx.arc(gx, gy + 140, 22, 0, 6.283); ctx.fill();
}
function drawShortBookS(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(760, 520); ctx.rotate(-0.03); ctx.fillRect(-260, -320, 520, 640); ctx.restore();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(800, 220, 780, 600);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(850, 280 + i * 60); ctx.lineTo(1240, 280 + i * 60); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(1300, 268 + i * 60, 150, 20); }
  arrow(ctx, 1250, 400, 1295, 400, 1);
}
function drawSaidFrom(ctx, t, f) {
  drawSchedBg(ctx);
  schBox(ctx, 200, 300, 640, 360, null, t, 1);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(250, 360, 380, 200);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(280, 400 + i * 34); ctx.lineTo(600, 400 + i * 34); ctx.stroke(); }
  drawEnigma(ctx, 720, 480, 0.42, t, 3, 1);
  schBox(ctx, 1080, 300, 640, 360, null, t, 1);
  schBoat(ctx, 1400, 600, 1.2, t, 1);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1380, 470); ctx.lineTo(1620, 360); ctx.stroke(); ctx.setLineDash([]);
}
function drawFolderS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    ctx.fillStyle = '#6a4a34'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-420, -300, 840, 600); ctx.restore();
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(600, 300, 720, 480);
    ctx.fillStyle = 'rgba(60,60,80,0.35)'; for (let i = 0; i < 8; i++) ctx.fillRect(640, 340 + i * 52, 640, 8);
  } else if (shot === 1) {
    ctx.save(); ctx.translate(960 + 6 * Math.sin(t * 0.35), 520 + 5 * Math.sin(t * 0.5 + 1)); ctx.rotate(-0.015);   // typed page close-up
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-430, -290, 860, 580);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-380, -230 + i * 58); ctx.lineTo(380, -230 + i * 58); ctx.stroke(); }
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(-380, -252 + i * 116, 130, 16); }
    ctx.restore();
  } else if (shot === 2) {
    for (let i = 0; i < 14; i++) { const px = 500 + hash(i) * 900, py = 260 + hash(i + 30) * 480, rot = (hash(i + 9) - 0.5) * 0.7; ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.fillStyle = i % 3 ? '#e8e2d2' : '#f4efe2'; ctx.fillRect(-110, -34, 220, 68); ctx.fillStyle = 'rgba(60,60,80,0.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(-90, -18 + k * 18, 180, 5); ctx.restore(); }
  } else if (shot === 3) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(560, 260, 800, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(600, 330 + i * 64); ctx.lineTo(1320, 330 + i * 64); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(1180, 306 + i * 64, 110, 18); ctx.fillStyle = '#5a6880'; ctx.fillRect(640, 306 + i * 64, 200, 18); }
  } else if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(560, 260, 800, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(600, 340 + i * 70); ctx.lineTo(1320, 340 + i * 70); ctx.stroke(); }
    const names = ['ATLANTIC', 'AFRICA', 'DIANA', 'IRELAND'];
  } else {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960 + 7 * Math.sin(t * 0.3), 520 + 6 * Math.sin(t * 0.42 + 1)); ctx.rotate(0.015); ctx.fillRect(-420, -280, 840, 560); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(620, 340 + i * 58); ctx.lineTo(1300, 340 + i * 58); ctx.stroke(); }
  }
}
function drawLoopDF(ctx, t, f) {
  drawSchedBg(ctx);
  schBoat(ctx, 1350, 850, 1.3, t, 1);
  const ang = -0.9 + 0.55 * Math.sin(t * 0.5);
  ctx.save(); ctx.translate(760, 520); ctx.rotate(ang);
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, 0, 60, 190, 0, 0, 6.283); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,138,76,0.8)'; ctx.lineWidth = 6; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(760, 520); ctx.lineTo(760 + Math.cos(ang - 1.5708) * 640, 520 + Math.sin(ang - 1.5708) * 640); ctx.stroke(); ctx.setLineDash([]);
}
function drawHuffDuffS(ctx, t, f) {
  drawSchedBg(ctx);
  const cx = 960, cy = 500, r = 300;
  ctx.fillStyle = '#0a0e18'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,148,166,0.5)'; ctx.lineWidth = 2;
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, r * k / 4, 0, 6.283); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  const ba = -2.1;
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  const bl = r * ramp(f, 0.05, 0.25);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ba) * bl, cy + Math.sin(ba) * bl); ctx.stroke();
  ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.arc(cx + Math.cos(ba) * r * 0.9, cy + Math.sin(ba) * r * 0.9, 12, 0, 6.283); ctx.fill();
}
function drawConvoyHunt(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 6; i++) { const px = 380 + (i % 3) * 210, py = 380 + Math.floor(i / 3) * 190; schBoat(ctx, px, py, 0.85, t, 1, {}); }
  schBoat(ctx, 1200, 430, 1.2, t, 1, {});
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(1200, 420); ctx.lineTo(1640, 730); ctx.stroke(); ctx.setLineDash([]);
  schBoat(ctx, 1660, 790, 1.05, t, 1, {});
  const aa = bump(t, cueT(5, 6, 0), cueEnd(5, 6), 0.2);                                  // aircraft only on the hunter-ships-and-aircraft sentence
  if (aa > 0.02) {
    const ax = 1280 + 260 * (f % 1), ay = 560 + 200 * (f % 1);
    ctx.save(); ctx.globalAlpha = aa; ctx.translate(ax, ay); ctx.rotate(0.72);
    ctx.fillStyle = '#c9d4e8'; ctx.beginPath(); ctx.ellipse(0, 0, 46, 10, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6, 0, 14, 52, 0, 0, 6.283); ctx.fill();
    ctx.fillRect(-6, -6, 44, 12); ctx.restore();
  }
  label(ctx, 'hunt-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawRadarSonar(ctx, t, f) {
  drawSchedBg(ctx);
  const seaY = 540;
  ctx.fillStyle = 'rgba(38,58,96,0.45)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  schBoat(ctx, 560, seaY, 1.2, t, 1);
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.5 - k * 0.14})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(560, seaY - 100, 180 + k * 90 + 12 * Math.sin(t * 6 + k), -2.6, -0.5); ctx.stroke(); }
  schBoat(ctx, 1380, 840, 1.2, t, 1, { mast: false });
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(201,212,232,${0.5 - k * 0.14})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1380, 700, 160 + k * 90 + 12 * Math.sin(t * 4 + k), 0.5, 2.6); ctx.stroke(); }
}
function drawTooLong(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = ORG; ctx.fillRect(360, 380, 340, 46);
  ctx.fillStyle = '#5a6880'; ctx.fillRect(360, 560, 1180, 46);
}
function drawKurtS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  const fl = (t * 2.1) % 1 < 0.12 ? 1 : 0;                                                 // burst lamp flicker
  ctx.fillStyle = '#3a4152'; ctx.fillRect(700, 330, 520, 330);                              // burst-transmitter box
  ctx.fillStyle = '#2c3242'; ctx.fillRect(700, 330, 520, 46);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(700, 330, 520, 330);
  ctx.fillStyle = '#8c96a8'; ctx.beginPath(); ctx.ellipse(830, 480, 46, 110, 0, 0, 6.283); ctx.fill();   // capacitor cylinder
  ctx.strokeStyle = '#5a6272'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(830, 480, 46, 110, 0, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.arc(1120, 440, 86, 0, 6.283); ctx.fill();               // dial
  ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(1120, 440, 86, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(1120, 440); ctx.lineTo(1120 + Math.cos(-2.2 + fl * 3.4) * 66, 440 + Math.sin(-2.2 + fl * 3.4) * 66); ctx.stroke();
  ctx.fillStyle = fl ? '#ff8a4c' : '#3a2c22'; ctx.beginPath(); ctx.arc(1010, 610, 20, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1010, 610, 20, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#141821'; ctx.fillRect(880, 390, 110, 18);                               // paper-tape slot
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1220, 400); ctx.quadraticCurveTo(1440, 340, 1560, 420); ctx.stroke();       // antenna lead
  ctx.fillStyle = '#20242e'; ctx.fillRect(620, 700, 680, 60);
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.strokeRect(620, 700, 680, 60);
}
function drawConvoyS(ctx, t, f) {                                                        // U-110: plain dark map, one marker
  drawU110Map(ctx, t, 'u110map-ill');
}
function drawBoardingS(ctx, t, f) {                                                      // the taken material: cipher box and book
  drawStillLifeBox(ctx, t, 0);
}
function drawObjectsS(ctx, t, f) {                                                       // the same box and book, pencil and blank worksheet
  drawStillLifeBox(ctx, t, 1);
}
function drawSharkS(ctx, t, f) {
  drawSchedBg(ctx);
  drawEnigma(ctx, 700, 480, 0.95, t, 4, 1);
  ctx.strokeStyle = '#5a6880'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1080, 480); ctx.lineTo(1760, 480); ctx.stroke();
  ctx.strokeStyle = '#2a3140'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1080, 480); ctx.lineTo(1560, 480); ctx.stroke();
}
function drawU505S(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.strokeStyle = '#5a6880'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1250, 200); ctx.quadraticCurveTo(1400, 420, 1300, 700); ctx.quadraticCurveTo(1240, 880, 1320, 1000); ctx.stroke();
  const px = 700, py = 560;
  schBoat(ctx, px, py, 1.5, t, 1);
  ctx.strokeStyle = 'rgba(255,138,76,0.85)'; ctx.lineWidth = 5; ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.ellipse(px, py - 10, 300, 90, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  drawEnigma(ctx, 1150, 850, 0.4, t, 3, bump(t, cueT(6, 19, 0), cueEnd(6, 19), 0.2));
}
function drawNumbersS(ctx, t, shot) {
  drawSchedBg(ctx);
  if (shot === 0) {
    const a = ramp(t, cueT(7, 3, 0), cueT(7, 3, 0) + 0.3);                               // the 57 starts on its own sentence
    ctx.save(); ctx.translate(960 + 6 * Math.sin(t * 0.3), 520 + 5 * Math.sin(t * 0.38)); ctx.rotate(-0.015);   // fleet list page holds before the numeral
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-430, -280, 860, 560);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-370, -210 + i * 60); ctx.lineTo(370, -210 + i * 60); ctx.stroke(); }
    for (let i = 0; i < 8; i++) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(210, -228 + i * 60, 120, 16); }
    ctx.restore();
    if (a < 0.02) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(960, 420 + 10 * Math.sin(t * 0.45));
    ctx.font = 'bold 220px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('57', 0, 0);
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(0, 12 * Math.sin(t * 0.4));
    ctx.font = 'bold 200px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8'; ctx.fillText('ABOUT 700', 960, 380);
    ctx.font = 'bold 130px CapFont';
    ctx.fillStyle = '#c9d4e8'; ctx.fillText('ABOUT 30,000', 960, 740);
    ctx.restore();
  }
}
function drawDiaryS(ctx, t, f, shot) {
  drawSchedBg(ctx);
  if (shot === 4) {
    ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.02); ctx.fillRect(-380, -260, 760, 520); ctx.restore();
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(680, 400 + i * 60); ctx.lineTo(1240, 400 + i * 60); ctx.stroke(); }
    return;
  }
  ctx.fillStyle = '#5c4632'; ctx.save(); ctx.translate(960 + 6 * Math.sin(t * 0.32), 560 + 5 * Math.sin(t * 0.41 + 1)); ctx.rotate(-0.02); ctx.fillRect(-420, -300, 840, 600); ctx.restore();
  ctx.save(); ctx.translate(6 * Math.sin(t * 0.32), 5 * Math.sin(t * 0.41 + 1));
  ctx.fillStyle = '#f0ead8'; ctx.fillRect(580, 300, 380, 500); ctx.fillRect(960, 300, 380, 500);
  ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(960, 300); ctx.lineTo(960, 800); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const wob = Math.sin(t * 1.3 + i) * 4;
    ctx.beginPath(); ctx.moveTo(610, 350 + i * 56); ctx.quadraticCurveTo(770, 344 + i * 56 + wob, 930, 350 + i * 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(990, 350 + i * 56); ctx.quadraticCurveTo(1150, 344 + i * 56 - wob, 1310, 350 + i * 56); ctx.stroke();
  }
  ctx.restore();
  if (shot === 0) {
  } else if (shot === 1) {
  } else if (shot === 2) {
  } else {
  }
}
function drawSeaAir(ctx, t, f) {
  drawSchedBg(ctx);
  const seaY = 560;
  ctx.fillStyle = 'rgba(38,58,96,0.5)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 60; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 45, seaY - 12, x + 90, seaY); ctx.stroke(); }
  schBoat(ctx, 620, 620, 1.5, t, 1, {});
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,214,150,${0.5 - k * 0.13})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1420, 260, 150 + k * 90 + 12 * Math.sin(t * 5 + k), 0.6, 2.5); ctx.stroke(); }
}
// ── scene dispatch ──
function drawUboatExt(ctx, t) {                                                          // opening: grey Atlantic dawn, master boat, lookouts
  const hy = 620;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#2a3348'); g.addColorStop(0.72, '#59554e'); g.addColorStop(1, '#6b5f4c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(120,124,134,0.5)';
  for (let i = 0; i < 4; i++) { const cx = (i * 620 + 140 + t * 7) % (W + 500) - 250, cy = 120 + i * 46; ctx.beginPath(); ctx.ellipse(cx, cy, 190 - i * 18, 26 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#242e44'); sg.addColorStop(1, '#10141f');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const wy = hy + 26 + i * 42, wo = 34 * Math.sin(t * 0.9 + i * 1.7); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 8, W + 40 + wo, wy); ctx.stroke(); }
  const heave = 8 * Math.sin(t * 0.6);
  drawMasterBoat(ctx, 960, hy + 14 + heave, 1.06, { col: '#0a0d18', lookouts: true, wires: true, heave: 0 });
  glow(ctx, 960 - 50, hy - 60 + heave, 150, '255,190,110', 0.10 + 0.04 * Math.sin(t * 1.3));
}
function drawTorpedoRoom(ctx, t) {                                                       // forward compartment: bow tubes + racks
  ctx.fillStyle = '#151b2c'; ctx.fillRect(0, 0, W, H);
  const fl = 560;
  ctx.fillStyle = '#242a3a'; ctx.fillRect(0, fl, W, H - fl);
  ctx.fillStyle = '#1a2032'; ctx.fillRect(0, fl, W, 14);
  ctx.strokeStyle = 'rgba(140,155,180,0.2)'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) { const x = 60 + i * 300; ctx.beginPath(); ctx.moveTo(x, 60); ctx.quadraticCurveTo(x + 60 * (i < 3 ? -1 : 1), H * 0.5, x + 40, H); ctx.stroke(); }
  for (let k = 0; k < 4; k++) {                                                          // four bow tubes
    const ty = 250 + k * 96, sw = Math.sin(t * 0.7 + k) * 3;
    ctx.fillStyle = '#3c4356'; ctx.fillRect(150, ty, 260, 64);
    ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.ellipse(420 + sw, ty + 32, 34, 30, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(420 + sw, ty + 32, 34, 30, 0, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#c8482c'; ctx.beginPath(); ctx.arc(420 + sw, ty + 32, 9, 0, 6.283); ctx.fill();
  }
  ctx.strokeStyle = '#4a5162'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(680, 150); ctx.lineTo(1560, 210); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(680, 470); ctx.lineTo(1560, 430); ctx.stroke();
  ctx.fillStyle = '#5c4632'; ctx.fillRect(700, 214, 820, 24); ctx.fillRect(700, 404, 820, 24);   // racks
  for (let k = 0; k < 4; k++) { ctx.fillStyle = '#7a7466'; ctx.beginPath(); ctx.ellipse(860 + k * 180, 226, 60, 16, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(860 + k * 180, 416, 60, 16, 0, 0, 6.283); ctx.fill(); }
  glow(ctx, 480, 130, 320, '255,200,130', 0.09 + 0.03 * Math.sin(t * 1.7));
  glow(ctx, 1400, 220, 260, '255,200,130', 0.07);
  ctx.fillStyle = 'rgba(10,13,24,0.25)'; ctx.fillRect(0, 0, W, H);
}
function drawControlRoom(ctx, t) {                                                       // pass-through: helm, periscope well, gauges
  ctx.fillStyle = '#151b2c'; ctx.fillRect(0, 0, W, H);
  const fl = 640;
  ctx.fillStyle = '#242a3a'; ctx.fillRect(0, fl, W, H - fl);
  ctx.fillStyle = '#1a2032'; ctx.fillRect(0, fl, W, 14);
  ctx.strokeStyle = 'rgba(140,155,180,0.2)'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const x = 140 + i * 340; ctx.beginPath(); ctx.moveTo(x, 40); ctx.quadraticCurveTo(x + 50, H * 0.45, x + 30, H); ctx.stroke(); }
  const hw = -0.6 + Math.sin(t * 0.55) * 0.5;                                             // helm wheel
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(400, 430, 150, 0, 6.283); ctx.stroke();
  ctx.lineWidth = 7;
  for (let k = 0; k < 6; k++) { const a = hw + k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(400, 430); ctx.lineTo(400 + Math.cos(a) * 150, 430 + Math.sin(a) * 150); ctx.stroke(); }
  ctx.fillStyle = '#3c4356'; ctx.fillRect(360, 560, 80, 90);
  ctx.fillStyle = '#2c3242'; ctx.fillRect(820, 140, 190, 480);                            // periscope well
  ctx.fillStyle = '#1e2330'; ctx.fillRect(860, 60, 110, 90);
  ctx.fillStyle = 'rgba(160,200,240,0.14)'; ctx.fillRect(872, 74, 86, 56);
  ctx.fillStyle = '#3c4356'; ctx.fillRect(790, 240, 40, 26); ctx.fillRect(1010, 240, 40, 26);
  const dials = [1320, 1480, 1640];
  for (let k = 0; k < 3; k++) {                                                           // depth / gyro dials
    const dx = dials[k], dy = 300 + (k === 1 ? -60 : 0);
    ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.arc(dx, dy, 92, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(dx, dy, 92, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5;
    const na = -2.4 + k * 1.1 + 0.25 * Math.sin(t * 0.8 + k * 2);
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + Math.cos(na) * 66, dy + Math.sin(na) * 66); ctx.stroke();
    ctx.fillStyle = '#8a94a6'; for (let m = 0; m < 9; m++) { const ma = -2.6 + m * 0.42; ctx.fillRect(dx + Math.cos(ma) * 80 - 2, dy + Math.sin(ma) * 80 - 2, 5, 5); }
  }
  ctx.strokeStyle = '#454b58'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(240, 600); ctx.quadraticCurveTo(560, 660, 900, 630); ctx.stroke();
  glow(ctx, 400, 200, 300, '255,200,130', 0.08);
  ctx.fillStyle = 'rgba(10,13,24,0.22)'; ctx.fillRect(0, 0, W, H);
}
function drawKeyClose(ctx, t) {                                                          // cold open: the Morse key, a hand at rest on the knob
  drawSchedBg(ctx);
  ctx.fillStyle = '#241c12'; ctx.fillRect(0, 720, W, H - 720);
  ctx.fillStyle = '#2e2418'; ctx.fillRect(0, 720, W, 14);
  ctx.strokeStyle = 'rgba(140,155,180,0.15)'; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) { const x = 120 + i * 420; ctx.beginPath(); ctx.moveTo(x, 80); ctx.quadraticCurveTo(x + 40, 400, x + 20, 720); ctx.stroke(); }
  glow(ctx, 960, 260, 340, '255,200,130', 0.07 + 0.02 * Math.sin(t * 1.3));
  const kx = 800, ky = 700, tap = keyTap(t);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(kx - 210, ky, 420, 56);
  ctx.fillStyle = '#6b543c'; ctx.fillRect(kx - 210, ky, 420, 12);
  ctx.fillStyle = '#b08d3e'; ctx.fillRect(kx - 90, ky - 34, 44, 34);
  ctx.save(); ctx.translate(kx + 10, ky - 44); ctx.rotate(-0.1 + 0.1 * tap);
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(-10, -10, 230, 18);
  ctx.fillStyle = '#1a140c'; ctx.beginPath(); ctx.arc(230, 4, 30, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#2c2318'; ctx.beginPath(); ctx.arc(230, 4, 30, -0.5, 1.2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(kx - 34, ky - 40); ctx.lineTo(kx - 20, ky - 30); ctx.stroke();
  if (tap > 0.02) { ctx.strokeStyle = 'rgba(255,214,150,' + (0.7 * tap).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx - 40, ky - 52); ctx.lineTo(kx - 60, ky - 90); ctx.lineTo(kx - 44, ky - 128); ctx.stroke(); }
  ctx.fillStyle = '#3a2c22';
  ctx.save(); ctx.translate(kx + 236, ky - 6);
  ctx.beginPath(); ctx.roundRect(-40, -46, 150, 96, 34); ctx.fill();
  ctx.beginPath(); ctx.roundRect(90, -30, 60, 70, 22); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 12; ctx.strokeStyle = '#3a2c22';                                       // headphones on the desk
  ctx.save(); ctx.translate(1180, 668);
  ctx.beginPath(); ctx.arc(0, 0, 58, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#1c1710'; ctx.beginPath(); ctx.ellipse(-58, 16, 20, 30, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(58, 16, 20, 30, 0, 0, 6.283); ctx.fill();
  ctx.restore();
  label(ctx, 'key-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawHeardIt(ctx, t) {                                                           // the signal goes out: the admiral ashore and the enemy listener
  drawSchedBg(ctx);
  const seaY = 640;
  ctx.fillStyle = 'rgba(38,58,96,0.5)'; ctx.fillRect(0, seaY, W, H - seaY);
  ctx.strokeStyle = '#7c94c4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, seaY); ctx.lineTo(W, seaY); ctx.stroke();
  for (let x = 60; x < W; x += 180) { ctx.beginPath(); ctx.moveTo(x, seaY); ctx.quadraticCurveTo(x + 45, seaY - 12, x + 90, seaY); ctx.stroke(); }
  const heave = 6 * Math.sin(t * 0.8);
  drawMasterBoat(ctx, 960, seaY + 8 + heave, 0.9, { col: '#0a0d18', wires: true, heave });
  ctx.strokeStyle = 'rgba(255,138,76,0.7)'; ctx.lineWidth = 4; ctx.setLineDash([10, 12]);
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(960, seaY - 120 + heave, 40 + ((t * 80 + k * 100) % 300), 0, 6.283); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.fillStyle = '#20242e'; ctx.fillRect(120, 480, 260, 260); ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.strokeRect(120, 480, 260, 260);
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(250, 480); ctx.lineTo(250, 380); ctx.moveTo(170, 380); ctx.lineTo(330, 380); ctx.stroke();
  schBoat(ctx, 1680, 560, 1.0, t, 1, {});
  ctx.strokeStyle = 'rgba(255,214,150,0.65)'; ctx.lineWidth = 4; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(960, seaY - 160 + heave); ctx.quadraticCurveTo(600, 300, 250, 400); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(960, seaY - 160 + heave); ctx.quadraticCurveTo(1320, 320, 1680, 500); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'heard-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSc0(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawKeyClose(ctx, t); return; }
  if (shot === 1) { drawUboatExt(ctx, t); return; }
  if (shot === 2) { drawHeardIt(ctx, t); return; }
  if (shot === 3) { drawGapSchematic(ctx, t, f); return; }
  if (shot === 4) { drawBearingSnap(ctx, t, f); return; }
  if (shot === 5) { drawGrid24(ctx, t, f); return; }
  const L = layer(cam, 1);
  drawRadioInt(ctx, L, t);
  drawStool(ctx, L, OPEX);
  drawOperator(ctx, L, t);
}
function drawSc1(ctx, cam, t) { drawCutawayWalk(ctx, t, shotAt(t).f); }
function drawSurfacedAerials(ctx, t) {                                                   // surfaced on a swell, mast antenna + loop
  const hy = 560;
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#1d2536'); g.addColorStop(0.7, '#3a4458'); g.addColorStop(1, '#4a4a4c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = 'rgba(110,116,128,0.5)';
  for (let i = 0; i < 3; i++) { const cx = (i * 700 + 300 + t * 9) % (W + 600) - 300, cy = 110 + i * 52; ctx.beginPath(); ctx.ellipse(cx, cy, 210 - i * 20, 28 - i * 3, 0, 0, 6.283); ctx.fill(); }
  let sg = ctx.createLinearGradient(0, hy, 0, H); sg.addColorStop(0, '#1e2840'); sg.addColorStop(1, '#0d1120');
  ctx.fillStyle = sg; ctx.fillRect(0, hy, W, H - hy);
  ctx.strokeStyle = 'rgba(200,214,236,0.18)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const wy = hy + 30 + i * 52, wo = 40 * Math.sin(t * 1.0 + i * 1.6); ctx.beginPath(); ctx.moveTo(-40 + wo, wy); ctx.quadraticCurveTo(W / 2 + wo, wy - 9, W + 40 + wo, wy); ctx.stroke(); }
  const heave = 14 * Math.sin(t * 0.7);
  drawMasterBoat(ctx, 960, hy + 12, 0.98, { col: '#0d1120', wires: true, heave });
  ctx.strokeStyle = '#0d1120'; ctx.lineWidth = 9;                                        // low-frequency loop on the deck, aft of the tower
  ctx.beginPath(); ctx.ellipse(1330, hy - 26 + heave, 40, 62, 0.12, 0, 6.283); ctx.stroke();
  glow(ctx, 960, hy - 52 + heave, 220, '255,190,110', 0.08 + 0.03 * Math.sin(t * 1.1));
  label(ctx, 'surf-ill', 'ILLUSTRATION', 1830, 300, 30, PALE, 0.8, t, 'right');
}
function drawSc2(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawSurfacedAerials(ctx, t); }
  else if (shot === 1) drawScheduleS(ctx, t, f);
  else if (shot === 2) drawDepthCross(ctx, t, f, 'surface');
  else if (shot === 3) drawDepthCross(ctx, t, f, 'submerged');
  else if (shot === 4) drawPeriscopeView(ctx, t, f);
  else drawRoom38(ctx, t);
}
function drawSc3(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0 || shot === 1) drawShortBookS(ctx, t, f);
  else if (shot === 2) drawSaidFrom(ctx, t, f);
  else { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
}
function drawSc4(ctx, cam, t) { drawFolderS(ctx, t, shotAt(t).f, shotAt(t).shot); }
function drawSc5(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawLoopDF(ctx, t, f);
  else if (shot === 1) drawHuffDuffS(ctx, t, f);
  else if (shot === 2) drawConvoyHunt(ctx, t, f);
  else if (shot === 3) drawRadarSonar(ctx, t, f);
  else if (shot === 4) drawTooLong(ctx, t, f);
  else if (shot === 5 || shot === 6) drawKurtS(ctx, t, f, shot);
  else { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
}
function drawSc6(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawConvoyS(ctx, t, f);
  else if (shot === 1) drawBoardingS(ctx, t, f);
  else if (shot === 2) drawU110Map(ctx, t, 'u110map2-ill');
  else if (shot === 3) drawObjectsS(ctx, t, f);
  else if (shot === 4) drawSharkS(ctx, t, f);
  else if (shot === 5) drawStillLifeBox(ctx, t, 1);
  else drawU505S(ctx, t, f);
}
function drawSc7(ctx, cam, t) { drawNumbersS(ctx, t, shotAt(t).shot); }
function drawSc8(ctx, cam, t) { drawDiaryS(ctx, t, shotAt(t).f, shotAt(t).shot); }
function drawSc9(ctx, cam, t) {
  const { shot, f } = shotAt(t);
  if (shot === 1) drawSeaAir(ctx, t, f);
  else if (shot === 3) { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); ctx.fillStyle = 'rgba(6,9,18,0.55)'; ctx.fillRect(0, 0, W, H); }
  else { const L = layer(cam, 1); drawRadioInt(ctx, L, t); drawStool(ctx, L, OPEX); drawOperator(ctx, L, t); }
}
function renderFrame(ctx, t) {
  RECTS.length = 0;
  TOUCH.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (isBlack(t)) {
    drawU110Remembrance(ctx, t);
    overlays(ctx, t);
    captions(ctx, t);
    return;
  }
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
  else drawSc9(ctx, cam, t);
  for (const tc of TOUCH) { if (!isFinite(tc.x + tc.y)) throw new Error('hand contact NaN at t=' + t.toFixed(2)); const d = Math.hypot(tc.x - tc.tx, tc.y - tc.ty) * tc.z; if (d > 5) throw new Error(`hand off contact by ${d.toFixed(1)}px at t=${t.toFixed(2)}`); }
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const sx = (((hash(i) * 2300 + t * (22 + 160 * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.05 + 0.05 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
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
  const AMB = [0.5, 0.2, 0.45, 0.45, 0.3, 0.4, 0.45, 0.15, 0.35, 0.5];
  let l1 = 0, w1 = 0, w2 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = rnd() * 2 - 1, sec = sceneAt(t);
    const inside = 1 - (sec === 1 || sec === 4 || sec === 6 || sec === 7 || sec === 8 ? 0.7 : 0.15);
    if (isBlack(t)) {
      w1 += (n - w1) * 0.02; w2 += (w1 - w2) * 0.02; a[i] += (w1 - w2) * 0.006;
      a[i] += Math.sin(TAU * 44 * t) * 0.02;
      continue;
    }
    const eng = 0.9 + 0.1 * Math.sin(TAU * 0.31 * t);
    a[i] += Math.sin(TAU * 46 * t) * 0.016 * eng * AMB[sec] + Math.sin(TAU * 92 * t + 1) * 0.006 * eng * AMB[sec];
    l1 += (n - l1) * 0.012;
    a[i] += 0.6 * l1 * 2.4 * 0.05 * AMB[sec] * inside;
    w1 += (n - w1) * 0.03; w2 += (w1 - w2) * 0.03;
    a[i] += (w1 - w2) * 2.2 * 0.02 * AMB[sec] * inside;
    s1 += (n - s1) * (0.04 + 0.10 * wind(t)); s2 += (s1 - s2) * 0.5;
    const live = keyTap(t) > 0.02 ? 1.7 : 1;
    a[i] += (s1 - s2) * 0.020 * live * (sec === 0 || sec === 2 || sec === 3 || sec === 5 || sec === 9 ? 1 : 0.45);
  }
  const morse = (t0) => { const seq = [1, 1, 3, 1, 3]; let u0 = 0; for (const dn of seq) { const d = 0.09 * dn; burst(t0 + u0, d, (u) => 0.055 * Math.sin(TAU * 600 * u) * Math.sin(Math.PI * Math.min(1, u / 0.012)) * (1 - Math.exp(-u * 30)) * Math.exp(-u * 6)); u0 += d + 0.09; } };
  for (const [s, c, o] of MORSE_EV) morse(cueT(s, c, o));
  const clunk = (t0, amp, f) => { burst(t0, 0.4, (u) => amp * (Math.sin(TAU * f * u) * Math.exp(-u * 16) + 0.5 * Math.sin(TAU * f * 2.7 * u) * Math.exp(-u * 24) + 0.25 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 34))); burst(t0, 0.02, (u) => amp * 0.8 * (rnd() * 2 - 1) * Math.exp(-u * 150)); };
  clunk(cueT(0, 0, 0) + 0.5, 0.10, 120);
  clunk(cueT(3, 4, 0) + 0.3, 0.11, 150); clunk(cueT(3, 4, 0) + 0.9, 0.08, 110);
  clunk(cueT(6, 3, 0) + 0.6, 0.13, 95); clunk(cueT(6, 3, 0) + 1.4, 0.09, 140);
  clunk(cueT(9, 3, 0) + 0.4, 0.09, 110);
  const ping = (t0) => burst(t0, 1.4, (u) => 0.05 * Math.sin(TAU * 820 * u) * Math.exp(-u * 3.2) * Math.sin(Math.PI * Math.min(1, u / 0.02)));
  ping(cueT(5, 6, 0) + 0.5); ping(cueT(5, 6, 0) + 2.4); ping(cueT(5, 7, 0) + 0.6);
  const page = (t0, d) => { for (let u = 0; u < d; u += 0.11) { const tt = t0 + u; burst(tt, 0.06, (v) => { let lp = 0; const n2 = rnd() * 2 - 1; lp += (n2 - lp) * 0.5; return 0.045 * lp * Math.sin(Math.PI * Math.min(1, v / 0.06)); }); } };
  for (const [s, c] of [[2, 13], [4, 3], [4, 8], [8, 4], [8, 11]]) page(cueT(s, c, 0) + 0.2, Math.min(2.6, LINES[G(s, c)].max - 0.4));
  const whoosh = (t0, d, amp) => { let lp = 0; burst(t0, d, (u) => { const n2 = rnd() * 2 - 1; lp += (n2 - lp) * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, u / d))); return amp * lp * Math.sin(Math.PI * Math.min(1, u / d)) * 1.8; }); };
  whoosh(cueT(6, 4, 0), 2.6, 0.34);
  whoosh(cueT(5, 9, 0), 2.2, 0.3);
  whoosh(cueT(6, 14, 0), 2.6, 0.28);
  burst(0.15, 2.2, (u) => 0.045 * Math.sin(TAU * 52 * u) * Math.sin(Math.PI * Math.min(1, u / 2.2)));
  { const te = AS(9) + (AE(9) - AS(9)) * 0.86; burst(te, 8, (u) => { const env = Math.min(1, u / 3) * (1 - Math.max(0, u - 6.5) / 1.5); return env * (0.03 * Math.sin(TAU * 164.8 * u) + 0.024 * Math.sin(TAU * 220 * u + 1) + 0.02 * Math.sin(TAU * 329.6 * u + 2)); }); }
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
  fs.writeFileSync(path.join(OUT, 'uboat_captions.srt'), LINES.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(l.t + l.max)}\n${l.txt}\n`).join('\n'));
  let cue = 'EPISODE 3 \u2014 WHAT DID A U-BOAT RADIO OPERATOR ACTUALLY DO ALL DAY? (the Atlantic, 1941\u20131944) \u2014 voice-over cue sheet\nDelivery: warm documentary voice, measured; the U-110 lines ("Fifteen men were killed." / "Thirty-two were captured.") land after a deliberate silence, on black.\nEach line must START at the time shown and fit inside its window.\n\n';
  LINES.forEach((l, i) => { cue += `${String(i + 1).padStart(2)}  ${l.t.toFixed(1).padStart(4)}s \u2013 ${(l.t + l.max).toFixed(1).padStart(4)}s  (${l.max.toFixed(1)}s window)  ${l.txt}\n`; });
  cue += '\nFact status:\nCONFIRMED \u2014 about 20 s to send a short signal; older direction finders needed about a minute; huff-duff gave a bearing almost at once and was carried by convoy escorts; broadcasts at set times on high frequency, repeated on very low frequency; numbered messages; HF received on the surface, VLF via loop antenna submerged; the Short Signal Book and ~25-character reports; Enigma; the U-505 radio papers (8 Jan\u201318 Feb, small strips, date+time records, frequency schedules, circuits Atlantic/Africa/Diana/Ireland, instructions dated 25 Jan); the half-second machine tested from Aug 1944 and not in service at war\u2019s end; U-110 boarded 9 May 1941 with Enigma and the Short Signal Book taken; the four-rotor Shark key from February 1942; the British blackout until 30 October 1942 (U-559 key sheets); U-505 captured 4 June 1944 about 150 miles off Western Sahara with rotors, codebooks and radio gear; D\u00f6nitz began the war with 57 boats and wanted at least 300; the diaries of U-109 (Hirschfeld) and the unnamed U-505 diarist (16 Mar\u20134 Jun 1944, last entry the day of capture).\nHEDGED ON SCREEN \u2014 "one estimate" for about 1 in 4 U-boats sunk, about 700 boats and about 30,000 crewmen; the U-505 diary author "possibly/may have been" the leading radio man; Lemp\u2019s fate "according to one account".\nNOT SHOWN \u2014 no attacks, no sinking, no fire, no injuries; the U-110 dead are carried by a black window and captions only; no count-ups or stamps on any death toll.\n';
  fs.writeFileSync(path.join(OUT, 'uboat_voiceover_cues.txt'), cue);
  fs.writeFileSync(path.join(OUT, 'uboat_mix_voice.sh'), `#!/bin/sh
# usage: ./uboat_mix_voice.sh uboat_2_5d.mp4 uboat_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
  const vparts = []; const vdelays = []; let gi = 0;
  for (let i = 0; i < CDUR.length; i++) for (let k = 0; k < CDUR[i].length; k++) { vparts.push(`vcp/vc_${i + 1}_${k + 1}.mp3`); vdelays.push(LINES[gi++].t); }
  const vfc = vparts.map((_, j) => `[${j}:a]adelay=${Math.round(vdelays[j] * 1000)}[a${j}]`).join(';')
    + `;${vparts.map((_, j) => `[a${j}]`).join('')}amix=inputs=${vparts.length}:normalize=0,aresample=44100,pan=mono|c0=0.5*c0,apad=whole_dur=${DUR.toFixed(2)}[v]`;
  fs.writeFileSync(path.join(OUT, 'uboat_voice_build.sh'), `#!/bin/sh
# usage: ./uboat_voice_build.sh out/uboat_voiceover.wav   (assembles the narration wav from the per-cue clips in vcp/, each starting exactly at its caption time)
ffmpeg -y ${vparts.map(p => `-i ${p}`).join(' ')} -filter_complex "${vfc}" -map "[v]" -t ${DUR.toFixed(2)} -ac 1 -ar 44100 "$1"
`);
}
// ── CLI ──────────────────────────────────────────────────────────────────
const [cmd, , arg] = process.argv.slice(2);
(async () => {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  if (cmd === 'still') { for (const t of arg.split(',').map(Number)) { renderFrame(ctx, t); const f = path.join(OUT, `uboat_${MODE}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, canvas.toBuffer('image/png')); console.log(f); } return; }
  if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }
  if (cmd === 'audio') { writeWav(path.join(OUT, 'uboat_sfx.wav'), synth()); writeAssets(); console.log('audio + assets written'); return; }
  if (cmd === 'assets') { writeAssets(); return; }
  if (cmd === 'video') {
    const FFBIN = process.env.FFMPEG_BIN || 'ffmpeg';
    const wav = path.join(OUT, 'uboat_sfx.wav'); if (!fs.existsSync(wav)) { writeWav(wav, synth()); writeAssets(); }
    const outp = path.join(OUT, `uboat_${DEEP ? '2_5d' : '2d'}.mp4`);
    const ff = spawn(FFBIN, ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', d => { err += d; });
    const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(err.slice(-500)))));
    for (let i = 0; i < FPS * DUR; i++) { renderFrame(ctx, i / FPS); if (!ff.stdin.write(canvas.data())) await new Promise(r => ff.stdin.once('drain', r)); if (i % 500 === 0) console.log('frame', i); }
    ff.stdin.end(); await done; console.log('wrote', outp);
  }
})();
