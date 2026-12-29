'use strict';
// filmkit/kit.test.js — tests for the kit itself. Every guard must FIRE on a known-bad case and
// stay quiet on a good one; a guard that never fires is not protecting anything.
//   node kit.test.js            (ladder step 3)
// Needs @napi-rs/canvas for the depth and text tests.

const path = require('path');
const U = require('./util.js'), G = require('./guards.js'), C = require('./cues.js'), TL = require('./timeline.js');
const fs = require('fs');
const R = require('./rig2.js'), D = require('./depth.js'), TX = require('./text.js'), PE = require('./people.js');
const CL = (() => { for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} } return null; })();

let pass = 0, fail = 0;
const ok = (name, fn) => { try { fn(); pass++; console.log('  ok   ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n')[0]); } };
const throws = (name, re, fn) => ok(name, () => { let msg = null; try { fn(); } catch (e) { msg = e.message; } if (msg == null) throw new Error('expected an error, got none'); if (!re.test(msg)) throw new Error('wrong error: ' + msg.split('\n')[0]); });
const near = (a, b, eps, what) => { if (Math.abs(a - b) > eps) throw new Error(`${what}: ${a} vs ${b}`); };

console.log('util');
ok('kfSmooth rests at both ends; rest:false keeps end speed', () => { const kf = [[0, 0], [1, 10], [2, 30]]; near(U.kfSmooth(kf, 0.001, 0) * 1000, 0, 0.05, 'rest start'); if (!(U.kfSmooth(kf, 0.01, 0, { rest: false }) > 0.05)) throw new Error('no end speed'); });
ok('mulberry32 is deterministic', () => { const a = U.mulberry32(5), b = U.mulberry32(5); for (let i = 0; i < 5; i++) if (a() !== b()) throw new Error('differs'); });

console.log('cues + timeline');
ok('abbreviations stay inside a sentence', () => { const c = C.splitCues('Mr. Park said none. It was late.'); if (c.length !== 2) throw new Error(JSON.stringify(c)); });
throws('clip count mismatch is caught', /2 cues but 1 measured/, () => C.checkDurations([['a.', 'b.']], [[1]]));
const narr = ['One opens. Two follows. Three ends.', 'Four starts here. Five closes it.'];
const T = TL.build({ narration: narr });
ok('estimated timing is flagged', () => { if (!T.estimated) throw new Error('not flagged'); });
throws('G11 cue from another section', /G11/, () => T.cueT(1, 2));
throws('cueAt needs exactly one match', /matching cues \(need exactly 1\)/, () => T.cueAt(/s\b/));
const d = () => 0;
throws('G9 out-of-order shots refused at load', /G9/, () => TL.shots(T, [[{ place: 'A', draw: d }, { at: /^Three/, place: 'B', draw: d }, { at: /^Two/, place: 'A', draw: d }], [{ place: 'C', draw: d }]]));
throws('shot opener that matches no line refused', /matches 0 cues/, () => TL.shots(T, [[{ place: 'A', draw: d }, { at: /^Nine/, place: 'B', draw: d }], [{ place: 'C', draw: d }]]));
throws('shot without a place refused', /needs place/, () => TL.shots(T, [[{ draw: d }], [{ place: 'C', draw: d }]]));
ok('G10 dead shot reported; G5 place run reported', () => {
  const S = TL.shots(T, [[{ place: 'A', draw: d }, { at: /^Two/, place: 'A', draw: d }, { at: /^Three/, place: 'A', draw: d }], [{ place: 'A', draw: d }, { at: /^Five/, place: 'A', draw: d }]]);
  for (let t = 0; t < T.cueT(0, 2); t += 0.1) S.shotAt(t);
  const e = S.report({ depthMin: 0 }).join('\n');
  if (!/G10 sc0\.2: never on screen/.test(e)) throw new Error('no G10: ' + e);
  if (!/G5 .*4 in a row/.test(e)) throw new Error('no G5: ' + e);
});
ok('G4 depth coverage enforced', () => { const S = TL.shots(T, [[{ place: 'A', draw: d }], [{ place: 'B', draw: d }]]); for (let t = 0; t < T.DUR; t += 0.2) S.shotAt(t); if (!/G4/.test(S.report().join())) throw new Error('no G4'); });

