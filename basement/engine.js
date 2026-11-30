'use strict';
// THE BASEMENT TAPES — a ~6:40 stickman analog-horror thriller rendered in code.
// The 4:17-film grammar: three continuous worlds (the basement, the night bedroom,
// the car), a shot list that travels them, fullscreen VHS / camera-playback cuts
// with timestamps and tracking lines, a tall figure that exists on tape first and
// in the room second, and a fully procedural soundtrack. Deterministic: renderFrame(ctx, t, S).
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
    point:  { lean: -0.04, headTilt: 0.1, headTurn: 0, crouch: 0, Ls: 4, Le: 6, Rs: 102, Re: -6, Lh: -2, Lk: 2, Rh: 2, Rk: -2, phase: 0, cycle: 0 },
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

  const HOME_PAL = { line: '#e9edf2', shadow: 'rgba(8,12,20,0.7)', blur: 20 };
  const SPOUSE_PAL = { line: '#dfe4ec', shadow: 'rgba(8,12,20,0.7)', blur: 18 };
  const FIG_PAL = { line: '#0a0c10', shadow: 'rgba(0,0,0,0.85)', blur: 22, rim: '#76839a' };
  const FEED_BG = '#23262c';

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
    if (pal.rim) { ctx.shadowColor = pal.rim; ctx.shadowBlur = 16; }
    ctx.translate(x, y + bob);
    ctx.rotate(lean);

    if (pose.lie > 0.5) {
      const br = st.breath != null ? st.breath : Math.sin(t * (st.breathRate || 1.6)) * 2.2 * s;
      ctx.strokeStyle = pal.line; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw * 0.95;
      const mx = -110 * s, my = -46 * s + br * 0.4;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 130 * s, my - 8 * s - br * 0.5); ctx.stroke();
      const hx = mx - 34 * s, hy = my - 20 * s - br;
      ctx.beginPath(); ctx.moveTo(mx + 2 * s, my); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx - 4 * s, hy - 6 * s, 24 * s, 0, TAU); ctx.stroke();
      if (st.eyes && st.eyes > 0.5) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0a0d12';
        ctx.beginPath(); ctx.arc(hx - 12 * s, hy - 8 * s, 3.4 * s, 0, TAU); ctx.arc(hx - 2 * s, hy - 10 * s, 3.4 * s, 0, TAU); ctx.fill();
      }
      const legEnd = mx + 130 * s;
      ctx.beginPath(); ctx.moveTo(legEnd, my - 6 * s); ctx.lineTo(legEnd + 52 * s, my + 2 * s); ctx.lineTo(legEnd + 46 * s, my + 34 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(legEnd + 6 * s, my + 8 * s); ctx.lineTo(legEnd + 66 * s, my + 16 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx + 40 * s, my - 6 * s); ctx.lineTo(mx + 76 * s, my - 22 * s); ctx.stroke();
      ctx.restore();
      return { ankleW: null };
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
    seg(hipW, hipY, Rh, legL, Rk, legS);
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
    const shW = 20 * s * bw;
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    if (st.acc && st.acc.includes('tape')) {
      ctx.strokeStyle = '#3a424e'; ctx.lineWidth = 2 * s;
      ctx.fillStyle = '#0b0d10';
      ctx.fillRect(handR[0] - 12 * s, handR[1] - 16 * s, 46 * s, 28 * s);
      ctx.strokeRect(handR[0] - 12 * s, handR[1] - 16 * s, 46 * s, 28 * s);
      ctx.fillStyle = '#d8d5cc';
      ctx.fillRect(handR[0] - 8 * s, handR[1] - 14 * s, 38 * s, 11 * s);
      if (st.label) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#14161a';
        ctx.font = `bold ${8 * s}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText(st.label, handR[0] + 11 * s, handR[1] - 5.5 * s);
        ctx.lineWidth = lw;
      }
    }
    if (st.acc && st.acc.includes('cam')) {
      ctx.fillStyle = '#161b22';
      ctx.fillRect(handR[0] - 8 * s, handR[1] - 12 * s, 30 * s, 20 * s);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2.2 * s;
      ctx.strokeRect(handR[0] - 8 * s, handR[1] - 12 * s, 30 * s, 20 * s);
      ctx.fillStyle = '#2c3a52';
      ctx.beginPath(); ctx.arc(handR[0] + 14 * s, handR[1] - 2 * s, 5 * s, 0, TAU); ctx.fill();
      ctx.lineWidth = lw;
    }
    const hr = 25 * s;
    ctx.strokeStyle = pal.line; ctx.fillStyle = pal.line;
    ctx.beginPath(); ctx.arc(0, headY, hr, 0, TAU); ctx.fill();
    if (st.eyes && st.eyes > 0.5) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a0d12';
      const off = (st.eyeDir || 0) * 7 * s;
      ctx.beginPath(); ctx.arc(-7 * s + off, headY - 4 * s, 3.6 * s, 0, TAU); ctx.arc(7 * s + off, headY - 4 * s, 3.6 * s, 0, TAU); ctx.fill();
    }
    ctx.restore();
    return {};
  }

  let STORY = null;

  // ── the basement ──
  const BULB = { x: 640, y: 165 };
  const CRATE = { x0: 540, x1: 780, top: 700 };
  const TV = { x: 950, y: 470, w: 210, h: 200 };
  const DECK = { x: 958, y: 676, w: 194, h: 34 };

  function drawBasement(ctx, t, R, cam, tvRect) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    const z = cam.z;
    ctx.fillStyle = '#17191e';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#101216';
    ctx.fillRect(0, ty(FLOOR), W, H);
    // concrete stains
    const rg = mulberry32(11);
    ctx.fillStyle = 'rgba(10,12,16,0.5)';
    for (let i = 0; i < 8; i++) ctx.fillRect(tx(80 + rg() * 1500), ty(200 + rg() * 500), (30 + rg() * 90) * z, (60 + rg() * 160) * z);
    // bulb + light cone
    const sway = Math.sin(t * 0.7) * 26 * z;
    const bx = tx(BULB.x) + sway, by = ty(BULB.y);
    ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, by - 12 * z); ctx.stroke();
    const on = R.bulbOn * (R.flick > 0.02 ? R.flick : 1);
    if (on > 0.02) {
      const cone = ctx.createRadialGradient(bx, by, 10 * z, bx, by, 900 * z);
      cone.addColorStop(0, `rgba(255,236,190,${0.30 * on})`);
      cone.addColorStop(0.5, `rgba(255,232,180,${0.10 * on})`);
      cone.addColorStop(1, 'rgba(255,232,180,0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(255,244,214,${0.85 * on})`;
      ctx.shadowColor = '#ffe9b0'; ctx.shadowBlur = 26 * on;
      ctx.beginPath(); ctx.ellipse(bx, by, 17 * z, 22 * z, 0, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // dust motes in the cone
    const mg = mulberry32(Math.floor(t * 30) * 57 + 9);
    ctx.fillStyle = `rgba(230,220,190,${0.10 * on})`;
    for (let i = 0; i < 26; i++) {
      const mxp = bx + (mg() - 0.5) * 620 * z, myp = by + mg() * (FLOOR - BULB.y) * z * 0.9;
      ctx.fillRect(mxp, myp, 2.4, 2.4);
    }
    // box stacks
    const stack = (x0, y0, w, hgt, seed) => {
      const g = mulberry32(seed);
      let yy = y0;
      while (yy < y0 + hgt) {
        const bw2 = w * (0.7 + g() * 0.3);
        ctx.fillStyle = g() > 0.5 ? '#3a332a' : '#423a2e';
        ctx.fillRect(tx(x0 + (w - bw2) * g()), ty(yy), bw2 * z, Math.min(70, y0 + hgt - yy) * z);
        ctx.strokeStyle = 'rgba(20,17,12,0.8)'; ctx.lineWidth = 3 * z;
        ctx.strokeRect(tx(x0 + (w - bw2) * g()), ty(yy), bw2 * z, Math.min(70, y0 + hgt - yy) * z);
        yy += 74;
      }
    };
    stack(140, 480, 240, 250, 5);
    stack(340, 540, 200, 190, 6);
    stack(1240, 460, 260, 270, 7);
    stack(1060, 560, 160, 170, 8);
    // tarp
    ctx.fillStyle = '#2c3038';
    ctx.beginPath();
    ctx.moveTo(tx(60), ty(FLOOR)); ctx.lineTo(tx(150), ty(430)); ctx.lineTo(tx(300), ty(500)); ctx.lineTo(tx(360), ty(FLOOR));
    ctx.closePath(); ctx.fill();
    // crate with tapes
    const c0 = tx(CRATE.x0), c1 = tx(CRATE.x1), ct = ty(CRATE.top), cf = ty(FLOOR);
    ctx.fillStyle = '#4a3b28';
    ctx.fillRect(c0, ct + 60 * z, c1 - c0, cf - ct - 60 * z);
    ctx.strokeStyle = '#241c10'; ctx.lineWidth = 5 * z;
    ctx.strokeRect(c0, ct + 60 * z, c1 - c0, cf - ct - 60 * z);
    ctx.fillStyle = '#3c2f1e';
    ctx.fillRect(c0 - 8 * z, ct + 52 * z, c1 - c0 + 16 * z, 14 * z);
    // tapes in the crate
    const tg = mulberry32(21);
    for (let i = 0; i < 7; i++) {
      const tp0 = c0 + 14 * z + i * ((c1 - c0 - 30 * z) / 7);
      ctx.fillStyle = i === 6 ? '#0d0f13' : '#111419';
      ctx.fillRect(tp0, ct + 66 * z, (c1 - c0 - 36 * z) / 7, 26 * z);
      ctx.fillStyle = i === 6 ? '#e4e0d4' : '#b9b4a6';
      ctx.fillRect(tp0 + 3 * z, ct + 70 * z, ((c1 - c0 - 36 * z) / 7) - 6 * z, 7 * z);
    }
    // CRT on a stool
    if (tvRect) {
      ctx.fillStyle = '#2a2e36';
      ctx.fillRect(tvRect.x - 10 * z, tvRect.y - 10 * z, tvRect.w + 20 * z, tvRect.h + 14 * z);
      ctx.fillStyle = '#22262e';
      ctx.fillRect(tvRect.x + tvRect.w / 2 - 26 * z, tvRect.y + tvRect.h + 4 * z, 52 * z, ty(FLOOR) - (tvRect.y + tvRect.h + 4 * z));
      if (R.tvOn > 0.02) {
        const g = ctx.createRadialGradient(tvRect.x + tvRect.w / 2, tvRect.y + tvRect.h / 2, 20 * z, tvRect.x + tvRect.w / 2, tvRect.y + tvRect.h / 2, 1000 * z);
        g.addColorStop(0, `rgba(180,200,225,${0.20 * R.tvOn})`);
        g.addColorStop(1, 'rgba(180,200,225,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }
    // VHS deck
    if (tvRect) {
      const d0 = tx(DECK.x), d1 = tx(DECK.x + DECK.w), dTop = ty(DECK.y), dBot = ty(DECK.y + DECK.h);
      ctx.fillStyle = '#1c2027';
      ctx.fillRect(d0, dTop, d1 - d0, dBot - dTop);
      ctx.strokeStyle = '#0e1116'; ctx.lineWidth = 3 * z;
      ctx.strokeRect(d0, dTop, d1 - d0, dBot - dTop);
      const slot = R.tape > 0.5 ? '#07090c' : '#0e1218';
      ctx.fillStyle = slot;
      ctx.fillRect(d0 + 24 * z, dTop + 10 * z, (d1 - d0) - 70 * z, 8 * z);
      if (R.tape > 0.5) {
        ctx.fillStyle = `rgba(90,200,120,${0.5 + 0.3 * Math.sin(t * 3)})`;
        ctx.fillRect(d1 - 26 * z, dTop + 9 * z, 8 * z, 8 * z);
      }
    }
    // wall clock (the 11:00 PM reveal)
    const bck = tx(820), bcy = ty(300), bcr = 34 * z;
    ctx.fillStyle = '#c9cdd2';
    ctx.beginPath(); ctx.arc(bck, bcy, bcr, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#22262e'; ctx.lineWidth = 4 * z; ctx.stroke();
    const bmins = R.clock % 1440, bang = (Math.floor(bmins / 60) % 12 / 12) * TAU - Math.PI / 2;
    ctx.strokeStyle = '#1d2126'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(bck, bcy); ctx.lineTo(bck + Math.cos(bang) * 17 * z, bcy + Math.sin(bang) * 17 * z); ctx.stroke();
    const bmang = ((bmins % 60) / 60) * TAU - Math.PI / 2;
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(bck, bcy); ctx.lineTo(bck + Math.cos(bmang) * 27 * z, bcy + Math.sin(bmang) * 27 * z); ctx.stroke();
    if (tvRect && R.tvOn > 0.02) drawTapeFeedInto(ctx, t, R, tvRect, 'vhs');
  }

  // ── the night bedroom ──
  const BED = { x0: 300, x1: 700, top: 740 };
  const BDOOR = { x0: 1300, x1: 1410, top: 440 };
  const TRIPOD = 1040;
  const CHAIRX = 1180;
  const BCLOCK = { x: 200, y: 250 };

  function drawBedroomW(ctx, t, R, cam) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    const z = cam.z;
    const lit = Math.max(R.lightsOn, 0.12);
    ctx.fillStyle = '#111419';
    ctx.fillRect(0, 0, W, H);
    // moonlight window
    ctx.fillStyle = '#181d26';
    ctx.fillRect(tx(760), ty(380), 170 * z, 220 * z);
    if (R.lightsOn <= 0.5) {
      ctx.fillStyle = 'rgba(140,165,205,0.10)';
      ctx.fillRect(tx(760), ty(380), 170 * z, 220 * z);
      ctx.fillStyle = 'rgba(140,165,205,0.05)';
      const wg = ctx.createRadialGradient(tx(845), ty(490), 20 * z, tx(845), ty(490), 700 * z);
      wg.addColorStop(0, 'rgba(140,165,205,0.12)');
      wg.addColorStop(1, 'rgba(140,165,205,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, W, H);
    }
    // ceiling light (on when lightsOn)
    if (R.lightsOn > 0.02) {
      const g = ctx.createRadialGradient(tx(700), ty(200), 20 * z, tx(700), ty(200), 1100 * z);
      g.addColorStop(0, `rgba(255,240,205,${0.26 * R.lightsOn})`);
      g.addColorStop(1, 'rgba(255,240,205,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    // bed
    const b0 = tx(BED.x0), b1 = tx(BED.x1), bt = ty(BED.top), bf = ty(FLOOR);
    ctx.fillStyle = '#3a4050';
    ctx.fillRect(b0, bt, b1 - b0, bf - bt);
    ctx.fillStyle = '#4a5164';
    ctx.fillRect(b0, bt - 16 * z, (b1 - b0) * 0.32, 18 * z);
    ctx.strokeStyle = '#2a2f3a'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(b0, bt, b1 - b0, bf - bt);
    // dresser
    ctx.fillStyle = '#2c313c';
    ctx.fillRect(tx(880), ty(690), 180 * z, ty(FLOOR) - ty(690));
    // door
    const j0 = tx(BDOOR.x0), j1 = tx(BDOOR.x1), jt = ty(BDOOR.top);
    ctx.fillStyle = R.doorOpen > 0.5 ? '#07090d' : '#2b303a';
    ctx.fillRect(j0, jt, j1 - j0, ty(FLOOR) - jt);
    ctx.strokeStyle = '#0c1016'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(j0, jt, j1 - j0, ty(FLOOR) - jt);
    if (R.doorOpen > 0.5) {
      ctx.fillStyle = '#2b303a';
      ctx.beginPath();
      ctx.moveTo(j1, jt); ctx.lineTo(j1, ty(FLOOR));
      ctx.lineTo(j1 + (j1 - j0) * 0.55, ty(FLOOR) - 6 * z);
      ctx.lineTo(j1 + (j1 - j0) * 0.55, jt + 8 * z);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8b939e';
    ctx.beginPath(); ctx.arc(j0 + 16 * z, (jt + ty(FLOOR)) / 2, 6 * z, 0, TAU); ctx.fill();
    // tripod camera
    const cx0 = tx(TRIPOD), cy0 = ty(FLOOR);
    ctx.strokeStyle = '#3a414d'; ctx.lineWidth = 5 * z;
    ctx.beginPath();
    ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 - 46 * z, cy0);
    ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + 46 * z, cy0);
    ctx.moveTo(cx0, cy0); ctx.lineTo(cx0, cy0 - 150 * z);
    ctx.stroke();
    ctx.fillStyle = '#20262f';
    ctx.fillRect(cx0 - 34 * z, cy0 - 196 * z, 84 * z, 52 * z);
    ctx.fillStyle = '#10141a';
    ctx.beginPath(); ctx.arc(cx0 - 40 * z, cy0 - 170 * z, 15 * z, 0, TAU); ctx.fill();
    if (R.camRec > 0.5) {
      ctx.fillStyle = `rgba(255,60,60,${0.5 + 0.5 * Math.sin(t * 6)})`;
      ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(cx0 + 36 * z, cy0 - 186 * z, 6 * z, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // corner chair
    ctx.strokeStyle = '#20262f'; ctx.lineWidth = 7 * z; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx(CHAIRX + 16), ty(DESKCH)); ctx.lineTo(tx(CHAIRX + 16), ty(DESKCH - 260));
    ctx.moveTo(tx(CHAIRX + 16), ty(DESKCH - 40)); ctx.lineTo(tx(CHAIRX - 26), ty(DESKCH - 40));
    ctx.moveTo(tx(CHAIRX - 26), ty(DESKCH - 40)); ctx.lineTo(tx(CHAIRX - 26), ty(FLOOR));
    ctx.stroke();
    // wall clock
    const ck = tx(BCLOCK.x), cyk = ty(BCLOCK.y), cr2 = 36 * z;
    ctx.fillStyle = '#d8dcdf';
    ctx.beginPath(); ctx.arc(ck, cyk, cr2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2f36'; ctx.lineWidth = 4 * z; ctx.stroke();
    const mins = R.clock % 1440, ang = (Math.floor(mins / 60) % 12 / 12) * TAU - Math.PI / 2;
    ctx.strokeStyle = '#20242a'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(ck, cyk); ctx.lineTo(ck + Math.cos(ang) * 18 * z, cyk + Math.sin(ang) * 18 * z); ctx.stroke();
    const mang = ((mins % 60) / 60) * TAU - Math.PI / 2;
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath(); ctx.moveTo(ck, cyk); ctx.lineTo(ck + Math.cos(mang) * 29 * z, cyk + Math.sin(mang) * 29 * z); ctx.stroke();
  }
  const DESKCH = FLOOR;

  // ── the car ──
  function drawCar(ctx, t, R, cam, phoneRect) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    const z = cam.z;
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(0, 0, W, H);
    const fl = ty(FLOOR);
    // passing scenery outside (move left)
    const sp = (R.driveOn || 0) * 14;
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, ty(240), W, fl - ty(240));
    const sg = mulberry32(Math.floor(t * 2));
    ctx.fillStyle = '#1c2028';
    for (let i = 0; i < 9; i++) {
      const px2 = ((i * 260 - (t * sp * 30) % 2340) + 2400) % 2400 - 240;
      ctx.fillRect(tx(px2 + 300), ty(300), 14 * z, (FLOOR - 300) * z);
    }
    // cabin frame
    ctx.fillStyle = '#181c24';
    ctx.fillRect(tx(120), ty(320), 180 * z, fl - ty(320));
    ctx.beginPath();
    ctx.moveTo(tx(120), ty(320)); ctx.lineTo(tx(300), ty(120)); ctx.lineTo(tx(1290), ty(120)); ctx.lineTo(tx(1500), ty(320));
    ctx.lineTo(tx(1500), fl); ctx.lineTo(tx(120), fl);
    ctx.closePath();
    ctx.fillStyle = '#10131a'; ctx.fill();
    // windshield glass hint + rain
    if (R.rainOn > 0.02) {
      const rg2 = mulberry32(Math.floor(t * 30) * 13 + 3);
      ctx.strokeStyle = `rgba(170,190,215,${0.16 * R.rainOn})`;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 34; i++) {
        const rxp = tx(300 + rg2() * 1200), ryp = ty(140 + rg2() * 500) + ((t * 240 + rg2() * 400) % 300);
        ctx.beginPath(); ctx.moveTo(rxp, ryp); ctx.lineTo(rxp - 5, ryp + 22 * z); ctx.stroke();
      }
    }
    // rearview mirror
    const mr = { x: tx(660), y: ty(260), w: 190 * z, h: 74 * z };
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(mr.x, mr.y, mr.w, mr.h);
    ctx.strokeStyle = '#2c313c'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(mr.x, mr.y, mr.w, mr.h);
    // house in the mirror, shrinking with distance
    const hk = R.houseKf != null ? R.houseKf : 1;
    if (hk > 0.02) {
      const hcx = mr.x + mr.w / 2, hby = mr.y + mr.h - 6 * z;
      const hs = 1.05 * hk * z * 2.2;
      ctx.fillStyle = '#1a1f28';
      ctx.fillRect(hcx - 34 * hs, hby - 42 * hs, 68 * hs, 42 * hs);
      ctx.beginPath();
      ctx.moveTo(hcx - 42 * hs, hby - 42 * hs); ctx.lineTo(hcx, hby - 82 * hs); ctx.lineTo(hcx + 42 * hs, hby - 42 * hs);
      ctx.closePath(); ctx.fill();
      if (R.lightsOn <= 0.5) { ctx.fillStyle = '#0c0f15'; ctx.fillRect(hcx - 34 * hs, hby - 42 * hs, 68 * hs, 42 * hs); }
    }
    // seats
    ctx.fillStyle = '#1d222c';
    ctx.fillRect(tx(360), ty(560), 30 * z, (FLOOR - 560) * z);
    ctx.fillRect(tx(300), ty(520), 90 * z, 26 * z);
    ctx.fillRect(tx(560), ty(560), 30 * z, (FLOOR - 560) * z);
    ctx.fillRect(tx(545), ty(520), 90 * z, 26 * z);
    ctx.fillRect(tx(760), ty(560), 30 * z, (FLOOR - 560) * z);
    ctx.fillRect(tx(745), ty(520), 90 * z, 26 * z);
    // steering wheel
    ctx.strokeStyle = '#2a303c'; ctx.lineWidth = 9 * z;
    ctx.beginPath(); ctx.arc(tx(760), ty(640), 60 * z, -0.8, 2.2); ctx.stroke();
    // phone on the dash
    if (phoneRect) {
      ctx.fillStyle = '#0b0e13';
      ctx.fillRect(phoneRect.x - 5 * z, phoneRect.y - 5 * z, phoneRect.w + 10 * z, phoneRect.h + 10 * z);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 3 * z;
      ctx.strokeRect(phoneRect.x - 5 * z, phoneRect.y - 5 * z, phoneRect.w + 10 * z, phoneRect.h + 10 * z);
      if (R.phone > 0.02) drawCarClipInto(ctx, t, R, phoneRect);
    }
  }

  // ── the tape feed: grainy bedroom footage (CRT / fullscreen) ──
  const MFLOOR = 700;
  const MBED = { x0: 260, x1: 620, top: 560 };
  const MDOOR = { x0: 980, x1: 1080, top: 240 };
  const MSEAT = 880;

  function miniBedSleepers(ctx, t, R, who, cam) {
    const y = MFLOOR - (MFLOOR - MBED.top) * cam.z + 330;
    if (who.owner) drawStick(ctx, { x: 470, y, h: 230, pose: P.lie, breath: Math.sin(t * 1.1) * 2, visible: 1 }, SPOUSE_PAL, t, 7);
    if (who.spouse) drawStick(ctx, { x: 350, y, h: 225, pose: P.lie, breath: Math.sin(t * 1.3 + 2) * 2, visible: 1 }, SPOUSE_PAL, t, 9);
    if (who.child) drawStick(ctx, { x: 295, y, h: 165, pose: P.lie, breath: Math.sin(t * 1.5 + 4) * 2.4, visible: 1 }, SPOUSE_PAL, t, 12);
  }

  function drawMiniBedroom(ctx, t, R, cam) {
    const tx = wx => (wx - cam.cx) * cam.z + 600;
    const ty = wy => MFLOOR - (MFLOOR - wy) * cam.z + 330;
    const z = cam.z;
    ctx.fillStyle = '#3a3f4a';
    ctx.fillRect(-200, -300, 1600, 1400);
    const ng = ctx.createRadialGradient(tx(440), ty(480), 30 * z, tx(440), ty(480), 560 * z);
    ng.addColorStop(0, 'rgba(255,236,200,0.13)');
    ng.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = ng; ctx.fillRect(-200, -300, 1600, 1400);
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(-200, ty(MFLOOR), 1600, 600);
    // poster / frame on wall
    ctx.fillStyle = '#2a2f39';
    ctx.fillRect(tx(720), ty(300), 90 * z, 70 * z);
    ctx.strokeStyle = '#20242c'; ctx.lineWidth = 3 * z;
    ctx.strokeRect(tx(720), ty(300), 90 * z, 70 * z);
    // bed
    const b0 = tx(MBED.x0), b1 = tx(MBED.x1), bt = ty(MBED.top), bf = ty(MFLOOR);
    ctx.fillStyle = '#4d5566';
    ctx.fillRect(b0, bt, b1 - b0, bf - bt);
    ctx.fillStyle = '#5d6578';
    ctx.fillRect(b0, bt - 12 * z, (b1 - b0) * 0.3, 14 * z);
    // door
    const j0 = tx(MDOOR.x0), j1 = tx(MDOOR.x1), jt = ty(MDOOR.top);
    ctx.fillStyle = R.doorOpen > 0.5 ? '#0a0c10' : '#3a404c';
    ctx.fillRect(j0, jt, j1 - j0, ty(MFLOOR) - jt);
    ctx.strokeStyle = '#1c2028'; ctx.lineWidth = 3.4 * z;
    ctx.strokeRect(j0, jt, j1 - j0, ty(MFLOOR) - jt);
    if (R.doorOpen > 0.5) {
      ctx.fillStyle = '#2b303a';
      ctx.beginPath();
      ctx.moveTo(j1, jt); ctx.lineTo(j1, ty(MFLOOR));
      ctx.lineTo(j1 + (j1 - j0) * 0.5, ty(MFLOOR) - 5 * z);
      ctx.lineTo(j1 + (j1 - j0) * 0.5, jt + 6 * z);
      ctx.closePath(); ctx.fill();
    }
    // sleepers
    const who = { owner: R.feedOwner > 0.5, spouse: true, child: R.feedChild > 0.5 };
    miniBedSleepers(ctx, t, R, who, cam);
    // seated homeowner (playback — he was in the corner the whole time)
    if (R.feedHome > 0.5) {
      drawStick(ctx, { x: tx(MSEAT), y: ty(MFLOOR), h: 250 * z, pose: P.stare, eyes: 1, visible: 1 }, { line: '#c8cfd8', shadow: 'rgba(0,0,0,0.6)', blur: 10 }, t, 5);
    }
    // the figure
    if (R.figFeedVis > 0.01) {
      const fx = tx(R.figFeedX), fy = ty(MFLOOR);
      let speed = 0;
      if (STORY) {
        const xa = kfValLin(STORY.figFeedXk, t - 0.15, 1080), xb = kfValLin(STORY.figFeedXk, t + 0.15, 1080);
        speed = (xb - xa) / 0.3;
      }
      const pose = R.figFeedPose > 1.5 ? P.reach : R.figFeedPose > 0.5 ? P.point : (Math.abs(speed) > 20 ? P.walk : P.stare);
      let dist = 0;
      if (STORY && STORY.figFeedXk) {
        for (let i = 1; i < STORY.figFeedXk.length && STORY.figFeedXk[i - 1][0] < t; i++) {
          const a = STORY.figFeedXk[i - 1], b = STORY.figFeedXk[i];
          dist += Math.abs(b[1] - a[1]) * clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
        }
      }
      drawStick(ctx, { x: fx, y: fy, h: R.figFeedH * (z / Math.max(0.2, cam.z)) * cam.z, pose, dist, speed, visible: R.figFeedVis, eyes: 0 }, FIG_PAL, t, 3);
    }
  }

  function drawTapeFeedInto(ctx, t, R, m, style) {
    ctx.save();
    ctx.beginPath(); ctx.rect(m.x, m.y, m.w, m.h); ctx.clip();
    const s = m.w / 1200;
    ctx.translate(m.x, m.y);
    ctx.scale(s, s);
    const cam = { cx: 600, cy: 330, z: 1.04 };
    drawMiniBedroom(ctx, t, R, cam);
    // analog treatment
    const rnd = mulberry32(Math.floor(t * 30) * 71 + 5);
    ctx.fillStyle = 'rgba(220,230,240,0.06)';
    for (let i = 0; i < 40; i++) ctx.fillRect(rnd() * 1200, rnd() * 700, 40, 1.4);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < 700; y += 4) ctx.fillRect(0, y, 1200, 1);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = m.y; y < m.y + m.h; y += 3) ctx.fillRect(m.x, y, m.w, 1);
  }

  // fullscreen VHS / playback view
  function drawTapeView(ctx, t, R) {
    const mode = R.tapeMode;
    ctx.fillStyle = mode > 0.5 ? '#0d1116' : '#14161a';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    const s0 = W / 1200;
    ctx.translate(W / 2, H / 2);
    ctx.scale(s0 * R.feedCamZ, s0 * R.feedCamZ);
    ctx.translate(-R.feedCamX, -(R.feedCamY + 330));
    drawMiniBedroom(ctx, t, R, { cx: 600, cy: 330, z: 1 });
    ctx.restore();
    const rnd = mulberry32(Math.floor(t * 30) * 91 + 7);
    if (mode > 0.5) {
      // digital playback: clean, green timestamps, REC dot
      ctx.fillStyle = '#7da877';
      ctx.font = 'bold 34px Arial'; ctx.textAlign = 'right';
      ctx.fillText('3:14:22 AM', W - 60, H - 70);
      ctx.fillStyle = '#ff4040';
      ctx.beginPath(); ctx.arc(W - 88, 78, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'left';
      ctx.fillText('CAM 01 — BEDROOM', W - 64, 88);
      ctx.fillStyle = 'rgba(220,230,240,0.04)';
      for (let i = 0; i < 24; i++) ctx.fillRect(rnd() * W, rnd() * H, 60, 1.4);
    } else {
      // VHS: tracking bar, timestamp, PLAY
      const trk = (t * 130) % 1300 - 100;
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.drawImage(ctx.canvas, 0, trk, W, 40, 26, trk, W, 40);
      ctx.restore();
      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.font = 'bold 40px Arial'; ctx.textAlign = 'right';
      ctx.fillText('3:14 AM', W - 70, 100);
      ctx.font = 'bold 30px Arial'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(226,232,240,0.75)';
      ctx.fillText('PLAY', 80, H - 80);
      ctx.beginPath();
      ctx.moveTo(50, H - 102); ctx.lineTo(50, H - 70); ctx.lineTo(72, H - 86);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(220,228,238,0.07)';
      for (let i = 0; i < 90; i++) ctx.fillRect(rnd() * W, rnd() * H, 70, 1.6);
      ctx.fillStyle = 'rgba(0,0,0,0.10)';
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.4);
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 1200);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  // the shared file: backseat footage on the phone
  function drawCarClipInto(ctx, t, R, m) {
    ctx.save();
    ctx.beginPath(); ctx.rect(m.x, m.y, m.w, m.h); ctx.clip();
    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    const s = m.w / 900;
    ctx.translate(m.x, m.y);
    ctx.scale(s, s);
    // front of car seen from the backseat
    ctx.fillStyle = '#1a1f28';
    ctx.fillRect(0, 620, 900, 200);
    ctx.fillStyle = '#242a36';
    ctx.fillRect(180, 420, 200, 240);
    ctx.fillRect(540, 420, 200, 240);
    ctx.beginPath(); ctx.arc(280, 400, 70, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(640, 400, 70, 0, TAU); ctx.fill();
    // rearview mirror with a silhouette in it
    ctx.fillStyle = '#08090d';
    ctx.fillRect(370, 120, 170, 60);
    ctx.strokeStyle = '#2c313c'; ctx.lineWidth = 5;
    ctx.strokeRect(370, 120, 170, 60);
    if (R.figFeedVis > 0.01) {
      ctx.fillStyle = '#05060a';
      ctx.beginPath(); ctx.arc(455, 155, 16, 0, TAU); ctx.fill();
      ctx.fillRect(440, 168, 30, 14);
    }
    // driver (the homeowner, from behind)
    drawStick(ctx, { x: 640, y: 780, h: 330, pose: P.sit, visible: 1 }, { line: '#9aa4b2', shadow: 'rgba(0,0,0,0.7)', blur: 8 }, t, 5);
    const rnd = mulberry32(Math.floor(t * 30) * 41 + 2);
    ctx.fillStyle = 'rgba(220,230,240,0.05)';
    for (let i = 0; i < 20; i++) ctx.fillRect(rnd() * 900, rnd() * 700, 40, 1.4);
    ctx.fillStyle = '#ff4040';
    ctx.beginPath(); ctx.arc(850, 40, 9, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    STORY = S;
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      clock: kfValLin(S.clock, t, 1395),
      bulbOn: kfVal(S.bulbOn, t, 1),
      tvOn: kfVal(S.tvOn, t, 0),
      tape: kfVal(S.tape, t, 0),
      tapeMode: kfValLin(S.tapeMode, t, 0),
      feedCamX: kfValLin(S.feedCamX, t, 600),
      feedCamY: kfValLin(S.feedCamY, t, 330),
      feedCamZ: kfValLin(S.feedCamZ, t, 1),
      feedOwner: kfVal(S.feedOwner, t, 1),
      feedChild: kfVal(S.feedChild, t, 0),
      feedHome: kfVal(S.feedHome, t, 0),
      figFeedVis: kfVal(S.figFeedVis, t, 0),
      figFeedX: kfValLin(S.figFeedXk, t, 1080),
      figFeedH: kfValLin(S.figFeedHk, t, 380),
      figFeedPose: kfValLin(S.figFeedPose, t, 0),
      doorOpen: kfVal(S.doorOpen, t, 0),
      lightsOn: kfVal(S.lightsOn, t, 0),
      camRec: kfVal(S.camRec, t, 0),
      phone: kfVal(S.phone, t, 0),
      houseKf: kfValLin(S.houseKf, t, 1),
      rainOn: kfVal(S.rainOn, t, 0),
      driveOn: kfVal(S.driveOn, t, 0),
      labelToday: kfVal(S.labelToday, t, 0),
      flick: 0,
    };
    R.feedDoor = R.doorOpen;

    let cam = { cx: 900, z: 1, world: 'basement' };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z, world: s.world || 'basement' };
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
      if (f.type === 'flicker') R.flick = Math.max(R.flick, 0.35 + 0.65 * Math.abs(Math.sin(t * 30)));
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
        acc: (() => {
          if (!c.accKf) return c.acc || [];
          const v = kfVal(c.accKf, t, 1);
          if (v < 0.5) return [];
          if (v < 1.5) return (c.acc || []).filter(a => a === 'tape');
          return c.acc || [];
        })(),
        label: (() => {
          if (c.labelIdxKfs && c.labelList) {
            let idx = 0;
            for (const k of c.labelIdxKfs) if (t >= k[0]) idx = k[1] | 0;
            return c.labelList[idx] != null ? c.labelList[idx] : null;
          }
          return c.labelKf ? (kfVal(c.labelKf, t, 0) > 0.5 ? 'TODAY' : 'TOMORROW') : (c.label || null);
        })(),
        facing: c.facingKf ? kfVal(c.facingKf, t, c.facing || 1) : (c.facing || 1),
        eyes: c.eyesKf ? kfVal(c.eyesKf, t, 0) : 0,
        eyeDir: c.eyeDirKf ? kfVal(c.eyeDirKf, t, 0) : 0,
        breathRate: c.breathRate || 1.5,
      };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

    if (cam.world === 'tape') {
      drawTapeView(ctx, t, R);
    } else {
      const charWorld = cam.world;
      if (charWorld === 'basement') {
        const tvRect = {
          x: (TV.x - cam.cx) * cam.z + W / 2, y: FLOOR - (FLOOR - TV.y - TV.h) * cam.z - TV.h * cam.z,
          w: TV.w * cam.z, h: TV.h * cam.z,
        };
        drawBasement(ctx, t, R, cam, tvRect);
      } else if (charWorld === 'bedroom') {
        drawBedroomW(ctx, t, R, cam);
      } else {
        const phRect = {
          x: (900 - cam.cx) * cam.z + W / 2, y: FLOOR - (FLOOR - 460 - 190) * cam.z - 190 * cam.z,
          w: 130 * cam.z, h: 190 * cam.z,
        };
        drawCar(ctx, t, R, cam, phRect);
      }
      // characters in the active world (homeowner travels worlds; others keyed)
      for (const name of ['homeowner', 'spouse', 'child', 'figure']) {
        const c = chars[name];
        if (!c || c.visible <= 0.01) continue;
        const sc = S.chars[name] || {};
        let cw;
        if (name === 'homeowner') {
          cw = charWorld;
        } else if (sc.worldKf) {
          cw = kfVal(sc.worldKf, t, 0) > 0.5 ? (sc.world2 || 'car') : (sc.world || 'basement');
        } else {
          cw = sc.world || 'basement';
        }
        if (cw !== charWorld) continue;
        const pal = name === 'figure' ? FIG_PAL : name === 'homeowner' ? HOME_PAL : SPOUSE_PAL;
        const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
        drawStick(ctx, { ...c, x: sx, y: sy, h: c.h * cam.z }, pal, t, name === 'figure' ? 3 : 5);
      }
    }
    ctx.restore();

    if (dark > 0.01) {
      ctx.fillStyle = `rgba(1,2,4,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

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
    if (cam.world !== 'tape') {
      const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.62)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }

    if (cam.world === 'car' && R.phone > 0.02) drawPhoneNotif(ctx, t, R);
  }

  function drawPhoneNotif(ctx, t, R) {
    const a = clamp((R.phone - 0.05) / 0.3, 0, 1) * clamp((400 - t) / 1, 0, 1);
    ctx.save();
    ctx.globalAlpha = a * 0.92;
    ctx.fillStyle = 'rgba(10,13,18,0.94)';
    ctx.fillRect(W / 2 - 330, H * 0.1, 660, 74);
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 330, H * 0.1, 660, 74);
    ctx.fillStyle = '#cfd4de'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'left';
    ctx.fillText('CLOUD — new file shared with you', W / 2 - 306, H * 0.1 + 31);
    ctx.fillStyle = '#7d8a96'; ctx.font = '20px Arial';
    ctx.fillText('car_clip.mp4 — 0:41', W / 2 - 306, H * 0.1 + 60);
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
        const btn = document.getElementById('b');
        const start = () => {
          if (btn) btn.remove();
          if (window.__TAPEAUDIO__) window.__TAPEAUDIO__.start(S);
          let t0 = null;
          function loop(ts) {
            if (t0 == null) t0 = ts;
            const t = ((ts - t0) / 1000) % (S.duration + 1.4);
            renderFrame(ctx, t, S);
            requestAnimationFrame(loop);
          }
          requestAnimationFrame(loop);
        };
        if (btn) btn.onclick = start; else start();
      }
    }
  }
})();
