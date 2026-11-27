// THE HEXHAM HEADS — a ~6:00 no-dialogue stickman film. Folk-horror based on the
// 1970 Hexham Heads case. A true two-story house cross-section: foggy backyard
// (the hole, the dirt, the shovel), front hall (the door that bends), living room
// (couch, mantel with the two stone heads, the window the Wolf-Man fills),
// the staircase (14 real steps, 30px rise each), kitchen (table, laptop, counter),
// landing and bedroom (bed, nightstand, the door that splinters).
// The Brother digs them up. The Wolf-Man comes. The curse just needs a body.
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
    if (typeof kfs === 'number') return kfs;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
    }
    return kfs[kfs.length - 1][1];
  }

  const GY = 880, GC = 470, UY = 460, UCEIL = 40;

  const POSE_KEYS = ['lean', 'headTilt', 'headTurn', 'crouch', 'Ls', 'Le', 'Rs', 'Re', 'Lh', 'Lk', 'Rh', 'Rk', 'phase', 'cycle', 'noNo'];
  const P = {
    idle: { lean: 0, headTilt: 0, headTurn: 0, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    sit: { lean: 0.06, headTilt: 0.02, headTurn: 0.1, crouch: 0.43, Ls: -8, Le: 14, Rs: 8, Re: 14, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    walk: { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    walkBack: { lean: -0.02, headTilt: 0, headTurn: -0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run: { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    creep: { lean: 0.12, headTilt: 0.14, headTurn: 0.15, crouch: 0.14, Ls: -14, Le: 18, Rs: 14, Re: 18, Lh: -6, Lk: 8, Rh: 6, Rk: -8, phase: 1, cycle: 5.5 },
    down: { lean: 0.3, headTilt: 0.95, headTurn: 0, crouch: 0.04, Ls: 4, Le: 6, Rs: -4, Re: 6, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    shock: { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back: { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach: { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    reachL: { lean: 0.12, headTilt: 0.04, headTurn: -0.3, crouch: 0, Ls: -84, Le: 6, Rs: -8, Re: 8, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    kneel: { lean: 0.16, headTilt: 0.55, headTurn: 0.2, crouch: 0.74, Ls: 34, Le: 26, Rs: 42, Re: 22, Lh: 58, Lk: -72, Rh: -30, Rk: 74, phase: 0, cycle: 0 },
    dig: { lean: 0.24, headTilt: 0.5, headTurn: 0.2, crouch: 0.14, Ls: -18, Le: 16, Rs: 66, Re: -26, Lh: -14, Lk: 6, Rh: 12, Rk: -6, phase: 0, cycle: 0 },
    carry: { lean: 0.04, headTilt: 0.02, headTurn: 0.12, crouch: 0, Ls: 38, Le: 34, Rs: 44, Re: 30, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    carryBack: { lean: -0.02, headTilt: 0, headTurn: -0.15, crouch: 0, Ls: 38, Le: 34, Rs: 44, Re: 30, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    type: { lean: 0.16, headTilt: 0.12, headTurn: 0.12, crouch: 0.4, Ls: 46, Le: 22, Rs: 54, Re: 26, Lh: -33, Lk: 33, Rh: 33, Rk: -33, phase: 0, cycle: 0 },
    cower: { lean: -0.14, headTilt: -0.3, headTurn: -0.2, crouch: 0.5, Ls: -118, Le: 46, Rs: -126, Re: 52, Lh: -14, Lk: 22, Rh: 12, Rk: -8, phase: 0, cycle: 0 },
    hug: { lean: 0.06, headTilt: 0.08, headTurn: 0.1, crouch: 0.04, Ls: 58, Le: 44, Rs: 62, Re: 40, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 0, cycle: 0 },
    throw: { lean: 0.28, headTilt: 0.2, headTurn: 0.2, crouch: 0.1, Ls: -30, Le: 20, Rs: 118, Re: -40, Lh: -10, Lk: 14, Rh: 12, Rk: -12, phase: 0, cycle: 0 },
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
    if (!pose.cycle && speed < 6) {
      const br = Math.sin(t * 1.6 + (seed || 0) * 2.7);
      Ls += 1.6 * br; Rs += 1.6 * br; Le += 1.1 * br; Re += 1.1 * br;
    }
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
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    if (st.acc && st.acc.includes('shovel') && st.shovelA != null && st.shovelA > 0.02) {
      const a = -0.35 - 1.15 * ((st.shovelA != null ? st.shovelA : 0.35) - 0.35);
      const hx2 = handR[0], hy2 = handR[1];
      ctx.save(); ctx.translate(hx2, hy2); ctx.rotate(a);
      ctx.strokeStyle = '#7a6a4e'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 200 * s); ctx.stroke();
      ctx.fillStyle = '#5c6066';
      ctx.beginPath(); ctx.moveTo(-13 * s, 200 * s); ctx.lineTo(13 * s, 200 * s); ctx.lineTo(10 * s, 232 * s); ctx.quadraticCurveTo(0, 240 * s, -10 * s, 232 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3d4147'; ctx.lineWidth = 2 * s; ctx.stroke();
      ctx.restore();
    }
    if (st.acc && st.acc.includes('bat') && (st.batA == null || st.batA > 0.02)) {
      const hx2 = handR[0], hy2 = handR[1];
      ctx.save(); ctx.translate(hx2, hy2); ctx.rotate(-0.24);
      ctx.strokeStyle = '#8a7350'; ctx.lineWidth = 6 * s;
      ctx.beginPath(); ctx.moveTo(0, 8 * s); ctx.lineTo(0, 96 * s); ctx.stroke();
      ctx.fillStyle = '#6b5a40';
      ctx.beginPath(); ctx.arc(0, 8 * s, 5 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#a08a62'; ctx.lineWidth = 9 * s;
      ctx.beginPath(); ctx.moveTo(0, 96 * s); ctx.lineTo(0, 158 * s); ctx.stroke();
      ctx.strokeStyle = '#b59a6e'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(0, 100 * s); ctx.lineTo(0, 154 * s); ctx.stroke();
      ctx.restore();
    }
    if (st.acc && st.acc.includes('torch') && st.torchA > 0.02) {
      const useL = st.acc.includes('bat') && st.batA != null && st.batA > 0.02;
      const tsrc = useL ? handL : handR;
      const tx = tsrc[0], ty = tsrc[1];
      const ta = st.torchA != null ? st.torchA : 0;
      const tdir = st.torchDir != null && st.torchDir < 0 ? -1 : 1;
      ctx.save();
      ctx.translate(tx, ty); ctx.rotate(0.06); ctx.scale(tdir, 1);
      const tb = st.torchBoost || 1;
      if (ta > 0.02) {
        ctx.fillStyle = `rgba(250,240,205,${Math.min(1, 0.34 * ta * tb)})`;
        ctx.beginPath();
        ctx.moveTo(20 * s, 0);
        ctx.lineTo(640 * s, -190 * s); ctx.lineTo(640 * s, 120 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,250,228,${Math.min(1, 0.42 * ta * tb)})`;
        ctx.beginPath();
        ctx.moveTo(20 * s, 0);
        ctx.lineTo(640 * s, -70 * s); ctx.lineTo(640 * s, 46 * s);
        ctx.closePath(); ctx.fill();
        const pool = ctx.createRadialGradient(430 * s, 130 * s, 8, 430 * s, 130 * s, 300 * s);
        pool.addColorStop(0, `rgba(255,246,214,${Math.min(1, 0.3 * ta * tb)})`);
        pool.addColorStop(1, 'rgba(255,246,214,0)');
        ctx.fillStyle = pool;
        ctx.fillRect(120 * s, -40 * s, 640 * s, 340 * s);
      }
      ctx.fillStyle = '#454b54';
      ctx.fillRect(-6 * s, -7 * s, 26 * s, 14 * s);
      ctx.strokeStyle = '#767d88'; ctx.lineWidth = 1.6 * s;
      ctx.strokeRect(-6 * s, -7 * s, 26 * s, 14 * s);
      if (ta > 0.02) {
        const gl = ctx.createRadialGradient(24 * s, 0, 2, 24 * s, 0, 72 * s);
        gl.addColorStop(0, `rgba(255,250,224,${Math.min(1, 0.85 * ta * tb)})`);
        gl.addColorStop(0.4, `rgba(255,246,214,${0.32 * ta})`);
        gl.addColorStop(1, 'rgba(255,246,214,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(-48 * s, -72 * s, 150 * s, 144 * s);
      }
      ctx.restore();
      st.torchScreen = [st.x + tx + 24 * s * tdir, st.y + ty, tdir];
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
    if (st.eyesRed > 0.02) {
      const eg = ctx.createRadialGradient(0, -2 * s, 2, 0, -2 * s, 40 * s);
      eg.addColorStop(0, `rgba(217,52,52,${0.5 * st.eyesRed})`);
      eg.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(-40 * s, -42 * s, 80 * s, 80 * s);
      ctx.fillStyle = '#d93434';
      ctx.shadowColor = '#d93434'; ctx.shadowBlur = 12 * st.eyesRed;
      ctx.beginPath(); ctx.arc(-11 * s, -2 * s, 3.6 * s, 0, TAU); ctx.arc(11 * s, -2 * s, 3.6 * s, 0, TAU); ctx.fill();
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
    brother: { line: '#d8d3c4', face: 'white', shadow: '#1c2026', blur: 18 },
    sister: { line: '#cfd3dd', face: 'white', shadow: '#1a1e28', blur: 18 },
  };

  function drawRoom(ctx, x0, x1, ceilY, floorY, cam, tone, tone2) {
    const g = ctx.createLinearGradient(0, ceilY, 0, floorY);
    g.addColorStop(0, tone);
    g.addColorStop(1, tone2);
    ctx.fillStyle = g;
    ctx.fillRect(x0, ceilY, x1 - x0, floorY - ceilY);
    ctx.fillStyle = '#0b0d0f';
    ctx.fillRect(x0, floorY - 14 * cam.z, x1 - x0, 14 * cam.z);
  }

  // a stone head — fist-sized: ~11cm on a 1.8m figure, so ~20px world diameter.
  // Weathered, skull-like: brow ridge, hollow sockets, open mouth, cracks, moss.
  function drawStoneHead(ctx, sx, sy, k, face, cracked, glow) {
    ctx.save();
    ctx.translate(sx, sy);
    if (glow > 0.02) {
      const g = ctx.createRadialGradient(0, -2 * k, 1, 0, -2 * k, 52 * k);
      g.addColorStop(0, `rgba(217,52,52,${0.28 * glow})`);
      g.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-52 * k, -52 * k, 104 * k, 104 * k);
    }
    ctx.fillStyle = '#66635a';
    ctx.beginPath(); ctx.ellipse(0, 0, 10 * k, 12 * k, 0.06 * face, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#44423b'; ctx.lineWidth = 1.6 * k; ctx.stroke();
    // weathered crown patch
    ctx.fillStyle = '#54514a';
    ctx.beginPath(); ctx.ellipse(-2 * k, -6 * k, 6.5 * k, 4.5 * k, -0.35, 0, TAU); ctx.fill();
    // moss
    ctx.fillStyle = 'rgba(86,96,66,0.55)';
    ctx.beginPath(); ctx.ellipse((5 - 2 * face) * k, 5 * k, 3.4 * k, 2.6 * k, 0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse((-6 + 2 * face) * k, -7 * k, 2.6 * k, 1.8 * k, -0.2, 0, TAU); ctx.fill();
    // brow ridge shadow
    ctx.strokeStyle = 'rgba(24,22,18,0.8)'; ctx.lineWidth = 2.2 * k;
    ctx.beginPath(); ctx.moveTo((-8 + 3 * face) * k, -6.5 * k); ctx.lineTo((-1 + 4 * face) * k, -5.5 * k); ctx.stroke();
    ctx.beginPath(); ctx.moveTo((1 + 3 * face) * k, -5.5 * k); ctx.lineTo((8 + 3 * face) * k, -6.8 * k); ctx.stroke();
    // hollowed sockets — deep, rough-rimmed, swallow the light
    for (const ex of [-4.4, 4.2]) {
      const so = ctx.createRadialGradient((ex + 3.5 * face) * k, -2.6 * k, 0.4, (ex + 3.5 * face) * k, -2.6 * k, 3.4 * k);
      so.addColorStop(0, '#000000');
      so.addColorStop(0.75, '#12100c');
      so.addColorStop(1, 'rgba(18,16,12,0)');
      ctx.fillStyle = so;
      ctx.beginPath(); ctx.ellipse((ex + 3.5 * face) * k, -2.6 * k, 3.1 * k, 3.6 * k, 0, 0, TAU); ctx.fill();
      if (glow > 0.02) {
        ctx.fillStyle = `rgba(217,52,52,${0.75 * glow})`;
        ctx.shadowColor = '#d93434'; ctx.shadowBlur = 6 * glow;
        ctx.beginPath(); ctx.arc((ex + 3.5 * face) * k, -2.6 * k, 1.15 * k, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    // nose hole
    ctx.fillStyle = '#14120e';
    ctx.beginPath(); ctx.moveTo((1 + 3.5 * face) * k, 0.4 * k); ctx.lineTo((3.6 + 3.5 * face) * k, 2.6 * k); ctx.lineTo((-0.4 + 3.5 * face) * k, 2.6 * k); ctx.closePath(); ctx.fill();
    // open sagging mouth
    ctx.fillStyle = '#100e0a';
    ctx.beginPath(); ctx.ellipse((1.5 + 3 * face) * k, 6.2 * k, 2.6 * k, 2 * k, 0.1 * face, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2822'; ctx.lineWidth = 1.2 * k;
    ctx.beginPath(); ctx.moveTo((-1.2 + 3 * face) * k, 5 * k); ctx.quadraticCurveTo((1.5 + 3 * face) * k, 3.9 * k, (4.2 + 3 * face) * k, 5.2 * k); ctx.stroke();
    // cracks
    ctx.strokeStyle = '#191712'; ctx.lineWidth = 1.3 * k;
    ctx.beginPath(); ctx.moveTo((-7 + face) * k, -8 * k); ctx.lineTo((-3 + face) * k, -2 * k); ctx.lineTo((-6 + face) * k, 3 * k); ctx.stroke();
    ctx.beginPath(); ctx.moveTo((7 - face) * k, -4 * k); ctx.lineTo((5 - face) * k, 1 * k); ctx.stroke();
    if (cracked) {
      ctx.strokeStyle = '#0d0c09'; ctx.lineWidth = 1.8 * k;
      ctx.beginPath(); ctx.moveTo(-8 * k, -10 * k); ctx.lineTo(-2 * k, -2 * k); ctx.lineTo(-7 * k, 4 * k); ctx.lineTo(-3 * k, 10 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2 * k, -11 * k); ctx.lineTo(5 * k, -3 * k); ctx.lineTo(1 * k, 6 * k); ctx.stroke();
    }
    ctx.restore();
  }

  // the Wolf-Man — 3.1m standing, crouches to ~2.05m through doors.
  // Full silhouette: hunched spiked back, snouted head, pinned ears, long
  // clawed arms, digitigrade legs, low tail. o.amp/o.ph drive a walk cycle
  // (legs swing + lift, arms swing, body bobs, head bobs, tail sways);
  // o.pressed pins him against glass with both clawed hands splayed on it.
  function drawWolf(ctx, sx, fy, k, crouch, o) {
    o = o || {};
    const a = o.alpha != null ? o.alpha : 1;
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(sx, fy);
    const cr = 1 - 0.42 * clamp(crouch, 0, 1);
    const col = o.smoke ? '#161820' : '#080a0f';
    const wamp = clamp(o.amp != null ? o.amp : 0, 0, 1);
    const ph = o.ph || 0;
    const swA = Math.sin(ph) * wamp;
    ctx.translate(0, -Math.abs(Math.cos(ph)) * 4 * k * wamp);
    if (o.eyesGlow > 0.02) {
      const eg = ctx.createRadialGradient(0, -300 * k * cr, 10, 0, -300 * k * cr, 130 * k);
      eg.addColorStop(0, `rgba(217,52,52,${0.42 * o.eyesGlow})`);
      eg.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(-140 * k, -440 * k * cr, 280 * k, 460 * k * cr);
    }
    ctx.fillStyle = col;
    ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * k;
    // tail — low, thick at the base, curling back, swaying with the stride
    ctx.beginPath();
    ctx.moveTo(70 * k, -150 * k * cr);
    ctx.bezierCurveTo(150 * k, -120 * k * cr, (185 + swA * 10) * k, -40 * k, 150 * k + swA * 18 * k, 8 * k);
    ctx.bezierCurveTo(135 * k, -18 * k, 110 * k, -80 * k * cr, 62 * k, -96 * k * cr);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // hunched torso with a spiked ridge along the spine
    ctx.beginPath();
    ctx.moveTo(-70 * k, -60 * k);
    ctx.bezierCurveTo(-105 * k, -190 * k * cr, -70 * k, -290 * k * cr, -6 * k, -318 * k * cr);
    ctx.bezierCurveTo(60 * k, -300 * k * cr, 96 * k, -210 * k * cr, 78 * k, -80 * k);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (const [sx2, sy2] of [[-84, -190], [-58, -262], [-22, -302]]) {
      ctx.moveTo(sx2 * k, sy2 * k * cr);
      ctx.lineTo((sx2 - 12) * k, (sy2 - 20) * k * cr);
      ctx.lineTo((sx2 + 10) * k, (sy2 + 4) * k * cr);
    }
    ctx.closePath(); ctx.fill();
    // shaggy chest fur notches
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const fx2 = -78 + i * 22, fy2 = -74 - Math.abs(2 - i) * 10;
      ctx.moveTo(fx2 * k, fy2 * k * cr);
      ctx.lineTo((fx2 + 8) * k, (fy2 + 16) * k * cr);
      ctx.lineTo((fx2 + 16) * k, fy2 * k * cr);
    }
    ctx.closePath(); ctx.fill();
    // head — skull dome + snout + open jaw; bobs with the stride, sways when pressed to glass
    const hx = -34 * k, hy = -332 * k * cr + Math.sin(ph * 2) * 3 * k * wamp;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(o.pressed ? 0.05 * Math.sin(ph) : swA * 0.03);
    ctx.beginPath();
    ctx.ellipse(6 * k, 0, 44 * k, 40 * k, -0.08, 0, TAU);
    ctx.fill(); ctx.stroke();
    // neck fill into the hunch
    ctx.beginPath();
    ctx.ellipse(26 * k, 16 * k, 30 * k, 26 * k, 0.5, 0, TAU); ctx.fill();
    // snout upper
    ctx.beginPath();
    ctx.moveTo(-12 * k, -18 * k);
    ctx.quadraticCurveTo(-70 * k, -16 * k, -90 * k, 4 * k);
    ctx.quadraticCurveTo(-52 * k, 11 * k, -8 * k, 13 * k);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // jaw lower, hanging open
    ctx.beginPath();
    ctx.moveTo(-8 * k, 13 * k);
    ctx.quadraticCurveTo(-48 * k, 18 * k, -70 * k, 38 * k);
    ctx.quadraticCurveTo(-36 * k, 33 * k, -2 * k, 24 * k);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // teeth notches along the gap
    ctx.fillStyle = o.smoke ? '#3a3e48' : '#b8b2a2';
    for (let i = 0; i < 4; i++) {
      const tx2 = -20 * k - i * 16 * k, ty2 = 9 * k + i * 3 * k;
      ctx.beginPath();
      ctx.moveTo(tx2, ty2); ctx.lineTo(tx2 + 4 * k, ty2 + 10 * k); ctx.lineTo(tx2 + 9 * k, ty2);
      ctx.closePath(); ctx.fill();
    }
    // pinned ears
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(24 * k, -24 * k); ctx.lineTo(50 * k, -66 * k); ctx.lineTo(52 * k, -13 * k);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2 * k, -33 * k); ctx.lineTo(7 * k, -78 * k); ctx.lineTo(28 * k, -33 * k);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (o.eyesGlow > 0.02) {
      ctx.fillStyle = '#ff4040';
      ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(-28 * k, -8 * k, 6.8 * k, 0, TAU); ctx.arc(-7 * k, -11 * k, 6.8 * k, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
    // long arms — swing with the stride, or splay on the glass when pressed
    let hLx, hLy, hRx, hRy;
    if (o.pressed) {
      hLx = -104 * k; hLy = -296 * k * cr;
      hRx = 122 * k; hRy = -288 * k * cr;
      ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 24 * k;
      ctx.beginPath();
      ctx.moveTo(-30 * k, -252 * k * cr); ctx.quadraticCurveTo(-82 * k, -290 * k * cr, hLx, hLy);
      ctx.moveTo(50 * k, -244 * k * cr); ctx.quadraticCurveTo(98 * k, -280 * k * cr, hRx, hRy);
      ctx.stroke();
    } else {
      hLx = -122 * k - swA * 26 * k; hLy = -8 * k - Math.max(0, -swA) * 12 * k;
      hRx = 132 * k + swA * 26 * k; hRy = -10 * k - Math.max(0, swA) * 12 * k;
      ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 24 * k;
      ctx.beginPath();
      ctx.moveTo(-30 * k, -252 * k * cr); ctx.quadraticCurveTo(-104 * k, -190 * k * cr, hLx - 4 * k, -80 * k * cr); ctx.lineTo(hLx, hLy);
      ctx.moveTo(50 * k, -244 * k * cr); ctx.quadraticCurveTo(116 * k, -190 * k * cr, hRx - 4 * k, -84 * k * cr); ctx.lineTo(hRx, hRy);
      ctx.stroke();
    }
    // claw fingers splayed from each hand
    ctx.fillStyle = col;
    for (const [ax2, ay2, dir] of [[hLx, hLy, -1], [hRx, hRy, 1]]) {
      for (let i = 0; i < 3; i++) {
        const sp = (i - 1) * 12 * k;
        ctx.beginPath();
        ctx.moveTo(ax2 + sp * 0.4, ay2);
        ctx.quadraticCurveTo(ax2 + dir * 10 * k + sp, ay2 + 14 * k, ax2 + dir * 6 * k + sp, ay2 + 36 * k + (i === 1 ? 7 : 0) * k);
        ctx.lineWidth = 4.6 * k; ctx.strokeStyle = col; ctx.stroke();
      }
    }
    // digitigrade legs — thigh back, shin forward, swing + lift with the stride
    ctx.lineWidth = 30 * k;
    function wolfLeg(hx2, base, swg) {
      const lift = Math.max(0, swg) * 13 * k;
      const fx2 = hx2 + base * k + swg * 34 * k;
      ctx.moveTo(hx2, -84 * k);
      ctx.quadraticCurveTo(hx2 - 24 * k, -44 * k, hx2 + base * 0.4 * k + swg * 14 * k, -20 * k - lift * 0.5);
      ctx.lineTo(fx2, -lift);
      return fx2;
    }
    ctx.beginPath();
    const fL = wolfLeg(-38 * k, -36, swA);
    const fR = wolfLeg(42 * k, 38, -swA);
    ctx.stroke();
    // paw claws at the heels, travelling with the feet
    ctx.lineWidth = 5 * k;
    ctx.beginPath();
    ctx.moveTo(fL - 2 * k, -2 * k); ctx.lineTo(fL - 18 * k, 2 * k);
    ctx.moveTo(fR + 2 * k, -2 * k); ctx.lineTo(fR + 18 * k, 2 * k);
    ctx.stroke();
    if (o.smoke > 0.01) {
      const rg = mulberry32(53);
      for (let i = 0; i < 34; i++) {
        const px = (rg() - 0.5) * 200 * k, py = -rg() * 420 * k * cr;
        const rr = (14 + rg() * 34) * k * (0.6 + o.smoke);
        ctx.fillStyle = `rgba(10,12,18,${0.5 * (1 - o.smoke)})`;
        ctx.beginPath(); ctx.arc(px + o.smoke * (rg() - 0.5) * 60, py - o.smoke * 160 * k * rg(), rr, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawClock(ctx, sx, sy, k, mins) {
    ctx.fillStyle = '#20242a';
    ctx.beginPath(); ctx.arc(sx, sy, 30 * k, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a4046'; ctx.lineWidth = 3 * k; ctx.stroke();
    const ha = ((mins / 60) % 12) / 12 * TAU - Math.PI / 2;
    const ma = (mins % 60) / 60 * TAU - Math.PI / 2;
    ctx.strokeStyle = '#c8d2c2'; ctx.lineWidth = 3.4 * k;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ha) * 14 * k, sy + Math.sin(ha) * 14 * k); ctx.stroke();
    ctx.lineWidth = 2.2 * k;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ma) * 22 * k, sy + Math.sin(ma) * 22 * k); ctx.stroke();
  }

  function drawWorld(ctx, t, S, R) {
    const cam = R.cam;
    const toS = wx => (wx - cam.cx) * cam.z + 960;
    const toY = wy => (wy - 560) * cam.z + 580;
    const xL = 0, xR = W + 40;

    // night sky / fog base
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a0d13');
    sky.addColorStop(1, '#0d1013');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const groundY = toY(GY);

    // ── backyard (150-760): fog, dead tree, fence, the hole ──
    {
      ctx.fillStyle = '#10130f';
      ctx.fillRect(0, groundY, toS(760), H - groundY);
      ctx.fillStyle = '#141810';
      ctx.fillRect(0, groundY, toS(760), 14 * cam.z);
      const fg = mulberry32(11);
      ctx.fillStyle = 'rgba(120,132,128,0.05)';
      for (let i = 0; i < 5; i++) {
        const fx = fg() * toS(760), fw = (160 + fg() * 260) * cam.z;
        ctx.beginPath(); ctx.ellipse(fx, groundY - (40 + fg() * 240) * cam.z, fw, 46 * cam.z, 0, 0, TAU); ctx.fill();
      }
      // dead tree
      ctx.strokeStyle = '#1b1e19'; ctx.lineWidth = 10 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(260), groundY); ctx.lineTo(toS(260) - 14 * cam.z, toY(560));
      ctx.moveTo(toS(260) - 14 * cam.z, toY(560)); ctx.lineTo(toS(260) - 52 * cam.z, toY(470));
      ctx.moveTo(toS(260) - 14 * cam.z, toY(560)); ctx.lineTo(toS(260) + 30 * cam.z, toY(500));
      ctx.stroke();
      // fence (1.5m: y 630-880)
      for (let i = 0; i < 10; i++) {
        const px = toS(200 + i * 56);
        ctx.fillStyle = '#20241e';
        ctx.fillRect(px, toY(630), 14 * cam.z, groundY - toY(630));
      }
      ctx.fillStyle = '#262b24';
      ctx.fillRect(toS(200), toY(650), toS(740) - toS(200), 12 * cam.z);
      // the hole + dirt pile + stuck shovel (he leaves it in the dirt at t=35)
      ctx.fillStyle = '#050604';
      ctx.beginPath(); ctx.ellipse(toS(560), groundY + 6 * cam.z, 95 * cam.z, 22 * cam.z, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a1d15';
      ctx.beginPath(); ctx.ellipse(toS(665), groundY - 8 * cam.z, 70 * cam.z, 24 * cam.z, 0, Math.PI, TAU); ctx.fill();
      if (R.stuckShovel > 0.5) {
        ctx.strokeStyle = '#7a6a4e'; ctx.lineWidth = 5 * cam.z;
        ctx.beginPath(); ctx.moveTo(toS(445), groundY); ctx.lineTo(toS(457), groundY - 190 * cam.z); ctx.stroke();
        ctx.fillStyle = '#5c6066';
        ctx.beginPath(); ctx.ellipse(toS(442), groundY - 4 * cam.z, 12 * cam.z, 7 * cam.z, 0.3, 0, TAU); ctx.fill();
      }
      // dirt crumbs keep falling around the hole while he digs; a burst when the shovel strikes something
      if (t > 9 && t < 34.5) {
        const dg = mulberry32(Math.floor(t * 3) * 37 + 5);
        const nSh = 4 + Math.floor(4 * Math.abs(Math.sin(t * 2.1)));
        ctx.fillStyle = 'rgba(38,36,26,0.85)';
        for (let i = 0; i < nSh; i++) {
          const life = (t * (1.4 + dg() * 1.6) + dg()) % 1;
          const px = toS(505 + dg() * 120), py = groundY - (10 + dg() * 130) * cam.z + life * (140 + dg() * 90) * cam.z;
          ctx.fillRect(px, py, (2 + dg() * 3) * cam.z, (2 + dg() * 3) * cam.z);
        }
      }
      if (t > 33.9 && t < 36.2) {
        const p2 = clamp((t - 33.9) / 2.3, 0, 1);
        const bg = mulberry32(88);
        for (let i = 0; i < 26; i++) {
          const an = bg() * Math.PI - Math.PI, sp = (20 + bg() * 110) * cam.z * Math.min(1, p2 * 2.4);
          ctx.fillStyle = `rgba(40,38,28,${clamp(1 - p2, 0, 1) * 0.85})`;
          ctx.fillRect(toS(560) + Math.cos(an) * sp, groundY - Math.abs(Math.sin(an)) * sp * 0.8, 3 * cam.z, 3 * cam.z);
        }
      }
      // a crow on the fence post — it bolts when the shovel strikes
      {
        const crowT = t < 34.2 ? 0 : clamp((t - 34.2) / 2.6, 0, 1);
        const cx5 = toS(704) - crowT * 340 * cam.z, cy5 = toY(626) - crowT * crowT * 300 * cam.z;
        if (crowT < 1) {
          const flap = crowT > 0 ? Math.sin(t * 26) * 0.9 : 0.25;
          ctx.strokeStyle = '#0a0c0a'; ctx.lineWidth = 3.4 * cam.z; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx5 - 13 * cam.z, cy5 - flap * 9 * cam.z); ctx.lineTo(cx5, cy5); ctx.lineTo(cx5 + 13 * cam.z, cy5 - flap * 9 * cam.z);
          ctx.stroke();
          if (crowT < 0.02) { ctx.fillStyle = '#0a0c0a'; ctx.beginPath(); ctx.arc(cx5, cy5 - 4 * cam.z, 4.4 * cam.z, 0, TAU); ctx.fill(); }
        }
      }
      // grass tufts
      ctx.strokeStyle = '#232a1e'; ctx.lineWidth = 2 * cam.z;
      for (let i = 0; i < 26; i++) {
        const gx = toS(170 + i * 22);
        ctx.beginPath(); ctx.moveTo(gx, groundY); ctx.lineTo(gx + 4 * cam.z, groundY - 12 * cam.z); ctx.stroke();
      }
    }

    // ── house shell: walls, roof, floor slab ──
    {
      ctx.fillStyle = '#1b1e22';
      ctx.fillRect(toS(760), toY(UCEIL), toS(780) - toS(760), groundY - toY(UCEIL));
      ctx.fillRect(toS(2240), toY(UCEIL), toS(2260) - toS(2240), groundY - toY(UCEIL));
      ctx.beginPath();
      ctx.moveTo(toS(720), toY(30));
      ctx.lineTo(toS(1510), toY(-190));
      ctx.lineTo(toS(2300), toY(30));
      ctx.closePath();
      ctx.fillStyle = '#14171b'; ctx.fill();
      ctx.strokeStyle = '#23272d'; ctx.lineWidth = 4; ctx.stroke();
      // chimney
      ctx.fillStyle = '#191c20';
      ctx.fillRect(toS(2020), toY(-120), toS(2070) - toS(2020), toY(30) - toY(-120));
    }

    // ── front hall (760-940) + front door ──
    {
      drawRoom(ctx, toS(780), toS(940), toY(GC), groundY, cam, '#191c1a', '#22261f');
      const doorOpen = R.doorOpen, bend = R.doorBend, broke = R.doorBreak;
      const dtx = toS(780), dbx = toS(930), dty = toY(540);
      ctx.fillStyle = '#0a0c0e';
      ctx.fillRect(dtx, dty, dbx - dtx, groundY - dty);
      if (broke < 0.95) {
        ctx.save();
        if (bend > 0.01) {
          ctx.translate(dtx, groundY);
          ctx.transform(1, 0, -0.16 * bend, 1 - 0.05 * bend, 0, 0);
          ctx.translate(-dtx, -groundY);
        }
        ctx.fillStyle = '#2c2620';
        ctx.fillRect(dtx + (1 - doorOpen) * 0 + doorOpen * 0, dty, (dbx - dtx) * (1 - doorOpen * 0.8), groundY - dty);
        ctx.strokeStyle = '#1a1611'; ctx.lineWidth = 3;
        for (let i = 1; i < 4; i++) {
          const yy = dty + (groundY - dty) * i / 4;
          ctx.beginPath(); ctx.moveTo(dtx, yy); ctx.lineTo(dtx + (dbx - dtx) * (1 - doorOpen * 0.8), yy); ctx.stroke();
        }
        ctx.fillStyle = '#8a8578';
        ctx.beginPath(); ctx.arc(dtx + (dbx - dtx) * (1 - doorOpen * 0.8) - 12 * cam.z, groundY - 160 * cam.z, 5 * cam.z, 0, TAU); ctx.fill();
        ctx.restore();
      } else {
        ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 8 * cam.z;
        ctx.beginPath(); ctx.moveTo(dtx, dty); ctx.lineTo(dtx + 30 * cam.z, dty + 60 * cam.z);
        ctx.moveTo(dtx, groundY); ctx.lineTo(dtx + 40 * cam.z, groundY - 120 * cam.z); ctx.stroke();
        ctx.fillStyle = '#241f1a';
        for (let i = 0; i < 5; i++) {
          const sxp = dtx + 10 + i * 24 * cam.z;
          ctx.beginPath(); ctx.moveTo(sxp, dty + 20 * cam.z); ctx.lineTo(sxp + 14 * cam.z, groundY); ctx.lineTo(sxp + 30 * cam.z, groundY); ctx.lineTo(sxp + 10 * cam.z, dty + 30 * cam.z); ctx.closePath(); ctx.fill();
        }
      }
      // door frame — jamb + lintel so the doorway always reads
      ctx.strokeStyle = '#4a4034'; ctx.lineWidth = 7 * cam.z;
      ctx.beginPath();
      ctx.moveTo(dtx - 5 * cam.z, groundY); ctx.lineTo(dtx - 5 * cam.z, dty - 5 * cam.z); ctx.lineTo(dbx + 5 * cam.z, dty - 5 * cam.z); ctx.lineTo(dbx + 5 * cam.z, groundY);
      ctx.stroke();
      ctx.fillStyle = '#57503f';
      ctx.fillRect(dtx - 9 * cam.z, dty - 12 * cam.z, (dbx - dtx) + 18 * cam.z, 8 * cam.z);
      // hall coat hooks
      ctx.strokeStyle = '#2a2e2a'; ctx.lineWidth = 3 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(955), toY(660)); ctx.lineTo(toS(955), toY(720)); ctx.stroke();
    }

    // ── living room (940-1420): couch, window, clock, fireplace + mantel ──
    {
      drawRoom(ctx, toS(940), toS(1420), toY(GC), groundY, cam, '#1c1f1c', '#252a22');
      const lit = R.lightsOn;
      if (lit > 0.02) {
        const gl = ctx.createRadialGradient(toS(1180), toY(560), 30, toS(1180), toY(560), 560 * cam.z);
        gl.addColorStop(0, `rgba(214,196,150,${0.16 * lit})`);
        gl.addColorStop(1, 'rgba(214,196,150,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(toS(940), toY(GC), toS(1420) - toS(940), groundY - toY(GC));
      }
      // couch (0.85m back: y 740-880)
      ctx.fillStyle = '#262b2a';
      ctx.fillRect(toS(990), toY(740), toS(1130) - toS(990), groundY - toY(740));
      ctx.fillStyle = '#2c3230';
      ctx.fillRect(toS(980), toY(770), toS(1140) - toS(980), 26 * cam.z);
      ctx.fillStyle = '#20252a';
      ctx.fillRect(toS(990), toY(700), 16 * cam.z, toY(770) - toY(700));
      // window (sill 1m = 714, top 1.3m higher = 499; x 1020-1180)
      const wx0 = toS(1020), wx1 = toS(1180), wy0 = toY(499), wy1 = toY(714);
      // moonlit night sky brightens behind the Wolf-Man so his silhouette reads
      const wwx = R.wolfWindow;
      ctx.fillStyle = wwx > 0.01 ? `rgb(${Math.round(4 + 16 * wwx)},${Math.round(6 + 24 * wwx)},${Math.round(11 + 42 * wwx)})` : '#04060b';
      ctx.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
      if (wwx > 0.01) {
        const mg = ctx.createRadialGradient((wx0 + wx1) / 2, wy0 + (wy1 - wy0) * 0.3, 8, (wx0 + wx1) / 2, wy0 + (wy1 - wy0) * 0.3, (wx1 - wx0) * 0.9);
        mg.addColorStop(0, `rgba(150,170,205,${0.14 * wwx})`);
        mg.addColorStop(1, 'rgba(150,170,205,0)');
        ctx.fillStyle = mg;
        ctx.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
      }
      // the Wolf-Man pressed against the glass
      if (R.wolfWindow > 0.01) {
        ctx.save();
        ctx.beginPath(); ctx.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); ctx.clip();
        const wxs = (wx0 + wx1) / 2;
        drawWolf(ctx, wxs, wy1 + 40 * cam.z, 0.83 * cam.z, 0.72, { alpha: R.wolfWindow, eyesGlow: 1, pressed: true, amp: 0.06, ph: t * 1.3 });
        ctx.restore();
      }
      // rain streaks on the glass
      if (R.rain > 0.02) {
        const rg = mulberry32(29);
        ctx.strokeStyle = `rgba(150,170,180,${0.2 * R.rain})`; ctx.lineWidth = 1.4;
        for (let i = 0; i < 22; i++) {
          const rx = wx0 + rg() * (wx1 - wx0), ry = wy0 + rg() * (wy1 - wy0);
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + (10 + rg() * 16) * cam.z); ctx.stroke();
        }
      }
      // moonlight + glass frame
      ctx.strokeStyle = '#2e3338'; ctx.lineWidth = 6 * cam.z;
      ctx.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
      ctx.lineWidth = 3.4 * cam.z;
      ctx.beginPath(); ctx.moveTo((wx0 + wx1) / 2, wy0); ctx.lineTo((wx0 + wx1) / 2, wy1);
      ctx.moveTo(wx0, (wy0 + wy1) / 2); ctx.lineTo(wx1, (wy0 + wy1) / 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,205,215,0.14)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(wx0 + 8, wy1 - 12); ctx.lineTo(wx0 + 60 * cam.z, wy0 + 8); ctx.stroke();
      // wall clock
      drawClock(ctx, toS(1240), toY(560), cam.z, R.clock);
      // fireplace + mantel (mantel shelf at 1.25m = 672)
      ctx.fillStyle = '#23262b';
      ctx.fillRect(toS(1280), toY(560), toS(1420) - toS(1280), groundY - toY(560));
      ctx.fillStyle = '#08090b';
      ctx.fillRect(toS(1305), toY(700), toS(1395) - toS(1305), groundY - toY(700));
      ctx.fillStyle = '#2c3036';
      ctx.fillRect(toS(1270), toY(672), toS(1430) - toS(1270), 12 * cam.z);
      ctx.fillStyle = '#31363c';
      ctx.fillRect(toS(1270), toY(660), toS(1430) - toS(1270), 12 * cam.z);
      if (lit > 0.02) {
        ctx.fillStyle = `rgba(240,226,190,${0.55 * lit})`;
        ctx.fillRect(toS(1305), toY(700) - 3, toS(1395) - toS(1305), 3);
      }
      // the two heads on the mantel
      if (R.headsSpot === 1) {
        const fy2 = toY(660);
        drawStoneHead(ctx, toS(1322), fy2 - 12 * cam.z, cam.z, R.headsFace, 0, R.headsGlow);
        drawStoneHead(ctx, toS(1378), fy2 - 12 * cam.z, cam.z, R.headsFace, 0, R.headsGlow);
      }
      // family photo frame knocked face-down on the mantel
      ctx.fillStyle = '#2a2622';
      ctx.fillRect(toS(1250), toY(650), 34 * cam.z, 10 * cam.z);
    }

    // ── staircase (1420-1840): 14 steps, 30px rise / 30px run ──
    {
      for (let k = 0; k < 14; k++) {
        const sxp = toS(1420 + k * 30);
        const syp = toY(GY - (k + 1) * 30);
        ctx.fillStyle = '#231f1a';
        ctx.fillRect(sxp, syp, toS(1450 + k * 30) - sxp, groundY - syp);
        ctx.fillStyle = '#2e2a23';
        ctx.fillRect(sxp, syp - 5 * cam.z, toS(1450 + k * 30) - sxp, 7 * cam.z);
      }
      // banister
      ctx.strokeStyle = '#33302a'; ctx.lineWidth = 5 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(1420), toY(GY - 90)); ctx.lineTo(toS(1840), toY(UY - 90)); ctx.stroke();
      // under-stair shadow
      ctx.fillStyle = 'rgba(4,5,7,0.5)';
      ctx.beginPath();
      ctx.moveTo(toS(1420), groundY); ctx.lineTo(toS(1420), toY(GY - 60)); ctx.lineTo(toS(1560), groundY);
      ctx.closePath(); ctx.fill();
    }

    // ── kitchen (1860-2260, under the upper floor): table, chairs, counter, fridge ──
    {
      drawRoom(ctx, toS(1860), toS(2240), toY(UY), groundY, cam, '#1b1e1b', '#232722');
      const lit = R.lightsOn;
      if (lit > 0.02) {
        const gl = ctx.createRadialGradient(toS(2040), toY(600), 20, toS(2040), toY(600), 480 * cam.z);
        gl.addColorStop(0, `rgba(206,192,158,${0.13 * lit})`);
        gl.addColorStop(1, 'rgba(206,192,158,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(toS(1860), toY(UY), toS(2240) - toS(1860), groundY - toY(UY));
      }
      // table (0.75m: top 755), laptop
      ctx.fillStyle = '#2e2a24';
      ctx.fillRect(toS(1950), toY(755), toS(2110) - toS(1950), 10 * cam.z);
      ctx.fillStyle = '#262219';
      ctx.fillRect(toS(1968), toY(755), 12 * cam.z, groundY - toY(755));
      ctx.fillRect(toS(2090), toY(755), 12 * cam.z, groundY - toY(755));
      // laptop (30cm wide)
      if (R.laptopOn > 0.02) {
        const lx = toS(2018), ly = toY(755);
        ctx.fillStyle = '#101318';
        ctx.beginPath(); ctx.moveTo(lx - 30 * cam.z, ly); ctx.lineTo(lx + 26 * cam.z, ly); ctx.lineTo(lx + 26 * cam.z, ly - 44 * cam.z); ctx.lineTo(lx - 30 * cam.z, ly - 44 * cam.z); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(140,190,200,${0.32 * R.laptopOn})`;
        ctx.fillRect(lx - 27 * cam.z, ly - 41 * cam.z, 50 * cam.z, 34 * cam.z);
        ctx.fillStyle = '#101318';
        ctx.fillRect(lx - 34 * cam.z, ly - 4 * cam.z, 64 * cam.z, 5 * cam.z);
      }
      // chairs
      ctx.fillStyle = '#26221c';
      ctx.fillRect(toS(1925), toY(790), 10 * cam.z, groundY - toY(790));
      ctx.fillRect(toS(1925), toY(790), 30 * cam.z, 8 * cam.z);
      ctx.fillRect(toS(2130), toY(790), 10 * cam.z, groundY - toY(790));
      ctx.fillRect(toS(2112), toY(790), 28 * cam.z, 8 * cam.z);
      // counter (0.95m: top 722) + fridge (1.8m)
      ctx.fillStyle = '#262a26';
      ctx.fillRect(toS(2150), toY(722), toS(2240) - toS(2150), groundY - toY(722));
      ctx.fillStyle = '#2e3330';
      ctx.fillRect(toS(2150), toY(722), toS(2240) - toS(2150), 8 * cam.z);
      ctx.fillStyle = '#5a5e5c';
      ctx.fillRect(toS(2160), toY(712), 14 * cam.z, 6 * cam.z);
      ctx.fillRect(toS(2186), toY(712), 14 * cam.z, 6 * cam.z);
      ctx.fillStyle = '#33383a';
      ctx.fillRect(toS(1866), toY(580), toS(1920) - toS(1866), groundY - toY(580));
      ctx.strokeStyle = '#454b4e'; ctx.lineWidth = 2;
      ctx.strokeRect(toS(1866), toY(580), toS(1920) - toS(1866), groundY - toY(580));
      // pendant lamp
      ctx.strokeStyle = '#2a2e2a'; ctx.lineWidth = 3 * cam.z;
      ctx.beginPath(); ctx.moveTo(toS(2040), toY(UY)); ctx.lineTo(toS(2040), toY(640)); ctx.stroke();
      ctx.fillStyle = R.lightsOn > 0.4 ? '#e8dcbe' : '#2c3034';
      ctx.beginPath(); ctx.arc(toS(2040), toY(632), 10 * cam.z, 0, TAU); ctx.fill();
      // the heads on the kitchen table
      if (R.headsSpot === 2) {
        const fy2 = toY(748);
        drawStoneHead(ctx, toS(1988), fy2 - 12 * cam.z, cam.z, R.headsFace, 0, 0);
        drawStoneHead(ctx, toS(2044), fy2 - 12 * cam.z, cam.z, R.headsFace, 0, 0);
      }
    }

    // ── upper floor slab + landing ──
    {
      ctx.fillStyle = '#20241f';
      ctx.fillRect(toS(1840), toY(UY), toS(2260) - toS(1840), 20 * cam.z);
      ctx.fillStyle = '#2b302a';
      ctx.fillRect(toS(1840), toY(UY) - 6 * cam.z, toS(2260) - toS(1840), 7 * cam.z);
      drawRoom(ctx, toS(1840), toS(1960), toY(UCEIL), toY(UY), cam, '#191c1a', '#21251f');
    }

    // ── bedroom (1960-2260, upper floor) ──
    {
      drawRoom(ctx, toS(1960), toS(2240), toY(UCEIL), toY(UY), cam, '#1d1e24', '#252630');
      const lit = R.bedLamp > 0.02 ? R.bedLamp : R.lightsOn;
      if (lit > 0.02) {
        const gl = ctx.createRadialGradient(toS(2100), toY(200), 20, toS(2100), toY(200), 460 * cam.z);
        gl.addColorStop(0, `rgba(226,196,150,${0.15 * lit})`);
        gl.addColorStop(1, 'rgba(226,196,150,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(toS(1960), toY(UCEIL), toS(2240) - toS(1960), toY(UY) - toY(UCEIL));
      }
      // bedroom door (2.05m: top 120; x 1980-2080)
      const bdBend = R.bdBedBend != null ? R.bdBedBend : 0, bdBroke = R.bdBreak;
      const bx0 = toS(1980), bx1 = toS(2080), bty = toY(120), bfly = toY(UY);
      ctx.fillStyle = '#08090c';
      ctx.fillRect(bx0, bty, bx1 - bx0, bfly - bty);
      if (bdBroke < 0.95) {
        ctx.save();
        if (bdBend > 0.01) {
          ctx.translate(bx1, bfly);
          ctx.transform(1, 0, 0.18 * bdBend, 1 - 0.06 * bdBend, 0, 0);
          ctx.translate(-bx1, -bfly);
        }
        ctx.fillStyle = '#2a2521';
        ctx.fillRect(bx0 + (bx1 - bx0) * R.bdOpen, bty, (bx1 - bx0) * (1 - R.bdOpen), bfly - bty);
        ctx.strokeStyle = '#181410'; ctx.lineWidth = 3;
        for (let i = 1; i < 4; i++) {
          const yy = bty + (bfly - bty) * i / 4;
          ctx.beginPath(); ctx.moveTo(bx0 + (bx1 - bx0) * R.bdOpen, yy); ctx.lineTo(bx1, yy); ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.strokeStyle = '#2a2521'; ctx.lineWidth = 8 * cam.z;
        ctx.beginPath(); ctx.moveTo(bx1, bty); ctx.lineTo(bx1 - 40 * cam.z, bty + 80 * cam.z);
        ctx.moveTo(bx1, bfly); ctx.lineTo(bx1 - 50 * cam.z, bfly - 160 * cam.z); ctx.stroke();
        ctx.fillStyle = '#241f1a';
        for (let i = 0; i < 5; i++) {
          const sxp = bx1 - 20 * cam.z - i * 26 * cam.z;
          ctx.beginPath(); ctx.moveTo(sxp, bty + 24 * cam.z); ctx.lineTo(sxp - 14 * cam.z, bfly); ctx.lineTo(sxp - 30 * cam.z, bfly); ctx.lineTo(sxp - 12 * cam.z, bty + 34 * cam.z); ctx.closePath(); ctx.fill();
        }
      }
      // bedroom door frame — jamb + lintel
      ctx.strokeStyle = '#4a4034'; ctx.lineWidth = 7 * cam.z;
      ctx.beginPath();
      ctx.moveTo(bx0 - 5 * cam.z, bfly); ctx.lineTo(bx0 - 5 * cam.z, bty - 5 * cam.z); ctx.lineTo(bx1 + 5 * cam.z, bty - 5 * cam.z); ctx.lineTo(bx1 + 5 * cam.z, bfly);
      ctx.stroke();
      ctx.fillStyle = '#57503f';
      ctx.fillRect(bx0 - 9 * cam.z, bty - 12 * cam.z, (bx1 - bx0) + 18 * cam.z, 8 * cam.z);
      // nightstand + lamp
      ctx.fillStyle = '#2a2620';
      ctx.fillRect(toS(2088), toY(390), toS(2128) - toS(2088), toY(UY) - toY(390));
      if (R.bedLamp > 0.02) {
        ctx.fillStyle = `rgba(238,214,170,${0.8 * R.bedLamp})`;
        ctx.beginPath(); ctx.arc(toS(2108), toY(368), 9 * cam.z, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#3a352c'; ctx.lineWidth = 3 * cam.z;
        ctx.beginPath(); ctx.moveTo(toS(2108), toY(390)); ctx.lineTo(toS(2108), toY(376)); ctx.stroke();
      }
      // bed (mattress top 0.55m: 370)
      ctx.fillStyle = '#26232e';
      ctx.fillRect(toS(2140), toY(370), toS(2250) - toS(2140), toY(UY) - toY(370));
      ctx.fillStyle = '#33303e';
      ctx.fillRect(toS(2132), toY(370), toS(2250) - toS(2132), 14 * cam.z);
      ctx.fillStyle = '#2a2734';
      ctx.fillRect(toS(2132), toY(310), 16 * cam.z, toY(370) - toY(310));
      ctx.fillStyle = '#3d3a4a';
      ctx.fillRect(toS(2148), toY(382), 36 * cam.z, 12 * cam.z);
      // rug
      ctx.fillStyle = 'rgba(70,60,52,0.4)';
      ctx.beginPath(); ctx.ellipse(toS(2140), toY(UY) + 4 * cam.z, 90 * cam.z, 10 * cam.z, 0, 0, TAU); ctx.fill();
    }

    // ── claw slashes on the bedroom door ──
    if (R.claws > 0.01) {
      ctx.strokeStyle = `rgba(180,150,120,${0.5 * R.claws})`;
      ctx.lineWidth = 3 * cam.z;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(toS(2020 + i * 18), toY(220));
        ctx.lineTo(toS(2000 + i * 18), toY(400));
        ctx.stroke();
      }
    }

    // ── the Wolf-Man (outside at the window / inside / on the stairs / bedroom) ──
    if (R.wolfIn > 0.01) {
      const wspd = Math.abs(kfValLin(S.wolfX, t + 0.15, R.wolfX) - kfValLin(S.wolfX, t - 0.15, R.wolfX)) / 0.3;
      drawWolf(ctx, toS(R.wolfX), toY(R.wolfY), cam.z * 1.0, R.wolfCrouch, {
        alpha: R.wolfIn * (1 - R.wolfSmoke), eyesGlow: R.wolfEyes, smoke: R.wolfSmoke,
        amp: clamp(wspd / 70, 0.06, 1), ph: R.wolfX * 0.05,
      });
    }

    // ── the note under the door (drawn late so no room wall paints over it) ──
    if (R.noteOut > 0.01 && R.noteHeld < 0.5) {
      const nx = toS(940) + 40 * cam.z * R.noteOut;
      ctx.save();
      ctx.translate(nx, toY(GY) - 4 * cam.z);
      ctx.rotate(-0.04);
      ctx.fillStyle = '#cfc9b8';
      ctx.fillRect(0, -26 * cam.z, 40 * cam.z, 26 * cam.z);
      ctx.strokeStyle = '#8a8474'; ctx.lineWidth = 1.2;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(4 * cam.z, -26 * cam.z + i * 6 * cam.z); ctx.lineTo(36 * cam.z, -26 * cam.z + i * 6 * cam.z); ctx.stroke();
      }
      ctx.restore();
    }

    // ── the heads: in the mud / carried / on the floor / shattering ──
    if (R.headsSpot === 0 && R.headsCarried < 0.5) {
      const hx = toS(R.headsX), hy = toY(R.headsY);
      if (R.headsOne > 0.5) {
        drawStoneHead(ctx, hx, hy, cam.z, R.headsFace, 1, 0);
      } else {
        drawStoneHead(ctx, hx - 12 * cam.z, hy, cam.z, R.headsFace, 0, 0);
        drawStoneHead(ctx, hx + 12 * cam.z, hy + 3 * cam.z, cam.z, R.headsFace, 0, 0);
      }
      if (R.headsY > 800) {
        ctx.fillStyle = 'rgba(30,32,22,0.7)';
        ctx.beginPath(); ctx.ellipse(hx, hy + 12 * cam.z, 20 * cam.z, 6 * cam.z, 0, 0, TAU); ctx.fill();
      }
    }
    if (R.shatterT > 0.01 && R.shatterT < 1.4) {
      const p = R.shatterT;
      const rg = mulberry32(71);
      for (let i = 0; i < 42; i++) {
        const an = rg() * TAU, sp = (30 + rg() * 120) * cam.z * Math.min(1, p * 2.2);
        const dx2 = Math.cos(an) * sp, dy2 = Math.sin(an) * sp * 0.7 - p * p * 60 * cam.z;
        ctx.fillStyle = `rgba(106,103,94,${clamp(1 - p / 1.4, 0, 1) * 0.9})`;
        ctx.fillRect(toS(R.shatterX) + dx2, toY(R.shatterY) + dy2, 3 * cam.z, 3 * cam.z);
      }
    }
    if (R.shatterT >= 1.4) {
      ctx.fillStyle = '#55534b';
      ctx.beginPath(); ctx.ellipse(toS(R.shatterX), toY(R.shatterY) + 4 * cam.z, 26 * cam.z, 6 * cam.z, 0, 0, TAU); ctx.fill();
    }

    // ── characters ──
    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.brother;
      const st = {
        x: toS(c.x), y: toY(c.y), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep, smile: c.smile,
        torchA: kfValLin(c.torchA, t, 0), shovelA: kfValLin(c.shovelA, t, 0.35),
        torchDir: c.torchDir, torchBoost: c.torchBoost,
        batA: kfVal(c.batA, t, 1), eyesRed: kfVal(c.eyesRed, t, 0),
      };
      drawStick(ctx, st, pal, t, name.length * 7.3);
      if (st.torchScreen) c.torchScreen = st.torchScreen;
    }
    return { toS, toY };
  }

  function drawHUD(ctx, t, S, R) {
    const mins = R.clock;
    const hh24 = Math.floor(mins / 60) % 24, mm = Math.floor(mins % 60);
    const label = (hh24 > 12 ? hh24 - 12 : hh24) + ':' + String(mm).padStart(2, '0') + ' AM';
    ctx.fillStyle = 'rgba(8,10,9,0.72)';
    ctx.beginPath(); ctx.roundRect(W - 224, 30, 190, 58, 10); ctx.fill();
    ctx.strokeStyle = '#2c332e'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#c8d2c2';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
    ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center';
    ctx.fillText(label, W - 129, 70);
    ctx.shadowBlur = 0;
  }

  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      flick: 0.85 + 0.15 * Math.sin(t * 6.3) * Math.sin(t * 2.2),
      lightsOn: kfVal(S.lightsOn, t, 0),
      bedLamp: kfVal(S.bedLamp, t, 0),
      doorOpen: kfVal(S.doorOpen, t, 0),
      doorBend: kfVal(S.doorBend, t, 0),
      doorBreak: kfVal(S.doorBreak, t, 0),
      bdOpen: kfVal(S.bdOpen, t, 0),
      bdBedBend: kfVal(S.bdBend, t, 0),
      bdBreak: kfVal(S.bdBreak, t, 0),
      noteOut: kfValLin(S.noteOut, t, 0),
      noteHeld: kfVal(S.noteHeld, t, 0),
      headsSpot: kfVal(S.headsSpot, t, 0),
      headsCarried: kfVal(S.headsCarried, t, 0),
      headsCarrier: kfVal(S.headsCarrier, t, 0),
      headsOne: kfVal(S.headsOne, t, 0),
      stuckShovel: kfVal(S.stuckShovel, t, 0),
      headsX: kfValLin(S.headsX, t, 450),
      headsY: kfValLin(S.headsY, t, 905),
      headsFace: kfVal(S.headsFace, t, 0),
      headsGlow: kfVal(S.headsGlow, t, 0),
      wolfWindow: kfVal(S.wolfWindow, t, 0),
      wolfIn: kfVal(S.wolfIn, t, 0),
      wolfX: kfValLin(S.wolfX, t, 800),
      wolfY: kfValLin(S.wolfY, t, GY),
      wolfCrouch: kfVal(S.wolfCrouch, t, 0),
      wolfEyes: kfVal(S.wolfEyes, t, 1),
      wolfSmoke: kfVal(S.wolfSmoke, t, 0),
      claws: kfVal(S.claws, t, 0),
      laptopOn: kfVal(S.laptopOn, t, 0),
      rain: kfVal(S.rain, t, 0),
      shatterT: kfValLin(S.shatterT, t, 0),
      shatterX: kfValLin(S.shatterX, t, 2150),
      shatterY: kfValLin(S.shatterY, t, 440),
      clock: kfValLin(S.clock, t, 1800),
      hudOn: kfVal(S.hudOn, t, 0),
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
      const y = c.yk ? kfValLin(c.yk, t, c.y || GY) : (c.y || GY);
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
        torchA: kfValLin(c.torchA, t, 0), shovelA: kfValLin(c.shovelA, t, 0.35),
        torchDir: kfValLin(c.torchDir, t, 1),
        torchBoost: dark > 0.05 ? 1 + dark * 1.9 : 1,
        batA: kfVal(c.batA, t, 1), eyesRed: kfVal(c.eyesRed, t, 0),
      };
    }
    S._chars = chars;

    // heads carried in a character's hands override the spot placement
    const bc = R.headsCarrier > 0.5 ? (chars.sister || chars.brother) : chars.brother;
    if (R.headsCarried > 0.5 && bc) {
      R.headsX = bc.x + 62;
      R.headsY = bc.y - 192 * (bc.h / 300);
      R.headsSpot = 0;
      R.headsCarried = 0;
    }

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
    drawWorld(ctx, t, S, R);
    ctx.restore();

    if (dark > 0.01) {
      ctx.fillStyle = `rgba(2,3,6,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
    // the Wolf-Man's eyes are emissive — they pierce the darkness overlay
    if (dark > 0.05 && (R.wolfWindow > 0.01 || R.wolfIn > 0.01)) {
      const tsx = wx => (wx - cam.cx) * cam.z + 960, tsy = wy => (wy - 560) * cam.z + 580;
      const em = (a, sx, fy, k, cr) => {
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(sx, fy);
        ctx.fillStyle = '#ff4040'; ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 26;
        ctx.beginPath(); ctx.arc(-60 * k, -340 * k * cr, 6.4 * k, 0, TAU); ctx.arc(-40 * k, -342 * k * cr, 6.4 * k, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0; ctx.restore();
      };
      if (R.wolfWindow > 0.01) em(R.wolfWindow, (tsx(1020) + tsx(1180)) / 2, tsy(714) + 40 * cam.z, 0.83 * cam.z, 0.698);
      if (R.wolfIn > 0.01) em(R.wolfIn * (1 - R.wolfSmoke), tsx(R.wolfX), tsy(R.wolfY), cam.z, 1 - 0.42 * clamp(R.wolfCrouch, 0, 1));
    }
    // the flashlight beam is emissive — it cuts through the darkness overlay
    const bch = chars.brother;
    if (dark > 0.05 && bch && bch.torchScreen && bch.torchA > 0.02) {
      const [bx2, by2, bdir] = bch.torchScreen;
      const z = cam.z;
      ctx.save();
      ctx.translate(bx2, by2); ctx.scale(bdir, 1);
      ctx.fillStyle = `rgba(255,250,224,${0.5 * bch.torchA})`;
      ctx.beginPath(); ctx.moveTo(6 * z, -4 * z); ctx.lineTo(640 * z, -190 * z); ctx.lineTo(640 * z, 120 * z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,250,228,${0.3 * bch.torchA})`;
      ctx.beginPath(); ctx.moveTo(6 * z, -4 * z); ctx.lineTo(640 * z, -60 * z); ctx.lineTo(640 * z, 40 * z); ctx.closePath(); ctx.fill();
      const lg = ctx.createRadialGradient(8 * z, 0, 1, 8 * z, 0, 60 * z);
      lg.addColorStop(0, `rgba(255,252,236,${0.95 * bch.torchA})`);
      lg.addColorStop(1, 'rgba(255,252,236,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(-52 * z, -60 * z, 120 * z, 120 * z);
      ctx.restore();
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
        ctx.fillStyle = '#8a9a6f'; ctx.font = 'bold 30px Arial';
        ctx.fillText(S.title || 'THE HEXHAM HEADS', W / 2, H / 2 - 70);
      }
      let fs2 = 84;
      ctx.font = `bold ${fs2}px Arial`;
      while (fs2 > 30 && ctx.measureText(c.txt).width > W * 0.86) { fs2 -= 3; ctx.font = `bold ${fs2}px Arial`; }
      ctx.fillStyle = c.red ? '#d93434' : '#ece7d8';
      ctx.shadowColor = c.red ? '#300a0a' : '#000'; ctx.shadowBlur = 24;
      ctx.fillText(c.txt, W / 2, H / 2 + 30);
      ctx.shadowBlur = 0;
      let ss2 = 24;
      ctx.font = `${ss2}px Arial`;
      if (c.sub) while (ss2 > 14 && ctx.measureText(c.sub).width > W * 0.86) { ss2 -= 2; ctx.font = `${ss2}px Arial`; }
      ctx.fillStyle = c.red ? '#7c4a4a' : '#6d7f8c';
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
