# PIPELINE HANDOVER — code-rendered history explainers ("What did [X] actually do all day?")

Read this file IN FULL before touching anything. It explains the whole system:
what the films are, how they are built, what to install, how to work, how to
check, the style rules, the delivery rules, and every trap that has cost a
previous agent time. Episode-specific specs live beside this file
(`AGENT_TASK.md`, `HANDOFF.md`, `DEPTH.md`) — this document is the layer above
them and applies to every episode, including the next ones.

---

## 1. What this project is

A series of YouTube history-explainer shorts. Each episode is a **Node script
that draws every frame from code** onto a node-canvas at 1920x1080 / 30 fps,
pipes raw RGBA into ffmpeg, and mixes a procedural SFX bed with pre-rendered
Kokoro narration. **No video models, no image APIs, no browser, no headless
rendering.** If you find yourself wanting to call an image service, you have
misunderstood the project.

Stick figures come from a shared IK rig (`rig.js`) with a no-slip gait solver.
Everything else (tables, maps, clocks, lamps, kettle, stair, bunker) is drawn
with plain canvas 2D calls.

Existing episodes in `filmkit/shorts/`:

| Episode | Status |
|---|---|
| `roman-lighthouse` | Ep1, the proven engine (`keeper.js` lives here) |
| `titanic` | delivered through v12_scriptrev10 |
| `uboat` | delivered |
| `quintinshill` | earlier work; **contains stray untracked files — NEVER `git add -A`** |
| `waaf` (WAAF plotter, 1940, "The Women Who Moved the Counters") | current; delivered v1_scriptrev1 → v4_cueremap, depth trial rounds 1–3 |

---

## 2. Environment setup (do this first, every session)

The sandbox is wiped between sessions. Restore tooling before anything else:

```bash
# npm is the ONLY network access (curl is blocked)
mkdir -p /tmp/npmtools && cd /tmp/npmtools
npm init -y >/dev/null 2>&1
npm install @napi-rs/canvas ffmpeg-static ffprobe-static dejavu-fonts-ttf
export NODE_PATH=/tmp/npmtools/node_modules
export PATH=/tmp/npmtools/node_modules/ffmpeg-static:/tmp/npmtools/node_modules/ffprobe-static/bin/linux/x64:$PATH
```

Why each package:
- `@napi-rs/canvas` — the canvas implementation (the keeper engine requires it)
- `ffmpeg-static` / `ffprobe-static` — encoders; the scripts find ffmpeg via PATH or `FFMPEG_BIN`
- `dejavu-fonts-ttf` — **critical**: the sandbox has no registered "CapFont".
  The engine registers a font fallback from `NODE_PATH` (see G1 below). Without
  it, `measureText` returns 0 and label boxes render empty, silently.

Verify:

```bash
node -e "require('@napi-rs/canvas'); console.log('canvas ok')"
ffmpeg -version | head -1
```

---

## 3. Repository layout

```
filmkit/
  PIPELINE_HANDOVER.md   <- this file
  DEPTH.md               <- the depth-engine contract (D1-D12) + exception log
  guards.js              <- G1-G8 throwing assertions (shared by all episodes)
  depth.js               <- the 2.5D depth compositor (shared by all episodes)
  AGENT_TASK.md, HANDOFF.md  <- episode-round specs (WAAF rounds 2-3); historical examples
  shorts/<episode>/
    assemble.js          <- the GENERATOR (see section 4 — the one trap)
    parts/p1..p5.js      <- ALL real episode code lives here
    <episode>.js         <- GENERATED. Never edit. Never commit half-built.
    rig.js               <- IK + gait. READ-ONLY. Never edit.
    narration.json       <- section texts (the narration source of truth)
    vcdur.json           <- measured Kokoro per-cue durations (drives all timing)
    vcp/                 <- per-cue narration mp3s
    check_captions.js    <- QA: caption txt vs generated captions diff
    make_sheets.js       <- QA: timestamped contact sheets
    <episode>_voiceover_v1.txt  <- the narration text, 780 words (WAAF)
    places.json          <- per-shot "place" IDs for the G5 variety rule
    out/                 <- renders, sheets, srt, stills, depth_report.json
```

