# AGENT_GUIDE.md — how to build an episode, step by step

For an AI agent (Claude Code or similar) building a code-drawn history episode with filmkit.
**Read `START_HERE.md` first** (one page: the order of work, what the kit guarantees, the ten old mistakes).
Read this whole file before starting. Copy it to `CLAUDE.md` at the repo root if your tool loads
that automatically. Companion files: `KIT_README.md` (what each kit file does),
`AGENT_FIX_LOOP.md` (the check → fix loop), `EPISODE_STANDARD.md`, `SCRIPT_TEMPLATE.md`,
the latest `HANDOVER_*.md`, and the episode's brief.

---

## How to work (always)

1. **Phases in order.** Do not start a phase until the previous one's "Done when" is true.
2. **Evidence before claims.** Run the command, look at the output or the image, then say it works.
   "All checks pass" is the strongest thing you may claim. Never "perfect".
3. **Nothing invented that the viewer could take as fact.** Every claim in the script, every number
   on screen, and every real object's shape and size comes from a source you opened. If you can't
   source it: hedge it in the script, cut it, or ask the human.
4. **Real objects come from reference specs, never from imagination** (phase 3). A ship, building,
   vehicle, machine or room is drawn only through `props.js` from `refs/<id>.json`.
5. **One scale per picture.** People and objects in a shot share one metres-to-pixels scale
   (`PR.scene`). A farther plane is declared with `SC.behind(f)`.
6. **Small steps, logged.** One change, one check. Log fixes in `FIXLOG.md`, research in `RESEARCH.md`.
7. **The human decides** script wording, facts, quotes, card text, and anything about taste. You
   prepare, propose and flag; you don't decide those alone.
8. **Never weaken a check** to get past it. A failing check means the work is wrong, not the check.
   If a check itself looks wrong, stop and report.
9. **Don't touch retired files** (`rig.js`, `keeper.js`, `fog.js`, p1–p5) or delivered episodes.
10. **Commit locally** after each phase that ends green, on the episode branch. Never push to `main`.

---

## Phase 0 — Set up and orient

```bash
npm i @napi-rs/canvas ffmpeg-static ffprobe-static kokoro-js dejavu-fonts-ttf
cd filmkit && node kit.test.js                     # must end "0 failed"
cp -r shorts/_template shorts/<ep> && cd shorts/<ep> && mv template.js <ep>.js   # set NAME
node <ep>.js check                                 # the copied template must pass before you change it
```

Read: the brief, `KIT_README.md`, `EPISODE_STANDARD.md`, `SCRIPT_TEMPLATE.md`, the handover.
**Done when:** kit tests pass; the copied template passes `check`; you can say in two sentences what
the episode is about and who the hero is.

## Phase 1 — Facts

Make `shorts/<ep>/facts.json`: one entry per claim the film will make.

```json
{ "id": "F07", "claim": "the sector clock's dial has five-minute red, yellow and blue triangles",
  "status": "confirmed | single-source | conflict | not-found",
  "sources": [{ "title": "Wikipedia: Sector clock", "url": "…", "says": "short quote under 15 words" }],
  "script_wording": "how the narration states it (hedged if single-source)" }
```

* Open the page; don't trust a search snippet alone. Prefer primary sources, museums, official
  records, then encyclopedias. Record conflicts between sources instead of choosing silently.
* Single-source claims are hedged in narration ("one account says…").
* Collect the brief's do-not-draw list here too.

**Done when:** every claim in the script has an entry; every entry has a status; the human has seen
the conflicts and not-found list.

## Phase 2 — Script to narration

* The script is the human's. If you are asked to write it, follow `SCRIPT_TEMPLATE.md` (structure,
  loops, beat cards, hook formulas) and `SCRIPT_REVIEW_2026-12-14.md` (mistakes not to repeat); the
  worked example is `examples/titanic_wireless/`. Present it for approval. Never change approved
  wording yourself.
* Save it as `shorts/<ep>/script.txt` with its `[LOOP]`, `[PAYOFF]` and `[Fxx]` tags, then
  `node ../../script_lint.js script.txt --minutes <m> --facts facts.json --against ../*/script.txt`
  → 0 errors (ladder step 0 runs this too). Show the human every warning you didn't fix.
