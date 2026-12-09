'use strict';
// depth.js — trial depth compositor for the kit (see DEPTH.md for the contract).
// Semantic layers drawn in order FAR -> MID -> NEAR -> FRONT; per-layer parallax and
// dimming are applied once, at composite time, from a single camera object. The flat
// build calls composite(..., false): every layer gets par 1 and dim 1, so a scene has
// exactly one code path and the flat render stays the previous flat render.
let canvasLib; try { canvasLib = require('@napi-rs/canvas'); } catch (e) { canvasLib = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }
const W = 1920, H = 1080, TAU = Math.PI * 2;
const lerp = (a, b, p) => a + (b - a) * p;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const FAR = 0, MID = 1, NEAR = 2, FRONT = 3;
const LAYERS = [
  { id: 'FAR', par: 0.15, dim: 0.72 },                                                    // walls, sky, distant room shell
  { id: 'MID', par: 0.50, dim: 0.88 },                                                    // tables, floors, mid-ground props and figures
  { id: 'NEAR', par: 1.00, dim: 1.00 },                                                   // hero figures, contact props
  { id: 'FRONT', par: 1.30, dim: 1.00 }                                                   // occluders that cross the camera (rails, lips)
];

function makeDepthBuffer(w = W, h = H, n = LAYERS.length) {
  const layers = [];
  for (let i = 0; i < n; i++) {
    const cv = canvasLib.createCanvas(w, h);
    layers.push({ id: LAYERS[i].id, par: LAYERS[i].par, dim: LAYERS[i].dim, canvas: cv, ctx: cv.getContext('2d'), used: false });
  }
  return { w, h, layers };
}

function beginFrame(db) { for (const L of db.layers) { L.used = false; L.ctx.setTransform(1, 0, 0, 1, 0, 0); L.ctx.clearRect(0, 0, db.w, db.h); L.ctx.globalAlpha = 1; } }

function layerCtx(db, i) { const L = db.layers[i]; L.used = true; return L.ctx; }

function fillBackground(db, color) {                                                       // opaque full-frame fill — FAR only (D7)
  const L = db.layers[FAR]; L.used = true;
  L.ctx.fillStyle = color; L.ctx.fillRect(0, 0, db.w, db.h);
}

