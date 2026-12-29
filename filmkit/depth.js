'use strict';
// depth.js — 2.5D depth for the kit: layers FAR → MID → NEAR → FRONT, each with its own parallax and
// dimming from one camera. Version 3 (2026-12-14): layers draw STRAIGHT ONTO THE FRAME, back to front.
//
// Why no layer canvases any more: with @napi-rs/canvas 0.1.100, drawImage(canvas) leaks ≈8 MB per call
// (long renders run out of memory), and drawCanvas does not copy pixels — it REPLAYS the layer's drawing
// commands onto the frame, so any blend mode used inside a layer (in-place dimming, 'lighter' glows,
// putImageData) leaks onto everything underneath (measured: empty layer areas darkened or wiped the
// frame). Drawing each layer directly with its own transform is exact, leak-free and faster.
//
//   D.beginFrame(db, ctx, cam, deep, base)   (engine) clears the frame to `base`
//   const fc = D.layerCtx(db, D.FAR) …        the frame's ctx, transformed for that layer; ask for
//                                             layers in order FAR, MID, NEAR, FRONT (back to front)
//   D.composite(db)                           (engine) finishes the frame → { edgeGap }
// Dimming: each layer ends at exactly its `dim` brightness. A black overlay goes down between layers,
// with alpha chosen so that FAR × 0.72, MID × 0.88 hold after everything above is drawn.
// deep=false (flat build): parallax 1 and no dimming, one code path.
// Inside a layer you may save/restore, translate, scale and use any blend mode; never setTransform
// (it would drop the camera).
const W = 1920, H = 1080, TAU = Math.PI * 2;
const lerp = (a, b, p) => a + (b - a) * p;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// blit: canvas → canvas for TEXTURES only (e.g. a pre-drawn map). Uses drawCanvas (no leak) when available.
// drawCanvas replays the source's drawing commands: the source canvas must use plain drawing only
// (no globalCompositeOperation, no putImageData). Prefer passing a draw FUNCTION to drawPlaneImage.
const blit = (ctx, src, ...a) => (typeof ctx.drawCanvas === 'function' && src && typeof src.getContext === 'function' ? ctx.drawCanvas(src, ...a) : ctx.drawImage(src, ...a));

const FAR = 0, MID = 1, NEAR = 2, FRONT = 3;
const LAYERS = [
  { id: 'FAR', par: 0.15, dim: 0.72 },                                                    // walls, sky, distant room shell
  { id: 'MID', par: 0.50, dim: 0.88 },                                                    // tables, floors, mid-ground props and figures
  { id: 'NEAR', par: 1.00, dim: 1.00 },                                                   // hero figures, contact props
  { id: 'FRONT', par: 1.30, dim: 1.00 }                                                   // occluders that cross the camera (rails, lips)
];

