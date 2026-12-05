// ═══ THE VOICE IN THE WALLS — worlds + frame composer ═══
'use strict';
const RIG = typeof require !== 'undefined' && typeof window === 'undefined' ? require('./rig.js') : (typeof window !== 'undefined' ? window.__RIG__ : null);
const { TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep, PAL, poseAt, drawStick, gaitPhase, gaitPhAt } = RIG;

// ── scene worlds ────────────────────────────────────────────────────────
function drawBedroom(ctx, t, S, R, toS, toY, z) {
  const rnd = mulberry32(Math.floor(t * 12) * 71 + 3);
  // room shell
  ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0a0b0e'; ctx.fillRect(0, 0, W, toY(CEIL));
  ctx.fillStyle = '#161310'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  ctx.strokeStyle = 'rgba(40,34,26,0.5)'; ctx.lineWidth = 1.5;
  for (let x = 240; x < 1900; x += 92) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x - 30), H); ctx.stroke();
  }
  // left wall band
  ctx.fillStyle = '#0d0e12'; ctx.fillRect(0, toY(CEIL), toS(340), toY(GY) - toY(CEIL));
  // feared wall (right)
  const wg = ctx.createLinearGradient(toS(1560), 0, toS(1800), 0);
  wg.addColorStop(0, '#3d372b'); wg.addColorStop(1, '#1c1812');
  ctx.fillStyle = wg; ctx.fillRect(toS(1560), toY(CEIL), toS(1800) - toS(1560), toY(GY) - toY(CEIL));
  ctx.strokeStyle = '#4a4334'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(toS(1560), toY(CEIL)); ctx.lineTo(toS(1560), toY(GY)); ctx.stroke();
  ctx.fillStyle = '#2a251d'; ctx.fillRect(toS(1560), toY(856), toS(1800) - toS(1560), toY(GY) - toY(856));
  // doorway in the wall (apartment exit)
  ctx.fillStyle = '#030405';
  ctx.fillRect(toS(1582), toY(568), toS(1668) - toS(1582), toY(GY) - toY(568));
  ctx.strokeStyle = '#241d15'; ctx.lineWidth = 4 * z;
  ctx.strokeRect(toS(1582), toY(568), toS(1668) - toS(1582), toY(GY) - toY(568));
  ctx.fillStyle = '#221c14';
  ctx.beginPath();
  ctx.moveTo(toS(1668), toY(568)); ctx.lineTo(toS(1735), toY(600));
  ctx.lineTo(toS(1735), toY(880)); ctx.lineTo(toS(1668), toY(GY));
  ctx.closePath(); ctx.fill();

  // bed
  ctx.fillStyle = '#2c231a';
  ctx.fillRect(toS(388), toY(840), 7 * z, toY(GY) - toY(840));
  ctx.fillRect(toS(886), toY(840), 7 * z, toY(GY) - toY(840));
  ctx.fillStyle = '#332a20'; ctx.fillRect(toS(380), toY(830), toS(900) - toS(380), 12 * z);
  ctx.fillStyle = '#57503f'; ctx.fillRect(toS(380), toY(792), toS(900) - toS(380), 38 * z);
  ctx.fillStyle = '#655d4b'; ctx.fillRect(toS(380), toY(792), toS(900) - toS(380), 6 * z);
  // headboard + pillow
  ctx.fillStyle = '#332a20'; ctx.fillRect(toS(330), toY(688), toS(390) - toS(330), toY(GY) - toY(688));
  ctx.strokeStyle = '#241d15'; ctx.lineWidth = 2;
  for (let x = 342; x <= 378; x += 12) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(688)); ctx.lineTo(toS(x), toY(GY)); ctx.stroke();
  }
  ctx.fillStyle = '#a49c8c';
  ctx.beginPath(); ctx.ellipse(toS(478), toY(806), 84 * z, 14 * z, 0, 0, TAU); ctx.fill();
  // folded blanket at foot of bed
  ctx.fillStyle = '#45403a';
  ctx.beginPath();
  ctx.moveTo(toS(700), toY(796)); ctx.lineTo(toS(900), toY(792));
  ctx.lineTo(toS(900), toY(832)); ctx.lineTo(toS(700), toY(834));
  ctx.closePath(); ctx.fill();

  // nightstand
  ctx.fillStyle = '#3a3229'; ctx.fillRect(toS(920), toY(806), toS(1030) - toS(920), toY(GY) - toY(806));
  ctx.fillStyle = '#4a4034'; ctx.fillRect(toS(914), toY(800), toS(1036) - toS(914), 6 * z);
  ctx.strokeStyle = '#2a251e'; ctx.lineWidth = 1.5;
  ctx.strokeRect(toS(930), toY(818), toS(1020) - toS(930), toY(844) - toY(818));
  ctx.fillStyle = '#57493a'; ctx.beginPath(); ctx.arc(toS(975), toY(831), 2.5 * z, 0, TAU); ctx.fill();

  // red digital clock (3:00)
  ctx.fillStyle = '#0b0c10'; ctx.fillRect(toS(968), toY(776), toS(1024) - toS(968), toY(800) - toY(776));
  ctx.strokeStyle = '#1c2026'; ctx.lineWidth = 1.5; ctx.strokeRect(toS(968), toY(776), toS(1024) - toS(968), toY(800) - toY(776));
  if (R.scene === 0) {
    ctx.font = `bold ${Math.max(7, 15 * z)}px Arial`;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255,60,48,0.9)'; ctx.shadowBlur = 9;
    ctx.fillStyle = '#ff3b30';
    const colon = (t % 2) < 1.4 ? ':' : ' ';
    ctx.fillText(`3${colon}00`, toS(996), toY(793.5));
    ctx.shadowBlur = 0;
  }

  // lamp (standing → knocked over)
  const fp = R.lampFall;
  const lampX = lerp(940, 1108, fp), lampY = lerp(806, 872, fp), lampA = 1.5 * fp;
  if (R.lamp > 0.5 && fp < 0.3) {
    const gl = ctx.createRadialGradient(toS(940), toY(742), 4, toS(940), toY(742), 170 * z);
    gl.addColorStop(0, 'rgba(255,196,120,0.22)'); gl.addColorStop(1, 'rgba(255,196,120,0)');
    ctx.fillStyle = gl; ctx.fillRect(toS(760), toY(580), 380 * z, 340 * z);
  }
  ctx.save();
  ctx.translate(toS(lampX), toY(lampY)); ctx.rotate(lampA); ctx.scale(z, z);
  ctx.fillStyle = '#2f2822'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 4, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4a4034'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -76); ctx.stroke();
  ctx.fillStyle = R.lamp > 0.5 && fp < 0.3 ? '#8a744d' : '#57493a';
  ctx.beginPath();
  ctx.moveTo(-18, -76); ctx.lineTo(18, -76); ctx.lineTo(26, -102); ctx.lineTo(-26, -102);
  ctx.closePath(); ctx.fill();
  if (R.lamp > 0.5 && fp < 0.3) {
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    ctx.beginPath(); ctx.ellipse(0, -78, 15, 3, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // desk (bare, half-packed)
  ctx.fillStyle = '#4a3e30'; ctx.fillRect(toS(1100), toY(753), toS(1300) - toS(1100), 8 * z);
  ctx.fillStyle = '#3a3226';
  ctx.fillRect(toS(1105), toY(761), 7 * z, toY(GY) - toY(761));
  ctx.fillRect(toS(1293), toY(761), 7 * z, toY(GY) - toY(761));
  ctx.fillStyle = '#23262c'; ctx.fillRect(toS(1150), toY(741), toS(1240) - toS(1150), toY(753) - toY(741));
  ctx.fillStyle = '#57493a'; ctx.fillRect(toS(1262), toY(741), 9 * z, 12 * z);

  // floor cushion he sits on
  ctx.fillStyle = '#5c5346';
  ctx.beginPath(); ctx.ellipse(toS(950), toY(848), 52 * z, 12 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6a6152';
  ctx.beginPath(); ctx.ellipse(toS(950), toY(846), 44 * z, 8 * z, 0, 0, TAU); ctx.fill();

  // subliminal handprint — one glance, then gone
  if (R.handprint > 0.05) {
    const fl = 0.55 + 0.45 * mulberry32(Math.floor(t * 30) * 13 + 5)();
    ctx.save();
    ctx.translate(toS(1622), toY(642)); ctx.rotate(-0.14); ctx.scale(z, z);
    ctx.fillStyle = `rgba(96,42,32,${0.36 * R.handprint * fl})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 19, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-10 + i * 6.6, -20 - (i === 0 ? 2 : i === 3 ? -3 : 0), 3.2, 8.5 - Math.abs(i - 1.5) * 1.3, (i - 1.5) * 0.1, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(9, 14, 3.4, 7.5, 0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // nightstand phone + keys props (until taken)
  if (R.phoneHold < 0.5 && t > 110 && t < 180) {
    ctx.save(); ctx.translate(toS(1000), toY(796)); ctx.rotate(0.1); ctx.scale(z, z);
    ctx.fillStyle = '#0c0e12'; ctx.strokeStyle = '#232830'; ctx.lineWidth = 1.5;
    rr(ctx, -10, -14, 20, 28, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a4a58'; rr(ctx, -7, -11, 14, 18, 2); ctx.fill();
    ctx.restore();
  }
  if (R.keys < 0.5 && t > 170 && t < 183) {
    ctx.strokeStyle = '#8a8478'; ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.arc(toS(1000), toY(801), 4 * z, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(1004), toY(803)); ctx.lineTo(toS(1010), toY(809)); ctx.stroke();
  }

  // the wall responds to the scraping
  const scr = Math.max(R.scrapeA, R.scrapeB, R.scrapeC || 0);
  if (scr > 0.05) {
    const srnd = mulberry32(Math.floor(t * 24) * 31 + 7);
    ctx.strokeStyle = `rgba(150,138,110,${0.4 * scr})`;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const wy = 520 + srnd() * 260;
      const jx = 1546 + srnd() * 8;
      ctx.beginPath();
      ctx.moveTo(toS(jx), toY(wy));
      ctx.lineTo(toS(jx + 5), toY(wy + 6)); ctx.lineTo(toS(jx + 1), toY(wy + 12));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(180,168,140,${0.4 * scr})`;
    for (let i = 0; i < 6; i++) {
      const py = 540 + ((t * 46 + i * 77) % 320);
      ctx.fillRect(toS(1540 + srnd() * 26), toY(py), 2, 2);
    }
  }
}

function drawStair(ctx, t, S, R, toS, toY, z) {
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0a0b0e'; ctx.fillRect(0, 0, W, toY(CEIL));
  ctx.fillStyle = '#14151a'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#161310'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  // pipes
  ctx.strokeStyle = '#22242a'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(0, toY(500)); ctx.lineTo(W, toY(500)); ctx.stroke();
  ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(0, toY(518)); ctx.lineTo(W, toY(518)); ctx.stroke();
  // stairwell opening — steps descending behind railing
  ctx.fillStyle = '#050608';
  ctx.fillRect(toS(1960), toY(700), toS(2340) - toS(1960), toY(940) - toY(700));
  for (let i = 0; i < 8; i++) {
    const sx = 1975 + i * 45, sy = 712 + i * 28;
    ctx.fillStyle = '#1b1d23';
    ctx.fillRect(toS(sx), toY(sy), 45 * z, 8 * z);
    ctx.fillStyle = '#262931';
    ctx.fillRect(toS(sx), toY(sy + 8), 5 * z, 26 * z);
  }
  // railing
  ctx.strokeStyle = '#3a3d45'; ctx.lineWidth = 6 * z;
  ctx.beginPath(); ctx.moveTo(toS(1950), toY(706)); ctx.lineTo(toS(2345), toY(706)); ctx.stroke();
  ctx.lineWidth = 4 * z;
  for (let x = 1955; x <= 2335; x += 76) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(706)); ctx.lineTo(toS(x), toY(GY)); ctx.stroke();
  }
  // dim bulb
  ctx.strokeStyle = '#22242a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(toS(2150), toY(CEIL)); ctx.lineTo(toS(2150), toY(528)); ctx.stroke();
  const gl = ctx.createRadialGradient(toS(2150), toY(540), 2, toS(2150), toY(540), 110 * z);
  gl.addColorStop(0, 'rgba(216,194,144,0.16)'); gl.addColorStop(1, 'rgba(216,194,144,0)');
  ctx.fillStyle = gl; ctx.fillRect(toS(2030), toY(430), 240 * z, 240 * z);
  ctx.fillStyle = '#d8c290'; ctx.beginPath(); ctx.arc(toS(2150), toY(540), 8 * z, 0, TAU); ctx.fill();
  // exit corridor
  ctx.fillStyle = '#0b0c10'; ctx.fillRect(toS(2340), toY(CEIL), toS(2450) - toS(2340), toY(GY) - toY(CEIL));
  ctx.fillStyle = '#1d4a2a'; ctx.fillRect(toS(2398), toY(588), 44 * z, 20 * z);
  ctx.fillStyle = '#7fd694'; ctx.font = `bold ${Math.max(6, 12 * z)}px Arial`; ctx.textAlign = 'center';
  ctx.fillText('EXIT', toS(2420), toY(601.5));
  ctx.fillStyle = '#060708'; ctx.fillRect(toS(2390), toY(620), toS(2450) - toS(2390), toY(GY) - toY(620));
}

