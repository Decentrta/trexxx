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

// ── DRIVE MODEL (v3): one continuous state every motion reads. ──
// Cruise at V0 world px/s, linear brake T_BRAKE→T_STOP, then parked.
// Road dashes, streetlight poles, wheel spokes and lamp light all derive
// from dist(t) — so braking decelerates the whole world together.
const V0 = 480, T_BRAKE = 35.0, T_STOP = 37.0;
function vel(t) {
  if (t < T_BRAKE) return V0;
  if (t < T_STOP) return V0 * (T_STOP - t) / (T_STOP - T_BRAKE);
  return 0;
}
function dist(t) {
  if (t <= T_BRAKE) return V0 * t;
  const u = Math.min(t, T_STOP) - T_BRAKE, D = T_STOP - T_BRAKE;
  return V0 * T_BRAKE + V0 * (u - u * u / (2 * D));
}
// streetlight pass factor: lamps every LAMP_SP world px in road space;
// light = gaussian of the nearest lamp's distance to the car. Continuous
// under braking (poles slow with the car). Parked: one steady light (0.55).
const LAMP_SP = 1152, CARC = 840;   // pass period 2.4 s at cruise
function lampLight(t) {
  if (vel(t) / V0 <= 0.02) return 0.55;
  let m = 0;
  for (let k = -1; k < 12; k++) {
    const lx = CARC + LAMP_SP * k - dist(t);
    m = Math.max(m, Math.exp(-Math.pow((lx - CARC) / 300, 2)));
  }
  return m;
}

