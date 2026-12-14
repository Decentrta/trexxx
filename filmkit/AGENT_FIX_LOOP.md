# AGENT_FIX_LOOP.md — check, fix, re-check until every check passes

Instructions for an AI coding agent (Claude Code or similar) working in the filmkit repo.
This is phase 6 of `AGENT_GUIDE.md` (the full step-by-step build procedure): read that first.
For Claude Code, also copy this file to `CLAUDE.md` at the repo root so it loads automatically.

You are building or fixing a code-drawn history video episode. Every frame is drawn by code.
The kit (see `filmkit/KIT_README.md`) has automatic checks ("guards"). Your job: run the checks,
fix what fails, run again, until all checks pass; then look at the stills, build the video and
the QA deliverables, and report.

"Perfect" here means: **every automatic check passes and the still review finds nothing**.
It does not mean the film looks good or the facts are true. Those need a human. Never claim otherwise.

---

## 0. Setup (once)

```bash
node --version                                    # Node 18+
npm i @napi-rs/canvas ffmpeg-static ffprobe-static kokoro-js dejavu-fonts-ttf
cd filmkit && node kit.test.js                    # must end "kit tests: N passed, 0 failed"
```

Read before changing anything: `filmkit/KIT_README.md`, `filmkit/EPISODE_STANDARD.md`, the latest
`filmkit/HANDOVER_*.md`, and the episode's brief.

Episode layout: `filmkit/shorts/<ep>/` with `<ep>.js` (made from `shorts/_template/template.js`),
`narration.json`, the voice-over script, and after TTS `vcp/` + `vcdur.json`. Output goes to `out/`.

## 1. The ladder: run it, fix the FIRST failure, run it again

```bash
bash filmkit/ladder.sh <ep>
```

| Step | Runs | Passes when |
|---|---|---|
| 1 syntax | `node --check` on every kit and episode .js; JSON parse | no errors |
| 2 kit tests | `node kit.test.js` | `0 failed` |
| 3 clips | narration.json vs vcdur.json (skipped with a warning before TTS) | counts match |
| 4 check | `node <ep>.js check both` — whole film at 10 fps, deep and flat, every guard | last line `kitCheck: … consistent` |
| 5 stills | `node <ep>.js still deep $(node <ep>.js bounds)` — every shot start | files in out/ |

## 2. The loop

```
repeat:
  bash filmkit/ladder.sh <ep>
  if it passes: go to section 4 (still review)
  read the FIRST error only
  find its cause (section 3), make ONE focused change
  append an entry to shorts/<ep>/FIXLOG.md
```

Rules for every iteration:

1. **Fix the cause, not the message.** Never edit a guard, a threshold, a test in `kit.test.js`,
   `rig2.selfTest`, or `depth.auditDepth` to make something pass; never wrap a check in try/catch or
   comment out a throw. If you believe a guard is wrong, STOP and report it (section 6).
2. **One change per iteration** where possible.
3. **Kit files are shared by every episode.** Fix episode code first. Change a kit file only for a
   real kit bug; then `node kit.test.js` must still pass, and every other episode's `check` too.
4. **rig2.js changes** keep `selfTest()` passing, and you look at a rendered pose sheet of the change.
5. **Never import the retired engine** (`rig.js`, `keeper.js`, `fog.js`, `p1`–`p5`): G12 fails the check.
6. **Regressions:** if a fix makes an earlier step fail, revert it and try another way.
7. **Narration, facts, quotes, dates, numbers, sources and card text are not yours to change**
   (section 6). Fix code to match the script, never the script to match the code.
8. **Commits:** commit locally after each green ladder run, on the episode's branch. Never push,
   never touch `main`.

FIXLOG.md entry:

```
## Iteration 7 — 2026-12-14 14:05
Error:   G9 sc1.2: starts at cue 3, not after cue 4
Cause:   shot table: the "Today we follow" shot listed after "It starts at"
Change:  swapped the two shot objects in SHOTS[1]
Result:  ladder passes to step 5
```

## 3. Error → cause → fix

