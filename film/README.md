# THE UNRELIABLE WITNESS — The Bodom Lake Incident

A ~6-minute animated horror/thriller short rendered 100% in code. No footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer; the soundtrack is synthesized offline. Inspired by the unsolved 1960
Lake Bodom murders (Finland).

## The story

A lone survivor of a lakeside camping massacre sits in an interrogation room.
He remembers a tall figure in the woods, two sets of footprints, a scream in
the dark. The detective never raises his voice — he only asks questions. Frame
by frame the memory fractures: the direction of the run changes, the tape
rewinds itself, the mirror smiles when he can't. In the final act the camera
returns to the campfire from the other side: the tall figure was his own
shadow, cast by the firelight, and the rock was in his hand all along.

The police said he was the only survivor. He was. He made sure of it.

## Act table

| Act | Time | Scene | Summary |
|-----|------|-------|---------|
| I — The Interrogation | 0:00–1:00 | Interrogation room | Survivor (bandage, shock blanket) tells his story; hook: "two sets of footprints"; flickers to the footprint flashback |
| II — The Campfire | 1:00–2:00 | Forest campfire | Three campers; Mark breaks trip rule one ("nobody leaves the fire after dark"), walks into the dark; struggle, scream, silence |
| III — The Run | 2:00–3:00 | Woods + room | Survivor runs South; detective: the footprints say South, not North; the memory glitches and flips |
| IV — The Second Set | 3:00–4:00 | Interrogation room | Three sets of victim footprints + one set of running shoes: "Yours." |
| V — The Reflection | 4:00–5:00 | Interrogation room, mirror | The reflection doesn't mimic him; it smiles and raises a bloody rock; the tape rewinds itself and laughs |
| VI — What the Fire Saw | 5:00–6:00 | Campfire + room | The truth: he stood over them holding the rock; the "tall figure" was his shadow; detective leaves; his eyes go black; end cards; the door locks |

## Files

- `story.js` — all story data: timeline, captions, chapter cards, camera keyframes, character definitions (pure data, no drawing)
- `engine.js` — deterministic renderer: `renderFrame(ctx, t, S)`; same `t` → identical frame. Rig with 2-bone IK legs, procedural planting gait, poses, props glued to hands, world scale 170 px/m, darkness pass + emissive pass, grain/scanlines/glitch
- `audio.js` — procedural soundtrack: `synth(S, 44100)` → Float32Array, `toWav()`; also a live WebAudio player (`window.__BODOMaudio = { start(S, offset), stop(), playing }`) for the browser build
- `build.js` — inlines story + engine + audio into the self-contained `player.html`
- `render.js` — renders 10,800 PNG frames at 30 fps and pipes them to ffmpeg → `film.mp4` (libx264 crf 21, yuv420p, +faststart; AAC 192k from `film.wav`)
- `preview.js` — renders timestamps to PNGs in `out/`
- `probe.js` — `node probe.js <t> <x> <y> <w> <h> [zoom]` crops at 2×; `node probe.js qa` runs the pixel-assert suite
- `thumb.js` — poster frame → `thumbnail.jpg` with brightness + accent QA probe
- `player.html` — the deliverable: open in any browser, press ▶ PLAY WITH SOUND

## Rebuild

```
npm install skia-canvas ffmpeg-static dejavu-fonts-ttf
node probe.js qa        # pixel asserts, must be ALL PASS
node render.js          # ~10 min, writes film.wav + film.mp4 (6:00.00, 1920x1080)
node build.js           # writes player.html (audio global: window.__BODOMaudio)
node thumb.js           # writes thumbnail.jpg + brightness QA
```

## Craft notes (rules this film obeys)

- True world scale: 170 px per meter everywhere; seated humans, 0.75 m table,
  2.05 m door, 5.5–8.5 m trees all derive from the same constant.
- Never floating: feet are IK-solved onto real surfaces (floor y=0, ground);
  asserted by `probe.js qa` (survivor feet within 8 px of the floor line).
- Gait, not slides: feet plant on a stride grid (step 0.62–1.05 m, duty 0.55
  walk / 0.34 run), lift parabolically during swing, verified numerically and
  by crop inspection; leftward walks (detective to the door, Jonne at the fire)
  use the same IK gait mirrored — no moonwalking.
- Props glue to hands: rock and photo are drawn from the hand/IK solve every
  frame, never from their own keyframes.
- Characters face each other: side-view staging across the table; nobody
  addresses the camera.
- Distinct silhouettes: detective tall/dark/blank face, Mark tall thin + cap,
  Jonne short heavy + beanie, survivor slim + head bandage + blanket.
- Horror lighting: darkness pass first, emissive second — fire glow, tape LED,
  mirror sheen, moon fog and the final black eyes all burn through the grain.
- Determinism: all randomness is `mulberry32` seeded from `floor(t*30)`.
