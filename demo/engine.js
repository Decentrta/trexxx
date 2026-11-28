// ═══════════════════════════════════════════════════════════════════════════
// THE NIGHT SHIFT — engine (FILMKIT composer contract unchanged)
//   renderFrame(ctx, t, S) · exports { renderFrame, W, H }
//   S._dbg = { t, cam, hands } · S._chars — read by probe1.js
// World: floor GY=880, ceiling CEIL=464. One room: desk+chair under a single
// hanging bulb (x≈810), wall clock, door at x≈1200. The bulb is the only
// light source and it dies on a story beat.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const {
  TAU, W, H, GY, CEIL, clamp, lerp, mulberry32, kfVal, kfValLin, kfValSmooth, kfStep,
  poseAt, drawStick, PAL,
} = require('./rig.js');

const BULB_X = 810, BULB_Y = 575;

// ── the night-shift office ──
function drawRoom(ctx, t, S, R, toS, toY, z) {
  const on = R.bulb > 0.5;
  const flick = on
    ? 0.88 + 0.1 * Math.sin(t * 47) + 0.05 * Math.sin(t * 9.3)
    : 0;

  ctx.fillStyle = '#0c0f15'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, toY(GY)); ctx.lineTo(W, toY(GY)); ctx.stroke();

  // faint wall panel seams
  ctx.strokeStyle = 'rgba(255,255,255,0.03)'; ctx.lineWidth = 2;
  for (const sx of [400, 1000, 1400]) {
    ctx.beginPath(); ctx.moveTo(toS(sx), toY(CEIL)); ctx.lineTo(toS(sx), toY(GY)); ctx.stroke();
  }

  // wall clock (dim, dies with the bulb)
  const ck = toS(1060), cy = toY(548), cr = 34 * z;
  ctx.strokeStyle = on ? '#2a2f38' : '#141920'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.arc(ck, cy, cr, 0, TAU); ctx.stroke();
  if (on) {
    ctx.strokeStyle = '#3d4450'; ctx.lineWidth = 2.2 * z;
    ctx.beginPath(); ctx.moveTo(ck, cy); ctx.lineTo(ck + cr * 0.52, cy - cr * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ck, cy); ctx.lineTo(ck - cr * 0.18, cy - cr * 0.62); ctx.stroke();
  }

  // door (closed → ajar on the knock beat, cold gap light)
  const dx = toS(1200), dw = 68 * z, dy = toY(880), dh = toY(570) - toY(880);
  if (R.doorAjar > 0.5) {
    ctx.fillStyle = '#020304'; ctx.fillRect(dx, dy, dw, dh);
    const gap = ctx.createLinearGradient(dx, dy, dx + dw, dy);
    gap.addColorStop(0, 'rgba(140,165,195,0.14)');
    gap.addColorStop(1, 'rgba(140,165,195,0.02)');
    ctx.fillStyle = gap; ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = '#0d0b08';
    ctx.fillRect(dx + dw * 0.34, dy, dw * 0.72, dh);
    ctx.strokeStyle = '#060504'; ctx.lineWidth = 2.4;
    ctx.strokeRect(dx + dw * 0.34, dy, dw * 0.72, dh);
  } else {
    ctx.fillStyle = '#100d09'; ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = '#060504'; ctx.lineWidth = 2.4;
    ctx.strokeRect(dx, dy, dw, dh);
    ctx.fillStyle = '#1c1710';
    ctx.fillRect(dx + dw * 0.78, dy + dh * 0.48, dw * 0.1, 7 * z);
  }
  ctx.strokeStyle = '#0a0908'; ctx.lineWidth = 4 * z;
  ctx.strokeRect(dx - 4 * z, dy - 4 * z, dw + 8 * z, dh + 4 * z);

  // desk
  ctx.fillStyle = '#141920'; ctx.fillRect(toS(620), toY(762), 300 * z, 12 * z);
  ctx.fillStyle = '#0e1218';
  ctx.fillRect(toS(632), toY(774), 10 * z, 106 * z);
  ctx.fillRect(toS(898), toY(774), 10 * z, 106 * z);
  if (on) {
    ctx.fillStyle = 'rgba(213,208,192,0.5)';
    ctx.fillRect(toS(740), toY(750), 120 * z, 9 * z);
    ctx.fillRect(toS(752), toY(741), 96 * z, 7 * z);
  } else {
    ctx.fillStyle = 'rgba(213,208,192,0.08)';
    ctx.fillRect(toS(740), toY(750), 120 * z, 9 * z);
  }

  // chair
  ctx.fillStyle = '#10151c';
  ctx.fillRect(toS(660), toY(830), 60 * z, 10 * z);
  ctx.fillRect(toS(712), toY(700), 9 * z, 136 * z);
  ctx.fillRect(toS(664), toY(840), 6 * z, 40 * z);
  ctx.fillRect(toS(714), toY(840), 6 * z, 40 * z);

  // the single hanging bulb: cord, socket, bulb — with cone + pool when lit
  ctx.strokeStyle = '#0a0d11'; ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(toS(BULB_X), toY(CEIL)); ctx.lineTo(toS(BULB_X), toY(BULB_Y - 14)); ctx.stroke();
  ctx.fillStyle = on ? 'rgba(255,244,218,0.9)' : '#14171c';
  ctx.beginPath(); ctx.arc(toS(BULB_X), toY(BULB_Y), 7 * z, 0, TAU); ctx.fill();
  if (on) {
    const bg = ctx.createRadialGradient(toS(BULB_X), toY(BULB_Y), 4, toS(BULB_X), toY(BULB_Y), 190 * z);
    bg.addColorStop(0, `rgba(255,240,210,${0.34 * flick})`);
    bg.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const baseY = toY(GY), topHalf = 9 * z, botHalf = 240 * z;
    const cone = ctx.createLinearGradient(0, toY(BULB_Y), 0, baseY);
    cone.addColorStop(0, `rgba(255,238,206,${0.13 * flick})`);
    cone.addColorStop(1, 'rgba(255,238,206,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(toS(BULB_X) - topHalf, toY(BULB_Y));
    ctx.lineTo(toS(BULB_X) + topHalf, toY(BULB_Y));
    ctx.lineTo(toS(BULB_X) + botHalf, baseY);
    ctx.lineTo(toS(BULB_X) - botHalf, baseY);
    ctx.closePath(); ctx.fill();
    const pool = ctx.createRadialGradient(toS(BULB_X), toY(GY), 6, toS(BULB_X), toY(GY), 250 * z);
    pool.addColorStop(0, `rgba(255,238,206,${0.1 * flick})`);
    pool.addColorStop(1, 'rgba(255,238,206,0)');
    ctx.save();
    ctx.translate(toS(BULB_X), toY(GY)); ctx.scale(1, 0.18); ctx.translate(-toS(BULB_X), -toY(GY));
    ctx.fillStyle = pool;
    ctx.fillRect(toS(BULB_X) - 260 * z, toY(GY) - 40 * z, 520 * z, 80 * z);
    ctx.restore();
  }
}

// ── props glue to the rig's hand debug points ──
function drawProps(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.watchman : null;
  const hv = S._dbg && S._dbg.hands ? S._dbg.hands.watchman : null;
  const writing = v && v.pose && v.pose.name === 'write';
  if (v && hv && writing && R.bulb > 0.5) {
    const rx = toS(v.x + hv.handR[0]), ry = toY(v.y + hv.handR[1]);
    ctx.strokeStyle = 'rgba(213,208,192,0.75)'; ctx.lineWidth = 2.2 * z;
    ctx.beginPath(); ctx.moveTo(rx - 16 * z, ry + 4 * z); ctx.lineTo(rx + 7 * z, ry - 3 * z); ctx.stroke();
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

  // grade (dark, cold)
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
      ctx.font = '26px Arial';
      ctx.fillStyle = c.col || '#cfd4c9';
      ctx.globalAlpha = a * 0.92;
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
      ctx.fillText(c.txt, 960, 1006);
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
