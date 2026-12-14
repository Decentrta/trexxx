'use strict';
// shorts/titanic15 — a 15-second look-and-feel demo of the kit: real-scale reference ship, depth,
// figures at real height, measured on screen. Draft cut (no voice; the Titanic spec is still draft).
//   node titanic15.js check        node titanic15.js video deep --draft
const NAME = 'titanic15';
const path = require('path');
const U = require('../../util.js'), TL = require('../../timeline.js'), EN = require('../../engine.js');
const R = require('../../rig2.js'), PE = require('../../people.js'), PR = require('../../props.js');

const narration = require('./narration.json');
const cdur = (() => { try { return require('./vcdur.json'); } catch (e) { return null; } })();
const T = TL.build({ narration, cdur, lead: 0.5, gap: 0.6, tails: [0.6, 0.6, 1.2], outro: 0.8, wpm: 165 });
const ship = PR.load('titanic', [path.join(__dirname, 'refs')]);
const shipParts = Object.fromEntries(ship.parts.map(p => [p.id, p]));
const C = { man: R.character({ id: 'man', outfit: 'suit1940' }), nurse: R.character({ id: 'nurse', outfit: 'nurse1915' }),
  boy: R.character({ id: 'boy', outfit: 'worker1880', heads: 4.2 }) };

// ── shot 1: the quay. People at real size in front; the liner on a declared farther plane ──
const QUAY = { id: 'quay', cx: 960, yFar: 890, yNear: 1080, wFar: 1900, wNear: 2600 };          // convergence 0.27
function quay(db, st, t, X) {
  const D = X.depth;
  const FG = PR.scene({ pxPerM: 176, baseY: 890 }), FAR = FG.behind(1 / 30);                    // ship plane: 5.9 px/m
  D.fillBackground(db, '#9fb3c8');
  const fc = D.layerCtx(db, D.FAR), g = fc.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, '#8ea6be'); g.addColorStop(1, '#e2e8ee'); fc.fillStyle = g; fc.fillRect(0, 0, X.W, 600);
  fc.fillStyle = '#7d8c8a'; fc.fillRect(0, 586, X.W, 14);                                       // far shore
  const mc = D.layerCtx(db, D.MID);
  mc.fillStyle = '#4f6b80'; mc.fillRect(0, 596, X.W, 400);                                      // water
  const bx = 170, wy = 612, box = FAR.draw(mc, ship, { at: [bx, wy], clipBelow: wy });
  // smoke from the three working funnels (the fourth was a ventilator)
  for (const id of ['funnel1', 'funnel2', 'funnel3']) {
    const p = shipParts[id].pts, topX = bx + ((p[2][0] + p[3][0]) / 2 - 0) * FAR.pxPerM, topY = wy - (53.3 - 10.5) * FAR.pxPerM;
    for (let i = 0; i < 7; i++) { const age = ((t * 0.35 + i / 7) % 1), r = 6 + 22 * age;
      mc.fillStyle = `rgba(70,70,78,${(0.35 * (1 - age)).toFixed(3)})`; mc.beginPath(); mc.arc(topX - 40 * age - 6 * Math.sin(t + i), topY - 70 * age, r, 0, 6.283); mc.fill(); }
  }
  mc.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 14; i++) mc.fillRect((i * 173 + t * 12) % X.W, 640 + (i * 37) % 200, 90, 3);   // glints
  const nc = D.layerCtx(db, D.NEAR);
  D.drawPlane(nc, QUAY, '#6b5a48', { cols: 12, rows: 3, col: 'rgba(30,22,16,0.35)', lw: 3 });
  nc.fillStyle = '#4a3c30'; nc.fillRect(0, 880, X.W, 12);                                        // quay edge
  const people = [
    [C.man, 1.78, { x: 1180, yaw: 165, pose: 'handsBehind' }],
    [C.nurse, 1.62, { x: 1380, yaw: 150, pose: [[0, 'stand'], [0.8, 'wave'], [1.6, 'wave', { abN: 140 }], [2.4, 'wave']] }],
    [C.boy, 1.35, { x: 1530, yaw: 120, pose: [[0, 'stand'], [1.0, 'point']], lookAt: [900, 420] }],
  ];
  for (const [ch, h, m] of people) {
    PE.figure(nc, ch, st.lt, R.motion(Object.assign({ y: 890, k: FG.figureK(h) }, m)), { scene: FG, heightM: h, framing: 'close', name: ch.id });
    D.contactShadow(nc, m.x, 893, 70, 12);
  }
  return { planes: [QUAY] };
}

