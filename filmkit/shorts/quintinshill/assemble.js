// Assembles signalman.js from the proven Ep1 engine (keeper.js) + parts/p1..p5.
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const keeper = read('../roman-lighthouse/keeper.js');
const p1 = read('parts/p1.js'), p2 = read('parts/p2.js'), p3 = read('parts/p3.js'), p4 = read('parts/p4.js'), p5 = read('parts/p5.js');
const vcdur = JSON.parse(read('vcdur.json'));

function cut(src, startMarker, endMarker, insert) {
  const a = src.indexOf(startMarker);
  if (a < 0) throw new Error('start not found: ' + startMarker.slice(0, 60));
  const b = src.indexOf(endMarker, a + startMarker.length);
  if (b < 0) throw new Error('end not found: ' + endMarker.slice(0, 60));
  return src.slice(0, a) + insert + src.slice(b);
}
function replaceLine(src, prefix, newLine) {
  const a = src.indexOf(prefix);
  if (a < 0) throw new Error('line not found: ' + prefix.slice(0, 60));
  let b = src.indexOf('\n', a);
  if (b < 0) b = src.length;
  return src.slice(0, a) + newLine + src.slice(b);
}
function section(part, marker) {
  const a = part.indexOf('// @@' + marker + '@@');
  if (a < 0) throw new Error('part marker missing: ' + marker);
  const b = part.indexOf('// @@', a + 6);
  return part.slice(a, b < 0 ? part.length : b).replace(/^\/\/ @@\w+@@\n/, '');
}
let s = keeper;

s = cut(s, 'function drawStamp(ctx, c, a, t) {', 'function drawSmall(ctx, c, a, t) {', `function drawStamp(ctx, c, a, t) {
  ctx.save(); ctx.translate(W / 2, 500); ctx.rotate(-0.07);
  let fs = 150; ctx.font = 'bold ' + fs + 'px CapFont'; let w0 = ctx.measureText(c.txt).width;
  if (w0 > 1620) { fs = Math.floor(fs * 1620 / w0); ctx.font = 'bold ' + fs + 'px CapFont'; w0 = ctx.measureText(c.txt).width; }
  if (fs < 30) throw new Error('stamp text < 30px: ' + c.txt);
  ctx.textBaseline = 'middle'; ctx.globalAlpha = a; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,122,72,0.95)'; ctx.lineWidth = 12; ctx.strokeRect(-w0 / 2 - 44, -104, w0 + 88, 208);
  ctx.lineWidth = 16; ctx.strokeText(c.txt, 0, 0);
  ctx.fillStyle = 'rgba(255,138,92,0.5)'; ctx.fillText(c.txt, 0, 0);
  ctx.restore();
  claim('stamp' + c.sec, W / 2 - w0 / 2 - 110, 360, w0 + 220, 290, t);
}
`);

s = cut(s, '// \u2500\u2500 timing: sections from measured Kokoro voice durations', '// \u2500\u2500 sky / sea / ground / fog', p1);
s = cut(s, '// \u2500\u2500 lighthouse tower + beam (kit copy: fog.js) \u2500\u2500', '// \u2500\u2500 keeper palettes (colour script) \u2500\u2500', '// \u2500\u2500 (Ep1 lighthouse scenery removed \u2014 Ep2 uses the box, the line and the schematics) \u2500\u2500\n');

const skyArr = section(p2, 'SKY');
s = cut(s, 'const SKY_SEC = [', 'function skyAt(t) {', skyArr + '\n');
s = replaceLine(s, 'const nightAmt = t =>', section(p2, 'NIGHT').trim());
s = replaceLine(s, 'const wind = t =>', section(p2, 'WIND').trim());
s = replaceLine(s, 'const fogD = t =>', section(p2, 'FOG').trim());
s = replaceLine(s, 'const PALSEC =', "const PALSEC = ['night', 'navy', 'tunic', 'brown', 'navy', 'tunic', 'navy', 'night', 'navy', 'tunic'];");

s = cut(s, '// \u2500\u2500 keeper paths / poses / faces per section \u2500\u2500', '// \u2500\u2500 generic figure wrapper + crowd \u2500\u2500', section(p2, 'POSES'));

s = cut(s, 'const CARDS = [', 'function drawNum(ctx, n, a, t, t0, t1) {', section(p3, 'CARDS'));

