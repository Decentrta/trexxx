const fs = require('fs');
const txt = fs.readFileSync(process.argv[2] || 'titanic_voiceover_v2.txt', 'utf8');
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