// composite: draw used layers back-to-front with per-layer camera split.
// deep=false flattens: par 1 and dim 1 for every layer (D2).
function composite(db, ctx, cam, deep = true) {
  for (const L of db.layers) {
    if (!L.used) continue;
    const par = deep ? L.par : 1, dim = deep ? L.dim : 1;
    const z = 1 + ((cam.zoom || 1) - 1) * par;
    const ox = (cam.x || 0) * par, oy = (cam.y || 0) * par;
    ctx.save();
    ctx.globalAlpha = dim;
    ctx.translate(db.w / 2 + ox, db.h / 2 + oy);
    ctx.scale(z, z);
    ctx.translate(-db.w / 2, -db.h / 2);
    ctx.drawImage(L.canvas, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---- projected ground/table surfaces: a trapezoid plane from a far edge to a near edge ----
// planeProj(P, u, v): u across 0..1, v from far (0) to near (1).
function planeProj(P, u, v) { return [P.cx + (u - 0.5) * lerp(P.wFar, P.wNear, v), lerp(P.yFar, P.yNear, v)]; }
function planeScale(P, v) { return lerp(P.wFar, P.wNear, v) / P.wNear; }
function planeConvergence(P) { return (P.wNear - P.wFar) / P.wNear; }

function drawPlane(ctx, P, fill, grid) {
  const a = planeProj(P, 0, 0), b = planeProj(P, 1, 0), c = planeProj(P, 1, 1), d = planeProj(P, 0, 1);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill();
  if (grid) {
    ctx.strokeStyle = grid.col || 'rgba(60,74,96,0.55)'; ctx.lineWidth = grid.lw || 2;
    const cols = grid.cols || 0, rows = grid.rows || 0;
    for (let i = 1; i < cols; i++) { const u = i / cols, p0 = planeProj(P, u, 0), p1 = planeProj(P, u, 1); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
    for (let i = 1; i < rows; i++) { const v = i / rows, p0 = planeProj(P, 0, v), p1 = planeProj(P, 1, v); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
  }
}

// perspective-map a full-frame source image onto a plane, one horizontal strip at a time
function drawPlaneImage(ctx, P, img, slices = 60, o) {                                     // each strip clipped to its own trapezoid — no v0-only sampling (D5)
  const w = img.width, h = img.height;
  const src = (o && o.src) || { x: 0, y: 0, w, h };
  for (let i = 0; i < slices; i++) {
    const v0 = i / slices, v1 = (i + 1) / slices;
    const [ax, ay] = planeProj(P, 0, v0), [bx, by] = planeProj(P, 1, v0);
    const [cx, cy] = planeProj(P, 0, v1), [dx, dy] = planeProj(P, 1, v1);
    ctx.save(); ctx.beginPath();
    ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(dx, dy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.clip();
    const xL = Math.min(ax, cx), xR = Math.max(bx, dx);
    ctx.drawImage(img, src.x, src.y + v0 * src.h, src.w, Math.max(1, src.h / slices), xL, ay, xR - xL, (dy - ay) + 1.2);
    ctx.restore();
  }
}

// front lip of a surface — draw on FRONT so it occludes NEAR (D1)
function drawPlaneLip(ctx, P, thickness, col) {
  const a = planeProj(P, 0, 1), b = planeProj(P, 1, 1);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.lineTo(b[0], b[1] + thickness); ctx.lineTo(a[0], a[1] + thickness);
  ctx.closePath(); ctx.fill();
}

// soft contact ellipse under a figure or prop — same layer as the figure (D8)
function contactShadow(ctx, x, y, w, h, a = 0.28) {
  ctx.fillStyle = `rgba(18,24,38,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); ctx.fill();
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * k), 0, 255), g = clamp(Math.round(((n >> 8) & 255) * k), 0, 255), b = clamp(Math.round((n & 255) * k), 0, 255);
  return `rgb(${r},${g},${b})`;
}

// a 3D-ish block standing on a plane (counter, desk): top + front + side, base point returned
function block3D(ctx, P, u, v, col, s) {
  const k = planeScale(P, v), [x, y] = planeProj(P, u, v);
  const w = s * k, hh = s * 0.5 * k, dep = s * 0.34 * k;
  ctx.fillStyle = shade(col, 1.18);                                                        // top face
  ctx.fillRect(x - w / 2, y - hh - dep, w, dep);
  ctx.fillStyle = col;                                                                     // front face
  ctx.fillRect(x - w / 2, y - hh, w, hh);
  ctx.fillStyle = shade(col, 0.8);                                                         // side shading
  ctx.fillRect(x + w / 2 - w * 0.14, y - hh - dep * 0.4, w * 0.14, hh + dep * 0.4);
  ctx.fillStyle = 'rgba(10,14,24,0.35)';                                                   // drop shadow on the plane
  ctx.beginPath(); ctx.ellipse(x + w * 0.12, y + 3, w * 0.62, hh * 0.3, 0, 0, TAU); ctx.fill();
  return [x, y];
}

// draw-helper L for a layer: scenes that keep old code can scale it by the layer parallax
function layerL(cam, i) {
  const par = LAYERS[i].par, z = 1 + ((cam.zoom || 1) - 1) * par;
  return { zl: z, sx: v => (v - W / 2) * z + W / 2 - (cam.x || 0) * par, sy: v => (v - H / 2) * z + H / 2 - (cam.y || 0) * par };
}
const IDENTITY_L = { zl: 1, sx: v => v, sy: v => v };

// depth audit for `check`: hard floors so a "depth" build cannot silently regress to flat.
// NEAR travel must be >= 12 px (par + zoom), NEAR/FAR ratio >= 3, every plane >= 15% convergence,
// and at least 3 layers used. Returns a list of error strings (empty = pass).
function auditDepth({ camTravel = 0, zoomTravel = 0, planes = [], layersUsed = 0, shot = '?' } = {}) {
  const errs = [];
  const nearPx = camTravel + zoomTravel * W * 0.5;
  const farPx = camTravel * LAYERS[FAR].par;
  if (layersUsed < 3) errs.push(`${shot}: depth audit — only ${layersUsed} layer(s) used, need >= 3`);
  if (nearPx < 12) errs.push(`${shot}: depth audit — NEAR travel ${nearPx.toFixed(1)} px < 12 px`);
  if (farPx > 0.01 && farPx > 0 && nearPx / farPx < 3) errs.push(`${shot}: depth audit — NEAR/FAR parallax ratio ${(nearPx / farPx).toFixed(2)} < 3`);
  for (const p of planes) { const c = planeConvergence(p); if (c < 0.15) errs.push(`${shot}: depth audit — plane ${p.id || '?'} convergence ${(c * 100).toFixed(1)}% < 15%`); }
  return errs;
}

module.exports = {
  W, H, FAR, MID, NEAR, FRONT, LAYERS,
  makeDepthBuffer, beginFrame, layerCtx, fillBackground, composite,
  planeProj, planeScale, planeConvergence, drawPlane, drawPlaneImage, drawPlaneLip,
  contactShadow, shade, block3D, layerL, IDENTITY_L, auditDepth
};
