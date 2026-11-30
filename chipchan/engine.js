'use strict';
// THE CHIP-CHAN LIVESTREAM — a ~6:40 stickman thriller rendered entirely in code.
// The 4:17-film grammar: two continuous worlds (the dark bedroom, the stream room),
// a shot list that travels them, a leg-gait stick rig on xk/yk keyframes, a live
// chat wall, a livestream-inside-a-monitor (drawn into the monitor rect, then the
// same room full-screen when the Viewer walks into it), captions + chapter cards,
// FX, and a fully procedural soundtrack. Deterministic: renderFrame(ctx, t, S).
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

  const VIEWER_PAL = { line: '#e9edf2', shadow: 'rgba(10,16,26,0.7)', blur: 20, torch: '#565e6a' };
  const CHIP_PAL = { line: '#cfd6de', shadow: 'rgba(0,0,0,0.7)', blur: 16 };
  const CHIP_DARK = { line: '#0d1016', shadow: 'rgba(0,0,0,0.85)', blur: 22, rim: '#3d475e' };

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
      // lying on their side — used for sleep / the mattress beats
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
      // arms folded on chest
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

  // ── chat wall (word-wrapped so comments stay readable) ──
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

  // ── the stream room (inside the monitor at first, then real) ──
  const CAMAX = 1500;
  const MAT = { x0: 330, x1: 760, top: 838 };
  const MIRROR = { x: 905, y0: 400, y1: 640 };
  const TRIPOD = 1010;
  const DOOR = { x0: 1105, x1: 1215, top: 470 };
  const CORNER = 1330;

  function drawStreamRoom(ctx, cam, t, R, opts) {
    opts = opts || {};
    const tx = wx => (wx - cam.cx) * cam.z + (opts.px || W / 2);
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z + (opts.py || 0);
    // walls
    ctx.fillStyle = opts.feed ? '#141920' : '#1a1f27';
    ctx.fillRect(tx(-80), ty(120), (CAMAX + 200) * cam.z, ty(FLOOR) - ty(120));
    ctx.fillStyle = opts.feed ? '#10141a' : '#13171e';
    ctx.fillRect(tx(-80), ty(FLOOR), (CAMAX + 200) * cam.z, 400 * cam.z + 400);
    // graffiti scratches
    ctx.strokeStyle = 'rgba(120,130,145,0.22)'; ctx.lineWidth = 3 * cam.z;
    const rg = mulberry32(7);
    for (let i = 0; i < 7; i++) {
      const gx = tx(120 + rg() * 900), gy = ty(300 + rg() * 400);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (rg() - 0.5) * 60 * cam.z, gy + (rg() - 0.5) * 70 * cam.z);
      ctx.lineTo(gx + (rg() - 0.5) * 30 * cam.z, gy + (rg() - 0.5) * 50 * cam.z);
      ctx.stroke();
    }
    // cracked mirror
    const m0 = tx(MIRROR.x), m1y = ty(MIRROR.y0), m2y = ty(MIRROR.y1);
    ctx.fillStyle = '#2c3644';
    ctx.fillRect(m0, m1y, 90 * cam.z, m2y - m1y);
    ctx.strokeStyle = '#0c1016'; ctx.lineWidth = 3.4 * cam.z; ctx.strokeRect(m0, m1y, 90 * cam.z, m2y - m1y);
    ctx.strokeStyle = 'rgba(190,205,220,0.4)'; ctx.lineWidth = 1.8 * cam.z;
    ctx.beginPath();
    ctx.moveTo(m0 + 30 * cam.z, m1y + 20 * cam.z);
    ctx.lineTo(m0 + 52 * cam.z, m1y + 90 * cam.z);
    ctx.lineTo(m0 + 38 * cam.z, m1y + 150 * cam.z);
    ctx.moveTo(m0 + 52 * cam.z, m1y + 90 * cam.z);
    ctx.lineTo(m0 + 74 * cam.z, m1y + 120 * cam.z);
    ctx.moveTo(m0 + 52 * cam.z, m1y + 90 * cam.z);
    ctx.lineTo(m0 + 20 * cam.z, m1y + 110 * cam.z);
    ctx.stroke();
    // mattress — dirty, stained, with a flat pillow and a thrown-off blanket
    const d0 = tx(MAT.x0), d1 = tx(MAT.x1), dt = ty(MAT.top), fl = ty(FLOOR);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse((d0 + d1) / 2, fl + 8 * cam.z, (d1 - d0) * 0.56, 15 * cam.z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = opts.feed ? '#4b5058' : '#565c66';
    ctx.fillRect(d0, dt, d1 - d0, fl - dt);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(d0, dt, d1 - d0, 7 * cam.z);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2 * cam.z;
    for (let i = 1; i < 5; i++) {
      const qx = d0 + (d1 - d0) * i / 5;
      ctx.beginPath(); ctx.moveTo(qx, dt + 5 * cam.z); ctx.lineTo(qx + 6 * cam.z, fl); ctx.stroke();
    }
    const sg = mulberry32(31);
    for (let i = 0; i < 9; i++) {
      const sxp = d0 + 24 * cam.z + sg() * (d1 - d0 - 48 * cam.z), syp = dt + 12 * cam.z + sg() * (fl - dt - 24 * cam.z);
      const rw = (10 + sg() * 30) * cam.z, rh = (5 + sg() * 13) * cam.z;
      ctx.fillStyle = i % 3 ? 'rgba(104,82,50,0.4)' : 'rgba(66,54,36,0.5)';
      ctx.beginPath(); ctx.ellipse(sxp, syp, rw, rh, sg() * 1.2, 0, TAU); ctx.fill();
      if (i % 3 === 0) { ctx.strokeStyle = 'rgba(56,46,30,0.55)'; ctx.lineWidth = 1.6 * cam.z; ctx.stroke(); }
    }
    ctx.fillStyle = opts.feed ? '#6a717c' : '#747b86';
    ctx.beginPath();
    ctx.moveTo(d0 + 8 * cam.z, dt + 14 * cam.z);
    ctx.lineTo(d0 + 130 * cam.z, dt + 6 * cam.z);
    ctx.lineTo(d0 + 136 * cam.z, dt + 34 * cam.z);
    ctx.lineTo(d0 + 14 * cam.z, dt + 42 * cam.z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(d0 + 10 * cam.z, dt + 34 * cam.z, 126 * cam.z, 7 * cam.z);
    ctx.fillStyle = opts.feed ? '#454e5e' : '#4d5666';
    ctx.beginPath();
    ctx.moveTo(d1 - 200 * cam.z, dt + 8 * cam.z);
    ctx.quadraticCurveTo(d1 - 100 * cam.z, dt - 8 * cam.z, d1 - 4 * cam.z, dt + 6 * cam.z);
    ctx.lineTo(d1 - 4 * cam.z, fl);
    ctx.lineTo(d1 - 190 * cam.z, fl);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.8 * cam.z;
    for (let i = 0; i < 3; i++) {
      const bx = d1 - 180 * cam.z + i * 60 * cam.z;
      ctx.beginPath(); ctx.moveTo(bx, dt + 12 * cam.z); ctx.quadraticCurveTo(bx + 14 * cam.z, dt + (22 + i * 14) * cam.z, bx, dt + (42 + i * 16) * cam.z); ctx.stroke();
    }
    ctx.fillStyle = '#22262e';
    ctx.fillRect(d0 + 10 * cam.z, fl, 14 * cam.z, 26 * cam.z);
    ctx.fillRect(d1 - 24 * cam.z, fl, 14 * cam.z, 26 * cam.z);
    // door
    const j0 = tx(DOOR.x0), j1 = tx(DOOR.x1), jt = ty(DOOR.top);
    ctx.fillStyle = R.doorOpen > 0.5 ? '#07090d' : '#2b303a';
    ctx.fillRect(j0, jt, j1 - j0, fl - jt);
    ctx.strokeStyle = '#0c1016'; ctx.lineWidth = 4 * cam.z;
    ctx.strokeRect(j0, jt, j1 - j0, fl - jt);
    if (R.doorOpen > 0.5) {
      ctx.fillStyle = '#2b303a';
      ctx.beginPath();
      ctx.moveTo(j0, jt); ctx.lineTo(j0, fl);
      ctx.lineTo(j0 - (j1 - j0) * 0.5, fl - 8 * cam.z);
      ctx.lineTo(j0 - (j1 - j0) * 0.5, jt + 10 * cam.z);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8b939e';
    ctx.beginPath(); ctx.arc(j1 - 16 * cam.z, (jt + fl) / 2, 6 * cam.z, 0, TAU); ctx.fill();
    // tripod camera (its LED is the eye of the film itself)
    const cx0 = tx(TRIPOD), cy0 = ty(FLOOR);
    ctx.strokeStyle = '#3a414d'; ctx.lineWidth = 6 * cam.z;
    ctx.beginPath();
    ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 - 60 * cam.z, cy0);
    ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + 60 * cam.z, cy0);
    ctx.moveTo(cx0, cy0); ctx.lineTo(cx0, cy0 - 190 * cam.z);
    ctx.stroke();
    ctx.fillStyle = '#20262f';
    ctx.fillRect(cx0 - 44 * cam.z, cy0 - 250 * cam.z, 108 * cam.z, 66 * cam.z);
    ctx.fillStyle = '#10141a';
    ctx.beginPath(); ctx.arc(cx0 - 50 * cam.z, cy0 - 217 * cam.z, 20 * cam.z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2c3a52';
    ctx.beginPath(); ctx.arc(cx0 - 50 * cam.z, cy0 - 217 * cam.z, 11 * cam.z, 0, TAU); ctx.fill();
    if (R.rec > 0.5) {
      ctx.fillStyle = `rgba(255,60,60,${0.55 + 0.45 * Math.sin(t * 6)})`;
      ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(cx0 + 46 * cam.z, cy0 - 236 * cam.z, 7 * cam.z, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (R.spot > 0.02) {
      const g = ctx.createRadialGradient(cx0 - 50 * cam.z, cy0 - 217 * cam.z, 10, cx0 - 50 * cam.z, cy0 - 217 * cam.z, 560 * cam.z);
      g.addColorStop(0, `rgba(210,225,240,${0.20 * R.spot})`);
      g.addColorStop(1, 'rgba(210,225,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx0 - 640 * cam.z, cy0 - 700 * cam.z, 1300 * cam.z, 1000 * cam.z);
    }
  }

  let STORY = null;

  function drawChipchan(ctx, cam, t, R, opts) {
    opts = opts || {};
    const tx = wx => (wx - cam.cx) * cam.z + (opts.px || W / 2);
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z + (opts.py || 0);
    const c = STORY && STORY._chars ? STORY._chars.chip : null;
    if (!c || c.visible <= 0.01) return;
    const pal = opts.feed ? CHIP_PAL : CHIP_DARK;
    const info = drawStick(ctx, { ...c, x: tx(c.x), y: ty(c.y), h: c.h * cam.z, pose: c.pose, breath: Math.sin(t * (c.breathRate || 1.5)) * 2.2 * (c.h / 300) * cam.z }, pal, t, 3);
    // the ankle device — strap + small cuff, red LED. Scaled to the ankle, not the zoom.
    if (info && info.ankleW && c.device > 0.02) {
      const ax = info.ankleW[0], ay = info.ankleW[1];
      ctx.fillStyle = '#3d444e';
      ctx.fillRect(ax - 15 * cam.z, ay - 4 * cam.z, 30 * cam.z, 7 * cam.z);
      ctx.fillStyle = '#8b939e';
      ctx.fillRect(ax - 8 * cam.z, ay - 9 * cam.z, 16 * cam.z, 12 * cam.z);
      ctx.strokeStyle = '#4a525c'; ctx.lineWidth = 1.6 * cam.z;
      ctx.strokeRect(ax - 8 * cam.z, ay - 9 * cam.z, 16 * cam.z, 12 * cam.z);
      const on = Math.sin(t * 2.4) > -0.2 ? 1 : 0.12;
      ctx.fillStyle = `rgba(255,58,58,${on})`;
      ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 10 * on;
      ctx.beginPath(); ctx.arc(ax + 4 * cam.z, ay - 3 * cam.z, 2.6 * cam.z, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // her eyes, emissive in the dark (head position follows the pose)
    if (c.eyes > 0.02) {
      const sE = (c.h / 300) * cam.z;
      const lying = c.pose && c.pose.lie > 0.5;
      const ex = lying ? tx(c.x) - 150 * sE : tx(c.x) - 30 * sE * (c.facing || -1);
      const ey = lying ? ty(c.y) - 74 * sE : ty(c.y) - 268 * sE;
      ctx.save();
      ctx.globalAlpha = c.visible * c.eyes;
      ctx.fillStyle = '#cfe2ee';
      ctx.shadowColor = '#8fb8d8'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(ex - 7 * sE, ey, 3.6 * sE, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 7 * sE, ey, 3.6 * sE, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  // ── the viewer's dark bedroom ──
  const DESK = { x0: 180, x1: 1060, top: 700 };
  const MON = { x: 570, y: 320, w: 520, h: 370 };
  const MON2 = { x: 250, y: 555, w: 205, h: 132 };
  const CHAIRX = 520;
  const RDOOR = { x0: 1180, x1: 1290, top: 440 };
  const BED = { x0: 1420, x1: 1800 };

  function drawBedroom(ctx, t, R, cam, monRect, mon2Rect) {
    const tx = wx => (wx - cam.cx) * cam.z + W / 2;
    const ty = wy => FLOOR - (FLOOR - wy) * cam.z;
    const z = cam.z;
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, W, H);
    // monitor glow pool
    if (monRect && R.monOn > 0.02) {
      const g = ctx.createRadialGradient(monRect.x + monRect.w / 2, monRect.y + monRect.h / 2, 40 * z, monRect.x + monRect.w / 2, monRect.y + monRect.h / 2, 1150 * z);
      g.addColorStop(0, `rgba(120,170,220,${0.16 * R.monOn})`);
      g.addColorStop(1, 'rgba(120,170,220,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    const dt = ty(DESK.top), fl = ty(FLOOR);
    // desk
    ctx.fillStyle = '#2e3540';
    ctx.fillRect(tx(DESK.x0), dt, (DESK.x1 - DESK.x0) * z, 16 * z);
    ctx.fillStyle = '#232932';
    ctx.fillRect(tx(DESK.x0) + 10 * z, dt, 16 * z, fl - dt);
    ctx.fillRect(tx(DESK.x1) - 26 * z, dt, 16 * z, fl - dt);
    // keyboard, in front of the main screen
    ctx.fillStyle = '#1d232c';
    ctx.fillRect(tx(MON.x + 40), dt - 8 * z, 160 * z, 8 * z);
    // chair
    ctx.strokeStyle = '#20262f'; ctx.lineWidth = 8 * z; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx(CHAIRX - 20), dt + 4 * z); ctx.lineTo(tx(CHAIRX - 20), ty(560));
    ctx.moveTo(tx(CHAIRX - 20), ty(DESK.top + 30)); ctx.lineTo(tx(CHAIRX + 24), ty(DESK.top + 30));
    ctx.moveTo(tx(CHAIRX + 24), ty(DESK.top + 30)); ctx.lineTo(tx(CHAIRX + 24), fl);
    ctx.stroke();
    // the research screen: a small monitor with bezel + stand on the desk
    if (mon2Rect) {
      ctx.fillStyle = '#0c0f14';
      ctx.fillRect(mon2Rect.x - 7 * z, mon2Rect.y - 7 * z, mon2Rect.w + 14 * z, mon2Rect.h + 14 * z);
      ctx.strokeStyle = '#2a313c'; ctx.lineWidth = 3 * z;
      ctx.strokeRect(mon2Rect.x - 7 * z, mon2Rect.y - 7 * z, mon2Rect.w + 14 * z, mon2Rect.h + 14 * z);
      ctx.fillStyle = '#1d232c';
      ctx.fillRect(mon2Rect.x + mon2Rect.w / 2 - 10 * z, mon2Rect.y + mon2Rect.h, 20 * z, dt - (mon2Rect.y + mon2Rect.h) + 2 * z);
      ctx.fillRect(mon2Rect.x + mon2Rect.w / 2 - 28 * z, dt - 4 * z, 56 * z, 5 * z);
    }
    // the stream: projected onto the wall by a short-throw projector on the desk
    if (monRect && R.monOn > 0.02) {
      drawMonitorFeed(ctx, t, R, monRect);
      const lx = tx(985), ly = dt - 12 * z;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createLinearGradient(lx, ly, monRect.x + monRect.w * 0.4, monRect.y);
      bg.addColorStop(0, `rgba(214,230,246,${0.3 * R.monOn})`);
      bg.addColorStop(1, 'rgba(214,230,246,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(monRect.x, monRect.y);
      ctx.lineTo(monRect.x + monRect.w, monRect.y);
      ctx.closePath(); ctx.fill();
      const rg2 = mulberry32(9);
      ctx.fillStyle = `rgba(220,232,244,${0.35 * R.monOn})`;
      for (let i = 0; i < 14; i++) {
        const bp = 0.15 + rg2() * 0.85;
        const bx2 = lx + (monRect.x + monRect.w * rg2() - lx) * bp;
        const by2 = ly + (monRect.y - ly) * bp + Math.sin(t * 1.7 + i * 2.1) * 4 * z;
        ctx.fillRect(bx2, by2, 2.4 * z, 2.4 * z);
      }
      ctx.restore();
      ctx.save();
      ctx.shadowColor = 'rgba(190,215,240,0.8)'; ctx.shadowBlur = 18 * z;
      ctx.strokeStyle = 'rgba(214,226,240,0.3)'; ctx.lineWidth = 2 * z;
      ctx.strokeRect(monRect.x, monRect.y, monRect.w, monRect.h);
      ctx.restore();
    }
    // projector body on the desk
    ctx.fillStyle = '#22272f';
    ctx.fillRect(tx(962), dt - 20 * z, 72 * z, 20 * z);
    ctx.fillStyle = '#39424e';
    ctx.fillRect(tx(972), dt - 24 * z, 26 * z, 4 * z);
    ctx.fillStyle = '#c8d4de';
    ctx.beginPath(); ctx.arc(tx(972), dt - 10 * z, 5 * z, 0, TAU); ctx.fill();
    // second monitor (research: map / police report)
    if (mon2Rect && R.mon2On > 0.02) drawSecondScreen(ctx, t, R, mon2Rect);
    // door
    ctx.fillStyle = '#1b2027';
    ctx.fillRect(tx(RDOOR.x0), ty(RDOOR.top), (RDOOR.x1 - RDOOR.x0) * z, fl - ty(RDOOR.top));
    // bed (unmade, dark)
    ctx.fillStyle = '#232833';
    ctx.fillRect(tx(BED.x0), ty(FLOOR - 60), (BED.x1 - BED.x0) * z, 60 * z);
    ctx.fillStyle = '#2c3240';
    ctx.fillRect(tx(BED.x0), ty(FLOOR - 78), (BED.x1 - BED.x0) * 0.3 * z, 20 * z);
    // wall clock
    const ck = tx(150), cyk = ty(300), cr2 = 40 * z;
    ctx.fillStyle = '#d8dcdf';
    ctx.beginPath(); ctx.arc(ck, cyk, cr2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2f36'; ctx.lineWidth = 5 * z; ctx.stroke();
    const mins = R.clock, ang = (mins / 60) * TAU - Math.PI / 2;
    ctx.strokeStyle = '#20242a'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(ck, cyk); ctx.lineTo(ck + Math.cos(ang) * 20 * z, cyk + Math.sin(ang) * 20 * z); ctx.stroke();
    const mang = ((mins % 60) / 60) * TAU - Math.PI / 2;
    ctx.lineWidth = 2.4 * z;
    ctx.beginPath(); ctx.moveTo(ck, cyk); ctx.lineTo(ck + Math.cos(mang) * 32 * z, cyk + Math.sin(mang) * 32 * z); ctx.stroke();
  }

  function drawMonitorFeed(ctx, t, R, m, opts) {
    opts = opts || {};
    ctx.save();
    ctx.beginPath(); ctx.rect(m.x, m.y, m.w, m.h); ctx.clip();
    const z = m.w / 1500;
    const cam = R.streamCam;
    ctx.translate(m.x, m.y);
    ctx.scale(z, z);
    ctx.translate(-cam.cx + 750, -(cam.cy || 620) + 540);
    // the stream, in its own little world
    ctx.fillStyle = '#101419';
    ctx.fillRect(cam.cx - 750, cam.cy - 540, 1500, 1080);
    const sc = { cx: cam.cx, z: cam.z };
    drawStreamRoom(ctx, sc, t, R, { feed: true, px: 750, py: 0 });
    drawChipchan(ctx, sc, t, R, { feed: true, px: 750 });
    // stream UI
    ctx.fillStyle = 'rgba(6,8,12,0.82)';
    ctx.fillRect(cam.cx - 750, cam.cy - 540, 1500, 54);
    ctx.fillStyle = '#ff4040';
    ctx.beginPath(); ctx.arc(cam.cx - 720, cam.cy - 513, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'left';
    ctx.fillText(R.streamTitle, cam.cx - 696, cam.cy - 505);
    ctx.fillStyle = '#7d8a96'; ctx.font = '22px Arial'; ctx.textAlign = 'right';
    ctx.fillText(R.viewers + ' watching', cam.cx + 730, cam.cy - 505);
    // chat column inside the stream page
    if (!opts.hideChat) drawChat(ctx, t, { x: cam.cx + 340, y: cam.cy - 470, w: 390, h: 920 }, STORY.chat, { col: '#6b7787', lh: 30, maxShow: 18, font: '22px Arial' });
    // the grainy feed look
    const rnd = mulberry32(Math.floor(t * 30) * 71 + 5);
    ctx.fillStyle = 'rgba(200,215,225,0.05)';
    for (let i = 0; i < 40; i++) ctx.fillRect(cam.cx - 750 + rnd() * 1500, cam.cy - 540 + rnd() * 1080, 46, 1.4);
    ctx.restore();
    // phosphor scanlines over the monitor
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = m.y; y < m.y + m.h; y += 3) ctx.fillRect(m.x, y, m.w, 1);
    // stream UI pinned to the display in screen space — clipped, so it can never spill outside
    ctx.save();
    ctx.beginPath(); ctx.rect(m.x, m.y, m.w, m.h); ctx.clip();
    const bh = Math.min(54, Math.max(24, m.h * 0.085));
    ctx.fillStyle = 'rgba(6,8,12,0.85)';
    ctx.fillRect(m.x, m.y, m.w, bh);
    ctx.fillStyle = '#ff4040';
    ctx.beginPath(); ctx.arc(m.x + bh * 0.55, m.y + bh / 2, Math.max(3, bh * 0.18), 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8e8e8'; ctx.font = `bold ${Math.round(bh * 0.46)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText(R.streamTitle, m.x + bh, m.y + bh * 0.67);
    ctx.fillStyle = '#7d8a96'; ctx.font = `${Math.round(bh * 0.4)}px Arial`; ctx.textAlign = 'right';
    ctx.fillText(R.viewers + ' watching', m.x + m.w - 12, m.y + bh * 0.67);
    ctx.restore();
  }

  function drawSecondScreen(ctx, t, R, m) {
    ctx.save();
    ctx.beginPath(); ctx.rect(m.x, m.y, m.w, m.h); ctx.clip();
    ctx.fillStyle = R.mon2On > 0.5 ? '#0d1116' : '#0a0d11';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    if (R.mon2On <= 0.5) { ctx.restore(); return; }
    ctx.strokeStyle = '#2c3a4c'; ctx.lineWidth = 1.2;
    const rnd = mulberry32(31);
    for (let i = 0; i < 7; i++) {
      const y = m.y + 20 + rnd() * (m.h - 40);
      ctx.beginPath(); ctx.moveTo(m.x, y); ctx.lineTo(m.x + m.w, y + (rnd() - 0.5) * 30); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = m.x + 16 + rnd() * (m.w - 32);
      ctx.beginPath(); ctx.moveTo(x, m.y); ctx.lineTo(x + (rnd() - 0.5) * 40, m.y + m.h); ctx.stroke();
    }
    if (R.mon2Mode > 0.5 && R.mon2Mode < 1.5) {
      // street view: a grim building block + pin
      ctx.fillStyle = '#1a2029';
      ctx.fillRect(m.x + 22, m.y + 50, 84, m.h - 72);
      ctx.fillRect(m.x + 118, m.y + 72, 62, m.h - 94);
      ctx.fillStyle = '#10141a';
      for (let i = 0; i < 4; i++) ctx.fillRect(m.x + 32, m.y + 60 + i * 16, 14, 8);
      ctx.fillStyle = '#d93434';
      ctx.beginPath(); ctx.arc(m.x + 150, m.y + 86, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9fb2c4'; ctx.font = '12px Arial'; ctx.textAlign = 'left';
      ctx.fillText('37 CARROW RD', m.x + 12, m.y + 18);
    } else if (R.mon2Mode >= 1.5) {
      // police report
      ctx.fillStyle = '#d8d5cc';
      ctx.fillRect(m.x + 14, m.y + 14, m.w - 28, m.h - 28);
      ctx.fillStyle = '#3a4048'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left';
      ctx.fillText('MISSING — CASE DISMISSED', m.x + 22, m.y + 38);
      ctx.fillStyle = '#6a707a'; ctx.font = '9px Arial';
      ctx.fillText('"no evidence of abduction"', m.x + 22, m.y + 60);
      ctx.fillText('"file closed 3 months ago"', m.x + 22, m.y + 76);
      ctx.strokeStyle = '#b03030'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(m.x + 22, m.y + 88); ctx.lineTo(m.x + 118, m.y + 78); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPhone(ctx, t, R) {
    if (R.phone <= 0.02) return;
    const pw = 190, ph2 = 330, px = W - 260, py = H * 0.32;
    ctx.save();
    ctx.globalAlpha = R.phone;
    ctx.fillStyle = '#0b0e13';
    ctx.fillRect(px, py, pw, ph2);
    ctx.strokeStyle = '#39424e'; ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph2);
    drawChat(ctx, t, { x: px + 6, y: py + 12, w: pw - 12, h: ph2 - 24 }, STORY.chat, { col: '#6b7787', lh: 26, maxShow: 10, font: '17px Arial', keep: 8 });
    ctx.restore();
  }

  // ── overlays ──
  function renderFrame(ctx, t, S) {
    STORY = S;
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      clock: kfValLin(S.clock, t, 1410),
      monOn: kfVal(S.monOn, t, 1),
      mon2On: kfVal(S.mon2On, t, 0),
      mon2Mode: kfValLin(S.mon2Mode, t, 0),
      doorOpen: kfVal(S.doorOpen, t, 0),
      rec: kfVal(S.rec, t, 1),
      spot: kfValLin(S.spot, t, 0),
      phone: kfVal(S.phone, t, 0),
      torchA: S.chars.viewer && S.chars.viewer.torchA ? kfValLin(S.chars.viewer.torchA, t, 0) : 0,
      streamTitle: (() => {
        const sts = S.streamTitles || [];
        for (let i = sts.length - 1; i >= 0; i--) if (t >= (sts[i].t || 0)) return sts[i].txt;
        return sts.length ? sts[0].txt : '';
      })(),
      viewers: Math.round(kfValLin(S.viewers, t, 1200)),
      dayN: Math.floor(kfValLin(S.dayN, t, 412)),
    };
    R.streamTitle = (R.streamTitle || '').replace('#', String(R.dayN));
    R.streamCam = {
      cx: kfValLin(S.streamCamX, t, 700),
      cy: kfValLin(S.streamCamY, t, 640),
      z: kfValLin(S.streamCamZ, t, 1),
    };

    let cam = { cx: 620, z: 1, world: 'room' };
    for (const s of S.shots) if (t >= s.t0 && t < s.t1) {
      const p = easeIO(clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1));
      cam = { cx: s.cx2 != null ? lerp(s.cx, s.cx2, p) : s.cx, z: s.z2 != null ? lerp(s.z, s.z2, p) : s.z, world: s.world || 'room' };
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
      if (f.type === 'flicker') R.spot = Math.max(R.spot, 0.4 + 0.6 * Math.abs(Math.sin(t * 30)));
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
        x, y, dist, speed, h: c.hKf ? kfValLin(c.hKf, t, c.h) : c.h, visible, alpha: kfVal(c.al, t, 1), pose, build: c.build, acc: c.acc || [],
        facing: c.facingKf ? kfVal(c.facingKf, t, c.facing || 1) : (c.facing || 1),
        eyes: c.eyesKf ? kfVal(c.eyesKf, t, 0) : 0,
        eyeDir: c.eyeDirKf ? kfVal(c.eyeDirKf, t, 0) : 0,
        face: c.faceKf ? (kfVal(c.faceKf, t, 0) > 0.5 ? 'smile' : null) : null,
        palKf: c.palKf,
        acc: (() => {
          if (!c.accKf) return c.acc || [];
          const v = kfVal(c.accKf, t, 1);
          if (v < 0.5) return [];
          if (v < 1.5) return (c.acc || []).filter(a => a === 'torch');
          return c.acc || [];
        })(),
        device: c.deviceKf ? kfVal(c.deviceKf, t, 0) : 0,
        breathRate: c.breathRate || 1.5,
        hair: c.hair, dress: c.dress,
      };
    }
    S._chars = chars;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);

    if (cam.world === 'room') {
      // monitor rects in screen space, bottom-anchored to the desk under the room camera
      const monRectAt = M => ({
        x: (M.x - cam.cx) * cam.z + W / 2,
        y: FLOOR - (FLOOR - M.y - M.h) * cam.z - M.h * cam.z,
        w: M.w * cam.z, h: M.h * cam.z,
      });
      const mRect = monRectAt(MON);
      const m2Rect = monRectAt(MON2);
      drawBedroom(ctx, t, R, cam, mRect, m2Rect);
      // characters in the bedroom
      for (const name of ['viewer']) {
        const c = chars[name];
        if (!c || c.visible <= 0.01) continue;
        const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
        const info = drawStick(ctx, { ...c, x: sx, y: sy, h: c.h * cam.z, torchDir: c.facing || 1 }, VIEWER_PAL, t, 5);
        if (c.acc.includes('torch') && info && info.tipW && R.torchA > 0.02) {
          beam(ctx, info.tipW[0], info.tipW[1], c.facing || 1, c.h / 300 * cam.z, R.torchA);
          c._beam = { x: info.tipW[0] + (c.facing || 1) * 560 * (c.h / 300) * cam.z, y: info.tipW[1] };
        }
      }
    } else if (cam.world === 'feed') {
      // fullscreen theater-mode stream: video left, big readable live chat right
      const fz = 0.9, fw = 1500 * fz, fh = 1080 * fz, band = (H - fh) / 2;
      drawMonitorFeed(ctx, t, R, { x: 0, y: band, w: fw, h: fh }, { hideChat: true });
      ctx.fillStyle = '#08090d';
      ctx.fillRect(fw, 0, W - fw, H);
      ctx.fillRect(0, 0, W, band);
      ctx.fillRect(0, H - band, W, band);
    } else {
      // the stream room, full screen — the feed is the world now
      drawStreamRoom(ctx, cam, t, R, {});
      const c = chars.viewer;
      if (c && c.visible > 0.01) {
        const sx = (c.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - c.y) * cam.z;
        const info = drawStick(ctx, { ...c, x: sx, y: sy, h: c.h * cam.z, torchDir: c.facing || 1 }, VIEWER_PAL, t, 5);
        if (c.acc.includes('torch') && info && info.tipW && R.torchA > 0.02) {
          beam(ctx, info.tipW[0], info.tipW[1], c.facing || 1, c.h / 300 * cam.z, R.torchA);
          c._beam = { x: info.tipW[0] + (c.facing || 1) * 560 * (c.h / 300) * cam.z, y: info.tipW[1] };
        }
      }
      const chip = chars.chip;
      if (chip && chip.visible > 0.01) {
        const sx = (chip.x - cam.cx) * cam.z + W / 2, sy = FLOOR - (FLOOR - chip.y) * cam.z;
        const cpal = chip.palKf ? (kfVal(chip.palKf, t, 0) > 0.5 ? CHIP_PAL : CHIP_DARK) : CHIP_DARK;
        const info = drawStick(ctx, { ...chip, x: sx, y: sy, h: chip.h * cam.z, torchDir: chip.facing || 1 }, cpal, t, 3);
        if (info && info.ankleW && chip.device > 0.02) {
          ctx.fillStyle = '#3d444e';
          ctx.fillRect(info.ankleW[0] - 15 * cam.z, info.ankleW[1] - 4 * cam.z, 30 * cam.z, 7 * cam.z);
          ctx.fillStyle = '#8b939e';
          ctx.fillRect(info.ankleW[0] - 8 * cam.z, info.ankleW[1] - 9 * cam.z, 16 * cam.z, 12 * cam.z);
        }
        if (chip.eyes > 0.02 && chip.face !== 'smile') {
          ctx.save();
          ctx.globalAlpha = chip.visible * chip.eyes;
          ctx.fillStyle = '#cfe2ee';
          ctx.shadowColor = '#8fb8d8'; ctx.shadowBlur = 18;
          const ex = sx - 30 * (chip.h / 300) * (chip.facing || -1), ey = sy - 268 * (chip.h / 300);
          ctx.beginPath(); ctx.arc(ex - 7 * (chip.h / 300), ey, 3.6 * (chip.h / 300), 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 7 * (chip.h / 300), ey, 3.6 * (chip.h / 300), 0, TAU); ctx.fill();
          ctx.restore();
        }
      }
      // LIVE frame
      ctx.fillStyle = 'rgba(6,8,12,0.85)';
      ctx.fillRect(60, 40, 900, 54);
      ctx.fillStyle = '#ff4040';
      ctx.beginPath(); ctx.arc(92, 67, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'left';
      ctx.fillText(R.streamTitle, 118, 76);
      ctx.fillStyle = '#7d8a96'; ctx.font = '22px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(R.viewers + ' watching', 940, 76);
    }
    ctx.restore();

    if (dark > 0.01) {
      ctx.fillStyle = `rgba(1,2,4,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }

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

    // UI overlays drawn above the vignette so comments stay readable
    drawPhone(ctx, t, R);
    if (cam.world === 'feed') {
      const fw = 1350, band = (H - 972) / 2;
      ctx.fillStyle = '#08090d';
      ctx.fillRect(fw, 0, W - fw, H);
      ctx.fillRect(0, 0, W, band);
      ctx.fillRect(0, H - band, W, band);
      ctx.fillStyle = '#7d8a96'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'left';
      ctx.fillText('LIVE CHAT', fw + 20, band + 58);
      drawChat(ctx, t, { x: fw + 20, y: band + 80, w: W - fw - 40, h: H - band * 2 - 120 }, S.chat, { col: '#93a1b3', lh: 38, maxShow: 22, font: '24px Arial', keep: 14 });
    } else if (cam.world === 'apt') {
      drawChat(ctx, t, { x: W - 400, y: 120, w: 380, h: 800 }, S.chat, { col: '#93a1b3', lh: 36, maxShow: 20, keep: 14, font: '24px Arial' });
    }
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
        const btn = document.getElementById('b');
        const start = () => {
          if (btn) btn.remove();
          if (window.__CHIPAUDIO__) window.__CHIPAUDIO__.start(S);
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
