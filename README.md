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

## demo/ — THE NIGHT SHIFT (filmkit style demo)

A 60-second demo built from `filmkit/` (see that folder's README/AGENTS.md) —
one room, one hanging bulb, one door. Showcases the kit's style end to end:
planted IK gait, pose-driven acting (stand/walk/sit/write/shock/frozen),
light-out story beat, procedural audio beds + cues (hum, pad, wind, pops,
knocks, whisper), grain/vignette grade, chapter card, iris-out.

- `demo/demo.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 60.00 s
- `demo/index.html` — MP4 player page · `demo/preview.html` — silent canvas player
- QA: `node demo/sweep.js` → 0 errors · `node demo/probe1.js` → 5/5 PASS

## plaguedoc/ — THE PLAGUE DOCTOR DVD

A 6:00 procedural stickman thriller built from `filmkit/` — a blank DVD
arrives with asylum footage of a plague doctor; photographs of missing people
hide in the audio frequencies; the final photo is a selfie and the mask's
lens reflects the person currently watching. See `plaguedoc/README.md`.

- `plaguedoc/plaguedoc.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 6:00.00
- `plaguedoc/player.html` — self-contained player (canvas + `__PDVaudio`)
- QA: sweep 0 errors · probe1 8/8 PASS · thumb probe PASS

## u85/ — U-85: THE PASSENGER

A 6:00 procedural stickman thriller built from `filmkit/` — a WWII U-boat
crew reports a "sea monster" and is dismissed as hysteria; decades later a
salvage crew finds the hull intact, 45 skeletons at their posts, and a 46th
in the captain's chair wearing a modern diving suit. Grounded in the real
loss of U-85 off Cape Hatteras, April 14, 1942. See `u85/README.md`.

- `u85/u85.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 6:00.00
- `u85/player.html` — self-contained player (canvas + `__U85audio`)
- QA: sweep 0 errors · probe1 13/13 PASS · thumb probe PASS

## fred/ — THE FRED PROBLEM

A 6:00 procedural stickman thriller built from `filmkit/` — a night-shift
trainee learns the manual's one bizarre rule: *if a caller asks for "Fred,"
convince them Fred is not here; do not transfer the call.* The Fred calls
come anyway, then the calls stop coming from outside — and when he finally
presses TRANSFER, the voice says "thank you for letting me in" from inside
the room. See `fred/README.md`.

- `fred/fred.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 6:00.00
- `fred/player.html` — self-contained player (canvas + `__FREDaudio`)
- QA: sweep 0 errors · probe1 20/20 PASS · thumb probe PASS

## culvert/ — THE CULVERT MIMIC

A 6:00 procedural stickman horror film built from `filmkit/` — a town legend
with a rule on page one of the archive: *do not impersonate The Culvert, or
you will become it.* He dresses up for a viral video and walks into the pipe;
decades in, he finds a perfectly preserved corpse sitting at a table wearing
the same costume — and when he turns around, the real Culvert is behind him.
It doesn't kill him. It smiles and says "thank you for the new body." The
thing wearing his face walks out into morning; something else sits down at
the table. See `culvert/README.md`.

- `culvert/culvert.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 6:00.00
- `culvert/player.html` — self-contained player (canvas + `__CULVERTaudio`)
- QA: sweep 0 errors · probe1 22/22 PASS · thumb probe PASS

## chalk/ — CHALK RULES

A 6:00 procedural stickman horror film and the first built end to end on the
Midnight Error style contract: dark blue-grey rooms, one white stickman, red
only for danger, no narrator. The school janitor's night rules: *never mop
the red stain · leave the classroom light on · if the chalk writes by
itself, stop and read.* The chalk finishes its sentence — "THANK YOU FOR
STAYING." — one second of total silence, then the camera pulls out: the room
is a chalkboard drawing and a giant hand lifts an eraser. Ends with the
1-second ERROR card and a cut back to the first frame (the loop is
pixel-identical, probe-verified). See `chalk/README.md`.

- `chalk/chalk.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 6:00.00
- `chalk/player.html` — self-contained player (canvas + `__CHALKaudio`)
- QA: sweep 0 errors · probe1 24/24 PASS · thumb probe PASS

## nightshift/ — NIGHT SHIFT: 5 RULES

A 5:30 procedural stickman horror film on the Midnight Error style contract:
dark slate/charcoal `#0d1117`, cold fluorescent cyan `#a8c7db`, red only for
danger, one navy `#1a2b4c` reserved exclusively for the Coat. Five nights,
five rules for the night guard — *don't serve the man in the blue coat ·
count to 10 with your eyes shut · never check CAM 04 after 3 AM · never
answer your own voice on the intercom · don't leave before relief arrives.*
Each rule tested, each night worse. On night five the relief guard arrives —
it is the man in the blue coat, smiling: *"My shift is finally over."* A 6th
rule appears in wet ink (**HE IS ALLOWED TO LEAVE NOW. YOU ARE NOT.**), the
exit doors are welded, the guard's reflection wears the coat, the lights die
one by one — **ERROR 0006: CYCLE RESTARTED** — and the film loops to its
first frame (pixel-identical, probe-verified). See `nightshift/README.md`.

- `nightshift/nightshift.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 5:30.00
- `nightshift/player.html` — self-contained player (canvas + `__NSaudio`)
- QA: sweep 0 errors · probe1 25/25 PASS · thumb probe PASS

## corner/ — THE FIFTH CORNER

A 5:00 Midnight-Error rule film built from the locked second-by-second
animation sheet: *if you wake at 3:33, count the corners — there are 4; if
5, close your eyes till 3:34.* Four nights, each worse than the last — a
20 cm wardrobe shift proven with tape marks and a phone on a tripod; the
drywall splitting open at the marker text **4 CORNERS ONLY** into a
breathing black crease (**5 ?**); the eyes-shut blackout with only the red
clock seconds ticking; the phone recording showing a second stickman
standing in the corner while he slept; the flashlight revealing three
side-by-side copies labeled **NIGHT 1 / NIGHT 2 / NIGHT 3**. Then the swap:
at 3:34 NIGHT 4 wakes in his bed while he is still standing inside the 5th
corner. The flaps fold shut, the new stickman counts `1 2 3 4` and locks
eyes with him through the closing gap — **ERROR 0334: STORAGE FULL** — and
the film cuts back to its first frame (loop-identity probe-verified, 0
diff). See `corner/README.md`.

- `corner/corner.mp4` — 1920×1080, 30 fps, h264 + AAC, exactly 5:00.00
- `corner/player.html` — self-contained player (canvas + `__CORNaudio`)
- QA: sweep 0 errors · probe1 27/27 PASS · thumb probe PASS
