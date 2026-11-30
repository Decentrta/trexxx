# THE ELEVATOR: 280 KG

*a stickman thriller — 4:36, 1920×1080, 30fps, fully procedural (code-rendered visuals + synthesized audio)*

B4, underground lockdown, 03:50 AM. The stairwell shutter is down and at 4:00 AM
the elevator makes its **final automatic ascent**. The cabin has one rule, on a
plaque: the **outlined floor mat** is the only thing the lobby doors listen to —
**60–80 KG opens them**, anything else keeps them locked. The guard weighs 70 kg.
Then bare footprints start pressing into the powder beside his boots, and the
display starts counting without him: 140. 210. **280 KG — LOBBY LOCKED.**

The passengers are invisible. The mat can't be fooled by standing still — but it
can be fooled by **hanging from the ceiling bars**, and it can be pushed past 80
by a **20 KG calibration weight**. The last five minutes are a tug-of-war over
that weight at the rim of the mat, with the lobby doors opening either way.

## The film (5 acts + cold open)

| Act | Time | Chapter | Beat |
|-----|------|---------|------|
| — | 0:00–0:22 | THE LAST RIDE | Cold open, 03:54: the display climbs 70 → 140 → 210 as bare footprints press into the powder beside his boots. A breath beside his ear. 4 minutes earlier. |
| 1 | 0:22–1:18 | THE LAST WAY OUT | Red beacon, sealed stairwell (*FINAL ELEVATOR ASCENT: 04:00 AM*). He demos the mat: 70 OPEN, both feet on the rim → 0 CLOSED, back on → 70 OPEN, presses G. At B3 something passes through the dark wall: 140 — LOBBY LOCKED. The lobby doors never open; the elevator returns to B4 and the reading drops back to 70. |
| 2 | 1:18–2:07 | THE FOOTPRINTS | Powder across the mat. Attempt 2: two pairs of bare prints at B3 — 210 KG. One pair follows him; one invisible foot lifts when he lifts his boot. A black smear closes around his ankle. 03:56, four minutes left. He takes the IR camera. |
| 3 | 2:07–2:52 | THE CAMERA | Attempt 3: three pairs of prints, 280 KG, locked. He watches the recording: a dark shape reaches up, a **black hand grips a ceiling bar**, and the display dips 280 → 260 → 280. They can take their weight off the mat. Then the alarm: *FINAL AUTO-ASCENT IN 60 SECONDS.* His eyes find the 20 KG weight in the locker. |
| 4 | 2:52–4:13 | 04:00 — THE FINAL ASCENT | He rides WITH the weight — 90 KG, doors locked by his own hand — and clips the IR camera to his vest. At B3 they board: 160, 230, 300. Then CLINK… CREAK: the prints lift from the powder one by one — 300 → 230 → 160 → 90. It's working. Until the weight starts sliding toward the rim of the mat, and on the vest-cam screen a black hand is gripping the other side of the handle. The weight crosses the white border onto the metal rim: 90 → 70 — **LOBBY UNLOCKING**. DING. |
| 5 | 4:13–4:36 | G — LOBBY | He lunges for the red HOLD DOORS button; the doors stop at a narrow gap. A drop of black liquid lands on his hand — the empty-looking bars are bending under load. IR up: **three of them on the bars**. A black hand pulls his arm off the button — he grabs the weight and hauls it back onto the mat: 90 — CLOSING. The doors reverse… and one creature drops through the gap into the lobby. SLAM. Through the door window, the IR camera shows one shape crossing the bright lobby. Behind him: CREAK — two heavy impacts on the mat — 90 → 230. ERROR 0080: TWO REMAIN IN THE CABIN. |

## Cast (readable on mute)

- **The guard** — white segmented stickman, **blue security vest**, cap; body language only.
- **The creatures (×3)** — never visible to the naked eye. Only their **bare footprints in the powder**, the **smear of a touch**, the sag of the ceiling bars — and, through the **IR camera**, three dark figures with pale pinprick eyes.

## The mechanism (the whole film is one readable rule)

```
THE MAT IS THE ONLY SENSOR.
60–80 KG ON MAT : LOBBY DOORS OPEN
ELSE            : LOBBY DOORS LOCK
GUARD 70 KG  ·  CREATURE ~70 KG  ·  CALIBRATION WEIGHT 20 KG
```

Every number on the big display is motivated: creatures boarding add ~70 each;
hanging from the bars removes it; the weight crossing the mat border changes the
reading by 20. The comprehension test from the production script — *why did the
number drop, and how many creatures escaped?* — is answered on screen twice,
once in IR playback and once live.

## Files

- `story.js` — the whole film as data: 54 shots, keyframed guard + 3 IR-only
  creatures, the kg/label/sub display arc, footprints and their lift-offs, IR
  modes (playback / ceiling / tug-of-war / lobby / behind), captions, chapters,
  the ERROR 0080 card and ~90 audio cues.
- `engine.js` — deterministic renderer (`renderFrame(ctx, t, S)`): two worlds
  (cabin / B4 corridor) + the grainy IR-camera view, pose-keyframe stick rig
  (idle/walk/run/stare/crouch/kneel/pull/reachUp/hang…), vest/coat/cam
  accessories, powder + footprint system, ceiling-bar sag, the outlined mat with
  brackets, big weight display, floor indicator B4–G, HOLD DOORS button, film FX.
- `audio.js` — procedural soundtrack: elevator hum + shaft rumble rides,
  boarding thuds, the red **buzzer**, bar **creaks**, the **scrape** of the
  tug-of-war, the arrival **ding**, the green confirmation **beep**.
- `render.js` — render pipeline: `node render.js` (full MP4 + player),
  `node render.js --still 26,110` (review stills), `node render.js --player`.
- `short.js` — 35s 9:16 Short (`elevator-short.mp4`): alone → 280 KG → the
  weight → they board → they hang (300 → 90) → the tug-of-war → the rim →
  IR ceiling reveal → dragged back → one drops through → IR lobby + the two
  thuds (230 KG), time-warped into one vertical cut, 2× supersampled with an
  action-following crop window, massive on-mute captions, full-width display
  cards, ERROR 0080: TWO REMAIN IN THE CABIN outro.
- `make-thumb.js` — thumbnails (`node make-thumb.js`): `thumb-long.png` 1280×720
  and `thumb-short.png` 1080×1920 — the guard on the mat staring at the red
  280 KG display, three dark hands gripping the ceiling bars above.
- `elevator.mp4` — the finished film.
- `elevator-short.mp4` — the vertical Short.
- `player.html` — offline player (open in a browser, ▶ PLAY WITH SOUND).

## The rules (as shown in the film)

1. THE OUTLINED MAT IS THE ONLY SENSOR THE LOBBY DOORS READ.
2. 60–80 KG ON THE MAT: DOORS OPEN. BELOW 60 OR ABOVE 80: LOCKED.
3. AT 04:00 AM THE ELEVATOR MAKES ITS FINAL ASCENT — AFTER THAT, B4 IS SEALED.

*THE ELEVATOR: 280 KG — a stickman thriller. @TheMidnightError — STICKMAN THRILLERS · EVERY DOOR IS TRUE.*
