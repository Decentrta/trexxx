// ═══════════════════════════════════════════════════════════════════════════
// FILMKIT — SECURITY FEED engine (2D flat stickman)
//
// Contract with story.js / render.js / probe1.js (DO NOT CHANGE):
//   renderFrame(ctx, t, S)   draws one 1920×1080 frame
//   module.exports = { renderFrame, W, H }
//   S._dbg = { t, cam: {cx,cy,z}, hands: {name: {...}} }   ← probe1.js reads
//   S._chars = { name: {x, y, pose, ...} }                 ← probe1.js reads
//
// World: a night security office, flat side view. Desk + monitor (the CCTV
// display) right, nap armchair mid-left, storage door far left. The CCTV
// feed inside the monitor is the second "world": same room seen by the
// corner camera, drawn with its own projection, scanlines, timestamp and
// grain. Feed-only characters (feed: true in story.js) never draw in the
// room — they exist only inside the screen.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL,
} = require('./rig.js');

// ── geometry ──────────────────────────────────────────────────────────────
// Room: back wall 500..1300, wall top 464, floor 880. 1.6px/cm world.
const FLOOR = 880, WALL_T = 464, RW_L = 500, RW_R = 1300;
// Desk (right): top 740, slab 940..1210. Hero's chair behind it at x=1130.
const DESK_L = 940, DESK_R = 1210, DESK_Y = 740;
// Monitor on desk: shell (950,632)-(1092,740), screen (956,645)-(1086,731).
const MON = { sx0: 950, sy0: 632, sx1: 1092, sy1: 740, cx0: 956, cy0: 645, cx1: 1086, cy1: 731 };
// Nap armchair (mid-left) x 780..880, seat 806. Storage door far left 540..620.
// CCTV feed view: the corner camera sees world x 560..1240, y 500..880.
const FEED = { vx0: 560, vy0: 500, vx1: 1240, vy1: 880 };

