# U-85: THE PASSENGER

A 6:00 procedural stickman thriller rendered 100% in code — no footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer (`renderFrame(ctx, t, S)`); the soundtrack is synthesized offline.

Built on the parent repo's `filmkit` starter (`rig.js` reused as-is).
Grounded in the real loss of **U-85** — the first U-boat sunk by the US Navy
in WWII, off Cape Hatteras, April 14, 1942, with all 45 hands.

## The story

April 1942. U-85 patrols off Cape Hatteras under three rules: never surface
at night; if the hull knocks, no one answers; the log records everything.
The crew reports something moving outside the hull. Command calls it
war-hysteria. Then the hull knocks — in the boat's own recognition code.
The boat surfaces at night and the evening count comes back 45 men — but the
captain counted 46 shadows. On the foredeck stands one more. It walks off the
edge. No splash. The second attack comes at dawn; the valves fail; the last
log entry, 03:11: *"WHO IS AT THE HELM WITH ME?"* U-85 is lost with all 45
hands.

2026. A salvage crew finds her. The hull is intact. Inside, 45 skeletons sit
at their posts — preserved, seated, waiting. And a 46th in the captain's
chair, in a modern diving suit. Then the divers count their own shadows.
They left the passenger.

## Act table

| Time | Act | Beat |
|---|---|---|
| 0:00–1:00 | ONE — the rules | Patrol off Cape Hatteras. Captain at the periscope and wheel, radio operator, engine room. Three rules in captions. Evening count: 45 men. The captain counted 46 shadows. |
| 1:00–2:00 | TWO — the knock | Alarm, depth charges at 200 m. Then three knocks on the hull — in the boat's own recognition code. The air goes bad; rule one breaks; the boat surfaces at night. |
| 2:00–3:00 | THREE — the passenger | On deck: 44 men. On the foredeck: one more — a dark silhouette in moonlight. It walks to the bow, steps off the edge, no splash. Morning count: 45 men. 46 wet pairs of boots. |
| 3:00–4:00 | FOUR — the sinking | Dawn attack. Valves fail, floodwater rises over the deck plates, the bow goes down first. Last log entry 03:11 — *"WHO IS AT THE HELM WITH ME?"* Cut to 2026. |
| 4:00–5:00 | FIVE — the dive | The salvage crew's boat, sonar contact "HULL SIGNATURE: VIIC — U-85". Divers down through silt with torches: skeletons at every post — wheel, radio, bunks, torpedo room. The hull was never breached. |
| 5:00–6:00 | SIX — the 46th | The captain's chair: a 46th skeleton in a modern diving suit, a glint burning in the mask lens. The divers count their own shadows and leave. Final card: *THE U-85 MANIFEST LISTS 45 SOULS. — the wreck holds 46.* |

## Craft rules honored (from the filmkit post-mortems)

- **True scale / never floating** — deck plates, chair seat (806 px with the
  rig's `hipDrop 74` sit), silt floor and the salvage deck are all real
  surfaces; verified by pixel probes, not by eye.
- **Gait, not slides** — the rig's no-slip cycloid gait drives every walk;
  mirrored `walkL` poses for leftward movement (divers in the wreck).
- **Props glue to hands** — the recovered log is drawn from the rig's
  right-hand debug point (`d 13.7 px` at t=285).
- **Characters face each other** — crew staged around wheel/periscope/radio,
  divers working the wreck, nobody staring down the lens.
- **Distinct silhouettes** — the passenger is a near-black suit with a
  moonlit outline, visibly not one of the crew.
- **Emissive after darkness** — red battle lamps, torch cones, the mask-lens
  glint and the sonar overlay all draw after the darkness/grade pass
  (`drawEmissives`) so they burn through.
- **Deterministic** — every random pass seeds from
  `mulberry32(floor(t*30)*131 + 17)`. Same `t` → same frame, always.

## QA gates (all green)

```bash
node sweep.js     # 206 frames, 0 errors
node probe1.js    # 13/13 PASS: feet planted (wheel/periscope/chair/deck/
                  # wreck/silt), log at hand, skeletons at posts, suit +
                  # glint, red lamps, floodwater, sonar
node crop.js 20 70 113 148 155 215 233 270 312 328 350   # visual review set
node thumb.js     # thumb probe: brightness + red accent — PASS
```

## Rebuild

```bash
npm i skia-canvas ffmpeg-static dejavu-fonts-ttf   # once (or use parent repo's node_modules)
node render.js        # → u85.mp4 (6:00.00, 1920×1080, h264+aac)
node build.js         # → player.html (self-contained: rig+engine+story+audio inlined)
```

## Deliverables

| File | What |
|---|---|
| `u85.mp4` | the film — verified: `Duration 00:06:00.00`, `1920x1080 yuv420p 30fps` + `aac 44100 Hz stereo`; 61 cues + 6 beds, continuous sound end to end |
| `player.html` | the browser player — ▶ PLAY WITH SOUND, renders live via `renderFrame`, audio via `window.__U85audio` |
| `thumbnail.jpg` | poster frame (t=328 mask-lens glint) + title/tagline, brightness-lifted |
| `audio.wav` | synthesized soundtrack (exactly 6:00.000, length-checked against `S.duration` before muxing) |
