'use strict';
// shorts/_template/template.js — a complete, minimal episode built only on the kit.
// Copy this folder to shorts/<ep>/, rename this file to <ep>.js, set NAME, then replace the
// narration, the SHOTS table and the shot functions. Nothing here depends on rig.js or older engines.
//
//   node template.js check            whole film + every guard
//   node template.js still deep 2,9   stills to out/
//   node template.js video deep --draft   rough cut before the voice clips exist

const NAME = 'template';
const U = require('../../util.js');
const TL = require('../../timeline.js');
const EN = require('../../engine.js');
const R = require('../../rig2.js');
const PE = require('../../people.js');

// ── 1. timing: narration first; measured clips if gen-voice-cues.js has run, else estimated ──
const narration = require('./narration.json');
const cdur = (() => { try { return require('./vcdur.json'); } catch (e) { return null; } })();
const voice = (() => { try { return require('./voice.json'); } catch (e) { return null; } })();   // written by import-voice.js --natural
const T = TL.build({ narration, cdur, voice, tails: 1.2, lastTail: 3 });

// ── 2. cast and palette (per episode: vary the look so episodes don't read as a template) ──
const PAL = { wall: '#2c3448', wain: '#232a3a', floor: '#3a3244', table: '#cfd6c4', lip: '#4a3826', ink: '#e8b23a', pale: '#c9d4e8' };
const hero = R.character({ id: 'hero', outfit: 'clerk1900' });

// ── 3. reusable pieces ──
function room(ctx, W, H) {
  ctx.fillStyle = PAL.wall; ctx.fillRect(0, 0, W, 560);
  ctx.fillStyle = PAL.wain; ctx.fillRect(0, 560, W, 130);
  ctx.fillStyle = PAL.floor; ctx.fillRect(0, 690, W, H - 690);
}
const TABLE = { id: 'table', cx: 960, yFar: 560, yNear: 800, wFar: 1100, wNear: 1500 };       // convergence 0.27

