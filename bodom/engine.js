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
    if ((st.eyesBlack || 0) > 0.5) {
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

  // ── room props ───────────────────────────────────────────────────────────
  function drawTape(ctx, sx, sy, k, t, play, rew) {
    ctx.save();
    ctx.translate(sx, sy);
    const spin = play || rew ? 1 : 0;
    const spd = rew ? -7 : 2.6;
    ctx.fillStyle = '#23262c'; ctx.strokeStyle = '#3d434c'; ctx.lineWidth = 1.8 * k;
    ctx.beginPath(); ctx.roundRect(-32 * k, -12 * k, 64 * k, 24 * k, 3 * k); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#15171c';
    ctx.beginPath(); ctx.roundRect(-26 * k, -8 * k, 52 * k, 13 * k, 2 * k); ctx.fill();
    for (const rx of [-14, 14]) {
      ctx.fillStyle = '#2c3138';
      ctx.beginPath(); ctx.arc(rx * k, -1.5 * k, 5.6 * k, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8b939f'; ctx.lineWidth = 1.1 * k;
      const an = t * spd * (rx < 0 ? 1.4 : 1);
      for (let i = 0; i < 3; i++) {
        const a2 = an + i * TAU / 3;
        ctx.beginPath(); ctx.moveTo(rx * k, -1.5 * k); ctx.lineTo(rx * k + Math.cos(a2) * 4.6 * k, -1.5 * k + Math.sin(a2) * 4.6 * k); ctx.stroke();
      }
    }
    ctx.fillStyle = '#111318';
    ctx.beginPath(); ctx.roundRect(20 * k, 2 * k, 10 * k, 8 * k, 1.5 * k); ctx.fill();
    if (play || rew) {
      const jm = mulberry32(Math.floor(t * 30) * 71);
      ctx.strokeStyle = rew ? '#d9b13c' : '#5ad06a'; ctx.lineWidth = 1.4 * k;
      ctx.beginPath(); ctx.moveTo(22 * k, 6 * k);
      ctx.lineTo(30 * k, 6 * k + (jm() - 0.5) * 6 * k); ctx.stroke();
    }
    ctx.fillStyle = play > 0.02 ? '#e04b3a' : '#5a2620';
    if (play > 0.02) { ctx.shadowColor = '#e04b3a'; ctx.shadowBlur = 6; }
    ctx.beginPath(); ctx.arc(-27 * k, 8 * k, 1.8 * k, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawPhoto(ctx, sx, sy, k, kind, tilt) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(tilt * 0.1);
    ctx.fillStyle = '#cfc4a4'; ctx.strokeStyle = '#8f8672'; ctx.lineWidth = 1.2 * k;
    if (kind === 0) {
      ctx.fillRect(-18 * k, -13 * k, 36 * k, 26 * k); ctx.strokeRect(-18 * k, -13 * k, 36 * k, 26 * k);
      ctx.fillStyle = '#191d16';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse((-10 + i * 7) * k, -2 * k, 3.4 * k, 2 * k, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#8c2f26'; ctx.lineWidth = 1.6 * k;
      ctx.beginPath(); ctx.moveTo(-12 * k, 4 * k); ctx.lineTo(12 * k, 4 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12 * k, 4 * k); ctx.lineTo(8 * k, 1.6 * k); ctx.moveTo(12 * k, 4 * k); ctx.lineTo(8 * k, 6.4 * k); ctx.stroke();
    } else {
      ctx.fillRect(-20 * k, -14 * k, 40 * k, 28 * k); ctx.strokeRect(-20 * k, -14 * k, 40 * k, 28 * k);
      ctx.fillStyle = '#191d16';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse((-12 + j * 8) * k, (-7 + i * 7) * k, 3 * k, 1.8 * k, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#8c2f26';
      for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse((-12 + j * 8) * k, 9 * k, 3.2 * k, 1.9 * k, 0, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }

  function drawRoom(ctx, t, S, R, cam, toS, toY) {
    const CY = 430;
    const g = ctx.createLinearGradient(0, CY, 0, GY);
    g.addColorStop(0, '#2e3338'); g.addColorStop(1, '#22262b');
    ctx.fillStyle = g; ctx.fillRect(0, CY, W, GY - CY);
    ctx.fillStyle = '#121418'; ctx.fillRect(0, 0, W, CY);
    ctx.fillStyle = '#282522'; ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = '#191512'; ctx.fillRect(0, GY, W, 12);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    for (let bx = 200; bx <= 1720; bx += 165) { ctx.beginPath(); ctx.moveTo(toS(bx), toY(CY)); ctx.lineTo(toS(bx), toY(GY)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    for (let by = 540; by < GY; by += 110) { ctx.beginPath(); ctx.moveTo(toS(200), toY(by)); ctx.lineTo(toS(1720), toY(by)); ctx.stroke(); }
    ctx.fillStyle = '#0c0d10'; ctx.fillRect(0, CY, toS(200) > 0 ? Math.min(W, toS(200)) : 0, GY - CY);
    const rw0 = Math.max(0, toS(1720));
    ctx.fillRect(rw0, CY, W - rw0, GY - CY);
    // the two-way mirror
    const mx0 = toS(520), mx1 = toS(730), my0 = toY(470), my1 = toY(680);
    ctx.fillStyle = '#1d2126'; ctx.fillRect(mx0 - 8 * cam.z, my0 - 8 * cam.z, mx1 - mx0 + 16 * cam.z, my1 - my0 + 16 * cam.z);
    const mg = ctx.createLinearGradient(mx0, my0, mx1, my1);
    mg.addColorStop(0, '#333d48'); mg.addColorStop(0.5, '#2a333d'); mg.addColorStop(1, '#39434f');
    ctx.fillStyle = mg; ctx.fillRect(mx0, my0, mx1 - mx0, my1 - my0);
    ctx.save();
    ctx.beginPath(); ctx.rect(mx0, my0, mx1 - mx0, my1 - my0); ctx.clip();
    ctx.strokeStyle = 'rgba(190,205,220,0.07)'; ctx.lineWidth = 10 * cam.z;
    ctx.beginPath(); ctx.moveTo(mx0 + 20, my1 - 10); ctx.lineTo(mx0 + (mx1 - mx0) * 0.55, my0 + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx0 + 60, my1 - 10); ctx.lineTo(mx0 + (mx1 - mx0) * 0.85, my0 + 10); ctx.stroke();
    R.mirrorRect = [mx0, my0, mx1 - mx0, my1 - my0];
    ctx.restore();
    // the door
    const dw = lerp(130, 34, R.doorOpen) * cam.z;
    const dx = toS(1690) - dw;
    ctx.fillStyle = '#332e25';
    ctx.fillRect(toS(1554), toY(544), 8 * cam.z, toY(GY) - toY(544));
    ctx.fillStyle = R.doorShut > 0.5 ? '#3a352b' : '#464034';
    ctx.fillRect(dx, toY(550), dw, toY(GY) - toY(550));
    ctx.strokeStyle = '#26221a'; ctx.lineWidth = 2 * cam.z;
    ctx.strokeRect(dx + 8 * cam.z, toY(566), dw - 16 * cam.z, toY(GY) - toY(566) - 16 * cam.z);
    ctx.fillStyle = '#2a3038'; ctx.fillRect(dx + dw * 0.3, toY(600), 22 * cam.z, 30 * cam.z);
    ctx.strokeStyle = '#4d565f'; ctx.lineWidth = 1.4 * cam.z;
    ctx.strokeRect(dx + dw * 0.3, toY(600), 22 * cam.z, 30 * cam.z);
    ctx.fillStyle = '#8b939f';
    ctx.beginPath(); ctx.arc(dx + dw - 12 * cam.z, toY(724), 4 * cam.z, 0, TAU); ctx.fill();
    // the fluorescent tube
    const flick = 1 - R.tubeFlick;
    ctx.strokeStyle = '#3a3f45'; ctx.lineWidth = 2 * cam.z;
    ctx.beginPath(); ctx.moveTo(toS(990), toY(CY)); ctx.lineTo(toS(990), toY(340)); ctx.moveTo(toS(1190), toY(CY)); ctx.lineTo(toS(1190), toY(340)); ctx.stroke();
    ctx.fillStyle = `rgba(226,232,224,${0.85 * flick})`;
    ctx.beginPath(); ctx.roundRect(toS(950), toY(332), toS(1230) - toS(950), 10 * cam.z, 4 * cam.z); ctx.fill();
    const lg = ctx.createLinearGradient(0, toY(342), 0, toY(GY));
    lg.addColorStop(0, `rgba(215,225,215,${0.13 * flick})`); lg.addColorStop(1, 'rgba(215,225,215,0)');
    ctx.fillStyle = lg; ctx.fillRect(toS(880), toY(342), toS(1300) - toS(880), toY(GY) - toY(342));
    // the table — 1.8m long, top at 0.75m
    const tX0 = toS(940), tX1 = toS(1240), tTop = toY(756);
    ctx.fillStyle = '#4c525a';
    ctx.fillRect(tX0, tTop, tX1 - tX0, 16 * cam.z);
    ctx.fillStyle = '#5d646d';
    ctx.fillRect(tX0, tTop, tX1 - tX0, 3.4 * cam.z);
    ctx.fillStyle = '#3a3f46';
    ctx.fillRect(tX0 + 8 * cam.z, tTop + 16 * cam.z, 10 * cam.z, toY(GY) - tTop - 16 * cam.z);
    ctx.fillRect(tX1 - 18 * cam.z, tTop + 16 * cam.z, 10 * cam.z, toY(GY) - tTop - 16 * cam.z);
    ctx.strokeStyle = '#33383e'; ctx.lineWidth = 3 * cam.z;
    ctx.beginPath(); ctx.moveTo(tX0 + 13 * cam.z, toY(812)); ctx.lineTo(tX1 - 13 * cam.z, toY(812)); ctx.stroke();
    // props on the table: statement paper, folders, photos, the recorder
    ctx.fillStyle = '#c9c2ac';
    ctx.fillRect(toS(970), toY(752), toS(1022) - toS(970), 3.4 * cam.z);
    ctx.strokeStyle = '#8f8878'; ctx.lineWidth = 0.9 * cam.z;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(toS(974), toY(752) + i * 0.8 * cam.z); ctx.lineTo(toS(1018), toY(752) + i * 0.8 * cam.z); ctx.stroke(); }
    ctx.fillStyle = '#b3a887';
    ctx.fillRect(toS(1150), toY(750), toS(1218) - toS(1150), 5.4 * cam.z);
    ctx.strokeStyle = '#847a60'; ctx.strokeRect(toS(1150), toY(750), toS(1218) - toS(1150), 5.4 * cam.z);
    if (R.photoUp > 0.02) {
      const k1 = 0.62 * cam.z * 1.5;
      drawPhoto(ctx, toS(R.photoX), toY(756) - 13.5 * k1 - R.photoUp * 6 * cam.z, k1, 0, R.photoUp);
    }
    if (R.photo2 > 0.02) { const k2 = 0.62 * cam.z * 1.5; drawPhoto(ctx, toS(1184), toY(756) - 14 * k2, k2, 1, R.photo2); }
    drawTape(ctx, toS(1090), toY(756) - 12 * cam.z, cam.z * 0.96, t, R.tapePlay, R.tapeRew);
    // chairs — 0.45m seat, real legs
    for (const [cx0, fdir] of [[850, 1], [1310, -1]]) {
      const sx0 = toS(cx0), sx1 = toS(cx0 + 75);
      ctx.fillStyle = '#4a4034';
      ctx.fillRect(sx0, toY(806), sx1 - sx0, 7 * cam.z);
      ctx.fillRect(fdir > 0 ? sx0 : sx1 - 7 * cam.z, toY(700), 7 * cam.z, toY(806) - toY(700));
      ctx.fillRect(sx0 + 4 * cam.z, toY(806), 6 * cam.z, toY(GY) - toY(806));
      ctx.fillRect(sx1 - 10 * cam.z, toY(806), 6 * cam.z, toY(GY) - toY(806));
    }
  }

  // ── the forest ───────────────────────────────────────────────────────────
  const PINES = [3010, 3140, 3270, 3410, 3560, 3720, 3890, 4070, 4260, 4520, 5180, 5360, 5560, 5780, 6010, 6180];
  function drawForest(ctx, t, S, R, cam, toS, toY) {
    const g = ctx.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, '#070b10'); g.addColorStop(1, '#0b110c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0d120d'; ctx.fillRect(0, toY(GY), W, H - toY(GY));
    const fm = mulberry32(991);
    const fireX = 4680;
    const flick = 0.82 + 0.18 * Math.sin(t * 11.3) * Math.sin(t * 5.1);
    const lit = R.fireLow < 0.9 ? 1 : 0.4;
    for (const px0 of PINES) {
      const th = (950 + fm() * 420) * 0.9;
      const tx = toS(px0), tw = (22 + fm() * 12) * cam.z;
      const near = clamp(1 - Math.abs(px0 - fireX) / 900, 0, 1);
      ctx.fillStyle = '#0a0e0a';
      ctx.fillRect(tx - tw / 2, toY(GY - th * 0.45), tw, th * 0.45 * cam.z);
      for (let L = 0; L < 4; L++) {
        const ly = GY - th * (0.45 + L * 0.16);
        const lw2 = (150 - L * 30) * (0.7 + fm() * 0.3) * cam.z;
        const lh = (240 - L * 30) * cam.z;
        ctx.fillStyle = near > 0.02 ? `rgba(${Math.round(16 + 22 * near * flick * lit)},${Math.round(26 + 34 * near * flick * lit)},${Math.round(18 + 16 * near * flick * lit)},1)` : '#0b120c';
        ctx.beginPath();
        ctx.moveTo(tx - lw2 / 2, toY(ly)); ctx.lineTo(tx, toY(ly) - lh); ctx.lineTo(tx + lw2 / 2, toY(ly));
        ctx.closePath(); ctx.fill();
      }
    }
    // the tent — intact before the night goes wrong, torn after
    const ruin = R.tentRuin;
    const tx0 = toS(4400);
    ctx.fillStyle = '#262b26';
    ctx.strokeStyle = '#171b17'; ctx.lineWidth = 2 * cam.z;
    if (ruin < 0.5) {
      ctx.beginPath();
      ctx.moveTo(tx0 - 180 * cam.z, toY(GY)); ctx.lineTo(tx0, toY(GY - 215)); ctx.lineTo(tx0 + 180 * cam.z, toY(GY));
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0a0c0a';
      ctx.beginPath();
      ctx.moveTo(tx0 - 52 * cam.z, toY(GY)); ctx.lineTo(tx0 - 6 * cam.z, toY(GY - 118)); ctx.lineTo(tx0 + 40 * cam.z, toY(GY));
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(tx0 - 185 * cam.z, toY(GY));
      ctx.quadraticCurveTo(tx0 - 60 * cam.z, toY(GY - 92), tx0 + 30 * cam.z, toY(GY - 58));
      ctx.quadraticCurveTo(tx0 + 120 * cam.z, toY(GY - 88), tx0 + 185 * cam.z, toY(GY));
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3d423c'; ctx.lineWidth = 3 * cam.z;
      ctx.beginPath(); ctx.moveTo(tx0 - 150 * cam.z, toY(GY)); ctx.lineTo(tx0 + 96 * cam.z, toY(GY - 34)); ctx.stroke();
      ctx.strokeStyle = '#4a5044'; ctx.lineWidth = 2.2 * cam.z;
      ctx.beginPath(); ctx.moveTo(tx0 + 18 * cam.z, toY(GY - 52)); ctx.lineTo(tx0 + 44 * cam.z, toY(GY - 150)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx0 + 44 * cam.z, toY(GY - 150)); ctx.lineTo(tx0 + 72 * cam.z, toY(GY - 118)); ctx.stroke();
      ctx.strokeStyle = '#232823'; ctx.lineWidth = 2.6 * cam.z;
      ctx.beginPath(); ctx.moveTo(tx0 - 120 * cam.z, toY(GY - 46)); ctx.lineTo(tx0 - 70 * cam.z, toY(GY - 14)); ctx.lineTo(tx0 - 20 * cam.z, toY(GY - 40)); ctx.stroke();
    }
    // the footprint trails on the mud — dark depression + pale displaced rim
    ctx.strokeStyle = 'rgba(138,128,106,0.52)';
    ctx.lineWidth = 1.7 * cam.z;
    const print = (fx1, fy) => {
      ctx.fillStyle = 'rgba(5,7,5,0.85)';
      ctx.beginPath(); ctx.ellipse(toS(fx1), toY(fy), 9.5 * cam.z, 4.2 * cam.z, 0, 0, TAU); ctx.fill();
      ctx.stroke();
    };
    for (let i = 0; i < 9; i++) print(4470 + i * 58, 892 + (i % 2) * 7);
    if (R.printFlip < 0.5) {
      for (let i = 0; i < 9; i++) print(4590 + i * 55, 904 + (i % 2) * 7);
    } else {
      for (let i = 0; i < 9; i++) print(4510 - i * 55, 904 + (i % 2) * 7);
    }
    // two shapes the film never explains until the end
    if (R.truthShapes > 0.02) {
      ctx.fillStyle = `rgba(6,8,6,${0.9 * R.truthShapes})`;
      for (const [bx, by] of [[4350, 872], [4428, 876]]) {
        ctx.beginPath(); ctx.ellipse(toS(bx), toY(by), 34 * cam.z, 9 * cam.z, 0.04, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(toS(bx + 40 * cam.z), toY(by - 3), 12 * cam.z, 8 * cam.z, 0, 0, TAU); ctx.fill();
      }
    }
    // the campfire — stone ring, logs, live flame, a pool of light
    ctx.fillStyle = '#2e3230';
    for (let i = 0; i < 7; i++) {
      const an = i / 7 * TAU + 0.3;
      ctx.beginPath(); ctx.ellipse(toS(fireX + Math.cos(an) * 30), toY(872 + Math.sin(an) * 7), 6.4 * cam.z, 4.4 * cam.z, an, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#3d332a'; ctx.lineWidth = 9 * cam.z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(toS(fireX - 38), toY(874)); ctx.lineTo(toS(fireX + 38), toY(874)); ctx.stroke();
    const glow = ctx.createRadialGradient(toS(fireX), toY(820), 10, toS(fireX), toY(820), 300 * cam.z);
    const fa = (1 - R.fireLow) * flick;
    glow.addColorStop(0, `rgba(226,140,52,${0.34 * fa})`);
    glow.addColorStop(0.5, `rgba(200,110,40,${0.13 * fa})`);
    glow.addColorStop(1, 'rgba(200,110,40,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(toS(fireX) - 320 * cam.z, toY(1100), 640 * cam.z, toY(500) - toY(1100));
    if (R.fireLow < 0.98) {
      const fh = (78 - 40 * R.fireLow) * flick * cam.z;
      ctx.fillStyle = '#d9702c';
      ctx.beginPath();
      ctx.moveTo(toS(fireX) - 16 * cam.z, toY(872));
      ctx.quadraticCurveTo(toS(fireX) - 20 * cam.z, toY(872 - fh * 0.55), toS(fireX), toY(872 - fh));
      ctx.quadraticCurveTo(toS(fireX) + 20 * cam.z, toY(872 - fh * 0.55), toS(fireX) + 16 * cam.z, toY(872));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0b23c';
      ctx.beginPath();
      ctx.moveTo(toS(fireX) - 9 * cam.z, toY(872));
      ctx.quadraticCurveTo(toS(fireX) - 10 * cam.z, toY(872 - fh * 0.45), toS(fireX), toY(872 - fh * 0.72));
      ctx.quadraticCurveTo(toS(fireX) + 10 * cam.z, toY(872 - fh * 0.45), toS(fireX) + 9 * cam.z, toY(872));
      ctx.closePath(); ctx.fill();
      const spm = mulberry32(Math.floor(t * 30) * 37 + 3);
      ctx.fillStyle = `rgba(240,178,60,${0.8 * flick})`;
      for (let i = 0; i < 3; i++) {
        const sy = (t * 90 + i * 60) % 130;
        ctx.beginPath(); ctx.arc(toS(fireX) + (spm() - 0.5) * 30 * cam.z, toY(872 - sy * 0.9), 1.8 * cam.z, 0, TAU); ctx.fill();
      }
    }
    // the tall shadow — his own, thrown by the firelight onto the trees
    if (R.tallShadow > 0.02) {
      const sway = Math.sin(t * 7.3) * 6 * cam.z;
      ctx.fillStyle = `rgba(4,6,9,${0.85 * R.tallShadow})`;
      ctx.beginPath();
      ctx.moveTo(toS(4900) + sway, toY(GY));
      ctx.lineTo(toS(4900) - 26 * cam.z + sway, toY(GY - 300));
      ctx.lineTo(toS(4900) - 58 * cam.z + sway * 1.4, toY(GY - 520));
      ctx.lineTo(toS(4900) - 10 * cam.z + sway * 1.6, toY(GY - 560));
      ctx.lineTo(toS(4900) + 34 * cam.z + sway, toY(GY - 330));
      ctx.lineTo(toS(4900) + 30 * cam.z + sway, toY(GY));
      ctx.closePath(); ctx.fill();
    }
    // fog bands
    for (let i = 0; i < 3; i++) {
      const fy = 700 + i * 62;
      const off = Math.sin(t * 0.05 + i * 2.1) * 60;
      ctx.fillStyle = `rgba(150,170,182,${0.05 + i * 0.025})`;
      ctx.fillRect(toS(2900 + off), toY(fy), toS(6400 + off) - toS(2900 + off), 34 * cam.z);
    }
  }

  // ── world + camera ───────────────────────────────────────────────────────
  function drawWorld(ctx, t, S, R) {
    let sh = S.shots[0];
    for (const s2 of S.shots) { if (t >= s2.t0 && t < s2.t1) { sh = s2; break; } }
    const sp = clamp((t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0), 0, 1);
    const cam = { cx: sh.cx, z: lerp(sh.z, sh.z2 || sh.z, easeIO(sp)), cy: lerp(sh.cy || 560, sh.cy2 || sh.cy || 560, easeIO(sp)) };
    R.flip = sh.flip && R.forestVis > 0.5 ? 1 : 0;
    const toS = wx => (wx - cam.cx) * cam.z + 960;
    const toY = wy => (wy - cam.cy) * cam.z + 580;
    ctx.save();
    if (R.flip) { ctx.translate(0, 2 * 560); ctx.scale(1, -1); }
    if (R.forestVis > 0.5) drawForest(ctx, t, S, R, cam, toS, toY);
    else drawRoom(ctx, t, S, R, cam, toS, toY);

    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.survivor;
      const st = {
        x: toS(c.x), y: toY(c.y), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep, smile: c.smile,
        tremble: c.tremble, eyesBlack: c.eyesBlack, sweat: c.sweat,
        rockA: kfValLin(c.rockA, t, 0), rockBlood: c.rockBlood,
      };
      const hands = drawStick(ctx, st, pal, t, name.length * 7.3);
      if (name === 'fs') R.fsHands = hands;
    }

    // the reflection — a delayed copy of the survivor, until it stops copying
    if (R.mirrorRect && R.reflPose) {
      const [mx0, my0, mw, mh] = R.mirrorRect;
      ctx.save();
      ctx.beginPath(); ctx.rect(mx0, my0, mw, mh); ctx.clip();
      ctx.globalAlpha = 0.9;
      const st = {
        x: mx0 + mw * 0.62, y: toY(880), h: 290 * cam.z,
        visible: 1, pose: R.reflPose, speed: 0, dist: 0,
        build: S._chars.survivor.build, acc: ['bandage', 'rock'],
        rockA: R.reflBreak, rockBlood: R.reflBreak, smile: R.reflBreak,
        eyesBlack: R.reflBreak, tremble: R.reflBreak < 0.5 ? 1 : 0,
      };
      drawStick(ctx, st, PAL.refl, t, 4.2);
      ctx.restore();
    }
    ctx.restore();
    return { toS, toY };
  }

  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      tapePlay: kfVal(S.tapePlay, t, 0),
      tapeRew: kfVal(S.tapeRew, t, 0),
      photoX: kfValLin(S.photoX, t, 1310),
      photoUp: kfVal(S.photoUp, t, 0),
      photo2: kfVal(S.photo2, t, 0),
      rockA: kfVal(S.rockA, t, 0),
      reflBreak: kfVal(S.reflBreak, t, 0),
      doorOpen: kfVal(S.doorOpen, t, 0),
      doorShut: kfVal(S.doorShut, t, 0),
      roomDim: kfVal(S.roomDim, t, 0),
      tubeFlick: kfVal(S.tubeFlick, t, 0),
      fireLow: kfVal(S.fireLow, t, 0),
      feetShot: kfVal(S.feetShot, t, 0),
      printFlip: kfVal(S.printFlip, t, 0),
      truthShapes: kfVal(S.truthShapes, t, 0),
      tallShadow: kfVal(S.tallShadow, t, 0),
      forestVis: kfVal(S.forestVis, t, 0),
      tentRuin: kfVal(S.tentRuin, t, 0),
      mirrorRect: null,
      fsHands: null,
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
      const pose = poseAt(c.kfs, t);
      chars[name] = {
        x, y, dist, speed, h: c.h, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build, acc: c.acc,
        noStep: c.noStepKf ? kfVal(c.noStepKf, t, 0) > 0.5 : !!c.noStep,
        smile: c.smileKf ? kfVal(c.smileKf, t, 0) : 0,
        tremble: c.acc && c.acc.includes('tremble') ? 1 : 0,
        eyesBlack: kfVal(c.eyesBlack, t, 0),
        sweat: kfVal(c.sweat, t, 0),
        rockA: kfValLin(c.rockA, t, 0),
        rockBlood: t > 312.5 ? 1 : 0,
      };
    }
    S._chars = chars;
    R.reflPose = poseAt(S.chars.survivor.kfs, t - 0.35);
    if (R.reflBreak > 0.5) {
      R.reflPose = { ...poseAt(S.chars.survivor.kfs, t - 0.35) };
      const wob = Math.sin(t * 1.8);
      R.reflPose.headTurn = 0.3 + 0.12 * wob;
      R.reflPose.lean = 0.16;
      if (t > 263.5 && t < 268) { const rp = easeIO(clamp((t - 263.5) / 1.2, 0, 1)); R.reflPose.Rs = lerp(34, 158, rp); R.reflPose.Re = lerp(-98, -28, rp); }
      if (t >= 268) { R.reflPose.Rs = 158; R.reflPose.Re = -28; }
      if (t >= 272) { R.reflPose.headTilt = 0.16 + 0.05 * Math.sin(t * 2.2); }
    }

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    let shake = 0;
    for (const f of S.fx || []) {
      if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
    }
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
    drawWorld(ctx, t, S, R);
    ctx.restore();

    // the memory grade — cold tint, grain, vignette over flashback footage
    if (R.forestVis > 0.5) {
      ctx.fillStyle = 'rgba(16,30,44,0.16)';
      ctx.fillRect(0, 0, W, H);
      const gm = mulberry32(Math.floor(t * 30) * 53 + 11);
      ctx.fillStyle = 'rgba(210,225,235,0.05)';
      for (let i = 0; i < 130; i++) ctx.fillRect(gm() * W, gm() * H, 2, 2);
      const vg = ctx.createRadialGradient(960, 540, 420, 960, 540, 1150);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,4,8,0.5)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    if (R.roomDim > 0.01) {
      ctx.fillStyle = `rgba(3,4,7,${R.roomDim * 0.85})`;
      ctx.fillRect(0, 0, W, H);
    }

    // glitch — the memory rewriting itself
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

    // captions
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
    // chapter cards + end cards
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
    // iris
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
