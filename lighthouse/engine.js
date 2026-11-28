// ─── THE LONELIEST LIGHTHOUSE — film engine ───
'use strict';
const RIG = typeof require !== 'undefined' && typeof window === 'undefined' ? require('./rig.js') : (typeof window !== 'undefined' ? window.__RIG__ : null);
const { TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep, PAL, poseAt, drawStick, gaitPhase, gaitPhAt } = RIG;

// ─── interior world ──────────────────────────────────────────────────────────
// room x 300-1850 · door 340-450 · desk 620-1010 (top 770) · window 1150-1430
// mirror 1490-1630 · lever ~1745 · bulb at x 1010

function drawShell(ctx, t, S, R, toS, toY, z) {
  // back wall planks
  ctx.fillStyle = '#1b1a16';
  ctx.fillRect(toS(280), toY(CEIL - 40), (1850 - 280) * z, (GY - CEIL + 60) * z);
  const rp = mulberry32(4242);
  for (let x = 280; x < 1850; x += 46) {
    ctx.fillStyle = rp() > 0.5 ? 'rgba(255,240,200,0.022)' : 'rgba(0,0,0,0.10)';
    ctx.fillRect(toS(x), toY(CEIL - 40), 44 * z, (GY - CEIL + 60) * z);
  }
  // floorboards
  ctx.fillStyle = '#241f18';
  ctx.fillRect(toS(280), toY(GY), (1850 - 280) * z, 60 * z);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
  for (let x = 300; x < 1850; x += 60) {
    ctx.beginPath(); ctx.moveTo(toS(x), toY(GY)); ctx.lineTo(toS(x), toY(GY + 58)); ctx.stroke();
  }
  // cove (lighthouse curvature hint)
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(toS(280), toY(CEIL - 40), 20 * z, (GY - CEIL + 100) * z);
  ctx.fillRect(toS(1830), toY(CEIL - 40), 20 * z, (GY - CEIL + 100) * z);
}

