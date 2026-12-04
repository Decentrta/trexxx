// ═══════════════════════════════════════════════════════════════════════
// FILMKIT — example story (24 s demo) + full schema reference
//
// For a real film: duration: 360 (six acts of 60 s), and follow the
// beat/act structure in README.md. This file IS the schema documentation.
// ═══════════════════════════════════════════════════════════════════════
module.exports = {
  title: 'YOUR FILM TITLE',
  duration: 24,          // seconds — real films use 360 (6:00)
  fps: 30,

  // ── characters ─────────────────────────────────────────────────────
  // xk: [t, x] smooth keyframes (world px). yk: [t, y] (GY = 880 is floor).
  // kfs: [t, poseName, overrides?] — pose blend starts AT t (blend ~2 s to
  //      the next key). NEVER move xk during lie/sit poses (ghost-slide bug):
  //      arrive first, THEN switch pose. Walk speeds 40–120 px/s.
  // vis: [t, 0|1] · sweat/tremble: [t, 0..1] · al: [t, 0..1] fade
  // acc: ['hair', ...] accessories · pal: palette key from rig.js PAL
  // noStep: true → gait disabled (for sleeping/prop figures)
  chars: {
    hero: {
      h: 280, pal: 'hero', acc: ['hair'], seed: 5,
      xk: [[0, 500], [3, 500], [6, 700], [9, 700], [24, 700]],
      yk: [[0, 880], [24, 880]],
      kfs: [
        [0, 'stand'], [3, 'walk'], [7, 'stand'],
        [12, 'sit'], [24, 'sit'],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [12, 0.5]],
      tremble: [[0, 0], [12, 0.4]],
    },
  },

  // ── camera ─────────────────────────────────────────────────────────
  // shots: [t, cx, cy, z] — camera drifts +8px/+1.2% per shot automatically.
  // World: floor GY=880, ceiling CEIL=464. A h:280 figure spans y 600–880.
  // Keep the subject at least 1/3 of the frame away from the screen edge.
  shots: [
    [0, 600, 640, 0.95], [6, 640, 650, 1.1],
    [13, 700, 660, 1.3], [20, 700, 650, 1.0],
  ],

  // ── flags (read in engine via R.<name>; add as many as you need) ──
  flags: {
    lamp: [[2, 0], [3, 1], [16, 1], [17, 0]],
    gear: [[0, 0]],
  },
  // scene switch for drawWorld (0 = room, add more worlds in engine)
  scene: [[0, 0]],

  // ── captions: [t, txt, seconds, color?] ──
  captions: [
    [3.5, 'An example beat.', 3],
    [14, 'Another beat.', 3],
  ],

  // ── chapter cards: {t, txt, sub, d, red, noHead} ──
  chapters: [
    { t: 11.5, txt: 'ACT EXAMPLE', sub: 'one card per act', d: 3 },
  ],

  // ── fx: shake(t,d,amp) · flash(t,d,a) · glitch(t,d) · iris(t,d,close) ──
  fx: [
    { type: 'shake', t: 12, d: 0.5, amp: 9 },
    { type: 'iris', t: 22.5, d: 1.5, close: true },
  ],

  // ── audio ──────────────────────────────────────────────────────────
  // beds: name → [t, gain 0..1] env at 100 ms resolution. Bed names must
  // exist in audio.js. cues: {t, kind} one-shot sounds (kinds in audio.js).
  audio: {
    beds: {
      hum: [[0, 0], [1, 0.5], [22, 0.4], [24, 0]],
    },
    cues: [
      { t: 3, kind: 'ping' },
      { t: 12, kind: 'thud' },
      { t: 17, kind: 'sting' },
    ],
  },
};
