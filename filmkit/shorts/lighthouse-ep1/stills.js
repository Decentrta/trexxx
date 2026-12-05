const DIR = '/workspace/github__Decentrta__trexxx/filmkit/shorts/lighthouse-ep1';
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const fs = require('fs');
const eng = require(DIR + '/engine.js');
const S = require(DIR + '/story.js');
const { W, H, renderFrame } = eng;
const beats = {
  s0a: 8, s0b: 20, s0c: 32, s0d: 42, s0e: 49,
  s1a: 66, s1b: 79,
  s2a: 100, s2b: 128, s2c: 152, s2d: 166,
  s3a: 190, s3b: 214, s3c: 224,
  s4a: 248, s4b: 272, s4c: 292,
  s5a: 315, s5b: 335, s5c: 355, s5d: 372,
  s6a: 395, s6b: 415, s6c: 435,
  s7a: 458, s7b: 472, s7c: 490,
  s8a: 512, s8b: 535, s8c: 550,
  s9a: 570, s9b: 585, s9c: 594,
};
const cv = new Canvas(W, H), ctx = cv.getContext('2d');
for (const [k, t] of Object.entries(beats)) {
  renderFrame(ctx, t, S);
  fs.writeFileSync(`/workspace/.tmp/ep1_${k}_${t}.png`, cv.toBufferSync('image/png'));
}
console.log('stills done:', Object.keys(beats).length);
