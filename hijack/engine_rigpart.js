// THE UNRELIABLE WITNESS — a ~6:00 no-dialogue stickman film. Psychological
// horror based on the 1960 Lake Bodom case. Two worlds on one axis: a harshly
// lit interrogation room (metal table at real 0.75m height, chairs, tape
// recorder, two-way mirror, door) and the flashback forest (pines, tent,
// campfire, footprint trails, fog). The survivor never leaves his chair; the
// detective stands and walks out. The memory glitches and rewrites itself.
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeIO = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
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
    if (typeof kfs === 'number') return kfs;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
    }
    return kfs[kfs.length - 1][1];
  }

  const GY = 880;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'hipDrop', 'thighL', 'shinL', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle', 'noNo'];
  const P = {
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    lean: { lean: 0.22, headTilt: 0.05, headTurn: 0.12, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 34, Le: 62, Rs: 40, Re: 58, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
    chair: { lean: 0.05, headTilt: 0.03, headTurn: 0.1, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 16, Le: 30, Rs: 22, Re: 28, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
    chairL: { lean: -0.05, headTilt: 0.03, headTurn: -0.1, crouch: 0, hipDrop: 67, thighL: 68, shinL: 72, Ls: -10, Le: -22, Rs: -16, Re: -26, Lh: -32, Lk: 85, Rh: -28, Rk: 80, phase: 0, cycle: 0 },
    leanL: { lean: -0.24, headTilt: 0.05, headTurn: -0.3, crouch: 0, hipDrop: 67, thighL: 68, shinL: 72, Ls: -70, Le: -6, Rs: -16, Re: -30, Lh: -32, Lk: 85, Rh: -28, Rk: 80, phase: 0, cycle: 0 },
    logSit: { lean: 0.06, headTilt: 0.03, headTurn: 0.15, crouch: 0, hipDrop: 40, thighL: 68, shinL: 72, Lh: 118, Lk: -118, Rh: 112, Rk: -112, Ls: -8, Le: 24, Rs: 16, Re: 28, phase: 0, cycle: 0 },
    slump: { lean: 0.62, headTilt: 0.9, headTurn: 0.3, crouch: 0, hipDrop: 40, thighL: 68, shinL: 72, Lh: 100, Lk: -30, Rh: 96, Rk: -26, Ls: 30, Le: 12, Rs: 34, Re: 10, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, hipDrop: 0, thighL: 80, shinL: 76, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    runL: { lean: -0.22, headTilt: 0.06, headTurn: -0.2, crouch: 0.06, hipDrop: 0, thighL: 80, shinL: 76, Ls: 20, Le: 28, Rs: -20, Re: 28, Lh: 4, Lk: 4, Rh: -4, Rk: -4, phase: 1, cycle: 10.5 },
    stand: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: -4, Le: 8, Rs: 4, Re: 8, Lh: -3, Lk: 3, Rh: 3, Rk: -3, phase: 0, cycle: 0 },
    reachL: { lean: -0.14, headTilt: 0.04, headTurn: -0.3, crouch: 0, hipDrop: 67, thighL: 68, shinL: 72, Ls: -78, Le: -4, Rs: -14, Re: -28, Lh: -32, Lk: 85, Rh: -28, Rk: 80, phase: 0, cycle: 0 },
    raise: { lean: -0.08, headTilt: -0.08, headTurn: 0.15, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: 150, Le: -28, Rs: 158, Re: -32, Lh: -6, Lk: 8, Rh: 6, Rk: -8, phase: 0, cycle: 0 },
    strike: { lean: 0.38, headTilt: 0.42, headTurn: 0.2, crouch: 0.12, hipDrop: 0, thighL: 80, shinL: 76, Ls: -24, Le: 30, Rs: 42, Re: -12, Lh: -12, Lk: 16, Rh: 14, Rk: -12, phase: 0, cycle: 0 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, hipDrop: 0, thighL: 80, shinL: 76, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, hipDrop: 0, thighL: 80, shinL: 76, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    cower: { lean: -0.14, headTilt: -0.3, headTurn: -0.2, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: -118, Le: 46, Rs: -126, Re: 52, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
    frozen: { lean: 0.2, headTilt: 0.16, headTurn: -0.4, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 28, Le: -92, Rs: 34, Re: -98, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
    stare: { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    vacant: { lean: 0.04, headTilt: 0.03, headTurn: 0, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: 8, Le: 16, Rs: 6, Re: 14, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
    work: { lean: -0.14, headTilt: 0.06, headTurn: -0.3, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: -31, Le: -71, Rs: -49, Re: -38, Lh: -32, Lk: -85, Rh: -28, Rk: -80, phase: 0, cycle: 0 },
    frozenS: { lean: 0.02, headTilt: 0.05, headTurn: -0.3, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: -18, Le: -30, Rs: -22, Re: -34, Lh: -32, Lk: -85, Rh: -28, Rk: -80, phase: 0, cycle: 0 },
    shiver: { lean: -0.1, headTilt: -0.06, headTurn: -0.3, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: -55, Le: -60, Rs: -60, Re: -66, Lh: -32, Lk: -85, Rh: -28, Rk: -80, phase: 0, cycle: 0 },
    slamL: { lean: -0.3, headTilt: 0.1, headTurn: -0.25, crouch: 0.06, hipDrop: 0, thighL: 80, shinL: 76, Ls: -140, Le: -85, Rs: -20, Re: -30, Lh: -6, Lk: 6, Rh: 5, Rk: -5, phase: 0, cycle: 0 },
    reachDial: { lean: -0.22, headTilt: 0.12, headTurn: -0.35, crouch: 0.08, hipDrop: 0, thighL: 80, shinL: 76, Ls: 10, Le: -88, Rs: 6, Re: 10, Lh: -6, Lk: 6, Rh: 5, Rk: -5, phase: 0, cycle: 0 },
    mic: { lean: -0.16, headTilt: 0.14, headTurn: -0.2, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: -67, Le: -102, Rs: -38, Re: -46, Lh: -32, Lk: -85, Rh: -28, Rk: -80, phase: 0, cycle: 0 },
    sob: { lean: -0.4, headTilt: 0.5, headTurn: -0.15, crouch: 0, hipDrop: 74, thighL: 68, shinL: 72, Ls: -20, Le: -114, Rs: -8, Re: -6, Lh: -32, Lk: -85, Rh: -28, Rk: -80, phase: 0, cycle: 0 },
    walkR: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    walkL: { lean: -0.05, headTilt: 0, headTurn: -0.15, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Ls: 6, Le: 8, Rs: -6, Re: 8, Lh: 4, Lk: 4, Rh: -4, Rk: -4, phase: 1, cycle: 5.5 },
    drive: { lean: 0.08, headTilt: 0.03, headTurn: 0.12, crouch: 0, hipDrop: 70, thighL: 68, shinL: 72, Ls: 33, Le: 110, Rs: 51, Re: 81, Lh: 32, Lk: -85, Rh: 28, Rk: -80, phase: 0, cycle: 0 },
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

  // seated feet planting: solve thigh/shin so the foot lands exactly on the
  // floor AFTER the lean rotation (pivot at the hip). Lh only picks the foot's
  // forward reach; the IK does the rest.
  function plantLegs(hipY, pv, th, Lh, Rh, legL, legS) {
    const cs = Math.cos(th), sn = Math.sin(th);
    const solve = Lhang => {
      const fx = Math.sin(Lhang * RAD) * legL;
      const qx = fx * cs + (0 - pv) * sn, qy = -fx * sn + (0 - pv) * cs;
      const px = qx, py = qy + pv;
      let tx = px, ty = py - hipY;
      let d = Math.hypot(tx, ty);
      const dM = legL + legS - 0.6;
      if (d > dM) { tx *= dM / d; ty *= dM / d; d = dM; }
      const cm = clamp((legL * legL + d * d - legS * legS) / (2 * legL * Math.max(d, 1e-6)), -1, 1);
      const a = Math.acos(cm);
      const f1 = Math.atan2(tx, ty) + (Lhang >= 0 ? 1 : -1) * a;
      const kx = Math.sin(f1) * legL, ky = Math.cos(f1) * legL;
      const f2 = Math.atan2(tx - kx, ty - ky);
      return [f1 / RAD, (f2 - f1) / RAD];
    };
    const l = solve(Lh), r = solve(Rh);
    return [l[0], l[1], r[0], r[1]];
  }

  const PAL = {
    survivor: { line: '#d4cfc0', face: 'white', shadow: '#14161a', blur: 16 },
    fs: { line: '#d4cfc0', face: 'white', shadow: '#101410', blur: 16 },
    det: { line: '#3d4650', face: 'white', shadow: '#0e1013', blur: 14 },
    f1: { line: '#c9c2ae', face: 'white', shadow: '#101410', blur: 14 },
    f2: { line: '#cdc4b2', face: 'white', shadow: '#101410', blur: 14 },
    f3: { line: '#c6c8d2', face: 'white', shadow: '#101410', blur: 14 },
    refl: { line: '#7d8794', face: 'white', shadow: 'transparent', blur: 0 },
  };

  // ── the rig ──────────────────────────────────────────────────────────────
  // Angles are measured from straight-down; positive = +x. seg() draws a
  // two-bone limb. Sitting poses carry hipDrop/thighL/shinL so feet plant on
  // the real floor at real seat heights (74px = 0.45m chair, 40px = log).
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
    const sitW = clamp((pose.hipDrop || 0) / 40, 0, 1);
    const cr = 1 - 0.4 * pose.crouch;
    const hipY = lerp(-150 * s * cr, -pose.hipDrop * s, sitW);
    const neckY = lerp(-268 * s * cr, hipY - 118 * s, sitW);
    const headY = lerp(-300 * s * cr, hipY - 150 * s, sitW);
    const lw = 14 * s * bw;
    const tremble = st.tremble ? 1 : 0;
    if (tremble) {
      const jm = mulberry32(Math.floor(t * 30) * 977 + (seed || 0));
      Ls += (jm() - 0.5) * 5.5; Rs += (jm() - 0.5) * 5.5;
      Le += (jm() - 0.5) * 4; Re += (jm() - 0.5) * 4;
    }
    if (!pose.cycle && speed < 6 && sitW < 0.5) {
      const br = Math.sin(t * 1.6 + (seed || 0) * 2.7);
      Ls += 1.6 * br; Rs += 1.6 * br; Le += 1.1 * br; Re += 1.1 * br;
    }
    ctx.save();
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow && pal.shadow !== 'transparent') { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 16; }
    const jx = tremble ? (mulberry32(Math.floor(t * 30) * 131 + 7)() - 0.5) * 2.4 * s : 0;
    ctx.translate(x + jx, y + (cyc ? Math.abs(Math.sin(ph)) * -4 * s * clamp(speed / 120, 0, 1) : 0));
    const pv = hipY * sitW;
    ctx.translate(0, pv); ctx.rotate(pose.lean); ctx.translate(0, -pv);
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
    const legL = lerp(80 * s * cr, pose.thighL * s, sitW), legS = lerp(76 * s * cr, pose.shinL * s, sitW);
    if (!cyc) {
      const pl = plantLegs(hipY, pv, pose.lean, Lh, Rh, legL, legS);
      Lh = pl[0]; Lk = pl[1]; Rh = pl[2]; Rk = pl[3];
    }
    seg(-hipW, hipY, Lh, legL, Lk, legS);
    seg(hipW, hipY, Rh, legL, Rk, legS);
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
    // shock blanket — draped over the shoulders, drawn behind the arms
    if (st.acc && st.acc.includes('blanket')) {
      ctx.save();
      ctx.fillStyle = '#77705f';
      ctx.strokeStyle = '#57503f'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(-34 * s, neckY + 6 * s);
      ctx.lineTo(-44 * s, hipY + 26 * s);
      ctx.lineTo(44 * s, hipY + 26 * s);
      ctx.lineTo(34 * s, neckY + 6 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(210,200,170,0.25)'; ctx.lineWidth = 1.2 * s;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 14 * s, neckY + 12 * s); ctx.lineTo(i * 16 * s, hipY + 22 * s); ctx.stroke();
      }
      ctx.restore();
    }
    const shW = 20 * s * bw;
    if (st.acc && st.acc.includes('suit')) {
      ctx.fillStyle = pal.line;
      ctx.beginPath();
      ctx.moveTo(-shW, neckY + 6 * s);
      ctx.lineTo(shW, neckY + 6 * s);
      ctx.lineTo(9 * s * bw, hipY + 8 * s);
      ctx.lineTo(-9 * s * bw, hipY + 8 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#cfcaba'; ctx.lineWidth = 2.6 * s;
      ctx.beginPath(); ctx.moveTo(-5 * s, neckY + 9 * s); ctx.lineTo(-3 * s, hipY + 2 * s); ctx.stroke();
      ctx.strokeStyle = '#6b2f28'; ctx.lineWidth = 4.2 * s;
      ctx.beginPath(); ctx.moveTo(0, neckY + 11 * s); ctx.lineTo(0, neckY + 36 * s); ctx.stroke();
      ctx.fillStyle = '#b9a13c';
      ctx.beginPath(); ctx.arc(-15 * s * bw, neckY + 22 * s, 4.4 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#14161a'; ctx.lineWidth = 1 * s; ctx.stroke();
    }
    if (st.acc && st.acc.includes('lanyard')) {
      ctx.strokeStyle = '#7c2f28'; ctx.lineWidth = 3.4 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, neckY + 10 * s); ctx.lineTo(-2 * s, neckY + 44 * s);
      ctx.moveTo(8 * s, neckY + 10 * s); ctx.lineTo(-2 * s, neckY + 44 * s);
      ctx.stroke();
      ctx.fillStyle = '#ded9cc'; ctx.strokeStyle = '#0e1013'; ctx.lineWidth = 1.2 * s;
      ctx.fillRect(-9 * s, neckY + 44 * s, 14 * s, 19 * s);
      ctx.strokeRect(-9 * s, neckY + 44 * s, 14 * s, 19 * s);
      ctx.strokeStyle = '#8a8a80'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(-5 * s, neckY + 50 * s); ctx.lineTo(1 * s, neckY + 50 * s);
      ctx.moveTo(-5 * s, neckY + 55 * s); ctx.lineTo(1 * s, neckY + 55 * s);
      ctx.stroke();
    }
    if (st.acc && st.acc.includes('badge')) {
      ctx.fillStyle = '#c7cdd4'; ctx.strokeStyle = '#0e1013'; ctx.lineWidth = 1.2 * s;
      ctx.fillRect(-16 * s, neckY + 22 * s, 11 * s, 14 * s);
      ctx.strokeRect(-16 * s, neckY + 22 * s, 11 * s, 14 * s);
      ctx.fillStyle = '#3d4650';
      ctx.fillRect(-14 * s, neckY + 25 * s, 7 * s, 3 * s);
    }
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    // the rock — glued to the right hand, blood-tinted after the strike
    if (st.acc && st.acc.includes('rock') && (st.rockA || 0) > 0.02) {
      ctx.save();
      ctx.translate(handR[0], handR[1]);
      const rf = pal === PAL.refl;
      ctx.fillStyle = rf ? '#6e695e' : '#3f3b35'; ctx.strokeStyle = rf ? '#98938a' : '#26231f'; ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(-12 * s, -4 * s); ctx.lineTo(-4 * s, -12 * s); ctx.lineTo(8 * s, -10 * s);
      ctx.lineTo(13 * s, 0); ctx.lineTo(6 * s, 11 * s); ctx.lineTo(-8 * s, 9 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.rockBlood > 0.02 ? (rf ? '#8a3434' : '#5e1d1d') : (rf ? '#7d7869' : '#4a463f');
      ctx.beginPath(); ctx.ellipse(-2 * s, -2 * s, 5 * s, 3.4 * s, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(214,218,224,0.32)';
      ctx.beginPath(); ctx.ellipse(-4 * s, -6 * s, 5.6 * s, 2.8 * s, 0.5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (st.acc && st.acc.includes('remote') && (st.remoteA || 0) > 0.02) {
      ctx.save();
      ctx.translate(handR[0], handR[1]);
      ctx.rotate(0.5);
      ctx.globalAlpha *= clamp(st.remoteA, 0, 1);
      ctx.fillStyle = '#0a0b0d';
      ctx.fillRect(-8 * s, -11 * s, 16 * s, 24 * s);
      ctx.fillStyle = '#b03030';
      ctx.fillRect(-5 * s, -8 * s, 10 * s, 4 * s);
      ctx.fillStyle = '#3a3f46';
      for (let i = 0; i < 3; i++) ctx.fillRect(-5 * s, (-1 + i * 6) * s, 10 * s, 3 * s);
      ctx.restore();
    }
    ctx.save();
    if (st.acc && st.acc.includes('hair')) {
      ctx.save();
      ctx.translate(pose.headTurn * 18 * s - 10 * s, headY - 6 * s);
      ctx.fillStyle = pal.line;
      ctx.globalAlpha *= 0.9;
      ctx.beginPath(); ctx.arc(0, -4 * s, 34 * s, Math.PI * 0.86, Math.PI * 2.14); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-18 * s, 16 * s, 12 * s, 26 * s, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(14 * s, 8 * s, 9 * s, 22 * s, -0.35, 0, TAU); ctx.fill();
      ctx.globalAlpha /= 0.9;
      ctx.restore();
    }
    ctx.translate(pose.headTurn * 24 * s, headY);
    ctx.rotate(pose.headTilt * 0.8 + pose.headTurn * 0.06);
    ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, 0, 32 * s, 0, TAU); ctx.fill();
    // head bandage — white wrap across the brow with a knot at the side
    if (st.acc && st.acc.includes('bandage')) {
      ctx.save();
      ctx.fillStyle = '#e9e5da';
      ctx.beginPath(); ctx.ellipse(0, -9 * s, 31.5 * s, 8.5 * s, -0.06, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d7d2c5';
      ctx.beginPath(); ctx.ellipse(24 * s, -8 * s, 6 * s, 4.4 * s, 0.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#b9b4a6'; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.moveTo(24 * s, -8 * s); ctx.lineTo(34 * s, -1 * s); ctx.stroke();
      ctx.restore();
    }
    if (st.acc && st.acc.includes('scarf')) {
      ctx.save();
      ctx.fillStyle = '#7c3a30';
      ctx.beginPath(); ctx.ellipse(0, 26 * s, 17 * s, 7.5 * s, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6b3128'; ctx.lineWidth = 4.4 * s;
      ctx.beginPath(); ctx.moveTo(-4 * s, 30 * s); ctx.quadraticCurveTo(-10 * s, 48 * s, -2 * s, 62 * s); ctx.stroke();
      ctx.restore();
    }
    if (st.acc && st.acc.includes('cap')) {
      ctx.save();
      ctx.fillStyle = '#232830';
      const fdir = (pose.headTurn || 0) >= 0 ? 1 : -1;
      ctx.beginPath(); ctx.arc(0, -4 * s, 32.5 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(fdir * 26 * s, -13 * s, 24 * s, 5.5 * s, fdir * 0.12, 0, TAU); ctx.fill();
      ctx.restore();
    }
    const hasMask = st.acc && st.acc.includes('mask');
    if (hasMask) {
      ctx.fillStyle = '#ddd8cc';
      ctx.strokeStyle = '#0a0b0d'; ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.ellipse(0, 0, 33.5 * s, 34 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#060708';
      ctx.beginPath(); ctx.ellipse(-11 * s, -3 * s, 7.5 * s, 11 * s, 0.12, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11 * s, -3 * s, 7.5 * s, 11 * s, -0.12, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#060708'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-19 * s, 12 * s); ctx.quadraticCurveTo(0, 26 * s, 19 * s, 12 * s); ctx.stroke();
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath(); ctx.moveTo(-19 * s, 12 * s); ctx.lineTo(-23 * s, 6 * s); ctx.moveTo(19 * s, 12 * s); ctx.lineTo(23 * s, 6 * s); ctx.stroke();
    }
    if (!hasMask && (st.eyesBlack || 0) > 0.5) {
      ctx.fillStyle = '#050608';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 7.6 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 7.6 * s, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#0c0e12';
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.fill();
    }
    if (st.acc && st.acc.includes('glasses')) {
      ctx.strokeStyle = '#10141a'; ctx.lineWidth = 2.2 * s;
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 8 * s, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(11 * s, -2 * s, 8 * s, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3 * s, -3 * s); ctx.lineTo(3 * s, -3 * s); ctx.stroke();
      ctx.fillStyle = 'rgba(190,205,220,0.16)';
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 8 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 8 * s, 0, TAU); ctx.fill();
    }
    if (st.acc && st.acc.includes('headset')) {
      ctx.strokeStyle = '#14171c'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.arc(0, -2 * s, 34 * s, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#14171c';
      ctx.beginPath(); ctx.ellipse(-30 * s, 0, 7 * s, 10 * s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(30 * s, 0, 7 * s, 10 * s, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#14171c'; ctx.lineWidth = 2.6 * s;
      ctx.beginPath(); ctx.moveTo(-30 * s, 8 * s); ctx.quadraticCurveTo(-26 * s, 22 * s, -12 * s, 24 * s); ctx.stroke();
      ctx.fillStyle = '#2a2e34';
      ctx.beginPath(); ctx.arc(-10 * s, 24 * s, 4 * s, 0, TAU); ctx.fill();
    }
    if (st.smile > 0.02) {
      ctx.strokeStyle = '#0c0e12'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.arc(0, 8 * s, 14 * s, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    }
    if ((st.sweat || 0) > 0.02) {
      const swm = mulberry32(Math.floor(t * 30) * 313 + 5);
      for (let i = 0; i < 3; i++) {
        const sy = ((t * 26 + i * 41) % 52) - 6;
        ctx.fillStyle = `rgba(190,215,235,${0.65 * (1 - sy / 52) * st.sweat})`;
        ctx.beginPath(); ctx.arc((-18 + i * 17) * s, (6 + sy) * s, 1.7 * s, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();
    return { handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]], head: [x + pose.headTurn * 24 * s, y + headY] };
}
})();
