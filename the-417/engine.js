'use strict';
// THE 4:17 — a 10-minute no-dialogue stickman film. Side-view subway car, articulated rigs,
// camera cuts, watch-lore UI, intercom rule cards, analog-horror FX.
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeIO = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const easeO = p => 1 - Math.pow(1 - p, 3);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ── world: one subway car, side view ──
  const FLOOR = 880, CEIL = 150, CAR0 = 0, CAR1 = 2400, CAB = 2400; // cab begins at right end
  const winY0 = 300, winY1 = 520, winW = 330, winGap = 480, win0 = 250;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle'];
  const P = {
    sit: { lean: 0.06, headTilt: 0.04, headTurn: 0, crouch: 0, Ls: 18, Le: 68, Rs: 14, Re: 72, Lh: 96, Lk: -88, Rh: 84, Rk: -92, phase: 0, cycle: 0 },
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 55, Rs: 20, Re: 55, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    pointL: { lean: 0.1, headTilt: 0.04, headTurn: -0.4, crouch: 0, Ls: -84, Le: -8, Rs: 8, Re: 8, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    bang: { lean: 0.1, headTilt: 0, headTurn: 0.3, crouch: 0, Ls: 8, Le: 8, Rs: 118, Re: 26, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 132, Le: -58, Rs: 140, Re: -62, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -44, Le: -24, Rs: 44, Re: 24, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach: { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    offer: { lean: 0.18, headTilt: 0.06, headTurn: 0.2, crouch: 0.08, Ls: -10, Le: 10, Rs: 96, Re: -18, Lh: -8, Lk: 10, Rh: 8, Rk: -10, phase: 0, cycle: 0 },
    wrist: { lean: 0, headTilt: 0.18, headTurn: 0.1, crouch: 0, Ls: 24, Le: 118, Rs: 8, Re: 10, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    brace: { lean: 0.12, headTilt: 0.1, headTurn: 0.2, crouch: 0.2, Ls: 40, Le: -84, Rs: 50, Re: -90, Lh: -12, Lk: 18, Rh: 12, Rk: -18, phase: 0, cycle: 0 },
    frozen: { lean: 0.26, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 74, Le: -30, Rs: 96, Re: -10, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
    driverIdle: { lean: 0.02, headTilt: 0, headTurn: 0, crouch: 0, Ls: -8, Le: 10, Rs: 8, Re: 10, Lh: -3, Lk: 3, Rh: 3, Rk: -3, phase: 0, cycle: 0 },
    driverHand: { lean: 0.04, headTilt: 0.1, headTurn: 0, crouch: 0, Ls: -8, Le: 10, Rs: -84, Re: -12, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    kneel: { lean: 0.14, headTilt: 0.24, headTurn: -0.2, crouch: 0.5, Ls: -14, Le: 8, Rs: 10, Re: 8, Lh: -30, Lk: 80, Rh: 6, Rk: -10, phase: 0, cycle: 0 },
    push: { lean: 0.3, headTilt: -0.06, headTurn: 0.25, crouch: 0.12, Ls: 72, Le: -4, Rs: 90, Re: -2, Lh: -16, Lk: 22, Rh: 12, Rk: -14, phase: 0, cycle: 0 },
  };

  function poseAt(kfs, t) {
    if (!kfs || !kfs.length) return { ...P.idle };
    const norm = k => { const o = { ...P[k[1]] }; if (k[2]) for (const key of Object.keys(k[2])) o[key] = k[2][key]; return o; };
    if (t <= kfs[0][0]) return norm(kfs[0]);
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const p = easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
        const pa = norm(a), pb = norm(b), o = {};
        for (const k of POSE_KEYS) o[k] = lerp(pa[k] != null ? pa[k] : P.idle[k], pb[k] != null ? pb[k] : P.idle[k], p);
        return o;
      }
    }
    return norm(kfs[kfs.length - 1]);
  }
  function kfVal(kfs, t, base) {
    if (kfs == null) return base;
    if (typeof kfs === 'number') return kfs;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1)));
    }
    return kfs[kfs.length - 1][1];
  }
  function kfValLin(kfs, t, base) { // linear interpolation - no ice drift
    if (kfs == null) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
    }
    return kfs[kfs.length - 1][1];
  }
  function stepVal(kfs, t, base) { // hard cuts, no interpolation
    if (kfs == null) return base;
    let v = base;
    for (const k of kfs) if (t >= k[0]) v = k[1];
    return v;
  }

  // ── stickman ──
  function drawStick(ctx, st, pal, t, seed, watch) {
    if ((st.visible != null ? st.visible : 1) <= 0.01) return null;
    const x = st.x, y = st.y, h = st.h || 300;
    const s = h / 300;
    const pose = st.pose || P.idle;
    const speed = Math.abs(st.speed || 0);
    const ph = pose.cycle ? (st.dist || 0) * (pose.cycle > 8 ? 0.02 : 0.023) + (seed || 0) : 0;
    let Ls = pose.Ls, Le = pose.Le, Rs = pose.Rs, Re = pose.Re, Lh = pose.Lh, Lk = pose.Lk, Rh = pose.Rh, Rk = pose.Rk;
    if (pose.cycle) {
      const isRun = pose.cycle > 8;
      const swing = isRun ? 42 : 26;
      Ls += Math.sin(ph) * swing; Le += Math.max(0, -Math.sin(ph)) * 40;
      Rs += Math.sin(ph + Math.PI) * swing; Re += Math.max(0, -Math.sin(ph + Math.PI)) * 40;
      Lh += Math.sin(ph + Math.PI) * (isRun ? 46 : 26); Lk += Math.max(0, Math.sin(ph + Math.PI)) * (isRun ? 60 : 24);
      Rh += Math.sin(ph) * (isRun ? 46 : 26); Rk += Math.max(0, Math.sin(ph)) * (isRun ? 60 : 24);
    }
    const cr = 1 - 0.4 * pose.crouch;
    const hipY = -150 * s * cr, neckY = -268 * s * cr, headY = -300 * s * cr;
    const lw = 14 * s;
    ctx.save();
    ctx.globalAlpha = st.visible != null ? st.visible : 1;
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = 20; }
    ctx.translate(x, y + (pose.cycle ? Math.abs(Math.sin(ph)) * -8 * s * clamp(speed / 120, 0, 1) : 0));
    ctx.rotate(pose.lean);
    ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // legs
    ctx.lineWidth = lw;
    const hipW = 12 * s;
    function seg(ax, ay, a1, l1, a2, l2) {
      const A1 = a1 * RAD, A2 = (a1 + a2) * RAD;
      const bx = ax + Math.sin(A1) * l1, by = ay + Math.cos(A1) * l1;
      const cx2 = bx + Math.sin(A2) * l2, cy2 = by + Math.cos(A2) * l2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx2, cy2); ctx.stroke();
      return [cx2, cy2];
    }
    const legL = 80 * s * cr, legS = 76 * s * cr;
    seg(-hipW, hipY, Lh, legL, Lk, legS);
    const footR = seg(hipW, hipY, Rh, legL, Rk, legS);
    // spine
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
    // arms
    const shW = 20 * s;
    let handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    let handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    // head
    ctx.save();
    ctx.translate(pose.headTurn * 10 * s, headY);
    ctx.rotate(pose.headTilt * 0.8 + pose.headTurn * 0.06);
    ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, 0, 32 * s, 0, TAU); ctx.fill();
    if (pal.face === 'girl') { // hair strokes
      ctx.lineWidth = 5 * s;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 9 * s, -26 * s); ctx.quadraticCurveTo(i * 13 * s, -8 * s, i * 11 * s, 26 * s); ctx.stroke(); }
    }
    if (pal.face === 'white') {
      ctx.fillStyle = '#0c0e12';
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // digital watch on left wrist
    if (watch && handL) {
      ctx.fillStyle = '#111418';
      ctx.beginPath(); ctx.roundRect(handL[0] - 11 * s, handL[1] - 15 * s, 22 * s, 30 * s, 6 * s); ctx.fill();
      ctx.fillStyle = pal.watchCol || '#59d97b';
      ctx.fillRect(handL[0] - 8 * s, handL[1] - 10 * s, 16 * s, 18 * s);
    }
    ctx.restore();
    return { handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]], head: [x + pose.headTurn * 10 * s, y + headY], footR: [x + footR[0], y] };
  }

  // ── scene ──
  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    const toS = wx => (wx - cam.cx) * cam.z + W / 2;
    const toY = wy => (wy - 560) * cam.z + H / 2 + 40;
    // tunnel backdrop
    ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
    const moving = R.trainMoving;
    // outside band (between wall top and floor, seen through windows)
    // car body
    const bx0 = toS(CAR0), bx1 = toS(CAR1), ty = toY(CEIL), fy = toY(FLOOR);
    ctx.fillStyle = '#171b22';
    ctx.fillRect(bx0, ty, bx1 - bx0, fy - ty);
    // wall panel lines
    ctx.strokeStyle = '#10141a'; ctx.lineWidth = 3;
    for (let wx = 300; wx < CAR1; wx += 480) { const sx = toS(wx); ctx.beginPath(); ctx.moveTo(sx, ty); ctx.lineTo(sx, fy); ctx.stroke(); }
    // stripe
    ctx.fillStyle = '#223047';
    ctx.fillRect(bx0, toY(560), bx1 - bx0, 26 * cam.z);
    // windows + outside
    for (let wx = win0; wx < CAR1 - 60; wx += winGap) {
      const x0 = toS(wx), x1 = toS(wx + winW), y0 = toY(winY0), y1 = toY(winY1);
      if (x1 < -40 || x0 > W + 40) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
      ctx.fillStyle = '#03040a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (moving > 0.01) {
        const rnd = mulberry32(9);
        for (let i = 0; i < 22; i++) {
          const ly = y0 + rnd() * (y1 - y0);
          const per = 2600 + rnd() * 1600;
          const lx = x0 - 200 + ((t * (900 + rnd() * 700) + rnd() * per) % per);
          if (lx > x1 + 80) continue;
          ctx.strokeStyle = `rgba(190,200,220,${(0.06 + 0.34 * moving) * clamp(1 - (x1 + 80 - lx) / 300, 0.2, 1)})`;
          ctx.lineWidth = 2.5 + rnd() * 4;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 90 * moving, ly + 3); ctx.stroke();
        }
      }
      if (R.otherTrain > 0.01) {
        const oy0 = y0 + (y1 - y0) * 0.18, oy1 = y1;
        ctx.fillStyle = '#0b0e14';
        ctx.fillRect(x0 - 10, oy0, (x1 - x0) + 20, oy1 - oy0);
        ctx.strokeStyle = '#1d232e'; ctx.lineWidth = 3;
        ctx.strokeRect(x0 - 10, oy0, (x1 - x0) + 20, oy1 - oy0);
        ctx.fillStyle = '#10141c';
        ctx.fillRect(x0 + 14, oy0 + 16, (x1 - x0) - 28, (oy1 - oy0) * 0.52);
        for (let i = 0; i < 3; i++) {
          const fx = x0 + (x1 - x0) * (0.22 + i * 0.28);
          ctx.fillStyle = 'rgba(220,210,180,0.85)';
          ctx.beginPath(); ctx.arc(fx, oy0 + (oy1 - oy0) * 0.42, 9 * cam.z + 4, 0, TAU); ctx.fill();
          ctx.fillStyle = '#04050a';
          ctx.beginPath(); ctx.arc(fx, oy0 + (oy1 - oy0) * 0.42, 3.4 * cam.z + 1.5, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
      ctx.strokeStyle = '#2c333d'; ctx.lineWidth = 5 * cam.z + 1;
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
    // ceiling lights
    for (let wx = 220; wx < CAR1; wx += 480) {
      const x0 = toS(wx), x1 = toS(wx + 260), y0 = toY(190);
      ctx.save();
      ctx.globalAlpha = clamp(R.flick, 0, 1);
      ctx.fillStyle = '#fff4d8';
      ctx.shadowColor = '#ffefb0'; ctx.shadowBlur = 46 * cam.z * R.flick;
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, 16 * cam.z, 8); ctx.fill();
      ctx.restore();
    }
    // benches
    ctx.fillStyle = '#10141a';
    for (let wx = 120; wx < CAR1 - 100; wx += 480) {
      const x0 = toS(wx), y0 = toY(700), x1 = toS(wx + 360);
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, (toY(FLOOR) - y0), 10 * cam.z); ctx.fill();
      ctx.strokeStyle = '#1b222c'; ctx.lineWidth = 3; ctx.stroke();
    }
    // doors
    for (const dx of [60, CAR1 - 400]) {
      const x0 = toS(dx), x1 = toS(dx + 340), y0 = toY(220), y1 = toY(FLOOR);
      ctx.fillStyle = '#12161d'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = '#242b36'; ctx.lineWidth = 4;
      const gap = x0 + (x1 - x0) / 2 + (R.doorOpen || 0) * (x1 - x0) * 0.4;
      ctx.strokeRect(x0, y0, gap - x0, y1 - y0); ctx.strokeRect(gap, y0, x1 - gap, y1 - y0);
      if (R.doorOpen > 0.01) {
        ctx.save(); ctx.globalAlpha = R.doorOpen;
        ctx.fillStyle = '#fdf8ec';
        ctx.fillRect(gap - (x1 - x0) * 0.4 * R.doorOpen, y0, (x1 - x0) * 0.8 * R.doorOpen, y1 - y0);
        ctx.restore();
      }
      ctx.fillStyle = '#3d4550';
      ctx.beginPath(); ctx.arc(toS(dx + 300), toY(560), 6 * cam.z, 0, TAU); ctx.fill();
    }
    // intercom box
    const ix = toS(1200), iy = toY(250);
    ctx.fillStyle = '#0c0f14'; ctx.beginPath(); ctx.roundRect(ix - 26, iy - 20, 52, 40, 6); ctx.fill();
    ctx.strokeStyle = '#2c333d'; ctx.stroke();
    if (R.intercom > 0.01) {
      ctx.save(); ctx.globalAlpha = R.intercom;
      ctx.fillStyle = '#d93434';
      ctx.beginPath(); ctx.arc(ix, iy, 6 + 2 * Math.sin(t * 20), 0, TAU); ctx.fill();
      ctx.restore();
    }
    // cab door frame (right end)
    const cx0 = toS(CAB - 30), cy0 = toY(220);
    ctx.fillStyle = '#0d1016'; ctx.fillRect(cx0, cy0, toS(CAB + 500) - cx0, toY(FLOOR) - cy0);
    ctx.strokeStyle = '#232a34'; ctx.strokeRect(cx0, cy0, 120 * cam.z, toY(FLOOR) - cy0);
    // watch wall in cab
    if (R.cabView > 0.01) {
      ctx.save(); ctx.globalAlpha = R.cabView;
      const wallX = toS(CAB + 120), wallY = toY(380);
      for (let i = 0; i < 99; i++) {
        const gx = wallX + (i % 11) * 46 * cam.z, gy = wallY + Math.floor(i / 11) * 62 * cam.z;
        ctx.fillStyle = i === 98 ? '#1a1f28' : '#0a0d12';
        ctx.beginPath(); ctx.roundRect(gx, gy, 30 * cam.z, 44 * cam.z, 6); ctx.fill();
        ctx.fillStyle = i === 98 ? '#59d97b' : '#3a4150';
        ctx.fillRect(gx + 5 * cam.z, gy + 10 * cam.z, 20 * cam.z, 20 * cam.z);
      }
      ctx.restore();
    }
    // gray passengers (seated / standing)
    for (const g of S.grays) {
      if (g.hide && t >= g.hide) continue;
      const standing = g.stand && t >= g.stand;
      const gk = { x: toS(g.x), y: toY(standing ? FLOOR : FLOOR - 55) };
      const st = { x: 0, y: 0, h: 280 * cam.z, visible: 1, pose: P.sit };
      if (standing) { st.pose = P.idle; }
      if (g.turnAt && t >= g.turnAt && !standing) { st.pose = { ...P.sit, headTurn: 1.2 }; }
      ctx.save(); ctx.translate(gk.x, gk.y); ctx.translate(-gk.x, -gk.y);
      const pal = (g.wake && t >= g.wake) ? PAL.girl : PAL.gray;
      drawStick(ctx, { ...st, x: gk.x, y: gk.y }, pal, t, g.x, false);
      // frozen watch
      if (st.pose === P.sit || g.stand) {
        const wxp = gk.x - 14 * cam.z, wyp = gk.y - 120 * cam.z;
        ctx.fillStyle = '#111418'; ctx.beginPath(); ctx.roundRect(wxp, wyp, 18 * cam.z, 26 * cam.z, 4); ctx.fill();
        ctx.fillStyle = '#3a4150'; ctx.fillRect(wxp + 3 * cam.z, wyp + 5 * cam.z, 12 * cam.z, 14 * cam.z);
      }
      ctx.restore();
    }
    // characters
    const order = ['driver', 'girl', 'you'];
    for (const name of order) {
      if (R.skipYou && name === 'you') continue;
      if (R.onlyYou && name !== 'you') continue;
      const c = S._chars[name];
      if (!c) continue;
      const st = {
        x: toS(c.x), y: toY(c.y || FLOOR), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose,
        dist: c.x - c.x0, speed: (c.speed || 0) * cam.z,
      };
      let pal = PAL[name];
      if (c.gray != null && c.gray > 0.01) {
        pal = { line: blendHex(PAL[name].line, '#4a5058', c.gray), face: c.gray > 0.5 ? 'none' : PAL[name].face };
      }
      const info = drawStick(ctx, st, pal, t, name.length * 7.3, name === 'you' && c.watch !== false);
      if (name === 'you' && info) R.youInfo = info;
    }
    // dropped watch on driver palm
    if (R.watchOnPalm > 0.01) {
      const drv = S.chars.driver;
      const px = toS(drv.x - 60), py = toY(drv.y || FLOOR) - 260 * cam.z * 1.3;
      ctx.save(); ctx.globalAlpha = R.watchOnPalm;
      ctx.fillStyle = '#111418'; ctx.beginPath(); ctx.roundRect(px - 30, py - 40, 60, 84, 12); ctx.fill();
      ctx.fillStyle = '#59d97b'; ctx.fillRect(px - 22, py - 28, 44, 54);
      ctx.fillStyle = '#04140a';
      ctx.font = `bold ${Math.round(30 * cam.z + 8)}px Arial`; ctx.textAlign = 'center';
      const disp = R.palmTime;
      ctx.fillText(disp, px, py + 6);
      ctx.restore();
    }
    return { toS, toY };
  }

  const PAL = {
    you: { line: '#f2f2f0', face: 'white', watchCol: '#59d97b' },
    girl: { line: '#e8e8f0', face: 'girl' },
    gray: { line: '#4a5058', face: 'none' },
    driver: { line: '#05070b', face: 'none', shadow: '#46566e' },
  };
  function blendHex(a, b, p) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    return '#' + [16, 8, 0].map(sh => Math.round(lerp(pa >> sh & 255, pb >> sh & 255, p)).toString(16).padStart(2, '0')).join('');
  }

  // ── overlays / UI ──
  function fmtWatch(secs) {
    const total = Math.max(0, Math.floor(secs));
    const hh = 16, mm = Math.floor(total / 60) % 60, ss = total % 60;
    return `4:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = { flick: 0.8 + 0.2 * Math.sin(t * 7.7) * Math.sin(t * 2.9), trainMoving: stepVal(S.trainMoving, t, 1), otherTrain: 0, doorOpen: 0, cabView: 0, intercom: 0, watchOnPalm: 0 };
    // camera cuts (optionally slow pan within a shot)
    let cam = { cx: 1200, z: 1 };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z };
    }
    R.cam = cam;
    // fx
    let shake = 0, flash = 0, dark = 0, strobe = 0, glitch = 0, freezeAll = 0;
    for (const f of S.fx || []) {
      if (t < f.t || t > f.t + (f.d || 0.01)) continue;
      const p = clamp((t - f.t) / Math.max(1e-6, f.d || 0.01), 0, 1);
      if (f.type === 'shake') shake = Math.max(shake, (f.amp || 14) * (1 - p));
      if (f.type === 'flash') flash = Math.max(flash, (f.a || 1) * (1 - p));
      if (f.type === 'lightsOut') dark = Math.max(dark, f.a != null ? f.a : 0.92);
      if (f.type === 'strobe') strobe = Math.max(strobe, 1);
      if (f.type === 'glitch') glitch = Math.max(glitch, 1 - p * 0.4);
      if (f.type === 'freeze') freezeAll = Math.max(freezeAll, 1);
      if (f.type === 'whiteout') flash = Math.max(flash, f.a != null ? f.a : 1);
      if (f.type === 'otherTrain') R.otherTrain = Math.max(R.otherTrain, 1);
      if (f.type === 'doorOpen') R.doorOpen = Math.max(R.doorOpen, 1);
      if (f.type === 'cabView') R.cabView = Math.max(R.cabView, 1);
      if (f.type === 'watchOnPalm') R.watchOnPalm = Math.max(R.watchOnPalm, 1);
      if (f.type === 'flicker') R.flick = Math.min(R.flick, 0.25 + 0.75 * Math.abs(Math.sin(t * 30)));
    }
    R.strobe = strobe;
    // watch time
    let wsecs = kfVal(S.watch, t, 243 * 60);
    for (const fz of S.frozen || []) if (t >= fz.t0 && t < fz.t1) wsecs = fz.val;
    R.watchTime = wsecs;
    R.palmTime = R.watchOnPalm ? (t >= (S.backwardsAt || 1e9) ? fmtWatch(wsecs - Math.floor((t - S.backwardsAt) * 3)) : fmtWatch(wsecs)) : '';

    // intercom state
    for (const v of S.intercom || []) {
      if (t >= v.t && t < v.t + v.d) { R.intercom = 1; R.intercomLine = v; break; }
    }

    // grays state
    const grays = [];
    for (const g of S.grayDefs) grays.push(g);

    // characters
    const chars = {};
    for (const name of ['you', 'girl', 'driver']) {
      const c = S.chars[name];
      if (!c) continue;
      const pose = poseAt(c.kfs, t);
      const x = kfValLin(c.xk, t, c.x);
      const visible = kfVal(c.vis, t, c.visible != null ? c.visible : 1);
      let col = null;
      if (freezeAll > 0 && name !== 'you') col = 1;
      let speed = 0;
      if (c.xk && c.xk.length > 1) {
        const xa = kfValLin(c.xk, t - 0.15, c.x), xb = kfValLin(c.xk, t + 0.15, c.x);
        speed = (xb - xa) / 0.3;
      }
      const x0 = c.xk && c.xk.length ? c.xk[0][1] : c.x;
      chars[name] = { x, x0, speed, y: c.y, h: c.h, visible, pose, gray: col };
    }
    // girl graying at grab
    if (S.girlGrabAt && t >= S.girlGrabAt) {
      const p = clamp((t - S.girlGrabAt) / 1.2, 0, 1);
      if (t < (S.girlWakeAt || Infinity)) chars.girl.pose = p >= 1 ? P.frozen : chars.girl.pose;
      chars.girl.gray = p;
    }
    if (S.girlWakeAt && t >= S.girlWakeAt) {
      chars.girl.gray = clamp(1 - (t - S.girlWakeAt) / 1.5, 0, 1);
    }
    S.grays = grays;
    S._chars = chars;

    // ── draw ──
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
    if (freezeAll > 0.01) {
      ctx.save();
      ctx.filter = 'grayscale(1) brightness(0.72)';
      R.skipYou = true;
      drawWorld(ctx, t, S, R);
      ctx.restore();
      R.onlyYou = true;
      drawWorld(ctx, t, S, R);
      R.onlyYou = false;
    } else {
      drawWorld(ctx, t, S, R);
    }
    ctx.restore();

    // darkness (lights out): keep watch glow at YOU's wrist
    if (dark > 0.01) {
      ctx.fillStyle = `rgba(2,3,6,${dark})`;
      ctx.fillRect(0, 0, W, H);
      const info = R.youInfo;
      if (info && S._chars.you.visible > 0.5) {
        const g = ctx.createRadialGradient(info.handL[0], info.handL[1], 4, info.handL[0], info.handL[1], 190);
        g.addColorStop(0, 'rgba(120,230,150,0.5)'); g.addColorStop(1, 'rgba(120,230,150,0)');
        ctx.fillStyle = g;
        ctx.fillRect(info.handL[0] - 200, info.handL[1] - 200, 400, 400);
      }
    }
    if (strobe > 0.01) {
      ctx.fillStyle = Math.sin(t * 30) > 0 ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, 0, W, H);
    }
    if (freezeAll > 0.01) {
      ctx.fillStyle = `rgba(220,225,235,${0.06 * freezeAll})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

    // ── watch cutaway shots ──
    for (const wc of S.watchCuts || []) {
      if (t < wc.t || t > wc.t + wc.d) continue;
      const a = clamp((t - wc.t) / 0.3, 0, 1) * clamp((wc.t + wc.d - t) / 0.3, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,4,7,0.94)'; ctx.fillRect(0, 0, W, H);
      const wx = W / 2, wy = H / 2;
      ctx.fillStyle = '#191d24'; ctx.beginPath(); ctx.roundRect(wx - 240, wy - 330, 480, 660, 90); ctx.fill();
      ctx.strokeStyle = '#2c333d'; ctx.lineWidth = 8; ctx.stroke();
      ctx.fillStyle = '#0a2413'; ctx.beginPath(); ctx.roundRect(wx - 180, wy - 150, 360, 210, 14); ctx.fill();
      ctx.strokeStyle = '#59d97b33'; ctx.lineWidth = 2; ctx.stroke();
      const raw = wc.backwards ? 1020 - Math.max(0, (t - wc.t) * 2) : (wc.val != null ? wc.val : R.watchTime);
      const secs = Math.floor(raw);
      const blink = (t % 1) < 0.5 || wc.noBlink;
      const txt = `4:${String(Math.floor(secs / 60) % 60).padStart(2, '0')}` + (blink ? ':' : ' ') + String(secs % 60).padStart(2, '0');
      ctx.fillStyle = '#59d97b';
      ctx.font = 'bold 120px Arial'; ctx.textAlign = 'center';
      ctx.shadowColor = '#59d97b'; ctx.shadowBlur = 30;
      ctx.fillText(txt, wx, wy - 10);
      ctx.shadowBlur = 0;
      ctx.font = 'bold 26px Arial';
      ctx.fillStyle = '#59d97b88';
      ctx.fillText(wc.label || 'WRIST — RUNNING', wx, wy + 96);
      ctx.restore();
    }

    // ── intercom text ──
    if (R.intercomLine) {
      const v = R.intercomLine;
      const a = clamp((t - v.t) / 0.25, 0, 1) * clamp((v.t + v.d - t) / 0.4, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,4,7,0.85)'; ctx.fillRect(0, H * 0.36, W, H * 0.26);
      ctx.fillStyle = '#d93434'; ctx.fillRect(0, H * 0.36, 10, H * 0.26);
      ctx.textAlign = 'center';
      const lines = v.lines;
      let yy = H * 0.36 + 84;
      lines.forEach((ln, i) => {
        const lt = (t - v.t) - i * 0.9;
        const n = Math.floor(Math.max(0, lt) / 0.03);
        if (n <= 0) return;
        ctx.fillStyle = '#ece7d8';
        ctx.font = 'bold 58px Arial';
        ctx.fillText(ln.slice(0, n), W / 2 + (glitch > 0.01 ? (rnd() - 0.5) * 10 : 0), yy + i * 86);
      });
      ctx.restore();
    }

    // ── rule cards ──
    for (const r of S.rules || []) {
      const tin = clamp((t - r.t) / 0.5, 0, 1), tout = clamp((t - (r.t + (r.d || 5))) / 0.5, 0, 1);
      const a = easeO(tin) * (1 - tout);
      if (a <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      const y = H * 0.8;
      ctx.fillStyle = 'rgba(4,6,9,0.9)'; ctx.fillRect(0, y - 66, W, 104);
      ctx.fillStyle = '#d93434'; ctx.fillRect(0, y - 66, 12, 104);
      ctx.font = 'bold 46px Arial'; ctx.textAlign = 'left';
      const n = Math.floor((t - r.t) / 0.03);
      ctx.fillStyle = '#ece7d8';
      ctx.fillText(r.txt.slice(0, n), 52 + (1 - easeO(tin)) * -70, y + 4);
      ctx.restore();
    }

    // ── captions (no-dialogue story beats) ──
    for (const c of S.captions || []) {
      if (t < c.t || t > c.t + (c.d || 2.6)) continue;
      const a = clamp((t - c.t) / 0.25, 0, 1) * clamp((c.t + (c.d || 2.6) - t) / 0.4, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = 'italic bold 44px Arial';
      ctx.fillStyle = '#cfd4de';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 10;
      ctx.fillText(c.txt, W / 2, H * 0.15);
      ctx.restore();
    }

    // ── chapter cards ──
    for (const c of S.chapters || []) {
      const a = clamp((t - c.t) / 0.5, 0, 1) * clamp((c.t + 3.2 - t) / 0.7, 0, 1);
      if (a <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,4,7,0.96)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d93434'; ctx.font = 'bold 30px Arial';
      ctx.fillText('THE 4:17', W / 2, H / 2 - 70);
      ctx.fillStyle = '#ece7d8'; ctx.font = 'bold 92px Arial';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 24;
      ctx.fillText(c.txt, W / 2, H / 2 + 40);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#777168'; ctx.font = '24px Arial';
      ctx.fillText(c.sub || '', W / 2, H / 2 + 110);
      ctx.restore();
    }

    // ── analog overlay: scanlines, grain, vignette ──
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 1.6);
    if (glitch > 0.01) {
      for (let i = 0; i < 6; i++) {
        const y = rnd() * H, hh = 6 + rnd() * 22, dx = (rnd() - 0.5) * 60 * glitch;
        ctx.save(); ctx.globalAlpha = 0.5;
        ctx.drawImage(ctx.canvas, 0, y, W, hh, dx, y, W, hh);
        ctx.restore();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 160; i++) ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
    const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  const API = { renderFrame, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.__417FILM = API;
    const cv = document.getElementById('c');
    const ctx = cv.getContext('2d');
    const S = window.__STORY__;
    if (window.__RENDER__) {
      window.__renderFrame = tt => renderFrame(ctx, tt, S);
      window.__READY = true;
    } else {
      let t0 = null;
      function loop(ts) {
        if (t0 == null) t0 = ts;
        const t = ((ts - t0) / 1000) % S.duration;
        renderFrame(ctx, t, S);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    }
  }
})();
