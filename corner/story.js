// THE FIFTH CORNER — story data (pure data; no rendering here)
// Long-form master: 300 s (5:00), four nights + the swap, one rule tested.
// Style contract: charcoal #0e1218 world, one white stickman, red only for
// danger (the 3:33 clock digits, the 5 ?, the ERROR card). No narrator —
// the wall card, the big corner numbers, the phone recording and the clock
// tell it. Ends with the 1-second ERROR card ("ERROR 0334: STORAGE FULL.")
// and a cut back to the first frame.
//
// Body calibration (world px, GY = 880 floor, humans ~290 px ≈ 1.7 m):
//   lieBed  baseline (1236, 858) → head lands (980, 794) on the pillow
//   sitUp   baseline (1180, 851) → hip 812 = mattress top, feet on mattress
//   stand   baseline y = 880 (feet on the floor)
//   so the character carries a yk track (858 lying / 851 sitting / 880 up)
module.exports = {
  title: 'THE FIFTH CORNER',
  duration: 300,
  fps: 30,
  loopT: 299.4,          // t >= loopT renders the first frame (the loop)
  errorT: 297,           // ERROR card: errorT..loopT (~1 second + glitch)
  errorText: 'ERROR 0334: STORAGE FULL.',

  chars: [
    {
      name: 'man', h: 290, pal: 'hero', seed: 7, x0: 1236,
      vis: [[0, 1], [300, 1]],
      yk: [
        [0, 858], [4.4, 858], [5.4, 851], [24.5, 851], [25.5, 858], [30, 858],
        [31.2, 851], [31.9, 880], [60.3, 880], [60.6, 851], [61.8, 858],
        [63.5, 858], [64.4, 851], [84.2, 851], [85.2, 880],
        [121.4, 880], [122.2, 851], [123.4, 858], [124, 858], [124.9, 851],
        [159.2, 880], [194.2, 880], [195, 851], [204.6, 880], [300, 880],
      ],
      xk: [
        // night 1: sleep → wake → count → sleep
        [0, 1236], [4.4, 1236], [5.4, 1180], [24.5, 1180], [25.5, 1236],
        [30, 1236], [31.2, 1180], [31.9, 1140], [34, 1140], [40, 1430], [48, 1430],
        // morning prep: phone tripod at 640, back to bed
        [53, 640], [56, 640], [60, 1080], [60.3, 1180], [61.8, 1236],
        [63.5, 1236], [64.4, 1180], [84.2, 1180], [85.2, 1140], [86, 1140],
        // night 2: tape measure, shove (mirrored, from the right), marker, bed
        [92, 1408], [97, 1408], [98, 1408], [102, 1631], [109.5, 1631],
        [110.8, 1631], [113, 1665], [118, 1665], [118.5, 1665], [121.5, 1180],
        [122.2, 1180], [123.4, 1236],
        // night 3: count, blackout, wake, phone playback, bed
        [124, 1236], [124.9, 1180], [158.2, 1180], [159.2, 1140], [160, 1140],
        [166, 640], [185.5, 640], [186.3, 640], [188.5, 660], [189.5, 660],
        [194.3, 1140], [195, 1180],
        // night 4: flashlight, approach the 5th corner, trapped
        [203.8, 1180], [204.6, 1140], [205, 1140], [213, 1520], [225, 1520],
        [226, 1590], [259.7, 1590], [260, 1590], [261.5, 1572], [300, 1572],
      ],
      pk: [
        [0, 'lieBed'], [4.4, 'lieBed'], [5.4, 'sitUp'], [24.5, 'sitUp'], [25.5, 'lieBed'],
        [30, 'lieBed'], [31.2, 'sitUp'], [31.9, 'stand'], [34, 'walk'], [40, 'stand'],
        [41, 'kneel'], [47, 'kneel'], [47.5, 'stand'], [48, 'walk'], [53, 'stand'],
        [53.5, 'reachR', { Rs: 78, Re: -2, crouch: 0.06 }],           // set the phone on the tripod
        [55, 'stand'], [56, 'walkL'], [60, 'stand'], [60.3, 'sitUp'], [61.8, 'lieBed'],
        [63.5, 'lieBed'], [64.4, 'sitUp'], [84.2, 'sitUp'], [85.2, 'stand'], [86, 'walk'],
        [92, 'stand'], [92.5, 'pick', { Rs: 34, Re: 30, crouch: 0.5 }],  // tape measure
        [97, 'pick', { Rs: 34, Re: 30, crouch: 0.5 }], [97.5, 'stand'], [98, 'walk'],
        [102, 'stand'], [102.5, 'lever'], [109.5, 'lever'], [110, 'back'], [110.8, 'stand'],
        [111.2, 'walk'], [113, 'stand'], [113.5, 'write'], [117.5, 'write'], [118, 'stand'],
        [118.5, 'walkL'], [121.5, 'stand'], [122.2, 'sitUp'], [123.4, 'lieBed'],
        [124, 'lieBed'], [124.9, 'sitUp'], [158.2, 'sitUp'], [159.2, 'stand'], [160, 'walk'],
        [166, 'stand'], [166.5, 'reachR', { Rs: 78, Re: -2, crouch: 0.06 }],  // pick the phone up
        [167.3, 'stare'], [185, 'stare'], [185.5, 'reachR', { Rs: 78, Re: -2, crouch: 0.06 }],
        [186.3, 'stand'], [187, 'back'], [188.5, 'stand'], [189.5, 'walkL'],
        [194.3, 'stand'], [195, 'sitUp'], [203.8, 'sitUp'], [204.6, 'stand'], [205, 'walk'],
        [213, 'stand'], [214, 'lever'], [225, 'lever'], [226, 'back'], [227.5, 'frozen'],
        [259.7, 'frozen'], [260.4, 'runL'], [261.8, 'frozen'], [300, 'frozen'],
      ],
      mk: [[0, 0], [101.8, 0], [102.2, 1], [109.8, 1], [110.2, 0], [300, 0]],  // mirrored for the shove
      sweat: [[0, 0], [150, 0.15], [186, 0.9], [214, 1], [300, 1]],
      tremble: [[0, 0], [226, 0.3], [242, 0.85], [260, 1], [300, 1]],
    },
  ],

  // ── camera axis: [[t, cx, cy, z], ...] — step-held, no drift, subtle push ──
  shots: [
    [0, 842, 700, 1.75],     // 3:32 → 3:33 closeup
    [2.6, 842, 700, 1.8],
    [5, 1115, 640, 1.05],    // eyes snap open in the dark
    [6.2, 960, 540, 1.0],    // rule card insert
    [13.5, 620, 620, 1.1],   // the count begins
    [15.2, 360, 620, 1.55],
    [17.8, 810, 620, 1.5],
    [20.4, 1460, 620, 1.45],
    [22.9, 1870, 620, 1.45],
    [24.2, 842, 700, 1.7],   // 3:34 — he made it
    [26.5, 1115, 640, 1.05],
    [33, 1250, 660, 1.15],   // morning prep
    [41.5, 1450, 720, 1.35], // taping the wardrobe
    [44.5, 1400, 800, 1.9],
    [54, 660, 700, 1.45],    // the phone on its tripod
    [56.2, 710, 680, 1.9],
    [61, 1130, 640, 1.1],    // back in bed
    [64.5, 1130, 640, 1.1],  // night 2
    [68.2, 360, 620, 1.55],
    [70.8, 810, 620, 1.5],
    [73.4, 1460, 620, 1.4],
    [76.8, 1430, 760, 1.75], // the 20 cm shift, tape vs wardrobe
    [80, 1130, 640, 1.1],
    [85.5, 1250, 660, 1.15], // out of bed with the tape measure
    [94, 1450, 780, 1.7],    // 20 CM on the floor
    [103, 1520, 680, 1.4],   // the shove, mirrored, feet sliding
    [111.5, 1670, 620, 1.55],// marker on the wall
    [118.5, 1130, 640, 1.05],
    [124.6, 1130, 640, 1.1], // night 3
    [128.2, 360, 620, 1.55],
    [130.8, 810, 620, 1.5],
    [133.4, 1460, 620, 1.45],
    [136, 1870, 620, 1.45],
    [138.6, 1680, 600, 1.5], // the wall splits at the marker text
    [141.2, 1680, 600, 1.45],
    [144.5, 1130, 660, 1.5], // eyes shut, blackout
    [158.5, 1130, 640, 1.05],// 3:34 — survived?
    [161.5, 1250, 660, 1.15],
    [166.8, 700, 680, 1.8],  // the phone playback insert follows
    [173.1, 960, 540, 1.0],  // (insert holds the frame)
    [185.8, 700, 680, 1.7],  // phone back on the desk, shaken
    [190.5, 1130, 640, 1.1],
    [202.6, 842, 700, 1.7],  // night 4 — 3:33
    [206.8, 1700, 600, 1.35],// the grind, the crease opens
    [210.5, 1620, 650, 1.2], // walking at it with the flashlight
    [216, 1650, 620, 1.3],   // the reveal: three copies
    [226.5, 1620, 620, 1.3], // stumble back
    [235, 1660, 620, 1.2],   // the long stare
    [250.3, 842, 700, 1.6],  // 3:34 — single alarm
    [251.5, 1560, 640, 1.05],// spins around — NIGHT 4 is in his bed
    [255.5, 1400, 610, 0.9], // wide: he is inside the 5th corner
    [261, 1680, 620, 1.05],  // flaps fold; POV
    [266, 1680, 620, 1.0],
    [271, 1680, 620, 1.0],
    [281.4, 960, 540, 1.0],  // blackout / black
    [297.2, 960, 540, 1.0],  // error card
  ],

  // ── inserts (full-frame): 0 none, 1 rule card, 2 phone recording ──
  insert: [[0, 0], [6, 1], [13, 0], [172.6, 0], [173.1, 2], [185.4, 2], [185.9, 0], [300, 0]],

  flags: {
    morning: [[0, 0], [26.2, 0], [26.7, 1], [60.8, 1], [61.3, 0], [121, 0], [121.5, 1], [159.7, 1], [160.2, 0], [296.5, 0], [300, 0]],
    tapeDone: [[0, 0], [47, 0], [47.5, 1], [300, 1]],
    recOn: [[0, 0], [55.4, 0], [55.9, 1], [167.3, 1], [167.8, 0], [300, 0]],   // REC blink while the tripod records
    wardrobeOff: [[0, 0], [75.8, 0], [76.1, 1], [300, 1]],                     // wardrobe 20 cm off its tape
    gapText: [[0, 0], [94.5, 0], [94.8, 1], [97.7, 1], [98, 0], [300, 0]],     // "20 CM" measured on the floor
    markerText: [[0, 0], [112, 0], [112.4, 1], [300, 1]],                      // "4 CORNERS ONLY" on the wall
    count: [                                                                   // big corner numbers 1..4 (+ act 5 POV count)
      [[0, 0], [14.6, 0], [14.9, 1], [16.4, 1], [16.8, 0], [300, 0]],
      [[0, 0], [17.4, 0], [17.7, 1], [19.2, 1], [19.6, 0], [300, 0]],
      [[0, 0], [20.1, 0], [20.4, 1], [21.9, 1], [22.3, 0], [300, 0]],
      [[0, 0], [22.6, 0], [22.9, 1], [24.4, 1], [24.8, 0], [300, 0]],
      [[0, 0], [67.8, 0], [68.1, 1], [69.6, 1], [70, 0], [300, 0]],
      [[0, 0], [70.5, 0], [70.8, 1], [72.3, 1], [72.7, 0], [300, 0]],
      [[0, 0], [73, 0], [73.3, 1], [74.8, 1], [75.2, 0], [300, 0]],
      [[0, 0], [75.5, 0], [75.8, 1], [77.3, 1], [77.7, 0], [300, 0]],
      [[0, 0], [127.9, 0], [128.2, 1], [129.7, 1], [130.1, 0], [300, 0]],
      [[0, 0], [130.5, 0], [130.8, 1], [132.3, 1], [132.7, 0], [300, 0]],
      [[0, 0], [133.1, 0], [133.4, 1], [134.9, 1], [135.3, 0], [300, 0]],
      [[0, 0], [135.6, 0], [135.9, 1], [137.4, 1], [137.8, 0], [300, 0]],
      [[0, 0], [271.7, 0], [272, 1], [273.4, 1], [273.8, 0], [300, 0]],        // POV: the new one counts
      [[0, 0], [273.9, 0], [274.2, 1], [275.6, 1], [276, 0], [300, 0]],
      [[0, 0], [276.1, 0], [276.4, 1], [277.8, 1], [278.2, 0], [300, 0]],
      [[0, 0], [278.3, 0], [278.6, 1], [280.1, 1], [280.5, 0], [300, 0]],
    ],
    crease: [[0, 0], [136.8, 0], [138.2, 1], [157.8, 1], [158.3, 0], [204.8, 0], [206.4, 1], [300, 1]],
    eyesShut: [[0, 1], [4.4, 1], [4.8, 0], [140.7, 0], [141.1, 1], [158.4, 1], [158.9, 0], [300, 0]],
    blackout: [[0, 0], [146.5, 0], [147, 1], [157.4, 1], [157.9, 0], [300, 0]],
    clockPhase: [                                                              // 0 awake / 1 counting / 2 post
      [[0, 0], [2.4, 1], [24, 2], [62.3, 0], [62.3, 1], [83.8, 2], [84.3, 0], [122.4, 1], [157.8, 2], [158.3, 0], [202.4, 1], [249.7, 2], [250.2, 0], [300, 0]],
    ],
    clockSec: [[147, 0], [157, 20]],                                           // blackout red seconds 3:33:40 → 3:34:00
    alarm: [
      [[0, 0], [2.4, 1], [4.6, 1], [5, 0], [300, 0]],
      [[0, 0], [62.3, 1], [64.5, 1], [64.9, 0], [300, 0]],
      [[0, 0], [122.4, 1], [124.6, 1], [125, 0], [300, 0]],
      [[0, 0], [202.4, 1], [204.6, 1], [205, 0], [300, 0]],
      [[0, 0], [250, 1], [250.4, 1], [250.8, 0], [300, 0]],
    ],
    phoneSt: [[0, 0], [53.8, 0], [54.3, 1], [166.6, 1], [167.1, 2], [185.6, 2], [186.1, 3], [300, 3]],  // 0 none 1 on tripod 2 in hand 3 dropped on desk
    flashOn: [[0, 0], [213.6, 0], [214.1, 1], [300, 1]],
    copies: [[0, 0], [214.8, 0], [215.3, 1], [300, 1]],
    swap: [[0, 0], [260.8, 0], [261.3, 1], [300, 1]],
    label4: [[0, 0], [257, 0], [258, 1], [300, 1]],
    flaps: [[0, 0], [265.8, 0], [280.6, 1], [300, 1]],
    inside: [[0, 0], [270, 0], [270.6, 1], [280.6, 1], [281.1, 0], [300, 0]],  // POV from inside the closing corner
    black: [[0, 0], [280.7, 0], [281.2, 1], [296.8, 1], [297.1, 0], [300, 0]],
  },

  // ── all text is diegetic: wall card, corner numbers, tape, marker, labels ──
  captions: [],

  // ── fx: [t, kind] — shake / glitch, hit at the loudest beats ──
  fx: [
    [137.5, 'shake'], [141, 'glitch'], [206, 'shake'], [261.2, 'glitch'],
    [280.9, 'shake'], [297.15, 'glitch'],
  ],

  // ── audio: one sound per important thing; silence before the twist ──
  audio: {
    beds: {
      room:  [[0, 0.14], [146.5, 0.14], [147, 0], [157.9, 0], [158.4, 0.14], [265.8, 0.14], [266.2, 0.05], [280.9, 0.05], [281.2, 0], [287, 0], [287.4, 0.04], [296, 0.04], [296.5, 0], [300, 0]],
      air:   [[0, 0.05], [146.5, 0.05], [147, 0], [157.9, 0], [158.4, 0.05], [280.9, 0.05], [281.2, 0], [296.5, 0], [300, 0]],
      heart: [[0, 0], [14, 0], [15, 0.05], [22, 0.09], [26, 0], [67.6, 0], [68, 0.06], [76, 0.1], [79, 0], [127.6, 0], [128, 0.08], [138, 0.12], [146, 0.02], [158.4, 0.02], [172.6, 0.02], [186, 0.12], [190, 0.08], [204, 0.1], [214.5, 0.16], [250, 0.2], [265.8, 0.22], [280.9, 0.22], [281.2, 0], [300, 0]],
      drone: [[0, 0.03], [60, 0.05], [120, 0.07], [136, 0.11], [146.5, 0.02], [158.4, 0.06], [200, 0.09], [214, 0.13], [240, 0.16], [265.8, 0.18], [280.9, 0.18], [281.2, 0], [287.4, 0.05], [296, 0.05], [296.5, 0], [300, 0]],
      breath:[[0, 0], [136.8, 0], [138.5, 0.07], [157.8, 0.07], [158.3, 0], [204.8, 0], [206.6, 0.08], [240, 0.1], [265.8, 0.12], [280.9, 0.12], [281.2, 0], [300, 0]],
    },
    cues: [
      // night 1
      { t: 2.4,  k: 'alarm333' }, { t: 2.5, k: 'clockFlip' },
      { t: 4.6,  k: 'situp' }, { t: 4.9, k: 'gasp' },
      { t: 6.2,  k: 'paper' },
      { t: 15, k: 'pop' }, { t: 17.6, k: 'pop' }, { t: 20.2, k: 'pop' }, { t: 22.7, k: 'pop' },
      { t: 24,   k: 'clockFlip' }, { t: 24.3, k: 'sigh' },
      { t: 25.6, k: 'sitdown' },
      // morning prep
      { t: 31.5, k: 'situp' }, { t: 33, k: 'steps', n: 6, iv: 0.42 }, { t: 40.2, k: 'kneel' },
      { t: 42.5, k: 'tape' }, { t: 45, k: 'tape' },
      { t: 47.8, k: 'stand' }, { t: 48.5, k: 'steps', n: 9, iv: 0.42 }, { t: 53.8, k: 'phonePlace' },
      { t: 55.2, k: 'recBeep' }, { t: 56.5, k: 'steps', n: 9, iv: 0.42 }, { t: 60.4, k: 'sitdown' },
      // night 2
      { t: 62.3, k: 'alarm333' }, { t: 62.4, k: 'clockFlip' }, { t: 64.4, k: 'situp' },
      { t: 68, k: 'pop' }, { t: 70.6, k: 'pop' }, { t: 73.2, k: 'pop' }, { t: 75.7, k: 'pop' },
      { t: 76.1, k: 'unease' },
      { t: 84,   k: 'clockFlip' }, { t: 85.6, k: 'situp' }, { t: 86.4, k: 'steps', n: 6, iv: 0.42 },
      { t: 92.4, k: 'tapeMeasure' }, { t: 95, k: 'tapeMeasure' },
      { t: 102.2, k: 'shove' }, { t: 105, k: 'shove' }, { t: 108, k: 'shove' },
      { t: 110.4, k: 'steps', n: 4, iv: 0.4 }, { t: 112.2, k: 'marker' }, { t: 114.8, k: 'marker' },
      { t: 111, k: 'capOff' }, { t: 117.8, k: 'capOff' },
      { t: 118.8, k: 'steps', n: 8, iv: 0.4 }, { t: 122.2, k: 'sitdown' },
      // night 3
      { t: 122.4, k: 'alarm333' }, { t: 122.5, k: 'clockFlip' }, { t: 124.9, k: 'situp' },
      { t: 128, k: 'pop' }, { t: 130.6, k: 'pop' }, { t: 133.2, k: 'pop' }, { t: 135.7, k: 'pop' },
      { t: 137.4, k: 'grind' }, { t: 140, k: 'popRed' },
      { t: 141.1, k: 'gasp' }, { t: 141.6, k: 'breathDark' },
      { t: 144,  k: 'breathDark' },
      { t: 151.5, k: 'steps', n: 5, iv: 0.5, far: 1 },   // past the bed, eyes shut
      { t: 154.5, k: 'thump', far: 1 },
      { t: 158,  k: 'clockFlip' }, { t: 158.6, k: 'gasp' },
      { t: 159.5, k: 'situp' }, { t: 161.2, k: 'steps', n: 7, iv: 0.4 },
      { t: 166.8, k: 'phonePick' }, { t: 167.4, k: 'phoneTone' },
      { t: 173.1, k: 'phoneUI' },
      { t: 183.5, k: 'phoneTone' },
      { t: 185.7, k: 'drop' }, { t: 186.3, k: 'gasp' },
      { t: 189.8, k: 'steps', n: 9, iv: 0.4 }, { t: 194.3, k: 'sitdown' },
      { t: 196,  k: 'flashPick' },
      // night 4
      { t: 202.4, k: 'alarm333' }, { t: 202.5, k: 'clockFlip' }, { t: 204.7, k: 'stand' },
      { t: 205.2, k: 'steps', n: 6, iv: 0.45 },
      { t: 206.2, k: 'grind' }, { t: 208.8, k: 'steps', n: 5, iv: 0.45 },
      { t: 213.8, k: 'flashClick' },
      { t: 215.3, k: 'revealSting' },
      { t: 218,  k: 'breathDark' }, { t: 222, k: 'breathDark' },
      { t: 226.2, k: 'stumble' }, { t: 226.6, k: 'heart150' },
      // act 5 — the swap
      { t: 250,  k: 'clockFlip' }, { t: 250.2, k: 'alarmOnce' },
      { t: 260.2, k: 'turn' }, { t: 260.9, k: 'gasp' },
      { t: 261.3, k: 'stretch' },
      { t: 266,  k: 'grind' },
      { t: 272, k: 'pop' }, { t: 274, k: 'pop' }, { t: 276, k: 'pop' }, { t: 278, k: 'pop' },
      { t: 278.4, k: 'eyeContact' },
      { t: 280.8, k: 'slam' },
      { t: 281.4, k: 'thump', far: 1 }, { t: 284.2, k: 'thump', far: 1 },
      { t: 297.15, k: 'glitchErr' },
    ],
  },
};
