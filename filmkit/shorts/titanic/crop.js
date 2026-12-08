const fs = require('fs');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
(async () => {
  const img = await loadImage('out/r2_t55_0.png');
  const c = createCanvas(1920, 1080), x = c.getContext('2d');
  const [sx, sy, w, h, name] = process.argv.slice(2).map((v, i) => i < 4 ? Number(v) : v);
  x.drawImage(img, sx, sy, w, h, 0, 0, 1920, 1080);
  fs.writeFileSync('out/' + name + '.png', c.toBuffer('image/png'));
  console.log('wrote out/' + name + '.png');
})();
