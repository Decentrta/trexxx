'use strict';
const DIR = __dirname;
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const fs = require('fs');
const eng = require(DIR + '/engine.js');
const S = require(DIR + '/story.js');
const { W, H, renderFrame } = eng;
const ss = S.sections;
const beats = [];
const pick = (id, fracs) => { const s = ss.find(x => x.id === id); fracs.forEach((f, i) => beats.push(`${id}${'abcdefgh'[i]}_${Math.round(f * 100)}`, s.t0 + (s.t1 - s.t0) * f)); };
pick('s0', [0.1, 0.3, 0.45, 0.62, 0.8, 0.95]);
pick('s1', [0.1, 0.3, 0.5, 0.72, 0.92]);
pick('s2', [0.12, 0.35, 0.6, 0.9]);
pick('s3', [0.1, 0.3, 0.5, 0.72, 0.93]);
pick('s4', [0.15, 0.4, 0.6, 0.85]);
pick('s5', [0.08, 0.25, 0.45, 0.68, 0.9]);
pick('s6', [0.2, 0.5, 0.62, 0.8, 0.97]);
const cv = new Canvas(W, H), ctx = cv.getContext('2d');
for (let i = 0; i < beats.length; i += 2) {
  renderFrame(ctx, beats[i + 1], S);
  fs.writeFileSync(`/workspace/.tmp/ep3_${beats[i]}.png`, cv.toBufferSync('image/png'));
}
console.log('stills done:', beats.length / 2);