ok('G14 a long held shot is reported; hold: reason exempts it', () => {
  const T2 = TL.build({ narration: ['One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six twenty-seven twenty-eight twenty-nine thirty. Short end.', 'Close.'] });
  const mk = hold => { const S = TL.shots(T2, [[{ place: 'A', draw: d, hold }], [{ place: 'B', draw: d }]]); for (let t = 0; t < T2.DUR; t += 0.2) S.shotAt(t); return S.report({ depthMin: 0 }).join('\n'); };
  if (!/G14 sc0\.0/.test(mk())) throw new Error('no G14'); if (/G14/.test(mk('the counter moves across the map'))) throw new Error('hold not honoured');
});
ok('G15 slow overall pace is reported on long films', () => {
  const long = Array.from({ length: 6 }, (_, i) => Array.from({ length: 5 }, (_, j) => `Line ${i} ${j} has a few more words in it, about as long as a real narration sentence.`).join(' '));
  const slow = TL.build({ narration: long, gap: 6, tails: long.map(() => 6) }), fast = TL.build({ narration: long });
  const rep = T2 => { const S = TL.shots(T2, long.map((_, i) => [{ place: 'graphic', draw: d }])); for (let t = 0; t < T2.DUR; t += 0.5) S.shotAt(t); return S.report({ depthMin: 0, maxHold: 1e9 }).join('\n'); };
  if (slow.SEC[slow.LAST].t1 <= 90) throw new Error('test film too short: ' + slow.DUR);
  if (!/G15/.test(rep(slow))) throw new Error('no G15 at ' + (slow.words / slow.DUR * 60).toFixed(0) + ' wpm'); if (/G15/.test(rep(fast))) throw new Error('G15 on a normal pace');
});

if (CL) ok('captions stay at full opacity when a shot leaves alpha, transform or blend mode behind', () => {
  const T3 = TL.build({ narration: ['A short spoken line here.'] }), tx3 = TX.create(), cv = CL.createCanvas(1920, 1080), c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, 1920, 1080); c.globalAlpha = 0.15; c.globalCompositeOperation = 'destination-over'; c.setTransform(0.5, 0, 0, 0.5, 300, 0);
  tx3.begin(T3.LINES[0].t + 0.5); tx3.captions(c, T3, T3.LINES[0].t + 0.5);
  const d = c.getImageData(400, 930, 1120, 80).data; let mx = 0; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i]);
  if (mx < 240) throw new Error('caption brightest pixel ' + mx + ' (faded)');
});
console.log('script lint');
{
  const SL = require('./script_lint.js'), os = require('os'), tmp = f => path.join(os.tmpdir(), 'sl_' + f);
  ok('the worked example script passes the lint', () => { const r = SL.lint(path.join(__dirname, 'examples/titanic_wireless/script.txt'), { facts: path.join(__dirname, 'examples/titanic_wireless/facts.json') }); if (r.E.length) throw new Error(r.E[0]); });
  ok('a flat, date-first, list script fails with S1/S2/S6/S7/S9/S13', () => {
    fs.writeFileSync(tmp('bad.txt'), ['## COLD OPEN', 'On the evening of the fourteenth of April, nineteen twelve, a long and winding sentence about a ship began here today.', 'In this video we look at it.',
      '## PROMISE', 'Subscribe now.', '## ONE', 'The ship had funnels. It had decks. It had rooms.', '## TWO', 'Wikipedia says it was big. It was long.', '## ANSWER', 'That was the ship. Subscribe.'].join('\n'));
    const e = SL.lint(tmp('bad.txt')).E.join('\n');
    for (const c of ['S1 first sentence', 'S2', 'S3 no [LOOP A', 'S6 section ONE', 'S7', 'S9', 'S13']) if (!e.includes(c)) throw new Error('missing ' + c + ' in:\n' + e);
  });
  ok('S12 catches wording reused from another episode (quotes excluded)', () => {
    fs.writeFileSync(tmp('a.txt'), '## COLD OPEN\nIf you want more forgotten jobs rebuilt from real records, subscribe. "I was busy all day long with the work."');
    fs.writeFileSync(tmp('b.txt'), '## COLD OPEN\nIf you want more forgotten jobs rebuilt from real records, subscribe. "I was busy all day long with the work."');
    const r = SL.lint(tmp('a.txt'), { against: [tmp('b.txt')] }); if (r.M.sharedPhrases !== 1) throw new Error('shared ' + r.M.sharedPhrases);
  });
  ok('S14 not-found fact is an error', () => {
    fs.writeFileSync(tmp('f.json'), JSON.stringify({ facts: [{ id: 'F01', claim: 'x', status: 'not-found' }] }));
    fs.writeFileSync(tmp('c.txt'), '## COLD OPEN\nIt took four seconds. [F01]');
    if (!SL.lint(tmp('c.txt'), { facts: tmp('f.json') }).E.some(e => /S14 \[F01\] has status not-found/.test(e))) throw new Error('not caught');
  });
}

