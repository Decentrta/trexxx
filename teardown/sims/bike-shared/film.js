// Supersport 1000, the explorer film: the bike (engine.js) on the pale studio (stage.js) under the overlay
// (console.js). The teardown clock runs the whole film: the operator walks the assembled bike, then the parts come
// off in workshop order — fairings, tank and seat, screen and bars, wheels, the front end, the exhaust, the
// swingarm, and the sealed engine last — each stage held long enough to name what left. A pure function of t.
import {runSim} from '../kit/runtime.js';
import {CAMS, createConsole} from './console.js';
import {createBikeStage} from './stage.js';

export const SCRIPT = [
  {t: 0, cam: 'hero'},
  {t: 3.2, cam: 'side'},
  {t: 5.8, cam: 'front', ex: 0.16},
  {t: 9.2, cam: 'side', ex: 0.34},
  {t: 12.4, cam: 'rear', ex: 0.58},
  {t: 15.6, cam: 'hero', ex: 0.76},
  {t: 18.8, cam: 'top', ex: 1.08},
];
export const DURATION = 24;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'bike', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const mm = (v) => v * 0.001;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ the teardown clock
const EX_EV = SCRIPT.filter((e) => e.ex !== undefined);
const exHold = 1.12;
export const exAt = (t) => {
  // piecewise: before the first event nothing has left; between events the clock eases to that stage's target
  let v = 0;
  let prev = {t: 0, ex: 0};
  for (const e of EX_EV) {
    if (t >= e.t) v = prev.ex + (e.ex - prev.ex) * ss(prev.t + 0.6, e.t, t);
    prev = e;
  }
  return v;
};
export const thetaAt = (t) => exAt(t) * 360;
export const trackAt = () => 1;

// ------------------------------------------------------------ views, each a function of u (seconds since it came on)
export const VIEW_FN = {
  hero: (u) => ({tx: 0, ty: 0.55, tz: 0, az: 38 + 5 * u, el: 14 + 1.5 * u, d: 3.1, sx: -50, sy: 8}),
  side: (u) => ({tx: 0, ty: 0.55, tz: 0, az: 96 - 4 * u, el: 8 + u, d: 2.9, sx: -40, sy: 8}),
  front: (u) => ({tx: 0, ty: 0.55, tz: 0.25, az: 10 + 3 * u, el: 10 + 1.5 * u, d: 2.6, sx: -40, sy: 10}),
  rear: (u) => ({tx: 0, ty: 0.55, tz: -0.2, az: 170 + 3 * u, el: 12 + 1.5 * u, d: 2.7, sx: -40, sy: 10}),
  top: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 34 + 4 * u, el: 58, d: 3.4, sx: -50, sy: 8}),
};
const VIEWS = SCRIPT.filter((e) => e.cam).map((e) => [e.t, e.cam]);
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
  if (backOff) o.d += Math.max(0, Math.max(a.d, b.d) + 0.7 * swing - o.d) * Math.sin(Math.PI * k);
  return o;
}
export const camName = (t) => {
  const v = VIEWS.filter(([t0]) => t0 <= t).pop()[1];
  return v;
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
const mm3 = (x, y, z) => [mm(x), mm(y), mm(z)];
export function makeConsoleFrame(ui, st) {
  const P = (x, y, z) => st.project(...mm3(x, y, z));
  // live: the page's own state; absent in the film
  return (t, {th, cam, cursor, since, live}) => {
    const vis = ss(1.1, 1.8, since) * (live && !live.overlays.callouts ? 0 : 1);
    const p = th / 360;
    const callouts = [];
    // one callout set per teardown stage: the part group leaving right now
    const sets = [
      [0.02, [['Nose fairing', 'TWIN LED EYES', [0, 900, 700], [962, 196], 130], ['Side fairing', 'PUSH-PIN MOUNTED', [158, 700, 200], [1168, 470], 130], ['Belly pan', 'ONE PIECE', [0, 280, 250], [306, 704], 120]]],
      [0.2, [['Fuel tank', '15.5 L STEEL SHELL', [0, 1050, 110], [962, 196], 120], ['Seat unit', 'QUICK RELEASE', [0, 950, -300], [1168, 572], 120]]],
      [0.38, [['Windscreen', 'TOOL-FREE MOUNTS', [0, 1160, 560], [962, 196], 130], ['Handlebars', 'CLIP-ONS', [0, 1060, 330], [306, 404], 110]]],
      [0.54, [['Front wheel', '120/70 ZR17 \u00b7 5 SPOKES', [0, 310, 705], [306, 404], 150], ['Rear wheel', '190/55 ZR17', [0, 310, -705], [1168, 572], 130]]],
      [0.68, [['USD forks', '\u00d843 MM \u00b7 FULLY ADJUSTABLE', [0, 740, 560], [962, 196], 160], ['Twin discs', '310 MM \u00b7 RADIAL CALIPERS', [95, 310, 640], [1168, 470], 160]]],
      [0.8, [['4-2-1 exhaust', 'STAINLESS \u00b7 430 MM CAN', [135, 520, -640], [306, 404], 140], ['Chain drive', '530 PITCH \u00b7 16/43', [92, 380, -400], [1168, 572], 130]]],
      [0.9, [['Swingarm', 'ALLOY \u00b7 BRACED', [0, 530, -280], [306, 404], 130], ['Rear shock', 'LINKAGE MOUNTED', [0, 700, -380], [1168, 196], 130]]],
      [1.02, [['Engine', 'SEALED 999 CC INLINE-FOUR', [0, 500, 40], [962, 470], 170]]],
    ];
    let chosen = sets[0][1];
    for (const [a, set] of sets) if (p >= a) chosen = set;
    for (const [name, sub, at, label, w] of chosen) {
      const pt = P(...at);
      if (pt) callouts.push({name, sub, at: pt, label, w, o: vis});
    }
    const lead = live && !live.overlays.callouts ? 0 : 1;
    callouts.push({name: '', sub: '', at: P(0, 1010, 110), label: [282, 152], w: 0, o: lead});
    ui.update({
      th,
      playText: live ? live.playText : 'FILM',
      playK: live ? live.playK : 0.4,
      paused: live ? live.paused : false,
      cam,
      overlays: live ? live.overlays : {callouts: 1, charts: 1},
      callouts,
      cursor,
    });
  };
}

export function makeFilm() {
  return async ({canvas, capture}) => {
    const st = createBikeStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'));
    const cursorAt = makeCursor(ui);
    const frame = makeConsoleFrame(ui, st);
    window.BIKE = st;
    return {
      resize,
      render(t) {
        const th = thetaAt(t);
        const cam = camName(t);
        const c = camAt(t);
        const t0 = VIEWS.filter(([a]) => a <= t).pop()[0];
        st.frame(th, {...c, az: c.az * D2R, el: c.el * D2R}, {});
        frame(t, {th, cam, cursor: cursorAt(t), since: t - t0});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
void CAMS;
