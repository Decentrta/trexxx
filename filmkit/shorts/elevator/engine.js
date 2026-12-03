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
  // ELEVATOR INTERIOR — 2.5D pass
  // Depth model: gradient back wall + receding side walls + ambient
  // occlusion seams + directional light from the ceiling lamp.
  const camX = (S._dbg && S._dbg.cam) ? S._dbg.cam.cx : 900;
  // side-wall junctions, clamped so they never swallow the panel/door
  const jL = Math.min(camX - 185, 772), jR = Math.max(camX + 185, 1035);

  // BACK WALL — vertical gradient (lit band mid-wall, dark at top/bottom)
  const bwg = ctx.createLinearGradient(0, toY(464), 0, toY(880));
  bwg.addColorStop(0, '#1c222e');
  bwg.addColorStop(0.35, '#2f3745');
  bwg.addColorStop(0.75, '#2a3140');
  bwg.addColorStop(1, '#151a24');
  ctx.fillStyle = bwg;
  ctx.fillRect(toS(500), toY(464), 800 * z, toY(880) - toY(464));

  // Panel seams: vertical
  ctx.strokeStyle = '#3a4353';
  ctx.lineWidth = 1.5 * z;
  for (let px = 560; px <= 1240; px += 40) {
    ctx.beginPath();
    ctx.moveTo(toS(px), toY(464));
    ctx.lineTo(toS(px), toY(880));
    ctx.stroke();
  }
  // Panel seam: horizontal
  ctx.beginPath();
  ctx.moveTo(toS(500), toY(670));
  ctx.lineTo(toS(1300), toY(670));
  ctx.stroke();

  // Floor: dark rubber (extended)
  ctx.fillStyle = '#1d232e';
  ctx.fillRect(toS(500), toY(880), 800 * z, 120 * z);
  ctx.strokeStyle = '#2a3140';
  ctx.lineWidth = 1 * z;
  for (let py = 895; py <= 990; py += 18) {
    ctx.beginPath();
    ctx.moveTo(toS(500), toY(py));
    ctx.lineTo(toS(1300), toY(py));
    ctx.stroke();
  }

  // Ceiling (extended)
  ctx.fillStyle = '#1e2530';
  ctx.fillRect(toS(500), toY(440), 800 * z, 24 * z);

  // SIDE WALLS — receding planes that close the box (the core 2.5D cue):
  // darker toward the camera, lighter at the back-wall junction.
  const lwg = ctx.createLinearGradient(toS(jL), 0, 0, 0);
  lwg.addColorStop(0, '#262e3c');
  lwg.addColorStop(1, '#0c0f16');
  ctx.fillStyle = lwg;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(toS(jL), toY(464));
  ctx.lineTo(toS(jL), toY(880));
  ctx.lineTo(0, 1080);
  ctx.closePath();
  ctx.fill();
  const rwg = ctx.createLinearGradient(toS(jR), 0, 1920, 0);
  rwg.addColorStop(0, '#262e3c');
  rwg.addColorStop(1, '#0c0f16');
  ctx.fillStyle = rwg;
  ctx.beginPath();
  ctx.moveTo(1920, 0);
  ctx.lineTo(toS(jR), toY(464));
  ctx.lineTo(toS(jR), toY(880));
  ctx.lineTo(1920, 1080);
  ctx.closePath();
  ctx.fill();

  // Junction seams: lit vertical edges where side walls meet the back wall
  ctx.strokeStyle = 'rgba(140,160,190,0.22)';
  ctx.lineWidth = 2 * z;
  ctx.beginPath(); ctx.moveTo(toS(jL), toY(464)); ctx.lineTo(toS(jL), toY(880)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toS(jR), toY(464)); ctx.lineTo(toS(jR), toY(880)); ctx.stroke();

  // AMBIENT OCCLUSION — dark contact seams (wall/floor + wall/ceiling)
  let ao = ctx.createLinearGradient(0, toY(880), 0, toY(880) - 46 * z);
  ao.addColorStop(0, 'rgba(0,0,0,0.55)');
  ao.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ao;
  ctx.fillRect(toS(500), toY(880) - 46 * z, 800 * z, 46 * z);
  ao = ctx.createLinearGradient(0, toY(464), 0, toY(464) + 34 * z);
  ao.addColorStop(0, 'rgba(0,0,0,0.45)');
  ao.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ao;
  ctx.fillRect(toS(500), toY(464), 800 * z, 34 * z);

  // CEILING LIGHT + CONE
  const lightX = 880, lightY = 452;
  const lightOn = (R.lamp || 0) > 0.5;

  if (lightOn) {
    ctx.fillStyle = '#3a3530';
    ctx.fillRect(toS(lightX - 18), toY(lightY - 4), 36 * z, 8 * z);

    const lg = ctx.createRadialGradient(
      toS(lightX), toY(lightY), 4 * z,
      toS(lightX), toY(lightY), 380 * z
    );
    lg.addColorStop(0, 'rgba(255,228,165,0.34)');
    lg.addColorStop(0.4, 'rgba(255,218,145,0.13)');
    lg.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,225,160,0.09)';
    ctx.beginPath();
    ctx.moveTo(toS(lightX - 12), toY(lightY));
    ctx.lineTo(toS(lightX + 12), toY(lightY));
    ctx.lineTo(toS(lightX + 90), toY(880));
    ctx.lineTo(toS(lightX - 90), toY(880));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.arc(toS(lightX), toY(lightY + 6), 4 * z, 0, TAU);
    ctx.fill();

    // light pool on the rubber floor (2.5D contact of the cone)
    const pool = ctx.createRadialGradient(toS(lightX), toY(908), 4 * z, toS(lightX), toY(908), 150 * z);
    pool.addColorStop(0, 'rgba(255,220,150,0.17)');
    pool.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.save();
    ctx.translate(toS(lightX), toY(908)); ctx.scale(1, 0.3); ctx.translate(-toS(lightX), -toY(908));
    ctx.fillStyle = pool;
    ctx.fillRect(toS(lightX) - 160 * z, toY(908) - 160 * z, 320 * z, 320 * z);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(toS(500), toY(464), 800 * z, toY(880) - toY(464));
  }

  // FLOOR INDICATOR (above the door, right side) — bevelled housing
  const indX = 970, indY = 490;
  const ig = ctx.createLinearGradient(0, toY(indY), 0, toY(indY + 28));
  ig.addColorStop(0, '#161b24');
  ig.addColorStop(1, '#07090d');
  ctx.fillStyle = ig;
  ctx.fillRect(toS(indX - 30), toY(indY), 60 * z, 28 * z);
  ctx.strokeStyle = '#1e242d';
  ctx.lineWidth = 1.5 * z;
  ctx.strokeRect(toS(indX - 30), toY(indY), 60 * z, 28 * z);
  ctx.fillStyle = 'rgba(190,205,230,0.18)';
  ctx.fillRect(toS(indX - 30), toY(indY), 60 * z, 1.5 * z);

  const flickerPhase = Math.floor(t * 3);
  let indText = '0';
  let indColor = '#c4463a';
  if (t >= 14 && t < 18) {
    indText = (flickerPhase % 2 === 0) ? '0' : '-1';
    indColor = (flickerPhase % 2 === 0) ? '#c4463a' : '#ff4444';
  }
  ctx.fillStyle = indColor;
  ctx.font = 'bold ' + (20 * z) + 'px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(indText, toS(indX), toY(indY + 22));
  ctx.textAlign = 'left';

  // ELEVATOR DOORS (right side, x=970)
  // Smooth opening over 2 seconds (t=24 to t=26)
  const doorX = 970, doorY = 530, doorW = 100, doorH = 350; // floor-to-top: real 2.1m door, character h=300 is shorter
  let doorT = 0;
  if (t >= 24 && t < 26) doorT = (t - 24) / 2;
  else if (t >= 26) doorT = 1;
  const gap = 4 + doorT * 86;

  ctx.strokeStyle = '#3d4759';
  ctx.lineWidth = 3 * z;
  ctx.strokeRect(
    toS(doorX - doorW / 2 - 6), toY(doorY),
    (doorW + 12) * z, doorH * z
  );

  const panelW = Math.max(1, (doorW / 2 - gap / 2) * z);
  // door panels: vertical gradient + lit leading edges (2.5D metal)
  const dg = ctx.createLinearGradient(0, toY(doorY), 0, toY(doorY + doorH));
  dg.addColorStop(0, '#3b4453');
  dg.addColorStop(0.5, '#2f3745');
  dg.addColorStop(1, '#222935');
  ctx.fillStyle = dg;
  ctx.fillRect(toS(doorX - doorW / 2), toY(doorY), panelW, doorH * z);
  ctx.fillRect(toS(doorX + gap / 2), toY(doorY), panelW, doorH * z);
  ctx.fillStyle = 'rgba(175,195,220,0.32)';
  ctx.fillRect(toS(doorX - gap / 2) - 2.5 * z, toY(doorY), 2.5 * z, doorH * z);
  ctx.fillRect(toS(doorX + gap / 2), toY(doorY), 2.5 * z, doorH * z);

  // Corridor visible through the gap (only when gap > 20)
  if (gap > 20) {
    const cgX0 = toS(doorX - gap / 2), cgY0 = toY(doorY);
    ctx.fillStyle = '#050608';
    ctx.fillRect(cgX0, cgY0, gap * z, doorH * z);

    // One-point perspective: corridor floor + side walls recede to a vanishing point
    const vpX = toS(doorX), vpY = toY(doorY + doorH * 0.55);
    ctx.strokeStyle = 'rgba(120,140,165,0.14)';
    ctx.lineWidth = 1.2 * z;
    // floor edge lines
    ctx.beginPath(); ctx.moveTo(cgX0, toY(880)); ctx.lineTo(vpX - 10 * z, vpY + 30 * z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(doorX + gap / 2), toY(880)); ctx.lineTo(vpX + 10 * z, vpY + 30 * z); ctx.stroke();
    // wall junction lines
    ctx.beginPath(); ctx.moveTo(cgX0, cgY0); ctx.lineTo(vpX - 10 * z, vpY - 10 * z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(doorX + gap / 2), cgY0); ctx.lineTo(vpX + 10 * z, vpY - 10 * z); ctx.stroke();
    // receding floor seams
    for (let k = 1; k <= 3; k++) {
      const fx = 1 - k * 0.22;
      ctx.strokeStyle = 'rgba(120,140,165,' + (0.10 - k * 0.02) + ')';
      ctx.beginPath();
      ctx.moveTo(vpX - (vpX - cgX0) * fx, toY(880) - (toY(880) - (vpY + 30 * z)) * fx);
      ctx.lineTo(toS(doorX + gap / 2) + (cgX0 - toS(doorX + gap / 2)) * fx, toY(880) - (toY(880) - (vpY + 30 * z)) * fx);
      ctx.stroke();
    }

    // Far-end glow: bigger, centered on the light source
    const cl = ctx.createRadialGradient(
      vpX, vpY, 2 * z,
      vpX, vpY, 55 * z
    );
    cl.addColorStop(0, 'rgba(205,225,245,0.45)');
    cl.addColorStop(0.4, 'rgba(185,205,230,0.18)');
    cl.addColorStop(1, 'rgba(180,200,220,0)');
    ctx.fillStyle = cl;
    ctx.fillRect(vpX - 60 * z, vpY - 60 * z, 120 * z, 120 * z);

    // The light itself: a small cool fixture at the far end
    ctx.fillStyle = 'rgba(210,230,250,0.75)';
    ctx.beginPath();
    ctx.arc(vpX, vpY, 2.5 * z, 0, TAU);
    ctx.fill();

    // inner shadow on the door reveal (depth of the doorway)
    const shL = ctx.createLinearGradient(cgX0, 0, cgX0 + 15 * z, 0);
    shL.addColorStop(0, 'rgba(0,0,0,0.6)');
    shL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shL;
    ctx.fillRect(cgX0, cgY0, 15 * z, doorH * z);
    const shR = ctx.createLinearGradient(cgX0 + gap * z, 0, cgX0 + gap * z - 15 * z, 0);
    shR.addColorStop(0, 'rgba(0,0,0,0.6)');
    shR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shR;
    ctx.fillRect(cgX0 + gap * z - 15 * z, cgY0, 15 * z, doorH * z);

    // threshold shadow on the floor in front of the open door
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(toS(doorX), toY(886), (gap / 2 + 14) * z, 6 * z, 0, 0, TAU);
    ctx.fill();
  }

  // BUTTON PANEL (left wall, x=800) — lowered so every button is inside
  // the character's natural reach band (y 692-800), widened + buttons
  // enlarged so all 7 read clearly on a phone.
  const bpX = 800, bpY = 676;
  const bpg = ctx.createLinearGradient(toS(bpX - 16), 0, toS(bpX + 16), 0);
  bpg.addColorStop(0, '#343d4d');
  bpg.addColorStop(1, '#222935');
  ctx.fillStyle = bpg;
  ctx.fillRect(toS(bpX - 16), toY(bpY), 32 * z, 110 * z);
  // bevel: top/left highlight, bottom/right shadow
  ctx.fillStyle = 'rgba(190,205,230,0.28)';
  ctx.fillRect(toS(bpX - 16), toY(bpY), 32 * z, 1.5 * z);
  ctx.fillRect(toS(bpX - 16), toY(bpY), 1.5 * z, 110 * z);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(toS(bpX - 16), toY(bpY + 110) - 1.5 * z, 32 * z, 1.5 * z);
  ctx.fillRect(toS(bpX + 16) - 1.5 * z, toY(bpY), 1.5 * z, 110 * z);

  for (let i = 0; i < 7; i++) {
    const by = bpY + 16 + i * 13;
    const isZero = (i === 6);
    // glow halo behind every button so the row reads as a column of lights
    ctx.fillStyle = isZero ? 'rgba(196,70,58,0.30)' : 'rgba(110,130,165,0.14)';
    ctx.beginPath();
    ctx.arc(toS(bpX), toY(by), 10 * z, 0, TAU);
    ctx.fill();
    ctx.fillStyle = isZero ? '#c4463a' : '#5d6a86';
    ctx.beginPath();
    ctx.arc(toS(bpX), toY(by), 5 * z, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = isZero ? '#ff8a78' : '#7d8aa6';
    ctx.lineWidth = 1.2 * z;
    ctx.stroke();
    // specular dot (button dome catching the lamp)
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(toS(bpX) - 1.8 * z, toY(by) - 1.8 * z, 1.4 * z, 0, TAU);
    ctx.fill();
    if (isZero) {
      const bg = ctx.createRadialGradient(
        toS(bpX), toY(by), 1 * z,
        toS(bpX), toY(by), 14 * z
      );
      bg.addColorStop(0, 'rgba(196,70,58,0.40)');
      bg.addColorStop(1, 'rgba(196,70,58,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(toS(bpX) - 16, toY(by) - 16, 32, 32);
    }
  }

  // HANDRAIL (left wall, left of the button panel)
  ctx.strokeStyle = '#414c60';
  ctx.lineWidth = 4 * z;
  ctx.beginPath();
  ctx.moveTo(toS(762), toY(700));
  ctx.lineTo(toS(762), toY(830));
  ctx.stroke();

  // SUITCASE — 2.5D object on the floor (cast shadow, gradient body,
  // rim light on the lamp side, worn leather)
  const scX = 888, scW = 62, scTop = 824, scBot = 882;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(toS(scX + 8), toY(884), 46 * z, 7 * z, 0, 0, TAU);
  ctx.fill();
  const scg = ctx.createLinearGradient(0, toY(scTop), 0, toY(scBot));
  scg.addColorStop(0, '#57452f');
  scg.addColorStop(0.5, '#483927');
  scg.addColorStop(1, '#2d2417');
  ctx.fillStyle = scg;
  ctx.fillRect(toS(scX - scW / 2), toY(scTop), scW * z, (scBot - scTop) * z);
  // top face hint
  ctx.fillStyle = '#6d5840';
  ctx.fillRect(toS(scX - scW / 2), toY(scTop), scW * z, 3.5 * z);
  // horizontal seam + stitches
  ctx.strokeStyle = '#241c11';
  ctx.lineWidth = 1.2 * z;
  ctx.beginPath();
  ctx.moveTo(toS(scX - scW / 2), toY(852));
  ctx.lineTo(toS(scX + scW / 2), toY(852));
  ctx.stroke();
  // corner brackets
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 2 * z;
  for (const [cxr, cyr, dxr, dyr] of [[-scW / 2, scTop, 1, 1], [scW / 2, scTop, -1, 1], [-scW / 2, scBot, 1, -1], [scW / 2, scBot, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(toS(scX + cxr), toY(cyr + dyr * 9));
    ctx.lineTo(toS(scX + cxr), toY(cyr));
    ctx.lineTo(toS(scX + cxr + dxr * 9), toY(cyr));
    ctx.stroke();
  }
  // handle
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.arc(toS(scX), toY(scTop), 7 * z, Math.PI, 0);
  ctx.stroke();
  // rim light on the lamp side (right edge)
  ctx.fillStyle = 'rgba(215,185,135,0.30)';
  ctx.fillRect(toS(scX + scW / 2) - 2 * z, toY(scTop), 2 * z, (scBot - scTop) * z);

  // CHARACTER SHADOW — soft wide + dark contact (two-layer 2.5D shadow)
  if (S._chars && S._chars.hero) {
    const ch = S._chars.hero;
    const cal = (ch.alpha === undefined) ? 1 : ch.alpha;
    ctx.fillStyle = `rgba(0,0,0,${0.28 * cal})`;
    ctx.beginPath();
    ctx.ellipse(toS(ch.x + 12), toY(878), 48 * z, 8 * z, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(0,0,0,${0.4 * cal})`;
    ctx.beginPath();
    ctx.ellipse(toS(ch.x + 8), toY(879), 24 * z, 4.5 * z, 0, 0, TAU);
    ctx.fill();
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
