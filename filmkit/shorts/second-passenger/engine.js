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
  // CAR INTERIOR — SIDE-VIEW CROSS-SECTION (cutaway diagram)
  // Car body: x=750-1050, roof y=500, floor y=820. Windshield right, rear left.
  // Everything important lives in x=750-1050 (608px crop shows x=656-1264).

  // Full-frame base (prevent crop-edge bars)
  ctx.fillStyle = '#06070a';
  ctx.fillRect(0, 0, W, H);

  // Night ground below the road line
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, toY(820), W, H - toY(820));

  // ── Road dashes (world space, do NOT shift with the car) ──
  const driving = (R.driving || 0) > 0.5;
  const roadOff = driving ? (t * 140) % 60 : 0;
  ctx.fillStyle = 'rgba(100,120,140,0.2)';
  for (let rx = 540; rx < 1260; rx += 60) {
    const x0 = rx - roadOff;
    ctx.fillRect(x0, toY(750) - 1.5 * z, 20 * z, 3 * z);
  }

  // ── Car shift for the drive-away ending (t >= 51) ──
  const shift = Math.max(0, t - 51) * 20;
  ctx.save();
  ctx.translate(shift * z, 0);

  // ── RAIN (outside, through windshield + rear window) ──
  const rainOff = (t * 40) % 200;
  ctx.strokeStyle = 'rgba(180,200,220,0.12)';
  ctx.lineWidth = 1;
  // windshield rain: 12 diagonal lines (30deg) in x=1050-1080
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(toS(1050), toY(500));
  ctx.lineTo(toS(1080), toY(620));
  ctx.lineTo(toS(1080), toY(820));
  ctx.lineTo(toS(1050), toY(820));
  ctx.closePath();
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const bx = 1048 + (i * 17) % 34;
    const by = 490 + ((i * 73 + rainOff) % 340);
    ctx.moveTo(toS(bx), toY(by));
    ctx.lineTo(toS(bx + 40), toY(by + 70));
  }
  ctx.stroke();
  ctx.restore();
  // rear-window rain: 10 diagonal lines in x=720-750
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(toS(750), toY(500));
  ctx.lineTo(toS(720), toY(620));
  ctx.lineTo(toS(720), toY(820));
  ctx.lineTo(toS(750), toY(820));
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(180,200,220,0.12)';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const bx = 722 + (i * 15) % 30;
    const by = 490 + ((i * 61 + rainOff) % 340);
    ctx.moveTo(toS(bx), toY(by));
    ctx.lineTo(toS(bx + 40), toY(by + 70));
  }
  ctx.stroke();
  ctx.restore();

  // ── CAR BODY ──
  // Rear window (back glass): diagonal (750,500)->(720,620)->(720,820)
  ctx.fillStyle = '#0a0e14';
  ctx.beginPath();
  ctx.moveTo(toS(750), toY(500));
  ctx.lineTo(toS(720), toY(620));
  ctx.lineTo(toS(720), toY(820));
  ctx.lineTo(toS(750), toY(820));
  ctx.closePath();
  ctx.fill();

  // Windshield (front glass): diagonal (1050,500)->(1080,620)->(1080,820)
  ctx.fillStyle = '#0a0e14';
  ctx.beginPath();
  ctx.moveTo(toS(1050), toY(500));
  ctx.lineTo(toS(1080), toY(620));
  ctx.lineTo(toS(1080), toY(820));
  ctx.lineTo(toS(1050), toY(820));
  ctx.closePath();
  ctx.fill();

  // Cabin fill (between roof and floor)
  ctx.fillStyle = '#0c0f15';
  ctx.fillRect(toS(750), toY(500), 300 * z, toY(820) - toY(500));

  // Roof
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 4 * z;
  ctx.beginPath();
  ctx.moveTo(toS(750), toY(500));
  ctx.lineTo(toS(1050), toY(500));
  ctx.stroke();

  // Floor
  ctx.fillStyle = '#0f1218';
  ctx.fillRect(toS(750), toY(820) - 6 * z, 300 * z, 6 * z);

  // Left wall (driver's door) — opens by shifting left
  const doorOpen = (R.doorOpen || 0) > 0.5;
  const doorShift = doorOpen ? 24 : 0;
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(toS(750 - doorShift), toY(500));
  ctx.lineTo(toS(750 - doorShift), toY(820));
  ctx.stroke();

  // Right wall (windshield frame)
  ctx.beginPath();
  ctx.moveTo(toS(1050), toY(500));
  ctx.lineTo(toS(1050), toY(820));
  ctx.stroke();

  // Back door — vertical line at x=770, shifts left when open
  const backDoor = (R.backDoor || 0) > 0.5;
  const backShift = backDoor ? 16 : 0;
  ctx.strokeStyle = '#1e242d';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.moveTo(toS(770 - backShift), toY(520));
  ctx.lineTo(toS(770 - backShift), toY(800));
  ctx.stroke();

  // Door line + handle (driver's door, x=880)
  ctx.beginPath();
  ctx.moveTo(toS(880), toY(520));
  ctx.lineTo(toS(880), toY(800));
  ctx.stroke();
  ctx.fillStyle = '#2a3040';
  ctx.fillRect(toS(885), toY(680), 8 * z, 4 * z);

  // ── DASHBOARD ──
  ctx.strokeStyle = '#1e242d';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(toS(820), toY(720));
  ctx.lineTo(toS(1040), toY(720));
  ctx.stroke();
  // Speedometer
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 1.5 * z;
  ctx.beginPath();
  ctx.arc(toS(960), toY(700), 12 * z, 0, TAU);
  ctx.stroke();
  // Needle (slow rotation)
  const na = Math.PI * 0.75 + 0.25 * Math.sin(t * 0.5);
  ctx.beginPath();
  ctx.moveTo(toS(960), toY(700));
  ctx.lineTo(toS(960 + 9 * Math.cos(na)), toY(700 + 9 * Math.sin(na)));
  ctx.stroke();
  // Red light
  ctx.fillStyle = '#c4463a';
  ctx.beginPath();
  ctx.arc(toS(1000), toY(710), 3 * z, 0, TAU);
  ctx.fill();

  // ── STEERING WHEEL ──
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.arc(toS(870), toY(700), 22 * z, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#2a3040';
  ctx.beginPath();
  ctx.arc(toS(870), toY(700), 4 * z, 0, TAU);
  ctx.fill();
  for (let a = 0; a < 3; a++) {
    const ang = a * TAU / 3;
    ctx.beginPath();
    ctx.moveTo(toS(870), toY(700));
    ctx.lineTo(toS(870 + 22 * Math.cos(ang)), toY(700 + 22 * Math.sin(ang)));
    ctx.stroke();
  }

  // ── DRIVER'S SEAT (left, x=800-870) ──
  ctx.strokeStyle = '#1e242d';
  ctx.lineWidth = 4 * z;
  ctx.beginPath();
  ctx.moveTo(toS(800), toY(650));
  ctx.lineTo(toS(800), toY(800));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(toS(800), toY(800));
  ctx.lineTo(toS(870), toY(800));
  ctx.stroke();
  ctx.fillStyle = '#1e242d';
  ctx.fillRect(toS(800), toY(640), 12 * z, 16 * z);

  // ── PASSENGER SEAT (right, x=910-980) ──
  ctx.beginPath();
  ctx.moveTo(toS(980), toY(650));
  ctx.lineTo(toS(980), toY(800));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(toS(910), toY(800));
  ctx.lineTo(toS(980), toY(800));
  ctx.stroke();
  ctx.fillRect(toS(975), toY(640), 12 * z, 16 * z);

  // ── BACK SEAT (behind driver, x=760-800) ──
  ctx.strokeStyle = '#1a1f28';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(toS(760), toY(650));
  ctx.lineTo(toS(760), toY(800));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(toS(760), toY(800));
  ctx.lineTo(toS(800), toY(800));
  ctx.stroke();

  // ── REARVIEW MIRROR (top center) — always TWO silhouettes ──
  ctx.fillStyle = 'rgba(100,120,150,0.12)';
  ctx.fillRect(toS(860), toY(520), 40 * z, 24 * z);
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 2 * z;
  ctx.strokeRect(toS(860), toY(520), 40 * z, 24 * z);
  // Left silhouette (head circle + body line)
  ctx.strokeStyle = '#57646f';
  ctx.lineWidth = 1.5 * z;
  ctx.beginPath();
  ctx.arc(toS(870), toY(529), 2.5 * z, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(toS(870), toY(531));
  ctx.lineTo(toS(870), toY(539));
  ctx.stroke();
  // Right silhouette — ALWAYS there. Even when the seat is empty.
  ctx.beginPath();
  ctx.arc(toS(890), toY(529), 2.5 * z, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(toS(890), toY(531));
  ctx.lineTo(toS(890), toY(539));
  ctx.stroke();

  // ── CEILING LIGHT (always on) ──
  ctx.fillStyle = '#3a3530';
  ctx.fillRect(toS(865), toY(505), 30 * z, 6 * z);
  const lg = ctx.createRadialGradient(
    toS(880), toY(510), 4 * z, toS(880), toY(510), 200 * z
  );
  lg.addColorStop(0, 'rgba(255,230,180,0.08)');
  lg.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(toS(680), toY(310), 400 * z, 600 * z);

  // ── TAILLIGHTS (the ending) ──
  if ((R.taillights || 0) > 0.5) {
    const fade = Math.max(0, Math.min(1, 1 - (t - 51) / 4));
    ctx.fillStyle = 'rgba(196,70,58,' + (0.3 * fade).toFixed(3) + ')';
    const tg = ctx.createRadialGradient(toS(740), toY(720), 2 * z, toS(740), toY(720), 30 * z);
    tg.addColorStop(0, 'rgba(196,70,58,' + (0.3 * fade).toFixed(3) + ')');
    tg.addColorStop(1, 'rgba(196,70,58,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(toS(710), toY(690), 60 * z, 60 * z);
    ctx.fillStyle = 'rgba(196,70,58,' + (0.4 + 0.6 * fade).toFixed(3) + ')';
    ctx.fillRect(toS(740), toY(700), 8 * z, 12 * z);
    ctx.fillRect(toS(740), toY(740), 8 * z, 12 * z);
  }

  ctx.restore(); // end car shift

  // Character shadows (hero + passenger when inside the car)
  if (S._chars) {
    for (const name of ['hero', 'passenger']) {
      const c = S._chars[name];
      if (!c || c.vis === 0) continue;
      const inside = c.x >= 740 && c.x <= 1060 && c.y <= 900;
      if (!inside) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(toS(c.x + 8), toY(817), 24 * z, 4.5 * z, 0, 0, TAU);
      ctx.fill();
    }
  }
}

// ── generic handheld-prop helper (uses the rig's hand debug points) ──
function drawProps(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.hero : null;
  const hv = S._dbg && S._dbg.hands ? S._dbg.hands.hero : null;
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
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }
  drawAccessories(ctx, t, S, R, toS, toY, cam.z);
  drawProps(ctx, t, S, R, toS, toY, cam.z);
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
