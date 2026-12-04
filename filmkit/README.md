# FILMKIT — make another film exactly in this style

A complete, working starter kit for a 6-minute procedural stickman thriller.
Copy this folder, rewrite the story/worlds, keep the rig, pass the QA gates,
render, deliver. Everything here was tuned across three finished films
(`voice/`, `lighthouse/`, `chipchan/` in the parent repo) and multiple rounds
of user feedback on character movement — the rig encodes all of it.

## 0. The one rule

**DO NOT rewrite `rig.js` (the stickman rig).** It is the accumulated result of
every animation bug report: legs folding to the ground, tangled/crossed legs at
the hip, 70–80° body lean while walking, unnaturally fast limbs. Re-inventing
the character animation reproduces exactly those bugs. Reuse it as-is and add
new *poses* to its pose table only (§3).

## 1. Quick start

```bash
cp -r filmkit myfilm && cd myfilm
# 1. Write the film: story.js (timeline) + audio.js (beds/cues)
# 2. Build the world(s): replace drawRoom() in engine.js with your sets
# 3. QA until green:
node sweep.js          # renders every 2.5s + key moments → must be 0 errors
node probe1.js         # geometry probes → must be ALL PASS
node crop.js 10 45 90  # dump QA frames of key moments → REVIEW VISUALLY
# 4. Render + thumbnail:
node thumb.js && node render.js   # → filmkit.mp4 (rename to yourfilm.mp4)
node build.js          # regenerate preview.html
```

Dependencies (already in the parent repo's root `package.json`; install there
or `npm i skia-canvas ffmpeg-static dejavu-fonts-ttf` in a standalone project):

- `skia-canvas` — canvas rendering (+ DejaVu fonts registered as Arial)
- `ffmpeg-static` — MP4 encoding (rawvideo pipe, no temp frames)
- Node 18+

## 2. File responsibilities (keep this architecture)

| File | Role | Change? |
|---|---|---|
| `rig.js` | stickman rig: pose table, IK legs, gait, palettes, drawStick | **Never rewrite.** Add poses/palettes only |
| `story.js` | the entire film as data: chars, shots, flags, captions, chapters, fx, audio | Rewrite — this is the film |
| `engine.js` | worlds (sets), world switch, overlays, grade, frame composer | Rewrite draw functions; keep the composer contract |
| `audio.js` | procedural soundtrack: beds (loops) + cue kinds (one-shots) | Rewrite sounds; keep `synth`/`writeWav` API |
| `render.js` | audio synth + ffmpeg pipe → mp4 | Change output filename + title only |
| `probe1.js` | geometric QA (feet planted, hands reach targets) | Extend to every key beat of your film |
| `sweep.js` | renders ~206 frames, counts hard errors | Keep as-is |
| `crop.js` / `zoom.js` | dump QA JPEGs of given timestamps | Keep |
| `thumb.js` | poster frame + title | Set your title + frame |
| `build.js` | generates `preview.html` (silent browser player) | Keep |
| `index.html` | MP4 player page | Set title + logline + filename |

## 3. Character: pose system

Poses are entries in the `P` table in `rig.js`. Full pose key set
(`POSE_KEYS`): `lean, headTilt, headTurn, crouch, hipDrop, thighL, shinL,
Ls, Le, Rs, Re, Lh, Lk, Rh, Rk, phase, cycle`.

- `lean` — torso tilt in radians. **0 = upright. +x = forward (right).**
  Walking/running must stay ≤ ~0.25; standing idle 0–0.1. Large leans (0.5+)
  are only for deliberate bends (pick, press) — never gait.
- `crouch` — 0..1 squat amount (bends knees, lowers torso).
- `hipDrop` — lowers the hip; **seated poses need it** (~74 for a chair-height
  seat, scaled to seat height). Standing poses use 0.
- `thighL/shinL` — leg segment angles for standing (defaults 80/76 keep the
  legs straight down). DO NOT set these on gait poses.
- `Ls/Le` (left shoulder/elbow), `Rs/Re` (right) — arm angles from straight
  down, positive = forward, negative = back. Elbow positive bends the
  forearm forward.
- `Lh/Lk`, `Rh/Rk` — hip/knee angles (seated poses only; positive Lh brings
  the thigh forward, negative Lk bends the knee back).