| Error starts with | Meaning | Usual fix |
|---|---|---|
| `SyntaxError`, `JSON FAIL` | broken file | fix the line named |
| `kit tests: … failed` | a kit file is broken | revert your last kit edit; if none, report |
| `cues.js: … cues but … measured clips` | script changed after TTS | `KOKORO_RESUME=1 node ../../gen-voice-cues.js`; never hand-edit vcdur.json |
| `cues.js: cue text mismatch` | stray characters in narration.json | rebuild with `build_narration.js` from the script |
| `timeline: …` | narration/tails malformed | fix narration.json or the `TL.build` options |
| `shots scX.Y: at … matches N cues` | the opening words match 0 or 2+ lines in that section | make the regex match exactly one line (anchor with `^`, add a word) |
| `shots scX.Y: needs at` / `needs place` / `needs draw or depth` | incomplete shot object | add the missing field |
| `shots scX.Y: lasts … (min 0.2 s)` | two shots open on the same or adjacent words | merge them or move one to a later line |
| `G9` | shots out of order in the table | reorder the shot objects to follow the script |
| `G10 … never on screen` | a shot never shows (zero-length) | see the two rows above |
| `G11` | a (section, cue) pair that doesn't exist | use `T.cueAt(/words/)` instead of numbers |
| `cueOf … matching cues` | `cueAt` words match 0 or 2+ lines film-wide | make the words unique |
| `G1` | caption font missing | `npm i dejavu-fonts-ttf` |
| `G2 <name> (<framing>)` | figure height wrong for its framing | change `k`, or set the honest framing (`wide`/`close`); never `persp` unless on a plane |
| `G3` | a figure/prop in the caption band (y 908–1028) | move it up, or push the surface back |
| `M8` | sitting with no seat | add `seat: [x, y]` to the motion and draw the seat |
| `contact "<name>" off by` | hand/tool not on its target | aim from the solved anchor (KIT_README "Contacts"); if the reach runs out, move the body |
| `G4` | depth shots < 40% of runtime | turn a long flat shot into a depth shot |
| `G5` | same place > 3 shots in a row | change a shot's place honestly, or reorder pictures |
| `G8` | a hand-written intent disagrees with where the shot opens | fix the `at:` words or remove the custom intent |
| `G12` | an import from the retired engine | use the kit module instead (util, rig2, people, timeline…) |
| `G14 … held N s` | one picture on screen too long | split the shot at a later line's opening words (`at: /…/`), or set `hold: '…'` only if the picture visibly develops (a counter crawls, a bar fills) |
| `G15 overall pace` | too much silence between lines/sections, or a slow voice | lower `tails`/`gap` in TL.build; voice at KOKORO_SPEED 1.0; never pad with silence |
| `S1`–`S16` (ladder step 0) | the script breaks a SCRIPT_TEMPLATE rule | **don't edit the script yourself**: write the lint output and a proposed fix for the human; continue only after approval |
| `G13 native memory grew` | a canvas leak | draw directly (a draw function, not an offscreen canvas); else replace `ctx.drawImage(someCanvas, …)` with `depth.blit(ctx, someCanvas, …)` |
| `layers must be drawn back to front` | `layerCtx(NEAR)` before `layerCtx(FAR)` | reorder the depth function: FAR, MID, NEAR, FRONT |
| still: areas darkened, wiped or glowing outside where they were drawn | blend mode inside a canvas passed to `blit` (drawCanvas replays it) | draw that content directly in the layer instead of through a canvas |
| `depth audit — … layer(s)` | < 3 layers in a depth shot | add a real FAR or NEAR element |
| `depth audit — NEAR travel` / `ratio` | camera move too small | use the default camera (don't return `cam`) |
| `depth audit — plane … convergence` | plane too flat (< 15%) | narrow its `wFar` |
| `depth audit — camera exposes … edge` | custom camera moves more than its zoom covers | raise zoom or reduce x/y |
| `text overlap at t=` | two labels/cards claim the same box | move one, or time them apart |
| `text < 30px` | label too small | enlarge or shorten |
| `caption too long for two lines` | a script line is too long | **report** it (script change): suggest a split |
| `rig2 selfTest` lines | the rig broke a law | revert your rig2 edit |
| `R1 no reference spec` | a real object without refs/<id>.json | write the spec from sources (AGENT_GUIDE phase 3) |
| `R1 … has no source` / `neither sourced nor … est` | an unsourced number or shape | find the source, or mark the part `est` with the reason |
| `R1 status "verified" but … estimated` | spec marked verified too early | source the estimated parts, or set status back to draft |
| `R1 draft reference specs` (video) | final video with estimated parts | verify them with refsheet.js + a reference picture, or ask the human for a `--draft` cut |
| `R2 … drawn length/height ≠ sourced` | the shape is not to scale | fix the part points from the sourced measurements (never change the sourced number) |
| `R2 … needs N × <feature>` | a defining feature missing or doubled | add/remove parts so the object reads as itself |
| `R3 … person in this scene is … px` | a person not at real size beside real objects | `k: SC.figureK(heightM)` |
| `R3 … unrelated scales in one frame` | objects drawn at different scales | draw from one scene; farther planes via `SC.behind(f)` |
| `M…`/`S…`/`T…`/`D…`/`A…`/`F…`/`V…` | EPISODE_STANDARD.md rules | read that code's row; fix as it says |

Unknown error: read the code that throws it to learn what it measures, fix the cause, and add a row
to this table in your report.

## 4. Still review (after the ladder passes)

Open every still from step 5 and look at it (and 2–3 frames inside long shots). Any "no" is a
failure: log it, fix it, re-run the ladder from step 4.

- [ ] The picture matches the line being spoken at that moment (compare `out/<ep>_voiceover_cues.txt`).
- [ ] No arm or hand covers a face; hands on their own side; hands touch what they hold.
- [ ] Feet on the floor; figures fully in frame unless the cut is intentional.
- [ ] Nothing important behind the captions; captions readable.
- [ ] No two labels touching; no text too small to read on a phone.
- [ ] Depth shots: no ghost of the previous shot, no see-through tables, no bare frame edge.
- [ ] Every real object matches its model sheet/reference: silhouette, features, size next to people, sitting on its waterline or ground.
- [ ] The brief's do-not-draw list: no real person's face or likeness, no logos, no injuries,
      distress, bomb damage or fire played as drama.
- [ ] No black or empty frame except where the brief says so.

You cannot judge taste or motion feel. List anything doubtful under "Needs human eyes"; don't loop on it.

## 5. Final build and QA deliverables (only when sections 1–4 pass and vcdur.json exists)

```bash
cd filmkit/shorts/<ep>
node <ep>.js audio
sh out/<ep>_voice_build.sh out/voiceover.wav
node <ep>.js video deep                                      # refuses estimated timing
node ../../check_captions.js <voiceover script> out/<ep>_captions.srt     # must print DIFF EMPTY
node ../../make_sheets.js out/<ep>_2_5d.mp4 qa <every ≤6 s to the end> 3x3
ffmpeg -i out/<ep>_2_5d.mp4 -vf blackdetect=d=0.1:pix_th=0.10 -an -f null - 2> out/blackdetect.txt
```

Deliver: (1) caption diff, empty; (2) contact sheets, looked at as in section 4; (3) blackdetect
output with every black span explained; (4) runtime report: length, words, wpm, silence;
(5) every card with its start time against the first word of its sentence; (6) exception log.

## 6. Stop and ask a human (do not loop) when

- a fix would change narration wording, a fact, quote, date, number, source or card text
- a guard or kit test looks wrong, or the only way through is to weaken it
- the same error returns 3 times after different fixes, or 25 iterations pass without green
- a fix needs an asset, voice, font or source you don't have
- a still looks wrong in a way no check measures and you're unsure what's intended

## 7. Final report — write `shorts/<ep>/QA_REPORT.md`

```
Status: ALL CHECKS PASS | STOPPED (reason)
Ladder: results of steps 1–5, iterations used
Fixes: one line per FIXLOG entry
Still review: pass, or items found and fixed
Deliverables: paths of the 6 QA items
Needs human eyes: taste, motion, facts, anything doubtful (with timestamps)
New error types: rows added to section 3
```

Never write "perfect" or "done" unless every line is green. "All checks pass" is the strongest claim.
