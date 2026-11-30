'use strict';
// THE MORGUE SHIFT (DRAWER 0) — a ~5:06 stickman thriller rendered entirely in code.
// One continuous world (the morgue), plus two POV worlds: a full-screen CCTV
// playback of 06:00 AM, and the inside-of-Drawer-0 slit view. 12 numbered drawers,
// a chained Drawer 0, rule cards, notes passed under the door, a red-and-blue
// badge betrayal, and the Collector — a tall black silhouette with a gurney.
// Deterministic: renderFrame(ctx, t, S).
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

  // badge: 1 = blue (staff), 2 = red (specimen / collection)
  function drawBadge(ctx, val, s, neckY) {
    const col = val > 1.5 ? '#d93434' : '#3f7fd9';
    const by = neckY != null ? neckY + 30 * s : 0;
    ctx.fillStyle = col;
    ctx.fillRect(-11 * s, by, 22 * s, 30 * s);
    ctx.strokeStyle = 'rgba(6,9,14,0.9)'; ctx.lineWidth = 2 * s;
    ctx.strokeRect(-11 * s, by, 22 * s, 30 * s);
    ctx.fillStyle = 'rgba(240,244,248,0.85)';
    ctx.fillRect(-7 * s, by + 7 * s, 14 * s, 4.5 * s);
    ctx.fillRect(-7 * s, by + 16 * s, 14 * s, 3 * s);
  }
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
      if (st.badge > 0.5) {
        ctx.save();
        ctx.translate(mx + 58 * s, my - 16 * s);
        ctx.rotate(0.22);
        drawBadge(ctx, st.badge, s, null);
        ctx.restore();
      }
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
    if (st.badge > 0.5) drawBadge(ctx, st.badge, s, neckY);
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
    if (st.acc && st.acc.includes('hammer')) {
      ctx.strokeStyle = '#8b7355'; ctx.lineWidth = 6 * s;
      ctx.beginPath(); ctx.moveTo(handR[0], handR[1]); ctx.lineTo(handR[0] + 10 * s, handR[1] - 62 * s); ctx.stroke();
      ctx.fillStyle = '#39424e';
      ctx.fillRect(handR[0] - 12 * s, handR[1] - 78 * s, 34 * s, 16 * s);
      ctx.strokeStyle = 'rgba(10,13,18,0.8)'; ctx.lineWidth = 2 * s;
      ctx.strokeRect(handR[0] - 12 * s, handR[1] - 78 * s, 34 * s, 16 * s);
    }
    if (st.acc && st.acc.includes('gurney')) {
      const gx = handR[0], gy = -150 * s;
      const dir = (st.facing || 1) >= 0 ? 1 : -1;
      const bx0 = Math.min(gx, gx + dir * 240 * s);
      ctx.fillStyle = '#1a2029';
      ctx.fillRect(gx, gy - 12 * s, dir * 240 * s, 18 * s);
      ctx.fillStyle = '#9aa4b0';
      ctx.fillRect(gx, gy - 16 * s, dir * 240 * s, 6 * s);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 3 * s;
      ctx.strokeRect(bx0, gy - 16 * s, 240 * s, 22 * s);
      ctx.fillStyle = '#12161d';
      ctx.beginPath();
      ctx.arc(gx + dir * 32 * s, gy + 22 * s, 13 * s, 0, TAU);
      ctx.arc(gx + dir * 208 * s, gy + 22 * s, 13 * s, 0, TAU);
      ctx.fill();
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

  // ── cards ──
  function drawRuleCards(ctx, t, S) {
    for (const r of S.rules || []) {
      const d = r.d || 5.2;
      if (t < r.t || t > r.t + d) continue;
      const p = clamp((t - r.t) / 0.28, 0, 1);
      const e = 1 + Math.sin(Math.min(p, 1) * Math.PI) * 0.045;
      const a = p * clamp((r.t + d - t) / 0.5, 0, 1);
      if (r.err) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        const jx = (rnd0(t) - 0.5) * 8, jy = (rnd0(t + 7) - 0.5) * 6;
        ctx.fillStyle = '#d93434'; ctx.font = 'bold 72px Courier New';
        ctx.shadowColor = '#400a0a'; ctx.shadowBlur = 26;
        ctx.fillText('ERROR 0000', W / 2 + jx, H / 2 - 40 + jy);
        ctx.font = 'bold 44px Courier New';
        ctx.fillText('BADGE TRANSFERRED', W / 2 - jx, H / 2 + 40 - jy);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#6d2a2a'; ctx.font = '26px Courier New';
        ctx.fillText(r.sub || '', W / 2, H / 2 + 130);
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2, H / 2);
      ctx.scale(e, e);
      ctx.fillStyle = 'rgba(5,7,10,0.97)';
      ctx.fillRect(-580, -200, 1160, 400);
      ctx.strokeStyle = r.red ? '#d93434' : '#4a5361'; ctx.lineWidth = 4;
      ctx.strokeRect(-580, -200, 1160, 400);
      ctx.textAlign = 'center';
      ctx.fillStyle = r.red ? '#d93434' : (r.hc || '#d93434'); ctx.font = 'bold 58px Arial';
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
  function rnd0(t) { const r = mulberry32(Math.floor(t * 13) * 977 + 31); return r(); }

  // ── the morgue room ──
  const DRW0_X = 1400, DRW0_W = 170;
  function drawChainLine(ctx, x1, y1, x2, y2, sag, wig) {
    ctx.strokeStyle = '#7c8794'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    const n = 11;
    for (let i = 0; i < n; i++) {
      const p0 = i / n, p1 = (i + 0.7) / n;
      const x0 = lerp(x1, x2, p0), x3 = lerp(x1, x2, p1);
      const y0 = lerp(y1, y2, p0) + Math.sin(p0 * Math.PI) * sag;
      const y3 = lerp(y1, y2, p1) + Math.sin(p1 * Math.PI) * sag;
      ctx.beginPath(); ctx.moveTo(x0, y0 + (wig || 0)); ctx.lineTo(x3, y3 - (wig || 0)); ctx.stroke();
    }
  }
  function drawPadlock(ctx, x, y, open) {
    ctx.fillStyle = '#565e6a';
    ctx.fillRect(x - 16, y - 12, 32, 30);
    ctx.strokeStyle = '#7c8794'; ctx.lineWidth = 7;
    ctx.beginPath();
    if (open) { ctx.arc(x, y - 14, 13, 0.15, Math.PI - 0.15); }
    else { ctx.arc(x, y - 14, 13, Math.PI, 0); }
    ctx.stroke();
    ctx.fillStyle = '#caa64c';
    ctx.beginPath(); ctx.arc(x, y + 3, 4, 0, TAU); ctx.fill();
  }
  function drawPaper(ctx, x, y, w, rot, lines) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillStyle = '#d8dce2';
    ctx.fillRect(-w / 2, -w * 0.62, w, w * 1.24);
    ctx.strokeStyle = '#8f99a5'; ctx.lineWidth = 1.6;
    const nl = lines || 3;
    for (let i = 0; i < nl; i++) {
      ctx.beginPath(); ctx.moveTo(-w * 0.32, -w * 0.38 + i * w * 0.26); ctx.lineTo(w * (0.32 - i * 0.05), -w * 0.38 + i * w * 0.26); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(120,128,138,0.6)'; ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -w * 0.62, w, w * 1.24);
    ctx.restore();
  }
  function drawClockDigits(ctx, x, y, minutes, big, alert) {
    const m = clamp(minutes, 0, 360);
    const hh = Math.floor(m / 60), mm = Math.floor(m % 60);
    const txt = (hh == 0 ? 12 : hh) + ':' + (mm < 10 ? '0' : '') + mm + ' AM';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + (big ? 44 : 30) + 'px Courier New';
    const near = (360 - m) < 2.2;
    ctx.fillStyle = alert || near ? '#ff4a3c' : '#e03428';
    ctx.shadowColor = near ? 'rgba(255,60,40,0.85)' : 'rgba(224,52,40,0.5)'; ctx.shadowBlur = 14;
    ctx.fillText(txt, x, y);
    ctx.restore();
  }
  function drawerFace(ctx, x, y, w, h, num, counted, dim) {
    ctx.fillStyle = dim ? '#141920' : '#1b222c';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = counted ? '#cfd6df' : '#39424e'; ctx.lineWidth = counted ? 3 : 2;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(70,80,94,0.8)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
    ctx.fillStyle = 'rgba(90,102,118,0.9)';
    ctx.fillRect(x + w / 2 - 16, y + h - 26, 32, 7);
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + Math.round(h * 0.42) + 'px Arial';
    ctx.fillStyle = counted ? '#ece7d8' : '#5a6574';
    ctx.fillText(num, x + w / 2, y + h * 0.52);
  }
  function drawMorgue(ctx, cam, t, R) {
    const sx = wx => (wx - cam.cx) * cam.z + W / 2;
    const sy = wy => FLOOR - (FLOOR - wy) * cam.z;
    // wall
    const wg = ctx.createLinearGradient(0, 0, 0, FLOOR);
    wg.addColorStop(0, '#0d1117'); wg.addColorStop(1, '#131922');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, W, FLOOR);
    ctx.strokeStyle = 'rgba(60,72,88,0.14)'; ctx.lineWidth = 1;
    for (let ty = 120; ty < FLOOR - 20; ty += 110) {
      ctx.beginPath(); ctx.moveTo(0, sy(ty)); ctx.lineTo(W, sy(ty)); ctx.stroke();
    }
    for (let tx = 60; tx < 2100; tx += 132) {
      ctx.beginPath(); ctx.moveTo(sx(tx), 0); ctx.lineTo(sx(tx), sy(FLOOR - 14)); ctx.stroke();
    }
    // baseboard
    ctx.fillStyle = '#0a0d12'; ctx.fillRect(0, sy(FLOOR - 14), W, 16 * cam.z);
    // fluorescent tube
    const flick = R.power > 0.5 ? 1 : (0.25 + 0.75 * Math.abs(Math.sin(t * 26)) * (mulberry32(Math.floor(t * 30) * 71 + 3)() > 0.4 ? 1 : 0.2));
    const tubeY = sy(96), tx0 = sx(700), tx1 = sx(1230);
    ctx.fillStyle = 'rgba(226,234,240,' + 0.75 * flick + ')';
    ctx.fillRect(tx0, tubeY, tx1 - tx0, 8 * cam.z);
    const tg = ctx.createLinearGradient(0, tubeY, 0, tubeY + 300 * cam.z);
    tg.addColorStop(0, 'rgba(210,224,234,' + 0.16 * flick + ')');
    tg.addColorStop(1, 'rgba(210,224,234,0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx0, tubeY); ctx.lineTo(tx1, tubeY); ctx.lineTo(tx1 + 140, tubeY + 330 * cam.z); ctx.lineTo(tx0 - 140, tubeY + 330 * cam.z);
    ctx.closePath(); ctx.fill();
    // 12 drawers (2 rows of 6)
    const cw = 158, ch = 168, gx0 = 240, ry1 = 200, ry2 = 392;
    let n = 0;
    for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++) {
      n++;
      const dx = gx0 + col * (cw + 16), dy = row === 0 ? ry1 : ry2;
      const counted = R.countN >= n - 0.5;
      drawerFace(ctx, sx(dx), sy(dy), cw * cam.z, ch * cam.z, String(n), counted, R.power < 0.5);
    }
    // ── Drawer 0 ──
    const d0x = sx(DRW0_X), d0y = sy(690), d0w = DRW0_W * cam.z, d0h = (FLOOR - 690 - 14) * cam.z;
    const kj = R.knock * (mulberry32(Math.floor(t * 55) * 13 + 7)() - 0.5) * 7;
    ctx.save();
    ctx.translate(kj, 0);
    ctx.fillStyle = '#0b0e13';
    ctx.fillRect(d0x, d0y, d0w, d0h);
    ctx.strokeStyle = '#2c3540'; ctx.lineWidth = 3;
    ctx.strokeRect(d0x, d0y, d0w, d0h);
    ctx.fillStyle = '#4a5361';
    ctx.font = 'bold ' + Math.round(d0h * 0.34) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('0', d0x + d0w / 2, d0y + d0h * 0.4);
    // vent slit
    ctx.fillStyle = R.badgeGlow > 0.02 ? 'rgba(217,52,52,0.25)' : '#05070a';
    ctx.fillRect(d0x + 14, d0y + 10, d0w - 28, 5);
    // handle + scratches
    ctx.fillStyle = '#565e6a';
    ctx.fillRect(d0x + d0w - 34, d0y + d0h * 0.52, 20, 8);
    ctx.strokeStyle = 'rgba(190,200,212,0.55)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      const rx = d0x + d0w - 44 + (i % 3) * 9, ry0 = d0y + d0h * 0.44 + i * 7;
      ctx.beginPath(); ctx.moveTo(rx, ry0); ctx.lineTo(rx - 6, ry0 + 12); ctx.stroke();
    }
    // tray rolled out
    if (R.drawerOpen > 0.02) {
      const out = easeIO(R.drawerOpen) * 260 * cam.z;
      ctx.fillStyle = '#232b36';
      ctx.fillRect(d0x - out, d0y + d0h - 130 * cam.z, out + d0w, 16 * cam.z);
      ctx.fillStyle = '#9aa4b0';
      ctx.fillRect(d0x - out, d0y + d0h - 134 * cam.z, out + d0w, 5 * cam.z);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2;
      ctx.strokeRect(d0x - out, d0y + d0h - 134 * cam.z, out + d0w, 20 * cam.z);
    }
    ctx.restore();
    // chain + padlock (drawn outside the jitter so they stay anchored)
    if (R.chainOff < 0.5) {
      const wig = R.knock * 4 * Math.sin(t * 40);
      drawChainLine(ctx, sx(DRW0_X - 26), sy(742), sx(DRW0_X + DRW0_W + 8), sy(778), 26 * cam.z, wig);
      drawPadlock(ctx, sx(DRW0_X + DRW0_W * 0.5), sy(792) + 14 * cam.z, R.chainOff > 0.5);
    }
    // toe tag on the floor
    if (R.tagVis > 0.5) drawPaper(ctx, sx(DRW0_X - 60), sy(FLOOR - 8), 26 * cam.z, 0.18, 2);
    // notes under the door
    if (R.note1 > 0.02) drawPaper(ctx, sx(DRW0_X - 20 - R.note1 * 60), sy(FLOOR - 7), 30 * cam.z, -0.1, 2);
    if (R.note2 > 0.02) drawPaper(ctx, sx(DRW0_X - 30 + R.note2 * 40), sy(FLOOR - 7), 30 * cam.z, 0.12, 3);
    // desk + CCTV monitor + chair
    const dkx = sx(820), dkTop = sy(660);
    ctx.fillStyle = '#161c25';
    ctx.fillRect(dkx, dkTop, 330 * cam.z, 14 * cam.z);
    ctx.fillStyle = '#10151c';
    ctx.fillRect(dkx + 14, dkTop, 12 * cam.z, (FLOOR - 660) * cam.z);
    ctx.fillRect(dkx + 300 * cam.z, dkTop, 12 * cam.z, (FLOOR - 660) * cam.z);
    // monitor
    const mx0 = sx(1010), my0 = sy(560), mw = 118 * cam.z, mh = 84 * cam.z;
    ctx.fillStyle = '#0c1016'; ctx.fillRect(mx0 - 6, my0 - 6, mw + 12, mh + 12);
    if (R.cctvLive > 0.5) {
      ctx.fillStyle = '#0f1a12'; ctx.fillRect(mx0, my0, mw, mh);
      const csx = mx0 + mw * (0.2 + 0.6 * R.monSil);
      ctx.fillStyle = '#05070a';
      ctx.fillRect(csx - 5, my0 + mh * 0.28, 10, mh * 0.62);
      ctx.beginPath(); ctx.arc(csx, my0 + mh * 0.3, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(224,52,40,' + (0.5 + 0.5 * Math.sin(t * 6)) + ')';
      ctx.beginPath(); ctx.arc(mx0 + mw - 10, my0 + 10, 3, 0, TAU); ctx.fill();
    } else if (R.cctvAlert > 0.5) {
      ctx.fillStyle = '#1c0d0d'; ctx.fillRect(mx0, my0, mw, mh);
      ctx.fillStyle = '#e03428'; ctx.font = 'bold ' + Math.round(13 * cam.z) + 'px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText('MOTION', mx0 + mw / 2, my0 + mh / 2);
    } else {
      ctx.fillStyle = '#10161c'; ctx.fillRect(mx0, my0, mw, mh);
      ctx.fillStyle = '#2c3540'; ctx.font = Math.round(10 * cam.z) + 'px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText('NO PLAYBACK', mx0 + mw / 2, my0 + mh / 2);
    }
    // wall clock
    const ckx = sx(880), cky = sy(180);
    ctx.fillStyle = '#0b0e13'; ctx.fillRect(ckx - 52 * cam.z, cky - 30 * cam.z, 104 * cam.z, 60 * cam.z);
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2;
    ctx.strokeRect(ckx - 52 * cam.z, cky - 30 * cam.z, 104 * cam.z, 60 * cam.z);
    drawClockDigits(ctx, ckx, cky + 10 * cam.z, R.clockMin, false, false);
    // fire-alarm red box with the brass key
    const fbx = sx(1690), fby = sy(430);
    ctx.fillStyle = '#8f2323';
    ctx.fillRect(fbx, fby, 74 * cam.z, 108 * cam.z);
    ctx.strokeStyle = '#d93434'; ctx.lineWidth = 2.5;
    ctx.strokeRect(fbx, fby, 74 * cam.z, 108 * cam.z);
    ctx.fillStyle = '#f2d7d7'; ctx.font = 'bold ' + Math.round(15 * cam.z) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('FIRE', fbx + 37 * cam.z, fby + 26 * cam.z);
    if (!R.boxBroken) {
      ctx.fillStyle = 'rgba(150,190,210,0.28)';
      ctx.fillRect(fbx + 8 * cam.z, fby + 38 * cam.z, 58 * cam.z, 60 * cam.z);
      ctx.strokeStyle = 'rgba(220,235,245,0.5)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fbx + 10 * cam.z, fby + 44 * cam.z); ctx.lineTo(fbx + 62 * cam.z, fby + 92 * cam.z); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(220,235,245,0.55)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(fbx + 12 * cam.z + i * 14 * cam.z, fby + 38 * cam.z);
        ctx.lineTo(fbx + 4 * cam.z + i * 16 * cam.z, fby + 98 * cam.z);
        ctx.stroke();
      }
    }
    if (!R.keyGone) {
      const kx = fbx + 37 * cam.z, ky = fby + 68 * cam.z;
      ctx.strokeStyle = '#caa64c'; ctx.lineWidth = 4 * cam.z;
      ctx.beginPath(); ctx.arc(kx - 8 * cam.z, ky, 7 * cam.z, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(kx - 1 * cam.z, ky); ctx.lineTo(kx + 14 * cam.z, ky); ctx.lineTo(kx + 14 * cam.z, ky + 6 * cam.z); ctx.moveTo(kx + 8 * cam.z, ky); ctx.lineTo(kx + 8 * cam.z, ky + 5 * cam.z); ctx.stroke();
    }
    // side exit door
    const sdx = sx(1840);
    ctx.fillStyle = '#141a22'; ctx.fillRect(sdx, sy(500), 120 * cam.z, (FLOOR - 500 - 14) * cam.z);
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2.5;
    ctx.strokeRect(sdx, sy(500), 120 * cam.z, (FLOOR - 500 - 14) * cam.z);
    ctx.fillStyle = R.exitGlow > 0.5 ? '#7a9a6f' : '#3d475e';
    ctx.fillRect(sdx + 30 * cam.z, sy(548), 60 * cam.z, 22 * cam.z);
    ctx.fillStyle = '#0a0d12'; ctx.font = 'bold ' + Math.round(13 * cam.z) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', sdx + 60 * cam.z, sy(533));
    // main double doors (collector's entrance)
    const mdx = sx(30);
    const mo = easeIO(R.doorsOpen) * 26 * cam.z;
    ctx.fillStyle = '#151b24';
    ctx.fillRect(mdx, sy(470), 84 * cam.z, (FLOOR - 470 - 14) * cam.z);
    ctx.fillRect(mdx + 88 * cam.z, sy(470), 84 * cam.z, (FLOOR - 470 - 14) * cam.z);
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2.5;
    ctx.strokeRect(mdx - mo * 0.6, sy(470), 84 * cam.z, (FLOOR - 470 - 14) * cam.z);
    ctx.strokeRect(mdx + 88 * cam.z + mo * 0.6, sy(470), 84 * cam.z, (FLOOR - 470 - 14) * cam.z);
    ctx.fillStyle = '#3d475e';
    ctx.beginPath(); ctx.arc(mdx + 76 * cam.z, sy(690), 4 * cam.z, 0, TAU); ctx.arc(mdx + 96 * cam.z, sy(690), 4 * cam.z, 0, TAU); ctx.fill();
    // floor
    const fg = ctx.createLinearGradient(0, FLOOR - 40, 0, H);
    fg.addColorStop(0, '#181f29'); fg.addColorStop(1, '#0c1016');
    ctx.fillStyle = fg; ctx.fillRect(0, sy(FLOOR), W, H - sy(FLOOR));
    ctx.strokeStyle = 'rgba(90,104,122,0.25)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, sy(FLOOR)); ctx.lineTo(W, sy(FLOOR)); ctx.stroke();
    for (let fx0 = 100; fx0 < 2100; fx0 += 210) {
      ctx.beginPath(); ctx.moveTo(sx(fx0), sy(FLOOR)); ctx.lineTo(sx(fx0 + (fx0 - 1000) * 0.9), H); ctx.stroke();
    }
  }

  // ── CCTV playback world ──
  function drawCctv(ctx, t, R) {
    ctx.fillStyle = '#08110b'; ctx.fillRect(0, 0, W, H);
    const floorY = 830;
    const g = ctx.createLinearGradient(0, 0, 0, floorY);
    g.addColorStop(0, '#243726'); g.addColorStop(1, '#37503a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, floorY);
    ctx.strokeStyle = 'rgba(150,195,158,0.25)'; ctx.lineWidth = 1;
    for (let ty = 160; ty < floorY; ty += 120) { ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(W, ty); ctx.stroke(); }
    // drawer 0 at the left of the corridor view
    const d0x = 180, d0y = 640, d0w = 150, d0h = 190;
    ctx.fillStyle = '#141a21'; ctx.fillRect(d0x, d0y, d0w, d0h);
    ctx.strokeStyle = '#55657a'; ctx.lineWidth = 2.5; ctx.strokeRect(d0x, d0y, d0w, d0h);
    ctx.fillStyle = '#8b96a5'; ctx.font = 'bold 52px Arial'; ctx.textAlign = 'center';
    ctx.fillText('0', d0x + d0w / 2, d0y + d0h * 0.42);
    const tapW = R.cctvTap > 0.02 ? Math.sin(t * 42) * 5 * R.cctvTap : 0;
    drawChainLine(ctx, d0x - 20, d0y + 44, d0x + d0w + 6, d0y + 70, 20, tapW);
    drawPadlock(ctx, d0x + d0w * 0.5, d0y + 96, false);
    // desk with the stamp notice
    ctx.fillStyle = '#1e2a1e'; ctx.fillRect(880, 700, 300, 12);
    if (R.cctvStamp > 0.5) {
      drawPaper(ctx, 1010, 690, 84, -0.06, 2);
      ctx.fillStyle = 'rgba(217,52,52,0.85)';
      ctx.font = 'bold 17px Courier New'; ctx.textAlign = 'center';
      ctx.save(); ctx.translate(1010, 686); ctx.rotate(-0.1);
      ctx.fillText('SPECIMEN #00', 0, 0); ctx.restore();
    }
    // collector silhouette walking the corridor with the gurney
    if (R.cctvX > -100) {
      const moving = R.cctvWalk > 0.5;
      const pose = moving ? { ...P.walk } : { ...P.stare };
      const info = drawStick(ctx, { x: R.cctvX, y: floorY + 20, h: 360, pose, dist: R.cctvX, speed: moving ? 42 : 0, acc: ['gurney'], facing: R.cctvDir || -1, badge: 0 }, DARK_PAL, t, 9);
    }
    // floor sheen
    ctx.fillStyle = 'rgba(160,205,170,0.1)'; ctx.fillRect(0, floorY, W, H - floorY);
    // CCTV UI
    ctx.fillStyle = 'rgba(205,240,210,0.95)';
    ctx.font = 'bold 26px Courier New'; ctx.textAlign = 'left';
    ctx.fillText('CAM 01 — MORGUE EAST', 46, 62);
    ctx.font = '22px Courier New';
    ctx.fillText('PLAYBACK — NIGHT 2 — 06:00 AM', 46, 96);
    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = '#e03428';
      ctx.beginPath(); ctx.arc(W - 190, 56, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(224,52,40,0.9)'; ctx.font = 'bold 24px Courier New';
      ctx.fillText('PLAY', W - 168, 64);
    }
    ctx.strokeStyle = 'rgba(160,200,170,0.35)'; ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    // heavier noise
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    ctx.fillStyle = 'rgba(160,200,170,0.05)';
    for (let i = 0; i < 260; i++) ctx.fillRect(rnd() * W, rnd() * H, 2.4, 2);
    for (let i = 0; i < 3; i++) {
      const by = rnd() * H;
      ctx.fillStyle = 'rgba(160,200,170,0.05)';
      ctx.fillRect(0, by, W, 2 + rnd() * 5);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.4);
  }

  // ── inside-Drawer-0 POV ──
  function drawDrawerPov(ctx, t, R) {
    ctx.fillStyle = '#020304'; ctx.fillRect(0, 0, W, H);
    const shk = R.povShake * (mulberry32(Math.floor(t * 40) * 17 + 5)() - 0.5) * 12;
    ctx.save();
    ctx.translate(shk, shk * 0.5);
    const slitY = 460, slitH = 160, slitX = 70, slitW = W - 140;
    // room strip visible through the slit
    ctx.save();
    ctx.beginPath(); ctx.rect(slitX, slitY, slitW, slitH); ctx.clip();
    ctx.fillStyle = '#454f5c'; ctx.fillRect(slitX, slitY, slitW, slitH);
    // wall + floor line
    ctx.strokeStyle = 'rgba(24,30,38,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(slitX, slitY + 108); ctx.lineTo(slitX + slitW, slitY + 108); ctx.stroke();
    for (let tx = slitX; tx < slitX + slitW; tx += 120) {
      ctx.beginPath(); ctx.moveTo(tx, slitY); ctx.lineTo(tx, slitY + 108); ctx.stroke();
    }
    ctx.fillStyle = '#2a323c'; ctx.fillRect(slitX, slitY + 108, slitW, slitH - 108);
    // the door frame edge (right side, we look out past it)
    ctx.fillStyle = '#05070a'; ctx.fillRect(slitX + slitW - 90, slitY, 90, slitH);
    // desk legs
    ctx.fillStyle = '#0c1016';
    ctx.fillRect(slitX + 300, slitY + 60, 10, 48);
    ctx.fillRect(slitX + 430, slitY + 60, 10, 48);
    // the clock, high on the wall
    ctx.fillStyle = '#10151c'; ctx.fillRect(slitX + 560, slitY + 8, 96, 52);
    ctx.strokeStyle = '#5a6574'; ctx.lineWidth = 2; ctx.strokeRect(slitX + 560, slitY + 8, 96, 52);
    const flipped = R.clockMin >= 360;
    ctx.fillStyle = flipped ? '#ff4a3c' : '#e03428';
    ctx.font = 'bold 30px Courier New'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255,60,40,0.8)'; ctx.shadowBlur = 12;
    ctx.fillText(flipped ? '6:00 AM' : '5:59 AM', slitX + 608, slitY + 44);
    ctx.shadowBlur = 0;
    // Leo's legs walking out (dark silhouette against the lit wall)
    if (R.povLegX > -999 && R.povLegX < 3000) {
      const lg = { ...P.walk };
      const ph = R.povLegX * 0.075;
      const s0 = Math.sin(ph);
      const px = slitX + 160 + R.povLegX * 0.42;
      ctx.strokeStyle = '#05070a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, slitY + 58); ctx.lineTo(px + s0 * 16, slitY + 104); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, slitY + 58); ctx.lineTo(px - s0 * 16, slitY + 104); ctx.stroke();
    }
    // the Collector approaching with the gurney
    if (R.povColX > -400) {
      const cx0 = slitX + slitW * 0.72 - R.povColX;
      const info = drawStick(ctx, { x: cx0, y: slitY + 245, h: 360, pose: { ...P.walk }, dist: R.povColX, speed: 40, acc: ['gurney'], facing: -1, badge: 0 }, DARK_PAL, t, 9);
    }
    ctx.restore();
    // slit metal edges
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(slitX - 26, slitY - 14, slitW + 52, 14);
    ctx.fillRect(slitX - 26, slitY + slitH, slitW + 52, 14);
    ctx.fillRect(slitX - 26, slitY - 14, 26, slitH + 28);
    ctx.fillRect(slitX + slitW, slitY - 14, 26, slitH + 28);
    ctx.strokeStyle = '#1c232c'; ctx.lineWidth = 2;
    ctx.strokeRect(slitX - 26, slitY - 14, slitW + 52, slitH + 28);
    // Sam's fists pounding the inside of the door
    if (R.povFists > 0.02) {
      const fph = Math.abs(Math.sin(t * 11));
      const fy = slitY + slitH - 26 - fph * 34 * R.povFists;
      ctx.strokeStyle = '#e9edf2'; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(slitX + slitW * 0.36, slitY + slitH + 40); ctx.lineTo(slitX + slitW * 0.36, fy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(slitX + slitW * 0.64, slitY + slitH + 40); ctx.lineTo(slitX + slitW * 0.64, fy + 12); ctx.stroke();
    }
    // Sam's chest + the RED badge glow below the slit
    const bgY = 760;
    const glow = ctx.createRadialGradient(W / 2, bgY + 30, 20, W / 2, bgY + 30, 300);
    glow.addColorStop(0, 'rgba(217,52,52,' + (0.4 + 0.08 * Math.sin(t * 2.4)) + ')');
    glow.addColorStop(1, 'rgba(217,52,52,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(W / 2 - 320, bgY - 120, 640, 340);
    ctx.fillStyle = '#d93434';
    ctx.fillRect(W / 2 - 24, bgY, 48, 64);
    ctx.strokeStyle = 'rgba(6,9,14,0.9)'; ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - 24, bgY, 48, 64);
    ctx.fillStyle = 'rgba(240,244,248,0.85)';
    ctx.fillRect(W / 2 - 15, bgY + 15, 30, 9);
    ctx.fillRect(W / 2 - 15, bgY + 34, 30, 6);
    // slit closing into black
    if (R.povClose > 0.01) {
      const cl = easeIO(R.povClose);
      ctx.fillStyle = '#020304';
      ctx.fillRect(0, slitY - 14 - cl * 700, W, 700);
      ctx.fillRect(0, slitY + slitH + 14 - (1 - cl) * 700, W, 700 + (1 - cl) * 800);
      ctx.fillStyle = 'rgba(226,234,240,' + (1 - cl) + ')';
      ctx.fillRect(slitX - 26, slitY - 14, slitW + 52, 3);
      ctx.fillRect(slitX - 26, slitY + slitH + 11, slitW + 52, 3);
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.4);
  }

  // ── frame renderer ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      power: kfVal(S.power, t, 1),
      clockMin: kfValLin(S.clockMin, t, 352),
      countN: kfValLin(S.countN, t, 0),
      chainOff: kfVal(S.chainOff, t, 0),
      drawerOpen: kfVal(S.drawerOpen, t, 0),
      tagVis: kfVal(S.tagVis, t, 0),
      note1: kfVal(S.note1, t, 0),
      note2: kfVal(S.note2, t, 0),
      boxBroken: kfVal(S.boxBroken, t, 0),
      keyGone: kfVal(S.keyGone, t, 0),
      cctvLive: kfVal(S.cctvLive, t, 0),
      cctvAlert: kfVal(S.cctvAlert, t, 0),
      cctvX: kfValLin(S.cctvX, t, -200),
      cctvWalk: kfVal(S.cctvWalk, t, 0),
      cctvDir: kfVal(S.cctvDir, t, -1),
      cctvTap: kfVal(S.cctvTap, t, 0),
      cctvStamp: kfVal(S.cctvStamp, t, 0),
      monSil: kfVal(S.monSil, t, 0.5),
      povLegX: kfValLin(S.povLegX, t, -999),
      povColX: kfValLin(S.povColX, t, -999),
      povFists: kfVal(S.povFists, t, 0),
      povShake: kfVal(S.povShake, t, 0),
      povClose: kfVal(S.povClose, t, 0),
      doorsOpen: kfVal(S.doorsOpen, t, 0),
      exitGlow: kfVal(S.exitGlow, t, 0),
      badgeGlow: kfVal(S.badgeGlow, t, 0),
    };
    let knock = 0;
    for (const kt of S.knocks || []) {
      if (t >= kt && t < kt + 0.5) knock = Math.max(knock, 1 - (t - kt) / 0.5);
    }
    R.knock = knock;

    let cam = { cx: 960, z: 0.9, world: 'morgue' };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z, world: s.world || 'morgue' };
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
      const bRaw = c.badgeKf ? kfVal(c.badgeKf, t, 0) : 0;
      const accs = (c.acc || []).slice();
      if (c.hammerKf && kfVal(c.hammerKf, t, 0) > 0.5) accs.push('hammer');
      if (c.paperKf && kfVal(c.paperKf, t, 0) > 0.5) accs.push('ticket');
      chars[name] = {
        x, y, dist, speed, h: c.hKf ? kfValLin(c.hKf, t, c.h) : c.h, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build,
        facing: c.facingKf ? kfVal(c.facingKf, t, c.facing || 1) : (c.facing || 1),
        eyes: c.eyesKf ? kfVal(c.eyesKf, t, 0) : 0,
        eyeDir: c.eyeDirKf ? kfVal(c.eyeDirKf, t, 0) : 0,
        face: c.faceKf ? (kfVal(c.faceKf, t, 0) > 0.5 ? 'smile' : null) : null,
        badge: bRaw < 0.5 ? 0 : bRaw < 1.5 ? 1 : 2,
        acc: accs,
        hair: c.hair, dress: c.dress,
        breathRate: c.breathRate || 1.5,
      };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

    if (cam.world === 'morgue') {
      drawMorgue(ctx, cam, t, R);
      for (const name of Object.keys(chars)) {
        const c = chars[name];
        if (!c || c.visible <= 0.01) continue;
        const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
        const pal = name === 'sam' ? KEEPER_PAL : name === 'leo' ? STAFF_PAL : DARK_PAL;
        drawStick(ctx, { ...c, x: sx, y: sy, h: c.h * cam.z }, pal, t, name === 'sam' ? 5 : name === 'leo' ? 11 : 9);
      }
    } else if (cam.world === 'cctv') {
      drawCctv(ctx, t, R);
    } else if (cam.world === 'drawer') {
      drawDrawerPov(ctx, t, R);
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

    drawRuleCards(ctx, t, S);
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
          if (window.__MORGAUDIO__) window.__MORGAUDIO__.start(S);
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  }
})();