// ── placeholder world: a bare room (desk, chair, window, lamp, door) ──
function drawRoom(ctx, t, S, R, toS, toY, z) {
  // CAR INTERIOR — 2.5D, camera in the back seat looking forward.
  // Depth model: far (windshield/road/dash) -> mid (front seatbacks) -> chars.
  // Anchors preserved from the spec so story.js shots still frame:
  //   mirror (860-900, 520-544), driver seat x=840, passenger seat x=940,
  //   dashboard band y~690-758, floor/feet line y=820.
  const driving = (R.driving || 0) > 0.5;
  const doorOpen = (R.doorOpen || 0) > 0.5;
  const backDoor = (R.backDoor || 0) > 0.5;
  const tail = (R.taillights || 0) > 0.5;
  const street = lampLight(t);

  // ── EXTERIOR SIDE-VIEW (establishing): the whole car in its world ──
  // Opening reveal: tight on the driver -> camera dollies out to the full car
  // on the road (body, wheels, lane dashes, passing streetlights).
  if ((R.extCar || 0) > 0.5) {
    // road surface line = wheel contact (wheel bottoms at y=865)
    const GND = 866;
    const sky = ctx.createLinearGradient(0, 0, 0, toY(GND));
    sky.addColorStop(0, '#05070d');
    sky.addColorStop(0.6, '#0a141c');
    sky.addColorStop(1, '#05080b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, toY(GND));
    // ground + road
    ctx.fillStyle = '#101720';
    ctx.fillRect(0, toY(GND), W, H - toY(GND));
    // horizon edge so the ground reads
    ctx.strokeStyle = 'rgba(95,115,140,0.35)';
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(0, toY(GND)); ctx.lineTo(W, toY(GND)); ctx.stroke();
    // moving lane dashes (world space)
    const dEx = dist(t);
    ctx.fillStyle = '#2e3d47';
    for (let i = 0; i < 14; i++) {
      const dx = (((i * 445 - dEx) % 5340) + 5340) % 5340 - 500;
      ctx.fillRect(toS(dx), toY(918), 60 * z, 7 * z);
      ctx.fillRect(toS(dx + 65), toY(990), 40 * z, 5 * z);
    }
    // streetlight poles passing (behind the car)
    for (let i = 0; i < 5; i++) {
      const px = ((((i * 1234 - dEx + 700) % 6170) + 6170) % 6170) - 500;
      ctx.strokeStyle = '#2b3a44';
      ctx.lineWidth = 6 * z;
      ctx.beginPath();
      ctx.moveTo(toS(px), toY(GND));
      ctx.lineTo(toS(px), toY(300));
      ctx.lineTo(toS(px + 40), toY(310));
      ctx.stroke();
      const pg = ctx.createRadialGradient(toS(px + 40), toY(315), 2 * z, toS(px + 40), toY(315), 90 * z);
      pg.addColorStop(0, 'rgba(255,190,90,0.8)');
      pg.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = pg;
      ctx.fillRect(toS(px - 60), toY(225), 200 * z, 200 * z);
    }
    // car body (side view facing right, cutaway cabin — 1.6px/cm world)
    ctx.fillStyle = '#14233a';
    ctx.beginPath();
    ctx.moveTo(toS(618), toY(835));
    ctx.lineTo(toS(626), toY(716));
    ctx.quadraticCurveTo(toS(630), toY(660), toS(668), toY(640));
    ctx.quadraticCurveTo(toS(706), toY(580), toS(775), toY(571));
    ctx.lineTo(toS(940), toY(571));
    ctx.quadraticCurveTo(toS(1005), toY(580), toS(1030), toY(648));
    ctx.quadraticCurveTo(toS(1070), toY(668), toS(1088), toY(710));
    ctx.quadraticCurveTo(toS(1096), toY(740), toS(1096), toY(775));
    ctx.lineTo(toS(1096), toY(835));
    ctx.closePath();
    ctx.fill();
    // wheel wells (dark arches so the wheels sit IN the body)
    ctx.fillStyle = '#07090d';
    for (const wx of [715, 975]) {
      ctx.beginPath();
      ctx.arc(toS(wx), toY(835), 42 * z, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    }
    // cabin cutaway (occupants are drawn over this by the engine)
    ctx.fillStyle = '#0a1018';
    ctx.fillRect(toS(660), toY(585), 345 * z, 235 * z);
    // glass band + pillars + beltline (so the shell reads as a car)
    ctx.fillStyle = '#0d1420';
    ctx.fillRect(toS(662), toY(587), 341 * z, 58 * z);
    ctx.strokeStyle = '#1a202c';
    ctx.lineWidth = 5 * z;
    ctx.beginPath();
    ctx.moveTo(toS(800), toY(587)); ctx.lineTo(toS(800), toY(645));
    ctx.moveTo(toS(955), toY(587)); ctx.lineTo(toS(988), toY(645));
    ctx.moveTo(toS(692), toY(587)); ctx.lineTo(toS(665), toY(645));
    ctx.stroke();
    ctx.strokeStyle = '#1c2430';
    ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.moveTo(toS(660), toY(645)); ctx.lineTo(toS(1005), toY(645)); ctx.stroke();
    ctx.strokeStyle = '#243040';
    ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.moveTo(toS(700), toY(571)); ctx.lineTo(toS(955), toY(571)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(800), toY(645)); ctx.lineTo(toS(800), toY(820)); ctx.stroke();
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(toS(928), toY(700), 10 * z, 4 * z);
    // seat + wheel hints (match the interior cutaway anchors)
    ctx.strokeStyle = '#4d4a40';
    ctx.lineWidth = 6 * z;
    ctx.beginPath(); ctx.moveTo(toS(792), toY(810)); ctx.lineTo(toS(783), toY(656)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(712), toY(810)); ctx.lineTo(toS(703), toY(656)); ctx.stroke();
    ctx.strokeStyle = '#778899';
    ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.arc(toS(904), toY(700), 20 * z, 0, TAU); ctx.stroke();
    // headlight beam
    ctx.fillStyle = 'rgba(255,230,160,0.10)';
    ctx.beginPath();
    ctx.moveTo(toS(1088), toY(678));
    ctx.lineTo(toS(1300), toY(640));
    ctx.lineTo(toS(1300), toY(760));
    ctx.closePath();
    ctx.fill();
    // wheels + rotating spokes
    const wr2 = dEx / 100;
    for (const wx of [715, 975]) {
      ctx.fillStyle = '#050505';
      ctx.strokeStyle = '#556070';
      ctx.lineWidth = 4 * z;
      ctx.beginPath(); ctx.ellipse(toS(wx), toY(835), 34 * z, 31 * z, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#778899';
      ctx.lineWidth = 3 * z;
      for (let k = 0; k < 3; k++) {
        const an = wr2 + k * (TAU / 3);
        ctx.beginPath();
        ctx.moveTo(toS(wx), toY(835));
        ctx.lineTo(toS(wx + 24 * Math.cos(an)), toY(835 + 22 * Math.sin(an)));
        ctx.stroke();
      }
    }
    // warm streetlight wash on the body
    const st2 = lampLight(t);
    if (st2 > 0.03) {
      ctx.fillStyle = 'rgba(255,185,105,' + (0.07 * st2).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    return;
  }

  // ── EXTERIOR MODE (ending): car drives away, seen from the road ──
  if (tail) {
    ctx.fillStyle = '#04050a';
    ctx.fillRect(0, 0, W, H);
    // wet road
    ctx.fillStyle = '#07080c';
    ctx.fillRect(0, toY(838), W, H - toY(838));
    ctx.strokeStyle = 'rgba(90,105,130,0.18)';
    ctx.lineWidth = 2 * z;
    for (let i = 0; i < 5; i++) {
      const ly = toY(900 + i * 46);
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke();
    }
    // faint rain
    ctx.strokeStyle = 'rgba(180,200,220,0.10)';
    ctx.lineWidth = 1;
    const roff = (t * 40) % 200;
    for (let i = 0; i < 14; i++) {
      const bx = ((i * 131) % 1240) - 100;
      const by = 300 + ((i * 71 + roff) % 700);
      ctx.beginPath();
      ctx.moveTo(bx, by); ctx.lineTo(bx + 14, by + 26);
      ctx.stroke();
    }

    const dt2 = t - 51;
    const shift = 20 * dt2 + 10 * dt2 * dt2;   // car accelerates away
    const lockFlash = (dt2 > 0.95 && dt2 < 1.08) || (dt2 > 1.2 && dt2 < 1.33);
    const s2 = 1 - Math.min(0.12, dt2 * 0.02);
    const fade = Math.max(0, Math.min(1, 1 - dt2 / 4));
    const cx0 = 895 + shift;   // car centre in world x
    // car: roof y~571, wheels y~835 — matches the 280-tall characters
    const roof = 571, floorY = 835;

    // car silhouette (rear 3/4, rounded)
    ctx.fillStyle = '#0b0d13';
    ctx.beginPath();
    ctx.moveTo(toS(cx0 - 195 * s2), toY(floorY));                   // rear bumper L
    ctx.lineTo(toS(cx0 - 195 * s2), toY(roof + 105));
    ctx.quadraticCurveTo(toS(cx0 - 180 * s2), toY(roof + 28), toS(cx0 - 120 * s2), toY(roof)); // rear pillar
    ctx.lineTo(toS(cx0 + 150 * s2), toY(roof));                     // roof
    ctx.quadraticCurveTo(toS(cx0 + 195 * s2), toY(roof + 45), toS(cx0 + 198 * s2), toY(roof + 130)); // windshield slope
    ctx.lineTo(toS(cx0 + 198 * s2), toY(floorY));
    ctx.closePath();
    ctx.fill();
    // rear window glint
    ctx.fillStyle = 'rgba(60,75,100,0.20)';
    ctx.fillRect(toS(cx0 - 160 * s2), toY(roof + 30), 110 * s2 * z, 46 * s2 * z);
    // wheels + rotating spokes (motion you can SEE)
    const wr = shift / 30;
    for (const wx of [cx0 - 140 * s2, cx0 + 148 * s2]) {
      ctx.fillStyle = '#040506';
      ctx.beginPath(); ctx.ellipse(toS(wx), toY(floorY), 31 * s2 * z, 27 * s2 * z, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a4150';
      ctx.lineWidth = 1.5 * z;
      for (let k = 0; k < 3; k++) {
        const an = wr + k * (TAU / 3);
        ctx.beginPath();
        ctx.moveTo(toS(wx), toY(floorY));
        ctx.lineTo(toS(wx + 22 * Math.cos(an) * s2), toY(floorY + 19 * Math.sin(an) * s2));
        ctx.stroke();
      }
    }

    // taillights + glow + wet reflection
    const lx = cx0 - 188 * s2;
    const ly = roof + 120;
    const tg = ctx.createRadialGradient(toS(lx), toY(ly), 2 * z, toS(lx), toY(ly), 70 * z);
    tg.addColorStop(0, 'rgba(196,70,58,' + Math.min(1, 0.4 * fade * (lockFlash ? 1.8 : 1)).toFixed(3) + ')');
    tg.addColorStop(1, 'rgba(196,70,58,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(toS(lx) - 80 * z, toY(ly) - 80 * z, 160 * z, 160 * z);
    ctx.fillStyle = 'rgba(210,60,48,' + Math.min(1, (0.55 + 0.45 * fade) * (lockFlash ? 1.5 : 1)).toFixed(3) + ')';
    ctx.fillRect(toS(lx), toY(ly - 14), 11 * s2 * z, 22 * s2 * z);
    ctx.fillRect(toS(lx), toY(ly + 30), 11 * s2 * z, 22 * s2 * z);
    const refl = ctx.createLinearGradient(0, toY(floorY + 10), 0, toY(floorY + 210));
    refl.addColorStop(0, 'rgba(196,70,58,' + (0.22 * fade).toFixed(3) + ')');
    refl.addColorStop(1, 'rgba(196,70,58,0)');
    ctx.fillStyle = refl;
    ctx.fillRect(toS(lx - 6), toY(floorY + 10), 28 * z, 200 * s2 * z);

    // puddle under the driver (hero drawn by engine at 720,880)
    ctx.fillStyle = 'rgba(25,32,44,0.5)';
    ctx.beginPath();
    ctx.ellipse(toS(724), toY(905), 46 * z, 8 * z, 0, 0, TAU);
    ctx.fill();

    // roadside streetlight + warm pool over the stranded driver
    ctx.strokeStyle = '#232a34';
    ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(toS(620), toY(300)); ctx.lineTo(toS(620), toY(838)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(620), toY(310)); ctx.lineTo(toS(690), toY(322)); ctx.stroke();
    const pl = ctx.createRadialGradient(toS(690), toY(326), 2 * z, toS(690), toY(326), 110 * z);
    pl.addColorStop(0, 'rgba(255,190,110,0.30)');
    pl.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = pl;
    ctx.fillRect(toS(580), toY(216), 220 * z, 220 * z);
    const pool = ctx.createRadialGradient(toS(720), toY(885), 4 * z, toS(720), toY(885), 150 * z);
    pool.addColorStop(0, 'rgba(255,195,120,0.10)');
    pool.addColorStop(1, 'rgba(255,195,120,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(toS(570), toY(735), 300 * z, 300 * z);
    return;
  }

  // ── INTERIOR MODE — side cutaway (the reference look) ──
  // World at 1.6px/cm: person 280px = 175cm. Cabin: roof 585, beltline 645,
  // floor 820. Car faces right: wheel (904,700) r26, driver x=840,
  // passenger bench x=760, rear bench x=680. Seated head top 605 -> 20px
  // of headroom, wheel at chest height, big car around a small figure.
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, W, H);

  const ROOF = 585, BELT = 645, FLR = 820;
  const dIn = dist(t);
  const roff2 = (t * 40) % 200;
  const streetI = lampLight(t);

  // body shell (fills the frame; the cabin is carved into it below)
  ctx.fillStyle = '#0f151e';
  ctx.fillRect(0, 0, W, H);

  // ── glass band: night outside, passing lamps, rain ──
  ctx.fillStyle = '#080d16';
  ctx.fillRect(0, toY(ROOF), W, toY(BELT) - toY(ROOF));
  for (let k = -1; k < 12; k++) {
    const lx = CARC + LAMP_SP * k - dIn;
    if (lx < -300 || lx > 1800) continue;
    const a = Math.exp(-Math.pow((lx - CARC) / 300, 2));
    const pg = ctx.createRadialGradient(toS(lx), toY(615), 2 * z, toS(lx), toY(615), 130 * z);
    pg.addColorStop(0, 'rgba(255,190,105,' + (0.34 * a).toFixed(3) + ')');
    pg.addColorStop(1, 'rgba(255,190,105,0)');
    ctx.fillStyle = pg;
    ctx.fillRect(toS(lx) - 140 * z, toY(615) - 90 * z, 280 * z, 180 * z);
    ctx.strokeStyle = 'rgba(160,175,200,' + (0.25 * a).toFixed(3) + ')';
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(toS(lx), toY(ROOF));
    ctx.lineTo(toS(lx), toY(BELT));
    ctx.stroke();
  }
  // rain streaks in the glass band
  ctx.strokeStyle = 'rgba(180,200,220,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const bx = 620 + ((i * 97) % 520);
    const q = ((i * 61 + roff2) % 120) / 120;
    const by = ROOF + q * (BELT - ROOF - 14);
    ctx.beginPath();
    ctx.moveTo(toS(bx), toY(by));
    ctx.lineTo(toS(bx - 5), toY(by + 12));
    ctx.stroke();
  }

  // ── roof + headliner + dome light ──
  ctx.fillStyle = '#141a24';
  ctx.fillRect(0, 0, W, toY(ROOF));
  ctx.fillStyle = '#3a3530';
  ctx.fillRect(toS(852), toY(572), 26 * z, 6 * z);
  const dg = ctx.createRadialGradient(toS(865), toY(580), 3 * z, toS(865), toY(580), 110 * z);
  dg.addColorStop(0, 'rgba(255,230,180,0.10)');
  dg.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = dg;
  ctx.fillRect(toS(755), toY(470), 220 * z, 220 * z);

  // ── pillars ──
  ctx.strokeStyle = '#1a202c';
  ctx.lineWidth = 6 * z;
  ctx.beginPath();
  ctx.moveTo(toS(800), toY(ROOF)); ctx.lineTo(toS(800), toY(BELT));          // B-pillar
  ctx.moveTo(toS(955), toY(ROOF)); ctx.lineTo(toS(990), toY(BELT));          // A-pillar
  ctx.moveTo(toS(690), toY(ROOF)); ctx.lineTo(toS(662), toY(BELT));          // C-pillar
  ctx.stroke();

  // ── rear-view mirror: ALWAYS two silhouettes (the horror) ──
  ctx.strokeStyle = '#3a4250';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(940), toY(ROOF)); ctx.lineTo(toS(940), toY(590)); ctx.stroke();
  ctx.fillStyle = 'rgba(100,120,150,0.12)';
  ctx.fillRect(toS(920), toY(590), 40 * z, 22 * z);
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 2 * z;
  ctx.strokeRect(toS(920), toY(590), 40 * z, 22 * z);
  ctx.strokeStyle = '#57646f';
  ctx.lineWidth = 1.5 * z;
  ctx.beginPath(); ctx.arc(toS(931), toY(598), 2.5 * z, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(931), toY(600)); ctx.lineTo(toS(931), toY(607)); ctx.stroke();
  ctx.beginPath(); ctx.arc(toS(949), toY(598), 2.5 * z, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(949), toY(600)); ctx.lineTo(toS(949), toY(607)); ctx.stroke();
  // swaying air freshener (damped when parked)
  const swA = Math.sin(t * 3.1) * (0.8 + 4.2 * vel(t) / V0);
  ctx.strokeStyle = '#4a5462';
  ctx.lineWidth = 1 * z;
  ctx.beginPath();
  ctx.moveTo(toS(940), toY(612));
  ctx.lineTo(toS(940 + swA * 0.4), toY(622));
  ctx.stroke();
  ctx.fillStyle = '#3d4652';
  ctx.beginPath();
  ctx.arc(toS(940 + swA * 0.4), toY(624), 2.5 * z, 0, TAU);
  ctx.fill();

  // ── below the beltline: door panels, floor, rocker ──
  ctx.fillStyle = '#10141c';
  ctx.fillRect(0, toY(BELT), W, toY(856) - toY(BELT));
  ctx.strokeStyle = '#202734';
  ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(toS(630), toY(FLR)); ctx.lineTo(toS(1008), toY(FLR)); ctx.stroke();
  // footwell shade under the dash
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(toS(950), toY(748), 58 * z, toY(820) - toY(748));
  // door shut-lines + handles
  ctx.strokeStyle = '#1d2430';
  ctx.lineWidth = 2 * z;
  ctx.beginPath();
  ctx.moveTo(toS(800), toY(BELT)); ctx.lineTo(toS(800), toY(845));
  ctx.moveTo(toS(666), toY(BELT)); ctx.lineTo(toS(666), toY(845));
  ctx.moveTo(toS(666), toY(845)); ctx.lineTo(toS(1090), toY(845));
  ctx.stroke();
  ctx.fillStyle = '#2a3040';
  ctx.fillRect(toS(928), toY(700), 10 * z, 4 * z);
  ctx.fillRect(toS(694), toY(700), 10 * z, 4 * z);
  if (doorOpen) {   // driver's door swung open: dark opening + lit edge
    ctx.fillStyle = '#020304';
    ctx.fillRect(toS(802), toY(BELT), 146 * z, toY(843) - toY(BELT));
    ctx.strokeStyle = '#3a4254';
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(toS(802), toY(BELT)); ctx.lineTo(toS(802), toY(843)); ctx.stroke();
  }
  if (backDoor) {
    ctx.fillStyle = '#020304';
    ctx.fillRect(toS(668), toY(BELT), 130 * z, toY(843) - toY(BELT));
    ctx.strokeStyle = '#3a4254';
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(toS(668), toY(BELT)); ctx.lineTo(toS(668), toY(843)); ctx.stroke();
  }

  // ── dashboard + instrument cluster with live speed readout ──
  ctx.fillStyle = '#14161c';
  ctx.beginPath();
  ctx.moveTo(toS(898), toY(668));
  ctx.lineTo(toS(1005), toY(662));
  ctx.lineTo(toS(1005), toY(748));
  ctx.lineTo(toS(898), toY(748));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#232733';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(898), toY(668)); ctx.lineTo(toS(1005), toY(662)); ctx.stroke();
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 1.5 * z;
  ctx.beginPath(); ctx.arc(toS(952), toY(700), 13 * z, 0, TAU); ctx.stroke();
  const na = Math.PI * 0.75 + (vel(t) / V0) * Math.PI * 0.5;
  ctx.beginPath();
  ctx.moveTo(toS(952), toY(700));
  ctx.lineTo(toS(952 + 9 * Math.cos(na)), toY(700 + 9 * Math.sin(na)));
  ctx.stroke();
  const kmh = Math.round((vel(t) / V0) * 40);
  ctx.fillStyle = '#8d9ab2';
  ctx.font = (11 * z).toFixed(1) + 'px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(String(kmh), toS(952), toY(726));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c4463a';
  ctx.beginPath(); ctx.arc(toS(982), toY(712), 3 * z, 0, TAU); ctx.fill();

  // ── steering wheel: face-on circle at chest height (reference) ──
  ctx.strokeStyle = '#2a3040';
  ctx.lineWidth = 3.5 * z;
  ctx.beginPath(); ctx.ellipse(toS(904), toY(700), 26 * z, 26 * z, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#2a3040';
  ctx.beginPath(); ctx.arc(toS(904), toY(700), 4 * z, 0, TAU); ctx.fill();
  const wrot = 0.6 + dIn / 240;
  for (let k = 0; k < 3; k++) {
    const ang = wrot + k * (TAU / 3);
    ctx.beginPath();
    ctx.moveTo(toS(904), toY(700));
    ctx.lineTo(toS(904 + 26 * Math.cos(ang)), toY(700 + 26 * Math.sin(ang)));
    ctx.stroke();
  }

  // ── hood, headlight, tail (body details beyond the cabin) ──
  ctx.strokeStyle = '#1a212c';
  ctx.lineWidth = 2.5 * z;
  ctx.beginPath();
  ctx.moveTo(toS(1005), toY(645)); ctx.lineTo(toS(1078), toY(668)); ctx.lineTo(toS(1090), toY(720));
  ctx.moveTo(toS(645), toY(645)); ctx.lineTo(toS(620), toY(690)); ctx.lineTo(toS(618), toY(760));
  ctx.stroke();
  ctx.fillStyle = '#3d4450';
  ctx.beginPath(); ctx.arc(toS(1082), toY(690), 5 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a2622';
  ctx.beginPath(); ctx.arc(toS(624), toY(690), 4 * z, 0, TAU); ctx.fill();
  if (driving) {   // headlight beam reaching out front
    ctx.fillStyle = 'rgba(255,230,160,0.08)';
    ctx.beginPath();
    ctx.moveTo(toS(1088), toY(678));
    ctx.lineTo(toS(1300), toY(640));
    ctx.lineTo(toS(1300), toY(760));
    ctx.closePath();
    ctx.fill();
  }

  // ── seats in profile (sitters are drawn INTO them by the engine) ──
  // cushion top at hip height (chair pose sits the hip 74*s above yk=820)
  const seatProf = (bx, hr) => {
    ctx.fillStyle = '#161b24';
    ctx.fillRect(toS(bx + 14), toY(762), 20 * z, toY(820) - toY(762));   // pedestal
    ctx.strokeStyle = '#20262f';
    ctx.lineWidth = 9 * z;
    ctx.beginPath();
    ctx.moveTo(toS(bx), toY(810));
    ctx.lineTo(toS(bx - 9), toY(hr + 16));
    ctx.stroke();
    ctx.fillStyle = '#232a34';
    ctx.beginPath();
    ctx.ellipse(toS(bx - 11), toY(hr), 9 * z, 8 * z, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1b212b';
    ctx.beginPath();
    ctx.ellipse(toS(bx + 34), toY(766), 36 * z, 7 * z, 0, 0, TAU);
    ctx.fill();
  };
  seatProf(640, 668);   // rear bench
  seatProf(712, 640);   // passenger seat
  seatProf(792, 640);   // driver seat

  // character shadows on the cushions
  if (S._chars) {
    for (const name of ['hero', 'passenger']) {
      const c = S._chars[name];
      if (!c || c.vis === 0) continue;
      if (c.x < 600 || c.x > 1000 || c.y > 860) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(toS(c.x), toY(760), 26 * z, 5 * z, 0, 0, TAU);
      ctx.fill();
    }
  }

  // the world lighting the cabin: warm streetlight sweep
  if (streetI > 0.03) {
    ctx.fillStyle = 'rgba(255,185,105,' + (0.09 * streetI).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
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
  let idx = 0;
  for (let i = 0; i < shots.length; i++) if (t >= shots[i][0]) idx = i;
  const drift = 8 * idx, zg = 1 + 0.012 * idx;
  let cam = { cx: shots[idx][1] + drift, cy: shots[idx][2], z: shots[idx][3] * zg };
  // eased dolly: 0.9s smoothstep blend from the previous shot (no hard cuts)
  if (idx > 0) {
    const e0 = clamp((t - shots[idx][0]) / 0.9, 0, 1);
    if (e0 < 1) {
      const e = e0 * e0 * (3 - 2 * e0);
      const pd = 8 * (idx - 1), pzg = 1 + 0.012 * (idx - 1);
      cam = {
        cx: lerp(shots[idx - 1][1] + pd, cam.cx, e),
        cy: lerp(shots[idx - 1][2], cam.cy, e),
        z: lerp(shots[idx - 1][3] * pzg, cam.z, e),
      };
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
    // streetlight reveal: the drowned figure brightens as light sweeps past
    ctx.globalAlpha = c.alpha * (name === 'passenger'
      ? 0.4 + 0.6 * lampLight(t)
      : 1);
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }
  drawAccessories(ctx, t, S, R, toS, toY, cam.z);
  drawProps(ctx, t, S, R, toS, toY, cam.z);
  // warm streetlight wash over the whole cabin (chars included)
  if (!(R.taillights > 0.5)) {
    const st = lampLight(t);
    if (st > 0.03) {
      ctx.fillStyle = 'rgba(255,185,105,' + (0.05 * st).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }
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
