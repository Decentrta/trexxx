"use strict";
const fs = require("fs");
const path = require("path");

const story = fs.readFileSync(path.join(__dirname, "story.js"), "utf8");
const engine = fs.readFileSync(path.join(__dirname, "engine.js"), "utf8");
const audio = fs.readFileSync(path.join(__dirname, "audio.js"), "utf8");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>THE UNRELIABLE WITNESS — The Bodom Lake Incident</title>
<style>
  html,body{margin:0;background:#000;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Arial,Helvetica,sans-serif;color:#9aa7b4}
  #wrap{position:relative;max-width:96vw;aspect-ratio:16/9;width:min(96vw,170vh)}
  canvas{width:100%;height:100%;display:block;background:#000;box-shadow:0 0 80px rgba(0,0,0,0.9)}
  #ui{margin-top:14px;display:flex;gap:14px;align-items:center}
  button{background:#7a1410;color:#fff;border:0;padding:12px 26px;font-size:16px;font-weight:bold;letter-spacing:2px;cursor:pointer}
  button:hover{background:#9a1c14}
  #time{font-size:14px;letter-spacing:1px;min-width:110px;text-align:center}
  #seek{width:min(60vw,560px)}
</style>
</head>
<body>
<div id="wrap"><canvas id="cv" width="1920" height="1080"></canvas></div>
<div id="ui">
  <button id="play">\u25B6 PLAY WITH SOUND</button>
  <span id="time">0:00 / 6:00</span>
  <input id="seek" type="range" min="0" max="360" step="0.1" value="0">
</div>
<script>
${story}
</script>
<script>
${audio}
</script>
<script>
${engine}
</script>
<script>
(function(){
  var S = window.__BODOMstory;
  var E = window.__BODOMengine;
  var A = window.__BODOMaudio;
  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  var btn = document.getElementById('play');
  var timeEl = document.getElementById('time');
  var seek = document.getElementById('seek');
  var raf = null, tStart = 0, tOffset = 0;
  function fmt(t){ t = Math.max(0, Math.floor(t)); return Math.floor(t/60) + ':' + ('0'+(t%60)).slice(-2); }
  function drawAt(t){ E.renderFrame(ctx, t, S); timeEl.textContent = fmt(t) + ' / 6:00'; seek.value = Math.min(t, 360); }
  drawAt(0);
  function loop(){
    var t = tOffset + (performance.now() - tStart) / 1000;
    if (t >= S.duration) { t = S.duration; A.stop(); cancelAnimationFrame(raf); raf = null; btn.textContent = '\u25B6 PLAY WITH SOUND'; drawAt(S.duration - 0.05); return; }
    drawAt(t);
    raf = requestAnimationFrame(loop);
  }
  function play(){ if (raf) return; tOffset = parseFloat(seek.value) || 0; tStart = performance.now(); A.start(S, tOffset); btn.textContent = '\u2758\u2758 PAUSE'; raf = requestAnimationFrame(loop); }
  function pause(){ if (!raf) return; cancelAnimationFrame(raf); raf = null; tOffset = parseFloat(seek.value) || 0; A.stop(); btn.textContent = '\u25B6 PLAY WITH SOUND'; }
  btn.addEventListener('click', function(){ raf ? pause() : play(); });
  seek.addEventListener('input', function(){ var wasRaf = !!raf; pause(); tOffset = parseFloat(seek.value) || 0; drawAt(tOffset); if (wasRaf) play(); });
})();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, "player.html"), html);
const ok = html.includes("__BODOMaudio") && html.includes("__BODOMengine") && html.includes("__BODOMstory");
console.log("player.html written. globals ok:", ok, "size:", (html.length / 1024).toFixed(0), "KB");
if (!ok) process.exit(1);
