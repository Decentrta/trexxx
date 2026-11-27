// Mechanical-watch kinematics: one input, the fourth wheel's angle in degrees (the small-seconds hand;
// 6° a second in real time), and everything else falls out of the gear train and the escapement. The mainspring
// barrel pushes the train; the escapement cuts that flow into beats; the balance decides how long a beat is.
// Movement space is millimetres, seen from the bridge side: x right, z down the page, y up out of the movement.
export const W = {
  bph: 21600, // beats per hour: 6 beats a second, the balance swinging 3 full times a second
  amp: 270, // balance amplitude, degrees each side of rest
  lift: 52, // pallet jewel drop, degrees of lever rock each way
  teeth: { barrel: 80, cPin: 10, center: 60, tPin: 8, third: 64, fPin: 8, fourth: 84, ePin: 7, escape: 15 },
};
// gear ratios along the train: barrel → centre → third → fourth → escape
export const R = { barrel: 8, third: 8, center: 7.5, escape: 12 }; // centre = barrel/8? see below
//  escape turns R.escape × the fourth wheel; the fourth turns R.third... the names read along the drive
export const GEAR = [
  ['BARREL', W.teeth.barrel, 1 / 8],
  ['CENTRE', W.teeth.center, 1 / 60],
  ['THIRD', W.teeth.third, 1 / 8 / 7.5],
  ['FOURTH', W.teeth.fourth, 1],
  ['ESCAPE', W.teeth.escape, 12],
];
const mod = (a, m) => ((a % m) + m) % m;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};

/** the fourth wheel angle IS the input th (degrees); the hands and train all derive from it */
export const fourthA = (th) => th;
export const thirdA = (th) => th / 8;
export const centerA = (th) => th / 60;
export const barrelA = (th) => th / 480;

// the escapement: escapeRaw advances 12° per beat (a 15-tooth wheel steps half a tooth pitch each beat).
// beats = th exactly (12 × th ÷ 12), so th doubles as the beat counter: th = 6 → six beats have passed.
export const beatsOf = (th) => th;
/** the escape wheel: it snaps forward during the first quarter of each beat, then sits locked on the pallets */
export const escapeA = (th) => {
  const raw = 12 * th;
  const beat = Math.floor(raw / 12);
  const p = mod(raw, 12) / 12;
  return (beat + smoother(p / 0.28)) * 12;
};
/** the balance: a 270° swing each way, one full oscillation every two beats — the sinusoid that times everything */
export const balanceA = (th) => W.amp * Math.sin(Math.PI * th);
/** the pallet fork: rocks with the balance as it passes through the line of centres, one flip per beat */
export const palletA = (th) => {
  const flip = Math.cos(Math.PI * th);
  return W.lift * 0.28 * Math.max(-1, Math.min(1, flip * 2.6));
};
/** the crown and stem: turning the crown winds the mainspring through the crown and ratchet wheels */
export const crownA = (wind) => wind * 3 * 360;
