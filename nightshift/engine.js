// ═══════════════════════════════════════════════════════════════════════
// NIGHT SHIFT: 5 RULES — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
//
//   One world: a security booth (0..1450) behind bulletproof glass
//   (1450..1610) overlooking a dark industrial lobby (1610..2700). Desk
//   props: CCTV monitor (CAM 01-04), red telephone, intercom box, analog
//   clock, wooden clipboard with 5 rules. Palette: charcoal #0d1117,
//   cold fluorescent cyan #a8c7db, REC red #ff3333 (danger only), navy
//   #1a2b4c for the Coat ONLY. Ends with the 1-second ERROR card
//   ("ERROR 0006: CYCLE RESTARTED.") and a cut back to the first frame.
// ═══════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick,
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
const BOOTH_X0 = 150;                    // booth interior starts
const BOOTH_DOOR = { x0: 60, x1: 200, top: 540 };   // the booth door (note slides under it)
const DESK = { x0: 480, x1: 1400, top: 760 };
const CLIP = { x0: 500, x1: 640, y: 744 };          // the clipboard on the desk
const INTERCOM = { x0: 790, x1: 868, y0: 690, y1: 752 };
const KEYPAD = { x0: 872, x1: 902, y0: 704, y1: 772 }; // the key column (calibrated to the seated reach)
const UNLOCK_BTN = { x: 886, y: 722 };   // master unlock (hand lands (886,722))
const CAM04_BTN = { x: 887, y: 749 };    // CAM 04 select (hand lands (887,749))
const OFF_BTN = { x: 884, y: 766 };      // intercom OFF switch (hand lands (884,766))
const MON = { x0: 950, x1: 1130, y0: 636, y1: 730 };
const MON_SCR = { x0: 964, x1: 1116, y0: 648, y1: 716 };
const PHONE = { x0: 1170, x1: 1240, y: 744 };      // the red telephone
const SEAT_X = 700;                      // the guard's chair
const CLOCK = { x: 320, y: 500, r: 44 }; // analog wall clock
const TUBES_B = [430, 980];              // booth tubes
const PASSTHRU = { x0: 1330, x1: 1430 }; // pass-through tray in the glass
const GLASS = { x0: 1450, x1: 1610, y0: 470, y1: 810 };
const BUTTON = { x: 1530, y: 800 };      // the navy button left on the counter
const ENTR = { x0: 2450, x1: 2620, top: 540 };      // the lobby entrance
const EXITD = { x0: 2100, x1: 2280, top: 530 };     // the exit doors (welded)
const TUBES_L = [1800, 2550];            // lobby tubes (die one by one)
const BELL = { x: 2440, y: 520 };
const CUP_R = { x: 770, y: 748 };        // coffee cup, right side
const CUP_L = { x: 600, y: 748 };        // ...and where it should NOT be

// palettes — the formula: dark blue-grey rooms, one white stickman
const PALC = {
  guard: { line: '#dfe7ee', dark: '#9aa7b5', face: '#0b1016', blush: null },
  coat:  { line: '#93a4c4', dark: '#1a2b4c', face: '#0b1018', blush: null },
};

// fade helper for step flags (inserts): ramps at both ends of a segment
function segAlpha(kfs, t, fade = 0.35) {
  let t0 = -1e9, t1 = 1e9, v = 0;
  for (let i = 0; i < kfs.length; i++) {
    if (t >= kfs[i][0]) { t0 = kfs[i][0]; v = kfs[i][1]; t1 = i + 1 < kfs.length ? kfs[i + 1][0] : 1e9; }
  }
  if (!v) return 0;
  return clamp(Math.min((t - t0) / fade, (t1 - t) / fade, 1), 0, 1);
}