console.log('rig2');
ok('rig2 selfTest passes', () => { const e = R.selfTest(); if (e.length) throw new Error(e[0] + ` (+${e.length - 1})`); });
ok('M16 anchors scale exactly with k', () => {
  const Cc = R.character({ id: 'm16' }), at = k => R.anchors(R.solve(Cc, 1, R.motion({ x: 400, y: 760, k })));
  const a1 = at(1), a2 = at(1.2);
  for (const key of ['head', 'handN', 'handF', 'footN']) near(Math.hypot(a2[key][0] - (400 + (a1[key][0] - 400) * 1.2), a2[key][1] - (760 + (a1[key][1] - 760) * 1.2)), 0, 0.5, 'M16 ' + key);
});
ok('M5 a reachable hand target is hit within 0.5 px', () => {
  const Cc = R.character({ id: 'm5' }); let worst = 0, n = 0;
  for (let i = 0; i < 200; i++) {
    const k = 0.95 + 0.35 * ((i * 37) % 100) / 100, x = 960, y = 880, tgt = [x + (((i * 53) % 200) - 100) * k, y - (120 + (i * 29) % 140) * k];
    const A = R.anchors(R.solve(Cc, i * 0.37, R.motion({ x, y, k, pose: i % 2 ? 'stand' : { base: 'sit' }, seat: i % 2 ? null : [x, y - 150 * k], reach: { N: tgt } })));
    if (A.short.handN > 0) continue; n++; worst = Math.max(worst, Math.hypot(A.handN[0] - tgt[0], A.handN[1] - tgt[1]));
  }
  if (n < 20) throw new Error(`only ${n}/200 reachable`); near(worst, 0, 0.5, 'M5 miss');
});

console.log('people');
if (CL) {
  const cv = CL.createCanvas(1920, 1080), ctx = cv.getContext('2d'), hero = R.character({ id: 'h' });
  throws('M8 sitting with no seat', /M8/, () => PE.figure(ctx, hero, 0, R.motion({ x: 900, y: 880, pose: 'sit' })));
  throws('G2 medium figure too small', /G2/, () => PE.figure(ctx, hero, 0, R.motion({ x: 900, y: 880, k: 0.6 })));
  ok('G2 close-up has no height limit', () => { G.LOW.length = 0; PE.figure(ctx, hero, 0, R.motion({ x: 900, y: 1300, k: 2.6 }), { framing: 'close' }); });
  throws('G3 figure in the caption band', /G3/, () => { G.LOW.length = 0; PE.figure(ctx, hero, 0, R.motion({ x: 900, y: 1040 })); G.captionGuard(0); });
  throws('contact off target', /off by/, () => { PE.TOUCH.length = 0; PE.touch('hand', [0, 0], [10, 0]); PE.checkTouches(0); });
  PE.TOUCH.length = 0; G.LOW.length = 0;
}

console.log('text');
if (CL) {
  const ctx = CL.createCanvas(1920, 1080).getContext('2d'), tx = TX.create();
  throws('text overlap', /text overlap/, () => { tx.begin(0); tx.label(ctx, 'a', 'HELLO', 400, 300, 40, '#fff', 1); tx.label(ctx, 'b', 'WORLD', 420, 300, 40, '#fff', 1); });
  throws('text under 30 px', /text < 30px/, () => { tx.begin(0); tx.outlined(ctx, 'tiny', 10, 10, 20); });
  throws('caption longer than two lines', /caption too long/, () => { tx.begin(0); tx.captions(ctx, { LINES: [{ t: 0, max: 3, txt: 'word '.repeat(120) }] }, 0.5); });
}

