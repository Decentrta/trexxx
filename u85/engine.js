// ═══════════════════════════════════════════════════════════════════════════
// U-85: THE PASSENGER — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
//   U-boat interior 0-2000 · night deck 2200-3200 · salvage boat 3400-3900.
//   Wreck mode reuses the interior coords: silt, no lights, skeletons at
//   posts, the 46th in the captain's chair. Torches + glints draw AFTER the
//   darkness pass so they burn through.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL,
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

// ── skeleton seated at a post (wreck) ──
function drawBone(ctx, wx, wy, toS, toY, z, s) {
  const x = toS(wx), y = toY(wy);
  ctx.strokeStyle = '#d8d3c2';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 66 * z * s);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x, y - (28 + i * 14) * z * s, (16 - i * 2.5) * z, 0, Math.PI, true);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - 20 * z, y - 62 * z * s);
  ctx.lineTo(x + 20 * z, y - 62 * z * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 20 * z, y - 62 * z * s);
  ctx.lineTo(x - 30 * z, y - 30 * z * s);
  ctx.moveTo(x + 20 * z, y - 62 * z * s);
  ctx.lineTo(x + 32 * z, y - 34 * z * s);
  ctx.stroke();
  ctx.fillStyle = '#d8d3c2';
  ctx.beginPath();
  ctx.ellipse(x, y - 82 * z * s, 11 * z, 13 * z, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0a0c10';
  ctx.beginPath();
  ctx.arc(x - 4 * z, y - 84 * z * s, 2.2 * z, 0, TAU);
  ctx.arc(x + 4 * z, y - 84 * z * s, 2.2 * z, 0, TAU);
  ctx.fill();
}

