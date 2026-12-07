const fs = require('fs');
const src = fs.readFileSync('/workspace/github__Decentrta__trexxx/filmkit/shorts/titanic/titanic.js', 'utf8').split('// —— CLI')[0];
const mod = { exports: {} };
new Function('module', 'require', 'const __dirname = ' + JSON.stringify(process.cwd()) + ';' + src + '\nmodule.exports = { shotAt, SEC, DUR };')(mod, require);
const { shotAt, SEC, DUR } = mod.exports;
console.log('DUR', DUR.toFixed(1));
// sample mid-shot times for the new shots
const want = [[2, 1], [3, 1], [4, 1], [5, 2], [6, 2], [9, 2], [10, 2]];
for (const [sec, shot] of want) {
  const a = SEC[sec].t0, b = SEC[sec].t1;
  const times = [];
  for (let t = a; t < b; t += 0.25) { const s = shotAt(t); if (s.sec === sec && s.shot === shot) times.push(t); }
  if (times.length) console.log('sec', sec, 'shot', shot, '->', times.map(x => x.toFixed(1)).filter((_, i) => i % 8 === 0).slice(0, 6).join(', '));
}
