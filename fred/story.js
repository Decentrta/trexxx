// ═══ THE FRED PROBLEM — story data (pure data; engine interpolates) ═══
'use strict';
const S = {
  title: 'FRED: DO NOT TRANSFER THE CALL',
  duration: 360,
  fps: 30,

  // ── cast (poses in rig.js P table; overrides per keyframe) ──
  chars: [
    { name: 'rookie', h: 280, pal: 'hero', seed: 11,
      vis: [[0, 1], [360, 1]],
      xk: [[0, 600], [222, 600], [254, 600], [257, 340], [290, 340], [297, 600], [360, 600]],
      pk: [
        [0, 'type'], [7, 'phone'], [13, 'type'], [16, 'type'], [24, 'type'],
        [60, 'type'], [61, 'phone'], [66, 'type'], [73, 'phone'], [80, 'type'],
        [85, 'phone'], [92, 'type'], [108, 'reachR'], [112, 'reachR'], [118, 'type'],
        [124, 'phone'], [131, 'type'], [139, 'phone'], [146, 'type'],
        [156, 'phone'], [163, 'shock'], [170, 'type'],
        [182, 'type'], [190, 'frozen'], [196, 'phone'], [204, 'frozen'],
        [209, 'phone'], [214, 'press'], [218, 'shock'], [222, 'stand'],
        [226, 'reachR'], [231, 'shock'], [252, 'stand'], [254, 'runL'],
        [257, 'standL'], [262, 'back'], [270, 'stand'], [279, 'reachL'], [286, 'shock'],
        [290, 'stand'], [293, 'walk'], [297, 'sit'], [300, 'phone'],
        [308, 'stare'], [360, 'stare'],
      ],
      sweat: [[0, 0], [128, 0.2], [180, 0.4], [212, 0.8], [240, 1], [300, 0.7], [360, 0.7]],
      tremble: [[0, 0], [128, 0.1], [182, 0.3], [212, 0.7], [240, 0.9], [300, 0.5], [360, 0.5]],
    },
    { name: 'desiree', h: 292, pal: 'chan2', seed: 23, acc: ['hair'],
      mirror: true, mk: [[0, 1], [160, 1], [163, 0]],
      vis: [[0, 1], [176, 1], [176.5, 0], [360, 0]],
      xk: [[0, 1500], [158, 1500], [162, 1500], [176, 2340], [360, 2340]],
      pk: [
        [0, 'type'], [60, 'type'], [88, 'phone'], [96, 'type'],
        [128, 'phone'], [138, 'type'], [150, 'phone'], [157, 'shock'],
        [160, 'stand'], [162, 'walk'], [176, 'walk'],
      ],
      sweat: [[0, 0], [128, 0.3], [150, 0.6], [176, 0.6]],
      tremble: [[0, 0], [150, 0.2], [162, 0.5]],
    },
    { name: 'super', h: 300, pal: 'keeper', seed: 31,
      vis: [[0, 1], [154, 1], [154.5, 0], [360, 0]],
      xk: [[0, 2120], [92, 2120], [104, 860], [118, 860], [128, 2120], [146, 2120], [154, 2400], [360, 2400]],
      pk: [
        [0, 'stand'], [30, 'stand'], [60, 'stand'], [92, 'walkL'],
        [104, 'stand'], [106, 'reachL'], [110, 'reachL'], [114, 'stand'], [118, 'walk'],
        [128, 'stand'], [146, 'walk'], [154, 'walk'],
      ],
      sweat: [[0, 0]], tremble: [[0, 0]],
    },
    { name: 'newhire', h: 286, pal: 'chan', seed: 47, acc: ['hair'],
      mirror: true, mk: [[0, 1]],
      vis: [[0, 0], [299.5, 0], [300, 1], [360, 1]],
      xk: [[0, 1500], [360, 1500]],
      pk: [
        [0, 'stand'], [306, 'stand'], [312, 'sit'], [316, 'type'],
        [324, 'holdTape'], [330, 'phone'], [342, 'phone'], [346, 'reachR', { Rs: 75, Re: -2, crouch: 0.42 }],
        [350, 'frozen'], [360, 'frozen'],
      ],
      sweat: [[0, 0], [344, 0.3], [360, 0.3]], tremble: [[0, 0], [346, 0.3]],
    },
    { name: 'day1', h: 276, pal: 'chan2', seed: 53,
      vis: [[0, 0], [300, 0], [300.5, 1], [316, 1], [316.5, 0], [360, 0]],
      xk: [[0, 300], [300, 300], [316, 1150], [360, 1150]],
      pk: [[0, 'walk'], [316, 'walk'], [360, 'walk']],
      sweat: [[0, 0]], tremble: [[0, 0]],
    },
    { name: 'day2', h: 268, pal: 'chan', seed: 59,
      vis: [[0, 0], [304, 0], [304.5, 1], [322, 1], [322.5, 0], [360, 0]],
      xk: [[0, 2460], [304, 2460], [322, 1400], [360, 1400]],
      pk: [[0, 'walkL'], [322, 'walkL'], [360, 'walkL']],
      sweat: [[0, 0]], tremble: [[0, 0]],
    },
  ],

  // ── camera axis: [[t, cx, cy, z], ...] — one slow push per act ──
  shots: [
    [0, 600, 560, 1.5],     // cold hook: the button (insert carries it)
    [5, 850, 600, 0.95],    // act 1: rookie + supervisor wide
    [28, 700, 585, 1.3],    // push #1: into the manual (insert takes over)
    [39.5, 750, 595, 1.15],
    [60, 800, 595, 1.0],    // act 2: rookie desk
    [92, 880, 580, 1.25],   // push #2: the tape handoff
    [120, 1350, 600, 0.9],  // act 3: row B wide
    [148, 1500, 570, 1.3],  // push #3: desk 14's ringing phone
    [180, 1150, 600, 0.85], // act 4: whole floor
    [208, 660, 565, 1.5],   // push #4: the transfer button
    [240, 1150, 620, 0.8],  // act 5: dark rows wide
    [262, 800, 600, 1.1],   // push #5: down the rows (drift does the slow push)
    [280, 400, 590, 1.35],  // the badge door
    [300, 1200, 600, 0.9],  // act 6: daylight floor
    [330, 700, 580, 1.3],   // push #6: the rookie's mouth
    [344, 1500, 560, 1.5],  // final: her finger — framed like frame 1
  ],

  // ── flags ──
  flags: {
    radio:   [[0, 1], [131, 1], [131.5, 0], [300, 1], [360, 1]],
    radioDie:[[0, 0], [129.5, 0], [131, 1], [131.4, 0]],
    hvac:    [[0, 1], [127, 1], [127.8, 0], [360, 0]],
    cassette:[[0, 0], [111, 0], [111.5, 1], [360, 1]],
    headset: [[0, 1], [226, 1], [226.5, 0], [299, 0], [300, 1], [360, 1]],
    headsetOff:[[0, 0], [226, 0], [226.5, 1], [232, 1], [232.5, 0], [360, 0]],
    uiState: [[0, 0], [62, 1], [128, 2], [196, 3], [215, 4], [243, 5], [300, 6]],
    clockFix:[[0, 0], [148, 1], [360, 1]],
    doorsLocked: [[0, 0], [155, 1], [360, 1]],
    transfer:[[0, 0], [215, 1], [360, 1]],
    l1: [[0, 1], [216.6, 1], [217.1, 0], [300, 0], [300.5, 1], [360, 1]],
    l2: [[0, 1], [217.4, 1], [217.9, 0], [300, 0], [300.5, 1], [360, 1]],
    l3: [[0, 1], [218.2, 1], [218.7, 0], [300, 0], [300.5, 1], [360, 1]],
    l4: [[0, 1], [219, 1], [219.5, 0], [300, 0], [300.5, 1], [360, 1]],
    emergency: [[0, 0], [219.5, 1], [300, 1], [300.5, 0], [360, 0]],
    welcome: [[0, 0], [282.5, 0], [283, 1], [288, 1], [288.5, 0], [360, 0]],
    silhouettes: [[0, 0], [242, 0], [243, 1], [299, 1], [299.5, 0], [360, 0]],
    day: [[0, 0], [299.5, 0], [300, 1], [360, 1]],
    insert: [[0, 0], [31, 1], [39, 1], [39.5, 0], [102, 0], [102.5, 2], [107, 2], [107.5, 0], [165, 0], [165.5, 3], [169, 3], [169.5, 0], [326, 0], [326.5, 4], [332, 4], [332.5, 0], [344, 0], [344.5, 5], [349.5, 5], [350, 0]],
    hook: [[0, 1], [4.6, 1], [5, 0], [360, 0]],
    black: [[0, 0], [356.8, 0], [357.4, 1], [360, 1]],
  },

  // ── full-frame insert views (drawn by engine) ──
  // 0 none · 1 manual rules · 2 tape label · 3 fresh ink · 4 final rule · 5 button closeup

  scene: [[0, 0]],

  captions: [
    [0.6, 'DO NOT TRANSFER.', 4, '#d93434'],
    [9, '"HI… IS FRED THERE?"', 3.5, '#9fd8b4'],
    [13, '"THERE\'S NO FRED HERE. I\'M DANIE—"', 3.5],
    [17, 'RULE ONE WAS ALREADY BROKEN.', 4, '#d93434'],
    [22, '212 NAMES. SEARCH: "FRED" — 0 RESULTS.', 4.5],
    [27, '34 FRED CALLS TONIGHT. TRANSFERRED: 0.', 4.5],
    [62, 'CALL 9. THE SAME VOICE.', 3.5, '#9fd8b4'],
    [67, '"IS FRED THERE?"', 3, '#9fd8b4'],
    [74, '"HE TOLD ME TO CALL THIS LINE."', 4, '#9fd8b4'],
    [84, '"YOU\'RE NEW. HE LIKES WHEN IT\'S SOMEONE NEW."', 4.5, '#9fd8b4'],
    [92, 'THE SUPERVISOR SLIDES A CASSETTE.', 3.5],
    [97, '"FOUND THIS BEHIND DESK 14."', 4],
    [109, 'FRED: "AFTER THIS CALL. SOMEONE\'S STILL ON HOLD."', 4.5, '#c9a23c'],
    [114, 'A VOICE THAT ISN\'T FRED: "…IS HE THERE?"', 4.5, '#d93434'],
    [120, 'THE QUEUE NEVER DROPPED THAT CALL.', 4],
    [124, 'WHAT HAPPENS IF YOU TRANSFER?', 3.8, '#d93434'],
    [128, '"NOBODY HAS EVER DONE IT. THAT\'S THE POINT."', 4.2],
    [132, 'THE CALLS STOP COMING FROM OUTSIDE.', 4],
    [136, 'CALLER ID: INT — DESK 14', 4, '#d93434'],
    [142, 'DESIREE ANSWERS HER OWN PHONE.', 3.5],
    [145, '"…FRED?"', 3, '#9fd8b4'],
    [149, 'THE CLOCK HAS SAID 03:33 FOR 40 MINUTES.', 4.5, '#d93434'],
    [156, 'DOORS LOCK UNTIL SHIFT END.', 4, '#d93434'],
    [160, 'THE SUPERVISOR\'S DESK: EMPTY.', 4],
    [166, '"YOU WILL KNOW WHEN."', 3.8, '#d93434'],
    [171, 'HER PHONE RANG THE MOMENT THE DOOR CLOSED.', 4.5, '#d93434'],
    [182, 'EVERY PHONE ON THE FLOOR LIGHTS UP.', 4.5, '#d93434'],
    [192, 'ONE LINE STAYS LIVE.', 4, '#d93434'],
    [196, '"HE\'S STANDING BEHIND YOU."', 4.2, '#9fd8b4'],
    [200, '"THAT\'S WHY I KEEP ASKING FOR FRED."', 4.2, '#9fd8b4'],
    [204, 'HOLDING: 34 YRS', 4, '#d93434'],
    [208, 'THE LAST CALLER IS CRYING. IN HIS VOICE.', 4.5, '#d93434'],
    [212, '"I DON\'T WANT TO BE ON HOLD ANYMORE."', 4, '#9fd8b4'],
    [216, 'TRANSFER.', 3, '#d93434'],
    [240, '"THANK YOU FOR LETTING ME IN."', 5, '#d93434'],
    [248, 'NOT FROM THE HEADSET.', 4, '#d93434'],
    [256, 'WELCOME BACK, FRED.', 4.5, '#d93434'],
    [263, 'THE DOOR UNLOCKS. HE CAN LEAVE.', 4],
    [270, 'THE LOG FLIPS ITSELF. TRANSFERRED: 1.', 4.5, '#d93434'],
    [277, 'HE TEARS THE HEADSET OFF.', 3.5],
    [283, 'THE VOICE CONTINUES.', 4, '#d93434'],
    [289, 'HE SITS BACK DOWN.', 4],
    [305, 'MORNING. THE DAY SHIFT FILES IN.', 4],
    [311, 'HE DOESN\'T RESPOND TO HIS NAME.', 4, '#d93434'],
    [317, 'A NEW HIRE. THE SAME MANUAL.', 4],
    [333, '"HI! IS FRED THERE?"', 4, '#9fd8b4'],
    [339, '"THERE\'S NO FRED HERE."', 4],
  ],

  chapters: [
    { t: 5.2, txt: '8 HOURS EARLIER', sub: 'night shift — training night', d: 3.6, noHead: true },
    { t: 350.2, txt: 'THE CALL CENTER HAS NEVER EMPLOYED ANYONE NAMED FRED.', sub: 'the transfer log lists 34 names before his', d: 5.5, red: true, noHead: true },
  ],

  fx: [
    { type: 'flicker', t: 216.6, d: 0.5, a: 0.5 },
    { type: 'flicker', t: 217.4, d: 0.5, a: 0.5 },
    { type: 'flicker', t: 218.2, d: 0.5, a: 0.5 },
    { type: 'flicker', t: 219, d: 0.5, a: 0.5 },
    { type: 'flash', t: 215, d: 0.2, a: 0.22 },
    { type: 'glitch', t: 129.8, d: 0.5, a: 0.5 },
    { type: 'glitch', t: 239.5, d: 0.4, a: 0.4 },
    { type: 'shake', t: 216, d: 0.6, a: 5 },
    { type: 'shake', t: 240, d: 0.8, a: 4 },
  ],

  audio: {
    beds: {
      hum:     [[0, 0.5], [216, 0.5], [219.5, 0.12], [299.5, 0.12], [300, 0.4], [360, 0.4]],
      hvac:    [[0, 0.45], [127, 0.45], [128, 0], [360, 0]],
      radio:   [[0, 0.3], [129.5, 0.3], [131, 0.3], [131.5, 0], [299.5, 0], [300, 0.3], [360, 0.3]],
      scanner: [[0, 0], [133, 0], [134, 0.26], [178, 0.26], [178.5, 0], [183, 0], [184, 0.3], [216, 0.3], [216.5, 0], [360, 0]],
      tape:    [[0, 0], [96, 0], [97.5, 0.34], [118, 0.34], [118.5, 0], [250, 0], [251.5, 0.22], [262, 0.22], [262.5, 0], [360, 0]],
      drone:   [[0, 0.06], [60, 0.1], [120, 0.16], [180, 0.22], [212, 0.3], [240, 0.12], [300, 0.12], [340, 0.18], [356, 0.1], [358, 0], [360, 0]],
      ring:    [[0, 0.05], [180, 0.05], [183, 0.4], [192, 0.4], [192.5, 0.08], [299.5, 0.08], [300, 0.14], [360, 0.14]],
    },
    cues: [
      { t: 8, kind: 'ring' }, { t: 14.2, kind: 'hangup' }, { t: 16, kind: 'key', d: 1.6 },
      { t: 22, kind: 'beep' }, { t: 27, kind: 'paper' },
      { t: 61, kind: 'ring' }, { t: 66.5, kind: 'hangup' },
      { t: 73, kind: 'ring' }, { t: 74.4, kind: 'whisper', d: 1.1, a: 0.5 },
      { t: 80, kind: 'hangup' }, { t: 85, kind: 'ring' }, { t: 90.5, kind: 'hangup' },
      { t: 92, kind: 'slide' }, { t: 97.4, kind: 'tapeClick' },
      { t: 100, kind: 'hiss', d: 2 }, { t: 108.5, kind: 'voice2', d: 1.4 },
      { t: 113.5, kind: 'voice2', d: 1.2 }, { t: 118.4, kind: 'tapeClick' },
      { t: 124, kind: 'beep' },
      { t: 131, kind: 'glitch' }, { t: 136, kind: 'beep' },
      { t: 142, kind: 'ring' }, { t: 145.5, kind: 'hangup' },
      { t: 148, kind: 'clockTick', d: 3 }, { t: 155, kind: 'beep' },
      { t: 158, kind: 'paper' }, { t: 166, kind: 'whisper', d: 0.9, a: 0.4 },
      { t: 169, kind: 'doorClose' }, { t: 170.5, kind: 'ring' },
      { t: 182, kind: 'ringChorus', d: 9 }, { t: 192.5, kind: 'hangup' },
      { t: 196, kind: 'ring' }, { t: 201, kind: 'hangup' },
      { t: 209, kind: 'ring' }, { t: 212, kind: 'whisper', d: 1.0, a: 0.55 },
      { t: 214.8, kind: 'transfer' }, { t: 215.2, kind: 'dial' },
      { t: 216.6, kind: 'clack' }, { t: 217.4, kind: 'clack' },
      { t: 218.2, kind: 'clack' }, { t: 219, kind: 'clack' },
      { t: 226, kind: 'slide' }, { t: 240.2, kind: 'whisperLine', d: 2.2 },
      { t: 251, kind: 'hiss', d: 2 }, { t: 256, kind: 'beep' },
      { t: 263, kind: 'beep' }, { t: 270, kind: 'paper' }, { t: 272, kind: 'thud' },
      { t: 277, kind: 'slide' }, { t: 289, kind: 'steps', d: 1.2 },
      { t: 297, kind: 'chairScrape' }, { t: 300, kind: 'doorClose' },
      { t: 317, kind: 'paper' }, { t: 332, kind: 'ring' }, { t: 341, kind: 'hangup' },
      { t: 357, kind: 'dial' },
    ],
  },
};
if (typeof module !== 'undefined') module.exports = S;
if (typeof window !== 'undefined') window.__STORY__ = S;