---

## 4. THE ONE TRAP — `<episode>.js` IS GENERATED

`assemble.js` builds `<episode>.js` by **cutting and splicing** keeper.js plus
the `parts/pN.js` files at `// @@MARKER@@` comments:

```
keeper.js  + p1 (timing, SHOT_CUES, camera, sky)
           + p2 (palettes, poses, figure wrapper)
           + p3 (cards, labels, overlays)
           + p4 (scenery + renderFrame helpers + scene dispatch + depth shots + renderFrame)
           + p5 (synth, assets, CLI)
```

- The committed `<episode>.js` may be **deliberately stale** (a v1 artifact
  kept side-by-side). If you read it and conclude "this feature doesn't
  exist", you are reading the wrong file. The source is `parts/`.
- **NEVER edit `<episode>.js` or `rig.js`.** Edit `parts/pN.js`, then
  `node assemble.js` (it rebuilds the generated file), then `node --check <episode>.js`.
- Need to change the generated CLI (e.g. the `check` branch)? Do it by editing
  `assemble.js`'s string splices — never by hand-editing the output.

The edit loop is always: **edit parts → assemble → syntax check → run check.**

---

## 5. Engine invariants (keeper.js / rig.js — memorize these)

- `W, H = 1920x1080`, `FPS = 30`.
- `figure(ctx, L, x, y, pal, pose, face, t, opt)` draws a stick figure.
  Height ≈ **286 × opt.f** px (rig h=280, s=280/300). f=1.0 → 286 px.
- `TOUCH[]`: hand-contact proofs. `renderFrame` throws if any entry's tip is
  >5 px from its target. Cleared every frame. **Never weaken.**
- `RECTS[]` + `claim()`: throws if any two text regions overlap.
- `outlined()` throws if text < 30 px.
- Captions: one cue at a time, `y0 = 968 - (n-1)*round(lh/2)`, `lh = round(fs*1.22)`,
  fs tried 54→30. Worst case (2 lines @ 54 px) spans **y 908–1028 — the
  caption band**. Nothing semantic may sit in it (plain surfaces are exempt —
  captions carry a 13 px black stroke).
- `makeLines()` asserts caption text re-joins to the narration exactly.
- `shotAt(t)` → `{sec, shot, f, ft}`; `SHOT_CUES[sec]` lists the cue index each
  shot starts on; sections/cue durations come from `vcdur.json` via CDUR.
  **Narration, cue durations and CDUR are never changed to fix a picture.**

---

## 6. The guards — every review note is a throwing assertion

`filmkit/guards.js` turns past review findings into build-failing checks so no
human ever sees a regression first:

- **G1 fontGuard** — CapFont must be registered (empty-label-box root cause).
  p1 registers a DejaVu fallback from NODE_PATH before asserting.
- **G2 figureGuard** — figure height 270–378 px (25–35 % of 1080).
  Wired inside `plotterAt` (p4); stair figures carry a `persp` exemption.
- **G3 lowGeom/captionGuard** — nothing semantic in y 908–1028. Register any
  figure/prop/strip that dips low with `GUARDS.lowGeom(name,x,y,w,h)`.
- **G4 coverageReport** — depth shots must cover ≥ 40 % of RUNTIME seconds.
- **G5 placeGuard** — no "place" more than 3 shots in a row (`places.json`).
- **G6 sheetGuard** — a contact sheet must have ≥ ceil(DUR/6) frames.
- **G7 rakeGuard** — rake reach ≤ 430 px (TOUCH alone is tautological; this
  bounds the arm). If a legitimate shot needs longer, raise the constant —
  don't delete the guard.
- **G8 intentTable** — every shot key must contain its intent keyword in the
  cue text it opens with. This is what makes "picture one cue off" impossible
  to reintroduce. All 75 WAAF keywords are spliced in via `assemble.js`.

**Never weaken any guard to make a build pass.** Fix the geometry instead;
the guard tells you when it is right.

---

## 7. The depth engine (2.5D)

