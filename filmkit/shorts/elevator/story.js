// ═══════════════════════════════════════════════════════════════════════
// FLOOR ZERO — 48 s vertical Short (rendered 1920x1080, cropped to
// 1080x1920 in post.sh; the character is authored to stay inside the
// 608px-wide center crop: x 850-950, camera cx 800-950).
// Schema follows filmkit/story.js exactly.
// ═══════════════════════════════════════════════════════════════════════
module.exports = {
  title: 'FLOOR ZERO',
  duration: 48,
  fps: 30,

  chars: {
    hero: {
      h: 340, pal: 'hero', acc: ['hair'], seed: 5,
      xk: [[0, 900], [48, 900]],
      yk: [[0, 880], [48, 880]],
      kfs: [
        [0,  'stand', { headTurn: 0.15 }],
        [8,  'stand', { headTurn: 0.35 }],
        [16, 'stand', { headTurn: -0.2 }],
        [24, 'stand', { headTurn: 0.45 }],
        [32, 'stand', { headTurn: -0.35 }],
        [40, 'stand', { headTurn: 0.2 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [24, 0.3], [32, 0.8], [40, 0.6], [48, 0.9]],
      tremble: [[0, 0], [24, 0.2], [30, 0.9], [42, 0.5], [48, 0.7]],
    },
  },

  scene: [[0, 0]],

  flags: {
    lamp: [[0, 1]],
    gear: [[0, 1]],
    door: [[0, 0], [24, 1], [48, 1]],
  },

  shots: [
    [0, 900, 560, 1.5], [4, 850, 580, 1.3], [8, 900, 540, 1.6],
    [12, 800, 600, 1.2], [16, 900, 560, 1.5], [20, 950, 550, 1.4],
    [24, 850, 590, 1.3], [28, 900, 560, 1.6], [32, 800, 580, 1.2],
    [36, 900, 550, 1.5], [40, 850, 570, 1.4], [44, 900, 560, 1.3],
  ],

  captions: [
    [1, 'If the service elevator stops at Floor Zero.', 3.5],
    [5, 'Do not step out.', 2.5, '#d93434'],
    [9, 'The doors will open to an empty corridor.', 3.5],
    [14, 'You will hear someone calling your name from the left.', 4],
    [19, 'Look only to the right.', 3, '#d93434'],
    [24, 'If you make eye contact with the reflection,', 3.5],
    [28, 'press all buttons at once.', 3, '#d93434'],
    [33, 'Because if the doors close before you do,', 3.5],
    [38, 'you are not the one riding it back up.', 4, '#d93434'],
  ],

  chapters: [],

  fx: [
    { type: 'shake', t: 28, d: 0.5, amp: 7 },
    { type: 'glitch', t: 38, d: 0.4 },
  ],

  audio: {
    beds: {
      hum: [[0, 0], [1, 0.5], [46, 0.4], [48, 0]],
      pad: [[0, 0], [4, 0.3], [24, 0.5], [36, 0.4], [46, 0.2], [48, 0]],
    },
    cues: [
      { t: 2, kind: 'ping' },
      { t: 8, kind: 'thud' },
      { t: 14, kind: 'ping' },
      { t: 22, kind: 'thud' },
      { t: 28, kind: 'sting' },
      { t: 36, kind: 'thud' },
      { t: 42, kind: 'sting' },
    ],
  },
};
