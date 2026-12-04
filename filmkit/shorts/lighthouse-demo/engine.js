// ═══════════════════════════════════════════════════════════════════════════
// FILMKIT — LIGHTHOUSE DEMO engine (School A "paper & ink" tone)
//
// Contract with story.js / render.js / probe1.js (DO NOT CHANGE):
//   renderFrame(ctx, t, S)   draws one 1920×1080 frame
//   module.exports = { renderFrame, W, H }
//   S._dbg = { t, cam: {cx,cy,z}, hands: {name: {...}} }   ← probe1.js reads
//   S._chars = { name: {x, y, pose, ...} }                 ← probe1.js reads
//
// World: a Roman lighthouse on a rock island, side view. Stone tower
// (base 1085..1235 at the rock, top 1115..1205), cutaway staircase inside
// (1120,860)→(1172,440), gallery deck at y=420, lantern room above with the
// lamp flame at (1160,275). Sea surface y=896, rock plateau (feet) y=880.
// Paper tone: NO grade, NO grain, NO vignette — flat ink on paper, one
// accent colour (#c1452f) reserved for flame / alarm / cards.
// 3-plane parallax (sky 0.3, sea 0.6, main 1.0); camera = continuous
// smoothed tracks with hard cuts at S.hardCuts, plus permanent micro-drift
// (never fully static).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth,
  poseAt, drawStick, PAL,
} = require('./rig.js');

// ── style (School A paper) ────────────────────────────────────────────────
const BG = '#020304', PALE = '#d6d2c4', ACCENT = '#c1452f';

// ── geometry ──────────────────────────────────────────────────────────────
const FLOOR = 880, SEA = 896;
const TX = 1160;                       // tower centreline
const TW_B = 75, TW_T = 45;            // half-width base / top
const T_TOP = 160, GALLERY = 420;      // lantern roof apex y / gallery floor y
const GLASS = { x0: TX - 50, x1: TX + 50, y0: 180, y1: 415 };
const FLAME = [TX, 275];               // the wick
const PANE = [1205, 262];              // glass pane he polishes
const STAIR = { x0: 1120, y0: 860, x1: 1172, y1: 440 };

// ── camera: continuous smoothed tracks, hard cuts, micro-drift ────────────
function getCam(t, S) {
  const cuts = (S.hardCuts || []).slice().sort((a, b) => a - b);
  let s0 = 0, s1 = Infinity;
  for (const c of cuts) { if (t >= c) s0 = c; else { s1 = c; break; } }
  const seg = (S.shots || []).filter((sh) => sh[0] >= s0 - 1e-6 && sh[0] < s1);
  const list = seg.length ? seg : [S.shots[0]];
  const tc = clamp(t, list[0][0], list[list.length - 1][0]);
  const cx = kfValSmooth(list.map((s) => [s[0], s[1]]), tc, 960);
  const cy = kfValSmooth(list.map((s) => [s[0], s[2]]), tc, 700);
  const z = kfValSmooth(list.map((s) => [s[0], s[3]]), tc, 1);
  // never fully static: permanent micro-drift
  return {
    cx: cx + Math.sin(t * 0.15) * 2.5,
    cy: cy + Math.cos(t * 0.11) * 1.5,
    z,
  };
}
// per-layer camera for the parallax planes (p = scroll rate 0..1)
function layerCam(cam, p) {
  return {
    cx: 960 + (cam.cx - 960) * p,
    cy: 580 + (cam.cy - 580) * p * 0.8,
    z: 1 + (cam.z - 1) * p,
  };
}