`filmkit/depth.js` + `filmkit/DEPTH.md` (contract D1–D12) implement a real
layered compositor: FAR/MID/NEAR/FRONT layers (par 0.15/0.50/1.00/1.30),
per-shot delta camera `shotCam(t, st)`, projected table/map planes
(`planeProj`, `drawPlane`, `drawPlaneImage` with per-strip trapezoid clip),
contact shadows, `block3D` counters, and an `auditDepth` that throws unless
NEAR travel ≥ 12 px, NEAR/FAR ≥ 3, every plane ≥ 15 % convergence, ≥ 3 layers.

Key ideas:
- **One code path for deep and flat**: `composite(db, ctx, cam, DEEP)`. Flat
  is par 1 / dim 1 of the same scene. Never keep separate scene code.
- Shots opt in via `depthShot(sec, shot, builder)` registrations; a builder
  paints the layers and returns `{planes, camTravel, zoomTravel, shadows}`.
- `tableTopShot` projects a flat tabletop painting onto a real plane (same
  object, one geometry — D5). `tableRakeShot`, `mapTableShot`, `galleryShot`,
  `stairShot`, `filterShot` are the full-3D builders.
- `out/depth_report.json` is written on process exit by `JSON.stringify` and
  includes the G4 coverage. It is a **measurement, treat as ground truth**.
- Diagrams/boards (chain, tote board, watch cards, nested maps) stay flat per
  D12. Documented exceptions live in DEPTH.md's exception log — append there
  instead of silently deviating.

---

## 8. Standard build & QA loop (run in this order, every time)

From `filmkit/shorts/<episode>/`:

```bash
node assemble.js                              # rebuild generated js
node --check <episode>.js                     # syntax
timeout 540 node <episode>.js check           # layout + TOUCH + depth + G1..G8
node check_captions.js <episode>_voiceover_v1.txt   # must print N/N and DIFF EMPTY
node <episode>.js audio                       # rebuild voiceover + sfx (only after narration/vcdur changes)
node <episode>.js video deep                  # ~9.5 min, writes out/<episode>_2_5d.mp4
node <episode>.js video flat                  # ~9.5 min, writes out/<episode>_2d.mp4
node make_sheets.js out/<episode>_2_5d.mp4 deep "$(seq -s, 4 6 364)" 6x11 <sheet-out-name>
node make_sheets.js out/<episode>_2d.mp4   flat "$(seq -s, 4 6 364)" 6x11 <sheet-out-name>
ffmpeg -i out/<file>.mp4 -vf blackdetect=d=0.1:pix_th=0.10 -an -f null -
node <episode>.js still s <t1>,<t2>,...       # full-res verification stills
```

Notes:
- The `still` CLI skips its second positional: `node <episode>.js still s 42,232` → argv[3] is mode.
- `make_sheets` out-name is **relative to `out/`** — do NOT prefix with `out/`.
- Sheets always burn a yellow `m:ss.s (t=Ns)` bar; a sheet without timestamps was not made by this tool.

**Long renders: run detached, never in the foreground of a tool call.**

```bash
cat > /tmp/render.sh <<'EOF'
#!/bin/sh
export NODE_PATH=/tmp/npmtools/node_modules
export PATH=/tmp/npmtools/node_modules/ffmpeg-static:/tmp/npmtools/node_modules/ffprobe-static/bin/linux/x64:$PATH
cd /workspace/github__Decentrta__trexxx/filmkit/shorts/<episode>
node <episode>.js video deep > render_deep.log 2>&1 && touch /tmp/ep_deep_done
node <episode>.js video flat > render_flat.log 2>&1 && touch /tmp/ep_flat_done
EOF
chmod +x /tmp/render.sh && rm -f /tmp/ep_*_done
setsid nohup /tmp/render.sh < /dev/null > /dev/null 2>&1 &
# then poll every ~9-10 min: ls /tmp/ep_*_done; tail render_deep.log
```

---

## 9. Hard quality rules (the "style guide")

**Timing & voice**
- Kokoro TTS, voice `bm_george`, `KOKORO_SPEED = 0.9` → ~158 wpm.
- Always report `KOKORO_SPEED` and wpm in the delivery report.
- `[NEXT VIDEO TEASE …]` lines are never spoken and never captioned.

