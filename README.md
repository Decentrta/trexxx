# THE 4:17 TRAIN — Season One (15 Days)

Procedurally animated vertical short-form series (720×1280, 30fps, 24s per episode,
H.264 + AAC MP4). One shared deterministic canvas engine renders every episode from a
data config; audio is synthesized procedurally (no samples, no stock music).
Renders natively in Node via `skia-canvas` — no browser needed.

## Files

- `season1-full-16x9.mp4` — full 6-minute Season One, pillarboxed 1920×1080-container 16:9 (Saturday upload cut)
- `day1/ … day15/`
  - `index.html` — self-contained playable episode (open in a browser; ▶ PLAY AUDIO for the procedural soundtrack)
  - `dayN.mp4` — the rendered vertical episode
  - `day.json` — that episode's full beat config (editable)
  - `day.wav` — the synthesized soundtrack
- `index.html` — gallery hub linking all 15 playable episodes
- `engine.js` — shared environment: train car, Survivor/Conductor/Captain/rival rigs, timer, rule cards, choice cards, FX
- `days.js` — all 15 episodes as data
- `audio.js` — procedural synth (rumble, ticks, metallic strike, glass smash, mechanical groan, explosion, whisper, creak, station chime, brake screech, heartbeat)
- `build.js` — regenerates `dayN/index.html` from `days.js`
- `render.js` — renders frames + WAV → MP4

## Commands

```bash
node build.js          # rebuild all episode HTML from days.js
node render.js         # render every day to MP4 (~16s/day)
node render.js 5 15    # re-render specific days
```

## Season schedule

| Day | Episode | Hook |
|-----|---------|------|
| 1 | THE BOARDING | Rules established, Conductor arrives |
| 2 | THE VOICE | Infected can mimic voices; Conductor hesitates |
| 3 | THE RULES LIE | Conductor gone; Survivor smashes the timer |
| 4 | THE TUNNEL | The Conductor was never human |
| 5 | FINALE: 24 HOURS | "You are the Conductor." Explosion, dust, silence, heartbeat |
| 6 | THE RESET | The loop didn't end. Memory is contraband |
| 7 | THE 99 | The other passengers |
| 8 | THE WATCH | Time is the only currency — a gift is a debt |
| 9 | THE OTHER TRAIN | The window shows another train… also you |
| 10 | THE TUNNEL LIGHTS | Nine tunnels remain; lights count down |
| 11 | THE CAPTAIN | The Conductor has a Conductor |
| 12 | THE MAP | The track is a circle. The station is a rumor |
| 13 | THE RIVAL | The train breeds copies |
| 14 | THE LAST TRAIN | One stop. It was always coming |
| 15 | DAY 100: NO RULES | No rules. Make your own. End of Season One |

## Editing an episode

Edit `days.js` (or the extracted `dayN/day.json`, then rebuild), then re-render:

```bash
node build.js && node render.js 2
```

Beat schema per day: `timer` keyframes, `rules` (main text beats, appear at t),
`chars` (pose keyframes: `[time, poseName, overrides]` — poses in `engine.js`:
idle/pointDoor/hesitate/weapon/strike/shock/smash/reach/push/unmask/kneel/…),
`fx` (title, shake, flash, glitch, strobe, sparks, dust, bright, timerBroken),
`choice` (A/B card at 20s), `cues` (audio events), `bed` (continuous sound mix).

## Publishing

Days 1–5: Mon–Fri (Season One arc per the original blueprint).
Days 6–15: the follow-on drop (2/day or daily to stretch the run).
`season1-full-16x9.mp4`: the Saturday long-form for the main channel.

## THE VOICE IN THE WALLS

A standalone 6-minute stickman horror film in `voice/` — six acts: the scraping,
the whisper, the voice memo, the flight, the follow, the finale. One protagonist,
five worlds (bedroom → stairwell → diner → street → empty apartment) laid out on
a single continuous world axis.

Files:

- `voice/voice.mp4` — final render, 1920×1080, 30 fps, 6:00, H.264 + AAC (~34 MB)
- `voice/thumbnail.jpg` — poster frame (t=98, red "I HEAR YOU." caption)
- `voice/index.html` — player page for the MP4
- `voice/preview.html` — interactive canvas preview (play/pause + scrub, no audio)
- `voice/rig.js` — stickman rig: pose table, IK leg planting, gait
- `voice/engine.js` — five worlds, frame composer, phone UI overlays, captions
- `voice/story.js` — full 360 s timeline (chars, shots, flags, captions, cues)
- `voice/audio.js` — procedural soundtrack synthesis (all sound is generated, no samples)
- `voice/render.js` — audio synthesis + ffmpeg rawvideo pipe → voice.mp4
- `voice/sweep.js` / `probe1.js` / `crop.js` / `thumb.js` — QA sweep, 14 geometry
  probes, JPEG crops, thumbnail
- `voice/build.js` — probe/sweep/thumb driver

`voice/voice.wav` is intentionally not committed — it is regenerable and large
(~64 MB). `node voice/render.js` resynthesizes it before encoding.

Commands (run from the repo root; deps already in root `package.json`):

```bash
node voice/sweep.js     # 206-frame render sweep, expects 0 errors
node voice/probe1.js    # 14 geometry probes (feet planting, hand reaches)
node voice/thumb.js     # regenerate thumbnail.jpg
node voice/render.js    # full re-render: audio.wav + voice.mp4 (needs ffmpeg)
```

