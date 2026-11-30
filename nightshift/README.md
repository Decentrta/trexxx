# NIGHT SHIFT: 5 RULES

A 5:30 procedural stickman horror film rendered 100% in code — no footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer (`renderFrame(ctx, t, S)`); the soundtrack is synthesized offline.

Built on the **Midnight Error style contract**: dark slate/charcoal rooms
(`#0d1117`), cold fluorescent cyan (`#a8c7db`), red (`#ff3333`) only for
danger, one navy (`#1a2b4c`) reserved exclusively for the Coat. No narrator —
text cards, a clipboard, the intercom and the CCTV feeds carry the story.

The premise: a security guard's five night-shift protocols — *1. If the man in
the blue coat enters, do not speak or serve him. 2. If the lights flicker,
close your eyes and count to 10. 3. Never check CAM 04 (Storage) after 3 AM.
4. If you hear your own voice on the intercom, do not answer. 5. Shift ends at
6 AM; do not leave until relief arrives.* Each night tests one rule. On the
fifth night the relief guard arrives — it is the man in the blue coat, his
face finally smiling: *"My shift is finally over."* The clipboard grows a
**6th rule in wet ink: HE IS ALLOWED TO LEAVE NOW. YOU ARE NOT.** The exit
doors are welded shut, the guard's own reflection wears the navy coat, the
lights die one by one — **ERROR 0006: CYCLE RESTARTED** — and the film cuts
back to its first frame.

## The five nights (Midnight Error long-form template)

| Time | Act | Beat |
|---|---|---|
| 0:00–1:15 | Night 1 — The Man in the Blue Coat | The guard reads the memo; a blank-faced man in a navy coat enters the lobby and taps a coin on the glass. The guard keeps his head down. At 6 AM the man is gone; one navy button sits on the counter. |
| 1:15–2:15 | Night 2 — The Flicker | Lights strobe; eyes shut; a countdown whispered from an impossible direction, footstep creaks *inside* the booth, breath at the left ear. The room is empty — but the coffee cup has moved. |
| 2:15–3:15 | Night 3 — The Intercom Mimic | The intercom opens with static: the guard's own voice, sobbing, begging to be let out of storage. He checks Rule 4, flips the intercom OFF; the crying turns into a low mocking laugh; on CAM 02 the storage door bulges outward. |
| 3:15–4:15 | Night 4 — The Strategic Breach | He breaks Rule 3 on purpose. CAM 04 shows a storage desk holding a live monitor of *him at his desk right now* — and a shadow steps out of his booth's ceiling behind him. A note slides under the door: "THANK YOU FOR LOOKING." |
| 4:15–5:30 | Night 5 — The 6th Rule | The relief guard is the man in the blue coat. He lays the coat across the guard's chair, smiles, and walks out into the sun. Rule 6 appears in wet ink. The doors are welded. The guard wears the coat. The lights die. ERROR 0006. Loop. |

**The ending in one sentence:** the guard was never the guard — every man who
sits in that booth becomes the next man in the blue coat, and his relief
already wears his face.

## Craft notes

- **Seated-reach calibration.** The guard presses three desk controls
  (UNLOCK, intercom OFF, CAM 04) from the chair at `SEAT_X = 780`. Standing
  reaches floated his feet, so every press uses a seated pose override
  (`hipDrop: 74, crouch: 0.02` with tuned `Rs/Re`); the button positions were
  measured from rig debug hand points at full extension (x ≈ 886–888, feet
  planted at y = 880): UNLOCK (886, 722), CAM 04 (887, 749), OFF (884, 766).
  Probe 1 verifies each hand lands within ~6 px of its button.
- **The Coat reveal system.** The navy coat is drawn from rig debug points
  (shoulders → hem, collar notch, buttons) with a left→right reveal clip
  driven by `R.coatOn`; the coatman wears it rig-level via `acc: 'coat'`, and
  the final reflection beat re-uses the same draw path on the guard. The
  coat-on-chair beat was brightened (`#24395f` + rim strokes) so it reads at
  a glance.
- **The CAM 04 full-frame feed.** `drawFeedFull` takes over the screen with a
  green night-vision storage scene (grain, scanlines, rolling band, REC UI);
  the flag track was trimmed to end at 236.5 s so the note slide (238 s) and
  pickup (243 s) play in the booth, not under a black feed.
- **Sound is diegetic.** 5 beds (45 Hz sub-hum + fluorescent buzz, clock
  tick, drone, air, glass) and 31 one-shot cue kinds — coin tap, whispered
  countdown panned to the left ear (-0.85), intercom static burst, mock laugh,
  door bulge bang, wet shoe squeak, cloth, ink writing, slam, light-off.
  Silence is designed: a 1 s dead window just before the ERROR card.

## QA gates (all green)

- `node sweep.js` — 165 frames, **0 errors**
- `node probe1.js` — **25/25 PASS** (11 geometric: feet planted, seated
  button reaches, note pickup, pound; 14 pixel: memo, tubes, monitor glow,
  clipboard, LED, navy coat/button, feed, note ink, rule-6 paper, UI red,
  ERROR card, and the loop-identity check t = 329.7 vs t = 0, diff = 0)
- `node thumb.js` — thumbnail probe **PASS** (bright 544/2304, red 58)
- MP4 verified: `Duration: 00:05:30.00`, 1920×1080, h264 yuv420p 30 fps +
  AAC 44100 Hz stereo; audio WAV exactly 330.000 s, peak 0.792

## Rebuild

```bash
node audio.js        # regenerate audio.wav (then verify length vs S.duration)
node build.js        # regenerate player.html (inlines story + audio + engine)
node render.js       # 9900 frames → ffmpeg pipe → nightshift.mp4
node probe1.js && node sweep.js && node thumb.js   # QA gates
node crop.js 30 145 228 248 298 306                # visual spot review
```

Outputs: `nightshift.mp4` (1920×1080, 5:30.00, h264 + AAC),
`player.html` (self-contained, audio global `window.__NSaudio`),
`thumbnail.jpg`.
