// ═══════════════════════════════════════════════════════════════════════
// THE MIRROR, THE LAG — 60 s vertical Short. Bathroom. 2.5D set, 2D hero.
// The reflection (chars.refl) lives in the past: engine evaluates its pose
// and position at t - lag(t). The lag GROWS over the film.
// The reflection mirrors around mirrorX=900, is flipped, and is clipped
// to the mirror glass (world rect 810,480 → 180x220).
// Real ratios: hero h=300 ≈ 1.7 m; counter top 0.9 m ≈ y 722.
// ═══════════════════════════════════════════════════════════════════════
module.exports = {
  title: 'THE MIRROR, THE LAG',
  duration: 60,
  fps: 30,

  chars: {
    hero: {
      h: 300,
      pal: 'hero',
      acc: ['hair'],
      seed: 5,
      // walks in from the left, stops at the sink (x=880, mirror at 900)
      xk: [[0, 660], [6, 880], [60, 880]],
      yk: [[0, 880], [60, 880]],
      kfs: [
        [0,    'walkL'],
        [6,    'stand',   { headTilt: 0.06 }],                       // at the sink
        [8,    'reachR',  { Rs: 145, Re: -105, headTilt: 0.02 }],    // turns the tap
        [10,   'stand'],
        [10.5, 'hands',   { Ls: -98, Le: -142, Rs: 98, Re: 138, headTilt: 0.3 }],   // splashes face — hands calibrated to cheeks
        [12.4, 'hands',   { Ls: -98, Le: -142, Rs: 98, Re: 138, headTilt: 0.3 }],   // hold the wash
        [13.2, 'stand',   { headTilt: 0.04 }],                      // looks up at the glass
        // THE WAVE
        [14,   'reachR',  { Rs: -150, Re: -30, headTilt: 0.02, headTurn: 0.15 }],
        [14.6, 'reachR',  { Rs: -166, Re: -48 }],
        [15.2, 'reachR',  { Rs: -150, Re: -30 }],
        [15.8, 'reachR',  { Rs: -168, Re: -52 }],
        [16.4, 'reachR',  { Rs: -152, Re: -34 }],
        [17,   'stand',   { headTilt: 0.04, headTurn: 0.15 }],       // he stops. it doesn't.
        [19.4, 'stand',   { headTilt: 0.12 }],                       // anticipation dip
        [20,   'stand',   { headTilt: -0.42, headTurn: 0 }],         // looks up (camera rises with him)
        [22.8, 'stand',   { headTilt: -0.42, headTurn: 0 }],         // hold the look
        [24,   'stand',   { headTilt: -0.05, headTurn: 0.1 }],
        [25.3, 'stand',   { headTilt: 0.12 }],                       // beat before committing
        [26,   'stand',   { headTilt: -0.55, headTurn: 0 }],         // looks at the ceiling
        [30,   'stand',   { headTilt: -0.55, headTurn: 0 }],
        [31,   'stand',   { headTilt: -0.2, headTurn: -0.05 }],      // coming back down
        [32,   'stand',   { headTilt: 0.06, headTurn: -0.15 }],      // looks back at the mirror
        [36,   'stand',   { headTilt: 0.06, headTurn: -0.15 }],
        [37.3, 'stand',   { headTilt: 0.14 }],                       // anticipation dip
        [38,   'stand',   { headTilt: -0.58, headTurn: 0 }],         // looks up again
        [44,   'shock',   { headTilt: -0.3, headTurn: -0.1 }],       // flinch
        [46,   'frozen',  { headTilt: -0.55, headTurn: 0 }],         // frozen, staring up
        [60,   'frozen',  { headTilt: -0.55, headTurn: 0 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [24, 0.2], [36, 0.5], [48, 0.85], [58, 0.95]],
      tremble: [[0, 0], [28, 0.15], [40, 0.5], [52, 0.85], [58, 1]],
    },

    // THE REFLECTION — same body, delayed, mirrored, behind glass.
    // Its kfs copy the hero's beats until t=27, then it starts DISOBEYING.
    refl: {
      h: 300,
      pal: 'hero',
      acc: ['hair'],
      seed: 5,
      lag: [[0, 0.5], [18, 0.85], [30, 1.3], [42, 2.0], [52, 2.9]],
      mirrorX: 900,          // drawn at 2*900 - x  →  920 when hero is at 880
      flip: true,            // mirrored left-right
      clip: [810, 480, 180, 220],  // inside the mirror glass only
      xk: [[0, 660], [6, 880], [60, 880]],
      yk: [[0, 880], [60, 880]],
      al: [[0, 0.88]],
      vis: [[0, 0], [5.5, 0], [7, 1], [60, 1]],
      kfs: [
        [0,    'walkL'],
        [6,    'stand',   { headTilt: 0.06 }],
        [8,    'reachR',  { Rs: 145, Re: -105, headTilt: 0.02 }],
        [10,   'stand'],
        [10.5, 'hands',   { Ls: -98, Le: -142, Rs: 98, Re: 138, headTilt: 0.3 }],
        [12.4, 'hands',   { Ls: -98, Le: -142, Rs: 98, Re: 138, headTilt: 0.3 }],
        [13.2, 'stand',   { headTilt: 0.04 }],
        [14,   'reachR',  { Rs: -150, Re: -30, headTilt: 0.02, headTurn: 0.15 }],
        [14.6, 'reachR',  { Rs: -166, Re: -48 }],
        [15.2, 'reachR',  { Rs: -150, Re: -30 }],
        [15.8, 'reachR',  { Rs: -168, Re: -52 }],
        [16.4, 'reachR',  { Rs: -152, Re: -34 }],
        // it KEEPS waving after the hero stops at 17 (its own arm, still going)
        [17.2, 'reachR',  { Rs: -166, Re: -48 }],
        [17.9, 'reachR',  { Rs: -150, Re: -30 }],
        [18.6, 'reachR',  { Rs: -164, Re: -50 }],
        [19.3, 'stand',   { headTilt: 0.04, headTurn: 0.15 }],
        [20,   'stand',   { headTilt: -0.42, headTurn: 0 }],
        [24,   'stand',   { headTilt: -0.05, headTurn: 0.1 }],
        [26,   'stand',   { headTilt: -0.55, headTurn: 0 }],
        // ── it stops copying ──
        [27.2, 'stand',   { headTilt: -0.02, headTurn: -0.45 }],  // looks AT him while he looks at the ceiling
        [31,   'stand',   { headTilt: -0.02, headTurn: -0.45 }],
        [33.3, 'stand',   { headTilt: -0.5, headTurn: 0 }],       // looks UP while he looks at the mirror
        [38,   'stand',   { headTilt: -0.5, headTurn: 0 }],
        [40,   'stand',   { headTilt: -0.02, headTurn: -0.45 }],  // staring at him when he looks up
        [60,   'stand',   { headTilt: -0.02, headTurn: -0.45 }],
      ],
      sweat: [[0, 0]],
      tremble: [[0, 0]],
    },
  },

  scene: [[0, 0]],

  flags: {
    water: [[0, 0], [8.5, 0], [9, 1], [12.5, 0], [60, 0]],   // water only after he turns the tap
    lamp: [[0, 1]],
  },

  // 14 shots. Director pass: when he looks up, the CAMERA TILTS UP and the
  // ceiling is shown (flush light, water stain, vent). Wide walk-in with
  // feet in frame, then mirror close-ups and two ceiling reveals.
  shots: [
    [0,   790, 640, 1.35],
    [5,   880, 610, 1.55],
    [10,  900, 580, 1.8],
    [14,  895, 570, 1.9],
    [18.5, 900, 510, 1.95],   // camera starts rising with his eyes
    [20,  900, 468, 2.0],     // LOOKING UP: ceiling + flush light in frame
    [24,  900, 560, 2.0],     // back level at the glass
    [26,  900, 455, 2.05],    // he stares at the ceiling — full reveal
    [30,  902, 458, 2.12],    // slow push-in while it looks at him
    [32,  890, 565, 1.95],    // he snaps back to the mirror
    [38,  900, 462, 2.1],     // up again — ceiling, stain, vent
    [44,  895, 560, 2.0],     // flinch down
    [50,  900, 482, 2.2],     // final: ceiling + mirror + him
    [56,  900, 470, 2.3],
  ],

  captions: [
    [1,    '3:41 AM. You get up to wash your face.', 3.8],
    [6.5,  'The mirror has always been slightly wrong.', 3.8],
    [12.5, 'You wave. It waves. Half a second late.', 3.5],
    [17.5, 'You stop. It keeps waving.', 3, '#d93434'],
    [23.5, 'You look up. It looks up.', 3],
    [27.5, 'You look at the ceiling. It looks at you.', 3.5, '#d93434'],
    [33,   'You look at the mirror. It looks at the ceiling.', 3.5, '#d93434'],
    [38.5, 'You look up. It is looking at you.', 3.5, '#d93434'],
    [46,   'The lag is growing.', 3],
    [50,   'Half a second. A second. Two.', 3.5, '#d93434'],
    [55,   'It is not your reflection anymore.', 4, '#d93434'],
  ],

  chapters: [],

  fx: [
    { type: 'glitch', t: 17.8, d: 0.35 },
    { type: 'glitch', t: 40.2, d: 0.3 },
    { type: 'shake',  t: 44,   d: 0.45, amp: 6 },
    { type: 'flash',  t: 55.2, d: 0.12, a: 0.25 },
    { type: 'glitch', t: 56.5, d: 0.5 },
  ],

  audio: {
    beds: {
      hum: [[0, 0], [1, 0.4], [54, 0.35], [57, 0.15], [60, 0]],
      pad: [[0, 0], [5, 0.3], [26, 0.45], [40, 0.55], [54, 0.5], [58, 0.25], [60, 0]],
    },
    cues: [
      { t: 6.5,  kind: 'thud' },   // sets the bag down / exhale
      { t: 10.2, kind: 'ping' },   // water
      { t: 14,   kind: 'ping' },
      { t: 17.6, kind: 'sting' },  // it keeps waving
      { t: 21,   kind: 'thud' },   // the reflection's late look-up lands
      { t: 27.6, kind: 'sting' },  // it looks at you
      { t: 33.5, kind: 'ping' },
      { t: 40.3, kind: 'sting' },  // it is looking at you
      { t: 44.1, kind: 'sting' },  // flinch
      { t: 56.2, kind: 'sting' },  // final image
    ],
  },
};