// ── 4. shot functions: draw(ctx, st, t, X) or depth(db, st, t, X). st.lt = seconds into the shot ──
const FLOOR = { id: 'floor', cx: 960, yFar: 690, yNear: 1080, wFar: 1500, wNear: 2400 };     // convergence 0.38
function heroAtWall(db, st, t, X) {                                            // depth, medium: she stands by the wall map, then points at it
  const D = X.depth;
  D.fillBackground(db, PAL.wall);
  const fc = D.layerCtx(db, D.FAR);
  room(fc, X.W, X.H);
  fc.fillStyle = '#b9c2a8'; fc.fillRect(1180, 200, 520, 300); fc.strokeStyle = '#4a3826'; fc.lineWidth = 10; fc.strokeRect(1180, 200, 520, 300);   // a wall map
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, FLOOR, PAL.floor, { cols: 12, rows: 6, col: 'rgba(10,14,24,0.3)', lw: 3 });
  D.block3D(mc, FLOOR, 0.2, 0.25, '#4a3826', 170);                             // a desk behind her
  const nc = D.layerCtx(db, D.NEAR);
  const M = R.motion({ x: 760, y: 880, k: 1, yaw: R.VIEWS.threeQuarter,
    pose: [[0, 'stand'], [1.2, 'point']], face: [[0, 'neutral'], [1.4, 'focus']], lookAt: [1440, 350] });
  PE.figure(nc, hero, st.lt, M, { name: 'hero' });
  D.contactShadow(nc, 760, 884, 70, 14);
  return { planes: [FLOOR] };
}
function tableDepth(db, st, t, X) {                                            // depth: wall FAR, table MID, figure NEAR pushing a counter with a rake
  const D = X.depth;
  D.fillBackground(db, '#1c2438');
  room(D.layerCtx(db, D.FAR), X.W, X.H);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, TABLE, PAL.table, { cols: 10, rows: 5 });
  D.drawPlaneLip(mc, TABLE, 22, PAL.lip);
  // aim from the solved body: find the near shoulder first, put the hand in easy reach, run the rake to the table
  const pose = { base: 'push', pelvisX: 0.25 * U.sm(st.f) };                   // the stroke: she leans in from the hips, feet planted
  const base = R.motion({ x: 600, y: 900, k: 1, yaw: 70, pose });
  const sh = R.anchors(R.solve(hero, st.lt, base)).shoulderN;
  const gripN = [sh[0] + 70, sh[1] + 40];                                      // hands ride with the shoulders, so reach never runs out
  const tip = [gripN[0] + 380, gripN[1] - 25];                                 // the counter sits at the rake tip, on the table
  const len = Math.hypot(tip[0] - gripN[0], tip[1] - gripN[1]), k = 0.08 / 0.92;
  const butt = [gripN[0] - (tip[0] - gripN[0]) * k, gripN[1] - (tip[1] - gripN[1]) * k];
  const fF = 0.08 + 36 / (len * (1 + k));                                       // far hand 36 px further along the shaft
  const [u, v] = D.planeUV(TABLE, tip[0], tip[1]);
  D.block3D(mc, TABLE, u, v, '#b8433a', 40);
  const nc = D.layerCtx(db, D.NEAR);
  const M = R.motion({ x: 600, y: 900, k: 1, yaw: 70, pose, grip: { a: butt, b: tip, n: 0.08, f: fF, head: 'rake', width: 9 } });
  const A = PE.figure(nc, hero, st.lt, M, { name: 'hero' });
  PE.touch('near hand on the rake', A.handN, gripN);                            // both checked after the frame: within 5 px
  PE.touch('far hand on the rake', A.handF, [butt[0] + (tip[0] - butt[0]) * fF, butt[1] + (tip[1] - butt[1]) * fF]);
  D.contactShadow(nc, 600, 904, 60, 14);
  return { planes: [TABLE] };
}
function closeFace(ctx, st, t, X) {                                            // close-up: faces and acting, not labels
  ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, X.W, X.H);
  const M = R.motion({ x: 960, y: 1280, k: 2.6, yaw: 30, face: [[0, 'neutral'], [1, 'determined']], lookAt: [400, 300] });
  PE.figure(ctx, hero, st.lt, M, { name: 'hero close', framing: 'close' });
}
function diagram(ctx, st, t, X, lit) {                                         // graphic: three boxes light in order
  ctx.fillStyle = '#1a2030'; ctx.fillRect(0, 0, X.W, X.H);
  const names = ['REPORT', 'FILTER', 'TABLE'];
  names.forEach((n, i) => {
    const x = 420 + i * 540, on = lit > i - 0.5;
    ctx.fillStyle = on ? PAL.ink : '#2a3140'; ctx.fillRect(x - 130, 400, 260, 160);
    X.tx.label(ctx, 'box' + i, n, x, 620, 34, on ? '#ffd9a8' : PAL.pale, on ? 1 : 0.6, 'center');
  });
}
function exterior(ctx, st, t, X) {
  const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#8a94a8'); g.addColorStop(1, '#a8b2c4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, X.W, 600); ctx.fillStyle = '#5e6678'; ctx.fillRect(0, 600, X.W, X.H - 600);
  ctx.fillStyle = '#3c4454'; ctx.fillRect(700, 330, 520, 270);
}

const GROUND = { id: 'ground', cx: 960, yFar: 600, yNear: 1080, wFar: 1700, wNear: 2600 };    // convergence 0.35
function exteriorDepth(db, st, t, X) {                                         // depth: sky FAR, ground + building MID, railing NEAR
  const D = X.depth;
  D.fillBackground(db, '#8a94a8');
  const fc = D.layerCtx(db, D.FAR), g = fc.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, '#8a94a8'); g.addColorStop(1, '#a8b2c4'); fc.fillStyle = g; fc.fillRect(0, 0, X.W, 620);
  const mc = D.layerCtx(db, D.MID);
  D.drawPlane(mc, GROUND, '#5e6678', { cols: 8, rows: 5, col: 'rgba(20,24,34,0.25)', lw: 3 });
  mc.fillStyle = '#3c4454'; mc.fillRect(700, 330, 520, 280);
  const nc = D.layerCtx(db, D.NEAR);
  nc.fillStyle = '#2a2420'; nc.fillRect(0, 790, X.W, 18); for (let x = 40; x < X.W; x += 160) nc.fillRect(x, 790, 14, 100);   // kept above the caption band
  return { planes: [GROUND] };
}

