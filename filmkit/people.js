'use strict';
// filmkit/people.js — draws rig2 characters with the figure rules built in.
//
//   const PE = require('../../people.js');
//   const A = PE.figure(ctx, hero, st.lt, M, { framing: 'medium', name: 'plotter' });
//   PE.touch('rake tip', tipPoint, counterPoint);      // checked after the frame: must be within 5 px
//
// framing: 'medium' (default) — figure height 270–378 px (25–35% of 1080, G2)
//          'wide'             — 120–378 px (crowds, establishing shots)
//          'mediumClose'      — 480–820 px (45–75% of the frame): the working shot of a hero; only the head must clear the captions
//          'close'            — no height limit; only the head must stay out of the caption band
//          persp: true        — height set by a perspective plane (stairs, floors); no height check
//          scene: SC, heightM — real scale next to real objects (props.js): height must be heightM × SC.pxPerM (R3);
//                               the G2 band does not apply (a person beside a liner is rightly tiny)
// Rules enforced every frame: M8 (no sitting without a seat), G2 (height), G3 (caption band).

const R = require('./rig2.js');
const G = require('./guards.js');
const PR = require('./props.js');

const SEEN = [];                                                                  // figures drawn this frame, for look.js
const TOUCH = [];                                                                 // cleared by the engine every frame
const BANDS = { medium: [270, 378], mediumClose: [480, 820], wide: [120, 378] };

function figure(ctx, C, t, M, opt = {}) {
  const name = opt.name || C.id, framing = opt.framing || 'medium';
  const S = M(t);
  const A = R.draw(ctx, C, t, M, opt.hooks || {});
  if ((A.pose.sit || 0) > 0.5 && !S.seat) throw new Error(`M8 ${name} at t=${t.toFixed(2)}: sitting with no seat (pass seat: [x, y] in motion)`);
  if (opt.scene) PR.checkFigure(opt.scene, A, opt.heightM || 1.7, name);
  else if (!opt.persp && BANDS[framing]) { const [lo, hi] = BANDS[framing]; if (A.height < lo || A.height > hi) throw new Error(`G2 ${name} (${framing}) at t=${t.toFixed(2)}: figure ${A.height.toFixed(0)} px, needs ${lo}-${hi} (change k, or set framing)`); }
  if (framing === 'close' || framing === 'mediumClose') G.lowGeom(name + ' head', A.head[0] - A.headR, A.head[1] - A.headR, 2 * A.headR, 2 * A.headR);
  else G.lowGeom(name, A.bbox.x, A.bbox.y, A.bbox.w, A.bbox.h);
  SEEN.push({ name, h: A.height, framing, bbox: A.bbox });
  return A;
}
// a contact that must hold (hand on a prop, rake on a counter); tol in px
function touch(name, p, target, tol = 5) { TOUCH.push({ name, p, target, tol }); }
function checkTouches(t) {
  for (const c of TOUCH) {
    if (!c.p.every(Number.isFinite) || !c.target.every(Number.isFinite)) throw new Error(`contact "${c.name}" is not a number at t=${t.toFixed(2)}`);
    const d = Math.hypot(c.p[0] - c.target[0], c.p[1] - c.target[1]);
    if (d > c.tol) throw new Error(`contact "${c.name}" off by ${d.toFixed(1)} px at t=${t.toFixed(2)} (aim from the solved anchor, don't move the target)`);
  }
}

module.exports = { figure, touch, checkTouches, TOUCH, SEEN, R };
