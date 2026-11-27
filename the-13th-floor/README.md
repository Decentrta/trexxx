# THE 13TH FLOOR

A ~6:35 no-dialogue stickman horror film. Elevator loop horror — the follow-up to **THE 4:17**.

## Logline
11:47 PM. A father holding his kid's crayon drawing promised her he'd be home by
midnight. He presses 12 — the elevator flies past it and stops at a floor that
doesn't exist. The doors open every thirty seconds. Someone is always waiting.
If he doesn't hit CLOSE DOORS in time, they get in. But the third one waiting…
is his daughter.

## The Rules
1. THE DOORS OPEN EVERY THIRTY SECONDS.
2. SOMEONE WILL BE WAITING. PRESS CLOSE DOORS.
3. THE ELEVATOR DECIDES WHO LEAVES.

## Watch
- **`the-13th-floor.mp4`** — 1920×1080, 30fps, 6:34, procedural sound design (AAC).
- **`player.html`** — download and open in any browser, press ▶ PLAY WITH SOUND.

## Structure (no dialogue — intercom voice + captions only)
- **0:00** — 11:47 PM. He enters at the lobby with the drawing. Presses 12.
- **0:25** — I. GOING UP — twelve floors in seventeen seconds. Then it flies past 12.
- **0:45** — 13. *THERE IS NO FLOOR 13.* THIRTY SECONDS. Read the rules.
- **1:06** — Cycle 1: nobody. Relief. Cycle 2: a thin gray waiter in a hat raises its head. No face. He finds the CLOSE DOORS button. The intercom says: *GOOD.*
- **2:06** — III. THE CHILD — a small girl with pigtails is waiting. His drawing crumples in his hand. He can't close the door on her. The shadow slides over and shakes its head: *no*.
- **2:38** — Grays flank her. He slams CLOSE DOORS.
- **3:10** — The apartment hallway. His floor. His door. He walks toward it — the shadow grabs him and the drawing rips from his hand. The doors shut by themselves.
- **3:25** — He smashes ALARM. *NOTHING.*
- **3:42** — IV. THE FOURTH FIGURE — the drawing alone on the dark floor. One of its four figures was always dark.
- **4:10** — Pitch black. The drawing floats in mid-air. It wants him to step out.
- **4:40** — THE LOBBY. He runs — and the mirror shows her, inside it. He runs back. The doors slam.
- **5:14** — V. THE CHOICE — *SHE CANNOT LEAVE. UNLESS SOMEONE STAYS.* He sits. The shadow sits beside him.
- **5:36** — Doors open onto warm light. She is waiting with the drawing. They walk in together.
- **6:06** — A woman walks in, presses 1. In the corner: the shadow — and two gray figures, one tall, one small. *THIRTY SECONDS.*

## The cast (everyone distinct)
- **HIM** — tall, white, holds the crayon drawing.
- **THE CHILD** — half-size, pigtails, white.
- **THE SHADOW** — black, white eyes. It warns. It protects. Why?
- **THE WAITERS** — gray, hunched, no faces: one thin with a hat, one chubby, one plain, one gaunt — and a small one.
- **THE WOMAN** — the next rider. Slim, skirt, hat. She doesn't look at the corner.

## How it's built (same pipeline as THE 4:17)
- `engine.js` — deterministic Canvas2D renderer (pure function of `t`): elevator interior,
  sliding doors, LED floor display (red normally, GREEN on floor 1), full numbered button
  panel with green lit buttons + CLOSE DOORS and ALARM at the bottom, 30s countdown,
  hallway scenes (dark / dim / warm apartment), mirror modes, shadow figure with glowing
  eyes, shrinking car, crayon-drawing prop (held → ripped → floor → floating → hers),
  analog FX (scanlines/grain/glitch/blackouts/iris).
- `story.js` — the entire screenplay as data: shots/camera, character keyframes,
  state automation, FX, captions, intercom lines.
- `audio.js` — procedural mono synth → WAV: motor hum, cable thrum, countdown tick,
  heartbeat windows, chimes, door slides, alarm buzz, garbled intercom voices, stings.
- `render.js` — Node + skia-canvas → 11,820 PNG frames piped to ffmpeg (libx264 + AAC).
- `build.js` — inlines everything into the self-contained `player.html`.

Movement rules (learned the hard way):
- Leg cycles are driven by **cumulative distance traveled**, never by a timer — feet plant
  in both directions, no moonwalk.
- Any character moving while not in a walk/run pose **auto-steps** (speed-triggered gait) —
  nobody glides, nobody floats.
- Body builds (`w` scale: thin 0.75 → chubby 1.4) and accessories (hat, pigtails, skirt)
  differentiate every figure.