// ── 5. THE shot table: one array per narration section. `at` = the words that open the shot. ──
const SHOTS = [
  [ { place: 'A', depth: heroAtWall },
    { at: /^It shows one figure/, place: 'B', depth: tableDepth },
    { at: /^Every line here/, place: 'A', draw: closeFace } ],
  [ { place: 'graphic', draw: (c, s, t, X) => diagram(c, s, t, X, 0) },
    { at: /^Three boxes/, place: 'graphic', draw: (c, s, t, X) => diagram(c, s, t, X, U.ramp(s.f, 0.05, 0.9) * 3) },
    { at: /^Then the camera returns/, place: 'B', depth: tableDepth },
    { at: /^A card appears/, place: 'A', depth: heroAtWall } ],
  [ { place: 'C', depth: exteriorDepth },
    { at: /^The end card waits/, place: 'C', draw: exterior } ],
];
const S = TL.shots(T, SHOTS);

// ── 6. overlays: cards start on their sentence; chapter chip; end card on the last shot ──
const CARDS = [{ at: /^A card appears/, kind: 'small', txt: 'CARDS START ON THEIR OWN SENTENCE' }];
const CHAPTERS = ['', 'THE DIAGRAM', ''];
function overlays(ctx, st, t, X) {
  X.tx.chip(ctx, CHAPTERS[st.sec], U.ramp(t, X.T.SEC[st.sec].as, X.T.SEC[st.sec].as + 0.6));
  X.tx.cards(ctx, X.T, t, CARDS);
  if (st.sec === X.T.LAST && st.shot === S.SHOTS[X.T.LAST].length - 1) {
    const t0 = X.T.cueAt(/^The end card waits/);
    X.tx.endCard(ctx, U.ramp(t, t0 - 0.15, t0 + 0.85), [
      { txt: require('../../brand.js').tagline, size: 40 },                    // wordmark + handle come from brand.js
      { txt: 'SUBSCRIBE', size: 54, col: '#ff8a4c', pulse: true },
      { txt: 'SOURCES: LIST EVERY SOURCE THE BRIEF OPENED', size: 30, col: '#c9d4e8' }]);
  }
}
function post(ctx, st, t, X) {                                                 // grade: chapter flash + vignette
  for (let i = 1; i < X.T.SEC.length; i++) { const bt = X.T.SEC[i].t0; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.3 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, X.W, X.H); } }
  const vg = ctx.createRadialGradient(X.W / 2, X.H / 2, 480, X.W / 2, X.H / 2, 1250);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(4,6,14,${X.deep ? 0.45 : 0.25})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, X.W, X.H);
}
// ── 7. sound, locked to the words ──
function sound(AU, T) {
  const sy = AU.synth(T, { seed: 7 });
  sy.bed({ hum: () => 0.2, rumble: () => 0.2, air: t => (T.sceneAt(t) === 2 ? 0.6 : 0.15) });
  sy.swish(T.cueAt(/^It shows one figure/, 0.4), 0.7, 0.1).repeat(t => sy.tick(t), T.cueAt(/^Three boxes/), T.cueAt(/^Then the camera/), 1).breaths();
  return sy.finish();
}

function make(createCanvas) {
  return EN.episode({ name: NAME, T, S, createCanvas, overlays, post, sound,
    title: { title: 'THE TEMPLATE EPISODE', tag: 'A KIT DEMO · REPLACE ME', t0: 0.6, t1: Math.min(T.SEC[0].t0 + 4, T.AS(1) - 0.4) },
    factStatus: 'CONFIRMED: (list claims and their opened pages)\nHEDGED: (single-source claims)\nNOT SHOWN: (the do-not-draw list)' });
}
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
