// geometry probes: feet planted, hands reaching props
const { Canvas, FontLibrary } = require('skia-canvas');
const path = require('path');
FontLibrary.use('Arial', [
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
]);
const eng = require('./engine.js');
const story = require('./story.js');
const { W, H, renderFrame } = eng;

const cv = new Canvas(W, H);
const ctx = cv.getContext('2d');
function snap(t) { renderFrame(ctx, t, story); return story._dbg; }
function toW(dbg, p, who) {
  const c = story._chars[who];
  return [p[0] + c.x, p[1] + c.y];
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const checks = [
  { t: 10, who: 'hero', what: 'lieBed: on mattress', hand: 'plant', target: [620, 792], tolY: 10 },
  { t: 34, who: 'hero', what: 'reachL: hand at lamp', hand: 'handL', target: [940, 770], tol: 55 },
  { t: 62, who: 'hero', what: 'sitFloor: feet on floor', hand: 'plant', target: [950, 880], tolY: 8 },
  { t: 88, who: 'hero', what: 'press: head at wall', hand: 'head', target: [1532, 682], tol: 60 },
  { t: 112, who: 'hero', what: 'cower on cushion: feet on floor', hand: 'plant', target: [910, 880], tolY: 8 },
  { t: 120, who: 'hero', what: 'pickL: hand at phone (nightstand)', hand: 'handL', target: [1000, 800], tol: 60 },
  { t: 190, who: 'hero', what: 'running: feet near floor', hand: 'plant', target: [2050, 880], tolY: 26 },
  { t: 220, who: 'hero', what: 'booth sit: feet on floor', hand: 'plant', target: [2900, 880], tolY: 8 },
  { t: 228, who: 'hero', what: 'write: hand on table', hand: 'handR', target: [3002, 755], tol: 60 },
  { t: 243, who: 'waitress', what: 'waitress reach: hand at phone', hand: 'handL', target: [2988, 705], tol: 60 },
  { t: 250, who: 'hero', what: 'listen: hand at ear', hand: 'ear', tol: 50 },
  { t: 313, who: 'hero', what: 'stare at stool: feet on floor', hand: 'plant', target: [5990, 880], tolY: 6 },
  { t: 326, who: 'hero', what: 'pick: hand at phone on stool', hand: 'handR', target: [6100, 800], tol: 65 },
  { t: 358, who: 'hero', what: 'frozen finale: feet on floor', hand: 'plant', target: [5990, 880], tolY: 6 },
];

let pass = 0, fail = 0;
for (const c of checks) {
  const dbg = snap(c.t);
  const ch = dbg.hands[c.who];
  if (!ch) { console.log(`FAIL t=${c.t} ${c.what}: char missing`); fail++; continue; }
  let d, ok;
  if (c.hand === 'plant') {
    const fl = toW(dbg, ch.footL, c.who), fr = toW(dbg, ch.footR, c.who);
    const low = Math.max(fl[1], fr[1]);
    d = Math.abs(low - c.target[1]);
    ok = d <= c.tolY && Math.abs((fl[0] + fr[0]) / 2 - c.target[0]) < (c.tolX || 130);
    console.log(`${ok ? 'PASS' : 'FAIL'} t=${c.t} ${c.what}: feet=(${fl.map(v => v.toFixed(0))},${fr.map(v => v.toFixed(0))}) plant=${d.toFixed(1)}`);
  } else if (c.hand === 'ear') {
    const hd = toW(dbg, ch.head, c.who), hr = toW(dbg, ch.handR, c.who);
    d = dist(hd, hr);
    ok = d <= c.tol;
    console.log(`${ok ? 'PASS' : 'FAIL'} t=${c.t} ${c.what}: head=(${hd.map(v => v.toFixed(0))}) handR=(${hr.map(v => v.toFixed(0))}) d=${d.toFixed(1)}`);
  } else {
    const p = toW(dbg, ch[c.hand], c.who);
    d = dist(p, c.target);
    ok = d <= c.tol;
    console.log(`${ok ? 'PASS' : 'FAIL'} t=${c.t} ${c.what}: ${c.hand}=(${p.map(v => v.toFixed(0))}) target=(${c.target}) d=${d.toFixed(1)}`);
  }
  ok ? pass++ : fail++;
}
console.log(`\nprobe: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
