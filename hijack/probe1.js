// Numeric reach probe: hands on props, feet on floor, hip vs seat height.
const { Canvas, FontLibrary } = require('skia-canvas');
const fs = require('fs');
const fonts = '/workspace/417-film/node_modules/dejavu-fonts-ttf/ttf/';
FontLibrary.use('Arial', [fonts + 'DejaVuSans.ttf', fonts + 'DejaVuSans-Bold.ttf']);
const S = require('/workspace/hijack/story.js');
const eng = require('/workspace/hijack/engine.js');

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
  { t: 24, who: 'arthur', what: 'work: near hand on desk slab', hand: 'handL', target: [755, 757], tol: 26 },
  { t: 24, who: 'arthur', what: 'work: far hand on desk corner', hand: 'handR', target: [778, 757], tol: 26 },
  { t: 24, who: 'arthur', what: 'work: feet on floor', hand: 'footL', target: [830, 880], tolY: 3, yOnly: true },
  { t: 44, who: 'arthur', what: 'slamL: hand on kill switch', hand: 'handL', target: [700, 560], tol: 30 },
  { t: 163, who: 'arthur', what: 'reachDial: hand at dial knob', hand: 'handL', target: [690, 722], tol: 30 },
  { t: 336, who: 'arthur', what: 'mic: hand on mic head', hand: 'handL', target: [762, 686], tol: 30 },
  { t: 380, who: 'arthur', what: 'mic end: hand on mic head', hand: 'handL', target: [762, 686], tol: 34 },
  { t: 390, who: 'arthur', what: 'sob: near hand on desk', hand: 'handL', target: [760, 757], tol: 30 },
  { t: 390, who: 'arthur', what: 'sob: far hand at rest', hand: 'handR', target: [868, 816], tol: 40 },
  { t: 470, who: 'arthur', what: 'drive: near hand left rim', hand: 'handL', target: [4735, 715], tol: 26 },
  { t: 470, who: 'arthur', what: 'drive: far hand right rim', hand: 'handR', target: [4795, 715], tol: 26 },
  { t: 470, who: 'arthur', what: 'drive: feet on car floor', hand: 'footL', target: [4735, 880], tolY: 3, yOnly: true },
  { t: 430, who: 'manager', what: 'stand: feet on floor', hand: 'footL', target: [1350, 880], tolY: 3, yOnly: true },
  { t: 8, who: 'arthur', what: 'work t=8: near hand on desk', hand: 'handL', target: [755, 757], tol: 26 },
  { t: 214, who: 'arthur', what: 'work t=214: near hand on desk', hand: 'handL', target: [755, 757], tol: 26 },
];

let fail = 0;
for (const c of checks) {
  const s = snap(c.t);
  const ch = s.chars[c.who];
  if (!ch) { console.log(`t=${c.t} ${c.who} MISSING`); fail++; continue; }
  const got = ch[c.hand];
  if (c.yOnly) {
    const dy = Math.abs(got[1] - c.target[1]);
    const ok = dy <= c.tolY;
    if (!ok) fail++;
    console.log(`t=${String(c.t).padStart(3)} ${ok ? 'PASS' : 'FAIL'} ${c.who}.${c.hand} y=${got[1]} (floor ${c.target[1]}, dy=${dy.toFixed(1)}) — ${c.what}`);
  } else {
    const dx = got[0] - c.target[0], dy = got[1] - c.target[1];
    const d = Math.hypot(dx, dy);
    const ok = d <= c.tol;
    if (!ok) fail++;
    console.log(`t=${String(c.t).padStart(3)} ${ok ? 'PASS' : 'FAIL'} ${c.who}.${c.hand} got=(${got}) want=(${c.target}) d=${d.toFixed(1)} — ${c.what}`);
  }
}
console.log(fail === 0 ? 'ALL REACH CHECKS PASS' : `${fail} REACH FAILURES`);
process.exit(fail === 0 ? 0 : 1);
