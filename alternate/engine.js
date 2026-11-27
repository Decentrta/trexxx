'use strict';
// THE ALTERNATE — a ~6:00 no-dialogue stickman film. Suburban mimic horror.
// One continuous ground floor: living room (couch, lamp, white carpet, rain window,
// wall clock), kitchen (table, two plates, pendant light), hallway (closet with the
// slime-covered phone + wedding ring), stairs, Lily's bedroom (bed, bear night light,
// red window glow). Finale: security-camera scene. Warm-light horror.
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeIO = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const easeO = p => 1 - Math.pow(1 - p, 3);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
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
  function kfValLin(kfs, t, base) {
    if (kfs == null) return base;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
    }
    return kfs[kfs.length - 1][1];
  }
  function stepVal(kfs, t, base) {
    if (kfs == null) return base;
    let v = base;
    for (const k of kfs) if (t >= k[0]) v = k[1];
    return v;
  }

  const FLOOR = 880, CEIL = 240, HOUSE0 = 280, HOUSE1 = 2530;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle', 'noNo'];
  const P = {
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    down: { lean: 1.32, headTilt: 0.3, headTurn: 0, crouch: 0, Ls: 12, Le: 10, Rs: -10, Re: 6, Lh: 6, Lk: 3, Rh: -6, Rk: -2, phase: 0, cycle: 0 },
    kneel: { lean: 0.14, headTilt: 0.24, headTurn: -0.2, crouch: 0.5, Ls: -14, Le: 8, Rs: 10, Re: 8, Lh: -30, Lk: 80, Rh: 6, Rk: -10, phase: 0, cycle: 0 },
    sit: { lean: 0.06, headTilt: 0.02, headTurn: 0.1, crouch: 0.43, Ls: -8, Le: 14, Rs: 8, Re: 14, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    lieBed: { lean: 1.34, headTilt: 0.18, headTurn: 0.1, crouch: 0, Ls: 26, Le: 12, Rs: 18, Re: 10, Lh: 4, Lk: 6, Rh: -6, Rk: 4, phase: 0, cycle: 0 },
    sitBed: { lean: 0.02, headTilt: 0.04, headTurn: -0.1, crouch: 0.05, Ls: -4, Le: 10, Rs: 4, Re: 10, Lh: -50, Lk: 50, Rh: 50, Rk: -50, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach: { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press: { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    dial: { lean: 0.02, headTilt: 0.06, headTurn: 0.2, crouch: 0.04, Ls: -6, Le: 10, Rs: 118, Re: -92, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    cower: { lean: 0.3, headTilt: 0.3, headTurn: -0.3, crouch: 0.62, Ls: 40, Le: -78, Rs: 52, Re: -84, Lh: -50, Lk: 80, Rh: 34, Rk: -72, phase: 0, cycle: 0 },
    tiltHead: { lean: 0, headTilt: 0.62, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    chew: { lean: 0.04, headTilt: 0.14, headTurn: 0.4, crouch: 0.05, Ls: -10, Le: 16, Rs: 74, Re: -96, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    chewL: { lean: 0.04, headTilt: 0.14, headTurn: -0.4, crouch: 0.05, Ls: -74, Le: 96, Rs: 8, Re: 14, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    twist: { lean: -0.06, headTilt: -0.5, headTurn: 0.5, crouch: 0.14, Ls: -12, Le: 24, Rs: 34, Re: -62, Lh: -16, Lk: 22, Rh: 12, Rk: -18, phase: 0, cycle: 0 },
    stare: { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    frozen: { lean: 0.2, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 28, Le: -92, Rs: 34, Re: -98, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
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

  function drawStick(ctx, st, pal, t, seed) {
    if ((st.visible != null ? st.visible : 1) <= 0.01) return null;
    const x = st.x, y = st.y, h = st.h || 300;
    const s = h / 300;
    const pose = st.pose || P.idle;
    const speed = Math.abs(st.speed || 0);
    const bw = (st.build && st.build.w) || 1;
    const cyc = pose.cycle || (speed > 18 && !st.noStep ? 5.5 : 0);
    const ph = cyc ? (st.dist || 0) * (cyc > 8 ? 0.075 : 0.055) + (seed || 0) : 0;
    let Ls = pose.Ls, Le = pose.Le, Rs = pose.Rs, Re = pose.Re, Lh = pose.Lh, Lk = pose.Lk, Rh = pose.Rh, Rk = pose.Rk;
    if (cyc) {
      const isRun = cyc > 8;
      const hip = isRun ? 30 : 24;
      const kneeF = isRun ? 55 : 30;
      const arm = isRun ? 14 : 12;
      const sL = Math.sin(ph), cL = Math.cos(ph);
      Lh += sL * hip; Lk += -8 - Math.max(0, cL) * kneeF;
      Rh += -sL * hip; Rk += -8 - Math.max(0, -cL) * kneeF;
      Ls += -sL * arm; Le += 10 + Math.max(0, -sL) * 16;
      Rs += sL * arm; Re += 10 + Math.max(0, sL) * 16;
    }
    const cr = 1 - 0.4 * pose.crouch;
    const hipY = -150 * s * cr, neckY = -268 * s * cr, headY = -300 * s * cr;
    const lw = 14 * s * bw;
    ctx.save();
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 20; }
    ctx.translate(x, y + (cyc ? Math.abs(Math.sin(ph)) * -4 * s * clamp(speed / 120, 0, 1) : 0));
    ctx.rotate(pose.lean);
    ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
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
    // long coat: hangs from shoulders to mid-shin
    if (st.acc && st.acc.includes('coat')) {
      ctx.fillStyle = pal.line;
      ctx.globalAlpha *= 0.94 * (st.coatA != null ? st.coatA : 1);
      ctx.beginPath();
      ctx.moveTo(-shW - 6 * s, neckY + 6 * s);
      ctx.lineTo(shW + 6 * s, neckY + 6 * s);
      ctx.lineTo(shW * 0.7 + 10 * s, hipY + 130 * s);
      ctx.lineTo(-shW * 0.7 - 10 * s, hipY + 130 * s);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha /= 0.94;
    }
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    ctx.save();
    ctx.translate(pose.headTurn * 24 * s, headY);
    ctx.rotate(pose.headTilt * 0.8 + pose.headTurn * 0.06);
    ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, 0, 32 * s, 0, TAU); ctx.fill();
    if (st.acc && st.acc.includes('hair')) {
      ctx.beginPath(); ctx.arc(0, -6 * s, 35 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-30 * s, 6 * s, 9 * s, 20 * s, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(30 * s, 6 * s, 9 * s, 20 * s, -0.3, 0, TAU); ctx.fill();
    }
    if (st.acc && st.acc.includes('pigtails')) {
      ctx.beginPath(); ctx.arc(-36 * s, 6 * s, 10 * s, 0, TAU); ctx.arc(36 * s, 6 * s, 10 * s, 0, TAU); ctx.fill();
    }
    if (pal.eyes) {
      ctx.shadowColor = pal.eyes; ctx.shadowBlur = 10;
      ctx.fillStyle = pal.eyes;
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.2 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.2 * s, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#0c0e12';
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.fill();
    }
    if (st.smile > 0.02) {
      ctx.strokeStyle = '#0c0e12'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.arc(0, 8 * s, 14 * s, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return { handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]], head: [x + pose.headTurn * 24 * s, y + headY] };
  }

  const PAL = {
    wife: { line: '#f0eee9', face: 'white' },
    lily: { line: '#f5f1e6', face: 'white' },
    him: { line: '#c9ced6', face: 'white', eyes: '#8fa8bd' },
  };

  // ── the house ──
  function drawRoom(ctx, x0, x1, ceilY, floorY, cam, tone, tone2) {
    const g = ctx.createLinearGradient(0, ceilY, 0, floorY);
    g.addColorStop(0, tone);
    g.addColorStop(1, tone2);
    ctx.fillStyle = g;
    ctx.fillRect(x0, ceilY, x1 - x0, floorY - ceilY);
    // baseboard
    ctx.fillStyle = '#0d0e12';
    ctx.fillRect(x0, floorY - 16 * cam.z, x1 - x0, 16 * cam.z);
    ctx.strokeStyle = '#0a0b0e'; ctx.lineWidth = 2;
    ctx.strokeRect(x0, floorY - 16 * cam.z, x1 - x0, 16 * cam.z);
    // crown line
    ctx.strokeStyle = '#0e1014'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, ceilY + 6 * cam.z); ctx.lineTo(x1, ceilY + 6 * cam.z); ctx.stroke();
  }

  function drawWindow(ctx, wx0, wy0, wx1, wy1, t, cam, R, seed) {
    const x0 = (wx0 - R.cam.cx) * R.cam.z + W / 2, x1 = (wx1 - R.cam.cx) * R.cam.z + W / 2;
    const y0 = (wy0 - 560) * R.cam.z + H / 2 + 40, y1 = (wy1 - 560) * R.cam.z + H / 2 + 40;
    ctx.fillStyle = '#050a14';
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const rg = ctx.createLinearGradient(0, y0, 0, y1);
    rg.addColorStop(0, '#0a1626');
    rg.addColorStop(1, '#060c16');
    ctx.fillStyle = rg;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (R.redGlow > 0.01) {
      ctx.save();
      ctx.globalAlpha = R.redGlow * (0.55 + 0.45 * Math.abs(Math.sin(t * 2.2)));
      const rg2 = ctx.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 4, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.8);
      rg2.addColorStop(0, 'rgba(210,40,34,0.75)');
      rg2.addColorStop(1, 'rgba(120,20,16,0)');
      ctx.fillStyle = rg2;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.restore();
    }
    // rain streaks
    const rnd = mulberry32(seed);
    ctx.strokeStyle = `rgba(150,180,215,${0.3 * (1 - R.redGlow * 0.5)})`;
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 22; k++) {
      const rx = x0 + rnd() * (x1 - x0);
      const ry = y0 + ((rnd() * (y1 - y0) + t * (330 + rnd() * 220)) % (y1 - y0));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 2, ry + 16 + rnd() * 12); ctx.stroke();
    }
    // frame + mullions
    ctx.strokeStyle = '#191418'; ctx.lineWidth = 9 * cam.z;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.lineWidth = 5 * cam.z;
    ctx.beginPath();
    ctx.moveTo((x0 + x1) / 2, y0); ctx.lineTo((x0 + x1) / 2, y1);
    ctx.moveTo(x0, (y0 + y1) / 2); ctx.lineTo(x1, (y0 + y1) / 2);
    ctx.stroke();
  }

  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    const toS = wx => (wx - cam.cx) * cam.z + W / 2;
    const toY = wy => (wy - 560) * cam.z + H / 2 + 40;
    const floorY = toY(FLOOR), ceilY = toY(CEIL);
    const rnd = mulberry32(Math.floor(t * 30) * 77 + 5);

    ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
    const xL = toS(HOUSE0), xR = toS(HOUSE1);
    // warm dark wall tone; colder once the power dies
    const warmP = R.power;
    drawRoom(ctx, xL, xR, ceilY, floorY, cam,
      warmP > 0.5 ? '#221d1c' : '#121317',
      warmP > 0.5 ? '#2e2622' : '#181a1f');
    // wall seam between rooms + door frames
    for (const dx of [980, 1600, 2130]) {
      const sx = toS(dx);
      if (sx < -40 || sx > W + 40) continue;
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(sx - 26 * cam.z, ceilY, 52 * cam.z, floorY - ceilY);
      ctx.fillStyle = '#171417';
      ctx.fillRect(sx - 16 * cam.z, ceilY, 32 * cam.z, floorY - ceilY);
    }

    // ── living room (280-980) ──
    // white carpet
    {
      const c0 = toS(380), c1 = toS(900);
      const cg = ctx.createLinearGradient(0, floorY - 8, 0, floorY + 40 * cam.z);
      cg.addColorStop(0, warmP > 0.5 ? '#b9b2a4' : '#4a4a50');
      cg.addColorStop(1, warmP > 0.5 ? '#8f887b' : '#33343a');
      ctx.fillStyle = cg;
      ctx.fillRect(c0, floorY - 6, c1 - c0, 44 * cam.z);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
      ctx.strokeRect(c0, floorY - 6, c1 - c0, 44 * cam.z);
      // wet footprints
      for (const pr of S.prints || []) {
        if (t < pr[0]) continue;
        const a = clamp((t - pr[0]) / 0.6, 0, 1) * (warmP > 0.5 ? 0.62 : 0.4);
        const px = toS(pr[1]);
        ctx.fillStyle = `rgba(28,26,30,${a})`;
        ctx.beginPath(); ctx.ellipse(px - 9 * cam.z, floorY + 6 * cam.z, 15 * cam.z, 6.5 * cam.z, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(px + 9 * cam.z, floorY + 22 * cam.z, 15 * cam.z, 6.5 * cam.z, 0, 0, TAU); ctx.fill();
      }
    }
    // front door
    {
      const dx = toS(300);
      ctx.fillStyle = '#241a15';
      ctx.fillRect(dx - 44 * cam.z, toY(740), 88 * cam.z, toY(880) - toY(740));
      ctx.strokeStyle = '#0f0b08'; ctx.lineWidth = 5 * cam.z; ctx.strokeRect(dx - 44 * cam.z, toY(740), 88 * cam.z, toY(880) - toY(740));
      ctx.fillStyle = '#3a2c20';
      ctx.beginPath(); ctx.arc(dx + 30 * cam.z, toY(815), 5 * cam.z, 0, TAU); ctx.fill();
    }
    // coat rack + his coat
    {
      const rx = toS(348);
      ctx.strokeStyle = '#3a2f26'; ctx.lineWidth = 7 * cam.z;
      ctx.beginPath(); ctx.moveTo(rx, floorY); ctx.lineTo(rx, toY(430)); ctx.stroke();
      ctx.lineWidth = 5 * cam.z;
      for (const a of [-0.7, 0, 0.7]) {
        ctx.beginPath(); ctx.moveTo(rx, toY(440));
        ctx.lineTo(rx + Math.sin(a) * 34 * cam.z, toY(440) + Math.cos(a) * 10 * cam.z); ctx.stroke();
      }
      const hangA = kfVal([[0, 0], [12, 0], [14, 1], [400, 1]], t, 0);
      if (hangA > 0.02) {
        ctx.save();
        ctx.globalAlpha = hangA;
        ctx.fillStyle = '#54443a';
        ctx.beginPath();
        ctx.moveTo(rx - 26 * cam.z, toY(430));
        ctx.quadraticCurveTo(rx, toY(400), rx + 26 * cam.z, toY(430));
        ctx.lineTo(rx + 18 * cam.z, floorY - 150 * cam.z);
        ctx.quadraticCurveTo(rx, floorY - 140 * cam.z, rx - 18 * cam.z, floorY - 150 * cam.z);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    // floor lamp (warm pool of light)
    {
      const lx = toS(400);
      const on = R.power;
      ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 6 * cam.z;
      ctx.beginPath(); ctx.moveTo(lx, floorY); ctx.lineTo(lx, toY(360)); ctx.stroke();
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath(); ctx.moveTo(lx - 26 * cam.z, floorY); ctx.lineTo(lx + 26 * cam.z, floorY); ctx.lineTo(lx + 16 * cam.z, floorY - 8 * cam.z); ctx.lineTo(lx - 16 * cam.z, floorY - 8 * cam.z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(235,190,120,${0.16 + 0.1 * on})`;
      ctx.beginPath();
      ctx.moveTo(lx - 30 * cam.z, toY(360)); ctx.lineTo(lx + 30 * cam.z, toY(360));
      ctx.lineTo(lx + 44 * cam.z, toY(300)); ctx.lineTo(lx - 44 * cam.z, toY(300));
      ctx.closePath(); ctx.fill();
      if (on > 0.05) {
        const glow = ctx.createRadialGradient(lx, toY(420), 10, lx, toY(420), 420 * cam.z);
        glow.addColorStop(0, `rgba(255,200,120,${0.30 * on * R.flick})`);
        glow.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - 430 * cam.z, toY(420) - 430 * cam.z, 860 * cam.z, 860 * cam.z);
      }
    }
    // couch
    {
      const sx0 = toS(470), sx1 = toS(690), sy = toY(762);
      ctx.fillStyle = '#4a3a30';
      ctx.beginPath(); ctx.roundRect(sx0, sy - 60 * cam.z, sx1 - sx0, toY(880) - sy + 60 * cam.z, 14 * cam.z); ctx.fill();
      ctx.fillStyle = '#5a4638';
      ctx.fillRect(sx0 + 10 * cam.z, sy - 60 * cam.z, sx1 - sx0 - 20 * cam.z, 34 * cam.z);
      ctx.fillStyle = '#4a3a30';
      ctx.beginPath(); ctx.roundRect(sx0 - 22 * cam.z, sy - 130 * cam.z, 34 * cam.z, toY(880) - sy + 130 * cam.z, 12 * cam.z); ctx.fill();
      ctx.beginPath(); ctx.roundRect(sx1 - 12 * cam.z, sy - 130 * cam.z, 34 * cam.z, toY(880) - sy + 130 * cam.z, 12 * cam.z); ctx.fill();
      ctx.fillStyle = '#513e33';
      ctx.fillRect(sx0 + 8 * cam.z, sy - 132 * cam.z, sx1 - sx0 - 16 * cam.z, 80 * cam.z);
    }
    // side table + lampless vase
    {
      const tx = toS(710);
      ctx.fillStyle = '#33281e';
      ctx.fillRect(tx - 40 * cam.z, toY(700), 80 * cam.z, 10 * cam.z);
      ctx.fillRect(tx - 6 * cam.z, toY(700), 12 * cam.z, toY(880) - toY(700));
      ctx.fillStyle = '#274a42';
      ctx.beginPath(); ctx.arc(tx, toY(668), 12 * cam.z, 0, TAU); ctx.fill();
    }
    // living room window with rain
    drawWindow(ctx, 740, 320, 900, 560, t, cam, R, 11);
    // wall clock (analog, above the doorway)
    {
      const kx = toS(950), ky = toY(310), kr = 44 * cam.z;
      ctx.fillStyle = '#d8d2c4';
      ctx.beginPath(); ctx.arc(kx, ky, kr, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#171310'; ctx.lineWidth = 6 * cam.z; ctx.stroke();
      const mins = R.clock;
      const mm = mins % 60, hh = (mins / 60) % 12;
      const ha = (hh / 12) * TAU - Math.PI / 2, ma = (mm / 60) * TAU - Math.PI / 2;
      ctx.strokeStyle = '#171310'; ctx.lineCap = 'round';
      ctx.lineWidth = 5 * cam.z;
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(ha) * kr * 0.5, ky + Math.sin(ha) * kr * 0.5); ctx.stroke();
      ctx.lineWidth = 3.4 * cam.z;
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(ma) * kr * 0.76, ky + Math.sin(ma) * kr * 0.76); ctx.stroke();
      ctx.fillStyle = '#171310';
      ctx.beginPath(); ctx.arc(kx, ky, 4 * cam.z, 0, TAU); ctx.fill();
    }
    // framed pictures
    for (const [fx0, fy0] of [[520, 380], [620, 360]]) {
      const px = toS(fx0), py = toY(fy0);
      ctx.fillStyle = '#191410';
      ctx.fillRect(px - 34 * cam.z, py - 44 * cam.z, 68 * cam.z, 88 * cam.z);
      ctx.fillStyle = '#2c241d';
      ctx.fillRect(px - 26 * cam.z, py - 36 * cam.z, 52 * cam.z, 72 * cam.z);
      ctx.strokeStyle = '#4a3d30'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py - 8 * cam.z, 10 * cam.z, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - 18 * cam.z, py + 22 * cam.z); ctx.lineTo(px + 18 * cam.z, py + 22 * cam.z); ctx.stroke();
    }

    // ── kitchen (980-1600) ──
    {
      // cabinets
      const cx0 = toS(1010), cx1 = toS(1150);
      ctx.fillStyle = '#2c2119';
      ctx.fillRect(cx0, toY(320), cx1 - cx0, 90 * cam.z);
      ctx.strokeStyle = '#191410'; ctx.lineWidth = 3;
      ctx.strokeRect(cx0, toY(320), cx1 - cx0, 90 * cam.z);
      ctx.beginPath(); ctx.moveTo((cx0 + cx1) / 2, toY(320)); ctx.lineTo((cx0 + cx1) / 2, toY(320) + 90 * cam.z); ctx.stroke();
      // counter
      ctx.fillStyle = '#3a2e24';
      ctx.fillRect(cx0 - 8 * cam.z, toY(560), cx1 - cx0 + 16 * cam.z, 22 * cam.z);
      ctx.fillStyle = '#241c15';
      ctx.fillRect(cx0, toY(582), cx1 - cx0, floorY - toY(582));
      // fridge
      const fx = toS(1545);
      ctx.fillStyle = '#3d3f45';
      ctx.fillRect(fx - 44 * cam.z, toY(360), 88 * cam.z, floorY - toY(360));
      ctx.strokeStyle = '#23252a'; ctx.lineWidth = 4 * cam.z;
      ctx.strokeRect(fx - 44 * cam.z, toY(360), 88 * cam.z, floorY - toY(360));
      ctx.beginPath(); ctx.moveTo(fx - 44 * cam.z, toY(560)); ctx.lineTo(fx + 44 * cam.z, toY(560)); ctx.stroke();
      // kitchen window
      drawWindow(ctx, 1420, 330, 1520, 540, t, cam, R, 23);
      // pendant light over table
      const plx = toS(1300);
      ctx.strokeStyle = '#191410'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(plx, ceilY); ctx.lineTo(plx, toY(330)); ctx.stroke();
      ctx.fillStyle = `rgba(240,200,130,${0.2 + 0.14 * R.power})`;
      ctx.beginPath(); ctx.arc(plx, toY(345), 26 * cam.z, 0, Math.PI); ctx.fill();
      if (R.power > 0.05) {
        const pg = ctx.createRadialGradient(plx, toY(430), 10, plx, toY(430), 380 * cam.z);
        pg.addColorStop(0, `rgba(255,205,130,${0.26 * R.power * R.flick})`);
        pg.addColorStop(1, 'rgba(255,205,130,0)');
        ctx.fillStyle = pg;
        ctx.fillRect(plx - 390 * cam.z, toY(430) - 390 * cam.z, 780 * cam.z, 780 * cam.z);
      }
      // table + two plates + chairs
      const tx0 = toS(1180), tx1 = toS(1430), ty = toY(700);
      ctx.fillStyle = '#4a382a';
      ctx.fillRect(tx0, ty, tx1 - tx0, 18 * cam.z);
      ctx.fillStyle = '#33261c';
      ctx.fillRect(tx0 + 16 * cam.z, ty + 18 * cam.z, 16 * cam.z, floorY - ty - 18 * cam.z);
      ctx.fillRect(tx1 - 32 * cam.z, ty + 18 * cam.z, 16 * cam.z, floorY - ty - 18 * cam.z);
      for (const ppx of [1250, 1360]) {
        const sx = toS(ppx);
        ctx.fillStyle = '#d9d4c8';
        ctx.beginPath(); ctx.ellipse(sx, ty - 4 * cam.z, 34 * cam.z, 10 * cam.z, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#a49e90'; ctx.lineWidth = 2;
        ctx.stroke();
      }
      // chairs (drawn before characters)
      for (const chx of [1210, 1400]) {
        const sx = toS(chx);
        ctx.strokeStyle = '#3a2c20'; ctx.lineWidth = 8 * cam.z;
        ctx.beginPath();
        ctx.moveTo(sx - 26 * cam.z, toY(760)); ctx.lineTo(sx - 26 * cam.z, floorY);
        ctx.moveTo(sx + 26 * cam.z, toY(760)); ctx.lineTo(sx + 26 * cam.z, floorY);
        ctx.stroke();
        ctx.fillStyle = '#3a2c20';
        ctx.fillRect(sx - 30 * cam.z, toY(762), 60 * cam.z, 12 * cam.z);
        ctx.fillRect(sx + (chx === 1210 ? 18 : -30) * cam.z, toY(620), 12 * cam.z, toY(762) - toY(620));
      }
    }

    // ── hallway (1600-2130) ──
    {
      // closet frame + door (opens by sliding its width)
      const hx = toS(1700);
      const open = R.closet;
      ctx.fillStyle = '#141017';
      ctx.fillRect(hx - 60 * cam.z, toY(300), 120 * cam.z, floorY - toY(300));
      if (open > 0.01) {
        // interior: hangers, the phone, the ring
        ctx.save();
        ctx.fillStyle = '#0d0a0f';
        ctx.fillRect(hx - 52 * cam.z, toY(306), 104 * cam.z, floorY - toY(306));
        ctx.strokeStyle = '#2c2420'; ctx.lineWidth = 4 * cam.z;
        ctx.beginPath(); ctx.moveTo(hx - 52 * cam.z, toY(380)); ctx.lineTo(hx + 52 * cam.z, toY(380)); ctx.stroke();
        for (const hxx of [-30, -10, 14]) {
          ctx.strokeStyle = '#4a4038'; ctx.lineWidth = 3 * cam.z;
          ctx.beginPath(); ctx.arc(hx + hxx * cam.z, toY(400), 10 * cam.z, Math.PI, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(hx + hxx * cam.z, toY(400)); ctx.lineTo(hx + hxx * cam.z, toY(430)); ctx.stroke();
        }
        // coat shapes
        ctx.fillStyle = '#241d22';
        for (const hxx of [-30, 14]) {
          ctx.beginPath();
          ctx.moveTo(hx + (hxx - 16) * cam.z, toY(405));
          ctx.lineTo(hx + (hxx + 16) * cam.z, toY(405));
          ctx.lineTo(hx + (hxx + 10) * cam.z, floorY - 170 * cam.z);
          ctx.lineTo(hx + (hxx - 10) * cam.z, floorY - 170 * cam.z);
          ctx.closePath(); ctx.fill();
        }
        // the phone on the closet floor — screen glowing, buzzing, slime
        {
          const buzz = R.phoneBuzz;
          const jx = buzz > 0.4 ? (rnd() - 0.5) * 6 * cam.z : 0;
          const phx = hx - 14 * cam.z + jx, phy = floorY - 14 * cam.z;
          ctx.save();
          ctx.translate(phx, phy); ctx.rotate(0.35);
          ctx.fillStyle = '#0b0d10';
          ctx.fillRect(-16 * cam.z, -30 * cam.z, 32 * cam.z, 60 * cam.z);
          ctx.fillStyle = `rgba(140,220,255,${0.55 + 0.3 * Math.sin(t * 18) * buzz})`;
          ctx.fillRect(-12 * cam.z, -25 * cam.z, 24 * cam.z, 50 * cam.z);
          ctx.restore();
          // black slime: glossy drips
          ctx.fillStyle = '#0a0d08';
          ctx.beginPath(); ctx.ellipse(phx, phy + 8 * cam.z, 40 * cam.z, 12 * cam.z, 0.1, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.ellipse(phx + 30 * cam.z, phy + 2 * cam.z, 22 * cam.z, 8 * cam.z, -0.2, 0, TAU); ctx.fill();
          for (let k = 0; k < 4; k++) {
            const dxp = phx + (k - 1.5) * 16 * cam.z;
            ctx.beginPath(); ctx.ellipse(dxp, phy - 20 * cam.z - k * 6 * cam.z, 5 * cam.z, 14 * cam.z, 0.1 * k, 0, TAU); ctx.fill();
          }
          ctx.fillStyle = 'rgba(90,120,60,0.4)';
          ctx.beginPath(); ctx.ellipse(phx - 8 * cam.z, phy - 4 * cam.z, 8 * cam.z, 3 * cam.z, 0, 0, TAU); ctx.fill();
          // wedding ring
          const rgx = hx + 34 * cam.z, rgy = floorY - 10 * cam.z;
          ctx.strokeStyle = '#d8b45a'; ctx.lineWidth = 4 * cam.z;
          ctx.shadowColor = '#d8b45a'; ctx.shadowBlur = 10 + 8 * Math.abs(Math.sin(t * 2.4));
          ctx.beginPath(); ctx.ellipse(rgx, rgy, 11 * cam.z, 7 * cam.z, 0.4, 0, TAU); ctx.stroke();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }
      // sliding door panel
      {
        const slide = open * 96 * cam.z;
        ctx.fillStyle = '#2e2119';
        ctx.fillRect(hx - 56 * cam.z + slide, toY(306), 112 * cam.z, floorY - toY(306));
        ctx.strokeStyle = '#17110c'; ctx.lineWidth = 5 * cam.z;
        ctx.strokeRect(hx - 56 * cam.z + slide, toY(306), 112 * cam.z, floorY - toY(306));
        ctx.fillStyle = '#3a2c20';
        ctx.beginPath(); ctx.arc(hx - 40 * cam.z + slide, toY(600), 5 * cam.z, 0, TAU); ctx.fill();
      }
      // stairs (rising to the raised bedroom platform)
      {
        const st0 = toS(1955);
        ctx.fillStyle = '#191419';
        for (let k = 0; k < 4; k++) {
          const sx = st0 + k * 40 * cam.z;
          const sy = floorY - (k + 1) * 26 * cam.z;
          ctx.fillRect(sx, sy, 42 * cam.z, floorY - sy);
          ctx.fillStyle = '#221a1f';
          ctx.fillRect(sx, sy - 6 * cam.z, 42 * cam.z, 8 * cam.z);
          ctx.fillStyle = '#191419';
        }
        ctx.strokeStyle = '#0d0a0e'; ctx.lineWidth = 6 * cam.z;
        ctx.beginPath(); ctx.moveTo(st0, floorY - 60 * cam.z);
        for (let k = 0; k <= 4; k++) ctx.lineTo(st0 + k * 40 * cam.z, floorY - 60 * cam.z - k * 26 * cam.z);
        ctx.stroke();
        // bedroom platform slab (floor one step-flight up)
        const p0 = toS(2130), p1 = toS(HOUSE1), pTop = floorY - 104 * cam.z;
        ctx.fillStyle = '#151018';
        ctx.fillRect(p0, pTop, p1 - p0, floorY - pTop);
        ctx.fillStyle = '#241c26';
        ctx.fillRect(p0, pTop - 6 * cam.z, p1 - p0, 8 * cam.z);
      }
      // hallway runner
      ctx.fillStyle = '#241a20';
      ctx.fillRect(toS(1600), floorY - 4, toS(1950) - toS(1600), 30 * cam.z);
    }

    // ── bedroom (2130-2530) ──
    {
      const bedFloorY = toY(FLOOR - 104);
      // rug
      ctx.fillStyle = '#2c2030';
      ctx.beginPath(); ctx.ellipse(toS(2300), bedFloorY + 14 * cam.z, 150 * cam.z, 26 * cam.z, 0, 0, TAU); ctx.fill();
      // bed
      const bx0 = toS(2210), bx1 = toS(2400), by = toY(686);
      ctx.fillStyle = '#3a2c3a';
      ctx.fillRect(bx0, by, bx1 - bx0, bedFloorY - by);
      ctx.fillStyle = '#cfc4b4';
      ctx.fillRect(bx0 - 8 * cam.z, by - 18 * cam.z, bx1 - bx0 + 16 * cam.z, 26 * cam.z);
      ctx.fillStyle = '#6a4a56';
      ctx.fillRect(bx0 - 8 * cam.z, by + 8 * cam.z, bx1 - bx0 + 16 * cam.z, 46 * cam.z);
      // headboard
      ctx.fillStyle = '#4a3644';
      ctx.fillRect(bx0 - 16 * cam.z, toY(516), 22 * cam.z, toY(716) - toY(516));
      // pillow
      ctx.fillStyle = '#e6ddcc';
      ctx.beginPath(); ctx.ellipse(bx0 + 44 * cam.z, by - 8 * cam.z, 40 * cam.z, 15 * cam.z, -0.06, 0, TAU); ctx.fill();
      // teddy on the floor by the bed
      {
        const tx = toS(2430);
        ctx.fillStyle = '#7a5c3a';
        ctx.beginPath(); ctx.arc(tx, bedFloorY - 12 * cam.z, 12 * cam.z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(tx - 9 * cam.z, bedFloorY - 22 * cam.z, 5 * cam.z, 0, TAU); ctx.arc(tx + 9 * cam.z, bedFloorY - 22 * cam.z, 5 * cam.z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(tx, bedFloorY - 2 * cam.z, 9 * cam.z, 0, TAU); ctx.fill();
      }
      // bear night light — the key prop. warm cyan glow.
      {
        const nx = toS(2470), ny = bedFloorY - 26 * cam.z;
        const nl = R.power;
        ctx.save();
        if (nl > 0.05) {
          const ng = ctx.createRadialGradient(nx, ny, 4, nx, ny, 200 * cam.z);
          ng.addColorStop(0, `rgba(130,225,255,${0.5 * nl})`);
          ng.addColorStop(1, 'rgba(130,225,255,0)');
          ctx.fillStyle = ng;
          ctx.fillRect(nx - 210 * cam.z, ny - 210 * cam.z, 420 * cam.z, 420 * cam.z);
        }
        ctx.fillStyle = nl > 0.05 ? '#bfeaff' : '#2c3a42';
        ctx.shadowColor = '#8fdfff'; ctx.shadowBlur = 16 * nl;
        ctx.beginPath(); ctx.arc(nx, ny, 16 * cam.z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(nx - 10 * cam.z, ny - 14 * cam.z, 6 * cam.z, 0, TAU); ctx.arc(nx + 10 * cam.z, ny - 14 * cam.z, 6 * cam.z, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0c222c';
        ctx.beginPath(); ctx.arc(nx - 5 * cam.z, ny - 2 * cam.z, 2.2 * cam.z, 0, TAU); ctx.arc(nx + 5 * cam.z, ny - 2 * cam.z, 2.2 * cam.z, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#0c222c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(nx, ny + 5 * cam.z, 5 * cam.z, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        ctx.restore();
      }
      // bedroom window with the red glow
      drawWindow(ctx, 2440, 320, 2520, 540, t, cam, R, 23);
      // bedroom door
      const dx = toS(2150);
      ctx.fillStyle = '#2c2030';
      ctx.fillRect(dx - 40 * cam.z, toY(226), 80 * cam.z, bedFloorY - toY(226));
      ctx.strokeStyle = '#181020'; ctx.lineWidth = 5 * cam.z;
      ctx.strokeRect(dx - 40 * cam.z, toY(226), 80 * cam.z, bedFloorY - toY(226));
      ctx.fillStyle = '#3c2c3c';
      ctx.beginPath(); ctx.arc(dx + 26 * cam.z, toY(506), 5 * cam.z, 0, TAU); ctx.fill();
      // child drawings on the wall — one of them is a family of three
      for (const [dx0, dy0] of [[2330, 380], [2380, 360]]) {
        const px = toS(dx0), py = toY(dy0);
        ctx.fillStyle = '#e8e2d2';
        ctx.fillRect(px - 26 * cam.z, py - 32 * cam.z, 52 * cam.z, 64 * cam.z);
        ctx.strokeStyle = '#5a7a9a'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(px - 12 * cam.z, py - 6 * cam.z, 5 * cam.z, 0, TAU);
        ctx.moveTo(px - 12 * cam.z, py - 1 * cam.z); ctx.lineTo(px - 12 * cam.z, py + 14 * cam.z); ctx.stroke();
        ctx.strokeStyle = '#9a5a7a';
        ctx.beginPath(); ctx.arc(px + 2 * cam.z, py - 8 * cam.z, 6 * cam.z, 0, TAU);
        ctx.moveTo(px + 2 * cam.z, py - 2 * cam.z); ctx.lineTo(px + 2 * cam.z, py + 16 * cam.z); ctx.stroke();
        ctx.strokeStyle = '#5a9a6a';
        ctx.beginPath(); ctx.arc(px + 15 * cam.z, py + 2 * cam.z, 4 * cam.z, 0, TAU);
        ctx.moveTo(px + 15 * cam.z, py + 6 * cam.z); ctx.lineTo(px + 15 * cam.z, py + 16 * cam.z); ctx.stroke();
      }
    }

    // ── characters ──
    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.wife;
      const st = {
        x: toS(c.x), y: toY(c.y), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep, smile: c.smile, coatA: kfValLin(c.coatA, t, 1),
      };
      const drawn = drawStick(ctx, st, pal, t, name.length * 7.3);
      if (name === 'wife') R.wifeHands = drawn;
    }
    return { toS, toY };
  }

  // ── final shot: the security camera — the real husband comes home ──
  function drawSecCam(ctx, t, S, R) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1408');
    g.addColorStop(1, '#060d05');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // faint interior: door centered, walls, floor line
    const dl = 760, dr = 1160, dt = 300, df = 880;
    ctx.fillStyle = '#0d1a09';
    ctx.fillRect(0, dt, W, df - dt);
    ctx.fillStyle = '#0a1207';
    ctx.fillRect(0, df, W, H - df);
    // door frame + door (opens toward us)
    const open = R.secDoor;
    ctx.fillStyle = '#050a04';
    ctx.fillRect(dl, dt, dr - dl, df - dt);
    ctx.strokeStyle = '#1c2a14'; ctx.lineWidth = 10;
    ctx.strokeRect(dl, dt, dr - dl, df - dt);
    if (open > 0.01) {
      // the night outside through the opening
      ctx.fillStyle = '#03060a';
      ctx.fillRect(dl, dt, (dr - dl) * open, df - dt);
      // rain in the doorway
      const rr = mulberry32(7);
      ctx.strokeStyle = 'rgba(140,170,200,0.35)'; ctx.lineWidth = 2;
      for (let k = 0; k < 14; k++) {
        const rx = dl + rr() * (dr - dl) * open, ry = dt + ((rr() * (df - dt) + t * 400) % (df - dt));
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 3, ry + 22); ctx.stroke();
      }
    }
    // door panel swinging
    ctx.save();
    const pw = (dr - dl) * (1 - open);
    ctx.fillStyle = '#16220e';
    ctx.fillRect(dr - pw, dt, pw, df - dt);
    ctx.strokeStyle = '#243618'; ctx.lineWidth = 5;
    ctx.strokeRect(dr - pw, dt, pw, df - dt);
    ctx.restore();
    // the real husband walks in — muddy, holding flowers
    if (open > 0.6) {
      const hx = lerp(dl - 130, dl + 210, clamp((open - 0.6) / 0.4, 0, 1));
      const hy = df;
      ctx.save();
      ctx.strokeStyle = '#b8b4a8'; ctx.lineWidth = 13; ctx.lineCap = 'round';
      // legs
      ctx.beginPath(); ctx.moveTo(hx - 10, hy - 140); ctx.lineTo(hx - 14, hy - 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 10, hy - 140); ctx.lineTo(hx + 16, hy - 20); ctx.stroke();
      // torso
      ctx.beginPath(); ctx.moveTo(hx, hy - 300); ctx.lineTo(hx, hy - 140); ctx.stroke();
      // mud streaks
      ctx.strokeStyle = 'rgba(60,50,30,0.8)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(hx - 6, hy - 280); ctx.lineTo(hx - 2, hy - 180); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 4, hy - 250); ctx.lineTo(hx + 8, hy - 160); ctx.stroke();
      // head
      ctx.fillStyle = '#b8b4a8';
      ctx.beginPath(); ctx.arc(hx, hy - 330, 30, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0a0c08';
      ctx.beginPath(); ctx.arc(hx - 10, hy - 332, 3.4, 0, TAU); ctx.arc(hx + 10, hy - 332, 3.4, 0, TAU); ctx.fill();
      // flowers
      ctx.strokeStyle = '#3f7a44'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(hx + 34, hy - 250); ctx.lineTo(hx + 52, hy - 330); ctx.stroke();
      ctx.fillStyle = '#c86a8a';
      for (const [ox, oy] of [[46, -342], [58, -334], [52, -322]]) {
        ctx.beginPath(); ctx.arc(hx + ox, hy + oy, 8, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    // night-vision treatment
    ctx.fillStyle = 'rgba(40,160,60,0.10)'; ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 1100);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 4) { ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(0, y, W, 1.6); }
    const rr2 = mulberry32(Math.floor(t * 30) * 13 + 3);
    ctx.fillStyle = 'rgba(160,255,170,0.05)';
    for (let i = 0; i < 300; i++) ctx.fillRect(rr2() * W, rr2() * H, 2, 2);
    // cam HUD
    ctx.fillStyle = '#9fe8b0';
    ctx.font = 'bold 34px Arial'; ctx.textAlign = 'left';
    if (Math.sin(t * 4) > 0) { ctx.beginPath(); ctx.arc(60, 64, 13, 0, TAU); ctx.fill(); }
    ctx.fillText('REC', 88, 76);
    ctx.font = '28px Arial';
    ctx.fillText('CAM 01 — FRONT HALL', 60, 130);
    ctx.textAlign = 'right';
    ctx.fillText('03:12 AM', W - 60, 76);
    ctx.fillText('DAY 42', W - 60, 130);
  }

  // ── HUD: just the time ──
  function drawHUD(ctx, t, S, R) {
    const mins = R.clock;
    const hh24 = Math.floor(mins / 60), mm = Math.floor(mins % 60);
    const label = hh24 + ':' + String(mm).padStart(2, '0') + ' PM';
    ctx.fillStyle = 'rgba(8,7,10,0.72)';
    ctx.beginPath(); ctx.roundRect(W - 224, 30, 190, 58, 10); ctx.fill();
    ctx.strokeStyle = '#3a2f28'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#d8c9a8';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
    ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center';
    ctx.fillText(label, W - 129, 70);
    ctx.shadowBlur = 0;
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = { flick: 0.85 + 0.15 * Math.sin(t * 6.3) * Math.sin(t * 2.2), power: kfVal(S.power, t, 1), redGlow: kfVal(S.redGlow, t, 0), closet: kfVal(S.closet, t, 0), phoneBuzz: kfVal(S.phoneBuzz, t, 0), secCam: kfVal(S.secCam, t, 0), secDoor: kfValLin(S.secDoor, t, 0), clock: kfValLin(S.clock, t, 707) };
    let cam = { cx: 620, z: 1 };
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
        noStep: c.noStepKf ? kfVal(c.noStepKf, t, 0) > 0.5 : !!c.noStep,
        smile: c.smileKf ? kfVal(c.smileKf, t, 0) : 0,
      };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    if (R.secCam > 0.01) {
      drawSecCam(ctx, t, S, R);
    } else {
      ctx.save();
      if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
      drawWorld(ctx, t, S, R);
      ctx.restore();
    }

    if (dark > 0.01) {
      ctx.fillStyle = `rgba(2,3,6,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

    // captions (dialogue + narration)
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

    // chapter cards
    for (const c of S.chapters || []) {
      const d = c.d || 3.2;
      const a = clamp((t - c.t) / 0.5, 0, 1) * clamp((c.t + d - t) / 0.7, 0, 1);
      if (a <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(2,3,6,0.96)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      if (!c.noHead) {
        ctx.fillStyle = '#d8b45a'; ctx.font = 'bold 30px Arial';
        ctx.fillText(S.title || 'THE ALTERNATE', W / 2, H / 2 - 70);
      }
      ctx.fillStyle = c.red ? '#d93434' : '#ece7d8'; ctx.font = 'bold 84px Arial';
      ctx.shadowColor = c.red ? '#300a0a' : '#000'; ctx.shadowBlur = 24;
      ctx.fillText(c.txt, W / 2, H / 2 + 30);
      ctx.shadowBlur = 0;
      ctx.fillStyle = c.red ? '#7c4a4a' : '#6d7f8c'; ctx.font = '24px Arial';
      ctx.fillText(c.sub || '', W / 2, H / 2 + 100);
      ctx.restore();
    }

    // iris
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

    // analog overlay + glitch + grain + vignette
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

    if (R.secCam <= 0.01 && R.power > 0.05) drawHUD(ctx, t, S, R);
  }

  const API = { renderFrame, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.__FILMOX = API;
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
