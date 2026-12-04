module.exports = {
  title: 'SECOND PASSENGER',
  duration: 55,
  fps: 30,

  // Beat table (seconds) — every draw/sound cue hangs off these.
  // mir1/mir2/cab2 are the rear-view mirror close-ups; pass/flash/gone are the
  // passenger reveals; brake..close is the pull-over; twin/headTurn/lock the finale.
  beats: {
    mir1: 3.4, pass: 15.0, mir2: 21.6, flash: 24.0, cab2: 26.4, gone: 33.0,
    brake: 35.0, stop: 39.2, engOff: 40.4, door: 41.2, rise: 41.5,
    walk0: 42.9, walk1: 44.5, rearOpen: 45.0, rearShut: 46.6, ret0: 47.0,
    twin: 47.8, headTurn: 49.4, close: 50.7, lock: 51.7, end: 54.4,
  },

  chars: {
    // THE DRIVER — the only figure the camera follows. In the car (x 385,
    // floor y=858) until he steps out at 41.5; on the road (y=880) after.
    // Grip overrides put both hands on the steering-wheel rim at (492,757).
    hero: {
      h: 280,
      pal: 'hero',
      acc: ['hair'],
      seed: 5,
      xk: [
        [0, 385], [41.5, 385], [42.5, 410], [43.0, 408], [44.4, 194],
        [47.0, 194], [47.8, 256], [49.5, 256], [52.1, 262], [52.6, 300], [54.5, 300]
      ],
      yk: [[0, 858], [42.4, 858], [42.7, 880], [55, 880]],
      kfs: [
        [0,    'sit',   { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: 0.04, headTurn: 0.1 }],
        [14.8, 'sit',   { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: 0.04, headTurn: 0.1 }],
        [15.5, 'sit',   { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: -0.02, headTurn: 0.1 }],
        [33.2, 'sit',   { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: -0.02, headTurn: 0.1 }],
        [34.4, 'sit',   { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: 0.06, headTurn: 0.1 }],
        [41.0, 'sit',   { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: 0.06, headTurn: 0.1 }],
        [41.6, 'sit',   { Rs: 50, Re: 30, Ls: 46, Le: 30, hipDrop: 60, lean: 0.24 }],
        [42.5, 'stand', { lean: 0.1, Rs: 10, Re: 10, Ls: 10, Le: 10 }],
        [43.0, 'walkL', {}],
        [44.3, 'walkL', {}],
        [44.8, 'stand', { headTurn: 0.1 }],
        [45.1, 'stand', { Rs: 52, Re: 4, Ls: 12, Le: 10, lean: 0.04 }],
        [45.5, 'stand', { Rs: 92, Re: -8, Ls: 12, Le: 10, lean: 0.1 }],
        [45.9, 'stand', { Rs: 28, Re: 56, Ls: 14, Le: 12, lean: 0.3 }],
        [46.4, 'stand', { Rs: 28, Re: 56, Ls: 14, Le: 12, lean: 0.3 }],
        [46.7, 'stand', { Rs: 84, Re: -6, Ls: 12, Le: 10, lean: 0.12 }],
        [47.0, 'stand', { Rs: 8, Re: 10, Ls: 8, Le: 10, lean: 0.04 }],
        [47.2, 'walk', {}],
        [47.8, 'walk', {}],
        [48.1, 'shock', {}],
        [49.5, 'back', { headTurn: 0.1 }],
        [51.9, 'back', { headTurn: 0.1 }],
        [52.3, 'reachR', { Rs: 44, Re: 4, lean: 0.06 }],
        [52.6, 'reachR', { Rs: 62, Re: -6, lean: 0.1 }],
        [52.9, 'reachR', { Rs: 46, Re: 6, lean: 0.06 }],
        [53.2, 'reachR', { Rs: 64, Re: -6, lean: 0.1 }],
        [53.6, 'reachR', { Rs: 48, Re: 6, lean: 0.05 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [15, 0.4], [24, 0.8], [35, 0.4], [47.8, 0.9]],
      tremble: [[0, 0], [15, 0.3], [24, 0.6], [35, 0.2], [47.8, 0.8]],
    },

    // THE SECOND PASSENGER — near-black rim-lit figure, same skeleton.
    // Front seat (x=445) 15.0-24.0, rear seat (x=265) 24.0-33.0, with
    // stutter-flicker reveals; positions/visibility are engine-side
    // (paxVis) because the reveals are frame-stuttered.
    passenger: {
      h: 280,
      pal: 'ghost',
      acc: ['hair'],
      seed: 13,
      xk: [[0, 445], [24, 265], [33, 445], [55, 445]],
      yk: [[0, 858], [55, 858]],
      kfs: [[0, 'sit', { lean: 0.3, headTurn: 0.12 }]],
      vis: [[0, 0], [15.0, 1], [24.0, 1], [33.0, 0]],
    },

    // THE TWIN — the driver's exact palette, in the driver's seat from 47.8.
    twin: {
      h: 280,
      pal: 'hero',
      acc: ['hair'],
      seed: 21,
      xk: [[0, 385], [55, 385]],
      yk: [[0, 858], [55, 858]],
      kfs: [[0, 'sit', { Rs: 84, Re: -14, Ls: 80, Le: -14, hipDrop: 60, lean: 0.03, headTurn: 0.1 }]],
      vis: [[0, 0], [47.8, 1]],
    },
  },

  scene: [[0, 0]],

  // Camera: [t, cx, cy, z] in world px. Open on the driver (z 2.35), pull in
  // at the first reveal, wide for the pull-over, slow push for the finale.
  shots: [
    [0,    372, 788, 2.35],
    [13.4, 372, 788, 2.35],
    [15.1, 372, 788, 2.62],
    [16.6, 372, 788, 2.42],
    [26.4, 355, 788, 2.3],
    [34.4, 372, 788, 2.4],
    [36.9, 352, 782, 1.42],
    [40.4, 350, 770, 1.5],
    [41.8, 340, 735, 1.85],
    [47.2, 335, 735, 1.85],
    [48.4, 335, 735, 2.0],
    [49.8, 322, 728, 2.3],
    [54.4, 322, 722, 2.75],
  ],

  // [t, text, max window (s), hot?]
  captions: [
    [0.4,  'The mirror shows two people in the car.', 2.9],
    [3.8,  "Only I'm in the car.", 1.8],
    [6.2,  'I checked the seat beside me. Empty.', 2.8],
    [10.2, 'I turned on the radio. Static.', 2.4],
    [13.3, 'A streetlight passed.', 1.6],
    [15.5, 'And he was sitting next to me.', 2.4],
    [18.4, "He didn't speak. He didn't move.", 2.8],
    [21.9, 'I looked in the mirror.', 1.6],
    [24.2, 'He was in the back seat.', 1.9],
    [26.8, 'Close enough to breathe on my neck.', 3.0],
    [30.4, "I didn't turn around.", 1.6],
    [33.3, 'Then... he was gone.', 2.0, 1],
    [36.0, 'I pulled over. I needed air.', 2.4],
    [45.2, 'I checked the back seat. Nobody.', 2.2],
    [47.9, 'I turned back. Someone was in my seat.', 2.6],
    [50.7, 'It was me.', 1.0, 1],
    [52.0, 'The doors were locked. From the outside.', 2.4, 1],
  ],

  chapters: [],

  fx: [],

  // All sound is composed in audio.js from beats + captions; no beds/cues.
  audio: {
    beds: {},
    cues: [],
  },
};
