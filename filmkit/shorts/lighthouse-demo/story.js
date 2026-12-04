// ═══════════════════════════════════════════════════════════════════════════
// LIGHTHOUSE DEMO — "What Did a Roman Lighthouse Keeper Actually Do All Day?"
// 120s School A (paper & ink) explainer demo. tone: 'paper' gates off the
// dark grade/grain/vignette in engine.js; one accent colour (#c1452f) on
// flame / alarm / cards only.
//
// Structure: cold open (0-12) · title card (12-20) · ACT 1 the climb
// (20-55) · ACT 2 the work (55-85) · ACT 3 the stakes (85-105) · close
// (105-120). Only 3 hard cuts (12, 20, end card) — everything else resolves
// through continuously smoothed camera tracks with permanent micro-drift.
// ═══════════════════════════════════════════════════════════════════════════
module.exports = {
  title: 'What Did a Roman Lighthouse Keeper Actually Do All Day?',
  duration: 120,
  fps: 30,
  tone: 'paper',

  chars: {
    // THE KEEPER — the only character. h 280 = 175 cm at 1.6 px/cm.
    // Grips solved with the IK grid search (real drawStick):
    //   trim  → wick (1160,275) at x 1128: Rs -62   / Re 116
    //   pour  → can  (1112,272) at x 1128: Rs -78.5 / Re 92
    //   polish→ pane (1205,262) at x 1148: Rs  94   / Re -123.5
    // Work beats alternate two nearby grips so poseAt eases a real
    // hand motion (wipe / tilt / pinch) instead of a frozen hold.
    keeper: {
      h: 280,
      pal: 'ink',
      acc: ['coat'],
      seed: 7,
      xk: [
        [0, 950], [18.6, 950], [20.6, 1120], [26, 1135], [31, 1150],
        [36, 1160], [42, 1165], [44, 1150], [48, 1128], [74, 1128],
        [75, 1148], [84, 1148], [84.6, 1148], [85.4, 1100], [104, 1100],
        [104.6, 1100], [105.4, 1162], [113, 1122], [114, 1135], [120, 1135],
      ],
      yk: [[0, 880], [20.6, 880], [42, 420], [104, 420], [105.4, 420], [113, 880], [120, 880]],
      kfs: [
        [0,    'stand',  { headTurn: 0.25 }],
        [4,    'stand',  { headTurn: 0.18 }],
        [12,   'stand',  { headTurn: 0.3 }],
        [16,   'stand',  { headTurn: 0.22 }],
        [18.6, 'walk'],
        [20.6, 'climb'],
        [42,   'arrive'],
        [44,   'stand',  { headTurn: 0.15 }],
        [48,   'trim',   { Rs: -62, Re: 116 }],
        [50,   'trim',   { Rs: -56, Re: 108 }],
        [52,   'trim',   { Rs: -62, Re: 116 }],
        [54,   'trim',   { Rs: -56, Re: 108 }],
        [56,   'trim',   { Rs: -62, Re: 116 }],
        [58,   'trim',   { Rs: -58, Re: 112 }],
        [60,   'trim',   { Rs: -64, Re: 118 }],
        [62,   'trim',   { Rs: -60, Re: 114 }],
        [64,   'pour',   { Rs: -78.5, Re: 92 }],
        [66,   'pour',   { Rs: -73, Re: 85 }],
        [68,   'pour',   { Rs: -78.5, Re: 92 }],
        [70,   'pour',   { Rs: -74, Re: 87 }],
        [72,   'pour',   { Rs: -78.5, Re: 92 }],
        [74,   'polish', { Rs: 94, Re: -123.5 }],
        [76,   'polish', { Rs: 86, Re: -112 }],
        [78,   'polish', { Rs: 94, Re: -123.5 }],
        [80,   'polish', { Rs: 86, Re: -112 }],
        [82,   'polish', { Rs: 94, Re: -123.5 }],
        [84,   'stand',  { headTurn: -0.2 }],
        [85.5, 'shock',  { headTurn: -0.4 }],
        [95,   'stare',  { headTurn: -0.45 }],
        [103,  'stand',  { headTurn: 0.1 }],
        [104.6, 'stand', { headTurn: 0.2 }],
        [105.4, 'climb'],
        [113,  'stand',  { headTurn: -0.35 }],
        [120,  'stand',  { headTurn: -0.3 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [30, 0.15], [48, 0.2], [75, 0.28]],
      tremble: [[0, 0]],
    },
  },

  // face track — independent of body pose; engine draws the overlay on the
  // head circle from S._dbg.hands.keeper.head
  face: [
    [0.0, 'neutral'],
    [4.0, 'focused'],
    [20.0, 'strain'],
    [31.0, 'exhausted'],
    [42.0, 'focused'],
    [55.0, 'focused'],
    [65.0, 'neutral'],
    [75.0, 'smug'],
    [85.0, 'shock'],
    [95.0, 'focused'],
    [105.0, 'neutral'],
    [110.0, 'focused'],
  ],

  flags: {
    // the flame takes the accent colour from the work act on
    flame: [[0, 0], [55, 1]],
    // storm rolls in for the stakes act (rain, big waves, the ship)
    storm: [[0, 0], [84.5, 0], [86, 1]],
    // accent alarm pulse behind the keeper as he sees the ship
    alarm: [[0, 0], [85.3, 0], [85.8, 1], [89.5, 1], [90.5, 0]],
  },

  // camera: continuous smoothed tracks per segment; HARD CUTS only at 12
  // (title) and 20 (act 1) — the end card at 113.5 is the third. cx/cy/z
  // never fully hold: micro-drift is added in the engine.
  hardCuts: [12, 20],
  shots: [
    [0,    940, 700, 1.05],   // cold open: keeper on the rock, tower right
    [5,    920, 690, 1.2],
    [11.9, 905, 685, 1.25],
    [12,   960, 620, 0.9],    // title card (paper covers the frame)
    [19.9, 960, 620, 0.9],
    [20,   1115, 800, 1.5],   // HARD CUT: the stairs, climb starts
    [26,   1130, 700, 1.35],
    [31,   1145, 600, 1.25],
    [37,   1150, 500, 1.15],
    [42,   1150, 420, 1.1],   // arrives at the gallery
    [48,   1145, 320, 1.5],   // lantern room: the work
    [54.9, 1145, 320, 1.5],
    [55,   1150, 300, 1.6],   // CU: trim the wick
    [65,   1145, 305, 1.45],  // pour the oil
    [75,   1150, 295, 1.55],  // polish the pane
    [84.9, 1150, 295, 1.55],
    [85,   900, 620, 0.85],   // HARD CUT: pull wide — the storm
    [93,   850, 640, 0.72],   // widest shot: ship + rocks (parallax)
    [104.9, 850, 640, 0.72],
    [105,  1000, 640, 0.95],  // bookend return
    [112,  985, 680, 1.0],
    [119,  965, 690, 1.02],
  ],

  // on-screen data overlays: 3 numbers + 1 archival citation
  overlays: [
    { t: 40, text: '266 steps', d: 3.2 },
    { t: 62, cite: 'Source: Roman lighthouse maintenance records; Pharos studies', d: 2.6 },
    { t: 70, text: '40 glass panels, hand-polished nightly', d: 3.2 },
    { t: 100, text: '300+ ships depended on this light', d: 3.2 },
  ],

  titleCard: [12, 20],
  endCard: [113.5, 120],

  captions: [
    [0.8,  'Before sunrise, before the harbour wakes...', 3.0],
    [4.0,  'one man keeps 300 ships off the rocks.', 3.4, '#c1452f'],
    [20.5, '266 steps. Every morning. Rain or ice.', 4.2],
    [40.5, 'Miss one night, and a ship misses the light.', 3.4],
    [55.5, 'He trims the wick. Refills the oil by hand.', 4.2],
    [62.5, '40 panes of glass, polished every night.', 3.6],
    [70.5, 'One smudge, and the light blurs into nothing.', 3.6],
    [85.5, 'Get it wrong, and a season of cargo', 2.0],
    [87.7, 'meets the rocks.', 2.6, '#c1452f'],
    [100.5, '300 ships depended on this flame.', 3.4],
    [106.5, 'Tomorrow: the same 266 steps again.', 2.6],
    [109.3, 'That was the job.', 3.0, '#c1452f'],
  ],

  chapters: [],

  fx: [
    { type: 'shake', t: 86, d: 0.5, amp: 3 },   // the wave hits the rock
  ],

  audio: {
    beds: {
      hum:   [[0, 0]],                               // no room tone outdoors
      wind:  [[0, 0.1], [120, 0.1]],
      pad:   [[0, 0]],                               // no dread pad — paper tone
      waves: [[0, 0], [2, 0.16], [84, 0.16], [86, 0.3], [104, 0.24], [120, 0.16]],
    },
    cues: [
      { t: 12,   kind: 'ping' },
      { t: 20,   kind: 'thud' },                     // climb starts
      { t: 40,   kind: 'ping' },
      { t: 55,   kind: 'bell' },                     // the light takes the flame
      { t: 70,   kind: 'ping' },
      { t: 86,   kind: 'thud' },                     // wave strike
      { t: 100,  kind: 'ping' },
      { t: 106.5, kind: 'ping' },
    ],
  },

  sections: [
    { name: 'cold_open', start: 0, end: 12 },
    { name: 'title_card', start: 12, end: 20 },
    { name: 'act1_climb', start: 20, end: 55 },
    { name: 'act2_work', start: 55, end: 85 },
    { name: 'act3_stakes', start: 85, end: 105 },
    { name: 'close_cta', start: 105, end: 120 },
  ],
};
