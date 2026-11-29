"use strict";

const PPM = 170;

const C = {
  survivor: {
    id: "survivor", name: "SURVIVOR", height: 1.72, color: "#cfd6dd", lw: 4.2,
    headR: 0.105, bandage: true, voice: "#e8b96a"
  },
  detective: {
    id: "detective", name: "DETECTIVE", height: 1.86, color: "#46525e", lw: 5.4,
    headR: 0.105, shadowFace: true, voice: "#9fb4c7"
  },
  mark: { id: "mark", name: "MARK", height: 1.84, color: "#a8b0a0", lw: 3.6, headR: 0.10, cap: true, voice: "#a8c79a" },
  jonne: { id: "jonne", name: "JONNE", height: 1.66, color: "#b7a58f", lw: 6.4, headR: 0.115, beanie: "#6e5540", voice: "#c7a58a" }
};

const D = 360;

const timeline = [
  { id: "int",    t0: 0,     t1: 52.5,  act: 1 },
  { id: "prints", t0: 52.5,  t1: 59,    act: 1 },
  { id: "camp",   t0: 59,    t1: 120,   act: 2 },
  { id: "run",    t0: 120,   t1: 144.5, act: 3 },
  { id: "int",    t0: 144.5, t1: 157,   act: 3 },
  { id: "runflip",t0: 157,   t1: 168,   act: 3 },
  { id: "int",    t0: 168,   t1: 300,   act: 4 },
  { id: "truth",  t0: 300,   t1: 314.5, act: 6 },
  { id: "int",    t0: 314.5, t1: 343.5, act: 6 },
  { id: "black",  t0: 343.5, t1: D,     act: 6 }
];

const chapters = [
  { t: 6,    label: "ACT I \u2014 THE INTERROGATION", dur: 4.5 },
  { t: 60.5, label: "ACT II \u2014 THE CAMPFIRE", dur: 4.5 },
  { t: 120.5,label: "ACT III \u2014 THE RUN", dur: 4.5 },
  { t: 180.5,label: "ACT IV \u2014 THE SECOND SET", dur: 4.5 },
  { t: 240.5,label: "ACT V \u2014 THE REFLECTION", dur: 4.5 },
  { t: 300.5,label: "ACT VI \u2014 WHAT THE FIRE SAW", dur: 4.5 }
];

const titleCard = { t0: 0.4, t1: 5.2, main: "THE UNRELIABLE WITNESS", sub: "The Bodom Lake Incident", hook: "Inspired by the unsolved 1960 Lake Bodom murders" };

const endCards = [
  { t0: 344.5, t1: 352.5, text: "The police said he was the only survivor." },
  { t0: 352.8, t1: 359.2, text: "He was. He made sure of it." }
];

const transitions = [
  { t: 52.5, dur: 0.5 }, { t: 59, dur: 0.5 }, { t: 120, dur: 0.35 },
  { t: 144.5, dur: 0.35 }, { t: 157, dur: 0.3 }, { t: 168, dur: 0.35 },
  { t: 300, dur: 0.4 }, { t: 314.5, dur: 0.4 }, { t: 343.5, dur: 0.25 }
];

