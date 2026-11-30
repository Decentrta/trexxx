// CHALK RULES — story data (pure data; no rendering here)
// Built on the "Midnight Error" formula: dark blue-grey rooms, one white
// stickman, red only for danger, no narrator — text cards carry the story.
// Timeline: hook 0–20 · setup 20–80 · first mystery 80–150 · escalation
// 150–270 (three events, each louder) · truth 270–320 · ending 320–360,
// ending with a 1-second ERROR card and a cut back to the first frame.
module.exports = {
  title: 'CHALK RULES',
  duration: 360,
  fps: 30,
  loopT: 358.6,          // t >= loopT renders the first frame (the loop)
  errorT: 357.6,         // ERROR card shows errorT..loopT (1 second)

  chars: [
    {
      name: 'jan', h: 290, pal: 'chalk', seed: 11, x0: 640,
      vis: [[0, 1], [360, 1]],
      xk: [
        [0, 640], [16, 640], [22, 430], [30, 430], [38, 620], [44, 900],
        [58, 960], [62, 1180], [72, 1420], [78, 1420], [82, 1120], [96, 1120],
        [100, 1010], [110, 1010], [114, 1350], [126, 1465], [138, 1465],
        [142, 1560], [150, 1820], [153, 1820], [160, 1820], [166, 2050],
        [176, 2260], [190, 2260], [194, 1900], [200, 1300], [210, 900],
        [214, 580], [238, 580], [244, 1500], [252, 1740], [268, 1740],
        [272, 2200], [282, 2340], [288, 2790], [298, 2790], [301, 2660],
        [310, 2600], [318, 2560], [322, 2340], [360, 2340],
      ],
      pk: [
        [0, 'stand'], [14, 'stare'], [20, 'walk'], [24, 'pick'], [33, 'pick'],
        [36, 'stand'], [40, 'walk'], [44, 'pick'], [56, 'pick'], [59, 'stand'],
        [62, 'walk'], [70, 'stare'], [78, 'stand'], [82, 'walk'], [90, 'stare'],
        [97, 'walk'], [104, 'pick'], [109, 'stand'], [113, 'stare'], [118, 'walk'],
        [126, 'stare'], [136, 'stare'], [142, 'walk'], [148, 'stand'],
        [153, 'lever'], [158, 'stand'], [164, 'stare'], [170, 'frozen'],
        [176, 'walk'], [182, 'shock'], [188, 'stare'], [193, 'walk'],
        [200, 'frozen'], [206, 'walk'], [213, 'pick'], [230, 'pick'],
        [236, 'stand'], [242, 'walk'], [250, 'stand'], [258, 'stare'],
        [268, 'stare'], [274, 'walk'], [284, 'stare'], [289, 'stare'],
        [296, 'back'], [301, 'walk'], [309, 'stare'], [317, 'stare'],
        [321, 'walk'], [328, 'stare'], [360, 'stare'],
      ],
      mk: [[0, 0], [20, 0], [30, 1], [38, 0], [62, 0], [80, 0], [114, 0], [150, 1], [164, 0], [194, 1], [200, 1], [206, 0], [242, 1], [274, 0], [301, 1], [321, 0]],
      sweat: [[0, 0], [166, 0.3], [186, 0.8], [250, 1], [300, 1], [360, 1]],
      tremble: [[0, 0], [228, 0.4], [252, 0.7], [292, 1], [360, 1]],
    },
  ],

  // ── camera axis: [[t, cx, cy, z], ...] — step-held, one slow push per part ──
  shots: [
    [0, 1250, 640, 1.5],    // hook: the stain, glowing, wrong
    [9, 1000, 610, 1.0],
    [17, 740, 600, 0.95],   // pull back: him, the corridor, the sign
    [20, 470, 600, 1.1],    // setup: the closet and the rules board
    [46, 900, 620, 1.0],    // mopping around it
    [62, 1430, 600, 1.1],   // door 12 + the dust trail
    [74, 1390, 600, 1.18],
    [84, 1120, 600, 1.05],  // the map says it was by the fountain
    [100, 1040, 610, 1.1],  // measuring with the mop handle
    [115, 1420, 600, 1.15], // the light is off under door 12
    [130, 1470, 600, 1.25], // the door is open a crack
    [142, 1880, 600, 1.0],  // inside: dark desks
    [152, 1900, 590, 1.08], // the switch
    [170, 2020, 600, 1.02], // dark
    [181, 2320, 600, 0.95], // the desks have turned (push #2)
    [196, 1250, 620, 1.0],  // event 2: the stain is at the closet
    [214, 580, 630, 1.2],   // the pour
    [229, 570, 620, 1.26],  // the pulse + the sign falls (push #3)
    [245, 1760, 600, 1.0],  // event 3: the scratching
    [255, 2300, 590, 1.18], // the board writes itself
    [272, 2310, 585, 1.25], // truth: he stops and reads
    [290, 2770, 640, 1.35], // the outline at his feet (push #4)
    [305, 2620, 570, 1.0],  // the seven before him
    [316, 2570, 570, 1.12], // the eighth draws itself
    [323, 2320, 580, 1.2],  // STAYING.
    [331, 2350, 560, 0.7],  // ending: the pull-out begins
    [340, 2350, 500, 0.5],  // the hand enters
    [348, 2350, 470, 0.44], // the eraser lifts — final picture
  ],

  // ── flags ──
  flags: {
    insert:   [[0, 0], [25.5, 2], [31.5, 2], [32, 0], [37.5, 3], [43.5, 3], [44, 0], [49.5, 4], [56.5, 4], [57, 0], [84, 0], [84.5, 1], [90.5, 1], [91, 0], [360, 0]],
    dust:     [[0, 0], [61, 0], [62, 1], [360, 1]],
    underFlick: [[0, 0], [69, 0], [70, 1], [73, 1], [74, 0], [112, 0], [113, 0.6], [115, 0], [360, 0]],
    classLight: [[0, 1], [99, 1], [100, 0], [151.5, 0], [152, 1], [167.5, 1], [168, 0], [180, 0], [180.5, 1], [326, 1], [336, 0], [360, 0]],
    desksTurned: [[0, 0], [179, 0], [180, 1], [360, 1]],
    doorCrack: [[0, 0], [129, 0], [130, 1], [148, 1], [149, 0], [360, 0]],
    wetSign:  [[0, 1], [235, 1], [236, 0], [360, 0]],
    stainPulse: [[0, 0], [227, 0], [228, 1], [260, 1], [360, 1]],
    chalkA:   [[0, 0], [257, 0], [258, 1], [360, 1]],   // STOP AND READ
    chalkB:   [[0, 0], [275, 0], [276, 1], [360, 1]],   // THANK YOU FOR
    chalkC:   [[0, 0], [321, 0], [322, 1], [360, 1]],   // STAYING.  (red)
    outline:  [[0, 0], [291, 0], [292, 1], [360, 1]],
    figures:  [[0, 0], [305, 0], [306, 1], [360, 1]],
    eighth:   [[0, 0], [311, 0], [312, 1], [360, 1]],
    clock444: [[0, 0], [291, 0], [292, 1], [360, 1]],
    chalkWorld: [[0, 0], [325, 0], [326, 0], [336, 1], [360, 1]],
    hand:     [[0, 0], [339, 0], [340, 1], [360, 1]],
    eraserLift: [[0, 0], [345, 0], [346, 1], [360, 1]],
    error:    [[0, 0], [357.5, 0], [357.6, 1], [358.6, 1], [360, 1]],
  },

  // full-frame insert views (engine): 0 none · 1 log page · 2/3/4 rule cards
  scene: [[0, 0]],

  captions: [
    // hook (0–20): something wrong in the very first picture
    [1.5, '3:04 AM.', 2.5],
    [7, 'THE RED STAIN WAS NOT ON LAST NIGHT\'S MAP.', 4.5],
    [14, 'NIGHT RULES SAY LEAVE IT ALONE.', 4],
    // setup (20–80): place, stickman, the rule. one planted clue.
    [22, 'THE RULES ARE ON THE CLOSET BOARD, IN CHALK.', 4],
    [34, 'HE HAS MOPPED THIS HALL FOR 11 YEARS.', 4.5],
    [58, 'NEVER ON THE STAIN. AROUND IT.', 4],
    [64, 'CHALK DUST ON THE FLOOR. FROM ROOM 12.', 4.5],
    [72, 'ROOM 12\'S LIGHT IS SUPPOSED TO STAY ON.', 4.5],
    // first mystery (80–150): proof something is wrong
    [85, 'THE MAP PUTS THE STAIN BY THE FOUNTAIN.', 4.5],
    [97, 'IT IS THREE TILES CLOSER NOW.', 4.5, '#d93434'],
    [116, 'HE LEFT THE CLASSROOM LIGHT ON AT 9.', 4.5],
    [124, 'THE LIGHT IS OFF.', 3, '#d93434'],
    [133, 'ROOM 12 IS OPEN A CRACK. CHALK DUST ON THE HANDLE.', 5],
    [143, 'INSIDE: SCRATCHING. SOFT. LIKE PRINT ON PAPER.', 5, '#d93434'],
    // escalation 1 (150–195): the light
    [153, 'HE FLIPS THE SWITCH.', 3],
    [160, 'THE TUBES COME UP SLOW, THEN DIE.', 4.5],
    [171, 'IN THE DARK, THE STAIN GLOWS THROUGH THE DOOR.', 5, '#d93434'],
    [181, 'HE RELIGHTS IT. THE DESKS HAVE TURNED.', 5, '#d93434'],
    [188, 'EVERY CHAIR NOW FACES THE BOARD.', 4.5, '#d93434'],
    // escalation 2 (195–240): the stain
    [197, 'THE STAIN IS AT THE CLOSET DOOR.', 4.5, '#d93434'],
    [214, 'HE POURS WATER AROUND IT. NEVER ON IT.', 4.5],
    [222, 'THE WATER RUNS A PERFECT CIRCLE.', 4.5, '#d93434'],
    [230, 'THE STAIN PULSES. ONCE. TWICE.', 4, '#d93434'],
    [237, 'THE WET FLOOR SIGN FALLS OVER BY ITSELF.', 4.5, '#d93434'],
    // escalation 3 (240–320): the chalk
    [246, 'THE SCRATCHING IS LOUD NOW. FROM ROOM 12.', 4.5, '#d93434'],
    [253, 'HE STANDS IN THE DOORWAY.', 3.5],
    [259, 'THE CHALK IS WRITING. BY ITSELF. FLOATING.', 5, '#d93434'],
    [264, 'RULE 3: IF THE CHALK WRITES BY ITSELF — STOP AND READ.', 5.5],
    [272, 'HE STOPS. HE READS.', 3.5],
    [278, 'IT FINISHES A LINE. THEN ANOTHER.', 4],
    // truth (270–320, told in pictures)
    [292, 'THERE IS A CHALK OUTLINE ON THE FLOOR. HIS SIZE.', 5, '#d93434'],
    [301, 'HE STEPS OUT OF IT. IT STAYS.', 4, '#d93434'],
    [307, 'BESIDE THE BOARD: SEVEN JANITORS IN CHALK.', 5, '#d93434'],
    [313, 'EACH ONE HAS A NAME AND A YEAR. 1979 → 2024.', 5, '#d93434'],
    [317, 'AN EIGHTH IS DRAWING ITSELF. HIS BUILD.', 5, '#d93434'],
    // ending (320–360): one strong final picture
    [323, 'THE BOARD ADDS ONE WORD. IN RED: STAYING.', 5, '#d93434'],
    [332, 'THE ROOM IS NOT A ROOM.', 4],
    [338, 'IT IS A DRAWING ON A BOARD. IT ALWAYS WAS.', 5],
    [347, 'A HAND REACHES IN FROM OUTSIDE THE DRAWING.', 5, '#d93434'],
    [352, 'IT LIFTS THE ERASER.', 4, '#d93434'],
  ],

  chapters: [], // the formula: no title cards — text cards only

  fx: [
    { type: 'flicker', t: 160, d: 0.5, a: 0.35 },
    { type: 'flicker', t: 167.5, d: 0.4, a: 0.5 },
    { type: 'flicker', t: 180.5, d: 0.4, a: 0.35 },
    { type: 'shake', t: 235.8, d: 0.7, a: 4 },
    { type: 'glitch', t: 322, d: 0.5, a: 0.5 },
    { type: 'glitch', t: 338, d: 0.4, a: 0.35 },
    { type: 'glitch', t: 357.7, d: 0.8, a: 0.6 },
  ],

  // ── audio: every important thing has its own sound; silence before the twist ──
  audio: {
    beds: {
      hum:    [[0, 0.16], [98, 0.16], [100, 0.05], [151, 0.05], [152, 0.2], [167.5, 0.2], [168, 0.03], [180, 0.03], [180.5, 0.16], [338.4, 0.16], [338.5, 0], [340.2, 0.08], [357, 0.08], [358.6, 0.16], [360, 0.16]],
      tick:   [[0, 0.1], [291, 0.1], [292, 0.14], [338.4, 0.14], [338.5, 0], [340.2, 0.12], [357, 0.12], [358.6, 0.1], [360, 0.1]],
      drone:  [[0, 0.04], [80, 0.05], [150, 0.09], [240, 0.13], [300, 0.16], [338.4, 0.16], [338.5, 0], [340.2, 0.14], [357, 0.14], [358.6, 0.04], [360, 0.04]],
      air:    [[0, 0.06], [336, 0.06], [338.4, 0.06], [338.5, 0], [340.2, 0.05], [357, 0.05], [358.6, 0.06], [360, 0.06]],
      stain:  [[0, 0.03], [97, 0.06], [197, 0.09], [228, 0.13], [292, 0.16], [338.4, 0.16], [338.5, 0], [340.2, 0.14], [357, 0.14], [358.6, 0.03], [360, 0.03]],
    },
    cues: [
      // setup
      { t: 21, k: 'doorCreak' }, { t: 22.5, k: 'type' }, { t: 26, k: 'type' },
      { t: 27.5, k: 'type' }, { t: 37.5, k: 'type' }, { t: 38.5, k: 'type' },
      { t: 41, k: 'keys' }, { t: 49.5, k: 'type' }, { t: 50.5, k: 'type' },
      { t: 46.5, k: 'mop' }, { t: 50, k: 'mop' }, { t: 53, k: 'mop' },
      { t: 70, k: 'buzz' },
      // first mystery
      { t: 84.5, k: 'paper' }, { t: 86, k: 'type' },
      { t: 100, k: 'mop' }, { t: 104, k: 'mop' },
      { t: 130, k: 'doorCreak' }, { t: 143, k: 'chalk', n: 3 },
      // escalation 1 — the light
      { t: 152.3, k: 'switch' }, { t: 153, k: 'buzz' }, { t: 160, k: 'buzzDie' },
      { t: 180.4, k: 'switch' }, { t: 181, k: 'buzz' }, { t: 185, k: 'chalk', n: 2 },
      // escalation 2 — the stain
      { t: 200, k: 'slosh' }, { t: 214, k: 'pour' }, { t: 219, k: 'slosh' },
      { t: 228, k: 'pulse' }, { t: 232, k: 'pulse' }, { t: 235.8, k: 'thud' },
      // escalation 3 — the chalk
      { t: 246, k: 'chalk', n: 5 }, { t: 252, k: 'chalk', n: 4 },
      { t: 258, k: 'chalk', n: 6 }, { t: 264, k: 'chalk', n: 5 },
      { t: 276, k: 'chalk', n: 6 }, { t: 284, k: 'chalk', n: 4 },
      // truth
      { t: 292, k: 'chalk', n: 3 }, { t: 301, k: 'step' },
      { t: 307, k: 'chalk', n: 4 }, { t: 313, k: 'chalk', n: 5 },
      { t: 318, k: 'chalk', n: 6 }, { t: 322, k: 'pulse' },
      // ending — one second of total silence before the twist (338.5–339.5)
      { t: 339.9, k: 'boom' },            // the twist hit: the hand enters
      { t: 344, k: 'chalk', n: 3 },       // fingers close on the eraser
      { t: 346.5, k: 'eraser' },          // the lift (soft scrape off the tray)
      { t: 352, k: 'pulse' },
      // the ERROR card signature
      { t: 357.7, k: 'glitch' },
      // loop cut — room tone resumes
      { t: 358.8, k: 'switch' },
    ],
  },
};
