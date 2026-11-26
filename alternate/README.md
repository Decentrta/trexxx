# THE ALTERNATE — a stickman suburban horror film (6:00)

A stickman animated short rendered entirely in code — no footage, no images, no AI video.
Every frame is drawn deterministically by `engine.js` from the story data in `story.js`.

**Watch it:** open `player.html` in any browser and hit **PLAY WITH SOUND**.
Full film: `alternate.mp4` (1920×1080, 30 fps, 6:00).

---

## The Story

11:47 PM. Rain on the windows. The Wife waits up on the couch. Keys turn in the front
door — her husband is home late. "Sorry I'm late. Traffic was terrible."

He hangs up his coat. He doesn't take off his muddy shoes. He walks across the white
carpet leaving dark wet footprints — and then just stands there, in the middle of the
room, smiling.

Something came home in her husband's shape. And it is studying her.

## The Six Acts

| Act | Time | What happens |
|-----|------|--------------|
| 1 — THE RETURN | 0:00–1:00 | The warm living room at night. He walks in, hangs the coat, keeps the muddy shoes on. Wet footprints across the white carpet. Then he stops and just stands there. Smiling. |
| 2 — THE FIRST TEST | 1:00–2:00 | "How was work?" His head tilts too far left. He hasn't blinked. She tests him: *"What's Lily's favorite bedtime story?"* Five seconds of silence. "The one with the bear." Lily is terrified of bears. The real him knew that. |
| 3 — THE DINNER | 2:00–3:00 | Two plates. He chews when she chews. Drinks when she drinks. He watches her mouth, not his plate. She whispers: *"You're not him."* The smile drops. His face goes blank. |
| 4 — THE CLOSET | 3:00–4:00 | She backs into the hallway and dials his number. A phone rings — from inside the closet. Inside: his phone, vibrating, covered in black slime. His wedding ring beside it. From the end of the hallway: *"Did you find what you were looking for?"* |
| 5 — THE CHASE | 4:00–5:00 | The lights die. Red emergency light crawls through the windows. The Alternate stops pretending — it glitches across the floor in jarring lurches. She runs upstairs and locks Lily's room. "We have to go, baby. Right now." Lily smiles. The voice is deep: *"Where are we going, Mommy?"* |
| 6 — THE FINALE | 5:00–6:00 | The little girl's head twists. It replaced the daughter hours ago — the man at the door was the real husband, locked out of his own house. Black screen: **"YOU DIDN'T LET THE MONSTER IN. YOU LET YOUR FAMILY OUT."** Then a security camera: 03:12 AM, the real husband walks in muddy, holding flowers. The door slams behind him. |

**RULE 1: TRUST NO ONE. NOT EVEN YOURSELF.**

---

## The Craft

- **Uncanny by design** — the Alternate never blinks, tilts its head past natural,
  stands motionless mid-room, and moves in silent glitch-lurches with no gait cycle.
  Its palette is a fraction colder than the family's.
- **One continuous house** — living room (couch, lamp, white carpet, rain window, wall
  clock), kitchen (table, two plates, pendant light), hallway (closet, stairs), Lily's
  bedroom (bed, teddy, bear night light, stick-family drawings). The camera travels
  through it in 21 shots.
- **Real-time props** — the wall clock runs 11:47 → 11:53 PM; footprints appear one by
  one as he walks; the coat transfers from his shoulders to the rack; the closet phone
  screen buzzes; the wedding ring glints; the windows turn red when the power dies.
- **The finale is diegetic** — the twist plays out inside a security-camera view:
  night-vision green, scanlines, REC HUD, the real husband walking into the trap.
- **Sound is procedural** — a filtered-noise rain bed with slow gusts, a 1 Hz wall-clock
  tick, sub-bass house hum, and heartbeat windows that climb from 1.3× to 2× as the
  night collapses. Cues: keys, door creak, heavy wet steps, ceramic clinks, wet chewing,
  DTMF dial tones, a real phone ring, and the Alternate's voice — low formants passed
  through ring modulation so it never sounds like one throat.

## Files

| File | What it is |
|------|------------|
| `alternate.mp4` | The film — 1920×1080, 30 fps, 6:00, AAC sound |
| `player.html` | Self-contained browser player (canvas + Web Audio) |
| `story.js` | All timing data: shots, keyframes, captions, chapters, fx, audio cues |
| `engine.js` | The deterministic frame renderer (pure canvas, no assets) |
| `audio.js` | The procedural soundtrack synthesizer (44.1 kHz mono WAV) |
| `build.js` | Inlines everything into `player.html` |
| `render.js` | Node renderer → mp4 via ffmpeg (skia-canvas + ffmpeg-static) |
| `thumbnail.jpg` | Poster frame |