// ── the 46th: suited skeleton in the captain's chair ──
function drawPassenger(ctx, t, R, toS, toY, z) {
  const x = toS(940), sy = toY(806);
  ctx.fillStyle = '#15191f';
  ctx.fillRect(x - 26 * z, sy - 4 * z, 52 * z, 10 * z);
  ctx.fillRect(x - 30 * z, sy - 90 * z, 10 * z, 90 * z);
  ctx.fillStyle = '#0e1216';
  ctx.beginPath();
  ctx.moveTo(x - 20 * z, sy);
  ctx.lineTo(x - 14 * z, sy - 74 * z);
  ctx.lineTo(x + 14 * z, sy - 74 * z);
  ctx.lineTo(x + 20 * z, sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0e1216';
  ctx.lineWidth = 4 * z;
  ctx.beginPath();
  ctx.moveTo(x - 14 * z, sy - 62 * z);
  ctx.lineTo(x - 34 * z, sy - 12 * z);
  ctx.moveTo(x + 14 * z, sy - 62 * z);
  ctx.lineTo(x + 36 * z, sy - 26 * z);
  ctx.stroke();
  ctx.fillStyle = '#232a33';
  ctx.beginPath();
  ctx.ellipse(x + 40 * z, sy - 66 * z, 9 * z, 22 * z, 0.5, 0, TAU);
  ctx.fill();
  const hy = sy - 96 * z;
  ctx.strokeStyle = '#d8d3c2';
  ctx.lineWidth = 2.5 * z;
  ctx.beginPath();
  ctx.moveTo(x, sy - 74 * z);
  ctx.lineTo(x, hy + 10 * z);
  ctx.stroke();
  ctx.fillStyle = '#d8d3c2';
  ctx.beginPath();
  ctx.ellipse(x, hy, 10 * z, 12 * z, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#10141a';
  ctx.beginPath();
  ctx.ellipse(x, hy - 2 * z, 15 * z, 14 * z, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1d2833';
  ctx.beginPath();
  ctx.ellipse(x, hy - 1 * z, 9.5 * z, 9 * z, 0, 0, TAU);
  ctx.fill();
}

// ── emissive pass: drawn AFTER the darkness grade so it burns through ──
function drawEmissives(ctx, t, S, R) {
  const cam = S._dbg.cam;
  if (!cam) return;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const wreck = R.wreck > 0.5;
  const interior = !wreck && R.deck < 0.5 && R.boat < 0.5;

  if (interior && R.redLight > 0.5) {
    const fl = 0.7 + 0.3 * Math.sin(t * 6.2);
    for (const lx of [700, 1000, 1300, 1600]) {
      if (toS(lx) < -60 || toS(lx) > W + 60) continue;
      const g = ctx.createRadialGradient(toS(lx), toY(430), 2, toS(lx), toY(430), 150 * cam.z);
      g.addColorStop(0, `rgba(217,52,52,${0.30 * fl})`);
      g.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = g;
      ctx.fillRect(toS(lx - 150), toY(430), 300 * cam.z, 480 * cam.z);
      ctx.fillStyle = `rgba(235,60,60,${0.95 * fl})`;
      ctx.beginPath();
      ctx.arc(toS(lx), toY(430), 6 * cam.z, 0, TAU);
      ctx.fill();
    }
  } else if (interior) {
    const fl = 0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 7.3);
    const g = ctx.createRadialGradient(toS(860), toY(420), 4, toS(860), toY(420), 300 * cam.z);
    g.addColorStop(0, `rgba(255,240,210,${0.16 * fl})`);
    g.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255,244,218,${0.9 * fl})`;
    ctx.beginPath();
    ctx.arc(toS(860), toY(392), 6 * cam.z, 0, TAU);
    ctx.fill();
  }

  if (wreck && R.torch > 0.5) {
    for (const name of ['div1', 'div2']) {
      const c = S._chars[name];
      if (!c) continue;
      const dir = c.vx != null && c.vx < 0 ? -1 : 1;
      const hx = toS(c.x) + dir * 6 * cam.z;
      const hy = toY(c.y - 195 * (c.h / 300));
      const len = 340 * cam.z;
      const bg = ctx.createRadialGradient(hx, hy, 4, hx + dir * len * 0.55, hy, len);
      bg.addColorStop(0, 'rgba(205,225,245,0.34)');
      bg.addColorStop(1, 'rgba(205,225,245,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + dir * len, hy - len * 0.42);
      ctx.lineTo(hx + dir * len, hy + len * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(235,244,252,0.95)';
      ctx.beginPath();
      ctx.arc(hx + dir * 3, hy, 3.5 * cam.z, 0, TAU);
      ctx.fill();
    }
  }

  if (wreck && R.passenger > 0.5 && R.glint > 0.05) {
    const x = toS(940), hy = toY(806) - 97 * cam.z;
    ctx.strokeStyle = `rgba(228,240,252,${clamp(R.glint, 0, 1)})`;
    ctx.lineWidth = Math.max(2, 2.6 * cam.z);
    ctx.beginPath();
    ctx.moveTo(x - 4 * cam.z, hy - 5 * cam.z);
    ctx.lineTo(x - 4 * cam.z, hy + 6 * cam.z);
    ctx.moveTo(x - 4 * cam.z, hy - 1 * cam.z);
    ctx.lineTo(x - 1.5 * cam.z, hy + 2 * cam.z);
    ctx.lineTo(x + 1.5 * cam.z, hy - 3 * cam.z);
    ctx.stroke();
    ctx.strokeStyle = `rgba(225,240,255,${0.55 * R.glint})`;
    ctx.lineWidth = 1.5 * cam.z;
    ctx.beginPath();
    ctx.ellipse(x, hy, 11.5 * cam.z, 11 * cam.z, 0, 0, TAU);
    ctx.stroke();
  }

  if (R.sonar > 0.5) drawSonar(ctx, t, R);
}

// ── U-boat interior (1942 lit / wreck dark+silt+skeletons) ──
function drawUboat(ctx, t, S, R, toS, toY, z) {
  const wreck = R.wreck > 0.5;
  const wall = wreck ? '#0b0e13' : '#131922';
  const dark = wreck ? '#07090d' : '#0c1016';
  ctx.fillStyle = wall;
  ctx.fillRect(toS(0), toY(330), 2000 * z, (GY - 330) * z);
  ctx.fillStyle = dark;
  ctx.fillRect(toS(0), toY(GY), 2000 * z, 600 * z);
  ctx.strokeStyle = wreck ? 'rgba(200,215,230,0.05)' : 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2 * z;
  for (let x = 120; x < 2000; x += 160) {
    ctx.beginPath();
    ctx.arc(toS(x), toY(600), 260 * z, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.strokeStyle = wreck ? '#0e1218' : '#1b222c';
  ctx.lineWidth = 7 * z;
  ctx.beginPath();
  ctx.moveTo(toS(0), toY(400));
  ctx.lineTo(toS(2000), toY(400));
  ctx.stroke();
  for (const px of [300, 640, 980, 1320, 1660, 1940]) {
    ctx.strokeStyle = wreck ? '#0c1015' : '#222b36';
    ctx.lineWidth = 5 * z;
    ctx.beginPath();
    ctx.moveTo(toS(px), toY(400));
    ctx.lineTo(toS(px), toY(470));
    ctx.stroke();
  }
  ctx.strokeStyle = wreck ? '#0a0d12' : '#161d26';
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(toS(0), toY(880));
  ctx.lineTo(toS(2000), toY(880));
  ctx.stroke();
  for (let x = 60; x < 2000; x += 110) {
    ctx.beginPath();
    ctx.moveTo(toS(x), toY(880));
    ctx.lineTo(toS(x + 40), toY(894));
    ctx.stroke();
  }

  if (wreck) {
    ctx.fillStyle = '#0a0c10';
    for (const [bx, bw, bh] of [[400, 220, 26], [900, 300, 34], [1350, 200, 22], [1800, 260, 30]]) {
      ctx.beginPath();
      ctx.ellipse(toS(bx), toY(880), bw * z, bh * z, 0, Math.PI, 0, true);
      ctx.fill();
    }
    ctx.strokeStyle = '#10151c';
    ctx.lineWidth = 4 * z;
    for (let i = 0; i < 9; i++) {
      const dx = 200 + i * 210, dy = 430 + ((i * 67) % 120);
      ctx.beginPath();
      ctx.moveTo(toS(dx), toY(dy));
      ctx.lineTo(toS(dx + 26), toY(dy + 9));
      ctx.stroke();
    }
  }

  // periscope 700
  ctx.fillStyle = wreck ? '#0d1117' : '#1d2530';
  ctx.fillRect(toS(690), toY(560), 20 * z, 320 * z);
  ctx.fillRect(toS(676), toY(548), 48 * z, 16 * z);
  // wheel 850
  ctx.strokeStyle = wreck ? '#141a21' : '#2a333f';
  ctx.lineWidth = 6 * z;
  ctx.beginPath();
  ctx.arc(toS(850), toY(660), 62 * z, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 4 * z;
  for (let a = 0; a < 6; a++) {
    ctx.beginPath();
    ctx.moveTo(toS(850), toY(660));
    ctx.lineTo(toS(850 + Math.cos(a * TAU / 6) * 62), toY(660 + Math.sin(a * TAU / 6) * 62));
    ctx.stroke();
  }
  ctx.fillRect(toS(844), toY(722), 12 * z, 160 * z);
  // gauges 760-820
  ctx.fillStyle = wreck ? '#0b0f14' : '#20293a';
  ctx.fillRect(toS(752), toY(506), 46 * z, 120 * z);
  if (!wreck) {
    ctx.fillStyle = '#c8d2da';
    ctx.font = `${Math.max(7, 9 * z)}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('TIEFE', toS(775), toY(522));
    ctx.strokeStyle = 'rgba(220,230,240,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(toS(775), toY(560), 15 * z, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toS(775), toY(560));
    ctx.lineTo(toS(775 + Math.cos(2.2 + 0.3 * Math.sin(t * 0.8)) * 13 * z), toY(560 + Math.sin(2.2) * 13 * z));
    ctx.stroke();
  }
  // captain's chair 940
  ctx.fillStyle = wreck ? '#10141a' : '#1c232d';
  ctx.fillRect(toS(912), toY(806), 56 * z, 10 * z);
  ctx.fillRect(toS(910), toY(716), 8 * z, 90 * z);
  ctx.fillRect(toS(962), toY(716), 8 * z, 90 * z);
  ctx.fillRect(toS(908), toY(690), 64 * z, 30 * z);
  // radio 1180-1320
  ctx.fillStyle = wreck ? '#0c1015' : '#1e2733';
  ctx.fillRect(toS(1150), toY(700), 130 * z, 90 * z);
  if (!wreck) {
    ctx.fillStyle = 'rgba(240,230,180,0.8)';
    ctx.beginPath();
    ctx.arc(toS(1190), toY(724), 4 * z, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#d8d2be';
    ctx.fillRect(toS(1240), toY(716), 24 * z, 40 * z);
  }
  // bunks + torpedo rack 1400-2000
  for (const bx of [1440, 1620]) {
    ctx.fillStyle = wreck ? '#0b0f14' : '#1a212b';
    ctx.fillRect(toS(bx), toY(700), 110 * z, 8 * z);
    ctx.fillRect(toS(bx), toY(780), 110 * z, 8 * z);
    ctx.fillRect(toS(bx), toY(700), 6 * z, 180 * z);
    ctx.fillRect(toS(bx + 104), toY(700), 6 * z, 180 * z);
  }
  ctx.fillStyle = wreck ? '#0a0d11' : '#242e39';
  ctx.fillRect(toS(1780), toY(760), 200 * z, 60 * z);
  ctx.beginPath();
  ctx.ellipse(toS(1980), toY(790), 14 * z, 30 * z, 0, 0, TAU);
  ctx.fill();

  if (R.skeleton > 0.5) {
    drawBone(ctx, 850, 806, toS, toY, z, 1);
    drawBone(ctx, 1180, 806, toS, toY, z, 0.92);
    drawBone(ctx, 1520, 780, toS, toY, z, 0.88);
    drawBone(ctx, 1590, 780, toS, toY, z, 0.85);
    drawBone(ctx, 1800, 760, toS, toY, z, 0.9);
  }
  if (R.wreck > 0.5 && R.passenger > 0.5) drawPassenger(ctx, t, R, toS, toY, z);

  // flood water (1942 sinking)
  if (R.flood > 0.01 && R.wreck < 0.5) {
    const lvl = GY + 24 - R.flood * 330;
    ctx.fillStyle = `rgba(28,58,88,${0.34 * Math.min(1, R.flood * 2)})`;
    ctx.fillRect(toS(0), toY(lvl), 2000 * z, (900 - lvl) * z);
    ctx.strokeStyle = `rgba(150,200,235,${0.25 * R.flood})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= 2000; x += 40) {
      const wy = lvl + Math.sin(x * 0.02 + t * 2.2) * 5;
      if (x === 0) ctx.moveTo(toS(x), toY(wy));
      else ctx.lineTo(toS(x), toY(wy));
    }
    ctx.stroke();
  }

}

// ── night deck (1942, rule one broken) ──
function drawDeck(ctx, t, S, R, toS, toY, z) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#05070c');
  sky.addColorStop(0.62, '#0a0e16');
  sky.addColorStop(1, '#070a10');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const rnd = mulberry32(99);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(210,220,240,${0.2 + rnd() * 0.5})`;
    ctx.fillRect(rnd() * W, rnd() * 420, 2, 2);
  }
  ctx.fillStyle = 'rgba(220,226,235,0.5)';
  ctx.beginPath();
  ctx.arc(toS(3050), toY(430), 26 * z, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0a0e16';
  ctx.beginPath();
  ctx.arc(toS(3040), toY(420), 24 * z, 0, TAU);
  ctx.fill();
  const mg = ctx.createRadialGradient(toS(3050), toY(430), 10 * z, toS(3050), toY(430), 480 * z);
  mg.addColorStop(0, 'rgba(205,220,240,0.32)');
  mg.addColorStop(0.5, 'rgba(205,220,240,0.14)');
  mg.addColorStop(1, 'rgba(205,220,240,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(0, 0, W, H);
  // sea
  ctx.fillStyle = '#05080d';
  ctx.fillRect(0, toY(910), W, H - toY(910));
  ctx.strokeStyle = 'rgba(160,190,220,0.09)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const wy = 918 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 60) {
      const yy = wy + Math.sin(x * 0.008 + t * 1.4 + i) * 3;
      if (x === 0) ctx.moveTo(x, toY(yy));
      else ctx.lineTo(x, toY(yy));
    }
    ctx.stroke();
  }
  // hull + deck 2200-3200
  ctx.fillStyle = '#11161d';
  ctx.fillRect(toS(2200), toY(910), 1000 * z, 120 * z);
  ctx.fillStyle = '#161c24';
  ctx.fillRect(toS(2200), toY(880), 1000 * z, 30 * z);
  // conning tower 2380-2620
  ctx.fillStyle = '#1a212b';
  ctx.fillRect(toS(2380), toY(560), 240 * z, 320 * z);
  ctx.fillStyle = '#10151c';
  ctx.fillRect(toS(2360), toY(548), 280 * z, 16 * z);
  ctx.fillStyle = '#0b0f14';
  ctx.fillRect(toS(2470), toY(560), 44 * z, 40 * z);
  if (R.redLight > 0.5) {
    ctx.fillStyle = 'rgba(217,52,52,0.8)';
    ctx.beginPath();
    ctx.arc(toS(2500), toY(540), 5 * z, 0, TAU);
    ctx.fill();
  }
  // railing
  ctx.strokeStyle = '#1e2731';
  ctx.lineWidth = 3 * z;
  for (const rx of [2200, 2260, 2320, 2380, 2640, 2700, 2760, 2820, 2880, 2940]) {
    ctx.beginPath();
    ctx.moveTo(toS(rx), toY(880));
    ctx.lineTo(toS(rx), toY(836));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(toS(2200), toY(838));
  ctx.lineTo(toS(2940), toY(838));
  ctx.stroke();
  // deck gun 2950-3150
  ctx.fillStyle = '#1c242e';
  ctx.fillRect(toS(3010), toY(830), 24 * z, 50 * z);
  ctx.save();
  ctx.translate(toS(3022), toY(830));
  ctx.rotate(-0.35);
  ctx.fillRect(-6 * z, -110 * z, 12 * z, 110 * z);
  ctx.restore();
  // bow edge
  ctx.strokeStyle = '#161c24';
  ctx.lineWidth = 5 * z;
  ctx.beginPath();
  ctx.moveTo(toS(3200), toY(880));
  ctx.lineTo(toS(3200), toY(940));
  ctx.stroke();

  // the passenger silhouette on the foredeck
  if (R.passenger > 0.5) {
    const step = clamp((t - 152) / 6, 0, 1);
    const px = 2980 + step * 280;
    const drop = clamp((step - 0.72) / 0.28, 0, 1);
    const py = 880 + Math.pow(drop, 1.5) * 110;
    const al = 1 - Math.pow(drop, 1.2);
    ctx.save();
    ctx.globalAlpha = al;
    ctx.fillStyle = '#04060a';
    const s = (280 / 300) * z;
    ctx.fillRect(toS(px) - 7 * s, toY(py) - 250 * s, 14 * s, 250 * s);
    ctx.beginPath();
    ctx.arc(toS(px), toY(py) - 262 * s, 15 * s, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(205,222,244,${0.8 * al})`;
    ctx.lineWidth = 2.4 * s;
    ctx.strokeRect(toS(px) - 7 * s, toY(py) - 250 * s, 14 * s, 250 * s);
    ctx.beginPath();
    ctx.arc(toS(px), toY(py) - 262 * s, 15 * s, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#0a1016';
    ctx.beginPath();
    ctx.arc(toS(px), toY(py) - 262 * s, 11 * s, 0, TAU);
    ctx.fill();
    ctx.fillRect(toS(px) - 8 * s, toY(py) - 200 * s, 30 * s, 13 * s);
    ctx.strokeStyle = '#04060a';
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(toS(px) - 6 * s, toY(py) - 200 * s);
    ctx.lineTo(toS(px) - 10 * s, toY(py) - 90 * s);
    ctx.moveTo(toS(px) + 6 * s, toY(py) - 200 * s);
    ctx.lineTo(toS(px) + 10 * s, toY(py) - 90 * s);
    ctx.stroke();
    ctx.restore();
  }
}

// ── modern salvage boat ──
function drawBoat(ctx, t, S, R, toS, toY, z) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#04060a');
  sky.addColorStop(1, '#080b12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#05080d';
  ctx.fillRect(0, toY(910), W, H - toY(910));
  ctx.strokeStyle = 'rgba(150,185,220,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const wy = 918 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 60) {
      const yy = wy + Math.sin(x * 0.009 + t * 1.2 + i) * 3;
      if (x === 0) ctx.moveTo(x, toY(yy));
      else ctx.lineTo(x, toY(yy));
    }
    ctx.stroke();
  }
  // hull + deck 3400-3900
  ctx.fillStyle = '#12181f';
  ctx.fillRect(toS(3400), toY(910), 500 * z, 110 * z);
  ctx.fillStyle = '#1a222c';
  ctx.fillRect(toS(3400), toY(880), 500 * z, 30 * z);
  // wheelhouse 3780-3860
  ctx.fillStyle = '#151b23';
  ctx.fillRect(toS(3780), toY(640), 120 * z, 240 * z);
  const glow = 0.5 + 0.5 * Math.sin(t * 2.4);
  ctx.fillStyle = `rgba(210,220,180,${0.3 + 0.25 * glow})`;
  ctx.fillRect(toS(3796), toY(668), 88 * z, 56 * z);
  // winch A-frame 3620-3700
  ctx.strokeStyle = '#232d38';
  ctx.lineWidth = 7 * z;
  ctx.beginPath();
  ctx.moveTo(toS(3620), toY(880));
  ctx.lineTo(toS(3660), toY(600));
  ctx.lineTo(toS(3700), toY(880));
  ctx.stroke();
  ctx.strokeStyle = '#2c3844';
  ctx.lineWidth = 2.5 * z;
  ctx.beginPath();
  ctx.moveTo(toS(3660), toY(600));
  ctx.lineTo(toS(3660), toY(940));
  ctx.stroke();
  ctx.fillStyle = '#1d2630';
  ctx.fillRect(toS(3638), toY(620), 44 * z, 26 * z);
  // sonar console
  ctx.fillStyle = '#10151c';
  ctx.fillRect(toS(3520), toY(800), 90 * z, 80 * z);
  ctx.fillStyle = `rgba(120,220,170,${0.35 + 0.3 * Math.sin(t * 5)})`;
  ctx.fillRect(toS(3534), toY(816), 62 * z, 34 * z);
}

// ── sonar overlay (full-frame) ──
function drawSonar(ctx, t, R) {
  const a = Math.min(1, R.sonar * 2);
  ctx.fillStyle = `rgba(2,5,8,${0.88 * a})`;
  ctx.fillRect(0, 0, W, H);
  const cx = 960, cy = 540, rr = 380;
  ctx.strokeStyle = `rgba(110,225,170,${0.5 * a})`;
  ctx.lineWidth = 2;
  for (const k of [1, 0.66, 0.33]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr * k, 0, TAU);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - rr, cy);
  ctx.lineTo(cx + rr, cy);
  ctx.moveTo(cx, cy - rr);
  ctx.lineTo(cx, cy + rr);
  ctx.stroke();
  const sweep = (t * 1.8) % TAU;
  const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(sweep) * rr, cy + Math.sin(sweep) * rr);
  grad.addColorStop(0, `rgba(110,225,170,${0.45 * a})`);
  grad.addColorStop(1, 'rgba(110,225,170,0)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * rr, cy + Math.sin(sweep) * rr);
  ctx.stroke();
  ctx.fillStyle = `rgba(220,255,230,${a})`;
  ctx.beginPath();
  ctx.arc(cx + 190, cy + 120, 5, 0, TAU);
  ctx.fill();
  ctx.font = 'bold 30px Arial';
  ctx.fillStyle = `rgba(150,240,190,${a})`;
  ctx.textAlign = 'left';
  ctx.fillText('CONTACT — BEARING 097', cx - rr, cy - rr - 26);
  ctx.font = '22px Arial';
  ctx.fillStyle = `rgba(150,240,190,${0.75 * a})`;
  ctx.fillText('HULL SIGNATURE: VIIC — U-85', cx - rr, cy - rr + 8);
  ctx.textAlign = 'center';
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
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;

  if (R.deck > 0.5) drawDeck(ctx, t, S, R, toS, toY, cam.z);
  else if (R.boat > 0.5) drawBoat(ctx, t, S, R, toS, toY, cam.z);
  else drawUboat(ctx, t, S, R, toS, toY, cam.z);

  const names = Object.keys(S.chars);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PAL[c.pal] || PAL.hero;
    if (R.sonar > 0.5) continue;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    const dbg = drawStick(ctx, c, c.pose, pal, t);
    ctx.restore();
    S._dbg.hands[name] = dbg;
  }

  // props: the recovered log glued to div1's hand
  const v = S._chars.div1;
  const hv = S._dbg.hands.div1;
  if (v && hv && t > 283.5 && t < 302 && (v.pose.name === 'reachR' || v.pose.name === 'stand')) {
    const hx2 = toS(v.x + hv.handR[0]), hy2 = toY(v.y + hv.handR[1]);
    ctx.fillStyle = '#2a2419';
    ctx.fillRect(hx2 - 4, hy2 - 14, 22 * cam.z, 30 * cam.z);
    ctx.strokeStyle = '#0c0a07';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(hx2 - 4, hy2 - 14, 22 * cam.z, 30 * cam.z);
    ctx.fillStyle = '#4a4030';
    ctx.fillRect(hx2 + 1, hy2 - 9, 12 * cam.z, 3);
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

  const wreck = R.wreck > 0.5;
  ctx.fillStyle = wreck ? 'rgba(3,6,12,0.30)' : 'rgba(5,8,14,0.16)';
  ctx.fillRect(0, 0, W, H);
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(210,225,235,0.04)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  if (wreck) {
    const bb = mulberry32(Math.floor(t * 30) * 71 + 5);
    for (let i = 0; i < 14; i++) {
      const bx = bb() * W, by = bb() * H, rr2 = 1.5 + bb() * 4;
      ctx.strokeStyle = `rgba(160,200,235,${0.10 + bb() * 0.12})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, rr2, 0, TAU);
      ctx.stroke();
    }
  }
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(2,3,6,${wreck ? 0.62 : 0.52})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawEmissives(ctx, t, S, R);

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
