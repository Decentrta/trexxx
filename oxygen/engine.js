'use strict';
// OXYGEN — a ~6:40 no-dialogue stickman film. Deep-sea submarine horror.
// Flat theatrical interior of a corridor section: airlock hatch (left, round wheel door),
// torpedo tubes, blow valve on a ceiling riser, bench, repeater sonar screen, control
// room console (scope + screens + captain's chair), rising flood water, red emergency
// strobes, O2 HUD, banging ripples on the hull, sparks, drill beam, diver.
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
  function blendHex(a, b, p) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    return '#' + [16, 8, 0].map(sh => Math.round(lerp(pa >> sh & 255, pb >> sh & 255, p)).toString(16).padStart(2, '0')).join('');
  }

  const FLOOR = 880, CEIL = 130, SUBW0 = 380, SUBW1 = 1960;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle', 'noNo'];
  const P = {
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    down: { lean: 1.32, headTilt: 0.3, headTurn: 0, crouch: 0, Ls: 12, Le: 10, Rs: -10, Re: 6, Lh: 6, Lk: 3, Rh: -6, Rk: -2, phase: 0, cycle: 0 },
    kneel: { lean: 0.14, headTilt: 0.24, headTurn: -0.2, crouch: 0.5, Ls: -14, Le: 8, Rs: 10, Re: 8, Lh: -30, Lk: 80, Rh: 6, Rk: -10, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 55, Rs: 20, Re: 55, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 116, Le: -44, Rs: 124, Re: -48, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -44, Le: -24, Rs: 44, Re: 24, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach: { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press: { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    bang: { lean: 0.1, headTilt: 0, headTurn: 0.3, crouch: 0, Ls: 8, Le: 8, Rs: 106, Re: 20, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    hammer: { lean: 0.14, headTilt: 0.06, headTurn: 0.3, crouch: 0.08, Ls: 64, Le: -70, Rs: 118, Re: -40, Lh: -6, Lk: 8, Rh: 6, Rk: -8, phase: 0, cycle: 0 },
    brace: { lean: 0.12, headTilt: 0.1, headTurn: 0.2, crouch: 0.2, Ls: 58, Le: -26, Rs: 64, Re: -28, Lh: -12, Lk: 18, Rh: 12, Rk: -18, phase: 0, cycle: 0 },
    frozen: { lean: 0.26, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 74, Le: -30, Rs: 96, Re: -10, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
    stare: { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    wrist: { lean: 0, headTilt: 0.18, headTurn: 0.1, crouch: 0, Ls: 24, Le: 118, Rs: 8, Re: 10, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    clutch: { lean: 0.1, headTilt: 0.12, headTurn: -0.2, crouch: 0.12, Ls: 55, Le: -95, Rs: 60, Re: -95, Lh: -10, Lk: 14, Rh: 8, Rk: -12, phase: 0, cycle: 0 },
    ears: { lean: -0.05, headTilt: 0.1, headTurn: 0, crouch: 0.08, Ls: 100, Le: -35, Rs: -100, Re: 35, Lh: -8, Lk: 10, Rh: 8, Rk: -10, phase: 0, cycle: 0 },
    reachUp: { lean: -0.04, headTilt: -0.34, headTurn: 0, crouch: 0, Ls: 170, Le: -4, Rs: -170, Re: 4, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    slump: { lean: 0.5, headTilt: 0.55, headTurn: 0, crouch: 0.58, Ls: 30, Le: 60, Rs: -30, Re: 50, Lh: -40, Lk: 92, Rh: 26, Rk: -70, phase: 0, cycle: 0 },
    nonono: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0, noNo: 1 },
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
    const ph = cyc ? (st.dist || 0) * (cyc > 8 ? 0.018 : 0.0245) + (seed || 0) : 0;
    let Ls = pose.Ls, Le = pose.Le, Rs = pose.Rs, Re = pose.Re, Lh = pose.Lh, Lk = pose.Lk, Rh = pose.Rh, Rk = pose.Rk;
    if (cyc) {
      const isRun = cyc > 8;
      const hip = isRun ? 30 : 24;
      const kneeF = isRun ? 55 : 30;
      const arm = isRun ? 24 : 12;
      const sL = Math.sin(ph), cL = Math.cos(ph);
      Lh += sL * hip; Lk += -8 - Math.max(0, cL) * kneeF;
      Rh += -sL * hip; Rk += -8 - Math.max(0, -cL) * kneeF;
      Ls += -sL * arm; Le += 10 + Math.max(0, -sL) * 16;
      Rs += sL * arm; Re += 10 + Math.max(0, sL) * 16;
    }
    if (pose.noNo) { var headOsc = Math.sin(t * 9.5) * 0.55; } else { var headOsc = 0; }
    const cr = 1 - 0.4 * pose.crouch;
    const hipY = -150 * s * cr, neckY = -268 * s * cr, headY = -300 * s * cr;
    const lw = 14 * s * bw;
    ctx.save();
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 20; }
    ctx.translate(x, y + (cyc ? Math.abs(Math.sin(ph)) * -8 * s * clamp(speed / 120, 0, 1) : 0));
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
    if (st.acc && st.acc.includes('skirt')) {
      ctx.fillStyle = pal.line;
      ctx.beginPath();
      ctx.moveTo(-14 * s * bw, hipY + 6);
      ctx.lineTo(14 * s * bw, hipY + 6);
      ctx.lineTo(30 * s * bw, hipY + 78 * s * cr);
      ctx.lineTo(-30 * s * bw, hipY + 78 * s * cr);
      ctx.closePath(); ctx.fill();
    }
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    if (st.acc && st.acc.includes('band')) {
      ctx.save();
      ctx.strokeStyle = '#41d8ff'; ctx.lineWidth = lw * 0.85;
      ctx.shadowColor = '#41d8ff'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(handL[0] - 5 * s, handL[1] + 7 * s); ctx.lineTo(handL[0] - 5 * s, handL[1] - 7 * s); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(pose.headTurn * 10 * s + headOsc * 14 * s, headY);
    ctx.rotate(pose.headTilt * 0.8 + pose.headTurn * 0.06);
    if (st.acc && st.acc.includes('suit')) {
      ctx.fillStyle = pal.line;
      ctx.beginPath(); ctx.arc(0, 0, 42 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5a6a7c'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.arc(0, 0, 42 * s, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#0d141d';
      ctx.beginPath(); ctx.arc(6 * s, 0, 27 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7e93a8'; ctx.lineWidth = 3.4 * s;
      ctx.beginPath(); ctx.arc(6 * s, 0, 27 * s, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#bfe0ea';
      ctx.shadowColor = '#bfe0ea'; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(1 * s, -3 * s, 3.6 * s, 0, TAU); ctx.arc(13 * s, -3 * s, 3.6 * s, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#5a6a7c';
      ctx.fillRect(-16 * s, 38 * s, 32 * s, 9 * s);
    } else {
      ctx.fillStyle = pal.line;
      ctx.beginPath(); ctx.arc(0, 0, 32 * s, 0, TAU); ctx.fill();
      if (st.acc && st.acc.includes('hat')) {
        ctx.beginPath(); ctx.arc(0, -18 * s, 19 * s, Math.PI, 0); ctx.fill();
        ctx.fillRect(-30 * s, -20 * s, 60 * s, 6 * s);
      }
      if (st.acc && st.acc.includes('pigtails')) {
        ctx.beginPath(); ctx.arc(-38 * s, 4 * s, 10 * s, 0, TAU); ctx.arc(38 * s, 4 * s, 10 * s, 0, TAU); ctx.fill();
      }
      if (pal.eyes) {
        ctx.shadowColor = pal.eyes; ctx.shadowBlur = 14;
        ctx.fillStyle = pal.eyes;
        ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 4.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 4.4 * s, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
      } else if (pal.face === 'white') {
        ctx.fillStyle = '#0c0e12';
        ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();
    return { handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]], head: [x + pose.headTurn * 10 * s, y + headY] };
  }

  const PAL = {
    you: { line: '#f2f2f0', face: 'white' },
    ila: { line: '#e8e2d4', face: 'white' },
    captain: { line: '#8d96a4', face: 'none' },
    diver: { line: '#0b1017', face: 'none', eyes: '#bfe8ff', shadow: '#0e2f4a', blur: 30 },
    gray: { line: '#6d7784', face: 'none' },
  };

  // ── set pieces ──
  function drawScope(ctx, sx, sy, r, t, S, R, rnd) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#040a06';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(60,190,110,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    for (let ring = 1; ring <= 3; ring++) {
      ctx.strokeStyle = 'rgba(60,190,110,0.22)';
      ctx.beginPath(); ctx.arc(0, 0, r * ring / 3.4, 0, TAU); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,190,110,0.14)';
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    const swp = (t * 1.3) % TAU;
    const grd = ctx.createConicGradient ? null : null;
    ctx.strokeStyle = 'rgba(110,255,160,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(swp) * r, Math.sin(swp) * r); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,255,160,0.28)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(Math.cos(swp - 0.22) * r, Math.sin(swp - 0.22) * r); ctx.lineTo(Math.cos(swp) * r, Math.sin(swp) * r); ctx.stroke();
    if (R.sonarOn > 0.5) {
      // the decoy: a huge creature blob, circling smoothly. Too smooth. A lie.
      if (R.sonarCreature > 0.5) {
        const ca = t * 0.45;
        const cw = 0.55 + 0.04 * Math.sin(t * 0.8);
        const cx = Math.cos(ca) * cw * r, cy = Math.sin(ca) * cw * r;
        const rel = ((swp - ca) % TAU + TAU) % TAU;
        if (rel < 2.2) {
          const fade = clamp(1 - rel / 2.2, 0, 1);
          ctx.fillStyle = `rgba(140,255,170,${0.85 * fade})`;
          ctx.shadowColor = '#8fffaa'; ctx.shadowBlur = 14 * fade;
          ctx.beginPath(); ctx.ellipse(cx, cy, 16, 9, ca, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      // the small honest blip: a tight cluster right at the airlock bearing
      {
        const ba = 4.6, bd = 0.22;
        const rel = ((swp - ba) % TAU + TAU) % TAU;
        if (rel < 1.8) {
          const fade = clamp(1 - rel / 1.8, 0, 1);
          ctx.fillStyle = `rgba(180,255,200,${0.95 * fade})`;
          ctx.shadowColor = '#baffcc'; ctx.shadowBlur = 8 * fade;
          ctx.beginPath(); ctx.arc(Math.cos(ba) * bd * r, Math.sin(ba) * bd * r, 3.6, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }
    ctx.restore();
  }

  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    const toS = wx => (wx - cam.cx) * cam.z + W / 2;
    const toY = wy => (wy - 560) * cam.z + H / 2 + 40;
    const floorY = toY(FLOOR), ceilY = toY(CEIL);
    const rnd = mulberry32(Math.floor(t * 30) * 77 + 5);

    // black water beyond the corridor ends
    ctx.fillStyle = '#020409'; ctx.fillRect(0, 0, W, H);

    // hull interior
    const xL = toS(SUBW0), xR = toS(SUBW1);
    const hullG = ctx.createLinearGradient(0, ceilY, 0, floorY);
    hullG.addColorStop(0, '#131b22');
    hullG.addColorStop(0.5, '#1a232c');
    hullG.addColorStop(1, '#10161d');
    ctx.fillStyle = hullG;
    ctx.fillRect(xL, ceilY, xR - xL, floorY - ceilY);

    // horizontal stiffener ribs + rivets
    for (const wy of [200, 300, 760]) {
      ctx.strokeStyle = '#0d1218'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(xL, toY(wy)); ctx.lineTo(xR, toY(wy)); ctx.stroke();
    }
    ctx.fillStyle = '#232e3a';
    for (let wx = SUBW0 + 40; wx < SUBW1; wx += 90) {
      const sx = toS(wx); if (sx < -20 || sx > W + 20) continue;
      ctx.beginPath(); ctx.arc(sx, toY(305), 3 * cam.z, 0, TAU); ctx.arc(sx, toY(755), 3 * cam.z, 0, TAU); ctx.fill();
    }
    // vertical bulkhead frames
    for (let wx = SUBW0 + 260; wx < SUBW1 - 100; wx += 440) {
      const sx = toS(wx); if (sx < -30 || sx > W + 30) continue;
      ctx.fillStyle = '#0e141b';
      ctx.fillRect(sx - 9 * cam.z, ceilY, 18 * cam.z, floorY - ceilY);
      ctx.strokeStyle = '#1f2833'; ctx.lineWidth = 2;
      ctx.strokeRect(sx - 9 * cam.z, ceilY, 18 * cam.z, floorY - ceilY);
    }
    // rust streaks
    const rr0 = mulberry32(9);
    for (let i = 0; i < 16; i++) {
      const sx = toS(SUBW0 + 80 + rr0() * (SUBW1 - SUBW0 - 160));
      const sy = toY(300 + rr0() * 300);
      if (sx < -20 || sx > W + 20) continue;
      ctx.strokeStyle = `rgba(122,63,30,${0.14 + rr0() * 0.14})`;
      ctx.lineWidth = 3 + rr0() * 5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (rr0() - 0.5) * 8, sy + 60 + rr0() * 130); ctx.stroke();
    }
    // scuffed dents
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    for (let i = 0; i < 10; i++) {
      const sx = toS(SUBW0 + 120 + rr0() * (SUBW1 - SUBW0 - 240)), sy = toY(560 + rr0() * 280);
      if (sx < -20 || sx > W + 20) continue;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (rr0() - 0.5) * 100 * cam.z, sy + (rr0() - 0.5) * 40 * cam.z); ctx.stroke();
    }

    // floor slab with grating panel
    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(xL - 6, floorY, xR - xL + 12, H - floorY + 6);
    {
      const gx0 = toS(1080), gx1 = toS(1240), gy0 = floorY, gy1 = toY(960);
      ctx.fillStyle = '#05080c';
      ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
      ctx.strokeStyle = '#1c242e'; ctx.lineWidth = 2.4 * cam.z;
      for (let i = 0; i < 6; i++) {
        const lx = gx0 + (gx1 - gx0) * i / 5;
        ctx.beginPath(); ctx.moveTo(lx, gy0 + 3); ctx.lineTo(lx, gy1 - 3); ctx.stroke();
      }
      ctx.strokeRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    }
    // ceiling slab + cable trays
    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(xL - 6, ceilY - (H - ceilY + 6), xR - xL + 12, H - ceilY + 6);
    ctx.strokeStyle = '#141a22'; ctx.lineWidth = 7;
    for (const wy of [168, 236]) {
      ctx.beginPath(); ctx.moveTo(xL, toY(wy)); ctx.lineTo(xR, toY(wy)); ctx.stroke();
    }
    ctx.fillStyle = '#1c2530';
    for (let wx = SUBW0 + 130; wx < SUBW1; wx += 260) {
      const sx = toS(wx); if (sx < -20 || sx > W + 20) continue;
      ctx.fillRect(sx - 4, toY(236), 8 * cam.z, toY(300) - toY(236));
    }
    // conduit cables (catenary)
    ctx.strokeStyle = '#101720'; ctx.lineWidth = 3.4;
    for (let wx = SUBW0 + 100; wx < SUBW1 - 200; wx += 420) {
      const a = toS(wx), b = toS(wx + 420), mid = (a + b) / 2;
      ctx.beginPath(); ctx.moveTo(a, toY(255));
      ctx.quadraticCurveTo(mid, toY(300), b, toY(255)); ctx.stroke();
    }

    // pipes with leak jets
    ctx.strokeStyle = '#26313d'; ctx.lineWidth = 12 * cam.z;
    ctx.beginPath(); ctx.moveTo(xL, toY(300)); ctx.lineTo(xR, toY(300)); ctx.stroke();
    ctx.strokeStyle = '#2e3a48'; ctx.lineWidth = 9 * cam.z;
    ctx.beginPath(); ctx.moveTo(xL, toY(340)); ctx.lineTo(xR, toY(340)); ctx.stroke();
    // pressure gauge (decor, needle climbs with the leaks)
    {
      const gx = toS(880), gy = toY(400), gr = 30 * cam.z;
      ctx.fillStyle = '#0c1117'; ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 4 * cam.z;
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, TAU); ctx.fill(); ctx.stroke();
      const na = -1.1 + R.leaks * 1.7;
      ctx.strokeStyle = '#9fe8d0'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * gr * 0.72, gy + Math.sin(na) * gr * 0.72); ctx.stroke();
    }
    // captain's note pinned to the wall (shaky handwriting)
    if (R.note > 0.5) {
      const nx = toS(980), ny = toY(520);
      ctx.save();
      ctx.translate(nx, ny); ctx.rotate(0.06);
      const nw = 90 * cam.z, nh = 110 * cam.z;
      ctx.fillStyle = '#ded5c0';
      ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
      ctx.strokeStyle = '#8f8672'; ctx.lineWidth = 2; ctx.strokeRect(-nw / 2, -nh / 2, nw, nh);
      ctx.strokeStyle = '#3c4048'; ctx.lineWidth = 2.2;
      for (let j = 0; j < 5; j++) {
        const ly = -nh * 0.34 + j * nh * 0.16;
        ctx.beginPath(); ctx.moveTo(-nw * 0.36, ly);
        ctx.quadraticCurveTo(-nw * 0.1, ly + (j % 2 ? 5 : -5) * cam.z, nw * 0.38 * (j === 4 ? 0.4 : 1), ly + (j % 2 ? -3 : 4) * cam.z);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a2a2a';
      ctx.beginPath(); ctx.arc(0, -nh / 2 + 6 * cam.z, 4.4 * cam.z, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // radio log pinned by the console (the message that gives the rescue away)
    {
      const rx = toS(1620), ry = toY(470);
      if (R.logLight > 0.02) {
        const g1 = ctx.createRadialGradient(rx, ry, 10 * cam.z, rx, ry, 180 * cam.z);
        g1.addColorStop(0, 'rgba(255,236,190,' + (0.34 * R.logLight * R.power) + ')');
        g1.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(rx - 190 * cam.z, ry - 190 * cam.z, 380 * cam.z, 380 * cam.z);
      }
      ctx.save();
      ctx.translate(rx, ry); ctx.rotate(-0.03);
      const rw = 118 * cam.z, rh = 96 * cam.z;
      ctx.fillStyle = '#d8d2be';
      ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
      ctx.strokeStyle = '#8f8672'; ctx.lineWidth = 2; ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);
      ctx.fillStyle = '#39424e';
      ctx.font = `bold ${Math.max(4, Math.round(8 * cam.z))}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('RADIO LOG - DAY 1', 0, -rh * 0.26);
      ctx.font = `${Math.max(3.5, Math.round(7 * cam.z))}px Arial`;
      ctx.fillText('SURFACE COMMAND', 0, -rh * 0.06);
      ctx.fillText('RESCUE DIVERS WILL', 0, rh * 0.12);
      ctx.fillText('REACH YOU. HOLD OUT.', 0, rh * 0.3);
      ctx.fillStyle = '#8a2a2a';
      ctx.beginPath(); ctx.arc(0, -rh / 2 + 5 * cam.z, 4 * cam.z, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // wall-mounted countdown timer (reads the same clock as the HUD)
    {
      const tx = toS(1120), ty = toY(280);
      ctx.fillStyle = '#07090d';
      ctx.beginPath(); ctx.roundRect(tx - 80 * cam.z, ty - 38 * cam.z, 160 * cam.z, 76 * cam.z, 8); ctx.fill();
      ctx.strokeStyle = '#2c3844'; ctx.lineWidth = 3.4 * cam.z; ctx.stroke();
      ctx.fillStyle = 'rgba(65,216,255,' + (0.92 * R.power) + ')';
      ctx.shadowColor = '#41d8ff'; ctx.shadowBlur = 14 * R.power;
      ctx.font = `bold ${Math.round(34 * cam.z + 4)}px Arial`; ctx.textAlign = 'center';
      const tv = Math.max(0, R.o2);
      const tmm = Math.floor(tv), tss = Math.floor((tv - tmm) * 60);
      ctx.fillText(String(tmm).padStart(2, '0') + ':' + String(tss).padStart(2, '0'), tx, ty + 13 * cam.z);
      ctx.shadowBlur = 0;
    }
    // flood lever (red, on the wall before the control room)
    {
      const lx = toS(1560), ly = toY(520);
      ctx.fillStyle = '#141a22';
      ctx.beginPath(); ctx.roundRect(lx - 34 * cam.z, ly - 60 * cam.z, 68 * cam.z, 120 * cam.z, 8); ctx.fill();
      ctx.strokeStyle = '#394553'; ctx.lineWidth = 4 * cam.z; ctx.stroke();
      const la = (-0.6 + R.leverRot * 1.15) * Math.PI;
      ctx.strokeStyle = '#c22a24'; ctx.lineWidth = 10 * cam.z;
      ctx.beginPath(); ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos(la) * 52 * cam.z, ly + Math.sin(la) * 52 * cam.z); ctx.stroke();
      ctx.fillStyle = '#e0352e';
      ctx.beginPath(); ctx.arc(lx + Math.cos(la) * 52 * cam.z, ly + Math.sin(la) * 52 * cam.z, 9 * cam.z, 0, TAU); ctx.fill();
      ctx.fillStyle = '#394553';
      ctx.beginPath(); ctx.arc(lx, ly, 7 * cam.z, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(150,60,55,0.85)';
      ctx.font = `bold ${Math.round(11 * cam.z + 2)}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('FLOOD', lx, ly + 82 * cam.z);
    }
    // porthole (thick ring, bolts) + the shadow that passes it
    {
      const px = toS(1300), py = toY(430), pr = 105 * cam.z;
      ctx.fillStyle = '#01040a';
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      const pg = ctx.createRadialGradient(px, py, 4, px, py, pr);
      pg.addColorStop(0, '#04121f'); pg.addColorStop(1, '#010509');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(px, py, pr - 12 * cam.z, 0, TAU); ctx.fill();
      // marine snow outside
      const pdr = mulberry32(61);
      ctx.fillStyle = 'rgba(150,190,210,0.25)';
      for (let k = 0; k < 22; k++) {
        const ax = px - pr + pdr() * pr * 2, ay = py - pr + ((pdr() * pr * 2 + t * 8 * pdr()) % (pr * 2));
        ctx.fillRect(ax, ay, 2, 2);
      }
      if (R.porthShadow > 0.01) {
        const drift = lerp(-1.6, 1.6, clamp((t - 92) / 23, 0, 1)) * pr;
        ctx.save();
        ctx.beginPath(); ctx.arc(px, py, pr - 12 * cam.z, 0, TAU); ctx.clip();
        ctx.fillStyle = `rgba(2,5,9,${0.88 * R.porthShadow})`;
        ctx.beginPath();
        ctx.ellipse(px + drift, py + 8 * cam.z, pr * 1.5, pr * 0.52, -0.08, 0, TAU);
        ctx.fill();
        ctx.fillStyle = `rgba(6,14,24,${0.9 * R.porthShadow})`;
        ctx.beginPath();
        ctx.ellipse(px + drift * 0.7, py - pr * 0.3, pr * 1.1, pr * 0.3, -0.05, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      // thick ring + bolts
      ctx.strokeStyle = '#394553'; ctx.lineWidth = 13 * cam.z;
      ctx.beginPath(); ctx.arc(px, py, pr - 6 * cam.z, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#1c242e'; ctx.lineWidth = 3 * cam.z;
      ctx.beginPath(); ctx.arc(px, py, pr + 2 * cam.z, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#5a6a7c';
      for (let k = 0; k < 8; k++) {
        const aa = k * TAU / 8 + 0.2;
        ctx.beginPath(); ctx.arc(px + Math.cos(aa) * (pr + 2 * cam.z), py + Math.sin(aa) * (pr + 2 * cam.z), 4.4 * cam.z, 0, TAU); ctx.fill();
      }
      // inner glass sheen
      ctx.strokeStyle = 'rgba(190,220,240,0.16)'; ctx.lineWidth = 5 * cam.z;
      ctx.beginPath(); ctx.arc(px, py, pr - 24 * cam.z, -2.4, -1.2); ctx.stroke();
    }
    // leak jets
    if (R.leaks > 0.02) {
      for (const [lx, ly] of [[1010, 300], [1440, 340], [760, 300], [1700, 300]]) {
        const sx = toS(lx), sy = toY(ly + 6);
        if (sx < -30 || sx > W + 30) continue;
        const seedL = mulberry32(lx);
        const nJ = 3;
        for (let j = 0; j < nJ; j++) {
          const ph = (t * (2.2 + seedL()) + j * 1.7) % 1;
          const dropY = sy + ph * (FLOOR - ly) * cam.z * (0.9 + 0.3 * R.leaks);
          const alpha = R.leaks * 0.7 * (1 - ph * 0.4);
          ctx.strokeStyle = `rgba(160,215,240,${alpha})`;
          ctx.lineWidth = 2.6 * cam.z;
          ctx.beginPath(); ctx.moveTo(sx + (j - 1) * 5 * cam.z, sy);
          ctx.lineTo(sx + (j - 1) * 5 * cam.z + (seedL() - 0.5) * 26 * cam.z * ph * 3, dropY); ctx.stroke();
        }
        ctx.fillStyle = `rgba(160,215,240,${0.5 * R.leaks})`;
        ctx.beginPath(); ctx.arc(sx, sy + 4 * cam.z, 5 * cam.z, 0, TAU); ctx.fill();
      }
    }

    // airlock hatch (left end): big round door + wheel + welds
    {
      const hx = toS(452), hy = toY(560), hr = 178 * cam.z;
      // hazard stripes ring
      ctx.save();
      ctx.translate(hx, hy);
      ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 12 * cam.z;
      ctx.setLineDash([26 * cam.z, 18 * cam.z]);
      ctx.beginPath(); ctx.arc(0, 0, hr + 14 * cam.z, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      // door recess (opens into black)
      ctx.fillStyle = '#01030a';
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
      if (R.hatchOpen > 0.02) {
        ctx.save();
        ctx.globalAlpha = R.hatchOpen;
        const bg = ctx.createRadialGradient(hx, hy, 4, hx, hy, hr);
        bg.addColorStop(0, 'rgba(235,244,255,0.95)');
        bg.addColorStop(0.5, 'rgba(190,220,255,0.5)');
        bg.addColorStop(1, 'rgba(120,170,230,0.1)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#1a232d';
      ctx.beginPath(); ctx.arc(hx, hy, hr * (1 - 0.62 * R.hatchOpen), 0, TAU); ctx.fill();
      ctx.strokeStyle = '#394553'; ctx.lineWidth = 7 * cam.z; ctx.stroke();
      ctx.strokeStyle = '#12181f'; ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.arc(hx, hy, hr * (0.35 + k * 0.2) * (1 - 0.62 * R.hatchOpen), -0.6, 1.4); ctx.stroke();
      }
      // wheel
      const wr = hr * 0.52, wrRot = R.wheelRot * RAD;
      ctx.strokeStyle = R.welded > 0.5 ? '#5d4a3a' : '#5b6a7c';
      ctx.lineWidth = 8 * cam.z;
      for (let k = 0; k < 6; k++) {
        const aa = wrRot + k * TAU / 6;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(aa) * wr, hy + Math.sin(aa) * wr); ctx.stroke();
      }
      ctx.lineWidth = 6 * cam.z;
      ctx.beginPath(); ctx.arc(hx, hy, wr, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#2b3542';
      ctx.beginPath(); ctx.arc(hx, hy, 12 * cam.z, 0, TAU); ctx.fill();
      // weld blobs
      if (R.welded > 0.5) {
        const wr2 = mulberry32(33);
        ctx.fillStyle = '#6f6154';
        for (let k = 0; k < 7; k++) {
          const aa = wr2() * TAU, dist = hr * (0.92 + wr2() * 0.06);
          ctx.beginPath();
          ctx.arc(hx + Math.cos(aa) * dist, hy + Math.sin(aa) * dist, (6 + wr2() * 7) * cam.z, 0, TAU);
          ctx.fill();
        }
      }
    }

    // torpedo tubes (back wall, left-mid)
    for (const tx of [620, 770]) {
      const sx = toS(tx), sy = toY(600), tr = 92 * cam.z;
      ctx.fillStyle = '#0d1219';
      ctx.beginPath(); ctx.arc(sx, sy, tr, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a4757'; ctx.lineWidth = 8 * cam.z; ctx.stroke();
      ctx.strokeStyle = '#232d3a'; ctx.lineWidth = 4 * cam.z;
      ctx.beginPath(); ctx.arc(sx, sy, tr * 0.62, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#46536a'; ctx.lineWidth = 6 * cam.z;
      for (let k = 0; k < 4; k++) {
        const aa = k * TAU / 4 + 0.4;
        ctx.beginPath(); ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(aa) * tr * 0.86, sy + Math.sin(aa) * tr * 0.86); ctx.stroke();
      }
      ctx.fillStyle = '#2a3542';
      ctx.beginPath(); ctx.arc(sx, sy, 9 * cam.z, 0, TAU); ctx.fill();
    }

    // bench (mid corridor)
    {
      const bx0 = toS(870), bx1 = toS(1000), by = toY(742);
      ctx.fillStyle = '#1e2833';
      ctx.fillRect(bx0, by, bx1 - bx0, 16 * cam.z);
      ctx.strokeStyle = '#0e141b'; ctx.lineWidth = 5 * cam.z;
      ctx.beginPath(); ctx.moveTo(bx0 + 10, by + 16 * cam.z); ctx.lineTo(bx0 + 10, floorY); ctx.moveTo(bx1 - 10, by + 16 * cam.z); ctx.lineTo(bx1 - 10, floorY); ctx.stroke();
    }

    // repeater sonar screen (wall, mid-right)
    if (R.sonarOn > 0.02) {
      const scx = toS(1450), scy = toY(420), sw = 150 * cam.z;
      ctx.fillStyle = '#0a0f14';
      ctx.fillRect(scx - sw / 2, scy - sw / 2 - 12 * cam.z, sw, sw);
      ctx.strokeStyle = '#2c3844'; ctx.lineWidth = 4 * cam.z;
      ctx.strokeRect(scx - sw / 2, scy - sw / 2 - 12 * cam.z, sw, sw);
      ctx.save();
      ctx.globalAlpha = R.sonarOn;
      drawScope(ctx, scx, scy - 12 * cam.z, sw * 0.4, t, S, R, rnd);
      ctx.restore();
    }

    // control room: console, screens, scope, chair
    {
      const cx0 = toS(1600), cx1 = toS(1940), cy = toY(700);
      ctx.fillStyle = '#161e27';
      ctx.fillRect(cx0, cy, cx1 - cx0, 22 * cam.z);
      ctx.fillStyle = '#0e141b';
      ctx.fillRect(cx0 + 20 * cam.z, cy + 22 * cam.z, 16 * cam.z, floorY - cy - 22 * cam.z);
      ctx.fillRect(cx1 - 36 * cam.z, cy + 22 * cam.z, 16 * cam.z, floorY - cy - 22 * cam.z);
      // small screens
      for (let k = 0; k < 3; k++) {
        const ssx = toS(1650 + k * 110), ssy = toY(560);
        ctx.fillStyle = '#050a0e';
        ctx.fillRect(ssx - 42 * cam.z, ssy - 30 * cam.z, 84 * cam.z, 60 * cam.z);
        ctx.strokeStyle = '#2c3844'; ctx.lineWidth = 3 * cam.z; ctx.strokeRect(ssx - 42 * cam.z, ssy - 30 * cam.z, 84 * cam.z, 60 * cam.z);
        ctx.strokeStyle = `rgba(120,220,190,${0.25 + 0.2 * Math.sin(t * (3 + k) + k * 2)})`;
        ctx.lineWidth = 1.6;
        for (let j = 0; j < 4; j++) {
          ctx.beginPath();
          ctx.moveTo(ssx - 34 * cam.z, ssy - 18 * cam.z + j * 12 * cam.z);
          for (let p = 1; p <= 8; p++) ctx.lineTo(ssx - 34 * cam.z + p * 8.5 * cam.z, ssy - 18 * cam.z + j * 12 * cam.z + Math.sin(t * 5 + j + p + k) * 4);
          ctx.stroke();
        }
      }
      // big scope
      if (R.sonarOn > 0.02) {
        ctx.save();
        ctx.globalAlpha = R.sonarOn;
        drawScope(ctx, toS(1800), toY(430), 130 * cam.z, t, S, R, rnd);
        ctx.restore();
      }
      // viewport window (outside: the drowned rescue team)
      {
        const vx0 = toS(1730), vx1 = toS(1905), vy0 = toY(560), vy1 = toY(380);
        ctx.fillStyle = '#081c2e';
        ctx.fillRect(vx0, vy1, vx1 - vx0, vy0 - vy1);
        const vg2 = ctx.createLinearGradient(0, vy1, 0, vy0);
        vg2.addColorStop(0, '#123351'); vg2.addColorStop(1, '#071a2c');
        ctx.fillStyle = vg2;
        ctx.fillRect(vx0, vy1, vx1 - vx0, vy0 - vy1);
        ctx.save();
        ctx.beginPath(); ctx.rect(vx0, vy1, vx1 - vx0, vy0 - vy1); ctx.clip();
        const wdr = mulberry32(77);
        ctx.fillStyle = 'rgba(150,190,210,0.22)';
        for (let k = 0; k < 26; k++) {
          const ax = vx0 + wdr() * (vx1 - vx0), ay = vy1 + ((wdr() * (vy0 - vy1) + t * 9 * wdr()) % (vy0 - vy1));
          ctx.fillRect(ax, ay, 2, 2);
        }
        if (R.windowDivers > 0.01) {
          ctx.save();
          ctx.globalAlpha = R.windowDivers;
          const lamps = Math.round(R.diverLamps);
          const dv = [
            { fx: 0.22, fy: 0.5, rot: 0.3, bob: 0.9, lamp: 1 },
            { fx: 0.52, fy: 0.38, rot: -0.08, bob: 1.7, lamp: 2 },
            { fx: 0.8, fy: 0.58, rot: 0.55, bob: 0.4, lamp: 3 },
          ];
          for (const d of dv) {
            const dx = vx0 + (vx1 - vx0) * d.fx, dy = vy1 + (vy0 - vy1) * d.fy + Math.sin(t * 0.5 + d.bob) * 2.5 * cam.z;
            const k = 1.35 * cam.z;
            ctx.save();
            ctx.translate(dx, dy); ctx.rotate(d.rot);
            ctx.strokeStyle = 'rgba(140,170,190,0.5)'; ctx.lineWidth = 1.8 * k;
            ctx.beginPath(); ctx.moveTo(0, -22 * k); ctx.quadraticCurveTo(20 * k, -80 * k, 46 * k, -170 * k); ctx.stroke();
            ctx.strokeStyle = '#0a141f'; ctx.fillStyle = '#0a141f'; ctx.lineCap = 'round';
            ctx.lineWidth = 11 * k;
            ctx.beginPath(); ctx.arc(0, -30 * k, 16 * k, 0, TAU); ctx.fill();
            ctx.beginPath(); ctx.moveTo(0, -16 * k); ctx.lineTo(0, 22 * k); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-4 * k, -8 * k); ctx.lineTo(-30 * k, 10 * k); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(4 * k, -6 * k); ctx.lineTo(30 * k, -5 * k); ctx.stroke();
            ctx.fillStyle = '#0d1826';
            ctx.fillRect(-15 * k, 2 * k, 30 * k, 40 * k);
            ctx.beginPath(); ctx.moveTo(-3 * k, 22 * k); ctx.lineTo(-11 * k, 54 * k); ctx.lineTo(-2 * k, 48 * k); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(3 * k, 22 * k); ctx.lineTo(11 * k, 54 * k); ctx.lineTo(2 * k, 48 * k); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#131f2e';
            ctx.beginPath(); ctx.arc(0, -30 * k, 8.5 * k, 0, TAU); ctx.fill();
            if (lamps >= d.lamp) {
              ctx.fillStyle = 'rgba(191,232,255,0.16)';
              ctx.beginPath();
              ctx.moveTo(5 * k, -31 * k);
              ctx.lineTo(46 * k, -6 * k); ctx.lineTo(52 * k, 26 * k);
              ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#bfe8ff';
              ctx.shadowColor = '#bfe8ff'; ctx.shadowBlur = 20 * k;
              ctx.beginPath(); ctx.arc(5 * k, -31 * k, 3.6 * k, 0, TAU); ctx.fill();
              ctx.shadowBlur = 0;
            }
            ctx.restore();
          }
          ctx.restore();
        }
        ctx.restore();
        ctx.strokeStyle = '#394553'; ctx.lineWidth = 8 * cam.z;
        ctx.strokeRect(vx0, vy1, vx1 - vx0, vy0 - vy1);
        ctx.strokeStyle = '#1c242e'; ctx.lineWidth = 3.4 * cam.z;
        ctx.beginPath(); ctx.moveTo((vx0 + vx1) / 2, vy1); ctx.lineTo((vx0 + vx1) / 2, vy0); ctx.stroke();
      }
      // chair
      {
        const chx = toS(1840), chy = toY(742);
        ctx.strokeStyle = '#2a3542'; ctx.lineWidth = 7 * cam.z;
        ctx.beginPath(); ctx.moveTo(chx - 30 * cam.z, chy); ctx.lineTo(chx - 30 * cam.z, floorY); ctx.moveTo(chx + 30 * cam.z, chy); ctx.lineTo(chx + 30 * cam.z, floorY); ctx.stroke();
        ctx.fillStyle = '#1c2531';
        ctx.fillRect(chx - 34 * cam.z, chy - 12 * cam.z, 68 * cam.z, 14 * cam.z);
        ctx.fillRect(chx + 30 * cam.z, chy - 120 * cam.z, 10 * cam.z, 110 * cam.z);
      }
    }

    // red emergency lamps + strobe cones
    for (const lx of [700, 1150, 1700]) {
      const sx = toS(lx), sy = toY(150);
      const pulse = (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 + lx), 2)) * R.power;
      const lit = R.strobe > 0.5 ? pulse * (Math.sin(t * 30) > 0 ? 1 : 0.25) : pulse;
      ctx.fillStyle = '#3a2026';
      ctx.beginPath(); ctx.arc(sx, sy + 6 * cam.z, 14 * cam.z, 0, TAU); ctx.fill();
      ctx.save();
      ctx.globalAlpha = clamp(lit * R.flick, 0, 1);
      ctx.fillStyle = '#ff3a34';
      ctx.shadowColor = '#ff3a34'; ctx.shadowBlur = 40 * cam.z;
      ctx.beginPath(); ctx.arc(sx, sy + 2 * cam.z, 9 * cam.z, 0, TAU); ctx.fill();
      const cone = ctx.createLinearGradient(0, sy, 0, floorY);
      cone.addColorStop(0, `rgba(255,58,52,${0.16 * R.flick})`);
      cone.addColorStop(1, 'rgba(255,58,52,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(sx - 12 * cam.z, sy); ctx.lineTo(sx + 12 * cam.z, sy);
      ctx.lineTo(sx + 300 * cam.z, floorY); ctx.lineTo(sx - 300 * cam.z, floorY);
      ctx.fill();
      ctx.restore();
    }
    // cool work light strip (weak, so the scene is readable)
    {
      const sx0 = toS(1000), sx1 = toS(1400), sy = toY(160);
      ctx.save();
      ctx.globalAlpha = 0.5 * R.flick * R.power;
      ctx.fillStyle = '#bfe0ea';
      ctx.beginPath(); ctx.roundRect(sx0, sy, sx1 - sx0, 10 * cam.z, 5); ctx.fill();
      ctx.restore();
    }

    // characters
    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.gray;
      const st = {
        x: toS(c.x), y: toY(c.y || FLOOR), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep,
      };
      const drawn = drawStick(ctx, st, pal, t, name.length * 7.3);
      if (name === 'you') { R.youHands = drawn; }
      if (name === 'ila') { R.ilaHands = drawn; }
      if (name === 'diver' && drawn) R.diverHead = drawn.head;
    }

    // captain's tape recorder / printout prop
    if (R.prop) {
      const pp = R.prop;
      let px, py, prot;
      if (pp.kind === 'recHeld' && R.youHands) { px = R.youHands.handR[0] + 6 * cam.z; py = R.youHands.handR[1] - 6 * cam.z; prot = 0.2; }
      else if (pp.kind === 'paperHeld' && R.youHands) { px = R.youHands.handR[0] + 8 * cam.z; py = R.youHands.handR[1] - 14 * cam.z; prot = -0.12; }
      else { px = toS(pp.x); py = toY(pp.y); prot = pp.rot || 0; }
      ctx.save();
      ctx.translate(px, py); ctx.rotate(prot);
      if (pp.kind === 'rec' || pp.kind === 'recHeld') {
        const dw = 74 * cam.z, dh = 46 * cam.z;
        ctx.fillStyle = '#2c2c30';
        ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
        ctx.strokeStyle = '#17181c'; ctx.lineWidth = 3; ctx.strokeRect(-dw / 2, -dh / 2, dw, dh);
        ctx.fillStyle = '#101013';
        for (const k of [-1, 1]) {
          ctx.beginPath(); ctx.arc(k * dw * 0.26, -dh * 0.08, dh * 0.26, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#4a4a52'; ctx.lineWidth = 2.4;
          const sp = t * (R.prop.kind === 'rec' ? 3 : 0.4);
          ctx.beginPath(); ctx.moveTo(k * dw * 0.26, -dh * 0.08);
          ctx.lineTo(k * dw * 0.26 + Math.cos(sp + k) * dh * 0.22, -dh * 0.08 + Math.sin(sp + k) * dh * 0.22); ctx.stroke();
        }
        ctx.fillStyle = '#1d2a20';
        ctx.fillRect(-dw * 0.1, dh * 0.14, dw * 0.2, dh * 0.16);
      } else {
        const dw = 66 * cam.z, dh = 50 * cam.z;
        ctx.fillStyle = '#dfe4ea';
        ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
        ctx.strokeStyle = '#8a94a2'; ctx.lineWidth = 2; ctx.strokeRect(-dw / 2, -dh / 2, dw, dh);
        ctx.strokeStyle = '#5a6472'; ctx.lineWidth = 1.6;
        for (let j = 0; j < 5; j++) {
          ctx.beginPath(); ctx.moveTo(-dw * 0.36, -dh * 0.3 + j * dh * 0.15); ctx.lineTo(dw * 0.36, -dh * 0.3 + j * dh * 0.15); ctx.stroke();
        }
        ctx.strokeStyle = '#3ba0d8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-dw * 0.36, dh * 0.32); ctx.lineTo(dw * 0.1, dh * 0.32); ctx.stroke();
      }
      ctx.restore();
    }

    // ILA's crayon drawing (in her hand)
    if (R.ilaDrawing > 0.5 && R.ilaHands) {
      const px = R.ilaHands.handR[0] + 4 * cam.z, py = R.ilaHands.handR[1] - 8 * cam.z;
      const dw = 54 * cam.z, dh = 42 * cam.z;
      ctx.save();
      ctx.translate(px, py); ctx.rotate(0.12);
      ctx.fillStyle = '#f3ecd8'; ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
      ctx.strokeStyle = '#2a7fbe'; ctx.lineWidth = 2.6 * cam.z;
      ctx.beginPath(); ctx.moveTo(-dw * 0.34, dh * 0.3);
      ctx.quadraticCurveTo(0, -dh * 0.42, dw * 0.34, dh * 0.3); ctx.stroke();
      ctx.strokeStyle = '#3f7a44'; ctx.lineWidth = 2.2 * cam.z;
      ctx.beginPath(); ctx.moveTo(-dw * 0.3, dh * 0.32); ctx.lineTo(dw * 0.3, dh * 0.32); ctx.stroke();
      ctx.restore();
    }

    // drill beam from the hatch (before water so it lights the scene)
    if (R.beam > 0.02) {
      const hx = toS(452), hy = toY(560);
      const reach = lerp(300, 1500, easeO(R.beam)) * cam.z;
      const g = ctx.createLinearGradient(hx, hy, hx + reach, hy);
      g.addColorStop(0, `rgba(235,244,255,${0.55 * R.beam})`);
      g.addColorStop(1, 'rgba(190,220,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 90 * cam.z * R.beam);
      ctx.lineTo(hx + reach, hy - 240 * cam.z * R.beam);
      ctx.lineTo(hx + reach, hy + 240 * cam.z * R.beam);
      ctx.lineTo(hx, hy + 90 * cam.z * R.beam);
      ctx.fill();
    }

    // diver's helmet lamp glow
    if (R.diverHead) {
      const dx = R.diverHead[0], dy = R.diverHead[1] - 10 * cam.z;
      const g = ctx.createRadialGradient(dx, dy, 2, dx, dy, 150 * cam.z);
      g.addColorStop(0, 'rgba(220,240,255,0.5)');
      g.addColorStop(1, 'rgba(220,240,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(dx - 160 * cam.z, dy - 160 * cam.z, 320 * cam.z, 320 * cam.z);
    }

    // flood water (drawn over legs, translucent)
    if (R.water < FLOOR - 2) {
      const wy = toY(R.water);
      const wg = ctx.createLinearGradient(0, wy, 0, H);
      wg.addColorStop(0, 'rgba(16,44,60,0.5)');
      wg.addColorStop(1, 'rgba(4,12,20,0.88)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, wy + Math.sin(t * 1.7) * 3);
      for (let x = 0; x <= W; x += 60) ctx.lineTo(x, wy + Math.sin(x * 0.02 + t * 1.9) * 4 + Math.sin(x * 0.055 - t * 1.2) * 2.4);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(150,210,235,${0.3 * clamp(R.leaks + 0.3, 0, 1)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, wy + Math.sin(t * 1.7) * 3);
      for (let x = 0; x <= W; x += 60) ctx.lineTo(x, wy + Math.sin(x * 0.02 + t * 1.9) * 4 + Math.sin(x * 0.055 - t * 1.2) * 2.4);
      ctx.stroke();
      // floating debris + bubbles
      const rr2 = mulberry32(21);
      for (let i = 0; i < 14; i++) {
        const dx = (rr2() * W + t * (6 + rr2() * 14)) % W;
        const dy = wy + 12 + rr2() * clamp(H - wy - 20, 10, 500);
        ctx.fillStyle = `rgba(120,150,170,${0.14 + rr2() * 0.12})`;
        ctx.fillRect(dx, dy, 3 + rr2() * 4, 2);
      }
      for (let i = 0; i < 10; i++) {
        const bx = rr2() * W;
        const spd = 30 + rr2() * 60;
        const by = H - ((t * spd + rr2() * H) % Math.max(20, H - wy - 10));
        ctx.strokeStyle = `rgba(170,215,240,${0.16 + rr2() * 0.1})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx, wy + 10 + by * 0.4 + (H - wy) * 0.4, 2 + rr2() * 2.4, 0, TAU); ctx.stroke();
      }
    }

    // knock ripples on the hull
    for (const b of R.bangs) {
      const p = clamp(b.age, 0, 1);
      const a = (1 - p) * (b.amp || 1);
      const ex = b.side === 'L' ? toS(SUBW0) : toS(SUBW1);
      for (let k = 0; k < 3; k++) {
        const rad = (60 + k * 90 + p * (340 + k * 130)) * cam.z * (b.amp || 1);
        ctx.strokeStyle = `rgba(255,90,70,${0.5 * a * (1 - k * 0.26)})`;
        ctx.lineWidth = 5 - k;
        ctx.beginPath(); ctx.arc(ex, toY(560), rad, b.side === 'L' ? -1.1 : Math.PI - 1.1, b.side === 'L' ? 1.1 : Math.PI + 1.1); ctx.stroke();
      }
    }
    // sparks
    for (const sp of R.sparks) {
      const p = clamp(sp.age, 0, 1);
      const rr3 = mulberry32(Math.floor(sp.t * 1000));
      for (let k = 0; k < 9; k++) {
        const aa = -Math.PI / 2 + (rr3() - 0.5) * 2.4, dist = rr3() * 120 * cam.z * (0.4 + p);
        const ox = toS(sp.x) + Math.cos(aa) * dist * p, oy = toY(sp.y) + Math.sin(aa) * dist * p + 220 * p * p * cam.z;
        ctx.strokeStyle = `rgba(255,${180 + rr3() * 70 | 0},90,${(1 - p) * 0.9})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox - Math.cos(aa) * 14, oy - Math.sin(aa) * 14 - 3); ctx.stroke();
      }
    }

    return { toS, toY };
  }

  // ── final shot: the sub, a tomb on the seafloor ──
  function drawExterior(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#06121f');
    g.addColorStop(0.6, '#030a13');
    g.addColorStop(1, '#010409');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rr = mulberry32(51);
    ctx.fillStyle = 'rgba(150,190,210,0.2)';
    for (let k = 0; k < 70; k++) {
      const ax = (rr() * W + t * 4 * rr()) % W, ay = (rr() * H + t * 6) % H;
      ctx.fillRect(ax, ay, 2, 2);
    }
    ctx.fillStyle = '#04070c';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 120 - Math.sin(x * 0.011) * 34 - Math.sin(x * 0.037 + 2) * 14);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(920, H - 250); ctx.rotate(-0.05);
    ctx.fillStyle = '#060c15';
    ctx.beginPath(); ctx.roundRect(-380, -75, 760, 150, 70); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-90, -140, 180, 70, 16); ctx.fill();
    ctx.fillStyle = '#081019';
    ctx.beginPath(); ctx.arc(410, 0, 42, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0b1420'; ctx.lineWidth = 3;
    for (const yy of [-40, 0, 40]) { ctx.beginPath(); ctx.moveTo(-360, yy); ctx.lineTo(360, yy); ctx.stroke(); }
    const fl = 0.25 + 0.35 * Math.abs(Math.sin(t * 1.3)) * (Math.sin(t * 7.1) > -0.2 ? 1 : 0.15);
    ctx.fillStyle = `rgba(255,190,110,${fl})`;
    ctx.shadowColor = '#ffb060'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(-240, -10, 6, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
    const br = mulberry32(31);
    for (let k = 0; k < 12; k++) {
      const bx = 900 + br() * 60, rise = ((t * (26 + br() * 30) + br() * 500) % 560);
      const by = H - 310 - rise;
      if (by > 60) {
        ctx.strokeStyle = `rgba(170,215,240,${0.3 * (1 - rise / 560)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx + Math.sin(rise * 0.05 + k) * 8, by, 2 + br() * 2.6, 0, TAU); ctx.stroke();
      }
    }
  }

  // ── HUD ──
  function drawHUD(ctx, t, S, R) {
    const fmt = v => {
      const neg = v < 0;
      const av = Math.abs(v);
      const m = Math.floor(av), s = Math.floor((av - m) * 60);
      return (neg ? '-' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    };
    // main O2 gauge (top-left)
    {
      const v = R.o2;
      const low = v <= 5;
      const glitch = R.o2Glitch && (t * 24 | 0) % 3 !== 0;
      const col = v < 0 || glitch ? '#ff4040' : low ? (t % 0.8 < 0.4 ? '#ff4040' : '#ff8a7a') : '#41d8ff';
      ctx.fillStyle = 'rgba(4,8,12,0.82)';
      ctx.beginPath(); ctx.roundRect(34, 30, 250, 92, 12); ctx.fill();
      ctx.strokeStyle = low || v < 0 ? '#7c2a26' : '#1f4c60'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = col;
      ctx.shadowColor = col; ctx.shadowBlur = glitch ? 26 : 14;
      ctx.font = 'bold 52px Arial'; ctx.textAlign = 'left';
      ctx.fillText(glitch ? '--:--' : fmt(v), 54, 96);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#5f7a8c'; ctx.font = 'bold 20px Arial';
      ctx.fillText('O2 REMAINING', 56, 56);
    }
    // ILA gauge (bottom-right, from ilaO2At)
    if (R.ilaO2 != null) {
      const v = R.ilaO2;
      const low = v <= 1.5;
      const col = low ? (t % 0.5 < 0.25 ? '#ff4040' : '#8c2018') : '#41d8ff';
      ctx.fillStyle = 'rgba(4,8,12,0.82)';
      ctx.beginPath(); ctx.roundRect(W - 284, H - 122, 250, 92, 12); ctx.fill();
      ctx.strokeStyle = low ? '#7c2a26' : '#1f4c60'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = col;
      ctx.shadowColor = col; ctx.shadowBlur = 14;
      ctx.font = 'bold 52px Arial'; ctx.textAlign = 'right';
      ctx.fillText(fmt(Math.max(0, v)), W - 54, H - 56);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#5f7a8c'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'left';
      ctx.fillText('ILA', W - 264, H - 96);
    }
    // depth (top-right)
    ctx.fillStyle = 'rgba(4,8,12,0.8)';
    ctx.beginPath(); ctx.roundRect(W - 284, 30, 250, 54, 10); ctx.fill();
    ctx.strokeStyle = '#1f4c60'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#7fb2c4'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'left';
    ctx.fillText('DEPTH ' + Math.round(R.depth).toLocaleString('en-US') + ' M', W - 264, 66);
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = { flick: 0.82 + 0.18 * Math.sin(t * 7.7) * Math.sin(t * 2.9), strobe: 1, sonarOn: kfVal(S.sonarOn, t, 0), sonarCreature: kfVal(S.sonarCreature, t, 0), power: kfVal(S.power, t, 1), bangs: [], sparks: [] };
    let cam = { cx: 1150, z: 1 };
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
      if (f.type === 'flicker') R.flick = Math.min(R.flick, 0.22 + 0.78 * Math.abs(Math.sin(t * 30)));
      if (f.type === 'iris') { iris = Math.max(iris, easeIO(p)); irisSign = f.close ? -1 : 1; }
      if (f.type === 'bangRipple') R.bangs.push({ age: p, side: f.side, amp: f.amp, t: f.t });
      if (f.type === 'sparks') R.sparks.push({ age: p, x: f.x, y: f.y, t: f.t });
    }
    R.strobe = t > 8 ? 1 : 0;
    R.o2 = kfValLin(S.o2, t, 30);
    R.ilaO2 = S.ilaO2At != null && S.ilaO2 && t >= S.ilaO2At ? kfValLin(S.ilaO2, t, 0) : null;
    R.o2Glitch = S.o2GlitchAt != null && t >= S.o2GlitchAt;
    R.depth = kfValLin(S.depth, t, 3400);
    R.water = kfValLin(S.water, t, FLOOR + 300);
    R.leaks = kfVal(S.leaks, t, 0);
    R.leverRot = kfValLin(S.leverRot, t, 0);
    R.note = kfVal(S.note, t, 1);
    R.porthShadow = kfVal(S.porthShadow, t, 0);
    R.windowDivers = kfVal(S.windowDivers, t, 0);
    R.diverLamps = kfValLin(S.diverLamps, t, 3);
    R.logLight = kfVal(S.logLight, t, 0);
    R.exterior = kfVal(S.exterior, t, 0);
    R.wheelRot = kfValLin(S.wheelRot, t, 0);
    R.welded = kfVal(S.welded, t, 0);
    R.hatchOpen = kfVal(S.hatchOpen, t, 0);
    R.beam = kfVal(S.beam, t, 0);
    R.ilaDrawing = kfVal(S.ilaDrawing, t, 0);
    const pstate = stepVal(S.prop, t, 'none');
    R.prop = pstate === 'none' ? null : {
      kind: pstate,
      x: kfValLin(S.propX, t, 1725),
      y: kfValLin(S.propY, t, 688),
      rot: kfValLin(S.propRot, t, 0),
    };
    for (const v of S.intercom || []) {
      if (t >= v.t && t < v.t + v.d) { R.intercom = 1; R.intercomLine = v; break; }
    }

    const chars = {};
    for (const name of Object.keys(S.chars)) {
      const c = S.chars[name];
      if (!c) continue;
      const pose = poseAt(c.kfs, t);
      const x = kfValLin(c.xk, t, c.x);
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
      chars[name] = { x, dist, speed, y: c.y, h: c.h, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build, acc: c.acc, noStep: c.noStep };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    if (R.exterior > 0.01) {
      drawExterior(ctx, t);
    } else {
      ctx.save();
      if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
      drawWorld(ctx, t, S, R);
      ctx.restore();
    }

    if (dark > 0.01) {
      ctx.fillStyle = `rgba(2,4,8,${dark})`;
      ctx.fillRect(0, 0, W, H);
      if (R.youHands) {
        const gx = R.youHands.handR[0], gy = R.youHands.handR[1];
        const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 130);
        g.addColorStop(0, `rgba(200,170,110,${0.35 * dark})`);
        g.addColorStop(1, 'rgba(200,170,110,0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - 150, gy - 150, 300, 300);
      }
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

    // intercom text
    if (R.intercomLine) {
      const v = R.intercomLine;
      const a = clamp((t - v.t) / 0.25, 0, 1) * clamp((v.t + v.d - t) / 0.4, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,5,8,0.85)'; ctx.fillRect(0, H * 0.36, W, H * 0.26);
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

    // rule cards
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

    // captions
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

    // chapter cards
    for (const c of S.chapters || []) {
      const d = c.d || 3.2;
      const a = clamp((t - c.t) / 0.5, 0, 1) * clamp((c.t + d - t) / 0.7, 0, 1);
      if (a <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(2,4,7,0.96)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      if (!c.noHead) {
        ctx.fillStyle = '#41d8ff'; ctx.font = 'bold 30px Arial';
        ctx.fillText('OXYGEN', W / 2, H / 2 - 70);
      }
      ctx.fillStyle = c.red ? '#d93434' : '#ece7d8'; ctx.font = 'bold 92px Arial';
      ctx.shadowColor = c.red ? '#300a0a' : '#000'; ctx.shadowBlur = 24;
      ctx.fillText(c.txt, W / 2, H / 2 + 40);
      ctx.shadowBlur = 0;
      ctx.fillStyle = c.red ? '#7c4a4a' : '#6d7f8c'; ctx.font = '24px Arial';
      ctx.fillText(c.sub || '', W / 2, H / 2 + 110);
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

    // analog overlay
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
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (R.exterior <= 0.01 && R.power > 0.05) drawHUD(ctx, t, S, R);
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