// ── shots 2–3: measured on screen, from the reference spec ──
function blueprint(ctx, X) {
  ctx.fillStyle = '#14233a'; ctx.fillRect(0, 0, X.W, X.H);
  ctx.strokeStyle = 'rgba(150,190,230,0.10)'; ctx.lineWidth = 1;
  for (let x = 0; x < X.W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, X.H); ctx.stroke(); }
  for (let y = 0; y < X.H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(X.W, y); ctx.stroke(); }
}
function length(ctx, st, t, X) {
  blueprint(ctx, X);
  const SC = PR.scene({ pxPerM: 1700 / 269.1, x0: 110, baseY: 560 });
  ctx.fillStyle = 'rgba(80,120,160,0.35)'; ctx.fillRect(0, 560, X.W, 120);
  SC.draw(ctx, ship, { atM: 0 });
  const p = U.ease.inOut(U.ramp(st.f, 0.1, 0.75)), x1 = SC.x(269.1 * p);
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(SC.x(0), 720); ctx.lineTo(x1, 720); ctx.stroke();
  for (let m = 0; m <= 269.1 * p; m += 50) { ctx.beginPath(); ctx.moveTo(SC.x(m), 708); ctx.lineTo(SC.x(m), 732); ctx.stroke(); }
  X.tx.label(ctx, 'len', `${(269.1 * p).toFixed(1)} m`, Math.max(SC.x(0) + 120, x1 - 20), 780, 44, '#ffd9a8', 1, 'right');
  const P = PR.scene({ pxPerM: SC.pxPerM, x0: 110, baseY: 560 });                                    // same scale: a 1.8 m person
  PE.figure(ctx, C.man, st.lt, R.motion({ x: 60, y: 560, k: P.figureK(1.8), yaw: 0 }), { scene: SC, heightM: 1.8, framing: 'wide', name: 'scale person' });
  X.tx.label(ctx, 'person', '← 1.8 M PERSON', 70, 520, 30, '#c9d4e8', U.ramp(st.f, 0.2, 0.35), 'left');
}
function height(ctx, st, t, X) {
  blueprint(ctx, X);
  const SC = PR.scene({ pxPerM: 11, baseY: 760 }), bowX = 1720;
  ctx.fillStyle = 'rgba(80,120,160,0.30)'; ctx.fillRect(0, 760, X.W, 140);
  SC.draw(ctx, ship, { at: [bowX - 269.1 * 11, 760] });                                       // the forward half, bow on the right
  const keelY = 760 + 10.5 * 11, topY = 760 - (53.3 - 10.5) * 11, p = U.ease.inOut(U.ramp(st.f, 0.08, 0.7)), y = keelY + (topY - keelY) * p;
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(1800, keelY); ctx.lineTo(1800, y); ctx.stroke();
  for (let m = 0; m <= 53.3 * p; m += 10) { const yy = keelY - m * 11; ctx.beginPath(); ctx.moveTo(1788, yy); ctx.lineTo(1812, yy); ctx.stroke(); }
  ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255,217,168,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(900, keelY); ctx.lineTo(1800, keelY); ctx.moveTo(900, topY); ctx.lineTo(1800, topY); ctx.stroke(); ctx.setLineDash([]);
  X.tx.label(ctx, 'h', `${(53.3 * p).toFixed(1)} m`, 1770, y - 34, 44, '#ffd9a8', 1, 'right');           // rides above the growing tip
  X.tx.label(ctx, 'keel', 'KEEL', 1830, keelY, 30, '#c9d4e8', U.ramp(st.f, 0.05, 0.2), 'left');
  X.tx.label(ctx, 'wl', 'WATERLINE', 300, 740, 30, '#9fc3e6', U.ramp(st.f, 0.05, 0.2), 'left');
}

const S = TL.shots(T, [
  [{ place: 'Q', depth: quay }],
  [{ place: 'graphic', draw: length }],
  [{ place: 'graphic', draw: height }],
]);
const CARDS = [{ at: /^She was two hundred/, kind: 'small', txt: 'LENGTH OVERALL 269.1 M · ENCYCLOPEDIA TITANICA' },
  { at: /^From keel to funnel/, kind: 'small', txt: 'KEEL TO FUNNEL TOP 53.3 M · WIKIPEDIA' }];
function overlays(ctx, st, t, X) {
  X.tx.chip(ctx, ['SOUTHAMPTON · APRIL 1912', 'THE SHIP', 'THE SHIP'][st.sec], U.ramp(t, 0.6, 1.2));
  X.tx.cards(ctx, X.T, t, CARDS);
}
function post(ctx, st, t, X) {
  const vg = ctx.createRadialGradient(X.W / 2, X.H / 2, 520, X.W / 2, X.H / 2, 1250);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,6,14,0.4)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, X.W, X.H);
  for (let i = 1; i < X.T.SEC.length; i++) { const bt = X.T.SEC[i].as; if (t >= bt && t < bt + 0.12) { ctx.fillStyle = `rgba(210,225,245,${0.3 * (1 - (t - bt) / 0.12)})`; ctx.fillRect(0, 0, X.W, X.H); } }
}
function sound(AU, T) {
  const sy = AU.synth(T, { seed: 1912 }), TAU = 2 * Math.PI;
  sy.bed({ hum: () => 0, rumble: t => (T.sceneAt(t) === 0 ? 0.5 : 0.15), air: t => (T.sceneAt(t) === 0 ? 0.9 : 0.2) });
  sy.burst(1.2, 2.6, u => { const env = Math.min(1, u / 0.15) * Math.min(1, (2.6 - u) / 0.6);      // a ship's whistle across the water
    return 0.05 * env * (Math.sin(TAU * 98 * u) + 0.6 * Math.sin(TAU * 196 * u) + 0.3 * Math.sin(TAU * 294 * u)); });
  sy.repeat(t => sy.tick(t, 0.03), T.cueAt(/^She was two hundred/, 0.4), T.cueAt(/^She was two hundred/, 3), 0.35);
  sy.repeat(t => sy.tick(t, 0.03), T.cueAt(/^From keel/, 0.4), T.cueAt(/^From keel/, 3.2), 0.35);
  return sy.finish({ duck: 0.2 });
}
function make(createCanvas) {
  return EN.episode({ name: NAME, T, S, createCanvas, overlays, post, sound, depthMin: 0.3,   // a 15 s demo: one depth shot of three
    factStatus: 'CONFIRMED: length 269.1 m (Encyclopedia Titanica, Wikipedia); keel to funnel top 53.3 m (Wikipedia); Southampton departure April 1912.\nDRAFT: ship shape details (funnel/mast positions, hull curves) are estimates in refs/titanic.json.' });
}
module.exports = make;
if (require.main === module) require('../../render.js').cli(make, __dirname);
