"use strict";
const path = require("path");
const fs = require("fs");
const { Canvas, FontLibrary } = require("skia-canvas");

const dejavuDir = path.join(__dirname, "node_modules", "dejavu-fonts-ttf", "ttf");
FontLibrary.use("Arial", [
  path.join(dejavuDir, "DejaVuSans.ttf"),
  path.join(dejavuDir, "DejaVuSans-Bold.ttf")
]);
const S = require("./story");
const engine = require("./engine");
const { Canvas: _C } = require("skia-canvas");

fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });

function frameAt(t) {
  const canvas = new Canvas(S.W, S.H);
  const ctx = canvas.getContext("2d");
  engine.renderFrame(ctx, t, S);
  return canvas;
}

function crop(t, x, y, w, h, zoom, file) {
  const canvas = frameAt(t);
  const ctx = canvas.getContext("2d");
  const cw = Math.round(w * zoom), chh = Math.round(h * zoom);
  const out = new Canvas(cw, chh);
  const octx = out.getContext("2d");
  octx.imageSmoothingEnabled = false;
  octx.drawImage(canvas, x, y, w, h, 0, 0, cw, chh);
  const f = path.join(__dirname, "out", file || `probe_t${t}_${x}_${y}.png`);
  fs.writeFileSync(f, out.toBufferSync("png"));
  console.log("wrote", f);
  return f;
}

function px(ctx, x, y) {
  const d = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
  return [d[0], d[1], d[2]];
}

function qa() {
  let fail = 0;
  const check = (name, ok, info) => { console.log((ok ? "PASS" : "FAIL") + "  " + name + (info ? "  " + info : "")); if (!ok) fail++; };
  const wts = (t, wx, wy) => {
    const cam = engine.cameraAt(t, S);
    const p = engine.worldToScreen(cam, wx, wy);
    return p;
  };

  const c10 = frameAt(10);
  let g10 = c10.getContext("2d");
  {
    const [fx, fy] = wts(10, 1.9 * 170 + 0.32 * 170, 0);
    let dark = 0;
    for (let dx = -6; dx <= 6; dx++) for (let dy = -8; dy <= 8; dy++) {
      const [r, g2, b] = px(g10, fx + dx, fy + dy);
      if (r + g2 + b < 260) dark++;
    }
    check("survivor feet planted on floor (t=10)", dark >= 6, `screen ${fx.toFixed(0)},${fy.toFixed(0)} darkpx ${dark}`);
  }
  {
    const [lx, ly] = wts(10, 3.0 * 170, 0.77 * 170);
    let found = 0;
    for (let dx = -20; dx <= 20; dx += 2) for (let dy = -14; dy <= 14; dy += 2) {
      const [r, g2, b] = px(g10, lx + dx, ly + dy);
      if (r > 60 && g2 > 60 && b > 60) found++;
    }
    check("hands on table visible (t=10)", found >= 3, `brightpx ${found}`);
  }
  {
    let red = 0;
    const [rx, ry] = wts(10, 3.085 * 170, 0.86 * 170);
    for (let dx = -12; dx <= 12; dx++) for (let dy = -12; dy <= 12; dy++) {
      const [r, g2, b] = px(g10, rx + dx, ry + dy);
      if (r > 140 && r - g2 > 60) red++;
    }
    check("tape recorder LED red (t=10)", red >= 1, `redpx ${red}`);
  }

  const c70 = frameAt(70);
  let g70 = c70.getContext("2d");
  {
    let warm = 0;
    const [fx, fy] = wts(70, 1050, 0.3 * 170);
    for (let dx = -30; dx <= 30; dx += 3) for (let dy = -40; dy <= 10; dy += 3) {
      const [r, g2, b] = px(g70, fx + dx, fy + dy);
      if (r > 180 && r > b + 60) warm++;
    }
    check("campfire flame burning (t=70)", warm >= 10, `warmpx ${warm}`);
  }
  {
    const cam = engine.cameraAt(70, S);
    const [mx, my] = wts(70, 830, 0.92 * 170);
    let near = 0;
    for (let dx = -40; dx <= 40; dx += 2) for (let dy = -30; dy <= 6; dy += 2) {
      const [r, g2, b] = px(g70, mx + dx, my + dy);
      if (r + g2 + b > 240) near++;
    }
    check("camper visible near fire light (t=70)", near >= 8, `px ${near}`);
  }

  const c130 = frameAt(130);
  {
    const g130 = c130.getContext("2d");
    const cam = engine.cameraAt(130, S);
    const [sx, sy] = engine.worldToScreen(cam, cam.cx, 0.92 * 170);
    let body = 0;
    for (let dx = -60; dx <= 60; dx += 3) for (let dy = -160; dy <= 40; dy += 3) {
      const [r, g2, b] = px(g130, sx + dx, sy + dy);
      if (r + g2 + b > 330) body++;
    }
    check("runner mid-frame while running (t=130)", body >= 12, `px ${body}`);
  }

  const c340 = frameAt(340);
  {
    const g340 = c340.getContext("2d");
    const cam = engine.cameraAt(340, S);
    const [hx, hy] = engine.worldToScreen(cam, 332, 194);
    let black = 0, skin = 0;
    for (let dx = -25; dx <= 25; dx++) for (let dy = -25; dy <= 25; dy++) {
      const [r, g2, b] = px(g340, hx + dx, hy + dy);
      if (r < 25 && g2 < 25 && b < 25) black++;
      if (r > 130 && g2 > 130) skin++;
    }
    check("eyes fully black in close-up (t=340)", black >= 8, `blackpx ${black} skinpx ${skin}`);
  }

  const c55 = frameAt(55);
  {
    const g55 = c55.getContext("2d");
    const cam = engine.cameraAt(55, S);
    const [tx, ty] = engine.worldToScreen(cam, 8.0 * 170, -0.05 * 170);
    let dark = 0;
    for (let dx = -30; dx <= 30; dx += 2) for (let dy = -6; dy <= 6; dy++) {
      const [r, g2, b] = px(g55, tx + dx, ty + dy);
      if (r < 60) dark++;
    }
    check("second footprint trail visible (t=55)", dark >= 6, `darkpx ${dark}`);
  }

  const c320 = frameAt(320);
  {
    const g320 = c320.getContext("2d");
    const cam = engine.cameraAt(320, S);
    let found = 0;
    for (let wx = 1.0 * 170; wx < 4.5 * 170; wx += 30) {
      const [px2, py2] = engine.worldToScreen(cam, wx, 0.92 * 170);
      for (let dy = -170; dy <= 10; dy += 4) {
        const [r, g2, b] = px(g320, px2, py2 + dy);
        if (Math.abs(r - 70) < 40 && Math.abs(g2 - 82) < 40 && Math.abs(b - 94) < 44 && r < g2 && g2 < b + 10) { found++; break; }
      }
    }
    check("detective walking to door (t=320)", found >= 3, `cols ${found}`);
  }

  console.log(fail === 0 ? "QA: ALL PASS" : `QA: ${fail} FAILURES`);
  return fail;
}

const argv = process.argv.slice(2);
if (argv[0] === "qa") {
  process.exit(qa() === 0 ? 0 : 1);
} else if (argv.length >= 5) {
  crop(Number(argv[0]), Number(argv[1]), Number(argv[2]), Number(argv[3]), Number(argv[4]), Number(argv[5] || 2));
} else {
  console.log("usage: node probe.js qa | node probe.js <t> <x> <y> <w> <h> [zoom]");
}
