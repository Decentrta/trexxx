'use strict';
// THE ELEVATOR: 280 KG — a ~4:40 stickman thriller rendered entirely in code.
// One underground cabin, an outlined floor mat that controls the lobby doors
// (60–80 KG opens them), three invisible passengers who show up only as powder
// footprints and on an IR camera, and a 20 KG calibration weight caught in a
// tug-of-war at the 04:00 AM final ascent. Deterministic: renderFrame(ctx, t, S).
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
    walk:   { lean: 0.05, headTilt: 0, headTurn: 0.15, crouch: 0, Ls: -6, Le: 8, Rs: 6, Re: 8, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 5.5 },
    run:    { lean: 0.22, headTilt: 0.06, headTurn: 0.2, crouch: 0.06, Ls: -20, Le: 28, Rs: 20, Re: 28, Lh: -4, Lk: 4, Rh: 4, Rk: -4, phase: 1, cycle: 10.5 },
    lean:   { lean: 0.3, headTilt: 0.06, headTurn: 0.35, crouch: 0.18, Ls: -10, Le: 14, Rs: 30, Re: -20, Lh: -8, Lk: 10, Rh: 8, Rk: -10, phase: 0, cycle: 0 },
    shock:  { lean: -0.12, headTilt: -0.1, headTurn: 0, crouch: 0.1, Ls: 80, Le: -40, Rs: 88, Re: -46, Lh: -10, Lk: 14, Rh: 10, Rk: -14, phase: 0, cycle: 0 },
    back:   { lean: -0.2, headTilt: -0.14, headTurn: 0, crouch: 0.16, Ls: -26, Le: -8, Rs: 26, Re: 8, Lh: -14, Lk: 20, Rh: 14, Rk: -20, phase: 0, cycle: 0 },
    reach:  { lean: 0.12, headTilt: 0.04, headTurn: 0.3, crouch: 0, Ls: -8, Le: 8, Rs: 84, Re: -6, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    reachUp:{ lean: -0.06, headTilt: -0.28, headTurn: 0.1, crouch: 0, Ls: -8, Le: 8, Rs: 158, Re: 8, Lh: -6, Lk: 6, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    press:  { lean: 0.16, headTilt: 0.1, headTurn: 0.35, crouch: 0.06, Ls: -10, Le: 12, Rs: 96, Re: 22, Lh: -6, Lk: 8, Rh: 6, Rk: -6, phase: 0, cycle: 0 },
    stare:  { lean: 0, headTilt: 0.02, headTurn: 0, crouch: 0, Ls: 2, Le: 4, Rs: -2, Re: 4, Lh: 0, Lk: 0, Rh: 0, Rk: 0, phase: 0, cycle: 0 },
    crouch: { lean: 0.2, headTilt: 0.14, headTurn: 0.1, crouch: 0.55, Ls: -24, Le: 30, Rs: 34, Re: 24, Lh: -26, Lk: 52, Rh: 20, Rk: -48, phase: 0, cycle: 0 },
    kneel:  { lean: 0.16, headTilt: 0.2, headTurn: 0.05, crouch: 0.72, Ls: -34, Le: 38, Rs: 58, Re: 16, Lh: -34, Lk: 98, Rh: 22, Rk: -86, phase: 0, cycle: 0 },
    pull:   { lean: -0.26, headTilt: -0.1, headTurn: 0.15, crouch: 0.5, Ls: 62, Le: -46, Rs: 74, Re: -54, Lh: -22, Lk: 42, Rh: 18, Rk: -34, phase: 0, cycle: 0 },
    hang:   { lean: 0, headTilt: 0.18, headTurn: 0, crouch: 0, Ls: 166, Le: 6, Rs: 174, Re: -6, Lh: 16, Lk: 40, Rh: -12, Rk: 34, phase: 0, cycle: 0 },
    frozen: { lean: 0.2, headTilt: 0.16, headTurn: -0.4, crouch: 0.05, Ls: 28, Le: -92, Rs: 34, Re: -98, Lh: -16, Lk: 22, Rh: 10, Rk: -8, phase: 0, cycle: 0 },
    cower:  { lean: 0.08, headTilt: 0.3, headTurn: -0.2, crouch: 0.6, Ls: 30, Le: 60, Rs: 40, Re: 55, Lh: 12, Lk: -30, Rh: -14, Rk: 26, phase: 0, cycle: 0 },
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
          o[k] = lerp(va, vb, p);
        }
        return o;
      }
    }
    return norm(kfs[kfs.length - 1]);
  }

  const GUARD_PAL = { line: '#e9edf2', shadow: 'rgba(8,12,20,0.7)', blur: 20 };
  const IR_GUARD_PAL = { line: '#c2ccd6', shadow: 'rgba(0,0,0,0.6)', blur: 10 };
  const CREATURE_PAL = { line: '#05070b', shadow: 'rgba(0,0,0,0.85)', blur: 16 };
  // creatures in the dark cabin are never drawn — IR only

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
    // idle breathing — a tiny chest sway so nobody is a statue
    const breath = Math.sin(t * (st.breathRate || 1.7)) * 1.4 * s * (cyc ? 0.4 : 1);
    const bob = (cyc ? Math.abs(Math.sin(ph)) * -4 * s * clamp(speed / 120, 0, 1) : 0) + breath * 0.3;
    const lean = pose.lean || 0;
    ctx.save();
    ctx.globalAlpha = (st.visible != null ? st.visible : 1) * (st.alpha != null ? st.alpha : 1);
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = pal.blur || 20; }
    ctx.translate(x, y + bob);
    ctx.rotate(lean);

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
    if (st.acc && st.acc.includes('coat')) {
      const shWc = 20 * s * bw;
      ctx.fillStyle = st.coatCol || 'rgba(154,163,173,0.92)';
      ctx.beginPath();
      ctx.moveTo(-shWc - 3 * s, neckY + 10 * s);
      ctx.lineTo(shWc + 3 * s, neckY + 10 * s);
      ctx.lineTo(hipW + 16 * s, hipY + 96 * s * cr);
      ctx.lineTo(-hipW - 16 * s, hipY + 96 * s * cr);
      ctx.closePath(); ctx.fill();
    }
    if (st.acc && st.acc.includes('vest')) {
      // bright blue security vest over the torso
      const shWc = 20 * s * bw;
      ctx.fillStyle = '#2e66c9';
      ctx.beginPath();
      ctx.moveTo(-shWc + 2 * s, neckY + 12 * s);
      ctx.lineTo(shWc - 2 * s, neckY + 12 * s);
      ctx.lineTo(hipW + 8 * s, hipY + 92 * s * cr);
      ctx.lineTo(-hipW - 8 * s, hipY + 92 * s * cr);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(233,237,242,0.92)';
      ctx.fillRect(-shWc + 4 * s, neckY + 26 * s, 12 * s, 52 * s * cr);   // reflective strip
      ctx.fillRect(shWc - 16 * s, neckY + 26 * s, 12 * s, 52 * s * cr);
    }
    if (st.badge > 0.5) drawBadge(ctx, st.badge, s, neckY);
    const shW = 20 * s * bw;
    const handL = seg(-shW, neckY + 8 * s, Ls, 62 * s, Le, 58 * s);
    const handR = seg(shW, neckY + 8 * s, Rs, 62 * s, Re, 58 * s);
    if (st.acc && st.acc.includes('cam')) {
      // handheld IR camera: dark body, pale screen, red REC dot
      ctx.save();
      ctx.translate(handR[0], handR[1]);
      ctx.rotate((st.facing || 1) > 0 ? -0.5 : 0.5);
      ctx.fillStyle = '#12171e';
      ctx.fillRect(-13 * s, -30 * s, 26 * s, 34 * s);
      ctx.strokeStyle = '#3a4450'; ctx.lineWidth = 2 * s;
      ctx.strokeRect(-13 * s, -30 * s, 26 * s, 34 * s);
      ctx.fillStyle = '#9fb3a8';
      ctx.fillRect(-9 * s, -26 * s, 18 * s, 14 * s);
      ctx.fillStyle = '#e03434';
      ctx.beginPath(); ctx.arc(6 * s, -22 * s, 2.4 * s, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (st.acc && st.acc.includes('cap')) {
      ctx.fillStyle = '#39424e';
      ctx.beginPath();
      ctx.arc(0, headY - 2 * s, 20 * s, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillRect((st.facing || 1) > 0 ? 4 * s : -30 * s, headY - 6 * s, 26 * s, 5 * s);
    }
    // head
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath(); ctx.arc(0, headY - 4 * s, 20 * s, 0, TAU); ctx.stroke();
    if (st.eyes > 0.5) {
      // pale pinprick eyes — the creatures' only feature
      ctx.shadowBlur = 0;
      ctx.fillStyle = st.eyesCol || '#c3d2e6';
      ctx.beginPath();
      ctx.arc(-7 * s * (st.facing || 1) + (st.eyeDir || 0) * 4 * s, headY - 8 * s, 2.9 * s, 0, TAU);
      ctx.arc(4 * s * (st.facing || 1) + (st.eyeDir || 0) * 4 * s, headY - 9 * s, 2.9 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    return { handR, footR };
  }
  // ── shared props ──
  function drawClockDigits(ctx, x, y, minutes, big, alert) {
    const m = clamp(minutes, 0, 360);
    const hh = Math.floor(m / 60), mm = Math.floor(m % 60);
    const txt = (hh == 0 ? 12 : hh) + ':' + (mm < 10 ? '0' : '') + mm;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + (big ? 46 : 26) + 'px Courier New';
    ctx.fillStyle = alert ? '#ff4a3c' : '#e03428';
    ctx.shadowColor = 'rgba(224,52,40,0.55)'; ctx.shadowBlur = 12;
    ctx.fillText(txt, x, y);
    ctx.restore();
  }
  function drawFootPair(ctx, x, y, lift, dir) {
    // a pair of bare footprints pressed into powder (side view: two feet)
    ctx.save();
    ctx.globalAlpha *= 1 - lift;
    ctx.translate(x, y);
    for (const [ox, rot] of [[0, 0.06], [34, -0.05]]) {
      ctx.save();
      ctx.translate(ox, Math.abs(Math.sin(rot * 40)) * 0);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(96,106,118,0.9)';
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 26, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(96,106,118,0.9)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc(-8 + i * 4.4, -30 + (i % 2) * 3, 3.1, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    if (dir == null) return;
  }
  function drawWeight(ctx, x, y, sc) {
    // the 20 KG iron calibration weight: block + handle + stencil
    const s = sc || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#3a424d';
    ctx.fillRect(-34 * s, -50 * s, 68 * s, 50 * s);
    ctx.strokeStyle = '#20262e'; ctx.lineWidth = 3.4 * s;
    ctx.strokeRect(-34 * s, -50 * s, 68 * s, 50 * s);
    ctx.strokeStyle = '#5a6472'; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.arc(0, -50 * s, 15 * s, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#cfd4dc';
    ctx.font = 'bold ' + Math.round(15 * s) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('20 KG', 0, -18 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-34 * s, -50 * s, 68 * s, 8 * s);
    ctx.restore();
  }

  // ── the B4 corridor: red beacon, elevator doors, locker, sealed stairwell ──
  function drawCorridor(ctx, cam, t, R) {
    const sx = wx => (wx - cam.cx) * cam.z + W / 2;
    const sy = wy => FLOOR - (FLOOR - wy) * cam.z;
    // back wall
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
    g.addColorStop(0, '#0b0e14'); g.addColorStop(0.7, '#141a23'); g.addColorStop(1, '#1a212c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(70,82,98,0.35)'; ctx.lineWidth = 2;
    for (let wx = 0; wx < 2400; wx += 240) {
      const x = sx(wx);
      ctx.beginPath(); ctx.moveTo(x, sy(120)); ctx.lineTo(x, sy(FLOOR)); ctx.stroke();
    }
    // pipes along the top
    ctx.strokeStyle = '#232b36'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(0, sy(190)); ctx.lineTo(W, sy(190)); ctx.stroke();
    ctx.strokeStyle = '#2c3540'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, sy(214)); ctx.lineTo(W, sy(214)); ctx.stroke();
    // rotating red beacon
    if (R.beacon > 0.02) {
      const bx = sx(960), by = sy(150);
      const sweep = Math.sin(t * 4.2);
      const gl = ctx.createRadialGradient(bx, by, 8, bx, by, 560);
      gl.addColorStop(0, 'rgba(217,52,52,' + (0.34 + 0.2 * sweep) * R.beacon + ')');
      gl.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = gl; ctx.fillRect(bx - 620, by - 620, 1240, 1240);
      ctx.fillStyle = '#d93434';
      ctx.beginPath(); ctx.arc(bx, by, 13, 0, TAU); ctx.fill();
      ctx.fillStyle = '#20262e';
      ctx.fillRect(bx - 12, by + 10, 24, 16);
    }
    // elevator doors (left)
    {
      const dx = sx(240), dw = 400 * cam.z, dTop = sy(300);
      ctx.fillStyle = '#161c25';
      ctx.fillRect(dx - 14 * cam.z, dTop - 14 * cam.z, dw + 28 * cam.z, (FLOOR - 300) * cam.z + 14 * cam.z);
      const open = clamp(R.corDoors, 0, 1) * dw * 0.44;
      // two panels sliding apart
      ctx.fillStyle = '#2c3540';
      const half = dw / 2, slide = open;
      ctx.fillRect(dx, dTop, half - slide, (FLOOR - 300) * cam.z);
      ctx.fillRect(dx + half + slide, dTop, half - slide, (FLOOR - 300) * cam.z);
      ctx.strokeStyle = '#454f5c'; ctx.lineWidth = 2.4;
      ctx.strokeRect(dx, dTop, half - slide, (FLOOR - 300) * cam.z);
      ctx.strokeRect(dx + half + slide, dTop, half - slide, (FLOOR - 300) * cam.z);
      if (open > 4) {
        // cabin interior glimpse
        ctx.fillStyle = '#0d1118';
        ctx.fillRect(dx + half - slide + 2, dTop + 2, slide * 2 - 4, (FLOOR - 300) * cam.z - 4);
      }
      // green floor display above the doors
      ctx.fillStyle = '#0a0e13';
      ctx.fillRect(sx(330), sy(288), 220 * cam.z, 54 * cam.z);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2.4;
      ctx.strokeRect(sx(330), sy(288), 220 * cam.z, 54 * cam.z);
      ctx.fillStyle = '#46c46a';
      ctx.font = 'bold ' + Math.round(34 * cam.z) + 'px Courier New';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(70,196,106,0.6)'; ctx.shadowBlur = 12;
      ctx.fillText('B4', sx(440), sy(247));
      ctx.shadowBlur = 0;
    }
    // maintenance locker (center)
    {
      const lx = sx(880), ly = sy(540), lw2 = 180 * cam.z, lh = (FLOOR - 540) * cam.z;
      ctx.fillStyle = '#232b36';
      ctx.fillRect(lx, ly, lw2, lh);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 3;
      ctx.strokeRect(lx, ly, lw2, lh);
      const open = easeIO(clamp(R.lockerOpen, 0, 1));
      if (open < 0.98) {
        // closed right door
        ctx.fillStyle = '#2c3540';
        ctx.fillRect(lx + lw2 * (1 - open) / 1, ly, lw2 * (1 - open), lh);
        ctx.strokeStyle = '#454f5c'; ctx.strokeRect(lx + lw2 * (1 - open), ly, lw2 * (1 - open), lh);
      }
      // swung-open left door (narrowing panel)
      ctx.save();
      ctx.translate(lx, ly);
      ctx.transform(1, 0, -0.55 * open, 1, -110 * cam.z * open, 0);
      ctx.fillStyle = '#39424e';
      ctx.fillRect(0, 0, lw2 * 0.5 * (1 - open * 0.35), lh);
      ctx.restore();
      // interior shelf + the three items
      ctx.fillStyle = '#12171e';
      ctx.fillRect(lx + 6 * cam.z, ly, lw2 - 12 * cam.z, lh);
      ctx.strokeStyle = '#39424e';
      ctx.beginPath(); ctx.moveTo(lx + 6 * cam.z, ly + lh * 0.52); ctx.lineTo(lx + lw2 - 6 * cam.z, ly + lh * 0.52); ctx.stroke();
      if (R.hasP < 0.5) {
        // bag of white powder
        ctx.fillStyle = '#d8dce2';
        ctx.beginPath();
        ctx.arc(lx + lw2 * 0.3, ly + lh * 0.42, 22 * cam.z, 0, TAU);
        ctx.arc(lx + lw2 * 0.42, ly + lh * 0.46, 15 * cam.z, 0, TAU);
        ctx.fill();
      }
      if (R.hasC < 0.5) {
        ctx.fillStyle = '#12171e';
        ctx.fillRect(lx + lw2 * 0.52, ly + lh * 0.3, 34 * cam.z, 22 * cam.z);
        ctx.fillStyle = '#9fb3a8';
        ctx.fillRect(lx + lw2 * 0.54, ly + lh * 0.32, 20 * cam.z, 11 * cam.z);
      }
      if (R.hasW < 0.5) drawWeight(ctx, lx + lw2 * 0.3, ly + lh * 0.52 - 2, cam.z * 0.9);
      ctx.fillStyle = '#5a6574';
      ctx.font = 'bold ' + Math.round(13 * cam.z) + 'px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('MAINTENANCE', lx + lw2 / 2, ly + lh - 12 * cam.z);
    }
    // stairwell (right) + shutter + sign
    {
      const fx1 = sx(1360), fw = 320 * cam.z, fTop = sy(300);
      ctx.fillStyle = '#12171e';
      ctx.fillRect(fx1, fTop, fw, (FLOOR - 300) * cam.z);
      // STAIRWELL letters on the frame
      ctx.fillStyle = '#4a5361';
      ctx.font = 'bold ' + Math.round(22 * cam.z) + 'px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('STAIRWELL', fx1 + fw / 2, sy(282));
      // steel shutter drops
      const drop = easeIO(clamp(R.shutter, 0, 1));
      const sh = (FLOOR - 300) * cam.z * drop;
      if (drop > 0.01) {
        ctx.fillStyle = '#39424e';
        ctx.fillRect(fx1, fTop, fw, sh);
        ctx.strokeStyle = 'rgba(20,26,34,0.8)'; ctx.lineWidth = 2;
        for (let yy = fTop + 18 * cam.z; yy < fTop + sh; yy += 22 * cam.z) {
          ctx.beginPath(); ctx.moveTo(fx1, yy); ctx.lineTo(fx1 + fw, yy); ctx.stroke();
        }
        ctx.fillStyle = '#d9a134';
        for (let yy = fTop + 40 * cam.z; yy < fTop + sh - 20 * cam.z; yy += 90 * cam.z) {
          ctx.fillRect(fx1 + fw / 2 - 40 * cam.z, yy, 80 * cam.z, 9 * cam.z);
        }
      }
      // the sign
      const signA = clamp((R.shutter - 0.6) * 3, 0, 1);
      if (signA > 0.01) {
        ctx.globalAlpha = signA;
        ctx.fillStyle = 'rgba(217,52,52,0.95)';
        ctx.font = 'bold ' + Math.round(30 * cam.z) + 'px Arial';
        ctx.fillText('STAIRWELL SEALED', fx1 + fw / 2, sy(392));
        ctx.fillStyle = '#cfd4dc';
        ctx.font = 'bold ' + Math.round(19 * cam.z) + 'px Arial';
        ctx.fillText('FINAL ELEVATOR ASCENT', fx1 + fw / 2, sy(432));
        ctx.fillText('04:00 AM', fx1 + fw / 2, sy(462));
        ctx.globalAlpha = 1;
      }
    }
    // wet-floor style sign: 'B4 — MACHINERY' plate
    ctx.fillStyle = 'rgba(90,102,118,0.5)';
    ctx.font = Math.round(15 * cam.z) + 'px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('LEVEL B4 — NO THROUGH ACCESS', sx(60), sy(852));
  }
  // ── the elevator cabin ──
  const MAT_L = 660, MAT_R = 1140;
  function drawCabin(ctx, cam, t, R) {
    const sx = wx => (wx - cam.cx) * cam.z + W / 2;
    const sy = wy => FLOOR - (FLOOR - wy) * cam.z;
    const vib = R.rumble > 0.02 ? (mulberry32(Math.floor(t * 60) * 7 + 3)() - 0.5) * 2.4 * R.rumble : 0;
    ctx.save();
    ctx.translate(0, vib);
    // back wall
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
    g.addColorStop(0, '#0d1118'); g.addColorStop(0.75, '#161c25'); g.addColorStop(1, '#1d242f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(70,82,98,0.28)'; ctx.lineWidth = 2;
    for (let wx = 260; wx <= 1520; wx += 158) {
      const x = sx(wx);
      ctx.beginPath(); ctx.moveTo(x, sy(132)); ctx.lineTo(x, sy(FLOOR)); ctx.stroke();
    }
    // ceiling + hatched light strip
    ctx.fillStyle = '#10151c'; ctx.fillRect(0, 0, W, sy(132));
    ctx.strokeStyle = '#2c3540'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx(250), sy(132)); ctx.lineTo(sx(1560), sy(132)); ctx.stroke();
    const lightOn = R.power > 0.5;
    ctx.fillStyle = lightOn ? 'rgba(214,226,238,0.85)' : 'rgba(90,102,118,0.14)';
    if (lightOn) { ctx.shadowColor = 'rgba(214,226,238,0.5)'; ctx.shadowBlur = 26; }
    ctx.fillRect(sx(430), sy(126), sx(1080) - sx(430), 9 * cam.z);
    ctx.shadowBlur = 0;
    // ── ceiling bars (the creatures' ladder) ──
    const bend = easeIO(clamp(R.barsBend, 0, 1));
    ctx.strokeStyle = '#454f5c'; ctx.lineWidth = 9 * cam.z; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx(320), sy(172));
    ctx.quadraticCurveTo(sx(890), sy(172 + 10 * bend), sx(1460), sy(172));
    ctx.stroke();
    ctx.strokeStyle = '#2c3540'; ctx.lineWidth = 6 * cam.z;
    for (const hx of [380, 890, 1400]) {
      ctx.beginPath(); ctx.moveTo(sx(hx), sy(132)); ctx.lineTo(sx(hx), sy(170)); ctx.stroke();
    }
    // ── control panel (left wall) ──
    {
      const px = sx(282), py = sy(660), pw = 86 * cam.z, ph = 240 * cam.z;
      ctx.fillStyle = '#1a212c';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2.6;
      ctx.strokeRect(px, py, pw, ph);
      const labels = ['G', 'B1', 'B2', 'B3', 'B4'];
      labels.forEach((lb, i) => {
        const by = py + 18 * cam.z + i * 34 * cam.z;
        ctx.fillStyle = '#10151c';
        ctx.beginPath(); ctx.arc(px + pw / 2, by, 12 * cam.z, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#454f5c'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#7d8a96';
        ctx.font = 'bold ' + Math.round(12 * cam.z) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(lb, px + pw / 2, by + 4 * cam.z);
      });
      // red HOLD DOORS button
      const hy = py + ph - 26 * cam.z;
      const hold = R.hold > 0.5;
      ctx.fillStyle = hold ? '#ff4a3c' : '#7c2222';
      if (hold) { ctx.shadowColor = 'rgba(255,74,60,0.9)'; ctx.shadowBlur = 22; }
      ctx.beginPath(); ctx.arc(px + pw / 2, hy, 15 * cam.z, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#cfd4dc';
      ctx.font = 'bold ' + Math.round(10.5 * cam.z) + 'px Arial';
      ctx.fillText('HOLD', px + pw / 2, hy + 3.4 * cam.z);
      ctx.fillStyle = '#4a5361';
      ctx.font = 'bold ' + Math.round(9.5 * cam.z) + 'px Arial';
      ctx.fillText('DOORS', px + pw / 2, hy + 24 * cam.z);
    }
    // ── the plaque (mat rules) ──
    if (R.plaque > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(R.plaque, 0, 1);
      const qx = sx(430), qy = sy(520), qw = 230 * cam.z, qh = 190 * cam.z;
      ctx.fillStyle = '#c9c4b4';
      ctx.fillRect(qx, qy, qw, qh);
      ctx.strokeStyle = '#8b8272'; ctx.lineWidth = 2.4;
      ctx.strokeRect(qx, qy, qw, qh);
      ctx.fillStyle = '#23282f';
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + Math.round(15 * cam.z) + 'px Arial';
      ctx.fillText('FLOOR MAT CONTROLS', qx + qw / 2, qy + 30 * cam.z);
      ctx.fillText('LOBBY DOORS', qx + qw / 2, qy + 52 * cam.z);
      // diagram: outlined mat
      ctx.strokeStyle = '#23282f'; ctx.lineWidth = 2;
      ctx.strokeRect(qx + 55 * cam.z, qy + 68 * cam.z, 120 * cam.z, 26 * cam.z);
      ctx.beginPath(); ctx.moveTo(qx + 115 * cam.z, qy + 62 * cam.z); ctx.lineTo(qx + 115 * cam.z, qy + 100 * cam.z); ctx.stroke();
      ctx.font = 'bold ' + Math.round(14 * cam.z) + 'px Arial';
      ctx.fillStyle = '#2e66c9';
      ctx.fillText('60-80 KG: OPEN', qx + qw / 2, qy + 126 * cam.z);
      ctx.fillStyle = '#b03434';
      ctx.fillText('BELOW 60 / ABOVE 80: CLOSED', qx + qw / 2, qy + 152 * cam.z);
      ctx.restore();
    }
    // ── IR camera mounted low on the wall ──
    if (R.camMounted > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(R.camMounted, 0, 1);
      const mx = sx(1235), my = sy(806);
      ctx.fillStyle = '#12171e';
      ctx.fillRect(mx, my - 16 * cam.z, 40 * cam.z, 26 * cam.z);
      ctx.strokeStyle = '#3a4450'; ctx.lineWidth = 2;
      ctx.strokeRect(mx, my - 16 * cam.z, 40 * cam.z, 26 * cam.z);
      ctx.fillStyle = '#9fb3a8';
      ctx.fillRect(mx + 4 * cam.z, my - 12 * cam.z, 22 * cam.z, 12 * cam.z);
      if (R.irRec > 0.5) {
        ctx.fillStyle = '#e03434';
        ctx.beginPath(); ctx.arc(mx + 34 * cam.z, my - 3 * cam.z, 3 * cam.z, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#4a5361';
      ctx.fillRect(mx + 16 * cam.z, my + 10 * cam.z, 7 * cam.z, 14 * cam.z);
      ctx.restore();
    }
    // ── floor, rim, mat ──
    ctx.fillStyle = '#1a212c';
    ctx.fillRect(0, sy(FLOOR), W, H - sy(FLOOR));
    ctx.strokeStyle = 'rgba(90,104,122,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, sy(FLOOR)); ctx.lineTo(W, sy(FLOOR)); ctx.stroke();
    // mat: outlined pressure pad
    const mLeft = sx(MAT_L), mRight = sx(MAT_R), mTop = sy(FLOOR) - 13 * cam.z;
    ctx.fillStyle = R.powder > 0.02 ? 'rgba(216,220,226,' + clamp(R.powder, 0, 1) + ')' : 'rgba(34,42,54,0.9)';
    ctx.fillRect(mLeft, mTop, mRight - mLeft, (FLOOR - 866) * cam.z);
    ctx.strokeStyle = 'rgba(233,237,242,0.92)';
    ctx.lineWidth = 3.2 * cam.z;
    ctx.shadowColor = 'rgba(233,237,242,0.4)'; ctx.shadowBlur = 8;
    ctx.strokeRect(mLeft, mTop, mRight - mLeft, (FLOOR - 866) * cam.z);
    ctx.shadowBlur = 0;
    // corner brackets
    ctx.strokeStyle = 'rgba(233,237,242,0.9)'; ctx.lineWidth = 5 * cam.z;
    const bl = 16 * cam.z;
    for (const [cx0, cy0, dxx, dyy] of [[mLeft, mTop, 1, 1], [mRight, mTop, -1, 1], [mLeft, sy(FLOOR), 1, -1], [mRight, sy(FLOOR), -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx0 + dxx * bl, cy0); ctx.lineTo(cx0, cy0); ctx.lineTo(cx0, cy0 + dyy * bl); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(140,152,166,0.75)';
    ctx.font = 'bold ' + Math.round(12 * cam.z) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PRESSURE MAT', (mLeft + mRight) / 2, sy(FLOOR) + 22 * cam.z);
    // ── footprints in the powder ──
    if (R.powder > 0.05) {
      const nPrints = Math.round(R.printN);
      for (let i = 0; i < nPrints && i < 3; i++) {
        const px2 = R.printX[i];
        if (px2 == null) continue;
        const lift = R.printLift[i] || 0;
        const fy = sy(FLOOR) - 2 * cam.z - lift * 120 * cam.z;
        ctx.save();
        ctx.translate(0, -lift * 60 * cam.z);
        drawFootPair(ctx, sx(px2), fy, lift, 1);
        ctx.restore();
      }
    }
    // ── the 20 KG weight ──
    if (R.weightIn > 0.5) drawWeight(ctx, sx(R.weightX), sy(FLOOR), cam.z);
    // ── display panel: weight readout + status ──
    {
      const dx = sx(1150), dy = sy(330), dw = 320 * cam.z, dh = 150 * cam.z;
      const kg = Math.max(0, Math.round(R.kg));
      const safe = kg >= 60 && kg <= 80;
      const lab = R.kgLabel || (safe ? 'LOBBY OPEN' : 'LOBBY LOCKED');
      const green = /OPEN|UNLOCK/.test(lab) && !(lab === 'LOBBY UNLOCKING' && false);
      const amber = /CLOSING|UNLOCKING/.test(lab);
      ctx.fillStyle = '#0a0e13';
      ctx.fillRect(dx, dy, dw, dh);
      ctx.strokeStyle = safe ? '#2e5c3a' : '#5c2020';
      ctx.lineWidth = 3;
      ctx.strokeRect(dx, dy, dw, dh);
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + Math.round(58 * cam.z) + 'px Courier New';
      ctx.fillStyle = amber ? '#d9a134' : safe ? '#46c46a' : '#ff4a3c';
      ctx.shadowColor = safe ? 'rgba(70,196,106,0.6)' : 'rgba(255,74,60,0.55)';
      ctx.shadowBlur = 16;
      ctx.fillText(kg + ' KG', dx + dw / 2, dy + 62 * cam.z);
      ctx.font = 'bold ' + Math.round(21 * cam.z) + 'px Courier New';
      ctx.fillStyle = amber ? '#d9a134' : safe ? '#46c46a' : '#ff4a3c';
      ctx.fillText(lab, dx + dw / 2, dy + 102 * cam.z);
      ctx.shadowBlur = 0;
      if (R.kgSub) {
        ctx.fillStyle = '#7d8a96';
        ctx.font = Math.round(16 * cam.z) + 'px Courier New';
        ctx.fillText(R.kgSub, dx + dw / 2, dy + 132 * cam.z);
      }
    }
    // ── floor indicator ──
    {
      const dx = sx(1150), dy = sy(120), dw = 320 * cam.z, dh = 54 * cam.z;
      ctx.fillStyle = '#0a0e13';
      ctx.fillRect(dx, dy, dw, dh);
      ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2.4;
      ctx.strokeRect(dx, dy, dw, dh);
      const labels = ['B4', 'B3', 'B2', 'B1', 'G'];
      const active = clamp(Math.round(R.fl), 0, 4);
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + Math.round(26 * cam.z) + 'px Courier New';
      labels.forEach((lb, i) => {
        const lx = dx + dw * (i + 0.5) / 5;
        if (i === active) {
          ctx.fillStyle = '#d9a134';
          ctx.shadowColor = 'rgba(217,161,52,0.7)'; ctx.shadowBlur = 12;
        } else { ctx.fillStyle = '#39424e'; ctx.shadowBlur = 0; }
        ctx.fillText(lb, lx, dy + 37 * cam.z);
      });
      ctx.shadowBlur = 0;
    }
    // small wall clock
    ctx.fillStyle = '#10151c';
    ctx.fillRect(sx(560), sy(232), 150 * cam.z, 44 * cam.z);
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 2;
    ctx.strokeRect(sx(560), sy(232), 150 * cam.z, 44 * cam.z);
    drawClockDigits(ctx, sx(635), sy(200), R.clockMin, false, R.clockMin >= 239.4);
    // ── the door (right) + window ──
    {
      const dx = sx(1520), dTop = sy(880), dh = (880 - 132) * cam.z;
      const dw = 200 * cam.z;
      ctx.fillStyle = '#0d1118';
      ctx.fillRect(dx, sy(132), dw, dh);
      const open = easeIO(clamp(R.doorOpen, 0, 1));
      const slide = open * dw * 0.46;
      // beyond: lobby glow or shaft darkness
      const gapX = dx + dw / 2 - slide, gapW = slide * 2;
      if (R.atG > 0.5) {
        const lg = ctx.createLinearGradient(gapX, 0, gapX + gapW, 0);
        lg.addColorStop(0, '#6d7887'); lg.addColorStop(0.5, '#dfe6ee'); lg.addColorStop(1, '#6d7887');
        ctx.fillStyle = lg;
      } else {
        ctx.fillStyle = '#070a0f';
      }
      ctx.fillRect(gapX, sy(150), gapW, dh - 18 * cam.z);
      if (R.atG <= 0.5 && R.rumble > 0.05) {
        // moving cables in the shaft
        ctx.strokeStyle = 'rgba(90,102,118,0.5)'; ctx.lineWidth = 2;
        const off = (t * 130) % 46;
        for (const cx0 of [gapX + gapW * 0.3, gapX + gapW * 0.55]) {
          for (let yy = sy(150) - off; yy < sy(860); yy += 46) {
            ctx.beginPath(); ctx.moveTo(cx0, yy); ctx.lineTo(cx0, yy + 20); ctx.stroke();
          }
        }
      }
      // door panels
      ctx.fillStyle = '#2c3540';
      ctx.fillRect(dx, sy(132), dw / 2 - slide, dh);
      ctx.fillRect(dx + dw / 2 + slide, sy(132), dw / 2 - slide, dh);
      ctx.strokeStyle = '#454f5c'; ctx.lineWidth = 2.6;
      ctx.strokeRect(dx, sy(132), dw / 2 - slide, dh);
      ctx.strokeRect(dx + dw / 2 + slide, sy(132), dw / 2 - slide, dh);
      // small window (left panel)
      if (dw / 2 - slide > 52 * cam.z) {
        ctx.fillStyle = R.atG > 0.5 ? '#dfe6ee' : '#0e1319';
        ctx.fillRect(dx + 26 * cam.z, sy(560), 52 * cam.z, 130 * cam.z);
        ctx.strokeStyle = '#454f5c'; ctx.strokeRect(dx + 26 * cam.z, sy(560), 52 * cam.z, 130 * cam.z);
      }
    }
    // countdown strip
    if (R.cdVis > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(R.cdVis, 0, 1);
      ctx.fillStyle = 'rgba(2,4,7,0.82)';
      ctx.fillRect(W / 2 - 430, 40, 860, 74);
      ctx.strokeStyle = '#5c2020'; ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - 430, 40, 860, 74);
      ctx.fillStyle = '#ff4a3c';
      ctx.font = 'bold 34px Courier New';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(255,74,60,0.7)'; ctx.shadowBlur = 14;
      const secs = Math.max(0, Math.ceil(R.cdSecs));
      ctx.fillText('FINAL AUTO-ASCENT IN ' + secs + ' SECONDS', W / 2, 88);
      ctx.restore();
    }
    // black drop landing on the guard's hand (act 5)
    if (R.drop > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(R.drop, 0, 1);
      const gx = sx((R.guardX || 960) + 62), gy0 = sy(400), gy1 = sy(560);
      const p = clamp(R.drop, 0, 1);
      const gy = lerp(gy0, gy1, easeIO(p));
      ctx.fillStyle = '#05070b';
      ctx.beginPath(); ctx.ellipse(gx, gy, 7, 12, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // a creature drops through the narrowing door gap (act 5)
    if (R.dropThru > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(R.dropThru, 0, 1);
      const gx = sx(1600);
      const p = clamp(R.dropThru, 0, 1);
      const gy = lerp(sy(200), sy(880), p);
      ctx.strokeStyle = 'rgba(5,7,11,0.95)';
      ctx.lineWidth = 26;
      ctx.beginPath(); ctx.moveTo(gx, gy - 90); ctx.lineTo(gx, gy); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return { sx, sy };
  }
  // ── full-screen IR camera view ──
  function drawIr(ctx, t, R) {
    const mode = R.irMode || 'cabin';
    // base: grey-black sensor wash + noise
    const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1200);
    if (mode === 'lobby') { g.addColorStop(0, '#9aa4ae'); g.addColorStop(1, '#525c68'); }
    else { g.addColorStop(0, '#39424a'); g.addColorStop(1, '#1c2228'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);

    const FLOOR_IR = 780;
    function irSx(wx) { return (wx - 950) * 0.92 + W / 2; }
    function irSy(wy) { return FLOOR_IR - (FLOOR_IR - wy) * 0.92; }

    if (mode === 'cabin') {
      // recorded view from the camera mounted low on the wall
      ctx.strokeStyle = 'rgba(16,20,26,0.5)'; ctx.lineWidth = 2;
      for (let wx = 200; wx <= 1700; wx += 158) {
        const x = irSx(wx);
        ctx.beginPath(); ctx.moveTo(x, irSy(120)); ctx.lineTo(x, FLOOR_IR); ctx.stroke();
      }
      // bars
      ctx.strokeStyle = 'rgba(14,18,24,0.85)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(irSx(320), irSy(172)); ctx.lineTo(irSx(1460), irSy(172)); ctx.stroke();
      // floor + mat
      ctx.strokeStyle = 'rgba(200,210,218,0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, FLOOR_IR); ctx.lineTo(W, FLOOR_IR); ctx.stroke();
      const mL = irSx(MAT_L), mR = irSx(MAT_R);
      ctx.fillStyle = R.powder > 0.05 ? 'rgba(226,230,236,0.75)' : 'rgba(120,130,140,0.35)';
      ctx.fillRect(mL, FLOOR_IR - 12, mR - mL, 14);
      ctx.strokeStyle = 'rgba(238,242,246,0.95)'; ctx.lineWidth = 3;
      ctx.strokeRect(mL, FLOOR_IR - 12, mR - mL, 14);
      // footprints
      if (R.powder > 0.05) {
        const nP = Math.round(R.printN);
        for (let i = 0; i < nP && i < 3; i++) {
          if (R.printX[i] == null) continue;
          drawFootPair(ctx, irSx(R.printX[i]), FLOOR_IR - 2, R.printLift[i] || 0, 1);
        }
      }
      // the 20 KG weight (dark mass on the mat)
      if (R.weightIn > 0.5) drawWeight(ctx, irSx(R.weightX), FLOOR_IR, 0.95);
      // recorded guard (light) + creatures (black)
      const chars = R._chars || {};
      if (R.irPlay > 0.5) {
        const gc = chars.guard;
        if (gc && (gc.visible != null ? gc.visible : 1) > 0.01) {
          drawStick(ctx, { ...gc, x: irSx(920), y: FLOOR_IR, h: gc.h * 0.92, acc: ['vest'] }, IR_GUARD_PAL, t, 5);
        }
      }
      for (const nm of ['c1', 'c2', 'c3']) {
        const c = chars[nm];
        if (!c || (c.visible != null ? c.visible : 1) <= 0.01) continue;
        drawStick(ctx, { ...c, x: irSx(c.x), y: irSy(c.y), h: c.h * 0.92, eyes: 1, eyeDir: 0 }, CREATURE_PAL, t, nm === 'c1' ? 21 : nm === 'c2' ? 33 : 45);
      }
    } else if (mode === 'up') {
      // aimed straight up: the ceiling bars and whoever hangs from them
      ctx.strokeStyle = 'rgba(14,18,24,0.9)'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(0, 250); ctx.lineTo(W, 250); ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 292); ctx.lineTo(W, 292); ctx.stroke();
      const chars = R._chars || {};
      const xs = [660, 950, 1240];
      let idx = 0;
      for (const nm of ['c1', 'c2', 'c3']) {
        const c = chars[nm];
        if (!c || (c.visible != null ? c.visible : 1) <= 0.01) continue;
        const hangP = easeIO(clamp(R.irHangP, 0, 1));
        drawStick(ctx, { ...c, pose: { ...(c.pose || P.hang) }, x: xs[idx], y: 262 + 240 * (1 - hangP), h: 260, eyes: 1 }, CREATURE_PAL, t, 21 + idx * 12);
        idx++;
      }
      // the mat far below (feet clear of it)
      ctx.strokeStyle = 'rgba(238,242,246,0.85)'; ctx.lineWidth = 3;
      ctx.strokeRect(W * 0.32, 950, W * 0.36, 16);
      ctx.fillStyle = 'rgba(200,210,218,0.7)';
      ctx.font = 'bold 22px Courier New'; ctx.textAlign = 'center';
      ctx.fillText('THE MAT — 6 METRES BELOW', W / 2, 1006);
    } else if (mode === 'weight') {
      // vest-cam close-up: the tug-of-war on the weight handle
      ctx.save();
      ctx.translate(W / 2, 620);
      ctx.scale(2.6, 2.6);
      drawWeight(ctx, 0, 0, 1);
      ctx.restore();
      // mat border line behind the weight
      ctx.strokeStyle = 'rgba(238,242,246,0.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(W * 0.62, 200); ctx.lineTo(W * 0.62, H); ctx.stroke();
      ctx.fillStyle = 'rgba(200,210,218,0.75)';
      ctx.font = 'bold 20px Courier New'; ctx.textAlign = 'left';
      ctx.fillText('MAT EDGE', W * 0.62 + 14, 240);
      // guard's hands from the left
      ctx.strokeStyle = '#dfe5ec'; ctx.lineWidth = 15; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(W * 0.16, 860); ctx.lineTo(W * 0.34, 560); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W * 0.2, 900); ctx.lineTo(W * 0.4, 600); ctx.stroke();
      ctx.fillStyle = '#dfe5ec';
      ctx.beginPath(); ctx.arc(W * 0.34, 545, 17, 0, TAU); ctx.arc(W * 0.4, 585, 17, 0, TAU); ctx.fill();
      // the black hand from the right
      ctx.strokeStyle = '#05070b'; ctx.lineWidth = 19;
      ctx.beginPath(); ctx.moveTo(W * 0.95, 880); ctx.lineTo(W * 0.63, 545); ctx.stroke();
      ctx.fillStyle = '#05070b';
      ctx.beginPath(); ctx.arc(W * 0.63, 530, 21, 0, TAU); ctx.fill();
      // pale eyes watching from above the arm
      ctx.fillStyle = '#c3d2e6';
      ctx.beginPath(); ctx.arc(W * 0.71, 380, 6, 0, TAU); ctx.arc(W * 0.745, 376, 6, 0, TAU); ctx.fill();
    } else if (mode === 'lobby') {
      // through the door window: the bright lobby and the one that got out
      ctx.fillStyle = '#b9c2cc'; ctx.fillRect(0, 0, W, 700);
      ctx.fillStyle = '#d7dee6'; ctx.fillRect(0, 700, W, H - 700);
      ctx.strokeStyle = 'rgba(90,100,112,0.6)'; ctx.lineWidth = 3;
      for (let wx = 0; wx < W; wx += 220) { ctx.beginPath(); ctx.moveTo(wx, 700); ctx.lineTo(wx - 60, H); ctx.stroke(); }
      // front exit door, blazing
      ctx.fillStyle = '#f2f6fa';
      ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 60;
      ctx.fillRect(1330, 380, 300, 320);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#5a6574';
      ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center';
      ctx.fillText('EXIT', 1480, 350);
      // the creature walks to it
      const cx0 = R.lobbyX != null ? R.lobbyX : 500;
      const chars = R._chars || {};
      const c1 = chars.c1;
      const pose = c1 ? c1.pose : P.walk;
      drawStick(ctx, { x: cx0, y: 700, h: 280, pose, dist: cx0 * 0.06, speed: 60, eyes: 1, visible: 1 }, CREATURE_PAL, t, 21);
      ctx.fillStyle = 'rgba(10,14,20,0.75)';
      ctx.font = 'bold 24px Courier New'; ctx.textAlign = 'left';
      ctx.fillText('LOBBY — G', 40, 120);
    } else if (mode === 'behind') {
      // the guard turns the camera around: two shapes right behind him
      ctx.fillStyle = '#242b33'; ctx.fillRect(0, 0, W, H);
      const chars = R._chars || {};
      const gc = chars.guard;
      if (gc) drawStick(ctx, { ...gc, x: W / 2, y: 820, h: 330, pose: gc.pose || P.idle, acc: ['vest'] }, IR_GUARD_PAL, t, 5);
      for (const [nm, bx] of [['c2', 640], ['c3', 1290]]) {
        const c = chars[nm];
        if (!c || (c.visible != null ? c.visible : 1) <= 0.01) continue;
        drawStick(ctx, { ...c, x: bx, y: 840, h: 315, pose: c.pose || P.idle, eyes: 1 }, CREATURE_PAL, t, nm === 'c2' ? 33 : 45);
      }
    }

    // sensor grain + scanlines
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 260; i++) {
      const v = rnd();
      ctx.fillStyle = v > 0.5 ? '#e8ecef' : '#0a0d11';
      ctx.fillRect(rnd() * W, rnd() * H, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.4);
    // IR HUD
    ctx.fillStyle = 'rgba(2,4,7,0.72)';
    ctx.fillRect(40, 40, 250, 58);
    ctx.fillStyle = '#dfe5ec';
    ctx.font = 'bold 30px Courier New'; ctx.textAlign = 'left';
    ctx.fillText('IR-CAM', 58, 80);
    if (Math.floor(t * 1.4) % 2 === 0) {
      ctx.fillStyle = '#e03434';
      ctx.beginPath(); ctx.arc(262, 62, 8, 0, TAU); ctx.fill();
      ctx.font = 'bold 22px Courier New';
      ctx.fillText('REC', 240, 88);
    }
    // timestamp + weight mirror
    const m = clamp(R.clockMin, 0, 360);
    const hh = Math.floor(m / 60) == 0 ? 12 : Math.floor(m / 60);
    const mm = Math.floor(m % 60), ss = Math.floor((m % 1) * 60);
    const pad = v => (v < 10 ? '0' : '') + v;
    ctx.fillStyle = 'rgba(2,4,7,0.72)';
    ctx.fillRect(W - 330, 40, 290, 58);
    ctx.fillStyle = '#dfe5ec';
    ctx.font = 'bold 30px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(pad(hh) + ':' + pad(mm) + ':' + pad(ss), W - 185, 80);
    const kg = Math.max(0, Math.round(R.kg));
    const safe = kg >= 60 && kg <= 80;
    ctx.fillStyle = 'rgba(2,4,7,0.72)';
    ctx.fillRect(40, H - 118, 330, 78);
    ctx.fillStyle = safe ? '#46c46a' : '#ff4a3c';
    ctx.font = 'bold 44px Courier New';
    ctx.textAlign = 'left';
    ctx.fillText(kg + ' KG', 58, H - 62);
    ctx.font = 'bold 20px Courier New';
    ctx.fillStyle = '#aeb9c6';
    ctx.fillText(R.kgLabel || (safe ? 'LOBBY OPEN' : 'LOBBY LOCKED'), 58, H - 34);
    if (R.irRewind > 0.5) {
      ctx.fillStyle = 'rgba(224,52,52,0.9)';
      ctx.font = 'bold 40px Courier New'; ctx.textAlign = 'center';
      ctx.fillText('◄◄ REWIND', W / 2, 100);
    }
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.66)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  // ── rule cards (the plaque's text, one rule at a time) ──
  function drawRuleCards(ctx, t, S) {
    for (const r of S.rules || []) {
      const d = r.d || 3.4;
      if (t < r.t || t > r.t + d) continue;
      const a = clamp((t - r.t) / 0.3, 0, 1) * clamp((r.t + d - t) / 0.4, 0, 1);
      if (a <= 0.01) continue;
      if (r.err) {
        // the ERROR card
        const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
        const jx = (rnd() - 0.5) * 6, jy = (rnd() - 0.5) * 4;
        const e = 1 + (rnd() - 0.5) * 0.02;
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.4);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#010203'; ctx.fillRect(0, 0, W, H);
        ctx.translate(W / 2 + jx, H / 2 + jy); ctx.scale(e, e);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#d93434';
        ctx.font = 'bold 108px Courier New';
        ctx.shadowColor = '#400a0a'; ctx.shadowBlur = 26;
        ctx.fillText(r.n || 'ERROR 0000', 0, -40);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#6d2a2a'; ctx.font = 'bold 44px Courier New';
        ctx.fillText(r.sub || '', 0, 60);
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2, H / 2);
      ctx.fillStyle = 'rgba(5,7,10,0.97)';
      ctx.fillRect(-560, -140, 1120, 280);
      ctx.strokeStyle = r.red ? '#d93434' : '#4a5361'; ctx.lineWidth = 4;
      ctx.strokeRect(-560, -140, 1120, 280);
      ctx.textAlign = 'center';
      ctx.fillStyle = r.red ? '#d93434' : '#ece7d8';
      ctx.font = 'bold 50px Arial';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
      ctx.fillText(r.txt, 0, 0);
      ctx.shadowBlur = 0;
      if (r.sub) { ctx.fillStyle = '#77828f'; ctx.font = '26px Arial'; ctx.fillText(r.sub, 0, 66); }
      ctx.restore();
    }
  }

  // ── paper cards: physical props blown up into readable frames ──
  function drawNoteCards(ctx, t, S) {
    for (const c of S.noteCards || []) {
      const d = c.d || 4;
      if (t < c.t || t > c.t + d) continue;
      const a = clamp((t - c.t) / 0.28, 0, 1) * clamp((c.t + d - t) / 0.4, 0, 1);
      if (a <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(2,4,7,0.74)'; ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.012 + Math.sin(t * 0.9) * 0.004);
      const pw = 1020, ph = c.lines.length > 2 ? 470 : 380;
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30;
      ctx.fillStyle = c.steel ? '#12181f' : '#d9d2bf';
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = c.steel ? '#2c3a4c' : 'rgba(122,110,88,0.5)'; ctx.lineWidth = 4;
      ctx.strokeRect(-pw / 2 + 3, -ph / 2 + 3, pw - 6, ph - 6);
      ctx.textAlign = 'left';
      if (c.title) {
        ctx.fillStyle = c.steel ? '#5d6b7d' : '#7c7462';
        ctx.font = 'bold 24px Arial';
        ctx.fillText(c.title, -pw / 2 + 120, -ph / 2 + 64);
      }
      ctx.font = 'bold 46px Arial';
      const y0 = c.title ? -ph / 2 + 130 : -ph / 2 + 96;
      (c.lines || []).forEach((ln, i) => {
        ctx.fillStyle = c.steel && i === 0 ? '#e03434' : c.steel ? '#aeb9c6' : '#23282f';
        ctx.fillText(ln, -pw / 2 + 120, y0 + i * 62);
      });
      if (c.stamp) {
        ctx.save();
        ctx.translate(pw / 2 - 190, ph / 2 - 90);
        ctx.rotate(-0.14);
        ctx.strokeStyle = 'rgba(190,40,40,0.85)'; ctx.lineWidth = 3;
        ctx.strokeRect(-150, -40, 300, 80);
        ctx.fillStyle = 'rgba(190,40,40,0.85)';
        ctx.font = 'bold 26px Courier New'; ctx.textAlign = 'center';
        ctx.fillText(c.stamp, 0, -4);
        if (c.stamp2) { ctx.font = 'bold 20px Courier New'; ctx.fillText(c.stamp2, 0, 26); }
        ctx.restore();
      }
      if (c.hand) {
        ctx.fillStyle = '#8b8272'; ctx.font = 'italic 26px Arial'; ctx.textAlign = 'right';
        ctx.fillText(c.hand, pw / 2 - 60, ph / 2 - 46);
      }
      ctx.restore();
    }
  }

  function rnd0(t) { const r = mulberry32(Math.floor(t * 13) * 977 + 31); return r(); }

  // ── frame renderer ──
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      kg: kfValLin(S.kg, t, 70),
      kgLabel: (S.kgLabels || []).reduce((a, l) => (t >= l[0] ? l[1] : a), null),
      kgSub: (S.kgSubs || []).reduce((a, l) => (t >= l[0] ? l[1] : a), null),
      fl: kfValLin(S.fl, t, 0),
      clockMin: kfValLin(S.clockMin, t, 230),
      doorOpen: kfVal(S.doorOpen, t, 0),
      atG: kfVal(S.atG, t, 0),
      power: kfVal(S.power, t, 1),
      powder: kfVal(S.powder, t, 0),
      printN: kfVal(S.printN, t, 0),
      printX: (S.printX || []).map(k => kfValLin(k, t, null)),
      printLift: (S.printLift || []).map(k => kfVal(k, t, 0)),
      weightIn: kfVal(S.weightIn, t, 0),
      weightX: kfValLin(S.weightX, t, 1000),
      smear: kfVal(S.smear, t, 0),
      plaque: kfVal(S.plaque, t, 0),
      hold: kfVal(S.hold, t, 0),
      rumble: kfVal(S.rumble, t, 0),
      barsBend: kfVal(S.barsBend, t, 0),
      camMounted: kfVal(S.camMounted, t, 0),
      irRec: kfVal(S.irRec, t, 0),
      irMode: (S.irModes || []).reduce((a, l) => (t >= l[0] ? l[1] : a), 'cabin'),
      irPlay: kfVal(S.irPlay, t, 0),
      irRewind: kfVal(S.irRewind, t, 0),
      irHangP: kfVal(S.irHangP, t, 1),
      lobbyX: kfValLin(S.lobbyX, t, 500),
      shutter: kfVal(S.shutter, t, 0),
      beacon: kfVal(S.beacon, t, 0),
      lockerOpen: kfVal(S.lockerOpen, t, 0),
      hasP: kfVal(S.hasP, t, 0),
      hasC: kfVal(S.hasC, t, 0),
      hasW: kfVal(S.hasW, t, 0),
      corDoors: kfVal(S.corDoors, t, 0),
      drop: kfVal(S.drop, t, 0),
      dropThru: kfVal(S.dropThru, t, 0),
      cdVis: kfVal(S.cdVis, t, 0),
      cdSecs: kfValLin(S.cdSecs, t, 60),
      vestCam: kfVal(S.vestCam, t, 0),
    };
    let knock = 0;
    for (const kt of S.knocks || []) {
      if (t >= kt && t < kt + 0.5) knock = Math.max(knock, 1 - (t - kt) / 0.5);
    }
    R.knock = knock;

    let cam = { cx: 960, z: 0.9, world: 'cabin' };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z, world: s.world || 'cabin' };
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
        x, y, dist, speed, h: c.h || 300, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build,
        facing: c.facingKf ? kfVal(c.facingKf, t, c.facing || 1) : (c.facing || 1),
        eyes: c.eyesKf ? kfVal(c.eyesKf, t, 0) : 0,
        eyeDir: c.eyeDirKf ? kfVal(c.eyeDirKf, t, 0) : 0,
        badge: c.badgeKf ? kfVal(c.badgeKf, t, 0) : 0,
        acc: (c.acc || []).slice(),
        coatCol: c.coatCol, breathRate: c.breathRate || 1.7,
      };
    }
    S._chars = chars;
    R._chars = chars;
    R.guardX = chars.guard ? chars.guard.x : 960;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

    if (cam.world === 'cabin') {
      drawCabin(ctx, cam, t, R);
      const c = chars.guard;
      if (c && c.visible > 0.01) {
        const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
        const extra = {};
        if (R.vestCam > 0.5) extra.acc = [...c.acc, 'cam'];
        drawStick(ctx, { ...c, ...extra, x: sx, y: sy, h: c.h * cam.z }, GUARD_PAL, t, 5);
        // the black smear around his ankle
        if (R.smear > 0.02) {
          ctx.save();
          ctx.globalAlpha = clamp(R.smear, 0, 1);
          ctx.strokeStyle = '#05070b'; ctx.lineWidth = 9 * cam.z; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(sx + 8 * cam.z, sy - 12 * cam.z, 13 * cam.z, -0.6, 2.4);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (cam.world === 'corridor') {
      drawCorridor(ctx, cam, t, R);
      const c = chars.guard;
      if (c && c.visible > 0.01) {
        const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
        const extra = {};
        if (R.hasP > 0.5 && R.hasC < 0.5) extra.acc = [...c.acc, 'cam'];   // powder bag reads via caption; camera in hand once taken
        if (R.vestCam > 0.5 && R.hasC > 0.5) extra.acc = [...(extra.acc || c.acc), 'cam'];
        drawStick(ctx, { ...c, ...extra, x: sx, y: sy, h: c.h * cam.z }, GUARD_PAL, t, 5);
        // powder bag in the left hand while carrying it (hasP: 1 = carrying, 2 = used up)
        if (R.hasP > 0.5 && R.hasP < 1.5 && R.hasW < 0.5 && R.powder < 0.5) {
          ctx.fillStyle = '#d8dce2';
          ctx.beginPath();
          ctx.arc(sx - 26 * cam.z, sy - 30 * cam.z, 15 * cam.z, 0, TAU);
          ctx.arc(sx - 15 * cam.z, sy - 22 * cam.z, 11 * cam.z, 0, TAU);
          ctx.fill();
        }
        // the 20 KG weight in his grip
        if (R.hasW > 0.5 && R.weightIn < 0.5) {
          drawWeight(ctx, sx + (c.facing > 0 ? 30 : -30) * cam.z, sy - 26 * cam.z, cam.z * 0.72);
        }
      }
    } else if (cam.world === 'ir') {
      drawIr(ctx, t, R);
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
    drawNoteCards(ctx, t, S);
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
          if (window.__ELEVAUDIO__) window.__ELEVAUDIO__.start(S);
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  }
})();