**Captions**
- Must match the voiceover txt **word for word** — the diff must be empty
  (WAAF: 780/780). If it isn't, a scene branch or `makeLines` is wrong; never
  edit the txt to make the diff pass.

**Cards (quote/fact overlays)**
- Only cards listed as verified in the script doc's Cards table may render.
- HOLD cards (WAAF: **C2 and C4** — sources block automated fetches) must
  **never** be drawn, even if the layout would look nice. Verified ones
  (WAAF: C1/C3/C5) render at the first word of their sentence, quotes exact,
  one card at a time.

**Figures & geometry**
- Figure height 270–378 px (25–35 % of 1080).
- Hands must touch props (TOUCH guard proves it).
- Any text ≥ 30 px (outlined() enforces).
- Nothing semantic in the caption band y 908–1028 (G3).
- Fades ≤ 0.2 s; no dead frame > ~1.5 s; blackdetect: only ≤ 0.2 s transition
  dips plus the end-tail fade.
- Shot variety: no "place" more than 3 shots in a row (G5, places.json).

**Sensitive topics — hard rule for every episode**
- No fighting, bombing, impact, flames, injuries, casualties, named victims,
  or distress. Imply scale and consequence with empty rooms, lifted counters,
  lamps, boundaries — never with violence. (WAAF even burns a disclaimer on
  the end card.)

**Facts**
- Never invent a fact, source, or card text. Verified claims vs hedged
  single-source claims are tracked per episode in the script doc and glossary
  (see HANDOFF.md §11 for the WAAF example). Visuals must respect the hedge.

---

## 10. Versioning & git — the rules that keep the user calm

The user has been **angry about overwrites before**. These rules are absolute:

1. **Version everything, overwrite nothing.** Every delivered round gets new
   side-by-side filenames: `waaf_2_5d_v1_scriptrev1.mp4`, `_v2_depthtrial`,
   `_v3_depthround2`, `_v4_cueremap`… Old deliverables are never touched.
2. **Explicit paths only.** Never `git add -A`, never `git add .` — stray
   untracked files exist under `filmkit/shorts/quintinshill/` and must stay
   untouched. `git add` the exact files you changed.
3. **Commit after every phase**, not once at the end. Message style:
   ```
   waaf round-3: SHOT_CUES remapped to 75 authored cues, 16 scene-branch fixes,
   G8 intent table wired, depth re-keyed. Check: zero errors, coverage 42.4%,
   caption diff 780/780 empty
   ```
   and for deliverables list every QA result in the message (runtime,
   blackdetect, sheets, coverage).
4. **Deliverables live in the repo.** The sandbox is not user-visible. After
   every step: commit + push, then give the user direct blob URLs (they will
   ask "where is the video" — answer with the file page link AND the raw
   download link; GitHub doesn't stream large mp4s, so tell them to use
   "Download raw file").
5. Branch discipline: work on the episode's task branch
   (`vibe/<slug>-<suffix>`), open/keep a **draft PR**, update it in place
   (never open replacement PRs, never delete the branch). Never push to a
   branch that holds a delivered version unless that IS the delivery branch.
6. Scratch artifacts (defect stills, old logs, unversioned `out/<episode>_2_5d.mp4`
   copies) — either clean up or leave untracked; never commit them as
   "deliverables".

---

## 11. Verifying reviewer/user defect reports (avoid wild-goose chases)

Experience from rounds 1–3: **several reported defects were false positives
from downscaled contact-sheet tiles.** Protocol:

1. **Always reproduce on a full-res frame first**: `node <episode>.js still s <t>`,
   then inspect the PNG. Thumbnail artifacts include: "dim captions" (frames
   sampled inside the 0.08 s/0.12 s caption fades — legitimate ~6 % of frames),
   "empty corner boxes" (font registration, G1), "figures 10–15 % of frame"
   (they are 25–28 %), "same layout 4+ shots" (distinct scenes misread).
2. **Treat paste corruption as suspect**: pasted code may contain `<em>` tags,
   `& &` for `&&`, mangled regexes, trailing spaces in JSON keys. Run
   `node --check` before treating any of it as a code defect.
