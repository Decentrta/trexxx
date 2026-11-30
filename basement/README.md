# THE BASEMENT TAPES

A ~6:40 stickman analog-horror thriller rendered entirely in code (1920×1080, 30fps, procedural soundtrack). Third film in the series, after *12 AM* and *THE CHIP-CHAN LIVESTREAM*, using the 4:17-film grammar: continuous worlds, a traveling shot list, fullscreen "footage" cuts, and a fully procedural audio bed.

## The story

A homeowner unpacking a new house finds a wooden crate of VHS tapes in the basement, labeled with dates — 1994, 2011, and one labeled **tomorrow**.

- **Act 1 — The Discovery (0:00)**: dusty basement, bare swinging bulb, box stacks, the crate of tapes.
- **Act 2 — The First Tape (1:00)**: yesterday's tape plays on the CRT — grainy footage from the high corner of *their* bedroom, both of them sleeping, timestamp 3:14 AM. There is no camera in that corner.
- **Act 3 — The Paranoia (2:00)**: tomorrow's tape — the spouse sleeping alone, the homeowner missing. The camera pans to the door: a tall figure, staring at the spouse. It raises a hand and **points at the camera**. The clock says 11:00 PM. Tomorrow hasn't happened yet.
- **Act 4 — The Camera (3:00)**: the homeowner sets a digital camera on a tripod in the same corner, sits awake in the corner chair. At exactly 3:14 AM the door creaks open and the figure steps in — for real.
- **Act 5 — The Reality (4:00)**: lights on, room empty. The playback shows the truth: the figure walked *past* him, straight to the bed, and reached toward the sleeping spouse. It was never there for him. The tape labeled TOMORROW now reads TODAY.
- **Act 6 — The Finale (5:00)**: the family flees in the car through the rain, the house shrinking in the rearview mirror. Then a cloud notification: `car_clip.mp4` — filmed from the backseat, where something is sitting. *"You didn't take the tapes with you. But the tapes took you."*

## Files

- `basement.mp4` — the finished film (6:40, h264 + AAC).
- `player.html` — self-contained browser player (canvas + Web Audio, no assets).
- `engine.js` — renderer: three continuous worlds (basement / night bedroom / car), the mini-bedroom tape feed (CRT inset + fullscreen VHS & camera-playback views), the car-clip phone feed, stickman rig with a `point` pose, swinging bulb with light cone and dust motes, rain, rearview mirror, wall clocks, captions, chapter cards, fx (shake / flash / glitch / flicker / iris / blackout), scanlines, grain, vignette.
- `story.js` — every beat: keyframes (clock, tape state, feed cameras, figure-on-tape keys, door, lights, phone), the 32-shot list, 30 captions, 6 chapter cards, fx sheet, and the audio cue sheet.
- `audio.js` — procedural soundtrack: bulb hum, drone, tape hiss / rain, clock tick, engine rumble, heartbeat; cues for scrapes, cassette clacks, VHS whirs, static bursts, TV clicks, door creaks, the phone ping, the car engine, and the last VHS click.
- `render.js` — pipeline: `node render.js` (full film + player), `node render.js --still 82,175` (review stills), `node render.js --player`.

## Render

```bash
node render.js
```

Requires `skia-canvas`, `ffmpeg-static`, `dejavu-fonts-ttf` (installed at the repo root).
