// dump QA crops of key moments
const { Canvas, FontLibrary } = require('skia-canvas');
const fs = require('fs');
const path = require('path');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const { W, H, renderFrame } = eng;
fs.mkdirSync(path.join(__dirname, 'qa'), { recursive: true });
(async () => {
  const times = process.argv.slice(2).map(Number);
  for (const t of times) {
    const cv = new Canvas(W, H);
    renderFrame(cv.getContext('2d'), t, story);
    fs.writeFileSync(path.join(__dirname, 'qa', `t${t}.jpg`), await cv.toBuffer('image/jpeg', { quality: 0.82 }));
    console.log('qa/t' + t + '.jpg');
  }
})();
