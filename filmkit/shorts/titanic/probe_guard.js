// Probe: run renderFrame over the whole timeline with claim() collecting instead of throwing.
const src = require('fs').readFileSync('titanic.js', 'utf8');
const patched = src.replace(
  'for (const r of RECTS) if (x < r.x + r.w && r.x < x + w && y < r.y + r.h && r.y < y + h) throw new Error(`text overlap at t=${t.toFixed(2)}: "${name}" vs "${r.name}"`);',
  'for (const r of RECTS) if (x < r.x + r.w && r.x < x + w && y < r.y + r.h && r.y < y + h) { GLOBAL_HITS.push([t.toFixed(2), name, r.name]); break; }'
);
if (patched === src) { console.error('claim patch failed'); process.exit(1); }
global.GLOBAL_HITS = [];
process.argv = ['node', 'titanic.js', 'check'];
eval(patched);
const seen = new Map();
for (const [t, a, b] of global.GLOBAL_HITS) { const k = a + ' | ' + b; if (!seen.has(k)) seen.set(k, []); if (seen.get(k).length < 6) seen.get(k).push(t); }
for (const [k, ts] of seen) console.log(k, '@ t=' + ts.join(', '));
console.log('total collisions:', global.GLOBAL_HITS.length, 'unique pairs:', seen.size);
