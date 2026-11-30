'use strict';
// 12 AM — a stickman film demo rendered entirely in code. The 4:17-film grammar:
// one continuous world, a shot list that travels it, a leg-gait stick rig driven by
// xk/yk position keyframes, captions + chapter cards, FX, procedural everything.
// Deterministic: renderFrame(ctx, t, S) is a pure function of t and S.
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, RAD = Math.PI / 180;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function easeIO(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function smoother(p) { p = clamp(p, 0, 1); return p * p * p * (p * (p * 6 - 15) + 10); }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function kfVal(kfs, t, base) {
    if (!kfs || !kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1)));
    }
    return kfs[kfs.length - 1][1];
  }
  function kfValLin(kfs, t, base) {
    if (!kfs || !kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
    }
    return kfs[kfs.length - 1][1];
  }

  // ── rig ──
  const FLOOR = 880;
  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle'];
  const P = {
    idle:   { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    sit:    { lean: 0.06, headTilt: 0.02, headTurn: 0.1, crouch: 0.43, Ls: -8, Le: 14, Rs: 8, Re: 14, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    walk:   { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    walkBack: { lean: -0.02, headTilt: 0, headTurn: -0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run:    { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    creep:  { lean: 0.12, headTilt: 0.14, headTurn: 0.15, crouch: 0.14, Ls: -14, Le: 18, Rs: 14, Re: 18, Lh: -6, Lk: 8, Rh: 6, Rk: -8, phase: 1, cycle: 5.5 },
    shock:  { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back:   { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach:  { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press:  { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    stare:  { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    hide:   { lean: 0.1, headTilt: 0.35, headTurn: 0.2, crouch: 0.97, Ls: 20, Le: 55, Rs: 28, Re: 50, Lh: 10, Lk: -18, Rh: -8, Rk: 16, phase: 0, cycle: 0 },
    cower:  { lean: 0.08, headTilt: 0.3, headTurn: -0.2, crouch: 0.6, Ls: 30, Le: 60, Rs: 40, Re: 55, Lh: 12, Lk: -30, Rh: -14, Rk: 26, phase: 0, cycle: 0 },
    frozen: { lean: 0.2, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 28, Le: -92, Rs: 34, Re: -98, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
  };
  function poseAt(kfs, t) {
    if (!kfs || !kfs.length) return { ...P.idle };
    const norm = k => { const o = { ...P[k[1]] || {} }; if (k[2]) for (const key of Object.keys(k[2])) o[key] = k[2][key]; return o; };
    if (t <= kfs[0][0]) return norm(kfs[0]);
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const p = easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
        const pa = norm(a), pb = norm(b), o = {};
        for (const k of POSE_KEYS) {
          const va = pa[k] != null ? pa[k] : P.idle[k], vb = pb[k] != null ? pb[k] : P.idle[k];
          if (va == null && vb == null) continue;
          o[k] = va == null ? vb : vb == null ? va : lerp(va, vb, p);
        }
        return o;
      }
    }
    return norm(kfs[kfs.length - 1]);
  }

  const PAL = {
    line: '#e9edf2', skin: '#e9edf2', shadow: 'rgba(16,22,30,0.65)', blur: 18,
    cap: '#2c3a4e', capBand: '#c9a44a', badge: '#7d8a6a', torch: '#4a4f58',
  };
  const FIG_PAL = { line: '#0a0d14', shadow: 'rgba(0,0,0,0.8)', blur: 26, rim: '#46516b' };

  function drawStick(ctx, st, pal, t, seed) {
    if ((st.visible != null ? st.visible : 1) <= 0.01) return null;
    const x = st.x, y = st.y, h = st.h || 300;
    const s = h / 300;
    const pose = st.pose || P.idle;
    const speed = Math.abs(st.speed || 0);
    const bw = (st.build && st.build.w) || 1;
    const cyc = pose.cycle || (speed > 18 ? 5.5 : 0);
    const ph = cyc ? (st.dist || 0) * (cyc > 8 ? 0.075 : 0.055) + (seed || 0) : 0;
    let Ls = pose.Ls, Le = pose.Le, Rs = pose.Rs, Re = pose.Re, Lh = pose.Lh, Lk = pose.Lk, Rh = pose.Rh, Rk = pose.Rk;
    if (cyc) {
      const isRun = cyc > 8;
      const hip = isRun ? 30 : 24, kneeF = isRun ? 55 : 30, arm = isRun ? 14 : 12;
      const sL = Math.sin(ph), cL = Math.cos(ph);
      Lh += sL * hip; Lk += -8 - Math.max(0, cL) * kneeF;
      Rh += -sL * hip; Rk += -8 - Math.max(0, -cL) * kneeF;
      Ls += -sL * arm; Le += 10 + Math.max(0, -sL) * 16;
      Rs += sL * arm; Re += 10 + Math.max(0, sL) * 16;
    }
    const cr = 1 - 0.4 * pose.crouch;
    const hipY = -150 * s * cr, neckY = -268 * s * cr, headY = -300 * s * cr;
    const lw = 14 * s * bw;
    const bob = cyc ? Math.abs(Math.sin(ph)) * -4 * s * clamp(speed / 120, 0, 1) : 0;
    const lean = pose.lean || 0;
    ctx.save();
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 20; }
    ctx.translate(x, y + bob);
    ctx.rotate(lean);
    ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    if (pal.rim) { ctx.shadowColor = pal.rim; ctx.shadowBlur = 14; }
    const hipW = 12 * s * bw;
    function seg(ax, ay, a1, l1, a2, l2) {
      const A1 = a1 * RAD, A2 = (a1 + a2) * RAD;
      const bx = ax + Math.sin(A1) * l1, by = ay + Math.cos(A1) * l1;
      const cx2 = bx + Math.sin(A2) * l2, cy2 = by + Math.cos(A2) * l2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx2, cy2); ctx.stroke();
      return [cx2, cy2];
    }
    const legL = 80 * s * cr, legS = 76 * s * cr;
    seg(-hipW, hipY, Lh, legL, Lk, legS);
    seg(hipW, hipY, Rh, legL, Rk, legS);
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
    const shW = 20 * s * bw;
    if (st.acc && st.acc.includes('vest')) {
      ctx.fillStyle = '#55647d';
      ctx.beginPath();
      ctx.moveTo(-shW - 3 * s, neckY + 4 * s);
      ctx.lineTo(shW + 3 * s, neckY + 4 * s);
      ctx.lineTo(shW * 0.55 + 9 * s, hipY + 140 * s);
      ctx.lineTo(-shW * 0.55 - 9 * s, hipY + 140 * s);
      ctx.closePath(); ctx.fill();
    }
    if (st.acc && st.acc.includes('badge')) {
      ctx.fillStyle = pal.badge || '#6a7a5a';
      ctx.fillRect(6 * s, neckY + 30 * s, 13 * s, 9 * s);
    }
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    let torchPt = null, torchDir = 1;
    if (st.acc && st.acc.includes('torch')) {
      const tx = handR[0], ty = handR[1];
      torchDir = st.torchDir != null ? st.torchDir : 1;
      torchPt = [tx + torchDir * 16 * s, ty];
      ctx.strokeStyle = pal.torch || '#4a4f58'; ctx.lineWidth = 7 * s;
      ctx.beginPath(); ctx.moveTo(handR[0], handR[1]); ctx.lineTo(torchPt[0], torchPt[1]); ctx.stroke();
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath(); ctx.arc(torchPt[0], torchPt[1], 5.5 * s, 0, TAU); ctx.fill();
    }
    // exact screen position of the torch tip (lean rotation + step bob applied)
    const cl = Math.cos(lean), sl = Math.sin(lean);
    const tipW = torchPt
      ? [cl * torchPt[0] - sl * torchPt[1] + x, sl * torchPt[0] + cl * torchPt[1] + y + bob]
      : null;
    // head + cap
    const hr = 25 * s;
    ctx.fillStyle = pal.fill || pal.line;
    ctx.beginPath(); ctx.arc(0, headY, hr, 0, TAU); ctx.fill();
    if (pal.face) {
      ctx.strokeStyle = pal.line;
      ctx.fillStyle = pal.face;
      ctx.beginPath(); ctx.arc(0, headY, hr, 0, TAU); ctx.fill();
    }
    if (st.acc && st.acc.includes('cap')) {
      ctx.fillStyle = pal.cap || '#2c3a4e';
      ctx.beginPath();
      ctx.arc(0, headY - 2 * s, hr * 1.02, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(st.torchDir != null && st.torchDir < 0 ? -hr * 1.5 : -hr * 0.2, headY - hr * 0.92, hr * 1.5, 4.5 * s);
      ctx.fillStyle = pal.capBand || '#c9a44a';
      ctx.fillRect(-hr, headY - hr * 0.34, hr * 2, 3.6 * s);
    }
    ctx.restore();
    return { torchPt, torchDir, s, tipW };
  }

  // ── world ──
  const DESK = { x0: 300, x1: 650, top: 706 };
  const MON1 = { x: 420, y: 386, w: 150, h: 108 };
  const MON2 = { x: 602, y: 386, w: 150, h: 108 };
  const CLOCK = { x: 810, y: 300 };
  const EXIT_DOOR = { x0: 2210, x1: 2320, top: 470 };
  const FLUORS = [{ x: 1210, hw: 120 }, { x: 1800, hw: 120 }];
  const CAUTION = 2010;

  function toX(wx, cam) { return (wx - cam.cx) * cam.z + W / 2; }
  function toY(wy, cam) { return FLOOR - (FLOOR - wy) * cam.z + (1 - cam.z) * 0; }

  function drawRoom(ctx, x0, x1, cam, tone, tone2, ceilY) {
    const a = toX(x0, cam), b = toX(x1, cam);
    const ct = toY(ceilY == null ? 235 : ceilY, cam), fl = toY(FLOOR, cam);
    ctx.fillStyle = tone || '#262b33';
    ctx.fillRect(a, ct, b - a, fl - ct);
    ctx.fillStyle = tone2 || '#1d2229';
    ctx.fillRect(a, fl, b - a, H - fl);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a, fl); ctx.lineTo(b, fl); ctx.stroke();
  }

  function drawFluor(ctx, wx, hw, cam, on, flick) {
    if (on <= 0.02) return;
    const sx = toX(wx, cam), sy = toY(250, cam);
    const w = hw * 2 * cam.z;
    ctx.fillStyle = '#3a414b';
    ctx.fillRect(sx - w / 2, sy - 10 * cam.z, w, 16 * cam.z);
    const lit = on * flick;
    const g = ctx.createLinearGradient(0, sy, 0, toY(FLOOR, cam));
    g.addColorStop(0, `rgba(214,226,232,${0.16 * lit})`);
    g.addColorStop(1, 'rgba(214,226,232,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.7, sy + 6 * cam.z);
    ctx.lineTo(sx + w * 0.7, sy + 6 * cam.z);
    ctx.lineTo(sx + w * 1.9, toY(FLOOR, cam));
    ctx.lineTo(sx - w * 1.9, toY(FLOOR, cam));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(222,234,240,${0.85 * lit})`;
    ctx.fillRect(sx - w / 2 + 4, sy - 7 * cam.z, w - 8, 10 * cam.z);
  }

  function drawMonitors(ctx, t, cam, R, feedFn) {
    for (const m of [MON1, MON2]) {
      const sx = toX(m.x, cam), sy = toY(m.y, cam), w = m.w * cam.z, h = m.h * cam.z;
      ctx.fillStyle = '#151a20';
      ctx.fillRect(sx - 6, sy - 6, w + 12, h + 12);
      const rnd = mulberry32(Math.floor(t * 30) * 977 + (m === MON1 ? 3 : 91));
      const on = R.blink > 0.5 ? 0 : 1;
      ctx.fillStyle = on ? '#0d141a' : '#050608';
      ctx.fillRect(sx, sy, w, h);
      if (on) {
        if (feedFn) feedFn(ctx, sx, sy, w, h, rnd, m === MON1);
        ctx.fillStyle = 'rgba(190,208,220,0.10)';
        for (let i = 0; i < 34; i++) ctx.fillRect(sx, sy + rnd() * h, w, 1.4);
        for (let i = 0; i < 14; i++) ctx.fillRect(sx + rnd() * w, sy + rnd() * h, 2.4, 2.4);
      }
    }
  }

  function feedScene(ctx, sx, sy, w, h, rnd, isFeed1) {
    ctx.fillStyle = '#101820';
    ctx.beginPath();
    ctx.moveTo(sx + w * 0.08, sy + h);
    ctx.lineTo(sx + w * 0.38, sy + h * 0.28);
    ctx.lineTo(sx + w * 0.62, sy + h * 0.28);
    ctx.lineTo(sx + w * 0.92, sy + h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(230,214,90,0.5)';
    ctx.fillRect(sx + w * 0.1, sy + h * 0.78, w * 0.8, 3);
    const fx = (isFeed1 ? R_().figA : R_().figB);
    if (fx > 0.01) {
      const fxx = sx + w * fx, fyy = sy + h * 0.86;
      ctx.strokeStyle = 'rgba(4,6,10,0.95)';
      ctx.lineWidth = Math.max(2, w * 0.035);
      ctx.lineCap = 'round';
      const hh = h * 0.5;
      ctx.beginPath(); ctx.moveTo(fxx, fyy - hh * 0.42); ctx.lineTo(fxx, fyy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fxx - w * 0.035, fyy - hh * 0.14); ctx.lineTo(fxx + w * 0.035, fyy - hh * 0.14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fxx, fyy - hh * 0.42); ctx.lineTo(fxx - w * 0.05, fyy - hh * 0.18); ctx.moveTo(fxx, fyy - hh * 0.42); ctx.lineTo(fxx + w * 0.05, fyy - hh * 0.18); ctx.stroke();
      ctx.beginPath(); ctx.arc(fxx, fyy - hh * 0.52, w * 0.035, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#dff2ff';
      ctx.shadowColor = '#9fd4ff'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(fxx - w * 0.012, fyy - hh * 0.53, Math.max(1.2, w * 0.007), 0, TAU);
      ctx.arc(fxx + w * 0.012, fyy - hh * 0.53, Math.max(1.2, w * 0.007), 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  let _R = null;
  function R_() { return _R || { figA: 0, figB: 0 }; }

  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    drawRoom(ctx, -200, 1120, cam, '#262b33', '#1d2229');
    drawRoom(ctx, 1120, 2600, cam, '#20242c', '#181c22');

    // booth wall seam + door frame between booth and corridor
    const seam = toX(1120, cam);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(seam, toY(235, cam)); ctx.lineTo(seam, toY(FLOOR, cam)); ctx.stroke();

    // caution line
    const cxl = toX(CAUTION, cam);
    ctx.fillStyle = 'rgba(222,196,74,0.75)';
    ctx.fillRect(cxl - 4 * cam.z, toY(FLOOR, cam) + 8, 9 * cam.z, 10 * cam.z);

    // exit door
    const dx0 = toX(EXIT_DOOR.x0, cam), dx1 = toX(EXIT_DOOR.x1, cam), dt = toY(EXIT_DOOR.top, cam), fl = toY(FLOOR, cam);
    ctx.fillStyle = R.exitOpen > 0.5 ? '#0a0c10' : '#33383f';
    ctx.fillRect(dx0, dt, dx1 - dx0, fl - dt);
    ctx.strokeStyle = '#11141a'; ctx.lineWidth = 4;
    ctx.strokeRect(dx0, dt, dx1 - dx0, fl - dt);
    ctx.fillStyle = '#1e4d2e';
    ctx.fillRect(dx0 - 14, dt - 64 * cam.z, dx1 - dx0 + 28, 44 * cam.z);
    ctx.fillStyle = '#a9e8b8';
    ctx.font = `bold ${26 * cam.z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('EXIT', (dx0 + dx1) / 2, dt - 30 * cam.z);

    // desk
    const d0 = toX(DESK.x0, cam), d1 = toX(DESK.x1, cam), dt2 = toY(DESK.top, cam);
    ctx.fillStyle = '#3d444f';
    ctx.fillRect(d0, dt2, d1 - d0, 14 * cam.z);
    ctx.fillStyle = '#2b313a';
    ctx.fillRect(d0 + 8, dt2, 16 * cam.z, toY(FLOOR, cam) - dt2);
    ctx.fillRect(d1 - 24, dt2, 16 * cam.z, toY(FLOOR, cam) - dt2);
    // mug
    ctx.fillStyle = '#7a4a3a';
    ctx.fillRect(toX(352, cam), dt2 - 20 * cam.z, 18 * cam.z, 20 * cam.z);
    // chair
    const ch = toX(500, cam);
    ctx.strokeStyle = '#22272f'; ctx.lineWidth = 7 * cam.z; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ch - 18 * cam.z, dt2 + 6 * cam.z); ctx.lineTo(ch - 18 * cam.z, toY(620, cam));
    ctx.moveTo(ch - 18 * cam.z, dt2 + 30 * cam.z); ctx.lineTo(ch + 22 * cam.z, dt2 + 30 * cam.z);
    ctx.moveTo(ch + 22 * cam.z, dt2 + 30 * cam.z); ctx.lineTo(ch + 22 * cam.z, toY(FLOOR, cam));
    ctx.stroke();

    drawMonitors(ctx, t, cam, R, feedScene);

    // wall clock
    const ks = toX(CLOCK.x, cam), ky = toY(CLOCK.y, cam), kr = 44 * cam.z;
    ctx.fillStyle = '#d8dcdf';
    ctx.beginPath(); ctx.arc(ks, ky, kr, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2f36'; ctx.lineWidth = 5 * cam.z; ctx.stroke();
    const mins = R.clock, ang = (mins / 60) * TAU - Math.PI / 2;
    ctx.strokeStyle = '#20242a'; ctx.lineWidth = 4 * cam.z;
    ctx.beginPath(); ctx.moveTo(ks, ky); ctx.lineTo(ks + Math.cos(ang) * kr * 0.52, ky + Math.sin(ang) * kr * 0.52); ctx.stroke();
    ctx.lineWidth = 2.4 * cam.z;
    const mang = ((mins % 60) / 60) * TAU - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(ks, ky); ctx.lineTo(ks + Math.cos(mang) * kr * 0.8, ky + Math.sin(mang) * kr * 0.8); ctx.stroke();

    drawFluor(ctx, FLUORS[0].x, FLUORS[0].hw, cam, R.lights, R.flick);
    drawFluor(ctx, FLUORS[1].x, FLUORS[1].hw, cam, R.lights, R.flick);

    // ── characters (sorted so the nearer draws last) ──
    const chars = S._chars;
    const order = Object.keys(chars).sort((a, b) => (chars[a].z || 0) - (chars[b].z || 0));
    for (const name of order) {
      const c = chars[name];
      const pal = name === 'figure' ? FIG_PAL : PAL;
      const sc = c.h / 300;
      const sx = toX(c.x, cam), sy = toY(c.y, cam);
      const info = drawStick(ctx, { ...c, x: sx, y: sy, torchDir: c.facing || 1 }, pal, t, name === 'guard' ? 5 : 11);
      if (name === 'guard' && R.torchA > 0.02 && info && info.tipW) {
        const dir = info.torchDir || 1;
        const px = info.tipW[0], py = info.tipW[1];
        const L = 760 * sc * cam.z;
        ctx.save();
        ctx.globalAlpha = 0.85 * R.torchA;
        const beam = ctx.createLinearGradient(px, py, px + dir * L, py);
        beam.addColorStop(0, 'rgba(232,238,242,0.34)');
        beam.addColorStop(1, 'rgba(232,238,242,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + dir * L, py - 130 * cam.z);
        ctx.lineTo(px + dir * L, py + 150 * cam.z);
        ctx.closePath(); ctx.fill();
        const pool = ctx.createRadialGradient(px + dir * L * 0.75, py + 40, 20, px + dir * L * 0.75, py + 40, 320 * cam.z);
        pool.addColorStop(0, 'rgba(226,236,240,0.20)');
        pool.addColorStop(1, 'rgba(226,236,240,0)');
        ctx.fillStyle = pool;
        ctx.fillRect(px + dir * L * 0.75 - 340 * cam.z, py - 300, 680 * cam.z, 700);
        ctx.restore();
        c._beam = { x: px + dir * L * 0.75, y: py, a: R.torchA };
      }
      if (name === 'figure' && c.eyes > 0.02) {
        const ex = sx + (c.facing || -1) * -8 * sc, ey = sy - 300 * sc;
        const glow = ctx.createRadialGradient(ex, ey, 4, ex, ey, 90 * sc);
        glow.addColorStop(0, `rgba(190,226,255,${0.5 * c.eyes})`);
        glow.addColorStop(1, 'rgba(190,226,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(ex - 120, ey - 120, 240, 240);
      }
    }
  }

  function drawHUD(ctx, t, S, R) {
    const mins = R.clock;
    const hh24 = Math.floor(mins / 60) % 24, mm = Math.floor(mins % 60);
    const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
    const label = hh12 + ':' + String(mm).padStart(2, '0') + ' ' + (hh24 === 11 ? 'PM' : 'AM');
    ctx.fillStyle = 'rgba(8,10,12,0.72)';
    ctx.beginPath(); ctx.roundRect(26, 30, 214, 58, 10); ctx.fill();
    ctx.strokeStyle = '#2c332e'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#c8d2c2';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
    ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center';
    ctx.fillText(label + '  •  SHIFT 1', 133, 70);
    ctx.shadowBlur = 0;
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const blinkKf = [];
    for (const b of S.blinks || []) { blinkKf.push([b - 0.14, 0]); blinkKf.push([b, 1]); blinkKf.push([b + 0.3, 0]); }
    _R = {
      figA: figureFeed(S, t, 'mon1'),
      figB: figureFeed(S, t, 'mon2'),
    };
    const R = {
      flick: 0.85 + 0.15 * Math.sin(t * 6.3) * Math.sin(t * 2.2),
      blink: kfVal(blinkKf, t, 0),
      clock: kfValLin(S.clock, t, 718),
      lights: kfVal(S.lights, t, 1),
      torchA: S.chars.guard ? kfValLin(S.chars.guard.torchA, t, 0) : 0,
      exitOpen: kfVal(S.exitOpen, t, 0),
    };
    let cam = { cx: 520, z: 1 };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z };
    }
    R.cam = cam;
    let shake = 0, flash = 0, dark = 0, glitch = 0, iris = 0, irisSign = 1;
    for (const f of S.fx || []) {
      if (t < f.t || t > f.t + (f.d || 0.01)) continue;
      const p = clamp((t - f.t) / Math.max(1e-6, f.d || 0.01), 0, 1);
      if (f.type === 'shake') shake = Math.max(shake, (f.amp || 14) * (1 - p));
      if (f.type === 'flash') flash = Math.max(flash, (f.a || 1) * (1 - p));
      if (f.type === 'lightsOut') dark = Math.max(dark, f.a != null ? f.a : 0.92);
      if (f.type === 'glitch') glitch = Math.max(glitch, 1 - p * 0.4);
      if (f.type === 'flicker') R.flick = Math.min(R.flick, 0.24 + 0.76 * Math.abs(Math.sin(t * 30)));
      if (f.type === 'iris') { iris = Math.max(iris, easeIO(p)); irisSign = f.close ? -1 : 1; }
    }
    if (R.blink > 0.5) { dark = 1; }

    const chars = {};
    for (const name of Object.keys(S.chars)) {
      const c = S.chars[name];
      if (!c) continue;
      const pose = poseAt(c.kfs, t);
      const x = kfValLin(c.xk, t, c.x);
      const y = c.yk ? kfValLin(c.yk, t, c.y || FLOOR) : (c.y || FLOOR);
      const visible = kfVal(c.vis, t, c.visible != null ? c.visible : 1);
      let speed = 0;
      if (c.xk && c.xk.length > 1) {
        const xa = kfValLin(c.xk, t - 0.15, c.x), xb = kfValLin(c.xk, t + 0.15, c.x);
        speed = (xb - xa) / 0.3;
      }
      let dist = 0;
      if (c.xk && c.xk.length > 1) {
        for (let i = 1; i < c.xk.length && c.xk[i - 1][0] < t; i++) {
          const a = c.xk[i - 1], b = c.xk[i];
          dist += Math.abs(b[1] - a[1]) * clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
        }
      }
      chars[name] = {
        x, y, dist, speed, h: c.h, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build, acc: c.acc,
        facing: c.facingKf ? kfVal(c.facingKf, t, c.facing || 1) : (c.facing || 1),
        eyes: c.eyesKf ? kfVal(c.eyesKf, t, 0) : 0,
        z: c.z || 0,
      };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
    drawWorld(ctx, t, S, R);
    ctx.restore();

    if (dark > 0.01) {
      ctx.fillStyle = `rgba(2,3,6,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
    // emissive pass — the figure's eyes burn through the darkness overlay
    const fig = S._chars.figure;
    if (fig && fig.visible > 0.01 && fig.eyes > 0.02 && R.blink <= 0.5) {
      const ex = toX(fig.x, cam), ey = toY(fig.y, cam) - 300 * (fig.h / 300);
      ctx.save();
      ctx.globalAlpha = fig.visible;
      ctx.fillStyle = `rgba(223,242,255,${0.95 * fig.eyes})`;
      ctx.shadowColor = '#9fd4ff'; ctx.shadowBlur = 26;
      const sp = 9 * (fig.h / 300);
      ctx.beginPath(); ctx.arc(ex - sp, ey, 5.4 * (fig.h / 300), 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + sp, ey, 5.4 * (fig.h / 300), 0, TAU); ctx.fill();
      ctx.restore();
    }
    // torch spill — the guard holding the light is picked out of the darkness by it
    const g2 = S._chars.guard;
    if (g2 && g2.visible > 0.01 && R.torchA > 0.02 && dark > 0.25 && R.blink <= 0.5) {
      drawStick(ctx, { ...g2, x: toX(g2.x, cam), y: toY(g2.y, cam), torchDir: g2.facing || 1, alpha: 0.30 * R.torchA * dark },
        { line: '#dfe5ec', blur: 0 }, t, 5);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

    for (const c of S.captions || []) {
      if (t < c.t || t > c.t + (c.d || 2.6)) continue;
      const a = clamp((t - c.t) / 0.25, 0, 1) * clamp((c.t + (c.d || 2.6) - t) / 0.4, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = 'italic bold 44px Arial';
      ctx.fillStyle = c.col || '#cfd4de';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 10;
      const jx = c.col === '#d93434' && glitch > 0.01 ? (rnd() - 0.5) * 6 : 0;
      ctx.fillText(c.txt, W / 2 + jx, H * 0.15);
      ctx.restore();
    }

    for (const c of S.chapters || []) {
      const d = c.d || 3.2;
      const a = clamp((t - c.t) / 0.5, 0, 1) * clamp((c.t + d - t) / 0.7, 0, 1);
      if (a <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(2,3,6,0.96)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      if (!c.noHead) {
        ctx.fillStyle = '#7a9a6f'; ctx.font = 'bold 30px Arial';
        ctx.fillText(S.title || '12 AM', W / 2, H / 2 - 70);
      }
      ctx.fillStyle = c.red ? '#d93434' : '#ece7d8'; ctx.font = 'bold 84px Arial';
      ctx.shadowColor = c.red ? '#300a0a' : '#000'; ctx.shadowBlur = 24;
      ctx.fillText(c.txt, W / 2, H / 2 + 30);
      ctx.shadowBlur = 0;
      ctx.fillStyle = c.red ? '#7c4a4a' : '#6d7f8c'; ctx.font = '24px Arial';
      ctx.fillText(c.sub || '', W / 2, H / 2 + 100);
      ctx.restore();
    }

    if (iris > 0.01 && iris < 0.999) {
      const open = irisSign > 0 ? iris : 1 - iris;
      const gap = open * H * 0.62;
      ctx.fillStyle = '#010203';
      ctx.beginPath(); ctx.rect(0, 0, W, H / 2 - gap / 2); ctx.fill();
      ctx.beginPath(); ctx.rect(0, H / 2 + gap / 2, W, H / 2 - gap / 2 + 2); ctx.fill();
      ctx.fillStyle = 'rgba(220,225,235,0.5)';
      ctx.fillRect(0, H / 2 - gap / 2 - 3, W, 3); ctx.fillRect(0, H / 2 + gap / 2, W, 3);
    } else if (irisSign < 0 && iris >= 0.999) {
      ctx.fillStyle = '#010203'; ctx.fillRect(0, 0, W, H);
    }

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
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 140; i++) ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
    const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (R.blink <= 0.5) drawHUD(ctx, t, S, R);
  }

  // where the figure sits in each monitor's feed (0..1 across the screen, 0 = hidden)
  function figureFeed(S, t, which) {
    const fig = S.chars.figure;
    if (!fig || !fig.xk) return 0;
    const vis = kfVal(fig.vis, t, 0);
    if (vis <= 0.02) return 0;
    const x = kfValLin(fig.xk, t, fig.x);
    const inFeed1 = t < 58;
    const from = which === 'mon1' ? 1120 : 1500;
    const p = clamp((x - from) / 900, 0.08, 0.94);
    return inFeed1 ? p : (x < 1500 ? 0 : p);
  }

  const API = { renderFrame, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.__FILMOX = API;
    const S = window.__STORY__;
    const cv = document.getElementById('c');
    if (cv) {
      const ctx = cv.getContext('2d');
      if (window.__RENDER__) {
        window.__renderFrame = tt => renderFrame(ctx, tt, S);
        window.__READY = true;
      } else {
        const btn = document.getElementById('b');
        const start = () => {
          if (btn) btn.remove();
          if (window.__NIGHTAUDIO__) window.__NIGHTAUDIO__.start(S);
          let t0 = null;
          function loop(ts) {
            if (t0 == null) t0 = ts;
            const t = ((ts - t0) / 1000) % (S.duration + 1.2);
            renderFrame(ctx, t, S);
            requestAnimationFrame(loop);
          }
          requestAnimationFrame(loop);
        };
        if (btn) btn.onclick = start; else start();
      }
    }
  }
})();
