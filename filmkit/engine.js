'use strict';
// filmkit/engine.js — renders one frame of an episode and runs the whole-film check.
// Canvas-agnostic: it never loads a canvas library itself (render.js passes @napi-rs/canvas;
// tests pass a browser canvas), so the same frame code runs everywhere.
//
//   const ep = EN.episode({ name: 'waaf', T, S, createCanvas, title, overlays, post });
//   ep.frame(ctx, t);            // one frame
//   ep.check();                  // every 0.1 s of the film + all guards; throws on the first problem
//
// Per frame, in this order:
//   reset guards → shot picture (draw, or depth layers + composite + depth audit)
//   → G3 caption band, contacts → post (episode grade/vignette) → overlays (cards, chip, title, end card)
//   → captions → final fade.
// A shot's draw(ctx, st, t, X) / depth(db, st, t, X) get X = { T, S, tx, PE, depth, deep, W, H, util }.

const U = require('./util.js');
const G = require('./guards.js');
const D = require('./depth.js');
const PE = require('./people.js');
const TX = require('./text.js');
const PR = require('./props.js');

function episode(o) {
  const W = o.W || 1920, H = o.H || 1080, FPS = o.FPS || 30, T = o.T, S = o.S;
  if (!T || !S) throw new Error('episode: needs T (timeline.build) and S (timeline.shots)');
  if (!o.createCanvas) throw new Error('episode: needs createCanvas (render.js passes @napi-rs/canvas)');
  const tx = TX.create({ W, H, font: o.font, colors: o.colors, minCap: o.minCap });
  const DB = D.makeDepthBuffer(W, H);
  const DEPTH_LOG = {};
  let deep = o.deep !== false;
  const X = { T, S, tx, PE, PR, depth: D, U, W, H, get deep() { return deep; } };
  const defaultCam = st => { const e = U.sm(st.f); return { zoom: 1 + 0.07 * e, x: (st.shot % 2 ? -30 : 30) * e, y: 4 * e }; };

  function frame(ctx, t) {
    G.LOW.length = 0; PE.TOUCH.length = 0; PE.SEEN.length = 0; tx.begin(t); PR.beginFrame();
    const st = S.shotAt(t), sh = st.def;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    if (sh.depth) {
      const cam = sh.cam ? sh.cam(st, t) : defaultCam(st);                           // custom camera: cam on the shot object
      DB.reframe = typeof sh.reframe === 'function' ? sh.reframe(st, t) : sh.reframe || null; D.beginFrame(DB, ctx, cam, deep, o.base || '#000000');
      const meta = Object.assign({ camTravel: 30, zoomTravel: 0.07 }, sh.depth(DB, st, t, X) || {});
      if (meta.cam) throw new Error(`${st.key}: put a custom camera on the shot object (cam: (st, t) => ({ zoom, x, y })), not in the depth function's return`);
      const { edgeGap } = D.composite(DB);
      const layersUsed = DB.layers.filter(l => l.used).length;
      const errs = D.auditDepth(Object.assign({}, meta, { layersUsed, edgeGap, shot: st.key }));
      if (errs.length) throw new Error(errs.join('\n'));
      if (!DEPTH_LOG[st.key]) DEPTH_LOG[st.key] = { shot: st.key, layers: layersUsed, planes: (meta.planes || []).map(p => ({ id: p.id, convergence: +D.planeConvergence(p).toFixed(3) })) };
    } else {
      ctx.fillStyle = o.bg || '#1c2438'; ctx.fillRect(0, 0, W, H);
      ctx.save(); sh.draw(ctx, st, t, X); ctx.restore();
    }
    ctx.restore();
    G.captionGuard(t);
    PE.checkTouches(t);
    PR.checkFrame(t);                                                             // R3: one scale family per frame
    if (o.post) { ctx.save(); o.post(ctx, st, t, X); ctx.restore(); }
    if (o.title && t < o.title.t1 + 0.5) tx.title(ctx, t, o.title);
    if (o.overlays) { ctx.save(); o.overlays(ctx, st, t, X); ctx.restore(); }
    tx.captions(ctx, T, t);
    const fo = U.ramp(t, T.DUR - 1.0, T.DUR); if (fo > 0) { ctx.save(); ctx.globalAlpha = fo; ctx.fillStyle = '#03050c'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    return st;
  }

  // the whole film at 10 fps (every 3rd frame at 30 fps), then every whole-film guard
  function check(opt = {}) {
    const step = opt.step || 3 / FPS, modes = opt.modes || [deep];
    const cv = o.createCanvas(W, H), ctx = cv.getContext('2d');
    let n = 0;
    const rss = () => (typeof process !== 'undefined' && process.memoryUsage ? process.memoryUsage().rss : 0);
    const rss0 = rss(); let rssPeak = rss0;
    for (const m of modes) { deep = m; for (let t = 0; t < T.DUR; t += step) { frame(ctx, t); n++; if (n % 50 === 0) {
      rssPeak = Math.max(rssPeak, rss());
      // G13 — native memory must not climb with frames (a long video render would be killed)
      if (rssPeak - rss0 > (o.memMaxMB || 1500) * 1e6) throw new Error(`G13 native memory grew ${((rssPeak - rss0) / 1e6).toFixed(0)} MB over ${n} frames — a canvas leak (use depth.blit for every canvas-to-canvas draw, never ctx.drawImage(canvas))`);
    } } }
    deep = o.deep !== false;
    const errs = S.report({ depthMin: o.depthMin, maxPlaceRun: o.maxPlaceRun, maxHold: o.maxHold, minWpm: o.minWpm });
    const draftRefs = [];
    for (const spec of PR.USED.values()) { const v = PR.validate(spec); errs.push(...v.errs); if (v.est.length || spec.status !== 'verified') draftRefs.push(spec.id); }
    if (opt.extra) errs.push(...opt.extra);
    if (errs.length) throw new Error(errs.join('\n'));
    return { frames: n, depthCoverage: S.depthCoverage(), depthLog: Object.values(DEPTH_LOG), estimated: T.estimated, draftRefs, memGrowMB: Math.round((rssPeak - rss0) / 1e6) };
  }
  return { frame, check, W, H, FPS, T, S, tx, X, setDeep: v => { deep = !!v; }, name: o.name || 'episode', opts: o };
}

module.exports = { episode };
