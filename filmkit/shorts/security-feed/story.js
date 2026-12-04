// ═══════════════════════════════════════════════════════════════════════════
// SECURITY FEED — 55s. 2D flat stickman.
//   "The monitor shows me sleeping in my chair. I'm at the desk."
// He checks the room — empty. Returns. The feed shows two of him.
// Final: the sleeping version sits up in the feed and looks at the camera.
// The room is empty. The feed still shows two.
//
// Feed rules (engine.js drawFeed):
//   - the sleeper (feed-only char) is in the feed from t=0
//   - the feed NEVER shows the hero walking the room (19-30s)
//   - from t=30 (feedTwo) the live hero appears in the feed at the desk
//     → two of him on screen
// ═══════════════════════════════════════════════════════════════════════════
module.exports = {
  title: 'SECURITY FEED',
  duration: 55,
  fps: 30,

  chars: {
    // THE GUARD — at the desk, awake. Checks the room. Alone the whole time.
    hero: {
      h: 280,
      pal: 'hero',
      acc: ['hair'],
      seed: 7,
      // hipDrop 88: hip at y=798, 2px above the chair seat (was sunk INTO it).
      // grips solved (IK, real drawStick): seated handR on desk top Rs 34.5/Re 113.5;
      // door handle Ls 10/Le -69.5 at x=665. walkL for leftward moves so the lean
      // points where he is going; walks timed 170-200 px/s (readable stride).
      xk: [[0, 1110], [19, 1110], [24.2, 1110], [26.8, 665], [28.4, 665], [31.2, 1110]],
      yk: [[0, 880]],
      kfs: [
        [0,  'write',  { headTurn: -0.2, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [8,  'write',  { headTurn: -0.45, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [12, 'write',  { headTurn: 0.3, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [16, 'write',  { headTurn: -0.5, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [19, 'stand',  { headTurn: 0.1 }],
        [20.2, 'pick', { headTurn: 0.2 }],            // look under the desk
        [23.4, 'pick', { headTurn: 0.2 }],
        [24.2, 'walkL'],                              // to the storage door
        [26.8, 'reachL', { headTurn: -0.3, Ls: 10, Le: -69.5 }],
        [28.4, 'stare', { headTurn: -0.4 }],
        [29,   'walk'],                               // back to the desk
        [30.8, 'walk'],                               // hold gait until arrival
        [31.4, 'write', { headTurn: -0.35, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [41,   'write', { headTurn: -0.45, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [45,   'write', { headTurn: -0.2, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
        [51,   'write', { headTurn: -0.3, hipDrop: 88, Rs: 34.5, Re: 113.5 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0], [16, 0.3], [31, 0.6], [45, 0.85]],
      tremble: [[0, 0], [31, 0.2], [45, 0.45], [51, 0.6]],
    },

    // THE SLEEPER — exists ONLY inside the CCTV feed. Him, asleep in the nap
    // armchair. Twitches at 41, sits up at 45, stares into the lens at 48.5.
    sleeper: {
      feed: true,
      h: 280,
      pal: 'hero',
      acc: ['hair'],
      seed: 11,
      xk: [[0, 832]],
      yk: [[0, 880]],
      kfs: [
        [0,   'sit', { lean: -0.30, headTilt: 0.52, headTurn: 0.06, hipDrop: 92, Ls: 8, Le: 6, Rs: -8, Re: -6, Lh: 36, Lk: -84, Rh: 26, Rk: -82 }],
        [40,  'sit', { lean: -0.30, headTilt: 0.50, headTurn: 0.06, hipDrop: 92, Ls: 8, Le: 6, Rs: -8, Re: -6, Lh: 36, Lk: -84, Rh: 26, Rk: -82 }],
        [43,  'sit', { lean: -0.26, headTilt: 0.44, headTurn: 0.1, hipDrop: 90, Ls: 10, Le: 8, Rs: -10, Re: -8, Lh: 36, Lk: -84, Rh: 26, Rk: -82 }],
        [45,  'stare', { lean: -0.06, headTilt: 0.05, headTurn: 0.5, hipDrop: 90, Ls: -20, Le: -30, Rs: 24, Re: -28, Lh: 34, Lk: -84, Rh: 26, Rk: -82 }],
        [55,  'stare', { lean: -0.06, headTilt: 0.05, headTurn: 0.5, hipDrop: 90, Ls: -20, Le: -30, Rs: 24, Re: -28, Lh: 34, Lk: -84, Rh: 26, Rk: -82 }],
      ],
      vis: [[0, 1]],
      sweat: [[0, 0]],
      tremble: [[0, 0], [41, 0], [41.4, 0.9], [42.4, 0], [44.6, 0], [45.2, 0.5], [55, 0.4]],
    },
  },

  scene: [[0, 0]],

  flags: {
    // live hero appears in the feed (back at the desk, 31.4) → two of him.
    // Never while he walks — the feed must not show him moving in the room.
    feedTwo: [[0, 0], [31.4, 1]],
    // the sleeper sits up in the feed
    situp: [[0, 0], [45, 1]],
    // the sleeper's eyes glow into the lens
    eyes: [[0, 0], [48.5, 1]],
  },

  // camera: 0.9s eased dolly between shots (engine). No hidden drift.
  shots: [
    // cx nudged right of the monitor centre (1021) on the desk CUs so the
    // seated hero's back edge survives every dolly (worst-case mid-blend).
    [0,    1035, 688, 3.0],   // HOOK: CU monitor — him asleep in the feed
    [4,    960,  700, 0.85],  // wide: awake at the desk, armchair empty
    [8,    1035, 688, 2.6],   // CU monitor: still asleep in there
    [12,   920,  700, 1.1],   // medium: him + empty armchair
    [16,   1040, 688, 2.5],   // CU monitor: head lolls
    [19,   990,  710, 1.3],   // he stands up
    [22,   950,  730, 1.3],   // under the desk — pick
    [25,   640,  730, 1.3],   // behind the door — reachL
    [28,   920,  710, 1.15],  // walks back
    [31,   1030, 688, 2.4],   // CU monitor: TWO of him now
    [36,   960,  700, 0.85],  // wide: room empty, feed is not
    [41,   1040, 688, 2.6],   // CU monitor: the sleeper twitches
    [45,   1040, 688, 2.8],   // CU monitor: it sits up
    [48.5, 1040, 688, 2.9],   // CU monitor: eyes into the lens
    [51.5, 960,  700, 0.85],  // final wide: alone, feed says otherwise
  ],

  captions: [
    [0.5,  'The monitor shows me sleeping in my chair.', 3.0],
    [4,    "I'm at the desk.", 3.0],
    [8,    'I am right here. Awake.', 3.0],
    [12,   'The office is empty.', 2.8],
    [16,   'Not in the feed.', 2.6, '#d93434'],
    [19,   'I get up. I check the room.', 3.0],
    [22.5, 'Under the desk. Nothing.', 2.6],
    [25.5, 'Behind the door. Nobody.', 2.6],
    [28.5, 'I go back to my desk.', 2.6],
    [31.5, 'Now the feed shows two of me.', 4.0, '#d93434'],
    [36.5, 'The room is empty. The feed is not.', 4.0],
    [41.5, 'The sleeping one moves.', 3.4],
    [45.5, 'It sits up. It looks at the camera.', 3.8, '#d93434'],
    [50,   "I'm alone. The feed says otherwise.", 4.5, '#d93434'],
  ],

  chapters: [],

  fx: [
    { type: 'glitch', t: 31.5, d: 0.3 },
    { type: 'glitch', t: 41.5, d: 0.2 },
    { type: 'shake',  t: 45.5, d: 0.4, amp: 4 },
    { type: 'flash',  t: 45.5, d: 0.12, a: 0.15 },
    { type: 'glitch', t: 48.5, d: 0.25 },
  ],

  audio: {
    beds: {
      hum:  [[0, 0], [1, 0.25], [55, 0]],          // monitor + fluorescent buzz
      pad:  [[0, 0.1], [31, 0.3], [45, 0.45], [55, 0.3]],
      wind: [[0, 0.18], [55, 0.18]],               // vent drone
    },
    cues: [
      { t: 8,    kind: 'ping' },
      { t: 16,   kind: 'sting' },
      { t: 19,   kind: 'thud' },                   // chair push
      { t: 25.5, kind: 'ping' },
      { t: 31.5, kind: 'sting' },
      { t: 41.5, kind: 'thud' },                   // the twitch
      { t: 45.5, kind: 'sting' },
      { t: 50,   kind: 'sting' },
    ],
  },
};
