'use strict';
// THE 13TH FLOOR — a ~9-minute no-dialogue stickman film. Elevator horror.
// Flat theatrical interior: doors left, mirror + button panel right, LED floor display,
// shrinking car (edge bands), shadow figure, decaying mirror reflection, analog-horror FX.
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

  // ── world: elevator interior, flat facing camera ──
  const FLOOR = 880, CEIL = 130, CARCX = 1150;
  const DOORX0 = 40, DOORW = 400; // doorway on the left
  const MIRROR_W = 430, MIRROR_H = 430;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle'];
  const P = {
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    down: { lean: 1.32, headTilt: 0.3, headTurn: 0, crouch: 0, Ls: 12, Le: 10, Rs: -10, Re: 6, Lh: 6, Lk: 3, Rh: -6, Rk: -2, phase: 0, cycle: 0 },
    kneel: { lean: 0.14, headTilt: 0.24, headTurn: -0.2, crouch: 0.5, Ls: -14, Le: 8, Rs: 10, Re: 8, Lh: -30, Lk: 80, Rh: 6, Rk: -10, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 55, Rs: 20, Re: 55, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 132, Le: -58, Rs: 140, Re: -62, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -44, Le: -24, Rs: 44, Re: 24, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach: { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press: { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    bang: { lean: 0.1, headTilt: 0, headTurn: 0.3, crouch: 0, Ls: 8, Le: 8, Rs: 118, Re: 26, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    brace: { lean: 0.12, headTilt: 0.1, headTurn: 0.2, crouch: 0.2, Ls: 40, Le: -84, Rs: 50, Re: -90, Lh: -12, Lk: 18, Rh: 12, Rk: -18, phase: 0, cycle: 0 },
    frozen: { lean: 0.26, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 74, Le: -30, Rs: 96, Re: -10, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
    claw: { lean: 0.3, headTilt: 0.2, headTurn: 0.3, crouch: 0.14, Ls: 96, Le: -70, Rs: 104, Re: -74, Lh: -14, Lk: 20, Rh: 12, Rk: -16, phase: 0, cycle: 0 },
    stare: { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    wrist: { lean: 0, headTilt: 0.18, headTurn: 0.1, crouch: 0, Ls: 24, Le: 118, Rs: 8, Re: 10, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    pointL: { lean: 0.1, headTilt: 0.04, headTurn: -0.4, crouch: 0, Ls: -84, Le: -8, Rs: 8, Re: 8, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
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
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 20; }
    ctx.translate(x, y + (pose.cycle ? Math.abs(Math.sin(ph)) * -8 * s * clamp(speed / 120, 0, 1) : 0));
    ctx.rotate(pose.lean);
    ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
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
    seg(hipW, hipY, Rh, legL, Rk, legS);
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
    const shW = 20 * s;
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    ctx.save();
    ctx.translate(pose.headTurn * 10 * s, headY);
    ctx.rotate(pose.headTilt * 0.8 + pose.headTurn * 0.06);
    ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, 0, 32 * s, 0, TAU); ctx.fill();
    if (pal.eyes) {
      ctx.shadowColor = pal.eyes; ctx.shadowBlur = 14;
      ctx.fillStyle = pal.eyes;
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 4.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 4.4 * s, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (pal.face === 'white') {
      ctx.fillStyle = '#0c0e12';
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.4 * s, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return { handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]], head: [x + pose.headTurn * 10 * s, y + headY] };
  }

  const PAL = {
    you: { line: '#f2f2f0', face: 'white' },
    next: { line: '#f2f2f0', face: 'white' },
    shadow: { line: '#05070b', face: 'none', eyes: '#f4f6ff', shadow: '#000010', blur: 26 },
    mirror: { line: '#9aa4b2', face: 'white' },
    gray: { line: '#454c56', face: 'none' },
  };

  // ── scene ──
  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    const toS = wx => (wx - cam.cx) * cam.z + W / 2;
    const toY = wy => (wy - 560) * cam.z + H / 2 + 40;
    const carW = R.carW, carL = CARCX - carW / 2, carR = CARCX + carW / 2;
    const doorX0 = carL + 30, doorX1 = carL + 30 + DOORW;
    const floorY = toY(FLOOR), ceilY = toY(CEIL);

    // shaft darkness
    ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);

    // interior
    ctx.fillStyle = '#14181f';
    ctx.fillRect(toS(carL), ceilY, toS(carR) - toS(carL), floorY - ceilY);
    // panel seams + rivets
    ctx.strokeStyle = '#0e1117'; ctx.lineWidth = 3;
    for (let wx = carL + 220; wx < carR - 40; wx += 300) {
      const sx = toS(wx); if (sx < -20 || sx > W + 20) continue;
      ctx.beginPath(); ctx.moveTo(sx, ceilY); ctx.lineTo(sx, floorY); ctx.stroke();
      ctx.fillStyle = '#1e242e';
      ctx.beginPath(); ctx.arc(sx, toY(260), 3.4 * cam.z, 0, TAU); ctx.arc(sx, toY(780), 3.4 * cam.z, 0, TAU); ctx.fill();
    }
    // scuffs
    const sr = mulberry32(7);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 14; i++) {
      const sx = toS(carL + 100 + sr() * (carW - 200)), sy = toY(600 + sr() * 260);
      if (sx < -20 || sx > W + 20) continue;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (sr() - 0.5) * 90 * cam.z, sy + (sr() - 0.5) * 50 * cam.z); ctx.stroke();
    }
    // floor + ceiling slabs
    ctx.fillStyle = '#0a0d13';
    ctx.fillRect(toS(carL) - 6, floorY, toS(carR) - toS(carL) + 12, H - floorY + 6);
    ctx.fillStyle = '#0a0d13';
    ctx.fillRect(toS(carL) - 6, ceilY - (H - ceilY + 6), toS(carR) - toS(carL) + 12, H - ceilY + 6);
    // baseboard glow strip
    ctx.fillStyle = 'rgba(190,200,220,0.05)';
    ctx.fillRect(toS(carL), floorY - 4 * cam.z, toS(carR) - toS(carL), 4 * cam.z);

    // hallway beyond doors
    const dl = R.doorOpen;
    if (dl > 0.01) {
      const hx0 = toS(doorX0), hx1 = toS(doorX1), hy0 = toY(250), hy1 = floorY;
      ctx.save();
      ctx.beginPath(); ctx.rect(hx0, hy0, hx1 - hx0, hy1 - hy0); ctx.clip();
      ctx.globalAlpha = dl;
      if (R.lobby > 0.01) {
        const g = ctx.createLinearGradient(hx0, hy0, hx1, hy1);
        g.addColorStop(0, '#f4f1e4'); g.addColorStop(1, '#d8d2bc');
        ctx.fillStyle = g; ctx.fillRect(hx0, hy0, hx1 - hx0, hy1 - hy0);
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        for (let i = 0; i < 3; i++) ctx.fillRect(hx0 + (hx1 - hx0) * (0.18 + i * 0.3), hy0, 26 * cam.z, hy1 - hy0);
      } else if (R.hallLit > 0.5) {
        const g = ctx.createLinearGradient(hx0, hy0, hx1, hy1);
        g.addColorStop(0, '#3a3428'); g.addColorStop(1, '#191712');
        ctx.fillStyle = g; ctx.fillRect(hx0, hy0, hx1 - hx0, hy1 - hy0);
        ctx.fillStyle = 'rgba(240,225,180,0.85)';
        ctx.beginPath(); ctx.arc((hx0 + hx1) / 2, hy0 + 30, 22 * cam.z, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(240,225,180,0.10)';
        ctx.beginPath(); ctx.moveTo(hx0, hy0); ctx.lineTo(hx1, hy0); ctx.lineTo((hx0 + hx1) / 2 + 90 * cam.z, hy1); ctx.lineTo((hx0 + hx1) / 2 - 90 * cam.z, hy1); ctx.fill();
        ctx.strokeStyle = '#211d16'; ctx.lineWidth = 4 * cam.z;
        ctx.strokeRect(hx0 + (hx1 - hx0) * 0.62, hy0 + (hy1 - hy0) * 0.25, 90 * cam.z, 110 * cam.z);
      } else {
        ctx.fillStyle = '#020306'; ctx.fillRect(hx0, hy0, hx1 - hx0, hy1 - hy0);
      }
      ctx.restore();
      ctx.strokeStyle = '#2a313c'; ctx.lineWidth = 5 * cam.z;
      ctx.strokeRect(hx0, hy0, hx1 - hx0, hy1 - hy0);
    }

    // doors (two panels sliding apart)
    {
      const x0 = toS(doorX0), x1 = toS(doorX1), y0 = toY(250), y1 = floorY;
      const slide = dl * (x1 - x0) * 0.48;
      for (const side of [-1, 1]) {
        const px = side < 0 ? x0 : x0 + (x1 - x0) / 2;
        const pw = (x1 - x0) / 2;
        const ox = side < 0 ? -slide : slide;
        ctx.fillStyle = '#1b2028';
        ctx.fillRect(px + ox, y0, pw, y1 - y0);
        ctx.strokeStyle = '#333b47'; ctx.lineWidth = 3.4 * cam.z;
        ctx.strokeRect(px + ox, y0, pw, y1 - y0);
        ctx.strokeStyle = '#12161d'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px + ox + pw * 0.5, y0 + 8); ctx.lineTo(px + ox + pw * 0.5, y1 - 8); ctx.stroke();
      }
      // descent light streaks on doors
      if (R.descend > 0.01) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
        const rr = mulberry32(11);
        for (let i = 0; i < 8; i++) {
          const lx = x0 + rr() * (x1 - x0);
          const per = 260 + rr() * 300;
          const ly = y0 + ((t * (600 + rr() * 500) * R.descend + rr() * per) % (y1 - y0 + 120));
          ctx.strokeStyle = `rgba(210,190,150,${0.10 * R.descend})`;
          ctx.lineWidth = 8 + rr() * 16;
          ctx.beginPath(); ctx.moveTo(lx, y0); ctx.lineTo(lx, y1); ctx.stroke();
          ctx.save(); ctx.translate(lx, ly); ctx.strokeStyle = 'rgba(230,210,160,0.16)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.stroke(); ctx.restore();
        }
        ctx.restore();
      }
      // floor display above doors
      const fx = toS(doorX0 + DOORW / 2), fy = toY(170);
      ctx.fillStyle = '#07090d';
      ctx.beginPath(); ctx.roundRect(fx - 105 * cam.z, fy - 42 * cam.z, 210 * cam.z, 74 * cam.z, 10); ctx.fill();
      ctx.strokeStyle = '#2a313c'; ctx.lineWidth = 3 * cam.z; ctx.stroke();
      const fl = R.floorNum != null ? R.floorNum : 13;
      ctx.fillStyle = '#ff2e2e';
      ctx.shadowColor = '#ff2e2e'; ctx.shadowBlur = 24 * R.flick;
      ctx.font = `bold ${Math.round(56 * cam.z + 6)}px Arial`; ctx.textAlign = 'center';
      const flick = R.displayGlitch > 0.01 && (t * 30 | 0) % 3 === 0 ? '13' : String(fl);
      ctx.fillText(flick, fx, fy + 20 * cam.z);
      ctx.shadowBlur = 0;
    }

    // mirror (right wall)
    const mCx = carR - 280, mTop = toY(250), mBot = toY(250 + MIRROR_H * (FLOOR - 560 > 0 ? 1 : 1));
    const mX0 = toS(mCx - MIRROR_W / 2), mX1 = toS(mCx + MIRROR_W / 2);
    const mY0 = toY(240), mY1 = toY(240 + MIRROR_H);
    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(mX0 - 10, mY0 - 10, mX1 - mX0 + 20, mY1 - mY0 + 20);
    ctx.save();
    ctx.beginPath(); ctx.rect(mX0, mY0, mX1 - mX0, mY1 - mY0); ctx.clip();
    const mg = ctx.createLinearGradient(mX0, mY0, mX1, mY1);
    mg.addColorStop(0, '#232a33'); mg.addColorStop(0.5, '#2d3540'); mg.addColorStop(1, '#1c222b');
    ctx.fillStyle = mg; ctx.fillRect(mX0, mY0, mX1 - mX0, mY1 - mY0);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(mX0, mY1); ctx.lineTo(mX0 + (mX1 - mX0) * 0.3, mY0); ctx.lineTo(mX0 + (mX1 - mX0) * 0.5, mY0); ctx.lineTo(mX0 + (mX1 - mX0) * 0.2, mY1); ctx.fill();
    // reflection
    const ref = R.mirror;
    if (ref && ref.alpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = ref.alpha;
      ctx.translate(mX0 + (mX1 - mX0) * 0.52, 0);
      ctx.scale(-1, 1);
      drawStick(ctx, { x: 0, y: mY1 + 6 * cam.z, h: 300 * (mY1 - mY0) / 460, pose: ref.pose, visible: 1 }, ref.pal, t - (ref.lag || 0), 5.5);
      ctx.restore();
    }
    // crack
    if (R.mirrorCrack > 0.01) {
      ctx.save(); ctx.globalAlpha = R.mirrorCrack;
      ctx.strokeStyle = 'rgba(220,228,240,0.75)'; ctx.lineWidth = 2.2;
      const rr = mulberry32(99);
      const cxr = mX0 + (mX1 - mX0) * 0.4, cyr = mY0 + (mY1 - mY0) * 0.42;
      for (let i = 0; i < 9; i++) {
        const a = rr() * TAU, len = 30 + rr() * 130;
        ctx.beginPath(); ctx.moveTo(cxr, cyr);
        ctx.quadraticCurveTo(cxr + Math.cos(a) * len * 0.5 + (rr() - 0.5) * 30, cyr + Math.sin(a) * len * 0.5, cxr + Math.cos(a) * len, cyr + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = '#3a4250'; ctx.lineWidth = 7 * cam.z;
    ctx.strokeRect(mX0, mY0, mX1 - mX0, mY1 - mY0);

    // button panel (right wall, near front)
    const pX = toS(carR - 90), pTop = toY(300), pBot = toY(730);
    const pW = 120 * cam.z;
    ctx.fillStyle = '#0a0d12';
    ctx.beginPath(); ctx.roundRect(pX - pW / 2, pTop, pW, pBot - pTop, 10); ctx.fill();
    ctx.strokeStyle = '#39414e'; ctx.lineWidth = 3 * cam.z; ctx.stroke();
    // countdown display at panel top
    if (R.countdown != null) {
      const cd = Math.max(0, Math.ceil(R.countdown));
      const low = cd <= 10 && (t % 0.8) < 0.4;
      ctx.fillStyle = low ? '#ff4040' : '#ff5c33';
      ctx.shadowColor = '#ff3020'; ctx.shadowBlur = low ? 22 : 12;
      ctx.font = `bold ${Math.round(30 * cam.z + 4)}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('0:' + String(cd).padStart(2, '0'), pX, pTop + 38 * cam.z);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#232a34'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pX - pW / 2 + 8, pTop + 52 * cam.z); ctx.lineTo(pX + pW / 2 - 8, pTop + 52 * cam.z); ctx.stroke();
    }
    // buttons: 13 down to 1, two columns
    const btns = [];
    for (let f = 13; f >= 1; f--) {
      const idx = 13 - f;
      const col = idx % 2, row = Math.floor(idx / 2);
      btns.push({ f, x: pX + (col === 0 ? -pW * 0.22 : pW * 0.22), y: pTop + (72 + row * 46) * cam.z });
    }
    for (const b of btns) {
      const isLit = R.pressedBtn === b.f;
      const r = 15 * cam.z;
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU);
      if (b.f === 13) {
        ctx.fillStyle = '#1a0708';
        ctx.shadowColor = '#ff2e2e'; ctx.shadowBlur = 6;
        ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = '#571114'; ctx.lineWidth = 2.4 * cam.z; ctx.stroke();
        ctx.strokeStyle = '#7c1a1e'; ctx.lineWidth = 1.6 * cam.z;
        ctx.beginPath(); ctx.moveTo(b.x - r * 0.7, b.y - r * 0.7); ctx.lineTo(b.x + r * 0.7, b.y + r * 0.7); ctx.stroke();
      } else {
        ctx.fillStyle = isLit ? '#ffb199' : '#1c222b';
        if (isLit) { ctx.shadowColor = '#ff6a4a'; ctx.shadowBlur = 18; }
        ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = isLit ? '#ffd3c4' : '#39414e'; ctx.lineWidth = 2.2 * cam.z; ctx.stroke();
        if (isLit) {
          ctx.fillStyle = '#fff1ea'; ctx.font = `bold ${Math.round(14 * cam.z + 3)}px Arial`; ctx.textAlign = 'center';
          ctx.fillText(String(b.f), b.x, b.y + 5 * cam.z);
        }
      }
    }

    // ceiling light
    {
      const lx0 = toS(CARCX - 150), lx1 = toS(CARCX + 150), ly = toY(158);
      ctx.save();
      ctx.globalAlpha = clamp(R.flick, 0, 1);
      ctx.fillStyle = '#fff3d6';
      ctx.shadowColor = '#ffedb0'; ctx.shadowBlur = 50 * cam.z * R.flick;
      ctx.beginPath(); ctx.roundRect(lx0, ly, lx1 - lx0, 15 * cam.z, 7); ctx.fill();
      ctx.restore();
      // light cone
      const cone = ctx.createLinearGradient(0, ly, 0, floorY);
      cone.addColorStop(0, `rgba(255,240,205,${0.13 * R.flick})`);
      cone.addColorStop(1, 'rgba(255,240,205,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx0, ly); ctx.lineTo(lx1, ly);
      ctx.lineTo(toS(CARCX + 420), floorY); ctx.lineTo(toS(CARCX - 420), floorY);
      ctx.fill();
    }

    // characters
    const order = ['hall', 'shadow', 'you', 'next'];
    for (const name of order) {
      const c = S._chars[name];
      if (!c) continue;
      let pal = PAL[name] || PAL.you;
      if (c.dark > 0.01) {
        pal = {
          line: blendHex(pal.line, '#05070b', c.dark), face: c.dark > 0.6 ? 'none' : pal.face,
          eyes: c.dark > 0.6 ? '#f4f6ff' : null, shadow: c.dark > 0.6 ? '#54688a' : null, blur: 28,
        };
      }
      const st = {
        x: toS(c.x), y: toY(c.y || FLOOR), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.x - c.x0, speed: (c.speed || 0) * cam.z,
      };
      drawStick(ctx, st, pal, t, name.length * 7.3);
      if (name === 'you') R.youInfo = st;
    }
    return { toS, toY, doorX0, doorX1, carL, carR };
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = { flick: 0.82 + 0.18 * Math.sin(t * 7.7) * Math.sin(t * 2.9), doorOpen: 0, descend: 0, hallLit: 0, hallFig: 0, lobby: 0, mirrorCrack: 0, displayGlitch: 0, pressedBtn: stepVal(S.pressedBtn, t, 0) };
    // camera
    let cam = { cx: CARCX, z: 1 };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z };
    }
    R.cam = cam;
    // fx
    let shake = 0, flash = 0, dark = 0, strobe = 0, glitch = 0, freezeAll = 0, iris = 0, irisSign = 1;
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
      if (f.type === 'doorOpen') {
        const open = easeIO(clamp((t - f.t) / (f.slide || 0.6), 0, 1)) * clamp((f.t + (f.d || 1) - t) / (f.snap ? 0.05 : 1.2), 0, 1);
        R.doorOpen = Math.max(R.doorOpen, open);
      }
      if (f.type === 'flicker') R.flick = Math.min(R.flick, 0.22 + 0.78 * Math.abs(Math.sin(t * 30)));
      if (f.type === 'mirrorCrack') R.mirrorCrack = Math.max(R.mirrorCrack, 1);
      if (f.type === 'displayGlitch') R.displayGlitch = Math.max(R.displayGlitch, 1);
      if (f.type === 'iris') { iris = Math.max(iris, easeIO(p)); irisSign = f.close ? -1 : 1; }
    }
    R.strobe = strobe;
    // state kfs
    R.floorNum = kfVal(S.floor, t, 13);
    R.carW = kfVal(S.carW, t, 1250);
    R.countdown = S.countdown && t >= S.countdown[0][0] ? kfValLin(S.countdown, t, null) : null;
    R.descend = kfVal(S.desc, t, 0);
    R.hallLit = stepVal(S.hallLit, t, 0);
    R.lobby = stepVal(S.lobby, t, 0);
    // mirror state
    const mode = stepVal(S.mirror, t, 'normal');
    const lag = kfValLin(S.mirrorLag, t, 0);
    let ref = null;
    const youCh = S.chars.you;
    if (mode === 'normal') ref = { pose: poseAt(youCh.kfs, t), pal: PAL.mirror, alpha: 0.8 };
    else if (mode === 'lag') ref = { pose: poseAt(youCh.kfs, t - lag), pal: PAL.mirror, alpha: 0.8, lag: 0 };
    else if (mode === 'stop') ref = { pose: P.stare, pal: PAL.mirror, alpha: 0.85 };
    else if (mode === 'shadow') ref = { pose: poseAt(S.chars.shadow.kfs, t), pal: PAL.shadow, alpha: 1 };
    else if (mode === 'gone') ref = null;
    R.mirror = ref ? { ...ref, lag: 0 } : { pose: P.idle, pal: PAL.mirror, alpha: 0 };

    // intercom state
    for (const v of S.intercom || []) {
      if (t >= v.t && t < v.t + v.d) { R.intercom = 1; R.intercomLine = v; break; }
    }

    // characters
    const chars = {};
    for (const name of ['you', 'shadow', 'hall', 'next']) {
      const c = S.chars[name];
      if (!c) continue;
      const pose = poseAt(c.kfs, t);
      const x = kfValLin(c.xk, t, c.x);
      const visible = kfVal(c.vis, t, c.visible != null ? c.visible : 1);
      const alpha = kfVal(c.al, t, 1);
      let speed = 0;
      if (c.xk && c.xk.length > 1) {
        const xa = kfValLin(c.xk, t - 0.15, c.x), xb = kfValLin(c.xk, t + 0.15, c.x);
        speed = (xb - xa) / 0.3;
      }
      const x0 = c.xk && c.xk.length ? c.xk[0][1] : c.x;
      chars[name] = { x, x0, speed, y: c.y, h: c.h, visible, alpha, pose };
    }
    if (S.youDarkAt && t >= S.youDarkAt) {
      chars.you.dark = clamp((t - S.youDarkAt) / 9, 0, 1);
    }
    if (S.hallFigPoseAt) {
      const hp = poseAt(S.hallFigPoseAt, t);
      if (hp) R.hallFigPose = hp;
    }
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

    // shrink bands (car getting smaller)
    const band = clamp((1250 - R.carW) * 1.15 * cam.z, 0, W / 2 - 80);
    if (band > 2) {
      for (const side of [0, 1]) {
        const g = side === 0 ? ctx.createLinearGradient(0, 0, band, 0) : ctx.createLinearGradient(W, 0, W - band, 0);
        g.addColorStop(0, 'rgba(2,3,6,0.97)'); g.addColorStop(0.75, 'rgba(2,3,6,0.82)'); g.addColorStop(1, 'rgba(2,3,6,0)');
        ctx.fillStyle = g;
        ctx.fillRect(side === 0 ? 0 : W - band, 0, band, H);
      }
    }

    // darkness: keep floor display + mirror eyes glowing
    if (dark > 0.01) {
      ctx.fillStyle = `rgba(2,3,6,${dark})`;
      ctx.fillRect(0, 0, W, H);
      // floor display glow
      {
        const cw = R.carW;
        const dX = (CARCX - cw / 2 + 30 + DOORW / 2 - cam.cx) * cam.z + W / 2;
        const dY = (170 - 560) * cam.z + H / 2 + 40;
        const g = ctx.createRadialGradient(dX, dY, 2, dX, dY, 130 * cam.z);
        g.addColorStop(0, `rgba(255,46,46,${0.4 * dark})`); g.addColorStop(1, 'rgba(255,46,46,0)');
        ctx.fillStyle = g;
        ctx.fillRect(dX - 160 * cam.z, dY - 160 * cam.z, 320 * cam.z, 320 * cam.z);
      }
      // shadow eyes glowing through the black
      const shc = S._chars.shadow;
      if (shc && shc.visible > 0.1) {
        const sx = (shc.x - cam.cx) * cam.z + W / 2;
        const sy = (FLOOR - 560) * cam.z + H / 2 + 40 - (shc.h || 290) * cam.z * 0.97;
        ctx.save();
        ctx.globalAlpha = (0.55 + 0.45 * Math.sin(t * 2.4)) * dark;
        ctx.fillStyle = '#f4f6ff';
        ctx.shadowColor = '#f4f6ff'; ctx.shadowBlur = 24;
        ctx.beginPath(); ctx.arc(sx - 12 * cam.z, sy, 4.4 * cam.z, 0, TAU); ctx.arc(sx + 12 * cam.z, sy, 4.4 * cam.z, 0, TAU); ctx.fill();
        ctx.restore();
      }
      if (R.mirror && R.mirror.pal.eyes && mode === 'shadow') {
        const mCx = CARCX + R.carW / 2 - 280;
        const mx = (mCx - cam.cx) * cam.z + W / 2;
        const my = (560 - 240 - 300) * cam.z + H / 2 + 40;
        ctx.save();
        ctx.globalAlpha = (0.5 + 0.5 * Math.sin(t * 2.2)) * dark;
        ctx.fillStyle = '#f4f6ff';
        ctx.shadowColor = '#f4f6ff'; ctx.shadowBlur = 26;
        ctx.beginPath(); ctx.arc(mx - 14 * cam.z, my, 4.6 * cam.z, 0, TAU); ctx.arc(mx + 14 * cam.z, my, 4.6 * cam.z, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    if (strobe > 0.01) {
      ctx.fillStyle = Math.sin(t * 30) > 0 ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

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
      ctx.fillStyle = 'rgba(3,4,7,0.96)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d93434'; ctx.font = 'bold 30px Arial';
      ctx.fillText('THE 13TH FLOOR', W / 2, H / 2 - 70);
      ctx.fillStyle = '#ece7d8'; ctx.font = 'bold 92px Arial';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 24;
      ctx.fillText(c.txt, W / 2, H / 2 + 40);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#777168'; ctx.font = '24px Arial';
      ctx.fillText(c.sub || '', W / 2, H / 2 + 110);
      ctx.restore();
    }

    // iris (eyes opening / closing)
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
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  const API = { renderFrame, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.__FILM13 = API;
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
