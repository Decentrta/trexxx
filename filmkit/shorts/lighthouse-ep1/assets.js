'use strict';
// packs QA stills into out/ and writes a preview page (index.html)
const fs = require('fs');
const path = require('path');
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const S = require('./story.js');

fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
let cards = '';
for (const s of S.sections) {
  const t = (s.t0 + s.t1) / 2;
  const src = `/workspace/.tmp/ep1_${s.id}_mid.png`;
  try {
    const eng = require('./engine.js');
    const cv = new Canvas(eng.W, eng.H), ctx = cv.getContext('2d');
    eng.renderFrame(ctx, t, S);
    const f = `out/${s.id}.png`;
    fs.writeFileSync(path.join(__dirname, f), cv.toBufferSync('image/jpeg', 0.82));
    cards += `<div class="card"><img src="${f}"><div>${s.id} · ${t.toFixed(0)}s</div></div>\n`;
  } catch (e) { console.log('skip', s.id, e.message); }
}
const html = `<!doctype html><meta charset="utf-8"><title>Episode 1 preview</title>
<style>body{background:#060a12;color:#d6d2c4;font-family:Arial;margin:24px}
video{width:100%;max-width:960px;display:block;margin:0 auto 24px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:1400px;margin:0 auto}
.card img{width:100%;border-radius:6px}.card{text-align:center;font-size:14px;opacity:.85}</style>
<h1 style="text-align:center">What Did a Lighthouse Keeper Actually Do All Day?</h1>
<video controls src="filmkit.mp4"></video>
<div class="grid">${cards}</div>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html + out/ section stills written');
