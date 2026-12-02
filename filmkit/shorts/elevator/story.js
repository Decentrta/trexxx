// ═══════════════════════════════════════════════════════════════════
// FLOOR ZERO — FINAL BUILD — 48 s vertical Short (rendered 1920x1080,
// cropped to 1080x1920 in post.sh). Elevator interior. Stand-only
// stillness (head turns only, xk pinned — no gait). Schema follows
// filmkit/story.js exactly.
// ═══════════════════════════════════════════════════════════════════
module.exports = {
  title: 'FLOOR ZERO',
  duration: 48,
  fps: 30,

  chars: {
    hero: {
      h: 340,
      pal: 'hero',
      acc: ['hair'],
      seed: 5,
      xk: [[0, 900], [48, 900]],
      yk: [[0, 880], [48, 880]],
      kfs: [
        [0,  'stand', { headTurn: 0.15 }],
        [8,  'stand', { headTurn: 0.4 }],
        [16, 'stand', { headTurn: -0.3 }],
        [24, 'stand', { headTurn: 0.5 }],
        [32, 'stand', { headTurn: -0.4 }],
        [40, 'stand', { headTurn: 0.2 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [24, 0.3], [32, 0.5], [40, 0.7]],
      tremble: [[0, 0], [28, 0.3], [36, 0.5], [44, 0.6]],
    },
  },

  scene: [[0, 0]],

  flags: {
    lamp: [[0, 1], [44, 0], [46, 1]],
    door: [[0, 0], [24, 1], [48, 1]],
  },

  shots: [
    [0,  900, 560, 1.5],
    [4,  850, 580, 1.3],
    [8,  900, 540, 1.6],
    [12, 800, 600, 1.2],
    [16, 900, 560, 1.5],
    [20, 950, 550, 1.4],
    [24, 850, 590, 1.3],
    [28, 900, 560, 1.6],
    [32, 800, 580, 1.2],
    [36, 900, 550, 1.5],
    [40, 850, 570, 1.4],
    [44, 900, 560, 1.3],
  ],

  captions: [
    [1,  'Service elevator. 3:41 AM.', 3.5],
    [6,  'The indicator reads 0.', 3, '#c4463a'],
    [10, 'There is no Floor Zero.', 3.5],
    [14, 'The indicator flickers. 0. -1. 0.', 4, '#c4463a'],
    [19, 'He does not look at it.', 3],
    [24, 'The doors open.', 3],
    [28, 'Empty corridor. A light at the far end.', 4],
    [33, 'He presses every button.', 3.5],
    [38, 'Nothing happens.', 3],
    [42, 'The light goes out.', 3, '#c4463a'],
    [45, 'When it comes back, he is gone.', 3, '#c4463a'],
  ],

  chapters: [],

  fx: [
    { type: 'flash', t: 44, d: 0.15, a: 0.3 },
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
