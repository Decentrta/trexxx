'use strict';
// THE 4:17 TRAIN — episode configs. 24s each. Days 2-5 follow the Director's Blueprint exactly.
// timer: [[t, seconds]] interpolated. rules: appear at t. char kfs: [t, poseName, overrides].
const DAYS = [];

// ── DAY 1 ──────────────────────────────────────────────
DAYS.push({
  num: 1, title: 'DAY 1', ep: 'THE 4:17 TRAIN',
  timer: [[0, 257], [20, 1]],
  bed: { rumble: 0.55, tick: 0.35, drone: 0.2 },
  cues: [[6, 'creak'], [15.5, 'whisper']],
  rules: [
    { t: 5, txt: '1. THE TRAIN TAKES NO TICKETS.' },
    { t: 10, txt: '2. THE CONDUCTOR COLLECTS FARE.' },
    { t: 15, txt: '3. NEVER LOOK OUT THE WINDOW.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [10.2, 'idle'], [15.2, 'lookR', { headTurn: 1 }], [17, 'idle']] },
    conductor: { x: 480, visible: [[0, 0], [4, 0], [6, 1]], kfs: [[0, 'idle'], [11, 'idle'], [12, 'collect'], [16.5, 'pointDoor'], [20, 'pointDoor']] },
  },
  fx: [[0, 3.5, 'title'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'TRUST THE CONDUCTOR', b: 'HIDE BY THE SEATS' },
});

// ── DAY 2 — THE VOICE (blueprint) ─────────────────────
DAYS.push({
  num: 2, title: 'DAY 2', ep: 'THE VOICE',
  timer: [[0, 252], [20, 1]],
  bed: { rumble: 0.55, tick: 0.35, drone: 0.2 },
  cues: [[5.2, 'whisper'], [15, 'strike'], [20.5, 'whisper']],
  rules: [
    { t: 5, txt: '1. A VOICE IS NEVER A PERSON.' },
    { t: 10, txt: '2. ONE VOICE MEANS MANY.' },
    { t: 15, txt: '3. NOISE IS A WEAPON.' },
  ],
  chars: {
    survivor: { x: 250, y: 1085, kfs: [[0, 'idle'], [10.2, 'weapon'], [14.8, 'strike'], [16.5, 'weapon'], [20, 'weapon']] },
    conductor: { x: 480, visible: [[0, 1]], kfs: [
      [0, 'idle'], [5.5, 'pointHover'], [7.5, 'pointHover'], [9, 'pointDoor'], [16.8, 'pointDoor'], [18, 'nod'] ] },
  },
  fx: [[0, 3.5, 'title'], [15, 0.5, 'shake', { amp: 10 }], [15, 0.3, 'sparks'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'OPEN THE DOOR', b: 'SEAL THE CAR' },
});

// ── DAY 3 — THE RULES LIE (blueprint) ─────────────────
DAYS.push({
  num: 3, title: 'DAY 3', ep: 'THE RULES LIE',
  timer: [[0, 390], [20, 0]],
  bed: { rumble: 0.5, tick: 0.55, drone: 0.35 },
  cues: [[10.2, 'whisper'], [15, 'glass'], [20.3, 'boomSoft']],
  conductorInvisible: true,
  rules: [
    { t: 5, txt: '1. RULES CAN LIE.' },
    { t: 10, txt: '2. THE TIMER IS NOT REAL.' },
    { t: 15, txt: '3. THE TUNNEL IS THE ONLY WAY OUT.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [
      [0, 'idle'], [5.5, 'stepF', { x: 210 }], [8, 'idle', { x: 210 }],
      [10.2, 'shock', { x: 210 }], [14.8, 'smashDown', { x: 210 }], [16, 'shock', { x: 210 }], [20, 'idle', { x: 210 }] ] },
    conductor: { x: 480, visible: [[0, 0]], kfs: [[0, 'idle']] },
  },
  fx: [[0, 3.5, 'title'], [10, 5, 'glitch', { amp: 1 }], [15, 0.3, 'sparks'], [15, 0.4, 'shake', { amp: 8 }],
    [15, 24, 'timerBroken'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'RUN THROUGH', b: 'WAIT FOR THE TRAIN' },
});

// ── DAY 4 — THE TUNNEL (blueprint) ────────────────────
DAYS.push({
  num: 4, title: 'DAY 4', ep: 'THE TUNNEL',
  timer: [[0, 600], [20, 1]],
  bed: { rumble: 0.75, tick: 0.25, drone: 0.3 },
  cues: [[15, 'mech'], [16.2, 'whisper']],
  rules: [
    { t: 5, txt: '1. THE CONDUCTOR WAS NEVER HUMAN.' },
    { t: 10, txt: '2. TIME IS THE ONLY CURRENCY.' },
    { t: 15, txt: '3. THE EXIT IS ANOTHER TRAIN.' },
  ],
  chars: {
    survivor: { x: 260, y: 1085, kfs: [[0, 'idle'], [10.2, 'reach'], [14, 'reach'], [15.3, 'idle'], [16, 'lookR', { headTurn: 1 }], [20, 'lookR', { headTurn: 1 }]] },
    conductor: { x: 455, visible: [[0, 1], [15, 1], [17, 0]], kfs: [[0, 'idle'], [5.5, 'pointAt'], [10.2, 'reachBack'], [14, 'reachBack'], [15, 'idle']] },
  },
  fx: [[0, 3.5, 'title'], [15, 1.6, 'shake', { amp: 6 }], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'BOARD THE TRAIN', b: 'BLOW THE TUNNEL' },
});

// ── DAY 5 — FINALE: 24 HOURS (blueprint) ──────────────
DAYS.push({
  num: 5, title: 'DAY 5', ep: 'FINALE: 24 HOURS',
  timer: [[0, 86394], [20, 0]],
  bed: { rumble: 0.6, tick: 0.7, drone: 0.5, bedCut: [[15, 1], [15.05, 0]], heartbeat: [[15.5, 0.4]] },
  cues: [[5.2, 'creak'], [15, 'explosion']],
  rules: [
    { t: 5, txt: '1. YOU ARE THE CONDUCTOR.' },
    { t: 10, txt: '2. THIS HAS HAPPENED 99 TIMES.' },
    { t: 15, txt: '3. END THE LOOP.' },
  ],
  chars: {
    survivor: { x: 300, y: 1085, kfs: [[0, 'idle'], [5.4, 'stumble'], [7.2, 'idle'], [10.2, 'idle'], [14.8, 'push'], [15.2, 'push'], [17.5, 'push'], [20, 'push']] },
    conductor: { x: 470, visible: [[0, 1], [16.8, 1], [19.5, 0]], kfs: [[0, 'idle'], [5.3, 'unmask'], [8.5, 'unmask'], [10.2, 'pointDoor'], [12.8, 'pointAt'], [15.3, 'idle']] },
  },
  fx: [[0, 3.5, 'title'], [15, 1.2, 'flash'], [15, 2, 'shake', { amp: 14 }], [16.8, 2.8, 'dust'],
    [15.5, 24, 'bright'], [15, 24, 'timerBroken'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'FOLLOW FOR SEASON 2', b: 'DAY 100: NO RULES' },
});

// ── DAY 6 — THE RESET ─────────────────────────────────
DAYS.push({
  num: 6, title: 'DAY 6', ep: 'THE RESET',
  timer: [[0, 257], [20, 1]],
  bed: { rumble: 0.55, tick: 0.5, drone: 0.25 },
  cues: [[1, 'boomSoft'], [10, 'whisper'], [15, 'mech']],
  rules: [
    { t: 5, txt: '1. THE LOOP NEVER ENDS.' },
    { t: 10, txt: '2. MEMORY IS CONTRABAND.' },
    { t: 15, txt: '3. FORGET, OR IT COSTS YOU.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [5.5, 'shock'], [10.2, 'shock'], [14.8, 'brace'], [20, 'idle']] },
    conductor: { x: 470, visible: [[0, 1]], kfs: [[0, 'idle'], [10.4, 'collect'], [15.2, 'pointAt'], [20, 'pointAt']] },
  },
  fx: [[0, 3.5, 'title'], [18, 1, 'flash'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'DRINK THE WATER', b: 'KEEP THE MEMORY' },
});

// ── DAY 7 — THE 99 ────────────────────────────────────
DAYS.push({
  num: 7, title: 'DAY 7', ep: 'THE 99',
  timer: [[0, 612], [20, 1]],
  bed: { rumble: 0.5, tick: 0.3, drone: 0.4 },
  cues: [[5, 'whisper'], [9, 'whisper'], [13, 'whisper'], [17.5, 'whisper']],
  rules: [
    { t: 5, txt: '1. YOU RIDE WITH 99 OTHERS.' },
    { t: 10, txt: '2. THEY CHOSE TO STAY.' },
    { t: 15, txt: '3. SOME STILL REMEMBER.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [5.5, 'stepF', { x: 200 }], [10, 'lookL', { x: 200 }], [12, 'stepF', { x: 130 }], [15, 'idle', { x: 130 }], [19, 'shock', { x: 130 }]] },
    conductor: { x: 470, visible: [[0, 1]], kfs: [[0, 'idle'], [15.5, 'collect'], [20, 'collect']] },
  },
  ghosts: [[0, 0], [5, 0], [8, 0.9], [20, 0.9]],
  fx: [[0, 3.5, 'title'], [8, 2.5, 'ghostStrobe'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'WAKE THEM', b: 'LET THEM SLEEP' },
});

// ── DAY 8 — THE WATCH ─────────────────────────────────
DAYS.push({
  num: 8, title: 'DAY 8', ep: 'THE WATCH',
  timer: [[0, 300], [20, 1]],
  bed: { rumble: 0.45, tick: 0.95, drone: 0.25 },
  cues: [[5.4, 'creak'], [12, 'strike'], [18, 'whisper']],
  rules: [
    { t: 5, txt: '1. TIME IS THE ONLY CURRENCY.' },
    { t: 10, txt: '2. THE FARE IS ALWAYS YOURS.' },
    { t: 15, txt: '3. A GIFT IS A DEBT.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [10.3, 'reach'], [13.2, 'reach'], [16, 'raiseWatch'], [20, 'raiseWatch']] },
    conductor: { x: 460, visible: [[0, 1]], kfs: [[0, 'idle'], [5.5, 'reachBack'], [13.2, 'reachBack'], [15.5, 'giveCore'], [20, 'idle']] },
  },
  watch: [[15, 1], [20, 1]],
  fx: [[0, 3.5, 'title'], [12, 0.4, 'sparks'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'TAKE THE WATCH', b: 'PAY ANOTHER WAY' },
});

// ── DAY 9 — THE OTHER TRAIN ───────────────────────────
DAYS.push({
  num: 9, title: 'DAY 9', ep: 'THE OTHER TRAIN',
  timer: [[0, 426], [20, 1]],
  bed: { rumble: 0.65, tick: 0.3, drone: 0.4 },
  cues: [[8, 'strike'], [12.5, 'whisper'], [19, 'boomSoft']],
  otherTrain: [[0, 0], [6, 1], [20, 1]],
  rules: [
    { t: 5, txt: '1. YOUR WINDOW REFLECTS NOTHING.' },
    { t: 10, txt: '2. THE OTHER TRAIN IS ALSO YOU.' },
    { t: 15, txt: '3. ONLY ONE REACHES THE STATION.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [7, 'reach'], [9, 'reachPress'], [11, 'reachPress'], [14.5, 'idle'], [17, 'shock'], [20, 'shock']] },
    conductor: { x: 470, visible: [[0, 1]], kfs: [[0, 'idle'], [15.2, 'pointDoor'], [20, 'pointDoor']] },
  },
  fx: [[0, 3.5, 'title'], [6, 0.6, 'flash'], [19, 0.8, 'flash'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'WAVE TO YOURSELF', b: 'COVER THE WINDOW' },
});

// ── DAY 10 — THE TUNNEL LIGHTS ────────────────────────
DAYS.push({
  num: 10, title: 'DAY 10', ep: 'THE TUNNEL LIGHTS',
  timer: [[0, 540], [20, 1]],
  bed: { rumble: 1.0, tick: 0.6, drone: 0.5 },
  cues: [[5, 'screech'], [10, 'screech'], [15, 'screech']],
  strobe: [[4.5, 1], [8, 1], [9.5, 1], [14.5, 1]],
  rules: [
    { t: 5, txt: '1. THE LIGHTS COUNT DOWN TOO.' },
    { t: 10, txt: '2. EACH DARK TUNNEL TAKES A DAY.' },
    { t: 15, txt: '3. NINE TUNNELS REMAIN.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [5.4, 'brace'], [10.4, 'brace'], [15.2, 'brace'], [19, 'cover'], [20, 'cover']] },
    conductor: { x: 470, visible: [[0, 1]], kfs: [[0, 'idle'], [15.5, 'pointDoor'], [20, 'pointDoor']] },
  },
  fx: [[0, 3.5, 'title'], [4.5, 18, 'strobe'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'PULL THE BRAKE', b: 'SHUT YOUR EYES' },
});

// ── DAY 11 — THE CAPTAIN ──────────────────────────────
DAYS.push({
  num: 11, title: 'DAY 11', ep: 'THE CAPTAIN',
  timer: [[0, 480], [20, 1]],
  bed: { rumble: 0.55, tick: 0.4, drone: 0.6 },
  cues: [[6, 'boomSoft'], [11, 'mech'], [16, 'creak']],
  rules: [
    { t: 5, txt: '1. THE CONDUCTOR HAS A CONDUCTOR.' },
    { t: 10, txt: '2. RULES ARE WRITTEN UPSTAIRS.' },
    { t: 15, txt: '3. NOBODY HAS SEEN THE DRIVER.' },
  ],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [7, 'lookR', { headTurn: 1 }], [12, 'shock'], [17, 'brace'], [20, 'brace']] },
    conductor: { x: 475, visible: [[0, 1]], kfs: [[0, 'idle'], [8, 'cower'], [15.5, 'cower'], [20, 'cower']] },
    captain: { x: 430, visible: [[0, 0], [5, 0], [7, 1]], kfs: [[0, 'idle'], [11.2, 'pointAt'], [20, 'pointAt']] },
  },
  fx: [[0, 3.5, 'title'], [7, 1, 'flash'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'FOLLOW THE CAPTAIN', b: 'STAY LOW' },
});

// ── DAY 12 — THE MAP ──────────────────────────────────
DAYS.push({
  num: 12, title: 'DAY 12', ep: 'THE MAP',
  timer: [[0, 402], [20, 1]],
  bed: { rumble: 0.55, tick: 0.35, drone: 0.35 },
  cues: [[6.5, 'strike'], [14, 'whisper'], [18.5, 'mech']],
  rules: [
    { t: 5, txt: '1. THE TRACK IS A CIRCLE.' },
    { t: 10, txt: '2. EVERY EXIT LOOPS BACK.' },
    { t: 15, txt: '3. THE STATION IS A RUMOR.' },
  ],
  map: [[0, 0], [6, 1], [20, 1]],
  chars: {
    survivor: { x: 285, y: 1085, kfs: [[0, 'idle'], [6.3, 'trace'], [10, 'trace'], [13, 'shock'], [15.4, 'shock'], [18.5, 'push'], [20, 'push']] },
    conductor: { x: 470, visible: [[0, 1]], kfs: [[0, 'idle'], [10.4, 'node'], [20, 'node']] },
  },
  fx: [[0, 3.5, 'title'], [18.5, 1.2, 'shake', { amp: 8 }], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'TEAR THE MAP', b: 'TRACE THE LOOP' },
});

// ── DAY 13 — THE RIVAL ────────────────────────────────
DAYS.push({
  num: 13, title: 'DAY 13', ep: 'THE RIVAL',
  timer: [[0, 330], [20, 1]],
  bed: { rumble: 0.6, tick: 0.45, drone: 0.5 },
  cues: [[5.2, 'whisper'], [10, 'strike'], [15, 'strike'], [19, 'heartbeatCue']],
  rules: [
    { t: 5, txt: '1. THE TRAIN BREEDS COPIES.' },
    { t: 10, txt: '2. ONLY ONE OF YOU IS REAL.' },
    { t: 15, txt: '3. REAL IS WHAT SURVIVES.' },
  ],
  chars: {
    survivor: { x: 250, y: 1085, kfs: [[0, 'idle'], [5.5, 'shock'], [9.8, 'pointAt'], [14.8, 'strike'], [17, 'weapon'], [20, 'weapon']] },
    rival: { x: 430, visible: [[0, 0], [4, 0], [5, 1]], kfs: [[0, 'idle'], [10.3, 'pointAt'], [14.8, 'strike'], [17, 'weapon'], [20, 'weapon']] },
    conductor: { x: 555, visible: [[0, 1]], kfs: [[0, 'idle'], [16, 'pointDoor'], [20, 'pointDoor']] },
  },
  fx: [[0, 3.5, 'title'], [10, 0.4, 'shake', { amp: 8 }], [15, 0.4, 'shake', { amp: 10 }], [19, 3, 'heartbeatFx'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'FIGHT', b: 'SWAP SEATS' },
});

// ── DAY 14 — THE LAST TRAIN ───────────────────────────
DAYS.push({
  num: 14, title: 'DAY 14', ep: 'THE LAST TRAIN',
  timer: [[0, 120], [20, 1]],
  bed: { rumble: 0.3, tick: 0.2, drone: 0.3, bedCut: [[14, 1], [14.1, 0]] },
  cues: [[4, 'chime'], [9, 'chime'], [14.2, 'boomSoft'], [16, 'screech2']],
  doorLight: [[13, 0], [15.5, 1], [20, 1]],
  rules: [
    { t: 5, txt: '1. THERE IS ONE STOP.' },
    { t: 10, txt: '2. IT WAS ALWAYS COMING.' },
    { t: 15, txt: '3. SEATS ARE FOREVER.' },
  ],
  chars: {
    survivor: { x: 265, y: 1085, kfs: [[0, 'idle'], [5.6, 'lookR', { headTurn: 1 }], [10, 'idle'], [14.6, 'shock'], [18, 'stepF', { x: 215 }], [20, 'brace', { x: 215 }]] },
    conductor: { x: 480, visible: [[0, 1]], kfs: [[0, 'idle'], [11, 'node'], [16, 'pointDoor'], [20, 'pointDoor']] },
  },
  fx: [[0, 3.5, 'title'], [14.2, 1.4, 'flash'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'STEP OFF', b: 'STAY ABOARD' },
});

// ── DAY 15 — DAY 100: NO RULES ────────────────────────
DAYS.push({
  num: 15, title: 'DAY 15', ep: 'DAY 100: NO RULES',
  timer: [[0, 599 * 60 + 99], [20, 0]],
  bed: { rumble: 0.5, tick: 1.0, drone: 0.6, heartbeat: [[0, 0.65]] },
  cues: [[5.2, 'creak'], [15, 'mech'], [17.5, 'explosion2']],
  noRules: true,
  rules: [
    { t: 5, txt: 'NO RULE 1.' },
    { t: 10, txt: 'NO RULE 2.' },
    { t: 15, txt: 'NO RULE 3. MAKE YOUR OWN.' },
  ],
  chars: {
    survivor: { x: 300, y: 1085, kfs: [[0, 'idle'], [5.6, 'raiseWatch'], [10, 'raiseWatch'], [14.6, 'push'], [17, 'push'], [20, 'push']] },
    conductor: { x: 475, visible: [[0, 1], [17, 1], [19.2, 0]], kfs: [[0, 'idle'], [5.4, 'unmask'], [10.3, 'node'], [15.3, 'kneel'], [19, 'kneel']] },
  },
  watch: [[8, 1], [20, 1]],
  fx: [[0, 3.5, 'title'], [15, 1, 'shake', { amp: 9 }], [17.5, 1.6, 'flash'], [17, 2.2, 'dust'],
    [17.5, 24, 'bright'], [15, 24, 'timerBroken'], [23.4, 24, 'vignettePulse']],
  choice: { t: 20, a: 'WAKE UP', b: 'RIDE FOREVER' },
  endCard: { t: 22.6, txt: 'END OF SEASON ONE' },
});

module.exports = DAYS;
if (typeof window !== 'undefined') window.__DAYS = DAYS;
