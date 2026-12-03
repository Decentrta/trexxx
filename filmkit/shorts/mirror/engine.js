// ═══════════════════════════════════════════════════════════════════════
// FILMKIT — minimal working engine (replace drawRoom with your worlds)
//
// Contract with story.js / render.js / probe1.js (DO NOT CHANGE):
//   renderFrame(ctx, t, S)   draws one 1920×1080 frame
//   module.exports = { renderFrame, W, H }
//   S._dbg = { t, cam: {cx,cy,z}, hands: {name: {head, neck, hip, handL,
//             handR, footL, footR, kneeL, kneeR}} }  ← probe1.js reads this
//   S._chars = { name: {x, y, pose, ...} }                 ← probe1.js reads this
//
// To build your film: replace drawRoom() with one draw function per world,
// switch them inside drawWorld() using R.scene / R flags, and add any
// overlay functions you need before the captions section.
// ═══════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL,
} = require('./rig.js');

// ── placeholder world: a bare room (desk, chair, window, lamp, door) ──
function drawRoom(ctx, t, S, R, toS, toY, z) {
  // BATHROOM — 2.5D set. Mirror on the back wall (x 810-990, y 480-700).
  // Ratios: character h=300 ≈ 1.7m  →  1m ≈ 176px.
  // Counter top (0.9m) at y≈722, mirror bottom just above it.
  const camX = (S._dbg && S._dbg.cam) ? S._dbg.cam.cx : 900;
  const jL = Math.min(camX - 185, 690), jR = Math.max(camX + 185, 1095);

  // BACK TILED WALL — vertical gradient
  const bwg = ctx.createLinearGradient(0, toY(430), 0, toY(880));
  bwg.addColorStop(0, '#242b37');
  bwg.addColorStop(0.4, '#353f4d');
  bwg.addColorStop(1, '#191f29');
  ctx.fillStyle = bwg;
  ctx.fillRect(toS(450), toY(430), 900 * z, toY(880) - toY(430));

  // tile grout (45px world tiles ≈ 25cm)
  ctx.strokeStyle = 'rgba(13,17,24,0.55)';
  ctx.lineWidth = 1 * z;
  for (let px = 450; px <= 1350; px += 45) {
    ctx.beginPath(); ctx.moveTo(toS(px), toY(430)); ctx.lineTo(toS(px), toY(880)); ctx.stroke();
  }
  for (let py = 430; py <= 880; py += 45) {
    ctx.beginPath(); ctx.moveTo(toS(450), toY(py)); ctx.lineTo(toS(1350), toY(py)); ctx.stroke();
  }

  // ══ CEILING — receding plane with real content, revealed when the
  //    camera tilts up with him (director: "looking up must SHOW it") ══
  {
    const ceY = 268, ceY2 = 430;
    const ceg = ctx.createLinearGradient(0, toY(ceY), 0, toY(ceY2));
    ceg.addColorStop(0, '#11151d');   // far edge (dark, away from light)
    ceg.addColorStop(1, '#2b3341');   // near the light junction
    ctx.fillStyle = ceg;
    ctx.beginPath();
    ctx.moveTo(toS(470), toY(ceY2));
    ctx.lineTo(toS(1330), toY(ceY2));
    ctx.lineTo(toS(1240), toY(ceY));
    ctx.lineTo(toS(560), toY(ceY));
    ctx.closePath();
    ctx.fill();
    // ceiling/wall junction shadow
    const cao = ctx.createLinearGradient(0, toY(ceY2), 0, toY(ceY2) - 22 * z);
    cao.addColorStop(0, 'rgba(0,0,0,0.5)');
    cao.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cao;
    ctx.fillRect(toS(470), toY(ceY2) - 22 * z, 860 * z, 22 * z);
    // flush-mount ceiling light (on) — the room's second source
    ctx.fillStyle = '#4a463e';
    ctx.beginPath(); ctx.ellipse(toS(700), toY(352), 34 * z, 10 * z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,238,190,0.9)';
    ctx.beginPath(); ctx.ellipse(toS(700), toY(354), 27 * z, 6.5 * z, 0, 0, TAU); ctx.fill();
    const cglow = ctx.createRadialGradient(toS(700), toY(354), 4 * z, toS(700), toY(354), 150 * z);
    cglow.addColorStop(0, 'rgba(255,230,170,0.16)');
    cglow.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = cglow;
    ctx.fillRect(toS(700) - 160 * z, toY(354) - 90 * z, 320 * z, 180 * z);
    // water stain (old damage, top right)
    ctx.fillStyle = 'rgba(96,78,52,0.35)';
    ctx.beginPath();
    ctx.ellipse(toS(1090), toY(330), 46 * z, 15 * z, 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(70,56,36,0.4)';
    ctx.beginPath();
    ctx.ellipse(toS(1096), toY(333), 24 * z, 8 * z, 0.1, 0, TAU);
    ctx.fill();
    // air vent (left)
    ctx.fillStyle = '#39424f';
    ctx.fillRect(toS(585), toY(316), 70 * z, 26 * z);
    ctx.strokeStyle = '#1b212b';
    ctx.lineWidth = 2 * z;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(toS(590), toY(321 + k * 6));
      ctx.lineTo(toS(650), toY(321 + k * 6));
      ctx.stroke();
    }
  }

  // SIDE WALLS — receding planes (2.5D box)
  const lwg = ctx.createLinearGradient(toS(jL), 0, 0, 0);
  lwg.addColorStop(0, '#272f3d');
  lwg.addColorStop(1, '#0b0e14');
  ctx.fillStyle = lwg;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(toS(jL), toY(430));
  ctx.lineTo(toS(jL), toY(880));
  ctx.lineTo(0, 1080);
  ctx.closePath();
  ctx.fill();
  const rwg = ctx.createLinearGradient(toS(jR), 0, 1920, 0);
  rwg.addColorStop(0, '#272f3d');
  rwg.addColorStop(1, '#0b0e14');
  ctx.fillStyle = rwg;
  ctx.beginPath();
  ctx.moveTo(1920, 0);
  ctx.lineTo(toS(jR), toY(430));
  ctx.lineTo(toS(jR), toY(880));
  ctx.lineTo(1920, 1080);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,160,190,0.2)';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(jL), toY(430)); ctx.lineTo(toS(jL), toY(880)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(jR), toY(430)); ctx.lineTo(toS(jR), toY(880)); ctx.stroke();

  // AMBIENT OCCLUSION — floor and wall seams
  let ao = ctx.createLinearGradient(0, toY(880), 0, toY(880) - 44 * z);
  ao.addColorStop(0, 'rgba(0,0,0,0.55)');
  ao.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ao;
  ctx.fillRect(toS(450), toY(880) - 44 * z, 900 * z, 44 * z);

  // ══ MIRROR (glass first — the reflection character draws into it later,
  //    then a glass overlay pass finishes it) ══
  // Wide vanity mirror (x 850-1110): he stands at the basin LEFT of its
  // centre, so his reflection appears clearly BESIDE him in the glass —
  // real off-centre bathroom geometry, two readable entities.
  const mX = 840, mY = 480, mW = 280, mH = 220;
  // frame: outer bevel + inner lip
  ctx.fillStyle = '#4d5a6e';
  ctx.fillRect(toS(mX - 8), toY(mY - 8), (mW + 16) * z, (mH + 16) * z);
  ctx.fillStyle = '#333d4c';
  ctx.fillRect(toS(mX - 8), toY(mY - 8), (mW + 16) * z, 3 * z);
  ctx.fillStyle = '#1a202a';
  ctx.fillRect(toS(mX), toY(mY), mW * z, mH * z);
  // glass base gradient
  const gg = ctx.createLinearGradient(0, toY(mY), 0, toY(mY + mH));
  gg.addColorStop(0, '#46525f');
  gg.addColorStop(0.5, '#39434f');
  gg.addColorStop(1, '#2b333e');
  ctx.fillStyle = gg;
  ctx.fillRect(toS(mX), toY(mY), mW * z, mH * z);

  // ══ COUNTER + CABINET (real ratio: top at 0.9m ≈ y 722) ══
  const ctTop = 706, ctBot = 726, cX0 = 724, cX1 = 1130;
  // cabinet front
  const cfg = ctx.createLinearGradient(0, toY(ctBot), 0, toY(880));
  cfg.addColorStop(0, '#2e3641');
  cfg.addColorStop(1, '#1a202a');
  ctx.fillStyle = cfg;
  ctx.fillRect(toS(cX0), toY(ctBot), (cX1 - cX0) * z, (880 - ctBot) * z);
  // cabinet door seam + handles
  ctx.strokeStyle = '#141922';
  ctx.lineWidth = 1.5 * z;
  ctx.beginPath(); ctx.moveTo(toS(885), toY(ctBot + 4)); ctx.lineTo(toS(885), toY(876)); ctx.stroke();
  ctx.fillStyle = '#5a6575';
  ctx.fillRect(toS(859), toY(786), 14 * z, 3 * z);
  ctx.fillRect(toS(897), toY(786), 14 * z, 3 * z);
  // countertop slab (slight overhang)
  const ctg = ctx.createLinearGradient(0, toY(ctTop), 0, toY(ctBot));
  ctg.addColorStop(0, '#556174');
  ctg.addColorStop(1, '#37414f');
  ctx.fillStyle = ctg;
  ctx.fillRect(toS(cX0 - 6), toY(ctTop), (cX1 - cX0 + 12) * z, (ctBot - ctTop) * z);
  ctx.fillStyle = 'rgba(215,230,245,0.25)';
  ctx.fillRect(toS(cX0 - 6), toY(ctTop), (cX1 - cX0 + 12) * z, 1.5 * z);

  // SINK BASIN inset (x 830-940) — centred under the hero at x=885
  ctx.fillStyle = '#1f252e';
  ctx.beginPath();
  ctx.ellipse(toS(885), toY(716), 52 * z, 9 * z, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,205,225,0.3)';
  ctx.lineWidth = 1.5 * z;
  ctx.beginPath();
  ctx.ellipse(toS(885), toY(715), 52 * z, 9 * z, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // drain
  ctx.fillStyle = '#10141a';
  ctx.beginPath(); ctx.arc(toS(885), toY(717), 3 * z, 0, TAU); ctx.fill();

  // FAUCET (behind basin, x=905) — brushed metal
  const met = ctx.createLinearGradient(0, 0, 10 * z, 0);
  met.addColorStop(0, '#78828f');
  met.addColorStop(0.5, '#a7b1bd');
  met.addColorStop(1, '#5d6773');
  ctx.fillStyle = met;
  ctx.fillRect(toS(893), toY(708), 24 * z, 6 * z);          // base plate
  ctx.fillRect(toS(901), toY(648), 8 * z, 62 * z);          // riser
  ctx.strokeStyle = '#98a2ae';
  ctx.lineWidth = 7 * z;
  ctx.lineCap = 'round';
  ctx.beginPath();                                          // spout curve
  ctx.moveTo(toS(905), toY(652));
  ctx.quadraticCurveTo(toS(905), toY(640), toS(890), toY(642));
  ctx.lineTo(toS(888), toY(652));
  ctx.stroke();
  ctx.lineCap = 'butt';
  // highlight on riser
  ctx.fillStyle = 'rgba(230,240,250,0.35)';
  ctx.fillRect(toS(902.5), toY(650), 1.5 * z, 58 * z);
  // handle lever (hero turns this)
  ctx.strokeStyle = '#8b95a3';
  ctx.lineWidth = 5 * z;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(toS(909), toY(662));
  ctx.lineTo(toS(929), toY(650));
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#c23b31';
  ctx.beginPath(); ctx.arc(toS(929), toY(650), 3.5 * z, 0, TAU); ctx.fill(); // hot dot

  // WATER — stream + splash + ripples when the tap is on
  if ((R.water || 0) > 0.5) {
    const wx0 = toS(888), wy0 = toY(654), wy1 = toY(714);
    const wob = Math.sin(t * 21) * 1.2 * z;
    ctx.strokeStyle = 'rgba(160,205,230,0.32)';
    ctx.lineWidth = 4.5 * z;
    ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.lineTo(wx0 + wob, wy1); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,235,250,0.6)';
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.lineTo(wx0 + wob, wy1); ctx.stroke();
    // splash droplets
    const rndW = mulberry32(Math.floor(t * 30) * 7 + 3);
    ctx.fillStyle = 'rgba(205,235,250,0.55)';
    for (let i = 0; i < 4; i++) {
      const dx = (rndW() - 0.5) * 26 * z, dy = rndW() * 7 * z;
      ctx.beginPath(); ctx.arc(wx0 + dx, wy1 - dy, 1.4 * z, 0, TAU); ctx.fill();
    }
    // expanding ripples in the basin
    for (let k = 0; k < 2; k++) {
      const rp = ((t * 1.6 + k * 0.5) % 1);
      ctx.strokeStyle = `rgba(190,220,240,${0.3 * (1 - rp)})`;
      ctx.lineWidth = 1 * z;
      ctx.beginPath();
      ctx.ellipse(toS(888) + wob, toY(715), (4 + rp * 26) * z, (1 + rp * 4) * z, 0, 0, TAU);
      ctx.stroke();
    }
  }

  // LIGHT BAR above the mirror + warm glow + counter pool
  const lbY = 452, lbX = 980;   // centred over the wide vanity mirror
  ctx.fillStyle = '#3d3831';
  ctx.fillRect(toS(lbX - 140), toY(lbY - 5), 280 * z, 9 * z);
  const lg = ctx.createRadialGradient(toS(lbX), toY(lbY), 6 * z, toS(lbX), toY(lbY), 400 * z);
  lg.addColorStop(0, 'rgba(255,232,175,0.30)');
  lg.addColorStop(0.45, 'rgba(255,222,150,0.10)');
  lg.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.fillStyle = 'rgba(255,240,205,0.8)';
  ctx.fillRect(toS(lbX - 130), toY(lbY + 2), 260 * z, 2.5 * z);
  // pool on the countertop
  const pool = ctx.createRadialGradient(toS(lbX), toY(712), 4 * z, toS(lbX), toY(712), 170 * z);
  pool.addColorStop(0, 'rgba(255,222,150,0.14)');
  pool.addColorStop(1, 'rgba(255,222,150,0)');
  ctx.save();
  ctx.translate(toS(lbX), toY(712)); ctx.scale(1, 0.22); ctx.translate(-toS(lbX), -toY(712));
  ctx.fillStyle = pool;
  ctx.fillRect(toS(lbX) - 180 * z, toY(712) - 180 * z, 360 * z, 360 * z);
  ctx.restore();

  // ══ SMALL OBJECTS (real scale) ══
  // soap pump bottle (left of basin)
  const bsg = ctx.createLinearGradient(toS(766), 0, toS(788), 0);
  bsg.addColorStop(0, '#8d887c');
  bsg.addColorStop(0.5, '#c4bfb2');
  bsg.addColorStop(1, '#77726a');
  ctx.fillStyle = bsg;
  ctx.fillRect(toS(766), toY(664), 22 * z, 42 * z);
  ctx.fillStyle = '#3a4149';
  ctx.fillRect(toS(772), toY(656), 10 * z, 8 * z);
  ctx.fillRect(toS(772), toY(652), 16 * z, 4 * z);
  // toothbrush cup (right of basin)
  const cpg = ctx.createLinearGradient(toS(1012), 0, toS(1034), 0);
  cpg.addColorStop(0, '#252c36');
  cpg.addColorStop(0.5, '#414b59');
  cpg.addColorStop(1, '#20262f');
  ctx.fillStyle = cpg;
  ctx.fillRect(toS(1012), toY(668), 22 * z, 38 * z);
  ctx.strokeStyle = '#7d8896';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(1020), toY(668)); ctx.lineTo(toS(1034), toY(640)); ctx.stroke(); // brush handle
  ctx.fillStyle = '#3fae9c';
  ctx.fillRect(toS(1032), toY(636), 6 * z, 8 * z);
  // towel on a ring (right wall)
  ctx.strokeStyle = '#4d5a6e';
  ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.ellipse(toS(1160), toY(596), 16 * z, 5 * z, 0, 0, TAU); ctx.stroke();
  const twg = ctx.createLinearGradient(0, toY(598), 0, toY(700));
  twg.addColorStop(0, '#5d6a78');
  twg.addColorStop(1, '#3c4653');
  ctx.fillStyle = twg;
  ctx.fillRect(toS(1108), toY(598), 24 * z, 100 * z);
  ctx.strokeStyle = 'rgba(20,26,34,0.5)';
  ctx.lineWidth = 1 * z;
  for (let k = 1; k < 3; k++) {
    ctx.beginPath(); ctx.moveTo(toS(1108 + k * 8), toY(602)); ctx.lineTo(toS(1108 + k * 8), toY(696)); ctx.stroke();
  }

  // CHARACTER SHADOW — two-layer
  if (S._chars && S._chars.hero) {
    const ch = S._chars.hero;
    const cal = (ch.alpha === undefined) ? 1 : ch.alpha;
    ctx.fillStyle = `rgba(0,0,0,${0.26 * cal})`;
    ctx.beginPath();
    ctx.ellipse(toS(ch.x + 10), toY(878), 46 * z, 8 * z, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(0,0,0,${0.38 * cal})`;
    ctx.beginPath();
    ctx.ellipse(toS(ch.x + 6), toY(879), 22 * z, 4.5 * z, 0, 0, TAU);
    ctx.fill();
  }
}
// ── generic handheld-prop helper (uses the rig's hand debug points) ──
function drawProps(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.hero : null;
  const hv = S._dbg && S._dbg.hands ? S._dbg.hands.hero : null;
  // ── face-wash splash: droplets kick up while his hands are at his face ──
  if (v && hv && (v.alpha || 0) > 0.05 && v.pose && v.pose.name === 'hands') {
    const hxp = toS(v.x + hv.head[0]), hyp = toY(v.y + hv.head[1]);
    const rndS = mulberry32(Math.floor(t * 30) * 13 + 5);
    ctx.fillStyle = 'rgba(205,235,250,0.7)';
    for (let i = 0; i < 7; i++) {
      const a = -0.4 - rndS() * 2.2;
      const d0 = (30 + rndS() * 26) * z;
      const dx = hxp + Math.cos(a) * d0;
      const dy = hyp + Math.sin(a) * d0 * 0.5 + 8 * z;
      ctx.beginPath(); ctx.arc(dx, dy, (1 + rndS() * 1.8) * z, 0, TAU); ctx.fill();
    }
  }
  // ── drips from the chin after washing (he didn't dry his face) ──
  if (v && hv && (v.alpha || 0) > 0.05 && t > 12.4 && t < 16.5) {
    const hxp = toS(v.x + hv.head[0]), hyp = toY(v.y + hv.head[1]);
    const fall = ((t - 12.4) % 0.55) / 0.55;
    ctx.strokeStyle = 'rgba(190,225,245,0.6)';
    ctx.lineWidth = 1.6 * z;
    for (const off of [-0.25, 0.1, 0.3]) {
      const dy = hyp + (28 + fall * 46) * z;
      ctx.beginPath();
      ctx.moveTo(hxp + off * 60 * z, dy - 5 * z);
      ctx.lineTo(hxp + off * 60 * z, dy);
      ctx.stroke();
    }
  }
  if (!v || !hv || (v.alpha || 0) < 0.05 || !(R.gear > 0.5)) return;
  const rx = toS(v.x + hv.handR[0]), ry = toY(v.y + hv.handR[1]);
  // 2.5D flashlight: gradient cylinder + head ring + warm lens glow + grip rings
  const fg = ctx.createLinearGradient(rx - 5 * z, 0, rx + 5 * z, 0);
  fg.addColorStop(0, '#161a21');
  fg.addColorStop(0.4, '#3f4754');
  fg.addColorStop(1, '#1f242c');
  ctx.fillStyle = fg;
  ctx.fillRect(rx - 5 * z, ry, 10 * z, 26 * z);
  ctx.fillStyle = '#4c5668';
  ctx.fillRect(rx - 6.5 * z, ry - 3 * z, 13 * z, 5 * z);
  const lens = ctx.createRadialGradient(rx, ry - 3 * z, 0.5 * z, rx, ry - 3 * z, 13 * z);
  lens.addColorStop(0, 'rgba(255,228,165,0.95)');
  lens.addColorStop(0.3, 'rgba(255,212,135,0.4)');
  lens.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(rx, ry - 3 * z, 13 * z, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1 * z;
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(rx - 5 * z, ry + k * 6 * z);
    ctx.lineTo(rx + 5 * z, ry + k * 6 * z);
    ctx.stroke();
  }
}

// ── 2.5D clothes & accessories ──
// Overlays anchored to the rig's debug joints (head/neck/hip/hands/feet),
// so they follow every pose automatically. Shaded with the scene's light
// (ceiling lamp above, slightly to the character's right).
function drawAccessories(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.hero : null;
  const hv = (S._dbg && S._dbg.hands) ? S._dbg.hands.hero : null;
  if (!v || !hv || (v.alpha || 0) < 0.05) return;
  const P = (p) => [toS(v.x + p[0]), toY(v.y + p[1])];
  const [nx, ny] = P(hv.neck), [hx, hy] = P(hv.hip), [bx, by] = P(hv.head);
  ctx.save();
  ctx.globalAlpha = Math.min(1, v.alpha);

  // JACKET — tapered torso shell, lamp-side rim light, hem shadow, zip, collar
  {
    const sw = 17 * z, hw = 15 * z, midY = ny + (hy - ny) * 0.5;
    const jg = ctx.createLinearGradient(nx - sw, 0, nx + sw, 0);
    jg.addColorStop(0, '#1f2530');
    jg.addColorStop(0.55, '#39414f');
    jg.addColorStop(0.82, '#4d5666');
    jg.addColorStop(1, '#2b323e');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.moveTo(nx - sw, ny + 8 * z);
    ctx.quadraticCurveTo(nx - sw - 3 * z, midY, hx - hw, hy - 4 * z);
    ctx.lineTo(hx + hw, hy - 4 * z);
    ctx.quadraticCurveTo(nx + sw + 3 * z, midY, nx + sw, ny + 8 * z);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(hx - hw, hy - 6 * z, hw * 2, 3 * z);
    ctx.strokeStyle = 'rgba(150,165,190,0.5)';
    ctx.lineWidth = 1.2 * z;
    ctx.beginPath(); ctx.moveTo(nx, ny + 9 * z); ctx.lineTo(hx, hy - 6 * z); ctx.stroke();
    ctx.fillStyle = '#2a303c';
    ctx.beginPath();
    ctx.moveTo(nx - 9 * z, ny - 2 * z);
    ctx.lineTo(nx, ny + 9 * z);
    ctx.lineTo(nx + 9 * z, ny - 2 * z);
    ctx.closePath();
    ctx.fill();
  }

  // SCARF — deep-red wrap + hanging tail (accent tied to the indicator red)
  {
    const scy = ny - 2 * z;
    const sg2 = ctx.createLinearGradient(nx, scy - 8 * z, nx, scy + 30 * z);
    sg2.addColorStop(0, '#8c3a34');
    sg2.addColorStop(1, '#5e2723');
    ctx.fillStyle = sg2;
    ctx.beginPath();
    ctx.ellipse(nx, scy, 13 * z, 7 * z, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(nx - 10 * z, scy + 2 * z);
    ctx.lineTo(nx - 3 * z, scy + 2 * z);
    ctx.lineTo(nx - 6 * z, scy + 30 * z);
    ctx.lineTo(nx - 13 * z, scy + 27 * z);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1 * z;
    ctx.beginPath(); ctx.moveTo(nx - 11 * z, scy + 14 * z); ctx.lineTo(nx - 5 * z, scy + 16 * z); ctx.stroke();
  }

  // BEANIE — dome + fold band on the head debug point
  {
    const r = 42 * z;
    ctx.fillStyle = '#343b48';
    ctx.beginPath(); ctx.arc(bx, by - 2 * z, r, Math.PI, 0); ctx.closePath(); ctx.fill();
    const bgd = ctx.createLinearGradient(bx - r, 0, bx + r, 0);
    bgd.addColorStop(0, 'rgba(0,0,0,0.30)');
    bgd.addColorStop(0.7, 'rgba(0,0,0,0)');
    bgd.addColorStop(1, 'rgba(190,205,230,0.22)');
    ctx.fillStyle = bgd;
    ctx.beginPath(); ctx.arc(bx, by - 2 * z, r, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#282e39';
    ctx.fillRect(bx - r, by - 12 * z, r * 2, 11 * z);
    ctx.fillStyle = 'rgba(190,205,230,0.18)';
    ctx.fillRect(bx - r, by - 12 * z, r * 2, 2.2 * z);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(bx - r, by - 1 * z, r * 2, 4 * z);
  }

  // GLOVES — shaded mitts with specular, on both hand points
  for (const k of ['handL', 'handR']) {
    const [gx, gy] = P(hv[k]);
    const g = ctx.createRadialGradient(gx - 2.5 * z, gy - 2.5 * z, 1 * z, gx, gy, 9 * z);
    g.addColorStop(0, '#f4f0e4');
    g.addColorStop(0.7, '#d8d2c0');
    g.addColorStop(1, '#a8a190');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(gx, gy, 8.5 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(gx - 2.5 * z, gy - 3 * z, 1.6 * z, 0, TAU); ctx.fill();
  }

  // SHOES — dark leather with sole line + toe highlight
  for (const k of ['footL', 'footR']) {
    const [fx2, fy2] = P(hv[k]);
    ctx.fillStyle = '#20242c';
    ctx.beginPath(); ctx.ellipse(fx2 + 4 * z, fy2 - 1 * z, 13 * z, 5.5 * z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#12151b';
    ctx.beginPath(); ctx.ellipse(fx2 + 4 * z, fy2 + 2.5 * z, 13 * z, 2.2 * z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(200,215,235,0.30)';
    ctx.beginPath(); ctx.ellipse(fx2 + 8 * z, fy2 - 3 * z, 4 * z, 1.6 * z, -0.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawForeground(ctx, t) {
  // Dust motes drifting PAST the camera (parallax faster than the set)
  const rnd2 = mulberry32(777);
  ctx.fillStyle = 'rgba(205,220,240,0.14)';
  for (let i = 0; i < 30; i++) {
    const bx = rnd2() * 1920, by0 = rnd2() * 1080;
    const sp = 10 + rnd2() * 26;
    const par = 1.3 + rnd2() * 1.7;
    const y = (by0 + t * sp) % 1080;
    const x = (bx + t * sp * par * 0.45) % 1920;
    ctx.beginPath();
    ctx.arc(x, y, (1 + rnd2() * 2.2) * 1.5, 0, TAU);
    ctx.fill();
  }
}

// ── world switch + camera + character drawing ──
function drawWorld(ctx, t, S, R) {
  const shots = S.shots;
  let cam = { cx: shots[0][1], cy: shots[0][2], z: shots[0][3] };
  for (let i = 0; i < shots.length; i++) {
    if (t >= shots[i][0]) {
      const drift = 8 * i, zg = 1 + 0.012 * i;
      cam = { cx: shots[i][1] + drift, cy: shots[i][2], z: shots[i][3] * zg };
    }
  }
  S._dbg.cam = cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  drawRoom(ctx, t, S, R, toS, toY, cam.z);

  const names = Object.keys(S.chars);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PAL[c.pal] || PAL.hero;
    ctx.save();
    if (c.clip) {  // clip in screen space BEFORE transforming (mirror glass)
      ctx.beginPath();
      ctx.rect(toS(c.clip[0]), toY(c.clip[1]), c.clip[2] * cam.z, c.clip[3] * cam.z);
      ctx.clip();
    }
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    if (c.flip) ctx.scale(-1, 1);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }
  drawMirrorGlass(ctx, t, S, R, toS, toY, cam.z);
  if (R.clothes > 0.5) drawAccessories(ctx, t, S, R, toS, toY, cam.z);
  drawProps(ctx, t, S, R, toS, toY, cam.z);
}

// ── mirror glass overlay: cool tint + sheen + inner edge shading ──
// (drawn AFTER the reflection character so it reads as behind glass)
function drawMirrorGlass(ctx, t, S, R, toS, toY, z) {
  const mX = 840, mY = 480, mW = 280, mH = 220;
  ctx.save();
  ctx.beginPath();
  ctx.rect(toS(mX), toY(mY), mW * z, mH * z);
  ctx.clip();
  ctx.fillStyle = 'rgba(150,195,225,0.10)';
  ctx.fillRect(toS(mX), toY(mY), mW * z, mH * z);
  // diagonal sheen stripe
  ctx.fillStyle = 'rgba(205,230,250,0.06)';
  ctx.beginPath();
  ctx.moveTo(toS(mX + 36), toY(mY));
  ctx.lineTo(toS(mX + 74), toY(mY));
  ctx.lineTo(toS(mX + 18), toY(mY + mH));
  ctx.lineTo(toS(mX - 20), toY(mY + mH));
  ctx.closePath();
  ctx.fill();
  // inner edge shading
  const eg = ctx.createLinearGradient(toS(mX), 0, toS(mX) + 14 * z, 0);
  eg.addColorStop(0, 'rgba(5,8,12,0.5)');
  eg.addColorStop(1, 'rgba(5,8,12,0)');
  ctx.fillStyle = eg;
  ctx.fillRect(toS(mX), toY(mY), 14 * z, mH * z);
  const eg2 = ctx.createLinearGradient(toS(mX + mW), 0, toS(mX + mW) - 14 * z, 0);
  eg2.addColorStop(0, 'rgba(5,8,12,0.5)');
  eg2.addColorStop(1, 'rgba(5,8,12,0)');
  ctx.fillStyle = eg2;
  ctx.fillRect(toS(mX + mW) - 14 * z, toY(mY), 14 * z, mH * z);
  ctx.restore();
}

// ── frame composer ──
function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = { scene: kfStep(S.scene, t, 0) };
  for (const key of Object.keys(S.flags || {})) R[key] = kfVal(S.flags[key], t, 0);

  const chars = {};
  for (const name of Object.keys(S.chars)) {
    const c = S.chars[name];
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    // lag: this character lives in the past (the mirror reflection)
    const lt = c.lag ? t - kfVal(c.lag, t) : t;
    const x0 = kfValSmooth(c.xk, lt, c.x0 || 0);
    const x = (c.mirrorX != null) ? 2 * c.mirrorX - x0 : x0;
    const y = kfValSmooth(c.yk, lt, c.yk ? c.yk[0][1] : GY);
    const px0 = kfValSmooth(c.xk, lt - 0.05, x0);
    const px = (c.mirrorX != null) ? 2 * c.mirrorX - px0 : px0;
    const py = kfValSmooth(c.yk, lt - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = require('./rig.js').gaitPhase(c, S.duration, S.fps || 30);
    chars[name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: require('./rig.js').gaitPhAt(c._gp, lt),
      pose: poseAt(c.kfs, lt),
      acc: c.acc, pal: c.pal || 'hero',
      noStep: !!c.noStep,
      flip: !!c.flip, clip: c.clip || null,
      tremble: kfVal(c.tremble, lt, 0),
      sweat: kfVal(c.sweat, lt, 0),
      // horror reveal — the reflection stops pretending (evaluated in the
      // present, NOT the lagged past: the change is supernatural)
      horror: (c.mirrorX != null && R.horror != null) ? R.horror : 0,   // R.* flags are already evaluated values
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  // grade (dark, cold — tune per film)
  ctx.fillStyle = 'rgba(5,8,14,0.16)'; ctx.fillRect(0, 0, W, H);
  // grain
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(210,225,235,0.04)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  // vignette
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,6,0.52)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  // fx
  for (const f of S.fx || []) {
    if (f.type === 'glitch' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d, amt = Math.sin(Math.PI * p);
      const g2 = mulberry32(Math.floor(t * 60) * 17 + 3);
      const n = Math.round(4 + 8 * amt);
      for (let i = 0; i < n; i++) {
        const sy = g2() * H, sh2 = 8 + g2() * 42, off = (g2() - 0.5) * 90 * amt;
        try {
          const img = ctx.getImageData(0, sy, W, Math.min(sh2, H - sy));
          ctx.putImageData(img, off, sy);
        } catch (e) {}
      }
      ctx.fillStyle = `rgba(150,200,160,${0.05 * amt})`; ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,250,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  drawForeground(ctx, t);
  // captions: [t, txt, d, col]
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      // shrink-to-fit: the vertical crop is only 608 master px wide, so the
      // caption (plus its 26px box padding) must stay under ~550px
      let fs = 40;
      ctx.font = 'bold ' + fs + 'px Arial';
      while (fs > 24 && ctx.measureText(c.txt).width > 545) { fs -= 2; ctx.font = 'bold ' + fs + 'px Arial'; }
      const tw = ctx.measureText(c.txt).width;
      // backing box so text survives daylight phones; sits at the TOP, off the body
      ctx.globalAlpha = a * 0.72;
      ctx.fillStyle = 'rgba(4,6,10,0.78)';
      ctx.fillRect(960 - tw / 2 - 26, 96, tw + 52, 64);
      ctx.globalAlpha = a * 0.98;
      ctx.fillStyle = c.col || '#e8e4d6';
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
      ctx.fillText(c.txt, 960, 142);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  // chapter cards: {t, txt, sub, d, red, noHead}
  for (const ch0 of S.chapters || []) {
    const ch = Array.isArray(ch0) ? { t: ch0[0], txt: ch0[1], sub: ch0[2], d: ch0[3], red: ch0[4], noHead: ch0[5] } : ch0;
    if (t >= ch.t && t < ch.t + (ch.d || 3.4)) {
      const p = clamp((t - ch.t) / 0.5, 0, 1);
      const out = clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1);
      ctx.fillStyle = ch.noHead ? `rgba(2,3,4,${0.94 * Math.min(1, p * 1.6) * out})` : `rgba(2,3,4,${0.55 * p * out})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = p;
      let fs = ch.noHead ? 62 : 46;
      ctx.font = `bold ${fs}px Arial`;
      while (fs > 24 && ctx.measureText(ch.txt).width > W * 0.86) { fs -= 3; ctx.font = `bold ${fs}px Arial`; }
      ctx.fillStyle = ch.red ? '#d93434' : '#e5e0d1';
      ctx.fillText(ch.txt, 960, ch.noHead ? 512 : 470);
      if (ch.sub) {
        let fs2 = 27;
        ctx.font = `${fs2}px Arial`;
        while (fs2 > 15 && ctx.measureText(ch.sub).width > W * 0.86) { fs2 -= 2; ctx.font = `${fs2}px Arial`; }
        ctx.fillStyle = '#8d968f';
        ctx.fillText(ch.sub, 960, ch.noHead ? 568 : 522);
      }
      ctx.globalAlpha = 1;
    }
  }
  // iris
  for (const f of S.fx || []) {
    if (f.type === 'iris' && t >= f.t && t < f.t + f.d) {
      const p = f.close ? clamp((t - f.t) / f.d, 0, 1) : 1 - clamp((t - f.t) / f.d, 0, 1);
      const rr2 = p * 1300;
      ctx.fillStyle = '#020304';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(960, 540, Math.max(1, rr2), 0, TAU, true);
      ctx.fill('evenodd');
    }
  }
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