function drawBulb(ctx, t, S, R, toS, toY, z) {
  const sway = Math.sin(t * 0.7) * 26 * (0.4 + R.storm * 0.6);
  const bx = 1010 + sway, by = 566 + Math.abs(sway) * 0.5;
  ctx.strokeStyle = '#3a3a38'; ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(toS(1010), toY(CEIL - 20)); ctx.quadraticCurveTo(toS(1010 + sway * 0.4), toY(500), toS(bx), toY(by - 14)); ctx.stroke();
  const glow = R.beam > 0.5 ? 0.05 : 0.17;
  const gr = ctx.createRadialGradient(toS(bx), toY(by + 6), 4, toS(bx), toY(by + 6), 340 * z);
  gr.addColorStop(0, `rgba(255,222,140,${glow})`);
  gr.addColorStop(1, 'rgba(255,222,140,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(toS(bx - 360), toY(by - 340), 720 * z, 720 * z);
  ctx.fillStyle = '#0e0d0a';
  ctx.fillRect(toS(bx - 7), toY(by - 18), 14 * z, 10 * z);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(toS(bx), toY(by + 6), 13 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,220,0.9)';
  ctx.beginPath(); ctx.arc(toS(bx), toY(by + 6), 5 * z, 0, TAU); ctx.fill();
  return { bx, by };
}

function drawDoor(ctx, t, S, R, toS, toY, z) {
  const shake = R.bang > 0.5 ? (mulberry32(Math.floor(t * 30) * 7 + 3)() - 0.5) * 4 : 0;
  const dx = 340 + shake;
  ctx.fillStyle = '#2c2318';
  ctx.fillRect(toS(dx), toY(596), 110 * z, (GY - 596) * z);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(toS(dx + i * 27.5), toY(600)); ctx.lineTo(toS(dx + i * 27.5), toY(GY)); ctx.stroke();
  }
  ctx.strokeStyle = '#4d4438'; ctx.lineWidth = 5 * z;
  ctx.strokeRect(toS(dx), toY(596), 110 * z, (GY - 596) * z);
  ctx.fillStyle = '#57503f';
  ctx.beginPath(); ctx.arc(toS(dx + 94), toY(724), 5 * z, 0, TAU); ctx.fill();
  // iron hinges
  ctx.fillStyle = '#3b3b3d';
  ctx.fillRect(toS(dx - 5), toY(632), 14 * z, 8 * z);
  ctx.fillRect(toS(dx - 5), toY(812), 14 * z, 8 * z);
  if (R.splinter > 0.1) {
    const rp = mulberry32(99);
    ctx.strokeStyle = `rgba(12,8,4,${0.85 * R.splinter})`;
    ctx.lineWidth = 2.4;
    const cracks = Math.ceil(R.splinter * 6);
    for (let i = 0; i < cracks; i++) {
      let x = dx + 20 + rp() * 70, y = 620 + rp() * 120;
      ctx.beginPath(); ctx.moveTo(toS(x), toY(y));
      for (let k = 0; k < 5; k++) { x += (rp() - 0.4) * 26; y += 26 + rp() * 22; ctx.lineTo(toS(x), toY(y)); }
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(6,4,2,${0.7 * R.splinter})`;
    ctx.fillRect(toS(dx + 30), toY(700), 50 * z, 8 * z);
  }
}

function drawDesk(ctx, t, S, R, toS, toY, z) {
  // stool
  ctx.fillStyle = '#33291c';
  ctx.fillRect(toS(758), toY(815), 64 * z, 8 * z);
  ctx.strokeStyle = '#33291c'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(toS(766), toY(823)); ctx.lineTo(toS(762), toY(GY)); ctx.moveTo(toS(814), toY(823)); ctx.lineTo(toS(818), toY(GY)); ctx.stroke();
  // desk
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(toS(620), toY(770), 390 * z, 13 * z);
  ctx.fillStyle = '#463a2a';
  ctx.fillRect(toS(620), toY(770), 390 * z, 4 * z);
  ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = 7 * z;
  ctx.beginPath(); ctx.moveTo(toS(648), toY(783)); ctx.lineTo(toS(648), toY(GY)); ctx.moveTo(toS(984), toY(783)); ctx.lineTo(toS(984), toY(GY)); ctx.stroke();
  // mug
  ctx.fillStyle = '#7a6f5c';
  ctx.fillRect(toS(796), toY(742), 17 * z, 28 * z);
  ctx.strokeStyle = '#7a6f5c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(toS(818), toY(754), 6 * z, -1.2, 1.2); ctx.stroke();
  const st = Math.sin(t * 1.7) * 4;
  ctx.strokeStyle = 'rgba(200,200,200,0.16)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(toS(804), toY(740)); ctx.quadraticCurveTo(toS(804 + st), toY(726), toS(804 - st), toY(712)); ctx.stroke();
  // radio
  ctx.fillStyle = '#26221c';
  ctx.fillRect(toS(830), toY(686), 145 * z, 84 * z);
  ctx.strokeStyle = '#0d0b08'; ctx.lineWidth = 2;
  ctx.strokeRect(toS(830), toY(686), 145 * z, 84 * z);
  ctx.fillStyle = '#1b1813';
  ctx.fillRect(toS(840), toY(698), 62 * z, 58 * z);
  ctx.strokeStyle = 'rgba(200,190,160,0.14)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(toS(846), toY(706 + i * 9)); ctx.lineTo(toS(896), toY(706 + i * 9)); ctx.stroke();
  }
  // dial window
  const dg = R.dialGlow;
  if (dg > 0.02) {
    const pulse = 0.72 + 0.28 * Math.sin(t * 4.4);
    const glow = (R.voiceHollow > 0.5 ? `rgba(120,200,140,${0.75 * dg * pulse})` : `rgba(120,230,150,${0.8 * dg * pulse})`);
    ctx.fillStyle = glow;
    ctx.fillRect(toS(916), toY(700), 46 * z, 20 * z);
    ctx.strokeStyle = `rgba(200,255,210,${0.8 * dg})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(toS(922 + 34 * (0.3 + 0.4 * Math.abs(Math.sin(t * 0.9)))), toY(702)); ctx.lineTo(toS(922 + 34 * (0.3 + 0.4 * Math.abs(Math.sin(t * 0.9)))), toY(718)); ctx.stroke();
  } else {
    ctx.fillStyle = '#15130f';
    ctx.fillRect(toS(916), toY(700), 46 * z, 20 * z);
  }
  // knobs
  ctx.fillStyle = '#4a4238';
  ctx.beginPath(); ctx.arc(toS(928), toY(738), 6 * z, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(toS(950), toY(738), 6 * z, 0, TAU); ctx.fill();
  // mic on hook (before first grab) or resting on the desk (after he sets it down)
  if (R.micHold < 0.5) {
    if (R.micDown > 0.5) {
      ctx.save();
      ctx.translate(toS(858), toY(758)); ctx.rotate(1.35);
      ctx.fillStyle = '#1d1a15';
      ctx.fillRect(-8 * z, -13 * z, 16 * z, 26 * z);
      ctx.fillStyle = '#3f3a30';
      ctx.fillRect(-6 * z, -17 * z, 12 * z, 6 * z);
      ctx.restore();
      ctx.strokeStyle = '#151310'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(toS(872), toY(754)); ctx.quadraticCurveTo(toS(890), toY(766), toS(890), toY(758)); ctx.stroke();
    } else {
      ctx.strokeStyle = '#151310'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(toS(1002), toY(730)); ctx.lineTo(toS(1002), toY(744)); ctx.stroke();
      ctx.fillStyle = '#1d1a15';
      ctx.fillRect(toS(994), toY(744), 16 * z, 26 * z);
      ctx.fillStyle = '#3f3a30';
      ctx.fillRect(toS(996), toY(740), 12 * z, 6 * z);
      ctx.strokeStyle = '#151310'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(toS(994), toY(766)); ctx.quadraticCurveTo(toS(975), toY(790), toS(975), toY(770)); ctx.stroke();
    }
  }
  // logbook
  if (R.logOpen > 0.5) {
    ctx.fillStyle = '#b3a789';
    ctx.beginPath();
    ctx.moveTo(toS(648), toY(764)); ctx.lineTo(toS(724), toY(758)); ctx.lineTo(toS(800), toY(764));
    ctx.lineTo(toS(800), toY(770)); ctx.lineTo(toS(648), toY(770)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,45,25,0.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(toS(724), toY(758)); ctx.lineTo(toS(724), toY(770)); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,45,25,0.45)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(toS(658), toY(761 + i * 3)); ctx.lineTo(toS(716), toY(760 + i * 3)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(toS(732), toY(760 + i * 3)); ctx.lineTo(toS(790), toY(761 + i * 3)); ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#8d8268';
    ctx.fillRect(toS(658), toY(752), 96 * z, 18 * z);
    ctx.strokeStyle = '#5c5545'; ctx.lineWidth = 2;
    ctx.strokeRect(toS(658), toY(752), 96 * z, 18 * z);
  }
}

function drawDrowned(ctx, t, S, R, toS, toY, z) {
  // drowned silhouettes walking on the water toward the glass — one shared stride
  const prog = R.figures;
  if (prog <= 0.01) return;
  const ph = t * 2.6; // shared phase — perfect sync
  const rows = [
    { y: 706, sc: 0.42, n: 7, gap: 66, a: 0.55 },
    { y: 726, sc: 0.62, n: 6, gap: 92, a: 0.75 },
    { y: 750, sc: 0.85, n: 5, gap: 130, a: 0.95 },
  ];
  const advance = 210 * prog;
  for (let ri = 0; ri < rows.length; ri++) {
    const row = rows[ri];
    for (let i = 0; i < row.n; i++) {
      const wx = 1180 + i * row.gap + advance * row.sc + (ri * 37);
      const baseY = row.y + Math.sin(ph + i) * 1.2;
      const s = row.sc * z * 0.9;
      const x = toS(wx), y = toY(baseY);
      ctx.globalAlpha = row.a * clamp(prog * 2, 0, 1);
      // reflection smear on the water
      ctx.fillStyle = `rgba(140,210,160,${0.10 * prog})`;
      ctx.fillRect(x - 16 * s, y, 32 * s, 8 * s);
      const stride = Math.sin(ph) * 0.42;
      ctx.strokeStyle = '#111a14'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round';
      // legs — locked in step
      ctx.beginPath();
      ctx.moveTo(x, y - 52 * s); ctx.lineTo(x + Math.sin(stride) * 26 * s, y);
      ctx.moveTo(x, y - 52 * s); ctx.lineTo(x - Math.sin(stride) * 26 * s, y);
      ctx.stroke();
      // torso hunched forward, head hanging
      ctx.beginPath(); ctx.moveTo(x, y - 52 * s); ctx.lineTo(x + 6 * s, y - 92 * s); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 10 * s, y - 102 * s, 9.5 * s, 0, TAU); ctx.fillStyle = '#111a14'; ctx.fill();
      // limp arms
      ctx.beginPath();
      ctx.moveTo(x + 4 * s, y - 86 * s); ctx.lineTo(x + 10 * s, y - 56 * s);
      ctx.stroke();
      // wet glow rim
      ctx.strokeStyle = `rgba(150,225,170,${0.30 * prog})`; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.arc(x + 10 * s, y - 102 * s, 9.5 * s, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function drawWindow(ctx, t, S, R, toS, toY, z) {
  const x0 = 1150, x1 = 1430, y0 = 520, y1 = 770;
  ctx.save();
  ctx.beginPath();
  ctx.rect(toS(x0), toY(y0), (x1 - x0) * z, (y1 - y0) * z);
  ctx.clip();
  // night sea
  let g = ctx.createLinearGradient(0, toY(y0), 0, toY(y1));
  if (R.calm > 0.5) {
    g.addColorStop(0, '#233a55'); g.addColorStop(0.55, '#5a6a78'); g.addColorStop(0.75, '#c98d4e'); g.addColorStop(1, '#31404e');
  } else {
    g.addColorStop(0, '#05070c'); g.addColorStop(0.62, '#0a1118'); g.addColorStop(1, '#0c141c');
  }
  ctx.fillStyle = g;
  ctx.fillRect(toS(x0), toY(y0), (x1 - x0) * z, (y1 - y0) * z);
  if (R.calm > 0.5) {
    // rising sun + light path
    const rp2 = mulberry32(808);
    ctx.fillStyle = 'rgba(255,214,150,0.9)';
    ctx.beginPath(); ctx.arc(toS(1290), toY(700), 26 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,130,0.25)';
    ctx.fillRect(toS(1264), toY(700), 52 * z, (y1 - 700) * z);
    ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      const wy = 706 + i * 7, wob = Math.sin(t * 1.3 + i * 1.7) * 12;
      ctx.beginPath(); ctx.moveTo(toS(1264 + wob), toY(wy)); ctx.lineTo(toS(1316 + wob), toY(wy)); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(20,26,34,0.8)'; ctx.lineWidth = 2;
    for (const gx of [1210, 1360]) {
      ctx.beginPath(); ctx.arc(toS(gx + Math.sin(t * 1.1 + gx) * 8), toY(600 + Math.cos(t * 1.1 + gx) * 6), 7 * z, 0.75 * Math.PI, 1.6 * Math.PI); ctx.stroke();
    }
  } else {
    // storm waves or flat dark sea under fog
    const rp = mulberry32(1717);
    for (let L = 0; L < 3; L++) {
      const wy = 690 + L * 22;
      ctx.strokeStyle = `rgba(160,180,200,${0.14 + 0.07 * L})`;
      ctx.lineWidth = (2 + L) * z;
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 14) {
        const wy2 = wy + Math.sin(x * 0.02 + t * (1.6 + L * 0.5) + L * 2) * (R.storm > 0.5 ? 7 : 2);
        if (x === x0) ctx.moveTo(toS(x), toY(wy2)); else ctx.lineTo(toS(x), toY(wy2));
      }
      ctx.stroke();
    }
    if (R.storm > 0.5) {
      // rain
      ctx.strokeStyle = 'rgba(190,205,225,0.30)'; ctx.lineWidth = 1.1;
      const rn = mulberry32(Math.floor(t * 24) * 13 + 5);
      for (let i = 0; i < 90; i++) {
        const rx = x0 + rn() * (x1 - x0), ry = y0 + rn() * (y1 - y0);
        ctx.beginPath(); ctx.moveTo(toS(rx), toY(ry)); ctx.lineTo(toS(rx - 5), toY(ry + 17)); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(2,3,6,0.55)';
      ctx.beginPath();
      ctx.moveTo(toS(x0), toY(y1)); ctx.lineTo(toS(x0 + 60), toY(786)); ctx.lineTo(toS(x0 + 150), toY(760)); ctx.lineTo(toS(x1), toY(792)); ctx.lineTo(toS(x1), toY(y1)); ctx.closePath(); ctx.fill();
    }
    // fog glow
    if (R.fog > 0.02) {
      const fg = ctx.createLinearGradient(0, toY(y0), 0, toY(y1));
      fg.addColorStop(0, `rgba(110,190,130,${0.10 * R.fog})`);
      fg.addColorStop(0.6, `rgba(140,220,160,${0.30 * R.fog})`);
      fg.addColorStop(1, `rgba(150,230,170,${0.42 * R.fog})`);
      ctx.fillStyle = fg;
      ctx.fillRect(toS(x0), toY(y0), (x1 - x0) * z, (y1 - y0) * z);
      const fb = mulberry32(Math.floor(t * 12) * 31 + 9);
      for (let i = 0; i < 8; i++) {
        const fx = x0 + ((fb() * (x1 - x0) + t * 26 * (0.5 + fb())) % (x1 - x0));
        const fy = 560 + fb() * 190;
        ctx.fillStyle = `rgba(170,235,185,${0.08 * R.fog})`;
        ctx.beginPath(); ctx.arc(toS(fx), toY(fy), (40 + fb() * 60) * z, 0, TAU); ctx.fill();
      }
      drawDrowned(ctx, t, S, R, toS, toY, z);
      if (R.beam > 0.5) {
        // the beam rakes the fog outside
        const sw = Math.sin(t * 1.15);
        ctx.fillStyle = `rgba(255,255,245,${0.30})`;
        ctx.beginPath();
        ctx.moveTo(toS(x0), toY(y1));
        ctx.lineTo(toS(x0 + 180 + sw * 160), toY(y0 - 30));
        ctx.lineTo(toS(x0 + 300 + sw * 160), toY(y0 - 30));
        ctx.lineTo(toS(x0 + 120), toY(y1));
        ctx.closePath(); ctx.fill();
      }
    }
  }
  // scratches on the glass
  if (R.scratch > 0.1) {
    const sp = mulberry32(555);
    ctx.strokeStyle = `rgba(225,235,230,${0.55 * R.scratch})`; ctx.lineWidth = 1.8;
    for (let i = 0; i < 5; i++) {
      const gx = x0 + 30 + sp() * 220, gy = y0 + 30 + sp() * 160;
      ctx.beginPath(); ctx.moveTo(toS(gx), toY(gy));
      ctx.lineTo(toS(gx + 20 + sp() * 26), toY(gy - 12 - sp() * 18)); ctx.stroke();
    }
  }
  ctx.restore();
  // frame + cross
  ctx.strokeStyle = '#33291d'; ctx.lineWidth = 11 * z;
  ctx.strokeRect(toS(x0), toY(y0), (x1 - x0) * z, (y1 - y0) * z);
  ctx.lineWidth = 6 * z;
  ctx.beginPath(); ctx.moveTo(toS((x0 + x1) / 2), toY(y0)); ctx.lineTo(toS((x0 + x1) / 2), toY(y1));
  ctx.moveTo(toS(x0), toY((y0 + y1) / 2 + 24)); ctx.lineTo(toS(x1), toY((y0 + y1) / 2 + 24)); ctx.stroke();
  ctx.fillStyle = '#3f3427';
  ctx.fillRect(toS(x0 - 9), toY(y1 - 4), (x1 - x0 + 18) * z, 10 * z);
}

function drawMirror(ctx, t, S, R, toS, toY, z) {
  const x0 = 1490, x1 = 1630, y0 = 550, y1 = 790;
  ctx.fillStyle = '#2e2519';
  ctx.fillRect(toS(x0 - 8), toY(y0 - 8), (x1 - x0 + 16) * z, (y1 - y0 + 16) * z);
  const g = ctx.createLinearGradient(toS(x0), toY(y0), toS(x1), toY(y1));
  if (R.noReflect > 0.5) {
    g.addColorStop(0, '#39434a'); g.addColorStop(0.5, '#46525b'); g.addColorStop(1, '#3a444c');
  } else {
    g.addColorStop(0, '#151a20'); g.addColorStop(0.5, '#1d242c'); g.addColorStop(1, '#12161c');
  }
  ctx.fillStyle = g;
  ctx.fillRect(toS(x0), toY(y0), (x1 - x0) * z, (y1 - y0) * z);
  // vague reflection while he still has one
  const k = S._chars ? S._chars.keeper : null;
  if (k && !R.noReflect && Math.abs(k.x - 1560) < 140 && k.visible > 0.5) {
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#cfc8b4'; ctx.lineWidth = 6 * z; ctx.lineCap = 'round';
    const mx = toS(1560 + (k.x - 1545) * 0.4), my = toY(700);
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my - 60 * z); ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my - 74 * z, 12 * z, 0, TAU); ctx.fillStyle = '#cfc8b4'; ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = '#4a3d2c'; ctx.lineWidth = 4.5 * z;
  ctx.strokeRect(toS(x0), toY(y0), (x1 - x0) * z, (y1 - y0) * z);
  // sheen
  ctx.fillStyle = 'rgba(220,235,240,0.05)';
  ctx.beginPath(); ctx.moveTo(toS(x0), toY(y0)); ctx.lineTo(toS(x0 + 60), toY(y0)); ctx.lineTo(toS(x0), toY(y0 + 120)); ctx.closePath(); ctx.fill();
}

function drawLever(ctx, t, S, R, toS, toY, z) {
  const px = 1745, py = 680;
  const ang = lerp(-0.62, 0.72, R.leverPull);
  ctx.fillStyle = '#33343a';
  ctx.fillRect(toS(px - 22), toY(py - 34), 44 * z, 68 * z);
  ctx.strokeStyle = '#22232a'; ctx.lineWidth = 2;
  ctx.strokeRect(toS(px - 22), toY(py - 34), 44 * z, 68 * z);
  ctx.strokeStyle = '#585d66'; ctx.lineWidth = 9 * z; ctx.lineCap = 'round';
  const gx = px + Math.sin(ang) * 78, gy = py - Math.cos(ang) * 78;
  ctx.beginPath(); ctx.moveTo(toS(px), toY(py)); ctx.lineTo(toS(gx), toY(gy)); ctx.stroke();
  ctx.fillStyle = '#6d747f';
  ctx.beginPath(); ctx.arc(toS(gx), toY(gy), 9 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = '#44484f';
  ctx.beginPath(); ctx.arc(toS(px), toY(py), 11 * z, 0, TAU); ctx.fill();
  // plate
  ctx.fillStyle = '#5b5648';
  ctx.fillRect(toS(px - 26), toY(py + 44), 52 * z, 15 * z);
  ctx.fillStyle = '#181510';
  ctx.font = `bold ${10 * z}px Arial`; ctx.textAlign = 'center';
  ctx.fillText('LAMP', toS(px), toY(py + 55.5));
}

// ─── held props + finale drips ───────────────────────────────────────────────
function drawProps(ctx, t, S, R, toS, toY, z) {
  const k = S._chars ? S._chars.keeper : null;
  const h = S._dbg && S._dbg.hands ? S._dbg.hands.keeper : null;
  if (k && h && R.micHold > 0.5) {
    const hx = toS(k.x + h.handR[0]), hy = toY(k.y + h.handR[1]);
    ctx.fillStyle = '#1d1a15';
    ctx.fillRect(hx - 10 * z, hy - 16 * z, 20 * z, 34 * z);
    ctx.fillStyle = '#8a8578';
    ctx.fillRect(hx - 10 * z, hy - 16 * z, 20 * z, 8 * z);
    ctx.fillStyle = '#4a443a';
    ctx.fillRect(hx - 7 * z, hy - 2 * z, 14 * z, 14 * z);
    ctx.strokeStyle = '#151310'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(hx, hy + 18 * z);
    ctx.quadraticCurveTo(toS(k.x + h.handR[0] - 40), hy + 60 * z, toS(975), toY(768));
    ctx.stroke();
  }
  if (k && h && R.drip > 0.1) {
    const dk = mulberry32(Math.floor(t * 30) * 23 + 4);
    ctx.fillStyle = `rgba(160,205,220,${0.75 * R.drip})`;
    for (const pt of [h.handL, h.handR, [0, -190]]) {
      const phase = (t * 1.7 + dk()) % 1;
      const dx = k.x + pt[0] + (dk() - 0.5) * 8, dy = k.y + pt[1] + phase * 90;
      ctx.beginPath(); ctx.ellipse(toS(dx), toY(dy), 2.4 * z, 4.2 * z, 0, 0, TAU); ctx.fill();
    }
  }
}

// ─── radio UI overlay (voice speaking) ───────────────────────────────────────
function drawRadioUI(ctx, t, mode, alpha) {
  const x = 70, y = 880, w = 400, h = 150;
  ctx.save();
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = 'rgba(10,12,10,0.82)';
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, 12); ctx.fill(); } else ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = mode === 'hollow' ? 'rgba(127,143,160,0.5)' : 'rgba(160,200,165,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 12); else ctx.rect(x, y, w, h);
  ctx.stroke();
  ctx.font = 'bold 15px Arial'; ctx.textAlign = 'left';
  ctx.fillStyle = mode === 'hollow' ? '#7f8fa0' : '#9fd0a5';
  ctx.fillText(mode === 'hollow' ? 'CH 16 \u00B7 DISTRESS' : 'CH 16 \u00B7 LIVE', x + 22, y + 30);
  // dial + needle
  ctx.fillStyle = '#0c1a0e';
  ctx.fillRect(x + 22, y + 44, 200, 26);
  ctx.strokeStyle = 'rgba(140,230,155,0.35)';
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(x + 30 + i * 23, y + 48); ctx.lineTo(x + 30 + i * 23, y + 66); ctx.stroke();
  }
  const nx = x + 30 + (140 + Math.sin(t * 0.7) * 60) * 0.95;
  ctx.strokeStyle = '#ff9d5c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(nx, y + 46); ctx.lineTo(nx, y + 68); ctx.stroke();
  // waveform bars pulsing with the voice
  const rn = mulberry32(Math.floor(t * 14) * 61 + 7);
  for (let i = 0; i < 16; i++) {
    const amp = (0.25 + 0.75 * Math.abs(Math.sin(t * (mode === 'hollow' ? 3.1 : 5.2) + i))) * (mode === 'hollow' ? 12 : 20) * (0.4 + rn() * 0.6);
    ctx.fillStyle = mode === 'hollow' ? 'rgba(127,143,160,0.8)' : 'rgba(140,220,150,0.8)';
    ctx.fillRect(x + 240 + i * 9, y + 128 - amp, 5, amp);
  }
  ctx.restore();
}

// ─── logbook page overlays ───────────────────────────────────────────────────
function drawLogOverlay(ctx, t, alpha, mode) {
  const pw = 620, ph = 400, px = 960 - pw / 2, py = 540 - ph / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(4,5,4,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#cfc5a6';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#8a8060'; ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#3b3524';
  ctx.font = 'italic 25px Arial';
  ctx.textAlign = 'left';
  const jit = (x, y, s, j) => {
    const r = mulberry32(Math.floor(x * 7 + y));
    ctx.fillText(s, x + (r() - 0.5) * j, y + (r() - 0.5) * j);
  };
  if (mode === 'reveal') {
    ctx.font = 'bold 34px Arial';
    ctx.fillText('LANTERN REGISTRY \u00B7 1974', px + 48, py + 70);
    ctx.font = 'italic 24px Arial';
    jit(px + 48, py + 130, '', 0);
    ctx.fillText('Oct 3 \u2014 MARGARET J., out, returned.', px + 48, py + 140);
    ctx.fillText('Oct 11 \u2014 EILEEN, out of Port Ellen,', px + 48, py + 184);
    jit(px + 96, py + 224, '', 0);
    ctx.fillText('cargo: none. crew: six.', px + 96, py + 228);
    ctx.font = 'bold 30px Arial';
    ctx.fillStyle = '#8f1d1d';
    ctx.fillText('LOST WITH ALL HANDS', px + 48, py + 300);
    ctx.font = 'italic 24px Arial';
    ctx.fillStyle = '#3b3524';
    ctx.fillText('this date. fifty years ago.', px + 48, py + 348);
  } else {
    ctx.font = 'italic 24px Arial';
    ctx.fillStyle = '#5c5238';
    ctx.fillText('final entry \u2014 the handwriting is his own:', px + 48, py + 66);
    ctx.font = 'italic 31px Arial';
    ctx.fillStyle = '#241f12';
    jit(px + 48, py + 150, '', 0);
    ctx.fillText('The storm is too strong.', px + 48, py + 150);
    jit(px + 48, py + 204, '', 0);
    ctx.fillText('We are going down.', px + 48, py + 204);
    ctx.font = 'italic 24px Arial';
    ctx.fillStyle = '#3b3524';
    ctx.fillText('\u2014 keeper, EILEEN', px + 340, py + 300);
  }
  ctx.restore();
}

// ─── world + frame ───────────────────────────────────────────────────────────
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

  drawShell(ctx, t, S, R, toS, toY, cam.z);
  drawWindow(ctx, t, S, R, toS, toY, cam.z);
  drawDoor(ctx, t, S, R, toS, toY, cam.z);
  drawDesk(ctx, t, S, R, toS, toY, cam.z);
  drawMirror(ctx, t, S, R, toS, toY, cam.z);
  drawLever(ctx, t, S, R, toS, toY, cam.z);
  drawBulb(ctx, t, S, R, toS, toY, cam.z);

  const order = Object.keys(S.chars).sort((a, b) => (a === 'keeper' ? 1 : 0) - (b === 'keeper' ? 1 : 0));
  for (const name of order) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PAL[c.pal] || PAL.keeper;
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
    storm: kfVal(S.storm, t, 1),
    bulb: kfVal(S.bulb, t, 1),
    radioAlive: kfVal(S.radioAlive, t, 0),
    dialGlow: kfVal(S.dialGlow, t, 0),
    voiceWarm: kfVal(S.voiceWarm, t, 0),
    shanty: kfVal(S.shanty, t, 0),
    voiceHollow: kfVal(S.voiceHollow, t, 0),
    micHold: kfVal(S.micHold, t, 0),
    micDown: kfVal(S.micDown, t, 0),
    logOpen: kfVal(S.logOpen, t, 0),
    logReveal: kfVal(S.logReveal, t, 0),
    logEntry: kfVal(S.logEntry, t, 0),
    fog: kfVal(S.fog, t, 0),
    figures: kfVal(S.figures, t, 0),
    bang: kfVal(S.bang, t, 0),
    scratch: kfVal(S.scratch, t, 0),
    splinter: kfVal(S.splinter, t, 0),
    leverPull: kfVal(S.leverPull, t, 0),
    beam: kfVal(S.beam, t, 0),
    calm: kfVal(S.calm, t, 0),
    noReflect: kfVal(S.noReflect, t, 0),
    drip: kfVal(S.drip, t, 0),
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
      acc: c.acc, pal: c.pal || 'keeper',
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

  // grade
  ctx.fillStyle = 'rgba(6,10,16,0.16)'; ctx.fillRect(0, 0, W, H);
  if (R.fog > 0.02) { ctx.fillStyle = `rgba(110,190,130,${0.07 * R.fog})`; ctx.fillRect(0, 0, W, H); }
  if (R.voiceHollow > 0.02) { ctx.fillStyle = `rgba(80,110,140,${0.07 * R.voiceHollow})`; ctx.fillRect(0, 0, W, H); }
  if (R.beam > 0.02) {
    const blaze = 0.30 + 0.06 * Math.sin(t * 1.15);
    ctx.fillStyle = `rgba(255,252,240,${clamp(blaze * R.beam, 0, 0.38)})`;
    ctx.fillRect(0, 0, W, H);
    const ray = ctx.createLinearGradient(0, 0, 960, 540);
    ray.addColorStop(0, `rgba(255,255,245,${0.20 * R.beam})`);
    ray.addColorStop(1, 'rgba(255,255,245,0)');
    ctx.fillStyle = ray; ctx.fillRect(0, 0, W, H);
  }
  if (R.calm > 0.02) { ctx.fillStyle = `rgba(255,214,150,${0.06 * R.calm})`; ctx.fillRect(0, 0, W, H); }
  if (R.noReflect > 0.02) { ctx.fillStyle = `rgba(225,238,255,${0.05 * R.noReflect})`; ctx.fillRect(0, 0, W, H); }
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
      ctx.fillStyle = 'rgba(230,245,235,0.09)';
      for (let i = 0; i < 220 * amt; i++) ctx.fillRect(g2() * W, g2() * H, 2.4, 2.4);
    }
    if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      ctx.fillStyle = `rgba(255,255,250,${clamp(f.a * (1 - p), 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // radio overlay
  if (R.voiceHollow > 0.02) drawRadioUI(ctx, t, 'hollow', R.voiceHollow);
  else if (R.voiceWarm > 0.02) drawRadioUI(ctx, t, 'warm', R.voiceWarm);
  else if (R.shanty > 0.02) drawRadioUI(ctx, t, 'warm', R.shanty * 0.6);
  // logbook overlays
  if (R.logReveal > 0.02) drawLogOverlay(ctx, t, R.logReveal, 'reveal');
  else if (R.logEntry > 0.02) drawLogOverlay(ctx, t, R.logEntry, 'entry');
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

const API = { renderFrame, W, H, drawRadioUI };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
