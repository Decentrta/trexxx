'use strict';
// FILMKIT — build the self-contained player (player.html): rig + engine +
// story + audio inlined, canvas, ▶ PLAY WITH SOUND, rAF render loop.
const fs = require('fs');
const path = require('path');
const S = require('./story.js');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const rig = read('rig.js');
const engine = read('engine.js');
const audio = read('audio.js');
const story = `module.exports = ${read('story.js').replace(/^module\.exports\s*=\s*/, '').replace(/;\s*$/, '')};`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${S.title}</title>
<style>
  html,body{margin:0;background:#04050a;color:#ece7d8;font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;align-items:center;min-height:100vh}
  canvas{max-width:100vw;max-height:calc(100vh - 64px);aspect-ratio:16/9;display:block;background:#000}
  #bar{height:64px;display:flex;align-items:center;gap:18px}
  #btn{background:#d93434;color:#fff;border:0;padding:10px 22px;font:bold 15px Arial;border-radius:6px;cursor:pointer}
  #btn.playing{background:#3a3f47}
  span{color:#8a94a3;font-size:13px;letter-spacing:2px}
</style></head><body>
<canvas id="c" width="1920" height="1080"></canvas>
<div id="bar"><button id="btn">▶ PLAY WITH SOUND</button><span>${(S.duration / 60).toFixed(0)}:00 · ${S.shots.length} shots · ${S.captions.length} captions · no dialogue</span></div>
<script>${rig}</script>
<script>window.require = () => window.__RIG__;</script>
<script>window.__STORY__ = ${JSON.stringify(require('./story.js'))};</script>
<script>${audio}</script>
<script>${engine}</script>
<script>
(function () {
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const btn = document.getElementById('btn');
  const S = window.__STORY__;
  let playing = false, t0 = 0, raf = 0;
  function stop() {
    playing = false;
    btn.textContent = '▶ PLAY WITH SOUND';
    btn.classList.remove('playing');
    cancelAnimationFrame(raf);
    if (window.__CULVERTaudio) window.__CULVERTaudio.stop();
  }
  function frame() {
    const t = (performance.now() - t0) / 1000;
    if (t >= S.duration) { stop(); renderFrame(ctx, 0, S); return; }
    renderFrame(ctx, t, S);
    raf = requestAnimationFrame(frame);
  }
  btn.addEventListener('click', () => {
    if (playing) { stop(); return; }
    playing = true;
    btn.textContent = '■ STOP';
    btn.classList.add('playing');
    if (window.__CULVERTaudio) window.__CULVERTaudio.start(S);
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
  });
  renderFrame(ctx, 0, S);
})();
</script>
</body></html>`;

fs.writeFileSync(path.join(__dirname, 'player.html'), html);
console.log('player.html written —', (S.duration / 60).toFixed(0), 'min,',
  S.shots.length, 'shots,', S.captions.length, 'captions,', (S.audio.cues || []).length, 'cues, audio global __CULVERTaudio');
