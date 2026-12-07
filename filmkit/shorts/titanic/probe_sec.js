const fs = require('fs');
const src = fs.readFileSync('/workspace/github__Decentrta__trexxx/filmkit/shorts/titanic/titanic.js', 'utf8').split('// —— CLI')[0];
const mod = { exports: {} };
new Function('module', 'require', 'const __dirname = ' + JSON.stringify(process.cwd()) + ';' + src + '\nmodule.exports = { shotAt, keeperPose, POSE };')(mod, require);
const { shotAt, keeperPose, POSE } = mod.exports;
for (const t of [3, 13, 25, 55, 100, 200, 300, 460]) {
  const s = shotAt(t);
  const p = keeperPose(t) || {};
  console.log('t=' + t, 'sec=' + s.sec, 'shot=' + s.shot, 'f=' + (s.f || 0).toFixed(2));
}
