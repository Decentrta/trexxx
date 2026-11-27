# AGENT BRIEF — How to build a "stickman code-film" in this exact style

You are building a **~6-minute animated horror/thriller short film rendered 100% in code** — no footage, no images, no AI video. Every frame is drawn deterministically by a Canvas 2D renderer. This document is the complete method. Follow it exactly; every rule below exists because skipping it produced a visible defect in an earlier film.

---

## 1. Environment & install

- **Runtime:** Node.js 22+, npm. No browser automation needed for rendering.
- **Install once:**
  ```bash
  npm init -y
  npm install skia-canvas ffmpeg-static dejavu-fonts-ttf
  ```
  `skia-canvas` draws frames headlessly, `ffmpeg-static` muxes the MP4, `dejavu-fonts-ttf` stands in for Arial (register it with `FontLibrary.use('Arial', [...])` or every text call renders in a fallback font).
- **No GPUs, no external services, no API keys.** The whole film is `node render.js`.

## 2. File structure (one folder per film)

```
my-film/
  story.js    — ALL story data: keyframes, captions, chapters, fx, audio cues (pure data)
  engine.js   — the deterministic renderer: rig, poses, props, world, camera, post-FX
  audio.js    — procedural soundtrack: synth(S, 44100) → sample array; toWav() helper
  build.js    — inlines story+engine+audio into a self-contained player.html
  render.js   — renders 10,800 PNG frames → pipes to ffmpeg → film.mp4 (with WAV muxed)
  preview.js  — renders specific timestamps to PNG for inspection
  probe.js    — crops regions at 2× zoom for detail QA
  thumb.js    — poster frame → thumbnail.jpg
  README.md   — the story + act table + craft notes
```

**Key architecture decisions:**
- `engine.js` exports `{ renderFrame(ctx, t, S), W, H }`. Same input `t` (seconds, float) → identical frame, always. No randomness without a seeded PRNG (use `mulberry32(Math.floor(t*30)*CONST)`).
- `story.js` is data only: keyframe arrays `[[t, value], ...]`, character definitions, caption timings, chapter cards. The engine interpolates everything (`kfVal` eased, `kfValLin` linear).
- `audio.js` synthesizes the entire soundtrack offline (hum, rain, heartbeat, bangs, roars, voices-as-textures — never speech) and exports `synth(S, 44100)` + `toWav()`. In the browser build it also exposes a live WebAudio player (`window.__<NAME>audio = { start(S), stop(), playing }`).
- `player.html`: one HTML file with all three JS files inlined, a canvas, and a **▶ PLAY WITH SOUND** button. This is the deliverable people open first.

## 3. Story design (before any code)

Write the full script FIRST, as six 60-second acts (6:00 total). Each act must have:
- **The stakes** — someone the viewer roots for, something real at risk.
- **The big question** — give just enough to make the viewer curious about ONE thing.
- **The head fake** — lead them to expect A, then snap to B (the twist).
- **The rehook** — close the loop and open the next one immediately (end cards / final rule).
- **Rules-based horror** — give the protagonist 2–3 explicit rules; every rule gets tested on screen.
- Ground it in something real when possible (a legend, a case, a job everyone has had) — this is what makes it feel "true story" viral.

Lock the act table (time ranges + one-line summary) before coding.

## 4. The rig & movement — THE RULES THAT MATTER MOST

These are the defects from earlier films. Each is a hard rule now:

