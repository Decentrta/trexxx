# THE 13TH FLOOR

A ~9:45 no-dialogue stickman horror film. Elevator loop horror — the follow-up to **THE 4:17**.

## Logline
11:47 PM. A father holding his kid's crayon drawing promised her he'd be home by
midnight. He presses 12 — the elevator flies past it and stops at a floor that
doesn't exist. The doors open every sixty seconds. Someone is always waiting.
The only way his daughter leaves… is if someone stays.

## The Rules
1. THE DOORS OPEN EVERY SIXTY SECONDS.
2. SOMEONE WILL BE WAITING. DO NOT LET THEM IN.
3. THE ELEVATOR DECIDES WHO LEAVES.

## Watch
- **`the-13th-floor.mp4`** — 1920×1080, 30fps, 9:44, procedural sound design (AAC).
- **`player.html`** — download and open in any browser, press ▶ PLAY WITH SOUND.

## Structure (no dialogue — intercom voice + captions only)
- **0:00** — 11:47 PM. He enters at the lobby, presses 12. It does not stop at 12.
- **1:52** — II. SIXTY SECONDS — three rules. The countdown decays every cycle: the elevator is losing interest.
- **2:36** — Cycle 1: nobody. Cycle 2: a gray waiter raises its head. No face.
- **4:10** — III. THE CHILD — she is waiting in the hallway. His drawing crumples in his hand. The shadow shakes its head: *no*.
- **5:40** — The apartment hallway. His floor. His door. The drawing rips from his hand. The alarm does nothing.
- **6:12** — IV. THE FOURTH FIGURE — the drawing on the dark floor. One of the four figures was always dark.
- **6:48** — The drawing floats in mid-air. It wants him to step out.
- **7:24** — THE LOBBY. He runs — and the lobby mirror shows her, inside it.
- **8:28** — V. THE CHOICE — "SHE CANNOT LEAVE. UNLESS SOMEONE STAYS." He sits. The shadow sits beside him.
- **8:50** — Doors open onto warm light. She is waiting with the drawing. They walk in together.
- **9:20** — A woman walks in, presses 1. In the corner: the shadow — and two gray figures. *SIXTY SECONDS.*

## How it's built (same pipeline as THE 4:17)
- `engine.js` — deterministic Canvas2D renderer (pure function of `t`): elevator interior,
  sliding doors, LED floor display (red normally, GREEN on floor 1), full numbered button
  panel with green lit buttons + ALARM button at the bottom, countdown, hallway scenes
  (dark / dim / warm apartment), decaying mirror, shadow figure with glowing eyes,
  shrinking car, crayon-drawing prop, analog FX (scanlines/grain/glitch/blackouts/iris).
- `story.js` — the entire screenplay as data: shots/camera, character keyframes,
  state automation, FX, captions, intercom lines.
- `audio.js` — procedural mono synth → WAV: motor hum, cable thrum, countdown tick,
  heartbeat windows, chimes, door slides, alarm buzz, garbled intercom voices, stings.
- `render.js` — Node + skia-canvas → 17,520 PNG frames piped to ffmpeg (libx264 + AAC).
- `build.js` — inlines everything into the self-contained `player.html`.

Movement rule (learned from THE 4:17): leg cycles are driven by cumulative distance
traveled, never by a timer — feet plant while moving in either direction, no floating,
no skating, no scissoring; poses hold until a sharp 1–2s transition.
