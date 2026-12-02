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
        [0,    'stand',  { headTurn: 0.15 }],
        [8,    'stand',  { headTurn: 0.4 }],
        [16,   'stand',  { headTurn: -0.3 }],
        [24,   'stand',  { headTurn: 0.5 }],
        [32,   'stand',  { headTurn: -0.4 }],
        // He ACTUALLY presses the buttons: repeated left-arm jabs at the
        // panel (x=800, to his left). Voice seg5 runs 33.3-37.9s.
        [33,   'reachL', { headTurn: -0.4, Ls: -80, Le: -6 }],
        [33.9, 'stand',  { headTurn: -0.4 }],
        [34.7, 'reachL', { headTurn: -0.4, Ls: -85, Le: -12 }],
        [35.5, 'stand',  { headTurn: -0.4 }],
        [36.2, 'reachL', { headTurn: -0.4, Ls: -76, Le: -2 }],
        [36.9, 'reachL', { headTurn: -0.4, Ls: -88, Le: -15 }],
        [37.6, 'stand',  { headTurn: -0.4 }],
        [38.4, 'reachL', { headTurn: -0.4, Ls: -82, Le: -8 }],
        [40,   'stand',  { headTurn: -0.35 }],
        [44,   'stand',  { headTurn: -0.2 }],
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
  },

  // 13 shots. Camera pans RIGHT toward the door at t=24-28.
  shots: [
    [0,  860, 560, 1.5],
    [4,  840, 580, 1.3],
    [8,  860, 540, 1.6],
    [12, 820, 600, 1.2],
    [16, 860, 560, 1.5],
    [20, 900, 550, 1.4],
    [24, 920, 600, 1.2],
    [28, 970, 580, 1.5],
    [32, 860, 580, 1.2],
    [36, 900, 550, 1.5],
    [40, 860, 570, 1.4],
    [44, 900, 600, 1.1],
    [46, 900, 580, 1.3],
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