Edit `voice/story.js` (keyframe arrays for chars/flags/shots/captions), then
re-render. Poses live in `voice/rig.js`; worlds and overlays in `voice/engine.js`.

## THE LONELIEST LIGHTHOUSE

A standalone 6-minute stickman horror thriller in `lighthouse/` — six acts: the
isolation, the transmission, the archive, the fog, the breach, the finale. One
keeper in a raincoat, one interior world (desk, radio, logbook, window, mirror,
iron lever), green glowing fog with the drowned walking in sync, and a mirror
with no reflection. Shares the tuned stickman rig from `voice/` (IK leg planting,
no-slip gait, stance gating) with a keeper/drowned palette and a raincoat accessory.

Files:

- `lighthouse/lighthouse.mp4` — final render, 1920×1080, 30 fps, 6:00, H.264 + AAC (~54 MB)
- `lighthouse/thumbnail.jpg` — poster frame (t=326, the empty mirror + titles)
- `lighthouse/index.html` — player page for the MP4
- `lighthouse/preview.html` — interactive canvas preview (play/pause + scrub, no audio)
- `lighthouse/rig.js` — stickman rig (voice lineage) + keeper/drowned palettes, coat, lever/hands poses
- `lighthouse/engine.js` — lighthouse interior world, drowned rows, fog/sunrise window views, radio UI, log overlays
- `lighthouse/story.js` — full 360 s timeline (chars, shots, flags, captions, cues)
- `lighthouse/audio.js` — procedural soundtrack: waves/rain/hum/calm beds + radio voices, shanty, door splinters, gulls
- `lighthouse/render.js` — audio synthesis + ffmpeg rawvideo pipe → lighthouse.mp4
- `lighthouse/sweep.js` / `probe1.js` / `crop.js` / `thumb.js` — QA sweep, 14 geometry probes, JPEG crops, thumbnail
- `lighthouse/build.js` — preview.html driver

Commands (run from the repo root; deps already in root `package.json`):

```bash
node lighthouse/sweep.js     # 206-frame render sweep, expects 0 errors
node lighthouse/probe1.js    # 14 geometry probes (plants, mic/lever reaches)
node lighthouse/thumb.js     # regenerate thumbnail.jpg
node lighthouse/render.js    # full re-render: audio.wav + lighthouse.mp4 (needs ffmpeg)
```


## THE CHIP-CHAN LIVESTREAM

A standalone 6-minute stickman found-footage thriller in `chipchan/` — six acts: the
stream, the clues, the dox, the apartment, the prison, the finale. One viewer at a
desk, one screen world (grainy 24/7 sleep stream with a real mini rig on the mattress,
scrolling bot chat, map/street-view dox, police report), a grimy hallway, the trap
room with tripod camera, and the timelapse with a healthy Chip-Chan watching from the
corner. Shares the tuned stickman rig from `voice/` (IK leg planting, no-slip gait,
stance gating) with viewer/chan palettes, hair accessories, and crowbar/flashlight/
tablet hand props.

Files:

- `chipchan/chipchan.mp4` — final render, 1920×1080, 30 fps, 6:00, H.264 + AAC (~41 MB)
- `chipchan/thumbnail.jpg` — poster frame (t=350, the corner reveal + titles)
- `chipchan/index.html` — player page for the MP4
- `chipchan/preview.html` — interactive canvas preview (play/pause + scrub, no audio)
- `chipchan/rig.js` — stickman rig (voice lineage) + viewer/chan palettes, pound/poundL poses
- `chipchan/engine.js` — viewer desk room, stream screen UI, hallway, trap room, overlays
- `chipchan/story.js` — full 360 s timeline (chars, shots, flags, captions, cues)
- `chipchan/audio.js` — procedural soundtrack: fan hum/stream beds + chat blips, whisper, train, lock clunk, speaker voice, timelapse drone
- `chipchan/render.js` — audio synthesis + ffmpeg rawvideo pipe → chipchan.mp4
- `chipchan/sweep.js` / `probe1.js` / `crop.js` / `zoom.js` / `thumb.js` — QA sweep, 15 geometry probes, JPEG crops, zoom crops, thumbnail
- `chipchan/build.js` — preview.html driver

Commands (run from the repo root; deps already in root `package.json`):

```bash
node chipchan/sweep.js     # 206-frame render sweep, expects 0 errors
node chipchan/probe1.js    # 15 geometry probes (plants, knob/door reaches)
node chipchan/thumb.js     # regenerate thumbnail.jpg
node chipchan/render.js    # full re-render: audio.wav + chipchan.mp4 (needs ffmpeg)
```

## FILMKIT — the recipe as a starter kit

`filmkit/` is a complete, working starter kit that reproduces this exact film
style: the tuned stickman rig (all movement fixes), a minimal working engine
with the frame-composer contract, an annotated story schema, an audio skeleton
(beds + cues), the render/preview/thumb pipeline, and the mandatory QA gates
(`sweep.js` 0 errors, `probe1.js` all PASS, visual crop review). See
`filmkit/README.md` (full spec) and `filmkit/AGENTS.md` (short agent brief) —
point an agent at the folder and it can build a matching film. The included
24 s demo story renders and passes all gates out of the box.
