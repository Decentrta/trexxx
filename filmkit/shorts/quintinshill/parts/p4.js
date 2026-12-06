// @@SCENERY@@
// ── Quintinshill: the box (interior set), the railway (schematics), the aftermath ──
const LEVX = [-520, -460, -400, -340, -280, -220, -160];
const COLX = -220;                                                                       // the collar lever
function collarOn(t) {
  const { sec, shot, f } = shotAt(t);
  if (sec === 0) return 1;
  if (sec === 3) return f > 0.42;
  if (sec === 5) return 0;
  if (sec === 6) return 0;
  if (sec === 9) return 0;
  return 1;
}
const BELL_EV = [cueT(1, 13, 0) + 0.35, cueT(2, 0, 0) + 0.35, cueT(2, 4, 0) + 0.3, cueT(2, 5, 0) + 0.3, cueT(2, 6, 0) + 0.3, cueT(2, 7, 0) + 0.3, cueT(6, 7, 0) + 0.3, cueT(6, 9, 0) + 0.3, cueT(6, 12, 0) + 0.3, cueT(9, 1, 0) + 0.3, cueT(9, 2, 0) + 0.3];
function bellAmp(t) { let m = 0; for (const b of BELL_EV) m = Math.max(m, bump(t, b, b + 1.15, 0.14)); return m; }
function fig(ctx, L, x, y, pal, pose, F, t, f) {
  const ff = f == null ? clamp(1.043 / Math.max(0.4, L.zl), 0.5, 2.2) : f;
  return figure(ctx, L, x, y, pal, pose, F, t, { f: ff });
}
const POSE = name => poseAt([[0, name, {}]], 0);
function drawCollarP(ctx, x, y, r, t, glow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.06);
  ctx.lineWidth = r * 0.34; ctx.strokeStyle = glow ? '#ffb066' : '#b98a4a';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
  ctx.lineWidth = r * 0.1; ctx.strokeStyle = '#5a3c1c'; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#8a6a34'; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.09, 0, 6.283); ctx.fill(); }
  ctx.restore();
}
function drawLeverFrame(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#242028'; ctx.fillRect(S(-600), Y(-30), (600 - 120 + 40) * z, 34 * z);
  ctx.fillStyle = '#181420'; ctx.fillRect(S(-600), Y(0), (600 - 120 + 40) * z, 14 * z);
  for (let i = 0; i < LEVX.length; i++) {
    const lx = LEVX[i], pulled = (i % 3 === 1 ? -0.5 : 0.35) + 0.16 * Math.sin(t * 0.7 + i * 2.1);
    const isCol = LEVX[i] === COLX;
    ctx.strokeStyle = '#8a8e9a'; ctx.lineWidth = 9 * z; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(S(lx), Y(-16)); ctx.lineTo(S(lx + Math.sin(pulled) * 210), Y(-16 - Math.cos(pulled) * 300)); ctx.stroke();
    ctx.fillStyle = isCol ? '#c8482c' : (i % 2 ? '#c8b898' : '#5c6878');
    ctx.fillRect(S(lx + Math.sin(pulled) * 210) - 16 * z, Y(-16 - Math.cos(pulled) * 300) - 26 * z, 32 * z, 26 * z);
    if (isCol && collarOn(t)) drawCollarP(ctx, S(lx + Math.sin(pulled) * 210), Y(-16 - Math.cos(pulled) * 300) - 42 * z, 30 * z, t, isBlack(t));
  }
}
function drawBellG(ctx, L, x, y, t) {
  const S = L.sx, Y = L.sy, z = L.zl, amp = bellAmp(t);
  ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 7 * z; ctx.beginPath(); ctx.moveTo(S(x), Y(y - 130 * z / z)); ctx.lineTo(S(x), Y(y + 46)); ctx.stroke();
  ctx.fillStyle = '#7a6234';
  ctx.beginPath(); ctx.moveTo(S(x - 56), Y(y + 40)); ctx.quadraticCurveTo(S(x), Y(y - 110), S(x + 56), Y(y + 40)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8843c'; ctx.fillRect(S(x - 66), Y(y + 40), 132 * z, 16 * z);
  ctx.fillStyle = '#5a4626'; ctx.beginPath(); ctx.arc(S(x), Y(y + 62), 14 * z, 0, 6.283); ctx.fill();
  if (amp > 0.02) { ctx.strokeStyle = `rgba(255,214,150,${0.75 * amp})`; ctx.lineWidth = 5 * z; for (let k = 1; k <= 3; k++) { const rr = (80 + k * 46 + 26 * Math.sin(t * 18)) * z; ctx.beginPath(); ctx.arc(S(x), Y(y - 20), rr, -2.5, -0.65); ctx.stroke(); ctx.beginPath(); ctx.arc(S(x), Y(y - 20), rr, 0.65, 2.5); ctx.stroke(); } }
}
function drawDeskReg(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(S(-440), Y(-160), 320 * z, 22 * z);
  ctx.fillStyle = '#33261a'; ctx.fillRect(S(-424), Y(-138), 288 * z, 140 * z);
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(S(-400), Y(-186), 220 * z, 30 * z);
  ctx.fillStyle = '#f4efe2'; ctx.fillRect(S(-400), Y(-186), 220 * z, 8 * z);
  ctx.strokeStyle = 'rgba(60,60,80,0.5)'; ctx.lineWidth = 1.5 * z;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(S(-394), Y(-186 + i * 8)); ctx.lineTo(S(-186), Y(-186 + i * 8)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,60,50,0.55)'; ctx.beginPath(); ctx.moveTo(S(-330), Y(-188)); ctx.lineTo(S(-330), Y(-158)); ctx.stroke();
  const wr = keeperPose(t).name === 'write' ? Math.sin(t * 9) * 0.18 : 0;
  ctx.save(); ctx.translate(S(-196), Y(-196)); ctx.rotate(0.7 + wr); ctx.fillStyle = '#2a2a30'; ctx.fillRect(-4 * z, -30 * z, 8 * z, 44 * z); ctx.restore();
}
function drawStove(ctx, L, x) {
  const S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = '#1c1c22'; ctx.fillRect(S(x - 44), Y(-220), 88 * z, 220 * z);
  ctx.fillStyle = '#101016'; ctx.fillRect(S(x - 18), Y(-360), 36 * z, 150 * z);
  glow(ctx, S(x), Y(-120), 90 * z, '255,150,60', 0.1);
}
function drawBoxInt(ctx, L, t) {
  const S = L.sx, Y = L.sy, z = L.zl;
  let g = vgrad(ctx, Y(-980), Y(0), ['#3a3f52', '#2c3042', '#1f2330'], '#2c3042');
  ctx.fillStyle = g; ctx.fillRect(0, Math.max(-2, Y(-980)), W, Math.max(0, Math.min(H, Y(0)) - Math.max(-2, Y(-980))));
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#4a4034', '#2c241b', '#17110c'], '#332a20');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.strokeStyle = 'rgba(18,12,8,0.5)'; ctx.lineWidth = 2;
  for (let x = -2200; x < 4200; x += 170) { ctx.beginPath(); ctx.moveTo(S(x), Y(0)); ctx.lineTo(S(x - 60), Y(0) + 300 * z); ctx.stroke(); }
  ctx.fillStyle = 'rgba(120,100,70,0.14)'; ctx.fillRect(0, Y(0), W, 24 * z);
  const sk = skyAt(t), night = 1 - clamp((sk.bot.charCodeAt(1) - 48) / 8, 0, 1);
  ctx.fillStyle = '#151a26'; ctx.fillRect(S(600), Y(-640), 330 * z, 470 * z);
  ctx.fillStyle = sk.bot; ctx.fillRect(S(620), Y(-620), 290 * z, 430 * z);
  ctx.fillStyle = 'rgba(52,62,80,0.9)'; ctx.fillRect(S(620), Y(-320), 290 * z, 130 * z);
  ctx.strokeStyle = '#151a26'; ctx.lineWidth = 14 * z;
  ctx.beginPath(); ctx.moveTo(S(765), Y(-620)); ctx.lineTo(S(765), Y(-190)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(S(620), Y(-405)); ctx.lineTo(S(910), Y(-405)); ctx.stroke();
  drawStove(ctx, L, -820);
  drawLeverFrame(ctx, L, t);
  drawBellG(ctx, L, 40, -400, t);
  drawDeskReg(ctx, L, t);
  glow(ctx, S(240), Y(-700), 340 * z, '255,190,110', 0.1);
}
function drawBoxExt(ctx, cam, t) {
  drawSky(ctx, cam, t);
  const L = layer(cam, 1), S = L.sx, Y = L.sy, z = L.zl;
  ctx.fillStyle = vgrad(ctx, Y(0), Y(300), ['#5a6248', '#3a4230', '#1e2419'], '#3d452f');
  ctx.fillRect(0, Y(0), W, Math.max(0, H - Y(0)));
  ctx.fillStyle = '#6a7258'; ctx.fillRect(0, Y(0), W, 14 * z);
  for (let i = 0; i < 40; i++) { const gx = -2400 + i * 130 + (hash(i) * 60); ctx.strokeStyle = 'rgba(70,80,55,0.5)'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(S(gx), Y(6)); ctx.lineTo(S(gx + 8), Y(6) - 26 * z * (0.6 + hash(i + 3))); ctx.stroke(); }
  ctx.fillStyle = '#5c4a34'; ctx.fillRect(S(-200), Y(-580), 440 * z, 580 * z);
  ctx.fillStyle = '#4a3a28'; ctx.fillRect(S(-200), Y(-580), 440 * z, 20 * z);
  ctx.fillStyle = '#3a2e20';
  ctx.beginPath(); ctx.moveTo(S(-230), Y(-580)); ctx.lineTo(S(20), Y(-780)); ctx.lineTo(S(270), Y(-580)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2118'; ctx.fillRect(S(60), Y(-400), 110 * z, 400 * z);
  ctx.fillStyle = '#1a2334'; ctx.fillRect(S(-150), Y(-480), 100 * z, 140 * z); ctx.fillRect(S(200), Y(-480), 100 * z, 140 * z);
  glow(ctx, S(-100), Y(-410), 120 * z, '255,190,110', 0.16); glow(ctx, S(250), Y(-410), 120 * z, '255,190,110', 0.16);
  ctx.fillStyle = '#30281e'; ctx.fillRect(S(-40), Y(-780), 60 * z, 90 * z);
  ctx.fillStyle = 'rgba(180,180,190,0.14)'; for (let k = 0; k < 3; k++) { const sy = Y(-840) - k * 40 * z; ctx.beginPath(); ctx.ellipse(S(-10 + Math.sin(t * 0.7 + k) * 30), sy, (34 + k * 22) * z, (12 + k * 7) * z, 0, 0, 6.283); ctx.fill(); }
  for (const px of [-760, 560, 1460]) {
    ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 10 * z; ctx.beginPath(); ctx.moveTo(S(px), Y(0)); ctx.lineTo(S(px), Y(-640)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S(px - 40), Y(-560)); ctx.lineTo(S(px + 40), Y(-560)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,26,22,0.7)'; ctx.lineWidth = 2.5 * z;
  ctx.beginPath(); ctx.moveTo(S(-760), Y(-600)); ctx.quadraticCurveTo(S(-100), Y(-560), S(560), Y(-600)); ctx.quadraticCurveTo(S(1000), Y(-620), S(1460), Y(-600)); ctx.stroke();
  ctx.fillStyle = '#2c2620'; ctx.fillRect(S(560), Y(-720), 14 * z, 720 * z);
  const off = ramp(t, cueT(6, 13, 0), cueT(6, 13, 0) + 0.9);
  ctx.save(); ctx.translate(S(567), Y(-560)); ctx.rotate(off ? 0.78 : 0);
  ctx.fillStyle = '#b03824'; ctx.fillRect(0, -10 * z, 150 * z, 20 * z); ctx.fillStyle = '#e8e2d2'; ctx.fillRect(0, -10 * z, 60 * z, 20 * z);
  ctx.restore();
  drawTrackW(ctx, L, t, 150);
  if (DEEP && L.zl > 0.5) fogLayer(ctx, cam, t, FOGF[0]);
}
function drawTrackW(ctx, L, t, fy) {
  const S = L.sx, Y = L.sy, z = L.zl, y = Y(fy);
  ctx.fillStyle = '#3a3a3e'; ctx.fillRect(0, y - 34 * z, W, 70 * z);
  ctx.fillStyle = '#4a4238';
  for (let x = -2400; x < 4400; x += 120) ctx.fillRect(S(x), y - 30 * z, 46 * z, 60 * z);
  ctx.strokeStyle = '#8a8e96'; ctx.lineWidth = 7 * z;
  ctx.beginPath(); ctx.moveTo(0, y - 16 * z); ctx.lineTo(W, y - 16 * z); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, y + 16 * z); ctx.lineTo(W, y + 16 * z); ctx.stroke();
}
function drawTrainW(ctx, L, x, t, col, len) {
  const S = L.sx, Y = L.sy, z = L.zl, y = Y(96);
  ctx.fillStyle = col; ctx.fillRect(S(x), y - 190 * z, (len || 900) * z, 150 * z);
  ctx.fillStyle = '#181c26'; ctx.fillRect(S(x), y - 40 * z, (len || 900) * z, 40 * z);
  for (let i = 0; i < Math.floor((len || 900) / 220); i++) { ctx.fillStyle = '#0e121c'; ctx.fillRect(S(x + 40 + i * 220), y - 160 * z, 120 * z, 70 * z); }
  ctx.fillStyle = '#101014';
  for (let i = 0; i < Math.floor((len || 900) / 220); i++) { ctx.beginPath(); ctx.arc(S(x + 90 + i * 220), y + 10, 26 * z, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.arc(S(x + 170 + i * 220), y + 10, 26 * z, 0, 6.283); ctx.fill(); }
}
function drawSchedBg(ctx) {
  ctx.fillStyle = '#0d1220'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,140,180,0.05)';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 96, W, 2);
}
function schTrack(ctx, y, x0, x1, col, w) {
  ctx.strokeStyle = col || '#8a94a6'; ctx.lineWidth = w || 5; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,24,36,0.9)'; ctx.lineWidth = (w || 5) * 0.5; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
}
function schTrain(ctx, x, y, w, col, lbl, t, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = col; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  const r = 12; ctx.beginPath(); ctx.roundRect(x, y - 26, w, 52, r); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0e121c'; for (let i = 0; i < Math.max(1, Math.floor(w / 90)); i++) ctx.fillRect(x + 14 + i * 90, y - 14, 46, 28);
  ctx.restore();
  if (lbl) label(ctx, 'scht' + x + y, lbl, Math.min(x + w / 2, W - 215), y - 48, 30, '#ffd9a8', a == null ? 1 : a, t, 'center');
}
function schBox(ctx, x, y, t, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = '#5c4a34'; ctx.fillRect(x - 34, y - 60, 68, 46);
  ctx.beginPath(); ctx.moveTo(x - 40, y - 60); ctx.lineTo(x, y - 88); ctx.lineTo(x + 40, y - 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9a8'; ctx.fillRect(x - 20, y - 48, 14, 14); ctx.fillRect(x + 6, y - 48, 14, 14);
  ctx.restore();
}
function drawSchematic(ctx, t, mode) {
  drawSchedBg(ctx);
  const sec = sceneAt(t), { f } = shotAt(t);
  if (sec === 1) {
    if (mode === 'intro') {
      schTrack(ctx, 520, 120, 1800);
      schBox(ctx, 960, 520, t);
      label(ctx, 'schl1', 'THE BOX', 960, 600, 40, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schl2', 'ONE SECTION OF LINE', 960, 680, 40, '#c9d4e8', 1, t, 'center');
      const tx = lerp(200, 1720, f); schTrain(ctx, tx, 520, 150, '#7a4a3a', null, t);
    } else if (mode === 'loops') {
      schTrack(ctx, 300, 120, 1800, '#6a7690'); schTrack(ctx, 470, 120, 1800);
      schTrack(ctx, 700, 120, 1800);
      schTrack(ctx, 620, 300, 1620, '#6a7690');
      ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(300, 470); ctx.lineTo(430, 300); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1490, 470); ctx.lineTo(1620, 300); ctx.stroke();
      schBox(ctx, 960, 640, t);
      label(ctx, 'schl3', 'TWO MAIN LINES \u00b7 TWO PASSING LOOPS', 960, 200, 40, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schl4', 'A CROSSOVER BETWEEN THEM', 960, 820, 40, '#c9d4e8', 1, t, 'center');
    } else {
      ctx.globalAlpha = 0.55; schTrack(ctx, 300, 120, 1800, '#6a7690'); schTrack(ctx, 470, 120, 1800); schTrack(ctx, 700, 120, 1800); schTrack(ctx, 620, 300, 1620, '#6a7690'); schBox(ctx, 960, 640, t); ctx.globalAlpha = 1;
      label(ctx, 'schl5', 'QUINTINSHILL \u00b7 CALEDONIAN RAILWAY', 960, 170, 40, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schl6', 'GLASGOW \u2194 CARLISLE, NEAR GRETNA', 960, 690, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 2) {
    if (mode === 'line') {
      const bx = [360, 960, 1560];
      schTrack(ctx, 480, 160, 1760);
      for (let i = 0; i < 3; i++) schBox(ctx, bx[i], 480, t);
      label(ctx, 'schl7', 'THE LINE IS CUT INTO SECTIONS', 960, 250, 40, '#f4ecd8', 1, t, 'center');
      const hi = clamp(f * 3, 0, 2.99), k = Math.floor(hi);
      ctx.strokeStyle = `rgba(255,138,76,${0.5 + 0.4 * Math.sin(t * 5)})`; ctx.lineWidth = 8;
      const x0 = k === 0 ? 360 : k === 1 ? 960 : 1560, x1 = k === 0 ? 960 : 1560;
      ctx.beginPath(); ctx.moveTo(x0, 480); ctx.lineTo(x1, 480); ctx.stroke();
      label(ctx, 'schl8', 'ONE TRAIN PER SECTION \u2014 EVER', 960, 640, 40, '#ffd9a8', 1, t, 'center');
    } else {
      drawInstruments(ctx, t, bellAmp(t));
      label(ctx, 'schl9', 'EACH BOX ASKS THE NEXT BOX \u2014 BY BELL CODE', 960, 880, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 3 && mode === 'rule55') {
    schTrack(ctx, 700, 140, 1780);
    schTrain(ctx, 300, 700, 420, '#7a4a3a', null, t);
    schBox(ctx, 1240, 700, t);
    label(ctx, 'schla', 'TRAIN STANDING ON THE MAIN LINE', 960, 560, 40, '#f4ecd8', 1, t, 'center');
    const wx = lerp(740, 1180, ramp(f, 0.15, 0.55));
    ctx.fillStyle = '#c9d4e8'; ctx.beginPath(); ctx.arc(wx, 730, 16, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx, 746); ctx.lineTo(wx, 790); ctx.stroke();
    label(ctx, 'schlb', 'THE DRIVER SENDS A FIREMAN TO THE BOX', 960, 470, 40, '#ffd9a8', ramp(f, 0.2, 0.3), t, 'center');
  }
  if (sec === 4) {
    if (mode === 'map') {
      schTrack(ctx, 480, 200, 1720);
      schBox(ctx, 340, 480, t); schBox(ctx, 1580, 480, t);
      label(ctx, 'schlc', 'GRETNA', 340, 580, 36, '#c9d4e8', 1, t, 'center');
      label(ctx, 'schld', 'QUINTINSHILL BOX', 1240, 400, 40, '#f4ecd8', 1, t, 'center');
      const tx = lerp(420, 1240, ramp(f, 0.2, 0.7));
      schTrain(ctx, tx, 480, 150, '#7a6a3a', null, t);
      label(ctx, 'schle', 'A MILE AND A HALF ON FOOT \u2014 OR A TRAIN RIDE', 960, 820, 40, '#ffd9a8', ramp(f, 0.3, 0.4), t, 'center');
    } else if (mode === 'scrap') {
      ctx.fillStyle = '#e8e2d2'; ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.04); ctx.fillRect(-320, -220, 640, 440); ctx.restore();
      ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(700, 380 + i * 44); ctx.lineTo(1220, 380 + i * 44); ctx.stroke(); }
      label(ctx, 'schlf', 'MEAKIN\u2019S PAPER NOTES', 960, 240, 44, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schlg', 'NOT THE REGISTER', 960, 850, 40, '#ff8a4c', 1, t, 'center');
      ctx.fillStyle = '#2a2a30'; ctx.save(); ctx.translate(1150 + Math.sin(t * 7) * 8, 420); ctx.rotate(0.8); ctx.fillRect(-6, -50, 12, 70); ctx.restore();
    } else {
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(640, 330, 640, 440);
      ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(680, 380 + i * 44); ctx.lineTo(1240, 380 + i * 44); ctx.stroke(); }
      label(ctx, 'schlh', 'COPIED IN, IN TINSLEY\u2019S HANDWRITING', 960, 240, 44, '#f4ecd8', 1, t, 'center');
      label(ctx, 'schli', 'SO THE BOOK LOOKS AS IF HE WAS ON TIME', 960, 850, 40, '#c9d4e8', 1, t, 'center');
    }
  }
  if (sec === 5) {
    if (mode === 'late') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const t1 = lerp(180, 1500, ramp(f, 0.1, 0.9));
      schTrain(ctx, t1, 420, 300, '#3a4a6a', 'NIGHT SLEEPER \u2014 LATE', t);
      const t2 = lerp(1760, 1300, ramp(f, 0.3, 0.95));
      schTrain(ctx, t2, 420, 260, '#3a4a6a', null, t);
      label(ctx, 'schlj', 'TWO NIGHT SLEEPERS FROM LONDON, RUNNING LATE', 960, 200, 40, '#f4ecd8', 1, t, 'center');
    } else if (mode === 'shunt') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690'); schTrack(ctx, 830, 220, 1700, '#6a7690');
      schBox(ctx, 960, 560, t);
      ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(600, 640); ctx.lineTo(760, 830); ctx.stroke();
      const lx = lerp(960, 380, ramp(f, 0.1, 0.5)), cx = lerp(1760, 1000, ramp(f, 0.45, 0.85));
      schTrain(ctx, lx, 640, 260, '#7a6a3a', 'THE LOCAL', t);
      schTrain(ctx, cx, 830, 300, '#4a4a52', 'EMPTY COAL TRAIN', t);
    } else if (mode === 'stand') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690'); schTrack(ctx, 830, 220, 1700, '#6a7690');
      schBox(ctx, 960, 560, t);
      schTrain(ctx, 700, 640, 320, '#7a6a3a', null, t);
      schTrain(ctx, 980, 830, 300, '#4a4a52', null, t);
      const pu = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(255,138,76,${0.4 + 0.4 * pu})`; ctx.lineWidth = 7;
      ctx.strokeRect(688, 600, 344, 80);
      label(ctx, 'schll', 'A TRAIN IS STANDING ON THE MAIN LINE', 960, 200, 44, '#ff8a4c', 1, t, 'center');
      label(ctx, 'schlm', 'NO BELL SAYS SO', 960, 320, 40, '#c9d4e8', 1, t, 'center');
    } else if (mode === 'arrive') {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const tx = lerp(1820, 760, ramp(f, 0.1, 0.45));
      schTrain(ctx, tx, 420, 260, '#7a6a3a', 'THE LOCAL', t);
      label(ctx, 'schln', 'TINSLEY ARRIVES ON THAT VERY TRAIN', 960, 820, 40, '#f4ecd8', ramp(f, 0.4, 0.5) * bump(t, cueT(5, 9, 0), cueEnd(5, 9), 0.2), t, 'center');
    } else {
      schTrack(ctx, 420, 120, 1800); schTrack(ctx, 640, 120, 1800, '#6a7690');
      schBox(ctx, 960, 560, t);
      const ex = lerp(-500, 2300, ramp(f, 0.05, 0.85));
      schTrain(ctx, ex, 420, 380, '#3a4a6a', t >= cueT(5, 13, 0) ? 'THE 6:38 EXPRESS' : 'UP EXPRESS', t, 0.95);
      ctx.strokeStyle = `rgba(255,255,255,${0.2 * (1 - ramp(f, 0.85, 0.95))})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(960, 460); ctx.lineTo(960, 180); ctx.stroke();
      label(ctx, 'schlo', 'IT RUNS THROUGH THE SECTION \u2014 SAFELY', 960, 820, 40, '#f4ecd8', 1, t, 'center');
    }
  }
  if (sec === 6 && (mode === 'approach' || mode === 'approach2')) {
    schTrack(ctx, 480, 120, 1800);
    schBox(ctx, 1560, 480, t);
    const s = mode === 'approach' ? f : 1;
    const tx = lerp(200, 1120, s);
    schTrain(ctx, tx, 480, 420, '#7a3a2a', 'TROOP TRAIN \u00b7 ABOUT 500 MEN', t);
    ctx.strokeStyle = `rgba(255,80,50,${0.5 + 0.4 * Math.sin(t * 6)})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(1600, 480); ctx.lineTo(1800, 480); ctx.stroke();
    label(ctx, 'schlp', 'THE SIGNAL IS OFF \u2014 THE LINE IS NOT CLEAR', 960, 660, 40, '#ff8a4c', bump(t, cueT(6, 13, 0), cueEnd(6, 13), 0.2), t, 'center');
  }
  if (sec === 9 && mode === 'callbacks') {
    const k = clamp(Math.floor(f * 4.4), 0, 3);
    if (k === 0) { drawBellCU(ctx, t); }
    else if (k === 1) { drawLeverCU(ctx, t, 0.5 + 0.5 * Math.sin(t * 2.4)); }
    else if (k === 2) { ctx.fillStyle = '#e8e2d2'; ctx.fillRect(660, 360, 600, 400); ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(700, 430 + i * 46); ctx.lineTo(1220, 430 + i * 46); ctx.stroke(); } ctx.fillStyle = '#2a2a30'; ctx.save(); ctx.translate(1140 + Math.sin(t * 8) * 10, 470); ctx.rotate(0.8); ctx.fillRect(-7, -60, 14, 84); ctx.restore(); }
    else { drawCollarP(ctx, 960, 540, 150, t, 1); label(ctx, 'cb3', 'THE COLLAR', 960, 850, 40, '#ffd9a8', 1, t, 'center'); }
  }
  if (sec === 9 && mode === 'objects') {
    drawCollarP(ctx, 460, 520, 110, t, 1);
    ctx.fillStyle = '#6a2a24'; ctx.fillRect(830, 420, 260, 200); ctx.fillStyle = '#e8d8a8'; ctx.fillRect(860, 450, 200, 140);
    label(ctx, 'obj1', 'RULE 55', 960, 660, 34, '#f4ecd8', 1, t, 'center');
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1230, 430, 300, 190);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1260, 490 + i * 36); ctx.lineTo(1500, 490 + i * 36); ctx.stroke(); }
    label(ctx, 'obj2', 'THE COLLAR', 460, 700, 34, '#c9d4e8', 1, t, 'center');
    label(ctx, 'obj3', 'THE REGISTER', 1380, 700, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawBellCU(ctx, t) {
  ctx.save(); ctx.translate(960, 480); const sc = 1 + bellAmp(t) * 0.03; ctx.scale(3.2 * sc, 3.2 * sc);
  ctx.fillStyle = '#7a6234'; ctx.beginPath(); ctx.moveTo(-56, 40); ctx.quadraticCurveTo(0, -110, 56, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8843c'; ctx.fillRect(-66, 40, 132, 16);
  ctx.fillStyle = '#5a4626'; ctx.beginPath(); ctx.arc(0, 62, 14, 0, 6.283); ctx.fill();
  ctx.restore();
  const amp = bellAmp(t);
  if (amp > 0.02) { ctx.strokeStyle = `rgba(255,214,150,${0.7 * amp})`; ctx.lineWidth = 6; for (let k = 1; k <= 3; k++) { const rr = 150 + k * 80 + 40 * Math.sin(t * 18); ctx.beginPath(); ctx.arc(960, 470, rr, -2.5, -0.65); ctx.stroke(); ctx.beginPath(); ctx.arc(960, 470, rr, 0.65, 2.5); ctx.stroke(); } }
  label(ctx, 'cb0', 'THE BELL', 960, 850, 40, '#c9d4e8', 1, t, 'center');
}
function drawLeverCU(ctx, t, ang) {
  ctx.save(); ctx.translate(760, 800); ctx.rotate(-ang * 0.5);
  ctx.strokeStyle = '#8a8e9a'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(420, -420); ctx.stroke();
  ctx.fillStyle = '#c8482c'; ctx.fillRect(380, -500, 80, 66);
  ctx.restore();
  drawCollarP(ctx, 1150, 320, 90, t, 1);
  label(ctx, 'cb1', 'THE LEVER', 960, 850, 40, '#c9d4e8', 1, t, 'center');
}
function drawInstruments(ctx, t, amp) {
  for (const [ix, dir] of [[700, 'LINE NORTH'], [1220, 'LINE SOUTH']]) {
    ctx.fillStyle = '#4a3826'; ctx.fillRect(ix - 130, 300, 260, 380);
    ctx.fillStyle = '#33261a'; ctx.fillRect(ix - 110, 320, 220, 300);
    ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(ix, 470, 88, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ix, 470, 88, 0, 6.283); ctx.stroke();
    const na = -2.4 + (amp > 0.02 ? 1.2 + 1.2 * Math.sin(t * 14) : 1.2);
    ctx.strokeStyle = amp > 0.02 ? '#ff8a4c' : '#8a94a6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ix, 470); ctx.lineTo(ix + Math.cos(na) * 70, 470 + Math.sin(na) * 70); ctx.stroke();
    label(ctx, 'inst' + ix, dir, ix, 760, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawRouteMap(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.strokeStyle = '#6a7690'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(300, 460); ctx.lineTo(1000, 460); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1140, 460); ctx.quadraticCurveTo(1400, 420, 1660, 460); ctx.stroke();
  label(ctx, 'rt1', 'LARBERT', 300, 560, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'rt2', 'LIVERPOOL', 1000, 560, 40, '#f4ecd8', 1, t, 'center');
  label(ctx, 'rt3', 'GALLIPOLI', 1660, 560, 40, '#f4ecd8', 1, t, 'center');
  const tx = lerp(320, 960, ramp(f, 0.1, 0.5));
  schTrain(ctx, tx, 460, 160, '#7a3a2a', null, t);
    const sx = lerp(1140, 1660, ramp(f, 0.55, 0.95));
  ctx.fillStyle = '#4a5a7a'; ctx.beginPath(); ctx.moveTo(sx - 60, 460); ctx.lineTo(sx + 60, 460); ctx.lineTo(sx + 30, 510); ctx.lineTo(sx - 30, 510); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d4e8'; ctx.fillRect(sx - 16, 410, 32, 44);
  label(ctx, 'rt5', 'THEN THE ARMY TOOK THEM SOUTH', 960, 800, 40, '#c9d4e8', ramp(f, 0.6, 0.7), t, 'center');
}
function drawCarriage(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#5c4632'; ctx.fillRect(360, 420, 1200, 240);
  ctx.fillStyle = '#4a3828'; ctx.fillRect(360, 420, 1200, 26); ctx.fillRect(360, 634, 1200, 26);
  for (let i = 0; i < 8; i++) {
    const wx = 420 + i * 140;
    ctx.fillStyle = '#1a140e'; ctx.fillRect(wx, 480, 90, 90);
    const lit = 0.4 + 0.6 * hash(i + 2);
    glow(ctx, wx + 45, 525, 80, '255,190,110', 0.12 * lit);
    ctx.fillStyle = `rgba(255,214,150,${0.25 * lit})`; ctx.fillRect(wx + 8, 488, 74, 74);
  }
  ctx.fillStyle = '#101014'; ctx.beginPath(); ctx.arc(480, 680, 34, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.arc(1440, 680, 34, 0, 6.283); ctx.fill();
  label(ctx, 'crg2', 'GAS RESERVOIRS UNDER THE FLOOR', 960, 830, 40, '#c9d4e8', ramp(f, 0.4, 0.55), t, 'center');
}
function drawCount(ctx, t, f, col) {
  drawSchedBg(ctx);
  ctx.font = 'bold 150px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  const nw = ctx.measureText('226 \u2013 230').width;
  claim('cnt1', 960 - nw / 2 - 16, 340, nw + 32, 170, t);
  ctx.strokeText('226 \u2013 230', 960, 425); ctx.fillStyle = col; ctx.fillText('226 \u2013 230', 960, 425);
  label(ctx, 'cnt2', 'DEAD \u00b7 COUNTS DIFFER \u00b7 THE ROLL WAS LOST', 960, 545, 36, '#f4ecd8', 1, t, 'center');
}
function drawPlaque(ctx, t, f) {
  drawSchedBg(ctx);
  ctx.fillStyle = '#6a6a70'; ctx.fillRect(660, 420, 600, 320);
  ctx.fillStyle = '#7a7a80'; ctx.fillRect(680, 440, 560, 280);
  label(ctx, 'plq', 'REMEMBERED AT LARBERT STATION', 960, 290, 44, '#f4ecd8', ramp(f, 0.2, 0.35), t, 'center');
}
function drawChairs(ctx, t) {
  drawSchedBg(ctx);
  for (const [cx, lean] of [[820, -0.05], [1100, 0.05]]) {
    ctx.save(); ctx.translate(cx, 660); ctx.rotate(lean);
    ctx.strokeStyle = '#9aa0ac'; ctx.fillStyle = '#7c828e'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(-58, -210); ctx.moveTo(-58, -210); ctx.lineTo(52, -210); ctx.moveTo(52, -210); ctx.lineTo(52, -60); ctx.stroke();
    ctx.fillRect(-70, -22, 150, 20);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-64, 120); ctx.moveTo(56, 0); ctx.lineTo(70, 120); ctx.moveTo(-30, -10); ctx.lineTo(-38, 118); ctx.moveTo(34, -10); ctx.lineTo(44, 118); ctx.stroke();
    ctx.strokeStyle = '#6a7080'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-58, -150); ctx.lineTo(52, -150); ctx.moveTo(-58, -90); ctx.lineTo(52, -90); ctx.stroke();
    ctx.restore();
  }
  glow(ctx, 960, 400, 500, '200,215,240', 0.07);
}
function drawTrackCircuit(ctx, t, f) {
  drawSchedBg(ctx);
  schTrack(ctx, 620, 260, 1660);
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 4; ctx.setLineDash([22, 18]); ctx.lineDashOffset = -t * 120;
  ctx.beginPath(); ctx.moveTo(300, 620); ctx.lineTo(300, 620); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1660, 620); ctx.lineTo(1660, 620); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#4a5a7a'; ctx.fillRect(250, 560, 100, 130);
  label(ctx, 'tc1', 'BATTERY', 300, 780, 36, '#c9d4e8', 1, t, 'center');
  ctx.fillStyle = '#10141f'; ctx.beginPath(); ctx.arc(1620, 620, 60, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#8a94a6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1620, 620, 60, 0, 6.283); ctx.stroke();
  const na = -2.2 + 1.4 * clamp(f * 2, 0, 1);
  ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1620, 620); ctx.lineTo(1620 + Math.cos(na) * 46, 620 + Math.sin(na) * 46); ctx.stroke();
  label(ctx, 'tc2', 'RELAY', 1620, 780, 36, '#c9d4e8', 1, t, 'center');
  ctx.strokeStyle = 'rgba(255,217,168,0.75)'; ctx.lineWidth = 4; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(300, 560); ctx.lineTo(300, 500); ctx.lineTo(1660, 500); ctx.lineTo(1660, 556); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, 'tc3', 'THE CURRENT FLOWS THROUGH THE RAILS \u2014 WHEELS SHORT IT', 960, 420, 38, '#f4ecd8', 1, t, 'center');
  label(ctx, 'tc4', 'THE SIGNAL CANNOT CLEAR WHILE THE LINE IS OCCUPIED', 960, 840, 40, '#ffd9a8', ramp(f, 0.3, 0.45), t, 'center');
}
function drawPages(ctx, t, f) {
  drawSchedBg(ctx);
  for (let i = 0; i < 12; i++) { const yy = 700 - i * 22; ctx.fillStyle = i % 2 ? '#e8e2d2' : '#f0ead8'; ctx.fillRect(700, yy - 14, 520, 20); }
  ctx.font = 'bold 44px CapFont'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40,40,48,0.8)'; ctx.fillText('...', 960, 300);
}
function drawGates(ctx, t, f) {
  drawSchedBg(ctx);
  schTrack(ctx, 560, 200, 1720);
  const op = ramp(f, 0.2, 0.8);
  for (const gx of [760, 1160]) {
    ctx.save(); ctx.translate(gx, 620); ctx.rotate(-op * 1.35);
    ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(430, 0); ctx.stroke();
    ctx.lineWidth = 12;
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#c9d4e8' : '#c8482c'; ctx.beginPath(); ctx.moveTo(i * 120 - 60, -16); ctx.lineTo(i * 120 + 60, 16); ctx.stroke(); }
    ctx.fillStyle = '#8a8e9a'; ctx.beginPath(); ctx.arc(-90, 0, 26, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#5a6070'; ctx.fillRect(-104, -8, 28, 130);
    ctx.restore();
  }
}
function drawSc0(ctx, cam, t) {
  drawBoxInt(ctx, layer(cam, 1), t);
  const L = layer(cam, 1), { sec, shot, f } = shotAt(t);
  const F = keeperFace(t), pal = keeperPal(t);
  if (shot === 1) fig(ctx, L, -520, 0, PALS.night, keeperPose(t), { psi: 0, gx: 0.7, blink: blinkAmt(t) }, t);
  if (shot === 3) fig(ctx, L, -500, 0, PALS.night, keeperPose(t), { psi: 0, gx: 0.7, blink: blinkAmt(t) }, t);
  if (shot >= 1) fig(ctx, L, kpos(t).x, 0, pal, keeperPose(t), F, t);
}
function drawSc1(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot <= 1) { drawBoxExt(ctx, cam, t); const L = layer(cam, 1); if (shot === 0 || shot === 1) fig(ctx, L, kpos(t).x, 0, keeperPal(t), keeperPose(t), keeperFace(t), t); }
  else drawSchematic(ctx, t, shot === 2 ? 'intro' : shot === 3 ? 'loops' : 'why');
}
function drawSc2(ctx, cam, t) {
  const { shot } = shotAt(t);
  if (shot <= 2) drawSchematic(ctx, t, shot === 0 ? 'inst' : shot === 1 ? 'line' : 'line');
  else { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); fig(ctx, L, kpos(t).x, 0, keeperPal(t), keeperPose(t), keeperFace(t), t); }
  if (shot === 5) { const L = layer(cam, 1); drawTrainW(ctx, L, 500 + Math.sin(t * 0.8) * 8, t, '#7a6a3a', 700); }
}
function drawSc3(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot === 0 || shot === 1) { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); if (shot === 0) fig(ctx, L, -180, 0, keeperPal(t), keeperPose(t), keeperFace(t), t); }
  else if (shot === 2) drawSchematic(ctx, t, 'rule55');
  else if (shot === 3) { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); fig(ctx, L, 60, 0, keeperPal(t), keeperPose(t), keeperFace(t), t); }
  else {
    drawSchedBg(ctx);
    drawCollarP(ctx, 460, 520, 110, t, 1);
    ctx.fillStyle = '#6a2a24'; ctx.fillRect(830, 420, 260, 200); ctx.fillStyle = '#e8d8a8'; ctx.fillRect(860, 450, 200, 140);
    label(ctx, 'obj1b', 'RULE 55', 960, 660, 34, '#f4ecd8', 1, t, 'center');
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1230, 430, 300, 190);
    ctx.strokeStyle = 'rgba(60,60,80,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1260, 490 + i * 36); ctx.lineTo(1500, 490 + i * 36); ctx.stroke(); }
    label(ctx, 'obj2b', 'THE COLLAR', 460, 700, 34, '#c9d4e8', 1, t, 'center');
    label(ctx, 'obj3b', 'THE REGISTER', 1380, 700, 34, '#c9d4e8', 1, t, 'center');
  }
}
function drawSc4(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot <= 1) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    const Me = { psi: 1, gx: 0.5, blink: blinkAmt(t) }, Ti = { psi: 0, gx: -0.5, blink: blinkAmt(t) };
    fig(ctx, L, -160, 0, PALS.night, shot === 0 ? POSE('stand') : POSE('stare'), Me, t);
    fig(ctx, L, 60, 0, PALS.brown, shot === 0 ? POSE('stand') : POSE('stare'), Ti, t);
  } else if (shot === 2) drawSchematic(ctx, t, 'map');
  else if (shot === 3) drawSchematic(ctx, t, 'map');
  else if (shot === 4 || shot === 5) { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); fig(ctx, L, 40, 0, keeperPal(t), POSE('write'), keeperFace(t), t); }
  else { drawBoxInt(ctx, layer(cam, 1), t); ctx.fillStyle = 'rgba(6,9,18,0.45)'; ctx.fillRect(0, 0, W, H); const L = layer(cam, 1); fig(ctx, L, 40, 0, keeperPal(t), POSE('write'), keeperFace(t), t); }
}
function drawSc5(ctx, cam, t, st) {
  const { shot } = shotAt(t);
  if (shot === 0) { drawBoxExt(ctx, cam, t); drawTrainW(ctx, layer(cam, 1), lerp(-1120, 700, ramp(st.f, 0.06, 0.9)), t, '#3a4a6a', 900); }
  else if (shot >= 1 && shot <= 3) drawSchematic(ctx, t, shot === 1 ? 'shunt' : shot === 2 ? 'stand' : 'arrive');
  else if (shot === 4) { drawBoxInt(ctx, layer(cam, 1), t); const L = layer(cam, 1); fig(ctx, L, -40, 0, PALS.brown, POSE('stand'), keeperFace(t), t); fig(ctx, L, -300, 0, PALS.brown, POSE('stand'), { psi: 1, gx: 0.4, blink: blinkAmt(t) }, t); fig(ctx, L, 200, 0, PALS.grey2, POSE('stand'), { psi: 1, gx: -0.4, blink: blinkAmt(t) }, t); }
  else if (shot === 5) drawSchematic(ctx, t, 'express');
  else { drawBoxInt(ctx, layer(cam, 1), t); }
}
function drawSc6(ctx, cam, t, st) {
  if (shotAt(t).shot === 0) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    fig(ctx, L, -140, 0, PALS.brown, keeperPose(t), keeperFace(t), t);
    fig(ctx, L, -380, 0, PALS.grey2, POSE('stand'), { psi: 1, gx: 0.5, blink: blinkAmt(t) }, t);
    fig(ctx, L, -640, 0, PALS.night, POSE('stand'), { psi: 0, gx: 0.6, blink: blinkAmt(t) }, t);
  } else if (shotAt(t).shot <= 2) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1);
    fig(ctx, L, -240, 0, PALS.brown, keeperPose(t), keeperFace(t), t);
  } else drawSchematic(ctx, t, shotAt(t).shot === 3 ? 'approach' : 'approach2');
}
function drawSc7(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0) drawRouteMap(ctx, t, f);
  else if (shot === 1) drawCarriage(ctx, t, f);
  else if (shot === 2) drawCount(ctx, t, f, '#ff8a4c');
  else drawPlaque(ctx, t, f);
}
function drawSc8(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0 || shot === 1) drawChairs(ctx, t);
  else if (shot === 2 || shot === 3) {
    if (t >= cueT(8, 12, 0) - 0.25 && t <= cueEnd(8, 13) + 0.1) {
      ctx.fillStyle = '#0c101c'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1a2233'; ctx.fillRect(0, 700, W, 60);
      ctx.strokeStyle = '#3a4356'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 722); ctx.lineTo(W, 722); ctx.moveTo(0, 740); ctx.lineTo(W, 740); ctx.stroke();
    } else drawTrackCircuit(ctx, t, f);
  }
  else if (shot === 4) drawPages(ctx, t, f);
  else drawGates(ctx, t, f);
}
function drawSc9(ctx, cam, t, st) {
  const { shot, f } = shotAt(t);
  if (shot === 0) { drawBoxExt(ctx, cam, t); }
  else if (shot === 1) drawSchematic(ctx, t, 'callbacks');
  else if (shot === 2) drawSchematic(ctx, t, 'objects');
  else if (shot === 3) {
    drawBoxInt(ctx, layer(cam, 1), t);
    const L = layer(cam, 1), F = { psi: 1, gx: 0.4, blink: blinkAmt(t) };
    const d = fig(ctx, L, -140, 0, keeperPal(t), POSE('hands'), F, t, 0.9);
    drawCollarP(ctx, L.sx(-140), L.sy(-240), 66 * L.zl * 0.9, t, 1);
  }
  else { drawBoxInt(ctx, layer(cam, 1), t); ctx.fillStyle = 'rgba(6,9,18,0.55)'; ctx.fillRect(0, 0, W, H); }
}
// @@RENDERFRAME@@
function renderFrame(ctx, t) {
  RECTS.length = 0;
  const st = shotAt(t), sec = st.sec, cam = camAt(t);
  if (isBlack(t)) {
    ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
    overlays(ctx, t);
    captions(ctx, t);
    return;
  }
  if (DEEP) { cam.x += 3 * Math.sin(t * 0.7); cam.y += 2.5 * Math.sin(t * 1.1 + 1); }
  const ext = (sec === 1 && st.shot <= 1) || (sec === 5 && st.shot === 0) || (sec === 9 && st.shot === 0);
  ctx.fillStyle = ext ? skyAt(t).bot : '#3a3f52'; ctx.fillRect(0, 0, W, H);
  if (sec === 0) drawSc0(ctx, cam, t);
  else if (sec === 1) drawSc1(ctx, cam, t);
  else if (sec === 2) drawSc2(ctx, cam, t);
  else if (sec === 3) drawSc3(ctx, cam, t, st);
  else if (sec === 4) drawSc4(ctx, cam, t, st);
  else if (sec === 5) drawSc5(ctx, cam, t, st);
  else if (sec === 6) drawSc6(ctx, cam, t, st);
  else if (sec === 7) drawSc7(ctx, cam, t, st);
  else if (sec === 8) drawSc8(ctx, cam, t, st);
  else drawSc9(ctx, cam, t, st);
  if (DEEP) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const sx = (((hash(i) * 2300 + t * (30 + 300 * wind(t) * hash(i + 3))) % 2300) + 2300) % 2300 - 200, sy = hash(i + 8) * H; ctx.fillStyle = `rgba(230,238,255,${0.06 + 0.06 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 2) * 3, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (let i = 1; i < SEC.length; i++) { const bt = SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.34 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, 480, W / 2, H * 0.5, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${DEEP ? 0.5 : 0.28})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlays(ctx, t);
  if (sec === 9) drawEndCardText(ctx, t);
  captions(ctx, t);
  const fo = ramp(t, DUR - 1.0, DUR); if (fo > 0) { ctx.fillStyle = `rgba(3,5,12,${fo})`; ctx.fillRect(0, 0, W, H); }
}
