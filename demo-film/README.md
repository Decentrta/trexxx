# 12 AM — a stickman film (demo)

A 1:52 stickman short rendered entirely in code — the demo proving the
**4:17-film grammar** (the `night-shift` / `hexham` film pipeline on branch
`vibe/the-417-film-a7e0b4`) was studied and learned. No footage, no images,
no AI video: every frame is drawn deterministically by `engine.js` from
`story.js`; the soundtrack is synthesized by `audio.js`.

## The grammar it reproduces (learned from night-shift + hexham)

- **One continuous world** — a security booth, a corridor and an exit door all
  live in one coordinate space; a **shot list** (`shots: [{t0,t1,cx,z}]`) pans
  and zooms the camera through it in 8 shots.
- **Position-keyframed rigs** — characters move on `xk`/`yk` eased keyframes;
  walk speed is derived from the keyframe derivative and drives a gait cycle
  (`dist` → step phase), so feet actually walk instead of sliding.
- **Pose table + keyframes** — `[time, poseName, overrides]` with eased
  interpolation across the full pose set (sit/walk/walkBack/run/creep/shock/
  back/reach/press/stare/hide/cower/frozen).
- **Captions + chapter cards** — narration lines fade in/out at the top;
  chapter cards (title, acts, closing rule) cut over black.
- **FX grammar** — `fx: [{t, d, type}]` with shake / flash / lightsOut /
  glitch / flicker / iris; scanlines, grain and vignette over everything.
- **Emissive by design** — the figure's pale-blue eyes and the guard's
  flashlight beam are drawn after the darkness pass so they burn through black.
- **Diegetic props** — CCTV monitors with animated static that show the
  corridor feed (the figure appears in the feed before it appears in the
  world), a wall clock driven by keyframes, fluor lights with flicker.
- **Procedural audio** — beds (mains hum, drone, tick, heartbeat) automated
  over time plus one-shot cues (steps, chair, creaks, whisper, clank, blinks),
  synthesized to WAV and muxed as AAC.

## The story

A new guard, a dead-end booth, two CCTV feeds of one empty corridor. The
cameras blink to black every few seconds — and every time they come back, the
thing in the corridor is closer. He goes in with a flashlight; the lights go
out with it. The exit door is not a door. **RULE ONE: THE CAMERAS LIE.**

## Files

- `player.html` — self-contained browser player (story + audio + engine inlined). **Start here.**
- `12am.mp4` — the rendered film (1920×1080, 30 fps, 1:52, H.264 + AAC).
- `engine.js` — deterministic renderer (world, camera shots, rig, gait, overlays).
- `story.js` — every beat as data: shots, keyframes, captions, chapters, fx, cues.
- `audio.js` — procedural sound.
- `render.js` — render / stills / player builder.

## Rebuild

```bash
node render.js            # 12am.mp4 + player.html (~3 min)
node render.js --still 8,36,77   # review stills to ./stills
node render.js --player   # player.html only
```
