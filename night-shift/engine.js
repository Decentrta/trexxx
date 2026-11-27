// THE NIGHT SHIFT — a ~6:00 no-dialogue stickman film. Subway-station liminal horror.
// One continuous cross-section: the night booth (desk, CRT training video, binder,
// phone), the empty platform (yellow line, benches, pillars, STATION 14 sign), the
// track bed and tunnel (the 2:00 AM train), the maintenance stairs up to the M3
// hallway (pipes, caged bulbs, mop bucket, the Janitor), the elevator — and below
// it, the basement cavern: rails, and every guard who ever worked here, facing the
// wall. The Manager steps out at the end. Cold fluorescent dread.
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

  const FLOOR = 880, CEIL = 240, WORLD0 = 200, WORLD1 = 3300;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle', 'noNo'];
  const P = {
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    sit: { lean: 0.06, headTilt: 0.02, headTurn: 0.1, crouch: 0.43, Ls: -8, Le: 14, Rs: 8, Re: 14, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    walkBack: { lean: -0.02, headTilt: 0, headTurn: -0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    creep: { lean: 0.12, headTilt: 0.14, headTurn: 0.15, crouch: 0.14, Ls: -14, Le: 18, Rs: 14, Re: 18, Lh: -6, Lk: 8, Rh: 6, Rk: -8, phase: 1, cycle: 5.5 },
    down: { lean: 0.13, headTilt: 0.5, headTurn: 0, crouch: 0.08, Ls: 4, Le: 6, Rs: -4, Re: 6, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    hide: { lean: 0.1, headTilt: 0.35, headTurn: 0.2, crouch: 0.97, Ls: 20, Le: 55, Rs: 28, Re: 50, Lh: 10, Lk: -18, Rh: -8, Rk: 16, phase: 0, cycle: 0 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach: { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    reachL: { lean: 0.12, headTilt: 0.04, headTurn: -0.3, crouch: 0, Ls: -84, Le: 6, Rs: -8, Re: 8, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press: { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    sign: { lean: 0.15, headTilt: 0.18, headTurn: 0.15, crouch: 0.12, Ls: -14, Le: 18, Rs: 70, Re: -30, Lh: -8, Lk: 10, Rh: 8, Rk: -10, phase: 0, cycle: 0 },
    mop: { lean: 0.06, headTilt: 0.05, headTurn: 0.2, crouch: 0.06, Ls: 30, Le: -14, Rs: 44, Re: -16, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    stare: { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    frozen: { lean: 0.2, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 28, Le: -92, Rs: 34, Re: -98, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
    tiltHead: { lean: 0, headTilt: 0.62, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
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
    if (st.acc && st.acc.includes('suit')) {
      ctx.fillStyle = pal.line;
      ctx.globalAlpha *= 0.9;
      ctx.beginPath();
      ctx.moveTo(-shW - 3 * s, neckY + 4 * s);
      ctx.lineTo(shW + 3 * s, neckY + 4 * s);
      ctx.lineTo(shW * 0.55 + 9 * s, hipY + 140 * s);
      ctx.lineTo(-shW * 0.55 - 9 * s, hipY + 140 * s);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha /= 0.9;
      ctx.fillStyle = '#7a2a2a';
      ctx.beginPath();
      ctx.moveTo(-4 * s, neckY + 8 * s); ctx.lineTo(4 * s, neckY + 8 * s);
      ctx.lineTo(0, neckY + 52 * s); ctx.closePath(); ctx.fill();
    }
    if (st.acc && st.acc.includes('badge')) {
      ctx.fillStyle = pal.badge || '#6a7a5a';
      ctx.fillRect(6 * s, neckY + 30 * s, 13 * s, 9 * s);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(6 * s, neckY + 30 * s, 13 * s, 9 * s);
    }
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    if (st.acc && st.acc.includes('mop')) {
      const mx = handR[0], my = handR[1];
      ctx.strokeStyle = pal.tool || '#8a7a5a'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 52 * s, -6 * s); ctx.stroke();
      ctx.fillStyle = '#9a9184';
      ctx.beginPath(); ctx.ellipse(mx + 58 * s, -2 * s, 20 * s, 7 * s, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7d766c'; ctx.lineWidth = 2 * s;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath(); ctx.moveTo(mx + 58 * s + k * 7 * s, -4 * s); ctx.lineTo(mx + 58 * s + k * 8 * s, 6 * s); ctx.stroke();
      }
    }
    if (st.acc && st.acc.includes('torch')) {
      const tx = handR[0], ty = handR[1];
      const ta = st.torchA != null ? st.torchA : 0;
      ctx.save();
      ctx.translate(tx, ty); ctx.rotate(0.06);
      ctx.fillStyle = '#20242a';
      ctx.fillRect(-6 * s, -7 * s, 26 * s, 14 * s);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(20 * s, -9 * s, 7 * s, 18 * s);
      if (ta > 0.02) {
        ctx.fillStyle = `rgba(250,240,205,${0.42 * ta})`;
        ctx.beginPath();
        ctx.moveTo(27 * s, 0);
        ctx.lineTo(700 * s, -180 * s); ctx.lineTo(700 * s, 110 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,248,222,${0.36 * ta})`;
        ctx.beginPath();
        ctx.moveTo(27 * s, 0);
        ctx.lineTo(700 * s, -95 * s); ctx.lineTo(700 * s, 55 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,250,230,${0.44 * ta})`;
        ctx.beginPath();
        ctx.ellipse(560 * s, -6 * s, 260 * s, 80 * s, 0, 0, TAU); ctx.fill();
        const pl = ctx.createRadialGradient(700 * s, 10 * s, 4, 700 * s, 10 * s, 240 * s);
        pl.addColorStop(0, `rgba(255,248,222,${0.4 * ta})`);
        pl.addColorStop(1, 'rgba(255,248,222,0)');
        ctx.fillStyle = pl;
        ctx.beginPath(); ctx.ellipse(700 * s, 14 * s, 300 * s, 42 * s, 0, 0, TAU); ctx.fill();
        const gl = ctx.createRadialGradient(30 * s, 0, 2, 30 * s, 0, 80 * s);
        gl.addColorStop(0, `rgba(255,246,214,${0.85 * ta})`);
        gl.addColorStop(1, 'rgba(255,246,214,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(-60 * s, -90 * s, 180 * s, 180 * s);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(pose.headTurn * 24 * s, headY);
    ctx.rotate(pose.headTilt * 0.8 + pose.headTurn * 0.06);
    ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, 0, 32 * s, 0, TAU); ctx.fill();
    if (st.acc && st.acc.includes('cap')) {
      ctx.beginPath(); ctx.arc(0, -5 * s, 33 * s, Math.PI * 1.01, Math.PI * 1.99); ctx.fill();
      ctx.fillRect(4 * s, -15 * s, 36 * s, 7 * s);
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
      const big = st.smile > 0.9;
      ctx.beginPath(); ctx.arc(0, 7 * s, (big ? 17 : 14) * s, big ? 0.12 * Math.PI : 0.25 * Math.PI, big ? 0.88 * Math.PI : 0.75 * Math.PI); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return { handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]], head: [x + pose.headTurn * 24 * s, y + headY] };
  }

  const PAL = {
    guard: { line: '#e6e2d8', face: 'white', badge: '#7a8a5f' },
    shadow: { line: '#0e1118', face: 'black', eyes: '#42525f', shadow: '#101a24', blur: 26 },
    janitor: { line: '#3d443c', face: 'black', tool: '#8a7a5a', shadow: '#0a0d0a', blur: 22 },
    manager: { line: '#d9d5cb', face: 'white', eyes: '#d8caa0', shadow: '#20242a', blur: 18 },
  };

  function drawRoom(ctx, x0, x1, ceilY, floorY, cam, tone, tone2) {
    const g = ctx.createLinearGradient(0, ceilY, 0, floorY);
    g.addColorStop(0, tone);
    g.addColorStop(1, tone2);
    ctx.fillStyle = g;
    ctx.fillRect(x0, ceilY, x1 - x0, floorY - ceilY);
    ctx.fillStyle = '#0b0d0f';
    ctx.fillRect(x0, floorY - 16 * cam.z, x1 - x0, 16 * cam.z);
    ctx.strokeStyle = '#0e1013'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, ceilY + 6 * cam.z); ctx.lineTo(x1, ceilY + 6 * cam.z); ctx.stroke();
  }

  function drawFluor(ctx, sx, sy, halfW, cam, on, flick, tint) {
    ctx.strokeStyle = '#20242a'; ctx.lineWidth = 3 * cam.z;
    ctx.beginPath(); ctx.moveTo(sx - halfW * 0.4, sy - 26 * cam.z); ctx.lineTo(sx - halfW * 0.4, sy); ctx.moveTo(sx + halfW * 0.4, sy - 26 * cam.z); ctx.lineTo(sx + halfW * 0.4, sy); ctx.stroke();
    ctx.fillStyle = '#262b30';
    ctx.fillRect(sx - halfW, sy - 8 * cam.z, halfW * 2, 10 * cam.z);
    const a = on * (0.55 + 0.45 * flick);
    ctx.fillStyle = `rgba(${tint},${0.85 * a})`;
    ctx.fillRect(sx - halfW + 4 * cam.z, sy + 2 * cam.z, halfW * 2 - 8 * cam.z, 6 * cam.z);
    if (a > 0.04) {
      const gl = ctx.createRadialGradient(sx, sy + 20 * cam.z, 10, sx, sy + 20 * cam.z, 300 * cam.z);
      gl.addColorStop(0, `rgba(${tint},${0.22 * a})`);
      gl.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = gl;
      ctx.fillRect(sx - 310 * cam.z, sy - 280 * cam.z, 620 * cam.z, 620 * cam.z);
    }
  }

  function drawElevator(ctx, hx, floorY, cam, open, R, t) {
    const fw = 210 * cam.z, fh = toY2(400, floorY, cam);
    ctx.fillStyle = '#181b1f';
    ctx.fillRect(hx - fw / 2 - 16 * cam.z, floorY - fh - 22 * cam.z, fw + 32 * cam.z, fh + 22 * cam.z);
    ctx.strokeStyle = '#2a2f36'; ctx.lineWidth = 4 * cam.z;
    ctx.strokeRect(hx - fw / 2 - 16 * cam.z, floorY - fh - 22 * cam.z, fw + 32 * cam.z, fh + 22 * cam.z);
    if (open > 0.01) {
      ctx.fillStyle = '#04050a';
      ctx.fillRect(hx - fw / 2, floorY - fh, fw, fh);
    }
    const half = fw / 2, slide = open * half;
    ctx.fillStyle = '#3a3f46';
    ctx.fillRect(hx - half, floorY - fh, half - slide, fh);
    ctx.fillRect(hx + slide, floorY - fh, half - slide, fh);
    ctx.strokeStyle = '#20242a'; ctx.lineWidth = 3 * cam.z;
    ctx.strokeRect(hx - half, floorY - fh, half - slide, fh);
    ctx.strokeRect(hx + slide, floorY - fh, half - slide, fh);
    ctx.beginPath(); ctx.moveTo(hx + slide - 3 * cam.z, floorY - fh); ctx.lineTo(hx + slide - 3 * cam.z, floorY); ctx.stroke();
    ctx.fillStyle = '#14171b';
    ctx.fillRect(hx + half + 26 * cam.z, floorY - fh * 0.58, 20 * cam.z, 48 * cam.z);
    ctx.fillStyle = '#c9a22a';
    ctx.beginPath(); ctx.arc(hx + half + 36 * cam.z, floorY - fh * 0.58 + 14 * cam.z, 5 * cam.z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1e23';
    ctx.fillRect(hx - 48 * cam.z, floorY - fh - 58 * cam.z, 96 * cam.z, 32 * cam.z);
    ctx.strokeStyle = '#2a2f36'; ctx.lineWidth = 2; ctx.strokeRect(hx - 48 * cam.z, floorY - fh - 58 * cam.z, 96 * cam.z, 32 * cam.z);
  }
  function toY2(wy, floorY, cam) { return floorY - (FLOOR - wy) * cam.z; }

  function drawTie(ctx, sx, sy, cam, rot, flat, sc) {
    const z = (sc || cam.z);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    if (flat) ctx.scale(1.7, 0.6);
    ctx.fillStyle = '#7a2a2a';
    ctx.fillRect(-4 * z, -6 * z, 8 * z, 5 * z);
    ctx.beginPath();
    ctx.moveTo(-5 * z, -1 * z); ctx.lineTo(5 * z, -1 * z);
    ctx.lineTo(2.5 * z, 20 * z); ctx.lineTo(0, 24 * z); ctx.lineTo(-2.5 * z, 20 * z);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawGuardFigure(ctx, sx, floorY, k, alpha, col) {
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = 9 * k; ctx.lineCap = 'round';
    const hip = floorY - 150 * k, neck = floorY - 268 * k;
    ctx.beginPath();
    ctx.moveTo(sx - 10 * k, hip); ctx.lineTo(sx - 11 * k, floorY - 4 * k);
    ctx.moveTo(sx + 10 * k, hip); ctx.lineTo(sx + 11 * k, floorY - 4 * k);
    ctx.moveTo(sx, hip); ctx.lineTo(sx, neck);
    ctx.moveTo(sx - 16 * k, neck + 8 * k); ctx.lineTo(sx - 14 * k, hip + 26 * k);
    ctx.moveTo(sx + 16 * k, neck + 8 * k); ctx.lineTo(sx + 14 * k, hip + 26 * k);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(sx, floorY - 300 * k, 27 * k, 0, TAU); ctx.fill();
    ctx.globalAlpha /= alpha;
  }

  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    const toS = wx => (wx - cam.cx) * cam.z + W / 2;
    const toY = wy => (wy - 560) * cam.z + H / 2 + 40;
    const floorY = toY(FLOOR), ceilY = toY(CEIL);
    const rnd = mulberry32(Math.floor(t * 30) * 77 + 5);

    ctx.fillStyle = '#030407'; ctx.fillRect(0, 0, W, H);
    const xL = toS(WORLD0), xR = toS(WORLD1);

    // lower wall: booth + platform + tunnel throat
    drawRoom(ctx, xL, toS(1450), ceilY, floorY, cam, '#181d19', '#20261f');
    // tile pattern on the platform wall
    {
      ctx.strokeStyle = 'rgba(210,225,215,0.045)'; ctx.lineWidth = 1.5;
      const t0 = toS(620), t1 = toS(1240);
      for (let wx = 640; wx < 1240; wx += 62) {
        const sx = toS(wx); if (sx < t0 - 20 || sx > t1 + 20) continue;
        ctx.beginPath(); ctx.moveTo(sx, ceilY + 20 * cam.z); ctx.lineTo(sx, floorY - 16 * cam.z); ctx.stroke();
      }
      for (let wy = 320; wy < 880; wy += 92) {
        const sy = toY(wy); if (sy < ceilY || sy > floorY) continue;
        ctx.beginPath(); ctx.moveTo(Math.max(t0, 0), sy); ctx.lineTo(Math.min(t1, W), sy); ctx.stroke();
      }
    }
    // under-hallway void + upper hallway wall (1710-2520 at floor 776)
    {
      const u0 = toS(1450), u1 = toS(2520);
      ctx.fillStyle = '#05060a';
      ctx.fillRect(u0, floorY - 16 * cam.z, u1 - u0, H - floorY);
      const uf = toY(776);
      drawRoom(ctx, toS(1710), toS(2520), ceilY, uf, cam, '#1d211c', '#252b22');
      // pipes along the M3 hallway
      ctx.strokeStyle = '#2c3128'; ctx.lineWidth = 9 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(1730), toY(330)); ctx.lineTo(toS(2510), toY(330)); ctx.stroke();
      ctx.strokeStyle = '#242922'; ctx.lineWidth = 5 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(1730), toY(306)); ctx.lineTo(toS(2510), toY(306)); ctx.stroke();
      for (const px of [1820, 2080, 2340]) {
        ctx.strokeStyle = '#2c3128'; ctx.lineWidth = 6 * cam.z;
        ctx.beginPath(); ctx.moveTo(toS(px), toY(300)); ctx.lineTo(toS(px), toY(344)); ctx.stroke();
      }
      // M3 plate
      ctx.fillStyle = '#2a3028';
      ctx.fillRect(toS(1780), toY(410), 74 * cam.z, 40 * cam.z);
      ctx.strokeStyle = '#3a4234'; ctx.lineWidth = 2; ctx.strokeRect(toS(1780), toY(410), 74 * cam.z, 40 * cam.z);
      ctx.fillStyle = '#9fb08e'; ctx.font = `bold ${Math.max(9, 22 * cam.z)}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('M3', toS(1817), toY(438));
      // caged bulbs
      for (const bx of [1950, 2250]) {
        const sx = toS(bx), sy = toY(372);
        ctx.strokeStyle = '#2a2f28'; ctx.lineWidth = 3 * cam.z;
        ctx.beginPath(); ctx.moveTo(sx, toY(344)); ctx.lineTo(sx, sy - 10 * cam.z); ctx.stroke();
        ctx.fillStyle = `rgba(220,190,130,${0.75 * R.flick})`;
        ctx.beginPath(); ctx.arc(sx, sy, 7 * cam.z, 0, TAU); ctx.fill();
        const gl = ctx.createRadialGradient(sx, sy, 2, sx, sy, 130 * cam.z);
        gl.addColorStop(0, `rgba(220,190,130,${0.2 * R.flick})`);
        gl.addColorStop(1, 'rgba(220,190,130,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(sx - 140 * cam.z, sy - 140 * cam.z, 280 * cam.z, 280 * cam.z);
      }
      // mop bucket
      {
        const bx = toS(2150);
        ctx.fillStyle = '#2e3330';
        ctx.fillRect(bx - 24 * cam.z, uf - 34 * cam.z, 48 * cam.z, 34 * cam.z);
        ctx.fillStyle = '#1c201d';
        ctx.fillRect(bx - 24 * cam.z, uf - 34 * cam.z, 48 * cam.z, 8 * cam.z);
        ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 4 * cam.z;
        ctx.beginPath(); ctx.moveTo(bx + 18 * cam.z, uf - 30 * cam.z); ctx.lineTo(bx + 44 * cam.z, uf - 120 * cam.z); ctx.stroke();
      }
      // wet streak the janitor leaves
      ctx.fillStyle = 'rgba(40,50,44,0.5)';
      ctx.fillRect(toS(2200), uf - 3, toS(2440) - toS(2200), 5 * cam.z);
    }

    // ── booth (200-620) ──
    {
      // poster
      ctx.fillStyle = '#252b26';
      ctx.fillRect(toS(300), toY(430), 84 * cam.z, 108 * cam.z);
      ctx.strokeStyle = '#333b34'; ctx.lineWidth = 2; ctx.strokeRect(toS(300), toY(430), 84 * cam.z, 108 * cam.z);
      ctx.fillStyle = 'rgba(160,175,160,0.5)';
      for (let k = 0; k < 5; k++) ctx.fillRect(toS(312), toY(452) + k * 16 * cam.z, 60 * cam.z, 3.4 * cam.z);
      // the booth door — visible frame + sliding panel (world x 610-672, 2m tall)
      {
        const dL = 610, dR = 672, dTop = 520;
        const open = R.boothDoor;
        const ox0 = toS(dL), ox1 = toS(dR), oy0 = toY(dTop), oy1 = floorY;
        ctx.fillStyle = open > 0.02 ? '#0a0d0f' : '#0d1012';
        ctx.fillRect(ox0, oy0, ox1 - ox0, oy1 - oy0);
        const pw = ox1 - ox0, slide = open * (pw + 6 * cam.z);
        ctx.fillStyle = '#39413b';
        ctx.fillRect(ox0 + slide, oy0, pw, oy1 - oy0);
        ctx.strokeStyle = '#20261f'; ctx.lineWidth = 3 * cam.z;
        ctx.strokeRect(ox0 + slide, oy0, pw, oy1 - oy0);
        ctx.fillStyle = '#151a17';
        ctx.fillRect(ox0 + slide + pw * 0.3, oy0 + 26 * cam.z, pw * 0.4, 52 * cam.z);
        ctx.strokeStyle = '#2c332d'; ctx.lineWidth = 2;
        ctx.strokeRect(ox0 + slide + pw * 0.3, oy0 + 26 * cam.z, pw * 0.4, 52 * cam.z);
        ctx.strokeStyle = '#4a524a'; ctx.lineWidth = 5 * cam.z;
        ctx.beginPath(); ctx.moveTo(ox0 + slide + 8 * cam.z, oy1 - 60 * cam.z); ctx.lineTo(ox0 + slide + pw - 8 * cam.z, oy1 - 60 * cam.z); ctx.stroke();
        ctx.strokeStyle = '#2e3531'; ctx.lineWidth = 6 * cam.z;
        ctx.beginPath(); ctx.moveTo(ox0 - 3 * cam.z, oy0 - 6 * cam.z); ctx.lineTo(ox0 - 3 * cam.z, oy1); ctx.moveTo(ox1 + 3 * cam.z, oy0 - 6 * cam.z); ctx.lineTo(ox1 + 3 * cam.z, oy1); ctx.stroke();
        ctx.fillStyle = '#2e3531';
        ctx.fillRect(ox0 - 6 * cam.z, oy0 - 10 * cam.z, ox1 - ox0 + 12 * cam.z, 10 * cam.z);
        if (open > 0.02) {
          ctx.fillStyle = `rgba(201,162,39,${0.25 * open})`;
          ctx.fillRect(ox0, oy1 - 4 * cam.z, ox1 - ox0, 4 * cam.z);
        }
      }
      // analog clock
      {
        const kx = toS(430), ky = toY(320), kr = 40 * cam.z;
        ctx.fillStyle = '#c9c4b6';
        ctx.beginPath(); ctx.arc(kx, ky, kr, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#14171a'; ctx.lineWidth = 5 * cam.z; ctx.stroke();
        const mins = R.clock;
        const mm = mins % 60, hh = (mins / 60) % 12;
        const ha = (hh / 12) * TAU - Math.PI / 2, ma = (mm / 60) * TAU - Math.PI / 2;
        ctx.strokeStyle = '#14171a'; ctx.lineCap = 'round';
        ctx.lineWidth = 4.4 * cam.z;
        ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(ha) * kr * 0.5, ky + Math.sin(ha) * kr * 0.5); ctx.stroke();
        ctx.lineWidth = 3 * cam.z;
        ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(ma) * kr * 0.76, ky + Math.sin(ma) * kr * 0.76); ctx.stroke();
      }
      // filing cabinet
      ctx.fillStyle = '#262c2a';
      ctx.fillRect(toS(210), toY(560), 66 * cam.z, floorY - toY(560));
      ctx.strokeStyle = '#181d1b'; ctx.lineWidth = 2.4; ctx.strokeRect(toS(210), toY(560), 66 * cam.z, floorY - toY(560));
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.moveTo(toS(214), toY(560) + (k + 1) * (floorY - toY(560)) / 4); ctx.lineTo(toS(272), toY(560) + (k + 1) * (floorY - toY(560)) / 4); ctx.stroke();
        ctx.fillStyle = '#3a423e';
        ctx.fillRect(toS(232), toY(560) + (k + 0.5) * (floorY - toY(560)) / 4 - 2, 20 * cam.z, 4 * cam.z);
      }
      // hanging fluorescent
      drawFluor(ctx, toS(430), toY(330), 88 * cam.z, cam, 1, R.flick, '216,232,205');
      // desk
      {
        const d0 = toS(380), d1 = toS(600), dy = toY(660);
        ctx.fillStyle = '#2e3531';
        ctx.fillRect(d0, dy, d1 - d0, 16 * cam.z);
        ctx.fillStyle = '#232926';
        ctx.fillRect(d0 + 8 * cam.z, dy + 16 * cam.z, 14 * cam.z, floorY - dy - 16 * cam.z);
        ctx.fillRect(d1 - 22 * cam.z, dy + 16 * cam.z, 14 * cam.z, floorY - dy - 16 * cam.z);
        ctx.fillStyle = '#20261f';
        ctx.fillRect(d0 + 30 * cam.z, dy + 16 * cam.z, d1 - d0 - 60 * cam.z, floorY - dy - 16 * cam.z);
        // binder
        ctx.fillStyle = '#5a3a28';
        ctx.fillRect(toS(414), dy - 12 * cam.z, 62 * cam.z, 12 * cam.z);
        ctx.fillStyle = '#d8d2c2';
        ctx.fillRect(toS(424), dy - 10 * cam.z, 42 * cam.z, 7 * cam.z);
        ctx.fillStyle = '#3a2a1e'; ctx.font = `bold ${Math.max(6, 9 * cam.z)}px Arial`; ctx.textAlign = 'center';
        ctx.fillText('PROTOCOLS', toS(445), dy - 3.4 * cam.z);
        // coffee cup
        ctx.fillStyle = '#b8b2a2';
        ctx.fillRect(toS(392), dy - 18 * cam.z, 18 * cam.z, 18 * cam.z);
        ctx.strokeStyle = '#6a6456'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(toS(410), dy - 9 * cam.z, 5 * cam.z, -0.5 * Math.PI, 0.5 * Math.PI); ctx.stroke();
        // phone — jitters while it rings
        {
          const j = R.phoneShake * (rnd() - 0.5) * 5 * cam.z;
          const px = toS(575) + j;
          ctx.fillStyle = '#15181c';
          ctx.fillRect(px - 22 * cam.z, dy - 12 * cam.z, 44 * cam.z, 12 * cam.z);
          ctx.fillStyle = '#20242a';
          ctx.fillRect(px - 26 * cam.z, dy - 19 * cam.z, 52 * cam.z, 8 * cam.z);
          ctx.fillStyle = R.phoneShake > 0.5 ? '#d93434' : '#3a2f28';
          ctx.beginPath(); ctx.arc(px + 14 * cam.z, dy - 8 * cam.z, 3.4 * cam.z, 0, TAU); ctx.fill();
        }
        // CRT monitor + training video
        {
          const mx = toS(505), my = dy;
          ctx.fillStyle = '#262b2e';
          ctx.fillRect(mx - 42 * cam.z, my - 120 * cam.z, 92 * cam.z, 120 * cam.z);
          ctx.fillStyle = '#111417';
          ctx.fillRect(mx - 34 * cam.z, my - 112 * cam.z, 76 * cam.z, 92 * cam.z);
          const on = R.crtOn;
          if (on > 0.02) {
            ctx.fillStyle = `rgba(150,200,170,${0.16 + 0.1 * on})`;
            ctx.fillRect(mx - 34 * cam.z, my - 112 * cam.z, 76 * cam.z, 92 * cam.z);
            // the Manager, cheerful, on screen
            const fx = mx + 4 * cam.z, fy = my - 34 * cam.z;
            ctx.strokeStyle = `rgba(215,228,205,${0.9 * on})`; ctx.lineWidth = 3.4 * cam.z; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fx - 4 * cam.z, fy); ctx.lineTo(fx - 5 * cam.z, fy + 26 * cam.z);
            ctx.moveTo(fx + 4 * cam.z, fy); ctx.lineTo(fx + 5 * cam.z, fy + 26 * cam.z);
            ctx.moveTo(fx, fy - 20 * cam.z); ctx.lineTo(fx, fy + 2 * cam.z);
            ctx.moveTo(fx - 7 * cam.z, fy - 14 * cam.z); ctx.lineTo(fx - 12 * cam.z, fy + Math.sin(t * 5) * 8 * cam.z);
            ctx.moveTo(fx + 7 * cam.z, fy - 14 * cam.z); ctx.lineTo(fx + 12 * cam.z, fy - 2 * cam.z);
            ctx.stroke();
            ctx.fillStyle = `rgba(215,228,205,${0.9 * on})`;
            ctx.beginPath(); ctx.arc(fx, fy - 30 * cam.z, 9 * cam.z, 0, TAU); ctx.fill();
            ctx.fillStyle = `rgba(20,26,22,${0.9 * on})`;
            ctx.beginPath(); ctx.arc(fx - 3 * cam.z, fy - 31 * cam.z, 1.4 * cam.z, 0, TAU); ctx.arc(fx + 3 * cam.z, fy - 31 * cam.z, 1.4 * cam.z, 0, TAU); ctx.fill();
            ctx.strokeStyle = `rgba(20,26,22,${0.9 * on})`; ctx.lineWidth = 1.6 * cam.z;
            ctx.beginPath(); ctx.arc(fx, fy - 26 * cam.z, 4 * cam.z, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
            // scanlines + flicker
            ctx.fillStyle = 'rgba(0,0,0,0.24)';
            for (let yy = my - 112 * cam.z; yy < my - 20 * cam.z; yy += 3.4 * cam.z) ctx.fillRect(mx - 34 * cam.z, yy, 76 * cam.z, 1.4 * cam.z);
          }
          ctx.strokeStyle = '#181c1f'; ctx.lineWidth = 3 * cam.z;
          ctx.strokeRect(mx - 42 * cam.z, my - 120 * cam.z, 92 * cam.z, 120 * cam.z);
          ctx.fillRect(mx - 14 * cam.z, my, 28 * cam.z, 8 * cam.z);
        }
        // desk chair
        {
          const cx2 = toS(470);
          ctx.strokeStyle = '#2a302c'; ctx.lineWidth = 7 * cam.z;
          ctx.beginPath();
          ctx.moveTo(cx2 - 24 * cam.z, toY(762)); ctx.lineTo(cx2 - 24 * cam.z, floorY);
          ctx.moveTo(cx2 + 24 * cam.z, toY(762)); ctx.lineTo(cx2 + 24 * cam.z, floorY);
          ctx.stroke();
          ctx.fillStyle = '#2a302c';
          ctx.fillRect(cx2 - 28 * cam.z, toY(762), 56 * cam.z, 11 * cam.z);
          ctx.fillRect(cx2 - 28 * cam.z, toY(640), 11 * cam.z, toY(762) - toY(640));
        }
      }
      // wet prints the shadow leaves in the booth
      for (const pr of S.boothPrints || []) {
        if (t < pr[0]) continue;
        const fs = pr[3] != null ? pr[3] : pr[0] + 12;
        const a = clamp((t - pr[0]) / 0.6, 0, 1) * clamp((fs + 5 - t) / 5, 0, 1);
        for (const [fx, fy] of [[-8, 5], [8, 20]]) {
          ctx.fillStyle = `rgba(150,185,200,${0.3 * a})`;
          ctx.beginPath(); ctx.ellipse(toS(pr[1]) + fx * cam.z, floorY + fy * cam.z + 2 * cam.z, 16 * cam.z, 8 * cam.z, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = `rgba(8,11,16,${0.85 * a})`;
          ctx.beginPath(); ctx.ellipse(toS(pr[1]) + fx * cam.z, floorY + fy * cam.z, 13 * cam.z, 6 * cam.z, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = `rgba(190,225,240,${0.28 * a})`;
          ctx.beginPath(); ctx.ellipse(toS(pr[1]) + fx * cam.z - 3 * cam.z, floorY + fy * cam.z - 2 * cam.z, 6 * cam.z, 2.2 * cam.z, -0.3, 0, TAU); ctx.fill();
        }
      }
    }

    // ── platform (620-1240) ──
    {
      // yellow safety line, worn
      ctx.save();
      ctx.setLineDash([46 * cam.z, 22 * cam.z]);
      ctx.strokeStyle = 'rgba(201,162,39,0.55)'; ctx.lineWidth = 8 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(1120), floorY + 6 * cam.z); ctx.lineTo(toS(1240), floorY + 6 * cam.z); ctx.stroke();
      ctx.restore();
      // benches
      for (const bx of [720, 790]) {
        const sx = toS(bx);
        ctx.fillStyle = '#33261e';
        ctx.fillRect(sx - 34 * cam.z, toY(742), 68 * cam.z, 10 * cam.z);
        ctx.fillRect(sx - 34 * cam.z, toY(690), 68 * cam.z, 9 * cam.z);
        ctx.strokeStyle = '#241a14'; ctx.lineWidth = 6 * cam.z;
        ctx.beginPath();
        ctx.moveTo(sx - 26 * cam.z, toY(742)); ctx.lineTo(sx - 26 * cam.z, floorY);
        ctx.moveTo(sx + 26 * cam.z, toY(742)); ctx.lineTo(sx + 26 * cam.z, floorY);
        ctx.stroke();
      }
      // pillars
      for (const px of [880, 1060]) {
        const sx = toS(px);
        ctx.fillStyle = '#232a26';
        ctx.fillRect(sx - 20 * cam.z, ceilY, 40 * cam.z, floorY - ceilY);
        ctx.fillStyle = '#2c342e';
        ctx.fillRect(sx - 26 * cam.z, ceilY, 52 * cam.z, 12 * cam.z);
        ctx.fillRect(sx - 26 * cam.z, floorY - 14 * cam.z, 52 * cam.z, 14 * cam.z);
        ctx.fillStyle = 'rgba(201,162,39,0.4)';
        ctx.fillRect(sx - 20 * cam.z, toY(700), 40 * cam.z, 10 * cam.z);
      }
      // hanging STATION 14 sign
      {
        const sx = toS(960);
        ctx.strokeStyle = '#2a2f2c'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(sx - 40 * cam.z, ceilY); ctx.lineTo(sx - 40 * cam.z, toY(328));
        ctx.moveTo(sx + 40 * cam.z, ceilY); ctx.lineTo(sx + 40 * cam.z, toY(328)); ctx.stroke();
        ctx.fillStyle = '#1e2422';
        ctx.fillRect(sx - 86 * cam.z, toY(328), 172 * cam.z, 50 * cam.z);
        ctx.strokeStyle = '#343c38'; ctx.lineWidth = 2.4; ctx.strokeRect(sx - 86 * cam.z, toY(328), 172 * cam.z, 50 * cam.z);
        ctx.fillStyle = '#aebcae'; ctx.font = `bold ${Math.max(9, 26 * cam.z)}px Arial`; ctx.textAlign = 'center';
        ctx.fillText('STATION 14', sx, toY(362));
      }
      // trash can
      {
        const sx = toS(1180);
        ctx.fillStyle = '#2a2f2c';
        ctx.fillRect(sx - 20 * cam.z, floorY - 52 * cam.z, 40 * cam.z, 52 * cam.z);
        ctx.fillStyle = '#1e2320';
        ctx.fillRect(sx - 24 * cam.z, floorY - 58 * cam.z, 48 * cam.z, 8 * cam.z);
      }
      // ceiling tubes
      drawFluor(ctx, toS(760), toY(258), 78 * cam.z, cam, R.platLight, R.flick, '210,228,214');
      drawFluor(ctx, toS(980), toY(258), 78 * cam.z, cam, R.platLight * 0.9, R.flick, '210,228,214');
      drawFluor(ctx, toS(1200), toY(258), 78 * cam.z, cam, R.platLight, R.flick, '210,228,214');
      // platform edge
      ctx.fillStyle = '#0a0c0e';
      ctx.fillRect(toS(1240), floorY - 16 * cam.z, toS(1450) - toS(1240), 16 * cam.z);
      ctx.strokeStyle = 'rgba(201,162,39,0.35)'; ctx.lineWidth = 3 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(1240), floorY - 16 * cam.z); ctx.lineTo(toS(1240), floorY); ctx.stroke();
    }

    // ── track bed + tunnel (1240-1450 / 1450+) ──
    {
      const bedY = toY(950);
      ctx.fillStyle = '#0d0f11';
      ctx.fillRect(toS(1240), floorY, toS(1450) - toS(1240), bedY - floorY + 10 * cam.z);
      ctx.fillStyle = '#111316';
      ctx.fillRect(toS(1240), bedY - 8 * cam.z, toS(1450) - toS(1240), 12 * cam.z);
      // rails
      ctx.strokeStyle = '#3c424a'; ctx.lineWidth = 3.4 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(1240), bedY - 6 * cam.z); ctx.lineTo(toS(1450), bedY - 6 * cam.z); ctx.stroke();
      ctx.strokeStyle = '#2c3138';
      ctx.beginPath(); ctx.moveTo(toS(1240), bedY + 2 * cam.z); ctx.lineTo(toS(1450), bedY + 2 * cam.z); ctx.stroke();
      // tunnel throat (only its own span — never across the upper hallway)
      ctx.fillStyle = '#020304';
      ctx.fillRect(toS(1450), ceilY, Math.max(0, toS(1560) - toS(1450)), H - ceilY);
      ctx.fillStyle = '#0a0c0e';
      ctx.beginPath();
      ctx.moveTo(toS(1450), floorY);
      ctx.lineTo(toS(1450), toY(380));
      ctx.quadraticCurveTo(toS(1500), toY(300), toS(1560), toY(310));
      ctx.lineTo(toS(1560), floorY);
      ctx.closePath(); ctx.fill();
      // wet prints across the platform into the dark
      for (const pr of S.prints || []) {
        if (t < pr[0]) continue;
        const py = pr[2] ? toY(pr[2]) : floorY;
        const fs = pr[3] != null ? pr[3] : pr[0] + 12;
        const a = clamp((t - pr[0]) / 0.6, 0, 1) * clamp((fs + 5 - t) / 5, 0, 1);
        for (const [fx, fy] of [[-8, 4], [8, 18]]) {
          ctx.fillStyle = `rgba(150,185,200,${0.32 * a})`;
          ctx.beginPath(); ctx.ellipse(toS(pr[1]) + fx * cam.z, py + fy * cam.z + 2 * cam.z, 16 * cam.z, 8 * cam.z, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = `rgba(7,10,14,${0.85 * a})`;
          ctx.beginPath(); ctx.ellipse(toS(pr[1]) + fx * cam.z, py + fy * cam.z, 13 * cam.z, 6 * cam.z, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = `rgba(190,225,240,${0.3 * a})`;
          ctx.beginPath(); ctx.ellipse(toS(pr[1]) + fx * cam.z - 3 * cam.z, py + fy * cam.z - 2 * cam.z, 6 * cam.z, 2.2 * cam.z, -0.3, 0, TAU); ctx.fill();
        }
      }
    }

    // ── maintenance stairs (1550-1710, up to 776) ──
    {
      const st0 = toS(1550);
      for (let k = 0; k < 4; k++) {
        const sx = st0 + k * 40 * cam.z;
        const sy = floorY - (k + 1) * 26 * cam.z;
        ctx.fillStyle = '#1a1f1b';
        ctx.fillRect(sx, sy, 42 * cam.z, floorY - sy);
        ctx.fillStyle = '#242b25';
        ctx.fillRect(sx, sy - 6 * cam.z, 42 * cam.z, 8 * cam.z);
      }
      ctx.strokeStyle = '#101410'; ctx.lineWidth = 6 * cam.z;
      ctx.beginPath(); ctx.moveTo(st0, floorY - 60 * cam.z);
      for (let k = 0; k <= 4; k++) ctx.lineTo(st0 + k * 40 * cam.z, floorY - 60 * cam.z - k * 26 * cam.z);
      ctx.stroke();
      // upper slab edge
      const uf = toY(776);
      ctx.fillStyle = '#171b17';
      ctx.fillRect(toS(1710), uf, toS(2520) - toS(1710), floorY - uf);
      ctx.fillStyle = '#262d26';
      ctx.fillRect(toS(1710), uf - 6 * cam.z, toS(2520) - toS(1710), 8 * cam.z);
    }

    // ── upper elevator (2400-2520) ──
    drawElevator(ctx, toS(2470), toY(776), cam, R.elevDoor, R, t);

    // ── the basement cavern (2560-3300, floor 950) ──
    {
      const cf = toY(950);
      const g = ctx.createLinearGradient(0, toY(340), 0, cf);
      g.addColorStop(0, '#04050a');
      g.addColorStop(1, '#0a0d12');
      ctx.fillStyle = g;
      ctx.fillRect(toS(2560), toY(340), Math.max(0, xR - toS(2560)), cf - toY(340));
      // cavern mouth wall
      ctx.fillStyle = '#0d1014';
      ctx.fillRect(toS(2520), ceilY, toS(2560) - toS(2520), cf - ceilY);
      // stalactites
      const rc = mulberry32(88);
      for (let k = 0; k < 10; k++) {
        const sx = toS(2580 + rc() * 700), ln = (30 + rc() * 90) * cam.z;
        ctx.fillStyle = '#080a0e';
        ctx.beginPath();
        ctx.moveTo(sx - 7 * cam.z, toY(340)); ctx.lineTo(sx + 7 * cam.z, toY(340)); ctx.lineTo(sx, toY(340) + ln);
        ctx.closePath(); ctx.fill();
      }
      // rails + sleepers
      ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 8 * cam.z;
      for (let wx = 2570; wx < 3300; wx += 64) {
        const sx = toS(wx);
        if (sx < -20 || sx > W + 20) continue;
        ctx.beginPath(); ctx.moveTo(sx, cf - 2 * cam.z); ctx.lineTo(sx, cf + 10 * cam.z); ctx.stroke();
      }
      ctx.strokeStyle = '#3c424a'; ctx.lineWidth = 3.4 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(2560), cf - 7 * cam.z); ctx.lineTo(xR, cf - 7 * cam.z); ctx.stroke();
      ctx.strokeStyle = '#2c3138';
      ctx.beginPath(); ctx.moveTo(toS(2560), cf + 3 * cam.z); ctx.lineTo(xR, cf + 3 * cam.z); ctx.stroke();
      // the far wall + faded EXIT
      ctx.fillStyle = '#07080c';
      ctx.fillRect(toS(3200), toY(340), Math.max(0, xR - toS(3200)), cf - toY(340));
      ctx.fillStyle = 'rgba(110,160,130,0.24)';
      ctx.font = `bold ${Math.max(12, 64 * cam.z)}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('EXIT', toS(3172), toY(560));
      // the crowd: every guard who ever worked here
      const rg = mulberry32(97);
      const ta = 0.4 + 0.6 * (R.torchA != null ? R.torchA : 0);
      for (let i = 0; i < 46; i++) {
        let gx = 2630 + rg() * 520;
        const k = 0.34 + rg() * 0.4;
        let al = 0.4 + 0.45 * rg();
        const bStart = 366 + (i % 14) * 0.55;
        const bp = clamp((t - bStart) / 6.5, 0, 1);
        if (bp > 0) {
          gx = gx + (3530 - gx) * easeIO(bp);
          al *= 1 - clamp((bp - 0.88) / 0.12, 0, 1);
        }
        const sx = toS(gx);
        if (sx < -60 || sx > W + 60) continue;
        drawGuardFigure(ctx, sx, cf, k * cam.z, al * ta, '#333b46');
      }
      // cavern elevator
      drawElevator(ctx, toS(2600), cf, cam, R.elevDoor, R, t);
    }

    // ── the 2:00 AM train ── true scale: ~2× the guard's height, longer than the frame
    {
      const tx = R.trainX;
      if (tx > 400 && tx < 3200) {
        const bx = toS(tx), bedY = toY(950);
        const BH = 560, LEN = 1800;
        const bodyY = bedY - BH * cam.z, len = LEN * cam.z;
        ctx.fillStyle = '#1c2126';
        ctx.beginPath(); ctx.roundRect(bx, bodyY, len, BH * cam.z, 22 * cam.z); ctx.fill();
        ctx.strokeStyle = '#0e1114'; ctx.lineWidth = 5 * cam.z; ctx.stroke();
        // roof band
        ctx.fillStyle = '#171c20';
        ctx.fillRect(bx + 8 * cam.z, bodyY + 6 * cam.z, len - 16 * cam.z, 26 * cam.z);
        // undercarriage + bogies
        ctx.fillStyle = '#14181c';
        ctx.fillRect(bx + 30 * cam.z, bedY - 64 * cam.z, len - 60 * cam.z, 46 * cam.z);
        for (const wx2 of [90, 220, 350, 1500, 1630]) {
          ctx.fillStyle = '#0e1114';
          ctx.beginPath(); ctx.arc(bx + wx2 * cam.z, bedY - 26 * cam.z, 30 * cam.z, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(bx + wx2 * cam.z, bedY - 26 * cam.z, 11 * cam.z, 0, TAU); ctx.fill();
        }
        // cab + headlights at the leading (left) end
        ctx.fillStyle = '#262c32';
        ctx.fillRect(bx, bodyY, 78 * cam.z, BH * cam.z);
        ctx.fillStyle = '#d8e6da';
        ctx.shadowColor = '#cfe4d4'; ctx.shadowBlur = 26;
        ctx.beginPath(); ctx.arc(bx + 26 * cam.z, bedY - 190 * cam.z, 14 * cam.z, 0, TAU);
        ctx.arc(bx + 26 * cam.z, bedY - 90 * cam.z, 14 * cam.z, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        const hg = ctx.createRadialGradient(bx, bedY - 140 * cam.z, 6, bx, bedY - 140 * cam.z, 340 * cam.z);
        hg.addColorStop(0, 'rgba(220,235,225,0.4)');
        hg.addColorStop(1, 'rgba(220,235,225,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(bx - 360 * cam.z, bedY - 480 * cam.z, 720 * cam.z, 720 * cam.z);
        // lit windows — two of them hold still silhouettes
        const rndT = mulberry32(41);
        for (let k = 0; k < 8; k++) {
          const wx2 = 150 + k * 190;
          const sx = bx + wx2 * cam.z;
          ctx.fillStyle = 'rgba(126,150,148,0.34)';
          ctx.fillRect(sx, bodyY + 96 * cam.z, 112 * cam.z, 118 * cam.z);
          ctx.strokeStyle = '#101317'; ctx.lineWidth = 3; ctx.strokeRect(sx, bodyY + 96 * cam.z, 112 * cam.z, 118 * cam.z);
          if (k === 2 || k === 5 || k === 6) {
            const wL = bodyY + 98 * cam.z, wB = bodyY + 212 * cam.z;
            const fig = (fx2, sc) => {
              const fFoot = wB - 3 * cam.z;
              ctx.strokeStyle = 'rgba(4,6,9,0.95)'; ctx.lineWidth = 9 * cam.z * sc;
              ctx.beginPath();
              ctx.moveTo(fx2 - 9 * cam.z * sc, fFoot); ctx.lineTo(fx2 - 6 * cam.z * sc, fFoot - 44 * cam.z * sc);
              ctx.moveTo(fx2 + 9 * cam.z * sc, fFoot); ctx.lineTo(fx2 + 6 * cam.z * sc, fFoot - 44 * cam.z * sc);
              ctx.moveTo(fx2 - 6 * cam.z * sc, fFoot - 44 * cam.z * sc); ctx.lineTo(fx2 + 6 * cam.z * sc, fFoot - 44 * cam.z * sc);
              ctx.moveTo(fx2, fFoot - 44 * cam.z * sc); ctx.lineTo(fx2, fFoot - 92 * cam.z * sc);
              ctx.stroke();
              ctx.fillStyle = 'rgba(4,6,9,0.95)';
              ctx.beginPath(); ctx.arc(fx2, fFoot - 105 * cam.z * sc, 12 * cam.z * sc, 0, TAU); ctx.fill();
              ctx.fillStyle = 'rgba(216,228,222,0.8)';
              ctx.beginPath(); ctx.arc(fx2 - 4.5 * cam.z * sc, fFoot - 107 * cam.z * sc, 3 * cam.z * sc, 0, TAU);
              ctx.arc(fx2 + 4.5 * cam.z * sc, fFoot - 107 * cam.z * sc, 3 * cam.z * sc, 0, TAU); ctx.fill();
            };
            fig(sx + 56 * cam.z, 1);
            if (k === 5) fig(sx + 84 * cam.z, 0.7);
          }
        }
        // the doors — one set, opens onto the platform
        {
          const dx = bx + 430 * cam.z;
          const open = R.trainDoor;
          const dTop = bodyY + 78 * cam.z, dH = 452 * cam.z;
          ctx.fillStyle = '#262c32';
          ctx.fillRect(dx, dTop, 130 * cam.z, dH);
          if (open > 0.01) {
            ctx.fillStyle = '#05070a';
            ctx.fillRect(dx + 6 * cam.z, dTop + 6 * cam.z, 118 * cam.z, dH - 12 * cam.z);
          }
          const half = 65 * cam.z, sl = open * half;
          ctx.fillStyle = '#2c333a';
          ctx.fillRect(dx, dTop, half - sl, dH);
          ctx.fillRect(dx + half + sl, dTop, half - sl, dH);
          ctx.strokeStyle = '#101317'; ctx.lineWidth = 3;
          ctx.strokeRect(dx, dTop, half - sl, dH);
          ctx.strokeRect(dx + half + sl, dTop, half - sl, dH);
          // something standing in the open doorway
          if (open > 0.5) {
            const fx = dx + 65 * cam.z, fy = dTop + dH;
            ctx.strokeStyle = '#04060a'; ctx.fillStyle = '#04060a';
            ctx.globalAlpha = Math.min(1, (open - 0.5) * 4);
            ctx.lineWidth = 13 * cam.z;
            ctx.beginPath();
            ctx.moveTo(fx - 26 * cam.z, fy); ctx.lineTo(fx - 10 * cam.z, fy - 150 * cam.z);
            ctx.moveTo(fx + 26 * cam.z, fy); ctx.lineTo(fx + 10 * cam.z, fy - 150 * cam.z);
            ctx.moveTo(fx - 20 * cam.z, fy - 150 * cam.z); ctx.lineTo(fx + 20 * cam.z, fy - 150 * cam.z);
            ctx.moveTo(fx, fy - 150 * cam.z); ctx.lineTo(fx, fy - 300 * cam.z);
            ctx.stroke();
            ctx.beginPath(); ctx.arc(fx, fy - 335 * cam.z, 32 * cam.z, 0, TAU); ctx.fill();
            ctx.fillStyle = 'rgba(216,230,224,0.85)';
            ctx.beginPath(); ctx.arc(fx - 11 * cam.z, fy - 340 * cam.z, 4.6 * cam.z, 0, TAU);
            ctx.arc(fx + 11 * cam.z, fy - 340 * cam.z, 4.6 * cam.z, 0, TAU); ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }
    }

    // ── characters ──
    const ret = {};
    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.guard;
      const st = {
        x: toS(c.x), y: toY(c.y), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep, smile: c.smile,
        torchA: kfValLin(c.torchA, t, 0), torchDir: kfVal(c.torchDir, t, 1),
      };
      ret[name] = drawStick(ctx, st, pal, t, name.length * 7.3);
    }
    // the manager's tie — falls when he vanishes, is picked up, then worn
    {
      const tw = kfValLin(S.tieWorn, t, 0);
      if (t >= 352.5 && t < 354) {
        const p = (t - 352.5) / 1.5;
        drawTie(ctx, toS(2760), toY(760) + (toY(946) - toY(760)) * p, cam, Math.sin(p * 7) * 0.5, false);
      } else if (t >= 354 && t < 361) {
        drawTie(ctx, toS(2760), toY(946), cam, 0, true);
      } else if (t >= 361 && t < 364.5 && ret.guard) {
        drawTie(ctx, ret.guard.handR[0], ret.guard.handR[1] + 6 * cam.z, cam, 0.55, false);
      } else if (tw > 0.01 && ret.guard) {
        const gs = 290 * cam.z / 300;
        drawTie(ctx, ret.guard.head[0], ret.guard.head[1] + 40 * gs, cam, 0.06, false, gs);
      }
    }
    // the job application — from the manager's hand into the guard's
    if (t >= 320.5 && t < 350 && ret.manager && ret.guard) {
      const gp = easeIO(clamp((t - 321) / 3, 0, 1));
      const from = ret.manager.handL, to = ret.guard.handR;
      const px = t < 324 ? from[0] + (to[0] - from[0]) * gp : to[0];
      const py = t < 324 ? from[1] + (to[1] - from[1]) * gp : to[1];
      const j = t > 336.5 && t < 343.5 ? Math.sin(t * 41) * 1.6 * cam.z : 0;
      ctx.save();
      ctx.translate(px - 5 * cam.z, py - 24 * cam.z + j);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#d8d2c2';
      ctx.fillRect(0, 0, 30 * cam.z, 40 * cam.z);
      ctx.strokeStyle = '#8a8676'; ctx.lineWidth = 1.4;
      ctx.strokeRect(0, 0, 30 * cam.z, 40 * cam.z);
      ctx.strokeStyle = 'rgba(60,64,72,0.7)'; ctx.lineWidth = 1.6 * cam.z;
      for (let k = 1; k <= 4; k++) {
        ctx.beginPath(); ctx.moveTo(5 * cam.z, 9 * k * cam.z); ctx.lineTo(25 * cam.z, 9 * k * cam.z); ctx.stroke();
      }
      ctx.restore();
    }
    return { toS, toY };
  }

  // ── HUD: just the time ──
  function drawHUD(ctx, t, S, R) {
    const mins = R.clock;
    const hh24 = Math.floor(mins / 60), mm = Math.floor(mins % 60);
    const label = hh24 + ':' + String(mm).padStart(2, '0') + ' AM';
    ctx.fillStyle = 'rgba(8,10,9,0.72)';
    ctx.beginPath(); ctx.roundRect(W - 224, 30, 190, 58, 10); ctx.fill();
    ctx.strokeStyle = '#2c332e'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#c8d2c2';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
    ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center';
    ctx.fillText(label, W - 129, 70);
    ctx.shadowBlur = 0;
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      flick: 0.85 + 0.15 * Math.sin(t * 6.3) * Math.sin(t * 2.2),
      crtOn: kfVal(S.crtOn, t, 0),
      trainX: kfValLin(S.trainX, t, 2450),
      trainDoor: kfVal(S.trainDoor, t, 0),
      boothDoor: kfVal(S.boothDoor, t, 0),
      elevDoor: kfVal(S.elevDoor, t, 0),
      torchA: kfValLin(S.torchA, t, 0),
      platLight: kfVal(S.platLight, t, 1),
      phoneShake: kfVal(S.phoneShake, t, 0),
      clock: kfValLin(S.clock, t, 107),
      hudOn: kfVal(S.hudOn, t, 1),
    };
    let cam = { cx: 460, z: 1 };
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
        torchA: kfValLin(c.torchA, t, 0), torchDir: kfVal(c.torchDir, t, 1),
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
        ctx.fillStyle = '#7a9a6f'; ctx.font = 'bold 30px Arial';
        ctx.fillText(S.title || 'THE NIGHT SHIFT', W / 2, H / 2 - 70);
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

    if (R.hudOn > 0.5 && dark <= 0.01) drawHUD(ctx, t, S, R);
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
