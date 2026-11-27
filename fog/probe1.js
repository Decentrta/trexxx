// THE FOG PROTOCOL — numeric reach probe: hands on props, feet on floor.
const { Canvas, FontLibrary } = require('skia-canvas');
const fonts = '/workspace/417-film/node_modules/dejavu-fonts-ttf/ttf/';
FontLibrary.use('Arial', [fonts + 'DejaVuSans.ttf', fonts + 'DejaVuSans-Bold.ttf']);
const S = require('/workspace/fog/story.js');
const eng = require('/workspace/fog/engine.js');

const cv = new Canvas(eng.W, eng.H);
const ctx = cv.getContext('2d');

function snap(t) {
  eng.renderFrame(ctx, t, S);
  const cam = S._dbg.cam;
  const toW = (sx, sy) => [(sx - 960) / cam.z + cam.cx, (sy - 580) / cam.z + cam.cy];
  const out = { t, cam: { cx: cam.cx, cy: cam.cy, z: +cam.z.toFixed(3) }, chars: {} };
  for (const name of Object.keys(S._dbg.hands)) {
    const h = S._dbg.hands[name];
    out.chars[name] = {
      handL: toW(h.handL[0], h.handL[1]).map(v => +v.toFixed(1)),
      handR: toW(h.handR[0], h.handR[1]).map(v => +v.toFixed(1)),
      footL: toW(h.footL[0], h.footL[1]).map(v => +v.toFixed(1)),
      footR: toW(h.footR[0], h.footR[1]).map(v => +v.toFixed(1)),
      hip: toW(h.hip[0], h.hip[1]).map(v => +v.toFixed(1)),
    };
  }
  return out;
}

const checks = [
  // Drive pose: hands on wheel rim (center 4765,715 r30), feet on car floor.
  { t: 10, who: 'driver', what: 'drive: near hand left rim', hand: 'handL', target: [4735, 715], tol: 26 },
  { t: 10, who: 'driver', what: 'drive: far hand right rim', hand: 'handR', target: [4795, 715], tol: 26 },
  { t: 10, who: 'driver', what: 'drive: feet on car floor', hand: 'footL', target: [4735, 880], tolY: 3, yOnly: true },
  { t: 60, who: 'driver', what: 'drive t=60: near hand rim', hand: 'handL', target: [4735, 715], tol: 26 },
  { t: 140, who: 'driver', what: 'drive t=140: near hand rim', hand: 'handL', target: [4735, 715], tol: 26 },
  { t: 210, who: 'driver', what: 'drive t=210: near hand rim', hand: 'handL', target: [4735, 715], tol: 26 },
  { t: 245, who: 'driver', what: 'drive t=245: near hand rim (panic lean)', hand: 'handL', target: [4735, 715], tol: 45 },
  // Note grab: left hand out the window to the sill/wiper note.
  { t: 41, who: 'driver', what: 'reachL: hand at window sill note', hand: 'handL', target: [4540, 748], tol: 26 },
  // Stand (dawn world): feet on ground.
  { t: 330, who: 'driver', what: 'stand t=330: feet on ground', hand: 'footL', target: [3750, 880], tolY: 3, yOnly: true },
  { t: 344, who: 'driver', what: 'stand t=344: feet on ground', hand: 'footR', target: [3750, 880], tolY: 3, yOnly: true },
  // Walk to house: both feet near floor, no sink, no float.
  { t: 348, who: 'driver', what: 'walk t=348: planted foot on floor', hand: 'plant', target: [4300, 880], tolY: 8 },
  { t: 350.5, who: 'driver', what: 'walk t=350.5: planted foot on floor', hand: 'plant', target: [4300, 880], tolY: 8 },
  { t: 352, who: 'driver', what: 'walk t=352: planted foot on floor', hand: 'plant', target: [4300, 880], tolY: 8 },
  // reachR finale: right hand raised toward the open door.
  { t: 358.5, who: 'driver', what: 'reachR: right hand up/forward', hand: 'handR', target: [4780, 640], tol: 60 },
];

let fail = 0;
for (const c of checks) {
  const s = snap(c.t);
  const ch = s.chars[c.who];
  if (!ch) { console.log(`t=${c.t} ${c.who} MISSING`); fail++; continue; }
  const got = c.hand === 'plant'
    ? (ch.footL[1] >= ch.footR[1] ? ch.footL : ch.footR)
    : ch[c.hand];
  if (c.yOnly || c.hand === 'plant') {
    const dy = Math.abs(got[1] - c.target[1]);
    const ok = dy <= c.tolY;
    if (!ok) fail++;
    console.log(`t=${String(c.t).padStart(3)} ${ok ? 'PASS' : 'FAIL'} ${c.who}.${c.hand} y=${got[1]} (floor ${c.target[1]}, dy=${dy.toFixed(1)}) \u2014 ${c.what}`);
  } else {
    const dx = got[0] - c.target[0], dy = got[1] - c.target[1];
    const d = Math.hypot(dx, dy);
    const ok = d <= c.tol;
    if (!ok) fail++;
    console.log(`t=${String(c.t).padStart(3)} ${ok ? 'PASS' : 'FAIL'} ${c.who}.${c.hand} got=(${got}) want=(${c.target}) d=${d.toFixed(1)} \u2014 ${c.what}`);
  }
}
console.log(fail === 0 ? 'ALL REACH CHECKS PASS' : `${fail} REACH FAILURES`);
process.exit(fail === 0 ? 0 : 1);
