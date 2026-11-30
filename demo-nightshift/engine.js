'use strict';
// THE NIGHT SHIFT \u2014 demo engine. Procedural stickman animation in the learned grammar of THE 4:17 TRAIN:
// one deterministic Canvas environment (720\u00d71280, 30fps), one-point perspective room, angle-pose stickman rigs
// with keyframed interpolation, a HUD clock, rule cards, a choice card, FX (shake/flash/dust/sparks/glitch/
// strobe/bright), film grain and vignette. New environment: a night security office \u2014 desk, CCTV monitors that
// blink, a wall clock, a door, a window to the dark. Two rigs: the GUARD (navy uniform, cap) and the FIGURE
// (tall, black, glowing pale eyes) that only moves when the cameras blink. renderFrame(ctx, t, cfg) is pure.
(function () {
  const W = 720, H = 1280;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeIO = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const easeO = p => 1 - Math.pow(1 - p, 3);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // geometry: back wall + side walls, same one-point scheme as the train car
  const BX0 = 175, BX1 = 545, BY0 = 330, BY1 = 770;
  const FTY = 195, FBY = 1150;
  const floorHW = y => lerp((BX1 - BX0) / 2, W / 2 + 12, clamp((y - BY1) / (H - BY1), 0, 1));
  function wallPt(side, f, v) {
    const fx = side === 'L' ? lerp(BX0, 0, f) : lerp(BX1, W, f);
    const yt = lerp(BY0, FTY, f), yb = lerp(BY1, FBY, f);
    return [fx, lerp(yt, yb, v)];
  }

  // poses: angles deg (0=down, 90=screen-right, 180=up), lean rad, crouch 0..1
  const POSES = {
    idle: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0, headTilt: 0, headTurn: 0, crouch: 0 },
    watch: { Ls: 55, Le: -70, Rs: 40, Re: -66, lean: 0.05, headTilt: 0.14, headTurn: 0, crouch: 0.05 },
    type: { Ls: 30, Le: -46, Rs: 36, Re: -50, lean: 0.12, headTilt: 0.16, headTurn: 0, crouch: 0.08 },
    lookL: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0, headTilt: 0, headTurn: -1, crouch: 0 },
    lookR: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0, headTilt: 0, headTurn: 1, crouch: 0 },
    shock: { Ls: 148, Le: -62, Rs: 158, Re: -66, lean: -0.06, headTilt: 0.12, headTurn: 0, crouch: 0.12 },
    stepF: { Ls: -14, Le: 8, Rs: 14, Re: 8, lean: 0.1, headTilt: 0, headTurn: 0.2, crouch: 0.03 },
    cower: { Ls: 40, Le: -95, Rs: 55, Re: -100, lean: 0.2, headTilt: 0.28, headTurn: -0.2, crouch: 0.38 },
    kneel: { Ls: -12, Le: 6, Rs: 16, Re: 6, lean: 0.12, headTilt: 0.3, headTurn: -0.3, crouch: 0.55 },
    reach: { Ls: -10, Le: 6, Rs: 78, Re: -8, lean: 0.1, headTilt: 0, headTurn: 0.35, crouch: 0.02 },
    shine: { Ls: -10, Le: 6, Rs: 92, Re: -4, lean: 0.06, headTilt: 0, headTurn: 0.45, crouch: 0.03 },
    freeze: { Ls: -4, Le: 2, Rs: 4, Re: 2, lean: -0.03, headTilt: -0.05, headTurn: 0.15, crouch: 0.02 },
    hover: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0.02, headTilt: 0.06, headTurn: -0.2, crouch: 0.06 },
    leanIn: { Ls: -16, Le: 10, Rs: 18, Re: 10, lean: 0.16, headTilt: 0.18, headTurn: 0.3, crouch: 0.16 },
    stumble: { Ls: -42, Le: -22, Rs: 42, Re: 22, lean: -0.22, headTilt: -0.1, headTurn: 0, crouch: 0.08 },
    push: { Ls: 74, Le: -4, Rs: 88, Re: -2, lean: 0.3, headTilt: -0.06, headTurn: 0.3, crouch: 0.14 },
    brace: { Ls: 42, Le: -82, Rs: 52, Re: -88, lean: 0.16, headTilt: 0.14, headTurn: 0.3, crouch: 0.24 },
  };
  const POSE_KEYS = Object.keys(POSES.idle);

  function kfVal(kfs, t, base) {
    if (kfs == null) return base;
    if (typeof kfs === 'number') return kfs;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const p = easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
        return lerp(a[1], b[1], p);
      }
    }
    return kfs[kfs.length - 1][1];
  }
  function poseAt(kfs, t) {
    const P = POSES;
    if (!kfs || !kfs.length) return { ...P.idle };
    if (t <= kfs[0][0]) return { ...P[kfs[0][1]], ...(kfs[0][2] || {}) };
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const p = easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
        const pa = { ...P[a[1]], ...(a[2] || {}) }, pb = { ...P[b[1]], ...(b[2] || {}) };
        const o = {};
        for (const k of POSE_KEYS) o[k] = lerp(pa[k] != null ? pa[k] : P.idle[k], pb[k] != null ? pb[k] : P.idle[k], p);
        for (const k of Object.keys({ ...(a[2] || {}), ...(b[2] || {}) })) {
          const va = (a[2] || {})[k], vb = (b[2] || {})[k];
          if (va == null && vb == null) continue;
          o[k] = va == null ? vb : vb == null ? va : lerp(va, vb, p);
        }
        return o;
      }
    }
    const l = kfs[kfs.length - 1];
    return { ...P[l[1]], ...(l[2] || {}) };
  }

  const PALS = {
    guard: { coat: '#3a4356', coatD: '#29303f', skin: '#d3ac8b', head: '#d3ac8b', hair: '#2a2620', eye: '#141210', name: 'guard' },
    figure: { coat: '#0b0d11', coatD: '#07080b', skin: '#0b0d11', head: '#0a0c10', hair: '#000000', eye: '#dff2ff', name: 'figure' },
  };

  function drawChar(ctx, st, pal, t, seed, dustP) {
    const x = st.x, y = st.y, s = st.s || 1;
    let alpha = st.visible != null ? st.visible : 1;
    if (alpha <= 0.01) return null;
    if (dustP != null && dustP > 0) alpha *= clamp(1 - dustP * 1.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(st.lean || 0);
    const cr = 1 - 0.45 * (st.crouch || 0);
    const hipY = -95 * s * lerp(cr, 1, 0.3), neckY = -192 * s * cr, headY = -224 * s * cr;
    const spread = (st.legSpread || 24) * s;
    // legs
    ctx.strokeStyle = pal.coatD; ctx.lineCap = 'round'; ctx.lineWidth = 17 * s;
    ctx.beginPath(); ctx.moveTo(-8 * s, hipY); ctx.lineTo(-spread, 0); ctx.moveTo(8 * s, hipY); ctx.lineTo(spread, 0); ctx.stroke();
    // torso
    ctx.strokeStyle = pal.coat; ctx.lineWidth = 42 * s;
    ctx.beginPath(); ctx.moveTo(0, hipY + 6 * s); ctx.lineTo(0, neckY); ctx.stroke();
    // arms
    const sh = 21 * s;
    function limb(sx, sy, a1, a2) {
      const A1 = a1 * RAD, A2 = (a1 + a2) * RAD, l1 = 46 * s, l2 = 44 * s;
      const ex = sx + Math.sin(A1) * l1, ey = sy + Math.cos(A1) * l1;
      const hx = ex + Math.sin(A2) * l2, hy = ey + Math.cos(A2) * l2;
      ctx.strokeStyle = pal.coat; ctx.lineWidth = 14 * s; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = pal.skin; ctx.beginPath(); ctx.arc(hx, hy, 8.5 * s, 0, TAU); ctx.fill();
      return [hx, hy];
    }
    const handL = limb(-sh, neckY + 12 * s, st.Ls, st.Le);
    const handR = limb(sh, neckY + 12 * s, st.Rs, st.Re);
    // head
    ctx.save();
    ctx.translate(st.headTurn * 7 * s, headY);
    ctx.rotate((st.headTilt || 0) * 0.7);
    ctx.fillStyle = pal.head; ctx.beginPath(); ctx.arc(0, 0, 25 * s, 0, TAU); ctx.fill();
    if (pal.name === 'guard') {
      ctx.fillStyle = pal.hair; ctx.beginPath(); ctx.arc(0, -7 * s, 26 * s, Math.PI, 0); ctx.fill();
      ctx.fillRect(-27 * s, -8 * s, 54 * s, 6 * s);
      ctx.fillRect(-14 * s, -9 * s, 46 * s, 5 * s);
      ctx.fillStyle = '#c9a24b'; ctx.fillRect(-27 * s, -3 * s, 54 * s, 2.4 * s);
    } else {
      ctx.fillStyle = '#050608'; ctx.beginPath(); ctx.ellipse(0, -13 * s, 30 * s, 10 * s, 0, 0, TAU); ctx.fill();
      ctx.fillRect(-19 * s, -44 * s, 38 * s, 30 * s);
    }
    const eoff = (st.headTurn || 0) * 5 * s;
    ctx.fillStyle = pal.eye;
    if (pal.name === 'figure') {
      ctx.globalAlpha = alpha * (0.75 + 0.25 * Math.sin(t * 2.2 + seed));
      ctx.shadowColor = '#dff2ff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(-8 * s + eoff, 0, 2.8 * s, 0, TAU); ctx.arc(8 * s + eoff, 0, 2.8 * s, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.beginPath(); ctx.arc(-8 * s + eoff, 0, 2.2 * s, 0, TAU); ctx.arc(8 * s + eoff, 0, 2.2 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = pal.eye; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.moveTo(-4 * s + eoff, 12 * s); ctx.lineTo(4 * s + eoff, 12 * s); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return {
      handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]],
      head: [x + st.headTurn * 7 * s, y + headY], cx: x, alpha,
    };
  }

  // camera blink schedule: the monitors cut to black at these times; the FIGURE moves only inside a blink
  function blinkAmt(cfg, t) {
    for (const bt of cfg.blkTimes || []) {
      if (t >= bt && t < bt + 0.42) return 1 - (t - bt) / 0.42;
    }
    return 0;
  }

  function drawScene(ctx, t, cfg, R) {
    const blink = R.blink;
    // ceiling
    ctx.fillStyle = '#0d1015';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, FTY); ctx.lineTo(BX1, BY0); ctx.lineTo(BX0, BY0); ctx.fill();
    // floor
    ctx.fillStyle = '#191d22';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(BX1, BY1); ctx.lineTo(BX0, BY1); ctx.fill();
    // walls
    ctx.fillStyle = '#151920';
    ctx.beginPath(); ctx.moveTo(0, FTY); ctx.lineTo(BX0, BY0); ctx.lineTo(BX0, BY1); ctx.lineTo(0, FBY); ctx.fill();
    ctx.fillStyle = '#12161b';
    ctx.beginPath(); ctx.moveTo(W, FTY); ctx.lineTo(BX1, BY0); ctx.lineTo(BX1, BY1); ctx.lineTo(W, FBY); ctx.fill();
    // floor tile rays
    ctx.strokeStyle = 'rgba(55,62,72,0.5)'; ctx.lineWidth = 1.5;
    for (let i = -2; i <= 8; i++) {
      const bx = 175 + i * 130 - 55;
      ctx.beginPath(); ctx.moveTo(lerp(360, bx, (BY1 - 600) / (H - 600)), BY1);
      ctx.lineTo(bx + (bx - 360) * 1.6, H); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(55,62,72,0.55)';
    for (const y of [800, 848, 918, 1005, 1120, 1250]) {
      const hw = floorHW(y);
      ctx.beginPath(); ctx.moveTo(360 - hw, y); ctx.lineTo(360 + hw, y); ctx.stroke();
    }
    // yellow caution line
    const ry = 935, rhw = floorHW(ry);
    ctx.save();
    ctx.fillStyle = 'rgba(216,178,58,0.8)';
    ctx.shadowColor = '#d8b23a'; ctx.shadowBlur = 12;
    ctx.fillRect(360 - rhw, ry, rhw * 2, 8);
    ctx.restore();
    // desk (back wall)
    ctx.fillStyle = '#10141a';
    ctx.beginPath(); ctx.roundRect(205, 640, 310, 130, 8); ctx.fill();
    ctx.fillStyle = '#1a2029'; ctx.fillRect(205, 640, 310, 12);
    // CCTV monitors on the desk
    const mons = [[228, 556, 120, 84], [372, 556, 120, 84]];
    for (let mi = 0; mi < mons.length; mi++) {
      const [mx, my, mw, mh] = mons[mi];
      ctx.fillStyle = '#07090d'; ctx.strokeStyle = '#2c333d'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 4); ctx.fill(); ctx.stroke();
      if (blink > 0.02) {
        ctx.fillStyle = `rgba(2,3,5,${0.6 + blink * 0.4})`;
        ctx.fillRect(mx + 5, my + 5, mw - 10, mh - 10);
      } else {
        const rr = mulberry32(Math.floor(t * 30) * 131 + mi * 17);
        for (let i = 0; i < 26; i++) {
          ctx.fillStyle = `rgba(150,165,185,${0.05 + rr() * 0.1})`;
          ctx.fillRect(mx + 5, my + 5 + rr() * (mh - 12), mw - 10, 1.6);
        }
        // a pale silhouette in feed 2 once the figure exists
        const fig = R.params.figure || 0;
        if (mi === 1 && fig > 0.02) {
          ctx.save(); ctx.globalAlpha = fig;
          ctx.fillStyle = '#0a0c10';
          const fx2 = mx + 40 + Math.sin(t * 0.7) * 14;
          ctx.beginPath(); ctx.arc(fx2, my + 40, 10, 0, TAU); ctx.fill();
          ctx.fillRect(fx2 - 9, my + 48, 18, 30);
          ctx.restore();
        }
      }
      ctx.fillStyle = '#0d1015'; ctx.fillRect(mx + mw / 2 - 9, my + mh, 18, 10);
    }
    // wall clock above the desk
    ctx.fillStyle = '#0a0d12'; ctx.strokeStyle = '#39414d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(360, 428, 44, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c8c2b2'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    const hm = (cfg.clockHour || 0) + t * (1 / 12);
    const aH = (hm / 12) * TAU - Math.PI / 2;
    const aM = ((t / 60) % 1) * TAU - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(360, 428); ctx.lineTo(360 + Math.cos(aH) * 20, 428 + Math.sin(aH) * 20); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(360, 428); ctx.lineTo(360 + Math.cos(aM) * 32, 428 + Math.sin(aM) * 32); ctx.stroke();
    ctx.fillStyle = '#d93434'; ctx.beginPath(); ctx.arc(360, 428, 2.6, 0, TAU); ctx.fill();
    // window (left wall): the dark outside \u2014 sometimes eyes
    const winQ = [wallPt('L', 0.16, 0.2), wallPt('L', 0.5, 0.2), wallPt('L', 0.5, 0.58), wallPt('L', 0.16, 0.58)];
    poly(ctx, winQ, '#03050a');
    ctx.strokeStyle = '#2c333d'; ctx.lineWidth = 4; strokePoly(ctx, winQ);
    const eyes = R.params.eyes || 0;
    if (eyes > 0.02) {
      ctx.save(); ctx.globalAlpha = eyes;
      const [e1x, e1y] = wallPt('L', 0.3, 0.4), [e2x, e2y] = wallPt('L', 0.34, 0.4);
      ctx.fillStyle = '#dff2ff'; ctx.shadowColor = '#dff2ff'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(e1x, e1y, 3, 0, TAU); ctx.arc(e2x, e2y, 3, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // door (right wall)
    const dq = [wallPt('R', 0.18, 0.06), wallPt('R', 0.62, 0.06), wallPt('R', 0.62, 0.97), wallPt('R', 0.18, 0.97)];
    const dl = R.params.doorLight || 0;
    poly(ctx, dq, dl > 0.02 ? blend('#232830', '#cfe0ff', dl * 0.5) : '#232830');
    ctx.strokeStyle = '#3d4550'; ctx.lineWidth = 5; strokePoly(ctx, dq);
    const dqw = [wallPt('R', 0.32, 0.3), wallPt('R', 0.48, 0.3), wallPt('R', 0.48, 0.52), wallPt('R', 0.32, 0.52)];
    poly(ctx, dqw, 'rgba(4,6,10,0.95)');
    // ceiling light bar
    const flick = R.flick;
    ctx.save();
    ctx.globalAlpha = clamp(0.5 + 0.5 * flick, 0, 1);
    ctx.fillStyle = '#eef2ff';
    ctx.shadowColor = '#dfe6ff'; ctx.shadowBlur = 36 * (0.5 + flick * 0.5);
    ctx.beginPath(); ctx.moveTo(316, 322); ctx.lineTo(404, 322); ctx.lineTo(448, 168); ctx.lineTo(272, 168); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function poly(ctx, pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function strokePoly(ctx, pts) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.stroke();
  }
  function blend(a, b, p) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(lerp(pa >> 16, pb >> 16, p)), g = Math.round(lerp(pa >> 8 & 255, pb >> 8 & 255, p)), bl = Math.round(lerp(pa & 255, pb & 255, p));
    return `rgb(${r},${g},${bl})`;
  }

  // \u2500\u2500 main frame renderer \u2500\u2500
  function renderFrame(ctx, t, cfg) {
    const rnd = mulberry32(Math.floor(t * 30) * 911 + cfg.num);
    const R = { flick: 0.75 + 0.25 * Math.sin(t * 9.3) * Math.sin(t * 3.1), params: {}, rnd };
    R.blink = blinkAmt(cfg, t);
    for (const k of ['figure', 'eyes', 'doorLight', 'torch'])
      R.params[k] = cfg[k] ? kfVal(cfg[k], t, 0) : 0;
    R.flick *= 1 - 0.5 * (cfg.strobe ? kfVal(cfg.strobe, t, 0) * (0.5 + 0.5 * Math.sin(t * 26)) : 0);

    let shake = 0, flash = 0, dustP = null, brightF = 0;
    for (const f of cfg.fx || []) {
      const [t0, t1, type, prm] = f;
      const end = typeof t1 === 'number' && t1 > 3.6 && t1 > t0 ? t1 : t0 + t1;
      if (t < t0 || t > end) continue;
      const p = clamp((t - t0) / Math.max(1e-6, end - t0), 0, 1);
      if (type === 'shake') shake = Math.max(shake, (prm.amp || 8) * (1 - p));
      if (type === 'flash') flash = Math.max(flash, (prm && prm.a || 1) * (1 - p));
      if (type === 'dust') dustP = p;
      if (type === 'bright') brightF = Math.max(brightF, Math.sqrt(p) * (prm && prm.a || 0.62));
    }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#060709'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.4);
    drawScene(ctx, t, cfg, R);
    // characters back\u2192front: figure behind, guard in front
    const order = ['figure', 'guard'];
    const charStates = {};
    let guardHands = null;
    for (const name of order) {
      const c = cfg.chars[name];
      if (!c) continue;
      const base = { x: c.x, y: c.y || 1085, s: c.s || 1, visible: 1 };
      const pose = poseAt(c.kfs, t);
      const st = { ...base, ...pose, visible: kfVal(c.visible, t, 1) };
      charStates[name] = st;
      const info = drawChar(ctx, st, PALS[name], t, cfg.num * 13.7, name === 'figure' ? dustP : null);
      if (name === 'guard' && info) guardHands = info;
      if (name === 'figure' && dustP != null) drawDust(ctx, st, t, dustP);
    }
    // guard's flashlight cone
    const torch = R.params.torch || 0;
    if (torch > 0.02 && guardHands && charStates.guard.visible > 0.05) {
      const useR = charStates.guard.Rs > 60;
      const [hx, hy] = useR ? guardHands.handR : guardHands.handL;
      ctx.save();
      ctx.globalAlpha = torch * 0.85;
      const g = ctx.createRadialGradient(hx, hy, 8, hx, hy, 460);
      g.addColorStop(0, 'rgba(255,244,200,0.85)');
      g.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx - 150, hy - 420);
      ctx.lineTo(hx + 260, hy - 420);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9c2a8';
      ctx.beginPath(); ctx.arc(hx, hy, 10, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // sparks
    for (const f of cfg.fx || []) {
      if (f[2] !== 'sparks') continue;
      const age = t - f[0];
      if (age < 0 || age > 0.45) continue;
      const rr = mulberry32(Math.floor(f[0] * 100));
      for (let i = 0; i < 26; i++) {
        const a = rr() * TAU, sp = 180 + rr() * 420, d = sp * age;
        const px = 432 + Math.cos(a) * d * 0.7, py = 598 + Math.sin(a) * d;
        ctx.fillStyle = `rgba(255,${190 + rr() * 60 | 0},110,${1 - age / 0.45})`;
        ctx.fillRect(px, py, 2.6, 2.6);
      }
    }
    ctx.restore();

    // blink darkness: the whole room cuts down when the cameras blink
    if (R.blink > 0.02) {
      ctx.fillStyle = `rgba(1,2,4,${R.blink * 0.72})`;
      ctx.fillRect(0, 0, W, H);
    }
    const strobe = cfg.strobe ? kfVal(cfg.strobe, t, 0) : 0;
    if (strobe > 0.01) {
      ctx.fillStyle = `rgba(0,0,0,${strobe * (0.5 + 0.5 * Math.sin(t * 26)) * 0.6})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    // vignette
    const hb = hasFx(cfg, 'heartbeatFx') ? 0.12 + 0.12 * Math.max(0, Math.sin(t * 3.4)) : 0;
    const vg = ctx.createRadialGradient(W / 2, 560, 260, W / 2, 640, 900);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.55 + hb})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // grain
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let i = 0; i < 130; i++) ctx.fillRect(rnd() * W, rnd() * H, 1.6, 1.6);

    drawHUD(ctx, t, cfg, R);
    drawTitle(ctx, t, cfg);
    for (const r of cfg.rules || []) drawRule(ctx, t, r, cfg);
    if (cfg.choice) drawChoice(ctx, t, cfg.choice);
    if (brightF > 0.01) { ctx.fillStyle = `rgba(255,250,235,${clamp(brightF, 0, 0.85)})`; ctx.fillRect(0, 0, W, H); }
    if (cfg.endCard && t >= cfg.endCard.t) {
      const p = clamp((t - cfg.endCard.t) / 0.6, 0, 1);
      ctx.save(); ctx.globalAlpha = p;
      ctx.fillStyle = '#e8e4d8'; ctx.font = 'bold 40px Arial'; ctx.textAlign = 'center';
      ctx.fillText(cfg.endCard.txt, W / 2, 880);
      ctx.font = '24px Arial'; ctx.fillStyle = '#d93434';
      ctx.fillText('THE NIGHT SHIFT', W / 2, 925);
      ctx.restore();
    }
  }

  function hasFx(cfg, type) { return (cfg.fx || []).some(f => f[2] === type); }

  function drawHUD(ctx, t, cfg, R) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#c8c2b2'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'left';
    ctx.fillText('T H E   N I G H T   S H I F T', 36, 64);
    ctx.textAlign = 'right'; ctx.fillStyle = '#d93434';
    ctx.fillText(cfg.title, W - 36, 64);
    ctx.globalAlpha = 1;
    // countdown to 6 AM
    const secs = interpTimer(cfg.timer, t);
    const glitch = fxParam(cfg, 'glitch', t);
    ctx.textAlign = 'center';
    let col = '#ece7d8', scale = 1, ox = 0;
    const dark = R.params.torch > 0.5 || kfVal(cfg.dark || null, t, 0) > 0.5;
    if (dark) col = '#8fb0d8';
    const txt = fmtTimer(secs, glitch > 0.3, R.rnd);
    if (glitch > 0.01) { scale = 1 + 0.5 * glitch * (0.5 + 0.5 * Math.sin(t * 42)); ox = (R.rnd() - 0.5) * 14 * glitch; }
    ctx.save();
    ctx.translate(W / 2 + ox, 168); ctx.scale(scale, scale);
    ctx.font = 'bold 88px Arial';
    ctx.fillStyle = col;
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
    ctx.fillText(txt, 0, 0);
    ctx.font = 'bold 20px Arial'; ctx.fillStyle = '#777168'; ctx.shadowBlur = 0;
    ctx.fillText('UNTIL 6:00 AM', 0, 34);
    ctx.restore();
    ctx.restore();
  }
  function interpTimer(timer, t) {
    if (!timer) return 0;
    if (t <= timer[0][0]) return timer[0][1];
    for (let i = 0; i < timer.length - 1; i++) {
      const a = timer[i], b = timer[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], easeIO((t - a[0]) / (b[0] - a[0])));
    }
    return timer[timer.length - 1][1];
  }
  function fmtTimer(secs, glitched, rnd) {
    if (glitched) {
      const r = rnd();
      return r < 0.12 ? '6?:??:??' : r < 0.2 ? '--:--:--' : '00:00:00';
    }
    const s = Math.max(0, Math.round(secs));
    const hh = String(Math.floor(s / 3600)).padStart(2, '0');
    const mm = String(Math.floor(s / 60) % 60).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  function fxParam(cfg, type, t) {
    for (const f of cfg.fx || []) if (f[2] === type && t >= f[0] && t <= f[0] + f[1]) return clamp((t - f[0]) / f[1], 0, 1);
    return 0;
  }

  function drawTitle(ctx, t, cfg) {
    const inP = clamp(t / 0.35, 0, 1), outP = clamp((t - 2.6) / 0.9, 0, 1);
    const a = inP * (1 - outP);
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(3,4,7,0.9)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d93434'; ctx.font = 'bold 22px Arial';
    ctx.fillText('S E C U R I T Y   O F F I C E   B - 2', W / 2, 480);
    ctx.fillStyle = '#ece7d8'; ctx.font = 'bold 96px Arial';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 20;
    ctx.fillText(cfg.title, W / 2, 610);
    ctx.font = 'bold 34px Arial'; ctx.fillStyle = '#b9b3a2'; ctx.shadowBlur = 0;
    ctx.fillText(cfg.ep, W / 2, 682);
    ctx.font = '18px Arial'; ctx.fillStyle = '#777168';
    ctx.fillText('SHIFT: 12 AM \u2013 6 AM', W / 2, 760);
    ctx.restore();
  }

  function drawRule(ctx, t, r, cfg) {
    const tin = clamp((t - r.t) / 0.45, 0, 1), tout = clamp((t - (r.t + 4.4)) / 0.55, 0, 1);
    const a = easeO(tin) * (1 - tout);
    if (a <= 0.01) return;
    const slide = (1 - easeO(tin)) * -90;
    ctx.save();
    ctx.globalAlpha = a;
    const y = 880;
    ctx.fillStyle = 'rgba(5,7,10,0.82)';
    ctx.fillRect(0, y - 58, W, 96);
    ctx.fillStyle = '#d93434';
    ctx.fillRect(0, y - 58, 7, 96);
    ctx.font = 'bold 30px Arial'; ctx.textAlign = 'left';
    const n = Math.floor((t - r.t) / 0.028);
    ctx.fillStyle = '#ece7d8';
    ctx.fillText(r.txt.slice(0, n), 36 + slide, y + 2);
    ctx.restore();
  }

  function drawChoice(ctx, t, c) {
    const p = clamp((t - c.t) / 0.55, 0, 1);
    if (p <= 0) return;
    const e = easeO(p);
    ctx.save();
    ctx.globalAlpha = e * 0.62; ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = e;
    const py = 470 + (1 - e) * 40;
    ctx.strokeStyle = '#d93434'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(5,7,11,0.94)';
    ctx.beginPath(); ctx.roundRect(70, py, W - 140, 300, 10); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d93434'; ctx.font = 'bold 21px Arial';
    ctx.fillText('M A K E   Y O U R   C H O I C E', W / 2, py + 52);
    ctx.font = 'bold 33px Arial';
    const blink = Math.sin(t * 5) > 0 ? '\u258c' : ' ';
    ctx.fillStyle = '#ece7d8';
    ctx.fillText('A:  ' + c.a + blink, W / 2, py + 140);
    ctx.fillStyle = '#ece7d8';
    ctx.fillText('B:  ' + c.b, W / 2, py + 218);
    ctx.restore();
  }

  function drawDust(ctx, st, t, p) {
    const rnd = mulberry32(Math.floor(t * 30) * 31 + 7);
    ctx.save();
    const bx = st.x, by = st.y - 120;
    for (let i = 0; i < 70; i++) {
      const ox = (rnd() - 0.5) * 90, oy = -rnd() * 230;
      const d = p * (180 + rnd() * 320);
      ctx.fillStyle = `rgba(210,190,150,${0.5 * (1 - p)})`;
      ctx.fillRect(bx + ox + (rnd() - 0.3) * d, by + oy - d * 0.7, 3.2, 3.2);
    }
    ctx.restore();
  }

  const API = { renderFrame, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.__NS = API;
    const cfg = window.__NIGHT__;
    const cv = document.getElementById('c');
    const ctx = cv.getContext('2d');
    const audio = window.__417audio;
    let t0 = null;
    function loop(ts) {
      if (t0 == null) t0 = ts;
      const t = (ts - t0) / 1000;
      renderFrame(ctx, t % (cfg.dur || 75), cfg);
      if (t > (cfg.dur || 75)) { t0 = ts; if (audio && audio.playing) audio.restart(cfg); }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    const btn = document.getElementById('btn');
    if (btn && audio) btn.addEventListener('click', () => {
      if (audio.playing) { audio.stop(); btn.textContent = '\u25b6 PLAY AUDIO'; }
      else { audio.start(cfg); btn.textContent = '\u23f9 STOP AUDIO'; }
    });
  }
})();
