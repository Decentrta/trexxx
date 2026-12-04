module.exports = {
  title: 'SECOND PASSENGER',
  duration: 55,
  fps: 30,

  chars: {
    // THE DRIVER
    hero: {
      h: 280,
      pal: 'hero',
      acc: ['hair'],
      seed: 7,
      // In the car until t=37. Outside from t=41.
      xk: [
        [0, 840], [37, 840], [39, 780], [41, 720],
        [44, 720], [55, 720]
      ],
      yk: [
        [0, 820], [37, 820], [39, 860], [41, 880],
        [55, 880]
      ],
      kfs: [
        [0,  'chair', { headTurn: 0, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [6,  'chair', { headTurn: 0.1, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [9,  'chair', { headTurn: 0.3, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [12, 'chair', { headTurn: 0.5, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [15, 'chair', { headTurn: 0.5, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [18, 'chair', { headTurn: 0.3, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [21, 'chair', { headTurn: 0.5, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [25, 'chair', { headTurn: -0.4, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [29, 'chair', { headTurn: -0.4, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [33, 'chair', { headTurn: 0.1, Ls: 112, Le: -137, Rs: 113.5, Re: -133.5 }],
        [37, 'stand', { headTurn: 0.2 }],
        [41, 'stand', { headTurn: 0.3 }],
        [44, 'stand', { headTurn: 0.5 }],
        [47, 'stand', { headTurn: 0.5 }],
        [51, 'stand', { headTurn: 0.3 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [21, 0.3], [28, 0.5], [44, 0.8]],
      tremble: [[0, 0], [21, 0.2], [44, 0.5], [47, 0.6]],
    },

    // THE SECOND PASSENGER (drowned palette, dark blue-grey)
    passenger: {
      h: 280,
      pal: 'ghost',
      acc: [],
      seed: 13,
      // Passenger seat: x=940. Back seat: x=780. Driver's seat: x=840.
      xk: [
        [0, 940], [21, 940], [25, 780], [29, 780],
        [33, 940], [44, 840], [55, 840]
      ],
      yk: [[0, 820], [55, 820]],
      // Always 'chair' pose. Still. Not moving.
      kfs: [
        [0,  'chair', { headTurn: 0 }],
        [44, 'chair', { headTurn: -0.3 }],
      ],
      // Appears at t=21 (passenger seat), t=25 (back seat),
      // gone t=29-44, appears t=44 (driver's seat)
      vis: [
        [0, 0], [21, 1], [25, 1], [29, 0],
        [44, 1], [55, 1]
      ],
      sweat: [[0, 0]],
      tremble: [[0, 0]],
    },
  },

  scene: [[0, 0]],

  flags: {
    // Driver's door opens at t=37, closes at t=44
    doorOpen: [[0, 0], [37, 1], [44, 0]],
    // Back door opens at t=41, closes at t=44
    backDoor: [[0, 0], [41, 1], [44, 0]],
    // Taillights visible from t=51
    taillights: [[0, 0], [51, 1]],
    // Car is moving (road dashes animate) until t=37
    driving: [[0, 1], [37, 0]],
    // Exterior side-view establishing shot: t=3-6 (dolly-out reveal)
    extCar: [[0, 0], [3, 1], [6, 0]],
  },

  shots: [
    // OPENING: extreme close-up on the driver at the wheel (fills the frame);
    // the 0.9s dolly blend then pulls OUT to the exterior side-view wide (t=3)
    [0,  840, 640, 3.0],
    [3,  880, 660, 1.0],
    [6,  850, 700, 1.5],
    [9,  870, 525, 2.5],
    [12, 880, 680, 1.3],
    [15, 950, 720, 1.6],
    [18, 870, 525, 2.5],
    [21, 950, 720, 1.5],
    [25, 800, 720, 1.4],
    [29, 800, 720, 1.4],
    [33, 880, 660, 1.0],
    [37, 860, 700, 1.1],
    [41, 780, 750, 1.4],
    // spec cx=840; pre-compensated to 730 because +8*13 drift would push the
    // effective centre to 944 and crop the driver (x=720) out of the 656-1264 band
    [44, 730, 700, 1.6],
    [47, 860, 660, 1.0],
    [51, 880, 660, 0.85],
  ],

  captions: [
    [0.5, 'The mirror shows two people in the car.', 3.5],
    [4,   'Only I am in the car.', 3, '#c4463a'],
    [8,   'I check the mirror. Two figures.', 3.5],
    [12,  'I look to the right.', 3],
    [15,  'The seat is empty.', 3],
    [18,  'I look in the mirror. Two figures.', 3.5],
    [21,  'It is in the passenger seat.', 3, '#9fb2c8'],
    [25,  'It is in the back seat.', 3, '#9fb2c8'],
    [29,  'It is gone.', 3],
    [33,  'I drive. I am alone.', 3.5],
    [37,  'I pull over. I get out.', 3.5],
    [41,  'I check the back. Empty.', 3],
    [44,  'I turn to the driver\'s side.', 3],
    [47,  'Someone is in the driver\'s seat.', 3, '#c4463a'],
    [50,  'It is me.', 2.0, '#c4463a'],
    [52,  'The doors are locked.', 2.5, '#c4463a'],
  ],

  chapters: [],

  fx: [
    { type: 'glitch', t: 21, d: 0.3 },
    { type: 'glitch', t: 25, d: 0.3 },
    { type: 'shake',  t: 44, d: 0.4, amp: 5 },
    { type: 'flash',  t: 44, d: 0.1, a: 0.2 },
    { type: 'glitch', t: 47, d: 0.3 },
    { type: 'flash',  t: 52, d: 0.12, a: 0.25 },  // doors-locked clunk
  ],

  audio: {
    beds: {
      hum:  [[0, 0], [1, 0.4], [37, 0.3], [55, 0]],
      pad:  [[0, 0.15], [21, 0.3], [44, 0.5], [51, 0.3], [55, 0]],
      wind: [[0, 0.3], [37, 0.4], [55, 0.3]],
    },
    cues: [
      { t: 2,  kind: 'thud' },
      { t: 9,  kind: 'ping' },
      { t: 15, kind: 'thud' },
      { t: 21, kind: 'sting' },
      { t: 25, kind: 'thud' },
      { t: 29, kind: 'ping' },
      { t: 37, kind: 'thud' },
      { t: 41, kind: 'thud' },
      { t: 44, kind: 'sting' },
      { t: 51, kind: 'thud' },
      { t: 52.1, kind: 'thud' },  // lock clunk on the flash
    ],
  },
};
