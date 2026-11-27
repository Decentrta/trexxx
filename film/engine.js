"use strict";
(function (root, factory) {
  const E = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = E;
  if (root && typeof root === "object") root.__BODOMengine = E;
})(typeof self !== "undefined" ? self : this, function () {
  const W = 1920, H = 1080;
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeIO = smooth;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seeded(t, salt) { return mulberry32((Math.floor(t * 30) * 2654435761 + (salt | 0)) | 0); }

  function kfs(kf, t) {
    if (t <= kf[0][0]) return kf[0][1];
    for (let i = 0; i < kf.length - 1; i++) {
      const a = kf[i], b = kf[i + 1];
      if (t <= b[0]) return lerp(a[1], b[1], easeIO((t - a[0]) / ((b[0] - a[0]) || 1)));
    }
    return kf[kf.length - 1][1];
  }
  function kfl(kf, t) {
    if (t <= kf[0][0]) return kf[0][1];
    for (let i = 0; i < kf.length - 1; i++) {
      const a = kf[i], b = kf[i + 1];
      if (t <= b[0]) return lerp(a[1], b[1], clamp((t - a[0]) / ((b[0] - a[0]) || 1), 0, 1));
    }
    return kf[kf.length - 1][1];
  }
  function kf2(kf, t) {
    if (t <= kf[0][0]) return [kf[0][1], kf[0][2]];
    for (let i = 0; i < kf.length - 1; i++) {
      const a = kf[i], b = kf[i + 1];
      if (t <= b[0]) {
        const u = easeIO((t - a[0]) / ((b[0] - a[0]) || 1));
        return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
      }
    }
    const L = kf[kf.length - 1];
    return [L[1], L[2]];
  }

  function kf3(kf, t) {
    if (t <= kf[0][0]) return [kf[0][1], kf[0][2], kf[0][3]];
    for (let i = 0; i < kf.length - 1; i++) {
      const a = kf[i], b = kf[i + 1];
      if (t <= b[0]) {
        const u = easeIO((t - a[0]) / ((b[0] - a[0]) || 1));
        return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];
      }
    }
    const L = kf[kf.length - 1];
    return [L[1], L[2], L[3]];
  }

  function sceneAt(t, S) {
    const tl = S.timeline;
    for (let i = 0; i < tl.length; i++) if (t >= tl[i].t0 && t < tl[i].t1) return tl[i];
    return tl[tl.length - 1];
  }

  function cameraAt(t, S) {
    const sc = sceneAt(t, S);
    const k = S.cam[sc.id] || S.cam.int;
    const v = kf3(k, t);
    let cx = v[0], cy = v[1], zoom = v[2];
    if (sc.id === "run" || sc.id === "runflip") cx = 411 + (t - S.times.runStart) * 3.4 * S.ppm;
    if (sc.id === "runflip") cy = 400 - (t - 157) * 4;
    return { cx, cy, zoom, sc };
  }

  function worldToScreen(cam, wx, wy) {
    return [W / 2 + (wx - cam.cx) * cam.zoom, H / 2 - (wy - cam.cy) * cam.zoom];
  }

  function applyCam(g, cam, flipY) {
    g.translate(W / 2, H / 2);
    g.scale(cam.zoom, flipY ? cam.zoom : -cam.zoom);
    g.translate(-cam.cx, -cam.cy);
  }

  function ik(hx, hy, ax, ay, l1, l2, dir) {
    let dx = ax - hx, dy = ay - hy;
    let d = Math.hypot(dx, dy);
    const m = l1 + l2 - 0.5;
    if (d > m) { const s = m / d; dx *= s; dy *= s; d = m; }
    if (d < 1) { dx = 1; dy = dy || -1; d = Math.hypot(dx, dy); }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
    const ux = dx / d, uy = dy / d;
    return [hx + ux * a - uy * h * dir, hy + uy * a + ux * h * dir];
  }

  function gait(dist, q, stepLen, duty, lift) {
    const p = dist / stepLen;
    const fl = Math.floor(p);
    let nStrike = (fl % 2 === q) ? fl : fl - 1;
    const ts = p - nStrike;
    const stanceDur = 2 * duty;
    if (ts < stanceDur) return { x: stepLen * (nStrike + duty), y: 0, swing: 0 };
    const prog = (ts - stanceDur) / (2 - stanceDur);
    return {
      x: stepLen * (nStrike + duty) + 2 * stepLen * prog,
      y: lift * Math.sin(Math.PI * prog),
      swing: Math.sin(Math.PI * prog)
    };
  }

  function makeRig(ch, S) {
    const hpx = ch.height * S.ppm;
    const hipH = 0.525 * hpx;
    const thigh = (hipH + 0.03 * S.ppm) / 2;
    const shin = thigh;
    const torso = 0.30 * hpx;
    const ua = 0.185 * hpx, fa = 0.17 * hpx;
    const headR = ch.headR * S.ppm;
    return { hpx, hipH, thigh, shin, torso, ua, fa, headR };
  }

  function drawStick(g, ch, o) {
    const R = makeRig(ch, o.S);
    const f = o.facing || 1;
    const z = o.zoom || 1;
    const hip = o.hip;
    const lean = o.lean || 0;
    const jx = o.jitter ? Math.sin(o.t * 17.3) * o.jitter : 0;
    const jy = o.jitter ? Math.cos(o.t * 13.7) * o.jitter * 0.7 : 0;

    const neckX = hip[0] + jx + Math.sin(lean) * R.torso * f;
    const neckY = hip[1] + jy + Math.cos(lean) * R.torso;
    const shX = lerp(hip[0] + jx, neckX, 0.9), shY = lerp(hip[1] + jy, neckY, 0.9);
    const headA = o.headA || 0;
    const headX = neckX + Math.sin(lean + headA) * (R.headR * 1.25) * f;
    const headY = neckY + Math.cos(lean + headA) * (R.headR * 1.25);

    g.strokeStyle = o.color || ch.color;
    g.lineWidth = (ch.lw * (o.lwMul || 1)) / z;
    g.lineCap = "round";
    g.lineJoin = "round";

    g.beginPath();
    g.moveTo(hip[0] + jx, hip[1] + jy);
    g.lineTo(neckX, neckY);
    g.stroke();

    const feet = o.feet;
    const kneeDir = (o.kneeDir === undefined ? 1 : o.kneeDir);
    for (let i = 0; i < 2; i++) {
      const ax = feet[i][0], ay = feet[i][1];
      const k = ik(hip[0] + jx, hip[1] + jy, ax, ay, R.thigh, R.shin, kneeDir * f);
      g.beginPath();
      g.moveTo(hip[0] + jx, hip[1] + jy);
      g.lineTo(k[0], k[1]);
      g.lineTo(ax, ay);
      g.stroke();
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ax + 0.16 * o.S.ppm * f * (o.toeMul || 1), ay);
      g.stroke();
    }

    const hands = [];
    for (let i = 0; i < 2; i++) {
      const arm = i === 0 ? (o.armsL || {}) : (o.armsR || {});
      let ex, ey, hx2, hy2;
      if (arm.target) {
        const e = ik(shX, shY, arm.target[0], arm.target[1], R.ua, R.fa, arm.dir === undefined ? -1 : arm.dir);
        ex = e[0]; ey = e[1];
        hx2 = arm.target[0]; hy2 = arm.target[1];
        const ddx = hx2 - shX, ddy = hy2 - shY, dd = Math.hypot(ddx, ddy);
        const m = R.ua + R.fa - 0.5;
        if (dd > m) { hx2 = shX + ddx * m / dd; hy2 = shY + ddy * m / dd; }
      } else {
        const a1 = arm.a1 || 0, a2 = arm.a2 || 0;
        ex = shX + Math.sin(a1) * R.ua * f;
        ey = shY - Math.cos(a1) * R.ua;
        hx2 = ex + Math.sin(a1 + a2) * R.fa * f;
        hy2 = ey - Math.cos(a1 + a2) * R.fa;
      }
      g.beginPath();
      g.moveTo(shX, shY);
      g.lineTo(ex, ey);
      g.lineTo(hx2, hy2);
      g.stroke();
      hands.push([hx2, hy2]);
    }

    g.beginPath();
    g.arc(headX, headY, R.headR, 0, TAU);
    g.stroke();

    const head = { x: headX, y: headY, r: R.headR };
    if (!o.noFace) drawFace(g, ch, head, f, z, o);
    if (ch.bandage) drawBandage(g, head, f, z);
    if (ch.cap) drawCap(g, ch, head, f, z);
    if (ch.beanie) drawBeanie(g, ch, head, z);

    if (o.blanket) drawBlanket(g, hip, neckX, neckY, f, z, o.t);

    if (o.sweat) drawSweat(g, head, f, z, o.t, o.S);
    if (o.tears) drawTears(g, head, f, z, o.t);

    return { hands, head, neck: [neckX, neckY], sh: [shX, shY], hip: [hip[0] + jx, hip[1] + jy] };
  }

  function drawFace(g, ch, head, f, z, o) {
    if (ch.shadowFace) {
      g.fillStyle = "rgba(0,0,0,0.55)";
      g.beginPath(); g.arc(head.x, head.y, head.r * 0.98, 0, TAU); g.fill();
      if (o.glint) {
        g.fillStyle = "rgba(220,230,240,0.85)";
        g.beginPath(); g.arc(head.x + head.r * 0.45 * f, head.y + head.r * 0.1, head.r * 0.09, 0, TAU); g.fill();
      }
      return;
    }
    if (!ch.shadowFace) {
      g.fillStyle = "rgba(165,176,186,0.22)";
      g.beginPath(); g.arc(head.x, head.y, head.r * 0.97, 0, TAU); g.fill();
    }
    const er = o.eyeR || head.r * 0.13;
    const exf = head.r * 0.42 * f;
    const dark = o.eyesBlack ? "#000000" : "#101216";
    g.fillStyle = dark;
    g.beginPath(); g.arc(head.x + exf * 0.55, head.y + head.r * 0.12, er * (o.fear ? 1.5 : 1), 0, TAU); g.fill();
    g.beginPath(); g.arc(head.x + exf * 1.25, head.y + head.r * 0.05, er * (o.fear ? 1.5 : 1) * 0.92, 0, TAU); g.fill();
    const mx = head.x + head.r * 0.55 * f, my = head.y - head.r * 0.5;
    g.strokeStyle = dark;
    g.lineWidth = head.r * 0.11;
    g.beginPath();
    if (o.mouth === "smile") { g.moveTo(mx - head.r * 0.3 * f, my - head.r * 0.1); g.quadraticCurveTo(mx, my - head.r * 0.45, mx + head.r * 0.3 * f, my - head.r * 0.1); }
    else if (o.mouth === "open" || o.mouth === "terror") {
      g.moveTo(mx, my);
      g.quadraticCurveTo(mx + head.r * 0.1 * f, my - head.r * (o.mouth === "terror" ? 0.6 : 0.35), mx + head.r * 0.05 * f, my - head.r * (o.mouth === "terror" ? 0.75 : 0.45));
    } else { g.moveTo(mx - head.r * 0.22 * f, my); g.lineTo(mx + head.r * 0.22 * f, my); }
    g.stroke();
  }

  function drawBandage(g, head, f, z) {
    g.strokeStyle = "#ded9c8";
    g.lineWidth = head.r * 0.42;
    g.beginPath();
    g.moveTo(head.x - head.r * 0.95, head.y + head.r * 0.35);
    g.quadraticCurveTo(head.x, head.y + head.r * 0.75, head.x + head.r * 0.95, head.y + head.r * 0.25);
    g.stroke();
    g.lineWidth = head.r * 0.16;
    g.beginPath();
    g.moveTo(head.x - head.r * 0.5, head.y + head.r * 1.05);
    g.lineTo(head.x - head.r * 0.9, head.y + head.r * 1.5);
    g.stroke();
  }

  function drawCap(g, ch, head, f, z) {
    g.fillStyle = "#2e3527";
    g.beginPath();
    g.arc(head.x, head.y + head.r * 0.15, head.r * 1.06, Math.PI * 0.05, Math.PI * 0.95);
    g.fill();
    g.fillRect(head.x, head.y + head.r * 0.05, head.r * 1.15 * f, head.r * 0.22);
  }

  function drawBeanie(g, ch, head, z) {
    g.fillStyle = ch.beanie;
    g.beginPath();
    g.arc(head.x, head.y + head.r * 0.2, head.r * 1.08, 0, Math.PI);
    g.fill();
  }

  function drawBlanket(g, hip, neckX, neckY, f, z, t) {
    const sh = 0.09 * 170;
    g.fillStyle = "#4d555c";
    g.beginPath();
    g.moveTo(hip[0] - 0.34 * 170, hip[1] + 0.05 * 170);
    g.lineTo(neckX - 0.16 * 170, neckY + 0.05 * 170);
    g.lineTo(neckX + 0.16 * 170, neckY - 0.02 * 170);
    g.lineTo(hip[0] + 0.42 * 170, hip[1] + 0.02 * 170);
    g.lineTo(hip[0] + 0.34 * 170, hip[1] - 0.16 * 170);
    g.lineTo(hip[0] - 0.26 * 170, hip[1] - 0.16 * 170);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(20,24,28,0.5)";
    g.lineWidth = 1.5 / z;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(hip[0] - 0.22 * 170 + i * 0.16 * 170, hip[1] - 0.1 * 170);
      g.lineTo(hip[0] - 0.1 * 170 + i * 0.18 * 170, hip[1] + 0.04 * 170);
      g.stroke();
    }
  }

  function drawSweat(g, head, f, z, t, S) {
    const rnd = seeded(t, 91);
    g.fillStyle = "rgba(150,200,230,0.8)";
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.7 + rnd() * 3) % 1;
      const sx = head.x + (rnd() - 0.2) * head.r * 1.6 * f;
      const sy = head.y + head.r * (0.2 + rnd() * 0.6) - ph * 0.13 * S.ppm;
      g.beginPath();
      g.arc(sx, sy, 1.6 / z + 0.8, 0, TAU);
      g.fill();
    }
  }

  function drawTears(g, head, f, z, t) {
    g.strokeStyle = "rgba(160,205,235,0.85)";
    g.lineWidth = 2 / z;
    const wig = Math.sin(t * 9) * head.r * 0.08;
    g.beginPath();
    g.moveTo(head.x + head.r * 0.25 * f, head.y - head.r * 0.05);
    g.quadraticCurveTo(head.x + head.r * (0.05 + wig * 0.02) * f, head.y - head.r * 0.9, head.x + head.r * 0.3 * f + wig, head.y - head.r * 1.5);
    g.stroke();
    g.beginPath();
    g.moveTo(head.x + head.r * 0.95 * f, head.y - head.r * 0.1);
    g.quadraticCurveTo(head.x + head.r * 0.8 * f, head.y - head.r * 0.9, head.x + head.r * 0.85 * f + wig, head.y - head.r * 1.6);
    g.stroke();
  }

  function drawRock(g, p, z, t) {
    const r = 0.085 * 170;
    const rnd = mulberry32(777);
    g.fillStyle = "#211e1b";
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const rr = r * (0.8 + rnd() * 0.4);
      const px = p[0] + Math.cos(a) * rr, py = p[1] + Math.sin(a) * rr;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
    g.fill();
    g.fillStyle = "#4a1210";
    g.beginPath();
    g.arc(p[0] - r * 0.2, p[1] + r * 0.15, r * 0.42, 0, TAU);
    g.fill();
  }

  function drawRecorder(g, x, y, t, T) {
    const w = 0.2 * 170, h = 0.09 * 170;
    g.fillStyle = "#2a2e33";
    g.fillRect(x - w / 2, y, w, h);
    g.strokeStyle = "#171a1d";
    g.lineWidth = 2;
    g.strokeRect(x - w / 2, y, w, h);
    const spin = t < T.rewind ? t * 5 : -(t - T.rewind) * 40 + (T.rewind * 5);
    for (const s of [-1, 1]) {
      g.fillStyle = "#101215";
      g.beginPath(); g.arc(x + s * 0.045 * 170, y + h * 0.62, 0.021 * 170, 0, TAU); g.fill();
      g.strokeStyle = "#5a636c";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x + s * 0.045 * 170 - Math.cos(spin) * 0.018 * 170, y + h * 0.62 - Math.sin(spin) * 0.018 * 170);
      g.lineTo(x + s * 0.045 * 170 + Math.cos(spin) * 0.018 * 170, y + h * 0.62 + Math.sin(spin) * 0.018 * 170);
      g.stroke();
    }
  }

  function drawPhoto(g, x, y, t) {
    const w = 0.11 * 170, h = 0.14 * 170;
    g.fillStyle = "#cfc9bd";
    g.fillRect(x - w / 2, y, w, h);
    g.strokeStyle = "#3a3f45";
    g.lineWidth = 1.6;
    g.strokeRect(x - w / 2, y, w, h);
    g.strokeStyle = "#22262b";
    g.beginPath();
    g.moveTo(x - w * 0.3, y + h * 0.25);
    g.lineTo(x + w * 0.15, y + h * 0.6);
    g.lineTo(x + w * 0.32, y + h * 0.3);
    g.stroke();
    g.fillStyle = "#571712";
    g.beginPath();
    g.ellipse(x + w * 0.05, y + h * 0.42, w * 0.14, h * 0.1, 0.5, 0, TAU);
    g.fill();
  }

  function drawFolder(g, x, y) {
    const w = 0.14 * 170, h = 0.2 * 170;
    g.fillStyle = "#8f7b52";
    g.save();
    g.translate(x, y);
    g.rotate(0.06);
    g.fillRect(-w, -h * 0.1, w * 2, h);
    g.restore();
  }

  const INT = { x0: 0, x1: 6 * 170, wallH: 2.7 * 170 };
  const TBL = { cx: 3 * 170, half: 0.85 * 170, top: 0.75 * 170 };

  function sceneInt(g, t, S, cam, zoom) {
    const T = S.times;
    g.fillStyle = "#0a0d11";
    g.fillRect(INT.x0, 0, INT.x1 - INT.x0, INT.wallH);
    g.fillStyle = "#06080b";
    g.fillRect(INT.x0, INT.wallH * 0.62, INT.x1 - INT.x0, INT.wallH * 0.38);
    g.fillStyle = "#04060a";
    g.fillRect(INT.x0 - 600, -0.62 * 170, INT.x1 - INT.x0 + 1200, 0.62 * 170);
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 2 / zoom;
    g.beginPath(); g.moveTo(INT.x0, 0); g.lineTo(INT.x1, 0); g.stroke();
    g.beginPath(); g.moveTo(INT.x0, INT.wallH); g.lineTo(INT.x1, INT.wallH); g.stroke();

    const dr = seeded(t, 3);
    g.strokeStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < 6; i++) {
      const sx = INT.x0 + dr() * (INT.x1 - INT.x0);
      g.beginPath(); g.moveTo(sx, dr() * 1.2 * 170); g.lineTo(sx + (dr() - 0.5) * 30, dr() * 1.6 * 170); g.stroke();
    }

    g.fillStyle = "#080b0e";
    g.fillRect(0.3 * 170, 0, 0.9 * 170, 2.05 * 170);
    g.strokeStyle = "#20262d";
    g.lineWidth = 3 / zoom;
    g.strokeRect(0.3 * 170, 0, 0.9 * 170, 2.05 * 170);
    if (t > T.doorShut) {
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(0.3 * 170, 0, 0.9 * 170, 2.05 * 170);
    }
    g.fillStyle = "#191f26";
    g.fillRect(0.62 * 170, 0.95 * 170, 0.26 * 170, 0.05 * 170);

    const mrx = 1.05 * 170, mrw = 1.0 * 170, mry = 1.12 * 170, mrh = 0.8 * 170;
    g.fillStyle = "#10141a";
    g.fillRect(mrx, mry, mrw, mrh);
    g.strokeStyle = "#0b0e12";
    g.lineWidth = 4 / zoom;
    g.strokeRect(mrx, mry, mrw, mrh);
    const mg = g.createLinearGradient(mrx, mry + mrh, mrx + mrw, mry);
    mg.addColorStop(0, "rgba(140,165,190,0.07)");
    mg.addColorStop(1, "rgba(140,165,190,0.01)");
    g.fillStyle = mg;
    g.fillRect(mrx, mry, mrw, mrh);

    g.fillStyle = "#171c22";
    g.fillRect(2.45 * 170, 2.58 * 170, 1.15 * 170, 0.05 * 170);

    g.strokeStyle = "#0d1014";
    g.lineWidth = 2.5 / zoom;
    g.beginPath();
    g.moveTo(3.02 * 170, INT.wallH);
    g.lineTo(3.02 * 170, 2.52 * 170);
    g.stroke();
    g.fillStyle = "#1a1f25";
    g.beginPath();
    g.arc(3.02 * 170, 2.5 * 170, 0.045 * 170, 0, TAU);
    g.fill();

    const detBehind = t > T.detStand;
    if (!detBehind) drawChair(g, 1.9 * 170, zoom);
    drawChair(g, 4.1 * 170, zoom);

    drawDetective(g, t, S, zoom);

    g.fillStyle = "#1b2026";
    g.fillRect(TBL.cx - TBL.half, TBL.top - 0.03 * 170, TBL.half * 2, 0.05 * 170);
    g.strokeStyle = "#0f1318";
    g.lineWidth = 2.5 / zoom;
    g.strokeRect(TBL.cx - TBL.half, TBL.top - 0.03 * 170, TBL.half * 2, 0.05 * 170);
    g.beginPath();
    g.moveTo(TBL.cx - TBL.half + 0.08 * 170, TBL.top - 0.03 * 170);
    g.lineTo(TBL.cx - TBL.half + 0.08 * 170, 0);
    g.moveTo(TBL.cx + TBL.half - 0.08 * 170, TBL.top - 0.03 * 170);
    g.lineTo(TBL.cx + TBL.half - 0.08 * 170, 0);
    g.stroke();

    drawSurvivor(g, t, S, zoom);

    if (t > T.folderOpen - 0.2 && t < 260) drawFolder(g, 3.12 * 170, TBL.top + 0.02 * 170);
    if (t > T.photoSlide + 0.8 && t < 215) {
      const phx = kfl([[T.photoSlide + 0.8, 3.35 * 170], [T.photoSlide + 1.7, 2.55 * 170]], t);
      drawPhoto(g, phx, TBL.top + 0.01 * 170, t);
    }
    drawRecorder(g, TBL.cx, TBL.top + 0.02 * 170, t, T);

    if (detBehind) {
      g.fillStyle = "#10151a";
      g.fillRect(0.3 * 170, 0, 0.9 * 170, 2.05 * 170);
      g.strokeStyle = "#3a444e";
      g.lineWidth = 3 / zoom;
      g.strokeRect(0.3 * 170, 0, 0.9 * 170, 2.05 * 170);
    }
  }

  function drawChair(g, x, zoom) {
    g.strokeStyle = "#242b33";
    g.lineWidth = 4 / zoom;
    g.beginPath();
    g.moveTo(x - 0.18 * 170, 0.45 * 170); g.lineTo(x + 0.18 * 170, 0.45 * 170);
    g.moveTo(x - 0.14 * 170, 0.45 * 170); g.lineTo(x - 0.14 * 170, 0);
    g.moveTo(x + 0.14 * 170, 0.45 * 170); g.lineTo(x + 0.14 * 170, 0);
    g.moveTo(x - 0.18 * 170, 0.45 * 170); g.lineTo(x - 0.2 * 170, 0.95 * 170);
    g.stroke();
  }

  function drawSurvivor(g, t, S, zoom) {
    const T = S.times;
    const ch = S.chars.survivor;
    const x = 1.9 * 170;
    const hipY = 0.47 * 170;
    const leanKf = [[0, 0.06], [30, 0.1], [52, 0.08], [59, 0.06], [120, 0.06], [144, 0.06], [180, 0.12], [209, 0.18], [222, 0.1], [240, 0.14], [258, 0.2], [290, 0.12], [300, 0.1], [317, 0.08], [334, 0.05], [343.5, 0.05]];
    const lean = kfs(leanKf, t);
    const jit = kfs([[0, 0.05], [40, 0.07], [59, 0.05], [120, 0.05], [180, 0.09], [240, 0.11], [300, 0.09], [317, 0.06], [336, 0.01]], t);
    const look = kfs([[0, 0], [19, 0], [20.5, -1], [23, 0], [43, 0], [44.5, -1], [47, 0], [146, 0], [147.5, 1], [152, 1], [156, 0], [161, 0], [162.5, 1], [167, 0], [208, 0], [209.5, -0.6], [214, -0.6], [216, 0], [243, 0], [244.5, -1], [300, -1], [314.5, 0], [334, 0]], t);
    const fear = t > 33 || (t > 209 && t < 240) || (t > 258 && t < 300) || t > 317;
    const crying = (t > 228 && t < 240) || (t > 258 && t < 264);
    const sweat = (t > 180 && t < 300) || t > 317;
    const handsTable = [[x + 0.5 * 170, 0.79 * 170], [x + 0.68 * 170, 0.79 * 170]];
    const handsLook = [[x + 0.15 * 170, 1.05 * 170], [x + 0.38 * 170, 1.02 * 170]];
    const handsHead = [[x + 0.05 * 170, 1.5 * 170], [x + 0.3 * 170, 1.55 * 170]];
    let hands = handsTable;
    if (t > 209 && t < 216) hands = handsLook;
    if (t > 274 && t < 293) hands = handsHead;
    if (t > 215 && t < 222) hands = [[x + 0.42 * 170, 0.95 * 170], [x + 0.5 * 170, 0.92 * 170]];
    const feet = [[x + 0.32 * 170, 0.02 * 170], [x + 0.5 * 170, 0.02 * 170]];
    const st = drawStick(g, ch, {
      S, zoom, facing: 1, hip: [x, hipY], lean, headA: -look * 0.35,
      feet, kneeDir: 1,
      armsL: { target: hands[0], dir: -1 }, armsR: { target: hands[1], dir: -1 },
      jitter: jit * 0.01 * 170, t, blanket: t < 52.5,
      fear, mouth: t > 215 && t < 220 ? "open" : (crying ? "terror" : "neutral"),
      eyesBlack: t > T.eyesBlack, eyeR: t > T.eyesBlack ? 0.045 * 170 : undefined,
      sweat, tears: crying
    });
    return st;
  }

  function drawDetective(g, t, S, zoom) {
    const ch = S.chars.detective;
    const T = S.times;
    const seated = t < T.detStand;
    let hip, feet, lean, armsL, armsR, facing = -1;
    if (seated) {
      const x = 4.1 * 170;
      hip = [x, 0.47 * 170];
      feet = [[x - 0.34 * 170, 0.02 * 170], [x - 0.52 * 170, 0.02 * 170]];
      lean = kfs([[0, -0.02], [33, 0.16], [60, -0.02], [120, -0.02], [144.5, 0.14], [157, 0.14], [168, -0.02], [180, -0.02], [196, 0.18], [209, 0.2], [222, 0.14], [240, 0.05], [251, 0.12], [270, 0.1], [295, 0.12], [300, 0.05], [317, 0.05]], t);
      const hx = 3.42 * 170, hy = 0.79 * 170;
      armsL = { target: [hx, hy], dir: -1 };
      armsR = { target: [hx - 0.18 * 170, hy], dir: -1 };
    } else {
      const walkT0 = T.detWalk, walkT1 = 325.2;
      const dpx = walkT0 < t ? clamp((t - walkT0) / (walkT1 - walkT0), 0, 1) * (4.1 * 170 - 0.75 * 170) : 0;
      const dist = 4.1 * 170 - dpx;
      const gp = gait(dist, 0, 0.62 * 170, 0.55, 0.1 * 170);
      const gp2 = gait(dist, 1, 0.62 * 170, 0.55, 0.1 * 170);
      const moving = t > walkT0 && t < walkT1;
      hip = [moving ? dist : dist, moving ? (0.92 * 170 - 0.03 * 170 * Math.abs(Math.sin((dist / (0.62 * 170)) * Math.PI))) : 0.92 * 170];
      feet = [[dist + gp.x - 0, gp.y + 2], [dist + gp2.x, gp2.y + 2]];
      feet = [[dist + (gp.x - dist), gp.y + 2], [dist + (gp2.x - dist), gp2.y + 2]];
      const standX = dist;
      feet = moving
        ? [[standX + gp.x - dist, gp.y + 2], [standX + gp2.x - dist, gp2.y + 2]]
        : [[standX - 0.14 * 170, 2], [standX + 0.12 * 170, 2]];
      lean = moving ? 0.06 : 0.0;
      if (moving) {
        const sw = Math.sin((dist / (0.62 * 170)) * Math.PI * 2);
        armsL = { a1: 0.25 + sw * 0.3, a2: 0.35 };
        armsR = { a1: 0.25 - sw * 0.3, a2: 0.35 };
      } else {
        armsL = { a1: 0.15, a2: 0.3 };
        armsR = { a1: 0.15, a2: 0.3 };
      }
      facing = -1;
    }
    const glint = (t > 33 && t < 37) || (t > 209 && t < 213) || (t > 222 && t < 227);
    const st = drawStick(g, ch, {
      S, zoom, facing, hip, lean, feet, kneeDir: -1,
      armsL, armsR, t, glint, noFace: false,
      fear: false
    });
    return st;
  }

  function treeLayer(g, camX, zoom, parallax, spacing, seedBase, color, hMin, hMax, wMin, wMax, branches, avoid) {
    const half = 960 / zoom + spacing * 2;
    const k0 = Math.floor((camX * parallax - half) / spacing);
    const k1 = Math.ceil((camX * parallax + half) / spacing);
    for (let k = k0; k <= k1; k++) {
      const rnd = mulberry32(((k * 2654435761) ^ seedBase) | 0);
      const X0 = k * spacing + rnd() * spacing * 0.6;
      const dx = X0 + camX * (1 - parallax);
      if (avoid && avoid.some(a => Math.abs(dx - a[0]) < a[1])) continue;
      const w = (wMin + rnd() * (wMax - wMin)) * 170;
      const hh = (hMin + rnd() * (hMax - hMin)) * 170;
      g.save();
      g.translate(dx, 0);
      g.rotate((rnd() - 0.5) * 0.06);
      g.fillStyle = color;
      g.fillRect(0, 0.1 * 170, w, hh);
      if (branches) {
        g.strokeStyle = color;
        g.lineWidth = 0.05 * 170;
        for (let b = 0; b < 3; b++) {
          const by = hh * (0.55 + rnd() * 0.35);
          g.beginPath();
          g.moveTo(w / 2, by);
          g.lineTo(w / 2 + (rnd() - 0.5) * 2.2 * 170, by + (rnd() * 0.8 - 0.2) * 170);
          g.stroke();
        }
      }
      g.restore();
    }
  }

  function forest(g, t, S, zoom, opts) {
    const o = opts || {};
    const camX = o.camX || 0;
    const gnd = o.groundColor || "#0b0e0a";
    g.fillStyle = gnd;
    g.fillRect(camX - 2200, -0.62 * 170, 4400, 0.62 * 170);
    treeLayer(g, camX, zoom, o.farPar || 0.45, 430, o.seed || 7, o.farColor || "#0d1116", 6, 8, 0.26, 0.5, false, o.avoid);
    treeLayer(g, camX, zoom, 1, 380, (o.seed || 7) + 50, o.nearColor || "#060809", 5.5, 8.5, 0.3, 0.62, true, o.avoid);
    const lk0 = Math.floor((camX - 1200) / 90), lk1 = Math.ceil((camX + 1200) / 90);
    g.fillStyle = "rgba(48,44,34,0.5)";
    for (let k = lk0; k <= lk1; k++) {
      const leaf = mulberry32((k * 40503 + 31) | 0);
      for (let i = 0; i < 2; i++) {
        g.fillRect(k * 90 + leaf() * 80, -leaf() * 0.5 * 170, 3, 2);
      }
    }
    const fog = g.createLinearGradient(0, -0.1 * 170, 0, 2.2 * 170);
    fog.addColorStop(0, "rgba(90,100,105,0.16)");
    fog.addColorStop(1, "rgba(90,100,105,0.02)");
    g.fillStyle = fog;
    g.fillRect(camX - 2200, -0.2 * 170, 4400, 2.4 * 170);
  }

  function drawFire(g, t, x, scale, dim) {
    const s = scale || 1;
    const rnd = seeded(t * 2.7, 5);
    g.strokeStyle = "#241a10";
    g.lineWidth = 0.05 * 170 * s;
    g.beginPath();
    g.moveTo(x - 0.3 * 170 * s, 0.02 * 170 * s); g.lineTo(x + 0.28 * 170 * s, 0.1 * 170 * s);
    g.moveTo(x + 0.3 * 170 * s, 0.02 * 170 * s); g.lineTo(x - 0.28 * 170 * s, 0.1 * 170 * s);
    g.stroke();
    g.fillStyle = "#39281c";
    g.fillRect(x - 0.36 * 170 * s, -0.05 * 170 * s, 0.72 * 170 * s, 0.07 * 170 * s);
    const layers = [
      { r: 0.9, c: "rgba(226,88,24,0.85)" },
      { r: 0.62, c: "rgba(245,150,40,0.9)" },
      { r: 0.36, c: "rgba(255,220,120,0.95)" }
    ];
    for (const L of layers) {
      const hgt = (0.32 + rnd() * 0.16) * L.r * 170 * s * (1 - dim * 0.75);
      const wid = 0.16 * L.r * 170 * s;
      g.fillStyle = L.c;
      g.beginPath();
      g.moveTo(x - wid, 0);
      g.quadraticCurveTo(x - wid * 1.15, hgt * 0.45, x + Math.sin(t * 9 + L.r * 7) * wid * 0.35, hgt);
      g.quadraticCurveTo(x + wid * 1.15, hgt * 0.45, x + wid, 0);
      g.closePath();
      g.fill();
    }
    if (dim < 0.6) {
      g.fillStyle = "rgba(255,150,60,0.8)";
      for (let i = 0; i < 5; i++) {
        const ph = (t * (0.5 + rnd() * 0.4) + rnd()) % 1;
        g.beginPath();
        g.arc(x + (rnd() - 0.5) * 0.5 * 170, ph * 1.6 * 170 * s, 1.6, 0, TAU);
        g.fill();
      }
    }
  }

  function sceneCamp(g, t, S, zoom, camX) {
    forest(g, t, S, zoom, { camX, nearColor: "#080b0d", farColor: "#0e1218", groundColor: "#0a0d09", avoid: [[800, 70], [950, 70], [1050, 100], [1260, 70]] });
    const log = (x, f) => {
      g.fillStyle = "#2c2118";
      g.fillRect(x - 0.4 * 170, -0.07 * 170, 0.8 * 170, 0.09 * 170);
      g.fillStyle = "#1c1510";
      g.fillRect(x - 0.34 * 170, -0.07 * 170, 0.1 * 170, 0.09 * 170);
    };
    log(800); log(1260);
    const fireX = 1050;
    const dim = kfs([[0, 0], [110, 0], [120, 0.85]], t - 59);
    drawFire(g, t, fireX, 1, dim);

    const chS = S.chars.survivor, chM = S.chars.mark, chJ = S.chars.jonne;
    const hipY = 0.47 * 170;
    drawStick(g, chS, {
      S, zoom, facing: 1, hip: [800, hipY], lean: 0.05, headA: Math.sin(t * 0.9) * 0.06,
      feet: [[832, 2], [850, 2]], kneeDir: 1,
      armsL: { a1: 0.7, a2: 1.1 }, armsR: { a1: 0.5, a2: 1.2 }, t
    });
    drawStick(g, chJ, {
      S, zoom, facing: -1, hip: [1260, hipY], lean: 0.04, headA: Math.sin(t * 0.8 + 2) * 0.07,
      feet: [[1260 - 0.3 * 170, 2], [1260 - 0.48 * 170, 2]], kneeDir: -1,
      armsL: { a1: 0.6, a2: 1.1 }, armsR: { a1: 0.75, a2: 1.0 }, t
    });

    const mStanding = kfs([[0, 0], [25.5, 0], [26.5, 1]], t - 59);
    const mDist = kfl([[0, 950], [27, 950], [41.5, 1900]], t - 59);
    if (mStanding < 0.5) {
      drawStick(g, chM, {
        S, zoom, facing: 1, hip: [950, hipY], lean: 0.03, headA: Math.sin(t * 0.7 + 1) * 0.06,
        feet: [[950 + 0.3 * 170, 2], [950 + 0.48 * 170, 2]], kneeDir: 1,
        armsL: { a1: 0.65, a2: 1.1 }, armsR: { a1: 0.55, a2: 1.15 }, t
      });
    } else {
      const a = kfs([[26.5, 1], [37, 1], [42, 0]], t - 59);
      if (a > 0.01) {
        g.globalAlpha = a;
        const stepLen = 0.62 * 170;
        const gp0 = gait(mDist, 0, stepLen, 0.55, 0.1 * 170);
        const gp1 = gait(mDist, 1, stepLen, 0.55, 0.1 * 170);
        const bob = 0.03 * 170 * Math.abs(Math.sin((mDist / stepLen) * Math.PI));
        drawStick(g, chM, {
          S, zoom, facing: 1, hip: [mDist, 0.92 * 170 - bob], lean: 0.08,
          feet: [[mDist + gp0.x - mDist, gp0.y + 2], [mDist + gp1.x - mDist, gp1.y + 2]], kneeDir: 1,
          armsL: { a1: 0.25 + gp0.swing * 0.3, a2: 0.4 },
          armsR: { a1: 0.25 - gp1.swing * 0.3, a2: 0.4 },
          t
        });
        g.globalAlpha = 1;
      }
    }
    return { fireX, dim };
  }

  function scenePrints(g, t, S, zoom, camX) {
    forest(g, t, S, zoom, { camX, seed: 13, nearColor: "#0a0d12", farColor: "#141a20", groundColor: "#23271f", avoid: [[780, 260]] });
    g.fillStyle = "#1d1710";
    g.beginPath();
    g.moveTo(4.3 * 170, 0);
    g.lineTo(5.1 * 170, 0.85 * 170);
    g.lineTo(5.9 * 170, 0.1 * 170);
    g.lineTo(5.6 * 170, 0);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(5.3 * 170, 0);
    g.lineTo(4.9 * 170, 0.55 * 170);
    g.lineTo(4.5 * 170, 0);
    g.closePath();
    g.fill();
    g.fillStyle = "#181310";
    g.fillRect(4.35 * 170, 0.1 * 170, 1.5 * 170, 0.09 * 170);
    const drift = (t - 52.5) * 0.22 * 170;
    for (let tr = 0; tr < 2; tr++) {
      for (let i = 0; i < 12; i++) {
        const px = 6.3 * 170 + i * 0.62 * 170 + tr * 0.3 * 170 + drift;
        const py = -0.06 * 170 - tr * 0.14 * 170 - (i % 2) * 0.05 * 170;
        g.fillStyle = "#100c08";
        g.beginPath();
        g.ellipse(px, py, 0.16 * 170, 0.055 * 170, tr * 0.14 - 0.07, 0, TAU);
        g.fill();
      }
    }
  }

  function sceneRun(g, t, S, zoom, flip, camX) {
    const T = S.times;
    const tt = t - T.runStart;
    const dist = tt * 3.4 * 170;
    forest(g, t, S, zoom, { camX: 411 + dist, seed: 23, nearColor: "#05070a", farColor: "#0c1017", groundColor: "#0a0d08" });
    const ch = S.chars.survivor;
    const stepLen = 1.05 * 170;
    const gp0 = gait(dist, 0, stepLen, 0.34, 0.24 * 170);
    const gp1 = gait(dist, 1, stepLen, 0.34, 0.24 * 170);
    const bob = 0.05 * 170 * Math.abs(Math.sin((dist / stepLen) * Math.PI));
    const px = 411 + dist;
    const flinch = [4, 9, 15, 20].some(bt => tt > bt && tt < bt + 0.5);
    const st = drawStick(g, ch, {
      S, zoom, facing: 1, hip: [px, 0.92 * 170 - bob], lean: 0.38,
      headA: flinch ? -0.5 : Math.sin(tt * 11) * 0.08,
      feet: [[px + gp0.x - dist, gp0.y + 2], [px + gp1.x - dist, gp1.y + 2]],
      kneeDir: 1,
      armsL: { a1: 0.9 + Math.sin((dist / stepLen) * TAU) * 0.7, a2: 1.2 },
      armsR: { a1: 0.9 - Math.sin((dist / stepLen) * TAU) * 0.7, a2: 1.2 },
      t, fear: true, mouth: "terror", sweat: true
    });
    const whip = seeded(Math.floor(tt / 2.7), 44);
    for (let i = 0; i < 2; i++) {
      const bx = px + 200 + i * 500;
      g.strokeStyle = "#04060a";
      g.lineWidth = 5 / zoom;
      g.beginPath();
      g.moveTo(bx, 2.4 * 170);
      g.quadraticCurveTo(bx - 60, 1.6 * 170, bx - 130 + Math.sin(t * 20) * 30, 1.45 * 170);
      g.stroke();
    }
    g.strokeStyle = "rgba(200,210,220,0.05)";
    g.lineWidth = 2 / zoom;
    for (let i = 0; i < 8; i++) {
      const lx = px - 300 + i * 90;
      g.beginPath(); g.moveTo(lx, 0.2 * 170 + i * 30); g.lineTo(lx + 260, 0.2 * 170 + i * 30); g.stroke();
    }
  }

  function sceneTruth(g, t, S, zoom, camX) {
    forest(g, t, S, zoom, { camX, seed: 7, nearColor: "#070a0c", farColor: "#0d1116", groundColor: "#0a0d09", avoid: [[830, 120], [990, 80], [1150, 110], [1310, 120]] });
    const fireX = 1150;
    drawFire(g, t, fireX, 1, 0);
    const ch = S.chars.survivor;
    const px = 990;
    const thudT = S.times.truthThud;
    const armDn = kfs([[0, 0], [1.6, 0], [2.2, 1]], t - 300);
    const handY = lerp(1.95 * 170, 0.55 * 170, armDn);
    const handX = px + lerp(0.12 * 170, 0.5 * 170, armDn);
    const gp0 = { x: 0.14 * 170, y: 0 }, gp1 = { x: -0.12 * 170, y: 0 };
    g.fillStyle = "rgba(5,6,8,0.85)";
    g.beginPath();
    g.moveTo(px - 0.1 * 170, 0);
    g.lineTo(px - 2.6 * 170, 2.5 * 170);
    g.lineTo(px - 2.15 * 170, 2.5 * 170);
    g.lineTo(px + 0.14 * 170, 0);
    g.closePath();
    g.fill();
    const st = drawStick(g, ch, {
      S, zoom, facing: 1, hip: [px, 0.92 * 170], lean: armDn > 0.5 ? 0.3 : 0.1,
      headA: 0.3, feet: [[px + 0.16 * 170, 2], [px - 0.14 * 170, 2]], kneeDir: 1,
      armsL: { target: [handX, handY], dir: 1 },
      armsR: { a1: 0.3, a2: 0.5 },
      t, fear: false, mouth: "neutral"
    });
    drawRock(g, st.hands[0], zoom, t);
    proneBodies(g, zoom, "#4d5a66", 6.5);
    return { fireX };
    return { fireX };
  }

  function drawReflection(g, t, S, zoom, T) {
    const mrx = 1.05 * 170, mry = 1.12 * 170, mrw = 1.0 * 170, mrh = 0.8 * 170;
    g.save();
    g.beginPath();
    g.rect(mrx, mry, mrw, mrh);
    g.clip();
    const on = kfs([[T.mirrorOn, 0], [T.mirrorOn + 1.5, 1]], t);
    if (on > 0) {
      g.globalAlpha = on * 0.9;
      const cxm = mrx + mrw * 0.5, base = mry + mrh * 0.08;
      const hgt = mrh * 0.85;
      g.strokeStyle = "rgba(190,205,220,0.9)";
      g.lineWidth = 4 / zoom;
      g.beginPath();
      g.moveTo(cxm, base);
      g.lineTo(cxm, base + hgt * 0.52);
      g.stroke();
      const hr = hgt * 0.14;
      g.beginPath();
      g.arc(cxm, base + hgt * 0.62, hr, 0, TAU);
      g.stroke();
      const smile = kfs([[T.smileAt, 0], [T.smileAt + 1, 1]], t);
      g.strokeStyle = "#0a0c0e";
      g.lineWidth = hr * 0.16;
      g.beginPath();
      g.moveTo(cxm - hr * 0.3, base + hgt * 0.58);
      g.quadraticCurveTo(cxm, base + hgt * 0.58 - hr * (0.12 + smile * 0.5), cxm + hr * 0.3, base + hgt * 0.58);
      g.stroke();
      g.fillStyle = "#05070a";
      g.beginPath(); g.arc(cxm - hr * 0.32, base + hgt * 0.655, hr * 0.13, 0, TAU); g.fill();
      g.beginPath(); g.arc(cxm + hr * 0.32, base + hgt * 0.655, hr * 0.13, 0, TAU); g.fill();
      const raise = kfs([[T.raiseAt, 0], [T.raiseAt + 1.2, 1]], t);
      const ax = cxm + hgt * 0.3 * raise, ay = base + hgt * (0.52 + 0.42 * raise);
      g.beginPath();
      g.moveTo(cxm, base + hgt * 0.48);
      g.lineTo(cxm + hgt * 0.16, base + hgt * 0.3);
      g.lineTo(ax, ay);
      g.stroke();
      if (t > T.rockAt) {
        drawRock(g, [ax, ay - hr * 0.4], zoom, t);
        g.fillStyle = "rgba(90,20,14,0.8)";
        g.beginPath();
        g.arc(ax + hr * 0.2, ay - hr * 1.4 - Math.sin(t * 3) * 4, 1.8, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function proneBodies(g, zoom, color, lw) {
    const prone = (bx, f) => {
      g.strokeStyle = color;
      g.lineWidth = lw / zoom;
      g.beginPath();
      g.moveTo(bx - 0.75 * 170 * f, 0.06 * 170);
      g.lineTo(bx + 0.55 * 170 * f, 0.06 * 170);
      g.stroke();
      g.beginPath();
      g.arc(bx + 0.75 * 170 * f, 0.1 * 170, 0.1 * 170, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(bx - 0.2 * 170 * f, 0.06 * 170);
      g.lineTo(bx - 0.55 * 170 * f, 0.02 * 170);
      g.moveTo(bx + 0.2 * 170 * f, 0.06 * 170);
      g.lineTo(bx + 0.15 * 170 * f, 0.0 * 170);
      g.stroke();
    };
    prone(830, 1);
    prone(1310, -1);
  }

  function sceneBlack(g, t, S) {
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
  }

  function darkness(g, t, S, cam, sc) {
    const T = S.times;
    let lx = W / 2, ly = H / 2, inner = 0.1, outer = 0.78, rad = 900;
    if (sc.id === "int") {
      const flick = 0.86 + 0.1 * Math.sin(t * 43) + 0.04 * Math.sin(t * 7.7);
      const p = worldToScreen(cam, 3.02 * 170, 2.42 * 170);
      lx = p[0]; ly = p[1];
      rad = 700 * cam.zoom;
      inner = 0.03 * flick; outer = 0.9 - (1 - flick) * 0.06;
      if (t > T.mirrorOn && t < 300) { inner *= 1.2; outer = Math.min(0.94, outer + 0.05); }
    } else if (sc.id === "camp") {
      const p = worldToScreen(cam, 1050, 0.4 * 170);
      lx = p[0]; ly = p[1];
      rad = 620 * cam.zoom;
      const dim = kfs([[0, 0], [51, 0], [61, 0.85]], t - 59);
      inner = 0.03; outer = 0.84 + dim * 0.12;
    } else if (sc.id === "truth") {
      const p = worldToScreen(cam, 1150, 0.4 * 170);
      lx = p[0]; ly = p[1];
      rad = 600 * cam.zoom;
      inner = 0.03; outer = 0.87;
    } else if (sc.id === "run" || sc.id === "runflip") {
      lx = W * 0.45; ly = H * 0.5; rad = 720;
      inner = 0.12; outer = 0.86;
    } else if (sc.id === "prints") {
      lx = W * 0.5; ly = H * 0.42; rad = 800;
      inner = 0.1; outer = 0.82;
    }
    const gr = g.createRadialGradient(lx, ly, rad * 0.12, lx, ly, rad);
    gr.addColorStop(0, "rgba(0,0,0," + inner + ")");
    gr.addColorStop(1, "rgba(0,0,0," + outer + ")");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.62)");
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
  }

  function emissive(g, t, S, cam, sc) {
    const T = S.times;
    g.save();
    applyCam(g, cam, sc.id === "runflip");
    if (sc.id === "int") {
      const flick = 0.8 + 0.14 * Math.sin(t * 43) + 0.06 * Math.sin(t * 7.7);
      const bx = 3.02 * 170, by = 2.44 * 170;
      const grd = g.createRadialGradient(bx, by, 4, bx, by, 1.15 * 170);
      grd.addColorStop(0, "rgba(255,241,214," + 0.5 * flick + ")");
      grd.addColorStop(0.35, "rgba(232,220,196," + 0.16 * flick + ")");
      grd.addColorStop(1, "rgba(232,220,196,0)");
      g.fillStyle = grd;
      g.fillRect(bx - 1.3 * 170, by - 1.3 * 170, 2.6 * 170, 2.6 * 170);
      const baseY = 0.05 * 170;
      const topHalf = 0.055 * 170, botHalf = 1.35 * 170;
      const cone = g.createLinearGradient(0, by, 0, baseY);
      cone.addColorStop(0, "rgba(255,238,206," + 0.17 * flick + ")");
      cone.addColorStop(0.55, "rgba(255,238,206," + 0.07 * flick + ")");
      cone.addColorStop(1, "rgba(255,238,206,0)");
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(bx - topHalf, by);
      g.lineTo(bx + topHalf, by);
      g.lineTo(bx + botHalf, baseY);
      g.lineTo(bx - botHalf, baseY);
      g.closePath();
      g.fill();
      const pool = g.createRadialGradient(TBL.cx, TBL.top + 0.02 * 170, 4, TBL.cx, TBL.top + 0.02 * 170, TBL.half * 1.25);
      pool.addColorStop(0, "rgba(255,238,206," + 0.2 * flick + ")");
      pool.addColorStop(1, "rgba(255,238,206,0)");
      g.save();
      g.translate(TBL.cx, TBL.top + 0.02 * 170);
      g.scale(1, 0.16);
      g.translate(-TBL.cx, -(TBL.top + 0.02 * 170));
      g.fillStyle = pool;
      g.fillRect(TBL.cx - TBL.half * 1.3, TBL.top - 0.3 * 170, TBL.half * 2.6, 0.6 * 170);
      g.restore();
      g.fillStyle = "rgba(255,246,226," + (0.55 + 0.3 * flick) + ")";
      g.beginPath();
      g.arc(bx, by, 0.038 * 170, 0, TAU);
      g.fill();
      if (t > T.mirrorOn && t < 300) {
        const mcx = 1.55 * 170, mcy = 1.52 * 170;
        const mgl = g.createRadialGradient(mcx, mcy, 4, mcx, mcy, 0.75 * 170);
        mgl.addColorStop(0, "rgba(150,180,210,0.14)");
        mgl.addColorStop(1, "rgba(150,180,210,0)");
        g.fillStyle = mgl;
        g.fillRect(0.9 * 170, 0.9 * 170, 1.4 * 170, 1.3 * 170);
        drawReflection(g, t, S, cam.zoom, S.times);
      }
      const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
      const playing = true;
      if (playing) {
        g.fillStyle = "rgba(255,40,30," + (0.6 + 0.35 * pulse) + ")";
        g.beginPath();
        g.arc(TBL.cx + 0.085 * 170, TBL.top + 0.1 * 170, 2.6, 0, TAU);
        g.fill();
        g.fillStyle = "rgba(255,60,40,0.25)";
        g.beginPath();
        g.arc(TBL.cx + 0.085 * 170, TBL.top + 0.1 * 170, 9, 0, TAU);
        g.fill();
      }
    } else if (sc.id === "camp") {
      const dim = kfs([[0, 0], [51, 0], [61, 0.85]], t - 59);
      const fl = 0.85 + 0.15 * Math.sin(t * 11.3) + 0.08 * seeded(t, 6)();
      const grd = g.createRadialGradient(1050, 0.25 * 170, 8, 1050, 0.25 * 170, 3.1 * 170 * (1 - dim * 0.6));
      grd.addColorStop(0, "rgba(255,140,40," + 0.4 * fl * (1 - dim * 0.8) + ")");
      grd.addColorStop(0.5, "rgba(220,90,25," + 0.16 * fl * (1 - dim * 0.8) + ")");
      grd.addColorStop(1, "rgba(220,90,25,0)");
      g.fillStyle = grd;
      g.fillRect(-600, -300, 3400, 1600);
      drawFire(g, t, 1050, 1, dim);
    } else if (sc.id === "truth") {
      const fl = 0.85 + 0.15 * Math.sin(t * 11.3);
      const grd = g.createRadialGradient(1150, 0.25 * 170, 8, 1150, 0.25 * 170, 3.2 * 170);
      grd.addColorStop(0, "rgba(255,140,40," + 0.4 * fl + ")");
      grd.addColorStop(0.5, "rgba(220,90,25," + 0.16 * fl + ")");
      grd.addColorStop(1, "rgba(220,90,25,0)");
      g.fillStyle = grd;
      g.fillRect(-600, -300, 3400, 1600);
      drawFire(g, t, 1150, 1, 0);
      proneBodies(g, cam.zoom, "rgba(195,210,228,0.3)", 3.2);
      if (t > T.truthThud && t < T.truthThud + 0.14) {
        g.fillStyle = "rgba(255,245,235,0.55)";
        g.fillRect(-2000, -1000, 6000, 3000);
      }
    }
    g.restore();
  }

  function glitchFX(g, t, S) {
    const T = S.times;
    if (!(t > T.glitch && t < T.glitchEnd + 0.4)) return;
    const rnd = seeded(t, 15);
    const strength = kfs([[T.glitch, 0.4], [T.glitch + 1, 1], [T.glitchEnd, 1], [T.glitchEnd + 0.35, 0]], t);
    const n = Math.floor(1.5 + rnd() * 2.5 * strength);
    for (let i = 0; i < n; i++) {
      const y = rnd() * H;
      const h = 8 + rnd() * 60;
      const dx = (rnd() - 0.5) * 160 * strength;
      g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h);
    }
    if (rnd() < 0.35 * strength) {
      g.save();
      g.globalCompositeOperation = "difference";
      g.fillStyle = "#fff";
      g.fillRect(0, rnd() * H, W, 40 + rnd() * 180);
      g.restore();
    }
    g.fillStyle = "rgba(200,205,210," + 0.05 * strength + ")";
    for (let i = 0; i < 500 * strength; i++) {
      g.fillRect(rnd() * W, rnd() * H, 2, 2);
    }
  }

  function scanlines(g) {
    g.fillStyle = "rgba(0,0,0,0.07)";
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.6);
  }

  function grain(g, t, amt) {
    const rnd = seeded(t, 99);
    const n = Math.floor((amt || 1) * 260);
    for (let i = 0; i < n; i++) {
      const a = rnd();
      g.fillStyle = a < 0.6 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)";
      g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  }

  function flickerCut(g, t, S) {
    for (const tr of S.transitions) {
      if (t > tr.t && t < tr.t + tr.dur) {
        const rnd = seeded(t, 21);
        const u = (t - tr.t) / tr.dur;
        const on = rnd() < 0.55 - u * 0.3;
        g.fillStyle = on ? "rgba(220,228,235,0.5)" : "rgba(0,0,0,0.6)";
        if (rnd() < 0.8) g.fillRect(0, 0, W, H);
      }
    }
  }

  function captions(g, t, S) {
    const cap = S.captions.find(c => t >= c.t0 && t < c.t1);
    if (!cap) return;
    const u = clamp((t - cap.t0) / 0.35, 0, 1);
    const fade = u * clamp((cap.t1 - t) / 0.3, 0, 1);
    g.save();
    g.globalAlpha = fade;
    const who = S.chars[cap.who];
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (cap.loc) {
      g.font = "bold 34px Arial";
      g.fillStyle = "#c8d2dc";
      g.fillText(cap.text, W / 2, 930);
    } else {
      const dur = cap.t1 - cap.t0;
      const chars = Math.floor(clamp((t - cap.t0) / (dur * 0.42), 0, 1) * cap.text.length);
      const shown = cap.text.slice(0, chars);
      const name = who ? who.name + ":  " : "";
      g.font = "bold 27px Arial";
      const nw = g.measureText(name).width;
      g.font = "27px Arial";
      const tw = g.measureText(shown).width;
      const total = nw + tw;
      const x0 = W / 2 - total / 2;
      g.font = "bold 27px Arial";
      g.textAlign = "left";
      g.fillStyle = who ? who.voice : "#c8d2dc";
      g.fillText(name, x0, 1020);
      g.font = "27px Arial";
      g.fillStyle = "#e8e8e6";
      g.fillText(shown, x0 + nw, 1020);
    }
    g.restore();
  }

  function chapterCards(g, t, S) {
    for (const c of S.chapters) {
      if (t >= c.t && t < c.t + c.dur) {
        const a = clamp((t - c.t) / 0.6, 0, 1) * clamp((c.t + c.dur - t) / 0.6, 0, 1);
        g.save();
        g.globalAlpha = a * 0.9;
        g.font = "bold 24px Arial";
        g.textAlign = "left";
        g.fillStyle = "#b9c4cf";
        g.fillText(c.label, 70, 152);
        g.strokeStyle = "rgba(185,196,207,0.5)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(70, 166);
        g.lineTo(70 + 11 * c.label.length * 0.62, 166);
        g.stroke();
        g.restore();
      }
    }
  }

  function titleCard(g, t, S) {
    const tc = S.titleCard;
    if (t < tc.t0 || t > tc.t1) return;
    const a = clamp((t - tc.t0) / 0.9, 0, 1) * clamp((tc.t1 - t) / 0.9, 0, 1);
    g.save();
    g.globalAlpha = a;
    g.fillStyle = "rgba(0,0,0,0.93)";
    g.fillRect(0, 0, W, H);
    g.textAlign = "center";
    g.fillStyle = "#dfe5ea";
    g.font = "bold 74px Arial";
    g.fillText(tc.main, W / 2, 470);
    g.font = "34px Arial";
    g.fillStyle = "#8b98a5";
    g.fillText(tc.sub, W / 2, 540);
    g.font = "24px Arial";
    g.fillStyle = "#a03c30";
    g.fillText(tc.hook, W / 2, 640);
    g.restore();
  }

  function endCards(g, t, S) {
    for (const c of S.endCards) {
      if (t >= c.t0 && t < c.t1) {
        const a = clamp((t - c.t0) / 0.7, 0, 1) * clamp((c.t1 - t) / 0.7, 0, 1);
        g.save();
        g.globalAlpha = a;
        g.textAlign = "center";
        g.font = "40px Arial";
        g.fillStyle = "#dde3e8";
        g.fillText(c.text, W / 2, 510);
        g.restore();
      }
    }
    if (t > S.times.lock - 0.4 && t < S.times.lock) {
      g.save();
      g.globalAlpha = 0.6;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, W, H);
      g.restore();
    }
  }

  function renderFrame(ctx, t, S) {
    const g = ctx;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    const cam = cameraAt(t, S);
    const sc = cam.sc;
    if (sc.id === "black") {
      sceneBlack(g, t, S);
    } else {
      g.save();
      applyCam(g, cam, sc.id === "runflip");
      if (sc.id === "int") sceneInt(g, t, S, cam, cam.zoom);
      else if (sc.id === "prints") scenePrints(g, t, S, cam.zoom, cam.cx);
      else if (sc.id === "camp") sceneCamp(g, t, S, cam.zoom, cam.cx);
      else if (sc.id === "run" || sc.id === "runflip") sceneRun(g, t, S, cam.zoom, sc.id === "runflip", cam.cx);
      else if (sc.id === "truth") sceneTruth(g, t, S, cam.zoom, cam.cx);
      if (sc.id === "int") drawReflection(g, t, S, cam.zoom, S.times);
      g.restore();
      darkness(g, t, S, cam, sc);
      emissive(g, t, S, cam, sc);
    }
    if (sc.id === "run" || sc.id === "runflip" || sc.id === "camp" || sc.id === "prints" || sc.id === "truth") scanlines(g);
    glitchFX(g, t, S);
    grain(g, t, sc.id === "runflip" ? 2.2 : 1);
    flickerCut(g, t, S);
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, 105);
    g.fillRect(0, H - 105, W, 105);
    captions(g, t, S);
    chapterCards(g, t, S);
    titleCard(g, t, S);
    endCards(g, t, S);
    if (t < 0.8) {
      g.fillStyle = "rgba(0,0,0," + (1 - t / 0.8) + ")";
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  return { renderFrame, W, H, cameraAt, worldToScreen, gait, ik, makeRig, sceneAt };
});
