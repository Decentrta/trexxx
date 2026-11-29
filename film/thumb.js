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

const T = 340.6;
const canvas = new Canvas(S.W, S.H);
const ctx = canvas.getContext("2d");
engine.renderFrame(ctx, T, S);

ctx.save();
ctx.globalCompositeOperation = "screen";
ctx.fillStyle = "rgba(52,58,72,0.9)";
ctx.fillRect(0, 0, S.W, S.H);
const lift = ctx.createRadialGradient(S.W / 2, S.H * 0.45, 60, S.W / 2, S.H * 0.45, 1000);
lift.addColorStop(0, "rgba(132,142,160,1)");
lift.addColorStop(0.55, "rgba(84,92,110,0.9)");
lift.addColorStop(1, "rgba(44,48,60,0.75)");
ctx.fillStyle = lift;
ctx.fillRect(0, 0, S.W, S.H);
ctx.restore();

ctx.fillStyle = "rgba(0,0,0,0.45)";
ctx.fillRect(0, 0, S.W, 105);
ctx.fillRect(0, S.H - 105, S.W, 105);

ctx.textAlign = "center";
ctx.font = "bold 116px Arial";
ctx.fillStyle = "#0c0e12";
ctx.fillText("THE UNRELIABLE WITNESS", S.W / 2 + 5, 294);
ctx.fillStyle = "#f4f7fa";
ctx.fillText("THE UNRELIABLE WITNESS", S.W / 2, 290);
ctx.font = "bold 40px Arial";
ctx.fillStyle = "#d5dde6";
ctx.fillText("THE BODOM LAKE INCIDENT", S.W / 2, 356);
ctx.font = "bold 30px Arial";
ctx.fillStyle = "#c2372a";
ctx.fillText("BASED ON A TRUE STORY", S.W / 2, 990);

fs.writeFileSync(path.join(__dirname, "thumbnail.jpg"), canvas.toBufferSync("jpeg", 0.88));
console.log("thumbnail.jpg written");

const small = new Canvas(64, 36);
const sctx = small.getContext("2d");
sctx.drawImage(canvas, 0, 0, 64, 36);
const d = sctx.getImageData(0, 0, 64, 36).data;
let bright = 0, red = 0;
for (let i = 0; i < d.length; i += 4) {
  if (d[i] > 150 && d[i + 1] > 150 && d[i + 2] > 150) bright++;
  if (d[i] > 120 && d[i] - d[i + 1] > 50) red++;
}
console.log("brightness probe: bright px", bright, "/ 2304, accent px", red);
if (bright < 150 || red < 1) { console.log("THUMBNAIL QA FAIL"); process.exit(1); }
console.log("THUMBNAIL QA PASS");
