const fs = require('fs');
// usage (from the episode folder): node ../../build_narration.js <voiceover.txt>  — '## NAME' headings + spoken lines → narration.json
if (!process.argv[2]) { console.error('usage: node build_narration.js <voiceover.txt>'); process.exit(2); }
const txt = fs.readFileSync(process.argv[2], 'utf8').replace(/\[[^\]]*\]/g, ' ');   // [bracketed] directions are not spoken
const secs = [];
let cur = null;
for (const line of txt.split('\n')) {
  if (line.startsWith('## ')) { cur = []; secs.push(cur); continue; }
  const s = line.trim();
  if (s && cur) cur.push(s);
}
const narration = secs.map(p => p.join(' '));
fs.writeFileSync('narration.json', JSON.stringify(narration, null, 1));
console.log('sections:', narration.length, 'words:', narration.join(' ').split(/\s+/).filter(Boolean).length);