1. **True world scale.** Pick a px-per-meter constant and obey it everywhere. Reference: humans 280–300 px tall = 1.7–1.8 m; doorways 340 px ≈ 2 m; table height ~90 px; stairs 30 px rise = 18 cm. If a train, elevator, or car appears, it must be **bigger than the character** and drawn to its real dimensions (a subway car is ~2.8 m tall and 20 m long — it should dwarf the rig or run past both frame edges). Measure every object against the human before rendering.
2. **Never floating.** Feet must always be on a real surface: floor line, stair step, ground. When a character stands "on" a train platform or inside an elevator, compute the surface Y and plant them there. Verify with pixel probes, not by eye.
3. **No vertical↔horizontal drift.** The body's up-axis is fixed. Never interpolate a pose that rotates the whole figure toward horizontal. Limbs rotate from joints; the torso stays upright.
4. **Mirrored poses for leftward movement.** A walk cycle built walking right will look like moonwalking if played moving left. Build explicit mirrored poses (`walkBack`, `carryBack`) or flip the pose properly. Test both directions.
5. **Gait, not slides.** Walk cycles must have leg swing phases with feet lifting and planting at real stride length. No constant-velocity limb flapping. Walk speed ~1.2–1.4 m/s ⇒ ~70–85 px/s at 60 px/m.
6. **Hands don't fold or overlap randomly.** Arm poses are explicit joint angles per pose (idle, walk, carry, reach, push, cover-ears, point). Transitions between poses are eased over 0.4–0.8 s. Never interpolate between poses with crossing limbs — add an intermediate pose.
7. **Props glue to hands.** Anything carried (shovel, flashlight, heads, fork) is drawn from the hand's computed position every frame, never from its own keyframes.
8. **Characters face each other, not the camera.** Staging conversations: opposite sides of tables, mirrored across doorways. The "camera" is not a character. Check crops for anyone staring out of the frame.
9. **Secondary characters must be visually distinct** — accessories, build (thin/chubby), height, silhouette. Two identical stickmen read as a rendering bug.
10. **Extras don't hover in doorways.** If a character should enter/exit, animate the full path; if they should be kept out, show the mechanism (a door slam, a close button, a rule that stops them).

## 5. Rendering pipeline

```js
// render.js core
const FPS = 30, W = 1920, H = 1080;
for (let f = 0; f < FPS * S.duration; f++) {
  engine.renderFrame(ctx, f / FPS, S);
  ff.stdin.write(canvas.toBufferSync('png'));   // pipe frames to ffmpeg
}
// ffmpeg: libx264, crf 21, yuv420p, +faststart; audio aac 192k from film.wav
```

- 6:00 at 30 fps = **10,800 frames, ~9–10 min render**. Run it detached (`nohup node render.js > render.log 2>&1 &`) and poll the log.
- Verify the output: exact duration (`Duration: 00:06:00.00`), 1920×1080, both streams present.

## 6. QA — never skip this

1. **Full sweep:** call `renderFrame` for t = 0…360 step 3 with a real canvas context; require **0 errors**. (Note the signature: `renderFrame(ctx, t, S)` — in Node you must create a `skia-canvas` Canvas yourself and register fonts first.)
2. **Pixel probes, not eyeballs:** assert on actual pixels — e.g. wolf eyes are strong-red (r>140, r−g>60) in a specific region; a prop's darkness present/absent; a character's feet within N px of a floor line. Write these as small scripts.
3. **Crop inspection:** render regions at 2× (`probe.js`) and look at hands, feet, faces, prop attachment. This is where floating, moonwalking, and folded hands get caught.
4. **Global brightness checks per act** — horror scenes are dark; make sure key beats (eyes, text, faces) read through the darkness. Draw emissive elements (red eyes, phone glow, flashlight cones) AFTER the darkness pass so they burn through.
5. **Thumbnail:** pick an iconic frame, lift the brightness (screen-blend a mid-tone), overlay the title + "BASED ON A TRUE STORY" hook. A raw dark frame makes a dead thumbnail — verify with a brightness probe (aim for bright px > 150/2304 at 64×36) plus the accent color present.

## 7. Delivery checklist

- [ ] Full sweep: 0 errors
- [ ] Render: exact duration, correct resolution, both streams
- [ ] `player.html` builds and uses the correct global name for its audio module (`window.__XXXaudio`) — mismatching this is the classic last-minute bug
- [ ] README: story, act table, craft notes, rebuild commands
- [ ] Thumbnail verified
- [ ] No duplicate `index.html` — `player.html` is the player

## 8. Recurring pitfalls (from real post-mortems)

- Audio global name mismatch (`__OXaudio` vs `__HXaudio`) → silent player
- Forgetting `FontLibrary.use(...)` in render.js → invisible/garbled text
- Draw-order bugs: props or wolf painted behind wall slabs → probe specific pixels at specific times
- Characters standing "on" trains/elevators that are smaller than they are → always derive surface positions from the object's geometry, not from hardcoded Ys
- Blank first frame / missing audio tail → length-check the WAV against `S.duration` before muxing
