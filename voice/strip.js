// contact strip: tile cropped frames of a time window for visual motion QA
'use strict';
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'), require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf')]);
const S = require('./story.js');
const eng = require('./engine.js');
const fs = require('fs');

// [name, t0, t1, step, cx, cy, halfW, halfH]  (world-space crop box)
const STRIPS = [
  ['booth_walk', 202, 211, 0.35, 2850, 660, 420, 320],
  ['apt_walk', 301, 313, 0.35, 5900, 660, 420, 320],
  ['waitress', 230, 245, 0.4, 3150, 660, 460, 320],
  ['backpedal', 45, 51, 0.25, 950, 650, 340, 300],
];

const main = async () => {
  const cv = new Canvas(eng.W, eng.H);
  const ctx = cv.getContext('2d');
  fs.mkdirSync('qa', { recursive: true });
  for (const [name, t0, t1, step, cx, cy, hw, hh] of STRIPS) {
    const ts = [];
    for (let t = t0; t <= t1 + 1e-9; t += step) ts.push(+t.toFixed(2));
    const cw = 240, ch = Math.round((240 * (2 * hh)) / (2 * hw));
    const out = new Canvas(cw * ts.length, ch);
    const octx = out.getContext('2d');
    ts.forEach((t, i) => {
      eng.renderFrame(ctx, t, S);
      const cam = S._dbg.cam;
      const sx = (cx - cam.cx) * cam.z + 960, sy = (cy - cam.cy) * cam.z + 580;
      const sw = 2 * hw * cam.z, sh = 2 * hh * cam.z;
      octx.drawImage(cv, sx - sw / 2, sy - sh / 2, sw, sh, i * cw, 0, cw, ch);
    });
    fs.writeFileSync(`qa/${name}_strip.jpg`, await out.toBuffer('image/jpeg', { quality: 0.82 }));
    console.log(name, ts.length, 'tiles');
  }
};
main();
