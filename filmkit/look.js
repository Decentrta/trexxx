'use strict';
// filmkit/look.js — eyes for an agent that cannot see. Renders three moments of every shot and measures what a viewer
// would complain about. It judges nothing about taste: a person (or an AI that can see) still looks at the sheets.
//   cd shorts/<ep> && node ../../look.js [<ep>.js]        → a table, out/look.json, exit 1 if anything is flagged
//   LOOK_SOFT=1 …                                          → report only, exit 0
// Flags:  STILL   the picture barely changes (0.2 s apart, three times, captions excluded)
//         DARK    nothing in the frame is bright enough to look at
//         LOST    the biggest figure has almost the same brightness as what is around it
//         EMPTY   almost no drawn detail anywhere
//         SMALL   film-wide: too few hero shots with a figure at 45% of the frame height or more
const fs = require('fs'), path = require('path');
const RD = require('./render.js'), PE = require('./people.js');
const LIMIT = { still: 0.10, dark: 95, lost: 9, empty: 0.012, big: 0.45, bigShare: 1 / 3 };
const W = 1920, H = 1080, TOP = 900, STEP = 6;                                          // caption band excluded, one pixel in 6

function luma(cv) { const d = cv.data(), out = new Float32Array(Math.floor(W / STEP) * Math.floor(TOP / STEP)); let k = 0; for (let y = 0; y + STEP <= TOP; y += STEP) for (let x = 0; x + STEP <= W; x += STEP) { const i = (y * W + x) * 4; out[k++] = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; } return out; }
const cols = Math.floor(W / STEP), rows = Math.floor(TOP / STEP);
const pct = (a, p) => { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
function look(ep, CL) {
  const cv = CL.createCanvas(W, H), c = cv.getContext('2d'), out = [];
  for (const sh of ep.S.flat()) {
    const r = { shot: sh.key, t: +sh.t0.toFixed(1), place: sh.place, flags: [], motion: 0, bright: 0, detail: 0, figure: 0, contrast: null };
    for (const f of [0.2, 0.5, 0.8]) {
      const t = sh.t0 + (sh.t1 - sh.t0) * f; ep.frame(c, t); const a = luma(cv), seen = PE.SEEN.slice(), z = typeof sh.reframe === 'function' ? sh.reframe({ f, lt: t - sh.t0, t0: sh.t0, t1: sh.t1, key: sh.key }, t).z : sh.reframe ? sh.reframe.z : 1;
      let e = 0; for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) { const i = y * cols + x; if (Math.abs(a[i] - a[i - 1]) + Math.abs(a[i] - a[i - cols]) > 14) e++; }
      r.detail = Math.max(r.detail, e / a.length); r.bright = Math.max(r.bright, pct(a, 0.985));
      const big = seen.sort((p, q) => q.h - p.h)[0];
      if (big) { r.figure = Math.max(r.figure, Math.min(1, big.h * z / H)); const b = big.bbox, inn = [], ring = [];
        if (z === 1) { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const X = x * STEP, Y = y * STEP, inside = X > b.x && X < b.x + b.w && Y > b.y && Y < b.y + b.h; if (inside) inn.push(a[y * cols + x]); else if (X > b.x - 90 && X < b.x + b.w + 90 && Y > b.y - 90 && Y < b.y + b.h + 90) ring.push(a[y * cols + x]); }
          if (inn.length > 40 && ring.length > 40) { const v = Math.max(Math.abs(pct(inn, 0.9) - pct(ring, 0.5)), Math.abs(pct(inn, 0.1) - pct(ring, 0.5))); r.contrast = Math.max(r.contrast || 0, v); } } }
      ep.frame(c, t + 0.2); const b2 = luma(cv); let m = 0; for (let i = 0; i < a.length; i++) m += Math.abs(a[i] - b2[i]); r.motion = Math.max(r.motion, m / a.length);
    }
    if (r.motion < LIMIT.still) r.flags.push('STILL'); if (r.bright < LIMIT.dark) r.flags.push('DARK'); if (r.contrast != null && r.contrast < LIMIT.lost) r.flags.push('LOST'); if (r.detail < LIMIT.empty) r.flags.push('EMPTY');
    out.push(r);
  }
  const hero = out.filter(r => r.figure > 0), share = hero.length ? hero.filter(r => r.figure >= LIMIT.big).length / hero.length : 1;
  return { shots: out, heroShots: hero.length, bigShare: share, small: share < LIMIT.bigShare };
}
module.exports = { look, LIMIT };
if (require.main === module) {
  const dir = process.cwd(), file = path.resolve(process.argv[2] || path.basename(dir) + '.js'), CL = RD.loadCanvas(); RD.registerFont(CL);
  const ep = require(file)(CL.createCanvas), R = look(ep, CL), p = (v, n) => String(v).padEnd(n);
  console.log(p('shot', 8) + p('time', 7) + p('figure', 8) + p('motion', 8) + p('bright', 8) + p('detail', 8) + p('contrast', 10) + 'flags');
  for (const r of R.shots) console.log(p(r.shot, 8) + p(r.t, 7) + p(r.figure ? Math.round(r.figure * 100) + '%' : '-', 8) + p(r.motion.toFixed(2), 8) + p(Math.round(r.bright), 8) + p((r.detail * 100).toFixed(1) + '%', 8) + p(r.contrast == null ? '-' : Math.round(r.contrast), 10) + r.flags.join(' '));
  const n = R.shots.filter(r => r.flags.length).length;
  console.log(`\n${n} of ${R.shots.length} shots flagged; figures fill 45% or more of the frame in ${Math.round(R.bigShare * 100)}% of ${R.heroShots} figure shots${R.small ? '  ← SMALL (want 33% or more)' : ''}`);
  fs.mkdirSync(path.join(dir, 'out'), { recursive: true }); fs.writeFileSync(path.join(dir, 'out', 'look.json'), JSON.stringify(R, null, 1));
  if ((n || R.small) && !process.env.LOOK_SOFT) process.exitCode = 1;
}
