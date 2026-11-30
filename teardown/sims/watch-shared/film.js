// Mechanical Watch, the explorer film: the movement (engine.js) on the pale studio (stage.js) under the overlay
// (console.js). The fourth wheel runs at 0.75 beats a second — the escapement in quarter-speed slow motion. The
// operator drops onto the balance, reads the tick at the pallets, walks the train out to the barrel, looks into the
// coiled mainspring as the crown winds it, and lifts back to the hero. A pure function of t.
import {runSim} from '../kit/runtime.js';
import {CAMS, createConsole} from './console.js';
import {createWatchStage} from './stage.js';

export const SCRIPT = [
  {t: 0, cam: 'open'},
  {t: 3.5, cam: 'balance'},
  {t: 6.9, cam: 'escape'},
  {t: 9.7, cam: 'train'},
  {t: 12.1, cam: 'barrel'},
  {t: 14.7, cam: 'crown', wind: [0.42, 0.95, 1.6]},
  {t: 17.3, cam: 'hero'},
];
export const DURATION = 24;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'watch', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const mm = (v) => v * 0.001;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the fourth wheel's angle: 0.75 beats a second, watched
const RATE = 0.75;
export const thetaAt = (t) => RATE * t;
export const beatsAt = thetaAt;
const WIND_EV = SCRIPT.find((e) => e.wind);
export const windAt = (t) => {
  if (!WIND_EV) return 0.42;
  const [a, b, d] = WIND_EV.wind;
  return a + (b - a) * ss(WIND_EV.t, WIND_EV.t + d, t);
};
export const trackAt = () => 1;

// ------------------------------------------------------------ views, each a function of u (seconds since it came on)
export const VIEW_FN = {
  // the opening: a slow drift over the whole movement, mostly top-down
  open: (u) => {
    const k = smoother(u / 4.1);
    return {tx: 0, ty: 0.006, tz: 0, az: 8 + 40 * k, el: 58 + 6 * k, d: 0.085 - 0.012 * k, sx: -50, sy: 8};
  },
  hero: (u) => ({tx: 0, ty: 0.006, tz: 0, az: 34 + 4 * u, el: 46, d: 0.062, sx: -50, sy: 8}),
  balance: (u) => ({tx: mm(-2.2), ty: 0.0075, tz: mm(-7.6), az: 40 + 4 * u, el: 38 + u, d: 0.03, sx: -40, sy: 10}),
  escape: (u) => ({tx: mm(2.4), ty: 0.0052, tz: mm(-6.2), az: 58 + 3 * u, el: 46, d: 0.021, sx: -40, sy: 10}),
  train: (u) => ({tx: mm(0.8), ty: 0.005, tz: mm(-2.4), az: 96 - 4 * u, el: 20 + 1.2 * u, d: 0.042, sx: -40, sy: 8}),
  barrel: (u) => ({tx: mm(-3.0), ty: 0.005, tz: mm(2.2), az: 150 + 4 * u, el: 34, d: 0.026, sx: -40, sy: 10}),
  crown: (u) => ({tx: mm(-12.5), ty: 0.005, tz: mm(9.0), az: 138 + 3 * u, el: 30, d: 0.03, sx: -40, sy: 10}),
};
const VIEWS = SCRIPT.filter((e) => e.cam).map((e) => [e.t, e.cam]);
// a camera move: every parameter eased, the azimuth the short way round, backing off through a wide swing
export const camAt = (t, list = VIEWS) => {
  let i = 0;
  while (i < list.length - 1 && list[i + 1][0] <= t) i++;
  const view = (k, tt) => VIEW_FN[list[k][1]](tt - list[k][0]);
  const cur = view(i, t);
  if (i === 0) return cur;
  const k = ss(list[i][0], list[i][0] + 1.6, t);
  if (k >= 1) return cur;
  return blend(view(i - 1, t), cur, k);
};
function blend(a, b, k, backOff = true) {
  const o = {};
  for (const key in b) o[key] = key === 'az' ? a.az + ((((b.az - a.az + 540) % 360) - 180) * k) : a[key] + (b[key] - a[key]) * k;
  const swing = Math.min(1, Math.abs(((b.az - a.az + 540) % 360) - 180) / 90);
  if (backOff) o.d += Math.max(0, Math.max(a.d, b.d) + 0.02 * swing - o.d) * Math.sin(Math.PI * k);
  return o;
}
export const camName = (t) => {
  const v = VIEWS.filter(([t0]) => t0 <= t).pop()[1];
  return v === 'open' ? 'hero' : v;
};

