# THE CULVERT MIMIC

A 6:00 procedural stickman horror film rendered 100% in code — no footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer (`renderFrame(ctx, t, S)`); the soundtrack is synthesized offline.

Built on the parent repo's `filmkit` starter with the upgraded realism rig
(`rig.js`: fingers, foot pitch/roll, neck stroke, gait elbow fold). The hook
is the town legend everyone half-remembers: the thing in the culvert, and the
rule on page one of the archive — *"do not impersonate The Culvert, or you
will become it."*

## The story

Every town has one. Ours lives in the culvert. In 1979 three kids went in;
one came out. A costume channel wants a viral video, so he puts on the
costume — tarp, gloves, a mask made from a bucket — and walks into the pipe
with his phone recording. Views climb while he walks the ledge: graffiti from
1983, handprints in the slime **facing out**. The tunnel opens into a round
chamber with a table in the middle — and somebody sitting at it. Decades old,
kept perfect, wearing the same costume. Its phone is on the table too, still
recording. He turns around and the real Culvert is behind him. It doesn't
chase. It walks. It leans in and says, *"Thank you for the new body."* A
flash, a glitch — and the mask is not a mask anymore. The thing in his face
puts on his gloves — his hands fit them — and walks out of the pipe into
morning. His bestie says hi to it. It says hi back. She doesn't look up. His
video hits 4.7M views; the top comment reads *"WAIT — WHO'S THAT BEHIND
YOU?"* And down in the dark, something else in a bucket mask sits down at the
table. It waits at the table. It always waits.

## Act table

| Time | Act | Beat |
|---|---|---|
| 0:00–1:00 | ONE — the rule | Cold hook: the pipe mouth + the rule card. "8 HOURS EARLIER." The legend, the 1979 kids, the rule. He puts the costume on for a costume channel; 880,000 people watch. |
| 1:00–2:00 | TWO — the ledge | Inside. The pipe breathes cool air. The video posts at 21:00 — views climb as he walks. Graffiti from 1983. The handprints in the slime face OUT. Views: 61,000. "BRO THIS IS SO FAKE." |
| 2:00–3:00 | THREE — the chamber | The tunnel opens into a round chamber. A table. Somebody sitting at it — decades old, kept perfect, wearing the same costume. Its phone is still recording. It posted everything: 1.2M views. |
| 3:00–4:00 | FOUR — behind you | The water stops. Somebody is behind him. Taller than the costume. The costume was never a costume. He runs — the ledge gives his steps back to him. It doesn't chase; it walks. *"THANK YOU FOR THE NEW BODY."* Flash, glitch — the swap. |
| 4:00–5:00 | FIVE — the walk out | Somebody has to sit at the table. It puts his gloves on — his hands fit them. It walks out wearing his face. Down below, the new keeper sits at the table; the phone stays on it, still recording. The Culvert has a new keeper. |
| 5:00–6:00 | SIX — morning | Morning. It says hi to his friend; she says hi back without looking up. Views: 4.7M. Top comment: "WAIT — WHO'S THAT BEHIND YOU?" Something else in a bucket mask comes down the ledge. Final card: THE CULVERT HAS NEVER HURT ANYONE — it keeps the bodies it is given. |

## Craft rules honored (from the filmkit post-mortems)

- **True scale / never floating** — the pipe mouth (r 205px), the walkway
  ledge, the chamber floor and the stool seat are all real surfaces; feet
  verified planted by pixel probes at dusk, on the ledge, at the table and
  seated, not by eye.
- **Gait, not slides** — the rig's no-slip cycloid gait drives every walk and
  run; the mimic moves leftward on mirrored `walkL` poses (it must walk — no
  `noStep` anywhere on it), and the hero's escape run uses `runL`.
- **Props glue to hands** — the phone is drawn from the rig `handR` debug
  point, and the flashlight cone is emitted from that same world point
  (mirror-aware), so the light can never detach from the hand.
- **Characters face each other, not the camera** — the hero faces the table
  and the graffiti he reads; the mimic approaches from behind; the swap
  moment is keyed by a character-level mirror track (`mk`), not a pose hack.
- **Distinct silhouettes** — bestie is shorter with hair accents, the mimic
  is 300px tall on a drowned pale palette, the corpse is a smaller seated
  figure; the bucket mask + tarp shawl make the hero read at any distance.
- **Emissive after darkness** — flashlight cone, bulb, table-phone glow, REC
  dot, water glints and the mimic's smile all draw after the grade pass
  (`drawEmissives`) so they burn through the dark. The tunnel-mouth glow is
  world light and draws before the characters, so entering figures occlude
  it instead of being washed out.
- **Diegetic middle ground** — no narrator: wind over the mouth, the water
  gutter, drips, the fluorescent hum, the phone's recording hiss and the
  low drone carry the story between captions.
- **Deterministic** — every random pass seeds from
  `mulberry32(floor(t*30)*131 + 17)`. Same `t` → same frame, always.

## QA gates (all green)

```bash
node sweep.js     # 206 frames, 0 errors
node probe1.js    # 22/22 PASS: feet planted (outside/ledge/chamber/table),
                  # phone at ear, hands holding the mask, mimic behind hero,
                  # bestie's raised wave, pipe-mouth darkness, flashlight
                  # cone pixels, graffiti chalk, handprints, caged bulb,
                  # table REC dot, mimic smile, both inserts, UI glow
node crop.js 3 20 46 70 100 148 170 200 232 254 282 306 330 335 350
node thumb.js     # thumb probe: brightness + red accent — PASS
```

## Rebuild

```bash
npm i skia-canvas ffmpeg-static dejavu-fonts-ttf   # once (or use parent repo's node_modules)
node render.js        # → culvert.mp4 (6:00.00, 1920×1080, h264+aac)
node build.js         # → player.html (self-contained: rig+engine+story+audio inlined)
```

## Deliverables

| File | What |
|---|---|
| `culvert.mp4` | the film — verified: `Duration 00:06:00.00`, `1920x1080 yuv420p 30fps` + `aac 44100 Hz stereo` |
| `player.html` | the browser player — ▶ PLAY WITH SOUND, renders live via `renderFrame`, audio via `window.__CULVERTaudio` |
| `thumbnail.jpg` | poster frame (t=200, the mimic's smile behind him) + title/tagline, brightness-lifted |
| `audio.wav` | synthesized soundtrack (exactly 6:00.000, peak 0.655, no dead-air windows, length-checked against `S.duration` before muxing) |
