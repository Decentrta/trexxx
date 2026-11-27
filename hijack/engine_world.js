
  // ── hijack palettes ─────────────────────────────────────────────────────
  PAL.arthur = { line: '#c9cdc4', face: 'white', shadow: '#0b0d10', blur: 14 };
  PAL.manager = { line: '#aeb4ba', face: 'white', shadow: '#0b0d10', blur: 14 };

  function kfStep(kfs, t, base) {
    if (kfs == null) return base;
    let v = kfs[0][1];
    for (const k of kfs) { if (t >= k[0]) v = k[1]; else break; }
    return v;
  }

  // ── monitor content ────────────────────────────────────────────────────
  function drawMovie(ctx, sx, sy, w, h, t) {
    const fm = mulberry32(Math.floor(t * 24) * 911 + 5);
    const fl = 0.82 + fm() * 0.18;
    ctx.save();
    ctx.globalAlpha = fl;
    const g = ctx.createLinearGradient(0, sy, 0, sy + h);
    g.addColorStop(0, '#9aa0a8'); g.addColorStop(0.55, '#5a5e66'); g.addColorStop(1, '#17181c');
    ctx.fillStyle = g; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = '#d8dbe0';
    ctx.beginPath(); ctx.arc(sx + w * 0.78, sy + h * 0.2, h * 0.075, 0, TAU); ctx.fill();
    ctx.fillStyle = '#101114';
    const drift = (t * 26) % (w * 0.7);
    for (let i = -1; i < 3; i++) {
      const px = sx + w * 0.1 + i * w * 0.24 + drift * 0.35;
      ctx.fillRect(px, sy + h * 0.3, Math.max(1.5, w * 0.008), h * 0.4);
      ctx.fillRect(px - w * 0.03, sy + h * 0.34, w * 0.068, h * 0.012);
    }
    const tx0 = sx - w * 0.2 + ((t * 34) % (w * 1.6));
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(tx0, sy + h * 0.56, w * 0.85, h * 0.2);
    ctx.fillStyle = 'rgba(235,230,205,0.85)';
    for (let i = 0; i < 6; i++) ctx.fillRect(tx0 + w * 0.05 + i * w * 0.13, sy + h * 0.6, w * 0.07, h * 0.09);
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(sx, sy + h * 0.76, w, h * 0.24);
    ctx.fillStyle = 'rgba(230,230,225,0.85)';
    ctx.font = `bold ${Math.max(9, h * 0.06)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText('REEL 4 — NIGHT PASSAGE', sx + w * 0.04, sy + h * 0.92);
    ctx.textAlign = 'right';
    ctx.fillText(`02:${String(10 + Math.floor(t) % 50).padStart(2, '0')}`, sx + w * 0.97, sy + h * 0.09);
    for (let i = 0; i < 3; i++) {
      const gx = sx + fm() * w;
      ctx.strokeStyle = 'rgba(240,240,240,0.2)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx, sy); ctx.lineTo(gx + (fm() - 0.5) * 6, sy + h); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,240,240,0.1)';
    for (let i = 0; i < (w * h) / 900; i++) ctx.fillRect(sx + fm() * w, sy + fm() * h, 1.6, 1.6);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let yy = sy; yy < sy + h; yy += 4) ctx.fillRect(sx, yy, w, 1.6);
    ctx.restore();
  }

  function drawStatic(ctx, sx, sy, w, h, t, amp) {
    const sm = mulberry32(Math.floor(t * 60) * 7717 + 13);
    ctx.fillStyle = '#0a0b0d'; ctx.fillRect(sx, sy, w, h);
    const a = amp == null ? 1 : amp;
    for (let i = 0; i < (w * h) / 48 * a; i++) {
      const v = Math.floor(sm() * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(sx + sm() * w, sy + sm() * h, 2.6, 2.2);
    }
    const band = sy + ((t * 240) % (h + 80)) - 40;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(sx, band, w, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let yy = sy; yy < sy + h; yy += 3.4) ctx.fillRect(sx, yy, w, 1.2);
  }

  function drawHijacker(ctx, sx, sy, w, h, t, R) {
    const jm = mulberry32(Math.floor(t * 30) * 331 + 29);
    const jx = (jm() - 0.5) * 5, jy = (jm() - 0.5) * 4;
    ctx.fillStyle = '#050608'; ctx.fillRect(sx, sy, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, w, h); ctx.clip();
    const cx2 = sx + w * 0.5 + jx, cy2 = sy + h * 0.42 + jy;
    const sc = h / 210;
    const tilt = Math.sin(t * 0.9) * 0.1 + (jm() - 0.5) * 0.04;
    ctx.save();
    ctx.translate(cx2, cy2); ctx.rotate(tilt);
    ctx.fillStyle = '#0d0e11';
    ctx.strokeStyle = '#1d2026'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30 * sc, 6 * sc);
    ctx.quadraticCurveTo(-38 * sc, 70 * sc, -26 * sc, 130 * sc);
    ctx.lineTo(26 * sc, 130 * sc);
    ctx.quadraticCurveTo(38 * sc, 70 * sc, 30 * sc, 6 * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#101218'; ctx.lineWidth = 9 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28 * sc, 16 * sc); ctx.lineTo(-44 * sc, 78 * sc); ctx.lineTo(-40 * sc, 128 * sc); ctx.stroke();
    const up = easeIO(clamp(R.hijArm, 0, 1));
    const ex = 28 + up * 26, ey = 16 - up * 66;
    ctx.beginPath(); ctx.moveTo(28 * sc, 16 * sc); ctx.lineTo(ex * sc, ey * sc); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex * sc, ey * sc); ctx.lineTo((ex + 6) * sc, (ey - 40) * sc); ctx.stroke();
    if (up > 0.5) {
      ctx.fillStyle = '#08090b';
      ctx.fillRect((ex + 2) * sc, (ey - 58) * sc, 11 * sc, 22 * sc);
      ctx.fillStyle = '#a32727';
      ctx.fillRect((ex + 4) * sc, (ey - 54) * sc, 7 * sc, 4 * sc);
    }
    ctx.save();
    ctx.translate(0, -26 * sc); ctx.rotate(Math.sin(t * 0.7) * 0.06);
    ctx.fillStyle = '#ddd8cc';
    ctx.strokeStyle = '#0a0b0d'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 24 * sc, 30 * sc, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#060708';
    ctx.beginPath(); ctx.ellipse(-9 * sc, -6 * sc, 5.5 * sc, 9 * sc, 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9 * sc, -6 * sc, 5.5 * sc, 9 * sc, -0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#060708'; ctx.lineWidth = 3.5 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16 * sc, 10 * sc); ctx.quadraticCurveTo(0, 24 * sc, 16 * sc, 10 * sc); ctx.stroke();
    ctx.lineWidth = 1.6 * sc;
    ctx.beginPath(); ctx.moveTo(-16 * sc, 10 * sc); ctx.lineTo(-19 * sc, 5 * sc); ctx.moveTo(16 * sc, 10 * sc); ctx.lineTo(19 * sc, 5 * sc); ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let yy = sy; yy < sy + h; yy += 3.6) ctx.fillRect(sx, yy, w, 1.3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(sx, sy, w, h * 0.05); ctx.fillRect(sx, sy + h * 0.95, w, h * 0.05);
    ctx.restore();
  }

  function drawFamily(ctx, sx, sy, w, h, t, R) {
    const gm = mulberry32(Math.floor(t * 24) * 401 + 7);
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, w, h); ctx.clip();
    const roll = R.famToss > 0.02 ? ((R.famToss * (0.4 + gm() * 0.6) * h * 0.6) % h) : 0;
    ctx.fillStyle = '#0c120c'; ctx.fillRect(sx, sy, w, h);
    ctx.save();
    ctx.translate(0, roll);
    ctx.fillStyle = '#141c14'; ctx.fillRect(sx, sy, w, h * 0.68);
    ctx.fillStyle = '#0e130e'; ctx.fillRect(sx, sy + h * 0.68, w, h * 0.32);
    const lg = ctx.createRadialGradient(sx + w * 0.18, sy + h * 0.34, 4, sx + w * 0.18, sy + h * 0.34, h * 0.55);
    lg.addColorStop(0, 'rgba(210,190,130,0.30)'); lg.addColorStop(1, 'rgba(210,190,130,0)');
    ctx.fillStyle = lg; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = '#26221a';
    ctx.fillRect(sx + w * 0.155, sy + h * 0.4, w * 0.02, h * 0.34);
    ctx.beginPath(); ctx.moveTo(sx + w * 0.12, sy + h * 0.4); ctx.lineTo(sx + w * 0.24, sy + h * 0.4); ctx.lineTo(sx + w * 0.21, sy + h * 0.28); ctx.lineTo(sx + w * 0.15, sy + h * 0.28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c241c';
    ctx.fillRect(sx + w * 0.3, sy + h * 0.52, w * 0.52, h * 0.2);
    ctx.fillRect(sx + w * 0.28, sy + h * 0.38, w * 0.05, h * 0.36);
    ctx.fillRect(sx + w * 0.79, sy + h * 0.38, w * 0.05, h * 0.36);
    const br = Math.sin(t * 1.1) * h * 0.008;
    ctx.fillStyle = '#39413a';
    ctx.beginPath(); ctx.ellipse(sx + w * 0.48, sy + h * 0.5 + br, w * 0.055, h * 0.085, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#454e46';
    ctx.beginPath(); ctx.arc(sx + w * 0.53, sy + h * 0.45 + br, w * 0.024, 0, TAU); ctx.fill();
    const br2 = Math.sin(t * 1.35 + 1) * h * 0.007;
    ctx.fillStyle = '#3a4038';
    ctx.beginPath(); ctx.ellipse(sx + w * 0.68, sy + h * 0.55 + br2, w * 0.04, h * 0.06, 0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + w * 0.71, sy + h * 0.5 + br2, w * 0.017, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(180,220,180,0.08)';
    for (let i = 0; i < (w * h) / 260; i++) ctx.fillRect(sx + gm() * w, sy + gm() * h, 2, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
    ctx.restore();
    ctx.fillStyle = 'rgba(220,235,220,0.75)';
    ctx.font = `${Math.max(8, h * 0.055)}px Arial`; ctx.textAlign = 'left';
    const mm = 47 + Math.floor(t / 6.8), hh = 2 + Math.floor(mm / 60);
    ctx.fillText(`LIVING_ROOM_CAM  ${String(hh).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`, sx + w * 0.05, sy + h * 0.1);
    if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = '#c23535'; ctx.beginPath(); ctx.arc(sx + w * 0.94, sy + h * 0.09, h * 0.018, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  function drawRules(ctx, sx, sy, w, h, t) {
    ctx.fillStyle = '#070404'; ctx.fillRect(sx, sy, w, h);
    const rm = mulberry32(Math.floor(t * 30) * 61 + 3);
    ctx.fillStyle = 'rgba(180,40,40,0.05)';
    for (let i = 0; i < (w * h) / 300; i++) ctx.fillRect(sx + rm() * w, sy + rm() * h, 2, 2);
    const rules = ['RULE 1', 'DO NOT CUT THE FEED.', 'RULE 2', 'DO NOT OPEN THE BOOTH DOOR.', 'RULE 3', 'OBEY THE BROADCAST.'];
    const on = [t > 106.5, t > 112.5, t > 118.5];
    ctx.textAlign = 'left';
    const fs = Math.max(9, h * 0.075);
    for (let i = 0; i < 3; i++) {
      if (!on[i]) continue;
      const y = sy + h * (0.26 + i * 0.24);
      const fl = 0.72 + rm() * 0.28;
      ctx.fillStyle = `rgba(217,52,52,${fl})`;
      ctx.font = `bold ${fs * 0.72}px Arial`;
      ctx.fillText(rules[i * 2], sx + w * 0.1, y);
      ctx.fillStyle = `rgba(232,226,214,${fl})`;
      ctx.font = `bold ${fs}px Arial`;
      ctx.fillText(rules[i * 2 + 1], sx + w * 0.1, y + fs * 1.2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
  }

  function drawHallway(ctx, sx, sy, w, h, t, R) {
    ctx.fillStyle = '#050607'; ctx.fillRect(sx, sy, w, h);
    const closer = clamp(R.shadowCloser, 0, 1);
    const depth = 1 - 0.62 * closer;
    const ix0 = sx + w * (0.5 - 0.30 * depth), ix1 = sx + w * (0.5 + 0.30 * depth);
    const iy0 = sy + h * (0.52 - 0.34 * depth), iy1 = sy + h * (0.52 + 0.36 * depth);
    ctx.fillStyle = '#101318';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ix0, iy0); ctx.lineTo(ix0, iy1); ctx.lineTo(sx, sy + h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx + w, sy); ctx.lineTo(ix1, iy0); ctx.lineTo(ix1, iy1); ctx.lineTo(sx + w, sy + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b0d10';
    ctx.beginPath(); ctx.moveTo(ix0, iy0); ctx.lineTo(ix1, iy0); ctx.lineTo(sx + w, sy); ctx.lineTo(sx, sy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#14161a';
    ctx.beginPath(); ctx.moveTo(ix0, iy1); ctx.lineTo(ix1, iy1); ctx.lineTo(sx + w, sy + h); ctx.lineTo(sx, sy + h); ctx.closePath(); ctx.fill();
    const lm = mulberry32(9);
    for (let i = 1; i <= 4; i++) {
      const q = i / 5;
      const lx = sx + w * 0.5, ly = sy + h * (0.52 - 0.34 * depth * (1 - q) - 0.06 * q);
      const lw2 = Math.max(1.5, w * 0.05 * depth * (1 - q) + 3);
      ctx.fillStyle = lm() > 0.15 ? 'rgba(190,200,190,0.5)' : 'rgba(190,200,190,0.12)';
      ctx.fillRect(lx - lw2 / 2, ly, lw2, Math.max(1.2, h * 0.012));
    }
    const shH = h * (0.34 + 0.5 * closer);
    const shW2 = shH * 0.24;
    const sway = Math.sin(t * 0.8) * shW2 * 0.06;
    const fy = sy + h * (0.52 + 0.36 * depth) + (1 - closer) * h * 0.1;
    ctx.save();
    ctx.translate(sx + w * 0.5 + sway, fy);
    ctx.fillStyle = '#04050a';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-shW2 * 0.5, -shH);
    ctx.quadraticCurveTo(-shW2 * 0.62, -shH * 0.55, -shW2 * 0.4, 0);
    ctx.lineTo(shW2 * 0.4, 0);
    ctx.quadraticCurveTo(shW2 * 0.62, -shH * 0.55, shW2 * 0.5, -shH);
    ctx.quadraticCurveTo(0, -shH * 1.08, -shW2 * 0.5, -shH);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#04050a'; ctx.lineWidth = shW2 * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-shW2 * 0.34, -shH * 0.72); ctx.lineTo(-shW2 * 0.52, -shH * 0.18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(shW2 * 0.34, -shH * 0.72); ctx.lineTo(shW2 * 0.52, -shH * 0.18); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(220,225,230,0.7)';
    ctx.font = `${Math.max(8, h * 0.05)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText('CAM 04 — HALLWAY B', sx + w * 0.05, sy + h * 0.09);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
  }

  function drawMorning(ctx, sx, sy, w, h, t) {
    const g = ctx.createLinearGradient(0, sy, 0, sy + h);
    g.addColorStop(0, '#3d5a74'); g.addColorStop(1, '#27394a');
    ctx.fillStyle = g; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = 'rgba(235,205,140,0.25)';
    ctx.beginPath(); ctx.arc(sx + w * 0.78, sy + h * 0.3, h * 0.19, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(235,205,140,0.9)';
    ctx.beginPath(); ctx.arc(sx + w * 0.78, sy + h * 0.3, h * 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b8352f'; ctx.fillRect(sx, sy + h * 0.7, w, h * 0.14);
    ctx.fillStyle = '#e8e2d2';
    ctx.font = `bold ${Math.max(8, h * 0.085)}px Arial`; ctx.textAlign = 'left';
    ctx.fillText('CHANNEL 6 MORNING NEWS', sx + w * 0.05, sy + h * 0.8);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let yy = sy; yy < sy + h; yy += 3.4) ctx.fillRect(sx, yy, w, 1.3);
    const nm = mulberry32(Math.floor(t * 30) * 41 + 9);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < (w * h) / 700; i++) ctx.fillRect(sx + nm() * w, sy + nm() * h, 2, 2);
  }

  function drawBars(ctx, sx, sy, w, h, t) {
    const cols = ['#8a8a80', '#8a8a3f', '#3f8a8a', '#3f8a3f', '#8a3f8a', '#8a3f3f', '#3f3f8a'];
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 7; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(sx + (w / 7) * i, sy, w / 7 + 1, h); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let yy = sy; yy < sy + h; yy += 3) ctx.fillRect(sx, yy, w, 1.2);
    ctx.font = `${Math.max(7, h * 0.05)}px Arial`; ctx.fillStyle = 'rgba(230,230,225,0.6)'; ctx.textAlign = 'center';
    ctx.fillText('CH 6 — PROGRAM', sx + w / 2, sy + h * 0.94);
  }

  function drawScreenContent(ctx, sx, sy, w, h, t, R, which) {
    const mode = which === 0 ? R.screenMode : R.deskMode;
    if (which === 0) {
      if (mode === 0) drawMovie(ctx, sx, sy, w, h, t);
      else if (mode === 1) drawStatic(ctx, sx, sy, w, h, t, 1);
      else if (mode === 2) drawHijacker(ctx, sx, sy, w, h, t, R);
      else if (mode === 3) { drawHijacker(ctx, sx, sy, w * 0.5, h, t, R); drawFamily(ctx, sx + w * 0.5, sy, w * 0.5, h, t, R); }
      else if (mode === 4) drawRules(ctx, sx, sy, w, h, t);
      else if (mode === 5) drawHallway(ctx, sx, sy, w, h, t, R);
      else if (mode === 6) { ctx.fillStyle = '#030405'; ctx.fillRect(sx, sy, w, h); }
      else drawMorning(ctx, sx, sy, w, h, t);
    } else {
      if (mode === 0) drawBars(ctx, sx, sy, w, h, t);
      else if (mode === 1) drawFamily(ctx, sx, sy, w, h, t, R);
      else {
        ctx.fillStyle = '#040507'; ctx.fillRect(sx, sy, w, h);
        ctx.fillStyle = '#4a2626';
        ctx.beginPath(); ctx.arc(sx + w - 12, sy + h - 12, 2, 0, TAU); ctx.fill();
      }
    }
  }

  // ── the booth ──────────────────────────────────────────────────────────
  function drawBooth(ctx, t, S, R, cam, toS, toY) {
    const z = cam.z;
    const by1 = toY(880), by0 = toY(380);
    ctx.fillStyle = '#23262c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 0, toS(150), H);
    ctx.fillRect(toS(1770), 0, W, H);
    ctx.fillStyle = '#191b1f';
    ctx.fillRect(0, by1, W, H - by1);
    ctx.fillStyle = '#15171b';
    ctx.fillRect(0, 0, W, by0);
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) { const px = toS(150 + i * 202.5); ctx.beginPath(); ctx.moveTo(px, by0); ctx.lineTo(px, by1); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(0, by1); ctx.lineTo(W, by1); ctx.stroke();
    // cable tray + sagging lines
    ctx.fillStyle = '#101216';
    ctx.fillRect(toS(150), toY(398), toS(1770) - toS(150), toY(414) - toY(398));
    ctx.strokeStyle = '#0c0e11'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let cxp = 170, first = 1; cxp < 1760; cxp += 46, first = 0) {
      const sag = Math.sin(cxp * 0.01) * 3;
      const px = toS(cxp), py = toY(406 + sag);
      if (first) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // fluorescent fixture + light pool
    const lit = R.roomLight < 0.1;
    const flick = lit && mulberry32(Math.floor(t * 30) * 3 + 1)() > 0.985 ? 0.4 : 1;
    const fx0 = toS(880), fx1 = toS(1080), fy0 = toY(400), fy1 = toY(416);
    ctx.fillStyle = lit ? `rgba(214,220,205,${0.85 * flick})` : '#3a3d42';
    ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    if (lit) {
      const lg = ctx.createRadialGradient((fx0 + fx1) / 2, by1, 10, (fx0 + fx1) / 2, by1, 640);
      lg.addColorStop(0, `rgba(200,208,190,${0.10 * flick})`);
      lg.addColorStop(1, 'rgba(200,208,190,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, by0, W, by1 - by0 + 140);
    }
    // wall clock — 2:00 AM + one minute every 6.8s
    const ccx = toS(244), ccy = toY(499), cr = 29 * z;
    ctx.fillStyle = '#d8d4c8';
    ctx.beginPath(); ctx.arc(ccx, ccy, cr, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0e1013'; ctx.lineWidth = 3 * z; ctx.stroke();
    const mm2 = Math.floor(t / 6.8);
    const ha = ((2 + mm2 / 60) / 12) * TAU - Math.PI / 2;
    const ma = (mm2 % 60) / 60 * TAU - Math.PI / 2;
    const sa = ((t / 6.8 * 60) % 60) / 60 * TAU - Math.PI / 2;
    ctx.strokeStyle = '#14161a'; ctx.lineWidth = 3 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(ha) * cr * 0.5, ccy + Math.sin(ha) * cr * 0.5); ctx.stroke();
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(ma) * cr * 0.74, ccy + Math.sin(ma) * cr * 0.74); ctx.stroke();
    ctx.strokeStyle = '#8a2b2b'; ctx.lineWidth = 1.2 * z;
    ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(sa) * cr * 0.82, ccy + Math.sin(sa) * cr * 0.82); ctx.stroke();
    // posters
    ctx.fillStyle = '#1c2a2a';
    ctx.fillRect(toS(1150), toY(430), toS(1330) - toS(1150), toY(610) - toY(430));
    ctx.strokeStyle = '#3c4448'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(toS(1150), toY(430), toS(1330) - toS(1150), toY(610) - toY(430));
    ctx.fillStyle = 'rgba(217,180,80,0.8)';
    ctx.font = `bold ${70 * z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('6', toS(1240), toY(540));
    ctx.font = `${13 * z}px Arial`;
    ctx.fillStyle = 'rgba(210,215,210,0.7)';
    ctx.fillText('CHANNEL 6', toS(1240), toY(575));
    ctx.fillStyle = '#2a2620';
    ctx.fillRect(toS(1380), toY(460), toS(1500) - toS(1380), toY(600) - toY(460));
    ctx.strokeStyle = '#443f36'; ctx.lineWidth = 4 * z;
    ctx.strokeRect(toS(1380), toY(460), toS(1500) - toS(1380), toY(600) - toY(460));
    ctx.fillStyle = 'rgba(200,195,175,0.65)';
    for (let i = 0; i < 5; i++) ctx.fillRect(toS(1396), toY(486 + i * 22), (100 - i * 11) * z, 4 * z);
    // main wall monitor
    const mx0 = toS(280), my0 = toY(430), mx1 = toS(640), my1 = toY(670);
    ctx.fillStyle = '#101216';
    ctx.strokeStyle = '#0a0c0f'; ctx.lineWidth = 2;
    ctx.fillRect(mx0, my0, mx1 - mx0, my1 - my0);
    ctx.strokeRect(mx0, my0, mx1 - mx0, my1 - my0);
    ctx.fillStyle = '#0c0e11';
    ctx.fillRect(mx0 + 10 * z, my1, 16 * z, 10 * z);
    ctx.fillRect(mx1 - 26 * z, my1, 16 * z, 10 * z);
    const sxx0 = toS(298), syy0 = toY(448), sxx1 = toS(622), syy1 = toY(652);
    ctx.save();
    ctx.beginPath(); ctx.rect(sxx0, syy0, sxx1 - sxx0, syy1 - syy0); ctx.clip();
    drawScreenContent(ctx, sxx0, syy0, sxx1 - sxx0, syy1 - syy0, t, R, 0);
    ctx.restore();
    const glow = R.screenMode === 6 ? 0.06 : R.screenMode === 1 ? 0.4 : 0.3;
    const ggr = ctx.createRadialGradient((sxx0 + sxx1) / 2, (syy0 + syy1) / 2, 10, (sxx0 + sxx1) / 2, (syy0 + syy1) / 2, 540);
    ggr.addColorStop(0, `rgba(150,170,160,${glow})`); ggr.addColorStop(1, 'rgba(150,170,160,0)');
    ctx.fillStyle = ggr;
    ctx.fillRect(sxx0 - 300, syy0 - 260, sxx1 - sxx0 + 600, syy1 - syy0 + 560);
    // console riser + desk
    ctx.fillStyle = '#2a2d33';
    ctx.fillRect(toS(250), toY(690), toS(810) - toS(250), toY(756) - toY(690));
    ctx.fillStyle = '#22252a';
    ctx.fillRect(toS(250), toY(690), toS(810) - toS(250), 12 * z);
    ctx.fillStyle = '#2e3238';
    ctx.fillRect(toS(240), toY(756), toS(780) - toS(240), 16 * z);
    ctx.fillStyle = '#26292f';
    ctx.fillRect(toS(240), toY(772), toS(780) - toS(240), by1 - toY(772));
    ctx.strokeStyle = '#3c4046'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(toS(240), toY(756)); ctx.lineTo(toS(780), toY(756)); ctx.stroke();
    // button grid + LEDs on the riser face
    for (let r2 = 0; r2 < 2; r2++) {
      for (let c2 = 0; c2 < 12; c2++) {
        const bxp = toS(268 + c2 * 44), byp = toY(712 + r2 * 22);
        ctx.fillStyle = '#1b1e22';
        ctx.fillRect(bxp, byp, 24 * z, 12 * z);
        ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 1;
        ctx.strokeRect(bxp, byp, 24 * z, 12 * z);
      }
    }
    const ledCols = ['#5e2828', '#5e5428', '#2d5e34'];
    for (let i = 0; i < 6; i++) {
      const on = Math.sin(t * 2.4 + i * 1.9) > -0.2;
      ctx.fillStyle = on ? ledCols[i % 3] : '#1a1d21';
      ctx.beginPath(); ctx.arc(toS(278 + i * 40), toY(748), 3 * z, 0, TAU); ctx.fill();
    }
    // dial knob on the riser face
    const dxc = toS(690), dyc = toY(722), dr = 12 * z;
    ctx.fillStyle = '#191c20';
    ctx.beginPath(); ctx.arc(dxc, dyc, dr + 3 * z, 0, TAU); ctx.fill();
    ctx.fillStyle = '#31353c';
    ctx.beginPath(); ctx.arc(dxc, dyc, dr, 0, TAU); ctx.fill();
    const dAng = lerp(-2.1, 1.05, clamp(R.dialTurn, 0, 1));
    ctx.strokeStyle = '#c9c39a'; ctx.lineWidth = 2.4 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dxc, dyc); ctx.lineTo(dxc + Math.sin(dAng) * dr, dyc - Math.cos(dAng) * dr); ctx.stroke();
    ctx.strokeStyle = '#4a4f57'; ctx.lineWidth = 1.2 * z;
    for (let i = 0; i <= 5; i++) {
      const ta = lerp(-2.1, 1.05, i / 5);
      ctx.beginPath();
      ctx.moveTo(dxc + Math.sin(ta) * (dr + 4 * z), dyc - Math.cos(ta) * (dr + 4 * z));
      ctx.lineTo(dxc + Math.sin(ta) * (dr + 8 * z), dyc - Math.cos(ta) * (dr + 8 * z));
      ctx.stroke();
    }
    // desk CRT (webcam feed)
    const cx0 = toS(466), cy0 = toY(584), cx1 = toS(634), cy1 = toY(756);
    ctx.fillStyle = '#1d2126';
    ctx.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 2; ctx.strokeRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    const dsx0 = toS(484), dsy0 = toY(600), dsx1 = toS(616), dsy1 = toY(740);
    ctx.save();
    ctx.beginPath(); ctx.rect(dsx0, dsy0, dsx1 - dsx0, dsy1 - dsy0); ctx.clip();
    drawScreenContent(ctx, dsx0, dsy0, dsx1 - dsx0, dsy1 - dsy0, t, R, 1);
    ctx.restore();
    const dglow = R.deskMode === 2 ? 0.04 : 0.22;
    const dg2 = ctx.createRadialGradient((dsx0 + dsx1) / 2, (dsy0 + dsy1) / 2, 6, (dsx0 + dsx1) / 2, (dsy0 + dsy1) / 2, 300);
    dg2.addColorStop(0, `rgba(140,165,150,${dglow})`); dg2.addColorStop(1, 'rgba(140,165,150,0)');
    ctx.fillStyle = dg2;
    ctx.fillRect(dsx0 - 200, dsy0 - 180, dsx1 - dsx0 + 400, dsy1 - dsy0 + 400);
    // desk mic
    const mbx = toS(762), mby = toY(756);
    ctx.strokeStyle = '#15171b'; ctx.lineWidth = 4 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mbx, mby); ctx.quadraticCurveTo(mbx - 6 * z, toY(720), mbx, toY(690)); ctx.stroke();
    ctx.fillStyle = '#2c3036';
    ctx.beginPath(); ctx.ellipse(mbx, toY(684), 8 * z, 11 * z, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#43484f'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(mbx, toY(684), 8 * z, 11 * z, 0, 0, TAU); ctx.stroke();
    // coffee cup on the riser top
    const cpx = toS(735);
    if (R.cupSpill < 0.5) {
      ctx.fillStyle = '#7a7468';
      ctx.fillRect(cpx - 7 * z, toY(690) - 17 * z, 14 * z, 17 * z);
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath(); ctx.ellipse(cpx, toY(690) - 17 * z, 7 * z, 2.6 * z, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a7468'; ctx.lineWidth = 2.4 * z;
      ctx.beginPath(); ctx.arc(cpx + 10 * z, toY(690) - 9 * z, 4.5 * z, -1.2, 1.2); ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(cpx + 4 * z, toY(690) - 4 * z); ctx.rotate(-1.15);
      ctx.fillStyle = '#7a7468';
      ctx.fillRect(-7 * z, -17 * z, 14 * z, 17 * z);
      ctx.restore();
      ctx.fillStyle = 'rgba(58,44,28,0.85)';
      ctx.beginPath(); ctx.ellipse(cpx + 10 * z, toY(690) - 2 * z, 26 * z, 4.5 * z, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cpx + 24 * z, toY(690) - 1 * z, 10 * z, 2.6 * z, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(58,44,28,0.55)';
      ctx.fillRect(cpx + 30 * z, toY(690), 3 * z, (10 + Math.sin(t * 2) * 3) * z);
    }
    // wall kill-switch box
    const kx0 = toS(680), ky0 = toY(530), kx1 = toS(720), ky1 = toY(590);
    ctx.fillStyle = killDeadBoxCol(R.killDead);
    ctx.fillRect(kx0, ky0, kx1 - kx0, ky1 - ky0);
    ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 2; ctx.strokeRect(kx0, ky0, kx1 - kx0, ky1 - ky0);
    ctx.fillStyle = R.killDead > 0.5 ? '#26100e' : '#a32727';
    ctx.beginPath(); ctx.arc((kx0 + kx1) / 2, (ky0 + ky1) / 2, 9 * z, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0d0f12'; ctx.lineWidth = 1.4; ctx.stroke();
    if (R.killDead > 0.5) {
      ctx.fillStyle = 'rgba(20,18,16,0.55)';
      ctx.beginPath(); ctx.arc((kx0 + kx1) / 2, (ky0 + ky1) / 2, 16 * z, 0, TAU); ctx.fill();
      const smk = mulberry32(Math.floor(t * 20) * 71 + 3);
      ctx.fillStyle = 'rgba(150,150,150,0.16)';
      for (let i = 0; i < 5; i++) {
        const sy2 = ((t * 40 + i * 30) % 90);
        ctx.beginPath(); ctx.arc((kx0 + kx1) / 2 + (smk() - 0.5) * 22 * z, (ky0 + ky1) / 2 - sy2 * z, (3 + i * 1.6) * z, 0, TAU); ctx.fill();
      }
    }
    // chair
    ctx.fillStyle = '#26292f';
    ctx.fillRect(toS(800), toY(806), toS(880) - toS(800), 12 * z);
    ctx.fillRect(toS(868), toY(700), 12 * z, toY(812) - toY(700));
    ctx.strokeStyle = '#191c20'; ctx.lineWidth = 5 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(toS(806), toY(818)); ctx.lineTo(toS(800), by1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toS(874), toY(818)); ctx.lineTo(toS(880), by1); ctx.stroke();
    // ON AIR sign + door
    const oax0 = toS(1500), oay0 = toY(478), oax1 = toS(1610), oay1 = toY(518);
    ctx.fillStyle = '#14161a';
    ctx.fillRect(oax0, oay0, oax1 - oax0, oay1 - oay0);
    ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 2; ctx.strokeRect(oax0, oay0, oax1 - oax0, oay1 - oay0);
    ctx.fillStyle = t > 40 ? '#d93434' : '#5e2020';
    ctx.font = `bold ${22 * z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('ON AIR', (oax0 + oax1) / 2, (oay0 + oay1) / 2 + 8 * z);
    if (t > 40) {
      const og = ctx.createRadialGradient((oax0 + oax1) / 2, (oay0 + oay1) / 2, 4, (oax0 + oax1) / 2, (oay0 + oay1) / 2, 130);
      og.addColorStop(0, 'rgba(217,52,52,0.16)'); og.addColorStop(1, 'rgba(217,52,52,0)');
      ctx.fillStyle = og;
      ctx.fillRect(oax0 - 110, oay0 - 110, oax1 - oax0 + 220, oay1 - oay0 + 220);
    }
    const drx0 = toS(1580), drx1 = toS(1700), dry0 = toY(550);
    if (R.doorOpen > 0.02) {
      ctx.fillStyle = '#07080b';
      ctx.fillRect(drx0, dry0, drx1 - drx0, by1 - dry0);
      ctx.fillStyle = 'rgba(255,238,205,0.10)';
      ctx.beginPath();
      ctx.moveTo(drx0, dry0); ctx.lineTo(drx0 - 240 * z, by1);
      ctx.lineTo(drx1 + 60 * z, by1); ctx.lineTo(drx1, dry0);
      ctx.closePath(); ctx.fill();
    }
    ctx.save();
    if (R.doorOpen > 0.02) {
      ctx.translate(drx1, by1);
      ctx.rotate(-easeIO(clamp(R.doorOpen, 0, 1)) * 1.15);
      ctx.translate(-drx1, -by1);
    }
    ctx.fillStyle = '#2c3037';
    ctx.fillRect(drx0, dry0, drx1 - drx0, by1 - dry0);
    ctx.strokeStyle = '#17191d'; ctx.lineWidth = 2;
    ctx.strokeRect(drx0, dry0, drx1 - drx0, by1 - dry0);
    ctx.fillStyle = '#1a1d21';
    ctx.fillRect(toS(1615), toY(585), toS(1665) - toS(1615), toY(645) - toY(585));
    if (R.shadowCloser > 0.55 && R.doorOpen < 0.5) {
      const wm = clamp((R.shadowCloser - 0.55) * 2.4, 0, 0.85);
      const wflick = mulberry32(Math.floor(t * 14) * 37 + 5)() > 0.3 ? 1 : 0.25;
      ctx.fillStyle = `rgba(4,5,8,${wm * wflick})`;
      const wxm = toS(1615) + 8 * z, wym = toY(585) + 4 * z;
      ctx.beginPath();
      ctx.ellipse(wxm + 20 * z, wym + 34 * z, 12 * z, 15 * z, 0, 0, TAU);
      ctx.ellipse(wxm + 20 * z, wym + 66 * z, 16 * z, 34 * z, 0, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = '#4a4f57'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(drx1 - 14 * z, toY(712)); ctx.lineTo(drx1 - 14 * z, toY(742)); ctx.stroke();
    ctx.fillStyle = '#26292f';
    ctx.fillRect(drx0 + 6 * z, toY(516), drx1 - drx0 - 12 * z, toY(544) - toY(516));
    ctx.fillStyle = 'rgba(205,210,200,0.7)';
    ctx.font = `${11 * z}px Arial`; ctx.textAlign = 'center';
    ctx.fillText('STUDIO B', (drx0 + drx1) / 2, (toY(516) + toY(544)) / 2 + 4 * z);
    ctx.restore();
  }

  function killDeadBoxCol(kd) {
    return kd > 0.5 ? '#26221f' : '#3a3f46';
  }

  // ── the car ────────────────────────────────────────────────────────────
  function drawCar(ctx, t, S, R, cam, toS, toY) {
    const z = cam.z;
    const bx0 = toS(4300), bx1 = toS(5500);
    ctx.fillStyle = '#17181b'; ctx.fillRect(0, 0, W, H);
    // rear window + rear bench (behind the driver, to the left)
    ctx.save();
    ctx.beginPath(); ctx.rect(bx0 + 4, toY(424), toS(4600) - bx0 - 8, toY(690) - toY(424)); ctx.clip();
    const rg = ctx.createLinearGradient(0, toY(424), 0, toY(690));
    rg.addColorStop(0, '#69758a'); rg.addColorStop(1, '#b59a80');
    ctx.fillStyle = rg; ctx.fillRect(bx0 + 4, toY(424), toS(4600) - bx0 - 8, toY(690) - toY(424));
    ctx.restore();
    ctx.fillStyle = '#22262c';
    ctx.fillRect(bx0 + 4, toY(700), toS(4600) - bx0 - 8, toY(790) - toY(700));
    // driver door panel + window
    ctx.fillStyle = '#1e2126';
    ctx.fillRect(bx0, toY(690), toS(4620) - bx0, toY(880) - toY(690));
    ctx.fillStyle = '#262a30';
    ctx.fillRect(bx0 + 10 * z, toY(742), toS(4620) - bx0 - 20 * z, 16 * z);
    ctx.save();
    ctx.beginPath(); ctx.rect(bx0 + 8, toY(430), toS(4616) - bx0 - 16, toY(688) - toY(430)); ctx.clip();
    const g2 = ctx.createLinearGradient(0, toY(430), 0, toY(688));
    g2.addColorStop(0, '#6b7686'); g2.addColorStop(1, '#b59a80');
    ctx.fillStyle = g2; ctx.fillRect(bx0 + 8, toY(430), toS(4616) - bx0 - 16, toY(688) - toY(430));
    ctx.fillStyle = 'rgba(60,64,70,0.7)';
    ctx.fillRect(bx0 + 8, toY(640), toS(4616) - bx0 - 16, toY(688) - toY(640));
    ctx.restore();
    // windshield: dawn over the lot
    const wxs0 = toS(4950), wxs1 = toS(5400), wys0 = toY(384), wys1 = toY(688);
    ctx.save();
    ctx.beginPath(); ctx.rect(wxs0, wys0, wxs1 - wxs0, wys1 - wys0); ctx.clip();
    const g = ctx.createLinearGradient(0, wys0, 0, wys1);
    g.addColorStop(0, '#5d6a7a'); g.addColorStop(0.55, '#8d8a86'); g.addColorStop(0.78, '#c9a37a'); g.addColorStop(1, '#a8927e');
    ctx.fillStyle = g; ctx.fillRect(wxs0, wys0, wxs1 - wxs0, wys1 - wys0);
    ctx.fillStyle = '#3a3f45';
    ctx.beginPath(); ctx.moveTo(wxs0, wys1 - 60 * z);
    for (let i = 0; i <= 10; i++) { const px = wxs0 + (wxs1 - wxs0) * i / 10; ctx.lineTo(px, wys1 - 60 * z - Math.abs(Math.sin(i * 2.7)) * 26 * z); }
    ctx.lineTo(wxs1, wys1 - 60 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#565b60';
    ctx.fillRect(wxs0, wys1 - 34 * z, wxs1 - wxs0, 34 * z);
    ctx.fillStyle = '#2c3238';
    ctx.beginPath();
    ctx.moveTo(wxs0 + 20 * z, wys1 - 34 * z);
    ctx.lineTo(wxs0 + 26 * z, wys1 - 66 * z); ctx.lineTo(wxs0 + 120 * z, wys1 - 70 * z);
    ctx.lineTo(wxs0 + 150 * z, wys1 - 34 * z); ctx.closePath(); ctx.fill();
    ctx.restore();
    // A-pillar
    ctx.fillStyle = '#14161a';
    ctx.beginPath();
    ctx.moveTo(toS(4930), toY(380)); ctx.lineTo(toS(4990), toY(380));
    ctx.lineTo(toS(5090), toY(690)); ctx.lineTo(toS(5030), toY(690));
    ctx.closePath(); ctx.fill();
    // dashboard
    ctx.fillStyle = '#23262b';
    ctx.fillRect(toS(4850), toY(690), toS(5150) - toS(4850), toY(810) - toY(690));
    ctx.fillStyle = '#2c3036';
    ctx.fillRect(toS(4850), toY(690), toS(5150) - toS(4850), 14 * z);
    ctx.fillStyle = '#14161a';
    ctx.fillRect(toS(4980), toY(716), 70 * z, 12 * z);
    ctx.fillRect(toS(5075), toY(716), 50 * z, 12 * z);
    ctx.fillRect(toS(4900), toY(730), 60 * z, 22 * z);
    ctx.fillStyle = t < 455 ? '#4a5568' : '#3a2a20';
    ctx.beginPath(); ctx.arc(toS(4930), toY(741), 3 * z, 0, TAU); ctx.fill();
    // steering wheel + column
    const wc = [toS(4765), toY(715)], wr = 30 * z;
    ctx.strokeStyle = '#101216'; ctx.lineWidth = 7 * z;
    ctx.beginPath(); ctx.moveTo(wc[0] + 8 * z, wc[1] + 6 * z); ctx.lineTo(toS(4830), toY(742)); ctx.stroke();
    ctx.save();
    ctx.translate(wc[0], wc[1]); ctx.scale(1, 0.42);
    ctx.strokeStyle = '#0d0f13'; ctx.lineWidth = 9 * z;
    ctx.beginPath(); ctx.arc(0, 0, wr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#1b1e24'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(-wr, 0); ctx.lineTo(wr, 0); ctx.stroke();
    ctx.restore();
    // seat
    ctx.fillStyle = '#20242a';
    ctx.fillRect(toS(4626), toY(640), 26 * z, toY(815) - toY(640));
    ctx.fillRect(toS(4640), toY(812), 92 * z, 16 * z);
    ctx.fillStyle = '#191c20';
    ctx.fillRect(toS(4660), toY(828), 14 * z, toY(880) - toY(828));
    ctx.fillRect(toS(4706), toY(828), 14 * z, toY(880) - toY(828));
    // rearview mirror
    const mr0 = toS(4870), mr1 = toS(5010), my0 = toY(480), my1 = toY(548);
    ctx.fillStyle = '#1a1d21';
    ctx.beginPath(); ctx.rect(mr0, my0, mr1 - mr0, my1 - my0); ctx.fill();
    ctx.strokeStyle = '#0c0e11'; ctx.lineWidth = 2; ctx.strokeRect(mr0, my0, mr1 - mr0, my1 - my0);
    const mg0 = toS(4880), mg1 = toS(5000), mgy0 = toY(490), mgy1 = toY(540);
    ctx.save();
    ctx.beginPath(); ctx.rect(mg0, mgy0, mg1 - mg0, mgy1 - mgy0); ctx.clip();
    ctx.fillStyle = '#0a0c10'; ctx.fillRect(mg0, mgy0, mg1 - mg0, mgy1 - mgy0);
    if (R.mirrorHi > 0.02) {
      const sw = Math.sin(t * 1.4) * 2 * z;
      const mcx = (mg0 + mg1) / 2 + sw, mcy = mgy0 + (mgy1 - mgy0) * 0.5;
      const ms = (mgy1 - mgy0) / 46;
      ctx.fillStyle = '#101216';
      ctx.beginPath(); ctx.ellipse(mcx, mcy + 30 * ms, 32 * ms, 17 * ms, 0, 0, TAU); ctx.fill();
      ctx.save();
      ctx.translate(mcx, mcy); ctx.rotate(Math.sin(t * 0.9) * 0.05);
      ctx.fillStyle = '#ddd8cc';
      ctx.beginPath(); ctx.ellipse(0, 0, 13 * ms, 17 * ms, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#060708';
      ctx.beginPath(); ctx.ellipse(-5 * ms, -3 * ms, 3 * ms, 5 * ms, 0.1, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5 * ms, -3 * ms, 3 * ms, 5 * ms, -0.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#060708'; ctx.lineWidth = 2 * ms; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-9 * ms, 5 * ms); ctx.quadraticCurveTo(0, 13 * ms, 9 * ms, 5 * ms); ctx.stroke();
      ctx.restore();
      const up = easeIO(clamp(R.mirrorHi, 0, 1));
      const hx = mcx + 22 * ms, hy = mcy + (1 - up) * 30 * ms;
      ctx.strokeStyle = '#14161b'; ctx.lineWidth = 5 * ms; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mcx + 16 * ms, mcy + 20 * ms); ctx.lineTo(hx + 3 * ms, hy); ctx.stroke();
      ctx.fillStyle = '#0a0b0d';
      ctx.fillRect(hx, hy - 13 * ms, 7 * ms, 16 * ms);
      ctx.fillStyle = '#b03030';
      ctx.fillRect(hx + 1.5 * ms, hy - 10 * ms, 4 * ms, 3 * ms);
    } else {
      ctx.fillStyle = 'rgba(40,44,52,0.5)';
      ctx.beginPath(); ctx.ellipse(mg0 + (mg1 - mg0) * 0.3, mgy1 - 8 * z, 16 * z, 10 * z, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mg0 + (mg1 - mg0) * 0.72, mgy1 - 8 * z, 16 * z, 10 * z, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(210,220,235,0.07)';
    ctx.beginPath();
    ctx.moveTo(mg0, mgy1); ctx.lineTo(mg0 + (mg1 - mg0) * 0.4, mgy0);
    ctx.lineTo(mg0 + (mg1 - mg0) * 0.55, mgy0); ctx.lineTo(mg0 + (mg1 - mg0) * 0.15, mgy1);
    ctx.closePath(); ctx.fill();
  }

  // ── world switch ───────────────────────────────────────────────────────
  function drawWorld(ctx, t, S, R) {
    let sh = S.shots[0];
    for (const s2 of S.shots) { if (t >= s2.t0 && t < s2.t1) { sh = s2; break; } }
    const sp = clamp((t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0), 0, 1);
    const cam = { cx: sh.cx, z: lerp(sh.z, sh.z2 || sh.z, easeIO(sp)), cy: lerp(sh.cy || 560, sh.cy2 || sh.cy || 560, easeIO(sp)) };
    R.cam = cam;
    const toS = wx => (wx - cam.cx) * cam.z + 960;
    const toY = wy => (wy - cam.cy) * cam.z + 580;
    R.toS = toS; R.toY = toY;
    if (R.carVis > 0.5) drawCar(ctx, t, S, R, cam, toS, toY);
    else drawBooth(ctx, t, S, R, cam, toS, toY);
    for (const name of Object.keys(S._chars)) {
      const c = S._chars[name];
      if (!c) continue;
      const pal = PAL[name] || PAL.survivor;
      const st = {
        x: toS(c.x), y: toY(c.y), h: (c.h || 300) * cam.z,
        visible: c.visible, pose: c.pose, dist: c.dist || 0, speed: (c.speed || 0) * cam.z,
        build: c.build, acc: c.acc, noStep: c.noStep, smile: c.smile,
        tremble: c.tremble, eyesBlack: c.eyesBlack, sweat: c.sweat,
      };
      const hands = drawStick(ctx, st, pal, t, name.length * 7.3);
      if (S._dbg) S._dbg.hands[name] = hands;
    }
    return { toS, toY };
  }

  // ── frame ──────────────────────────────────────────────────────────────
  function renderFrame(ctx, t, S) {
    const rnd = mulberry32(Math.floor(t * 30) * 131 + 17);
    const R = {
      screenMode: kfStep(S.screenMode, t, 0),
      deskMode: kfStep(S.deskMode, t, 0),
      wavPlay: kfVal(S.wavPlay, t, 0),
      wavLive: kfVal(S.wavLive, t, 0),
      cupSpill: kfVal(S.cupSpill, t, 0),
      killDead: kfVal(S.killDead, t, 0),
      dialTurn: kfValLin(S.dialTurn, t, 0),
      doorOpen: kfVal(S.doorOpen, t, 0),
      roomLight: kfVal(S.roomLight, t, 0),
      carVis: kfVal(S.carVis, t, 0),
      shadowCloser: kfValLin(S.shadowCloser, t, 0),
      mirrorHi: kfVal(S.mirrorHi, t, 0),
      hijArm: kfVal(S.hijArm, t, 0),
      famToss: kfVal(S.famToss, t, 0),
    };
    const chars = {};
    for (const name of Object.keys(S.chars)) {
      const c = S.chars[name];
      const visible = kfValLin(c.vis, t, 1);
      if (visible <= 0.01) continue;
      const x = kfValLin(c.xk, t, c.x || 0);
      const y = kfValLin(c.yk, t, c.yk ? c.yk[0][1] : GY);
      let px = kfValLin(c.xk, t - 0.05, x), py = kfValLin(c.yk, t - 0.05, y);
      const speed = Math.hypot(x - px, y - py) / 0.05;
      let dist = 0;
      if (c.xk && c.xk.length > 1) {
        for (let i = 1; i < c.xk.length && c.xk[i - 1][0] < t; i++) {
          const a = c.xk[i - 1], b = c.xk[i];
          dist += Math.abs(b[1] - a[1]) * clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
        }
      }
      chars[name] = {
        x, y, dist, speed, h: c.h, visible, alpha: kfVal(c.al, t, 1),
        pose: poseAt(c.kfs, t), build: c.build, acc: c.acc,
        noStep: !!c.noStep, smile: kfVal(c.smileKf, t, 0),
        tremble: kfVal(c.tremble, t, 0) > 0.02,
        eyesBlack: kfVal(c.eyesBlack, t, 0),
        sweat: kfVal(c.sweat, t, 0),
      };
    }
    S._chars = chars;
    S._dbg = { t, hands: {} };

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    let shake = 0;
    for (const f of S.fx || []) {
      if (f.type === 'shake' && t >= f.t && t < f.t + f.d) shake = Math.max(shake, f.amp * Math.sin(Math.PI * (t - f.t) / f.d));
    }
    if (shake > 0.2) ctx.translate((rnd() - 0.5) * shake * 2, (rnd() - 0.5) * shake * 1.5);
    drawWorld(ctx, t, S, R);
    ctx.restore();

    if (R.carVis <= 0.5) {
      ctx.fillStyle = `rgba(3,4,7,${0.16 + R.roomLight * 0.75})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(90,120,110,0.05)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = 'rgba(120,100,80,0.07)';
      ctx.fillRect(0, 0, W, H);
    }
    const gm2 = mulberry32(Math.floor(t * 30) * 53 + 11);
    ctx.fillStyle = 'rgba(210,225,235,0.04)';
    for (let i = 0; i < 110; i++) ctx.fillRect(gm2() * W, gm2() * H, 2, 2);
    const vg = ctx.createRadialGradient(960, 540, 430, 960, 540, 1160);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,6,0.52)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    for (const f of S.fx || []) {
      if (f.type === 'glitch' && t >= f.t && t < f.t + f.d) {
        const p = (t - f.t) / f.d;
        const amt = Math.sin(Math.PI * p);
        const g2 = mulberry32(Math.floor(t * 60) * 17 + 3);
        const n = Math.round(4 + 8 * amt);
        for (let i = 0; i < n; i++) {
          const sy = g2() * H, sh2 = 8 + g2() * 42, off = (g2() - 0.5) * 90 * amt;
          try {
            const img = ctx.getImageData(0, sy, W, Math.min(sh2, H - sy));
            ctx.putImageData(img, off, sy);
          } catch (e) {}
        }
        ctx.fillStyle = `rgba(120,160,200,${0.05 * amt})`;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(230,240,250,0.09)';
        for (let i = 0; i < 220 * amt; i++) ctx.fillRect(g2() * W, g2() * H, 2.4, 2.4);
      }
      if (f.type === 'flash' && t >= f.t && t < f.t + f.d) {
        const p = (t - f.t) / f.d;
        ctx.fillStyle = `rgba(255,255,255,${clamp(f.a * (1 - p), 0, 1)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    ctx.textAlign = 'center';
    for (const c of S.captions) {
      if (t >= c.t && t < c.t + c.d) {
        const a = clamp(Math.min((t - c.t) / 0.35, (c.t + c.d - t) / 0.35), 0, 1);
        ctx.font = '26px Arial';
        ctx.fillStyle = c.col || '#cfd4c9';
        ctx.globalAlpha = a * 0.92;
        ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
        ctx.fillText(c.txt, 960, 1006);
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      }
    }
    for (const ch of S.chapters) {
      if (t >= ch.t && t < ch.t + (ch.d || 3.4)) {
        const p = clamp((t - ch.t) / 0.5, 0, 1);
        ctx.fillStyle = ch.noHead ? `rgba(2,3,4,${0.94 * Math.min(1, p * 1.6) * clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1)})` : `rgba(2,3,4,${0.55 * p * clamp(((ch.t + (ch.d || 3.4)) - t) / 0.4, 0, 1)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = p;
        let fs = ch.noHead ? 62 : 46;
        ctx.font = `bold ${fs}px Arial`;
        while (fs > 24 && ctx.measureText(ch.txt).width > W * 0.86) { fs -= 3; ctx.font = `bold ${fs}px Arial`; }
        ctx.fillStyle = ch.red ? '#d93434' : '#e5e0d1';
        ctx.fillText(ch.txt, 960, ch.noHead ? 512 : 470);
        if (ch.sub) {
          let fs2 = 27;
          ctx.font = `${fs2}px Arial`;
          while (fs2 > 15 && ctx.measureText(ch.sub).width > W * 0.86) { fs2 -= 2; ctx.font = `${fs2}px Arial`; }
          ctx.fillStyle = '#8d968f';
          ctx.fillText(ch.sub, 960, ch.noHead ? 568 : 522);
        }
        ctx.globalAlpha = 1;
      }
    }
    for (const f of S.fx || []) {
      if (f.type === 'iris' && t >= f.t && t < f.t + f.d) {
        const p = f.close ? clamp((t - f.t) / f.d, 0, 1) : 1 - clamp((t - f.t) / f.d, 0, 1);
        const rr = p * 1300;
        ctx.fillStyle = '#020304';
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(960, 540, Math.max(1, rr), 0, TAU, true);
        ctx.fill('evenodd');
      }
    }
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