// ── sky plane (p=0.3) ─────────────────────────────────────────────────────
function drawSky(ctx, t, S, R, cam) {
  const c = layerCam(cam, 0.3);
  const toS = (wx) => (wx - c.cx) * c.z + 960;
  const toY = (wy) => (wy - c.cy) * c.z + 580;
  const rain = R.storm || 0;
  ctx.save();
  // drifting gulls — two slow pale arcs
  ctx.strokeStyle = 'rgba(200,210,225,0.35)';
  ctx.lineWidth = 2 * c.z;
  for (let g = 0; g < 2; g++) {
    const gx = toS(500 + g * 260 + ((t * (7 + g * 3)) % 500));
    const gy = toY(300 + g * 60 + Math.sin(t * 0.9 + g * 2) * 12);
    const w = 9 * c.z, f = Math.sin(t * 6 + g * 3) * 3 * c.z;
    ctx.beginPath();
    ctx.moveTo(gx - w, gy);
    ctx.quadraticCurveTo(gx - w / 2, gy - 4 * c.z - f, gx, gy);
    ctx.quadraticCurveTo(gx + w / 2, gy - 4 * c.z - f, gx + w, gy);
    ctx.stroke();
  }
  // cloud hatching
  const cl = mulberry32(77);
  ctx.strokeStyle = `rgba(190,205,220,${0.10 + 0.16 * rain})`;
  ctx.lineWidth = 1.4 * c.z;
  for (let i = 0; i < 14; i++) {
    const bx = cl() * 2400, by = 120 + cl() * 180, bw = 90 + cl() * 160;
    const drift = ((t * (4 + cl() * 4)) % 2600);
    const x0 = toS(((bx + drift) % 2600) - 500), y0 = toY(by + (rain > 0.5 ? -40 : 0));
    const n = 4 + Math.floor(cl() * 3);
    for (let k = 0; k < n; k++) {
      ctx.beginPath();
      ctx.moveTo(x0 + k * 16 * c.z, y0 + k * 5 * c.z);
      ctx.lineTo(x0 + (k * 16 + bw * 0.5) * c.z, y0 + k * 5 * c.z);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ── sea plane (p=0.6): horizon, waves, the ship in the storm ─────────────
function drawSea(ctx, t, S, R, cam) {
  const c = layerCam(cam, 0.6);
  const toS = (wx) => (wx - c.cx) * c.z + 960;
  const toY = (wy) => (wy - c.cy) * c.z + 580;
  const rain = R.storm || 0;
  const sy = toY(SEA);
  ctx.fillStyle = `rgba(10,16,26,${0.55 + 0.15 * rain})`;
  ctx.fillRect(toS(-1400), sy, 4600 * c.z, (1500 - SEA) * c.z);
  ctx.strokeStyle = 'rgba(150,170,190,0.4)';
  ctx.lineWidth = 2.2 * c.z;
  ctx.beginPath(); ctx.moveTo(toS(-1400), sy); ctx.lineTo(toS(3200), sy); ctx.stroke();

  // wave arcs — two rows, phase-animated, storm raises them
  const rnd = mulberry32(4242);
  for (let row = 0; row < 2; row++) {
    ctx.strokeStyle = `rgba(120,150,180,${0.26 - row * 0.1 + 0.14 * rain})`;
    ctx.lineWidth = (1.6 - row * 0.4) * c.z;
    for (let i = 0; i < 26; i++) {
      const wx0 = rnd() * 3200 - 900;
      const amp = (5 + rnd() * 8) * (1 + rain * 1.6);
      const wl = 60 + rnd() * 90;
      const ph = t * (1.1 + rnd() * 0.7) * TAU / wl + rnd() * TAU;
      const x0 = toS(wx0 + Math.sin(ph) * 8);
      const y0 = toY(SEA + 10 + row * 16 + Math.sin(ph) * amp * 0.4);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + wl * 0.5 * c.z, y0 - amp * c.z, x0 + wl * c.z, y0);
      ctx.stroke();
    }
  }

  // the merchant ship — storm silhouette on the horizon (act 3)
  if (rain > 0.02) {
    ctx.save();
    ctx.globalAlpha = clamp(rain * 1.2, 0, 1);
    const shx = toS(620), bob = Math.sin(t * 1.4) * 4 * c.z * (1 + rain);
    const shy = toY(880) + bob;
    ctx.fillStyle = 'rgba(4,6,10,0.95)';
    ctx.strokeStyle = 'rgba(160,180,200,0.3)';
    ctx.lineWidth = 1.2 * c.z;
    ctx.beginPath();                                  // hull
    ctx.moveTo(shx - 55 * c.z, shy);
    ctx.quadraticCurveTo(shx, shy + 16 * c.z, shx + 55 * c.z, shy);
    ctx.lineTo(shx + 44 * c.z, shy - 14 * c.z);
    ctx.lineTo(shx - 44 * c.z, shy - 14 * c.z);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(shx - 3 * c.z, shy - 66 * c.z, 3.4 * c.z, 52 * c.z);   // mast
    ctx.fillRect(shx + 2 * c.z, shy - 58 * c.z, 26 * c.z, 3 * c.z);     // yard
    ctx.beginPath();                                  // furled sail hint
    ctx.moveTo(shx + 2 * c.z, shy - 55 * c.z);
    ctx.quadraticCurveTo(shx + 15 * c.z, shy - 47 * c.z, shx + 28 * c.z, shy - 55 * c.z);
    ctx.fill();
    ctx.restore();
  }
}

// ── main plane (p=1): rock, tower, cutaway stairs, lantern room, keeper ──
function drawIsland(ctx, t, S, R, cam) {
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const rain = R.storm || 0;

  // rock island: plateau at FLOOR, slopes to the sea
  ctx.fillStyle = `rgba(11,15,22,${0.9})`;
  ctx.beginPath();
  ctx.moveTo(toS(1000), toY(SEA + 4));
  ctx.lineTo(toS(1050), toY(830));
  ctx.lineTo(toS(1065), toY(FLOOR));
  ctx.lineTo(toS(1300), toY(FLOOR));
  ctx.lineTo(toS(1320), toY(840));
  ctx.lineTo(toS(1360), toY(SEA + 4));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(170,185,200,0.45)';
  ctx.lineWidth = 2.4 * cam.z;
  ctx.beginPath();
  ctx.moveTo(toS(1000), toY(SEA + 4));
  ctx.lineTo(toS(1050), toY(830));
  ctx.lineTo(toS(1065), toY(FLOOR));
  ctx.lineTo(toS(1300), toY(FLOOR));
  ctx.lineTo(toS(1320), toY(840));
  ctx.lineTo(toS(1360), toY(SEA + 4));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(170,185,200,0.18)';
  ctx.lineWidth = 1.2 * cam.z;
  for (const [ax, ay, bx, by] of [[1080, 870, 1105, 850], [1240, 875, 1268, 858], [1090, 845, 1075, 835]]) {
    ctx.beginPath(); ctx.moveTo(toS(ax), toY(ay)); ctx.lineTo(toS(bx), toY(by)); ctx.stroke();
  }

  // tower body (tapering), stone bands, door
  ctx.fillStyle = '#171c26';
  ctx.beginPath();
  ctx.moveTo(toS(TX - TW_B), toY(FLOOR));
  ctx.lineTo(toS(TX - TW_T), toY(GALLERY));
  ctx.lineTo(toS(TX + TW_T), toY(GALLERY));
  ctx.lineTo(toS(TX + TW_B), toY(FLOOR));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(200,210,220,0.5)'; ctx.lineWidth = 3 * cam.z; ctx.stroke();
  ctx.strokeStyle = 'rgba(200,210,220,0.12)';
  ctx.lineWidth = 1.2 * cam.z;
  for (let by = 830; by > GALLERY + 20; by -= 55) {
    const w = lerp(TW_B, TW_T, (FLOOR - by) / (FLOOR - GALLERY));
    ctx.beginPath(); ctx.moveTo(toS(TX - w), toY(by)); ctx.lineTo(toS(TX + w), toY(by)); ctx.stroke();
  }
  // door at the base
  ctx.fillStyle = '#05070c';
  ctx.beginPath();
  ctx.moveTo(toS(TX - 16), toY(FLOOR));
  ctx.lineTo(toS(TX - 16), toY(FLOOR - 46));
  ctx.quadraticCurveTo(toS(TX), toY(FLOOR - 62), toS(TX + 16), toY(FLOOR - 46));
  ctx.lineTo(toS(TX + 16), toY(FLOOR));
  ctx.closePath(); ctx.fill();

  // cutaway opening + staircase
  ctx.fillStyle = '#0a0e15';
  ctx.fillRect(toS(STAIR.x0 - 26), toY(STAIR.y1 - 14), 78 * cam.z, (STAIR.y0 - STAIR.y1 + 40) * cam.z);
  ctx.strokeStyle = 'rgba(200,210,220,0.25)';
  ctx.lineWidth = 1.4 * cam.z;
  ctx.strokeRect(toS(STAIR.x0 - 26), toY(STAIR.y1 - 14), 78 * cam.z, (STAIR.y0 - STAIR.y1 + 40) * cam.z);
  ctx.strokeStyle = 'rgba(200,210,220,0.7)';
  ctx.lineWidth = 2.2 * cam.z;
  const NSTEP = 20;
  for (let i = 0; i < NSTEP; i++) {
    const p0 = i / NSTEP, p1 = (i + 1) / NSTEP;
    const ax = lerp(STAIR.x0, STAIR.x1, p0), ay = lerp(STAIR.y0, STAIR.y1, p0);
    const bx = lerp(STAIR.x0, STAIR.x1, p1), by = lerp(STAIR.y0, STAIR.y1, p1);
    ctx.beginPath();
    ctx.moveTo(toS(ax), toY(ay));
    ctx.lineTo(toS(ax), toY(ay - 14));
    ctx.lineTo(toS(bx), toY(by - 14));
    ctx.stroke();
  }

  // gallery deck + rail
  ctx.fillStyle = 'rgba(190,200,215,0.8)';
  ctx.fillRect(toS(TX - TW_T - 22), toY(GALLERY), (TW_T + 22) * 2 * cam.z, 9 * cam.z);
  ctx.strokeStyle = 'rgba(190,200,215,0.8)';
  ctx.lineWidth = 2.4 * cam.z;
  ctx.beginPath();
  ctx.moveTo(toS(TX - TW_T - 22), toY(GALLERY - 42)); ctx.lineTo(toS(TX - TW_T - 22), toY(GALLERY));
  ctx.moveTo(toS(TX + TW_T + 22), toY(GALLERY - 42)); ctx.lineTo(toS(TX + TW_T + 22), toY(GALLERY));
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(TX - TW_T - 22), toY(GALLERY - 42)); ctx.lineTo(toS(TX + TW_T + 22), toY(GALLERY - 42)); ctx.stroke();

  // lantern room: glass box + mullions + roof cone
  ctx.fillStyle = 'rgba(150,180,220,0.06)';
  ctx.fillRect(toS(GLASS.x0), toY(GLASS.y0), (GLASS.x1 - GLASS.x0) * cam.z, (GLASS.y1 - GLASS.y0) * cam.z);
  ctx.strokeStyle = 'rgba(200,210,220,0.55)'; ctx.lineWidth = 2.6 * cam.z;
  ctx.strokeRect(toS(GLASS.x0), toY(GLASS.y0), (GLASS.x1 - GLASS.x0) * cam.z, (GLASS.y1 - GLASS.y0) * cam.z);
  ctx.lineWidth = 1.4 * cam.z;
  for (let i = 1; i < 4; i++) {
    const mx = GLASS.x0 + ((GLASS.x1 - GLASS.x0) * i) / 4;
    ctx.beginPath(); ctx.moveTo(toS(mx), toY(GLASS.y0)); ctx.lineTo(toS(mx), toY(GLASS.y1)); ctx.stroke();
  }
  ctx.fillStyle = '#0b0f16';
  ctx.beginPath();
  ctx.moveTo(toS(GLASS.x0 - 8), toY(GLASS.y0));
  ctx.lineTo(toS(TX), toY(T_TOP));
  ctx.lineTo(toS(GLASS.x1 + 8), toY(GLASS.y0));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(200,210,220,0.4)'; ctx.lineWidth = 1.6 * cam.z; ctx.stroke();

  // lamp pedestal (the flame itself draws AFTER the characters — drawFlame)
  ctx.fillStyle = 'rgba(195,205,218,0.85)';
  ctx.fillRect(toS(TX - 13), toY(330), 26 * cam.z, (GLASS.y1 - 330) * cam.z);
  ctx.fillRect(toS(TX - 20), toY(330), 40 * cam.z, 7 * cam.z);

  // props: oil can on its wall bracket + polishing cloth on the rail
  ctx.fillStyle = 'rgba(195,205,218,0.85)';
  ctx.fillRect(toS(1095), toY(282), 34 * cam.z, 5 * cam.z);
  ctx.fillRect(toS(1095), toY(282), 4 * cam.z, 16 * cam.z);
  ctx.fillRect(toS(1104), toY(258), 16 * cam.z, 24 * cam.z);           // can body
  ctx.fillRect(toS(1112), toY(250), 3 * cam.z, 9 * cam.z);             // spout
  ctx.beginPath();                                                     // cloth
  ctx.moveTo(toS(1228), toY(GALLERY - 42));
  ctx.lineTo(toS(1244), toY(GALLERY - 42));
  ctx.lineTo(toS(1240), toY(GALLERY - 26));
  ctx.lineTo(toS(1224), toY(GALLERY - 28));
  ctx.closePath(); ctx.fill();

  // alarm glow — accent pulse behind the keeper when the storm hits
  if ((R.alarm || 0) > 0.02) {
    const k = S._chars.keeper;
    if (k && S._dbg.hands.keeper) {
      const hp = S._dbg.hands.keeper.head;
      const gx = toS(k.x + hp[0]), gy = toY(k.y + hp[1]);
      const pulse = (0.22 + Math.sin(t * 6) * 0.08) * R.alarm;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 90 * cam.z);
      g.addColorStop(0, `rgba(193,69,47,${pulse})`);
      g.addColorStop(1, 'rgba(193,69,47,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - 92 * cam.z, gy - 92 * cam.z, 184 * cam.z, 184 * cam.z);
    }
  }
}

// ── the flame — the ONE accent element — drawn in front of the keeper ────
function drawFlame(ctx, t, R, cam) {
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const lit = R.flame || 0;
  const flick = 1 + Math.sin(t * 14) * 0.08 + Math.sin(t * 31) * 0.04;
  const fx = toS(FLAME[0]), fy = toY(FLAME[1]) + Math.sin(t * 9) * 1.5 * cam.z;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(fx, fy, 8 * flick * cam.z, 16 * flick * cam.z, 0, 0, TAU);
  if (lit > 0.02) {
    ctx.globalAlpha = clamp(lit, 0, 1);
    ctx.fillStyle = ACCENT; ctx.fill();
    // faint warm halo — the only glow on the page
    const hg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 60 * cam.z);
    hg.addColorStop(0, 'rgba(193,69,47,0.14)');
    hg.addColorStop(1, 'rgba(193,69,47,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(fx - 62 * cam.z, fy - 62 * cam.z, 124 * cam.z, 124 * cam.z);
  } else {
    ctx.strokeStyle = 'rgba(200,210,220,0.7)'; ctx.lineWidth = 2 * cam.z; ctx.stroke();
  }
  ctx.restore();
}

// ── rain (screen-space, over everything but captions) ─────────────────────
function drawRain(ctx, t, R) {
  const rain = R.storm || 0;
  if (rain < 0.02) return;
  const rnd = mulberry32(Math.floor(t * 24) * 31 + 7);
  ctx.strokeStyle = `rgba(180,200,220,${0.18 * rain})`;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, y = rnd() * H, l = 14 + rnd() * 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.28, y + l); ctx.stroke();
  }
}

