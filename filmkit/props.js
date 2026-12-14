'use strict';
// filmkit/props.js — real objects drawn from REFERENCE SPECS at REAL SCALE.
//
// Why: drawn from imagination, a ship comes out as "a house floating on water" — wrong proportions,
// wrong features, wrong size next to people. Here every real object is a spec file in metres
// (refs/<id>.json) whose numbers carry sources, and every shot draws people and objects with ONE
// metres-to-pixels scale, so a 269 m liner is 158 times as long as a 1.7 m person, automatically.
//
//   const PR = require('../../props.js');
//   const titanic = PR.load('titanic');                          // filmkit/refs/titanic.json (or ./refs/)
//   const SC = PR.scene({ pxPerM: 6, x0: 160, baseY: 620 });     // baseY = waterline / ground in px
//   SC.draw(ctx, titanic, { atM: 0 });                           // stern at x0; waterline on baseY
//   PE.figure(ctx, hero, lt, M, { scene: SC, heightM: 1.7 });   // k comes from the scene: R3
//
// Spec (refs/<id>.json), all lengths in metres, side elevation, x from the left end, y up from the
// keel/ground:
//   { id, name, kind, view, status: 'draft'|'verified',
//     dims:  { length: { m, src }, height: { m, src, note }, draught?: { m, src }, … },
//     base:  'draught' (ships: waterline at y = dims.draught) | 0 (sits on the ground),
//     measure: { length: [roles], height: [roles] },   // which parts must span the length/height
//     require: { funnel: 4, … },                        // feature counts that make it recognisable
//     parts: [ { id, role, color, pts: [[x, y], …], src | est: 'why estimated' }, … ],  // back to front
//     sources: { S1: { title, url, says } }, conflicts: [ … ] }
//
// Guards:  R1 every dimension sourced, every part sourced or marked est (a verified spec has no est)
//          R2 the drawn shape matches the sourced dimensions (±1%) and the required features exist
//          R3 people and objects in one frame share one scale (a person in a scene is heightM × pxPerM)
//          R4 refsheet.js renders a model sheet (metre grid, human for scale, estimates highlighted)
//             to compare against a reference image by eye before the spec is used

const fs = require('fs'), path = require('path');

const REF_DIRS = [path.join(__dirname, 'refs')];
const USED = new Map();                                                           // id → spec, every spec drawn (for check/video)
let FRAME_SCENES = [];                                                            // scenes drawn this frame (R3)

function load(idOrPath, extraDirs = []) {
  const cands = idOrPath.endsWith('.json') ? [idOrPath] : [...extraDirs, ...REF_DIRS].map(d => path.join(d, idOrPath + '.json'));
  for (const f of cands) if (fs.existsSync(f)) { const s = JSON.parse(fs.readFileSync(f, 'utf8')); s.__file = f; return s; }
  throw new Error(`R1 no reference spec "${idOrPath}" (looked in ${cands.join(', ')}) — write refs/${idOrPath}.json from sourced dimensions first`);
}

function partsOf(spec, roles) { return spec.parts.filter(p => !roles || roles.includes(p.role)); }
function extent(parts) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of parts) for (const [x, y] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}
// R1 + R2: returns { errs, warns, est } — errs block `check`, est (estimated parts) block the final video
function validate(spec) {
  const errs = [], warns = [], est = [], id = spec.id || '?', S = spec.sources || {};
  if (!spec.dims || !spec.dims.length || !spec.dims.height) errs.push(`R1 ${id}: dims.length and dims.height are required`);
  for (const [k, d] of Object.entries(spec.dims || {})) {
    if (!(d && typeof d.m === 'number')) errs.push(`R1 ${id}: dims.${k} needs a number in metres (m)`);
    else if (!d.src) errs.push(`R1 ${id}: dims.${k} has no source — find it (or leave it out)`);
    else if (!S[d.src]) errs.push(`R1 ${id}: dims.${k} cites "${d.src}", which is not in sources`);
  }
  for (const s of Object.keys(S)) if (!S[s].url && !S[s].title) errs.push(`R1 ${id}: source ${s} needs a title or url`);
  if (!Array.isArray(spec.parts) || !spec.parts.length) errs.push(`R1 ${id}: no parts`);
  for (const p of spec.parts || []) {
    if (!p.id || !p.role || !Array.isArray(p.pts) || p.pts.length < 2) errs.push(`R1 ${id}: part ${p.id || '?'} needs id, role and pts`);
    if (p.src && !S[p.src]) errs.push(`R1 ${id}: part ${p.id} cites "${p.src}", not in sources`);
    if (!p.src && !p.est) errs.push(`R1 ${id}: part ${p.id} is neither sourced (src) nor marked as an estimate (est)`);
    if (p.est) est.push(`${p.id}: ${p.est}`);
  }
  if (errs.length) return { errs, warns, est };
  const m = spec.measure || {}, tol = spec.tolerance || 0.01;
  const L = extent(partsOf(spec, m.length)), Hh = extent(partsOf(spec, m.height));
  const len = spec.dims.length.m, hgt = spec.dims.height.m;
  if (Math.abs(L.w - len) > tol * len) errs.push(`R2 ${id}: drawn length ${L.w.toFixed(1)} m ≠ sourced ${len} m (${(100 * (L.w - len) / len).toFixed(1)}%) — the shape is not to scale`);
  if (Math.abs(Hh.y1 - hgt) > tol * hgt) errs.push(`R2 ${id}: drawn height ${Hh.y1.toFixed(1)} m ≠ sourced ${hgt} m (${dimsNote(spec.dims.height)}) — the shape is not to scale`);
  const base = baseM(spec);
  if (!(base >= 0 && base < hgt)) errs.push(`R2 ${id}: base/waterline ${base} m is outside the object`);
  for (const [role, n] of Object.entries(spec.require || {})) { const c = spec.parts.filter(p => p.role === role).length; if (c !== n) errs.push(`R2 ${id}: needs ${n} × ${role}, has ${c} — the object will not read as itself`); }
  if (spec.status === 'verified' && est.length) errs.push(`R1 ${id}: status "verified" but ${est.length} part(s) still estimated`);
  if (spec.status !== 'verified') warns.push(`${id}: DRAFT reference — ${est.length} estimated part(s); fine for building, not for the final video`);
  return { errs, warns, est };
}
const dimsNote = d => d.note || 'height';
const baseM = spec => (spec.base === 'draught' ? spec.dims.draught.m : typeof spec.base === 'number' ? spec.base : 0);