* Write the title, thumbnail idea and chapter list with the script (SCRIPT_TEMPLATE.md §10).
* `node ../../build_narration.js <script.txt>` → `narration.json` (`## SECTION` headings, one spoken
  line per line, `[bracketed]` directions are dropped).
* A line that won't fit two caption lines at 30 px fails `check` later: flag long sentences now.

**Done when:** the script lint passes, the human has approved the script, and narration.json matches it word for word.

## Phase 3 — References (the step that makes it look real)

This is what stops "a house floating on water" instead of the Titanic.

**3a. List every real thing the picture will show**: vessels, vehicles, buildings, rooms, machines,
furniture with a known form, tools, uniforms and costumes. Write the list into `RESEARCH.md`.

**3b. For each, write `refs/<id>.json`** (format in `props.js`; example `filmkit/refs/titanic.json`):

* `dims` — every overall measurement in metres, each with `src` pointing into `sources`: length,
  height (say what it is measured from/to), beam/width, draught or base height. Convert units
  carefully (1 ft = 0.3048 m) and keep the original in the source note.
* `parts` — the side elevation as polygons in metres (x from the left end, y up from keel/ground),
  back to front. Each part either cites a source (`src`) or says why it's estimated (`est`).
  Build parts FROM the measurements: decks at their sourced heights, superstructure at its sourced
  length, features at their sourced positions.
* `measure` + `require` — which parts must span the sourced length/height, and the features that
  make the object recognisable (4 funnels, 2 masts, 3 radar towers…). R2 checks them.
* `conflicts` — where sources disagree, and which you used and why.
* `status: "draft"` until no part is estimated.

**Where measurements and shapes come from**: builder's plans and general-arrangement drawings,
museum collection records, official specifications, survey/listing records for buildings,
encyclopedias for overall dimensions. For shape, use public-domain photographs and plans (e.g. old
enough to be out of copyright, or explicitly public-domain/CC-licensed on Wikimedia Commons, national
archives, Library of Congress). Record each image's licence in `RESEARCH.md`. Use references for
**measurements and proportions**; never trace or copy someone's artwork or a modern illustration.

**3c. Check each spec by eye (R4):**

```bash
node ../../refsheet.js <id> [refs/<id>.reference.png]     # → out/refs/<id>.png
```

Look at the sheet next to the reference picture: overall proportions, the number and spacing of
features, deck/roof lines, where things sit relative to the waterline or ground, the 1.8 m person
for scale. Fix the points, re-render, repeat. Every orange-outlined part is an estimate: source it
and change `est` to `src`.

**3d. People and costumes.** Adult heights 1.55–1.85 m (use period averages when known). Uniform
and costume colours are claims too: source them (dated photographs, regulations, museum pieces) or
list them as estimated in `RESEARCH.md`. rig2 outfit colours are approximations until checked.

**3e. Rooms and places.** A room the film stands in (a plotting room, a mail car, a bridge) gets a
spec too: floor size and ceiling height in metres, sourced, so the table, walls and people agree.

**Done when:** every real thing in 3a has a spec; `bash ../../ladder.sh <ep>` step 2b passes;
you have looked at every model sheet; the hero objects are `verified` or the human has accepted the
listed estimates for a draft cut.

## Phase 4 — Shot plan

Write `SHOTPLAN.md`: for each section, one row per shot: opening words, place, what we see, what
moves, framing (wide/medium/close), flat or depth, and which references and scale it uses.

* Follow `EPISODE_STANDARD.md` §C (shot grammar): a new picture every 4–8 s (G14 stops at 10 s),
  each section with an establishing shot, the hero doing the task, a close detail and one motion
  beat; frame 1 = the thumbnail's object; the answer returns to the opening picture, changed.
* A shot opens on the first words of its line. Each picture fits its line.
* Hero on screen at least every 60 s; a visual beat at least every 90 s; close-ups with faces;
  few labels at once; a palette per chapter (vary the look per episode).
* Pick the scale per shot from its hero object: `pxPerM = (pixels you want for the object) / (its
  sourced length or height)`. Everything else in that picture follows from it.
* Depth shots cover at least 40% of runtime.

**Done when:** the human has approved SHOTPLAN.md (or asked you to proceed on it).

## Phase 5 — Build

