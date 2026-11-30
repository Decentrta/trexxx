// ═══════════════════════════════════════════════════════════════════════════
// THE CULVERT MIMIC — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
//   One world: the culvert. Outside dusk/day grass + concrete headwall with
//   the pipe mouth (x -600..780), interior brick tunnel with a ledge and a
//   water gutter (780..2500), and the round chamber (2500..3400) with the
//   table, the sitting one, the caged bulb and the drain. The hero's phone
//   flashlight is an emissive cone glued to the rig hand point; the bulb,
//   the table phone glow, the water glints, the drips and the mimic's face
//   all draw AFTER the darkness grade so they burn through.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL, P,
} = require('./rig.js');

// ── type system: uppercase + letter-tracking (suspense captions/cards) ──
function trackedWidth(ctx, txt, tr) {
  const chars = [...txt];
  return chars.reduce((s, ch) => s + ctx.measureText(ch).width, 0) + tr * Math.max(0, chars.length - 1);
}
function tracked(ctx, txt, x, y, tr) {
  const chars = [...txt];
  let cx = x - trackedWidth(ctx, txt, tr) / 2;
  const prev = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + tr;
  }
  ctx.textAlign = prev;
}

// ── world constants (true scale: 300 px ≈ 1.8 m) ──
const OUT_X1 = 780;                     // outside world ends at the headwall
const X2 = 3400;                        // interior world end
const PIPE = { cx: 640, cy: 640, r: 205 }; // the pipe mouth
const WALL_BASE = 858;                  // water gutter top at the wall base
const WATER_Y = 874;                    // water surface in the gutter
const TABLE = { x0: 2915, x1: 3085, top: 748 };
const CORPSE_X = 3020;                  // the sitting one, behind the table
const BULB = { x: 2895, y: 545 };
const DRAIN = { x: 2745, y: 872, r: 26 };
const GRAF = { x0: 1440, x1: 1700 };    // graffiti patch
const PRINTS = { x0: 1840, x1: 2010 };  // the handprints
const ALCOVE = { x0: 2130, x1: 2210, top: 640 };
const CHAMBER_X = 2500;

const UI = [
  'REC 00:00 · COSTUME NIGHT',
  'REC 14:03 · VIEWS: 412',
  'VIEWS: 1.2M · COMMENTS OPEN',
  'VIEWS: 4.7M · "WAIT — WHO IS THAT BEHIND YOU?"',
  'VIEWS: 4.7M · LIVE',
];

// fade helper for step flags (inserts, hook): ramps at both ends of a segment
function segAlpha(kfs, t, fade = 0.35) {
  let t0 = -1e9, t1 = 1e9, v = 0;
  for (let i = 0; i < kfs.length; i++) {
    if (t >= kfs[i][0]) { t0 = kfs[i][0]; v = kfs[i][1]; t1 = i + 1 < kfs.length ? kfs[i + 1][0] : 1e9; }
  }
  if (!v) return 0;
  return clamp(Math.min((t - t0) / fade, (t1 - t) / fade, 1), 0, 1);
}

