// Assembles waaf.js from the proven Ep1 engine (keeper.js) + parts/p1..p5.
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

s = cut(s, '// ── timing: sections from measured Kokoro voice durations', '// ── sky / sea / ground / fog', p1);
s = cut(s, '// ── lighthouse tower + beam (kit copy: fog.js) ──', '// ── keeper palettes (colour script) ──', '// ── (Ep1 lighthouse scenery removed — the WAAF episode uses the bunker, the table and the clock) ──\n');

const skyArr = section(p2, 'SKY');
s = cut(s, 'const SKY_SEC = [', 'function skyAt(t) {', skyArr + '\n');
s = replaceLine(s, 'const nightAmt = t =>', section(p2, 'NIGHT').trim());
s = replaceLine(s, 'const wind = t =>', section(p2, 'WIND').trim());
s = replaceLine(s, 'const fogD = t =>', section(p2, 'FOG').trim());
s = replaceLine(s, 'const PALSEC =', "const PALSEC = ['waaf', 'waaf', 'waaf', 'waaf', 'waaf', 'waaf', 'waaf', 'waaf', 'waaf', 'waaf', 'waaf'];");
s = s.replace('const PALS = {', `const PALS = {
  waaf: { ...BASEP, line: '#c8d2e4', dark: '#97a4bc', face: '#2a3040', shirt: '#8fa3c4', shirtD: '#7284a4', pants: '#4a5a78', pantsD: '#3a4860', vest: '#55688a', trim: '#b8c4d8', belt: '#2c3444' },   // 1940 WAAF air-force blue
  raf:  { ...BASEP, line: '#c8d2e4', dark: '#97a4bc', face: '#2a3040', shirt: '#7284a4', shirtD: '#5a6a88', pants: '#3a4860', pantsD: '#2c3850', vest: '#46587a', trim: '#a8b4c8', belt: '#242c3c' },   // RAF blue, darker
  civ:  { ...BASEP, line: '#cfc8b4', dark: '#8a8474', face: '#2a3040', shirt: '#8a8272', shirtD: '#6e6858', pants: '#4a463c', pantsD: '#3a362e', vest: '#555044', trim: '#b0a890', belt: '#2c2a24' },   // civilian grey flannel
`);

s = cut(s, '// ── keeper paths / poses / faces per section ──', '// ── generic figure wrapper + crowd ──', section(p2, 'POSES'));

s = cut(s, 'const CARDS = [', 'function drawNum(ctx, n, a, t, t0, t1) {', section(p3, 'CARDS'));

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
s = s.replace("outlined(ctx, '— ' + c.src, W / 2, by + bh - 30, 26, PALE, 'center', a * 0.9);",
  "outlined(ctx, '— ' + c.src, W / 2, by + bh - 30, 30, PALE, 'center', a * 0.9);");

