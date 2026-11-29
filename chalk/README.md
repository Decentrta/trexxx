# CHALK RULES

A 6:00 procedural stickman horror film rendered 100% in code — no footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer (`renderFrame(ctx, t, S)`); the soundtrack is synthesized offline.

The first film built on **The Midnight Error style contract** end to end:
dark blue-grey rooms, one white stickman, red only for danger, no narrator —
text cards carry the story, every important thing has its own sound, and the
film ends with the 1-second ERROR card and a cut back to the first frame so
it loops seamlessly.

The premise: the school janitor's night rules — *1. Never mop the red stain.
2. Leave the classroom light on. 3. If the chalk writes by itself, stop and
read.* He breaks none of them. It doesn't matter. The chalk finishes its
sentence — **THANK YOU FOR STAYING** — and the camera pulls out: the room is
a chalkboard drawing, and a giant hand lifts an eraser.

## The story (Midnight Error long-story template)

| Time | Part | Beat |
|---|---|---|
| 0:00–0:20 | Hook | Something wrong in the very first picture: the red stain glowing in an empty corridor at 3:04 AM — it was not on last night's map. No title card. |
| 0:20–1:20 | Setup | The place, the janitor, the rule — the three rules are chalked on the closet board (rule cards on screen, typing sounds). One planted clue: chalk dust on the floor by room 12. |
| 1:20–2:30 | First mystery | The night map puts the stain by the fountain — it is three tiles closer now. Room 12's light, which must stay on, is off. The door stands open a crack. Scratching inside, soft, like print on paper. |
| 2:30–4:30 | Escalation | Three events, each louder: (1) he flips the switch — the tubes come up slow and die, and in the dark the stain glows through the door; when he relights it the desks have turned, every chair facing the board. (2) the stain has crept to the closet door — he pours a water circle around it, never on it, and the stain pulses; the wet-floor sign falls by itself. (3) the scratching is loud now — the chalk is writing on the board, by itself, floating. Rule 3: stop and read. |
| 4:30–5:20 | The truth | Told in pictures: a chalk outline of a man on the floor, his size. He steps out of it; it stays. Beside the board, seven chalk janitors, each with a name and a year, 1979 → 2024 — and an eighth drawing itself. His build. |
| 5:20–6:00 | The ending | The board adds one word, in red: STAYING. One second of total silence. Then the hand reaches in from outside the drawing, closes on the eraser, and lifts. The room was always a drawing. The ERROR card. Cut to the first frame. |

**The ending in one sentence:** the school is a chalk drawing on someone
else's board, and every janitor who stayed has been erased — he is next.

## The style contract, honored

- **Dark blue-grey rooms** — corridor walls `#121826`, classroom cool slates,
  a cool `rgba(5,8,16,0.42)` grade over the world; nothing warm anywhere.
- **One white stickman** — the janitor is `PALC.chalk`: line `#e8ecf4` on a
  `#0b0f16` face. No warm palettes exist in this film.
- **Red only for danger** — the stain (and its glow), STAYING., the danger
  captions, the outline push and the ERROR card. Nothing else is ever red.
- **Every important thing has its own sound** — the stain = a slow low pulse
  (also a bed), the tubes = mains buzz that dies with a stutter, the chalk =
  dry close scrapes, room 12 = an old-hinge creak, the clock = one tick a
  second, the sign = a heavy thud, the pour = water + bubbles.
- **Teach a sound before you scare with it** — the chalk scrapes are played
  harmless at the scratching door (t=143) long before the board writes.
- **Silence just before the twist** — total silence 338.5–339.5 (all five
  beds at 0), then the ONE loud hit: the boom at 339.9 when the hand enters —
  the loudest sound in the film, played once.
- **Drone audible on phone speakers** — the dread pad keeps 220/330 Hz mids
  above the 55–110 Hz body, and rises 110→128 Hz across the film.
- **Text rules** — short all-caps cards, bold, backing strip, typewriter
  reveals with typing ticks, danger lines in red with a red underline; every
  caption lands inside the safe area (no top 15%, no bottom third).
- **No narrator** — only captions, signs, the map, the rules board, the
  chalk. The room tells you everything.
- **Change the picture every 5–8s** — 28 step-held shots with slow pushes;
  no shot outlives 8 seconds of screen change.
- **Signature** — `ERROR / SIGNAL LOST` card with glitch slices for exactly
  one second (357.6–358.6), then `renderFrame` renders `t=0` again: the last
  video frame is pixel-identical to the first (probe-verified, 0 differing
  samples).

## Craft rules honored (from the filmkit post-mortems)

- **True scale / never floating** — the janitor is 290px ≈ 1.75 m; the
  corridor, classroom floor, closet alcove and board tray are all real
  surfaces; feet verified planted by pixel probes at 8 timestamps (cart,
  mopping, map, switch, desks, pour, doorway, finale).
- **Gait, not slides** — the rig's no-slip cycloid gait drives every walk;
  the slow 31 px/s approaches are real shuffles (gait engages above 8 px/s).
- **Props glue to hands** — the mop, the bucket and the pour stream are all
  drawn from the rig `handL`/`handR` debug points (mirror-aware); the lever
  hand lands 10.8 px from the switch center.
- **Mirrored for leftward movement** — a character-level `mk` mirror track
  flips him for every leftward leg (the dust-trail walk, the doorway read,
  the retreat from the figures), and the composer flips `vx` so the gait
  never moonwalks.
- **Emissive after darkness** — tube glow, the stain's red glow, the water
  circle, the light spill under door 12 and the STAYING. glow all draw after
  the grade pass so they burn through the dark.
- **Deterministic** — every random pass seeds from
  `mulberry32(floor(t*30)*131 + 17)`. Same `t` → same frame, always.

## QA gates (all green)

```bash
node sweep.js     # 206 frames, 0 errors
node probe1.js    # 24/24 PASS: feet planted at 8 timestamps, lever hand on
                  # the switch, standing on the outline spot, stain red glow,
                  # corridor blue-grey, rule card, night map, dust trail,
                  # tubes dead in the dark, chalk writing, STAYING. red,
                  # chalk outline, seven janitors, the giant hand, ERROR
                  # card red, loop frame identical to frame 0, UI label
node crop.js 3 27 110 185 218 260 313 334 350 358
node thumb.js     # thumb probe: bright 1039/2304, red 35 — PASS
```

## Rebuild

```bash
npm i skia-canvas ffmpeg-static dejavu-fonts-ttf   # once (or use parent repo's node_modules)
node render.js        # → chalk.mp4 (6:00.00, 1920×1080, h264+aac)
node build.js         # → player.html (self-contained: rig+engine+story+audio inlined)
```

## Deliverables

| File | What |
|---|---|
| `chalk.mp4` | the film — verified: `Duration 00:06:00.00`, `1920x1080 yuv420p 30fps` + `aac 44100 Hz stereo` |
| `player.html` | the browser player — ▶ PLAY WITH SOUND, renders live via `renderFrame`, audio via `window.__CHALKaudio` |
| `thumbnail.jpg` | poster frame (t=350, the giant hand lifting the eraser) + title/tagline, brightness-lifted |
| `audio.wav` | synthesized soundtrack (exactly 6:00.000, peak 0.618, the only silence is the designed 338.5–339.5 dip, length-checked against `S.duration` before muxing) |
