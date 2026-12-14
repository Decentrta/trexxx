'use strict';
// export-cues.js — writes cues.json (the exact caption lines, the same splitter the captions use)
// so an outside voice tool (qwen_voice.py) speaks exactly the lines the video shows.
//   cd shorts/<ep> && node ../../export-cues.js        → cues.json  [[ "line", … ], …]  one list per section
const fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2] || process.cwd());
const f = path.join(DIR, 'narration.json');
if (!fs.existsSync(f)) throw new Error('no narration.json in ' + DIR);
const { buildCues } = require(path.join(__dirname, 'cues.js'));
const CUES = buildCues(require(f));
fs.writeFileSync(path.join(DIR, 'cues.json'), JSON.stringify(CUES, null, 1));
console.log(`cues.json: ${CUES.length} sections, ${CUES.flat().length} lines`);