s = cut(s, 'function drawLowerThird(ctx, a, t) {', 'function drawQTimer(ctx, f, t) {', `function drawLowerThird(ctx, a, t) {
  ctx.font = 'bold 30px CapFont';
  const ls = wrap(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS.', 1240);
  const bh = ls.length * 40 + 28, by = 110;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(90, by, 1290, bh); ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(90, by, 1290, bh); ctx.restore();
  claim('lthird', 90, by - 6, 1290, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 110, by + 34 + k * 40, 34, '#f2ecdc', 'left', a));
}
`);
s = cut(s, 'function drawQTimer(ctx, f, t) {', 'function drawTitleCard(ctx, t) {', `function drawQTimer(ctx, f, t) { return; }
`);
s = cut(s, 'function drawTitleCard(ctx, t) {', '// ── sky (exterior sections) ──', section(p3, 'OVERLAYS'));
s = cut(s, '// ── sky (exterior sections) ──', 'function gulls(', section(p2, 'SKYFN'));
s = cut(s, '// ── S1: the clockwork room, 2 a.m. ──', '// ── renderFrame ──', section(p4, 'SCENERY') + section(p4, 'RENDERFRAME-HELPERS') + section(p4, 'SCENES-DISPATCH') + section(p4, 'DEPTH-SHOTS'));
s = cut(s, '// ── renderFrame ──', '// ── sound (procedural, mono) ──', section(p4, 'RENDERFRAME'));
s = cut(s, 'function stepTimes(t0, t1) {', 'function writeWav(file, f32) {', section(p5, 'SYNTH'));
s = cut(s, 'function writeAssets() {', '// ── CLI ──', section(p5, 'ASSETS'));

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
  let fs = Math.max(30, Math.min(44, Math.floor(44 * 980 / Math.max(1, w0))));
  ctx.font = 'bold ' + fs + 'px CapFont';
  let ls = [c.txt], w = ctx.measureText(c.txt).width;
  if (w > 980) { fs = 30; ctx.font = 'bold 30px CapFont'; ls = wrap(ctx, c.txt, 980); w = Math.max(...ls.map(l => ctx.measureText(l).width)); }
  claim('spanel' + c.sec + c.cue, 50, 110, w + 68, ls.length > 1 ? 154 + (ls.length - 2) * 44 : 100, t);
  ls.forEach((ln, k) => outlined(ctx, ln, 84, 160 + k * 44, fs, PALE, 'left', a));
}`);
s = s.replace(/function drawQuoteCard\(ctx, c, a, t\) \{[\s\S]*?\n\}/,
`function drawQuoteCard(ctx, c, a, t) {
  const top = !!c.top, fs = top ? 40 : 46, lh = top ? 50 : 58;
  const cx = c.side === 'L' ? 510 : c.side === 'R' ? 1410 : W / 2;
  let pw = c.side ? 880 : c.narrow ? 760 : 1280;
  if (top) {
    const clbl = CLOCK_LBL[sceneAt(t)];
    if (clbl) {
      ctx.font = 'bold 30px CapFont';
      const cbx = Math.max(40, W - 40 - (ctx.measureText(clbl).width + 76)) - 6;
      if (cx + pw / 2 > cbx - 12) pw = Math.max(480, 2 * (cbx - 12 - cx));
    }
  }
  ctx.font = 'bold ' + fs + 'px CapFont';
  const ls = wrap(ctx, c.txt, pw - 80);
  const hasSrc = c.src && c.src.length;
  const bh = (top ? 54 : 62) + ls.length * lh + (hasSrc ? (top ? 62 : 70) : (top ? 44 : 48)), by = top ? 116 : 268;
  ctx.save(); ctx.globalAlpha = a * 0.82; ctx.fillStyle = 'rgba(8,12,24,0.85)'; ctx.fillRect(cx - pw / 2, by, pw, bh); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(cx - pw / 2, by, pw, bh); ctx.restore();
  claim('qc' + c.sec + c.cue, cx - pw / 2, by - 8, pw, bh + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, cx, by + (top ? 52 : 58) + k * lh, fs, '#ffe9c4', 'center', a));
  if (hasSrc) outlined(ctx, '\u2014 ' + c.src, cx, by + bh - (top ? 28 : 32), 30, PALE, 'center', a * 0.9);
}`);
s = s.replace(/function captions\(ctx, t\) \{[\s\S]*?\n\}/,
`function captions(ctx, t) {
  let act = -1;
  for (let i = 0; i < LINES.length; i++) { if (t >= LINES[i].t) act = i; else break; }
  if (act < 0) return;
  const c = LINES[act];
  const nextT = act + 1 < LINES.length ? LINES[act + 1].t : Infinity;
  const gap = nextT - (c.t + c.max);
  const tEnd = gap <= 5.8 ? Math.min(nextT - 0.18, c.t + c.max + 5.6) : c.t + c.max + 1.5;
  const fOut = 0.12;
  const a = clamp(Math.min((t - c.t) / 0.08, (tEnd - t) / fOut, 1), 0, 1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let cfs = 30, ls = null;
  for (const fs of [54, 48, 42, 36, 30]) {
    ctx.font = 'bold ' + fs + 'px CapFont';
    const l = c.br || wrap(ctx, c.txt, 1500);
    const wide = c.br ? Math.max(...l.map(ln => ctx.measureText(ln).width)) > 1520 : false;
    if (l.length <= 2 && !wide) { cfs = fs; ls = l; break; }
  }
  if (!ls) { ctx.font = 'bold 30px CapFont'; ls = wrap(ctx, c.txt, 1500); }
  ctx.font = 'bold ' + cfs + 'px CapFont';
  const lh = Math.round(cfs * 1.22), y0 = 968 - (ls.length - 1) * Math.round(lh / 2);
  ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * lh); ctx.fillStyle = c.hot ? ORG : '#ffffff'; ctx.fillText(ln, W / 2, y0 + i * lh); });
  ctx.restore();
}`);
s = s.split('keeper_').join('waaf_');
s = s.replace('const CDUR = __CDUR__;', 'const CDUR = ' + JSON.stringify(vcdur) + ';');
if (s.includes('__CDUR__')) throw new Error('CDUR placeholder not substituted');

// @@CHECK@@ — extend the generated CLI check with G4 coverage + G5 places (waaf.js is generated; this is the only legal way to touch its CLI)
const SHOT_INTENT_SRC = [
"const SHOT_INTENT = {",
" 'sc0.0':'she has one movement','sc0.1':'every five minutes, she','sc0.2':'pick up the counter','sc0.3':'and place it on','sc0.4':'if she is slow',",
" 'sc1.0':'the waafs were the','sc1.1':'they ran the plotting','sc1.2':'it starts at a','sc1.3':'today we follow one','sc1.4':'it ends as a','sc1.5':'but a chain is','sc1.6':'a rake, and five',",
" 'sc2.0':'the first link is','sc2.1':'its operators see a','sc2.2':'another link is the','sc2.3':'watchers at a post',",
" 'sc3.0':'at bentley priory, the','sc3.1':'they cross-check the radar','sc3.2':'they estimate the strength','sc3.3':'only then does a',",
" 'sc4.0':'before a plot reaches','sc4.1':'on the wall hangs','sc4.2':'its dial is split','sc4.3':'the colour under the','sc4.4':'five minutes later, the','sc4.5':'so one glance at','sc4.6':'the system is simple',",
" 'sc5.0':'now back to the','sc5.1':'the voice reaches her','sc5.2':'she finds the square','sc5.3':'then she reaches out','sc5.4':'each plotter looks after','sc5.5':'she changes the plots','sc5.6':'the track keeps pace',",
" 'sc6.0':'look at the whole','sc6.1':'counters crawl across it','sc6.2':'dozens of small plots','sc6.3':'each group had its','sc6.4':'the sectors below it','sc6.5':'and everyone in the',",
" 'sc7.0':'above the plotters, behind','sc7.1':'the plotters build the','sc7.2':'on the wall, a','sc7.3':'when a squadron is','sc7.4':'therefore a decision to',",
" 'sc8.0':'but the table is','sc8.1':'joan fanshawe was nineteen','sc8.2':'she later said good','sc8.3':'on other days there','sc8.4':'they would read, or','sc8.5':'so the work swings','sc8.6':'and a plotter has',",
" 'sc9.0':'how long is a','sc9.1':'plotters mainly worked eight-hour','sc9.2':'one plotter at a','sc9.3':'her watches mixed men','sc9.4':'another account mentions two','sc9.5':'that is one person','sc9.6':'training came first','sc9.7':'trainees practised on made-up',",
" 'sc10.0':'then came sunday, the','sc10.1':'winston churchill sat in','sc10.2':'by his own account','sc10.3':'one account notes that','sc10.4':'and one account says','sc10.5':'that is the table','sc10.6':'it showed the whole',",
" 'sc11.0':'then the raid ends','sc11.1':'the plotter waits','sc11.2':'a voice','sc11.3':'every five minutes','sc11.4':'and the women who','sc11.5':'the uxbridge bunker still','sc11.6':'the original map is',",
"};"
,].join('\n');

const checkOld = "if (cmd === 'check') { for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS); console.log('layout guard: no overlaps'); return; }";
if (!s.includes(checkOld)) throw new Error('@@CHECK@@: keeper check CLI not found — string drifted');
const checkNew = "if (cmd === 'check') {\n" +
"  for (let i = 0; i < FPS * DUR; i += 3) renderFrame(ctx, i / FPS);\n" +
"  const cov = GUARDS.coverageReport(DEPTH_SHOTS, SHOTF, AS, AE, DUR);\n" +
"  console.log('depth coverage:', JSON.stringify(cov));\n" +
"  if (cov.fraction < 0.40) throw new Error('G4: depth covers ' + (cov.fraction * 100).toFixed(1) + '% of runtime, need >= 40%');\n" +
"  const pe = GUARDS.placeGuard(JSON.parse(fs.readFileSync(path.join(__dirname, 'places.json'), 'utf8')));\n" +
"  if (pe.length) throw new Error(pe.join('\\n'));\n" +
"  const g8 = GUARDS.intentTable(SHOT_CUES, CUES, SHOT_INTENT);\n" +
"  if (g8.length) throw new Error(g8.join('\\n'));\n" +
"  console.log('layout guard: no overlaps');\n" +
"  return; }";
s = s.replace(checkOld, checkNew);
s = s.replace('// @@SHOT-INTENT@@', SHOT_INTENT_SRC);   // injected at p1 scope so CUES/SHOT_CUES are initialised before the check CLI runs
if (s.includes('@@SHOT-INTENT@@')) throw new Error('@@SHOT-INTENT@@ placeholder not spliced');

fs.writeFileSync(path.join(DIR, 'waaf.js'), s);
console.log('waaf.js written,', s.split('\n').length, 'lines');