for (const [x, y] of [['num' + String.fromCharCode(39) + ' + n.sec + n.f0', 'num' + String.fromCharCode(39) + ' + n.sec + n.cue']]) {}
s = s.split("'num' + n.sec + n.f0").join("'num' + n.sec + n.cue");
s = s.split("'numsub' + n.sec + n.f0").join("'numsub' + n.sec + n.cue");
s = s.split("'numtag' + n.sec + n.f0").join("'numtag' + n.sec + n.cue");
s = s.split("'numbar' + n.sec").join("'numbar' + n.sec + n.cue");
s = s.split("'small' + c.sec + c.f0").join("'small' + c.sec + c.cue");
s = s.split("'q' + c.sec + c.f0").join("'q' + c.sec + c.cue");
s = s.split("'qc' + c.sec + c.f0").join("'qc' + c.sec + c.cue");
s = replaceLine(s, 'const CMPS = ', 'const CMPS = [];');
s = replaceLine(s, 'const CLOCK_LBL = ', section(p3, 'CLOCK').split('\nconst atMin')[0].trim());
s = replaceLine(s, 'const CLOCK_PROG = ', section(p3, 'CLOCK').split('const atMin = ')[1].replace(/^\s*/, 'const atMin = ').trim());

s = s.replace('function outlined(ctx, txt, x, y, size, col, align, alpha) { ctx.save();',
  "function outlined(ctx, txt, x, y, size, col, align, alpha) { if (size < 30) throw new Error('text < 30px: ' + txt); ctx.save();");
s = s.replace('const rem = 140 * (1 - p), hh', 'const rem = (n.barMax || 140) * (1 - p), hh');
s = s.replace("outlined(ctx, `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} TO THE FLOOR`, 480, 342, 26, PALE, 'left', a);",
  "outlined(ctx, n.barLabel || `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 480, 342, 30, PALE, 'left', a);");
s = s.replace("outlined(ctx, '\u2014 ' + c.src, W / 2, by + bh - 30, 26, PALE, 'center', a * 0.9);",
  "outlined(ctx, '\u2014 ' + c.src, W / 2, by + bh - 30, 30, PALE, 'center', a * 0.9);");

s = cut(s, 'function drawLowerThird(ctx, a, t) {', 'function drawQTimer(ctx, f, t) {', `function drawLowerThird(ctx, a, t) {
  ctx.font = 'bold 30px CapFont';
  const ls = wrap(ctx, 'BASED ON PUBLISHED ACCOUNTS OF THE INQUIRY AND TRIAL.', 1240);
  const bh = ls.length * 40 + 28, by = 884 - bh;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(90, by, 1290, bh); ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(90, by, 1290, bh); ctx.restore();
  claim('lthird', 90, by - 6, 1290, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 110, by + 34 + k * 40, 34, '#f2ecdc', 'left', a));
}
`);
s = cut(s, 'function drawQTimer(ctx, f, t) {', 'function drawTitleCard(ctx, t) {', `function drawQTimer(ctx, f, t) {
  const a = ramp(f, 0.42, 0.46) * (1 - ramp(f, 0.80, 0.84)); if (a < 0.02) return;
  const p = clamp((f - 0.44) / 0.36, 0, 1), mm = Math.floor(3 * p), ss = Math.floor(180 * p) % 60;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(1420, 796, 286, 110); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(1420, 796, 286, 110); ctx.restore();
  claim('qtimer', 1420, 788, 286, 126, t);
  outlined(ctx, 'RULE 55 \u00b7 TRAIN STANDING', 1570, 824, 30, PALE, 'center', a);
  outlined(ctx, \`\${String(mm).padStart(2, '0')}:\${String(ss).padStart(2, '0')}\`, 1570, 872, 40, '#ffd9a8', 'center', a);
}
`);
s = cut(s, 'function drawTitleCard(ctx, t) {', '// \u2500\u2500 sky (exterior sections) \u2500\u2500', section(p3, 'OVERLAYS'));
s = cut(s, '// \u2500\u2500 sky (exterior sections) \u2500\u2500', 'function gulls(', section(p2, 'SKYFN'));
s = cut(s, '// \u2500\u2500 S1: the clockwork room, 2 a.m. \u2500\u2500', '// \u2500\u2500 renderFrame \u2500\u2500', section(p4, 'SCENERY'));
s = cut(s, '// \u2500\u2500 renderFrame \u2500\u2500', '// \u2500\u2500 sound (procedural, mono) \u2500\u2500', section(p4, 'RENDERFRAME'));
s = cut(s, 'function stepTimes(t0, t1) {', 'function writeWav(file, f32) {', section(p5, 'SYNTH'));
s = cut(s, 'function writeAssets() {', '// \u2500\u2500 CLI \u2500\u2500', section(p5, 'ASSETS'));