function drawDiner(ctx, t, S, R, toS, toY, z) {
  // exterior sliver + storefront
  ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, toS(2560), H);
  // window + neon
  ctx.fillStyle = 'rgba(26,33,38,0.92)'; ctx.fillRect(toS(2470), toY(500), toS(2550) - toS(2470), toY(880) - toY(500));
  ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 3 * z;
  ctx.strokeRect(toS(2470), toY(500), toS(2550) - toS(2470), toY(880) - toY(500));
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.max(10, 46 * z)}px Arial`;
  ctx.shadowColor = 'rgba(255,70,60,0.9)'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#ff5248';
  ctx.fillText('EAT', toS(2510), toY(646));
  ctx.shadowBlur = 0;
  ctx.font = `bold ${Math.max(7, 17 * z)}px Arial`;
  ctx.shadowColor = 'rgba(90,230,140,0.8)'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#5ae68c';
  ctx.fillText('24 HRS', toS(2510), toY(682));
  ctx.shadowBlur = 0;
  // interior shell
  ctx.fillStyle = '#22262b'; ctx.fillRect(toS(2560), 0, W - toS(2560), H);
  ctx.fillStyle = '#0c0d10'; ctx.fillRect(toS(2560), 0, W - toS(2560), toY(CEIL));
  ctx.fillStyle = '#1e2126'; ctx.fillRect(toS(2560), toY(GY), W - toS(2560), H - toY(GY));
  ctx.strokeStyle = 'rgba(50,56,62,0.6)'; ctx.lineWidth = 1.2;
  for (let x = 2600; x < 3900; x += 95) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x), toY(1000)); ctx.stroke();
  }
  ctx.fillStyle = '#2b3036'; ctx.fillRect(toS(2560), toY(700), W - toS(2560), 8 * z);
  // door (entrance)
  ctx.fillStyle = 'rgba(20,26,32,0.95)'; ctx.fillRect(toS(2556), toY(540), toS(2636) - toS(2556), toY(GY) - toY(540));
  ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 4 * z;
  ctx.strokeRect(toS(2556), toY(540), toS(2636) - toS(2556), toY(GY) - toY(540));
  ctx.fillStyle = '#777f88'; ctx.beginPath(); ctx.arc(toS(2624), toY(710), 3 * z, 0, TAU); ctx.fill();
  // fluorescent strips
  for (const x of [2700, 2980, 3260, 3540]) {
    const fl = 0.88 + 0.12 * Math.sin(t * 47 + x);
    const gl = ctx.createRadialGradient(toS(x), toY(520), 8, toS(x), toY(520), 240 * z);
    gl.addColorStop(0, `rgba(222,240,235,${0.09 * fl})`); gl.addColorStop(1, 'rgba(222,240,235,0)');
    ctx.fillStyle = gl; ctx.fillRect(toS(x - 240), toY(430), 480 * z, 480 * z);
    ctx.fillStyle = `rgba(223,232,230,${fl})`;
    ctx.fillRect(toS(x - 80), toY(468), 160 * z, 10 * z);
  }
  // booth
  ctx.fillStyle = '#5a3038'; ctx.fillRect(toS(2820), toY(806), toS(2930) - toS(2820), toY(GY) - toY(806));
  ctx.fillStyle = '#6d3a44'; ctx.fillRect(toS(2820), toY(806), toS(2930) - toS(2820), 6 * z);
  ctx.fillStyle = '#4e2a31'; ctx.fillRect(toS(2795), toY(690), toS(2818) - toS(2795), toY(GY) - toY(690));
  ctx.fillStyle = '#5a3038'; ctx.fillRect(toS(3080), toY(806), toS(3180) - toS(3080), toY(GY) - toY(806));
  ctx.fillStyle = '#6d3a44'; ctx.fillRect(toS(3080), toY(806), toS(3180) - toS(3080), 6 * z);
  ctx.fillStyle = '#4e2a31'; ctx.fillRect(toS(3182), toY(690), toS(3205) - toS(3182), toY(GY) - toY(690));
  // table + pedestal
  ctx.fillStyle = '#3a3e44'; ctx.fillRect(toS(2994), toY(761), 14 * z, toY(GY) - toY(761));
  ctx.fillStyle = '#4c5058'; ctx.fillRect(toS(2940), toY(753), toS(3060) - toS(2940), 8 * z);
  // ketchup + napkin holder
  ctx.fillStyle = '#8c2f2a'; ctx.fillRect(toS(2950), toY(731), 8 * z, 22 * z);
  ctx.fillStyle = '#777d84'; ctx.fillRect(toS(3042), toY(745), 14 * z, 16 * z);
  // coffee cup + steam
  if (R.coffee > 0.5) {
    ctx.fillStyle = '#e8e4da'; ctx.fillRect(toS(2966), toY(741), toS(2984) - toS(2966), toY(759) - toY(741));
    ctx.fillStyle = '#4a3423'; ctx.fillRect(toS(2968), toY(743), toS(2982) - toS(2968), 4 * z);
    ctx.strokeStyle = 'rgba(220,225,230,0.28)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.9 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.moveTo(toS(2971 + i * 8), toY(738 - ph * 34));
      ctx.quadraticCurveTo(toS(2977 + i * 8 + Math.sin(t * 3 + i) * 4), toY(726 - ph * 34), toS(2971 + i * 8), toY(714 - ph * 34));
      ctx.stroke();
    }
  }
  // napkin he writes on
  if (R.paper > 0.5) {
    ctx.save();
    ctx.translate(toS(3012), toY(757)); ctx.rotate(-0.05); ctx.scale(z, z);
    ctx.fillStyle = '#e6e2d8'; ctx.fillRect(-26, -4, 52, 8);
    ctx.strokeStyle = '#555c63'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-20, -2 + i * 2.4);
      const j = mulberry32(i * 13 + 3);
      for (let k = 0; k < 5; k++) ctx.lineTo(-20 + k * 10 + j() * 4, -2 + i * 2.4 + (j() - 0.5) * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  // payphone on the wall
  ctx.fillStyle = '#27303a'; ctx.fillRect(toS(3288), toY(556), toS(3352) - toS(3288), toY(724) - toY(556));
  ctx.strokeStyle = '#39434f'; ctx.lineWidth = 2 * z;
  ctx.strokeRect(toS(3288), toY(556), toS(3352) - toS(3288), toY(724) - toY(556));
  ctx.fillStyle = '#3c4753'; ctx.fillRect(toS(3298), toY(580), toS(3342) - toS(3298), toY(700) - toY(580));
  ctx.fillStyle = '#18202a'; ctx.fillRect(toS(3304), toY(590), toS(3336) - toS(3304), 16 * z);
  ctx.fillStyle = '#20242c'; ctx.fillRect(toS(3304), toY(618), toS(3336) - toS(3304), 40 * z);
  // coiled cord
  ctx.strokeStyle = '#16181c'; ctx.lineWidth = 2.2 * z;
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) {
    const cy2 = 706 + i * 7.6;
    const wob = Math.sin(i * 1.7) * 5;
    if (i === 0) ctx.moveTo(toS(3320 + wob), toY(cy2));
    else ctx.lineTo(toS(3320 + wob), toY(cy2));
  }
  ctx.stroke();
  // counter
  ctx.fillStyle = '#3a3f45'; ctx.fillRect(toS(3320), toY(740), toS(3660) - toS(3320), toY(GY) - toY(740));
  ctx.fillStyle = '#6a7076'; ctx.fillRect(toS(3314), toY(700), toS(3666) - toS(3314), 12 * z);
  // coffee machine + register + mugs
  ctx.fillStyle = '#2c3138'; ctx.fillRect(toS(3540), toY(620), toS(3596) - toS(3540), toY(700) - toY(620));
  ctx.fillStyle = '#1a1d22'; ctx.fillRect(toS(3552), toY(664), toS(3584) - toS(3552), toY(700) - toY(664));
  ctx.fillStyle = '#31363d'; ctx.fillRect(toS(3368), toY(648), toS(3420) - toS(3368), toY(700) - toY(648));
  ctx.fillStyle = '#4a5058'; ctx.fillRect(toS(3374), toY(638), toS(3414) - toS(3374), 10 * z);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#d9d5cb';
    ctx.fillRect(toS(3452), toY(688 - i * 11), 12 * z, 10 * z);
  }
  // menu board
  ctx.fillStyle = '#1a1e22'; ctx.fillRect(toS(3430), toY(480), toS(3620) - toS(3430), toY(640) - toY(480));
  ctx.strokeStyle = '#2c3138'; ctx.lineWidth = 3 * z;
  ctx.strokeRect(toS(3430), toY(480), toS(3620) - toS(3430), toY(640) - toY(480));
  ctx.fillStyle = '#9aa2a8'; ctx.font = `bold ${Math.max(6, 20 * z)}px Arial`; ctx.textAlign = 'left';
  ctx.fillText('MENU', toS(3448), toY(510));
  ctx.strokeStyle = 'rgba(154,162,168,0.5)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(toS(3448), toY(532 + i * 20)); ctx.lineTo(toS(3448 + 80 + (i % 3) * 40), toY(532 + i * 20)); ctx.stroke();
  }
  // counter stools
  for (const x of [3360, 3470, 3580]) {
    ctx.strokeStyle = '#3a3229'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(toS(x - 10), toY(GY)); ctx.lineTo(toS(x), toY(832)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(x + 10), toY(GY)); ctx.lineTo(toS(x), toY(832)); ctx.stroke();
    ctx.fillStyle = '#4a4038';
    ctx.beginPath(); ctx.ellipse(toS(x), toY(830), 24 * z, 8 * z, 0, 0, TAU); ctx.fill();
  }
  ctx.textAlign = 'center';
}

function drawStreet(ctx, t, S, R, toS, toY, z) {
  const rnd = mulberry32(77);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, toY(GY));
  sky.addColorStop(0, '#020307'); sky.addColorStop(1, '#070910');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, toY(GY));
  // building silhouettes
  const blds = [[3900, 300, 220], [4150, 380, 260], [4550, 260, 300], [4900, 340, 240], [5250, 300, 280]];
  for (const [bx, by, bw] of blds) {
    ctx.fillStyle = '#0a0c11';
    ctx.fillRect(toS(bx), toY(by), bw * z, toY(GY) - toY(by));
    ctx.fillStyle = 'rgba(216,180,106,0.4)';
    for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 3; c++) {
      if (rnd() < 0.5) continue;
      ctx.fillRect(toS(bx + 26 + c * 60), toY(by + 30 + r2 * 90), 9 * z, 13 * z);
    }
  }
  // water tower
  ctx.strokeStyle = '#0d0f14'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(toS(4660), toY(260)); ctx.lineTo(toS(4680), toY(200)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(4740), toY(260)); ctx.lineTo(toS(4720), toY(200)); ctx.stroke();
  ctx.fillStyle = '#0d0f14';
  ctx.beginPath(); ctx.ellipse(toS(4700), toY(190), 42 * z, 26 * z, 0, 0, TAU); ctx.fill();
  // his building
  ctx.fillStyle = '#111318'; ctx.fillRect(toS(5560), toY(200), toS(5750) - toS(5560), toY(GY) - toY(200));
  ctx.strokeStyle = '#1a1d24'; ctx.lineWidth = 1.4;
  for (let y = 240; y < 880; y += 68) {
    ctx.beginPath(); ctx.moveTo(toS(5560), toY(y)); ctx.lineTo(toS(5750), toY(y)); ctx.stroke();
  }
  for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 2; c++) {
    const wx = 5580 + c * 90, wy = 260 + r2 * 140;
    ctx.fillStyle = r2 === 1 && c === 0 ? '#5a4a2e' : '#0a0c10';
    ctx.fillRect(toS(wx), toY(wy), 54 * z, 80 * z);
  }
  // entrance
  const open = R.doorOpen;
  ctx.fillStyle = '#040507';
  ctx.fillRect(toS(5640), toY(568), toS(5710) - toS(5640), toY(GY) - toY(568));
  if (open > 0.5) {
    ctx.fillStyle = '#241f18';
    ctx.beginPath();
    ctx.moveTo(toS(5710), toY(568)); ctx.lineTo(toS(5752), toY(596));
    ctx.lineTo(toS(5752), toY(880)); ctx.lineTo(toS(5710), toY(GY));
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#1c1a16';
    ctx.fillRect(toS(5640), toY(568), toS(5710) - toS(5640), toY(GY) - toY(568));
  }
  ctx.strokeStyle = '#2a261e'; ctx.lineWidth = 3 * z;
  ctx.strokeRect(toS(5640), toY(568), toS(5710) - toS(5640), toY(GY) - toY(568));
  ctx.fillStyle = '#232028'; ctx.fillRect(toS(5620), toY(552), toS(5730) - toS(5620), 14 * z);
  // sidewalk + curb + road
  ctx.fillStyle = '#191b1f'; ctx.fillRect(0, toY(GY), W, toY(936) - toY(GY));
  ctx.strokeStyle = 'rgba(40,44,50,0.5)'; ctx.lineWidth = 1.2;
  for (let x = 3860; x < 5760; x += 120) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x), toY(936)); ctx.stroke();
  }
  ctx.fillStyle = '#25272d'; ctx.fillRect(0, toY(936), W, toY(948) - toY(936));
  ctx.fillStyle = '#0d0f13'; ctx.fillRect(0, toY(948), W, H - toY(948));
  ctx.fillStyle = '#3a3d33';
  for (let x = 3840; x < 5760; x += 100) ctx.fillRect(toS(x), toY(1010), 60 * z, 5 * z);
  // hydrant + trash bags
  ctx.fillStyle = '#5a2422'; ctx.fillRect(toS(4126), toY(838), 12 * z, toY(GY) - toY(838));
  ctx.beginPath(); ctx.arc(toS(4132), toY(838), 7 * z, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#101216';
  ctx.beginPath(); ctx.ellipse(toS(4380), toY(868), 26 * z, 14 * z, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(toS(4408), toY(872), 20 * z, 11 * z, 0, 0, TAU); ctx.fill();
  // storm drain
  const dr = R.drain > 0.05 ? (mulberry32(Math.floor(t * 30) * 13 + 5)() - 0.5) * 3 * R.drain : 0;
  ctx.save(); ctx.translate(dr, 0);
  ctx.fillStyle = '#07080b'; ctx.fillRect(toS(4540), toY(926), toS(4760) - toS(4540), toY(948) - toY(926));
  ctx.strokeStyle = '#2a2d33'; ctx.lineWidth = 2.5 * z;
  ctx.strokeRect(toS(4540), toY(926), toS(4760) - toS(4540), toY(948) - toY(926));
  ctx.fillStyle = '#000';
  for (let x = 4552; x <= 4736; x += 36) ctx.fillRect(toS(x), toY(930), 14 * z, toY(946) - toY(930));
  if (R.drain > 0.05) {
    ctx.strokeStyle = `rgba(140,150,160,${0.14 * R.drain})`;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.7 + i * 0.33) % 1;
      ctx.beginPath();
      ctx.moveTo(toS(4590 + i * 70), toY(922 - ph * 90));
      ctx.quadraticCurveTo(toS(4590 + i * 70 + 14), toY(922 - ph * 90 - 30), toS(4590 + i * 70), toY(922 - ph * 90 - 60));
      ctx.stroke();
    }
  }
  ctx.restore();
  // streetlights
  const poles = [4200, 4520, 4840, 5160];
  const deaths = [276, 278, 280, 281.6];
  const lv = [R.light1, R.light2, R.light3, R.light4];
  poles.forEach((x, i) => {
    let on = lv[i] > 0.5;
    if (on && Math.abs(t - deaths[i]) < 0.4) on = mulberry32(Math.floor(t * 40) * 7 + i)() > 0.4;
    ctx.fillStyle = '#20242b';
    ctx.fillRect(toS(x - 6), toY(380), 12 * z, toY(GY) - toY(380));
    ctx.beginPath(); ctx.ellipse(toS(x), toY(GY), 16 * z, 5 * z, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#20242b'; ctx.lineWidth = 9 * z;
    ctx.beginPath(); ctx.moveTo(toS(x), toY(386)); ctx.quadraticCurveTo(toS(x + 6), toY(360), toS(x + 55), toY(364)); ctx.stroke();
    if (on) {
      ctx.fillStyle = '#e8c890';
      ctx.fillRect(toS(x + 38), toY(356), 40 * z, 18 * z);
      const gl = ctx.createLinearGradient(0, toY(374), 0, toY(GY));
      gl.addColorStop(0, 'rgba(255,190,90,0.13)'); gl.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.moveTo(toS(x + 40), toY(374)); ctx.lineTo(toS(x + 76), toY(374));
      ctx.lineTo(toS(x + 210), toY(GY)); ctx.lineTo(toS(x - 90), toY(GY));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,90,0.09)';
      ctx.beginPath(); ctx.ellipse(toS(x + 58), toY(886), 140 * z, 13 * z, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#171a1f';
      ctx.fillRect(toS(x + 38), toY(356), 40 * z, 18 * z);
    }
  });
}

function drawEmpty(ctx, t, S, R, toS, toY, z) {
  ctx.fillStyle = '#050609'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#141519'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#101114'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  ctx.fillStyle = '#0d0e12'; ctx.fillRect(0, 0, toS(5720), H);
  ctx.fillStyle = '#0a0b0e'; ctx.fillRect(toS(6640), 0, W, H);
  // faint stains on walls
  ctx.fillStyle = 'rgba(8,9,12,0.6)';
  ctx.beginPath(); ctx.ellipse(toS(6300), toY(560), 90 * z, 60 * z, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(toS(5950), toY(620), 60 * z, 40 * z, 0.3, 0, TAU); ctx.fill();
  // floorboard seams
  ctx.strokeStyle = 'rgba(30,32,38,0.7)'; ctx.lineWidth = 1.2;
  for (let x = 5760; x < 6700; x += 88) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x - 24), H); ctx.stroke();
  }
  // door ajar
  ctx.fillStyle = '#030405';
  ctx.fillRect(toS(5760), toY(568), toS(5840) - toS(5760), toY(GY) - toY(568));
  ctx.strokeStyle = '#26211a'; ctx.lineWidth = 3 * z;
  ctx.strokeRect(toS(5760), toY(568), toS(5840) - toS(5760), toY(GY) - toY(568));
  if (R.doorOpen > 0.5) {
    ctx.fillStyle = '#221d16';
    ctx.beginPath();
    ctx.moveTo(toS(5840), toY(568)); ctx.lineTo(toS(5888), toY(598));
    ctx.lineTo(toS(5888), toY(880)); ctx.lineTo(toS(5840), toY(GY));
    ctx.closePath(); ctx.fill();
  }
  // the apartment refurnishes itself around him — pale memory-shades
  if (R.refurnish > 0.02) {
    const ga = R.refurnish;
    const cgl = ctx.createRadialGradient(toS(6426), toY(788), 4, toS(6426), toY(788), 380 * z);
    cgl.addColorStop(0, `rgba(255,70,55,${0.17 * ga})`);
    cgl.addColorStop(1, 'rgba(255,70,55,0)');
    ctx.fillStyle = cgl; ctx.fillRect(toS(6140), toY(560), 700 * z, 480 * z);
    ctx.save();
    ctx.globalAlpha = ga * 0.9;
    ctx.fillStyle = '#9a9082'; ctx.fillRect(toS(5790), toY(792), toS(6340) - toS(5790), 38 * z);
    ctx.fillStyle = '#c3bbaa'; ctx.fillRect(toS(5790), toY(792), toS(6340) - toS(5790), 6 * z);
    ctx.fillStyle = '#6e655a'; ctx.fillRect(toS(5790), toY(830), toS(6340) - toS(5790), 12 * z);
    ctx.fillStyle = '#5c554b';
    ctx.fillRect(toS(5798), toY(840), 7 * z, toY(GY) - toY(840));
    ctx.fillRect(toS(6326), toY(840), 7 * z, toY(GY) - toY(840));
    ctx.fillRect(toS(5740), toY(688), toS(5800) - toS(5740), toY(GY) - toY(688));
    ctx.fillStyle = '#d8d2c4';
    ctx.beginPath(); ctx.ellipse(toS(5888), toY(806), 84 * z, 14 * z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a8172'; ctx.fillRect(toS(6380), toY(806), toS(6490) - toS(6380), toY(GY) - toY(806));
    ctx.fillStyle = '#a29884'; ctx.fillRect(toS(6374), toY(800), toS(6496) - toS(6374), 6 * z);
    ctx.fillStyle = '#14161c'; ctx.fillRect(toS(6398), toY(776), toS(6454) - toS(6398), toY(800) - toY(776));
    ctx.font = `bold ${Math.max(7, 15 * z)}px Arial`;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255,60,48,0.95)'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff453a';
    ctx.fillText('3:00', toS(6426), toY(793.5));
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#93866f'; ctx.fillRect(toS(6530), toY(753), toS(6700) - toS(6530), 8 * z);
    ctx.fillStyle = '#746853';
    ctx.fillRect(toS(6535), toY(761), 7 * z, toY(GY) - toY(761));
    ctx.fillRect(toS(6691), toY(761), 7 * z, toY(GY) - toY(761));
    ctx.restore();
  }
  // stool
  ctx.strokeStyle = '#3a2d1e'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(toS(6082), toY(GY)); ctx.lineTo(toS(6094), toY(822)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(6118), toY(GY)); ctx.lineTo(toS(6106), toY(822)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(6100), toY(GY)); ctx.lineTo(toS(6100), toY(824)); ctx.stroke();
  ctx.fillStyle = '#4a3a28';
  ctx.beginPath(); ctx.ellipse(toS(6100), toY(822), 26 * z, 8 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a4832';
  ctx.beginPath(); ctx.ellipse(toS(6100), toY(820), 24 * z, 6 * z, 0, 0, TAU); ctx.fill();
  // the phone on the stool
  if (R.pickUp < 0.5 && R.stool > 0.5) {
    const gl = ctx.createRadialGradient(toS(6100), toY(790), 4, toS(6100), toY(790), 150 * z);
    gl.addColorStop(0, 'rgba(190,220,250,0.20)'); gl.addColorStop(1, 'rgba(190,220,250,0)');
    ctx.fillStyle = gl; ctx.fillRect(toS(5950), toY(640), 300 * z, 300 * z);
    ctx.fillStyle = 'rgba(190,220,250,0.10)';
    ctx.beginPath(); ctx.ellipse(toS(6100), toY(886), 95 * z, 12 * z, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(toS(6100), toY(792)); ctx.scale(z, z);
    ctx.fillStyle = '#0c0e12'; ctx.strokeStyle = '#2a323c'; ctx.lineWidth = 2;
    rr(ctx, -15, -26, 30, 52, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cfe4f4'; rr(ctx, -12, -22, 24, 34, 3); ctx.fill();
    ctx.fillStyle = '#e0392e'; ctx.beginPath(); ctx.arc(-6, -17, 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(20,40,60,0.8)';
    for (let i = 0; i < 7; i++) ctx.fillRect(-8 + i * 2.6, -8 + (i % 3), 1.6, 10 + (i % 4) * 2);
    ctx.restore();
  }
  // floating dust
  const rnd = mulberry32(31);
  ctx.fillStyle = 'rgba(180,200,220,0.14)';
  for (let i = 0; i < 16; i++) {
    const px = 5820 + rnd() * 800, drift = Math.sin(t * 0.4 + i * 2.1) * 22;
    const py = 520 + rnd() * 330 + Math.cos(t * 0.3 + i) * 14;
    ctx.fillRect(toS(px + drift), toY(py), 2, 2);
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ── held props (drawn after characters) ─────────────────────────────────
function drawProps(ctx, t, S, R, toS, toY, z) {
  const hero = S._chars.hero;
  const dbg = S._dbg.hands.hero;
  if (!hero || !dbg) return;
  // duvet over his legs while in bed
  if (R.scene === 0 && hero.pose.name === 'lieBed') {
    const hx = hero.x;
    ctx.fillStyle = '#4a4440';
    ctx.beginPath();
    ctx.moveTo(toS(hx - 14), toY(820)); ctx.lineTo(toS(900), toY(792));
    ctx.lineTo(toS(900), toY(832)); ctx.lineTo(toS(hx - 14), toY(856));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,18,16,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(toS(hx + 40), toY(826)); ctx.lineTo(toS(900), toY(806)); ctx.stroke();
  }
  const hp = dbg.handR;
  const hpx = toS(hero.x) + hp[0] * z, hpy = toY(hero.y) + hp[1] * z;
  // keys
  if (R.keys > 0.5) {
    ctx.strokeStyle = '#9a9488'; ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.arc(hpx, hpy + 6 * z, 5 * z, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hpx + 4 * z, hpy + 9 * z); ctx.lineTo(hpx + 10 * z, hpy + 18 * z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hpx + 7 * z, hpy + 14 * z); ctx.lineTo(hpx + 11 * z, hpy + 15 * z); ctx.stroke();
  }
  // duffel bag
  if (R.bag > 0.5 && R.scene <= 1) {
    const bx = hpx + 6 * z, by = hpy + 26 * z;
    ctx.fillStyle = '#3a3630';
    rr(ctx, bx - 24 * z, by - 13 * z, 48 * z, 26 * z, 8 * z); ctx.fill();
    ctx.strokeStyle = '#2a2722'; ctx.lineWidth = 1.6;
    rr(ctx, bx - 24 * z, by - 13 * z, 48 * z, 26 * z, 8 * z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 10 * z, by - 13 * z); ctx.lineTo(bx + 10 * z, by - 13 * z); ctx.stroke();
    ctx.strokeStyle = '#3a3630'; ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.moveTo(hpx, hpy); ctx.quadraticCurveTo(bx - 8 * z, by - 40 * z, bx - 14 * z, by - 12 * z); ctx.stroke();
  }
  // phone in hand
  const phoneInHand = (R.scene === 0 && R.phoneHold > 0.5) || (R.scene === 4 && t >= 323.5);
  if (phoneInHand) {
    ctx.save();
    ctx.translate(hpx, hpy); ctx.rotate(-0.55); ctx.scale(z, z);
    const gl = ctx.createRadialGradient(0, -4, 2, 0, -4, 34);
    gl.addColorStop(0, 'rgba(180,215,245,0.45)'); gl.addColorStop(1, 'rgba(180,215,245,0)');
    ctx.fillStyle = gl; ctx.fillRect(-34, -38, 68, 68);
    ctx.fillStyle = '#0b0d11'; ctx.strokeStyle = '#232830'; ctx.lineWidth = 2;
    rr(ctx, -11, -19, 22, 38, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bfe0f2'; rr(ctx, -8, -15, 16, 26, 3); ctx.fill();
    if (R.recording > 0.5 || (R.scene === 4 && t > 330)) {
      ctx.fillStyle = '#e0392e';
      ctx.beginPath(); ctx.arc(-4, -11, 2, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(30,60,90,0.85)';
      for (let i = 0; i < 5; i++) ctx.fillRect(-1 + i * 3, -4 + (i % 3), 1.6, 8 + (i % 3) * 2);
    }
    ctx.restore();
  }
  // diner receiver + cord
  if (R.receiver > 0.5 || (t > 241.5 && t < 244.5 && R.scene === 2)) {
    let hx2, hy2;
    if (R.receiver > 0.5) { hx2 = hpx; hy2 = hpy; }
    else {
      const w = S._chars.waitress, wd = S._dbg.hands.waitress;
      if (w && wd) { hx2 = toS(w.x) + wd.handR[0] * z; hy2 = toY(w.y) + wd.handR[1] * z; }
      else { hx2 = toS(2988); hy2 = toY(700); }
    }
    ctx.strokeStyle = '#16181c'; ctx.lineWidth = 2.5 * z;
    ctx.beginPath();
    ctx.moveTo(toS(2988), toY(700));
    ctx.quadraticCurveTo((toS(2988) + hx2) / 2, Math.max(toY(880), hy2 + 70 * z), hx2, hy2);
    ctx.stroke();
    ctx.fillStyle = '#20242c';
    ctx.save(); ctx.translate(hx2, hy2); ctx.rotate(0.9); ctx.scale(z, z);
    rr(ctx, -8, -20, 16, 40, 7); ctx.fill();
    rr(ctx, -11, -24, 22, 14, 6); ctx.fill();
    rr(ctx, -11, 10, 22, 14, 6); ctx.fill();
    ctx.restore();
  }
}

// ── phone UI overlays ───────────────────────────────────────────────────
function fmtClock(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `00:${mm}:${ss}`;
}
function drawPhoneUI(ctx, t, mode, alpha, R) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const cx0 = 960, cy0 = 552;
  const shake = mode === 'spike' ? (mulberry32(Math.floor(t * 30) * 19 + 3)() - 0.5) * 7 : 0;
  ctx.translate(shake, shake * 0.6);
  // glow behind phone
  const gg = ctx.createRadialGradient(cx0, cy0, 60, cx0, cy0, 560);
  gg.addColorStop(0, 'rgba(150,200,240,0.16)'); gg.addColorStop(1, 'rgba(150,200,240,0)');
  ctx.fillStyle = gg; ctx.fillRect(cx0 - 600, cy0 - 600, 1200, 1200);
  // body
  ctx.fillStyle = '#0a0c10'; ctx.strokeStyle = '#232a33'; ctx.lineWidth = 3;
  rr(ctx, cx0 - 240, cy0 - 320, 480, 640, 42); ctx.fill(); ctx.stroke();
  // screen
  ctx.fillStyle = '#0d1117';
  rr(ctx, cx0 - 212, cy0 - 292, 424, 584, 20); ctx.fill();
  const sx = cx0 - 190, sw = 380;
  const barsFor = (n, seed, flat) => {
    const g = mulberry32(seed);
    const out = [];
    for (let i = 0; i < n; i++) out.push(flat ? 1.5 + g() * 2.5 : 4 + g() * 26);
    return out;
  };
  const drawWave = (bars, col, yBase, amp, playX) => {
    const bw = sw / bars.length;
    for (let i = 0; i < bars.length; i++) {
      const bx = sx + i * bw;
      ctx.fillStyle = i === Math.floor(((playX - sx) / bw)) ? '#7fd4ff' : col;
      const bh = Math.max(2, bars[i] * amp);
      rr(ctx, bx, yBase - bh / 2, bw * 0.62, bh, 1.5); ctx.fill();
    }
  };
  ctx.textAlign = 'center';
  if (mode === 'rec') {
    const tt = Math.max(0, t - 127);
    ctx.fillStyle = '#8f98a2'; ctx.font = '17px Arial';
    ctx.fillText('VOICE MEMO', cx0, cy0 - 240);
    const blink = Math.sin(t * 6) > -0.2;
    if (blink) { ctx.fillStyle = '#e0392e'; ctx.beginPath(); ctx.arc(cx0 - 116, cy0 - 196, 7, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#e0392e'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'left';
    ctx.fillText('REC', cx0 - 102, cy0 - 188);
    ctx.fillStyle = '#dfe8ee'; ctx.font = '30px Arial'; ctx.textAlign = 'right';
    ctx.fillText(fmtClock(tt), cx0 + 190, cy0 - 186);
    ctx.textAlign = 'center';
    const live = barsFor(34, Math.floor(tt * 3) * 7 + 1, false);
    const amp = 1.4 + Math.abs(Math.sin(t * 2.6)) * 0.7;
    drawWave(live, 'rgba(127,212,255,0.85)', cy0 + 40, amp, -1);
    ctx.fillStyle = '#39424c'; ctx.font = '15px Arial';
    ctx.fillText('recording…', cx0, cy0 + 130);
    ctx.strokeStyle = '#39424c'; ctx.lineWidth = 2;
    rr(ctx, cx0 - 30, cy0 + 200, 60, 60, 10); ctx.stroke();
    ctx.fillStyle = '#c8d2da'; rr(ctx, cx0 - 12, cy0 + 218, 24, 24, 3); ctx.fill();
  } else if (mode === 'play' || mode === 'scroll') {
    ctx.fillStyle = '#8f98a2'; ctx.font = '17px Arial';
    ctx.fillText('New Recording 3', cx0, cy0 - 240);
    const prog = mode === 'scroll' ? clamp((t - 151.5) / 5.5, 0, 0.94) : clamp((t - 147) / 9, 0, 0.9);
    const px = sx + sw * prog;
    const bars = barsFor(38, 4413, true);
    drawWave(bars, 'rgba(120,130,142,0.9)', cy0 - 40, 1, px);
    ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(px, cy0 - 120); ctx.lineTo(px, cy0 + 40); ctx.stroke();
    ctx.fillStyle = '#dfe8ee'; ctx.font = '26px Arial';
    ctx.fillText(fmtClock(prog * 72), cx0, cy0 + 120);
    ctx.fillStyle = '#39424c'; ctx.font = '15px Arial';
    ctx.fillText('0:00 of 1:12 — silence', cx0, cy0 + 160);
    if (mode === 'scroll') {
      ctx.fillStyle = 'rgba(127,212,255,0.8)'; ctx.font = '14px Arial';
      ctx.fillText('► scrubbing forward', cx0, cy0 - 260);
    }
  } else if (mode === 'spike') {
    ctx.fillStyle = '#e0392e'; ctx.font = 'bold 17px Arial';
    ctx.fillText('PLAYBACK — 1:09', cx0, cy0 - 240);
    const g = mulberry32(909);
    const n = 38, bw = sw / n;
    for (let i = 0; i < n; i++) {
      const bx = sx + i * bw;
      let bh = 3 + g() * 5;
      if (i >= 29) bh = 40 + g() * (i === 33 ? 190 : 120);
      const col = i >= 29 ? (i === 33 ? '#ff5a3c' : '#d88a3c') : '#39424c';
      ctx.fillStyle = col;
      rr(ctx, bx, cy0 - 40 - bh / 2, bw * 0.62, bh, 1.5); ctx.fill();
    }
    const px = sx + sw * (0.82 + 0.14 * Math.sin(t * 7));
    ctx.strokeStyle = '#ffd4c0'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(px, cy0 - 180); ctx.lineTo(px, cy0 + 110); ctx.stroke();
    ctx.fillStyle = '#dfe8ee'; ctx.font = '26px Arial';
    ctx.fillText('1:09 / 1:12', cx0, cy0 + 170);
    ctx.fillStyle = '#e0392e'; ctx.font = '15px Arial';
    ctx.fillText('no microphone input', cx0, cy0 + 210);
  } else if (mode === 'memo3') {
    ctx.fillStyle = '#8f98a2'; ctx.font = '17px Arial';
    ctx.fillText('VOICE MEMO', cx0, cy0 - 250);
    ctx.fillStyle = R && R.memoPlay > 0.5 ? '#dfe8ee' : '#e0392e'; ctx.font = 'bold 62px Arial';
    ctx.fillText('03:00:00', cx0, cy0 - 150);
    if (R && R.memoPlay > 0.5) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#dfe8ee'; ctx.font = '22px Arial';
      ctx.fillText('▶ Playing…', cx0, cy0 - 60);
    } else {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.globalAlpha = alpha * (0.5 + 0.5 * pulse);
      ctx.fillStyle = '#e0392e';
      ctx.beginPath(); ctx.arc(cx0, cy0 - 100, 9, 0, TAU); ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#dfe8ee'; ctx.font = '22px Arial';
      ctx.fillText('Recording…', cx0, cy0 - 60);
    }
    ctx.globalAlpha = alpha;
    const g = mulberry32(3001);
    const n = 52, bw = sw / n;
    for (let i = 0; i < n; i++) {
      const bx = sx + i * bw;
      let bh = 6 + g() * 16;
      if (i >= 44) bh = 30 + g() * 110;
      ctx.fillStyle = i >= 44 ? '#e0392e' : 'rgba(120,130,142,0.75)';
      rr(ctx, bx, cy0 + 70 - bh / 2, bw * 0.6, bh, 1.5); ctx.fill();
    }
    ctx.fillStyle = '#39424c'; ctx.font = '15px Arial';
    ctx.fillText('3h 00m 00s · started 3:00 AM', cx0, cy0 + 190);
  }
  ctx.restore();
}

// ── world + frame ───────────────────────────────────────────────────────
function drawWorld(ctx, t, S, R) {
  const sh = S.shots;
  let si = 0;
  for (let i = 0; i < sh.length; i++) if (t >= sh[i][0]) si = i;
  const s0 = sh[si], s1 = sh[Math.min(si + 1, sh.length - 1)];
  const dur = Math.max(0.01, (si + 1 < sh.length ? s1[0] : S.duration) - s0[0]);
  const drift = clamp((t - s0[0]) / dur, 0, 1);
  const cam = { cx: s0[1] + drift * 8, cy: s0[2], z: s0[3] * (1 + 0.012 * drift) };
  S._dbg.cam = cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  if (R.scene === 0) drawBedroom(ctx, t, S, R, toS, toY, cam.z);
  else if (R.scene === 1) drawStair(ctx, t, S, R, toS, toY, cam.z);
  else if (R.scene === 2) drawDiner(ctx, t, S, R, toS, toY, cam.z);
  else if (R.scene === 3) drawStreet(ctx, t, S, R, toS, toY, cam.z);
  else drawEmpty(ctx, t, S, R, toS, toY, cam.z);

  // characters (waitress behind hero)
  const order = Object.keys(S.chars).sort((a, b) => (a === 'hero' ? 1 : 0) - (b === 'hero' ? 1 : 0));
  for (const name of order) {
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
  drawProps(ctx, t, S, R, toS, toY, cam.z);
}

function renderFrame(ctx, t, S) {
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = {
    scene: kfStep(S.scene, t, 0),
    lamp: kfVal(S.lamp, t, 0),
    lampFall: kfVal(S.lampFall, t, 0),
    scrapeA: kfVal(S.scrapeA, t, 0),
    scrapeB: kfVal(S.scrapeB, t, 0),
    scrapeC: kfVal(S.scrapeC, t, 0),
    ear: kfVal(S.ear, t, 0),
    hearsIt: kfVal(S.hearsIt, t, 0),
    phoneHold: kfVal(S.phoneHold, t, 0),
    recording: kfVal(S.recording, t, 0),
    playback: kfVal(S.playback, t, 0),
    waveScroll: kfVal(S.waveScroll, t, 0),
    spike: kfVal(S.spike, t, 0),
    keys: kfVal(S.keys, t, 0),
    bag: kfVal(S.bag, t, 0),
    coffee: kfVal(S.coffee, t, 0),
    paper: kfVal(S.paper, t, 0),
    receiver: kfVal(S.receiver, t, 0),
    drain: kfVal(S.drain, t, 0),
    light1: kfVal(S.light1, t, 1),
    light2: kfVal(S.light2, t, 1),
    light3: kfVal(S.light3, t, 1),
    light4: kfVal(S.light4, t, 1),
    doorOpen: kfVal(S.doorOpen, t, 0),
    stool: kfVal(S.stool, t, 0),
    pickUp: kfVal(S.pickUp, t, 0),
    memoTimer: kfVal(S.memoTimer, t, 0),
    memoPlay: kfVal(S.memoPlay, t, 0),
    refurnish: kfValLin(S.refurnish, t, 0),
    handprint: kfVal(S.handprint, t, 0),
  };
  const chars = {};
  for (const name of Object.keys(S.chars)) {
    const c = S.chars[name];
    const visible = kfValLin(c.vis, t, 1);
    if (visible <= 0.01) continue;
    const x = kfValSmooth(c.xk, t, c.x0 || 0);
    const y = kfValSmooth(c.yk, t, c.yk ? c.yk[0][1] : GY);
    const px = kfValSmooth(c.xk, t - 0.05, x), py = kfValSmooth(c.yk, t - 0.05, y);
    const speed = Math.hypot(x - px, y - py) / 0.05;
    if (!c._gp) c._gp = gaitPhase(c, S.duration, S.fps || 30);
    chars[name] = {
      x, y, speed, vx: (x - px) / 0.05, h: c.h, visible,
      alpha: clamp(kfVal(c.al, t, 1), 0, 1),
      gaitPh: gaitPhAt(c._gp, t),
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

  // per-scene grade
  const sc = R.scene;
  if (sc === 0) {
    ctx.fillStyle = 'rgba(6,10,18,0.15)'; ctx.fillRect(0, 0, W, H);
    if (R.lamp > 0.5 && R.lampFall < 0.3) { ctx.fillStyle = 'rgba(120,90,40,0.05)'; ctx.fillRect(0, 0, W, H); }
  } else if (sc === 1) {
    ctx.fillStyle = 'rgba(3,5,9,0.24)'; ctx.fillRect(0, 0, W, H);
  } else if (sc === 2) {
    ctx.fillStyle = 'rgba(150,175,160,0.05)'; ctx.fillRect(0, 0, W, H);
  } else if (sc === 3) {
    const on = (R.light1 + R.light2 + R.light3 + R.light4) / 4;
    ctx.fillStyle = `rgba(200,140,50,${0.05 * on})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(2,3,6,${0.36 * (1 - on * 0.85)})`; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = `rgba(2,3,6,${0.30 - 0.13 * (R.refurnish || 0)})`; ctx.fillRect(0, 0, W, H);
  }
  if (R.hearsIt > 0.02) {
    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
    ctx.fillStyle = `rgba(150,18,18,${0.16 * R.hearsIt * pulse})`; ctx.fillRect(0, 0, W, H);
  }
  if (R.spike > 0.5) {
    ctx.fillStyle = `rgba(160,20,20,${0.05 + 0.03 * Math.sin(t * 9)})`; ctx.fillRect(0, 0, W, H);
  }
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
      ctx.fillStyle = `rgba(120,160,200,${0.05 * amt})`; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(230,240,250,0.09)';
      for (let i = 0; i < 220 * amt; i++) ctx.fillRect(g2() * W, g2() * H, 2.4, 2.4);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,255,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // phone overlays
  if (R.recording > 0.02) drawPhoneUI(ctx, t, 'rec', R.recording);
  else if (R.spike > 0.02) drawPhoneUI(ctx, t, 'spike', R.spike);
  else if (R.waveScroll > 0.02) drawPhoneUI(ctx, t, 'scroll', R.waveScroll);
  else if (R.playback > 0.02) drawPhoneUI(ctx, t, 'play', R.playback);
  else if (R.memoTimer > 0.02) drawPhoneUI(ctx, t, 'memo3', R.memoTimer, R);
  // captions
  ctx.textAlign = 'center';
  for (const c0 of S.captions) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      ctx.font = '26px Arial';
      ctx.fillStyle = c.col || '#cfd4c9';
      ctx.globalAlpha = a * 0.92;
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
      ctx.fillText(c.txt, 960, 1006);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  // chapter cards
  for (const ch0 of S.chapters) {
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

const API = { renderFrame, W, H, drawPhoneUI };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.__FILMOX = API;
  const cv = document.getElementById('c');
  if (cv) {
    const ctx = cv.getContext('2d');
    const S = window.__STORY__;
    if (window.__RENDER__) { window.__renderFrame = (tt) => renderFrame(ctx, tt, S); window.__READY = true; }
    else {
      let t0 = null;
      const loop = (ts) => {
        if (t0 == null) t0 = ts;
        renderFrame(ctx, ((ts - t0) / 1000) % S.duration, S);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }
}