// ── face track: expression overlay on the keeper's head ───────────────────
function resolveFace(t, S) {
  const f = S.face;
  if (!f || !f.length) return 'neutral';
  let cur = f[0][1];
  for (const [kt, e] of f) { if (t >= kt) cur = e; else break; }
  return cur;
}
function drawFace(ctx, t, S, cam) {
  const k = S._chars.keeper, dbg = S._dbg.hands.keeper;
  if (!k || !dbg) return;
  const expr = resolveFace(t, S);
  if (expr === 'neutral' || expr === 'focused') return;
  const s = (k.h || 280) / 300, r = 24 * s * cam.z;
  const hx = (k.x + dbg.head[0] - cam.cx) * cam.z + 960;
  const hy = (k.y + dbg.head[1] - cam.cy) * cam.z + 580;
  ctx.save();
  ctx.strokeStyle = PAL[k.pal] ? PAL[k.pal].face : '#15171d';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.2 * s * cam.z;
  if (expr === 'strain') {
    for (const m of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + m * r * 0.55, hy - r * 0.44);
      ctx.lineTo(hx + m * r * 0.12, hy - r * 0.18);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.26, hy + r * 0.4);
    ctx.lineTo(hx + r * 0.26, hy + r * 0.4);
    ctx.stroke();
  } else if (expr === 'shock') {
    for (const m of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hx + m * r * 0.32, hy - r * 0.36, r * 0.24, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(hx, hy + r * 0.38, r * 0.15, 0, TAU);
    ctx.stroke();
  } else if (expr === 'exhausted') {
    for (const m of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hx + m * r * 0.3, hy + r * 0.1, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  } else if (expr === 'smug') {
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.28, hy + r * 0.4);
    ctx.quadraticCurveTo(hx + r * 0.1, hy + r * 0.5, hx + r * 0.42, hy + r * 0.24);
    ctx.stroke();
  }
  ctx.restore();
}