// a scene = one metres→pixels scale for everything in a picture plane
let SCENE_ID = 0;
function scene(o) {
  if (!(o.pxPerM > 0)) throw new Error('scene: pxPerM must be > 0 (pixels per metre)');
  const SC = { id: ++SCENE_ID, pxPerM: o.pxPerM, x0: o.x0 || 0, baseY: o.baseY, parent: o.parent || null };
  SC.px = m => m * SC.pxPerM;
  SC.x = xm => SC.x0 + xm * SC.pxPerM;                                         // scene metres → screen x
  SC.figureK = heightM => (heightM * SC.pxPerM) / 300;                         // rig2 figures are 300 × k px tall
  SC.behind = f => scene({ pxPerM: SC.pxPerM * f, x0: o.x0, baseY: o.baseY, parent: SC });   // a declared farther plane
  SC.draw = (ctx, spec, d = {}) => {                                           // returns the drawn box in px
    const v = validate(spec); if (v.errs.length) throw new Error(v.errs.join('\n'));
    USED.set(spec.id, spec); note(SC);
    const flip = !!d.flip, base = baseM(spec), ext = extent(spec.parts), s = SC.pxPerM;
    const ax = d.at ? d.at[0] : SC.x(d.atM || 0), ay = d.at ? d.at[1] : SC.baseY;
    const X = xm => (flip ? ax + (ext.x1 - xm) * s : ax + (xm - ext.x0) * s), Y = ym => ay - (ym - base) * s;
    ctx.save();
    if (d.clipBelow != null) { ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, d.clipBelow + 1e5); ctx.clip(); }   // hide what is under water/ground
    for (const p of spec.parts) {
      if (d.only && !d.only.includes(p.role)) continue;
      ctx.beginPath(); p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      if (p.line) { ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, (p.width || 0.4) * s); ctx.lineCap = 'round'; ctx.stroke(); continue; }
      ctx.closePath(); ctx.fillStyle = p.color; ctx.fill();
      if (spec.ink && s > 1.5) { ctx.strokeStyle = spec.ink; ctx.lineWidth = Math.min(2.5, 0.08 * s); ctx.stroke(); }
    }
    ctx.restore();
    return { x: Math.min(X(ext.x0), X(ext.x1)), y: Y(ext.y1), w: ext.w * s, h: ext.h * s, waterY: ay, keelY: Y(0) };
  };
  return SC;
}
function note(SC) { if (!FRAME_SCENES.includes(SC)) FRAME_SCENES.push(SC); }
// R3 — a figure drawn "in" a scene must be its real height at the scene's scale
function checkFigure(SC, A, heightM, who) {
  note(SC);
  const want = heightM * SC.pxPerM;
  if (Math.abs(A.height - want) > 0.03 * want + 2) throw new Error(`R3 ${who}: ${A.height.toFixed(0)} px tall, but a ${heightM} m person in this scene is ${want.toFixed(0)} px — use k: SC.figureK(${heightM})`);
}
// R3 — one frame, one scale family: unrelated scenes in the same frame mean things are not to scale
function beginFrame() { FRAME_SCENES = []; }
function checkFrame(t) {
  const roots = new Set(FRAME_SCENES.map(s => { let r = s; while (r.parent) r = r.parent; return r; }));
  if (roots.size > 1) throw new Error(`R3 t=${t.toFixed(2)}: ${roots.size} unrelated scales in one frame (${[...roots].map(r => r.pxPerM.toFixed(2) + ' px/m').join(', ')}) — draw everything from one scene, use SC.behind(f) for farther planes`);
}

module.exports = { load, validate, scene, checkFigure, beginFrame, checkFrame, extent, USED, REF_DIRS };
