"use strict";
const fs = require("fs");
const path = require("path");
const { Canvas, FontLibrary } = require("skia-canvas");
const ffmpegPath = require("ffmpeg-static");
const { spawn, execFileSync } = require("child_process");

const dejavuDir = path.join(__dirname, "node_modules", "dejavu-fonts-ttf", "ttf");
FontLibrary.use("Arial", [
  path.join(dejavuDir, "DejaVuSans.ttf"),
  path.join(dejavuDir, "DejaVuSans-Bold.ttf")
]);

const S = require("./story");
const engine = require("./engine");
const audio = require("./audio");

const FPS = S.fps, W = S.W, H = S.H;
const SEG = 30;

const argv = process.argv.slice(2);
const segMode = argv[0] === "--seg";

function renderSegment(idx) {
  const t0 = idx * SEG;
  const t1 = Math.min(S.duration, t0 + SEG);
  const f0 = Math.round(t0 * FPS), f1 = Math.round(t1 * FPS);
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext("2d");
  const part = path.join(__dirname, `parts`, `part_${String(idx).padStart(2, "0")}.mp4`);
  const ff = spawn(ffmpegPath, [
    "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
    "-threads", "2", "-movflags", "+faststart", part
  ], { stdio: ["pipe", "ignore", "inherit"] });
  const st = Date.now();
  return new Promise((res, rej) => {
    (async () => {
      for (let f = f0; f < f1; f++) {
        engine.renderFrame(ctx, f / FPS, S);
        const ok = ff.stdin.write(canvas.toBufferSync("png"));
        if (!ok) await new Promise(r => ff.stdin.once("drain", r));
      }
      ff.stdin.end();
    })().catch(rej);
    ff.on("close", c => {
      if (c !== 0) return rej(new Error("ffmpeg exit " + c));
      console.log(`segment ${idx}: frames ${f0}-${f1} in ${((Date.now() - st) / 1000).toFixed(0)}s`);
      res(part);
    });
  });
}

async function main() {
  if (segMode) {
    await renderSegment(Number(argv[1]));
    return;
  }
  const wavPath = path.join(__dirname, "film.wav");
  if (!fs.existsSync(wavPath)) {
    const buf = audio.synth(S, 44100);
    fs.writeFileSync(wavPath, audio.toWav(buf, 44100));
    console.log("film.wav written");
  }
  fs.mkdirSync(path.join(__dirname, "parts"), { recursive: true });
  const nSeg = Math.ceil(S.duration / SEG);
  for (let i = 0; i < nSeg; i++) {
    const part = path.join(__dirname, "parts", `part_${String(i).padStart(2, "0")}.mp4`);
    if (fs.existsSync(part) && fs.statSync(part).size > 100000) { console.log(`segment ${i}: already done, skipping`); continue; }
    const segScript = path.join(__dirname, "render.js");
    execFileSync("node", [segScript, "--seg", String(i)], { stdio: "inherit" });
  }
  const list = path.join(__dirname, "parts", "list.txt");
  fs.writeFileSync(list, Array.from({ length: nSeg }, (_, i) =>
    `file 'part_${String(i).padStart(2, "0")}.mp4'`).join("\n"));
  const final = spawn(ffmpegPath, [
    "-y", "-f", "concat", "-safe", "0", "-i", list,
    "-i", wavPath,
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
    "-movflags", "+faststart", "-shortest",
    path.join(__dirname, "film.mp4")
  ], { stdio: ["ignore", "inherit", "inherit"] });
  await new Promise((res, rej) => { final.on("close", c => c === 0 ? res() : rej(new Error("concat exit " + c))); });
  console.log("DONE film.mp4");
}

main().catch(e => { console.error("RENDER FAILED:", e); process.exit(1); });