// ------------------------------------------------------------ the operator's pointer
const REST = [[820, 470], [700, 430], [900, 520], [760, 380]];
export function makeCursor(ui) {
  const EV = SCRIPT.filter((e) => e.t > 0 && e.cam).map((e) => ({t: e.t, spot: ui.spots[e.cam], drag: 0}));
  const WP = [[0, 980, 640]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.16, ...e.spot]);
    WP.push([e.t + 0.24, ...e.spot]);
    WP.push([e.t + 1.6, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);
  return (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const lin = t1 - t0 < 0.2;
    const k = lin ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = lin ? 0 : Math.sin(Math.PI * k) * Math.min(24, len * 0.07);
    let press = false;
    let ring = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + 0.2) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        ring = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0), y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0), press, ring, ringX: rx, ringY: ry};
  };
}

// ------------------------------------------------------------ the overlay's data for a frame
export function makeConsoleFrame(ui, st) {
  const P = (x, y, z) => st.project(mm(x), mm(y), mm(z));
  // live: the page's own state (overlays, cutaway, playback, pause, solo); absent in the film
  return (t, {th, cam, rate, wind, cursor, since, live}) => {
    const solo = live ? live.solo : cam === 'balance' || cam === 'escape';
    const vis = ss(1.1, 1.8, since) * (live && !live.overlays.callouts ? 0 : 1);
    const callouts = [];
    if (!solo && (cam === 'hero' || cam === 'train')) {
      callouts.push(
        {name: 'Balance & hairspring', sub: 'THE TIMEKEEPER \u00b7 \u00b1270\u00b0', at: P(-2.7, 7.4, -8.3), label: [962, 196], w: 150, o: vis},
        {name: 'Escape wheel', sub: '15 TEETH \u00b7 TICKS 6\u00d7 A SECOND', at: P(4.1, 5.2, -5.8), label: [1168, 572], w: 120, o: vis},
        {name: 'Mainspring barrel', sub: 'THE POWER \u00b7 ONE TURN IN 8 H', at: P(-3.3, 4.8, 2.3), label: [306, 704], w: 140, o: vis},
      );
    }
    if (solo) {
      callouts.push(
        {name: 'Escape wheel', sub: '15 TEETH \u00b7 STEPS 12\u00b0 A BEAT', at: P(4.1, 5.2, -5.8), label: [962, 216], w: 130, o: vis},
        {name: 'Pallet fork', sub: 'TWO RUBY JEWELS', at: P(1.1, 5.2, -6.9), label: [306, 604], w: 120, o: vis},
      );
    }
    // leaders from the panels into the movement: the beat rate to the balance, the state panel to the pallets
    const lead = live && !live.overlays.callouts ? 0 : 1;
    callouts.push({name: '', sub: '', at: P(-2.7, 6.9, -8.3), label: [282, 152], w: 0, o: lead});
    callouts.push({name: '', sub: '', at: P(4.1, 5.0, -5.8), label: [1318 - 0.01, 501], w: 0, o: 0.9 * lead * (live && !live.overlays.charts ? 0 : 1)});
    ui.update({
      rate,
      rateK: rate / 6,
      playText: live ? live.playText : '1 / 8 SPEED',
      playK: live ? live.playK : 0.33,
      paused: live ? live.paused : false,
      theta: th,
      beat: th,
      wind,
      reserve: wind,
      cam,
      cut: live ? live.cut : cam === 'barrel' ? 'section' : 'glass',
      overlays: live ? live.overlays : {callouts: 1, charge: 1, arrows: 1, isolate: solo ? 1 : 0, refract: 1, charts: 1},
      callouts,
      cursor,
    });
  };
}

export function makeFilm() {
  return async ({canvas, capture}) => {
    const st = createWatchStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'));
    const cursorAt = makeCursor(ui);
    const frame = makeConsoleFrame(ui, st);
    window.WATCH = st;
    let lastBeat = 0;
    let lastTick = -9;
    return {
      resize,
      render(t) {
        const th = thetaAt(t);
        const cam = camName(t);
        const c = camAt(t);
        const t0 = VIEWS.filter(([a]) => a <= t).pop()[0];
        const since = t - t0;
        // isolate once the camera has closed in, and keep it until the next move has pulled back a little
        const soloOn = (cam === 'balance' || cam === 'escape') && since > 1.25;
        const beat = Math.floor(th);
        if (beat > lastBeat) {
          lastBeat = beat;
          lastTick = t;
        }
        const tick = Math.max(0, 1 - (t - lastTick) / 0.3);
        const cut = cam === 'barrel' && since > 1.1 ? 'section' : 'glass';
        st.setCut(cut, cut === 'section' ? 2.3 : 0);
        st.frame(th, {...c, az: c.az * D2R, el: c.el * D2R}, {solo: soloOn ? 0 : -1, arrows: cam === 'crown' ? 0 : 1, tick, wind: windAt(t)});
        frame(t, {th, cam, rate: RATE, wind: windAt(t), cursor: cursorAt(t), since});
        return {};
      },
    };
  };
}
void CAMS;

export const run = () => runSim(DEFAULTS, makeFilm());