console.log('depth');
if (CL) {
  const db = D.makeDepthBuffer(64, 36), cv = CL.createCanvas(64, 36), ctx = cv.getContext('2d');
  const px = (x = 32, y = 18) => Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3));
  ok('D9 no ghost of the previous frame after a cut', () => {
    D.beginFrame(db, ctx, {}, true); D.fillBackground(db, '#ff0000'); D.composite(db);
    D.beginFrame(db, ctx, {}, true); D.fillBackground(db, '#0000ff'); D.composite(db);
    if (px()[0] > 2) throw new Error('red ghost ' + px());
  });
  ok('layers end at exactly their dim (FAR 0.72, MID 0.88), MID opaque', () => {
    D.beginFrame(db, ctx, {}, true); D.fillBackground(db, '#ffffff'); const m = D.layerCtx(db, D.MID); m.fillStyle = '#ffffff'; m.fillRect(0, 0, 20, 36); D.composite(db);
    near(px(10)[0], 255 * 0.88, 2, 'MID'); near(px(50)[0], 255 * 0.72, 2, 'FAR'); const p = px(10); if (Math.abs(p[0] - p[2]) > 2) throw new Error('tinted ' + p);
  });
  ok('blend modes inside a layer stay inside it (the drawCanvas replay bug)', () => {
    D.beginFrame(db, ctx, {}, false); D.fillBackground(db, '#0000ff');
    const m = D.layerCtx(db, D.MID); m.save(); m.globalCompositeOperation = 'lighter'; m.fillStyle = '#ff0000'; m.fillRect(0, 0, 10, 10); m.restore(); D.composite(db);
    const out = px(50), inn = px(5, 5); if (out[2] < 250 || out[0] > 3) throw new Error('outside changed ' + out); if (inn[0] < 250 || inn[2] < 250) throw new Error('lighter not applied ' + inn);
  });
  throws('layers must be drawn back to front', /back to front/, () => { D.beginFrame(db, ctx, {}, true); D.layerCtx(db, D.NEAR); D.layerCtx(db, D.FAR); });
  ok('depth audit catches an exposed frame edge', () => {
    D.beginFrame(db, ctx, { zoom: 1, x: 40 }, true); D.fillBackground(db, '#000000'); const { edgeGap } = D.composite(db);
    if (!D.auditDepth({ layersUsed: 3, camTravel: 30, zoomTravel: 0.07, edgeGap }).some(e => /edge/.test(e))) throw new Error('not caught');
  });
  ok('drawPlaneImage with a draw function maps the picture onto the plane', () => {
    const P = { cx: 32, yFar: 10, yNear: 30, wFar: 40, wNear: 60 }; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 64, 36);
    D.drawPlaneImage(ctx, P, c => { c.fillStyle = '#00ff00'; c.fillRect(0, 0, 1920, 1080); }, 10);
    if (px(32, 20)[1] < 250 || px(2, 20)[1] > 3) throw new Error('mapping wrong ' + px(32, 20) + ' / ' + px(2, 20));
  });
  ok('planeUV inverts planeProj', () => { const P = { cx: 960, yFar: 560, yNear: 800, wFar: 1100, wNear: 1500 }, p = D.planeProj(P, 0.3, 0.6), uv = D.planeUV(P, p[0], p[1]); near(uv[0], 0.3, 1e-9, 'u'); near(uv[1], 0.6, 1e-9, 'v'); });
  ok('G13 catches a shot that leaks canvas memory', () => {
    const EN = require('./engine.js'), T2 = TL.build({ narration: ['One line here. Two lines here.'] }), leak = CL.createCanvas(1920, 1080);
    const S2 = TL.shots(T2, [[{ place: 'A', draw: (c) => { leak.getContext('2d').fillRect(0, 0, 2, 2); c.drawImage(leak, 0, 0); } }]]);
    const ep = EN.episode({ T: T2, S: S2, createCanvas: CL.createCanvas, depthMin: 0, memMaxMB: 150 });
    let msg = ''; try { ep.check(); } catch (e) { msg = e.message; }
    if (!/G13/.test(msg)) throw new Error('not caught: ' + (msg.split('\n')[0] || 'no error'));
  });
}

