// full-film leg/torso anomaly scan: torso tilt, thigh crossing, knee inversion
'use strict';
const { Canvas, FontLibrary } = require('skia-canvas');
FontLibrary.use('Arial', [require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'), require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf')]);
const S = require('./story.js');
const eng = require('./engine.js');
const cv = new Canvas(eng.W, eng.H);
const ctx = cv.getContext('2d');

const d2r = (d) => (d * Math.PI) / 180;
const segX = (p1, p2, p3, p4) => { // do segments p1p2 and p3p4 properly intersect
  const d1 = [p2[0] - p1[0], p2[1] - p1[1]], d2 = [p4[0] - p3[0], p4[1] - p3[1]];
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(den) < 1e-9) return false;
  const t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / den;
  const u = ((p3[0] - p1[0]) * d1[1] - (p3[1] - p1[1]) * d1[0]) / den;
  return t > 0.08 && t < 0.92 && u > 0.08 && u < 0.92; // away from shared hip
};

const worst = { tilt: null, cross: 0, kneeUp: null };
const crossLog = {};
const tiltLog = [];
for (let t = 0; t <= 360; t += 1 / 10) {
  eng.renderFrame(ctx, t, S);
  const st = S._chars.keeper, h = S._dbg.hands.keeper;
  if (!st || !h) continue;
  const pose = st.pose;
  const moving = st.speed > 14 && pose.hipDrop < 20 && Math.abs(pose.lean) < 0.5;
  const hip = [st.x + h.hip[0], st.y + h.hip[1]];
  const neck = [st.x + h.neck[0], st.y + h.neck[1]];
  const tilt = Math.atan2(neck[0] - hip[0], -(neck[1] - hip[1])) * 180 / Math.PI;
  if (moving && (!worst.tilt || Math.abs(tilt) > Math.abs(worst.tilt.tilt)))
    worst.tilt = { t: +t.toFixed(2), tilt: +tilt.toFixed(1), pose: pose.name, spd: +st.speed.toFixed(0), lean: +pose.lean.toFixed(2) };
  if (moving) tiltLog.push({ t: +t.toFixed(2), tilt: +tilt.toFixed(1), pose: pose.name });
  const kL = [st.x + h.kneeL[0], st.y + h.kneeL[1]], kR = [st.x + h.kneeR[0], st.y + h.kneeR[1]];
  const fL = [st.x + h.footL[0], st.y + h.footL[1]], fR = [st.x + h.footR[0], st.y + h.footR[1]];
  const crossed = segX(hip, kL, hip, kR) || segX(kL, fL, hip, kR) || segX(hip, kL, kR, fR);
  if (crossed) {
    worst.cross++;
    const key = Math.floor(t);
    crossLog[key] = (crossLog[key] || 0) + 1;
  }
  if (kL[1] < hip[1] - 10 || kR[1] < hip[1] - 10) {
    const up = +(Math.min(hip[1] - kL[1], hip[1] - kR[1])).toFixed(1);
    if (!worst.kneeUp || up > worst.kneeUp.up)
      worst.kneeUp = { t: +t.toFixed(2), up, pose: pose.name, spd: +st.speed.toFixed(0), hd: +pose.hipDrop.toFixed(0) };
  }
}
const spans = [];
let start = null, prev = null;
for (const k of Object.keys(crossLog).map(Number).sort((a, b) => a - b)) {
  if (start === null) start = k;
  else if (k !== prev + 1) { spans.push([start, prev]); start = k; }
  prev = k;
}
if (start !== null) spans.push([start, prev]);
console.log('crossing spans (s):', spans.map(([a, b]) => a + '-' + (b + 1)).join(', '));
console.log('worst torso tilt while moving:', worst.tilt);
console.log('thigh-crossing frames:', worst.cross);
console.log('worst knee-above-hip:', worst.kneeUp);
const hi = tiltLog.filter((e) => Math.abs(e.tilt) > 20);
console.log('frames with |tilt|>20 while moving:', hi.length);
for (const e of hi.slice(0, 20)) console.log(' ', e.t, e.pose, e.tilt);