- `cycle`/`phase` — nonzero only for procedural cycles (gait is automatic
  from `speed`; you never hand-animate walking).

Reference poses that are already correct — copy their numbers:
`stand` (hipDrop 0, thighL 80/shinL 76), `walk`/`walkL`, `run`, `sit`/`chair`
(hipDrop 74, Lh 32, Lk -85), `sitFloor`, `lieBed` (lean 1.34, y = mattress top,
never move xk during it), `write`, `reachL`/`reachR`, `pound`/`poundL`,
`frozen`, `cower`, `shock`.

**Mirroring:** to face left, use the `-L` variants (`walkL`, `poundL`, …) —
negate ALL the x-ish keys (`lean, headTurn, Ls, Le, Rs, Re, Lh, Lk, Rh, Rk`).
Never just flip `lean`.

**New pose template:**
```js
myPose: { lean: 0.05, headTilt: 0.05, headTurn: 0.1, crouch: 0, hipDrop: 0,
          thighL: 80, shinL: 76, Ls: -6, Le: 10, Rs: 6, Re: 12,
          Lh: -3, Lk: 3, Rh: 3, Rk: -3, phase: 0, cycle: 0 },
```

## 4. Movement rules (these were all user-reported bugs — do not regress)

1. **Feet plant on the floor via IK** whenever `speed` is below the gait
   threshold (~6 px/s) and `cycle` is 0. This is automatic — but it means any
   pose must keep feet near the floor or the IK will stretch legs. Seated
   poses must set `hipDrop` so feet actually reach the floor.
2. **Gait is stance-gated and speed-derived.** You never keyframe steps; you
   keyframe position (`xk`) and the rig generates steps. Slow, plausible
   speeds: walk 40–90 px/s, run 120–260 px/s. Anything faster looks frantic.
3. **Arrive, then pose.** xk position keyframes must NOT move during
   lying/seated/kneeling pose segments — a moving y-baseline during `lieBed`
   produces a sliding ghost. Pattern: `[t,'walk'] → arrive at x → [t+ε,'sit']`.
4. **Blend windows:** pose blends run from each kf to the next (~2 s default).
   Give every pose ≥ 1.5 s before the next kf, and don't start a blend while
   still translating.
5. **Transitions sit→stand:** rise first (`sit` → `stand` blend), THEN walk
   (xk movement starts after the blend is mostly done).
6. **Never animate limbs "by hand"** — no per-keyframe arm flailing. Use pose
   overrides only for one-shot emphasis (e.g. `[260.5,'pound',{Ls:44}]`),
   mirrored pairs for rhythm.
7. **Y transitions:** yk changes (lie→sit→stand) need pose blends that match
   (hip at mattress → hip at floor). Change yk across the same window as the
   pose blend.

## 5. Choreography & staging

- **World space:** floor line `GY = 880`, ceiling `CEIL = 464`. A `h: 280`
  figure spans roughly y 600–880 standing. Lay your sets out along one long
  x-axis (bedroom 300–1600, diner 2300–3600, street 4000–5200, …) and let the
  camera jump between them via shots — off-screen sets cost nothing.
- **Shots:** `[t, cx, cy, z]`; each shot auto-drifts +8 px and +1.2 % zoom
  (index-based). 2–4 shots per minute. z: wide 0.85, medium 1.1, close 1.5–1.9.
  **Check framing at key beats** (subject ≥1/3 from any screen edge — crop.js
  + a look, or sample `S._dbg.cam`).
- **Six-act shape (360 s):** 0–60 hook, 60–120 escalation, 120–180
  investigation/reveal, 180–240 flight/panic, 240–300 trap closes, 300–360
  twist + text card + final whisper. End with: twist text card → cut to black
  → one last caption/sting.
- **Chapters:** one card per act (`noHead: true` = full black card). Captions
  carry all dialogue/spoken lines (there is no voice acting).
- **sweat/tremble:** ramp with tension (0→1); reset to 0 on calm beats.

## 6. Visual style (match the existing films)

- Palettes in `rig.js` `PAL` — warm off-white `#d4cfc0`-ish lines on near-black
  sets; one accent color per film (red clock, green fog, monitor cyan).
- Base frame: `#020304` clear, dark grade `rgba(5,8,14,0.16)`, animated grain,
  radial vignette (all already in the composer — keep them).
