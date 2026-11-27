'use strict';
const fs = require('fs'), path = require('path');
const story = fs.readFileSync(path.join(__dirname, 'story.js'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
const audio = fs.readFileSync(path.join(__dirname, 'audio.js'), 'utf8');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>THE 4:17 — a stickman film</title>
<style>
html,body{margin:0;background:#04050a;color:#ece7d8;font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;align-items:center;min-height:100vh}
canvas{max-width:100vw;max-height:calc(100vh - 60px);aspect-ratio:16/9;display:block}
#bar{height:60px;display:flex;align-items:center;gap:18px}
button{background:#d93434;color:#fff;border:0;padding:10px 22px;font:bold 15px Arial;border-radius:6px;cursor:pointer}
span{color:#8a94a3;font-size:13px}
</style></head><body>
<canvas id="c" width="1920" height="1080"></canvas>
<div id="bar"><button id="btn">▶ PLAY WITH SOUND</button><span>THE 4:17 · 10:52 · no dialogue</span></div>
<script>${audio}</script>
<script>${story}</script>
<script>${engine}</script>
<script>
const cv=document.getElementById('c'),ctx=cv.getContext('2d'),S=window.__STORY__,A=window.__417audio;
let t0=null;
function loop(ts){if(t0===null)t0=ts;const t=((ts-t0)/1000)%S.duration;engine_render(t);requestAnimationFrame(loop);}
function engine_render(t){window.__417FILM.renderFrame(ctx,t,S);}
requestAnimationFrame(loop);
document.getElementById('btn').onclick=()=>{if(A.playing){A.stop();document.getElementById('btn').textContent='▶ PLAY WITH SOUND';t0=performance.now()-1;}else{A.start(S);document.getElementById('btn').textContent='⏹ STOP SOUND';t0=performance.now();}};
</script>
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('player built');
