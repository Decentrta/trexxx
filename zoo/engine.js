'use strict';
// THE ZOO PROTOCOL — a ~6:50 stickman thriller rendered entirely in code.
// The 4:17-film grammar: four continuous worlds (the front gate, the animal yard,
// the breakroom, the flooded aquarium wing), a shot list that travels them, a
// leg-gait stick rig on xk/yk keyframes, rule cards that slam onto the screen,
// a radio dispatch panel, hutch rabbits, containment tanks, captions + chapter
// cards, FX, and a fully procedural soundtrack. Deterministic: renderFrame(ctx, t, S).
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, RAD = Math.PI / 180;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function easeIO(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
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
    sit:    { lean: 0.06, headTilt: 0.04, headTurn: 0.1, crouch: 0.43, Ls: -8, Le: 14, Rs: 8, Re: 14, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    type:   { lean: 0.14, headTilt: 0.1, headTurn: 0.05, crouch: 0.4, Ls: -30, Le: 40, Rs: 46, Re: 34, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    walk:   { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    walkBack: { lean: -0.02, headTilt: 0, headTurn: -0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run:    { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    creep:  { lean: 0.12, headTilt: 0.14, headTurn: 0.15, crouch: 0.14, Ls: -14, Le: 18, Rs: 14, Re: 18, Lh: -6, Lk: 8, Rh: 6, Rk: -8, phase: 1, cycle: 5.5 },
    lean:   { lean: 0.3, headTilt: 0.06, headTurn: 0.35, crouch: 0.18, Ls: -10, Le: 14, Rs: 30, Re: -20, Lh: -8, Lk: 10, Rh: 8, Rk: -10, phase: 0, cycle: 0 },
    shock:  { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back:   { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach:  { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press:  { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    bang:   { lean: 0.34, headTilt: 0.12, headTurn: 0.3, crouch: 0.1, Ls: 40, Le: -30, Rs: 120, Re: 40, Lh: -10, Lk: 16, Rh: 12, Rk: -18, phase: 0, cycle: 0 },
    stare:  { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    cower:  { lean: 0.08, headTilt: 0.3, headTurn: -0.2, crouch: 0.6, Ls: 30, Le: 60, Rs: 40, Re: 55, Lh: 12, Lk: -30, Rh: -14, Rk: 26, phase: 0, cycle: 0 },
    frozen: { lean: 0.2, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 28, Le: -92, Rs: 34, Re: -98, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
    lie:    { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: 0, Le: 0, Rs: 0, Re: 0, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0, lie: 1 },
    rise:   { lean: 0.05, headTilt: 0, headTurn: 0, crouch: 0.85, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
  };
  function poseAt(kfs, t) {
    if (!kfs || !kfs.length) return { ...P.idle };
    const norm = k => { const o = { ...(P[k[1]] || P.idle) }; if (k[2]) for (const key of Object.keys(k[2])) o[key] = k[2][key]; return o; };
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
        o.lie = lerp(pa.lie || 0, pb.lie || 0, p);
        return o;
      }
    }
    return norm(kfs[kfs.length - 1]);
  }

  const KEEPER_PAL = { line: '#e9edf2', shadow: 'rgba(10,16,26,0.7)', blur: 20, torch: '#565e6a' };
  const STAFF_PAL = { line: '#cdd4dd', shadow: 'rgba(10,16,26,0.7)', blur: 18 };
  const DARK_PAL = { line: '#0d1016', shadow: 'rgba(0,0,0,0.85)', blur: 22, rim: '#3d475e' };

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
    const lw = 14 * s * bw;
    const bob = cyc ? Math.abs(Math.sin(ph)) * -4 * s * clamp(speed / 120, 0, 1) : 0;
    const lean = pose.lean || 0;
    ctx.save();
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 20; }
    if (pal.rim) { ctx.shadowColor = pal.rim; ctx.shadowBlur = 14; }
    ctx.translate(x, y + bob);
    ctx.rotate(lean);

    if (pose.lie > 0.5) {
      // lying on their side — used for sleep / collapsed beats
      const br = st.breath != null ? st.breath : Math.sin(t * (st.breathRate || 1.6)) * 2.2 * s;
      ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw * 0.95;
      const mx = -118 * s, my = -46 * s + br * 0.4;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 152 * s, my - 8 * s - br * 0.5); ctx.stroke();
      const hx = mx - 36 * s, hy = my - 20 * s - br;
      ctx.beginPath(); ctx.moveTo(mx + 2 * s, my); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.lineWidth = lw * 0.6;
      ctx.beginPath(); ctx.arc(hx - 4 * s, hy - 6 * s, 21 * s, 0, TAU); ctx.stroke();
      if (st.hair) {
        const HCX = hx - 4 * s, HCY = hy - 6 * s;
        ctx.fillStyle = '#99a3b1';
        ctx.beginPath();
        ctx.moveTo(HCX + 8 * s, HCY - 22 * s);
        ctx.bezierCurveTo(HCX - 16 * s, HCY - 27 * s, HCX - 30 * s, HCY - 18 * s, HCX - 31 * s, HCY - 2 * s);
        ctx.bezierCurveTo(HCX - 32 * s, HCY + 12 * s, HCX - 26 * s, HCY + 22 * s, HCX - 16 * s, HCY + 26 * s);
        ctx.bezierCurveTo(HCX - 20 * s, HCY + 15 * s, HCX - 22 * s, HCY + 2 * s, HCX - 18 * s, HCY - 12 * s);
        ctx.bezierCurveTo(HCX - 15 * s, HCY - 20 * s, HCX - 4 * s, HCY - 24 * s, HCX + 8 * s, HCY - 22 * s);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7e8896'; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(HCX - 2 * s, HCY - 24 * s);
        ctx.quadraticCurveTo(HCX - 20 * s, HCY - 26 * s, HCX - 28 * s, HCY - 12 * s);
        ctx.moveTo(HCX - 6 * s, HCY - 20 * s);
        ctx.quadraticCurveTo(HCX - 22 * s, HCY - 16 * s, HCX - 26 * s, HCY + 0);
        ctx.moveTo(HCX - 10 * s, HCY - 14 * s);
        ctx.quadraticCurveTo(HCX - 18 * s, HCY - 4 * s, HCX - 18 * s, HCY + 12 * s);
        ctx.stroke();
      }
      ctx.lineWidth = lw * 0.95;
      if (st.eyes && st.eyes > 0.5) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0a0d12';
        ctx.beginPath(); ctx.arc(hx - 12 * s, hy - 8 * s, 3.4 * s, 0, TAU); ctx.arc(hx - 2 * s, hy - 10 * s, 3.4 * s, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.line;
        ctx.beginPath(); ctx.arc(hx - 16 * s, hy + 6 * s, 4 * s, 0.2, Math.PI - 0.4); ctx.stroke();
      }
      const legEnd = mx + 152 * s;
      ctx.beginPath(); ctx.moveTo(legEnd, my - 6 * s); ctx.lineTo(legEnd + 58 * s, my + 2 * s); ctx.lineTo(legEnd + 50 * s, my + 34 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(legEnd + 6 * s, my + 8 * s); ctx.lineTo(legEnd + 76 * s, my + 16 * s); ctx.stroke();
      const ankle = [legEnd + 54 * s, my + 26 * s];
      ctx.beginPath(); ctx.moveTo(mx + 40 * s, my - 6 * s); ctx.lineTo(mx + 76 * s, my - 22 * s); ctx.stroke();
      ctx.restore();
      const cl = Math.cos(lean), sl = Math.sin(lean);
      return { ankleW: [cl * ankle[0] - sl * ankle[1] + x, sl * ankle[0] + cl * ankle[1] + y + bob] };
    }

    ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    const hipY = -150 * s * cr, neckY = -268 * s * cr, headY = -300 * s * cr;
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
    const footR = seg(hipW, hipY, Rh, legL, Rk, legS);
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
    if (st.dress) {
      ctx.fillStyle = pal.line;
      ctx.beginPath();
      ctx.moveTo(-hipW - 4 * s, hipY - 6 * s);
      ctx.lineTo(hipW + 4 * s, hipY - 6 * s);
      ctx.lineTo(hipW + 24 * s, hipY + 92 * s * cr);
      ctx.lineTo(-hipW - 24 * s, hipY + 92 * s * cr);
      ctx.closePath(); ctx.fill();
    }
    const shW = 20 * s * bw;
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    if (st.acc && st.acc.includes('ticket')) {
      ctx.save();
      ctx.translate(handL[0], handL[1]);
      ctx.rotate(0.35);
      ctx.fillStyle = '#dfe3e8';
      ctx.fillRect(-14 * s, -22 * s, 28 * s, 46 * s);
      ctx.strokeStyle = '#9aa4b0'; ctx.lineWidth = 1.6 * s;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-9 * s, -14 * s + i * 9 * s); ctx.lineTo(9 * s, -14 * s + i * 9 * s); ctx.stroke();
      }
      ctx.restore();
    }
    if (st.acc && st.acc.includes('crowbar')) {
      ctx.strokeStyle = '#7d3f3f'; ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(handL[0], handL[1]);
      ctx.lineTo(handL[0] - 70 * s, handL[1] + 8 * s);
      ctx.quadraticCurveTo(handL[0] - 88 * s, handL[1] - 2 * s, handL[0] - 78 * s, handL[1] - 18 * s);
      ctx.stroke();
    }
    let torchPt = null, torchDir = st.torchDir != null ? st.torchDir : 1;
    if (st.acc && st.acc.includes('torch')) {
      torchPt = [handR[0] + torchDir * 16 * s, handR[1]];
      ctx.strokeStyle = pal.torch || '#565e6a'; ctx.lineWidth = 7 * s;
      ctx.beginPath(); ctx.moveTo(handR[0], handR[1]); ctx.lineTo(torchPt[0], torchPt[1]); ctx.stroke();
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath(); ctx.arc(torchPt[0], torchPt[1], 5.5 * s, 0, TAU); ctx.fill();
    }
    if (st.acc && st.acc.includes('tablet')) {
      ctx.fillStyle = '#10151c';
      ctx.fillRect(handR[0] - 6 * s, handR[1] - 30 * s, 44 * s, 60 * s);
      ctx.strokeStyle = '#39435a'; ctx.lineWidth = 2.5 * s;
      ctx.strokeRect(handR[0] - 6 * s, handR[1] - 30 * s, 44 * s, 60 * s);
      ctx.fillStyle = `rgba(150,200,240,${0.5 + 0.2 * Math.sin(t * 2.2)})`;
      ctx.fillRect(handR[0] - 2 * s, handR[1] - 26 * s, 36 * s, 52 * s);
    }
    // head + face
    const hr = 25 * s;
    ctx.strokeStyle = pal.line; ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, headY, hr, 0, TAU); ctx.fill();
    if (st.acc && st.acc.includes('cap')) {
      ctx.fillStyle = '#4a5361';
      ctx.beginPath();
      ctx.arc(0, headY - hr * 0.3, hr * 0.98, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(hr * 0.4, headY - hr * 0.42, hr * 0.85, hr * 0.2);
    }
    if (st.hair) {
      const hd = st.facing || 1;
      ctx.beginPath();
      ctx.moveTo(-hr * 0.85 * hd, headY - hr * 0.55);
      ctx.quadraticCurveTo(-hr * 1.45 * hd, headY + hr * 0.5, -hr * 1.1 * hd, headY + hr * 3.3);
      ctx.quadraticCurveTo(-hr * 0.62 * hd, headY + hr * 2.9, -hr * 0.5 * hd, headY + hr * 1.5);
      ctx.quadraticCurveTo(-hr * 0.38 * hd, headY + hr * 0.3, -hr * 0.85 * hd, headY - hr * 0.55);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.arc(0, headY - hr * 0.08, hr * 1.05, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(hr * 0.3 * hd, headY - hr * 1.14, -hr * 0.5 * hd, headY - hr * 1.05);
      ctx.closePath(); ctx.fill();
    }
    if (st.face === 'smile') {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#0a0d12'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.arc(-4 * s, headY - 6 * s, 3.6 * s, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(8 * s, headY - 6 * s, 3.6 * s, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(2 * s, headY + 6 * s, 10 * s, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.lineWidth = lw;
    }
    if (st.eyes && st.eyes > 0.5 && st.face !== 'smile') {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a0d12';
      const off = (st.eyeDir || 0) * 7 * s;
      ctx.beginPath(); ctx.arc(-7 * s + off, headY - 4 * s, 3.6 * s, 0, TAU); ctx.arc(7 * s + off, headY - 4 * s, 3.6 * s, 0, TAU); ctx.fill();
    }
    ctx.restore();

    const cl = Math.cos(lean), sl = Math.sin(lean);
    const tipW = torchPt ? [cl * torchPt[0] - sl * torchPt[1] + x, sl * torchPt[0] + cl * torchPt[1] + y + bob] : null;
    return { tipW, torchDir, s, footRW: [cl * footR[0] - sl * footR[1] + x, sl * footR[0] + cl * footR[1] + y + bob] };
  }

  // ── the rabbit ──
  function drawRabbit(ctx, wx, wy, sc, t, opts) {
    opts = opts || {};
    const bob = Math.sin(t * 1.4 + wx * 0.01) * 1.5 * sc;
    const x = wx, y = wy + bob;
    ctx.save();
    ctx.fillStyle = opts.red ? '#f4f6f8' : '#e8ebee';
    ctx.beginPath(); ctx.ellipse(x, y - 14 * sc, 20 * sc, 13 * sc, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 16 * sc, y - 27 * sc, 9 * sc, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 13 * sc, y - 44 * sc, 3.4 * sc, 12 * sc, -0.25, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 20 * sc, y - 44 * sc, 3.4 * sc, 12 * sc, 0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 18 * sc, y - 11 * sc, 5 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = opts.red ? '#d93434' : '#141920';
    ctx.beginPath(); ctx.arc(x + 19 * sc, y - 28 * sc, 1.9 * sc, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ── chat wall (word-wrapped so dispatch lines stay readable) ──
  function drawChat(ctx, t, box, lines, opts) {
    opts = opts || {};
    const lh = opts.lh || 30, maxShow = opts.maxShow || 11;
    const bot = box.y + box.h - 14;
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    ctx.font = (opts.font || '20px Arial');
    ctx.textAlign = 'left';
    const shown = [];
    for (const c of lines) {
      if (t >= c.t && t <= c.t + (opts.keep || 46)) shown.push(c);
    }
    const segs = [];
    for (const c of shown) {
      const words = c.txt.split(' ');
      const wr = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width > box.w - 30 && cur) { wr.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) wr.push(cur);
      for (let i = 0; i < wr.length; i++) segs.push({ txt: wr[i], t: c.t, col: c.col || (opts.col || '#5b6675'), cont: i > 0 });
    }
    const tail = segs.slice(-maxShow);
    for (let i = 0; i < tail.length; i++) {
      const s = tail[i];
      const y = bot - (tail.length - 1 - i) * lh;
      const a = clamp((t - s.t) / 0.3, 0, 1) * 0.95;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.col;
      ctx.fillText((s.cont ? '\u00a0\u00a0\u00a0' : '') + s.txt, box.x + 14, y);
    }
    ctx.restore();
  }

  // ── dispatch radio panel ──
  function radioPanel(ctx, t, R, S) {
    const on = R.radioOn > 0.5;
    const px = W - 350, py = H - 320, pw = 310, ph = 240;
    ctx.save();
    ctx.fillStyle = 'rgba(9,12,17,0.93)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#2c3440'; ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = on ? '#7a9a6f' : '#4a5361';
    ctx.font = 'bold 20px Arial'; ctx.textAlign = 'left';
    ctx.fillText('DISPATCH — CH 3', px + 16, py + 34);
    ctx.beginPath(); ctx.arc(px + pw - 28, py + 27, 7, 0, TAU);
    ctx.fillStyle = on ? (R.radioGarbage > 0.5 ? '#d93434' : '#7dc36f') : '#3a414d';
    ctx.fill();
    if (R.radioGarbage > 0.5) {
      ctx.fillStyle = 'rgba(16,26,28,0.8)';
      ctx.fillRect(px + 8, py + 48, pw - 16, ph - 58);
      const rg = mulberry32(Math.floor(t * 30) * 7 + 3);
      ctx.fillStyle = '#3f8f8f'; ctx.font = 'bold 19px "Courier New", monospace'; ctx.textAlign = 'left';
      for (let row = 0; row < 5; row++) {
        let g = '';
        for (let i = 0; i < 22; i++) g += '#$%&@!?*%#' [Math.floor(rg() * 9)];
        if (row === 2) {
          ctx.fillStyle = 'rgba(63,143,143,' + (0.5 + 0.5 * Math.abs(Math.sin(t * 9))) + ')';
          ctx.fillText('N O   S I G N A L', px + 60, py + 78 + row * 28);
          ctx.fillStyle = '#3f8f8f';
        } else ctx.fillText(g, px + 18, py + 78 + row * 28);
      }
    } else {
      drawChat(ctx, t, { x: px + 10, y: py + 50, w: pw - 20, h: ph - 60 }, S.radio || [], {
        col: '#6f8f6f', lh: 26, maxShow: 6, font: '18px Arial', keep: 12,
      });
    }
    ctx.restore();
  }

  // ── rule cards slam onto the screen ──
  function drawRuleCards(ctx, t, S) {
    for (const r of S.rules || []) {
      const d = r.d || 5.2;
      if (t < r.t || t > r.t + d) continue;
      const p = clamp((t - r.t) / 0.28, 0, 1);
      const e = 1 + Math.sin(Math.min(p, 1) * Math.PI) * 0.045;
      const a = p * clamp((r.t + d - t) / 0.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2, H / 2);
      ctx.scale(e, e);
      ctx.fillStyle = 'rgba(5,7,10,0.97)';
      ctx.fillRect(-580, -200, 1160, 400);
      ctx.strokeStyle = r.red ? '#d93434' : '#4a5361'; ctx.lineWidth = 4;
      ctx.strokeRect(-580, -200, 1160, 400);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d93434'; ctx.font = 'bold 58px Arial';
      ctx.fillText(r.n, 0, -104);
      ctx.fillStyle = '#ece7d8'; ctx.font = 'bold 46px Arial';
      const words = r.txt.split(' '); const lines = []; let cur = '';
      for (const wd of words) {
        const test = cur ? cur + ' ' + wd : wd;
        if (ctx.measureText(test).width > 1020 && cur) { lines.push(cur); cur = wd; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      lines.forEach((ln, i) => ctx.fillText(ln, 0, -16 + i * 62));
      ctx.fillStyle = '#77828f'; ctx.font = '28px Arial';
      ctx.fillText(r.sub || '', 0, 138);
      ctx.restore();
    }
  }

  function lampPool(ctx, sx, sy, z, amp) {
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 230 * z);
    g.addColorStop(0, 'rgba(224,200,150,' + 0.2 * (amp != null ? amp : 1) + ')');
    g.addColorStop(1, 'rgba(224,200,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - 250 * z, sy - 250 * z, 500 * z, 500 * z);
  }

  function lampPost(ctx, cam, wx, amp) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    const px = tx(wx), fl = ty(FLOOR);
    ctx.strokeStyle = '#2a303a'; ctx.lineWidth = 7 * cam.z;
    ctx.beginPath(); ctx.moveTo(px, fl); ctx.lineTo(px, ty(360)); ctx.stroke();
    ctx.fillStyle = amp > 0.3 ? '#e8cf9a' : '#3a414d';
    ctx.beginPath(); ctx.arc(px, ty(352), 10 * cam.z, 0, TAU); ctx.fill();
    if (amp > 0.02) lampPool(ctx, px, fl - 40 * cam.z, cam.z, amp);
  }

  // ── world: the front gate ──
  const GATE_DOOR = 900, GATE_LAMP = 760;
  function drawGate(ctx, cam, t, R) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    const dawn = R.dawn != null ? R.dawn : 0;
    const sky = ctx.createLinearGradient(0, 0, 0, ty(FLOOR));
    sky.addColorStop(0, dawn > 0.5 ? '#39404c' : '#0b0e13');
    sky.addColorStop(1, dawn > 0.5 ? '#4a5261' : '#12161d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, ty(FLOOR));
    ctx.fillStyle = '#171b22';
    ctx.fillRect(0, ty(FLOOR), W, H - ty(FLOOR) + 2);
    // perimeter chain-link fence
    ctx.strokeStyle = 'rgba(120,130,145,0.35)'; ctx.lineWidth = 2 * cam.z;
    for (let wx = -300; wx < 2500; wx += 130) {
      const px = tx(wx);
      ctx.beginPath(); ctx.moveTo(px, ty(460)); ctx.lineTo(px, ty(FLOOR)); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(tx(-300), ty(460)); ctx.lineTo(tx(2500), ty(460)); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,130,145,0.14)'; ctx.lineWidth = 1 * cam.z;
    for (let wx = -300; wx < 2500; wx += 26) {
      const px = tx(wx);
      ctx.beginPath(); ctx.moveTo(px, ty(460)); ctx.lineTo(px + 90 * cam.z, ty(FLOOR)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, ty(FLOOR)); ctx.lineTo(px + 90 * cam.z, ty(460)); ctx.stroke();
    }
    // main gate — two bar panels with a name arch
    const gx = tx(GATE_DOOR);
    ctx.fillStyle = '#20252e';
    ctx.fillRect(gx - 78 * cam.z, ty(640), 156 * cam.z, ty(FLOOR) - ty(640));
    ctx.strokeStyle = '#39414d'; ctx.lineWidth = 5 * cam.z;
    ctx.strokeRect(gx - 78 * cam.z, ty(640), 156 * cam.z, ty(FLOOR) - ty(640));
    for (let i = 1; i < 5; i++) {
      const bx = gx - 78 * cam.z + i * (156 / 5) * cam.z;
      ctx.beginPath(); ctx.moveTo(bx, ty(640)); ctx.lineTo(bx, ty(FLOOR)); ctx.stroke();
    }
    ctx.fillStyle = '#232a34';
    ctx.fillRect(gx - 230 * cam.z, ty(700), 460 * cam.z, 56 * cam.z);
    ctx.strokeStyle = '#39414d'; ctx.lineWidth = 3 * cam.z;
    ctx.strokeRect(gx - 230 * cam.z, ty(700), 460 * cam.z, 56 * cam.z);
    ctx.fillStyle = '#aeb8c4'; ctx.font = 'bold ' + Math.max(10, 30 * cam.z) + 'px Arial'; ctx.textAlign = 'center';
    ctx.fillText('WEXLEY ZOO', gx, ty(700) + 39 * cam.z);
    // ticket booth
    const bx0 = tx(240);
    ctx.fillStyle = '#1e242d';
    ctx.fillRect(bx0 - 80 * cam.z, ty(620), 160 * cam.z, ty(FLOOR) - ty(620));
    ctx.strokeStyle = '#2c3440'; ctx.lineWidth = 4 * cam.z;
    ctx.strokeRect(bx0 - 80 * cam.z, ty(620), 160 * cam.z, ty(FLOOR) - ty(620));
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(bx0 - 52 * cam.z, ty(700), 104 * cam.z, 74 * cam.z);
    ctx.fillStyle = '#39414d'; ctx.fillRect(bx0 - 60 * cam.z, ty(712), 120 * cam.z, 8 * cam.z);
    ctx.fillStyle = '#8b939e'; ctx.font = 'bold ' + Math.max(8, 20 * cam.z) + 'px Arial';
    ctx.fillText('TICKETS', bx0, ty(648) + 7 * cam.z);
    // breakroom hut
    const hx0 = tx(1150), hx1 = tx(1540);
    ctx.fillStyle = '#1d232c';
    ctx.fillRect(hx0, ty(430), hx1 - hx0, ty(FLOOR) - ty(430));
    ctx.strokeStyle = '#2c3440'; ctx.lineWidth = 4 * cam.z;
    ctx.strokeRect(hx0, ty(430), hx1 - hx0, ty(FLOOR) - ty(430));
    // its door (breakOpen = the door to the yard side)
    const dx0 = tx(1220), dx1 = tx(1320), dt = ty(600);
    ctx.fillStyle = '#10141a';
    ctx.fillRect(dx0, dt, dx1 - dx0, ty(FLOOR) - dt);
    ctx.strokeStyle = '#0c1016'; ctx.lineWidth = 3 * cam.z;
    ctx.strokeRect(dx0, dt, dx1 - dx0, ty(FLOOR) - dt);
    // rules list taped beside the door
    if (R.showList > 0.02) {
      ctx.save();
      ctx.globalAlpha = R.showList;
      const lx = tx(1370), ly = ty(620);
      ctx.fillStyle = '#d8dce2';
      ctx.fillRect(lx, ly, 96 * cam.z, 130 * cam.z);
      ctx.strokeStyle = '#8b939e'; ctx.lineWidth = 1.6 * cam.z;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo(lx + 10 * cam.z, ly + (18 + i * 18) * cam.z); ctx.lineTo(lx + 86 * cam.z, ly + (18 + i * 18) * cam.z); ctx.stroke();
      }
      ctx.fillStyle = '#b83030'; ctx.font = 'bold ' + Math.max(7, 14 * cam.z) + 'px Arial'; ctx.textAlign = 'left';
      ctx.fillText('RULES', lx + 14 * cam.z, ly + 13 * cam.z);
      ctx.restore();
    }
    // lamp over the hut door + lamp posts
    const lampOn = R.lamp > 0.02;
    ctx.fillStyle = lampOn ? '#e8cf9a' : '#3a414d';
    ctx.beginPath(); ctx.arc(tx(1270), ty(560), 9 * cam.z, 0, TAU); ctx.fill();
    if (lampOn) lampPool(ctx, tx(1270), ty(FLOOR) - 30 * cam.z, cam.z, R.lamp);
    lampPost(ctx, cam, GATE_LAMP, R.lamp);
    lampPost(ctx, cam, 1750, R.lamp * 0.8);
    for (const rb of R.rabbits || []) {
      if (rb.world !== 'gate') continue;
      drawRabbit(ctx, tx(rb.x), ty(rb.y), (rb.sc || 1) * cam.z, t, { red: rb.red });
    }
  }

  // ── world: the animal yard ──
  const ENC = [
    { x: 260, w: 380, sign: 'SAVANNA' },
    { x: 860, w: 300, sign: 'HUTCH 7', hutch: true },
    { x: 1420, w: 420, sign: 'NOCTURNAL HOUSE' },
    { x: 2080, w: 380, sign: 'REPTILES' },
  ];
  function drawYard(ctx, cam, t, R) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    ctx.fillStyle = '#0e1219';
    ctx.fillRect(0, 0, W, ty(FLOOR));
    ctx.fillStyle = '#151a21';
    ctx.fillRect(0, ty(FLOOR), W, H - ty(FLOOR) + 2);
    for (const e of ENC) {
      const x0 = tx(e.x), x1 = tx(e.x + e.w);
      ctx.fillStyle = '#080b10';
      ctx.fillRect(x0, ty(540), x1 - x0, ty(FLOOR) - ty(540));
      ctx.strokeStyle = '#272e39'; ctx.lineWidth = 6 * cam.z;
      ctx.strokeRect(x0, ty(540), x1 - x0, ty(FLOOR) - ty(540));
      const sw = ctx.measureText(e.sign).width;
      ctx.fillStyle = '#1f2530';
      ctx.fillRect((x0 + x1) / 2 - 110 * cam.z, ty(620), 220 * cam.z, 42 * cam.z);
      ctx.strokeStyle = '#39414d'; ctx.lineWidth = 2.5 * cam.z;
      ctx.strokeRect((x0 + x1) / 2 - 110 * cam.z, ty(620), 220 * cam.z, 42 * cam.z);
      ctx.fillStyle = '#8b95a2'; ctx.font = 'bold ' + Math.max(8, 21 * cam.z) + 'px Arial'; ctx.textAlign = 'center';
      ctx.fillText(e.sign, (x0 + x1) / 2, ty(620) + 28 * cam.z);
      if (e.hutch) {
        const hx0 = tx(e.x + 40), hx1 = tx(e.x + e.w - 40), hy0 = ty(700);
        ctx.fillStyle = '#141920';
        ctx.fillRect(hx0, hy0, hx1 - hx0, ty(FLOOR) - hy0);
        ctx.strokeStyle = '#39414d'; ctx.lineWidth = 4 * cam.z;
        ctx.strokeRect(hx0, hy0, hx1 - hx0, ty(FLOOR) - hy0);
        // rabbits behind the wire
        for (const rb of R.rabbits || []) {
          if (rb.world !== 'yard' || rb.hutch !== true) continue;
          if (rb.x < e.x || rb.x > e.x + e.w) continue;
          drawRabbit(ctx, tx(rb.x), ty(rb.y), (rb.sc || 1) * cam.z, t, { red: rb.red });
        }
        // wire mesh in front
        ctx.strokeStyle = 'rgba(140,150,165,0.45)'; ctx.lineWidth = 1.4 * cam.z;
        for (let wx = e.x + 40; wx <= e.x + e.w - 40; wx += 14) {
          ctx.beginPath(); ctx.moveTo(tx(wx), hy0); ctx.lineTo(tx(wx), ty(FLOOR)); ctx.stroke();
        }
        for (let wy = 700; wy <= FLOOR; wy += 18) {
          ctx.beginPath(); ctx.moveTo(hx0, ty(wy)); ctx.lineTo(hx1, ty(wy)); ctx.stroke();
        }
      }
    }
    // free rabbits outside the hutch
    for (const rb of R.rabbits || []) {
      if (rb.world !== 'yard' || rb.hutch === true) continue;
      drawRabbit(ctx, tx(rb.x), ty(rb.y), (rb.sc || 1) * cam.z, t, { red: rb.red });
    }
    lampPost(ctx, cam, 120, R.lamp);
    lampPost(ctx, cam, 700, R.lamp * 0.9);
    lampPost(ctx, cam, 1300, R.lamp * 0.9);
    lampPost(ctx, cam, 1900, R.lamp);
    lampPost(ctx, cam, 2350, R.lamp * 0.85);
    // visitor rail fence in front
    ctx.strokeStyle = '#232a34'; ctx.lineWidth = 5 * cam.z;
    for (let wx = -200; wx < 2500; wx += 170) {
      const px = tx(wx);
      ctx.beginPath(); ctx.moveTo(px, ty(770)); ctx.lineTo(px, ty(FLOOR)); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(tx(-200), ty(800)); ctx.lineTo(tx(2500), ty(800)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx(-200), ty(870)); ctx.lineTo(tx(2500), ty(870)); ctx.stroke();
  }

  // ── world: the breakroom ──
  const ROSTER = ['K. MERIDIAN', 'A. COSTA', 'R. OYELARAN', 'D. HAYES'];
  function drawBreak(ctx, cam, t, R) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    ctx.fillStyle = R.power > 0.5 ? '#1c222b' : '#0c0f14';
    ctx.fillRect(0, 0, W, ty(FLOOR));
    ctx.fillStyle = R.power > 0.5 ? '#20262f' : '#0e1117';
    ctx.fillRect(0, ty(FLOOR), W, H - ty(FLOOR) + 2);
    // ceiling strip light
    const flick = R.power > 0.5 ? 0.7 + 0.3 * Math.abs(Math.sin(t * 43)) * (mulberry32(Math.floor(t * 12))() > 0.06 ? 1 : 0.15) : 0.04;
    ctx.fillStyle = 'rgba(226,232,240,' + 0.75 * flick + ')';
    ctx.fillRect(tx(420), ty(180), 340 * cam.z, 14 * cam.z);
    const gg = ctx.createRadialGradient(tx(590), ty(560), 10, tx(590), ty(560), 560 * cam.z);
    gg.addColorStop(0, 'rgba(210,222,232,' + 0.16 * flick + ')');
    gg.addColorStop(1, 'rgba(210,222,232,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(tx(-100), ty(-100), 1700 * cam.z, 1300 * cam.z);
    // lockers
    for (let i = 0; i < 5; i++) {
      const lx = tx(60 + i * 96);
      ctx.fillStyle = '#252b35';
      ctx.fillRect(lx, ty(640), 88 * cam.z, ty(FLOOR) - ty(640));
      ctx.strokeStyle = '#161b22'; ctx.lineWidth = 3 * cam.z;
      ctx.strokeRect(lx, ty(640), 88 * cam.z, ty(FLOOR) - ty(640));
      ctx.fillStyle = '#39414d';
      ctx.beginPath(); ctx.arc(lx + 68 * cam.z, ty(760), 4 * cam.z, 0, TAU); ctx.fill();
    }
    // corkboard roster
    const cbx = tx(640), cby = ty(430);
    ctx.fillStyle = '#3a3126';
    ctx.fillRect(cbx, cby, 300 * cam.z, 210 * cam.z);
    ctx.strokeStyle = '#55452f'; ctx.lineWidth = 5 * cam.z;
    ctx.strokeRect(cbx, cby, 300 * cam.z, 210 * cam.z);
    ctx.fillStyle = '#c9cdd4'; ctx.font = 'bold ' + Math.max(8, 23 * cam.z) + 'px Arial'; ctx.textAlign = 'left';
    ROSTER.forEach((nm, i) => {
      const ny = cby + (44 + i * 42) * cam.z;
      ctx.fillText(nm, cbx + 22 * cam.z, ny);
      if (R.rosterMark > 0.5 && i === 3) {
        ctx.strokeStyle = '#d93434'; ctx.lineWidth = 4 * cam.z;
        ctx.beginPath(); ctx.moveTo(cbx + 18 * cam.z, ny - 8 * cam.z); ctx.lineTo(cbx + 150 * cam.z, ny + 4 * cam.z); ctx.stroke();
        ctx.fillStyle = '#d93434'; ctx.font = 'bold ' + Math.max(7, 17 * cam.z) + 'px Arial';
        ctx.fillText('DIED 2019', cbx + 160 * cam.z, ny + 2 * cam.z);
        ctx.fillStyle = '#c9cdd4'; ctx.font = 'bold ' + Math.max(8, 23 * cam.z) + 'px Arial';
      }
    });
    // wall radio
    const rx = tx(1030);
    ctx.fillStyle = '#252b35';
    ctx.fillRect(rx, ty(470), 130 * cam.z, 84 * cam.z);
    ctx.strokeStyle = '#39414d'; ctx.lineWidth = 2.5 * cam.z;
    ctx.strokeRect(rx, ty(470), 130 * cam.z, 84 * cam.z);
    ctx.fillStyle = R.radioOn > 0.5 ? (R.radioGarbage > 0.5 ? '#d93434' : '#7dc36f') : '#3a414d';
    ctx.beginPath(); ctx.arc(rx + 108 * cam.z, ty(494), 5 * cam.z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a5361'; ctx.font = Math.max(7, 15 * cam.z) + 'px Arial';
    ctx.fillText('CH 3', rx + 12 * cam.z, ty(500));
    // table + kettle
    const tbx = tx(560), tby = ty(720);
    ctx.fillStyle = '#2b323d';
    ctx.fillRect(tbx, tby, 380 * cam.z, 16 * cam.z);
    ctx.fillRect(tbx + 14 * cam.z, tby + 16 * cam.z, 16 * cam.z, ty(FLOOR) - tby - 16 * cam.z);
    ctx.fillRect(tbx + 350 * cam.z, tby + 16 * cam.z, 16 * cam.z, ty(FLOOR) - tby - 16 * cam.z);
    ctx.fillStyle = '#39414d';
    ctx.fillRect(tbx + 290 * cam.z, tby - 46 * cam.z, 44 * cam.z, 46 * cam.z);
    // the rules list on the table
    if (R.listOnTable > 0.02) {
      ctx.save();
      ctx.globalAlpha = R.listOnTable;
      const px = tbx + 60 * cam.z, py = tby - 64 * cam.z;
      ctx.rotate(-0.06);
      ctx.fillStyle = '#d8dce2';
      ctx.fillRect(px, py, 150 * cam.z, 96 * cam.z);
      ctx.strokeStyle = '#77828f'; ctx.lineWidth = 1.6 * cam.z;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(px + 12 * cam.z, py + (18 + i * 16) * cam.z); ctx.lineTo(px + 138 * cam.z, py + (18 + i * 16) * cam.z); ctx.stroke();
      }
      if (R.crossed > 0.02) {
        ctx.strokeStyle = 'rgba(217,52,52,' + R.crossed + ')'; ctx.lineWidth = 4 * cam.z;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.moveTo(px + 8 * cam.z, py + (14 + i * 16) * cam.z); ctx.lineTo(px + 142 * cam.z, py + (22 + i * 16) * cam.z); ctx.stroke();
        }
      }
      ctx.restore();
    }
    // the door to the aquarium wing
    const dx0 = tx(1080), dx1 = tx(1180), dt = ty(560);
    ctx.fillStyle = R.breakOpen > 0.5 ? '#06080c' : '#232a34';
    ctx.fillRect(dx0, dt, dx1 - dx0, ty(FLOOR) - dt);
    ctx.strokeStyle = '#0c1016'; ctx.lineWidth = 4 * cam.z;
    ctx.strokeRect(dx0, dt, dx1 - dx0, ty(FLOOR) - dt);
    if (R.breakOpen > 0.5) {
      ctx.fillStyle = 'rgba(40,120,130,0.10)';
      ctx.fillRect(dx0, dt, dx1 - dx0, ty(FLOOR) - dt);
    }
    ctx.fillStyle = '#8b939e';
    ctx.beginPath(); ctx.arc(dx1 - 14 * cam.z, (dt + ty(FLOOR)) / 2, 5 * cam.z, 0, TAU); ctx.fill();
  }

  // ── world: the flooded aquarium wing ──
  const TANKS = [250, 550, 850, 1150, 1450, 1750];
  function drawAqua(ctx, cam, t, R) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    ctx.fillStyle = '#0b1015';
    ctx.fillRect(0, 0, W, ty(FLOOR));
    ctx.fillStyle = '#0e141b';
    ctx.fillRect(0, ty(FLOOR), W, H - ty(FLOOR) + 2);
    // wet floor: cold streak reflections
    for (let i = 0; i < 8; i++) {
      const wx = 100 + i * 300;
      const g = ctx.createLinearGradient(0, ty(FLOOR), 0, ty(FLOOR) + 160 * cam.z);
      g.addColorStop(0, 'rgba(120,180,190,0.10)');
      g.addColorStop(1, 'rgba(120,180,190,0)');
      ctx.fillStyle = g;
      ctx.fillRect(tx(wx), ty(FLOOR), 120 * cam.z, 170 * cam.z);
    }
    // ceiling strip lights
    for (const lx of [400, 1100, 1800]) {
      ctx.fillStyle = 'rgba(200,220,228,0.6)';
      ctx.fillRect(tx(lx - 140), ty(150), 280 * cam.z, 10 * cam.z);
    }
    for (const T of TANKS) {
      const gx0 = tx(T), gx1 = tx(T + 200), topY = ty(380), flY = ty(FLOOR);
      // tank glass + water
      ctx.fillStyle = '#0c1a20';
      ctx.fillRect(gx0, topY, gx1 - gx0, flY - topY);
      const wg = ctx.createLinearGradient(0, topY, 0, flY);
      wg.addColorStop(0, 'rgba(70,140,150,0.20)');
      wg.addColorStop(1, 'rgba(20,50,60,0.05)');
      ctx.fillStyle = wg;
      ctx.fillRect(gx0, topY, gx1 - gx0, flY - topY);
      ctx.strokeStyle = '#22303a'; ctx.lineWidth = 4 * cam.z;
      ctx.strokeRect(gx0, topY, gx1 - gx0, flY - topY);
      // hanging silhouette
      const turn = R.tanks && R.tanks[T] ? R.tanks[T] : 0;
      const sway = Math.sin(t * 0.9 + T) * 3 * cam.z;
      const cxT = (gx0 + gx1) / 2 + sway, hy = ty(500);
      ctx.strokeStyle = turn > 0.5 ? '#1b222c' : '#10151c';
      ctx.fillStyle = turn > 0.5 ? '#1b222c' : '#10151c';
      ctx.lineWidth = 7 * cam.z;
      ctx.beginPath();
      ctx.moveTo(cxT - 22 * cam.z, ty(410)); ctx.lineTo(cxT - 8 * cam.z, ty(530));
      ctx.moveTo(cxT + 22 * cam.z, ty(410)); ctx.lineTo(cxT + 8 * cam.z, ty(530));
      ctx.stroke();
      ctx.beginPath(); ctx.arc(cxT, hy, 16 * cam.z, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cxT, ty(516)); ctx.lineTo(cxT + sway * 0.4, ty(700)); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cxT, ty(700)); ctx.lineTo(cxT - 10 * cam.z + sway, ty(780));
      ctx.moveTo(cxT, ty(700)); ctx.lineTo(cxT + 10 * cam.z + sway, ty(782));
      ctx.stroke();
      if (turn > 0.5) {
        ctx.fillStyle = '#d8e2ea';
        ctx.shadowColor = '#9fc4d8'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(cxT - 6 * cam.z, hy - 3 * cam.z, 3 * cam.z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(cxT + 6 * cam.z, hy - 3 * cam.z, 3 * cam.z, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
      }
      // bubbles
      const rg = mulberry32(T);
      for (let i = 0; i < 5; i++) {
        const ph = ((t * (26 + rg() * 30)) + rg() * 400) % (flY - topY - 40);
        ctx.strokeStyle = 'rgba(180,220,228,0.28)'; ctx.lineWidth = 1.4 * cam.z;
        ctx.beginPath(); ctx.arc(gx0 + (30 + rg() * 140) * cam.z, flY - 20 * cam.z - ph, (2 + rg() * 2.5) * cam.z, 0, TAU); ctx.stroke();
      }
      // glass sheen
      ctx.strokeStyle = 'rgba(200,225,232,0.14)'; ctx.lineWidth = 8 * cam.z;
      ctx.beginPath(); ctx.moveTo(gx0 + 30 * cam.z, topY + 14 * cam.z); ctx.lineTo(gx0 + 70 * cam.z, flY - 10 * cam.z); ctx.stroke();
      // label
      ctx.fillStyle = '#5b6675'; ctx.font = 'bold ' + Math.max(8, 20 * cam.z) + 'px Arial'; ctx.textAlign = 'center';
      ctx.fillText('T-0' + (TANKS.indexOf(T) + 1), (gx0 + gx1) / 2, flY + 26 * cam.z);
    }
    // the map wall
    const mx0 = tx(2160), my0 = ty(280), mw = 300 * cam.z, mh = 430 * cam.z;
    ctx.fillStyle = '#171d26';
    ctx.fillRect(mx0, my0, mw, mh);
    ctx.strokeStyle = '#2c3440'; ctx.lineWidth = 3 * cam.z;
    ctx.strokeRect(mx0, my0, mw, mh);
    ctx.fillStyle = '#9aa4b0'; ctx.font = 'bold ' + Math.max(7, 22 * cam.z) + 'px Arial'; ctx.textAlign = 'center';
    ctx.fillText('CONTAINMENT WING', mx0 + mw / 2, my0 + 44 * cam.z);
    ctx.fillStyle = '#d93434'; ctx.font = 'bold ' + Math.max(8, 26 * cam.z) + 'px Arial';
    ctx.fillText(Math.round(R.specimens) + ' SPECIMENS', mx0 + mw / 2, my0 + 92 * cam.z);
    ctx.fillStyle = '#77828f'; ctx.font = 'bold ' + Math.max(6, 17 * cam.z) + 'px Arial';
    ctx.fillText('DO NOT FEED', mx0 + mw / 2, my0 + 128 * cam.z);
    const cells = 7, rows = 3;
    for (let r0 = 0; r0 < rows; r0++) for (let c0 = 0; c0 < cells; c0++) {
      const rg = mulberry32(r0 * 31 + c0 * 7 + 5);
      const filled = rg() > 0.55;
      ctx.fillStyle = filled ? 'rgba(217,52,52,0.55)' : '#232a34';
      ctx.fillRect(mx0 + (24 + c0 * 36) * cam.z, my0 + (160 + r0 * 76) * cam.z, 26 * cam.z, 46 * cam.z);
    }
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      lamp: kfVal(S.lamp, t, 1),
      dawn: kfValLin(S.dawn, t, 0),
      power: kfVal(S.power, t, 1),
      radioOn: kfVal(S.radioOn, t, 0),
      radioGarbage: kfVal(S.radioGarbage, t, 0),
      breakOpen: kfVal(S.breakOpen, t, 0),
      showList: kfVal(S.showList, t, 0),
      listOnTable: kfVal(S.listOnTable, t, 0),
      crossed: kfVal(S.crossed, t, 0),
      rosterMark: kfVal(S.rosterMark, t, 0),
      specimens: Math.round(kfValLin(S.specimens, t, 15871)),
      gateLamp: kfVal(S.lamp, t, 1),
    };
    R.torchA = S.chars.keeper && S.chars.keeper.torchA ? kfValLin(S.chars.keeper.torchA, t, 0) : 0;
    R.rabbits = [];
    for (const rb of S.rabbits || []) {
      const vis = kfVal(rb.vis, t, 0);
      if (vis <= 0.01) continue;
      R.rabbits.push({ x: rb.x, y: rb.y, sc: rb.sc || 1, world: rb.world, hutch: rb.hutch, red: rb.redKf ? kfVal(rb.redKf, t, 0) > 0.5 : false, vis });
    }
    R.tanks = {};
    for (const tk of S.tanks || []) R.tanks[tk.x] = kfVal(tk.turnedKf, t, 0);

    let cam = { cx: 650, z: 0.92, world: 'gate' };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z, world: s.world || 'gate' };
    }
    R.cam = cam;

    let shake = 0, flash = 0, dark = 0, glitch = 0, iris = 0, irisSign = 1;
    for (const f of S.fx || []) {
      if (t < f.t || t > f.t + (f.d || 0.01)) continue;
      const p = clamp((t - f.t) / Math.max(1e-6, f.d || 0.01), 0, 1);
      if (f.type === 'shake') shake = Math.max(shake, (f.amp || 14) * (1 - p));
      if (f.type === 'flash') flash = Math.max(flash, (f.a || 1) * (1 - p));
      if (f.type === 'blackout') dark = Math.max(dark, f.a != null ? f.a : 1);
      if (f.type === 'glitch') glitch = Math.max(glitch, 1 - p * 0.4);
      if (f.type === 'flicker') R.power = R.power > 0.5 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 30)) : R.power;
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
        x, y, dist, speed, h: c.hKf ? kfValLin(c.hKf, t, c.h) : c.h, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build,
        facing: c.facingKf ? kfVal(c.facingKf, t, c.facing || 1) : (c.facing || 1),
        eyes: c.eyesKf ? kfVal(c.eyesKf, t, 0) : 0,
        eyeDir: c.eyeDirKf ? kfVal(c.eyeDirKf, t, 0) : 0,
        face: c.faceKf ? (kfVal(c.faceKf, t, 0) > 0.5 ? 'smile' : null) : null,
        palKf: c.palKf,
        acc: c.acc || [],
        hair: c.hair, dress: c.dress,
        breathRate: c.breathRate || 1.5,
      };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

    if (cam.world === 'gate') drawGate(ctx, cam, t, R);
    else if (cam.world === 'yard') drawYard(ctx, cam, t, R);
    else if (cam.world === 'break') drawBreak(ctx, cam, t, R);
    else drawAqua(ctx, cam, t, R);

    for (const name of Object.keys(chars)) {
      const c = chars[name];
      if (!c || c.visible <= 0.01) continue;
      const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
      const pal = c.palKf ? (kfVal(c.palKf, t, 0) > 0.5 ? STAFF_PAL : DARK_PAL) : (name === 'dark' ? DARK_PAL : name === 'keeper' ? KEEPER_PAL : STAFF_PAL);
      const info = drawStick(ctx, { ...c, x: sx, y: sy, h: c.h * cam.z, torchDir: c.facing || 1 }, pal, t, name === 'keeper' ? 5 : 3);
      if (name === 'keeper' && c.acc.includes('torch') && info && info.tipW && R.torchA > 0.02) {
        beam(ctx, info.tipW[0], info.tipW[1], c.facing || 1, (c.h / 300) * cam.z, R.torchA);
      }
    }
    ctx.restore();

    if (dark > 0.01) {
      ctx.fillStyle = 'rgba(1,2,4,' + dark + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = 'rgba(255,255,255,' + clamp(flash, 0, 1) + ')'; ctx.fillRect(0, 0, W, H); }

    for (const c of S.chapters || []) {
      const d = c.d || 3.2;
      const a = clamp((t - c.t) / 0.5, 0, 1) * clamp((c.t + d - t) / 0.7, 0, 1);
      if (a <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(1,2,4,0.97)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      if (!c.noHead) {
        ctx.fillStyle = '#7a9a6f'; ctx.font = 'bold 30px Arial';
        ctx.fillText(S.title, W / 2, H / 2 - 70);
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

    for (const c of S.captions || []) {
      if (t < c.t || t > c.t + (c.d || 2.6)) continue;
      const a = clamp((t - c.t) / 0.25, 0, 1) * clamp((c.t + (c.d || 2.6) - t) / 0.4, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = c.big ? 'bold 52px Arial' : 'italic bold 44px Arial';
      ctx.fillStyle = c.col || '#cfd4de';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 10;
      const jx = c.col === '#d93434' && glitch > 0.01 ? (rnd() - 0.5) * 6 : 0;
      ctx.fillText(c.txt, W / 2 + jx, c.y || H * 0.15);
      ctx.restore();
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
    vg.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (R.radioOn > 0.02) radioPanel(ctx, t, R, S);
    drawRuleCards(ctx, t, S);
  }

  function beam(ctx, px, py, dir, sc, amp) {
    const L = 980 * sc;
    ctx.save();
    ctx.globalAlpha = 0.8 * amp;
    const g = ctx.createLinearGradient(px, py, px + dir * L, py);
    g.addColorStop(0, 'rgba(226,236,244,0.4)');
    g.addColorStop(1, 'rgba(226,236,244,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + dir * L, py - 150 * sc);
    ctx.lineTo(px + dir * L, py + 170 * sc);
    ctx.closePath(); ctx.fill();
    const pool = ctx.createRadialGradient(px + dir * L * 0.7, py + 40, 20, px + dir * L * 0.7, py + 40, 360 * sc);
    pool.addColorStop(0, 'rgba(222,234,240,0.24)');
    pool.addColorStop(1, 'rgba(222,234,240,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(px + dir * L * 0.7 - 380 * sc, py - 340, 760 * sc, 760);
    ctx.restore();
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
        let last = 0;
        const loop = ts => {
          const tt = last + 0.016;
          last = tt;
          renderFrame(ctx, tt, S);
          if (window.__CHIPAUDIO__ || window.__ZOOAUDIO__) (window.__ZOOAUDIO__ || window.__CHIPAUDIO__).start(S);
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  }
})();
