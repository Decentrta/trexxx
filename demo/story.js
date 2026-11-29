// ═══════════════════════════════════════════════════════════════════════════
// THE NIGHT SHIFT — 60 s style demo built on FILMKIT
// One room, one hanging bulb, one door. Shows the full style: planted gait,
// pose-driven acting, light-out beat, procedural audio, chapter cards.
// ═══════════════════════════════════════════════════════════════════════════
module.exports = {
  title: 'THE NIGHT SHIFT',
  duration: 60,
  fps: 30,

  chars: {
    watchman: {
      h: 280, pal: 'hero', acc: ['hair'], seed: 5,
      xk: [[0, 420], [4.5, 420], [11, 700], [36, 700], [47, 1150], [60, 1150]],
      yk: [[0, 880], [60, 880]],
      kfs: [
        [0, 'stand'], [4.5, 'walk'], [11, 'stand'],
        [13, 'sit'], [16, 'write'], [27, 'write'], [29, 'sit'],
        [33, 'shock'], [35.5, 'stand'], [38, 'walkL'], [46.5, 'stand'],
        [48, 'frozen'], [60, 'frozen'],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [30, 0.2], [34, 0.8], [48, 1]],
      tremble: [[0, 0], [32, 0], [34, 0.6], [48, 1]],
    },
  },

  shots: [
    [0, 500, 640, 0.95], [5, 700, 640, 1.05], [14, 790, 620, 1.3],
    [33, 810, 610, 1.45], [38, 1000, 630, 1.1], [49, 1170, 620, 1.35],
    [56, 1180, 620, 1.3],
  ],

  flags: {
    bulb: [[0, 1], [31.5, 1], [32, 0], [32.3, 1], [32.8, 0], [33.1, 1], [33.5, 0], [60, 0]],
    doorAjar: [[49, 0], [50.2, 1], [60, 1]],
  },
  scene: [[0, 0]],

  captions: [
    [5.5, '11:58 PM. The last shift.', 3.5],
    [16, 'Log every hour. Touch nothing.', 3.5],
    [30, 'The bulb has never flickered. Not once in nine years.', 4],
    [34.5, 'Until tonight.', 3, '#d93434'],
    [44.5, 'Something is knocking from the other side.', 3.5],
    [52.5, 'It knows he is alone.', 3.5, '#d93434'],
  ],

  chapters: [
    { t: 0.5, txt: 'THE NIGHT SHIFT', sub: 'a filmkit style demo', d: 4, noHead: true },
  ],

  fx: [
    { type: 'flash', t: 33.5, d: 0.25, a: 0.5 },
    { type: 'shake', t: 49.5, d: 0.4, amp: 8 },
    { type: 'shake', t: 51.5, d: 0.45, amp: 11 },
    { type: 'iris', t: 57.5, d: 2, close: true },
  ],

  audio: {
    beds: {
      hum: [[0, 0], [1, 0.5], [31.5, 0.45], [33.5, 0], [60, 0]],
      pad: [[0, 0], [33.5, 0], [36, 0.5], [57, 0.6], [60, 0]],
      wind: [[0, 0], [44, 0], [47, 0.35], [60, 0.3]],
    },
    cues: [
      { t: 16, kind: 'ping' },
      { t: 32, kind: 'pop' },
      { t: 32.8, kind: 'pop' },
      { t: 33.5, kind: 'thud' },
      { t: 49.5, kind: 'knock' },
      { t: 51.5, kind: 'knock' },
      { t: 53.5, kind: 'whisper' },
      { t: 59.2, kind: 'thud' },
    ],
  },
};
