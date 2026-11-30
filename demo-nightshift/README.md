# THE NIGHT SHIFT — PILOT: 12 AM (demo)

A 75-second demo episode proving the learned grammar of the repo's stickman pipeline
(THE 4:17 TRAIN): same techniques, new environment, new story, new rigs.

## What was studied (and reproduced)

- **Format**: vertical 720x1280 @ 30fps, H.264 + AAC MP4 (`ffmpeg-static`), one deterministic
  Canvas engine rendering every frame from a data config (`skia-canvas`, no browser).
- **Environment**: one-point perspective room (back wall + splayed side walls, `wallPt(f, v)`),
  floor tile rays, a warning line, a ceiling light bar with flicker. Here: a night security
  office — desk with two CCTV monitors (animated static), wall clock with moving hands, door on
  the right wall, dark window on the left, yellow caution line.
- **Characters**: stick rigs drawn with round-capped strokes — legs, torso, two-segment arms from
  a shoulder angle + elbow angle table, hands as filled circles, head circle with hair/cap/hood,
  pose = `{Ls, Le, Rs, Re, lean, headTilt, headTurn, crouch}`; keyframes `[t, poseName, overrides]`
  interpolated with ease-in-out. Two rigs: the GUARD (navy uniform, cap, gold band) and the FIGURE
  (tall, hooded, glowing pale-blue eyes that pulse).
- **Story grammar**: title card → HUD countdown ("UNTIL 6:00 AM") → typewriter rule cards →
  escalating beats → A/B choice card → end card. Props tied to hand positions (flashlight cone),
  FX grammar: shake, flash, sparks, dust, glitch, strobe, bright, heartbeat vignette pulse,
  film grain. Deterministic RNG (mulberry32 seeded per frame).
- **Story mechanic**: the FIGURE only moves when the cameras blink (screens cut to black ~0.4s,
  room darkens) — it steps closer and grows at every blink, the guard's poses react, a flashlight
  sweep "banishes" it (dust), and it returns behind the guard for the ending.
- **Audio**: procedural synth (no samples) — bed mix (drone hum, clock tick, rumble, heartbeat)
  + timed cues (creak, whisper, mech, glass, boomSoft, screech), rendered to WAV and muxed.

## Files

- `engine.js` — the demo engine (self-contained; fixes an override-lerp NaN edge case the
  original `engine.js` avoids by config discipline)
- `night.json` — the whole episode as data (timer, bed, cues, rules, blkTimes, char kfs, fx,
  choice, endCard)
- `render-demo.js` — frames → MP4 (same pipe as `render.js`): `node render-demo.js`
- `pilot.mp4` — the rendered 75s episode (720x1280, 30fps)
- `index.html` — self-contained playable episode (open in a browser; ▶ PLAY AUDIO)
- `night.wav` — the synthesized soundtrack

## One-liner story

12 AM. A night guard, three rules, and something in the dark that only moves when the cameras
blink. It gets closer every blink until he burns it back with a flashlight — and the shift
never ends.
