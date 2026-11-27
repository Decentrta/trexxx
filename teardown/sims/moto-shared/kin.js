// Single-cylinder four-stroke kinematics: the piston from the exact slider-crank, valve lift over the 720° cycle,
// and a chamber pressure model good enough to draw the indicator diagram. Engine space is millimetres: crank axis
// on z, y up, the bore vertical. A 124 cc air-cooled SOHC single (CG125 class): 56.5 bore, 49.5 stroke, 9.2:1.
export const E = {bore: 56.5, r: 24.75, rod: 98, comp: 15, deck: 137.75, cr: 9.2};
export const STROKE = 2 * E.r;
export const FIRE = {1: 0};
export const ORDER = [1];
const mod = (a, m) => ((a % m) + m) % m;

/** the piston pin's distance along the bore axis (crank axis y = 0) and the crank-pin point */
export const piston = (i, th) => {
  const a = (th * Math.PI) / 180;
  const px = E.r * Math.sin(a);
  const py = E.r * Math.cos(a);
  const s = py + Math.sqrt(E.rod * E.rod - px * px);
  return {s, P: [px, py], pin: [0, s]};
};
export const S_TDC = E.r + E.rod;
export const S_BDC = E.rod - E.r;
/** four-stroke phase in degrees after firing TDC: 0-180 power, 180-360 exhaust, 360-540 intake, 540-720 compression */
export const psi = (c, th) => mod(th - FIRE[c], 720);
export const STROKES = ['POWER', 'EXHAUST', 'INTAKE', 'COMPRESSION'];
export const strokeOf = (ps) => STROKES[Math.floor(mod(ps, 720) / 180)];

// valves: lift 0..1 as a smooth bump between opening and closing (degrees after firing TDC)
export const VALVE = {ex: [135, 380], in: [340, 585], lift: 7.5};
const bump = (ps, [a, b]) => {
  const x = mod(ps - a, 720) / (b - a);
  return x >= 0 && x <= 1 ? Math.sin(Math.PI * x) ** 2 : 0;
};
export const liftEx = (ps) => bump(ps, VALVE.ex);
export const liftIn = (ps) => bump(ps, VALVE.in);
/** piston position as a fraction of the stroke from TDC (0 at TDC, 1 at BDC), at phase ps */
export const pistonFrac = (ps) => {
  const a = (ps * Math.PI) / 180;
  const sp = E.r * Math.cos(a) + Math.sqrt(E.rod * E.rod - (E.r * Math.sin(a)) ** 2);
  return (S_TDC - sp) / STROKE;
};
/** cylinder volume in units of the clearance volume (1 at TDC, cr at BDC) */
export const volume = (ps) => 1 + (E.cr - 1) * pistonFrac(ps);
/** chamber pressure in bar: a polytropic compression, a fast burn just after TDC, a polytropic expansion */
export const pressure = (ps) => {
  ps = mod(ps, 720);
  const V = volume(ps);
  if (ps >= 360 && ps < 540) return 0.9;
  if (ps >= 180 && ps < 360) return 1.1 + 0.4 * Math.max(0, 1 - (ps - 180) / 40);
  if (ps >= 540) return Math.max(0.9, 0.95 * Math.pow(E.cr / V, 1.32));
  // power: the burn rises over the first 10 degrees, then the gas expands
  const comp = 0.95 * Math.pow(E.cr / V, 1.32);
  const burn = 54 * Math.pow(1 / V, 1.28);
  const k = Math.min(1, ps / 10);
  return Math.max(1.1, comp + (burn - comp) * (k * k * (3 - 2 * k)));
};
/** the charge colour key: 0 air & fuel, 1 compressed, 2 combustion, 3 exhaust */
export const chargeOf = (ps) => {
  ps = mod(ps, 720);
  if (ps < 60) return 2;
  if (ps < 360) return 3;
  if (ps < 540) return 0;
  return 1;
};

// the cam chain: 15 teeth on the crank, 30 on the cam, half crank speed
export const CHAIN = {crankT: 15, camT: 30, pitch: 6.35};
