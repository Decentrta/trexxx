'use strict';
// timings.json from narration.json + real voice_N.mp3 durations (ffprobe), estimate fallback.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const NARR = require('./narration.json');
const ffprobe = require('@ffprobe-installer/ffprobe').path;
const LEAD = 0.6, GAP = 1.1, TAIL = 0.5, OUTRO = 8.0, CPS = 0.0588, PAUSE = 0.9;
const dur = [];
for (let i = 0; i < NARR.length; i++) {
  const vf = path.join(__dirname, `voice_${i + 1}.mp3`);
  if (fs.existsSync(vf) && fs.statSync(vf).size > 20000) dur.push(parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vf]).toString().trim()));
  else dur.push(NARR[i].length * CPS + PAUSE);
}
let t = 0; const sections = [];
for (let i = 0; i < NARR.length; i++) { const t0 = t, t1 = t + LEAD + dur[i] + TAIL; sections.push({ t0: +t0.toFixed(2), t1: +t1.toFixed(2), dur: +dur[i].toFixed(2) }); t = t1 + GAP; }
const DUR = +(t - GAP + OUTRO).toFixed(2);
fs.writeFileSync(path.join(__dirname, 'timings.json'), JSON.stringify({ sections, dur: DUR }, null, 1));
console.log('acts:', sections.map(s => (s.t1 - s.t0).toFixed(0)).join('/'), 'DUR:', DUR);