const captions = [
  { t0: 3.0,  t1: 8.0,  who: "detective", text: "Just start from the beginning. Take your time." },
  { t0: 9.2,  t1: 14.6, who: "detective", text: "The police report says you were the only survivor." },
  { t0: 17.0, t1: 23.0, who: "survivor",  text: "The police said I was the only survivor." },
  { t0: 24.8, t1: 31.2, who: "survivor",  text: "But I remember two sets of footprints that night." },
  { t0: 33.5, t1: 36.5, who: "detective", text: "Two sets." },
  { t0: 43.5, t1: 49.0, who: "survivor",  text: "Everyone thinks I imagined it. I didn't." },
  { t0: 53.6, t1: 58.4, who: "none",      text: "LAKE BODOM \u2014 THAT NIGHT", loc: true },

  { t0: 62.5, t1: 68.5, who: "survivor",  text: "There were three of us. Mark. Jonne. Me." },
  { t0: 70.5, t1: 76.5, who: "survivor",  text: "We were laughing. Then we heard a noise in the bushes." },
  { t0: 78.5, t1: 81.5, who: "mark",      text: "I'll go check it out." },
  { t0: 83.0, t1: 86.5, who: "survivor",  text: "Trip rule one: nobody leaves the fire after dark." },
  { t0: 87.0, t1: 90.5, who: "mark",      text: "Relax. It's probably just a deer." },
  { t0: 108.0,t1: 113.0,who: "survivor",  text: "We waited. We shouldn't have waited." },
  { t0: 115.0,t1: 119.3,who: "survivor",  text: "Then the fire started to die." },

  { t0: 121.0,t1: 126.0,who: "survivor",  text: "I ran. I just ran. I didn't look back." },
  { t0: 133.0,t1: 138.0,who: "survivor",  text: "Branches cut my face. My lungs were on fire." },
  { t0: 146.0,t1: 150.5,who: "detective", text: "You said you ran North, towards the road." },
  { t0: 151.0,t1: 156.4,who: "detective", text: "But the footprints show you ran South. Deeper into the woods." },
  { t0: 162.0,t1: 166.5,who: "survivor",  text: "No... I... I ran North. I'm sure of it." },
  { t0: 170.5,t1: 174.0,who: "detective", text: "Are you sure?" },

  { t0: 183.0,t1: 188.0,who: "survivor",  text: "There was someone else out there. A tall figure." },
  { t0: 188.8,t1: 192.0,who: "survivor",  text: "He chased me." },
  { t0: 196.0,t1: 202.0,who: "detective", text: "We found three sets of footprints. The three victims." },
  { t0: 203.0,t1: 207.5,who: "detective", text: "And one set of running shoes." },
  { t0: 209.0,t1: 211.5,who: "detective", text: "Yours." },
  { t0: 215.0,t1: 219.5,who: "survivor",  text: "Then who was I running from?" },
  { t0: 222.0,t1: 226.5,who: "detective", text: "That's what I'm asking you." },
  { t0: 231.0,t1: 237.0,who: "survivor",  text: "I can still hear the lake. Why do I still hear it?" },

  { t0: 243.0,t1: 247.5,who: "survivor",  text: "There was someone else. I saw him." },
  { t0: 251.5,t1: 255.0,who: "detective", text: "Look at the mirror, son." },
  { t0: 258.0,t1: 262.0,who: "survivor",  text: "That's not me. That's not me." },
  { t0: 269.5,t1: 273.5,who: "detective", text: "Your hands are on the table." },
  { t0: 275.5,t1: 279.5,who: "survivor",  text: "Why is he smiling?" },
  { t0: 287.5,t1: 292.0,who: "survivor",  text: "Make it stop. Make him stop." },
  { t0: 294.5,t1: 298.8,who: "detective", text: "You say the tape is rewinding itself?" },

  { t0: 300.8,t1: 305.0,who: "survivor",  text: "The tall figure. I finally saw his face." },
  { t0: 306.8,t1: 312.0,who: "survivor",  text: "The fire was behind me. The shadow... was mine." },
  { t0: 317.0,t1: 320.0,who: "detective", text: "We're done here." },
  { t0: 325.5,t1: 329.5,who: "detective", text: "Don't leave the country." }
];

const cam = {
  int: [
    [0,   510, 175, 1.42], [30, 505, 172, 1.46], [50, 495, 168, 1.52],
    [59,  500, 172, 1.44], [120, 505, 175, 1.42],
    [144.5, 560, 175, 1.55], [157, 560, 175, 1.55], [168, 520, 172, 1.48],
    [180, 505, 170, 1.5], [205, 520, 168, 1.6], [215, 500, 165, 1.66],
    [240, 470, 175, 1.42], [260, 430, 185, 1.5], [290, 440, 180, 1.46],
    [300, 460, 175, 1.44],
    [314.5, 500, 172, 1.5], [330, 480, 170, 1.5], [336, 326, 190, 2.4],
    [343.5, 326, 190, 4.4]
  ],
  prints: [ [52.5, 500, 165, 1.15], [59, 530, 158, 1.22] ],
  camp: [
    [59, 980, 150, 1.12], [75, 975, 145, 1.2], [84, 990, 150, 1.14],
    [86, 940, 148, 1.18], [100, 930, 150, 1.22], [112, 935, 145, 1.28],
    [120, 940, 148, 1.3]
  ],
  run: [ [120, 560, 160, 1.28], [144.5, 560, 155, 1.35] ],
  truth: [ [300, 1000, 140, 1.0], [314.5, 1000, 140, 1.12] ]
};

const S = {
  duration: D, ppm: PPM, W: 1920, H: 1080, fps: 30,
  title: "THE UNRELIABLE WITNESS",
  chars: C, timeline, chapters, titleCard, endCards, transitions, captions, cam,
  times: {
    tapeClick: 3.0, glance1: 20, glance2: 44, prints: 52.5,
    twigSnap: 87, walk: 84.5, struggle: 95, scream: 97, gurgle: 98.4, silence: 100,
    runStart: 120, photoSlide: 146, glitch: 157, glitchEnd: 168,
    folderOpen: 196, shoesLine: 209, bass: 180, cry: 228,
    mirrorOn: 244, smileAt: 252, raiseAt: 259, rockAt: 264,
    rewind: 275, laugh: 284, truthThud: 302,
    detStand: 317.2, detWalk: 318.2, doorShut: 328.5, zoomStart: 334, eyesBlack: 338,
    cutBlack: 343.5, lock: 357.8
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = S;
if (typeof window !== "undefined") window.__BODOMstory = S;