console.log('references (props.js)');
{
  const PR = require('./props.js'), base = () => JSON.parse(JSON.stringify(PR.load('titanic')));
  ok('titanic reference matches its sourced dimensions (R1/R2)', () => { const v = PR.validate(base()); if (v.errs.length) throw new Error(v.errs[0]); });
  throws('R1 a dimension without a source', /R1 .*dims.beam has no source/, () => { const s = base(); delete s.dims.beam.src; const v = PR.validate(s); if (v.errs.length) throw new Error(v.errs.join('\n')); });
  throws('R1 a part neither sourced nor estimated', /R1 .*neither sourced/, () => { const s = base(); delete s.parts[0].est; delete s.parts[0].src; const v = PR.validate(s); if (v.errs.length) throw new Error(v.errs.join('\n')); });
  throws('R1 "verified" with estimated parts', /status "verified"/, () => { const s = base(); s.status = 'verified'; const v = PR.validate(s); if (v.errs.length) throw new Error(v.errs.join('\n')); });
  throws('R2 a hull drawn too short (the floating-house bug)', /R2 .*drawn length/, () => { const s = base(); for (const p of s.parts) if (p.role === 'hull') p.pts = p.pts.map(([x, y]) => [x * 0.6, y]); const v = PR.validate(s); if (v.errs.length) throw new Error(v.errs.join('\n')); });
  throws('R2 a missing funnel', /R2 .*needs 4 × funnel/, () => { const s = base(); s.parts = s.parts.filter(p => p.id !== 'funnel4'); const v = PR.validate(s); if (v.errs.length) throw new Error(v.errs.join('\n')); });
  if (CL) {
    const ctx = CL.createCanvas(1920, 1080).getContext('2d'), SC = PR.scene({ pxPerM: 176, baseY: 900 });
    throws('R3 a person not to the scene scale', /R3 .*a 1.8 m person in this scene/, () => PE.figure(ctx, R.character({ id: 'p' }), 0, R.motion({ x: 900, y: 900, k: 1 }), { scene: SC, heightM: 1.8 }));
    ok('R3 a person at SC.figureK(h) passes', () => { G.LOW.length = 0; PE.figure(ctx, R.character({ id: 'p' }), 0, R.motion({ x: 900, y: 860, k: SC.figureK(1.7) }), { scene: SC, heightM: 1.7, framing: 'close' }); G.LOW.length = 0; });
    throws('R3 two unrelated scales in one frame', /R3 .*unrelated scales/, () => { PR.beginFrame(); SC.draw(ctx, base(), { at: [0, 0] }); PR.scene({ pxPerM: 3, baseY: 0 }).draw(ctx, base(), { at: [0, 0] }); PR.checkFrame(0); });
    ok('R3 a declared farther plane (SC.behind) is allowed', () => { PR.beginFrame(); SC.draw(ctx, base(), { at: [0, 0] }); SC.behind(0.04).draw(ctx, base(), { at: [0, 0] }); PR.checkFrame(0); });
  }
}

console.log('legacy');
ok('G12 flags rig.js / keeper / p1-p5 imports, not rig2', () => {
  const fs = require('fs'), os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'g12-'));
  fs.writeFileSync(path.join(dir, 'a.js'), "require('../../rig.js'); require('./keeper'); require('./p3.js'); require('../../rig2.js');");
  const e = require('./render.js').legacyScan(dir); if (e.length !== 3) throw new Error(e.join('; '));
});

