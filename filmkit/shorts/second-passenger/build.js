// FILMKIT — build the player page (preview.html) for quick browser review
const fs = require('fs');
const path = require('path');
const S = require('./story.js');
const eng = require('./engine.js');
const dur = `${Math.floor(S.duration / 60)}:${String(Math.round(S.duration % 60)).padStart(2, '0')}`;
const html = `<!doctype html><html><head><meta charset="utf-8"><title>${S.title}</title>
<style>body{margin:0;background:#000;display:flex;flex-direction:column;align-items:center;font-family:Arial;color:#888}
canvas{max-width:100vw;max-height:92vh}p{margin:6px;font-size:12px;letter-spacing:2px}</style></head>
<body><canvas id="c" width="${eng.W}" height="${eng.H}"></canvas>
<p>${S.title} &middot; ${dur} &middot; no dialogue</p>
<script src="rig.js"></script>
<script>window.require = () => window.__RIG__;</script>
<script>window.__RENDER__ = false;</script>
<script src="engine.js"></script>
<script>window.__STORY__ = ${fs.readFileSync(path.join(__dirname, 'story.js'), 'utf8').replace(/^module\.exports\s*=/, '').replace(/;\s*$/, '')};</script>
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'preview.html'), html);
console.log('preview.html written —', dur + ',',
  eng.W + 'x' + eng.H + ',', S.shots.length, 'shots,', S.captions.length, 'captions');
