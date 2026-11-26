'use strict';
// THE 4:17 TRAIN — shared deterministic Canvas engine. One environment, all days.
(function () {
  const W = 720, H = 1280;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeIO = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const easeO = p => 1 - Math.pow(1 - p, 3);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // geometry
  const BX0 = 190, BX1 = 530, BY0 = 300, BY1 = 755;           // back wall
  const FTY = 170, FBY = 1120;                                 // wall front edges (top/bottom)
  const floorHW = y => lerp((BX1 - BX0) / 2, W / 2 + 10, clamp((y - BY1) / (H - BY1), 0, 1));
  function wallPt(side, f, v) { // f 0=back..1=front, v 0=top..1=bottom
    const fx = side === 'L' ? lerp(BX0, 0, f) : lerp(BX1, W, f);
    const yt = lerp(BY0, FTY, f), yb = lerp(BY1, FBY, f);
    return [fx, lerp(yt, yb, v)];
  }

  // poses: angles deg (0=down, 90=screen-right, 180=up), lean rad, crouch 0..1
  const POSES = {
    idle: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0, headTilt: 0, headTurn: 0, crouch: 0 },
    pointDoor: { Ls: -8, Le: 5, Rs: 95, Re: -12, lean: 0.05, headTilt: 0, headTurn: 0.4, crouch: 0 },
    pointHover: { Ls: -8, Le: 5, Rs: 52, Re: -8, lean: 0.02, headTilt: 0, headTurn: 0.3, crouch: 0 },
    pointAt: { Ls: -8, Le: 5, Rs: 88, Re: -6, lean: 0.04, headTilt: 0, headTurn: 0.2, crouch: 0 },
    weapon: { Ls: 55, Le: -78, Rs: 62, Re: -84, lean: 0.08, headTilt: 0.05, headTurn: 0.3, crouch: 0.06 },
    strike: { Ls: 82, Le: 4, Rs: 96, Re: 2, lean: 0.28, headTilt: 0, headTurn: 0.35, crouch: 0.1 },
    shock: { Ls: 148, Le: -62, Rs: 158, Re: -66, lean: -0.06, headTilt: 0.12, headTurn: 0, crouch: 0.12 },
    smashUp: { Ls: -8, Le: 5, Rs: 168, Re: -14, lean: -0.08, headTilt: 0.1, headTurn: 0.2, crouch: 0 },
    smashDown: { Ls: -8, Le: 5, Rs: 18, Re: 8, lean: 0.34, headTilt: 0.16, headTurn: 0.3, crouch: 0.2 },
    stepF: { Ls: -14, Le: 8, Rs: 14, Re: 8, lean: 0.1, headTilt: 0, headTurn: 0.2, crouch: 0.03 },
    reach: { Ls: -10, Le: 6, Rs: 78, Re: -8, lean: 0.1, headTilt: 0, headTurn: 0.35, crouch: 0.02 },
    reachPress: { Ls: -10, Le: 6, Rs: 88, Re: 0, lean: 0.22, headTilt: 0, headTurn: 0.4, crouch: 0.04 },
    reachBack: { Ls: -88, Le: 2, Rs: 8, Re: 5, lean: 0.08, headTilt: 0, headTurn: -0.4, crouch: 0.02 },
    giveCore: { Ls: -70, Le: -40, Rs: 8, Re: 5, lean: 0.02, headTilt: 0, headTurn: -0.5, crouch: 0.04 },
    stumble: { Ls: -42, Le: -22, Rs: 42, Re: 22, lean: -0.22, headTilt: -0.1, headTurn: 0, crouch: 0.08 },
    push: { Ls: 74, Le: -4, Rs: 88, Re: -2, lean: 0.3, headTilt: -0.06, headTurn: 0.3, crouch: 0.14 },
    unmask: { Ls: 148, Le: -46, Rs: 162, Re: -50, lean: -0.02, headTilt: 0.1, headTurn: 0, crouch: 0.03 },
    lookR: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0, headTilt: 0, headTurn: 1, crouch: 0 },
    lookL: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0, headTilt: 0, headTurn: -1, crouch: 0 },
    nod: { Ls: -8, Le: 5, Rs: 92, Re: -12, lean: 0.05, headTilt: 0.22, headTurn: 0.4, crouch: 0.02 },
    brace: { Ls: 42, Le: -82, Rs: 52, Re: -88, lean: 0.16, headTilt: 0.14, headTurn: 0.3, crouch: 0.24 },
    cover: { Ls: 122, Le: -52, Rs: 132, Re: -56, lean: 0.06, headTilt: 0.3, headTurn: 0, crouch: 0.18 },
    cower: { Ls: 40, Le: -95, Rs: 55, Re: -100, lean: 0.2, headTilt: 0.28, headTurn: -0.2, crouch: 0.38 },
    kneel: { Ls: -12, Le: 6, Rs: 16, Re: 6, lean: 0.12, headTilt: 0.3, headTurn: -0.3, crouch: 0.55 },
    node: { Ls: -8, Le: 5, Rs: 8, Re: 5, lean: 0.03, headTilt: 0.18, headTurn: -0.3, crouch: 0.05 },
    raiseWatch: { Ls: -10, Le: 6, Rs: 62, Re: -108, lean: 0.06, headTilt: 0.06, headTurn: 0.25, crouch: 0.03 },
    trace: { Ls: -12, Le: 8, Rs: 66, Re: -36, lean: 0.14, headTilt: 0.1, headTurn: 0.1, crouch: 0.05 },
    collect: { Ls: -82, Le: 4, Rs: 8, Re: 5, lean: 0.06, headTilt: 0, headTurn: -0.5, crouch: 0.03 },
  };
  const POSE_KEYS = Object.keys(POSES.idle);

  function kfVal(kfs, t, base) {
    if (kfs == null) return base;
    if (typeof kfs === 'number') return kfs;
    if (!kfs.length) return base;
    if (t <= kfs[0][0]) return kfs[0][1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const p = easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
        return lerp(a[1], b[1], p);
      }
    }
    return kfs[kfs.length - 1][1];
  }
  function poseAt(kfs, t) {
    const P = POSES;
    if (!kfs || !kfs.length) return { ...P.idle };
    if (t <= kfs[0][0]) return { ...P[kfs[0][1]], ...(kfs[0][2] || {}) };
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const p = easeIO(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
        const pa = { ...P[a[1]], ...(a[2] || {}) }, pb = { ...P[b[1]], ...(b[2] || {}) };
        const o = {};
        for (const k of POSE_KEYS) o[k] = lerp(pa[k] != null ? pa[k] : P.idle[k], pb[k] != null ? pb[k] : P.idle[k], p);
        for (const k of Object.keys({ ...(a[2] || {}), ...(b[2] || {}) })) o[k] = lerp((a[2] || {})[k] ?? o[k], (b[2] || {})[k] ?? o[k], p);
        return o;
      }
    }
    const l = kfs[kfs.length - 1];
    return { ...P[l[1]], ...(l[2] || {}) };
  }

  const PALS = {
    survivor: { coat: '#4c4a3a', coatD: '#36342a', skin: '#d3ac8b', head: '#d3ac8b', hair: '#2a2620', eye: '#141210', name: 'survivor' },
    rival: { coat: '#5c3a34', coatD: '#42281f', skin: '#cba483', head: '#cba483', hair: '#241d18', eye: '#141210', name: 'rival' },
    conductor: { coat: '#222e44', coatD: '#18202f', skin: '#171c24', head: '#161b23', hair: '#2a3a55', eye: '#ded6b4', name: 'conductor' },
    captain: { coat: '#0f1216', coatD: '#0a0c10', skin: '#0c0e12', head: '#0b0d11', hair: '#000000', eye: '#ff5040', name: 'captain' },
  };

  function drawChar(ctx, st, pal, t, seed, dustP) {
    const x = st.x, y = st.y, s = st.s || 1;
    let alpha = st.visible != null ? st.visible : 1;
    if (alpha <= 0.01) return null;
    if (dustP != null && dustP > 0) alpha *= clamp(1 - dustP * 1.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(st.lean || 0);
    const cr = 1 - 0.45 * (st.crouch || 0);
    const hipY = -95 * s * lerp(cr, 1, 0.3), neckY = -192 * s * cr, headY = -224 * s * cr;
    const spread = (st.legSpread || 24) * s;
    // legs
    ctx.strokeStyle = pal.coatD; ctx.lineCap = 'round'; ctx.lineWidth = 17 * s;
    ctx.beginPath(); ctx.moveTo(-8 * s, hipY); ctx.lineTo(-spread, 0); ctx.moveTo(8 * s, hipY); ctx.lineTo(spread, 0); ctx.stroke();
    // torso
    ctx.strokeStyle = pal.coat; ctx.lineWidth = 42 * s;
    ctx.beginPath(); ctx.moveTo(0, hipY + 6 * s); ctx.lineTo(0, neckY); ctx.stroke();
    // coat tail
    ctx.strokeStyle = pal.coatD; ctx.lineWidth = 46 * s;
    ctx.beginPath(); ctx.moveTo(0, hipY + 4 * s); ctx.lineTo(0, hipY - 18 * s); ctx.stroke();
    // arms
    const sh = 21 * s;
    function limb(sx, sy, a1, a2) {
      const A1 = a1 * RAD, A2 = (a1 + a2) * RAD, l1 = 46 * s, l2 = 44 * s;
      const ex = sx + Math.sin(A1) * l1, ey = sy + Math.cos(A1) * l1;
      const hx = ex + Math.sin(A2) * l2, hy = ey + Math.cos(A2) * l2;
      ctx.strokeStyle = pal.coat; ctx.lineWidth = 14 * s; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = pal.skin; ctx.beginPath(); ctx.arc(hx, hy, 8.5 * s, 0, TAU); ctx.fill();
      return [hx, hy];
    }
    const handL = limb(-sh, neckY + 12 * s, st.Ls, st.Le);
    const handR = limb(sh, neckY + 12 * s, st.Rs, st.Re);
    // head
    ctx.save();
    ctx.translate(st.headTurn * 7 * s, headY);
    ctx.rotate((st.headTilt || 0) * 0.7);
    ctx.fillStyle = pal.head; ctx.beginPath(); ctx.arc(0, 0, 25 * s, 0, TAU); ctx.fill();
    if (pal.name === 'conductor') {
      ctx.fillStyle = pal.hair; ctx.beginPath(); ctx.arc(0, -7 * s, 26 * s, Math.PI, 0); ctx.fill(); // cap dome
      ctx.fillRect(-27 * s, -8 * s, 54 * s, 6 * s); // band
      ctx.fillRect(-14 * s, -9 * s, 46 * s, 5 * s); // brim
      ctx.fillStyle = '#c9a24b'; ctx.fillRect(-27 * s, -3 * s, 54 * s, 2.4 * s);
    } else if (pal.name === 'captain') {
      ctx.fillStyle = '#050608'; ctx.beginPath(); ctx.ellipse(0, -14 * s, 34 * s, 8 * s, 0, 0, TAU); ctx.fill();
      ctx.fillRect(-16 * s, -46 * s, 32 * s, 33 * s);
    } else {
      ctx.fillStyle = pal.hair; ctx.beginPath(); ctx.arc(0, -6 * s, 25.5 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    }
    const eoff = (st.headTurn || 0) * 5 * s;
    if (pal.name === 'conductor' || pal.name === 'captain') {
      ctx.fillStyle = pal.eye;
      ctx.globalAlpha = alpha * (0.75 + 0.25 * Math.sin(t * 2.2 + seed));
      ctx.beginPath(); ctx.arc(-8 * s + eoff, 0, 2.6 * s, 0, TAU); ctx.arc(8 * s + eoff, 0, 2.6 * s, 0, TAU); ctx.fill();
      ctx.globalAlpha = alpha;
    } else {
      ctx.fillStyle = pal.eye;
      ctx.beginPath(); ctx.arc(-8 * s + eoff, 0, 2.2 * s, 0, TAU); ctx.arc(8 * s + eoff, 0, 2.2 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = pal.eye; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.moveTo(-4 * s + eoff, 12 * s); ctx.lineTo(4 * s + eoff, 12 * s); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return {
      handL: [x + handL[0], y + handL[1]], handR: [x + handR[0], y + handR[1]],
      head: [x + st.headTurn * 7 * s, y + headY], cx: x, alpha,
    };
  }

  function drawScene(ctx, t, cfg, R) {
    // ceiling
    ctx.fillStyle = '#101318';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, FTY); ctx.lineTo(BX1, BY0); ctx.lineTo(BX0, BY0); ctx.lineTo(0, FTY); ctx.fill();
    // floor
    ctx.fillStyle = '#1c2026';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(BX1, BY1); ctx.lineTo(BX0, BY1); ctx.fill();
    // walls
    ctx.fillStyle = '#171b21';
    ctx.beginPath(); ctx.moveTo(0, FTY); ctx.lineTo(BX0, BY0); ctx.lineTo(BX0, BY1); ctx.lineTo(0, FBY); ctx.fill();
    ctx.fillStyle = '#14181d';
    ctx.beginPath(); ctx.moveTo(W, FTY); ctx.lineTo(BX1, BY0); ctx.lineTo(BX1, BY1); ctx.lineTo(W, FBY); ctx.fill();
    // floor tiles: rays
    ctx.strokeStyle = 'rgba(60,68,80,0.5)'; ctx.lineWidth = 1.5;
    for (let i = -2; i <= 8; i++) {
      const bx = 190 + i * 130 - 65;
      ctx.beginPath(); ctx.moveTo(lerp(360, bx, (BY1 - 600) / (H - 600)), BY1);
      ctx.lineTo(bx + (bx - 360) * 1.6, H); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,68,80,0.55)';
    for (const y of [782, 826, 890, 980, 1110, 1250]) {
      const hw = floorHW(y);
      ctx.beginPath(); ctx.moveTo(360 - hw, y); ctx.lineTo(360 + hw, y); ctx.stroke();
    }
    // red safety line
    const ry = 915, rhw = floorHW(ry);
    ctx.save();
    ctx.fillStyle = 'rgba(224,52,52,0.85)';
    ctx.shadowColor = '#e03030'; ctx.shadowBlur = 14;
    ctx.fillRect(360 - rhw, ry, rhw * 2, 9);
    ctx.restore();
    // seats (back wall benches)
    ctx.fillStyle = '#10141a';
    for (const sx of [215, 425]) {
      ctx.beginPath(); ctx.roundRect(sx, 660, 95, 95, 8); ctx.fill();
      ctx.fillStyle = '#181d24'; ctx.fillRect(sx + 4, 660, 87, 10); ctx.fillStyle = '#10141a';
    }
    // windows (left wall)
    const winFs = [[0.16, 0.42], [0.56, 0.82]];
    for (const [f0, f1] of winFs) {
      const q = [wallPt('L', f0, 0.2), wallPt('L', f1, 0.2), wallPt('L', f1, 0.58), wallPt('L', f0, 0.58)];
      poly(ctx, q, '#04060a');
      ctx.strokeStyle = '#2c333d'; ctx.lineWidth = 4; strokePoly(ctx, q);
      // passing light streak
      const sp = ((t * 0.35 + f0) % 1);
      const [ax, ay] = wallPt('L', lerp(f0, f1, sp), 0.24), [bx2, by2] = wallPt('L', lerp(f0, f1, sp), 0.55);
      ctx.strokeStyle = 'rgba(180,190,210,0.18)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx2, by2); ctx.stroke();
      // other train (Day 9)
      const ot = R.params.otherTrain || 0;
      if (ot > 0.01) {
        ctx.save(); ctx.globalAlpha = ot;
        poly(ctx, q, '#0a0d12');
        const [w0x, w0y] = wallPt('L', lerp(f0, f1, 0.2), 0.28), [w1x, w1y] = wallPt('L', lerp(f0, f1, 0.8), 0.28);
        const h0 = wallPt('L', lerp(f0, f1, 0.2), 0.52), h1 = wallPt('L', lerp(f0, f1, 0.8), 0.52);
        ctx.fillStyle = '#3d4654';
        ctx.beginPath(); ctx.moveTo(w0x, w0y); ctx.lineTo(w1x, w1y); ctx.lineTo(h1[0], h1[1]); ctx.lineTo(h0[0], h0[1]); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e8d9a0';
        const mw = [wallPt('L', lerp(f0, f1, 0.32), 0.34), wallPt('L', lerp(f0, f1, 0.44), 0.34), wallPt('L', lerp(f0, f1, 0.44), 0.46), wallPt('L', lerp(f0, f1, 0.32), 0.46)];
        const mw2 = [wallPt('L', lerp(f0, f1, 0.56), 0.34), wallPt('L', lerp(f0, f1, 0.68), 0.34), wallPt('L', lerp(f0, f1, 0.68), 0.46), wallPt('L', lerp(f0, f1, 0.56), 0.46)];
        poly(ctx, mw, 'rgba(232,217,160,0.9)'); poly(ctx, mw2, 'rgba(232,217,160,0.9)');
        const [fx2, fy2] = wallPt('L', lerp(f0, f1, 0.38), 0.42);
        ctx.fillStyle = '#0b0d11'; ctx.beginPath(); ctx.arc(fx2, fy2, 5, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    // door (right wall)
    const dq = [wallPt('R', 0.18, 0.06), wallPt('R', 0.62, 0.06), wallPt('R', 0.62, 0.97), wallPt('R', 0.18, 0.97)];
    const dl = R.params.doorLight || 0;
    poly(ctx, dq, dl > 0.02 ? blend('#262c34', '#ffe9b8', dl * 0.85) : '#262c34');
    ctx.strokeStyle = '#3d4550'; ctx.lineWidth = 5; strokePoly(ctx, dq);
    const dqw = [wallPt('R', 0.32, 0.3), wallPt('R', 0.48, 0.3), wallPt('R', 0.48, 0.52), wallPt('R', 0.32, 0.52)];
    poly(ctx, dqw, dl > 0.02 ? `rgba(255,236,180,${0.25 + dl * 0.75})` : 'rgba(10,14,20,0.9)');
    ctx.fillStyle = '#565f6b';
    const [hx, hy] = wallPt('R', 0.26, 0.55);
    ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2e353d';
    for (const f of [0.2, 0.4, 0.6]) for (const v of [0.12, 0.9]) {
      const [rx, ryy] = wallPt('R', f, v); ctx.beginPath(); ctx.arc(rx, ryy, 2.4, 0, TAU); ctx.fill();
    }
    if (dl > 0.02) {
      ctx.save(); ctx.globalAlpha = dl * 0.5;
      const g = ctx.createRadialGradient(hx + 60, hy + 220, 10, hx + 60, hy + 220, 320);
      g.addColorStop(0, 'rgba(255,230,170,0.8)'); g.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 600, W, H - 600); ctx.restore();
    }
    // ceiling light bar
    const flick = R.flick;
    ctx.save();
    ctx.globalAlpha = clamp(0.55 + 0.45 * flick, 0, 1);
    ctx.fillStyle = '#fff6da';
    ctx.shadowColor = '#ffefb0'; ctx.shadowBlur = 40 * (0.5 + flick * 0.5);
    ctx.beginPath(); ctx.moveTo(316, 298); ctx.lineTo(404, 298); ctx.lineTo(452, 136); ctx.lineTo(268, 136); ctx.closePath(); ctx.fill();
    ctx.restore();
    // map panel (Day 12)
    const mp = R.params.map || 0;
    if (mp > 0.01) {
      ctx.save(); ctx.globalAlpha = mp;
      ctx.fillStyle = '#0d1117'; ctx.strokeStyle = '#3a4350'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(232, 372, 256, 240, 6); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d9a23c'; ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.ellipse(360, 492, 92, 62, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#d9a23c';
      ctx.beginPath(); ctx.arc(360, 430, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a94a3'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
      ctx.fillText('LINE  ∞', 360, 585);
      ctx.restore();
    }
    // ghosts (Day 7)
    const gp = R.params.ghosts || 0;
    if (gp > 0.01) {
      const rnd = mulberry32(77);
      ctx.save(); ctx.fillStyle = '#07090d';
      for (let i = 0; i < 7; i++) {
        const gx = 210 + rnd() * 300, gy = 640 + rnd() * 90, gr = 12 + rnd() * 5;
        ctx.globalAlpha = gp * (0.55 + 0.45 * Math.sin(t * 1.7 + i * 2.1));
        ctx.beginPath(); ctx.arc(gx, gy, gr, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(gx, gy + gr * 1.9, gr * 2.1, gr * 1.5, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  function poly(ctx, pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function strokePoly(ctx, pts) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.stroke();
  }
  function blend(a, b, p) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(lerp(pa >> 16, pb >> 16, p)), g = Math.round(lerp(pa >> 8 & 255, pb >> 8 & 255, p)), bl = Math.round(lerp(pa & 255, pb & 255, p));
    return `rgb(${r},${g},${bl})`;
  }
  function hexA(hex, a) {
    const p = parseInt(hex.slice(1), 16);
    return `rgba(${p >> 16},${p >> 8 & 255},${p & 255},${a})`;
  }

  // ── main frame renderer ───────────────────────────────
  function renderFrame(ctx, t, cfg) {
    const rnd = mulberry32(Math.floor(t * 30) * 911 + cfg.num);
    const R = { flick: 0.75 + 0.25 * Math.sin(t * 9.3) * Math.sin(t * 3.1), params: {}, rnd };
    for (const k of ['otherTrain', 'map', 'ghosts', 'doorLight', 'watch'])
      R.params[k] = cfg[k] ? kfVal(cfg[k], t, 0) : 0;
    R.flick *= 1 - 0.5 * (cfg.strobe ? kfVal(cfg.strobe, t, 0) * (0.5 + 0.5 * Math.sin(t * 26)) : 0);

    // fx state
    let applyBrightPost = null;
    let shake = 0, flash = 0, dustP = null, brightF = 0;
    for (const f of cfg.fx || []) {
      const [t0, t1, type, prm] = f;
      const end = typeof t1 === 'number' && t1 > 3.6 && t1 > t0 ? t1 : t0 + t1;
      if (t < t0 || t > end) continue;
      const p = clamp((t - t0) / Math.max(1e-6, end - t0), 0, 1);
      if (type === 'shake') shake = Math.max(shake, (prm.amp || 8) * (1 - p));
      if (type === 'flash') flash = Math.max(flash, (prm && prm.a || 1) * (1 - p));
      if (type === 'dust') dustP = p;
      if (type === 'bright') brightF = Math.max(brightF, Math.sqrt(p) * (prm && prm.a || 0.62));
    }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#08090c'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.4);
    drawScene(ctx, t, cfg, R);
    // characters: draw order back→front
    const order = ['captain', 'conductor', 'rival', 'survivor'];
    let watchHand = null, survHands = null;
    const charStates = {};
    for (const name of order) {
      const c = cfg.chars[name];
      if (!c) continue;
      const base = { x: c.x, y: c.y || 1085, s: name === 'captain' ? 1.22 : 1, visible: 1 };
      const pose = poseAt(c.kfs, t);
      const st = { ...base, ...pose, visible: kfVal(c.visible, t, 1) };
      charStates[name] = st;
      const info = drawChar(ctx, st, PALS[name], t, cfg.num * 13.7, name === 'conductor' ? dustP : null);
      if (name === 'survivor' && info) survHands = info;
      if (name === 'conductor' && dustP != null) drawDust(ctx, st, t, dustP);
    }
    // watch prop
    if (R.params.watch > 0.01 && survHands && charStates.survivor.visible > 0.05) {
      const [wx, wy] = charStates.survivor.Rs > 40 ? survHands.handR : survHands.handL;
      ctx.save(); ctx.globalAlpha = R.params.watch * charStates.survivor.visible;
      ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(wx, wy, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f2ecd8'; ctx.beginPath(); ctx.arc(wx, wy, 11, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
      const a = (t % 1) * TAU - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * 8, wy + Math.sin(a) * 8); ctx.stroke();
      ctx.restore();
    }
    // sparks
    for (const f of cfg.fx || []) {
      if (f[2] !== 'sparks') continue;
      const age = t - f[0];
      if (age < 0 || age > 0.45) continue;
      const rr = mulberry32(Math.floor(f[0] * 100));
      for (let i = 0; i < 26; i++) {
        const a = rr() * TAU, sp = 180 + rr() * 420, d = sp * age;
        const px = 545 + Math.cos(a) * d * 0.7, py = 850 + Math.sin(a) * d;
        ctx.fillStyle = `rgba(255,${190 + rr() * 60 | 0},110,${1 - age / 0.45})`;
        ctx.fillRect(px, py, 2.6, 2.6);
      }
    }
    ctx.restore();

    // overlays
    const strobe = cfg.strobe ? kfVal(cfg.strobe, t, 0) : 0;
    if (strobe > 0.01) {
      ctx.fillStyle = `rgba(0,0,0,${strobe * (0.5 + 0.5 * Math.sin(t * 26)) * 0.6})`;
      ctx.fillRect(0, 0, W, H);
    }
    const applyBright = () => { if (brightF > 0.01) { ctx.fillStyle = `rgba(255,250,235,${clamp(brightF, 0, 0.85)})`; ctx.fillRect(0, 0, W, H); } };
    applyBrightPost = applyBright;
    if (flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    // vignette
    const hb = hasFx(cfg, 'heartbeatFx') ? 0.12 + 0.12 * Math.max(0, Math.sin(t * 3.4)) : 0;
    const vg = ctx.createRadialGradient(W / 2, 560, 260, W / 2, 640, 900);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.55 + hb})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // grain
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let i = 0; i < 130; i++) ctx.fillRect(rnd() * W, rnd() * H, 1.6, 1.6);

    drawHUD(ctx, t, cfg, R);
    drawTitle(ctx, t, cfg);
    for (const r of cfg.rules || []) drawRule(ctx, t, r, cfg);
    if (cfg.choice) drawChoice(ctx, t, cfg.choice);
    if (applyBrightPost) applyBrightPost();
    if (cfg.endCard && t >= cfg.endCard.t) {
      const p = clamp((t - cfg.endCard.t) / 0.6, 0, 1);
      ctx.save(); ctx.globalAlpha = p;
      ctx.fillStyle = '#e8e4d8'; ctx.font = 'bold 40px Arial'; ctx.textAlign = 'center';
      ctx.fillText(cfg.endCard.txt, W / 2, 880);
      ctx.font = '24px Arial'; ctx.fillStyle = '#d93434';
      ctx.fillText('THE 4:17 TRAIN', W / 2, 925);
      ctx.restore();
    }
  }

  function hasFx(cfg, type) { return (cfg.fx || []).some(f => f[2] === type); }

  function drawHUD(ctx, t, cfg, R) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#c8c2b2'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'left';
    ctx.fillText('T H E   4 : 1 7   T R A I N', 36, 64);
    ctx.textAlign = 'right'; ctx.fillStyle = '#d93434';
    ctx.fillText(cfg.title, W - 36, 64);
    ctx.globalAlpha = 1;
    // timer
    const secs = interpTimer(cfg.timer, t);
    const broken = isBroken(cfg, t);
    const glitch = fxParam(cfg, 'glitch', t);
    ctx.textAlign = 'center';
    let txt, scale = 1, ox = 0, col = '#ece7d8';
    if (broken) { col = '#ff3b30'; }
    txt = fmtTimer(secs, broken, R.rnd, cfg);
    if (glitch > 0.01) { scale = 1 + 0.5 * glitch * (0.5 + 0.5 * Math.sin(t * 42)); ox = (R.rnd() - 0.5) * 14 * glitch; }
    ctx.save();
    ctx.translate(W / 2 + ox, 168); ctx.scale(scale, scale);
    ctx.font = 'bold 88px Arial';
    if (broken) {
      ctx.fillStyle = 'rgba(255,59,48,0.25)';
      ctx.fillText(txt, (R.rnd() - 0.5) * 8, (R.rnd() - 0.5) * 6);
    }
    ctx.fillStyle = col;
    ctx.shadowColor = broken ? '#ff3b30' : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = broken ? 26 : 8;
    ctx.fillText(txt, 0, 0);
    ctx.restore();
    ctx.restore();
  }
  function interpTimer(timer, t) {
    if (!timer) return 0;
    if (t <= timer[0][0]) return timer[0][1];
    for (let i = 0; i < timer.length - 1; i++) {
      const a = timer[i], b = timer[i + 1];
      if (t >= a[0] && t <= b[0]) return lerp(a[1], b[1], easeIO((t - a[0]) / (b[0] - a[0])));
    }
    return timer[timer.length - 1][1];
  }
  function isBroken(cfg, t) {
    for (const f of cfg.fx || []) if (f[2] === 'timerBroken' && t >= f[0] && t <= f[0] + f[1]) return true;
    return false;
  }
  function fmtTimer(secs, broken, rnd, cfg) {
    if (broken) {
      const r = rnd();
      return r < 0.12 ? 'E:R:17' : r < 0.2 ? '--:--' : '00:00';
    }
    if (cfg.num === 15) return '99:99';
    const s = Math.max(0, Math.round(secs));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function fxParam(cfg, type, t) {
    for (const f of cfg.fx || []) if (f[2] === type && t >= f[0] && t <= f[0] + f[1]) return clamp((t - f[0]) / f[1], 0, 1);
    return 0;
  }

  function drawTitle(ctx, t, cfg) {
    const inP = clamp(t / 0.35, 0, 1), outP = clamp((t - 2.6) / 0.9, 0, 1);
    const a = inP * (1 - outP);
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(4,5,8,0.88)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d93434'; ctx.font = 'bold 22px Arial';
    ctx.fillText('T H E   4 : 1 7   T R A I N', W / 2, 480);
    ctx.fillStyle = '#ece7d8'; ctx.font = 'bold 108px Arial';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 20;
    ctx.fillText(cfg.title, W / 2, 610);
    ctx.font = 'bold 34px Arial'; ctx.fillStyle = '#b9b3a2'; ctx.shadowBlur = 0;
    ctx.fillText(cfg.ep, W / 2, 682);
    ctx.font = '18px Arial'; ctx.fillStyle = '#777168';
    ctx.fillText('SURVIVE THE LOOP', W / 2, 760);
    ctx.restore();
  }

  function drawRule(ctx, t, r, cfg) {
    const tin = clamp((t - r.t) / 0.45, 0, 1), tout = clamp((t - (r.t + 4.4)) / 0.55, 0, 1);
    const a = easeO(tin) * (1 - tout);
    if (a <= 0.01) return;
    const slide = (1 - easeO(tin)) * -90;
    const noRules = cfg.noRules;
    ctx.save();
    ctx.globalAlpha = a;
    const y = 880;
    ctx.fillStyle = noRules ? 'rgba(10,4,5,0.82)' : 'rgba(5,7,10,0.82)';
    ctx.fillRect(0, y - 58, W, 96);
    ctx.fillStyle = noRules ? '#ff3b30' : '#d93434';
    ctx.fillRect(0, y - 58, 7, 96);
    if (noRules && Math.floor(t * 30) % 7 === 0) ctx.translate((t * 931 % 7) - 3, 0);
    ctx.font = 'bold 30px Arial'; ctx.textAlign = 'left';
    const n = Math.floor((t - r.t) / 0.028);
    ctx.fillStyle = noRules ? '#ff6a5e' : '#ece7d8';
    ctx.fillText(r.txt.slice(0, n), 36 + slide, y + 2);
    ctx.restore();
  }

  function drawChoice(ctx, t, c) {
    const p = clamp((t - c.t) / 0.55, 0, 1);
    if (p <= 0) return;
    const e = easeO(p);
    ctx.save();
    ctx.globalAlpha = e * 0.62; ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = e;
    const py = 470 + (1 - e) * 40;
    ctx.strokeStyle = '#d93434'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(5,7,11,0.94)';
    ctx.beginPath(); ctx.roundRect(70, py, W - 140, 300, 10); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d93434'; ctx.font = 'bold 21px Arial';
    ctx.fillText('M A K E   Y O U R   C H O I C E', W / 2, py + 52);
    ctx.font = 'bold 33px Arial';
    const blink = Math.sin(t * 5) > 0 ? '▌' : ' ';
    ctx.fillStyle = '#ece7d8';
    ctx.fillText('A:  ' + c.a + blink, W / 2, py + 140);
    ctx.fillStyle = '#ece7d8';
    ctx.fillText('B:  ' + c.b, W / 2, py + 218);
    ctx.restore();
  }

  function drawDust(ctx, st, t, p) {
    const rnd = mulberry32(Math.floor(t * 30) * 31 + 7);
    ctx.save();
    const bx = st.x, by = st.y - 120;
    for (let i = 0; i < 70; i++) {
      const ox = (rnd() - 0.5) * 90, oy = -rnd() * 230;
      const d = p * (180 + rnd() * 320);
      ctx.fillStyle = `rgba(210,190,150,${0.5 * (1 - p)})`;
      ctx.fillRect(bx + ox + (rnd() - 0.3) * d, by + oy - d * 0.7, 3.2, 3.2);
    }
    ctx.restore();
  }

  // exports
  const API = { renderFrame, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') {
    window.__417 = API;
    const cfg = window.__DAY__;
    const cv = document.getElementById('c');
    const ctx = cv.getContext('2d');
    if (window.__RENDER__) {
      window.__renderFrame = t => renderFrame(ctx, t, cfg);
      window.__READY = true;
    } else {
      let t0 = null, playing = false, raf = null;
      const audio = window.__417audio;
      const drawNow = t => renderFrame(ctx, t % 24, cfg);
      function loop(ts) {
        if (t0 == null) t0 = ts;
        const t = (ts - t0) / 1000;
        drawNow(t);
        if (t > 24) { t0 = ts; if (audio) audio.restart(cfg); }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      const btn = document.getElementById('btn');
      btn.addEventListener('click', () => {
        if (!audio) return;
        if (audio.playing) { audio.stop(); btn.textContent = '▶ PLAY AUDIO'; }
        else { audio.start(cfg); btn.textContent = '⏹ STOP AUDIO'; }
      });
      window.__417pause = () => cancelAnimationFrame(raf);
    }
  }
})();
