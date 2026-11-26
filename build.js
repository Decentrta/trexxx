'use strict';
// Generates day1..day15 self-contained index.html + a gallery hub.
const fs = require('fs'), path = require('path');
const DAYS = require('./days');
const engine = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
const audio = fs.readFileSync(path.join(__dirname, 'audio.js'), 'utf8');

const page = cfg => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>THE 4:17 TRAIN — ${cfg.title}: ${cfg.ep}</title>
<style>
  html,body{margin:0;background:#04050a;color:#ece7d8;font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;align-items:center;min-height:100vh}
  canvas{max-width:100vw;max-height:calc(100vh - 64px);aspect-ratio:9/16;display:block}
  #bar{height:64px;display:flex;align-items:center;gap:18px}
  #btn{background:#d93434;color:#fff;border:0;padding:10px 22px;font:bold 15px Arial;border-radius:6px;cursor:pointer}
  a{color:#8a94a3;font-size:13px;text-decoration:none}a:hover{color:#d93434}
</style></head><body>
<canvas id="c" width="720" height="1280"></canvas>
<div id="bar"><button id="btn">▶ PLAY AUDIO</button><a href="../index.html">← ALL DAYS</a></div>
<script>window.__DAY__ = ${JSON.stringify(cfg)};</script>
<script>${audio}</script>
<script>${engine}</script>
</body></html>`;

const hub = () => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>THE 4:17 TRAIN — Season One</title>
<style>
body{margin:0;background:#04050a;color:#ece7d8;font-family:Arial,Helvetica,sans-serif;padding:40px}
h1{color:#d93434;letter-spacing:4px}h2{color:#777168;font-weight:normal}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;max-width:1100px}
.card{display:block;background:#10141a;border:1px solid #2a2f38;border-radius:8px;padding:18px;text-decoration:none;color:#ece7d8}
.card:hover{border-color:#d93434}
.card b{font-size:22px;display:block}.card span{color:#8a94a3;font-size:12px}
.card .mp4{color:#d9a23c;font-size:11px;display:block;margin-top:8px}
</style></head><body>
<h1>THE 4:17 TRAIN</h1><h2>SEASON ONE — 15 DAYS · 24s each · 720×1280 · ${DAYS.length} episodes</h2>
<div class="grid">
${DAYS.map(d => `<a class="card" href="day${d.num}/index.html"><b>${d.title}</b><span>${d.ep}</span><span class="mp4">▶ day${d.num}.mp4</span></a>`).join('\n')}
</div></body></html>`;

for (const cfg of DAYS) {
  const dir = path.join(__dirname, `day${cfg.num}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(cfg));
  fs.writeFileSync(path.join(dir, 'day.json'), JSON.stringify(cfg, null, 2));
}
fs.writeFileSync(path.join(__dirname, 'index.html'), hub());
console.log('built', DAYS.length, 'days + hub');
