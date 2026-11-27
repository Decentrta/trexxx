# THE UNRELIABLE WITNESS — The Bodom Lake Incident

A 6-minute stickman thriller rendered 100% in code (no footage, no images, no AI video).
Inspired by the unsolved 1960 Lake Bodom murders.

**Logline:** The only survivor of a triple murder tells his story to a detective — but every
detail of his memory keeps contradicting the evidence, and his own reflection has stopped
copying him.

## The film at a glance

| Act | Time | Beat |
|---|---|---|
| 1 · Interrogation | 0:00–0:40 | Survivor, bandaged and shock-blanketed, tells his story. Hook: "I remember two sets of footprints." |
| — | 0:40–1:10 | Tease: the ruined tent, two footprint trails in the mud. |
| 2 · The Campfire | 1:10–2:30 | Three friends at the fire. One walks into the dark. A twig snaps. A gurgling scream. |
| 3 · The Run | 2:30–2:56 | The survivor sprints through the woods — and the memory FLIPS: he ran South, not North. The glitch rewrites the run in reverse. |
| 4 · The Second Set | 2:56–4:10 | The detective slides the crime-scene photos. "Three sets of victim prints. And one set of running shoes. Yours." |
| 5 · The Reflection | 4:10–4:38 | The two-way mirror. The reflection stops copying him — it smiles, raises a hand holding a bloody rock. The tape rewinds itself; his recorded voice is laughing. |
| 6 · The Finale | 5:00–6:00 | The truth: he never ran from anyone. The "tall figure" was his own shadow. The detective walks out. Extreme push-in: the survivor's eyes are completely black. "He was the only survivor. He made sure of it." |

## Craft notes (why this one moves right)

All the recurring movement complaints from earlier films are fixed at the rig level:

- **Sitting is real.** Poses carry `hipDrop` (seat height), and a small two-bone IK
  (`plantLegs`) solves thigh/shin every frame so **feet land exactly on the floor** even
  while the torso leans. The lean rotation pivots at the **hip**, not the foot — no more
  feet sinking through the floor or whole-body teetering.
- **Hands actually reach the table.** Survivor sits at x 885 with arms angled so both palms
  rest on the tabletop (verified numerically: palm pixels at world y 744–770 over the table
  top at 756, table spanning x 940–1240).
- **Every prop sits on a real surface.** Statement paper, folder (1150–1218), tape recorder
  (x 1090, spinning reels + VU needle + REC dot) and both crime-scene photos all rest on the
  table; the photo slides from the detective's hand (x 1200) to rest position (x 1010).
- **Chair backs are behind the sitter.** Both chairs' backrests face away from the table.
- **Scale is real-world.** Room: floor y 880, ceiling 430, walls at x 200/1720; table 1.8 m
  long with 0.75 m top; chair seats 0.45 m; door 2 m with wire-glass window. Forest: tent,
  stone-ring campfire, pine line, mud trails — all on the same 1 px ≈ 6.7 mm grid.
- **No backward moonwalks.** Run-left is a mirrored pose (`runL`) with the run cycle driven
  by distance travelled (`dist`), so feet can't slide; the flip gag is a deliberate camera
  flip wrapped in the glitch effect, not a movement hack.
- **Camera can now frame faces.** Shots support `cy/cy2` vertical centering; the finale
  push-in goes z 2.3 → 9.6 centered on the survivor's head for a true extreme close-up.

## Files

- `story.js` — pure data: 360 s timeline, 34 shots, 6 characters, 47 captions, 22 fx.
- `engine.js` — the rig + room/forest renderers, `renderFrame(ctx, t, S)` → `window.__FILMOX`.
- `audio.js` — procedural sound (tape hiss, fire crackle, 9 new cues incl. tape click,
  twig snap, gurgle-scream, rewind squeal, tape-laugh, chair scrape, door shut/lock).
- `render.js` — 30 fps 1920×1080 → `bodom.mp4` (libx264 crf21 + AAC 192k).
- `build.js` — inlines everything into `player.html` (self-contained player).
- `thumb.js` — renders `thumbnail.jpg` (t=315, brightened, title + hook text).

## Rebuild

```bash
node render.js          # ~9 min, watch for "done: 10800 frames"
node build.js           # writes player.html
node thumb.js           # writes thumbnail.jpg
```

Requires Node 22 with `skia-canvas`, `ffmpeg-static`, `dejavu-fonts-ttf` (node_modules symlink).
