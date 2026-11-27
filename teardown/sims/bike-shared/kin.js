// Yamaha MT-15 teardown kinematics: one input, th in degrees — the teardown clock. 0° is the fully assembled
// bike, 360° is every exterior part off. The clock unstacks the naked bike in workshop order: the twin-eye cowl
// and mirrors first, then the tank shrouds and tank, the seat unit and tail, bars and radiator, the wheels, the
// USD front end, the exhaust, the swingarm and shock, and finally the sealed 155 cc lump drops from the frame.
// Nothing inside is ever shown: the engine comes out as one lump.
export const E = {wheelbase: 1335, wheelR: 310, weight: 141, power: 18.5, cc: 155};
const mod = (a, m) => ((a % m) + m) % m;
export const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
/** teardown fraction 0..1 from the clock; past 360 it holds at 1 */
export const exOf = (th) => Math.min(1, Math.max(0, th / 360));
/** a part's departure, staggered over the clock: each layer starts at a and eases out over 0.35 of the clock */
export const lay = (p, a) => smoother((p - a) / 0.35);
// workshop order: the layer start for every group, as a fraction of the full teardown
export const STAGES = [
  ['COWL & MIRRORS', 0.02],
  ['SHROUDS & TANK', 0.14],
  ['SEAT & TAIL', 0.28],
  ['BARS & RADIATOR', 0.42],
  ['WHEELS', 0.54],
  ['FRONT END', 0.66],
  ['EXHAUST', 0.78],
  ['SWINGARM', 0.88],
  ['ENGINE', 1.0],
];
export const stageOf = (p) => {
  let s = 0;
  for (let i = 0; i < STAGES.length; i++) if (p >= STAGES[i][1]) s = i;
  return s;
};
export const PART_COUNT = 24;
export const CAMS = ['hero', 'front', 'side', 'rear', 'top'];
export const OVERLAYS = ['callouts', 'charts'];
export const mod720 = (a) => mod(a, 720);
