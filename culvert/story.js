// ═══ THE CULVERT MIMIC — story data (pure data; engine interpolates) ═══
'use strict';
const S = {
  title: 'THE CULVERT MIMIC',
  duration: 360,
  fps: 30,

  // ── cast (poses in rig.js P table; overrides per keyframe) ──
  chars: [
    { name: 'hero', h: 282, pal: 'hero', seed: 11,
      vis: [[0, 1], [247.6, 1], [248, 0], [255.5, 0], [256, 1], [360, 1]],
      xk: [
        [0, 120], [44, 120], [56, 580], [62, 700], [66, 850],
        [70, 850], [80, 1450], [90, 1450], [98, 1850], [114, 1850],
        [116, 1850], [124, 2250], [132, 2250], [142, 2600], [150, 2600],
        [158, 2850], [210, 2850], [216, 2300], [220, 2050], [226, 2100],
        [247.6, 2100],
        [256, 2950], [360, 2950],
      ],
      pk: [
        [0, 'stand'], [12, 'hands'], [20, 'stand'], [34, 'stand'],
        [46, 'stand'], [56, 'walk'], [60, 'pick'], [66, 'stand'],
        [70, 'walk'], [80, 'stand'], [84, 'stare'], [90, 'walk'],
        [98, 'stand'], [102, 'stare'], [108, 'phone'], [114, 'stand'],
        [116, 'walk'], [124, 'stand'], [128, 'stare'], [132, 'walk'],
        [142, 'walk'], [150, 'stand'], [158, 'shock'], [164, 'frozen'],
        [170, 'pick'], [180, 'stare'],
        [190, 'frozen'], [208, 'back'], [210, 'runL'], [218, 'walkL'],
        [224, 'back'], [228, 'cower'], [240, 'hands'], [247, 'hands'],
        [256, 'sit'], [308, 'stare'], [332, 'stare'], [346, 'frozen'],
        [360, 'frozen'],
      ],
      // face the mimic (turn around at the table), then face the tunnel mouth
      // when seated (watching whoever comes down next)
      mk: [[0, 0], [190, 1], [256, 1]],
      sweat: [[0, 0], [130, 0.2], [185, 0.5], [212, 0.9], [240, 1], [256, 0.6], [360, 0.6]],
      tremble: [[0, 0], [130, 0.1], [192, 0.4], [220, 0.8], [247, 1], [256, 0.4], [360, 0.4]],
      noStep: false,
    },
    { name: 'bestie', h: 288, pal: 'chan2', seed: 23, acc: ['hair'],
      vis: [[0, 1], [58, 1], [58.5, 0], [299.5, 0], [300, 1], [330, 1], [330.5, 0], [360, 0]],
      xk: [[0, 20], [58, 20], [300, 60], [330, 60], [360, 60]],
      pk: [
        [0, 'stand'], [14, 'reachR'], [22, 'phone'], [36, 'phone'],
        [48, 'stand'], [58, 'stand'],
        [300, 'stand'], [306, 'reachL'], [312, 'phone'], [322, 'phone'], [330, 'stand'],
      ],
      sweat: [[0, 0]], tremble: [[0, 0]],
    },
    { name: 'mimic', h: 300, pal: 'drowned', seed: 31,
      mirror: true, mk: [[0, 1]],
      vis: [[0, 0], [195.8, 0], [196, 1], [273.5, 1], [274, 0], [299.5, 0], [300, 1], [317, 1], [317.5, 0], [360, 0]],
      xk: [
        [0, 2700], [196, 2700], [210, 2750], [224, 2450], [230, 2350],
        [248, 2100], [252, 2100], [272, 850], [274, 700],
        [300, 700], [304, 700], [316, 60], [360, 60],
      ],
      pk: [
        [0, 'stand'], [196, 'stand'], [230, 'stand'], [248, 'stand'],
        [252, 'walkL'], [274, 'walkL'],
        [300, 'stand'], [304, 'walkL'], [316, 'walkL'], [360, 'walkL'],
      ],
      // the mimic never hurries; the mirrored pose keeps it facing left
      sweat: [[0, 0]], tremble: [[0, 0]],
    },
  ],

  // ── camera axis: [[t, cx, cy, z], ...] — one slow push per act ──
  shots: [
    [0, 240, 580, 1.3],     // cold hook: the mouth (insert carries it)
    [5.2, 180, 600, 0.95],  // act 1: costume night, outside, dusk
    [28, 180, 590, 1.2],    // push #1: the mask goes on
    [46, 520, 620, 1.1],    // the pipe mouth
    [62, 950, 590, 1.2],    // act 2: inside — first steps
    [92, 1500, 585, 1.0],   // the long ledge
    [120, 1900, 590, 1.15], // push #2: the handprints
    [146, 2450, 590, 1.05], // act 3: the chamber opens
    [162, 2800, 595, 1.3],  // push #3: the table and the one sitting at it
    [186, 2870, 580, 1.25], // act 4: behind you
    [210, 2450, 585, 1.0],  // the run
    [230, 2200, 580, 1.25], // push #4: the whisper (close, static, terrible)
    [252, 1500, 590, 0.95], // act 5: it walks out wearing his face
    [278, 2850, 600, 1.3],  // the new keeper at the table
    [300, 160, 600, 0.95],  // act 6: morning outside
    [326, 2850, 595, 1.3],  // the phone still recording
    [344, 640, 630, 1.4],   // final: the mouth, framed like frame one
  ],

  // ── flags ──
  flags: {
    costume:   [[0, 0], [44, 0], [45, 1], [360, 1]],
    dusk:      [[0, 1], [61, 1], [61.5, 0], [360, 0]],
    inside:    [[0, 0], [61, 0], [61.5, 1], [360, 1]],
    phoneLight:[[0, 0], [64, 0], [64.5, 1], [247.5, 1], [248, 0], [360, 0]],
    phoneOnTable: [[0, 0], [256, 0], [256.5, 1], [360, 1]],
    bulb:      [[0, 0], [145, 0], [145.5, 1], [247.5, 1], [248, 0], [300, 0], [360, 0]],
    corpse:    [[0, 0], [128, 0], [128.5, 1], [247.5, 1], [248, 0], [360, 0]],
    graffiti:  [[0, 0], [78, 0], [78.5, 1], [360, 1]],
    prints:    [[0, 0], [98, 0], [98.5, 1], [360, 1]],
    mimicHere: [[0, 0], [195.8, 0], [196, 1], [247.5, 1], [248, 0], [360, 0]],
    swapped:   [[0, 0], [247.5, 0], [248, 1], [360, 1]],
    day:       [[0, 0], [299.5, 0], [300, 1], [360, 1]],
    uiState:   [[0, 0], [70, 1], [160, 2], [243, 3], [300, 4], [360, 4]],
    insert:    [[0, 0], [30.5, 1], [36, 1], [36.5, 0], [81, 0], [81.5, 2], [87, 2], [87.5, 0], [107, 0], [107.5, 3], [113, 3], [113.5, 0], [320, 0], [320.5, 4], [326, 4], [326.5, 0], [344, 0], [344.5, 5], [349.5, 5], [350, 0]],
    hook:      [[0, 1], [4.6, 1], [5, 0], [360, 0]],
    black:     [[0, 0], [356.8, 0], [357.4, 1], [360, 1]],
  },

  // ── full-frame insert views (drawn by engine) ──
  // 0 none · 1 the mask (hook card) · 2 graffiti · 3 phone views · 4 comment · 5 legend card

  scene: [[0, 0]],

  captions: [
    [0.6, 'NEVER IMPERSONATE IT.', 4, '#d93434'],
    [9, 'EVERY TOWN HAS ONE. OURS LIVES IN THE CULVERT.', 4.5],
    [15, '1979: THREE KIDS WENT IN. ONE CAME OUT.', 4.5, '#d93434'],
    [22, 'THE RULE IS ON PAGE ONE OF THE TOWN ARCHIVE:', 4.5],
    [27, 'DO NOT IMPERSONATE THE CULVERT. OR YOU WILL BECOME IT.', 5, '#d93434'],
    [34, '"IT\'S A COSTUME CHANNEL. IT\'LL GO VIRAL."', 4, '#9fd8b4'],
    [46, 'TARP. GLOVES. A MASK MADE FROM A BUCKET.', 4.5],
    [52, '880,000 PEOPLE WILL WATCH HIM PUT IT ON.', 4.5, '#d93434'],
    [62, 'THE PIPE BREATHES COOL AIR OUT. IT ALWAYS HAS.', 4.5],
    [70, 'HIS PHONE STAYS ON. THE VIDEO POSTS AT 21:00.', 4.5],
    [78, 'VIEWS: 412. THEN 4,000.', 4],
    [86, 'THE OLDEST GRAFFITI IS FROM 1983.', 4],
    [98, 'THE HANDPRINTS IN THE SLIME ARE FACING OUT.', 4.5, '#d93434'],
    [108, 'VIEWS: 61,000. COMMENTS: "BRO THIS IS SO FAKE"', 4.5],
    [116, 'THE WATER SAYS SOMEONE IS FOLLOWING.', 4, '#d93434'],
    [122, 'THE LEDGE SAYS NO.', 3.5],
    [132, 'THE TUNNEL OPENS INTO A ROUND CHAMBER.', 4.5],
    [140, 'THERE IS A TABLE IN THE MIDDLE OF IT.', 4.5],
    [148, 'AND SOMEBODY SITTING AT IT.', 4, '#d93434'],
    [158, 'DECADES OLD. KEPT PERFECT. WEARING THE SAME COSTUME.', 5, '#d93434'],
    [168, 'ITS PHONE IS ON THE TABLE TOO. STILL RECORDING.', 4.5, '#d93434'],
    [178, 'IT POSTED EVERYTHING. VIEWS: 1.2M.', 4.5],
    [186, 'THE WATER STOPS.', 3.5, '#d93434'],
    [194, 'SOMEBODY IS BEHIND HIM.', 4, '#d93434'],
    [202, 'IT IS TALLER THAN THE COSTUME.', 4, '#d93434'],
    [208, 'THE COSTUME WAS NEVER A COSTUME.', 4.5, '#d93434'],
    [214, 'HE RUNS.', 3],
    [222, 'THE LEDGE GIVES HIS STEPS BACK TO HIM.', 4.5, '#d93434'],
    [228, 'IT DOES NOT CHASE. IT WALKS.', 4],
    [233, '"THANK YOU FOR THE NEW BODY."', 5, '#d93434'],
    [244, 'THE MASK IS NOT A MASK ANYMORE.', 4.5, '#d93434'],
    [252, 'SOMEBODY HAS TO SIT AT THE TABLE.', 4.5, '#d93434'],
    [260, 'IT PUTS HIS GLOVES ON. HIS HANDS FIT THEM.', 4.5, '#d93434'],
    [268, 'IT WALKS OUT WEARING HIS FACE.', 4.5, '#d93434'],
    [280, 'THE PHONE STAYS ON THE TABLE. STILL RECORDING.', 4.5, '#d93434'],
    [290, 'THE CULVERT HAS A NEW KEEPER.', 4.5, '#d93434'],
    [298, 'MORNING.', 3],
    [306, 'IT SAYS HI TO HIS FRIEND. SHE SAYS HI BACK.', 4.5, '#d93434'],
    [316, 'SHE DOESN\'T LOOK UP.', 4, '#d93434'],
    [324, 'VIEWS: 4.7M.', 4, '#d93434'],
    [328, 'TOP COMMENT: "WAIT — WHO\'S THAT BEHIND YOU?"', 5, '#d93434'],
    [336, 'DOWN IN THE DARK, SOMETHING ELSE IN A BUCKET MASK', 4.5, '#d93434'],
    [341, 'IS COMING DOWN THE LEDGE.', 4, '#d93434'],
    [346, 'IT WAITS AT THE TABLE. IT ALWAYS WAITS.', 4.5, '#d93434'],
  ],

  chapters: [
    { t: 5.2, txt: '8 HOURS EARLIER', sub: 'costume night — the mouth of the culvert', d: 3.6, noHead: true },
    { t: 350.2, txt: 'THE CULVERT HAS NEVER HURT ANYONE.', sub: 'it keeps the bodies it is given', d: 5.5, red: true, noHead: true },
  ],

  fx: [
    { type: 'flicker', t: 186, d: 0.4, a: 0.35 },
    { type: 'flicker', t: 232, d: 0.5, a: 0.4 },
    { type: 'flash', t: 247.5, d: 0.22, a: 0.3 },
    { type: 'glitch', t: 247.6, d: 0.6, a: 0.6 },
    { type: 'shake', t: 247.5, d: 0.8, a: 5 },
    { type: 'glitch', t: 288, d: 0.4, a: 0.35 },
    { type: 'flicker', t: 332, d: 0.5, a: 0.4 },
  ],

  audio: {
    beds: {
      wind:    [[0, 0.4], [61, 0.4], [62, 0.08], [299.5, 0.08], [300, 0.35], [360, 0.35]],
      water:   [[0, 0.05], [61, 0.05], [62, 0.4], [185, 0.4], [186.5, 0], [240, 0], [241, 0.35], [360, 0.35]],
      drip:    [[0, 0.12], [61, 0.12], [62, 0.3], [360, 0.3]],
      hum:     [[0, 0.2], [144, 0.2], [145.5, 0.34], [247.5, 0.34], [248, 0.06], [300, 0.06], [360, 0.06]],
      phone:   [[0, 0.2], [64, 0.28], [247.5, 0.28], [248, 0.12], [255.5, 0.12], [256.5, 0.16], [360, 0.16]],
      drone:   [[0, 0.06], [60, 0.1], [120, 0.14], [160, 0.2], [196, 0.3], [240, 0.34], [250, 0.12], [300, 0.1], [330, 0.2], [356, 0.1], [358, 0], [360, 0]],
    },
    cues: [
      { t: 8, kind: 'beep' }, { t: 14.5, kind: 'cloth' },
      { t: 27, kind: 'paper' }, { t: 35, kind: 'voice2', d: 1.3 },
      { t: 45, kind: 'cloth' }, { t: 52.5, kind: 'cloth' },
      { t: 55, kind: 'steps', d: 1.4 }, { t: 60, kind: 'thud' },
      { t: 62, kind: 'steps', d: 1.6 }, { t: 70, kind: 'beep' },
      { t: 80, kind: 'dripCue' }, { t: 87, kind: 'paper' },
      { t: 96, kind: 'steps', d: 1.2 }, { t: 99, kind: 'dripCue' },
      { t: 108, kind: 'beep' }, { t: 116, kind: 'splash', d: 1.2 },
      { t: 122, kind: 'splash', d: 0.8, a: 0.5 },
      { t: 133, kind: 'steps', d: 1.6 }, { t: 148, kind: 'voice2', d: 1.2, a: 0.4 },
      { t: 158, kind: 'whisper', d: 1.2, a: 0.5 },
      { t: 168, kind: 'beep' }, { t: 179, kind: 'beep' },
      { t: 186, kind: 'cloth' }, { t: 194, kind: 'whisper', d: 1.0, a: 0.55 },
      { t: 209, kind: 'splash', d: 1.4 }, { t: 210, kind: 'steps', d: 2.0 },
      { t: 222, kind: 'steps', d: 1.6 }, { t: 228, kind: 'steps', d: 1.8 },
      { t: 233.2, kind: 'whisperLine', d: 2.4 },
      { t: 244, kind: 'cloth' }, { t: 247.5, kind: 'glitch' },
      { t: 252, kind: 'steps', d: 2.2 }, { t: 262, kind: 'cloth' },
      { t: 268, kind: 'steps', d: 2.0 }, { t: 272, kind: 'metal' },
      { t: 280, kind: 'beep' }, { t: 290, kind: 'whisper', d: 1.0, a: 0.4 },
      { t: 297, kind: 'wind', d: 2 }, { t: 306, kind: 'voice2', d: 1.0, a: 0.6 },
      { t: 312, kind: 'beep' }, { t: 324, kind: 'beep' },
      { t: 332, kind: 'steps', d: 2.4 }, { t: 341, kind: 'splash', d: 1.2, a: 0.6 },
      { t: 346, kind: 'whisper', d: 1.2, a: 0.5 },
      { t: 357, kind: 'dripCue' },
    ],
  },
};
if (typeof module !== 'undefined') module.exports = S;
if (typeof window !== 'undefined') window.__STORY__ = S;
