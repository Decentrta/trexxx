# THE FOG PROTOCOL — a stickman film

A 6-minute stickman thriller rendered 100% procedurally in code (no AI video, no footage, no images). Part of THE 4:17 TRAIN universe of standalone thrillers.

## The story

11:47 PM. Route 9. A driver is forty minutes from home when the fog comes down like a lid. A note appears under the wiper: **DO NOT OPEN YOUR WINDOWS. KEEP DRIVING. IT WILL TRY TO MAKE YOU STOP.**

Then the children appear — small silhouettes with glowing eyes and lollipops, standing on the shoulder, then in the road, mimicking sweet voices. A tall gaunt figure waits in the backseat, visible only in the rearview mirror. The fuel light dings. A gas station glows through the fog — but the attendant's feet never touch the ground. The engine dies. Small fists bang on every window. The glass cracks.

He closes his eyes. When he opens them, the sun is rising and he is parked on his own driveway. The note has changed: **"YOU DIDN'T SURVIVE THE FOG. YOU JUST DROVE IT HOME. DO NOT UNLOCK YOUR FRONT DOOR."** His front door is open. The fog is pouring out of his house.

## Files

- `story.js` — pure story data: 26 animated flags, 32 shots, captions, chapters, fx, audio cue list
- `engine.js` — Canvas 2D renderer (1920×1080): car interior, fog, children, mirror figure, gas station, dawn house finale
- `audio.js` — sample-accurate synthesized soundtrack (44.1 kHz): fog drone, engine, wiper swish, ice-cream-truck melody, glass bangs, dawn birds
- `render.js` — renders `fog.mp4` (30 fps, H.264 + AAC) via ffmpeg-static
- `build.js` — inlines everything into `player.html` (browser playback with sound)
- `probe1.js` — numeric reach checks: hands on the wheel rim, note grab at the window sill, planted foot on the floor
- `sweep.js` — renders 197 keyframes across all 360 s to catch runtime errors
- `thumb.js` — YouTube thumbnail
- `crop.js` / `zoom.js` — QA frame extraction helpers

## Build & run

```bash
npm install          # skia-canvas, ffmpeg-static, dejavu-fonts-ttf
node render.js       # ~8 min → fog.mp4 (6:00.00)
node build.js        # → player.html
node probe1.js       # all reach checks must pass
node sweep.js        # 197 frames, 0 errors
```

## Quality rules baked in

- Feet always on the floor; plant-and-step gait, verified numerically by `probe1.js`
- Real-world object ratios (hub/spoke steering wheel, gauge cluster, visors, dome light, mirror stalk, gear stick, handbrake, headrest, seatbelt)
- The film animates to the very last frame (finale motion verified by frame diffing)
