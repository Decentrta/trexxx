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
    reachR: { lean: -0.06, headTilt: 0.05, headTurn: 0.3, crouch: 0, hipDrop: 0, thighL: 80, shinL: 76, Rs: 96, Re: -14, Ls: -6, Le: 10, Lh: -3, Lk: 3, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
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
    slamL: { lean: -0.3, headTilt: 0.1, headTurn: -0.25, crouch: 0.06, hipDrop: 0, thighL: 80, shinL: 76, Ls: -160, Le: -78, Rs: -20, Re: -30, Lh: -6, Lk: 6, Rh: 5, Rk: -5, phase: 0, cycle: 0 },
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
    const footL = seg(-hipW, hipY, Lh, legL, Lk, legS);
    const footR = seg(hipW, hipY, Rh, legL, Rk, legS);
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
    const cs2 = Math.cos(pose.lean), sn2 = Math.sin(pose.lean);
    const rot = p => [x + (p[0] * cs2 - (p[1] - pv) * sn2), y + (p[0] * sn2 + (p[1] - pv) * cs2) + pv];
    return {
      handL: rot(handL), handR: rot(handR),
      head: rot([pose.headTurn * 24 * s, headY]),
      footL: rot(footL), footR: rot(footR),
      hip: rot([0, hipY]),
    };
}

  // ── hijack palettes ─────────────────────────────────────────────────────
  PAL.arthur = { line: '#c9cdc4', face: 'white', shadow: '#0b0d10', blur: 14 };
  PAL.manager = { line: '#aeb4ba', face: 'white', shadow: '#0b0d10', blur: 14 };

  function kfStep(kfs, t, base) {
    if (kfs == null) return base;
    let v = kfs[0][1];
    for (const k of kfs) { if (t >= k[0]) v = k[1]; else break; }
    return v;
  }

  // ── monitor content ────────────────────────────────────────────────────
  function drawMovie(ctx, sx, sy, w, h, t) {
    const fm = mulberry32(Math.floor(t * 24) * 911 + 5);
    const fl = 0.82 + fm() * 0.18;
    ctx.save();
    ctx.globalAlpha = fl;
    const g = ctx.createLinearGradient(0, sy, 0, sy + h);
    g.addColorStop(0, '#9aa0a8'); g.addColorStop(0.55, '#5a5e66'); g.addColorStop(1, '#17181c');
    ctx.fillStyle = g; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = '#d8dbe0';
    ctx.beginPath(); ctx.arc(sx + w * 0.78, sy + h * 0.2, h * 0.075, 0, TAU); ctx.fill();
    ctx.fillStyle = '#101114';
    const drift = (t * 26) % (w * 0.7);
    for (let i = -1; i < 3; i++) {
      const px = sx + w * 0.1 + i * w * 0.24 + drift * 0.35;
      ctx.fillRect(px, sy + h * 0.3, Math.max(1.5, w * 0.008), h * 0.4);
      ctx.fillRect(px - w * 0.03, sy + h * 0.34, w * 0.068, h * 0.012);
    }
    const tx0 = sx - w * 0.2 + ((t * 34) % (w * 1.6));
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(tx0, sy + h * 0.56, w * 0.85, h * 0.2);
    ctx.fillStyle = 'rgba(235,230,205,0.85)';
    for (let i = 0; i < 6; i++) ctx.fillRect(tx0 + w * 0.05 + i * w * 0.13, sy + h * 0.6, w * 0.07, h * 0.09);
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(sx, sy + h * 0.76, w, h * 0.24);
    ctx.fillStyle = 'rgba(230,230,225,0.85)';
    ctx.font = `bold ${Math.max(9, h * 0.06)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText('REEL 4 — NIGHT PASSAGE', sx + w * 0.04, sy + h * 0.92);
    ctx.textAlign = 'right';
    ctx.fillText(`02:${String(10 + Math.floor(t) % 50).padStart(2, '0')}`, sx + w * 0.97, sy + h * 0.09);
    for (let i = 0; i < 3; i++) {
      const gx = sx + fm() * w;
      ctx.strokeStyle = 'rgba(240,240,240,0.2)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx, sy); ctx.lineTo(gx + (fm() - 0.5) * 6, sy + h); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,240,240,0.1)';
    for (let i = 0; i < (w * h) / 900; i++) ctx.fillRect(sx + fm() * w, sy + fm() * h, 1.6, 1.6);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let yy = sy; yy < sy + h; yy += 4) ctx.fillRect(sx, yy, w, 1.6);
    ctx.restore();
  }

  function drawStatic(ctx, sx, sy, w, h, t, amp) {
    const sm = mulberry32(Math.floor(t * 60) * 7717 + 13);
    ctx.fillStyle = '#0a0b0d'; ctx.fillRect(sx, sy, w, h);
    const a = amp == null ? 1 : amp;
    for (let i = 0; i < (w * h) / 48 * a; i++) {
      const v = Math.floor(sm() * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(sx + sm() * w, sy + sm() * h, 2.6, 2.2);
    }
    const band = sy + ((t * 240) % (h + 80)) - 40;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(sx, band, w, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let yy = sy; yy < sy + h; yy += 3.4) ctx.fillRect(sx, yy, w, 1.2);
  }

  function drawHijacker(ctx, sx, sy, w, h, t, R) {
    const jm = mulberry32(Math.floor(t * 30) * 331 + 29);
    const jx = (jm() - 0.5) * 5, jy = (jm() - 0.5) * 4;
    ctx.fillStyle = '#050608'; ctx.fillRect(sx, sy, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, w, h); ctx.clip();
    const cx2 = sx + w * 0.5 + jx, cy2 = sy + h * 0.42 + jy;
    const sc = h / 210;
    const tilt = Math.sin(t * 0.9) * 0.1 + (jm() - 0.5) * 0.04;
    ctx.save();
    ctx.translate(cx2, cy2); ctx.rotate(tilt);
    ctx.fillStyle = '#0d0e11';
    ctx.strokeStyle = '#1d2026'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30 * sc, 6 * sc);
    ctx.quadraticCurveTo(-38 * sc, 70 * sc, -26 * sc, 130 * sc);
    ctx.lineTo(26 * sc, 130 * sc);
    ctx.quadraticCurveTo(38 * sc, 70 * sc, 30 * sc, 6 * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#101218'; ctx.lineWidth = 9 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28 * sc, 16 * sc); ctx.lineTo(-44 * sc, 78 * sc); ctx.lineTo(-40 * sc, 128 * sc); ctx.stroke();
    const up = easeIO(clamp(R.hijArm, 0, 1));
    const ex = 28 + up * 26, ey = 16 - up * 66;
    ctx.beginPath(); ctx.moveTo(28 * sc, 16 * sc); ctx.lineTo(ex * sc, ey * sc); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex * sc, ey * sc); ctx.lineTo((ex + 6) * sc, (ey - 40) * sc); ctx.stroke();
    if (up > 0.5) {
      ctx.fillStyle = '#08090b';
      ctx.fillRect((ex + 2) * sc, (ey - 58) * sc, 11 * sc, 22 * sc);
      ctx.fillStyle = '#a32727';
      ctx.fillRect((ex + 4) * sc, (ey - 54) * sc, 7 * sc, 4 * sc);
    }
    ctx.save();
    ctx.translate(0, -26 * sc); ctx.rotate(Math.sin(t * 0.7) * 0.06);
    ctx.fillStyle = '#ddd8cc';
    ctx.strokeStyle = '#0a0b0d'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 24 * sc, 30 * sc, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#060708';
    ctx.beginPath(); ctx.ellipse(-9 * sc, -6 * sc, 5.5 * sc, 9 * sc, 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9 * sc, -6 * sc, 5.5 * sc, 9 * sc, -0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#060708'; ctx.lineWidth = 3.5 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16 * sc, 10 * sc); ctx.quadraticCurveTo(0, 24 * sc, 16 * sc, 10 * sc); ctx.stroke();
    ctx.lineWidth = 1.6 * sc;
    ctx.beginPath(); ctx.moveTo(-16 * sc, 10 * sc); ctx.lineTo(-19 * sc, 5 * sc); ctx.moveTo(16 * sc, 10 * sc); ctx.lineTo(19 * sc, 5 * sc); ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let yy = sy; yy < sy + h; yy += 3.6) ctx.fillRect(sx, yy, w, 1.3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(sx, sy, w, h * 0.05); ctx.fillRect(sx, sy + h * 0.95, w, h * 0.05);
    ctx.restore();
  }

  function drawFamily(ctx, sx, sy, w, h, t, R) {
    const gm = mulberry32(Math.floor(t * 24) * 401 + 7);
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, w, h); ctx.clip();
    const roll = R.famToss > 0.02 ? ((R.famToss * (0.4 + gm() * 0.6) * h * 0.6) % h) : 0;
    ctx.fillStyle = '#0c120c'; ctx.fillRect(sx, sy, w, h);
    ctx.save();
    ctx.translate(0, roll);
    ctx.fillStyle = '#141c14'; ctx.fillRect(sx, sy, w, h * 0.68);
    ctx.fillStyle = '#0e130e'; ctx.fillRect(sx, sy + h * 0.68, w, h * 0.32);
    const lg = ctx.createRadialGradient(sx + w * 0.18, sy + h * 0.34, 4, sx + w * 0.18, sy + h * 0.34, h * 0.55);
    lg.addColorStop(0, 'rgba(210,190,130,0.30)'); lg.addColorStop(1, 'rgba(210,190,130,0)');
    ctx.fillStyle = lg; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = '#26221a';
    ctx.fillRect(sx + w * 0.155, sy + h * 0.4, w * 0.02, h * 0.34);
    ctx.beginPath(); ctx.moveTo(sx + w * 0.12, sy + h * 0.4); ctx.lineTo(sx + w * 0.24, sy + h * 0.4); ctx.lineTo(sx + w * 0.21, sy + h * 0.28); ctx.lineTo(sx + w * 0.15, sy + h * 0.28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c241c';
    ctx.fillRect(sx + w * 0.3, sy + h * 0.52, w * 0.52, h * 0.2);
    ctx.fillRect(sx + w * 0.28, sy + h * 0.38, w * 0.05, h * 0.36);
    ctx.fillRect(sx + w * 0.79, sy + h * 0.38, w * 0.05, h * 0.36);
    const br = Math.sin(t * 1.1) * h * 0.008;
    ctx.fillStyle = '#39413a';
    ctx.beginPath(); ctx.ellipse(sx + w * 0.48, sy + h * 0.5 + br, w * 0.055, h * 0.085, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#454e46';
    ctx.beginPath(); ctx.arc(sx + w * 0.53, sy + h * 0.45 + br, w * 0.024, 0, TAU); ctx.fill();
    const br2 = Math.sin(t * 1.35 + 1) * h * 0.007;
    ctx.fillStyle = '#3a4038';
    ctx.beginPath(); ctx.ellipse(sx + w * 0.68, sy + h * 0.55 + br2, w * 0.04, h * 0.06, 0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + w * 0.71, sy + h * 0.5 + br2, w * 0.017, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(180,220,180,0.08)';
    for (let i = 0; i < (w * h) / 260; i++) ctx.fillRect(sx + gm() * w, sy + gm() * h, 2, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
    ctx.restore();
    ctx.fillStyle = 'rgba(220,235,220,0.75)';
    ctx.font = `${Math.max(8, h * 0.055)}px Arial`; ctx.textAlign = 'left';
    const mm = 47 + Math.floor(t / 6.8), hh = 2 + Math.floor(mm / 60);
    ctx.fillText(`LIVING_ROOM_CAM  ${String(hh).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`, sx + w * 0.05, sy + h * 0.1);
    if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = '#c23535'; ctx.beginPath(); ctx.arc(sx + w * 0.94, sy + h * 0.09, h * 0.018, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  function drawRules(ctx, sx, sy, w, h, t) {
    ctx.fillStyle = '#070404'; ctx.fillRect(sx, sy, w, h);
    const rm = mulberry32(Math.floor(t * 30) * 61 + 3);
    ctx.fillStyle = 'rgba(180,40,40,0.05)';
    for (let i = 0; i < (w * h) / 300; i++) ctx.fillRect(sx + rm() * w, sy + rm() * h, 2, 2);
    const rules = ['RULE 1', 'DO NOT CUT THE FEED.', 'RULE 2', 'DO NOT OPEN THE BOOTH DOOR.', 'RULE 3', 'OBEY THE BROADCAST.'];
    const on = [t > 106.5, t > 112.5, t > 118.5];
    ctx.textAlign = 'left';
    const fs = Math.max(9, h * 0.075);
    for (let i = 0; i < 3; i++) {
      if (!on[i]) continue;
      const y = sy + h * (0.26 + i * 0.24);
      const fl = 0.72 + rm() * 0.28;
      ctx.fillStyle = `rgba(217,52,52,${fl})`;
      ctx.font = `bold ${fs * 0.72}px Arial`;
      ctx.fillText(rules[i * 2], sx + w * 0.1, y);
      ctx.fillStyle = `rgba(232,226,214,${fl})`;
      ctx.font = `bold ${fs}px Arial`;
      ctx.fillText(rules[i * 2 + 1], sx + w * 0.1, y + fs * 1.2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
  }

  function drawHallway(ctx, sx, sy, w, h, t, R) {
    ctx.fillStyle = '#050607'; ctx.fillRect(sx, sy, w, h);
    const closer = clamp(R.shadowCloser, 0, 1);
    const depth = 1 - 0.62 * closer;
    const ix0 = sx + w * (0.5 - 0.30 * depth), ix1 = sx + w * (0.5 + 0.30 * depth);
    const iy0 = sy + h * (0.52 - 0.34 * depth), iy1 = sy + h * (0.52 + 0.36 * depth);
    ctx.fillStyle = '#101318';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ix0, iy0); ctx.lineTo(ix0, iy1); ctx.lineTo(sx, sy + h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx + w, sy); ctx.lineTo(ix1, iy0); ctx.lineTo(ix1, iy1); ctx.lineTo(sx + w, sy + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b0d10';
    ctx.beginPath(); ctx.moveTo(ix0, iy0); ctx.lineTo(ix1, iy0); ctx.lineTo(sx + w, sy); ctx.lineTo(sx, sy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#14161a';
    ctx.beginPath(); ctx.moveTo(ix0, iy1); ctx.lineTo(ix1, iy1); ctx.lineTo(sx + w, sy + h); ctx.lineTo(sx, sy + h); ctx.closePath(); ctx.fill();
    const lm = mulberry32(9);
    for (let i = 1; i <= 4; i++) {
      const q = i / 5;
      const lx = sx + w * 0.5, ly = sy + h * (0.52 - 0.34 * depth * (1 - q) - 0.06 * q);
      const lw2 = Math.max(1.5, w * 0.05 * depth * (1 - q) + 3);
      ctx.fillStyle = lm() > 0.15 ? 'rgba(190,200,190,0.5)' : 'rgba(190,200,190,0.12)';
      ctx.fillRect(lx - lw2 / 2, ly, lw2, Math.max(1.2, h * 0.012));
    }
    const shH = h * (0.34 + 0.5 * closer);
    const shW2 = shH * 0.24;
    const sway = Math.sin(t * 0.8) * shW2 * 0.06;
    const fy = sy + h * (0.52 + 0.36 * depth) + (1 - closer) * h * 0.1;
    ctx.save();
    ctx.translate(sx + w * 0.5 + sway, fy);
    ctx.fillStyle = '#04050a';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-shW2 * 0.5, -shH);
    ctx.quadraticCurveTo(-shW2 * 0.62, -shH * 0.55, -shW2 * 0.4, 0);
    ctx.lineTo(shW2 * 0.4, 0);
    ctx.quadraticCurveTo(shW2 * 0.62, -shH * 0.55, shW2 * 0.5, -shH);
    ctx.quadraticCurveTo(0, -shH * 1.08, -shW2 * 0.5, -shH);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#04050a'; ctx.lineWidth = shW2 * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-shW2 * 0.34, -shH * 0.72); ctx.lineTo(-shW2 * 0.52, -shH * 0.18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(shW2 * 0.34, -shH * 0.72); ctx.lineTo(shW2 * 0.52, -shH * 0.18); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(220,225,230,0.7)';
    ctx.font = `${Math.max(8, h * 0.05)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText('CAM 04 — HALLWAY B', sx + w * 0.05, sy + h * 0.09);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
  }

  function drawMorning(ctx, sx, sy, w, h, t) {
    const g = ctx.createLinearGradient(0, sy, 0, sy + h);
    g.addColorStop(0, '#3d5a74'); g.addColorStop(1, '#27394a');
    ctx.fillStyle = g; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = 'rgba(235,205,140,0.25)';
    ctx.beginPath(); ctx.arc(sx + w * 0.78, sy + h * 0.3, h * 0.19, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(235,205,140,0.9)';
    ctx.beginPath(); ctx.arc(sx + w * 0.78, sy + h * 0.3, h * 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b8352f'; ctx.fillRect(sx, sy + h * 0.7, w, h * 0.14);
    ctx.fillStyle = '#e8e2d2';
    ctx.font = `bold ${Math.max(8, h * 0.085)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText('CHANNEL 6 MORNING NEWS', sx + w * 0.05, sy + h * 0.8);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let yy = sy; yy < sy + h; yy += 3.4) ctx.fillRect(sx, yy, w, 1.3);
    const nm = mulberry32(Math.floor(t * 30) * 41 + 9);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < (w * h) / 700; i++) ctx.fillRect(sx + nm() * w, sy + nm() * h, 2, 2);
  }

  function drawBars(ctx, sx, sy, w, h, t) {
    const cols = ['#8a8a80', '#8a8a3f', '#3f8a8a', '#3f8a3f', '#8a3f8a', '#8a3f3f', '#3f3f8a'];
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 7; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(sx + (w / 7) * i, sy, w / 7 + 1, h); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
    ctx.font = `${Math.max(7, h * 0.05)}px Arial`; ctx.fillStyle = 'rgba(230,230,225,0.6)'; ctx.textAlign = 'center';
    ctx.fillText('CH 6 — PROGRAM', sx + w / 2, sy + h * 0.94);
  }

  function drawScreenContent(ctx, sx, sy, w, h, t, R, which) {
    const mode = which === 0 ? R.screenMode : R.deskMode;
    if (which === 0) {
      if (mode === 0) drawMovie(ctx, sx, sy, w, h, t);
      else if (mode === 1) drawStatic(ctx, sx, sy, w, h, t, 1);
      else if (mode === 2) drawHijacker(ctx, sx, sy, w, h, t, R);
      else if (mode === 3) { drawHijacker(ctx, sx, sy, w * 0.5, h, t, R); drawFamily(ctx, sx + w * 0.5, sy, w * 0.5, h, t, R); }
      else if (mode === 4) drawRules(ctx, sx, sy, w, h, t);
      else if (mode === 5) drawHallway(ctx, sx, sy, w, h, t, R);
      else if (mode === 6) { ctx.fillStyle = '#030405'; ctx.fillRect(sx, sy, w, h); }
      else drawMorning(ctx, sx, sy, w, h, t);
    } else {
      if (mode === 0) drawBars(ctx, sx, sy, w, h, t);
      else if (mode === 1) drawFamily(ctx, sx, sy, w, h, t, R);
      else {
        ctx.fillStyle = '#040507'; ctx.fillRect(sx, sy, w, h);
        ctx.fillStyle = '#4a2626';
        ctx.beginPath(); ctx.arc(sx + w - 12, sy + h - 12, 2, 0, TAU); ctx.fill();
      }
    }
  }

  // ── the booth ──────────────────────────────────────────────────────────
  function drawBooth(ctx, t, S, R, cam, toS, toY) {
    const z = cam.z;
    const by1 = toY(880), by0 = toY(380);
    ctx.fillStyle = '#23262c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 0, toS(150), H);
    ctx.fillRect(toS(1770), 0, W, H);
    ctx.fillStyle = '#191b1f';
    ctx.fillRect(0, by1, W, H - by1);
    ctx.fillStyle = '#15171b';
    ctx.fillRect(0, 0, W, by0);
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) { const px = toS(150 + i * 202.5); ctx.beginPath(); ctx.moveTo(px, by0); ctx.lineTo(px, by1); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(0, by1); ctx.lineTo(W, by1); ctx.stroke();
    // cable tray + sagging lines
    ctx.fillStyle = '#101216';
    ctx.fillRect(toS(150), toY(398), toS(1770) - toS(150), toY(414) - toY(398));
    ctx.strokeStyle = '#0c0e11'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let cxp = 170, first = 1; cxp < 1760; cxp += 46, first = 0) {
      const sag = Math.sin(cxp * 0.01) * 3;
      const px = toS(cxp), py = toY(406 + sag);
      if (first) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // fluorescent fixture + light pool
    const lit = R.roomLight < 0.1;
    const flick = lit && mulberry32(Math.floor(t * 30) * 3 + 1)() > 0.985 ? 0.4 : 1;
    const fx0 = toS(880), fx1 = toS(1080), fy0 = toY(400), fy1 = toY(416);
    ctx.fillStyle = lit ? `rgba(214,220,205,${0.85 * flick})` : '#3a3d42';
    ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    if (lit) {
      const lg = ctx.createRadialGradient((fx0 + fx1) / 2, by1, 10, (fx0 + fx1) / 2, by1, 640);
      lg.addColorStop(0, `rgba(200,208,190,${0.10 * flick})`);
      lg.addColorStop(1, 'rgba(200,208,190,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, by0, W, by1 - by0 + 140);
    }
    // wall clock — 2:00 AM + one minute every 6.8s
    const ccx = toS(244), ccy = toY(499), cr = 29 * z;
    ctx.fillStyle = '#d8d4c8';
    ctx.beginPath(); ctx.arc(ccx, ccy, cr, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0e1013'; ctx.lineWidth = 3 * z; ctx.stroke();
    const mm2 = Math.floor(t / 6.8);
    const ha = ((2 + mm2 / 60) / 12) * TAU - Math.PI / 2;
    const ma = (mm2 % 60) / 60 * TAU - Math.PI / 2;
    const sa = ((t / 6.8 * 60) % 60) / 60 * TAU - Math.PI / 2;
    ctx.strokeStyle = '#14161a'; ctx.lineWidth = 3 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(ha) * cr * 0.5, ccy + Math.sin(ha) * cr * 0.5); ctx.stroke();
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(ma) * cr * 0.74, ccy + Math.sin(ma) * cr * 0.74); ctx.stroke();
    ctx.strokeStyle = '#8a2b2b'; ctx.lineWidth = 1.2 * z;
    ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(sa) * cr * 0.82, ccy + Math.sin(sa) * cr * 0.82); ctx.stroke();
    // posters
    ctx.fillStyle = '#1c2a2a';
    ctx.fillRect(toS(1150), toY(430), toS(1330) - toS(1150), toY(610) - toY(430));
    ctx.strokeStyle = '#3c4448'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(toS(1150), toY(430), toS(1330) - toS(1150), toY(610) - toY(430));
    ctx.fillStyle = 'rgba(217,180,80,0.8)';
    ctx.font = `bold ${70 * z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('6', toS(1240), toY(540));
    ctx.font = `${13 * z}px Arial`;
    ctx.fillStyle = 'rgba(210,215,210,0.7)';
    ctx.fillText('CHANNEL 6', toS(1240), toY(575));
    ctx.fillStyle = '#2a2620';
    ctx.fillRect(toS(1380), toY(460), toS(1500) - toS(1380), toY(600) - toY(460));
    ctx.strokeStyle = '#443f36'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(toS(1380), toY(460), toS(1500) - toS(1380), toY(600) - toY(460));
    ctx.fillStyle = 'rgba(200,195,175,0.65)';
    for (let i = 0; i < 5; i++) ctx.fillRect(toS(1396), toY(486 + i * 22), (100 - i * 11) * z, 4 * z);
    // main wall monitor
    const mx0 = toS(280), my0 = toY(430), mx1 = toS(640), my1 = toY(670);
    ctx.fillStyle = '#101216';
    ctx.strokeStyle = '#0a0c0f'; ctx.lineWidth = 2;
    ctx.fillRect(mx0, my0, mx1 - mx0, my1 - my0);
    ctx.strokeRect(mx0, my0, mx1 - mx0, my1 - my0);
    ctx.fillStyle = '#0c0e11';
    ctx.fillRect(mx0 + 10 * z, my1, 16 * z, 10 * z);
    ctx.fillRect(mx1 - 26 * z, my1, 16 * z, 10 * z);
    const sxx0 = toS(298), syy0 = toY(448), sxx1 = toS(622), syy1 = toY(652);
    ctx.save();
    ctx.beginPath(); ctx.rect(sxx0, syy0, sxx1 - sxx0, syy1 - syy0); ctx.clip();
    drawScreenContent(ctx, sxx0, syy0, sxx1 - sxx0, syy1 - syy0, t, R, 0);
    ctx.restore();
    const glow = R.screenMode === 6 ? 0.06 : R.screenMode === 1 ? 0.4 : 0.3;
    const ggr = ctx.createRadialGradient((sxx0 + sxx1) / 2, (syy0 + syy1) / 2, 10, (sxx0 + sxx1) / 2, (syy0 + syy1) / 2, 540);
    ggr.addColorStop(0, `rgba(150,170,160,${glow})`); ggr.addColorStop(1, 'rgba(150,170,160,0)');
    ctx.fillStyle = ggr;
    ctx.fillRect(sxx0 - 300, syy0 - 260, sxx1 - sxx0 + 600, syy1 - syy0 + 560);
    // console riser + desk
    ctx.fillStyle = '#2a2d33';
    ctx.fillRect(toS(250), toY(690), toS(810) - toS(250), toY(756) - toY(690));
    ctx.fillStyle = '#22252a';
    ctx.fillRect(toS(250), toY(690), toS(810) - toS(250), 12 * z);
    ctx.fillStyle = '#2e3238';
    ctx.fillRect(toS(240), toY(756), toS(780) - toS(240), 16 * z);
    ctx.fillStyle = '#26292f';
    ctx.fillRect(toS(240), toY(772), toS(780) - toS(240), by1 - toY(772));
    ctx.strokeStyle = '#3c4046'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(toS(240), toY(756)); ctx.lineTo(toS(780), toY(756)); ctx.stroke();
    // button grid + LEDs on the riser face
    for (let r2 = 0; r2 < 2; r2++) {
      for (let c2 = 0; c2 < 12; c2++) {
        const bxp = toS(268 + c2 * 44), byp = toY(712 + r2 * 22);
        ctx.fillStyle = '#1b1e22';
        ctx.fillRect(bxp, byp, 24 * z, 12 * z);
        ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 1;
        ctx.strokeRect(bxp, byp, 24 * z, 12 * z);
      }
    }
    const ledCols = ['#5e2828', '#5e5428', '#2d5e34'];
    for (let i = 0; i < 6; i++) {
      const on = Math.sin(t * 2.4 + i * 1.9) > -0.2;
      ctx.fillStyle = on ? ledCols[i % 3] : '#1a1d21';
      ctx.beginPath(); ctx.arc(toS(278 + i * 40), toY(748), 3 * z, 0, TAU); ctx.fill();
    }
    // dial knob on the riser face
    const dxc = toS(690), dyc = toY(722), dr = 12 * z;
    ctx.fillStyle = '#191c20';
    ctx.beginPath(); ctx.arc(dxc, dyc, dr + 3 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#31353c';
    ctx.beginPath(); ctx.arc(dxc, dyc, dr, 0, TAU); ctx.fill();
    const dAng = lerp(-2.1, 1.05, clamp(R.dialTurn, 0, 1));
    ctx.strokeStyle = '#c9c39a'; ctx.lineWidth = 2.4 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dxc, dyc); ctx.lineTo(dxc + Math.sin(dAng) * dr, dyc - Math.cos(dAng) * dr); ctx.stroke();
    ctx.strokeStyle = '#4a4f57'; ctx.lineWidth = 1.2 * z;
    for (let i = 0; i <= 5; i++) {
      const ta = lerp(-2.1, 1.05, i / 5);
      ctx.beginPath();
      ctx.moveTo(dxc + Math.sin(ta) * (dr + 4 * z), dyc - Math.cos(ta) * (dr + 4 * z));
      ctx.lineTo(dxc + Math.sin(ta) * (dr + 8 * z), dyc - Math.cos(ta) * (dr + 8 * z));
      ctx.stroke();
    }
    // desk CRT (webcam feed)
    const cx0 = toS(466), cy0 = toY(584), cx1 = toS(634), cy1 = toY(756);
    ctx.fillStyle = '#1d2126';
    ctx.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 2; ctx.strokeRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    const dsx0 = toS(484), dsy0 = toY(600), dsx1 = toS(616), dsy1 = toY(740);
    ctx.save();
    ctx.beginPath(); ctx.rect(dsx0, dsy0, dsx1 - dsx0, dsy1 - dsy0); ctx.clip();
    drawScreenContent(ctx, dsx0, dsy0, dsx1 - dsx0, dsy1 - dsy0, t, R, 1);
    ctx.restore();
    const dglow = R.deskMode === 2 ? 0.04 : 0.22;
    const dg2 = ctx.createRadialGradient((dsx0 + dsx1) / 2, (dsy0 + dsy1) / 2, 6, (dsx0 + dsx1) / 2, (dsy0 + dsy1) / 2, 300);
    dg2.addColorStop(0, `rgba(140,165,150,${dglow})`); dg2.addColorStop(1, 'rgba(140,165,150,0)');
    ctx.fillStyle = dg2;
    ctx.fillRect(dsx0 - 200, dsy0 - 180, dsx1 - dsx0 + 400, dsy1 - dsy0 + 400);
    // desk mic
    const mbx = toS(762), mby = toY(756);
    ctx.strokeStyle = '#15171b'; ctx.lineWidth = 4 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mbx, mby); ctx.quadraticCurveTo(mbx - 6 * z, toY(720), mbx, toY(690)); ctx.stroke();
    ctx.fillStyle = '#2c3036';
    ctx.beginPath(); ctx.ellipse(mbx, toY(684), 8 * z, 11 * z, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#43484f'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(mbx, toY(684), 8 * z, 11 * z, 0, 0, TAU); ctx.stroke();
    // coffee cup on the riser top
    const cpx = toS(735);
    if (R.cupSpill < 0.5) {
      ctx.fillStyle = '#7a7468';
      ctx.fillRect(cpx - 7 * z, toY(690) - 17 * z, 14 * z, 17 * z);
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath(); ctx.ellipse(cpx, toY(690) - 17 * z, 7 * z, 2.6 * z, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a7468'; ctx.lineWidth = 2.4 * z;
      ctx.beginPath(); ctx.arc(cpx + 10 * z, toY(690) - 9 * z, 4.5 * z, -1.2, 1.2); ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(cpx + 4 * z, toY(690) - 4 * z); ctx.rotate(-1.15);
      ctx.fillStyle = '#7a7468';
      ctx.fillRect(-7 * z, -17 * z, 14 * z, 17 * z);
      ctx.restore();
      ctx.fillStyle = 'rgba(58,44,28,0.85)';
      ctx.beginPath(); ctx.ellipse(cpx + 10 * z, toY(690) - 2 * z, 26 * z, 4.5 * z, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cpx + 24 * z, toY(690) - 1 * z, 10 * z, 2.6 * z, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(58,44,28,0.55)';
      ctx.fillRect(cpx + 30 * z, toY(690), 3 * z, (10 + Math.sin(t * 2) * 3) * z);
    }
    // wall kill-switch box
    const kx0 = toS(680), ky0 = toY(530), kx1 = toS(720), ky1 = toY(590);
    ctx.fillStyle = killDeadBoxCol(R.killDead);
    ctx.fillRect(kx0, ky0, kx1 - kx0, ky1 - ky0);
    ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 2; ctx.strokeRect(kx0, ky0, kx1 - kx0, ky1 - ky0);
    ctx.fillStyle = R.killDead > 0.5 ? '#26100e' : '#a32727';
    ctx.beginPath(); ctx.arc((kx0 + kx1) / 2, (ky0 + ky1) / 2, 9 * z, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 1.4; ctx.stroke();
    if (R.killDead > 0.5) {
      ctx.fillStyle = 'rgba(20,18,16,0.55)';
      ctx.beginPath(); ctx.arc((kx0 + kx1) / 2, (ky0 + ky1) / 2, 16 * z, 0, TAU); ctx.fill();
      const smk = mulberry32(Math.floor(t * 20) * 71 + 3);
      ctx.fillStyle = 'rgba(150,150,150,0.16)';
      for (let i = 0; i < 5; i++) {
        const sy2 = ((t * 40 + i * 30) % 90);
        ctx.beginPath(); ctx.arc((kx0 + kx1) / 2 + (smk() - 0.5) * 22 * z, (ky0 + ky1) / 2 - sy2 * z, (3 + i * 1.6) * z, 0, TAU); ctx.fill();
      }
    }
    // chair
    ctx.fillStyle = '#26292f';
    ctx.fillRect(toS(800), toY(806), toS(880) - toS(800), 12 * z);
    ctx.fillRect(toS(868), toY(700), 12 * z, toY(812) - toY(700));
    ctx.strokeStyle = '#191c20'; ctx.lineWidth = 5 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(toS(806), toY(818)); ctx.lineTo(toS(800), by1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(874), toY(818)); ctx.lineTo(toS(880), by1); ctx.stroke();
    // ON AIR sign + door
    const oax0 = toS(1500), oay0 = toY(478), oax1 = toS(1610), oay1 = toY(518);
    ctx.fillStyle = '#14161a';
    ctx.fillRect(oax0, oay0, oax1 - oax0, oay1 - oay0);
    ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 2; ctx.strokeRect(oax0, oay0, oax1 - oax0, oay1 - oay0);
    ctx.fillStyle = t > 40 ? '#d93434' : '#5e2020';
    ctx.font = `bold ${22 * z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('ON AIR', (oax0 + oax1) / 2, (oay0 + oay1) / 2 + 8 * z);
    if (t > 40) {
      const og = ctx.createRadialGradient((oax0 + oax1) / 2, (oay0 + oay1) / 2, 4, (oax0 + oax1) / 2, (oay0 + oay1) / 2, 130);
      og.addColorStop(0, 'rgba(217,52,52,0.16)'); og.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = og;
      ctx.fillRect(oax0 - 110, oay0 - 110, oax1 - oax0 + 220, oay1 - oay0 + 220);
    }
    const drx0 = toS(1580), drx1 = toS(1700), dry0 = toY(550);
    if (R.doorOpen > 0.02) {
      ctx.fillStyle = '#07080b';
      ctx.fillRect(drx0, dry0, drx1 - drx0, by1 - dry0);
      ctx.fillStyle = 'rgba(255,238,205,0.10)';
      ctx.beginPath();
      ctx.moveTo(drx0, dry0); ctx.lineTo(drx0 - 240 * z, by1);
      ctx.lineTo(drx1 + 60 * z, by1); ctx.lineTo(drx1, dry0);
      ctx.closePath(); ctx.fill();
    }
    ctx.save();
    let dEdge = 0;
    if (R.doorOpen > 0.02) {
      const da = easeIO(clamp(R.doorOpen, 0, 1));
      const sw = Math.max(Math.cos(da * 1.35), 0.05);
      dEdge = 1 - sw;
      ctx.translate(drx1, 0);
      ctx.scale(sw, 1);
      ctx.translate(-drx1, 0);
    }
    ctx.fillStyle = '#2c3037';
    ctx.fillRect(drx0, dry0, drx1 - drx0, by1 - dry0);
    ctx.strokeStyle = '#17191d'; ctx.lineWidth = 2;
    ctx.strokeRect(drx0, dry0, drx1 - drx0, by1 - dry0);
    ctx.fillStyle = '#333a42';
    ctx.fillRect(toS(1615), toY(585), toS(1665) - toS(1615), toY(645) - toY(585));
    if (R.doorFig > 0.05 && R.doorOpen < 0.5) {
      const wm = clamp(R.doorFig * 1.05, 0, 0.94);
      const wflick = mulberry32(Math.floor(t * 14) * 37 + 5)() > 0.25 ? 1 : 0.35;
      const wxm = toS(1615) + 8 * z, wym = toY(585) + 4 * z;
      ctx.save();
      ctx.beginPath(); ctx.rect(wxm, wym, (toS(1665) - toS(1615)) - 16 * z, (toY(645) - toY(585)) - 8 * z); ctx.clip();
      ctx.fillStyle = `rgba(120,130,142,${0.16 * wm * wflick})`;
      ctx.fillRect(wxm, wym, (toS(1665) - toS(1615)) - 16 * z, (toY(645) - toY(585)) - 8 * z);
      ctx.fillStyle = `rgba(3,4,7,${wm * wflick})`;
      ctx.beginPath();
      ctx.ellipse(wxm + 20 * z, wym + 30 * z, 11 * z, 13 * z, 0, 0, TAU);
      ctx.ellipse(wxm + 20 * z, wym + 62 * z, 17 * z, 36 * z, 0, 0, TAU);
      ctx.fill();
      if (wm > 0.45) {
        ctx.fillStyle = `rgba(217,52,52,${0.5 * wm * wflick})`;
        ctx.beginPath();
        ctx.arc(wxm + 16 * z, wym + 28 * z, 1.6 * z, 0, TAU);
        ctx.arc(wxm + 24 * z, wym + 28 * z, 1.6 * z, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(20,23,28,0.8)'; ctx.lineWidth = 1.4 * z;
      for (let i = 1; i < 4; i++) {
        const wx = wxm + ((toS(1665) - toS(1615)) - 16 * z) * i / 4;
        ctx.beginPath(); ctx.moveTo(wx, wym); ctx.lineTo(wx, wym + (toY(645) - toY(585)) - 8 * z); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#4a4f57'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(drx1 - 14 * z, toY(712)); ctx.lineTo(drx1 - 14 * z, toY(742)); ctx.stroke();
    ctx.fillStyle = '#26292f';
    ctx.fillRect(drx0 + 6 * z, toY(516), drx1 - drx0 - 12 * z, toY(544) - toY(516));
    ctx.fillStyle = 'rgba(205,210,200,0.7)';
    ctx.font = `${11 * z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('STUDIO B', (drx0 + drx1) / 2, (toY(516) + toY(544)) / 2 + 4 * z);
    ctx.restore();
    if (dEdge > 0.06) {
      ctx.fillStyle = '#22262d';
      ctx.fillRect(drx1 - 12 * z, dry0, 12 * z, by1 - dry0);
      ctx.fillStyle = '#3d434b';
      ctx.fillRect(drx1 - 5 * z, dry0 + (by1 - dry0) * 0.32, 3.4 * z, (by1 - dry0) * 0.3);
    }
    if (R.doorFig > 0.15 && R.doorOpen < 0.5) {
      const gm = clamp(R.doorFig * 0.95, 0, 0.85);
      ctx.fillStyle = `rgba(255,238,205,${0.12 * (1 - gm * 0.6)})`;
      ctx.fillRect(drx0 + 4 * z, by1, drx1 - drx0 - 8 * z, 4.5 * z);
      ctx.fillStyle = `rgba(2,3,5,${gm})`;
      const fsh = mulberry32(Math.floor(t * 9) * 19 + 2)() > 0.2 ? 1 : 0.55;
      ctx.globalAlpha *= fsh;
      ctx.beginPath();
      ctx.ellipse(toS(1626), by1 + 2 * z, 7 * z, 4.6 * z, 0, 0, TAU);
      ctx.ellipse(toS(1656), by1 + 2 * z, 7 * z, 4.6 * z, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha /= fsh;
    }
  }

  function killDeadBoxCol(kd) {
    return kd > 0.5 ? '#26221f' : '#3a3f46';
  }

  // ── the car ────────────────────────────────────────────────────────────
  // ── outside: what the glass shows ─────────────────────────────────
  function drawFogInto(ctx, x0, y0, x1, y1, f, t, seed) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    const base = 0.55 + 0.4 * f;
    g.addColorStop(0, `rgba(196,201,210,${base})`);
    g.addColorStop(0.55, `rgba(168,174,184,${base * 0.96})`);
    g.addColorStop(1, `rgba(120,126,136,${base * 0.85})`);
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const fm = mulberry32(Math.floor(t * 11) * 31 + seed);
    ctx.fillStyle = `rgba(228,232,238,${0.14 * (0.4 + 0.6 * f)})`;
    for (let i = 0; i < 9; i++) {
      const fx = x0 + fm() * (x1 - x0), fy = y0 + fm() * (y1 - y0), fr = (18 + fm() * 46);
      ctx.beginPath(); ctx.arc(fx + Math.sin(t * 0.7 + i) * 10, fy, fr, 0, TAU); ctx.fill();
    }
  }
  function glowEyes(ctx, cx, cy, s, t, col) {
    ctx.fillStyle = col || '#e8e4c8';
    ctx.shadowColor = col || '#e8e4c8'; ctx.shadowBlur = 6 * s;
    ctx.beginPath(); ctx.arc(cx - 4.6 * s, cy, 1.7 * s, 0, TAU); ctx.arc(cx + 4.6 * s, cy, 1.7 * s, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
  }
  function drawChild(ctx, cx, gy, hgt, t, waving, snap) {
    const s = hgt / 100;
    ctx.strokeStyle = '#07080b'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, gy - 44 * s); ctx.lineTo(cx - 7 * s, gy); ctx.moveTo(cx, gy - 44 * s); ctx.lineTo(cx + 7 * s, gy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, gy - 42 * s); ctx.lineTo(cx, gy - 14 * s); ctx.stroke();
    const wa = waving ? Math.sin(t * 5) * 0.5 : 0;
    ctx.beginPath(); ctx.moveTo(cx, gy - 36 * s); ctx.lineTo(cx - 10 * s, gy - 26 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, gy - 36 * s); ctx.lineTo(cx + (waving ? 12 : 8) * s, gy - (36 + (waving ? 16 + wa * 8 : 4)) * s); ctx.stroke();
    if (waving) {
      ctx.strokeStyle = '#07080b'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(cx + 12 * s, gy - 52 * s - wa * 8 * s); ctx.lineTo(cx + 16 * s, gy - 38 * s); ctx.stroke();
      ctx.fillStyle = '#c85a6a';
      ctx.beginPath(); ctx.arc(cx + 16 * s, gy - 36 * s, 4.4 * s, 0, TAU); ctx.fill();
    } else {
      ctx.strokeStyle = '#07080b'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(cx + 8 * s, gy - 40 * s); ctx.lineTo(cx + 11 * s, gy - 30 * s); ctx.stroke();
      ctx.fillStyle = '#c85a6a';
      ctx.beginPath(); ctx.arc(cx + 11 * s, gy - 28 * s, 4 * s, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#07080b';
    ctx.beginPath(); ctx.arc(cx, gy - 48 * s, 9 * s, 0, TAU); ctx.fill();
    const hrot = snap ? Math.sin(t * 24) * 0.06 : 0;
    glowEyes(ctx, cx + hrot * 30, gy - 48 * s, s, t);
  }
  function drawBangKids(ctx, t, amt, rects) {
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i], ph = Math.floor(t * 5.2) % 2;
      const jx = Math.sin(t * 21 + i * 2.4) * 3 * amt * (ph ? 1 : 0.4);
      const cx = r[0] + (r[2] - r[0]) * (0.3 + 0.2 * i), gy = r[3] - 6;
      const s = Math.max(0.1, (r[3] - r[1]) / 260);
      ctx.save(); ctx.globalAlpha = 0.95 * amt;
      ctx.strokeStyle = '#030407'; ctx.lineWidth = 7.5 * s; ctx.lineCap = 'round';
      const ay = gy - (ph ? 118 : 130) * s;
      ctx.beginPath(); ctx.moveTo(cx - 8 * s, gy - 60 * s); ctx.lineTo(cx - 8 * s + jx, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 8 * s, gy - 60 * s); ctx.lineTo(cx + 8 * s + jx * 0.7, ay + 6 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, gy - 58 * s); ctx.lineTo(cx, gy - 14 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, gy - 14 * s); ctx.lineTo(cx - 10 * s, gy); ctx.moveTo(cx, gy - 14 * s); ctx.lineTo(cx + 10 * s, gy); ctx.stroke();
      ctx.fillStyle = '#030407';
      ctx.beginPath(); ctx.arc(cx - 8 * s + jx, ay, 5.5 * s, 0, TAU); ctx.arc(cx + 8 * s + jx * 0.7, ay + 6 * s, 5.5 * s, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + jx * 0.5, gy - 76 * s, 14 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0c0e14';
      ctx.beginPath(); ctx.ellipse(cx + 20 * s + jx, gy - 66 * s, 7 * s, 5 * s, 0, 0, TAU); ctx.fill();
      glowEyes(ctx, cx + jx * 0.5, gy - 76 * s, s * 1.7, t, '#ffdf8e');
      ctx.restore();
    }
  }
  function drawCracks(ctx, x0, y0, x1, y1, amt, t, pts) {
    if (amt <= 0.02) return;
    ctx.save(); ctx.globalAlpha = Math.min(0.9, amt);
    for (let i = 0; i < pts.length; i++) {
      const px = x0 + (x1 - x0) * pts[i][0], py = y0 + (y1 - y0) * pts[i][1];
      const cm = mulberry32(100 + i * 17);
      const n = 5 + Math.floor(amt * 4);
      ctx.strokeStyle = `rgba(235,242,248,${0.45 + 0.4 * amt})`; ctx.lineWidth = 1.3 + 1.7 * amt;
      for (let k = 0; k < n; k++) {
        let a = cm() * TAU, r = 0;
        ctx.beginPath(); ctx.moveTo(px, py);
        for (let q = 0; q < 4; q++) {
          r += (12 + cm() * 26) * amt * (0.4 + 0.6 * Math.sin(Math.PI * q / 4));
          const rr = r + (cm() - 0.5) * 8;
          ctx.lineTo(px + Math.cos(a + (cm() - 0.5) * 0.7) * rr, py + Math.sin(a + (cm() - 0.5) * 0.7) * rr);
        }
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(240,246,252,${0.4 * amt})`;
      ctx.beginPath(); ctx.arc(px, py, 12 * amt + 4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function glassFog(ctx, x0, y0, x1, y1, amt) {
    if (amt <= 0.02) return;
    const g = ctx.createRadialGradient((x0 + x1) / 2, y1, 10, (x0 + x1) / 2, y1, (x1 - x0) * 0.62);
    g.addColorStop(0, `rgba(215,222,230,${0.5 * amt})`);
    g.addColorStop(1, 'rgba(215,222,230,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  // ── the car (night, fog outside) ──────────────────────────────────
  function drawCar(ctx, t, S, R, cam, toS, toY) {
    const z = cam.z;
    const bx0 = toS(4300), bx1 = toS(5500);
    ctx.fillStyle = '#101115'; ctx.fillRect(0, 0, W, H);
    const f = clamp(R.fog, 0, 1), dead = R.engineDie > 0.5;
    const interior = R.domeLight > 0.02 ? 0.16 + 0.3 * R.domeLight : 0;
    // rear window (behind the B-pillar): fog wall behind
    const rw0 = 3960, rw1 = 4256;
    const rwp = [[rw0 + 14, 690], [rw1, 690], [rw1, 452], [rw1 - 90, 426], [rw0 + 26, 446]];
    const tracePoly = (pts, close) => {
      ctx.beginPath();
      ctx.moveTo(toS(pts[0][0]), toY(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(toS(pts[i][0]), toY(pts[i][1]));
      if (close) ctx.closePath();
    };
    ctx.save();
    tracePoly(rwp, true); ctx.clip();
    drawFogInto(ctx, toS(rw0), toY(424), toS(rw1), toY(690), f, t, 3);
    if (R.childNear > 0.2 && f > 0.6) {
      const c2 = clamp(R.childNear, 0, 1);
      drawChild(ctx, toS(4100), toY(676), 120 * z * (0.8 + 0.25 * c2), t, false, false);
    }
    if (R.bang > 0.05) drawBangKids(ctx, t, R.bang, [[toS(3990), toY(500), toS(4230), toY(688)]]);
    drawCracks(ctx, toS(rw0), toY(424), toS(rw1), toY(690), R.crack * 0.8, t, [[0.45, 0.5]]);
    glassFog(ctx, toS(rw0), toY(424), toS(rw1), toY(690), Math.max(R.breathe * 0.5, R.figLean * 0.4));
    ctx.restore();
    ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 3 * z;
    tracePoly(rwp, true); ctx.stroke();
    // rear bench
    ctx.fillStyle = '#1d2026';
    ctx.fillRect(toS(3950), toY(700), toS(4260) - toS(3950), toY(790) - toY(700));
    // B-pillar
    ctx.fillStyle = '#12151a';
    ctx.fillRect(toS(4256), toY(424), toS(4312) - toS(4256), toY(880) - toY(424));
    ctx.fillStyle = '#22262c';
    ctx.fillRect(toS(4262), toY(424), 5 * z, toY(880) - toY(424));
    // driver door panel + window
    ctx.fillStyle = '#191c21';
    ctx.fillRect(bx0, toY(690), toS(4620) - bx0, toY(880) - toY(690));
    ctx.fillStyle = '#22262c';
    ctx.fillRect(bx0 + 10 * z, toY(742), toS(4620) - bx0 - 20 * z, 16 * z);
    ctx.fillStyle = dead ? '#14161a' : '#2a2f37';
    ctx.beginPath(); ctx.arc(toS(4380), toY(760), 7 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#262a31';
    ctx.fillRect(toS(4440), toY(788), toS(4610) - toS(4440), 20 * z);
    ctx.fillStyle = '#343a43';
    ctx.fillRect(toS(4310), toY(690), toS(4612) - toS(4310), 7 * z);
    const dwp = [[4310, 688], [4612, 674], [4612, 470], [4562, 434], [4340, 434]];
    ctx.save();
    tracePoly(dwp, true); ctx.clip();
    drawFogInto(ctx, bx0 + 8, toY(430), toS(4616) - 8, toY(688), f, t, 7);
    if (f > 0.5 && R.childNear > 0.05) {
      const c2 = clamp(R.childNear, 0, 1);
      const bases = [[4385, 148], [4470, 172], [4555, 138]];
      for (let i = 0; i < 3; i++) {
        const grow = clamp((R.childNear - (0.1 + i * 0.18)) * 2.2, 0, 1);
        if (grow <= 0.02) continue;
        drawChild(ctx, toS(bases[i][0]), toY(676), bases[i][1] * z * (0.85 + 0.3 * grow), t, false, false);
      }
    }
    if (R.headSnap > 0.05 && R.childNear > 0.1) {
      drawChild(ctx, toS(4470), toY(676), 172 * z, t, false, true);
    }
    if (R.bang > 0.05) drawBangKids(ctx, t, R.bang, [[toS(4330), toY(470), toS(4590), toY(688)]]);
    drawCracks(ctx, bx0 + 8, toY(430), toS(4616), toY(688), R.crack, t, [[0.35, 0.55], [0.72, 0.4]]);
    glassFog(ctx, bx0 + 8, toY(430), toS(4616), toY(688), R.breathe * 0.7);
    ctx.restore();
    ctx.fillStyle = '#121419';
    ctx.fillRect(toS(4336), toY(428), toS(4566) - toS(4336), 7 * z);
    ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 3 * z;
    tracePoly(dwp, true); ctx.stroke();
    // side mirror outside the door glass
    const smx = toS(4630), smy = toY(500);
    ctx.strokeStyle = '#0d0f13'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(toS(4614), toY(540)); ctx.lineTo(smx, smy); ctx.stroke();
    ctx.fillStyle = '#17191e';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(smx, smy - 15 * z, 36 * z, 30 * z, 6 * z); else ctx.rect(smx, smy - 15 * z, 36 * z, 30 * z);
    ctx.fill();
    ctx.fillStyle = 'rgba(140,150,165,0.26)';
    ctx.fillRect(smx + 4 * z, smy - 11 * z, 28 * z, 22 * z);
    // note fluttering at the sill, visible while he grabs it
    if (R.noteGrab > 0.02) {
      const ng3 = clamp(R.noteGrab, 0, 1);
      const nx = toS(4540), ny = toY(745);
      const flut = Math.sin(t * 9.3) * 0.12;
      ctx.save(); ctx.globalAlpha = Math.min(1, ng3 * 1.6);
      ctx.translate(nx, ny); ctx.rotate(flut);
      ctx.fillStyle = '#e8e4d4';
      ctx.fillRect(-24 * z, -30 * z, 48 * z, 60 * z);
      ctx.fillStyle = 'rgba(60,60,70,0.55)';
      for (let li = 0; li < 4; li++) ctx.fillRect(-16 * z, (-20 + li * 12) * z, 32 * z, 2 * z);
      ctx.restore();
    }
    // headliner + sloped roof
    ctx.fillStyle = '#17191e';
    ctx.beginPath();
    ctx.moveTo(toS(4256), toY(424)); ctx.lineTo(toS(4256), toY(386));
    ctx.lineTo(toS(4700), toY(344)); ctx.lineTo(toS(4980), toY(378));
    ctx.lineTo(toS(5470), toY(372)); ctx.lineTo(toS(5470), toY(430));
    ctx.lineTo(toS(4256), toY(430));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(190,198,210,0.07)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(toS(4256), toY(386)); ctx.lineTo(toS(4700), toY(344)); ctx.lineTo(toS(4980), toY(378)); ctx.stroke();
    if (interior > 0) {
      const dg = ctx.createRadialGradient(toS(5020), toY(405), 6, toS(5020), toY(405), 480 * z);
      dg.addColorStop(0, `rgba(255,228,180,${0.34 * R.domeLight})`);
      dg.addColorStop(1, 'rgba(255,228,180,0)');
      ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = '#262a31';
    ctx.fillRect(toS(4980), toY(398), 80 * z, 14 * z);
    ctx.fillStyle = interior > 0 ? 'rgba(255,228,180,0.85)' : 'rgba(90,95,105,0.5)';
    ctx.fillRect(toS(4988), toY(402), 64 * z, 6 * z);
    // windshield: fog / highway / gas station
    const wxs0 = toS(4950), wxs1 = toS(5400), wys0 = toY(384), wys1 = toY(688);
    ctx.save();
    ctx.beginPath(); ctx.rect(wxs0, wys0, wxs1 - wxs0, wys1 - wys0); ctx.clip();
    if (f < 0.55) {
      const ng = ctx.createLinearGradient(0, wys0, 0, wys1);
      ng.addColorStop(0, '#0a0d16'); ng.addColorStop(0.6, '#0d1119'); ng.addColorStop(1, '#05070c');
      ctx.fillStyle = ng; ctx.fillRect(wxs0, wys0, wxs1 - wxs0, wys1 - wys0);
      ctx.fillStyle = '#04060a'; ctx.fillRect(wxs0, wys1 - 120 * z, wxs1 - wxs0, 120 * z);
      ctx.fillStyle = 'rgba(200,205,190,0.5)';
      const dashSpacing = 150 * z, off = (t * 340) % dashSpacing;
      for (let i = 0; i < 4; i++) {
        const dy = wys1 - 60 * z - i * dashSpacing + off;
        if (dy > wys0 + 10 && dy < wys1) ctx.fillRect((wxs0 + wxs1) / 2 - 26 * z, dy, 52 * z, 5 * z);
      }
    } else {
      drawFogInto(ctx, wxs0, wys0, wxs1, wys1, f, t, 11);
      ctx.fillStyle = 'rgba(20,24,30,0.7)'; ctx.fillRect(wxs0, wys1 - 60 * z, wxs1 - wxs0, 60 * z);
      if (!dead && R.highBeam > 0.2) {
        for (const hbx of [wxs0 + 40 * z, wxs1 - 90 * z]) {
          const hg = ctx.createLinearGradient(0, wys1 - 40 * z, 0, wys1 - 200 * z);
          hg.addColorStop(0, `rgba(255,244,205,${0.5 * R.highBeam * (1 - f * 0.4)})`);
          hg.addColorStop(1, 'rgba(255,244,205,0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.moveTo(hbx, wys1 - 30 * z); ctx.lineTo(hbx - 90 * z, wys1 - 210 * z);
          ctx.lineTo(hbx + 90 * z, wys1 - 210 * z); ctx.closePath(); ctx.fill();
        }
      }
    }
    if (R.childRoad > 0.02 && f > 0.5) {
      const cr = clamp(R.childRoad, 0, 1);
      const ap = 0.86 + 0.14 * cr;
      drawChild(ctx, (wxs0 + wxs1) * 0.5 + (1 - cr) * 60 * z, wys1 - 44 * z, (120 + 60 * cr) * z, t, true, false);
      ctx.save(); ctx.globalAlpha = ap;
      ctx.restore();
    }
    if (R.neon > 0.02) {
      const nn = clamp(R.neon, 0, 1);
      const gx = wxs0 + (wxs1 - wxs0) * 0.28, gy = wys0 + (wys1 - wys0) * 0.3;
      const ng2 = ctx.createRadialGradient(gx, gy, 4, gx, gy, 320 * z * (0.5 + 0.5 * nn));
      ng2.addColorStop(0, `rgba(255,120,90,${0.34 * nn})`);
      ng2.addColorStop(0.5, `rgba(90,160,220,${0.14 * nn})`);
      ng2.addColorStop(1, 'rgba(90,160,220,0)');
      ctx.fillStyle = ng2; ctx.fillRect(wxs0, wys0, wxs1 - wxs0, wys1 - wys0);
      ctx.fillStyle = `rgba(255,170,120,${0.75 * nn})`;
      ctx.fillRect(gx - 70 * z, gy - 20 * z, 140 * z, 40 * z);
      ctx.fillStyle = `rgba(40,20,14,${0.85 * nn})`;
      ctx.font = `bold ${22 * z}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('GAS', gx, gy + 8 * z);
      const flick = mulberry32(Math.floor(t * 8) * 13 + 1)() > 0.12 ? 1 : 0.35;
      ctx.fillStyle = `rgba(255,225,170,${0.5 * nn * flick})`;
      ctx.fillRect(gx - 58 * z, gy + 30 * z, 116 * z, 20 * z);
      ctx.fillStyle = `rgba(30,26,20,${0.9 * nn})`;
      ctx.font = `bold ${13 * z}px Arial`;
      ctx.fillText('OPEN', gx, gy + 44 * z);
    }
    if (R.attend > 0.02) {
      const an = clamp(R.attend, 0, 1);
      const fl2 = clamp(R.attFloat, 0, 1);
      const ax = wxs0 + (wxs1 - wxs0) * 0.62, gy = wys1 - 70 * z;
      const lift = fl2 * (16 + Math.sin(t * 1.7) * 5) * z;
      ctx.save(); ctx.globalAlpha = an;
      ctx.fillStyle = 'rgba(16,18,24,0.8)';
      ctx.fillRect(ax - 90 * z, gy + 24 * z, 180 * z, 10 * z);
      const s = z * 1.06;
      ctx.strokeStyle = '#0a0c11'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
      const dy2 = -lift;
      ctx.beginPath();
      ctx.moveTo(ax, gy - 130 * s + dy2); ctx.lineTo(ax - 10 * s, gy + dy2);
      ctx.moveTo(ax, gy - 130 * s + dy2); ctx.lineTo(ax + 11 * s, gy + dy2);
      ctx.moveTo(ax, gy - 126 * s + dy2); ctx.lineTo(ax, gy - 52 * s + dy2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax, gy - 116 * s + dy2); ctx.lineTo(ax - 16 * s, gy - 88 * s + dy2); ctx.stroke();
      const wv = Math.sin(t * 4.6) * 0.35;
      ctx.beginPath(); ctx.moveTo(ax, gy - 116 * s + dy2); ctx.lineTo(ax + 20 * s, gy - (146 + wv * 12) * s + dy2); ctx.stroke();
      ctx.fillStyle = '#0a0c11';
      ctx.beginPath(); ctx.arc(ax, gy - 142 * s + dy2, 12.5 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(210,214,220,0.5)'; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.arc(ax, gy - 138 * s + dy2, 7 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.restore();
    }
    if (R.bang > 0.05) drawBangKids(ctx, t, R.bang, [[wxs0 + 20, wys0 + 10, wxs0 + (wxs1 - wxs0) * 0.4, wys1]]);
    // the car's own hood, visible ahead
    ctx.fillStyle = '#14171c';
    ctx.beginPath();
    ctx.moveTo(wxs0, wys1); ctx.lineTo(wxs0, wys1 - 44 * z);
    ctx.quadraticCurveTo((wxs0 + wxs1) / 2, wys1 - 118 * z, wxs1, wys1 - 40 * z);
    ctx.lineTo(wxs1, wys1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(190,200,215,0.16)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(wxs0, wys1 - 44 * z);
    ctx.quadraticCurveTo((wxs0 + wxs1) / 2, wys1 - 118 * z, wxs1, wys1 - 40 * z); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,130,145,0.10)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(wxs0 + 30 * z, wys1); ctx.lineTo((wxs0 + wxs1) / 2 - 14 * z, wys1 - 108 * z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wxs1 - 30 * z, wys1); ctx.lineTo((wxs0 + wxs1) / 2 + 14 * z, wys1 - 108 * z); ctx.stroke();
    drawCracks(ctx, wxs0, wys0, wxs1, wys1, R.crack, t, [[0.3, 0.6], [0.68, 0.35], [0.5, 0.75]]);
    glassFog(ctx, wxs0, wys0, wxs1, wys1, Math.max(R.breathe * 0.55, R.figLean * 0.6));
    ctx.restore();
    // sun visors hanging into the windshield top
    for (const [vxp, vrot] of [[wxs0 + 40 * z, 0.16], [wxs1 - 200 * z, -0.1]]) {
      ctx.save(); ctx.translate(vxp, wys0 + 2); ctx.rotate(vrot);
      ctx.fillStyle = '#1a1d23';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, 0, 150 * z, 26 * z, 6 * z); else ctx.rect(0, 0, 150 * z, 26 * z);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,210,225,0.06)';
      ctx.fillRect(4, 0, 142 * z, 4 * z);
      ctx.restore();
    }
    // wiper arm sweeping the windshield
    if (R.wiper > 0.03) {
      const wp = clamp(R.wiper, 0, 1);
      const pvx = wxs0 + (wxs1 - wxs0) * 0.88, pvy = wys1 - 6 * z;
      const ang = wp * (0.5 + 0.5 * Math.sin(t * 2.7)) * 0.9 + 0.15;
      ctx.save(); ctx.translate(pvx, pvy); ctx.rotate(-ang);
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 7 * z; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-(wxs1 - wxs0) * 0.52, -(wys1 - wys0) * 0.16); ctx.stroke();
      ctx.lineWidth = 4 * z;
      ctx.beginPath(); ctx.moveTo(-(wxs1 - wxs0) * 0.5, -(wys1 - wys0) * 0.155); ctx.lineTo(-(wxs1 - wxs0) * 0.56, -(wys1 - wys0) * 0.13); ctx.stroke();
      ctx.restore();
    }
    // A-pillar
    ctx.fillStyle = '#0f1116';
    ctx.beginPath();
    ctx.moveTo(toS(4930), toY(380)); ctx.lineTo(toS(4990), toY(380));
    ctx.lineTo(toS(5090), toY(690)); ctx.lineTo(toS(5030), toY(690));
    ctx.closePath(); ctx.fill();
    // dashboard with curved top + vents
    ctx.fillStyle = '#1d2026';
    ctx.fillRect(toS(4850), toY(690), toS(5150) - toS(4850), toY(810) - toY(690));
    ctx.fillStyle = '#262a30';
    ctx.fillRect(toS(4850), toY(690), toS(5150) - toS(4850), 14 * z);
    ctx.fillStyle = '#31363e';
    ctx.beginPath();
    ctx.moveTo(toS(4850), toY(690)); ctx.lineTo(toS(5150), toY(690));
    ctx.lineTo(toS(5150), toY(674)); ctx.lineTo(toS(4850), toY(683));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#101318';
    for (const vx of [5002, 5054]) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(toS(vx), toY(702), 34 * z, 9 * z, 4 * z); else ctx.rect(toS(vx), toY(702), 34 * z, 9 * z);
      ctx.fill();
    }
    const dashOn = !dead;
    ctx.fillStyle = dashOn ? '#14161a' : '#101216';
    ctx.fillRect(toS(4980), toY(716), 70 * z, 12 * z);
    ctx.fillRect(toS(5075), toY(716), 50 * z, 12 * z);
    if (R.fuelDing > 0.2) {
      const fl3 = mulberry32(Math.floor(t * 3) * 7)() > 0.4 ? 1 : 0.2;
      ctx.fillStyle = `rgba(255,170,60,${0.85 * fl3})`;
      ctx.fillRect(toS(5088), toY(720), 24 * z, 5 * z);
      ctx.font = `bold ${9 * z}px Arial`; ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255,190,80,${0.9 * fl3})`;
      ctx.fillText('FUEL', toS(5100), toY(736));
    }
    if (dashOn) {
      ctx.fillStyle = 'rgba(120,220,170,0.55)';
      ctx.fillRect(toS(4906), toY(734), 44 * z, 5 * z);
    }
    ctx.fillRect(toS(4900), toY(730), 60 * z, 22 * z);
    // instrument cluster
    ctx.fillStyle = '#0d0f13';
    ctx.beginPath();
    ctx.moveTo(toS(4812), toY(692)); ctx.lineTo(toS(4936), toY(692));
    ctx.lineTo(toS(4928), toY(742)); ctx.lineTo(toS(4822), toY(742)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dashOn ? '#2c313a' : '#191c20'; ctx.lineWidth = 2.4 * z;
    for (const gxc of [4844, 4902]) {
      ctx.beginPath(); ctx.arc(toS(gxc), toY(716), 13 * z, 0, TAU); ctx.stroke();
      if (dashOn) { ctx.beginPath(); ctx.moveTo(toS(gxc), toY(716)); ctx.lineTo(toS(gxc) + 7 * z, toY(708)); ctx.stroke(); }
    }
    // steering wheel (3 spokes + hub) + column
    const wc = [toS(4765), toY(715)], wr = 30 * z;
    const wturn = clamp(R.swerve, 0, 1) * 0.55 * (Math.sin(t * 2.6) > 0 ? 1 : -1);
    ctx.strokeStyle = '#0f1216'; ctx.lineWidth = 7 * z;
    ctx.beginPath(); ctx.moveTo(wc[0] + 8 * z, wc[1] + 6 * z); ctx.lineTo(toS(4830), toY(742)); ctx.stroke();
    ctx.save();
    ctx.translate(wc[0], wc[1]); ctx.rotate(wturn * 0.35); ctx.scale(1, 0.42);
    ctx.strokeStyle = '#0c0e12'; ctx.lineWidth = 9 * z;
    ctx.beginPath(); ctx.arc(0, 0, wr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#191c22'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(-wr, 0); ctx.lineTo(wr, 0); ctx.moveTo(0, 0); ctx.lineTo(0, wr); ctx.stroke();
    ctx.fillStyle = '#1e2228';
    ctx.beginPath(); ctx.arc(0, 0, 8.5 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0f1216';
    ctx.beginPath(); ctx.arc(0, 0, 4 * z, 0, TAU); ctx.fill();
    ctx.restore();
    // gear stick + handbrake
    ctx.strokeStyle = '#14171c'; ctx.lineWidth = 6 * z;
    ctx.beginPath(); ctx.moveTo(toS(4822), toY(862)); ctx.lineTo(toS(4838), toY(806)); ctx.stroke();
    ctx.fillStyle = '#23282f';
    ctx.beginPath(); ctx.arc(toS(4839), toY(801), 6.5 * z, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#14171c'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(toS(4870), toY(862)); ctx.lineTo(toS(4890), toY(818)); ctx.stroke();
    ctx.fillStyle = '#0f1216';
    ctx.fillRect(toS(4886), toY(812), 12 * z, 8 * z);
    ctx.fillStyle = '#181c22';
    ctx.fillRect(toS(4740), toY(856), toS(4930) - toS(4740), toY(880) - toY(856));
    // seat + headrest
    ctx.fillStyle = '#1c2026';
    ctx.fillRect(toS(4626), toY(640), 26 * z, toY(815) - toY(640));
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(toS(4628), toY(596), 22 * z, 50 * z, 8 * z); else ctx.rect(toS(4628), toY(596), 22 * z, 50 * z);
    ctx.fill();
    // rearview mirror
    const mr0 = toS(4870), mr1 = toS(5010), my0 = toY(480), my1 = toY(548);
    ctx.strokeStyle = '#111318'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo((mr0 + mr1) / 2, my0); ctx.lineTo((mr0 + mr1) / 2, toY(430)); ctx.stroke();
    ctx.fillStyle = '#17191e';
    ctx.beginPath(); ctx.rect(mr0, my0, mr1 - mr0, my1 - my0); ctx.fill();
    ctx.strokeStyle = '#0a0c0f'; ctx.lineWidth = 2; ctx.strokeRect(mr0, my0, mr1 - mr0, my1 - my0);
    const mg0 = toS(4880), mg1 = toS(5000), mgy0 = toY(490), mgy1 = toY(540);
    ctx.save();
    ctx.beginPath(); ctx.rect(mg0, mgy0, mg1 - mg0, mgy1 - mgy0); ctx.clip();
    ctx.fillStyle = '#0d0f13'; ctx.fillRect(mg0, mgy0, mg1 - mg0, mgy1 - mgy0);
    const scare = Math.max(clamp(R.headSnap, 0, 1), clamp(R.mirrorFig, 0, 1));
    if (scare > 0.05) {
      const mgl = ctx.createLinearGradient(0, mgy0, 0, mgy1);
      mgl.addColorStop(0, `rgba(168,178,192,${0.42 * scare})`);
      mgl.addColorStop(1, `rgba(96,106,122,${0.30 * scare})`);
      ctx.fillStyle = mgl; ctx.fillRect(mg0, mgy0, mg1 - mg0, mgy1 - mgy0);
    }
    if (R.headSnap > 0.05) {
      const hs = clamp(R.headSnap, 0, 1);
      const cx2 = (mg0 + mg1) / 2 + Math.sin(t * 19) * 2 * hs, cy2 = mgy1 - (mgy1 - mgy0) * 0.34;
      const s2 = (mgy1 - mgy0) / 60;
      ctx.fillStyle = '#05060a';
      ctx.beginPath(); ctx.arc(cx2, cy2, 13 * s2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx2, cy2 + 34 * s2, 16 * s2, 22 * s2, 0, 0, TAU); ctx.fill();
      glowEyes(ctx, cx2, cy2, s2 * 1.3, t, '#d8d4b0');
    } else if (R.mirrorFig > 0.02) {
      const mf = clamp(R.mirrorFig, 0, 1);
      const ln = clamp(R.figLean, 0, 1);
      const cx2 = (mg0 + mg1) / 2, base = mgy1;
      const s2 = (mgy1 - mgy0) / 118 * (1 + 0.1 * ln);
      ctx.fillStyle = `rgba(3,4,7,${0.98 * mf})`;
      ctx.shadowColor = '#000'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(cx2 - 26 * s2, base); ctx.lineTo(cx2 - 20 * s2, base - 74 * s2);
      ctx.lineTo(cx2 - 13 * s2, base - 86 * s2);
      ctx.lineTo(cx2 + 13 * s2, base - 86 * s2);
      ctx.lineTo(cx2 + 20 * s2, base - 74 * s2);
      ctx.lineTo(cx2 + 26 * s2, base); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b0d13';
      ctx.beginPath(); ctx.ellipse(cx2, base - 96 * s2, 11 * s2, 14 * s2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(225,228,235,${0.9 * mf})`;
      ctx.beginPath(); ctx.arc(cx2 - 4.4 * s2, base - 98 * s2, 1.6 * s2, 0, TAU); ctx.arc(cx2 + 4.4 * s2, base - 98 * s2, 1.6 * s2, 0, TAU); ctx.fill();
      if (ln > 0.1) glassFog(ctx, mg0, mgy0, mg1, mgy1, ln * 0.22);
    } else {
      ctx.fillStyle = 'rgba(150,158,170,0.16)';
      ctx.beginPath(); ctx.ellipse(mg0 + (mg1 - mg0) * 0.5, mgy1 - 4, (mg1 - mg0) * 0.34, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(10,12,16,0.8)';
      ctx.beginPath(); ctx.arc(mg0 + (mg1 - mg0) * 0.42, mgy1 - 10, 2.4, 0, TAU); ctx.arc(mg0 + (mg1 - mg0) * 0.58, mgy1 - 10, 2.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(210,220,235,0.07)';
    ctx.beginPath();
    ctx.moveTo(mg0, mgy1); ctx.lineTo(mg0 + (mg1 - mg0) * 0.4, mgy0);
    ctx.lineTo(mg0 + (mg1 - mg0) * 0.55, mgy0); ctx.lineTo(mg0 + (mg1 - mg0) * 0.15, mgy1);
    ctx.closePath(); ctx.fill();
  }

  // ── the house (dawn finale) ───────────────────────────────────────
  function drawHouse(ctx, t, S, R, cam, toS, toY) {
    const z = cam.z;
    const sr = clamp(R.sunrise, 0, 1);
    ctx.fillStyle = '#101318'; ctx.fillRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, 880);
    sky.addColorStop(0, '#232c40'); sky.addColorStop(0.55, '#5d5a68'); sky.addColorStop(0.85, '#b98d6a'); sky.addColorStop(1, '#8a7462');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, toS ? toY(880) : 880);
    const sunX = toS(5350), sunY = toY(560);
    const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 420 * z);
    sg.addColorStop(0, `rgba(255,214,150,${0.5 * sr})`);
    sg.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255,224,170,${0.85 * sr})`;
    ctx.beginPath(); ctx.arc(sunX, sunY, 34 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#20241f';
    for (const [tx0, tx1, th] of [[2900, 3120, 190], [3950, 4200, 150], [5560, 5900, 210]]) {
      ctx.beginPath();
      ctx.moveTo(toS(tx0), toY(880)); ctx.lineTo(toS((tx0 + tx1) / 2), toY(880 - th)); ctx.lineTo(toS(tx1), toY(880));
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#262a24';
    ctx.fillRect(0, toY(880), W, H - toY(880));
    ctx.fillStyle = '#3c3e42';
    ctx.fillRect(toS(3550), toY(880), toS(5060) - toS(3550), Math.min(H - toY(880), 60 * z));
    // parked car, side view, facing the house
    const cx0 = toS(3050), cx1 = toS(3850);
    ctx.fillStyle = '#2c3038';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx0, toY(660), cx1 - cx0, toY(812) - toY(660), 26 * z); else ctx.rect(cx0, toY(660), cx1 - cx0, toY(812) - toY(660));
    ctx.fill();
    ctx.fillStyle = '#33383f';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(toS(3210), toY(568), toS(3720) - toS(3210), toY(676) - toY(568), 30 * z); else ctx.rect(toS(3210), toY(568), toS(3720) - toS(3210), toY(676) - toY(568));
    ctx.fill();
    ctx.fillStyle = '#12151c';
    ctx.fillRect(toS(3250), toY(586), toS(3410) - toS(3250), toY(654) - toY(586));
    ctx.fillRect(toS(3445), toY(586), toS(3660) - toS(3445), toY(654) - toY(586));
    ctx.fillStyle = 'rgba(220,228,240,0.10)';
    ctx.fillRect(toS(3250), toY(586), toS(3410) - toS(3250), 12 * z);
    ctx.fillStyle = 'rgba(255,224,170,0.5)';
    ctx.beginPath(); ctx.ellipse(toS(3838), toY(700), 12 * z, 7 * z, 0, 0, TAU); ctx.fill();
    for (const wxx of [3230, 3668]) {
      ctx.fillStyle = '#0c0e12';
      ctx.beginPath(); ctx.arc(toS(wxx), toY(810), 54 * z, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a3f47';
      ctx.beginPath(); ctx.arc(toS(wxx), toY(810), 22 * z, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#191c22'; ctx.lineWidth = 3 * z;
      ctx.beginPath(); ctx.moveTo(toS(wxx) - 15 * z, toY(810)); ctx.lineTo(toS(wxx) + 15 * z, toY(810)); ctx.moveTo(toS(wxx), toY(810) - 15 * z); ctx.lineTo(toS(wxx), toY(810) + 15 * z); ctx.stroke();
    }
    ctx.strokeStyle = '#23272e'; ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.moveTo(toS(3455), toY(676)); ctx.lineTo(toS(3455), toY(806)); ctx.stroke();
    // house
    ctx.fillStyle = '#463f3a';
    ctx.fillRect(toS(4450), toY(420), toS(5500) - toS(4450), toY(880) - toY(420));
    ctx.fillStyle = '#3a3431';
    for (let i = 0; i < 6; i++) ctx.fillRect(toS(4450), toY(470 + i * 68), toS(5500) - toS(4450), 3 * z);
    ctx.fillStyle = '#2c2622';
    ctx.beginPath();
    ctx.moveTo(toS(4400), toY(420)); ctx.lineTo(toS(4975), toY(290)); ctx.lineTo(toS(5550), toY(420));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#241f1c';
    ctx.fillRect(toS(4870), toY(470), toS(5030) - toS(4870), toY(610) - toY(470));
    for (const [wx0, wx1] of [[4560, 4720], [5150, 5310]]) {
      ctx.fillStyle = '#1a1e26';
      ctx.fillRect(toS(wx0), toY(600), toS(wx1) - toS(wx0), toY(720) - toY(600));
      ctx.fillStyle = 'rgba(230,200,150,0.14)';
      ctx.fillRect(toS(wx0) + 6 * z, toY(600) + 6 * z, (toS(wx1) - toS(wx0)) * 0.4, 10 * z);
      ctx.strokeStyle = '#211d1a'; ctx.lineWidth = 4 * z;
      ctx.beginPath(); ctx.moveTo((toS(wx0) + toS(wx1)) / 2, toY(600)); ctx.lineTo((toS(wx0) + toS(wx1)) / 2, toY(720)); ctx.stroke();
    }
    ctx.fillStyle = '#d9c08a';
    ctx.beginPath(); ctx.arc(toS(5040), toY(590), 7 * z, 0, TAU); ctx.fill();
    const pg = ctx.createRadialGradient(toS(5040), toY(590), 3, toS(5040), toY(590), 130 * z);
    pg.addColorStop(0, 'rgba(255,220,150,0.35)'); pg.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = pg; ctx.fillRect(toS(4900), toY(480), 300 * z, 300 * z);
    // front door: swings on vertical hinge
    const drx0 = toS(4880), drx1 = toS(5010), dry0 = toY(610), dbot = toY(880);
    ctx.fillStyle = '#050608';
    ctx.fillRect(drx0, dry0, drx1 - drx0, dbot - dry0);
    ctx.save();
    const da = easeIO(clamp(R.doorOpenH, 0, 1));
    const sw = Math.max(Math.cos(da * 1.3), 0.05);
    ctx.translate(drx1, 0); ctx.scale(sw, 1); ctx.translate(-drx1, 0);
    ctx.fillStyle = '#33261e';
    ctx.fillRect(drx0, dry0, drx1 - drx0, dbot - dry0);
    ctx.strokeStyle = '#1d1611'; ctx.lineWidth = 2.4 * z;
    ctx.strokeRect(drx0 + 5 * z, dry0 + 5 * z, drx1 - drx0 - 10 * z, dbot - dry0 - 10 * z);
    ctx.fillStyle = '#14100d';
    ctx.fillRect(drx0 + 26 * z, dry0 + 40 * z, (drx1 - drx0) - 52 * z, (dbot - dry0) * 0.36);
    ctx.fillStyle = '#8a7a5a';
    ctx.beginPath(); ctx.arc(drx1 - 22 * z, (dry0 + dbot) / 2, 5 * z, 0, TAU); ctx.fill();
    ctx.restore();
    if (da > 0.06) {
      ctx.fillStyle = '#2b211a';
      ctx.fillRect(drx1 - 10 * z, dry0, 10 * z, dbot - dry0);
    }
    if (R.fogPour > 0.02) {
      const fp = clamp(R.fogPour, 0, 1);
      const fm = mulberry32(Math.floor(t * 9) * 23 + 4);
      ctx.save();
      ctx.beginPath(); ctx.rect(drx0 - 320 * z, dry0 - 10, (drx1 - drx0) + 340 * z, dbot - dry0 + 40 * z); ctx.clip();
      for (let i = 0; i < 14; i++) {
        const ph = (t * 0.24 + i / 14) % 1;
        const fx2 = drx0 + 40 * z - ph * (300 + fm() * 120) * z;
        const fy2 = dbot - 16 * z - Math.sin(ph * Math.PI) * (34 + fm() * 46) * z - (1 - ph) * 90 * z * fp;
        const fr2 = (16 + fm() * 30 + ph * 36) * z;
        ctx.fillStyle = `rgba(196,201,210,${(0.4 * fp * Math.sin(Math.PI * ph)).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(fx2, fy2, fr2, 0, TAU); ctx.fill();
      }
      const fg = ctx.createLinearGradient(drx0, 0, drx0 - 260 * z, 0);
      fg.addColorStop(0, `rgba(205,210,218,${0.5 * fp})`);
      fg.addColorStop(1, 'rgba(205,210,218,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(drx0 - 260 * z, dbot - 60 * z, 260 * z, 62 * z);
      ctx.restore();
      ctx.fillStyle = `rgba(205,210,218,${0.3 * fp})`;
      ctx.fillRect(drx0, dry0, drx1 - drx0, dbot - dry0);
    }
  }

  // ── world switch ───────────────────────────────────────────────────────
  function drawWorld(ctx, t, S, R) {
    let sh = S.shots[0];
    for (const s2 of S.shots) { if (t >= s2.t0 && t < s2.t1) { sh = s2; break; } }
    const sp = clamp((t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0), 0, 1);
    const cam = { cx: sh.cx, z: lerp(sh.z, sh.z2 || sh.z, easeIO(sp)), cy: lerp(sh.cy || 560, sh.cy2 || sh.cy || 560, easeIO(sp)) };
    R.cam = cam;
    if (S._dbg) S._dbg.cam = cam;
    const toS = wx => (wx - cam.cx) * cam.z + 960;
    const toY = wy => (wy - cam.cy) * cam.z + 580;
    R.toS = toS; R.toY = toY;
    if (R.houseVis > 0.5) drawHouse(ctx, t, S, R, cam, toS, toY);
    else drawCar(ctx, t, S, R, cam, toS, toY);
    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.survivor;
      const st = {
        x: toS(c.x), y: toY(c.y), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep, smile: c.smile,
        tremble: c.tremble, eyesBlack: c.eyesBlack, sweat: c.sweat,
      };
      const hands = drawStick(ctx, st, pal, t, name.length * 7.3);
      if (S._dbg) S._dbg.hands[name] = hands;
    }
    if (R.houseVis <= 0.5 && S._chars.driver && S._chars.driver.visible > 0.5) {
      const a = S._chars.driver;
      const z2 = cam.z;
      const bx = toS(a.x), byy = toY(a.y);
      ctx.strokeStyle = '#101318'; ctx.lineWidth = 11 * z2; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(bx - 26 * z2, byy - 78 * z2); ctx.lineTo(bx + 20 * z2, byy - 232 * z2); ctx.stroke();
      ctx.strokeStyle = 'rgba(150,160,175,0.22)'; ctx.lineWidth = 3 * z2;
      ctx.beginPath(); ctx.moveTo(bx - 26 * z2, byy - 78 * z2); ctx.lineTo(bx + 20 * z2, byy - 232 * z2); ctx.stroke();
      ctx.fillStyle = '#1c2026';
      ctx.fillRect(bx - 4 * z2, byy - 168 * z2, 14 * z2, 12 * z2);
      ctx.fillStyle = '#b03030';
      ctx.fillRect(bx + 1 * z2, byy - 165 * z2, 4 * z2, 6 * z2);
    }
    return { toS, toY };
  }

  // ── frame ──────────────────────────────────────────────────────────────
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      fog: kfValLin(S.fog, t, 0),
      highBeam: kfVal(S.highBeam, t, 0),
      wiper: kfVal(S.wiper, t, 0),
      noteGrab: kfVal(S.noteGrab, t, 0),
      noteUp: kfVal(S.noteUp, t, 0),
      noteUp2: kfVal(S.noteUp2, t, 0),
      childNear: kfValLin(S.childNear, t, 0),
      childRoad: kfValLin(S.childRoad, t, 0),
      swerve: kfValLin(S.swerve, t, 0),
      headSnap: kfValLin(S.headSnap, t, 0),
      breathe: kfVal(S.breathe, t, 0),
      domeLight: kfVal(S.domeLight, t, 0),
      mirrorFig: kfVal(S.mirrorFig, t, 0),
      figLean: kfVal(S.figLean, t, 0),
      fuelDing: kfVal(S.fuelDing, t, 0),
      neon: kfVal(S.neon, t, 0),
      attend: kfVal(S.attend, t, 0),
      attFloat: kfVal(S.attFloat, t, 0),
      engineDie: kfVal(S.engineDie, t, 0),
      bang: kfValLin(S.bang, t, 0),
      crack: kfValLin(S.crack, t, 0),
      eyesShut: kfVal(S.eyesShut, t, 0),
      sunrise: kfVal(S.sunrise, t, 0),
      houseVis: kfVal(S.houseVis, t, 0),
      doorOpenH: kfVal(S.doorOpenH, t, 0),
      fogPour: kfVal(S.fogPour, t, 0),
    };
    const chars = {};
    for (const name of Object.keys(S.chars)) {
      const c = S.chars[name];
      const visible = kfValLin(c.vis, t, 1);
      if (visible <= 0.01) continue;
      const x = kfValLin(c.xk, t, c.x || 0);
      const y = kfValLin(c.yk, t, c.yk ? c.yk[0][1] : GY);
      let px = kfValLin(c.xk, t - 0.05, x), py = kfValLin(c.yk, t - 0.05, y);
      const speed = Math.hypot(x - px, y - py) / 0.05;
      let dist = 0;
      if (c.xk && c.xk.length > 1) {
        for (let i = 1; i < c.xk.length && c.xk[i - 1][0] < t; i++) {
          const a = c.xk[i - 1], b = c.xk[i];
          dist += Math.abs(b[1] - a[1]) * clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
        }
      }
      chars[name] = {
        x, y, dist, speed, h: c.h, visible, alpha: kfVal(c.al, t, 1),
        pose: poseAt(c.kfs, t), build: c.build, acc: c.acc,
        noStep: !!c.noStep, smile: kfVal(c.smileKf, t, 0),
        tremble: kfVal(c.tremble, t, 0) > 0.02,
        eyesBlack: kfVal(c.eyesBlack, t, 0),
        sweat: kfVal(c.sweat, t, 0),
      };
    }
    S._chars = chars;
    S._dbg = { t, hands: {} };

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    let shake = 0;
    for (const f of S.fx || []) {
      if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
    }
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
    drawWorld(ctx, t, S, R);
    ctx.restore();

    if (R.houseVis > 0.5) {
      ctx.fillStyle = `rgba(255,190,120,${0.1 * R.sunrise})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(3,4,7,${0.2 * (1 - R.sunrise)})`;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = `rgba(3,4,7,${0.16 + R.bang * 0.05})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(80,110,130,0.05)';
      ctx.fillRect(0, 0, W, H);
    }
    const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
    ctx.fillStyle = 'rgba(210,225,235,0.04)';
    for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
    const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,6,0.52)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    for (const f of S.fx || []) {
      if (f.type === 'glitch' && t >= f.t && t < f.t + f.d) {
        const p = (t - f.t) / f.d;
        const amt = Math.sin(Math.PI * p);
        const g2 = mulberry32(Math.floor(t * 60) * 17 + 3);
        const n = Math.round(4 + 8 * amt);
        for (let i = 0; i < n; i++) {
          const sy = g2() * H, sh2 = 8 + g2() * 42, off = (g2() - 0.5) * 90 * amt;
          try {
            const img = ctx.getImageData(0, sy, W, Math.min(sh2, H - sy));
            ctx.putImageData(img, off, sy);
          } catch (e) {}
        }
        ctx.fillStyle = `rgba(120,160,200,${0.05 * amt})`;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(230,240,250,0.09)';
        for (let i = 0; i < 220 * amt; i++) ctx.fillRect(g2() * W, g2() * H, 2.4, 2.4);
      }
      if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
        const p = (t - f.t) / f.d;
        ctx.fillStyle = `rgba(255,255,255,${clamp(f.a * (1 - p), 0, 1)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    if (R.eyesShut > 0.02) {
      const p = easeIO(clamp(R.eyesShut, 0, 1));
      const lid = 0.47 * p + 0.012 * Math.sin(t * 1.8);
      ctx.fillStyle = `rgba(1,1,2,${0.97})`;
      ctx.fillRect(0, 0, W, H * lid);
      ctx.fillRect(0, H - H * lid, W, H * lid);
      ctx.fillStyle = `rgba(2,3,5,${0.35 * p})`;
      ctx.fillRect(0, H * lid, W, H * (1 - 2 * lid));
    }
    for (const NO of [[R.noteUp, 0], [R.noteUp2, 1]]) {
      const nv = NO[0], ver = NO[1];
      if (nv <= 0.02) continue;
      const p = easeIO(clamp(nv, 0, 1));
      ctx.save();
      ctx.translate(960, 540); ctx.rotate(-0.03 + 0.006 * Math.sin(t * 1.3));
      const pw = 560, ph = 440;
      ctx.globalAlpha = 0.96 * p;
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 40;
      ctx.fillStyle = ver ? '#ddd2b8' : '#e9e1cd';
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(120,110,90,0.25)';
      for (let i = 1; i < 9; i++) ctx.fillRect(-pw / 2 + 30, -ph / 2 + i * 44, pw - 60, 1.6);
      const lines = ver
        ? ['YOU DIDN\u2019T SURVIVE', 'THE FOG.', 'YOU JUST DROVE', 'IT HOME.', '', 'DO NOT UNLOCK', 'YOUR FRONT DOOR.']
        : ['DO NOT OPEN', 'YOUR WINDOWS.', '', 'KEEP DRIVING.', 'IT WILL TRY TO', 'MAKE YOU STOP.'];
      ctx.font = 'bold 34px Arial';
      ctx.textAlign = 'center';
      lines.forEach((ln, i) => {
        if (!ln) return;
        ctx.fillStyle = (ver && i >= 5) ? '#a02222' : '#2a251c';
        ctx.fillText(ln, 0, -ph / 2 + 74 + i * 46, pw - 60);
      });
      if (ver) {
        ctx.strokeStyle = '#a02222'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-150, -ph / 2 + 74 + 6 * 46 + 8); ctx.lineTo(150, -ph / 2 + 74 + 6 * 46 + 8); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.textAlign = 'center';
    for (const c of S.captions) {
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
    for (const ch of S.chapters) {
      if (t >= ch.t && t < ch.t + (ch.d || 3.4)) {
        const p = clamp((t - ch.t) / 0.5, 0, 1);
        ctx.fillStyle = ch.noHead ? `rgba(2,3,4,${0.94 * Math.min(1, p * 1.6) * clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1)})` : `rgba(2,3,4,${0.55 * p * clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1)})`;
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
    for (const f of S.fx || []) {
      if (f.type === 'iris' && t >= f.t && t < f.t + f.d) {
        const p = f.close ? clamp((t - f.t) / f.d, 0, 1) : 1 - clamp((t - f.t) / f.d, 0, 1);
        const rr = p * 1300;
        ctx.fillStyle = '#020304';
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(960, 540, Math.max(1, rr), 0, TAU, true);
        ctx.fill('evenodd');
      }
    }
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
