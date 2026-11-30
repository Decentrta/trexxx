# THE FIFTH CORNER

*Rule: if you wake at 3:33, do not move. Count the corners. There are 4. If 5 — close your eyes till 3:34.*

A 5:00 stickman code-film (1920×1080, 30 fps, 300.0 s), rendered 100% in code — no footage, no images, no AI video. Charcoal `#0e1218` world, one white stickman `#e8ecf4`, red `#ff2222` only for danger (the 3:33 digits, the `5 ?`, the ERROR card). No narrator: the wall card, the big corner numbers, the tape marks, the phone recording and the clock tell the story. Ends with the 1-second `ERROR 0334: STORAGE FULL.` card and a cut back to the first frame (loop-identity probe: 0 px differ).

## The story (4 nights + the swap)

| Act | Time | What happens |
| --- | --- | --- |
| Night 1 | 0:00–1:00 | 3:33 alarm → he counts the corners: big white `1 2 3 4` pop on the wall seams. 3:34. He made it. |
| Prep | 1:00–1:30 | Morning: he tapes white L-marks around the wardrobe base and sets his phone on a tripod, REC on, aimed at the bed and the right wall. |
| Night 2 | 1:30–2:05 | 3:33. The count — but the wardrobe now sits **20 cm** left of its tape (measured with a tape measure: `20 CM` on the floor). He shoves it back — mirrored pose, feet sliding — it won't move. He writes `4 CORNERS ONLY` on the wall in marker. |
| Night 3 | 2:05–3:20 | 3:33. The count reaches the marker text — the wall has **split down the middle of it**, folding into a breathing black crease. Red `5 ?`. He remembers the rule and slams his eyes shut: blackout, only the red clock ticking `3:33:40 → 3:34:00` while heavy footsteps pass the bed. He wakes at 3:34, plays the phone recording: while his eyes were shut, **a second stickman stood inside the 5th corner**, staring at the bed. He drops the phone. |
| Night 4 | 3:20–4:15 | 3:33. This time he keeps his eyes open, walks up to the crease with a flashlight: three motionless copies side by side, labeled `NIGHT 1 · NIGHT 2 · NIGHT 3`, breathing in sync. He stumbles back. |
| The swap | 4:15–5:00 | 3:34 beeps once. He spins to run — `NIGHT 4` is waking in his bed. He is still standing inside the 5th corner; a faint `NIGHT 4` fades onto **his** chest. The corner walls fold shut like box flaps. POV from inside: the new one counts `1 2 3 4` and locks eyes with him for one second. Black. `ERROR 0334: STORAGE FULL.` |

## Craft notes

- **True world scale**: humans 290 px ≈ 1.7 m, floor `GY = 880`, room 0–2100. Feet probe-planted at 880 in every standing/kneeling/walking frame; sitting in bed uses a separate baseline (851, hip on the 812 mattress top, feet ON the mattress — not the floor); lying baseline (1236, 858) puts the head at (980, 794) on the pillow.
- **Corner-count pop system**: 16 binary count tracks (4 per night × 3 nights + 4 in the POV finale), each popping a 140–150 px white number with a scale-pop and a `pop` sound tick (the `5 ?` adds a sub thud: `popRed`).
- **Props glue to hands** (calibrated against rig debug points, probe-verified): tape measure in the tape gap (hand 1521, 815), marker write hand exactly on the text line (1782, 762), phone pickup on the tripod body (736, 706), mirrored shove with both hands on the wardrobe edge (1497, 638).
- **Mirrored movement**: the night-2 shove is a leftward effort — the character runs a keyframed `mk` mirror track (102.2–109.8) so the gait doesn't moonwalk; `walkL`/`runL` used for all leftward travel.
- **Camera**: 56 step-held shots, no drift, subtle per-shot push `1 + 0.003·i` — authored exact so late closeups keep the crease in frame.
- **POV finale**: from 270.6 s the frame is the inside of the closing corner — gap `60 + (1−flaps)·1150` px, rough jittered flap slabs, the room beyond, and the count drawn after the grade so it burns through.
- **The fold is gradual**: `flaps` is the one flag evaluated with linear interpolation (everything else is step-held) so the corner visibly swallows him 265.8 → 280.6, then the `slam`.
- **Sound**: 5 beds (room dread hum, air, escalating heartbeat, rising drone, raspy crease-breath) + 38 cue kinds. Total silence during the eyes-shut blackout (147–157.9) and again 281.2–296.5 before the ERROR card. Master soft-clip `tanh(mix·1.55)·0.92`, peak 0.715, WAV exactly 300.000 s.

## QA gates (all green)

- `node sweep.js` — 167 frames sampled (every 2.5 s + 46 key times), **0 errors**
- `node probe1.js` — **27/27 PASS**: 13 geometry probes (pillow, mattress, floor plants, 4 prop reaches, trapped-inside-recess) + 14 pixel asserts (red clock digits, corner numbers, tape marks, REC dot, `20 CM`, marker text, `5 ?`, blackout clock, phone insert, copies+labels, `NIGHT 4` label, POV gap, ERROR card, loop identity = 0 px differ)
- `node crop.js 3 8 16 24 45 56 76 96 114 141 152 180 216 235 253 262 274 280 297` — visual review per act
- `ffmpeg -i corner.mp4` (ffprobe not available) — `Duration: 00:05:00.00`, 1920×1080, h264 yuv420p 30 fps + aac 44100 Hz stereo
- `node thumb.js` — thumbnail gate: bright 163/2304 at 64×36, red accent 42 → PASS
- player audio global `window.__CORNaudio` matches build.js

## Rebuild

```bash
node audio.js        # audio.wav (300.000 s, peak 0.715)
node build.js        # player.html (self-contained; audio global __CORNaudio)
node render.js       # corner.mp4 (9000 frames → ffmpeg pipe)
node thumb.js        # thumbnail.jpg
node sweep.js && node probe1.js   # QA
```