Turn the plan into the shot table and shot functions in `<ep>.js` (start from the template's code).

```js
const PR = require('../../props.js');
const ship = PR.load('titanic', [path.join(__dirname, 'refs')]);
function quayside(db, st, t, X) {
  const D = X.depth, FG = PR.scene({ pxPerM: 176, baseY: 900 });          // 1.7 m person ≈ 300 px
  const FAR = FG.behind(1 / 26);                                          // the ship's plane, declared
  …
  FAR.draw(D.layerCtx(db, D.FAR), ship, { at: [60, 640], clipBelow: 640 });
  PE.figure(D.layerCtx(db, D.NEAR), hero, st.lt, R.motion({ x: 1400, y: 900, k: FG.figureK(1.78) }),
            { scene: FG, heightM: 1.78, framing: 'close' });
  return { planes: [ … ] };
}
```

Rules while building:
* Real objects: only `SC.draw(ctx, spec, …)`. No hand-drawn stand-ins for anything in phase 3a.
* People next to real objects: `{ scene, heightM }`. People alone: an honest `framing`.
* Contacts (hand on a rake, a pen, a lever): solve the body first, aim from the anchor, `PE.touch`.
* Depth layers: ask for them back to front (FAR → MID → NEAR → FRONT) with `D.layerCtx`; inside a layer
  never `setTransform` (it drops the camera). Custom camera: `cam: (st, t) => ({zoom, x, y})` on the shot.
* No offscreen canvases for scene drawing. A plane picture is a draw function: `D.drawPlaneImage(ctx, P, c => …)`.
  If you really need a canvas onto a canvas: `depth.blit`, never `ctx.drawImage(canvas)`, and the source
  canvas may use plain drawing only (no blend modes, no putImageData).
* Cards and on-screen numbers: exact text from facts.json, starting on their sentence.
* Build one section at a time. After each: `node <ep>.js check` and look at its stills.

**Done when:** every shot in the plan exists and `node <ep>.js check` passes with estimated timing.

## Phase 6 — Check, fix, re-check

Follow `AGENT_FIX_LOOP.md`: `bash ../../ladder.sh <ep>`, fix the first error, repeat. Stop rules
there apply (25 iterations, the same error 3 times, anything needing a human).

**Done when:** the ladder passes steps 1–5.

## Phase 7 — Look at every still, against the references

Open every still from the ladder (and frames inside long shots) and a contact sheet. Go through
`EPISODE_STANDARD.md` §B (B1–B10) for every frame and fill its review table (§D). Besides the
checklist in AGENT_FIX_LOOP.md section 4, compare each real object with its model sheet and reference picture:
right silhouette, right features in the right places, right size next to people and other objects,
sitting on its waterline or ground (never floating), lit and coloured as sourced.

**Done when:** nothing to fix; doubtful items listed for the human.

## Phase 8 — Voice

```bash
KOKORO_SPEED=1.0 node ../../gen-voice-cues.js        # or the human narrator's clips. 0.8 made the old builds ~110 wpm (G15 fails < 125)
bash ../../ladder.sh <ep>                            # step 3 now checks clips; timing is measured
```

Re-run the still review on shots whose timing moved.

**Done when:** the ladder passes with measured timing.

## Phase 9 — Final build and QA

AGENT_FIX_LOOP.md section 5. `video` refuses estimated timing and draft references; both must be
resolved (or the human explicitly asks for a `--draft` cut). Produce the six QA deliverables.

**Done when:** the six deliverables exist and the caption diff is empty.

## Phase 10 — Report and hand over

Write `QA_REPORT.md` (format in AGENT_FIX_LOOP.md section 7), and add to it:
* references: each spec's status and any accepted estimates;
* facts: anything single-source, conflicting or cut;
* "Needs human eyes": taste, motion, likeness to references, anything doubtful, with timestamps.

Update the handover file with what changed. **Done when:** the human has the report.

---

## Quick reference — what blocks what

| Before you… | …this must be true |
|---|---|
| draw a real object | its refs/<id>.json passes R1/R2 and you've looked at its model sheet |
| put a person beside it | same scene, `heightM` given (R3) |
| call a spec verified | no orange (estimated) parts left |
| make the final video | measured timing, verified references, ladder green, stills reviewed |
| change narration, facts or card text | the human said so |
| voice the script | script lint 0 errors, every [Fxx] confirmed or hedged, human approved |
| call a still done | EPISODE_STANDARD §B has no ✗ for it |
