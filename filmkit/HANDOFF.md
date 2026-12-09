# HANDOFF — read this first, in full, before editing anything

You are taking over mid-project. The previous agent ran out of context.
Everything you need is in this file plus the files it lists. Do not guess.

## 1. What this repo is

A code-rendered YouTube history-explainer pipeline ("what did [X] actually do
all day?"). Each episode is a Node script that draws every frame to a
node-canvas at 1920x1080/30fps, pipes raw RGBA into ffmpeg, and mixes a
procedural SFX bed with a pre-rendered Kokoro narration. No video models, no
image API, no browser. Stick figures come from a shared IK rig (`rig.js`) with
a no-slip gait solver. Current episode: **WAAF plotter, 1940** ("The Women Who
Moved the Counters"), 780 words, 11 sections, 93 caption cues, ~365.8 s.

Working branch: `vibe/waaf-depth-trial`.

## 2. THE TRAP — `waaf.js` IS GENERATED. NEVER EDIT IT.

`filmkit/shorts/waaf/assemble.js` builds `waaf.js` by cutting and splicing:

    keeper.js (../roman-lighthouse/, the proven Ep1 engine)
      + parts/p1.js  (timing, SHOT_CUES, camera, sky)
      + parts/p2.js  (palettes, poses, figure wrapper)
      + parts/p3.js  (cards, clock labels, overlays)
      + parts/p4.js  (SCENERY + RENDERFRAME-HELPERS + SCENES-DISPATCH + DEPTH-SHOTS + RENDERFRAME)
      + parts/p5.js  (synth, assets, CLI)

The committed `waaf.js` is a **deliberately stale v1 artifact** ("v1_scriptrev1
files untouched side-by-side"). It still shows `cam.x += 3*Math.sin(t*0.7)` and
has no `require('../../depth.js')`. **That is not a bug. Do not "fix" waaf.js.**

Edit loop: edit `parts/pN.js` → `node assemble.js` → `node waaf.js check`.

If you read `waaf.js` and conclude "the depth work doesn't exist", you are
reading the wrong file. The depth work is in `parts/p4.js` under
`// @@DEPTH-SHOTS@@`.

## 3. File map

| Path | Kind | Notes |
|---|---|---|
| `shorts/waaf/assemble.js` | source | the generator. Read first |
| `shorts/waaf/parts/p1..p5.js` | source | all real code lives here |
| `shorts/waaf/waaf.js` | GENERATED | never edit |
| `shorts/waaf/rig.js` | source | **read-only. never edit.** IK + gait are correct |
| `filmkit/depth.js` | source | depth compositor (see §5) |
| `filmkit/DEPTH.md` | contract | rules D1–D12 |
| `filmkit/guards.js` | source | may not exist yet; create/extend per §7 |
| `shorts/waaf/waaf_plotter_voiceover_v1.txt` | source | the narration. 780 words. never change |
| `shorts/waaf/narration.json`, `vcdur.json` | data | section texts + measured Kokoro cue durations |
| `shorts/waaf/vcp/` | data | per-cue narration mp3s |
| `shorts/waaf/out/` | artifacts | renders, sheets, srt, depth_report.json |
| `check_captions.js`, `make_sheets.js` | source | QA tools, have known papercuts (§8) |

## 4. Verified current state — do not redo, do not re-litigate

The depth trial is REAL and measured. `parts/p4.js @@DEPTH-SHOTS@@` contains:
`require('../../depth.js')`, `makeDepthBuffer()`, a delta camera
`shotCam = (t,st) => ({ zoom: 1+0.07*st.f, x: (st.shot%2?-30:30)*st.f, y: 4*st.f })`,
five shot builders, 14 registrations, and a `renderFrame` that dispatches
`DEPTH_SHOTS[sec][shot]`, calls `composite(DBUF, ctx, shotCam(t,st), DEEP)`,
runs `auditDepth` and throws on failure. `depth_report.json` is written on
process exit by `JSON.stringify`.

The 14 depth shots: 0.2, 1.6, 4.3, 5.0, 5.1, 5.2, 5.5, 6.0, 7.0, 8.0, 8.5,
9.1, 10.3, 10.5.

Seven planes; every convergence in the report matches its plane to 3 dp:

| plane | wFar→wNear | conv |
|---|---|---|
| table | 1180→1560 | 0.244 |
| maptable | 1500→1840 | 0.185 |
| map | 1330→1700 | 0.218 |
| hallfloor | 900→1500 | 0.4 |
| halltable | 700→1100 | 0.364 |
| stair | 430→950 | 0.547 |
| filter | 940→1300 | 0.277 |

Also already correct: `plotterAt` floors `f` at 0.95 → figures 272–300 px
(25–28% of 1080), compliant. Rake angle/length derived from `planeProj` and
pushed into `TOUCH`. Flat and deep share one code path via
`composite(..., DEEP)`.

**Withdrawn reviewer findings — do not chase these:**
- "depth_report.json is fabricated" — false; verified above.
- "figures 10–15% of frame height" — false; 25–28%.
- "dim grey captions are a contrast bug" — `captions()` fades in 0.08 s / out
  0.12 s; ~6% of sampled frames land mid-fade. Legitimate.
- "same layout 4+ in a row at 4:30–4:53" — unproven; `drawSc8` has 9 shots.
- "empty corner label boxes = text in a depth layer" — wrong cause; it was
  font registration (see §8 G1).

## 5. Engine invariants you must preserve

- `TOUCH[]`: hand-contact proofs; `renderFrame` throws if any tip is >5 px
  from its target. Cleared each frame. Never weaken.
- `RECTS[]` + `claim()`: throws on any two text regions overlapping.
- `outlined()` throws if text < 30 px.
- Captions: one cue at a time, `y0 = 968 - (n-1)*round(lh/2)`, `lh = round(fs*1.22)`,
  fs tried 54→30. Worst case (2 lines @54) spans **y 908–1028**. That is the
  caption band. Nothing semantic may sit in it (surfaces are exempt — captions
  carry a 13 px black stroke).
- Figure height ≈ **286 × f** px (rig h=280, s=280/300). Target 270–378.
- Cards: only verified ones render. **C2 and C4 are HOLD — never draw them.**
  C1/C3/C5 are verified and do render.
- `makeLines()` asserts cue text re-joins to the narration exactly; the caption
  diff must stay empty (780/780).

## 6. OUTSTANDING WORK (this is your job)

### 6a. Root cause of the remaining defects
`SHOT_CUES` skips cue indices but several scene branches were authored against
a different enumeration, so pictures land one cue off. Confirmed on a 61-frame
sheet: at 3:52 an EMPTY table plays under "…crammed with blocks and arrows"
and at 3:58 a CRAMMED table under "nothing on it at all"; at 4:28 a kettle
under "Her watches mixed men and women"; at 5:16 an amber lamp board under
"neighbouring groups…"; at 5:22 red lamps under "That is the table doing its job".

### 6b. Replace SHOT_CUES (in parts/p1.js) with:
    [0,1,2,5,6],          // 0 HOOK     was [0,1,2,3]
    [0,1,2,4,5,6,8],      // 1 PROMISE  unchanged
    [0,1,2,3,4,5,6,7],    // 2 RADAR    unchanged
    [0,1,2,3,4,5,6],      // 3 CLOCK    was [0,1,3,4,5,6,8]
    [0,1,3,5,7,8,9],      // 4 HEADSET  was [0,1,3,5,6,7,9]
    [0,1,3,4,5,6],        // 5 TABLE    unchanged
    [0,1,3,4,5],          // 6 GALLERY  was [0,2,3,4,5]
    [0,1,3,4,5,6,7],      // 7 QUIET    unchanged
    [0,1,2,3,4,5,7,8,10], // 8 WATCH    unchanged
    [0,1,3,4,5,6,7],      // 9 FIFTEENTH unchanged
    [0,1,2,5,6,7,8]       //10 CLOSE    unchanged
75 shots total (brief lists 59 beats; extra granularity is fine).

### 6c. Branch changes required after that remap (parts/p4.js SCENES-DISPATCH)
| sec.branch | currently | must become |
|---|---|---|
| 0.2 | table+rake | grid close (`drawGridClose`) |
| 0.3 | empty table+rake | hands take counter and rake (old 0.2 body) |
| 0.4 | — | NEW: gallery wide down on table, backs only, no faces |
| 3.6 | three tracks | clock slow zoom (C3 rides cue 6) |
| 6.1 | tote board | cut between gallery and table |
| 7.2 ↔ 7.3 | empty / crammed | **swap the two bodies** |
| 8.4 | kettle | mixed-watch visual (WAAF + RAF figures, no faces) |
| 8.5 | drawFilterRoom | kettle (moved from 8.4) |
| 8.6 | drawFilterHands | neutral hold (quiet clock or the stair) |
| 9.3 | board holds+glow | group boundaries (moved from 9.4) |
| 9.4 | boundaries | all lamps red (moved from 9.5) |
| 9.5 | all lamps red | full table top-down, slow pull-back |
| 10.5 | three plotters | bunker exterior, day |
| 10.6 | bunker exterior | map fixed to its table + visitors + end card |
After this, `drawFilterRoom`/`drawFilterHands` appear only in section 2.
VERIFY each branch's actual body before moving it; the table above is derived
from cue text, not from reading your local copy.

### 6d. Caption-band collisions (y 908–1028)
- `sc1.5`: `fillRect(400,906,1120,108)` light strip + `mapCounter(960,962,…,40)`
  sit between the two caption baselines (935/1001). This is the unreadable
  frame at t=46. Move the strip and counter clear, and register with G3.
- `sc5.5` (depth `mapTableShot`, `opt.heads`): heads `cy=940+26*dwn, ry 60`
  and shoulders `1004+26*dwn, ry 46` straddle the band. Solve so G3 passes
  while heads still read as in front of the table, not floating on it.
- `sc10.0`: confirm lifted counters stay above 908 after the −260 translate.

### 6e. Small items
- `depth.js drawPlaneImage`: 28 strips sampled at `v0` only (`void w1w`) →
  ~6 px stair-step per side. slices→60 or clip each strip to its trapezoid.
- `shotCam`: `x`/`zoom` linear in `st.f` (constant velocity). Wrap with `sm()`.
- `places.json`: write one row per shot from the brief's Place column
  (A–L / graphic), keys matching SHOT_CUES enumeration; then run placeGuard.
- Depth coverage: report the RUNTIME fraction of the 14 depth shots
  (target ≥ 40%), not the shot count.

## 7. guards.js — create if absent, extend if present

Purpose: turn every review note into a throwing assertion so the build fails
before a human looks at a sheet. Same discipline as TOUCH/RECTS.

```js
'use strict';
let CL; try { CL = require('@napi-rs/canvas'); }
catch (e) { CL = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }
const CAP_TOP = 908, CAP_BOT = 1028;   // 2 lines @54px: lh 66, y0 935, ±27
const LOW = [];
function fontGuard() {
  const fams = (CL.GlobalFonts.families || []).map(f => typeof f === 'string' ? f : f.family);
  if (!fams.some(f => /capfont/i.test(String(f))))
    throw new Error('G1 CapFont not registered: ' + JSON.stringify(fams));
}
function figureGuard(f, who) {
  const px = 286 * (f || 1);
  if (px < 270 || px > 378) throw new Error(`G2 ${who}: ${px.toFixed(0)}px outside 270-378 (f=${f})`);
}
function lowGeom(name, x, y, w, h) { LOW.push({ name, x, y, w, h }); }
function captionGuard(t) {
  for (const g of LOW) if (g.y < CAP_BOT && g.y + g.h > CAP_TOP)
    throw new Error(`G3 t=${t.toFixed(2)} "${g.name}" y${g.y|0}-${(g.y+g.h)|0} in caption band`);
}
function coverageReport(DS, SHOTF, AS, AE, DUR) {
  let cov = 0; const rows = [];
  for (const s in DS) for (const sh in DS[s]) {
    const d = (SHOTF[s][+sh + 1] - SHOTF[s][+sh]) * (AE(+s) - AS(+s));
    cov += d; rows.push({ shot: `sc${s}.${sh}`, seconds: +d.toFixed(2) });
  }
  return { coveredSeconds: +cov.toFixed(2), runtime: +DUR.toFixed(2), fraction: +(cov / DUR).toFixed(3), rows };
}
function placeGuard(places, max = 3) {
  const e = []; let run = 1;
  for (let i = 1; i < places.length; i++) {
    if (places[i].place === places[i-1].place) { run++; if (run > max) e.push(`G5 ${places[i].shot}: ${run} in a row`); }
    else run = 1;
  }
  return e;
}
function sheetGuard(times, DUR, spacing = 6) {
  const need = Math.ceil(DUR / spacing);
  if (times.length < need) throw new Error(`G6 ${times.length} frames, need >= ${need}`);
}
function rakeGuard(len, who, max = 430) {
  if (len > max) throw new Error(`G7 ${who}: rake ${len.toFixed(0)}px out of reach`);
}
function intentTable(SHOT_CUES, CUES, INTENT) {
  const e = [];
  for (const key in INTENT) {
    const [s, sh] = key.slice(2).split('.').map(Number);
    const cue = SHOT_CUES[s] && SHOT_CUES[s][sh];
    if (cue == null) { e.push(`G8 ${key}: no such shot`); continue; }
    const txt = (CUES[s][cue] || '').toLowerCase();
    if (!txt.includes(INTENT[key])) e.push(`G8 ${key}: wants "${INTENT[key]}", cue ${cue} reads "${CUES[s][cue]}"`);
  }
  return e;
}
module.exports = { CAP_TOP, CAP_BOT, LOW, fontGuard, figureGuard, lowGeom,
  captionGuard, coverageReport, placeGuard, sheetGuard, rakeGuard, intentTable };
```

Wiring: `fontGuard()` after the font loop (p1); `figureGuard(f2,…)` inside
`figure()` (p2); clear `G.LOW` with RECTS/TOUCH and call `captionGuard(t)` in
renderFrame after the scene draw, before overlays (p4); `rakeGuard(len,…)` in
`tableRakeShot`; `G.lowGeom('gallery heads', …)` in `mapTableShot` heads branch;
`intentTable` + `coverageReport` + `placeGuard` in the `check` branch — add
these by editing `assemble.js` (or a new `@@CHECK@@` part), never waaf.js.

### G8 intent table (all 75 shots; keyword must appear in the shot's opening cue)
```js
const SHOT_INTENT = {
 'sc0.0':'the table is empty','sc0.1':'then a voice','sc0.2':'a grid reference','sc0.3':'she picks up','sc0.4':'in nineteen forty',
 'sc1.0':'this was the job','sc1.1':'the waafs were','sc1.2':'today we follow','sc1.3':'it ends as a counter','sc1.4':'but a chain','sc1.5':"most of the raf's side",'sc1.6':'and at the centre',
 'sc2.0':'the first link','sc2.1':'its operators','sc2.2':'another link','sc2.3':'watchers on a post','sc2.4':'but raw reports','sc2.5':'therefore they go','sc2.6':'at bentley priory','sc2.7':'only then',
 'sc3.0':'before a plot','sc3.1':'on the wall hangs','sc3.2':'its dial is split','sc3.3':'the colour under','sc3.4':'five minutes later','sc3.5':'so one glance','sc3.6':'the system is simple',
 'sc4.0':'now back','sc4.1':'she stands','sc4.2':'she finds','sc4.3':'then she reaches','sc4.4':'each plotter','sc4.5':'she changes','sc4.6':'the track keeps pace',
 'sc5.0':'look at the whole','sc5.1':'it is a huge map','sc5.2':'dozens of small plots','sc5.3':'each group','sc5.4':'the sectors below','sc5.5':'and everyone',
 'sc6.0':'above the plotters','sc6.1':'the plotters build','sc6.2':'on the wall','sc6.3':'when a squadron','sc6.4':'therefore a decision',
 'sc7.0':'but the table','sc7.1':'joan fanshawe','sc7.2':'she later said','sc7.3':'on other days','sc7.4':'they would read','sc7.5':'so the work swings','sc7.6':'and a plotter has to be ready',
 'sc8.0':'how long is a watch','sc8.1':'plotters mainly','sc8.2':'one plotter','sc8.3':'three days around','sc8.4':'her watches mixed','sc8.5':'another account','sc8.6':"that is one person's memory",'sc8.7':'training came first','sc8.8':'trainees practised',
 'sc9.0':'then came sunday','sc9.1':'winston churchill','sc9.2':'park answered','sc9.3':'one account notes','sc9.4':'and one account says','sc9.5':'that is the table','sc9.6':'it showed the whole fight',
 'sc10.0':'then the raid ends','sc10.1':'the plotter waits','sc10.2':'a voice','sc10.3':'that was the job','sc10.4':'and the women','sc10.5':'the uxbridge bunker still stands','sc10.6':'the original map'
};
```

## 8. Known papercuts in the QA tools (verify before editing)

- `check_captions.js` default arg is `waaf_voiceover_v1.txt`; the real file is
  `waaf_plotter_voiceover_v1.txt`. Always pass the path, or fix the default.
- Its two strip regexes look mangled in some copies (`/^##.$/gm`, `/[[^]]]/g`).
  If literal, headers/brackets survive and the diff cannot be empty. Correct:
  `/^##.*$/gm`, `/\[[^\]]*\]/g`. **Run the diff first** — if it already prints
  780/780 empty, the copy you have is fine and this was a paste artifact.
- `make_sheets.js` registers CapFont from only 2 Linux paths; `waaf.js` uses 5.
  Widen to match and call `fontGuard()`. Sheets always burn a yellow
  `m:ss.s (t=Ns)` bar — a sheet without timestamps was not made by this tool.
- Some pasted copies of `depth.js` show `& &` inside `auditDepth`. If
  `node --check filmkit/depth.js` passes, ignore it; if it fails, it is `&&`.

## 9. Conventions

- Commit after each phase, message style:
  `waaf round-N: <what>, caption diff 780/780 empty, blackdetect clean both builds, depth audit zero errors`
- QA gates: `node waaf.js check` (layout+TOUCH+depth+G1..G8, zero errors) ·
  `node check_captions.js waaf_plotter_voiceover_v1.txt` (empty) ·
  `node waaf.js video deep|flat` · `make_sheets.js` ≥61 frames @6 s with
  timestamps · blackdetect both (only ≤0.2 s dips + end tail) ·
  depth audit NEAR ≥12 px, NEAR/FAR ≥3, planes ≥15%, ≥3 layers ·
  coverage ≥40% runtime · G5 ≤3 same-place in a row.
- Deliverables each round: new sheet, empty diff, blackdetect, depth_report.json
  (with coverage), places.json + G5 result, full-res stills at any disputed
  timestamp, per-fix-row response, exception log.

## 10. Never

Never edit `waaf.js` or `rig.js`. Never weaken TOUCH/RECTS/auditDepth/any
G-guard to pass. Never swap `shotCam` for `camAt` (delta camera vs world-centre
camera — incompatible). Never change narration, cue durations or CDUR. Never
render C2/C4. Never invent a fact, source or card text. Never add a dependency
(no Three.js/Pixi/Konva/Rive/Lottie). Never keep separate deep/flat scene code.
Never report "2.5D" without a passing audit and a JSON.stringify-written
depth_report.json. Never treat a paste artifact as a code defect without
`node --check`.

## 11. Domain glossary (so the story makes sense)

A **plotter** stood at a large map table in a WWII operations room and pushed
**counters** with a long wooden **rake**. Counter colour = the triangle of the
**sector clock** under the minute hand when the report arrived (red/yellow/blue,
five minutes each), so age of a plot was visible at a glance. Reports flowed
radar / Observer Corps → **filter room** (Bentley Priory) → group and sector
rooms. Controllers watched from a **gallery** above; a **tote board** of lamps
showed squadron states. Verified facts: clock dial geometry and rakes
(Wikipedia, Sector clock); Joan Fanshawe joined July 1940 aged 19, one of ten
special-duty WAAF at Uxbridge, "crammed with blocks and arrows" / empty days of
reading or knitting (Aircrew Remembered); Churchill asked what reserves
remained, Park answered "There are none" (Battle of Britain London Monument).
Hedged single-source claims: the A-to-D four-watch rota, watch breaks/food,
neighbouring groups' reserves, red lamps. Not shown: fighting, bombing,
damage, injuries, distress.

## 12. First commands

    git status && git branch --show-current      # expect vibe/waaf-depth-trial
    node assemble.js
    node waaf.js check                            # expect G8 errors on sc7.2 first
    node check_captions.js waaf_plotter_voiceover_v1.txt
Then work §6 in order, re-running assemble + check after each edit.