// ── clock helpers: one flag track (minutes since midnight) drives hands + UI ──
function clockHands(min) {
  return {
    hA: ((min % 720) / 720) * TAU - Math.PI / 2,
    mA: ((min % 60) / 60) * TAU - Math.PI / 2,
  };
}
function clockLabel(min) {
  const hh = Math.floor((min % 1440) / 60), mm = Math.floor(min % 60);
  const h12 = ((hh + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, '0')} AM`;
}

// ── the booth ──
function drawBooth(ctx, t, S, R, toS, toY, z) {
  // back wall + floor
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(toS(-400), toY(CEIL), 1850 * z, (GY - CEIL) * z + 3000);
  ctx.fillStyle = '#0a0e14';
  ctx.fillRect(toS(-400), toY(GY), 1850 * z, H * z);
  // floor seams
  ctx.strokeStyle = 'rgba(36,46,64,0.45)'; ctx.lineWidth = 1.5;
  for (let fx = -400; fx < 1450; fx += 110) {
    ctx.beginPath(); ctx.moveTo(toS(fx), toY(GY)); ctx.lineTo(toS(fx) - 30 * z, toY(GY) + 300 * z); ctx.stroke();
  }
  // ceiling
  ctx.fillStyle = '#080c13';
  ctx.fillRect(toS(-400), -2000, 1850 * z, (CEIL + 2000) * z + 2000 - 0);
  // tube housings
  for (const tx of TUBES_B) {
    ctx.fillStyle = '#1a2130';
    ctx.fillRect(toS(tx - 70), toY(470), 140 * z, 10 * z);
  }
  // the booth door (note slides under it)
  ctx.fillStyle = '#151b26';
  ctx.fillRect(toS(BOOTH_DOOR.x0), toY(BOOTH_DOOR.top), (BOOTH_DOOR.x1 - BOOTH_DOOR.x0) * z, (GY - BOOTH_DOOR.top) * z);
  ctx.strokeStyle = '#232c3d'; ctx.lineWidth = 3;
  ctx.strokeRect(toS(BOOTH_DOOR.x0), toY(BOOTH_DOOR.top), (BOOTH_DOOR.x1 - BOOTH_DOOR.x0) * z, (GY - BOOTH_DOOR.top) * z);
  ctx.fillStyle = '#8d968f';
  ctx.beginPath(); ctx.arc(toS(BOOTH_DOOR.x1 - 12), toY(716), 3.5 * z, 0, TAU); ctx.fill();
  // the note slid under the door
  if (R.note > 0.5) {
    const nx = lerp(BOOTH_DOOR.x1 + 8, 212, clamp((t - 237.6) / 1.6, 0, 1)); // slides to his feet (pick hand at 218)
    ctx.fillStyle = '#d8d4c6';
    ctx.fillRect(toS(nx), toY(GY - 3), 44 * z, 7 * z);
  }
  // the analog wall clock
  ctx.strokeStyle = '#2a3242'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(toS(CLOCK.x), toY(CLOCK.y), CLOCK.r * z, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#10151f';
  ctx.beginPath(); ctx.arc(toS(CLOCK.x), toY(CLOCK.y), (CLOCK.r - 4) * z, 0, TAU); ctx.fill();
  const { hA, mA } = clockHands(R.clockMin);
  ctx.strokeStyle = '#c9d2de'; ctx.lineWidth = 3.4 * z;
  ctx.beginPath(); ctx.moveTo(toS(CLOCK.x), toY(CLOCK.y)); ctx.lineTo(toS(CLOCK.x) + Math.cos(hA) * 20 * z, toY(CLOCK.y) + Math.sin(hA) * 20 * z); ctx.stroke();
  ctx.lineWidth = 2.2 * z;
  ctx.beginPath(); ctx.moveTo(toS(CLOCK.x), toY(CLOCK.y)); ctx.lineTo(toS(CLOCK.x) + Math.cos(mA) * 30 * z, toY(CLOCK.y) + Math.sin(mA) * 30 * z); ctx.stroke();
  ctx.fillStyle = '#aab2c2';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath(); ctx.arc(toS(CLOCK.x) + Math.cos(a) * (CLOCK.r - 8) * z, toY(CLOCK.y) + Math.sin(a) * (CLOCK.r - 8) * z, 1.8 * z, 0, TAU); ctx.fill();
  }
  // the desk
  ctx.fillStyle = '#1a2029';
  ctx.fillRect(toS(DESK.x0), toY(DESK.top), (DESK.x1 - DESK.x0) * z, (GY - DESK.top) * z);
  ctx.fillStyle = '#212a36';
  ctx.fillRect(toS(DESK.x0 - 6), toY(DESK.top - 5), (DESK.x1 - DESK.x0 + 12) * z, 9 * z);
  // chair
  ctx.fillStyle = '#1a2130';
  ctx.fillRect(toS(SEAT_X - 46), toY(DESK.top + 26), 12 * z, 60 * z);       // back
  ctx.fillRect(toS(SEAT_X - 46), toY(DESK.top + 26), 62 * z, 7 * z);
  // the coat laid across the chair back (night 5) — lifted a touch so the beat reads
  if (R.coatOff > 0.5) {
    ctx.fillStyle = '#24395f';
    ctx.fillRect(toS(SEAT_X - 52), toY(DESK.top + 4), 26 * z, 58 * z);
    ctx.fillStyle = 'rgba(147,164,196,0.85)';
    ctx.fillRect(toS(SEAT_X - 52), toY(DESK.top + 4), 26 * z, 6 * z);
    ctx.fillStyle = 'rgba(147,164,196,0.25)';
    ctx.fillRect(toS(SEAT_X - 52), toY(DESK.top + 4), 5 * z, 58 * z);
  }
  // the clipboard: wooden board + aged yellow paper + 5 rule scribbles
  ctx.fillStyle = '#5c4a26';
  ctx.fillRect(toS(CLIP.x0), toY(CLIP.y - 52), (CLIP.x1 - CLIP.x0) * z, 66 * z);
  ctx.fillStyle = '#d3c489';
  ctx.fillRect(toS(CLIP.x0 + 7), toY(CLIP.y - 45), (CLIP.x1 - CLIP.x0 - 14) * z, 52 * z);
  ctx.strokeStyle = '#6a5a30'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const ly = toY(CLIP.y - 38 + i * 10);
    ctx.beginPath(); ctx.moveTo(toS(CLIP.x0 + 12), ly); ctx.lineTo(toS(CLIP.x1 - 12), ly); ctx.stroke();
  }
  ctx.fillStyle = '#8d8265';
  ctx.fillRect(toS(CLIP.x0 + (CLIP.x1 - CLIP.x0) / 2 - 12), toY(CLIP.y - 52), 24 * z, 5 * z); // clip
  // rule 6 in wet ink on the paper (night 5)
  if (t >= 297) {
    const a = clamp((t - 297) / 1.2, 0, 1);
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#141414'; ctx.lineWidth = 2.2;
    const ly = toY(CLIP.y - 38 + 5 * 10);
    ctx.beginPath(); ctx.moveTo(toS(CLIP.x0 + 12), ly); ctx.lineTo(toS(CLIP.x0 + 12 + 60 * a), ly); ctx.stroke();
    ctx.fillStyle = '#141414';
    ctx.beginPath(); ctx.arc(toS(CLIP.x0 + 12 + 60 * a), ly + 4 * z, 1.6 * z, 0, TAU); ctx.fill(); // the drip
    ctx.globalAlpha = 1;
  }
  // the coffee cup (moves overnight — night 2)
  const cup = R.cupMoved > 0.5 ? CUP_L : CUP_R;
  ctx.fillStyle = '#c9ccd2';
  ctx.fillRect(toS(cup.x - 11), toY(cup.y - 26), 22 * z, 26 * z);
  ctx.strokeStyle = '#c9ccd2'; ctx.lineWidth = 2.4 * z;
  ctx.beginPath(); ctx.arc(toS(cup.x + 14), toY(cup.y - 13), 7 * z, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#171310';
  ctx.fillRect(toS(cup.x - 8), toY(cup.y - 23), 16 * z, 4 * z);
  // the intercom box: speaker slots + red LED (red when it is ON — danger)
  ctx.fillStyle = '#20262f';
  ctx.fillRect(toS(INTERCOM.x0), toY(INTERCOM.y0), (INTERCOM.x1 - INTERCOM.x0) * z, (INTERCOM.y1 - INTERCOM.y0) * z);
  ctx.strokeStyle = '#2e3642'; ctx.lineWidth = 2;
  ctx.strokeRect(toS(INTERCOM.x0), toY(INTERCOM.y0), (INTERCOM.x1 - INTERCOM.x0) * z, (INTERCOM.y1 - INTERCOM.y0) * z);
  ctx.fillStyle = '#141a22';
  for (let i = 0; i < 4; i++) ctx.fillRect(toS(INTERCOM.x0 + 12), toY(INTERCOM.y0 + 16 + i * 9), 26 * z, 4 * z);
  // the key column (every key the guard presses is at his measured hand position)
  ctx.fillStyle = '#181e29';
  ctx.fillRect(toS(KEYPAD.x0), toY(KEYPAD.y0), (KEYPAD.x1 - KEYPAD.x0) * z, (KEYPAD.y1 - KEYPAD.y0) * z);
  // UNLOCK — red (it answers the thing)
  ctx.fillStyle = '#6e1414';
  ctx.fillRect(toS(UNLOCK_BTN.x - 10), toY(UNLOCK_BTN.y - 10), 20 * z, 20 * z);
  ctx.strokeStyle = '#3a0c0c'; ctx.lineWidth = 1.6;
  ctx.strokeRect(toS(UNLOCK_BTN.x - 10), toY(UNLOCK_BTN.y - 10), 20 * z, 20 * z);
  // CAM 04 select key
  ctx.fillStyle = Math.round(R.camSel) === 4 ? '#a8c7db' : '#31394a';
  ctx.fillRect(toS(CAM04_BTN.x - 8), toY(CAM04_BTN.y - 8), 16 * z, 16 * z);
  ctx.fillStyle = Math.round(R.camSel) === 4 ? '#10161f' : '#8d968f';
  ctx.font = `bold ${8 * z}px Arial`; ctx.textAlign = 'center';
  ctx.fillText('04', toS(CAM04_BTN.x), toY(CAM04_BTN.y) + 3 * z);
  // OFF switch (light = intercom on)
  const offOn = R.intercom > 0.5;
  ctx.fillStyle = offOn ? '#c9d2de' : '#2a3242';
  ctx.fillRect(toS(OFF_BTN.x - 7), toY(OFF_BTN.y - 7), 14 * z, 14 * z);
  // the red telephone
  ctx.fillStyle = '#7e1a1a';
  ctx.fillRect(toS(PHONE.x0), toY(PHONE.y - 22), (PHONE.x1 - PHONE.x0) * z, 30 * z);
  ctx.fillStyle = '#5d1212';
  ctx.fillRect(toS(PHONE.x0 + 8), toY(PHONE.y - 30), (PHONE.x1 - PHONE.x0 - 16) * z, 12 * z);
  ctx.strokeStyle = '#7e1a1a'; ctx.lineWidth = 2.4 * z;
  ctx.beginPath();
  ctx.moveTo(toS(PHONE.x1), toY(PHONE.y - 8));
  ctx.quadraticCurveTo(toS(PHONE.x1 + 30), toY(PHONE.y + 24), toS(PHONE.x1 + 8), toY(GY - 2));
  ctx.stroke();
  // the CCTV monitor + the bezel cam labels
  drawMonitor(ctx, MON_SCR, z, t, S, R, toS, toY, true);
  const bezY = toY(MON.y1 - 7);
  const sel = Math.round(R.camSel) || 1;
  ctx.font = `bold ${9 * z}px Arial`; ctx.textAlign = 'center';
  for (let i = 1; i <= 4; i++) {
    ctx.fillStyle = i === sel ? '#a8c7db' : '#4a5568';
    ctx.fillText(`0${i}`, toS(MON.x0 + 60 + i * 26), bezY + 3 * z);
  }
}

// ── the CCTV monitor screen (nested) ──
function drawMonitor(ctx, scr, z, t, S, R, toS, toY, inset) {
  const x0 = toS(scr.x0), y0 = toY(scr.y0);
  const w = (scr.x1 - scr.x0) * z, h = (scr.y1 - scr.y0) * z;
  // housing
  ctx.fillStyle = '#181e29';
  ctx.fillRect(x0 - 14 * z, y0 - 14 * z, w + 28 * z, h + 28 * z);
  ctx.fillStyle = '#222a38';
  ctx.fillRect(x0 - 14 * z, y0 - 14 * z, w + 28 * z, 8 * z);
  ctx.fillStyle = '#10161f';
  ctx.fillRect(x0 + w * 0.42, y0 + h + 16 * z, w * 0.16, 3 * z); // stand slot
  // screen
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  ctx.fillStyle = '#07110a';
  ctx.fillRect(x0, y0, w, h);
  drawCamScene(ctx, Math.round(R.camSel) || 1, x0, y0, w, h, t, R, mulberry32(431 + Math.floor(t * 8) * 7));
  // green tint + scanlines + grain
  ctx.fillStyle = 'rgba(90,200,120,0.10)';
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let sy = 0; sy < h; sy += 3) ctx.fillRect(x0, y0 + sy, w, 1);
  const g = mulberry32(9001 + Math.floor(t * 30));
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(170,230,180,${0.05 + g() * 0.1})`;
    ctx.fillRect(x0 + g() * w, y0 + g() * h, 2, 2);
  }
  ctx.restore();
  // label + timestamp + REC dot
  const cams = ['', 'CAM 01', 'CAM 02', 'CAM 03', 'CAM 04'];
  ctx.fillStyle = 'rgba(150,220,160,0.9)';
  ctx.font = `bold ${Math.max(7, 10 * z)}px Arial`;
  ctx.textAlign = 'left';
  ctx.fillText(`${cams[Math.min(4, Math.max(1, Math.round(R.camSel)))]}`, x0 + 5 * z, y0 + 12 * z);
  const secs = Math.floor((t * 37) % 60), mins = Math.floor(R.clockMin) % 60;
  ctx.fillText(`${String(Math.floor(R.clockMin / 60) % 24).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, x0 + w - 58 * z, y0 + 12 * z);
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#ff3333';
    ctx.beginPath(); ctx.arc(x0 + w - 8 * z, y0 + 9 * z, 2.6 * z, 0, TAU); ctx.fill();
  }
  ctx.textAlign = 'center';
}

// ── per-CAM mini scenes (green night-vision) ──
function drawCamScene(ctx, cam, x, y, w, h, t, R, RND) {
  ctx.strokeStyle = 'rgba(150,220,160,0.8)';
  ctx.fillStyle = 'rgba(150,220,160,0.8)';
  ctx.lineWidth = 2;
  if (cam === 1) {
    // lobby from above: the counter + (night 1) the coatman at the glass
    ctx.strokeStyle = 'rgba(150,220,160,0.5)';
    ctx.strokeRect(x + w * 0.1, y + h * 0.55, w * 0.8, h * 0.3);
    ctx.strokeRect(x + w * 0.82, y + h * 0.2, w * 0.12, h * 0.7); // the glass line
    if (R.coinTap > 0.5) {
      const px = x + w * 0.78, py = y + h * 0.52;
      ctx.strokeStyle = 'rgba(184,230,189,0.95)';
      ctx.beginPath(); ctx.arc(px, py - 16, 6, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(px, py + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - 7, py + 14); ctx.lineTo(px, py - 2); ctx.lineTo(px + 7, py + 14); ctx.stroke();
    }
  } else if (cam === 2) {
    // hallway: the heavy steel storage door (bulges when kicked)
    const bul = R.doorBulge > 0.5 ? Math.sin(clamp((t - 178) / 1.4, 0, 1) * Math.PI) : 0;
    ctx.strokeStyle = 'rgba(150,220,160,0.7)';
    const dx = x + w * 0.38, dw = w * 0.24, dy = y + h * 0.18, dh = h * 0.66;
    ctx.strokeRect(dx - bul * w * 0.02, dy - bul * h * 0.03, dw + bul * w * 0.04, dh + bul * h * 0.06);
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + dw, dy + dh); ctx.stroke(); // brace
    ctx.strokeRect(x + w * 0.1, y + h * 0.7, w * 0.14, h * 0.12); // a crate
  } else if (cam === 3) {
    // exterior: the parking lot floodlight
    ctx.strokeStyle = 'rgba(150,220,160,0.6)';
    ctx.beginPath(); ctx.moveTo(x + w * 0.2, y + h); ctx.lineTo(x + w * 0.2, y + h * 0.25); ctx.stroke();
    ctx.strokeRect(x + w * 0.16, y + h * 0.2, w * 0.09, h * 0.06);
    ctx.fillStyle = 'rgba(184,230,189,0.5)';
    ctx.beginPath(); ctx.ellipse(x + w * 0.2, y + h * 0.9, w * 0.22, h * 0.08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(150,220,160,0.4)';
    ctx.strokeRect(x + w * 0.55, y + h * 0.75, w * 0.3, h * 0.16); // a parked van
  } else {
    drawStorageScene(ctx, x, y, w, h, t, R, w / 340);
  }
}

// ── CAM 04: the storage room (the nested monitor + the shadow) ──
function drawStorageScene(ctx, x, y, w, h, t, R, sc) {
  const g = mulberry32(431);
  // concrete stains
  ctx.fillStyle = 'rgba(110,150,115,0.10)';
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.ellipse(x + g() * w, y + h * 0.4 + g() * h * 0.6, (6 + g() * 26) * sc, (3 + g() * 10) * sc, 0, 0, TAU);
    ctx.fill();
  }
  // ceiling pipes
  ctx.strokeStyle = 'rgba(140,190,145,0.5)';
  ctx.lineWidth = 2.4 * sc;
  for (let i = 0; i < 3; i++) {
    const py = y + h * (0.1 + i * 0.06);
    ctx.beginPath(); ctx.moveTo(x + w * 0.04, py); ctx.lineTo(x + w * 0.96, py); ctx.stroke();
  }
  // the old wooden desk
  const deskY = y + h * 0.72;
  ctx.fillStyle = 'rgba(150,200,150,0.13)';
  ctx.fillRect(x + w * 0.3, deskY, w * 0.4, h * 0.07);
  ctx.strokeStyle = 'rgba(150,220,160,0.55)';
  ctx.lineWidth = 1.6 * sc;
  ctx.strokeRect(x + w * 0.3, deskY, w * 0.4, h * 0.07);
  ctx.beginPath(); ctx.moveTo(x + w * 0.33, deskY + h * 0.07); ctx.lineTo(x + w * 0.33, deskY + h * 0.16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.67, deskY + h * 0.07); ctx.lineTo(x + w * 0.67, deskY + h * 0.16); ctx.stroke();
  // the nested monitor on the desk: it shows THIS booth, LIVE
  if (R.camFeed > 0.5) {
    const mw = w * 0.18, mh = h * 0.2;
    const mx = x + w * 0.42, my = deskY - h * 0.42;
    ctx.fillStyle = 'rgba(6,16,9,0.95)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(150,220,160,0.7)';
    ctx.lineWidth = 1.2 * sc;
    ctx.strokeRect(mx, my, mw, mh);
    // mini booth: the desk line + the seated mini-guard
    ctx.strokeStyle = 'rgba(160,235,165,0.8)';
    ctx.lineWidth = 1.4 * sc;
    ctx.beginPath(); ctx.moveTo(mx + mw * 0.2, my + mh * 0.72); ctx.lineTo(mx + mw * 0.9, my + mh * 0.72); ctx.stroke();
    const gx = mx + mw * 0.45, gy = my + mh * 0.72;
    ctx.beginPath(); ctx.arc(gx, gy - mh * 0.42, mh * 0.12, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx, gy - mh * 0.3); ctx.lineTo(gx, gy - mh * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx - mh * 0.1, gy - mh * 0.22); ctx.lineTo(gx + mh * 0.1, gy - mh * 0.22); ctx.stroke();
    // the shadow steps down from the booth ceiling, behind him
    if (R.shadow > 0.5) {
      const sp = clamp((t - 233) / 6, 0, 1);
      const sy = my + (1 - sp) * mh * 0.9 + mh * 0.14;
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.beginPath(); ctx.ellipse(gx + mw * 0.14, sy, mh * 0.09, mh * 0.05, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(gx + mw * 0.14, sy - mh * 0.1, mh * 0.05, 0, TAU); ctx.fill();
    }
  }
}

// ── the full-frame CAM 04 feed (also the Short's climax, R.camChair) ──
function drawFeedFull(ctx, t, S, R) {
  ctx.fillStyle = '#050d07';
  ctx.fillRect(0, 0, W, H);
  if (R.camChair > 0.5) {
    // the chair variant: the guard himself, tied, lifting his head
    const cx = W * 0.5, fy = H * 0.78;
    const lift = clamp((t - 24.4) / 4, 0, 1);
    ctx.strokeStyle = 'rgba(150,220,160,0.75)';
    ctx.lineWidth = 5;
    // chair
    ctx.beginPath(); ctx.moveTo(cx - 60, fy); ctx.lineTo(cx - 60, fy - 200); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 60, fy); ctx.lineTo(cx + 60, fy - 200); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 80, fy - 90); ctx.lineTo(cx + 80, fy - 90); ctx.stroke();
    // the tied guard
    ctx.beginPath(); ctx.arc(cx, fy - 292 + lift * 26, 42, 0, TAU); ctx.stroke(); // head
    ctx.beginPath(); ctx.moveTo(cx, fy - 250 + lift * 24); ctx.lineTo(cx, fy - 130); ctx.stroke(); // torso
    ctx.beginPath(); ctx.moveTo(cx, fy - 130); ctx.lineTo(cx - 55, fy); ctx.moveTo(cx, fy - 130); ctx.lineTo(cx + 55, fy); ctx.stroke(); // legs
    ctx.beginPath(); ctx.moveTo(cx - 40, fy - 220); ctx.lineTo(cx + 40, fy - 220); ctx.stroke(); // arms behind
    ctx.lineWidth = 4; // the rope
    for (const ry of [fy - 200, fy - 165]) {
      ctx.beginPath(); ctx.moveTo(cx - 45, ry); ctx.lineTo(cx + 45, ry); ctx.stroke();
    }
    if (lift > 0.4) { // he stares into the lens
      ctx.fillStyle = '#b8e6bd';
      ctx.beginPath(); ctx.arc(cx - 13, fy - 300 + lift * 26, 5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 13, fy - 300 + lift * 26, 5, 0, TAU); ctx.fill();
    }
  } else {
    drawStorageScene(ctx, W * 0.2, H * 0.1, W * 0.6, H * 0.75, t, R, W * 0.6 / 340);
  }
  // grain + scanlines + rolling band
  const g = mulberry32(7001 + Math.floor(t * 30) * 3);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(160,230,170,${0.04 + g() * 0.1})`;
    ctx.fillRect(g() * W, g() * H, 2, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let sy = 0; sy < H; sy += 4) ctx.fillRect(0, sy, W, 1);
  const band = (t * 140) % (H + 300) - 150;
  ctx.fillStyle = 'rgba(140,220,150,0.05)';
  ctx.fillRect(0, band, W, 60);
  const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 900);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  // feed UI
  ctx.fillStyle = 'rgba(150,220,160,0.9)';
  ctx.font = 'bold 30px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('CAM 04 · STORAGE ROOM', 60, 70);
  const mins = Math.floor(R.clockMin) % 60, secs = Math.floor((t * 37) % 60);
  ctx.fillText(`${String(Math.floor(R.clockMin / 60) % 24).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, 60, 108);
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#ff3333';
    ctx.beginPath(); ctx.arc(W - 90, 62, 10, 0, TAU); ctx.fill();
    ctx.fillText('LIVE', W - 70, 70);
  }
  ctx.textAlign = 'center';
}

// ── the lobby ──
function drawLobby(ctx, t, S, R, toS, toY, z) {
  // hall + floor
  ctx.fillStyle = '#0a0d13';
  ctx.fillRect(toS(1450), toY(CEIL), 1400 * z, (GY - CEIL) * z + 3000);
  ctx.fillStyle = '#080b10';
  ctx.fillRect(toS(1450), toY(GY), 1400 * z, H * z);
  ctx.strokeStyle = 'rgba(32,40,58,0.4)'; ctx.lineWidth = 1.5;
  for (let fx = 1450; fx < 2850; fx += 130) {
    ctx.beginPath(); ctx.moveTo(toS(fx), toY(GY)); ctx.lineTo(toS(fx) - 30 * z, toY(GY) + 300 * z); ctx.stroke();
  }
  // ceiling + lobby tube housings
  ctx.fillStyle = '#070a10';
  ctx.fillRect(toS(1450), -2000, 1400 * z, (CEIL + 2000) * z + 2000 - 0);
  for (const tx of TUBES_L) {
    ctx.fillStyle = '#1a2130';
    ctx.fillRect(toS(tx - 70), toY(470), 140 * z, 10 * z);
  }
  // pillars
  ctx.fillStyle = '#10141d';
  for (const px of [1980, 2760]) {
    ctx.fillRect(toS(px - 26), toY(CEIL + 10), 52 * z, (GY - CEIL - 10) * z);
  }
  // the entrance (the bell shakes when he comes in)
  ctx.fillStyle = '#12161f';
  ctx.fillRect(toS(ENTR.x0), toY(ENTR.top), (ENTR.x1 - ENTR.x0) * z, (GY - ENTR.top) * z);
  ctx.fillStyle = '#070a10';
  ctx.fillRect(toS(ENTR.x0 + (ENTR.x1 - ENTR.x0) / 2 - 4), toY(ENTR.top), 8 * z, (GY - ENTR.top) * z); // mullion
  ctx.strokeStyle = '#232c3d'; ctx.lineWidth = 3;
  ctx.strokeRect(toS(ENTR.x0), toY(ENTR.top), (ENTR.x1 - ENTR.x0) * z, (GY - ENTR.top) * z);
  // the bell
  ctx.save();
  if (R.bell > 0.5) ctx.translate(toS(BELL.x), toY(BELL.y)), ctx.rotate(Math.sin(t * 40) * 0.16);
  else ctx.translate(toS(BELL.x), toY(BELL.y));
  ctx.strokeStyle = '#4a5566'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(0, -26 * z); ctx.lineTo(0, 0); ctx.stroke();
  ctx.fillStyle = '#39424f';
  ctx.beginPath(); ctx.arc(0, 12 * z, 13 * z, Math.PI, TAU); ctx.fill();
  ctx.restore();
  // the exit doors + the welds
  ctx.fillStyle = '#141a24';
  ctx.fillRect(toS(EXITD.x0), toY(EXITD.top), (EXITD.x1 - EXITD.x0) * z, (GY - EXITD.top) * z);
  ctx.strokeStyle = '#232c3d'; ctx.lineWidth = 3;
  ctx.strokeRect(toS(EXITD.x0), toY(EXITD.top), (EXITD.x1 - EXITD.x0) * z, (GY - EXITD.top) * z);
  ctx.beginPath(); ctx.moveTo(toS((EXITD.x0 + EXITD.x1) / 2), toY(EXITD.top)); ctx.lineTo(toS((EXITD.x0 + EXITD.x1) / 2), toY(GY)); ctx.stroke();
  // the push bars
  ctx.fillStyle = '#39424f';
  ctx.fillRect(toS(EXITD.x0 + 14), toY(700), (EXITD.x1 - EXITD.x0 - 28) * z, 8 * z);
  // the weld seams (night 5)
  if (t >= 305) {
    ctx.strokeStyle = 'rgba(120,128,140,0.85)'; ctx.lineWidth = 3.4 * z;
    for (const wx of [EXITD.x0 + 50, EXITD.x1 - 50, (EXITD.x0 + EXITD.x1) / 2]) {
      ctx.beginPath(); ctx.moveTo(toS(wx - 16), toY(700)); ctx.lineTo(toS(wx + 16), toY(760)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(toS(wx - 16), toY(760)); ctx.lineTo(toS(wx + 16), toY(700)); ctx.stroke();
    }
  }
  // the counter lip between booth and lobby
  ctx.fillStyle = '#11161f';
  ctx.fillRect(toS(1430), toY(CEIL - 200), 180 * z, (GY - CEIL + 200) * z + 3000);
  ctx.fillStyle = '#1c2430';
  ctx.fillRect(toS(1420), toY(810), 220 * z, 70 * z); // counter lip
  // the bulletproof glass
  ctx.fillStyle = 'rgba(168,199,219,0.09)';
  ctx.fillRect(toS(GLASS.x0), toY(GLASS.y0), (GLASS.x1 - GLASS.x0) * z, (GLASS.y1 - GLASS.y0) * z);
  ctx.strokeStyle = '#2a3242'; ctx.lineWidth = 3;
  ctx.strokeRect(toS(GLASS.x0), toY(GLASS.y0), (GLASS.x1 - GLASS.x0) * z, (GLASS.y1 - GLASS.y0) * z);
  // a diagonal sheen
  ctx.strokeStyle = 'rgba(200,220,240,0.06)'; ctx.lineWidth = 16 * z;
  ctx.beginPath(); ctx.moveTo(toS(GLASS.x0 + 20), toY(GLASS.y1)); ctx.lineTo(toS(GLASS.x0 + 70), toY(GLASS.y0)); ctx.stroke();
  // the pass-through tray
  ctx.fillStyle = '#1c2430';
  ctx.fillRect(toS(PASSTHRU.x0), toY(752), (PASSTHRU.x1 - PASSTHRU.x0) * z, 14 * z);
  // the navy button left on the counter (night 1)
  if (R.button > 0.5) {
    ctx.fillStyle = '#1a2b4c';
    ctx.beginPath(); ctx.arc(toS(BUTTON.x), toY(BUTTON.y), 7 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(147,164,196,0.8)';
    ctx.beginPath(); ctx.arc(toS(BUTTON.x) - 2 * z, toY(BUTTON.y) - 2 * z, 2.4 * z, 0, TAU); ctx.fill();
  }
  // the morning sunbeam (through the entrance)
  if (R.sunbeam > 0.01) {
    ctx.fillStyle = `rgba(205,222,240,${0.16 * R.sunbeam})`;
    ctx.beginPath();
    ctx.moveTo(toS(ENTR.x0), toY(GY));
    ctx.lineTo(toS(ENTR.x1), toY(GY));
    ctx.lineTo(toS(ENTR.x1 - 300), toY(CEIL + 80));
    ctx.lineTo(toS(ENTR.x0 - 100), toY(CEIL + 80));
    ctx.closePath(); ctx.fill();
  }
}

// ── the navy coat, drawn from rig debug points (glued, in local space) ──
function drawCoatLocal(ctx, dbg, reveal, col) {
  if (reveal < 0.05) return;
  const s = dbg.s, hp = dbg.head, nk = dbg.neck, hi = dbg.hip;
  ctx.save();
  if (reveal < 0.999) {
    // the reveal: the coat slides onto him left-to-right (night 5 reflection)
    const wLoc = 90 * s;
    ctx.beginPath(); ctx.rect(hp[0] - wLoc, hp[1] - 60 * s, wLoc * 2 * reveal, 300 * s); ctx.clip();
  }
  const shW = 15 * s, neckY = nk[1], hipY = hi[1];
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(nk[0] - shW, neckY + 10 * s);
  ctx.lineTo(nk[0] + shW, neckY + 10 * s);
  ctx.lineTo(nk[0] + shW * 1.45, hipY + 26 * s);
  ctx.lineTo(nk[0] - shW * 1.45, hipY + 26 * s);
  ctx.closePath(); ctx.fill();
  // collar notch
  ctx.fillStyle = 'rgba(11,16,24,0.8)';
  ctx.beginPath();
  ctx.moveTo(nk[0] - 6 * s, neckY + 10 * s);
  ctx.lineTo(nk[0] + 6 * s, neckY + 10 * s);
  ctx.lineTo(nk[0], neckY + 22 * s);
  ctx.closePath(); ctx.fill();
  // two buttons
  ctx.fillStyle = 'rgba(147,164,196,0.7)';
  for (const by of [0.35, 0.7]) {
    ctx.beginPath(); ctx.arc(nk[0], neckY + (hipY - neckY) * by, 1.8 * s, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ── the whole world + the characters ──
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

  drawBooth(ctx, t, S, R, toS, toY, cam.z);
  drawLobby(ctx, t, S, R, toS, toY, cam.z);

  const names = S.chars.map((c) => c.name);
  for (const name of names) {
    const c = S._chars[name];
    if (!c) continue;
    const pal = PALC[c.pal] || PALC.guard;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(toS(c.x), toY(c.y));
    ctx.scale(cam.z, cam.z);
    if (c.mirror) ctx.scale(-1, 1);
    const st = c.mirror ? Object.assign({}, c, { vx: c.vx == null ? c.vx : -c.vx }) : c;
    const isCoat = name === 'coatman';
    const st2 = Object.assign({}, st, { acc: isCoat || R.coatOn > 0.5 ? 'coat' : null });
    const dbg = drawStick(ctx, st2, c.pose, pal, t);
    // the coat reveal (night 5: the reflection) — sliding clip
    if (name === 'guard' && R.coatOn > 0.05 && R.coatOn < 0.5) drawCoatLocal(ctx, dbg, R.coatOn / 0.5, '#1a2b4c');
    // the face: blank for the coatman — unless he smiles (night 5)
    if (isCoat) {
      const r = 32 * dbg.s, hp = dbg.head;
      if (R.smile > 0.5) {
        ctx.strokeStyle = pal.face; ctx.lineWidth = 2.6 * dbg.s;
        ctx.beginPath(); ctx.arc(hp[0] - 9 * dbg.s, hp[1] - 5 * dbg.s, 1.9 * dbg.s, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(hp[0] + 9 * dbg.s, hp[1] - 5 * dbg.s, 1.9 * dbg.s, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(hp[0], hp[1] + 2 * dbg.s, 10 * dbg.s, 0.25, Math.PI - 0.25); ctx.stroke();
      } else {
        ctx.fillStyle = pal.line;
        ctx.beginPath(); ctx.arc(hp[0], hp[1], r * 1.01, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(11,16,24,0.55)'; ctx.lineWidth = 2 * dbg.s;
        ctx.beginPath(); ctx.arc(hp[0], hp[1], r * 0.9, Math.PI * 1.02, Math.PI * 2.02); ctx.stroke();
      }
    }
    // the guard's eyes-shut lids (rule 2)
    if (name === 'guard' && R.eyes > 0.5) {
      const hp = dbg.head;
      ctx.strokeStyle = pal.line; ctx.lineWidth = 2.4 * dbg.s;
      ctx.beginPath(); ctx.moveTo(hp[0] - 9 * dbg.s, hp[1] - 2 * dbg.s); ctx.lineTo(hp[0] + 9 * dbg.s, hp[1] - 2 * dbg.s); ctx.stroke();
    }
    ctx.restore();
    S._dbg.hands[name] = { dbg, mirror: c.mirror };
  }
}

// ── emissives: drawn AFTER the grade so they burn through the dark ──
function drawEmissives(ctx, t, S, R) {
  const cam = S._dbg.cam;
  const toS = (wx) => (wx - cam.cx) * cam.z + 960;
  const toY = (wy) => (wy - cam.cy) * cam.z + 580;
  const z = cam.z;

  // the booth tubes — cold fluorescent cyan, flickering on rule 2
  const flick = R.flicker > 0.5 ? (Math.sin(t * 60) > 0.2 ? 1 : 0.15) : 1;
  for (const tx of TUBES_B) {
    const g = ctx.createRadialGradient(toS(tx), toY(480), 4, toS(tx), toY(480), 300 * z);
    g.addColorStop(0, `rgba(168,199,219,${0.15 * flick})`);
    g.addColorStop(1, 'rgba(168,199,219,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(tx) - 300 * z, toY(480) - 300 * z, 600 * z, 600 * z);
    ctx.fillStyle = `rgba(200,220,238,${0.5 * flick})`;
    ctx.fillRect(toS(tx - 64), toY(473), 128 * z, 5.5 * z);
  }
  // the lobby tubes — they die one by one in night 5
  for (let i = 0; i < TUBES_L.length; i++) {
    const tx = TUBES_L[i];
    const deadAt = 0.22 + i * 0.24;
    if (R.lightsOut >= deadAt) continue;
    const g = ctx.createRadialGradient(toS(tx), toY(480), 4, toS(tx), toY(480), 320 * z);
    g.addColorStop(0, `rgba(168,199,219,${0.13 * flick})`);
    g.addColorStop(1, 'rgba(168,199,219,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toS(tx) - 320 * z, toY(480) - 320 * z, 640 * z, 640 * z);
    ctx.fillStyle = `rgba(200,220,238,${0.42 * flick})`;
    ctx.fillRect(toS(tx - 64), toY(473), 128 * z, 5.5 * z);
  }
  // the monitor glow
  if (R.camOn > 0.5) {
    const cx = toS((MON_SCR.x0 + MON_SCR.x1) / 2), cy = toY((MON_SCR.y0 + MON_SCR.y1) / 2);
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 190 * z);
    g.addColorStop(0, 'rgba(120,220,140,0.20)');
    g.addColorStop(1, 'rgba(120,220,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 190 * z, cy - 190 * z, 380 * z, 380 * z);
  }
  // the intercom LED — red when it is ON (danger)
  if (R.intercom > 0.5) {
    const lx = toS(INTERCOM.x0 + 8), ly = toY(INTERCOM.y0 + 6);
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 14 * z);
    g.addColorStop(0, 'rgba(255,51,51,0.9)');
    g.addColorStop(1, 'rgba(255,51,51,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 14 * z, ly - 14 * z, 28 * z, 28 * z);
    ctx.fillStyle = '#ff3333';
    ctx.beginPath(); ctx.arc(lx, ly, 3 * z, 0, TAU); ctx.fill();
  }
  // dust motes in the tube light
  const gm = mulberry32(Math.floor(t * 30) * 29 + 7);
  ctx.fillStyle = 'rgba(200,214,232,0.10)';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect(toS(100 + gm() * 2600), toY(500 + gm() * 330), 2, 2);
  }
}

// ── UI: one small grey label — the night, the time (red when it is bad) ──
function drawUI(ctx, t, S, R) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Arial';
  const n = Math.round(R.night) || 1;
  const label = `NIGHT ${n} · ${clockLabel(R.clockMin)}`;
  const red = R.lightsOut > 0.2 || n >= 5;
  ctx.fillStyle = 'rgba(1,2,4,0.55)';
  ctx.fillRect(38, 24, 292, 38);
  ctx.fillStyle = red ? '#ff3333' : '#aab2c2';
  ctx.fillText(label, 52, 51);
  // the REC dot on the CAM feed
  if (R.camFeed > 0.5 && Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#ff3333';
    ctx.beginPath(); ctx.arc(352, 43, 8, 0, TAU); ctx.fill();
    ctx.fillText('REC', 368, 51);
  }
  ctx.textAlign = 'center';
}

// ── full-frame inserts ──
function darkBG(ctx, a) {
  ctx.fillStyle = `rgba(8,10,16,${0.96 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(255,255,255,${0.08 * a})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 90, W - 180, H - 180);
}
// insert 1 — the clipboard memo: the 5 rules, revealed line by line
function insertMemo(ctx, t, ia) {
  darkBG(ctx, ia);
  ctx.globalAlpha = ia;
  ctx.save();
  ctx.translate(960, 540);
  ctx.rotate(-0.012);
  ctx.fillStyle = '#d3c489';
  ctx.fillRect(-430, -330, 860, 660);
  ctx.fillStyle = '#5c4a26';
  ctx.fillRect(-40, -352, 80, 26);
  ctx.fillStyle = '#3a3526';
  ctx.font = 'bold 40px Arial'; ctx.textAlign = 'center';
  ctx.fillText('NIGHT SHIFT PROTOCOLS', 0, -240);
  const rules = [
    '1. IF THE MAN IN THE BLUE COAT ENTERS,',
    '    DO NOT SPEAK OR SERVE HIM.',
    '2. IF LIGHTS FLICKER, CLOSE EYES AND COUNT TO 10.',
    '3. NEVER CHECK CAM 04 (STORAGE) AFTER 03:00 AM.',
    '4. IF YOU HEAR YOUR OWN VOICE ON THE INTERCOM,',
    '    DO NOT ANSWER.',
    '5. SHIFT ENDS AT 06:00 AM.',
    '    DO NOT LEAVE UNTIL RELIEF ARRIVES.',
  ];
  const rev = clamp((t - 4) / 12, 0, 1) * rules.length;
  ctx.font = 'bold 30px Arial';
  for (let i = 0; i < rules.length; i++) {
    if (i >= rev) break;
    const isRed = rules[i].indexOf('3.') === 0;
    ctx.fillStyle = isRed ? '#8d1f1f' : '#3a3526';
    ctx.fillText(rules[i], 0, -170 + i * 44);
  }
  if (rev < rules.length) {
    ctx.fillStyle = '#3a3526';
    ctx.fillText('▌', 0, -170 + Math.floor(rev) * 44);
  }
  ctx.font = '22px Arial';
  ctx.fillStyle = '#6a614a';
  ctx.fillText('INITIALS: ______', 0, 290);
  ctx.restore();
  ctx.globalAlpha = 1;
}
// inserts 2-5 — the rule cards
function insertCard(ctx, t, ia, idx) {
  darkBG(ctx, ia);
  ctx.globalAlpha = ia;
  ctx.textAlign = 'center';
  if (idx === 2) { // RULE 4 — the intercom
    ctx.font = 'bold 46px Arial';
    ctx.fillStyle = '#8d968f';
    tracked(ctx, 'RULE 4', 960, 360, 8);
    ctx.font = 'bold 84px Arial';
    ctx.shadowColor = 'rgba(255,51,51,0.6)'; ctx.shadowBlur = 22;
    ctx.fillStyle = '#ff3333';
    tracked(ctx, 'IF IT IS YOUR VOICE —', 960, 520, 4);
    tracked(ctx, 'DO NOT ANSWER.', 960, 640, 4);
    ctx.shadowBlur = 0;
    ctx.font = '30px Arial';
    ctx.fillStyle = '#5d6472';
    tracked(ctx, 'THE INTERCOM · NIGHT 3', 960, 920, 5);
  } else if (idx === 3) { // RULE 3 — the one he breaks
    ctx.font = 'bold 46px Arial';
    ctx.fillStyle = '#8d968f';
    tracked(ctx, 'RULE 3', 960, 360, 8);
    ctx.font = 'bold 84px Arial';
    ctx.shadowColor = 'rgba(255,51,51,0.6)'; ctx.shadowBlur = 22;
    ctx.fillStyle = '#ff3333';
    tracked(ctx, 'NEVER CHECK CAM 04', 960, 520, 4);
    tracked(ctx, 'AFTER 03:00 AM.', 960, 640, 4);
    ctx.shadowBlur = 0;
    if (t > 208) {
      ctx.font = 'bold 40px Arial';
      ctx.fillStyle = '#e2e6ee';
      tracked(ctx, 'HE CHECKS ANYWAY.', 960, 800, 5);
    }
  } else if (idx === 4) { // the note under the door
    ctx.save();
    ctx.translate(960, 540);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#d8d4c6';
    ctx.fillRect(-420, -240, 840, 480);
    ctx.fillStyle = '#141414';
    ctx.font = 'bold 66px Arial';
    ctx.fillText('"THANK YOU', 0, -40);
    ctx.fillText('FOR LOOKING."', 0, 60);
    // fresh-ink drips
    ctx.beginPath(); ctx.ellipse(-180, 150, 5, 22, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(210, 170, 4, 16, 0, 0, TAU); ctx.fill();
    ctx.restore();
  } else if (idx === 5) { // RULE 6 — wet ink
    ctx.save();
    ctx.translate(960, 540);
    ctx.rotate(0.01);
    ctx.fillStyle = '#d3c489';
    ctx.fillRect(-430, -300, 860, 600);
    // the old rules, ghosted
    ctx.font = 'bold 26px Arial';
    ctx.fillStyle = 'rgba(58,53,38,0.55)';
    for (let i = 0; i < 5; i++) {
      ctx.fillText(['1. DO NOT SPEAK OR SERVE HIM.', '2. COUNT TO 10.', '3. NEVER CHECK CAM 04.', '4. DO NOT ANSWER.', '5. WAIT FOR RELIEF.'][i], 0, -220 + i * 40);
    }
    // the 6th rule, wet
    ctx.fillStyle = '#141414';
    ctx.font = 'bold 52px Arial';
    ctx.fillText('6. HE IS ALLOWED TO LEAVE NOW.', 0, 110);
    ctx.fillText('YOU ARE NOT.', 0, 190);
    ctx.beginPath(); ctx.ellipse(-150, 230, 4, 18, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(190, 240, 3, 13, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ── the ERROR card (signature ending) ──
function drawErrorCard(ctx, t, S) {
  const p = clamp((t - (S.errorT || 1e9)) / 1, 0, 1);
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);
  const g = mulberry32(Math.floor(t * 60) * 13 + 5);
  for (let i = 0; i < 5; i++) {
    const sy = g() * H, sh = 6 + g() * 30, off = (g() - 0.5) * 60;
    try {
      const img = ctx.getImageData(0, sy, W, Math.min(sh, H - sy));
      ctx.putImageData(img, off, sy);
    } catch (e) {}
  }
  ctx.textAlign = 'center';
  const jx = (g() - 0.5) * 10;
  ctx.font = 'bold 170px Arial';
  ctx.shadowColor = 'rgba(255,51,51,0.9)'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#ff3333';
  tracked(ctx, 'ERROR', 960 + jx, 560, 14);
  ctx.shadowBlur = 0;
  ctx.font = '30px Arial';
  ctx.fillStyle = '#7d8492';
  tracked(ctx, S.errorText || 'ERROR.', 960, 660, 6);
  ctx.fillStyle = '#ff3333';
  ctx.fillRect(860, 706, 200, 4);
}

// ── the composer ──
function renderFrame(ctx, time, S) {
  const origT = time;
  const t = origT >= (S.loopT || 1e9) ? 0 : origT;
  const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
  const R = {};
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
      acc: c.acc, pal: c.pal || 'guard',
      noStep: !!c.noStep,
      tremble: kfVal(c.tremble, t, 0),
      sweat: kfVal(c.sweat, t, 0),
      seed: c.seed || 5,
    };
  }
  S._chars = chars;
  S._dbg = { t, cam: null, hands: {} };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  let shake = 0;
  for (const f of S.fx || []) {
    if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.a * Math.sin(Math.PI * (t - f.t) / f.d));
  }
  if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

  drawWorld(ctx, t, S, R);
  ctx.restore();

  // the grade — dark blue-grey night (the formula)
  ctx.fillStyle = 'rgba(4,7,12,0.4)';
  ctx.fillRect(0, 0, W, H);
  const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
  ctx.fillStyle = 'rgba(205,218,236,0.035)';
  for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
  const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,4,9,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawEmissives(ctx, t, S, R);
  drawUI(ctx, t, S, R);

  // the full-frame CAM 04 feed — replaces the world (after UI, before inserts)
  if (R.camFeed > 0.5) {
    ctx.fillStyle = 'rgba(2,6,3,0.96)';
    ctx.fillRect(0, 0, W, H);
    drawFeedFull(ctx, t, S, R);
  }

  const ins = Math.round(R.insert);
  const ia = segAlpha(S.flags.insert, t);
  if (ia > 0.01) {
    if (ins === 1) insertMemo(ctx, t, ia);
    else if (ins >= 2 && ins <= 5) insertCard(ctx, t, ia, ins);
  }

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
      ctx.fillStyle = `rgba(160,180,220,${0.05 * amt})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (f.type === 'flicker' && t >= f.t && t < f.t + f.d) {
      const p = (t - f.t) / f.d;
      const fl = Math.sin(p * Math.PI) * f.a * (Math.sin(t * 60) > 0 ? 1 : 0.3);
      ctx.fillStyle = `rgba(2,4,9,${clamp(fl, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // captions — short words, big, center, red only for danger
  ctx.textAlign = 'center';
  for (const c0 of S.captions || []) {
    const c = Array.isArray(c0) ? { t: c0[0], txt: c0[1], d: c0[2], col: c0[3] } : c0;
    if (t >= c.t && t < c.t + c.d) {
      const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
      const red = c.col === '#ff3333';
      const col = c.col || '#e2e6ee';
      const up = c.txt.toUpperCase();
      const fs = 42, tr = 4, rise = (1 - clamp((t - c.t) / 0.4, 0, 1)) * 14;
      ctx.font = `bold ${fs}px Arial`;
      const tw = trackedWidth(ctx, up, tr);
      const by = 990 + rise;
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#010204';
      ctx.fillRect(960 - tw / 2 - 34, by - fs + 8, tw + 68, fs + 26);
      if (red) {
        ctx.fillStyle = '#ff3333';
        ctx.fillRect(960 - tw / 2 - 34, by + fs + 20, 56, 3);
      }
      ctx.globalAlpha = a;
      ctx.shadowColor = red ? 'rgba(255,51,51,0.8)' : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = red ? 20 : 12;
      ctx.fillStyle = col;
      tracked(ctx, up, 960, by, tr);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  // the ERROR card — 1 second, then the loop
  if (origT >= (S.errorT || 1e9) && origT < (S.loopT || 1e9)) drawErrorCard(ctx, origT, S);
}

const API = { renderFrame, W, H };
if (typeof module !== 'undefined') module.exports = API;