function makeDepthBuffer(w = W, h = H, n = LAYERS.length) {
  return { w, h, layers: LAYERS.slice(0, n).map(L => ({ id: L.id, par: L.par, dim: L.dim, used: false, full: false })), ctx: null, cam: {}, deep: true, cur: -1, edgeGap: 0 };
}
function beginFrame(db, ctx, cam = {}, deep = true, base = '#000000') {
  if (!ctx) throw new Error('depth.beginFrame(db, ctx, cam, deep, base): needs the frame ctx (layers draw straight onto it)');
  Object.assign(db, { ctx, cam, deep, cur: -1, edgeGap: 0 });
  for (const L of db.layers) { L.used = false; L.full = false; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = base; ctx.fillRect(0, 0, db.w, db.h); ctx.restore();                   // D9: never blend with the previous frame
}
const dimOf = (db, i) => (db.deep ? db.layers[i].dim : 1);
function overlay(db, keep) {                                                              // darken everything drawn so far to `keep`
  if (keep >= 0.999) return;
  const c = db.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = `rgba(0,0,0,${(1 - clamp(keep, 0, 1)).toFixed(4)})`; c.fillRect(0, 0, db.w, db.h); c.restore();
}
function layerCtx(db, i) {
  if (!db.ctx) throw new Error('depth: call beginFrame(db, ctx, …) before layerCtx');
  if (i < db.cur) throw new Error(`depth: layers must be drawn back to front — asked for ${db.layers[i].id} after ${db.layers[db.cur].id}`);
  if (i > db.cur) {
    if (db.cur >= 0) { db.ctx.restore(); overlay(db, dimOf(db, db.cur) / dimOf(db, i)); }
    const L = db.layers[i], par = db.deep ? L.par : 1, cam = db.cam || {};
    const z = 1 + ((cam.zoom || 1) - 1) * par, ox = (cam.x || 0) * par, oy = (cam.y || 0) * par;
    L.used = true; L.z = z; L.ox = ox; L.oy = oy;
    const c = db.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    if (db.reframe) { const f = db.reframe; c.translate(db.w / 2, db.h / 2); c.scale(f.z, f.z); c.translate(-f.x, -f.y); }   // shot.reframe: { z, x, y } or (st, t) => ({ z, x, y }): crops the whole scene in on a point; as a function it is a push-in or pan
    c.translate(db.w / 2 + ox, db.h / 2 + oy); c.scale(z, z); c.translate(-db.w / 2, -db.h / 2);
    db.cur = i;
  }
  return db.ctx;
}
function fillBackground(db, color) {                                                       // opaque full-frame fill of FAR
  const c = layerCtx(db, FAR); db.layers[FAR].full = true;
  c.fillStyle = color; c.fillRect(0, 0, db.w, db.h);
}
// finish the frame: close the last layer, apply its dimming, report uncovered frame edge
function composite(db) {
  if (db.cur >= 0) { db.ctx.restore(); overlay(db, dimOf(db, db.cur)); }
  let edgeGap = 0;
  for (const L of db.layers) if (L.used && L.full) edgeGap = Math.max(edgeGap, Math.abs(L.ox) - (L.z - 1) * db.w / 2, Math.abs(L.oy) - (L.z - 1) * db.h / 2);
  db.cur = -1; db.edgeGap = Math.max(0, edgeGap);
  return { edgeGap: db.edgeGap };
}

// ---- projected ground/table surfaces: a trapezoid plane from a far edge to a near edge ----
// planeProj(P, u, v): u across 0..1, v from far (0) to near (1).
function planeProj(P, u, v) { return [P.cx + (u - 0.5) * lerp(P.wFar, P.wNear, v), lerp(P.yFar, P.yNear, v)]; }
// inverse of planeProj: the (u, v) of a screen point on the plane — put a counter exactly at a rake tip
function planeUV(P, x, y) { const v = (y - P.yFar) / (P.yNear - P.yFar); return [(x - P.cx) / lerp(P.wFar, P.wNear, v) + 0.5, v]; }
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

// perspective-map a picture onto a plane, one horizontal strip at a time.
// src = a draw FUNCTION (ctx) => { … } in full-frame coordinates (exact, no leak — preferred),
//       or a texture canvas drawn with plain operations only (see blit).
function drawPlaneImage(ctx, P, src, slices = 40, o) {
  const fn = typeof src === 'function';
  const r = (o && o.src) || { x: 0, y: 0, w: fn ? W : src.width, h: fn ? H : src.height };
  for (let i = 0; i < slices; i++) {
    const v0 = i / slices, v1 = (i + 1) / slices;
    const [ax, ay] = planeProj(P, 0, v0), [bx, by] = planeProj(P, 1, v0);
    const [cx, cy] = planeProj(P, 0, v1), [dx, dy] = planeProj(P, 1, v1);
    ctx.save(); ctx.beginPath();
    ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(dx, dy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.clip();
    const xL = Math.min(ax, cx), xR = Math.max(bx, dx), sh = r.h / slices, dh = (dy - ay) + 1.2;
    if (fn) {                                                                               // map the strip's source rect onto the strip
      ctx.translate(xL, ay); ctx.scale((xR - xL) / r.w, dh / sh); ctx.translate(-r.x, -(r.y + v0 * r.h));
      src(ctx);
    } else blit(ctx, src, r.x, r.y + v0 * r.h, r.w, Math.max(1, sh), xL, ay, xR - xL, dh);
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
function auditDepth({ camTravel = 0, zoomTravel = 0, planes = [], layersUsed = 0, shot = '?', edgeGap = 0 } = {}) {
  const errs = [];
  if (edgeGap > 0.5) errs.push(`${shot}: depth audit — camera exposes ${edgeGap.toFixed(1)} px of frame edge (raise zoom or cut camera x/y)`);
  const nearPx = camTravel + zoomTravel * W * 0.5;
  const farPx = camTravel * LAYERS[FAR].par;
  if (layersUsed < 3) errs.push(`${shot}: depth audit — only ${layersUsed} layer(s) used, need >= 3`);
  if (nearPx < 12) errs.push(`${shot}: depth audit — NEAR travel ${nearPx.toFixed(1)} px < 12 px`);
  if (farPx > 0.01 && farPx > 0 && nearPx / farPx < 3) errs.push(`${shot}: depth audit — NEAR/FAR parallax ratio ${(nearPx / farPx).toFixed(2)} < 3`);
  for (const p of planes) { const c = planeConvergence(p); if (c < 0.15) errs.push(`${shot}: depth audit — plane ${p.id || '?'} convergence ${(c * 100).toFixed(1)}% < 15%`); }
  return errs;
}

module.exports = {
  blit, W, H, FAR, MID, NEAR, FRONT, LAYERS,
  makeDepthBuffer, beginFrame, layerCtx, fillBackground, composite,
  planeProj, planeUV, planeScale, planeConvergence, drawPlane, drawPlaneImage, drawPlaneLip,
  contactShadow, shade, block3D, layerL, IDENTITY_L, auditDepth
};