3. If a defect is real, fix it at the root (e.g. remap SHOT_CUES), not by
   nudging the one symptom frame.
4. Withdrawn findings are listed in AGENT_TASK.md Part 2 — read them so you
   don't re-chase them.

---

## 12. Starting the NEXT episode (complete lifecycle)

1. **Script first.** The user supplies/pastes a script doc: narration text
   (~780 words), section titles, a 59-beat shot list with a Place column
   (A–L/graphic), and a Cards table with verified/hold status. Save it in the
   repo. Never invent card text or facts.
2. **Scaffold the episode dir** `filmkit/shorts/<name>/` modeled on `waaf/`:
   copy `assemble.js`, `check_captions.js`, `make_sheets.js` patterns,
   `build_narration.js` / `gen-voice-cues.js` for TTS cue generation,
   create `parts/p1..p5.js` with the `// @@MARKER@@` sections,
   `narration.json`, and generate `vcdur.json` by running Kokoro per cue
   (this drives all timing — do it before writing scenes).
3. **Time it**: total runtime = sum of cue durations + section gaps; report
   target vs achieved runtime, KOKORO_SPEED and wpm.
4. **Build sections one at a time** (p1 timing/camera → p2 palettes → p3
   cards/overlays → p4 scenes → p5 CLI), running assemble + check after each.
   Implement every G-guard wiring point from episode 1 (font fallback, G2 in
   `plotterAt`, G3 in renderFrame, G4/G5/G8 in the generated check CLI via
   assemble.js).
5. **Depth from the start**: register the big-room/map/stair/filter shots with
   the shared builders in `depth.js`; aim ≥ 40 % runtime coverage (G4);
   maintain `depth_report.json`.
6. **QA loop** (section 8) until: check zero errors, caption diff empty,
   sheets complete, blackdetect clean.
7. **Deliver** versioned files on the draft PR with the full report: runtime,
   word count, wpm, caption diff output, blackdetect spans (each explained),
   sheet links, depth_report summary, per-fix-row responses, exception log.
8. **Commit + push each phase**; give blob + raw links; ask whether to watch CI.

---

## 13. Troubleshooting quick reference

| Symptom | Cause | Fix |
|---|---|---|
| Empty label boxes on canvas | CapFont not registered | G1 + DejaVu NODE_PATH fallback (p1 top) |
| `G1/G2/G3...` throws | That's the system working | Fix the geometry the error names |
| `G3 t=...: "X" spans y...-...` | Object in caption band | Move/shrink the object; register it with lowGeom and iterate |
| Caption diff non-empty | Scene text vs narration mismatch | Fix `makeLines`/cue source; NEVER edit the txt |
| `check` throws G4 | Depth coverage < 40 % | Convert more shots to depth builders |
| ffmpeg not found | PATH not restored | Section 2 exports |
| Render looks flat, no error | Watching generated stale js | Read parts/, re-run assemble |
| `assemble.js: start not found` | A `// @@MARKER@@` got renamed | Restore the marker in parts/pN.js |
| Sandbox wiped mid-session | Usual | Re-run section 2; work is safe if committed — commit early, commit often |

---

## 14. NEVER (compiled from every round)

- Never edit `<episode>.js` (generated) or `rig.js` (IK/gait are correct).
- Never weaken TOUCH, RECTS, auditDepth, or any G-guard to pass.
- Never swap the delta camera (`shotCam`) for the world-centre `camAt`.
- Never change narration, cue durations, CDUR, or the beat structure to fix a picture.
- Never render a HOLD card; never invent a fact, source, or card text.
- Never add a dependency (no Three.js/Pixi/Konva/Rive/Lottie).
- Never keep separate deep/flat scene code (one path, `composite(..., DEEP)`).
- Never report "2.5D" without a passing depth audit + JSON.stringify-written depth_report.json.
- Never `git add -A`; never overwrite a delivered file; never delete a task branch.
- Never treat a paste artifact or a thumbnail impression as a defect without
  `node --check` / a full-res still.
- Never show fighting, bombing, injuries, or casualties, in any episode.
