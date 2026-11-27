const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [
  '/workspace/417-film/node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf',
  '/workspace/417-film/node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
]);
const { W, H, renderFrame } = require('./engine.js');
const story = require('./story.js');

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
renderFrame(ctx, 51, story);

const lifted = new Canvas(W, H);
const lc = lifted.getContext('2d');
lc.drawImage(cv, 0, 0);
lc.globalCompositeOperation = 'screen';
lc.fillStyle = 'rgb(118, 122, 138)';
lc.fillRect(0, 0, W, H);
lc.globalCompositeOperation = 'source-over';

ctx.drawImage(lifted, 0, 0);

ctx.textAlign = 'center';
ctx.shadowColor = '#000';
ctx.shadowBlur = 18;
ctx.fillStyle = '#e8e2d2';
ctx.font = 'bold 104px Arial';
ctx.fillText('THE HIJACKED SIGNAL', W / 2, 148);
ctx.fillStyle = '#ff3b30';
ctx.font = 'bold 50px Arial';
ctx.fillText('"HELLO, ARTHUR."', W / 2, 224);
ctx.shadowBlur = 0;

require('fs').writeFileSync('thumbnail.jpg', cv.toBufferSync('image/jpeg', { quality: 0.88 }));
console.log('thumbnail.jpg written (hijacker reveal t=51, lifted + titles)');