if (!CL) console.log('\n(skipped people/text/depth tests: @napi-rs/canvas not installed)');
if (CL) {
  console.log('lamp look');
  const LT = require('./light.js'), LK = require('./look.js'), EN = require('./engine.js');
  const shot = (look, extra) => { const cv = CL.createCanvas(600, 600), c = cv.getContext('2d'); c.fillStyle = '#444444'; c.fillRect(0, 0, 600, 600); R.draw(c, R.character({ id: 'lk', look, proportions: 'documentary' }), 1, R.motion({ x: 300, y: 560, k: 1.6, yaw: 55, shadow: false }), extra || {}); return Buffer.from(cv.data()); };
  ok('a lamp-style figure leaves no trace on the classic figure drawn after it', () => { const a = shot({}); shot({ style: 'lamp' }); if (!a.equals(shot({}))) throw new Error('classic drawing changed'); });
  ok('the light side follows the lamp', () => { const sum = (b, x0, x1) => { let v = 0; for (let y = 200; y < 420; y++) for (let x = x0; x < x1; x++) v += b[(y * 600 + x) * 4]; return v; }; const l = shot({ style: 'lamp', top: '#c0a080' }, { light: { x: -600, y: 200 } }), r = shot({ style: 'lamp', top: '#c0a080' }, { light: { x: 1200, y: 200 } }); if (!(sum(l, 255, 300) - sum(l, 300, 345) > sum(r, 255, 300) - sum(r, 300, 345))) throw new Error('lighting ignores the lamp'); });
  ok('a wall shadow is one flat colour', () => { const cv = CL.createCanvas(600, 600), c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 600, 600); R.wallShadow(c, R.character({ id: 'sh', outfit: 'raf1940', look: { style: 'lamp', accessories: ['headset'] } }), 1, R.motion({ x: 300, y: 560, k: 1.3, yaw: 55 }), { x: 300, y: 300 }, { spread: 1.1, color: '#000000' }); const d = cv.data(); for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 6) throw new Error('coloured pixel in a shadow'); });
  throws('mediumClose refuses a small figure', /G2/, () => { const c = CL.createCanvas(1920, 1080).getContext('2d'); PE.figure(c, R.character({ id: 'mc' }), 0, R.motion({ x: 900, y: 900, k: 1.1 }), { framing: 'mediumClose' }); });
  const film = draw => { const T4 = TL.build({ narration: ['One plain spoken line here.'] }), S4 = TL.shots(T4, [[{ place: 'A', draw }]]); return EN.episode({ name: 'x', T: T4, S: S4, createCanvas: CL.createCanvas }); };
  ok('look.js flags a dark, still, empty shot and passes a lively lit one', () => {
    const bad = LK.look(film(c => { c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, 1920, 1080); }), CL).shots[0].flags; for (const f of ['STILL', 'DARK', 'EMPTY']) if (!bad.includes(f)) throw new Error('missed ' + f);
    const good = LK.look(film((c, st, t) => { LT.planks(c, [0, 0, 1920, 1080], { color: '#a07850' }); LT.glow(c, LT.lamp(t, { x: 900 + 60 * t, y: 400 })); }), CL).shots[0].flags; if (good.length) throw new Error('false alarm: ' + good);
  });
}

ok('look.face changes the head and only the head; without it nothing changes', () => {
  const R6 = require('./rig2.js'), CL6 = require('./render.js').loadCanvas(), LT6 = require('./light.js'), lk = { style: 'lamp', top: '#26335a', bottomColor: '#26335a', hair: '#2c201a', hairStyle: 'short' };
  const sh = x => { const c = CL6.createCanvas(400, 700), g = c.getContext('2d'); R6.draw(g, R6.character({ id: 'q', look: Object.assign({}, lk, x), proportions: 'documentary' }), 0.5, R6.motion({ x: 200, y: 680, k: 2, yaw: 30, pose: 'stand', face: 'neutral' }), { light: LT6.lamp(0.5, { x: 350, y: 60, r: 900 }) }); return Buffer.from(c.data()); };
  const a = sh({}), b = sh({ face: {} }), d = sh({ face: { w: 1.03, jaw: 1.15, chin: 0.75, brow: 1.4 } }); if (!a.equals(b)) throw new Error('an empty face changed the picture'); if (a.equals(d)) throw new Error('face has no effect');
  const row = y => y * 1600; if (!a.subarray(row(330)).equals(d.subarray(row(330)))) throw new Error('face changed the body');
});

