// FILMKIT — build the player page (preview.html) for quick browser review
const fs = require('fs');
const path = require('path');
const S = require('./story.js');
const html = `<!doctype html><html><head><meta charset="utf-8"><title>${S.title}</title>
<style>body{margin:0;background:#000;display:flex;flex-direction:column;align-items:center;font-family:Arial;color:#888}
canvas{max-width:100vw;max-height:92vh}p{margin:6px;font-size:12px;letter-spacing:2px}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas>
<p>${S.title} &middot; ${(S.duration / 60).toFixed(0)}:00 &middot; no dialogue</p>
<script src="rig.js"></script>
<script>window.require = () => window.__RIG__;</script>
<script>window.__RENDER__ = false;</script>
<script src="engine.js"></script>
<script>window.__STORY__ = ${fs.readFileSync(path.join(__dirname, 'story.js'), 'utf8').replace(/^module\.exports\s*=/, '').replace(/;\s*$/, '')};</script>
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'preview.html'), html);
console.log('preview.html written —', (S.duration / 60).toFixed(0), 'min,',
  S.shots.length, 'shots,', S.captions.length, 'captions,', (S.audio.cues || []).length, 'cues');