// ── costume / creature overlays (drawn in the rig's local transform) ──
// the homemade costume: a bucket-bucket mask + tarp shawl over the body
function drawCostume(ctx, dbg) {
  const s = dbg.s, hd = dbg.head, r = 32 * s;
  // tarp shawl (triangle from the shoulders down past the hip)
  ctx.fillStyle = 'rgba(52,58,50,0.92)';
  ctx.beginPath();
  ctx.moveTo(-16 * s, dbg.neck[1] - 2 * s);
  ctx.lineTo(16 * s, dbg.neck[1] - 2 * s);
  ctx.lineTo(24 * s, dbg.hip[1] + 26 * s);
  ctx.lineTo(-24 * s, dbg.hip[1] + 26 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,34,29,0.9)';
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();
  // bucket mask over the head
  ctx.fillStyle = '#4b5148';
  ctx.beginPath(); ctx.arc(hd[0], hd[1], r * 1.1, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#23271f'; ctx.lineWidth = 2.2 * s;
  ctx.stroke();
  ctx.fillStyle = '#0a0c0a';
  ctx.beginPath(); ctx.arc(hd[0] - r * 0.34, hd[1] - r * 0.08, r * 0.14, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(hd[0] + r * 0.34, hd[1] - r * 0.08, r * 0.14, 0, TAU); ctx.fill();
  // a crude scratched mouth
  ctx.strokeStyle = '#0a0c0a'; ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(hd[0] - r * 0.3, hd[1] + r * 0.5);
  ctx.lineTo(hd[0] + r * 0.3, hd[1] + r * 0.5);
  ctx.stroke();
}

// the real one: a wide pale smile and hollow eyes (until it wears his face)
function drawMimic(ctx, dbg, swapped) {
  if (swapped) return;
  const s = dbg.s, hd = dbg.head, r = 32 * s;
  ctx.strokeStyle = 'rgba(196,204,192,0.95)';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(hd[0] - r * 0.52, hd[1] + r * 0.3);
  ctx.quadraticCurveTo(hd[0], hd[1] + r * 0.78, hd[0] + r * 0.52, hd[1] + r * 0.3);
  ctx.stroke();
  ctx.fillStyle = '#04060a';
  ctx.beginPath(); ctx.arc(hd[0] - r * 0.34, hd[1] - r * 0.1, r * 0.16, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(hd[0] + r * 0.34, hd[1] - r * 0.1, r * 0.16, 0, TAU); ctx.fill();
}

// the one at the table (world-drawn, static, decades kept): seated + costume
function drawCorpse(ctx, toS, toY, z, t) {
  ctx.save();
  ctx.translate(toS(CORPSE_X), toY(GY));
  ctx.scale(z, z);
  ctx.scale(-1, 1); // faces left, toward whoever comes in
  const st = { h: 272, speed: 0, vx: 0, seed: 77, tremble: 0, sweat: 0 };
  const dbg = drawStick(ctx, st, P.sit, PAL.drowned, t);
  drawCostume(ctx, dbg);
  // the kept phone on the table edge in front of it
  ctx.restore();
}

// ── outside: grass, headwall, the pipe mouth ──
function drawOutside(ctx, t, S, R, toS, toY, z) {
  const day = R.day > 0.5;
  const sky = day ? '#b9c3c9' : '#11141f';
  const skyTop = ctx.createLinearGradient(0, toY(880) - 900 * z, 0, toY(880));
  if (day) { skyTop.addColorStop(0, '#9fb3bd'); skyTop.addColorStop(1, '#cdd6d2'); }
  else { skyTop.addColorStop(0, '#070a12'); skyTop.addColorStop(1, '#1a2030'); }
  ctx.fillStyle = skyTop;
  ctx.fillRect(-2000, -2000, OUT_X1 + 2000 + 2000, 880 + 2000 + toY(0));
  // ground / grass
  ctx.fillStyle = day ? '#3e4a3a' : '#131a14';
  ctx.fillRect(-2000, toY(GY), OUT_X1 + 2000 + 2000, 3000);
  ctx.strokeStyle = day ? 'rgba(84,102,74,0.8)' : 'rgba(40,54,38,0.8)';
  ctx.lineWidth = Math.max(1, 2 * z);
  const rg = mulberry32(4242);
  for (let i = 0; i < 90; i++) {
    const gx = -600 + rg() * 1300, gy = GY + rg() * 46;
    if (toS(gx) < -40 || toS(gx) > W + 40) continue;
    ctx.beginPath();
    ctx.moveTo(toS(gx), toY(gy));
    ctx.lineTo(toS(gx) + (rg() - 0.5) * 5 * z, toY(gy) - (5 + rg() * 8) * z);
    ctx.stroke();
  }
  // chain-link fence to the left
  ctx.strokeStyle = 'rgba(90,98,96,0.55)';
  for (const fx of [-40, 180]) {
    ctx.beginPath(); ctx.moveTo(toS(fx), toY(GY)); ctx.lineTo(toS(fx), toY(GY - 170)); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(toS(-40), toY(GY - 168)); ctx.lineTo(toS(180), toY(GY - 168)); ctx.stroke();
  // the concrete headwall
  ctx.fillStyle = day ? '#6f7370' : '#2c302f';
  ctx.fillRect(toS(560), toY(430), (720 - 560) * z, (880 - 430) * z + 3000);
  ctx.fillStyle = day ? '#7c807c' : '#343836';
  ctx.fillRect(toS(560), toY(430), (720 - 560) * z, 14 * z);
  // the pipe mouth — a dark circle that always reads as an open throat
  const px = toS(PIPE.cx), py = toY(PIPE.cy), pr = PIPE.r * z;
  ctx.fillStyle = day ? '#8a8e88' : '#3a3e3b';
  ctx.beginPath(); ctx.arc(px, py, pr + 16 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = '#05070a';
  ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
  // rust streaks under the mouth
  ctx.strokeStyle = 'rgba(88,62,40,0.5)';
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.65 + i * 0.09);
    const sx = px + Math.cos(a) * pr, sy = py + Math.sin(a) * pr;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 2 * z, sy + (30 + i * 9) * z); ctx.stroke();
  }
  // the warning sign on the headwall
  ctx.fillStyle = '#8f8a6a';
  ctx.fillRect(toS(585), toY(700), 34 * z, 26 * z);
  ctx.strokeStyle = '#1c1a12'; ctx.lineWidth = Math.max(1, 2 * z);
  ctx.strokeRect(toS(585), toY(700), 34 * z, 26 * z);
  // a puddle reflecting the mouth
  ctx.fillStyle = day ? 'rgba(150,165,170,0.35)' : 'rgba(90,110,130,0.14)';
  ctx.beginPath(); ctx.ellipse(toS(470), toY(912), 90 * z, 9 * z, 0, 0, TAU); ctx.fill();
}

// ── interior: brick tunnel + chamber ──
function ceilY(x) {
  if (x < CHAMBER_X) return 512 - 34 * Math.sin(Math.PI * (x - OUT_X1) / (CHAMBER_X - OUT_X1));
  return 452 - 64 * Math.sin(Math.PI * (x - CHAMBER_X) / (X2 - CHAMBER_X));
}
function drawSewer(ctx, t, S, R, toS, toY, z) {
  const sxA = Math.max(OUT_X1, Math.floor((camLeftX(toS, toY, z)) / 40) * 40);
  const sxB = Math.min(X2, Math.ceil(camRightX(toS, toY, z) / 40) * 40) + 40;
  if (sxB <= OUT_X1) return;
  // wall
  ctx.fillStyle = '#0b0d10';
  ctx.fillRect(toS(sxA), toY(ceilY(sxA)), (sxB - sxA) * z, (GY - 440) * z + 3000);
  // brick courses
  ctx.strokeStyle = 'rgba(58,66,64,0.32)';
  ctx.lineWidth = Math.max(1, 1.6 * z);
  for (let by = 470; by < 880; by += 38) {
    ctx.beginPath(); ctx.moveTo(toS(sxA), toY(by)); ctx.lineTo(toS(sxB), toY(by)); ctx.stroke();
    const off = (by / 38) % 2 ? 0 : 20;
    for (let bx = sxA + off; bx < sxB; bx += 40) {
      ctx.beginPath(); ctx.moveTo(toS(bx), toY(by)); ctx.lineTo(toS(bx), toY(Math.min(880, by + 38))); ctx.stroke();
    }
  }
  // the light at the end of the tunnel (seen from inside) — drawn as world light
  // so characters entering the mouth occlude it instead of being washed out
  if (R.inside > 0.5 && !(R.day > 0.5)) {
    const mx = toS(PIPE.cx), my = toY(PIPE.cy), mr = PIPE.r * z;
    if (mx > -400 && mx < W + 400) {
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, mr * 3.2);
      g.addColorStop(0, 'rgba(120,140,170,0.5)');
      g.addColorStop(1, 'rgba(120,140,170,0)');
      ctx.fillStyle = g;
      ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
      ctx.fillStyle = 'rgba(150,170,200,0.34)';
      ctx.beginPath(); ctx.arc(mx, my, mr * 0.96, 0, TAU); ctx.fill();
    }
  }
  // ceiling mass above the arch
  ctx.fillStyle = '#05060a';
  ctx.beginPath();
  ctx.moveTo(toS(sxA), -2000);
  ctx.lineTo(toS(sxB), -2000);
  for (let x = sxB; x >= sxA; x -= 40) ctx.lineTo(toS(x), toY(ceilY(x)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,80,76,0.5)';
  ctx.beginPath();
  for (let x = sxA; x <= sxB; x += 40) {
    const X = toS(x), Y = toY(ceilY(x));
    x === sxA ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
  }
  ctx.stroke();
  // water gutter along the wall base
  ctx.fillStyle = '#070a10';
  ctx.fillRect(toS(sxA), toY(WATER_Y), (sxB - sxA) * z, (GY + 4 - WATER_Y) * z);
  ctx.strokeStyle = 'rgba(40,52,60,0.7)';
  ctx.beginPath(); ctx.moveTo(toS(sxA), toY(WATER_Y)); ctx.lineTo(toS(sxB), toY(WATER_Y)); ctx.stroke();
  // walkway
  ctx.fillStyle = '#101318';
  ctx.fillRect(toS(sxA), toY(GY), (sxB - sxA) * z, 3000);
  ctx.strokeStyle = 'rgba(52,60,66,0.5)';
  for (let x = sxA; x < sxB; x += 120) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x) - 14 * z, toY(GY + 34)); ctx.stroke();
  }
  // alcove
  if (sxB > ALCOVE.x0 && sxA < ALCOVE.x1) {
    ctx.fillStyle = '#04050a';
    ctx.fillRect(toS(ALCOVE.x0), toY(ALCOVE.top), (ALCOVE.x1 - ALCOVE.x0) * z, (GY - ALCOVE.top) * z);
    ctx.strokeStyle = 'rgba(64,72,70,0.6)';
    ctx.strokeRect(toS(ALCOVE.x0), toY(ALCOVE.top), (ALCOVE.x1 - ALCOVE.x0) * z, (GY - ALCOVE.top) * z);
  }
  // graffiti patch — chalk scrawl (unreadable here; insert 2 reads it)
  if (R.graffiti > 0.5 && sxB > GRAF.x0 && sxA < GRAF.x1) {
    const gg = mulberry32(909);
    ctx.strokeStyle = 'rgba(158,176,160,0.75)';
    ctx.lineWidth = Math.max(1, 2.4 * z);
    for (let l = 0; l < 4; l++) {
      const ly = 600 + l * 34;
      ctx.beginPath();
      let gx = GRAF.x0 + 8;
      ctx.moveTo(toS(gx), toY(ly));
      while (gx < GRAF.x1 - 20) {
        gx += 10 + gg() * 16;
        ctx.lineTo(toS(gx), toY(ly + (gg() - 0.5) * 10));
      }
      ctx.stroke();
    }
  }
  // the handprints in the slime — fingers pointing OUT (toward the mouth)
  if (R.prints > 0.5 && sxB > PRINTS.x0 && sxA < PRINTS.x1) {
    for (let pI = 0; pI < 4; pI++) {
      const cxp = PRINTS.x0 + 30 + pI * 42, cyp = 700 + (pI % 2) * 46;
      ctx.fillStyle = 'rgba(120,104,84,0.5)';
      ctx.beginPath(); ctx.ellipse(toS(cxp), toY(cyp), 9 * z, 11 * z, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,104,84,0.5)';
      ctx.lineWidth = Math.max(1, 3 * z);
      for (let f = -2; f <= 2; f++) {
        ctx.beginPath();
        ctx.moveTo(toS(cxp - 6), toY(cyp + f * 5));
        ctx.lineTo(toS(cxp - 20), toY(cyp + f * 7));
        ctx.stroke();
      }
    }
  }
  // the chamber: the table, the drain, the bulb cord, the one at the table
  if (sxB > CHAMBER_X + 100) {
    // the drain
    ctx.strokeStyle = 'rgba(70,80,78,0.8)';
    ctx.lineWidth = Math.max(1, 2 * z);
    ctx.beginPath(); ctx.ellipse(toS(DRAIN.x), toY(DRAIN.y), DRAIN.r * z, DRAIN.r * 0.32 * z, 0, 0, TAU); ctx.stroke();
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(toS(DRAIN.x - DRAIN.r * 0.8), toY(DRAIN.y + b * 6));
      ctx.lineTo(toS(DRAIN.x + DRAIN.r * 0.8), toY(DRAIN.y + b * 6));
      ctx.stroke();
    }
    // the bulb cord (the bulb itself is emissive)
    ctx.strokeStyle = 'rgba(70,74,70,0.9)';
    ctx.lineWidth = Math.max(1, 2 * z);
    const sway = Math.sin(t * 0.7) * 3;
    ctx.beginPath();
    ctx.moveTo(toS(BULB.x), toY(ceilY(BULB.x)));
    ctx.lineTo(toS(BULB.x + sway), toY(BULB.y - 10));
    ctx.stroke();
    // the table
    ctx.fillStyle = '#241d16';
    ctx.fillRect(toS(TABLE.x0), toY(TABLE.top), (TABLE.x1 - TABLE.x0) * z, 10 * z);
    ctx.strokeStyle = '#17120c';
    ctx.lineWidth = Math.max(1.5, 3 * z);
    ctx.strokeRect(toS(TABLE.x0), toY(TABLE.top), (TABLE.x1 - TABLE.x0) * z, 10 * z);
    ctx.strokeStyle = '#1c1610';
    ctx.beginPath(); ctx.moveTo(toS(TABLE.x0 + 14), toY(TABLE.top + 10)); ctx.lineTo(toS(TABLE.x0 + 14), toY(GY)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(TABLE.x1 - 14), toY(TABLE.top + 10)); ctx.lineTo(toS(TABLE.x1 - 14), toY(GY)); ctx.stroke();
    // the candle stub
    ctx.fillStyle = '#cfc6ae';
    ctx.fillRect(toS(TABLE.x0 + 30), toY(TABLE.top - 14), 7 * z, 14 * z);
    // the stool the kept one sits on (seat at 806 — the sit pose's hip line)
    ctx.strokeStyle = '#1c1610';
    ctx.lineWidth = Math.max(1.5, 4 * z);
    ctx.beginPath(); ctx.moveTo(toS(CORPSE_X - 26), toY(806)); ctx.lineTo(toS(CORPSE_X + 26), toY(806)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(CORPSE_X - 20), toY(806)); ctx.lineTo(toS(CORPSE_X - 26), toY(GY)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(CORPSE_X + 20), toY(806)); ctx.lineTo(toS(CORPSE_X + 26), toY(GY)); ctx.stroke();
    if (R.corpse > 0.5) drawCorpse(ctx, toS, toY, z, t);
  }
}
// helpers: world x at screen left/right (floor line y = GY)
function camLeftX(toS, toY, z) { return (0 - 960) / z + camX0; }
function camRightX(toS, toY, z) { return (W - 960) / z + camX0; }
let camX0 = 0;

