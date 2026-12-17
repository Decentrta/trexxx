'use strict';
// thumbs/make_thumbs.js — YouTube thumbnails drawn with the episode's own art helpers
// (film palette, refs props, rig2 cast). 1920×1080 masters, delivered at 1280×720,
// plus 320×180 and 168×94 next to each, and one contact sheet for the phone check.
// Self-checks run at the end (pixel probes — sizes, text boxes, phones scale, split).
//
//   node thumbs/make_thumbs.js

const fs = require('fs');
function loadCanvas() {
  for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} }
  throw new Error('@napi-rs/canvas is not installed: npm i @napi-rs/canvas');
}
const CL = loadCanvas();
for (const fp of [require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'])
  if (fs.existsSync(fp)) { CL.GlobalFonts.registerFromPath(fp, 'CapFont'); break; }

const D = require('../../../depth.js');
const PR = require('../../../props.js');
const A = require('../titanic_wireless.js').art;

const W = 1920, H = 1080, YELLOW = '#ffd9a8', OUTLINE = 'rgba(0,0,0,0.92)';

function baseFrame() {
  const canvas = CL.createCanvas(W, H), ctx = canvas.getContext('2d');
  const db = D.makeDepthBuffer(W, H);
  D.beginFrame(db, ctx, {}, true, '#000000');
  return { canvas, ctx, db };
}
function shadePoly(mc, x, w, y0, y1) {                     // the green glass lamp shade (SH01's lamp)
  mc.strokeStyle = '#120a04'; mc.lineWidth = 8; mc.beginPath(); mc.moveTo(x, 0); mc.lineTo(x, y0); mc.stroke();
  mc.fillStyle = '#2e4a3a';
  mc.beginPath(); mc.moveTo(x - w / 2, y1); mc.lineTo(x + w / 2, y1); mc.lineTo(x + w * 0.44, y0); mc.lineTo(x - w * 0.44, y0); mc.closePath(); mc.fill();
  mc.fillStyle = '#1d3328'; mc.fillRect(x - w / 2 - 11, y1 - 6, w + 22, 14);
}
function dots(nc, x0, x1, y, n, amp) {                     // Morse travelling right→left, fading out en route
  for (let i = 0; i < n; i++) {
    const p = i / (n - 1), x = x0 + (x1 - x0) * p;
    const a = amp * Math.pow(Math.sin(Math.PI * Math.min(1, p * 0.9 + 0.05)), 1.2);
    if (a <= 0.02) continue;
    nc.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`;
    nc.beginPath(); nc.arc(x, y + Math.sin(i * 2.4) * 6, 5, 0, Math.PI * 2); nc.fill();
  }
}
function vignette(ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 480, W / 2, H / 2, 1250);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,6,14,0.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function fit(ctx, txt, size, maxW) {
  ctx.font = `bold ${size}px CapFont`;
  while (ctx.measureText(txt).width > maxW && size > 40) { size -= 2; ctx.font = `bold ${size}px CapFont`; }
  return size;
}
function title(ctx, txt, cx, cy, size, maxW) {
  size = fit(ctx, txt, size, maxW);
  ctx.font = `bold ${size}px CapFont`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.lineWidth = Math.max(10, size * 0.11); ctx.strokeStyle = OUTLINE;
  const w = ctx.measureText(txt).width;
  ctx.strokeText(txt, cx, cy); ctx.fillStyle = YELLOW; ctx.fillText(txt, cx, cy);
  return { x: Math.round(cx - w / 2), y: Math.round(cy - size / 2), w: Math.round(w), h: size, size };
}
function chip(ctx) {                                       // the ON WATCH mark, top-left, identical on all three
  const x = 44, y = 36, w = 212, h = 64;
  ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = YELLOW; ctx.font = 'bold 30px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('ON WATCH', x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

// ── A — "HE WENT TO BED." dark Californian cabin, phones on the hook, dots that never arrive ──
const PHK0 = 4500;                                         // headphones px per m; auto-scaled to 40% of frame height
let PHK = PHK0;
function drawA() {
  const { canvas, ctx, db } = baseFrame();
  D.fillBackground(db, '#141b18');
  const fc = D.layerCtx(db, D.FAR);
  A.cabinWall(fc, W, H, 1250);
  const SCs = PR.scene({ pxPerM: 200, x0: 0, baseY: 0 });
  A.porthole(SCs.behind(0.8), fc, 280, 300);
  fc.save(); fc.globalAlpha = 0.5; fc.fillStyle = '#05090b'; fc.fillRect(0, 0, W, H); fc.restore();
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, { id: 'afl', cx: 960, yFar: 680, yNear: 1010, wFar: 1500, wNear: 2350 }, A.CP.floor, { cols: 10, rows: 5, col: 'rgba(10,14,12,0.35)', lw: 3 });
  A.bunk(mc, 1560, 640, 320, 780, '#39413e');
  const sD = 250, SCd = PR.scene({ pxPerM: sD, x0: 0, baseY: 0 });
  const topY = A.deskReal(SCd, mc, 430, 950, sD, A.CP.desk);
  A.keyAt(mc, SCd, 350, topY + 0.2 * sD);
  shadePoly(mc, 1250, 200, 70, 160);
  A.glow(mc, 1250, 300, 560, 'rgba(216,207,168,0.5)', 1);
  A.wallHook(mc, 1250, 452, 620);
  const nc = D.layerCtx(db, D.NEAR);
  const SCp = PR.scene({ pxPerM: PHK, x0: 0, baseY: 0 });
  A.headphones(SCp, nc, 1250, 440, -0.03);
  A.glow(nc, 1250, 660, 430, 'rgba(216,207,168,0.26)', 1);
  dots(nc, 1900, 1565, 540, 9, 0.8);
  D.composite(db);
  vignette(ctx);
  return { canvas, ctx };
}

// ── B — "SHUT UP, SHUT UP / I AM BUSY" Phillips close-up at the key, under the green lamp ──
function drawB() {
  const { canvas, ctx, db } = baseFrame();
  D.fillBackground(db, '#1a1008');
  const fc = D.layerCtx(db, D.FAR);
  A.marconiWall(fc, W);
  A.pigeonholes(fc, 140, 250, 380, 260, 4, 3, true);
  fc.save(); fc.globalAlpha = 0.28; fc.fillStyle = '#0c0603'; fc.fillRect(0, 0, W, H); fc.restore();
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, { id: 'bfl', cx: 960, yFar: 660, yNear: 1000, wFar: 1600, wNear: 2500 }, A.MP.floor, { cols: 11, rows: 5, col: 'rgba(20,10,4,0.35)', lw: 3 });
  shadePoly(mc, 1150, 220, 60, 150);
  A.glow(mc, 1150, 320, 760, 'rgba(255,190,110,0.75)', 1);
  const nc = D.layerCtx(db, D.NEAR);
  const sF = 470, SCf = PR.scene({ pxPerM: sF, x0: 0, baseY: 0 });
  const Ar = A.operator(nc, A.phillips, 0.6, { x: 1420, y: 960, s: sF, yaw: 70, pose: 'sit', face: 'focus', framing: 'thumb', name: 'thumb phillips', lookAt: [900, 640] });
  A.headsetOver(nc, Ar);
  A.deskReal(SCf, nc, 1060, 990, sF, A.MP.desk, true);
  const SCk = PR.scene({ pxPerM: 1150, x0: 0, baseY: 0 });
  A.keyAt(nc, SCk, 830, 880, 0.7);
  A.armAndHand(nc, 885, 812, true, 1, { shX: 1760 });
  D.composite(db);
  vignette(ctx);
  return { canvas, ctx };
}

// ── C — "ONE WAS ASLEEP." warm Titanic room | dark Californian cabin, empty chair, phones on the hook ──
function drawC() {
  const { canvas, ctx, db } = baseFrame();
  D.fillBackground(db, '#101418');
  const fc = D.layerCtx(db, D.FAR);
  fc.save(); fc.beginPath(); fc.rect(0, 0, 960, H); fc.clip(); A.marconiWall(fc, 960); fc.restore();
  fc.save(); fc.beginPath(); fc.rect(960, 0, 960, H); fc.clip(); A.cabinWall(fc, 960, H, 1500); fc.restore();
  fc.fillStyle = '#05070a'; fc.fillRect(948, 0, 24, H);
  fc.fillStyle = '#8a6a3a'; fc.fillRect(957, 0, 6, H);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, { id: 'cl', cx: 480, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 }, A.MP.floor, { cols: 5, rows: 4, col: 'rgba(20,10,4,0.35)', lw: 3 });
  D.drawPlane(mc, { id: 'cr', cx: 1440, yFar: 620, yNear: 920, wFar: 760, wNear: 1150 }, A.CP.floor, { cols: 5, rows: 4, col: 'rgba(10,14,12,0.35)', lw: 3 });
  A.bunk(mc, 1700, 610, 220, 740, '#39413e');
  A.wallHook(mc, 1600, 440, 360);
  A.glow(mc, 1600, 480, 260, 'rgba(216,207,168,0.22)', 0.9);
  const nc = D.layerCtx(db, D.NEAR);
  const s = 280, SC = PR.scene({ pxPerM: s, x0: 0, baseY: 0 });
  A.chair(SC, nc, 430, 900, s);
  const AL = A.operator(nc, A.phillips, 0.5, { x: 430, y: 900, s, yaw: 20, pose: 'sit', face: 'focus', framing: 'thumb', name: 'thumb c phillips' });
  A.headsetOver(nc, AL);
  const topL = A.deskReal(SC, nc, 430, 950, s, A.MP.desk, true);
  A.keyAt(nc, SC, 480, topL + 0.2 * s);
  A.chair(SC, nc, 1380, 900, s);
  A.deskReal(SC, nc, 1760, 950, s, A.CP.desk, true);
  A.keyAt(nc, SC, 1800, 950 - 0.75 * s + 0.2 * s);
  const SCp2 = PR.scene({ pxPerM: 1300, x0: 0, baseY: 0 });
  A.headphones(SCp2, nc, 1600, 428, 0.04);
  nc.save(); nc.beginPath(); nc.rect(960, 0, 960, H); nc.clip();
  nc.fillStyle = 'rgba(4,7,11,0.30)'; nc.fillRect(960, 0, 960, H); nc.restore();
  dots(nc, 1880, 780, 640, 12, 0.9);
  D.composite(db);
  vignette(ctx);
  return { canvas, ctx };
}

// ── text pass + export ──
const HEADS_TXT = {
  a: [{ txt: 'HE WENT TO BED.', cx: 620, cy: 210, size: 132, maxW: 1000 }],
  b: [{ txt: 'SHUT UP, SHUT UP', cx: 610, cy: 180, size: 122, maxW: 900 },
      { txt: 'I AM BUSY', cx: 610, cy: 330, size: 122, maxW: 900 }],
  c: [{ txt: 'ONE WAS ASLEEP.', cx: 960, cy: 170, size: 132, maxW: 1500 }]
};
function finish(draw, key) {
  const { canvas, ctx } = draw();
  const boxes = { chip: chip(ctx), titles: HEADS_TXT[key].map(o => title(ctx, o.txt, o.cx, o.cy, o.size, o.maxW)) };
  return { canvas, boxes };
}
function saveScaled(master, file, w, h) {
  const c = CL.createCanvas(w, h), x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(master, 0, 0, w, h);
  fs.writeFileSync(file, c.toBuffer('image/png'));
}
function toCanvas(src) {
  if (typeof src.getContext === 'function') return src;
  const c = CL.createCanvas(src.width, src.height);
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}
function meanLum(canvas, x0, y0, x1, y1) {
  const d = toCanvas(canvas).getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;
  let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  return s / (d.length / 4);
}
function countCol(canvas, x0, y0, x1, y1, test) {
  const d = toCanvas(canvas).getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (test(d[i], d[i + 1], d[i + 2])) n++;
  return n;
}
const isYellow = (r, g, b) => r > 245 && g > 200 && b > 140 && b < 215;
const isHeadset = (r, g, b) => r < 70 && b > 35 && b - g >= 6 && g >= r - 4;

function bbox(canvas, x0, y0, x1, y1, test) {
  const w = x1 - x0, d = toCanvas(canvas).getContext('2d').getImageData(x0, y0, w, y1 - y0).data;
  let a = null;
  for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (test(d[i], d[i + 1], d[i + 2])) { if (!a) a = [x0 + x, y0 + y, x0 + x, y0 + y];
      else { if (x0 + x < a[0]) a[0] = x0 + x; if (y0 + y < a[1]) a[1] = y0 + y; if (x0 + x > a[2]) a[2] = x0 + x; if (y0 + y > a[3]) a[3] = y0 + y; } }
  }
  return a;
}

// ── run ──
(async () => {
const out = {};
for (const [key, names] of Object.entries({
  a: 'thumb_a_he_went_to_bed', b: 'thumb_b_shut_up_shut_up', c: 'thumb_c_one_was_asleep' })) {
  let { canvas, boxes } = finish(key === 'a' ? drawA : key === 'b' ? drawB : drawC, key);
  if (key === 'a') {                                    // auto-fit the phones to ≈40% of frame height
    const bb = bbox(canvas, 700, 100, 1800, 1000, isHeadset);
    if (bb) { const hgt = bb[3] - bb[1], want = Math.round(H * 0.40);
      if (Math.abs(hgt - want) > 24) { PHK = Math.round(PHK * want / hgt);
        ({ canvas, boxes } = finish(drawA, key)); } }
  }
  saveScaled(canvas, `${__dirname}/${names}.png`, 1280, 720);
  saveScaled(canvas, `${__dirname}/${names}_320.png`, 320, 180);
  saveScaled(canvas, `${__dirname}/${names}_168.png`, 168, 94);
  out[key] = { file: names, boxes };
  if (key === 'a') { const bb = bbox(canvas, 700, 100, 1800, 1000, isHeadset);
    out[key].phones = bb ? { x: bb[0], y: bb[1], w: bb[2] - bb[0], h: bb[3] - bb[1], pxPerM: PHK } : null; }
  if (key === 'b') { const bb = bbox(canvas, 960, 0, W, 700, (r, g, b) => r > 170 && r < 235 && g > 110 && g < 180 && b > 70 && b < 140 && r > b + 50);
    out[key].head = bb; }
  if (key === 'c') out[key].lum = { left: +meanLum(canvas, 40, 500, 920, 1000).toFixed(1), right: +meanLum(canvas, 1000, 500, 1880, 1000).toFixed(1) };
}

// contact sheet: all three at both small sizes (plus the 168 row at 2×, closer to a phone's eye view)
{
  const sheet = CL.createCanvas(1120, 660), x = sheet.getContext('2d');
  x.fillStyle = '#0b0e14'; x.fillRect(0, 0, 1120, 660);
  x.fillStyle = '#c9d4e8'; x.font = 'bold 22px CapFont'; x.textBaseline = 'middle';
  const names = ['thumb_a_he_went_to_bed', 'thumb_b_shut_up_shut_up', 'thumb_c_one_was_asleep'];
  x.fillText('320×180', 20, 40);
  for (let i = 0; i < 3; i++) {
    const im = await CL.loadImage(fs.readFileSync(`${__dirname}/${names[i]}.png`));
    x.drawImage(im, 20 + i * 370, 60, 320, 180);
    x.drawImage(im, 20 + i * 220, 300, 168, 94);
    x.drawImage(im, 700, 300, 336, 188);
  }
  x.fillStyle = '#c9d4e8'; x.fillText('168×94', 20, 280); x.fillText('168×94 @2×', 700, 280);
  fs.writeFileSync(`${__dirname}/contact_sheet.png`, sheet.toBuffer('image/png'));
}

// ── self-checks (pixel probes) ──
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
for (const key of ['a', 'b', 'c']) {
  const o = out[key], f = `${__dirname}/${o.file}.png`;
  const size = fs.statSync(f).size;
  check(size < 2 * 1024 * 1024, `${key}: 1280×720 png ${Math.round(size / 1024)} kB < 2 MB`);
  const img = await CL.loadImage(fs.readFileSync(f));
  check(img.width === 1280 && img.height === 720, `${key}: delivered at 1280×720`);
  for (const t of o.boxes.titles) {
    const n = countCol(img, Math.max(0, Math.round(t.x * 2 / 3)), Math.max(0, Math.round(t.y * 2 / 3)),
      Math.min(1280, Math.round((t.x + t.w) * 2 / 3)), Math.min(720, Math.round((t.y + t.h) * 2 / 3)), isYellow);
    check(n > 300, `${key}: headline pixels present in box (${n} px)`);
    check(!((t.x + t.w) * 2 / 3 > 640 && (t.y + t.h) * 2 / 3 > 360), `${key}: headline clear of the bottom-right quarter (box x ${t.x}..${t.x + t.w}, y ${t.y}..${t.y + t.h})`);
  }
  const cn = countCol(img, Math.round(o.boxes.chip.x * 2 / 3), Math.round(o.boxes.chip.y * 2 / 3),
    Math.round((o.boxes.chip.x + o.boxes.chip.w) * 2 / 3), Math.round((o.boxes.chip.y + o.boxes.chip.h) * 2 / 3), isYellow);
  check(cn > 20, `${key}: ON WATCH mark top-left (${cn} px)`);
  const brq = countCol(img, 640, 360, 1280, 720, isYellow);
  check(brq === 0, `${key}: no text-coloured pixels in the bottom-right quarter (${brq})`);
}
{ const bb = out.a.phones; check(bb && Math.abs(bb.h - H * 0.40) <= 26, `a: headphones ≈40% of frame height (${bb ? bb.h + ' px of 1080' : 'not found'})`); }
{ const bb = out.b.head; check(bb && bb[2] > 960 && bb[3] > 120 && bb[1] > 100, `b: Phillips' face present, large (${bb ? `${bb[2] - bb[0]}×${bb[3] - bb[1]} px at x${bb[0]} y${bb[1]}` : 'not found'})`); }
{ const l = out.c.lum; check(l.left > l.right + 8, `c: left half warm/brighter than right (${l.left} vs ${l.right})`); }
for (const k of ['a', 'b', 'c']) for (const s of ['_320', '_168']) {
  const f = `${__dirname}/${out[k].file}${s}.png`; const img = await CL.loadImage(fs.readFileSync(f));
  check(img.width === (s === '_320' ? 320 : 168) && img.height === (s === '_320' ? 180 : 94), `${k}${s}: ${img.width}×${img.height}`);
}
const sheet = await CL.loadImage(fs.readFileSync(`${__dirname}/contact_sheet.png`));
check(sheet.width === 1120 && sheet.height === 660, `contact sheet ${sheet.width}×${sheet.height}`);
console.log(fails.length ? `SELF-CHECK FAILED (${fails.length})` : 'SELF-CHECK PASSED');
process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
