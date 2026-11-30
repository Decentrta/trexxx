// Single · Four-Stroke, the explorer film: the engine (engine.js) on the pale studio (stage.js) under the overlay
// (console.js). The crank runs at engine speed × playback (1/20: 700 rpm turns 210° a second on screen). The
// operator closes on the barrel, looks into the valvetrain, walks the profile, opens the throttle, then the front
// and hero views. A pure function of t.
import {runSim} from '../kit/runtime.js';
import {CAMS, createConsole, RPM_MAX} from './console.js';
import {psi} from './kin.js';
import {createMotoStage} from './stage.js';

export const SCRIPT = [
  {t: 0, cam: 'open'},
  {t: 3.5, cam: 'cyl'},
  {t: 6.9, cam: 'head'},
  {t: 9.7, cam: 'side'},
  {t: 12.1, rpm: [700, 2400, 1.4]},
  {t: 14.7, cam: 'front'},
  {t: 17.3, cam: 'hero'},
];
export const DURATION = 24;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'single', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const mm = (v) => v * 0.001;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const PLAY = 20; // playback divider: 1/20 speed

// ------------------------------------------------------------ engine speed and the crank angle
const RPM_EV = SCRIPT.find((e) => e.rpm);
export const rpmAt = (t) => RPM_EV.rpm[0] + (RPM_EV.rpm[1] - RPM_EV.rpm[0]) * ss(RPM_EV.t, RPM_EV.t + RPM_EV.rpm[2], t);
const DT = 1 / 240;
const TH = [];
{
  let th = 12;
  for (let t = 0; t <= DURATION + 1; t += DT) {
    TH.push(th);
    th += ((rpmAt(t + DT / 2) / 60) * 360 * DT) / PLAY;
  }
}
export const thetaAt = (t) => {
  const u = Math.max(0, Math.min(TH.length - 2, t / DT));
  const i = Math.floor(u);
  return TH[i] + (TH[i + 1] - TH[i]) * (u - i);
};
export const trackAt = () => 1;

// ------------------------------------------------------------ views, each a function of u (seconds since it came on)
export const VIEW_FN = {
  // the opening: a quarter turn round the whole engine, easing in and out, pushing in a little
  open: (u) => {
    const k = smoother(u / 4.1);
    return {tx: 0, ty: 0.055, tz: 0, az: 4 + 54 * k, el: 16 + 8 * k, d: 2.0 - 0.25 * k, sx: -50, sy: 8};
  },
  hero: (u) => ({tx: 0, ty: 0.055, tz: 0, az: 46 + 5 * u, el: 24, d: 1.75, sx: -50, sy: 8}),
  cyl: (u) => ({tx: 0, ty: 0.115, tz: 0, az: 24 + 5 * u, el: 8 + 1.2 * u, d: 0.78, sx: -40, sy: 10}),
  head: (u) => ({tx: 0, ty: 0.185, tz: 0, az: -12 + 4 * u, el: 52, d: 0.95, sx: -40, sy: -30}),
  side: (u) => ({tx: 0, ty: 0.05, tz: 0, az: 96 - 5 * u, el: 10 + 1.5 * u, d: 1.65, sx: -40, sy: 8}),
  front: (u) => ({tx: 0, ty: 0.08, tz: 0, az: 2 + 4 * u, el: 12 + 2 * u, d: 1.5, sx: -40, sy: 10}),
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
  if (backOff) o.d += Math.max(0, Math.max(a.d, b.d) + 0.6 * swing - o.d) * Math.sin(Math.PI * k);
  return o;
}
export const camName = (t) => {
  const v = VIEWS.filter(([t0]) => t0 <= t).pop()[1];
  return v === 'open' ? 'hero' : v;
};