s = s.replace(/function drawNum\(ctx, n, a, t, t0, t1\) \{[\s\S]*?\n\}/,
`function drawNum(ctx, n, a, t, t0, t1) {
  const p = clamp((t - t0) / Math.max(0.1, t1 - t0), 0, 1);
  ctx.font = 'bold 92px CapFont'; const mw = ctx.measureText(n.main(p)).width;
  const mfs = Math.min(92, Math.floor(92 * 1100 / Math.max(1, mw)));
  ctx.font = 'bold ' + mfs + 'px CapFont'; const mw2 = ctx.measureText(n.main(p)).width;
  let subLines = null, sfs = 40;
  if (n.sub) {
    ctx.font = 'bold 40px CapFont'; const sw = ctx.measureText(n.sub).width;
    sfs = Math.min(40, Math.floor(40 * 1000 / Math.max(1, sw)));
    if (sfs < 30) { sfs = 30; ctx.font = 'bold 30px CapFont'; subLines = wrap(ctx, n.sub, 940); }
  }
  const sw2 = subLines ? Math.max(...subLines.map(l => { ctx.font = 'bold 30px CapFont'; return ctx.measureText(l).width; })) : (n.sub ? (() => { ctx.font = 'bold ' + sfs + 'px CapFont'; return ctx.measureText(n.sub).width; })() : 0);
  const pw = Math.max((n.bar ? 500 : 0), mw2, sw2) + 76;
  const ph = n.bar ? 300 : subLines ? 150 + subLines.length * 40 : n.sub ? 190 : 120;
  ctx.save(); ctx.globalAlpha = a * 0.94; ctx.fillStyle = 'rgba(8,12,24,0.92)'; ctx.fillRect(56, 96, pw, ph); ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(56, 96, pw, ph); ctx.restore();
  claim('numpanel' + n.sec + n.cue, 56, 90, pw + 6, ph + 12, t);
  outlined(ctx, n.main(p), 84, 150, mfs, n.col, 'left', a);
  if (subLines) subLines.forEach((ln, k) => outlined(ctx, ln, 86, 236 + k * 40, 30, PALE, 'left', a));
  else if (n.sub) outlined(ctx, n.sub, 86, 240, sfs, PALE, 'left', a);
  if (n.bar) {
    const rem = (n.barMax || 140) * (1 - p), hh = Math.floor(rem / 60), mm = Math.floor(rem % 60), ss = Math.floor((rem * 60) % 60);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,14,26,0.8)'; ctx.fillRect(84, 322, 380, 40); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(84, 322, 380, 40); ctx.fillStyle = ORG; ctx.fillRect(88, 326, 372 * (1 - p), 32); ctx.restore();
    outlined(ctx, n.barLabel || (hh + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0')), 480, 342, 30, PALE, 'left', a);
  }
}`);
s = s.replace("function drawSmall(ctx, c, a, t) { label(ctx, 'small' + c.sec + c.cue, c.txt, 84, 160, 44, PALE, a, t); }",
`function drawSmall(ctx, c, a, t) {
  ctx.font = 'bold 44px CapFont'; const w0 = ctx.measureText(c.txt).width;
  const fs = Math.max(30, Math.min(44, Math.floor(44 * 1240 / Math.max(1, w0))));
  ctx.font = 'bold ' + fs + 'px CapFont'; const w = ctx.measureText(c.txt).width;
  ctx.save(); ctx.globalAlpha = a * 0.94; ctx.fillStyle = 'rgba(8,12,24,0.92)'; ctx.fillRect(56, 116, w + 56, 88); ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(56, 116, w + 56, 88); ctx.restore();
  claim('spanel' + c.sec + c.cue, 50, 110, w + 68, 100, t);
  outlined(ctx, c.txt, 84, 160, fs, PALE, 'left', a);
}`);
s = s.replace(/function captions\(ctx, t\) \{[\s\S]*?\n\}/,
`function captions(ctx, t) {
  let act = -1;
  for (let i = 0; i < LINES.length; i++) { if (t >= LINES[i].t) act = i; else break; }
  if (act < 0) return;
  const c = LINES[act];
  const nextT = act + 1 < LINES.length ? LINES[act + 1].t : Infinity;
  const gap = nextT - (c.t + c.max);
  const tight = gap < 0.25;
  const tEnd = gap <= 5.8 ? Math.min(nextT - (tight ? 0.04 : 0.18), c.t + c.max + 5.6) : c.t + c.max + 1.5;
  const fOut = tight ? 0.08 : 0.2;
  const a = clamp(Math.min((t - c.t) / 0.12, (tEnd - t) / fOut, 1), 0, 1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 54px CapFont';
  const ls = wrap(ctx, c.txt, 1500), y0 = 968 - (ls.length - 1) * 33;
  ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * 66); ctx.fillStyle = c.hot ? ORG : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * 66); });
  ctx.restore();
}`);
s = s.split('keeper_').join('signalman_');
s = s.replace('const CDUR = __CDUR__;', 'const CDUR = ' + JSON.stringify(vcdur) + ';');
if (s.includes('__CDUR__')) throw new Error('CDUR placeholder not substituted');

fs.writeFileSync(path.join(DIR, 'signalman.js'), s);
console.log('signalman.js written,', s.split('\n').length, 'lines');
