// NIGHT SHIFT: 5 RULES — story data (pure data; no rendering here)
// Long-form master: 330 s (5:30), five nights, one rule tested per night.
// Style contract: charcoal #0d1117 world, cold fluorescent cyan light, one
// white guard, REC red only for danger, NAVY #1a2b4c only for the Coat.
// No narrator — text cards, the clipboard, the intercom and the CAMs tell it.
// Ends with the 1-second ERROR card ("ERROR 0006: CYCLE RESTARTED.") and a
// cut back to the first frame.
module.exports = {
  title: 'NIGHT SHIFT: 5 RULES',
  duration: 330,
  fps: 30,
  loopT: 329.6,          // t >= loopT renders the first frame (the loop)
  errorT: 328.6,         // ERROR card: errorT..loopT (1 second)
  errorText: 'ERROR 0006: CYCLE RESTARTED.',

  chars: [
    {
      name: 'guard', h: 290, pal: 'guard', seed: 21, x0: 60,
      vis: [[0, 1], [330, 1]],
      xk: [
        [0, 60], [9, 780], [14, 780],                                   // night 1: arrives, sits
        [234, 780], [238, 300], [243, 300], [248, 300], [254, 780],  // night 4: note pickup
        [255, 780], [305, 780], [309, 1380], [315, 2080], [330, 2080],  // night 5: the doors
      ],
      pk: [
        [0, 'walk'], [9, 'stand'], [14, 'sit'], [24, 'sit'], [30, 'write'], [50, 'write'],
        [56, 'stare'], [60, 'write'], [70, 'stare'], [74, 'stare'],
        [80, 'sit'], [87, 'sit'], [104, 'shock'], [110, 'stare'], [118, 'stare'],
        [136, 'stare'], [142, 'frozen'], [152, 'stare'], [158, 'reachR', { Rs: 104, Re: -16, hipDrop: 74, crouch: 0.02 }], [164, 'reachR', { Rs: 104, Re: -16, hipDrop: 74, crouch: 0.02 }],
        [168, 'sit'], [171, 'reachR', { Rs: 64, Re: 16, hipDrop: 74, crouch: 0.02 }], [175, 'reachR', { Rs: 64, Re: 16, hipDrop: 74, crouch: 0.02 }], [178, 'sit'], [180, 'shock'], [186, 'stare'],
        [196, 'stare'], [212, 'stare'], [219, 'reachR', { Rs: 80, Re: 4, hipDrop: 74, crouch: 0.02 }], [226, 'reachR', { Rs: 80, Re: 4, hipDrop: 74, crouch: 0.02 }], [230, 'sit'],
        [234, 'sit'], [240, 'stand'], [243, 'pick'], [247, 'stand'], [254, 'sit'],
        [258, 'sit'], [280, 'hands'], [292, 'frozen'], [300, 'frozen'],
        [305, 'stand'], [309, 'run'], [315, 'pound'], [321, 'pound'], [324, 'frozen'],
        [330, 'frozen'],
      ],
      mk: [[0, 0], [236, 0], [238, 1], [250, 1], [252, 0], [305, 0]],
      sweat: [[0, 0], [90, 0.2], [140, 0.6], [200, 0.9], [260, 1], [330, 1]],
      tremble: [[0, 0], [140, 0.4], [200, 0.8], [250, 1], [330, 1]],
    },
    {
      name: 'coatman', h: 302, pal: 'coat', seed: 33, x0: 2450,
      vis: [[0, 0], [26, 1], [73, 1], [74, 0], [257, 0], [258, 1], [292, 1], [293, 0], [330, 0]],
      xk: [
        [26, 2450], [40, 1800], [72, 1800],                       // night 1: to the glass
        [258, 2450], [268, 1500], [272, 760], [280, 760], [292, 2450], // night 5: the relief lays the coat on the chair
      ],
      pk: [
        [26, 'walk'], [40, 'stare'], [72, 'stare'],
        [258, 'walk'], [268, 'walk'], [272, 'stand'], [276, 'hands'], [280, 'pick'],
        [282, 'stand'], [284, 'walk'], [292, 'walk'],
      ],
      mk: [[0, 1], [282, 1], [283, 0], [330, 0]],
      sweat: [[0, 0], [330, 0]],
      tremble: [[0, 0], [330, 0]],
    },
  ],

  // ── camera axis: [[t, cx, cy, z], ...] — step-held, one slow push per beat ──
  shots: [
    [0, 420, 610, 1.28],    // the booth, first picture: the clipboard waits
    [8, 820, 640, 1.1],     // he takes his seat
    [12, 1080, 660, 1.3],   // the clipboard, close
    [26, 2250, 610, 0.92],  // night 1: the bell — the lobby
    [36, 1800, 590, 1.05],  // he stops at the glass
    [50, 820, 640, 1.18],   // head down, TAP TAP TAP
    [62, 1350, 610, 0.98],  // both, through the glass
    [70, 1490, 560, 1.12],  // the button on the counter
    [75, 820, 620, 1.05],   // night 2: quiet
    [86, 820, 600, 1.1],    // the flicker
    [95, 800, 620, 1.26],   // eyes closed, counting
    [105, 780, 640, 1.3],   // eyes open
    [118, 660, 650, 1.2],   // the cup is on the wrong side
    [135, 820, 630, 1.04],  // night 3: monitor check
    [140, 1030, 690, 1.4],  // the intercom clicks open
    [152, 900, 620, 1.16],  // his own voice
    [158, 950, 670, 1.34],  // the reach for the unlock
    [170, 900, 640, 1.2],   // OFF — the laugh
    [178, 620, 670, 1.5],   // CAM 02: the door bulges
    [195, 820, 620, 1.0],   // night 4: 02:59
    [212, 720, 650, 1.28],  // "what are you hiding in there?"
    [219, 630, 670, 1.48],  // the press — CAM 04
    [225, 960, 540, 1.0],   // the feed, full screen
    [233, 960, 540, 1.0],   // the nested monitor + the shadow
    [237, 380, 700, 1.3],   // the note slides under
    [243, 430, 650, 1.35],  // he picks it up
    [247, 960, 540, 1.0],   // the insert
    [255, 820, 630, 1.02],  // night 5: packing, 05:50
    [258, 2250, 610, 0.95], // 05:58 — the chime
    [266, 1900, 610, 0.92], // the relief walks in
    [275, 850, 640, 1.15],  // the coat laid across the chair
    [285, 2250, 600, 0.95], // he walks out into the sun
    [292, 820, 630, 1.12],  // the guard freezes
    [297, 1120, 660, 1.34], // the clipboard — rule 6
    [304, 820, 620, 1.0],   // he runs
    [312, 2020, 610, 1.1],  // SLAM. SLAM.
    [320, 2050, 590, 1.22], // the reflection: the navy coat
    [324, 1900, 600, 0.96], // the lights die, one by one
    [327, 960, 540, 1.0],   // dark → the ERROR card
  ],

  // ── flags ──
  flags: {
    night:    [[0, 1], [75, 2], [135, 3], [195, 4], [255, 5], [330, 5]],
    clockMin: [[0, 165], [50, 178], [67, 359], [69, 360], [75, 192], [135, 260], [195, 179], [215, 180], [255, 350], [312, 359], [313, 360], [330, 360]],
    insert:   [[0, 0], [4, 1], [20, 1], [21, 0], [155, 0], [155.5, 2], [161.5, 2], [162, 0], [205, 0], [205.5, 3], [210.5, 3], [211, 0], [247, 0], [247.5, 4], [253, 4], [253.5, 0], [297, 0], [297.5, 5], [303, 5], [303.5, 0], [330, 0]],
    camOn:    [[0, 1], [330, 1]],
    camSel:   [[0, 1], [139, 1], [140, 2], [177, 2], [178, 2], [186, 2], [220, 1], [221, 4], [262, 4], [263, 1], [330, 1]],
    camFeed:  [[0, 0], [224, 0], [225, 1], [236, 1], [236.5, 0], [330, 0]], // ends before the note slides under the door
    bell:     [[0, 0], [26, 1], [27.5, 0], [257, 0], [258, 1], [259.5, 0], [330, 0]],
    coinTap:  [[0, 0], [38, 1], [72, 1], [73, 0], [330, 0]],
    flicker:  [[0, 0], [85, 0], [86, 1], [90, 1], [91, 0], [104, 0], [104.5, 1], [105, 0], [330, 0]],
    eyes:     [[0, 0], [86, 0], [87, 1], [104, 1], [105, 0], [330, 0]],
    sunbeam:  [[0, 0], [67, 0], [68, 1], [75, 0], [283, 0], [284, 1], [293, 0], [330, 0]],
    button:   [[0, 0], [72, 0], [73, 1], [257, 1], [258, 0], [330, 0]],
    cupMoved: [[0, 0], [104, 0], [105, 1], [330, 1]],
    intercom: [[0, 0], [139, 0], [140, 1], [172, 1], [173, 0], [330, 0]],
    laugh:    [[0, 0], [172, 0], [173, 1], [177, 1], [178, 0], [330, 0]],
    doorBulge:[[0, 0], [177, 0], [178, 1], [180, 1], [181, 0], [330, 0]],
    shadow:   [[0, 0], [232, 0], [233, 1], [245, 1], [246, 0], [330, 0]],
    note:     [[0, 0], [237, 0], [238, 1], [243, 1], [244, 0], [330, 0]],
    coatOff:  [[0, 0], [273, 0], [275, 1], [330, 1]],
    coatOn:   [[0, 0], [317, 0], [319, 0.4], [321, 1], [330, 1]],
    smile:    [[0, 0], [275, 0], [276, 1], [292, 1], [293, 0], [330, 0]],
    lightsOut:[[0, 0], [321, 0], [322, 0.25], [324, 0.5], [326, 0.9], [328, 1], [330, 1]],
    error:    [[0, 0], [328.5, 0], [328.6, 1], [329.6, 1], [330, 1]],
  },

  // full-frame inserts (engine): 0 none · 1 the memo (5 rules) · 2 rule 4 card
  // · 3 rule 3 card · 4 the note · 5 rule 6 card
  scene: [[0, 0]],

  captions: [
    // night 1 — the man in the blue coat
    [3, 'THE CLIPBOARD WAS TAPED TO THE DESK.', 4],
    [27, 'THE ENTRANCE BELL. 02:51 AM.', 3.5],
    [33, 'HE DOES NOT COME TO THE WINDOW AGAIN.', 4.5],
    [40, 'RULE 1: DO NOT SPEAK. DO NOT SERVE HIM.', 4.5, '#ff3333'],
    [44, 'TAP. TAP. TAP. A COIN ON THE GLASS.', 4],
    [52, 'THE TAPPING GETS FASTER.', 3.5, '#ff3333'],
    [62, 'HE DOES NOT LOOK UP.', 3],
    [68, '06:00 AM. THE SUN.', 3],
    [71, 'HE LEFT THIS ON THE COUNTER.', 4],
    // night 2 — the flicker
    [77, 'NIGHT 2. THE BUILDING IS TOO QUIET.', 4],
    [86, 'THE LIGHTS FLICKER.', 3, '#ff3333'],
    [89, 'RULE 2: CLOSE YOUR EYES. COUNT TO 10.', 4.5, '#ff3333'],
    [96, '10. 9. 8. 7. 6.', 4],
    [101, '5. 4. 3. 2. 1.', 3.5],
    [105, 'FOOTSTEPS. INSIDE THE BOOTH.', 4, '#ff3333'],
    [110, 'BREATHING. AT HIS LEFT EAR.', 4, '#ff3333'],
    [115, 'THE ROOM IS EMPTY.', 3.5],
    [119, 'HIS COFFEE CUP IS ON THE WRONG SIDE.', 4.5, '#ff3333'],
    // night 3 — the intercom
    [137, 'NIGHT 3. 04:20 AM.', 3],
    [141, 'THE INTERCOM CLICKS OPEN.', 3.5, '#ff3333'],
    [146, '"PLEASE... I\'M LOCKED IN STORAGE... IT\'S FREEZING..."', 5.5],
    [152, 'IT IS HIS OWN VOICE.', 4, '#ff3333'],
    [158, 'THE MASTER UNLOCK IS ONE BUTTON AWAY.', 4.5],
    [164, 'RULE 4: IF IT IS YOUR VOICE — DO NOT ANSWER.', 5, '#ff3333'],
    [171, 'HE CLICKS IT OFF.', 3],
    [175, '"HEH. HEH. HEH."', 3.5, '#ff3333'],
    [179, 'CAM 02: THE STORAGE DOOR BULGES OUTWARD.', 4.5, '#ff3333'],
    // night 4 — the strategic breach
    [197, 'NIGHT 4. HE HAS NOT SLEPT.', 3.5],
    [204, 'THE THING IS LEARNING HIS ANSWERS.', 4],
    [209, 'THE CLOCK HITS 03:00 AM.', 3.5, '#ff3333'],
    [213, '"WHAT ARE YOU HIDING IN THERE?"', 4],
    [218, 'HE PRESSES CAM 04. ON PURPOSE.', 4, '#ff3333'],
    [227, 'STORAGE. EMPTY. EXCEPT THE DESK.', 4],
    [233, 'THE DESK HAS A MONITOR. IT SHOWS THIS ROOM.', 4.5, '#ff3333'],
    [237, 'BEHIND HIM ON THAT SCREEN: A SHADOW.', 4, '#ff3333'],
    [239, 'A NOTE SLIDES UNDER THE BOOTH DOOR.', 4],
    [248, '"THANK YOU FOR LOOKING."', 4.5, '#ff3333'],
    // night 5 — the relief guard
    [257, 'NIGHT 5. 05:50 AM. HE PACKS HIS BAG.', 4.5],
    [259, '05:58. THE RELIEF GUARD.', 3.5],
    [263, 'IT IS THE MAN IN THE BLUE COAT.', 4.5, '#ff3333'],
    [270, 'HE TAKES THE COAT OFF.', 3.5],
    [274, '"MY SHIFT IS FINALLY OVER."', 4],
    [280, 'HE WALKS OUT INTO THE SUN.', 3.5],
    [288, 'THE FACE WAS NEVER THE POINT. THE COAT WAS.', 5, '#ff3333'],
    [298, 'RULE 6: HE IS ALLOWED TO LEAVE NOW. YOU ARE NOT.', 5, '#ff3333'],
    [306, 'THE EXIT DOORS ARE WELDED SHUT.', 4, '#ff3333'],
    [313, 'SLAM. SLAM.', 3, '#ff3333'],
    [319, 'THE REFLECTION IN THE GLASS:', 3.5],
    [321, 'HE IS WEARING THE COAT.', 4, '#ff3333'],
    [325, 'THE LIGHTS GO OUT. ONE BY ONE.', 4, '#ff3333'],
  ],

  chapters: [],

  fx: [
    { type: 'flicker', t: 86, d: 4.5, a: 0.5 },
    { type: 'flicker', t: 104.5, d: 0.5, a: 0.4 },
    { type: 'glitch', t: 140, d: 0.5, a: 0.5 },
    { type: 'shake', t: 179.5, d: 0.6, a: 5 },
    { type: 'glitch', t: 225, d: 0.6, a: 0.55 },
    { type: 'glitch', t: 236, d: 0.4, a: 0.35 },
    { type: 'shake', t: 312.5, d: 0.5, a: 4 },
    { type: 'shake', t: 313.5, d: 0.5, a: 4 },
    { type: 'glitch', t: 328.7, d: 0.8, a: 0.6 },
  ],

  // ── audio: one sound per important thing; silence before the twist ──
  audio: {
    beds: {
      room:  [[0, 0.16], [224, 0.16], [225, 0.02], [232, 0.02], [246, 0.02], [247, 0.16], [319.9, 0.16], [320.4, 0], [321.4, 0], [321.5, 0.1], [328.5, 0.1], [329.6, 0.16], [330, 0.16]],
      tick:  [[0, 0.09], [224, 0.09], [225, 0.012], [247, 0.012], [248, 0.09], [320.4, 0.09], [320.4, 0], [321.4, 0], [321.5, 0.06], [328.5, 0.06], [329.6, 0.09], [330, 0.09]],
      drone: [[0, 0.04], [80, 0.06], [135, 0.09], [195, 0.12], [225, 0.02], [247, 0.02], [248, 0.14], [255, 0.16], [290, 0.18], [319.9, 0.18], [320.4, 0], [321.4, 0], [321.5, 0.1], [328.5, 0.1], [329.6, 0.04], [330, 0.04]],
      air:   [[0, 0.06], [320.4, 0.06], [320.4, 0], [321.4, 0], [321.5, 0.05], [328.5, 0.05], [329.6, 0.06], [330, 0.06]],
      glass: [[0, 0.02], [26, 0.03], [72, 0.03], [73, 0.02], [257, 0.02], [258, 0.03], [292, 0.03], [293, 0.02], [330, 0.02]],
    },
    cues: [
      // night 1
      { t: 5, k: 'steps', n: 4 }, { t: 14, k: 'chair' },
      { t: 4.5, k: 'type' }, { t: 7, k: 'type' }, { t: 9.5, k: 'type' }, { t: 12, k: 'type' }, { t: 14.5, k: 'type' },
      { t: 26.2, k: 'bell' },
      { t: 36, k: 'squeak' },
      { t: 40, k: 'coinTap' }, { t: 43, k: 'coinTap' }, { t: 46, k: 'coinTap' },
      { t: 50, k: 'coinTap' }, { t: 51.6, k: 'coinTap' }, { t: 53, k: 'coinTap' }, { t: 54.2, k: 'coinTap' }, { t: 55.3, k: 'coinTap' }, { t: 56.3, k: 'coinTap' },
      { t: 67.5, k: 'clockChime' },
      { t: 71, k: 'metal' },
      // night 2
      { t: 86, k: 'buzz', d: 4.5 }, { t: 91, k: 'buzzDie' },
      { t: 95, k: 'whisper', n: 5 }, { t: 100.5, k: 'whisper', n: 5 },
      { t: 106, k: 'creak' }, { t: 108, k: 'creak' }, { t: 110, k: 'breath' }, { t: 111.6, k: 'breath' },
      { t: 115, k: 'cupSlide' },
      // night 3
      { t: 140, k: 'intercom', d: 2.2 },
      { t: 146, k: 'voice', d: 5 }, { t: 152.5, k: 'voice', d: 2.5 },
      { t: 158, k: 'cloth' },
      { t: 172, k: 'switchClick' },
      { t: 173.5, k: 'laugh' },
      { t: 178, k: 'bang' },
      // night 4
      { t: 209, k: 'clockChime' },
      { t: 219.5, k: 'click' },
      { t: 225, k: 'staticBurst', d: 0.8 },
      { t: 227, k: 'heart' }, { t: 232, k: 'heart' }, { t: 237, k: 'heart' },
      { t: 238, k: 'paperSlide' },
      { t: 243, k: 'paper' },
      // night 5
      { t: 258.2, k: 'bell' },
      { t: 262, k: 'squeak' },
      { t: 272, k: 'rustle' },
      { t: 276, k: 'cloth' },
      { t: 284, k: 'steps', n: 4 },
      { t: 285.5, k: 'sting' },
      { t: 297.5, k: 'inkWrite' },
      { t: 306, k: 'run' },
      { t: 312.5, k: 'slam' }, { t: 313.5, k: 'slam' },
      { t: 319, k: 'sting' },
      { t: 322, k: 'lightOff' }, { t: 323.4, k: 'lightOff' }, { t: 324.8, k: 'lightOff' }, { t: 326.2, k: 'lightOff' },
      { t: 328.7, k: 'glitch' },
      { t: 329.7, k: 'bell' },
    ],
  },
};
