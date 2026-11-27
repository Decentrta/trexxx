// Supersport teardown kinematics: one input, th in degrees — the teardown clock. 0° is the fully assembled bike,
// 360° is every exterior part off. The clock unstacks the bike in workshop order: fairings first, then the tank,
// seat unit, windscreen and mirrors, the wheels, the front end, the exhaust, the swingarm and shock, and finally
// the sealed engine drops from the frame. Nothing inside is ever shown: the powertrain comes out as one lump.
export const E = {wheelbase: 1410, wheelR: 310, weight: 199, power: 205, cc: 999};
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
  ['FAIRINGS', 0.02],
  ['TANK & SEAT', 0.2],
  ['SCREEN & BARS', 0.38],
  ['WHEELS', 0.54],
  ['FRONT END', 0.68],
  ['EXHAUST', 0.8],
  ['SWINGARM', 0.9],
  ['ENGINE', 1.02],
];
export const stageOf = (p) => {
  let s = 0;
  for (let i = 0; i < STAGES.length; i++) if (p >= STAGES[i][1]) s = i;
  return s;
};
export const PART_COUNT = 26;
export const CAMS = ['hero', 'front', 'side', 'rear', 'top'];
export const OVERLAYS = ['callouts', 'charts'];
export const mod720 = (a) => mod(a, 720);