// ── office furniture (flat, drawn through toS/toY) ────────────────────────
function drawOffice(ctx, t, S, R, toS, toY, z) {
  // back wall — flat, one tone, faint panel seams
  ctx.fillStyle = '#10141b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1a2130';
  ctx.fillRect(toS(RW_L), toY(WALL_T), (RW_R - RW_L) * z, toY(FLOOR) - toY(WALL_T));
  ctx.strokeStyle = 'rgba(70,84,108,0.18)';
  ctx.lineWidth = 1 * z;
  for (let px = 560; px <= 1260; px += 70) {
    ctx.beginPath(); ctx.moveTo(toS(px), toY(WALL_T)); ctx.lineTo(toS(px), toY(FLOOR)); ctx.stroke();
  }
  // floor
  ctx.fillStyle = '#10141b';
  ctx.fillRect(0, toY(FLOOR), W, H - toY(FLOOR));
  ctx.strokeStyle = '#242c3a';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(0, toY(FLOOR)); ctx.lineTo(W, toY(FLOOR)); ctx.stroke();

  // ceiling fluorescent panel + soft pool
  ctx.fillStyle = '#39404c';
  ctx.fillRect(toS(760), toY(470), 280 * z, 9 * z);
  ctx.fillStyle = 'rgba(210,225,235,0.5)';
  ctx.fillRect(toS(768), toY(472), 264 * z, 5 * z);
  const pool = ctx.createRadialGradient(toS(900), toY(700), 10 * z, toS(900), toY(700), 460 * z);
  pool.addColorStop(0, 'rgba(190,205,225,0.055)');
  pool.addColorStop(1, 'rgba(190,205,225,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, W, H);

  // storage door (far left, ajar)
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(toS(540), toY(640), 80 * z, toY(FLOOR) - toY(640));
  ctx.strokeStyle = '#2a3342';
  ctx.lineWidth = 3 * z;
  ctx.strokeRect(toS(540), toY(640), 80 * z, toY(FLOOR) - toY(640));
  ctx.fillStyle = '#3a4353';
  ctx.fillRect(toS(604), toY(748), 7 * z, 18 * z);

  // filing cabinet
  ctx.fillStyle = '#1f2634';
  ctx.fillRect(toS(660), toY(700), 70 * z, toY(FLOOR) - toY(700));
  ctx.strokeStyle = '#313b4d';
  ctx.lineWidth = 1.5 * z;
  ctx.strokeRect(toS(660), toY(700), 70 * z, toY(FLOOR) - toY(700));
  for (let i = 0; i < 3; i++) {
    const dy = 742 + i * 50;
    ctx.strokeRect(toS(672), toY(dy), 46 * z, 26 * z);
    ctx.fillStyle = '#39435a';
    ctx.fillRect(toS(686), toY(dy + 10), 18 * z, 4 * z);
  }

  // nap armchair (always EMPTY in the real room — that is the wrongness)
  ctx.fillStyle = '#232b3a';
  ctx.fillRect(toS(790), toY(726), 84 * z, 84 * z);            // back
  ctx.fillStyle = '#2a3344';
  ctx.fillRect(toS(790), toY(798), 84 * z, 16 * z);            // seat cushion
  ctx.fillStyle = '#1d2431';
  ctx.fillRect(toS(780), toY(770), 14 * z, 46 * z);            // armrest L
  ctx.fillRect(toS(870), toY(770), 14 * z, 46 * z);            // armrest R
  ctx.fillStyle = '#161c27';
  ctx.fillRect(toS(796), toY(814), 8 * z, toY(FLOOR) - toY(814));
  ctx.fillRect(toS(860), toY(814), 8 * z, toY(FLOOR) - toY(814));

  // desk: slab + modesty panel + legs
  ctx.fillStyle = '#2a3342';
  ctx.fillRect(toS(DESK_L), toY(DESK_Y), (DESK_R - DESK_L) * z, 10 * z);
  ctx.fillStyle = '#141a24';
  ctx.fillRect(toS(DESK_L + 10), toY(DESK_Y + 10), (DESK_R - DESK_L - 20) * z, 118 * z);
  ctx.fillStyle = '#202836';
  ctx.fillRect(toS(DESK_L + 6), toY(DESK_Y + 10), 8 * z, toY(FLOOR) - toY(DESK_Y + 10));
  ctx.fillRect(toS(DESK_R - 14), toY(DESK_Y + 10), 8 * z, toY(FLOOR) - toY(DESK_Y + 10));

  // desk clutter: keyboard, mug, papers
  ctx.fillStyle = '#1c2330';
  ctx.fillRect(toS(984), toY(731), 74 * z, 8 * z);
  ctx.strokeStyle = '#2c3546';
  ctx.lineWidth = 1 * z;
  for (let kx = 992; kx <= 1048; kx += 8) {
    ctx.beginPath(); ctx.moveTo(toS(kx), toY(733)); ctx.lineTo(toS(kx), toY(737)); ctx.stroke();
  }
  ctx.fillStyle = '#3a3226';
  ctx.fillRect(toS(1112), toY(722), 14 * z, 18 * z);
  ctx.strokeStyle = '#3a3226';
  ctx.beginPath(); ctx.arc(toS(1126), toY(729), 5 * z, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#232b38';
  ctx.fillRect(toS(1072), toY(726), 26 * z, 12 * z);

  // hero's desk chair (empty while he checks the room)
  ctx.fillStyle = '#202836';
  ctx.fillRect(toS(1096), toY(800), 68 * z, 12 * z);
  ctx.fillRect(toS(1164), toY(726), 9 * z, 86 * z);
  ctx.fillStyle = '#161c27';
  ctx.fillRect(toS(1102), toY(812), 7 * z, toY(FLOOR) - toY(812));
  ctx.fillRect(toS(1152), toY(812), 7 * z, toY(FLOOR) - toY(812));

  // wall clock
  ctx.strokeStyle = '#39435a';
  ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(toS(860), toY(520), 16 * z, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#8d97ab';
  ctx.lineWidth = 1.6 * z;
  const ck = t * 0.5;
  ctx.beginPath(); ctx.moveTo(toS(860), toY(520));
  ctx.lineTo(toS(860 + Math.sin(ck) * 9), toY(520 - Math.cos(ck) * 9)); ctx.stroke();

  // CCTV camera, top-right corner, watching the room
  ctx.save();
  ctx.translate(toS(1245), toY(512));
  ctx.rotate(0.5);
  ctx.fillStyle = '#252d3c';
  ctx.fillRect(-30 * z, -9 * z, 44 * z, 18 * z);
  ctx.fillStyle = '#10151d';
  ctx.fillRect(14 * z, -6 * z, 10 * z, 12 * z);
  ctx.restore();
  ctx.fillStyle = '#3a4353';
  ctx.fillRect(toS(1252), toY(464), 5 * z, toY(500) - toY(464));
  // LED blink + faint FOV wedge
  if ((t % 1.2) < 0.18) {
    const lg = ctx.createRadialGradient(toS(1238), toY(516), 0, toS(1238), toY(516), 9 * z);
    lg.addColorStop(0, 'rgba(220,60,50,0.9)');
    lg.addColorStop(1, 'rgba(220,60,50,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(toS(1238) - 9 * z, toY(516) - 9 * z, 18 * z, 18 * z);
  }
  ctx.fillStyle = 'rgba(150,190,170,0.028)';
  ctx.beginPath();
  ctx.moveTo(toS(1240), toY(516));
  ctx.lineTo(toS(700), toY(FLOOR));
  ctx.lineTo(toS(1240), toY(FLOOR));
  ctx.closePath(); ctx.fill();
}

// ── the CCTV feed inside the monitor ──────────────────────────────────────
// Corner-camera view of the SAME room. Feed-only characters live here.
// The feed is wrong on purpose: it shows the sleeping figure from t=0, it
// never shows the hero walking the room (19–30s), and from 30s it shows him
// back at the desk — so the screen holds two of him.
function drawFeed(ctx, t, S, R, toS, toY, z) {
  const sx0 = toS(MON.cx0), sy0 = toY(MON.cy0), sx1 = toS(MON.cx1), sy1 = toY(MON.cy1);
  const sw = sx1 - sx0, sh = sy1 - sy0;
  const kx = sw / (FEED.vx1 - FEED.vx0), ky = sh / (FEED.vy1 - FEED.vy0);

  ctx.save();
  ctx.beginPath(); ctx.rect(sx0, sy0, sw, sh); ctx.clip();

  // feed base transform: feed-world → screen
  ctx.translate(sx0, sy0);
  ctx.scale(kx, ky);
  ctx.translate(-FEED.vx0, -FEED.vy0);

  // feed room (CCTV night: grey-green, flat)
  ctx.fillStyle = '#0e1214';
  ctx.fillRect(FEED.vx0, FEED.vy0, FEED.vx1 - FEED.vx0, FEED.vy1 - FEED.vy0);
  ctx.fillStyle = '#151c1c';
  ctx.fillRect(FEED.vx0, FEED.vy0, FEED.vx1 - FEED.vx0, FLOOR - FEED.vy0);
  ctx.fillStyle = '#0d1114';
  ctx.fillRect(FEED.vx0, FLOOR, FEED.vx1 - FEED.vx0, FEED.vy1 - FLOOR);
  ctx.strokeStyle = 'rgba(120,160,140,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(FEED.vx0, FLOOR); ctx.lineTo(FEED.vx1, FLOOR); ctx.stroke();

  // feed furniture (simplified silhouettes)
  ctx.fillStyle = '#0a0e12';
  ctx.fillRect(540, 640, 80, FLOOR - 640);                    // door
  ctx.fillStyle = '#131a1a';
  ctx.fillRect(660, 700, 70, FLOOR - 700);                    // cabinet
  ctx.fillStyle = '#10171a';
  ctx.fillRect(790, 726, 84, 84);                             // armchair back
  ctx.fillRect(780, 770, 14, 46); ctx.fillRect(870, 770, 14, 46);
  ctx.fillStyle = '#0c1216';
  ctx.fillRect(DESK_L, DESK_Y, DESK_R - DESK_L, 10);          // desk
  ctx.fillRect(DESK_L + 10, DESK_Y + 10, DESK_R - DESK_L - 20, 118);
  ctx.fillRect(1096, 800, 68, 12); ctx.fillRect(1164, 726, 9, 86); // desk chair

  // feed characters — the sleeper (always) + live hero (only from feedTwo)
  const feedDraw = (c, t2) => {
    if (!c) return null;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.globalAlpha *= 0.92;
    const dbg = drawStick(ctx, c, c.pose, PAL[c.pal] || PAL.hero, t2);
    ctx.restore();
    return dbg;
  };
  const sl = S._chars.sleeper;
  const slDbg = feedDraw(sl, t);
  if ((R.feedTwo || 0) > 0.5) feedDraw(S._chars.hero, t);

  // the sleeper's eyes catch the lens (final beat)
  if (sl && slDbg && (R.eyes || 0) > 0.5) {
    const s = (sl.h || 280) / 300, r = 32 * s;
    // face center follows the headTurn (the kit's own eye placement)
    const fxBase = sl.x + slDbg.head[0] + 0.42 * 0.5 * r, fyBase = sl.y + slDbg.head[1] - 0.12 * r;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const dx of [-0.32, 0.32]) {
      const gx = fxBase + dx * r, gy = fyBase;
      const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, 18);
      g.addColorStop(0, 'rgba(248,252,255,1)');
      g.addColorStop(0.3, 'rgba(205,230,250,0.75)');
      g.addColorStop(1, 'rgba(150,190,225,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - 19, gy - 19, 38, 38);
      ctx.fillStyle = 'rgba(250,253,255,1)';
      ctx.beginPath(); ctx.arc(gx, gy, 3.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  // ── screen-space CCTV dressing ──
  ctx.fillStyle = 'rgba(110,150,125,0.07)';
  ctx.fillRect(sx0, sy0, sw, sh);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = Math.max(1, 1.2 * z);
  for (let ly = sy0 + 3 * z; ly < sy1; ly += 3 * z) {
    ctx.beginPath(); ctx.moveTo(sx0, ly); ctx.lineTo(sx1, ly); ctx.stroke();
  }
  const bandY = sy0 + ((t * 26) % sh);
  const bg = ctx.createLinearGradient(0, bandY - 8 * z, 0, bandY + 8 * z);
  bg.addColorStop(0, 'rgba(200,235,215,0)');
  bg.addColorStop(0.5, 'rgba(200,235,215,0.05)');
  bg.addColorStop(1, 'rgba(200,235,215,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(sx0, bandY - 8 * z, sw, 16 * z);
  const nr = mulberry32(Math.floor(t * 30) * 97 + 5);
  ctx.fillStyle = 'rgba(190,215,200,0.10)';
  for (let i = 0; i < 26; i++) ctx.fillRect(sx0 + nr() * sw, sy0 + nr() * sh, 1.6 * z, 1.6 * z);

  // timestamp + REC (screen space)
  const sec = Math.floor(t) % 60, min = 14 + Math.floor((14 + t) / 60);
  const ts = 'CAM 02  02:' + String(min).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  ctx.font = 'bold ' + Math.max(7, 8.5 * z) + 'px Arial';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(190,235,205,0.85)';
  ctx.fillText(ts, sx0 + 5 * z, sy0 + 11 * z);
  if ((t % 1) < 0.55) {
    ctx.fillStyle = 'rgba(230,80,70,0.95)';
    ctx.beginPath(); ctx.arc(sx1 - 22 * z, sy0 + 8 * z, 3 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(220,225,215,0.8)';
    ctx.fillText('REC', sx1 - 17 * z, sy0 + 11 * z);
  }
  ctx.textAlign = 'center';

  // screen frame highlight
  ctx.strokeStyle = 'rgba(130,160,145,0.25)';
  ctx.lineWidth = 1.2 * z;
  ctx.strokeRect(sx0, sy0, sw, sh);
}

// ── monitor shell (drawn in the room, feed inside) ────────────────────────
function drawMonitorShell(ctx, t, S, R, toS, toY, z) {
  ctx.strokeStyle = '#39435a';
  ctx.lineWidth = 1.6 * z;
  ctx.strokeRect(toS(MON.sx0), toY(MON.sy0), (MON.sx1 - MON.sx0) * z, (MON.sy1 - MON.sy0) * z);
  ctx.fillStyle = '#1c2330';
  ctx.fillRect(toS(1008), toY(MON.sy1), 26 * z, 6 * z);
  ctx.fillStyle = 'rgba(120,220,160,0.8)';
  ctx.fillRect(toS(MON.sx1 - 10), toY(MON.sy1 - 8), 3.5 * z, 3.5 * z);
  // soft screen glow spilling onto the desk
  const gg = ctx.createRadialGradient(
    toS((MON.cx0 + MON.cx1) / 2), toY((MON.cy0 + MON.cy1) / 2), 8 * z,
    toS((MON.cx0 + MON.cx1) / 2), toY((MON.cy0 + MON.cy1) / 2), 150 * z);
  const glowK = 0.05 + 0.03 * (R.eyes || 0);
  gg.addColorStop(0, 'rgba(150,200,175,' + glowK + ')');
  gg.addColorStop(1, 'rgba(150,200,175,0)');
  ctx.fillStyle = gg;
  ctx.fillRect(toS(MON.cx0 - 120), toY(MON.cy0 - 120), (MON.cx1 - MON.cx0 + 240) * z, (MON.cy1 - MON.cy0 + 240) * z);
}

// ── world switch + camera + character drawing ─────────────────────────────
function drawWorld(ctx, t, S, R) {
  const shots = S.shots;
  let idx = 0;
  for (let k = 0; k < shots.length; k++) if (t >= shots[k][0]) idx = k;
  // 0.9s eased dolly between shots (position + zoom blend together)
  const a = shots[idx];
  let cx = a[1], cy = a[2], z = a[3];
  if (idx > 0) {
    const b = shots[idx - 1], D = 0.9;
    const p = clamp((t - a[0]) / D, 0, 1);
    const e = p * p * (3 - 2 * p);
    cx = b[1] + (a[1] - b[1]) * e;
    cy = b[2] + (a[2] - b[2]) * e;
    z = b[3] + (a[3] - b[3]) * e;
  }
  const cam = { cx, cy, z };
  S._dbg.cam = cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  drawOffice(ctx, t, S, R, toS, toY, cam.z);

  // room characters (feed-only chars skipped — they live in the screen)
  const names = Object.keys(S._chars);
  for (const name of names) {
    const c = S._chars[name];
    if (!c || c.feed) continue;
    const pal = PAL[c.pal] || PAL.hero;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }

  drawFeed(ctx, t, S, R, toS, toY, cam.z);
  drawMonitorShell(ctx, t, S, R, toS, toY, cam.z);
}

// ── frame composer ────────────────────────────────────────────────────────
function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = { scene: kfStep(S.scene, t, 0) };
  for (const key of Object.keys(S.flags || {})) R[key] = kfVal(S.flags[key], t, 0);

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
      acc: c.acc, pal: c.pal || 'hero',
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
  ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  // grade (cold, dim office)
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
  // captions: [t, txt, d, col]
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      let fs = 40;
      ctx.font = 'bold ' + fs + 'px Arial';
      while (fs > 24 && ctx.measureText(c.txt).width > 545) { fs -= 2; ctx.font = 'bold ' + fs + 'px Arial'; }
      const tw = ctx.measureText(c.txt).width;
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