// ── emissive pass: drawn AFTER the darkness grade so it burns through ──
function drawEmissives(ctx, t, S, R) {
  const cam = S._dbg.cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const z = cam.z;
  const day = R.day > 0.5, dusk = R.dusk > 0.5;

  // outside ambient: the sky itself glows at dusk/day
  if (toS(OUT_X1) > 0 && (day || dusk)) {
    const g = ctx.createLinearGradient(0, 0, 0, toY(880));
    if (day) { g.addColorStop(0, 'rgba(190,205,210,0.30)'); g.addColorStop(1, 'rgba(190,205,210,0.05)'); }
    else { g.addColorStop(0, 'rgba(40,52,84,0.28)'); g.addColorStop(1, 'rgba(40,52,84,0.04)'); }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, Math.max(0, toS(OUT_X1)), H);
  }

  // the hero's phone flashlight — a cone glued to the rig hand point
  const hero = S._chars.hero, hHd = S._dbg.hands.hero;
  if (R.phoneLight > 0.5 && hero && hHd && hero.visible > 0.5) {
    const h = hHd.dbg.handR;
    const mx = hHd.mirror ? -1 : 1;
    const hx = toS(hero.x + h[0] * mx), hy = toY(hero.y + h[1]);
    const dir = mx, L = 620 * z, spr = 120 * z;
    const g = ctx.createRadialGradient(hx, hy, 4, hx, hy, L);
    g.addColorStop(0, 'rgba(226,232,214,0.5)');
    g.addColorStop(1, 'rgba(226,232,214,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + dir * L, hy - spr);
    ctx.lineTo(hx + dir * L, hy + spr);
    ctx.closePath();
    ctx.fill();
    // hot pool where it lands
    const g2 = ctx.createRadialGradient(hx + dir * L * 0.8, hy, 4, hx + dir * L * 0.8, hy, spr * 1.6);
    g2.addColorStop(0, 'rgba(226,232,214,0.16)');
    g2.addColorStop(1, 'rgba(226,232,214,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(hx + dir * L * 0.8 - spr * 1.6, hy - spr * 1.6, spr * 3.2, spr * 3.2);
    // the phone itself, in the hand
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate((hHd.mirror ? Math.PI - 0.9 : -0.9));
    ctx.fillStyle = '#0d1118';
    ctx.fillRect(-7 * z, -13 * z, 14 * z, 26 * z);
    ctx.fillStyle = 'rgba(210,220,200,0.85)';
    ctx.fillRect(-5 * z, -11 * z, 10 * z, 18 * z);
    ctx.restore();
  }

  // the caged bulb in the chamber
  if (R.bulb > 0.5) {
    const flick = 0.72 + 0.28 * Math.sin(t * 11.3) * Math.sin(t * 2.9);
    const bx = toS(BULB.x + Math.sin(t * 0.7) * 3), by = toY(BULB.y);
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, 300 * z);
    g.addColorStop(0, `rgba(214,200,150,${0.5 * flick})`);
    g.addColorStop(1, 'rgba(214,200,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(bx - 300 * z, by - 300 * z, 600 * z, 600 * z);
    // the bulb + cage
    ctx.fillStyle = `rgba(226,214,170,${0.9 * flick})`;
    ctx.beginPath(); ctx.arc(bx, by, 9 * z, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(40,44,42,${0.9})`;
    ctx.lineWidth = Math.max(1, 1.6 * z);
    ctx.beginPath(); ctx.arc(bx, by, 15 * z, 0, TAU); ctx.stroke();
    for (let a = 0; a < 6; a++) {
      const an = (a / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(bx - Math.cos(an) * 15 * z, by - Math.sin(an) * 15 * z);
      ctx.lineTo(bx + Math.cos(an) * 15 * z, by + Math.sin(an) * 15 * z);
      ctx.stroke();
    }
    // pool on the floor
    ctx.fillStyle = `rgba(214,200,150,${0.1 * flick})`;
    ctx.beginPath(); ctx.ellipse(bx, toY(GY + 6), 240 * z, 16 * z, 0, 0, TAU); ctx.fill();
  }

  // the phone on the table — still recording
  if (R.phoneOnTable > 0.5) {
    const px = toS(TABLE.x0 + 70), py = toY(TABLE.top - 12);
    ctx.fillStyle = 'rgba(210,220,200,0.5)';
    ctx.fillRect(px, py, 12 * z, 20 * z);
    ctx.fillStyle = '#0d1118';
    ctx.fillRect(px - 2 * z, py - 2 * z, 16 * z, 24 * z);
    if (Math.sin(t * 4) > 0) {
      ctx.fillStyle = '#d93434';
      ctx.beginPath(); ctx.arc(px + 11 * z, py + 3 * z, 3 * z, 0, TAU); ctx.fill();
    }
    const g = ctx.createRadialGradient(px + 6 * z, py + 8 * z, 2, px + 6 * z, py + 8 * z, 90 * z);
    g.addColorStop(0, 'rgba(210,220,200,0.20)');
    g.addColorStop(1, 'rgba(210,220,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - 90 * z, py - 90 * z, 190 * z, 190 * z);
  }

  // water glints under the light sources
  ctx.strokeStyle = 'rgba(150,180,200,0.22)';
  ctx.lineWidth = Math.max(1, 1.4 * z);
  const gw = mulberry32(Math.floor(t * 6) * 31 + 7);
  for (let i = 0; i < 14; i++) {
    const gx = OUT_X1 + gw() * (X2 - OUT_X1);
    if (gx < camLeftX() - 200 || gx > camRightX() + 200) continue;
    const X = toS(gx), Y = toY(WATER_Y + 4 + gw() * 4);
    ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + (20 + gw() * 26) * z, Y); ctx.stroke();
  }

  // the drips
  for (let i = 0; i < 5; i++) {
    const dx = [1000, 1300, 1700, 2200, 2620][i];
    const cyc = 2.2 + i * 0.7;
    const ph2 = ((t + i * 1.3) % cyc) / cyc;
    if (ph2 < 0.85) continue;
    const p2 = (ph2 - 0.85) / 0.15;
    const cy0 = ceilY(dx), dy = lerp(cy0, WATER_Y, p2);
    const X = toS(dx), Y0 = toY(cy0), Y1 = toY(dy);
    ctx.strokeStyle = 'rgba(160,190,205,0.5)';
    ctx.lineWidth = Math.max(1, 2 * z);
    ctx.beginPath(); ctx.moveTo(X, Y0); ctx.lineTo(X, Y1); ctx.stroke();
    if (p2 > 0.96) {
      ctx.strokeStyle = 'rgba(160,190,205,0.3)';
      ctx.beginPath(); ctx.ellipse(X, toY(WATER_Y), 10 * z, 3 * z, 0, 0, TAU); ctx.stroke();
    }
  }

  // the mimic's face burns faintly through the dark
  const mim = S._chars.mimic, mHd = S._dbg.hands.mimic;
  if (mim && mHd && R.mimicHere > 0.5 && mim.visible > 0.5 && R.swapped < 0.5) {
    const hd = mHd.dbg.head;
    const mx2 = mHd.mirror ? -1 : 1;
    const hx = toS(mim.x + hd[0] * mx2), hy = toY(mim.y + hd[1]), r = 32 * mHd.dbg.s * z;
    const g = ctx.createRadialGradient(hx, hy, r * 0.4, hx, hy, r * 2.4);
    g.addColorStop(0, 'rgba(178,186,172,0.13)');
    g.addColorStop(1, 'rgba(178,186,172,0)');
    ctx.fillStyle = g;
    ctx.fillRect(hx - r * 2.4, hy - r * 2.4, r * 4.8, r * 4.8);
    ctx.strokeStyle = 'rgba(206,214,200,0.8)';
    ctx.lineWidth = Math.max(1.5, 2.4 * mHd.dbg.s * z);
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.52, hy + r * 0.3);
    ctx.quadraticCurveTo(hx, hy + r * 0.78, hx + r * 0.52, hy + r * 0.3);
    ctx.stroke();
  }
}

// ── the found-footage UI strip (the views counter — the EAS analog) ──
function drawUI(ctx, t, S, R) {
  const v = Math.round(R.uiState);
  const txt = UI[v];
  if (!txt) return;
  let t0 = 0;
  for (const k of S.flags.uiState) if (t >= k[0]) t0 = k[0];
  const a = clamp((t - t0) / 0.35, 0, 1);
  ctx.fillStyle = `rgba(4,6,9,${0.78 * a})`;
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = `rgba(217,162,60,${0.30 * a})`;
  ctx.fillRect(0, 58, W, 2);
  ctx.font = 'bold 26px Arial';
  ctx.fillStyle = v === 3 ? `rgba(217,52,52,${0.95 * a})` : `rgba(217,162,60,${0.92 * a})`;
  tracked(ctx, txt, 960, 40, 3);
  if (v === 0 && Math.sin(t * 4) > -0.2) {
    ctx.fillStyle = `rgba(217,52,52,${a})`;
    ctx.beginPath(); ctx.arc(56, 29, 7, 0, TAU); ctx.fill();
  }
}

// ── the cold-open macro: the bucket mask, the mouth (also the final insert) ──
function drawMacro(ctx, t, a, withTitle) {
  ctx.fillStyle = `rgba(9,11,15,${0.96 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  // the mask, huge, centered
  const mx = 960, my = 460, r = 210;
  ctx.fillStyle = '#4b5148';
  ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#23271f'; ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#07090a';
  ctx.beginPath(); ctx.arc(mx - r * 0.34, my - r * 0.08, r * 0.14, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + r * 0.34, my - r * 0.08, r * 0.14, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#07090a'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(mx - r * 0.3, my + r * 0.5);
  ctx.lineTo(mx + r * 0.3, my + r * 0.5);
  ctx.stroke();
  // a hairline crack
  ctx.strokeStyle = 'rgba(20,22,18,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx - r * 0.2, my - r * 0.9);
  ctx.lineTo(mx - r * 0.1, my - r * 0.55);
  ctx.lineTo(mx - r * 0.25, my - r * 0.35);
  ctx.stroke();
  if (withTitle) {
    ctx.font = 'bold 84px Arial';
    ctx.shadowColor = 'rgba(217,162,60,0.7)'; ctx.shadowBlur = 22;
    ctx.fillStyle = '#d9a23c';
    tracked(ctx, 'THE CULVERT MIMIC', 960, 820, 8);
    ctx.shadowBlur = 0;
    ctx.font = '26px Arial';
    ctx.fillStyle = '#7d848c';
    tracked(ctx, 'DO NOT IMPERSONATE IT', 960, 884, 5);
  }
  ctx.globalAlpha = 1;
}

// ── full-frame inserts ──
function darkBG(ctx, a) {
  ctx.fillStyle = `rgba(9,11,15,${0.96 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(255,255,255,${0.09 * a})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 90, W - 180, H - 180);
}
function centerLines(ctx, lines, y0, fs, tr, col, gap = 1.5) {
  ctx.font = `bold ${fs}px Arial`;
  lines.forEach((ln, i) => tracked(ctx, ln, 960, y0 + i * fs * gap, tr));
}
function insertGraffiti(ctx, t, a) {
  // a chalk wall — hand-scrawled, slightly rotated, dripping
  ctx.fillStyle = `rgba(14,17,20,${0.97 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(58,66,64,${0.5 * a})`;
  ctx.lineWidth = 1.5;
  for (let by = 130; by < H; by += 46) {
    ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(W, by); ctx.stroke();
  }
  ctx.save();
  ctx.translate(960, 470);
  ctx.rotate(-0.03);
  ctx.globalAlpha = a;
  ctx.font = 'bold 92px Arial';
  ctx.fillStyle = '#9fb0a0';
  ctx.shadowColor = 'rgba(159,176,160,0.5)'; ctx.shadowBlur = 14;
  tracked(ctx, 'WE ONLY WANTED', 0, -40, 6);
  tracked(ctx, 'VIEWS', 0, 70, 6);
  ctx.shadowBlur = 0;
  ctx.font = '34px Arial';
  ctx.fillStyle = '#75857a';
  tracked(ctx, '— 1983', 0, 150, 4);
  // drips under the chalk
  ctx.strokeStyle = 'rgba(159,176,160,0.5)';
  ctx.lineWidth = 3;
  const dg = mulberry32(77);
  for (let i = 0; i < 9; i++) {
    const dx = -420 + dg() * 840;
    ctx.beginPath(); ctx.moveTo(dx, 90 + dg() * 60); ctx.lineTo(dx, 130 + dg() * 90); ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function insertPhone(ctx, t, a) {
  darkBG(ctx, a);
  ctx.globalAlpha = a;
  // the phone frame
  const px = 960, pw = 430, ph = 820, py = 540;
  ctx.fillStyle = '#0d1118';
  ctx.strokeStyle = '#2a313c'; ctx.lineWidth = 4;
  ctx.fillRect(px - pw / 2, py - ph / 2, pw, ph); ctx.strokeRect(px - pw / 2, py - ph / 2, pw, ph);
  ctx.fillStyle = '#11151c';
  ctx.fillRect(px - pw / 2 + 16, py - ph / 2 + 16, pw - 32, ph - 32);
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px Arial';
  ctx.fillStyle = '#cfd4c9';
  ctx.fillText('@culvert.boy', px - pw / 2 + 40, py - ph / 2 + 90);
  const views = Math.floor(61247 + (t - 107.5) * 961);
  ctx.font = '24px Arial';
  ctx.fillStyle = '#8d968f';
  ctx.fillText('VIEWS  ' + views.toLocaleString('en-US'), px - pw / 2 + 40, py - ph / 2 + 130);
  // comment bubbles
  const cm = [
    ['BRO THIS IS SO FAKE LOL', '#9fd8b4'],
    ['MY TOWN HAS ONE TOO. DO NOT DO THIS', '#9fd8b4'],
    ['costume fire ngl 🔥', '#8d968f'],
  ];
  cm.forEach((c, i) => {
    const cy = py - ph / 2 + 210 + i * 120;
    ctx.fillStyle = 'rgba(30,36,44,0.9)';
    ctx.fillRect(px - pw / 2 + 36, cy, pw - 76, 86);
    ctx.font = '22px Arial';
    ctx.fillStyle = c[1];
    ctx.fillText(c[0], px - pw / 2 + 52, cy + 34);
  });
  ctx.textAlign = 'center';
  ctx.globalAlpha = 1;
}
function insertComment(ctx, t, a) {
  darkBG(ctx, a);
  ctx.globalAlpha = a;
  centerLines(ctx, ['WAIT —'], 380, 74, 6, '#cfd4c9');
  ctx.font = 'bold 104px Arial';
  ctx.shadowColor = 'rgba(217,52,52,0.8)'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#d93434';
  tracked(ctx, "WHO'S THAT", 960, 560, 8);
  tracked(ctx, 'BEHIND YOU?', 960, 690, 8);
  ctx.shadowBlur = 0;
  ctx.font = '22px Arial';
  ctx.fillStyle = '#7d848c';
  tracked(ctx, 'TOP COMMENT · @unknown · 4.7M VIEWS', 960, 940, 4);
  ctx.globalAlpha = 1;
}
function insertFinal(ctx, t, a) {
  darkBG(ctx, a);
  ctx.globalAlpha = a;
  centerLines(ctx, ['DO NOT IMPERSONATE', 'THE CULVERT.'], 340, 56, 4, '#cfd4c9', 1.6);
  ctx.font = 'bold 116px Arial';
  ctx.shadowColor = 'rgba(217,52,52,0.8)'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#d93434';
  tracked(ctx, 'OR YOU BECOME IT.', 960, 620, 8);
  ctx.shadowBlur = 0;
  ctx.font = '22px Arial';
  ctx.fillStyle = '#7d848c';
  tracked(ctx, 'TOWN ARCHIVE — PAGE ONE · THE RULE WAS NEVER ABOUT SAFETY', 960, 940, 4);
  ctx.globalAlpha = 1;
}
function drawInserts(ctx, t, S, R) {
  const ins = Math.round(R.insert);
  const ia = segAlpha(S.flags.insert, t);
  if (ia > 0.01) {
    if (ins === 1) drawMacro(ctx, t, ia, false);
    else if (ins === 2) insertGraffiti(ctx, t, ia);
    else if (ins === 3) insertPhone(ctx, t, ia);
    else if (ins === 4) insertComment(ctx, t, ia);
    else if (ins === 5) insertFinal(ctx, t, ia);
  }
  if (R.hook > 0.5) {
    const ha = segAlpha(S.flags.hook, t, 0.4);
    if (ha > 0.01) drawMacro(ctx, t, ha, true);
  }
}

// ── world switch + camera + characters ──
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
  camX0 = cam.cx;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  if (toS(OUT_X1) > -60) drawOutside(ctx, t, S, R, toS, toY, cam.z);
  drawSewer(ctx, t, S, R, toS, toY, cam.z);

  const names = S.chars.map((c) => c.name);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    let pal = PAL[c.pal] || PAL.hero;
    if (name === 'mimic' && R.swapped > 0.5) pal = PAL.hero; // it wears his face
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    if (c.mirror) ctx.scale(-1, 1);
    const st = c.mirror ? Object.assign({}, c, { vx: c.vx == null ? c.vx : -c.vx }) : c;
    const dbg = drawStick(ctx, st, c.pose, pal, t);
    // costume + creature overlays in the same local transform
    if (name === 'hero' && R.costume > 0.5) drawCostume(ctx, dbg);
    if (name === 'hero' && R.swapped > 0.5) { /* he keeps the mask — it never comes off */ }
    if (name === 'mimic' && R.swapped < 0.5) drawMimic(ctx, dbg, false);
    ctx.restore();
    S._dbg.hands[name] = { dbg, mirror: c.mirror };
  }

  const wp = (name, pt) => {
    const c = S._chars[name];
    const hd = S._dbg.hands[name];
    if (!c || !hd) return null;
    const mx = hd.mirror ? -1 : 1;
    return [toS(c.x + pt[0] * mx), toY(c.y + pt[1]), hd.mirror ? Math.PI - (pt[2] || 0) : (pt[2] || 0)];
  };

  // the bestie films him — a phone in her raised hand during act 1 / act 6
  for (const nm of ['bestie']) {
    const c = S._chars[nm], hd = S._dbg.hands[nm];
    if (!c || !hd || c.visible < 0.5) continue;
    const poseName = c.pose.name;
    if (poseName === 'phone' || poseName === 'phoneL') {
      const h = wp(nm, hd.mirror ? hd.dbg.handL : hd.dbg.handR);
      if (h) {
        ctx.save();
        ctx.translate(h[0], h[1]);
        ctx.rotate(h[2] + (hd.mirror ? -0.5 : 0.5));
        ctx.fillStyle = '#0d1118';
        ctx.fillRect(-7 * 1.0, -13, 14, 26);
        ctx.fillStyle = 'rgba(150,190,170,0.5)';
        ctx.fillRect(-5, -11, 10, 8);
        ctx.restore();
      }
    }
  }
}

// ── frame composer ──
function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = { scene: kfStep(S.scene, t, 0) };
  for (const key of Object.keys(S.flags || {})) R[key] = kfVal(S.flags[key], t, 0);

  const chars = {};
  for (const c of S.chars) {
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    const x = kfValSmooth(c.xk, t, c.x0 || 0);
    const y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const px = kfValSmooth(c.xk, t - 0.05, x), py = kfValSmooth(c.yk, t - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = require('./rig.js').gaitPhase(c, S.duration, S.fps || 30);
    const pose = poseAt(c.pk, t);
    chars[c.name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: require('./rig.js').gaitPhAt(c._gp, t),
      pose,
      mirror: kfVal(c.mk, t, c.mirror ? 1 : 0) > 0.5 || !!pose._m,
      acc: c.acc, pal: c.pal || 'hero',
      noStep: !!c.noStep,
      tremble: kfVal(c.tremble, t, 0),
      sweat: kfVal(c.sweat, t, 0),
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#020304';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  const day = R.day > 0.5, dusk = R.dusk > 0.5;
  ctx.fillStyle = day ? 'rgba(70,74,78,0.10)' : dusk ? 'rgba(8,10,20,0.30)' : 'rgba(3,5,9,0.50)';
  ctx.fillRect(0, 0, W, H);
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(210,225,235,0.04)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(2,3,6,${day ? 0.42 : 0.52})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawEmissives(ctx, t, S, R);
  drawUI(ctx, t, S, R);
  drawInserts(ctx, t, S, R);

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
      ctx.fillStyle = `rgba(150,200,160,${0.05 * amt})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,250,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flicker' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      const fl = Math.sin(p * Math.PI) * f.a * (Math.sin(t * 60) > 0 ? 1 : 0.3);
      ctx.fillStyle = `rgba(2,4,8,${clamp(fl, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      const red = c.col === '#d93434';
      const col = c.col || '#cfd4c9';
      const up = c.txt.toUpperCase();
      const fs = 40, tr = 4, rise = (1 - clamp((t - c.t) / 0.4, 0, 1)) * 14;
      ctx.font = `bold ${fs}px Arial`;
      const tw = trackedWidth(ctx, up, tr);
      const by = 1006 + rise;
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#010203';
      ctx.fillRect(960 - tw / 2 - 34, by - fs + 8, tw + 68, fs + 26);
      if (red) {
        ctx.fillStyle = '#d93434';
        ctx.fillRect(960 - tw / 2 - 34, by + fs + 20, 56, 3);
      }
      ctx.globalAlpha = a;
      ctx.shadowColor = red ? 'rgba(217,52,52,0.8)' : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = red ? 20 : 12;
      ctx.fillStyle = col;
      tracked(ctx, up, 960, by, tr);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  for (const ch0 of S.chapters || []) {
    const ch = Array.isArray(ch0) ? { t: ch0[0], txt: ch0[1], sub: ch0[2], d: ch0[3], red: ch0[4], noHead: ch0[5] } : ch0;
    if (t >= ch.t && t < ch.t + (ch.d || 3.4)) {
      const p = clamp((t - ch.t) / 0.5, 0, 1);
      const out = clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1);
      ctx.fillStyle = ch.noHead ? `rgba(2,3,4,${0.94 * Math.min(1, p * 1.6) * out})` : `rgba(2,3,4,${0.55 * p * out})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = p;
      const red = !!ch.red;
      let fs = ch.noHead ? 74 : 58;
      const tr = 6;
      ctx.font = `bold ${fs}px Arial`;
      const up = ch.txt.toUpperCase();
      while (fs > 30 && trackedWidth(ctx, up, tr) > W * 0.88) { fs -= 3; ctx.font = `bold ${fs}px Arial`; }
      ctx.shadowColor = red ? 'rgba(217,52,52,0.85)' : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = red ? 26 : 14;
      ctx.fillStyle = red ? '#d93434' : '#e5e0d1';
      tracked(ctx, up, 960, ch.noHead ? 512 : 462, tr);
      ctx.shadowBlur = 0;
      if (red) {
        ctx.fillStyle = '#d93434';
        ctx.fillRect(930, (ch.noHead ? 540 : 490), 60, 4);
      }
      if (ch.sub) {
        let fs2 = 30, tr2 = 5;
        ctx.font = `${fs2}px Arial`;
        const up2 = ch.sub.toUpperCase();
        while (fs2 > 18 && trackedWidth(ctx, up2, tr2) > W * 0.88) { fs2 -= 2; ctx.font = `${fs2}px Arial`; }
        ctx.fillStyle = '#8d968f';
        tracked(ctx, up2, 960, ch.noHead ? 580 : 528, tr2);
      }
      ctx.globalAlpha = 1;
    }
  }
  if (R.black > 0.5) { ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H); }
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
