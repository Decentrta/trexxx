# THE 13TH FLOOR

A ~9-minute no-dialogue stickman horror film. Elevator loop horror — the follow-up to **THE 4:17**.

## Logline
You wake up on floor 13. The intercom gives you sixty seconds to reach the lobby.
The doors only ever open to darkness, the car gets smaller every floor, and the
person in the mirror was never you.

## The Rules
1. NEVER PRESS THE 13TH FLOOR BUTTON.
2. IF THE DOORS OPEN TO DARKNESS, DO NOT STEP OUT.
3. THE PERSON IN THE MIRROR IS NOT YOU.

## Watch
- **`the-13th-floor.mp4`** — 1920×1080, 30fps, 9:00, procedural sound design (AAC).
- **`player.html`** — download and open in any browser, press ▶ PLAY WITH SOUND.

## Structure (no dialogue — intercom voice + captions only)
- **0:00** — You wake on the floor. Doors open to pitch black. Something moves in it.
- **0:44** — I. THE RULES — 60-second countdown starts.
- **1:50** — II. GOING DOWN — one floor per stop. Lit floors lie. Dark floors obey Rule 2.
- **4:14** — III. IT GETS SMALLER — the car shrinks each floor; the shadow in the corner gets closer.
- **7:18** — IV. THE MIRROR — the reflection stops copying. Then it stops pretending.
- **8:14** — V. THE LOOP — the lobby opens, you step out, the doors snap shut on floor 13.
- **8:52** — You are the shadow in the corner. A new passenger wakes up. *GOING DOWN.*

## How it's built (same pipeline as THE 4:17)
- `engine.js` — deterministic Canvas2D renderer (pure function of `t`): elevator interior,
  sliding doors, LED floor display, countdown, button panel, decaying mirror
  (normal → lagging → stopped → shadow), shadow figure with glowing eyes, shrinking car,
  analog FX (scanlines/grain/glitch/blackouts/strobe/iris wipes).
- `story.js` — the entire screenplay as data: shots/camera, character keyframes,
  state automation, FX, captions, intercom lines.
- `audio.js` — procedural mono synth → WAV: motor hum, cable thrum, countdown tick,
  heartbeat windows, chimes, door slides, garbled intercom voices, stings.
- `render.js` — Node + skia-canvas → 16,200 PNG frames piped to ffmpeg (libx264 + AAC).
- `build.js` — inlines everything into the self-contained `player.html`.

Movement rule (learned from THE 4:17): leg cycles are driven by distance traveled, never
by a timer — feet plant, no floating, no skating; poses hold until a sharp 1–2s transition.
