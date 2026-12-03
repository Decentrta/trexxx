// ═══════════════════════════════════════════════════════════════════
// FLOOR ZERO — FINAL BUILD v2 — 48 s vertical Short. Elevator interior.
// Character at x=860 (left). Door at x=970 (right). No overlap.
// Corridor visible. Door slides open smoothly t=24→26.
// Character disappears during the darkness (t=44→46).
// Schema follows filmkit/story.js exactly.
// ═══════════════════════════════════════════════════════════════════
module.exports = {
  title: 'FLOOR ZERO',
  duration: 48,
  fps: 30,

  chars: {
    hero: {
      h: 300, // shorter than the 350-tall door: real-life ratio
      pal: 'hero',
      acc: ['hair'],
      seed: 5,
      // Character at x=860 (left). Door at x=970 (right). No overlap.
      xk: [[0, 860], [48, 860]],
      yk: [[0, 880], [48, 880]],
      // One pose. Head turns only. No arm flailing.
      kfs: [
        // Expression beats: headTilt/headTurn change every few seconds,
        // sharply at the flicker and the blackout.
        [0,    'stand',  { headTurn: 0.15, headTilt: 0.03 }],
        [8,    'stand',  { headTurn: 0.4,  headTilt: -0.07 }],   // looks UP at the indicator
        [14,   'stand',  { headTurn: -0.1, headTilt: 0.12 }],    // flicker: flinch, head drops
        [15,   'stand',  { headTurn: -0.3, headTilt: -0.09 }],   // quick glance
        [17,   'stand',  { headTurn: -0.35, headTilt: 0.16 }],   // chin down: refuses to look
        [24,   'stand',  { headTurn: 0.5,  headTilt: -0.11 }],   // doors open: head snaps up
        [32,   'stand',  { headTurn: -0.4, headTilt: 0.05 }],
        // He ACTUALLY presses the buttons: the hand walks DOWN the panel,
        // one calibrated Ls/Le per button so the fingertip lands ON each
        // button (panel x=800, buttons y=692+13i). Voice seg5 runs 33.3-37.9s.
        [33,   'reachL', { headTurn: -0.4, headTilt: 0.08, Ls: -113, Le: 132 }], // btn1 (692)
        [33.8, 'stand',  { headTurn: -0.4, headTilt: 0.05 }],
        [34.6, 'reachL', { headTurn: -0.4, headTilt: 0.10, Ls: -98,  Le: 120 }], // btn2 (705)
        [35.3, 'stand',  { headTurn: -0.4, headTilt: 0.05 }],
        [36.0, 'reachL', { headTurn: -0.4, headTilt: 0.07, Ls: -86,  Le: 108 }], // btn3 (718)
        [36.7, 'reachL', { headTurn: -0.4, headTilt: 0.12, Ls: -74,  Le: 93  }], // btn4 (731)
        [37.4, 'reachL', { headTurn: -0.4, headTilt: 0.09, Ls: -59,  Le: 69  }], // btn5 (744)
        [38.1, 'reachL', { headTurn: -0.4, headTilt: 0.12, Ls: -44,  Le: 42  }], // btn6 (757)
        [38.8, 'reachL', { headTurn: -0.4, headTilt: 0.09, Ls: -20,  Le: -3  }], // btn7 (770, lit red)
        [40,   'stand',  { headTurn: -0.35, headTilt: 0.02 }],
        [42,   'stand',  { headTurn: -0.2, headTilt: -0.12 }],   // looks up: the light is dying
        [44,   'shock',  { headTurn: -0.15, headTilt: -0.16 }],  // blackout: flinches back
        [44.7, 'frozen', { headTurn: -0.1 }],                    // frozen in the dark
        [46,   'frozen', { headTurn: -0.1 }],
      ],
      // Character disappears during the darkness (t=44 to t=46)
      vis: [[0, 1], [44, 1], [45, 0], [48, 0]],
      sweat: [[0, 0], [24, 0.3], [32, 0.5], [40, 0.7]],
      tremble: [[0, 0], [28, 0.3], [36, 0.5], [44, 0.6]],
    },
  },

  scene: [[0, 0]],

  flags: {
    lamp: [[0, 1], [44, 0], [46, 1]],
    door: [[0, 0], [24, 1], [48, 1]],
    gear: [[0, 1]],
  },

  // 13 shots. Camera pans RIGHT toward the door at t=24-28.
  // Tighter framing: character + elevator fill the frame, feet never cropped.
  // Rule: cy >= 880 - 495/z keeps feet above the bottom edge at zoom z.
  shots: [
    [0,  900, 640, 1.8],
    [4,  880, 650, 1.7],
    [8,  910, 630, 1.9],
    [12, 870, 660, 1.6],
    [16, 910, 640, 1.8],
    [20, 920, 650, 1.7],
    [24, 930, 660, 1.6],
    [28, 960, 640, 1.8],
    [32, 870, 660, 1.6],
    [36, 880, 650, 1.7],
    [40, 900, 640, 1.8],
    [44, 920, 660, 1.6],
    [46, 910, 650, 1.8],
  ],

  captions: [
    [1,    'Service elevator. 3:41 AM.', 3.5],
    [6,    'The indicator reads 0.', 3, '#c4463a'],
    [10,   'There is no Floor Zero.', 3.5],
    [14,   'The indicator flickers. 0. -1. 0.', 4, '#c4463a'],
    [19,   'He does not look at it.', 3],
    [24,   'The doors open.', 3],
    [28,   'Empty corridor. A light at the far end.', 4],
    [33,   'He presses every button.', 3.5],
    [38,   'Nothing happens.', 3],
    [42,   'The light goes out.', 2, '#c4463a'],
    [45.5, 'When it comes back, he is gone.', 2.5, '#c4463a'],
  ],

  chapters: [],

  fx: [
    { type: 'flash', t: 44, d: 0.1, a: 0.4 },
    { type: 'flash', t: 46, d: 0.1, a: 0.3 },
    { type: 'glitch', t: 14, d: 0.4 },
    { type: 'glitch', t: 16, d: 0.3 },
  ],

  audio: {
    beds: {
      hum: [[0, 0], [1, 0.5], [46, 0.4], [48, 0]],
      pad: [[0, 0], [4, 0.3], [24, 0.5], [36, 0.4], [46, 0.2], [48, 0]],
    },
    cues: [
      { t: 3,  kind: 'ping' },
      { t: 8,  kind: 'thud' },
      { t: 14, kind: 'ping' },
      { t: 22, kind: 'thud' },
      { t: 28, kind: 'sting' },
      { t: 36, kind: 'thud' },
      { t: 44, kind: 'sting' },
    ],
  },
};
