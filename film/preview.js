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

const args = process.argv.slice(2).map(Number).filter(n => !isNaN(n));
const times = args.length ? args : [10, 55, 70, 90, 130, 150, 162, 205, 225, 265, 278, 305, 320, 340];
fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });
const canvas = new Canvas(S.W, S.H);
const ctx = canvas.getContext("2d");
for (const t of times) {
  engine.renderFrame(ctx, t, S);
  const f = path.join(__dirname, "out", `preview_${t.toFixed(2).replace(".", "_")}.png`);
  fs.writeFileSync(f, canvas.toBufferSync("png"));
  console.log("wrote", f);
}
