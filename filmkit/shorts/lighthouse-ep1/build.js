'use strict';
// EPISODE 1 build orchestrator.
//   node build.js qa                 — gen-story + sweep + probes + stills
//   node build.js render             — qa + full render (bed audio only)
//   node build.js voice              — gen-story (re-time from real TTS) + qa
//   node build.js all                — qa + render + post.sh mux (needs voice_N.mp3)
const { execSync, spawnSync } = require('child_process');
const step = (cmd, label) => {
  console.log(`\n=== ${label} ===`);
  const r = spawnSync('bash', ['-c', cmd], { stdio: 'inherit' });
  if (r.status !== 0) { console.error(`FAILED: ${label}`); process.exit(1); }
};
const mode = process.argv[2] || 'qa';
const QA = 'node gen-story.js && node sweep.js && node probe1.js && node stills.js';
if (mode === 'qa') step(QA, 'QA');
else if (mode === 'render') { step(QA, 'QA'); step('node render.js', 'Render'); }
else if (mode === 'voice') step(QA, 'Re-time + QA');
else if (mode === 'all') { step(QA, 'QA'); step('bash post.sh', 'Render + grade + voice mux'); }
else { console.log('usage: node build.js qa|render|voice|all'); process.exit(1); }
console.log('\nbuild.js: done');