- Every world needs a light *source* with a story purpose (clock, monitor,
  lamp, moonlit window) and it should flicker/die on a story beat.
- Text on screen: title cards, phone overlays, chat panels — draw them as
  crisp dark panels with light text, never pure white.

## 7. Audio (procedural, no samples)

- 3–6 **beds** (room tone, wind, hum, dread pad, location bed) mixed by env
  arrays `[t, gain]` at 100 ms resolution in `S.audio.beds`. Beds duck to 0
  during silence beats — silence is a weapon in these films.
- **Cues** `{t, kind}`: impact thuds, stings, UI pings, whispers (filtered
  noise bursts), scrapes (slow AM noise), door slams, electric pops.
  Whisper rule: bandpassed noise + slow LFO, gain ≤ 0.15, it must feel
  *close* (pan ±0.1, no reverb tail).
- Master: soft clip `tanh`, 1.5 s fade out. Keep peaks ≤ ~0.5 or it pumps.

## 8. QA gates (ALL mandatory before delivery)

1. `node sweep.js` → `0 errors` across ~206 frames.
2. `node probe1.js` → every check PASS. Rules: at every seated/standing story
   beat, a **plant** probe (feet within tolY 8–10 of floor 880); for every
   prop interaction, a **hand** probe (d ≤ 45–85 depending on zoom).
3. `node crop.js <key times>` → visually inspect every act: feet planted,
   no leg crossing at the hip, lean plausible, camera framing, caption
   readable, no floating props.
4. `node render.js` → verify with ffprobe: duration exactly 6:00 (or story
   duration), video h264 yuv420p 1920×1080 30 fps, audio aac stereo.
5. `node thumb.js` → poster reads at a glance (twist imagery + title).

## 9. Delivery (repo conventions)

- Film lives in its own lowercase folder: `myfilm/`.
- Commit: code + `myfilm.mp4` + `thumbnail.jpg` + `preview.html` + `index.html`.
- Do NOT commit `qa/` or `audio.wav`.
- Update root `README.md` (new section, same shape as the others) and root
  `index.html` gallery (one card per film).
- Branch `vibe/<slug>-82c2f1`, push, and post a delivery comment on the PR
  with: watch path, six-act summary, what's new, QA numbers.
- PR title/commit style: `myfilm: THE TITLE — 6-minute procedural stickman thriller`.

## 10. Reference films (in the parent repo)

- `voice/` — THE VOICE IN THE WALLS (bedroom/apartment, phone UI)
- `lighthouse/` — THE LONELIEST LIGHTHOUSE (interior, fog, drowned rows)
- `chipchan/` — THE CHIP-CHAN LIVESTREAM (screen-within-screen, trap room)

Each has a full README section, a 48-shot 360 s story, and its own probes.
Read `story.js` of any of them before writing yours — that is the most
complete example of the schema in practice.

## 11. Shorts built from this kit (in `shorts/`, delivered on vibe branches)

Shorter films (55–120 s) built by copying this kit into `shorts/<name>/` and
rewriting `story.js` + `drawRoom()` per the rules above. The gallery
`index.html` links to each one's player page.

- `shorts/mirror/` — THE MIRROR, THE LAG (60 s): lagged reflection stops
  obeying the lag; glowing hollow eyes + over-wide smile at the payoff line.
- `shorts/secondpassenger/` — SECOND PASSENGER v1 (55 s): spec-transcribed
  car-interior build (frozen reference copy).
- `shorts/second-passenger/` — SECOND PASSENGER v4 (55 s): side-view cutaway
  rebuild at reference scale (1.6 px/cm, 175 cm person = 280 px), wheel-grip
  IK, gauge cluster, profile seats.
- `shorts/security-feed/` — SECURITY FEED (55 s): CCTV feed shows him sleeping
  in the nap chair while he sits at the desk; the feed ends with two of him.
- `shorts/lighthouse-demo/` — THE LIGHTHOUSE KEEPER (120 s): non-horror
  paper-and-ink explainer demo (`tone: 'paper'` gates off the dark
  grade/grain/vignette; `PAL.ink` figures; face track; 3-plane parallax;
  one accent colour `#c1452f` reserved for flame/alarm; number + citation
  overlays; hard cuts + never-static smoothed camera). Proves the kit works
  for neutral School-A explainers, not only horror.