// ------------------------------------------------------------ the operator's pointer
const REST = [[820, 470], [700, 430], [900, 520], [760, 380]];
export function makeCursor(ui) {
  const EV = SCRIPT.filter((e) => e.t > 0).map((e) => {
    if (e.rpm) return {t: e.t, spot: ui.speedKnob(e.rpm[0] / RPM_MAX), to: ui.speedKnob(e.rpm[1] / RPM_MAX), drag: e.rpm[2]};
    return {t: e.t, spot: ui.spots[e.cam], drag: 0};
  });
  const WP = [[0, 980, 640]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.16, ...e.spot]);
    if (e.drag) {
      for (let k = 0; k <= 12; k++) {
        const tt = e.t + (k / 12) * e.drag;
        WP.push([tt + 0.02, ...ui.speedKnob(rpmAt(tt) / RPM_MAX)]);
      }
      WP.push([e.t + e.drag + 0.3, ...e.to]);
    } else WP.push([e.t + 0.24, ...e.spot]);
    WP.push([e.t + e.drag + 1.6, ...REST[i % REST.length]]);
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
      if (t >= e.t - 0.07 && t < e.t + Math.max(0.09, e.drag + 0.1)) press = true;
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
  return (t, {th, cam, rpm, cursor, since, live}) => {
    const solo = live ? live.solo : cam === 'cyl';
    const vis = ss(1.1, 1.8, since) * (live && !live.overlays.callouts ? 0 : 1);
    const callouts = [];
    if (!solo && (cam === 'hero' || cam === 'side')) {
      callouts.push(
        {name: 'Cam chain', sub: '15 : 30 · HALF CRANK SPEED', at: P(0, 100, CHAINZ), label: [962, 196], w: 130, o: vis},
        {name: 'Ignition rotor', sub: 'TIMES THE SPARK', at: P(0, 0, -68), label: [1168, 572], w: 124, o: vis},
        {name: 'Carburettor bell', sub: 'THE INTAKE', at: P(0, 156, -84), label: [306, 704], w: 128, o: vis},
      );
    }
    if (solo) {
      callouts.push({name: 'Camshaft', sub: 'HALF CRANK SPEED', at: P(0, DECKC + 69, 0), label: [720, 226], w: 120, o: vis});
    }
    // leaders from the panels into the engine: the rev counter to the crank, the indicator panel to the bore
    const lead = live && !live.overlays.callouts ? 0 : 1;
    callouts.push({name: '', sub: '', at: P(0, 0, 60), label: [282, 152], w: 0, o: lead});
    callouts.push({name: '', sub: '', at: P(0, DECKC - 40, 0), label: [1318 - 0.01, 501], w: 0, o: 0.9 * lead * (live && !live.overlays.charts ? 0 : 1)});
    const ps = psi(1, th);
    ui.update({
      rpm,
      rpmK: rpm / RPM_MAX,
      playText: live ? live.playText : '1 / 20 SPEED',
      playK: live ? live.playK : 0.33,
      paused: live ? live.paused : false,
      theta: th,
      psi: ps,
      cam,
      cut: live ? live.cut : 'glass',
      overlays: live ? live.overlays : {callouts: 1, charge: 1, arrows: 1, isolate: solo ? 1 : 0, refract: 1, charts: 1},
      callouts,
      cursor,
    });
  };
}
const CHAINZ = 78;
const DECKC = 137.75;

export function makeFilm() {
  return async ({canvas, capture}) => {
    const st = createMotoStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'));
    const cursorAt = makeCursor(ui);
    const frame = makeConsoleFrame(ui, st);
    window.MOTO = st;
    return {
      resize,
      render(t) {
        const th = thetaAt(t);
        const cam = camName(t);
        const c = camAt(t);
        const t0 = VIEWS.filter(([a]) => a <= t).pop()[0];
        // isolate once the camera has closed in, and keep it until the next move has pulled back a little
        const vi = VIEWS.findIndex(([a]) => a === t0);
        const soloOn = (cam === 'cyl' && t - t0 > 1.25) || (vi > 0 && VIEWS[vi - 1][1] === 'cyl' && t - t0 < 0.6);
        st.frame(th, {...c, az: c.az * D2R, el: c.el * D2R}, {solo: soloOn ? 0 : -1});
        frame(t, {th, cam, rpm: rpmAt(t), cursor: cursorAt(t), since: t - t0});
        return {};
      },
    };
  };
}
void CAMS;

export const run = () => runSim(DEFAULTS, makeFilm());
