# THE PLAGUE DOCTOR DVD

A 6:00 procedural stickman thriller rendered 100% in code — no footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer (`renderFrame(ctx, t, S)`); the soundtrack is synthesized offline.

Built on the parent repo's `filmkit` starter (`rig.js` reused as-is).

## The story

A blank DVD arrives in the mail, no return address. It contains footage of a
figure in a plague doctor mask standing inside an abandoned psychiatric
hospital. Hidden under the sound — in the audio frequencies — are photographs
of missing people. The footage starts leaking into the viewer's own life: the
corridor camera catches a night street, then his own building's door. The last
photo is a selfie. The reflection in the mask's lens is the person currently
watching the DVD.

## Act table

| Time | Act | Beat |
|---|---|---|
| 0:00–1:00 | ONE — the disc | Mail mat, envelope, disc into the slot. TV wakes on asylum corridor footage. Rules appear in captions: *don't watch past midnight, don't look for the faces, don't trust the audio.* |
| 1:00–2:00 | TWO — the frequencies | Hidden photographs surface from the audio track: D. HOLT (2019), M. VANCE (2021). Full-frame footage flashes between apartment beats. |
| 2:00–3:00 | THREE — the pattern | Third photo: K. OYELARAN (2023). The doctor in the footage is closer now — same corridor, bigger each time it cuts back. |
| 3:00–4:00 | FOUR — it leaks | The TV cuts to a night street — his own building's door. Knocks on his real door (172s, 174.5s). The footage knows where he lives. |
| 4:00–5:00 | FIVE — the selfie | Full-frame selfie: the plague doctor mask fills the screen. Inside the left lens: a small figure — the watcher, mid-motion, drawn from his own rig pose. Then the TV holds the same selfie for over a minute. |
| 5:00–6:00 | SIX — the viewer | Final caption card: *THE FINAL PHOTO WAS A SELFIE. — the mask was looking back.* Then the picture returns: the survivor alone in the dark apartment — until a second envelope slides under the door. *The DVD was never addressed to you. It was made for you.* He crosses to it; the iris closes; heartbeat, whisper, sub-drop; a heavy thud and the metal lock. Black. |

## Craft rules honored (from the filmkit post-mortems)

- **True scale / never floating** — couch seat at 806 px with the rig's
  `hipDrop 74` sit so feet reach the floor line (880); doctor planted on the
  asylum floor line, verified by probes not by eye.
- **Gait, not slides** — the rig's no-slip cycloid gait drives every walk;
  mirrored `walkL` poses for leftward movement.
- **Props glue to hands** — the DVD is drawn from the rig's right-hand debug
  point during the 21.7–24.5 s insert window.
- **Emissive after darkness** — tube light, TV glow, lamp glow and the mask's
  lens glint all draw after the darkness/grade pass so they burn through.
- **Deterministic** — every random pass seeds from `mulberry32(floor(t*30))`.
  Same `t` → same frame, always.

## QA gates (all green)

```bash
node sweep.js     # 206 frames, 0 errors
node probe1.js    # 8/8 PASS: feet planted (walk/sit/kneel/door/doctor),
                  # disc at hand, watcher visible in the lens, selfie mask pixels
node crop.js 8 22.5 40 45 75 160 175 232 255 300 330   # visual review set
node thumb.js     # thumb probe: bright 216/2304 (want >150), red present — PASS
```

## Rebuild

```bash
npm i skia-canvas ffmpeg-static dejavu-fonts-ttf   # once (or use parent repo's node_modules)
node render.js        # → plaguedoc.mp4 (6:00.00, 1920×1080, h264+aac)
node build.js         # → player.html (self-contained: rig+engine+story+audio inlined)
```

## Deliverables

| File | What |
|---|---|
| `plaguedoc.mp4` | the film — verified: `Duration 00:06:00.00`, `1920x1080 yuv420p 30fps` + `aac 44100 Hz stereo`; 56 cues + 7 beds, continuous sound end to end |
| `player.html` | the browser player — ▶ PLAY WITH SOUND, renders live via `renderFrame`, audio via `window.__PDVaudio` |
| `thumbnail.jpg` | poster frame (t=232 selfie) + title/tagline, brightness-lifted |
| `audio.wav` | synthesized soundtrack (exactly 6:00.000, length-checked against `S.duration` before muxing) |
