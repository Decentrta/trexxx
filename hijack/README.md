# THE HIJACKED SIGNAL

An 8-minute analog-horror stickman film, rendered 100% in code — no footage, no images, no AI video.
Every frame is drawn procedurally with the Canvas API (Node + skia-canvas), all audio is synthesized
from oscillators and noise buffers. Same pipeline as THE 13TH FLOOR, OXYGEN, THE ALTERNATE,
THE NIGHT SHIFT and THE UNRELIABLE WITNESS.

## The story

It's 2:00 AM. Arthur, a night-shift broadcast engineer, is running the overnight movie feed at
Channel 6 when the signal is hijacked by a masked figure that exists only on his screens. The
Hijacker has one piece of leverage: a live webcam feed of Arthur's sleeping family — and a shadow
standing in the hallway outside the booth. Three rules. One dial. One confession Arthur buried
five years ago. And a final question the film never fully answers: what was the hijacker
*testing* him for?

**Cast**
- **THE ENGINEER (Arthur)** — headset, station badge, alone in the booth from 2:00 AM to 3:10 AM (the wall clock is real and runs for the whole film).
- **THE HIJACKER** — crude smiling mask, static-crushed voice, only ever seen on screens… and once, in a rearview mirror.
- **THE FAMILY** — grainy webcam feed on the console: wife, child, and the stakes.
- **THE MANAGER** — the morning shift, arriving at dawn with no idea what happened.

**Acts** — DEAD AIR (0:00) · THE FIRST RULE (1:15) · THE PUPPET (2:30) · THE CONFESSION (4:00) · THE BROADCAST (5:30) · THE AFTERMATH (7:00).

## Files

| File | What it is |
|---|---|
| `story.js` | Pure data: 480 s timeline, 34 shots, 55 captions, 14 flags, keyframes, audio cue sheet |
| `engine.js` | The renderer: stickman rig (two-bone IK arms/legs, plant-and-step gait), broadcast booth, car interior, 8 screen content modes, grading, grain |
| `audio.js` | Procedural sound design: hum/static/drone beds + 28 cue types (hijacker voice, dial clicks, feedback squeal, sobs, glitch laugh, engine start…) |
| `build.js` | Inlines everything into `player.html` (self-contained browser player) |
| `render.js` | 30 fps / 1920×1080 / libx264 + AAC render to `hijack.mp4` |
| `sweep.js` | QA: error-sweeps the full timeline + key moments |
| `probe1.js` | Numeric reach QA: hands on props, feet on floor, 15 checks |
| `thumb.js` | YouTube thumbnail (hijacker reveal, lifted + titles) |

## Build & render

```bash
npm i skia-canvas ffmpeg-static dejavu-fonts-ttf   # (repo ships with node_modules linked)
node build.js      # -> player.html
node render.js     # -> hijack.mp4 (8:00.00, 14400 frames)
node sweep.js      # timeline error sweep
node probe1.js     # 15/15 numeric reach checks
node thumb.js      # thumbnail.jpg
```

Watch locally: open `player.html` and press **PLAY WITH SOUND** (audio is synthesized in the browser, no assets).
