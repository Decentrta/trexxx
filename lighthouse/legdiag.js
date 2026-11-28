// leg diagnostics v2 — correct world mapping: world = char.pos + local dbg point
'use strict';
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'), require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf')]);
const S = require('./story.js');
const eng = require('./engine.js');
const cv = new Canvas(eng.W, eng.H);
const ctx = cv.getContext('2d');

const FLOOR = 880;
// seated/lying blends + walk/run windows
const WIN = [[0, 30], [50, 62], [78, 96], [100, 130], [172, 198], [204, 214], [244, 262], [262, 276], [286, 308], [320, 332]];

const flags = { inverted: 0, kneeGround: 0, belowFloor: 0, jump: 0 };
const worst = { inverted: null, kneeGround: null, belowFloor: null, jump: null };
const samples = [];

for (const [t0, t1] of WIN) {
  let prev = null;
  for (let t = t0; t <= t1 + 1e-9; t += 1 / 30) {
    eng.renderFrame(ctx, t, S);
    const st = S._chars.keeper, h = S._dbg.hands.keeper;
    if (!st || !h) continue;
    const w = (p) => [st.x + p[0], st.y + p[1]];
    const hip = w(h.hip);
    for (const side of ['L', 'R']) {
      
    }
    for (const side of ['L', 'R']) {
      const f = w(h['foot' + side]);
      const k = w(h['knee' + side] || h['foot' + side]);
      const tag = { t: +t.toFixed(2), side, pose: st.pose.name, spd: +st.speed.toFixed(0), hipDrop: +st.pose.hipDrop.toFixed(0), lean: +st.pose.lean.toFixed(2) };
      if (k[1] > f[1] + 4) { flags.inverted++; if (!worst.inverted || k[1] - f[1] > worst.inverted.inv) worst.inverted = { ...tag, inv: +(k[1] - f[1]).toFixed(1), kneeY: +k[1].toFixed(0), footY: +f[1].toFixed(0) }; }
      if (k[1] > FLOOR - 14) { flags.kneeGround++; if (!worst.kneeGround || k[1] > worst.kneeGround.kneeY) worst.kneeGround = { ...tag, kneeY: +k[1].toFixed(0), footY: +f[1].toFixed(0) }; }
      if (f[1] > FLOOR + 2) { flags.belowFloor++; if (!worst.belowFloor || f[1] - FLOOR > worst.belowFloor.depth) worst.belowFloor = { ...tag, depth: +(f[1] - FLOOR).toFixed(1) }; }
      if (prev && prev["foot" + side]) {
        const pf = prev['foot' + side];
        const jump = Math.hypot(f[0] - pf[0], f[1] - pf[1]);
        if (jump > 26 && st.speed < 200) { flags.jump++; if (!worst.jump || jump > worst.jump.jump) worst.jump = { ...tag, jump: +jump.toFixed(1) }; }
      }
      prev = prev || {}; prev['foot' + side] = f;
    }
    if ((t * 30) % 15 === 0) samples.push({ t: +t.toFixed(2), pose: st.pose.name, spd: +st.speed.toFixed(0), hd: +st.pose.hipDrop.toFixed(0), footLy: +(st.y + h.footL[1]).toFixed(0), footRy: +(st.y + h.footR[1]).toFixed(0), kneeLy: h.kneeL ? +(st.y + h.kneeL[1]).toFixed(0) : null });
  }
}
console.log('flags:', flags);
console.log('worst inverted    :', worst.inverted);
console.log('worst knee@ground :', worst.kneeGround);
console.log('worst below-floor :', worst.belowFloor);
console.log('worst foot jump   :', worst.jump);
console.log('samples (pose spd hipDrop footLy footRy kneeLy):');
for (const s of samples) console.log(' ', s.t, s.pose, 'spd', s.spd, 'hd', s.hd, 'fLy', s.footLy, 'fRy', s.footRy, 'kLy', s.kneeLy);
