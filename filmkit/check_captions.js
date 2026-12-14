const fs = require('fs');
// usage: node check_captions.js <voiceover.txt> <captions.srt>   (no defaults: an old script name passes the wrong file silently)
if (process.argv.length < 4) { console.error('usage: node check_captions.js <voiceover.txt> <captions.srt>'); process.exit(2); }
const srt = fs.readFileSync(process.argv[3], 'utf8').replace(/\r/g, '').trim();
const capText = srt.split('\n\n').map(b => b.split('\n').slice(2).join(' ')).join(' ')
  .replace(/\s+/g, ' ').trim();
const vo = fs.readFileSync(process.argv[2], 'utf8')
  .replace(/^##.*$/gm, ' ')             // script section headers are not spoken
  .replace(/\[[^\]]*\]/g, ' ')          // bracketed directions are not spoken
  .replace(/\s+/g, ' ').trim();
const norm = s => s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const a = norm(capText), b = norm(vo);
console.log('caption words:', a.split(' ').length, ' voice-over words:', b.split(' ').length);
if (a === b) { console.log('DIFF EMPTY — captions match the voice-over word for word'); process.exit(0); }
// word-level diff
const A = a.split(' '), B = b.split(' ');
let i = 0; while (i < A.length && i < B.length && A[i] === B[i]) i++;
console.log('first mismatch at word', i);
console.log('captions : ...' + A.slice(Math.max(0, i - 6), i + 10).join(' '));
console.log('voiceover: ...' + B.slice(Math.max(0, i - 6), i + 10).join(' '));
process.exit(1);
