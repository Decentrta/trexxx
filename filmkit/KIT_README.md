# filmkit — the episode kit (v3, December 2026)

Code-drawn history explainers: every frame is drawn by code (Node + @napi-rs/canvas + ffmpeg),
the narration is Kokoro TTS (or a human), and automatic checks ("guards") stop a build the moment
something is wrong. This kit has **no dependency on the old engine** (rig.js, keeper.js, fog.js,
the p1–p5 parts). Old episodes keep their own copies; new episodes use only the files below.

## Files

| File | What it does |
|---|---|
| `util.js` | math, easing, keyframes (`kfSmooth` rests at the ends; `{rest:false}` keeps end speed), seeded random (`mulberry32`), colour helpers |
| `cues.js` | the ONE script-to-caption splitter, shared by captions, shots and voice clips |
| `timeline.js` | narration-first timing; the **shot table** (shots placed by their opening words); captions lines; `cueAt(/words/)` |
| `rig2.js` | characters: proportions, outfits, poses, faces, walk without foot-slide, IK, views 0–180°, `selfTest()` |
| `props.js` | real objects drawn from reference specs (`refs/*.json`, metres, sourced) at real scale: `PR.scene({ pxPerM })`, R1–R3 |
| `refsheet.js` | R4 model sheet of a spec: metre grid, 1.8 m person, estimates outlined — compare with a reference picture |
| `refs/` | the shared reference library (example: `titanic.json`, draft) |
| `people.js` | draws rig2 characters with the figure rules: height by framing (G2), caption band (G3), no seatless sitting (M8), contacts (`touch`) |
| `depth.js` | 2.5D layers (FAR/MID/NEAR/FRONT) drawn straight onto the frame back to front, exact dimming, perspective planes, `planeUV`, the depth audit |
| `text.js` | captions, labels, cards, chapter chip, title, end card — with overlap and size rules |
| `engine.js` | renders a frame in a fixed order and runs the whole-film check (also G13 memory) |
| `audio.js` | sound bed and effects locked to words, .wav, .srt, cue sheet, narration mix script |
| `render.js` | the command line every episode uses: `check`, `still`, `bounds`, `assets`, `audio`, `video` |
| `VOICE_GUIDE.md`, `qwen_voice.py`, `export-cues.js`, `import-voice.js` | final narration with Qwen3-TTS (CPU or Colab): design the channel voice once, voice each episode, import the clips |
| `brand.js` | the channel name (ON WATCH), handle (@OnWatchHistory) and tagline: the end card reads them from here |
| `guards.js` | the shared guard functions (G1–G11) |
| `kit.test.js` | proves every guard fires on a bad case (49 tests) |
| `ladder.sh` | runs script lint → syntax → kit tests → references → clips → check → stills; stops at the first failure |
| `script_lint.js` | checks a script against SCRIPT_TEMPLATE.md (S1–S16): hook, loops, causal chain, sourcing, repetition |
| `gen-voice-cues.js` | Kokoro TTS, one clip per caption line → `vcp/` + `vcdur.json` |
| `build_narration.js`, `check_captions.js`, `make_sheets.js` | script → narration.json; caption diff; contact sheets |
| `shorts/_template/` | a complete working episode to copy |
| `shorts/titanic15/` | 16 s real-scale demo (quay, length, height) built from `refs/titanic.json` |
| `examples/titanic_wireless/` | worked example: a full script + facts.json that pass the lint |
| `START_HERE.md` | the one-page brief for an agent: read first |
| `REPO_GUIDE.md`, `setup.sh`, `package.json`, `repo-root/` | git branches, folder map, file names, install, commit order, pushing |
| `TOPICS.md` | the next 20 episode ideas, in build order, with hooks to verify, records and objects |
| `SCRIPT_TEMPLATE.md`, `SCRIPT_REVIEW_2026-12-14.md` | how to write the script; what went wrong in the last five |
| `EPISODE_STANDARD.md` | what the finished picture must look like: kit-guaranteed vs by-eye checks |
| `AGENT_GUIDE.md` | the step-by-step build procedure for an AI agent (phases 0–10) |
| `AGENT_FIX_LOOP.md` | the check → fix → re-check loop (phase 6 of the guide) |

## Start a new episode

```bash
npm i @napi-rs/canvas ffmpeg-static ffprobe-static kokoro-js dejavu-fonts-ttf
cp -r filmkit/shorts/_template filmkit/shorts/rpo           # rpo = your episode
cd filmkit/shorts/rpo && mv template.js rpo.js             # set NAME = 'rpo' inside
node ../../build_narration.js rpo_voiceover.txt            # ## SECTION headings + lines → narration.json
node rpo.js check                                          # works before any voice: timing is estimated
bash ../../ladder.sh rpo                                   # the full ladder
```

Then record the voice and build:

```bash
KOKORO_SPEED=0.8 node ../../gen-voice-cues.js              # vcp/*.mp3 + vcdur.json (measured timing)
node rpo.js check both                                     # re-check with real timing
node rpo.js audio && sh out/rpo_voice_build.sh out/voiceover.wav
node rpo.js video deep                                     # out/rpo_2_5d.mp4
node ../../check_captions.js rpo_voiceover.txt out/rpo_captions.srt
```

## The shot table (the heart of an episode)

One array per narration section. A shot starts on the **words that open it**:

```js
const SHOTS = [
  [ { place: 'E', depth: emptyTable },                        // first shot of a section starts at cue 0
    { at: /^Every five minutes/, place: 'D', draw: headset }, // must match exactly one line in this section
    { at: /^If she is slow/, place: 'graphic', draw: trackLags } ],
  …
];
const S = TL.shots(T, SHOTS);
```