console.log('sound');
{
  const FX = require('./sfx.js'), AU = require('./audio.js'), fs = require('fs'), os = require('os'), T5 = TL.build({ narration: ['One plain spoken line here. And a second line follows it.'] });
  const rms = (a, t0, t1) => { let v = 0, n = 0; for (let i = Math.floor(t0 * 44100); i < Math.floor(t1 * 44100) && i < a.length; i++) { v += a[i] * a[i]; n++; } return Math.sqrt(v / Math.max(1, n)); };
  ok('Morse: SOS is 3 dots, 3 dashes, 3 dots, and the key reads the same marks', () => { const M = FX.morse('SOS', 0.05); if (M.marks.length !== 9 || M.marks.filter(m => m.d > 0.1).length !== 3) throw new Error(JSON.stringify(M.marks)); if (FX.keyDown(M, M.marks[3].t + M.marks[3].d / 2) < 0.9 || FX.keyDown(M, M.dur + 1) > 0.01) throw new Error('key does not follow the marks'); });
  ok('hush really empties the track, a loop really fills it', () => { const sy = AU.synth(T5, { seed: 3 }), fx = FX.kit(sy, { room: 'none' }); fx.loop('sea', 0, T5.DUR, 1); fx.hush(1, 1.6, 0.05, 0.1); const a = fx.finish({ duck: 0, fadeOut: 0.1 }); if (!(rms(a, 0.3, 0.8) > 0.01) || rms(a, 1.15, 1.45) > rms(a, 0.3, 0.8) * 0.2) throw new Error('hush'); });
  ok('every sfx call can be chained', () => { const fx = FX.kit(AU.synth(T5, { seed: 3 }), { room: 'cabin' }); fx.tap(0.2).hit(0.3, [[440, 1, 0.3]], 0.1, 0.2).creak(0.5).cloth(0.6).chisel(0.7).paper(0.8).step(0.9).sub(1).whoosh(1.1, 0.4, 0.3).note(1.2, 'A3', 0.5).breath(1.3); });
  ok('a natural voice keeps its own pauses: no gap is added between the lines', () => { const n = ['One plain spoken line here. And a second line follows it.'], d = [[1.5, 2]], a = TL.build({ narration: n, cdur: d, voice: { natural: true }, icgap: 0.5 }), b = TL.build({ narration: n, cdur: d }); if (Math.abs(a.LINES[1].t - a.LINES[0].t - 1.5) > 1e-9 || b.LINES[1].t - b.LINES[0].t < 1.57) throw new Error('gap'); });
  ok('the peak limiter holds its ceiling and leaves quiet sound alone', () => { const x = new Float32Array(22050); for (let i = 0; i < x.length; i++) x[i] = (i > 8000 && i < 12000 ? 1.4 : 0.3) * Math.sin(i * 0.05); const q = x[3000]; AU.limit(x, 44100, 0.7); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); if (p > 0.7001 || Math.abs(x[3000] - q) > 1e-6) throw new Error('peak ' + p); });
  const RD = require('./render.js'), ff = RD.ffmpegBin();
  if (require('child_process').spawnSync(ff, ['-version'], { stdio: 'ignore' }).status === 0) ok('mixdown: sound sinks under the voice, returns after it, and never clips', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mix-')), n = 44100 * 4, s = new Float32Array(n), v = new Float32Array(n); for (let i = 0; i < n; i++) { s[i] = 0.5 * Math.sin(i * 0.2); if (i > 44100 && i < 88200) v[i] = 0.8 * Math.sin(i * 0.031); }
    AU.writeWav(d + '/s.wav', s); AU.writeWav(d + '/v.wav', v); AU.mixdown(d + '/s.wav', d + '/v.wav', d + '/m.wav', { gain: 0.4, dur: 4, ff, lufs: null });
    const b = fs.readFileSync(d + '/m.wav'), m = new Float32Array(n); let pk = 0; for (let i = 0; i < n; i++) { m[i] = b.readInt16LE(44 + i * 2) / 32767; pk = Math.max(pk, Math.abs(m[i])); }
    if (pk > 0.85) throw new Error('peak ' + pk); if (Math.abs(rms(m, 0.3, 0.8) - 0.1414) > 0.01) throw new Error('sound level before the voice ' + rms(m, 0.3, 0.8)); if (rms(m, 2.02, 2.05) > 0.08) throw new Error('not ducked'); if (rms(m, 3.6, 3.9) < 0.12) throw new Error('did not come back'); });
}

console.log(`\nkit tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