// ── overlays: number cards + citation card ────────────────────────────────
function drawOverlays(ctx, t, S) {
  ctx.textAlign = 'left';
  for (const o of S.overlays || []) {
    if (t < o.t || t >= o.t + (o.d || 3)) continue;
    const a = clamp(Math.min((t - o.t) / 0.35, (o.t + o.d - t) / 0.35), 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    if (o.cite) {
      ctx.fillStyle = ACCENT;
      ctx.fillRect(672, 962, 4, 52);
      ctx.font = 'italic 23px Arial';
      ctx.fillStyle = 'rgba(220,225,232,0.8)';
      const words = o.cite.split(' ');
      let line = '', ly = 982;
      for (const w of words) {
        if (ctx.measureText(line + w).width > 430) { ctx.fillText(line, 690, ly); line = ''; ly += 26; }
        line += w + ' ';
      }
      ctx.fillText(line, 690, ly);
    } else {
      ctx.font = 'bold 54px Arial';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(o.text).width;
      ctx.fillStyle = PALE;
      ctx.fillText(o.text, 960, 218);
      ctx.fillStyle = ACCENT;
      ctx.fillRect(960 - tw / 2, 236, tw, 6);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  }
  ctx.textAlign = 'center';
}

// ── title + end cards ─────────────────────────────────────────────────────
function drawCards(ctx, t, S) {
  const card = (win, alpha, fn) => {
    if (!win || t < win[0] || t >= win[1]) return;
    const p = clamp(Math.min((t - win[0]) / 0.5, (win[1] - t) / 0.5), 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * p;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = p;
    fn();
    ctx.restore();
    ctx.textAlign = 'center';
  };
  card(S.titleCard, 0.97, () => {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALE;
    ctx.font = 'bold 60px Arial';
    ctx.fillText('What Did a Roman Lighthouse', 960, 470);
    ctx.fillText('Keeper Actually Do All Day?', 960, 548);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(810, 584, 300, 7);
    ctx.font = '26px Arial';
    ctx.fillStyle = 'rgba(214,210,196,0.6)';
    ctx.fillText('a 2-minute demo', 960, 642);
  });
  card(S.endCard, 0.94, () => {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALE;
    ctx.font = 'bold 56px Arial';
    ctx.fillText('That was the job.', 960, 500);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(830, 530, 260, 7);
    ctx.font = '30px Arial';
    ctx.fillText('Follow for more forgotten jobs.', 960, 600);
  });
}

// ── world compose ─────────────────────────────────────────────────────────
function drawWorld(ctx, t, S, R) {
  const cam = getCam(t, S);
  S._dbg.cam = cam;

  drawSky(ctx, t, S, R, cam);
  drawSea(ctx, t, S, R, cam);
  drawIsland(ctx, t, S, R, cam);

  // characters (main plane)
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  for (const name of Object.keys(S._chars)) {
    const c = S._chars[name];
    if (!c || c.feed) continue;
    const pal = PAL[c.pal] || PAL.ink;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }

  drawFace(ctx, t, S, cam);
  drawFlame(ctx, t, R, cam);
}

// ── frame composer ────────────────────────────────────────────────────────
function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = {};
  for (const key of Object.keys(S.flags || {})) R[key] = kfValLin(S.flags[key], t, 0);

  const chars = {};
  for (const name of Object.keys(S.chars)) {
    const c = S.chars[name];
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    const x = kfValSmooth(c.xk, t, c.x0 || 0);
    const y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const px = kfValSmooth(c.xk, t - 0.05, x), py = kfValSmooth(c.yk, t - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = require('./rig.js').gaitPhase(c, S.duration, S.fps || 30);
    chars[name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: require('./rig.js').gaitPhAt(c._gp, t),
      pose: poseAt(c.kfs, t),
      acc: c.acc, pal: c.pal || 'ink',
      feed: !!c.feed,
      noStep: !!c.noStep,
      tremble: kfVal(c.tremble, t, 0),
      sweat: kfVal(c.sweat, t, 0),
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  // standard kit grade + grain + vignette (tone 'paper' would gate these off)
  if ((S.tone || 'night') !== 'paper') {
    ctx.fillStyle = 'rgba(5,8,14,0.16)'; ctx.fillRect(0, 0, W, H);
    const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
    ctx.fillStyle = 'rgba(210,225,235,0.04)';
    for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
    const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,6,0.52)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  drawRain(ctx, t, R);

  for (const f of S.fx || []) {
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(250,249,246,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // captions: [t, txt, d, col] — ink on a paper card
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      let fs = 40;
      ctx.font = 'bold ' + fs + 'px Arial';
      while (fs > 24 && ctx.measureText(c.txt).width > 545) { fs -= 2; ctx.font = 'bold ' + fs + 'px Arial'; }
      const tw = ctx.measureText(c.txt).width;
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = 'rgba(2,3,6,0.78)';
      ctx.fillRect(960 - tw / 2 - 26, 96, tw + 52, 64);
      ctx.strokeStyle = 'rgba(120,130,145,0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(960 - tw / 2 - 26, 96, tw + 52, 64);
      ctx.globalAlpha = a;
      ctx.fillStyle = c.col || PALE;
      ctx.fillText(c.txt, 960, 142);
      ctx.globalAlpha = 1;
    }
  }

  drawOverlays(ctx, t, S);
  drawCards(ctx, t, S);
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