* `draw(ctx, st, t, X)` for a flat shot, `depth(db, st, t, X)` for a layered one (return `{ planes }`).
* `st.lt` = seconds into the shot (use it for rig2 motion keys), `st.f` = 0..1 through the shot.
* `X` = `{ T, S, tx, PE, depth, U, W, H, deep }`.
* `place` = a letter from the brief's place table, or `'graphic'` for diagrams.
* Intents and places.json are **generated** from this table: nothing to keep in step by hand.

## Real objects: reference first, real scale always

Never draw a real ship, building, vehicle, machine or room from imagination. Write `refs/<id>.json`
(every dimension sourced, every part sourced or marked `est`), look at it with
`node ../../refsheet.js <id> [reference.png]`, then draw it only through a scene:

```js
const ship = PR.load('titanic');
const SC = PR.scene({ pxPerM: 6.7, x0: 60, baseY: 640 });          // baseY = waterline / ground
SC.draw(ctx, ship, { atM: 0, clipBelow: 640 });                       // keel and hull below water hidden
PE.figure(ctx, hero, lt, R.motion({ x: 900, y: 700, k: SC.figureK(1.75) }), { scene: SC, heightM: 1.75, framing: 'wide' });   // on the quay, same scale: ~12 px tall
const FAR = SC.behind(0.3);                                          // a farther plane, declared
```

`check` fails if a drawn shape doesn't match its sourced length/height or features (R2), if a person
isn't their real height at the scene's scale, or if two unrelated scales share a frame (R3).
`video` refuses draft references (estimated parts) unless `--draft`.

## Rules the kit enforces (and how to satisfy them)

* **Figures** (`people.js`): `framing: 'medium'` (default) 270–378 px tall; `'wide'` 120–378;
  `'close'` any size, head out of the caption band; `persp: true` on perspective planes.
  Sitting needs `seat: [x, y]` in the motion.
* **Contacts**: aim from the solved body, never move the target to the hand. Solve the pose first
  (`R.anchors(R.solve(C, lt, M)).shoulderN`), place the grip in reach, then `PE.touch(name, A.handN, grip)`.
  If a stroke outruns the arm, move the body (`pelvisX` lean, or a step), not the target.
* **Depth layers draw straight onto the frame**, back to front (`layerCtx` throws if you go backwards);
  dimming is an exact black overlay between layers. Blend modes ('lighter' glows, source-atop) are
  safe inside a layer. Never `setTransform` inside a layer. Custom camera: `cam` on the shot object.
* **Avoid offscreen canvases** in @napi-rs/canvas 0.1.100: `drawImage(canvas)` leaks ≈8 MB per call
  (G13 catches it) and `drawCanvas` replays the source's commands, so blend modes in the source leak
  onto the frame. Plane pictures: pass a draw function to `drawPlaneImage`. Last resort: `depth.blit`
  with a source canvas that uses plain drawing only.
* **Text**: ≥ 30 px, no two labels touching, captions ≤ 2 lines (shorten the script line if not).
* **Depth**: ≥ 3 layers, planes ≥ 15% convergence, camera never exposes the frame edge,
  depth shots ≥ 40% of runtime.
* **Places**: no place more than 3 shots in a row (`graphic` exempt).
* **rig2 walks**: constant yaw, ≥ 20° from front/back; turn while standing. Point at yaw 30–90.
  Don't turn while a hand is at the head.

## Guard codes

| Code | Rule | Where |
|---|---|---|
| G1 | caption font registered | render.js |
| G2 | figure height for its framing | people.js |
| G3 | nothing semantic in the caption band (y 908–1028) | engine.js |
| G4 | depth shots ≥ 40% of runtime | timeline.report |
| G5 | ≤ 3 shots in a row at one place | timeline.report |
| G6 | contact sheet every ≤ 6 s | make_sheets.js |
| G7 | rake within reach (≤ 430 px) | guards.rakeGuard (call it for long tools) |
| G8 | each shot opens on its intent words | timeline.report |
| G9 | shots in cue order, inside the section | timeline.shots (at load) |
| G10 | every shot reaches the screen | timeline.report |
| G11 | every (section, cue) reference exists | timeline |
| G12 | no imports of the retired engine | render.js check |
| G13 | native memory flat across frames | engine.check |
| G14 | no shot held > 10 s unless `hold: 'what changes inside it'` (end card excluded) | timeline.report |
| G15 | overall pace ≥ 125 words/min on films > 90 s (no dead air) | timeline.report |
| S1–S16 | script rules: hook, loops, causal chain, sourcing, filler, length, repetition, CTA, facts | script_lint.js, ladder step 0 |
| R1 | every reference dimension sourced; parts sourced or marked est; verified = no est | props.validate, ladder 2b |
| R2 | drawn shape matches sourced length/height (±1%) and required features | props.validate |
| R3 | one scale per frame; people at their real height in a scene | props / people.js / engine |
| R4 | model sheet looked at against a reference picture | refsheet.js (by eye) |
| M5, M8, M16 | IK hits reachable targets; no seatless sitting; anchors scale with k | kit.test / people.js |
| D9 + audit | clean frames, opaque layers, ≥3 layers, convergence, camera travel, frame edges | depth.js |
| rig2 1–8 | feet never slide, IK exact, faces clear, hands on own side, no pops | rig2.selfTest |
| text | overlap, < 30 px, caption > 2 lines, captions always full opacity | text.js |
| contact | hand/tool within tolerance of its target | people.js |

## What the checks cannot judge

See `EPISODE_STANDARD.md` §B for the by-eye list. Taste, motion feel, whether a picture *means* its line, and whether a fact is true beyond the
brief's sources. Those need a human looking at stills and a source check.
