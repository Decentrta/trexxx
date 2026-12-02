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
  ctx.fillStyle = '#171b22'; ctx.fillRect(0, toY(CEIL), W, toY(GY) - toY(CEIL));
  ctx.fillStyle = '#0d0f13'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
  // window with moonlight
  ctx.fillStyle = '#0a0e16'; ctx.fillRect(toS(950), toY(540), 150 * z, 160 * z);
  ctx.strokeStyle = '#232a35'; ctx.lineWidth = 3;
  ctx.strokeRect(toS(950), toY(540), 150 * z, 160 * z);
  ctx.strokeStyle = '#1b2029'; ctx.beginPath();
  ctx.moveTo(toS(1025), toY(540)); ctx.lineTo(toS(1025), toY(700)); ctx.stroke();
  if (R.lamp > 0.5) {
    const lg = ctx.createRadialGradient(toS(1025), toY(560), 4, toS(1025), toY(560), 240 * z);
    lg.addColorStop(0, 'rgba(225,225,180,0.14)'); lg.addColorStop(1, 'rgba(225,225,180,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  }
  // desk
  ctx.fillStyle = '#181d24'; ctx.fillRect(toS(300), toY(762), 260 * z, 12 * z);
  ctx.fillStyle = '#12161c'; ctx.fillRect(toS(310), toY(774), 10 * z, 106 * z);
  ctx.fillRect(toS(540), toY(774), 10 * z, 106 * z);
  // desk lamp
  ctx.strokeStyle = '#26292f'; ctx.lineWidth = 3 * z;
  ctx.beginPath(); ctx.moveTo(toS(330), toY(762)); ctx.lineTo(toS(330), toY(700));
  ctx.lineTo(toS(352), toY(688)); ctx.stroke();
  if (R.lamp > 0.5) {
    ctx.fillStyle = 'rgba(235,230,190,0.85)';
    ctx.beginPath(); ctx.arc(toS(354), toY(690), 4.5 * z, 0, TAU); ctx.fill();
  }
  // chair
  ctx.fillStyle = '#141920';
  ctx.fillRect(toS(660), toY(830), 60 * z, 10 * z);
  ctx.fillRect(toS(712), toY(700), 9 * z, 136 * z);
  ctx.fillRect(toS(664), toY(840), 6 * z, 40 * z);
  ctx.fillRect(toS(714), toY(840), 6 * z, 40 * z);
  // door
  ctx.fillStyle = '#221d15'; ctx.fillRect(toS(1200), toY(570), 60 * z, 310 * z);
  ctx.strokeStyle = '#0b0906'; ctx.lineWidth = 2.4;
  ctx.strokeRect(toS(1200), toY(570), 60 * z, 310 * z);
}

// ── generic handheld-prop helper (uses the rig's hand debug points) ──
function drawProps(ctx, t, S, R, toS, toY, z) {
  const v = S._chars ? S._chars.hero : null;
  const hv = S._dbg && S._dbg.hands ? S._dbg.hands.hero : null;
  if (v && hv && R.gear > 0.5) {
    const rx = toS(v.x + hv.handR[0]), ry = toY(v.y + hv.handR[1]);
    ctx.fillStyle = '#2c313a'; ctx.fillRect(rx - 5 * z, ry, 10 * z, 24 * z);
    ctx.fillStyle = 'rgba(235,240,220,0.75)';
    ctx.beginPath(); ctx.arc(rx, ry, 4.4 * z, 0, TAU); ctx.fill();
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
