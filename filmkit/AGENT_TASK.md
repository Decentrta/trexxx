# AGENT TASK — WAAF depth trial, round 2

You need three abilities only: read/write files, run shell, read images.
No plugins, no MCP, no browser, no image model. Everything renders from code.

---

## PART 0 — READ ORDER, AND THE ONE TRAP THAT WASTES EVERY ROUND

**`waaf.js` IS A GENERATED FILE. NEVER EDIT IT.**

`assemble.js` builds it:
```js
const keeper = read('../roman-lighthouse/keeper.js');
const p1..p5 = read('parts/pN.js');
s = cut(s, '// ── S1 ...', '// ── renderFrame ──',
        section(p4,'SCENERY') + section(p4,'RENDERFRAME-HELPERS')
      + section(p4,'SCENES-DISPATCH') + section(p4,'DEPTH-SHOTS'));
```

The committed `waaf.js` is deliberately the **stale v1 artifact** ("v1_scriptrev1
files untouched side-by-side"). It has no `require('../../depth.js')` and still
contains `cam.x += 3*Math.sin(t*0.7)`. **That is not a bug. Do not "fix" it.**

All depth work lives in `parts/p4.js` under `// @@DEPTH-SHOTS@@`.

Read in this order:
1. `assemble.js` — understand the generator
2. `parts/p4.js` — the real source, including `@@DEPTH-SHOTS@@`
3. `../../depth.js` — the compositor API
4. `../../DEPTH.md` — the contract (D1–D12)
5. `rig.js` — **read only, never edit**

Build loop: edit `parts/p4.js` → `node assemble.js` → `node waaf.js check`.

---

## PART 1 — VERIFIED STATE. DO NOT REDO THIS.

The depth trial is real and measured. Confirmed in `parts/p4.js`:

- `const depth = require('../../depth.js')`, `DBUF = depth.makeDepthBuffer()`
- `shotCam = (t,st) => ({ zoom: 1+0.07*st.f, x: (st.shot%2?-30:30)*st.f, y: 4*st.f })`
  — a correct **delta** camera with a `zoom` key. Do not swap it for the legacy
  `camAt()` world-centre camera; the conventions are incompatible.
- 7 planes, 5 shot builders, 14 `depthShot()` registrations
- `renderFrame` dispatches depth shots, calls `composite(DBUF, ctx, shotCam(t,st), DEEP)`,
  runs `auditDepth` and throws
- `process.on('exit')` writes `depth_report.json` via `JSON.stringify`
- Rake angle/length derived from `planeProj` and pushed into `TOUCH`
- `plotterAt` floors `f` at 0.95 → figures ≈ 272–300 px = 25–28% of 1080. **Compliant.**

Every convergence value in `depth_report.json` matches its plane to 3 decimals:

| Plane | wFar → wNear | Computed | Report |
|---|---|---|---|
| table | 1180 → 1560 | 0.2436 | 0.244 |
| maptable | 1500 → 1840 | 0.1848 | 0.185 |
| map | 1330 → 1700 | 0.2176 | 0.218 |
| hallfloor | 900 → 1500 | 0.4000 | 0.4 |
| halltable | 700 → 1100 | 0.3636 | 0.364 |
| stair | 430 → 950 | 0.5474 | 0.547 |
| filter | 940 → 1300 | 0.2769 | 0.277 |

**The report is a measurement, not a claim. Treat it as ground truth.**

---

## PART 2 — DO NOT CHASE THESE. THEY WERE REVIEWER ERRORS, NOW WITHDRAWN.

| Withdrawn claim | Why it was wrong |
|---|---|
| "depth_report.json is fabricated" | It is generated on exit. All 7 convergences verify. |
| "figures are 10–15% of frame height" | They are 25–28%. Misread from downscaled tiles. |
| "empty corner boxes = text drawn into a depth layer" | `drawDateChip` draws box and text to the same ctx. Real candidate is font registration — see G1. |
| "same layout 4+ shots in a row at 4:30–4:53" | `drawSc8` has 9 distinct shots. Unproven. |
| "dim grey captions are a contrast bug" | `captions()` fades: `a = min((t-c.t)/0.08, (tEnd-t)/0.12, 1)`. A frame sampled inside a 0.08 s fade-in or 0.12 s fade-out is legitimately dim. ~6% of frames. Not a defect. |
| "identical camTravel across 14 shots is suspicious" | `shotCam` uses shared constants by design. |

Also: the paste you were given has transport corruption — `<em>` tags in the CLI,
trailing spaces in JSON keys, `& &` in `depth.js`, mangled regexes in
`check_captions.js`. **Verify with `node --check` before treating any of it as a
code defect.** If `node waaf.js check` passes the depth audit, `depth.js` parses.

---

## PART 3 — WRITE `filmkit/guards.js`

Purpose: convert every past review note into a throwing assertion, so the build
fails before a human ever looks at a sheet. Same discipline as `TOUCH`/`RECTS`.

```js
'use strict';
// filmkit/guards.js — review notes expressed as assertions.
let CL; try { CL = require('@napi-rs/canvas'); }
catch (e) { CL = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); }

const W = 1920, H = 1080;

// captions(): y0 = 968 - (n-1)*round(lh/2), lh = round(fs*1.22).
// Worst case 2 lines @ 54px: lh 66, y0 935, baselines 935 & 1001, ±27 → 908..1028.
const CAP_TOP = 908, CAP_BOT = 1028;
const LOW = [];

// G1 — font registration. Unregistered CapFont → measureText 0 → empty label boxes.
function fontGuard() {
  const fams = (CL.GlobalFonts.families || []).map(f => typeof f === 'string' ? f : f.family);
  if (!fams.some(f => /capfont/i.test(String(f))))
    throw new Error('G1: CapFont not registered. families=' + JSON.stringify(fams));
}

// G2 — figure height 25–35% of 1080. rig h=280, s=280/300 → ~286px at f=1.
function figureGuard(f, who) {
  const px = 286 * (f || 1);
  if (px < 270 || px > 378)
    throw new Error(`G2 ${who}: figure ${px.toFixed(0)}px outside 270-378 (f=${f})`);
}

// G3 — nothing semantic in the caption band. Surfaces are exempt (captions carry
// a 13px black stroke and read fine over a map). Figures, heads, props are not.
function lowGeom(name, x, y, w, h) { LOW.push({ name, x, y, w, h }); }
function captionGuard(t) {
  for (const g of LOW)
    if (g.y < CAP_BOT && g.y + g.h > CAP_TOP)
      throw new Error(`G3 t=${t.toFixed(2)}: "${g.name}" spans y${g.y|0}-${(g.y+g.h)|0}, collides with captions ${CAP_TOP}-${CAP_BOT}`);
}

// G4 — depth coverage by RUNTIME, not shot count. Returns a report; caller asserts.
function coverageReport(DEPTH_SHOTS, SHOTF, AS, AE, DUR) {
  let covered = 0; const rows = [];
  for (const s in DEPTH_SHOTS) for (const sh in DEPTH_SHOTS[s]) {
    const a = SHOTF[s][+sh], b = SHOTF[s][+sh + 1];
    const d = (b - a) * (AE(+s) - AS(+s));
    covered += d; rows.push({ shot: `sc${s}.${sh}`, seconds: +d.toFixed(2) });
  }
  return { coveredSeconds: +covered.toFixed(2), runtime: +DUR.toFixed(2),
           fraction: +(covered / DUR).toFixed(3), rows };
}

// G5 — no place more than N shots in a row. Needs places.json (Part 6).
function placeGuard(places, max = 3) {
  const errs = []; let run = 1;
  for (let i = 1; i < places.length; i++) {
    if (places[i].place === places[i-1].place) {
      run++;
      if (run > max) errs.push(`G5 ${places[i].shot}: place "${places[i].place}" ${run} in a row (max ${max})`);
    } else run = 1;
  }
  return errs;
}

// G6 — a contact sheet must be complete.
function sheetGuard(times, DUR, spacing = 6) {
  const need = Math.ceil(DUR / spacing);
  if (times.length < need)
    throw new Error(`G6: ${times.length} frames, need >= ${need} at ${spacing}s spacing`);
}

// G7 — rake reach must be physical. TOUCH alone is tautological: the tip is
// computed FROM the target, so distance is always 0. This bounds the arm.
function rakeGuard(len, who, max = 430) {
  if (len > max) throw new Error(`G7 ${who}: rake ${len.toFixed(0)}px > ${max}px — counter out of reach`);
}

module.exports = { CAP_TOP, CAP_BOT, LOW, fontGuard, figureGuard, lowGeom,
  captionGuard, coverageReport, placeGuard, sheetGuard, rakeGuard };
```

**GATE 1:** `node --check filmkit/guards.js` clean. Commit.

---

## PART 4 — WIRE THE GUARDS. EXACT FILES, EXACT LINES.

**4a. `parts/p1.js`** — after the font-registration loop:
```js
const G = require('../../guards.js'); G.fontGuard();
```

**4b. `parts/p2.js`** — inside `figure()`, after `f2` is computed:
```js
G.figureGuard(f2, 'sec' + sceneAt(t));
```

**4c. `parts/p4.js` → `@@RENDERFRAME@@`** — clear LOW alongside RECTS/TOUCH,
and check after the scene draw, before overlays:
```js
RECTS.length = 0; TOUCH.length = 0; G.LOW.length = 0;
... scene draw ...
G.captionGuard(t);
```

**4d. `parts/p4.js` → `mapTableShot`, the `opt.heads` branch** — register the heads:
```js
G.lowGeom('gallery heads', hx - 92, (940 + 26*dwn) - 60, 184, 190);
```
This will **throw immediately**. That is the point — see fix row 1.

**4e. `parts/p4.js` → `tableRakeShot`**, after `len` is computed:
```js
G.rakeGuard(len, 'sc' + sec + '.' + st.shot);
```

**4f. `waaf.js` CLI is generated — patch it via `assemble.js`.** Add to the
`check` branch, after the frame loop:
```js
const cov = G.coverageReport(DEPTH_SHOTS, SHOTF, AS, AE, DUR);
console.log('depth coverage:', JSON.stringify(cov));
if (cov.fraction < 0.40) throw new Error('G4: depth covers ' + (cov.fraction*100).toFixed(1) + '% of runtime, need >= 40%');
const pe = G.placeGuard(JSON.parse(fs.readFileSync(path.join(__dirname,'places.json'),'utf8')));
if (pe.length) throw new Error(pe.join('\n'));
```
Do this by editing the `section(p5,'ASSETS')` / CLI region in `assemble.js`, or by
adding a `// @@CHECK@@` part and splicing it. **Do not hand-edit `waaf.js`.**

**4g. `make_sheets.js`** — two changes:
```js
// widen the font search to match waaf.js (5 paths, not 2)
// and assert:
const times = process.argv[4].split(',').map(Number);
require('../../guards.js').sheetGuard(times, 365.79, 6);
```

**GATE 2:** `node assemble.js && node waaf.js check` — expect G3 to throw on the
gallery heads. Report the exact error string. Commit.

---

## PART 5 — FIX LIST. RANKED. ONE FIX PER ROW.

Scope lock: fix only these rows. Anything else you notice goes in the exception
log, not into this round.

| # | Where | Rule | The one fix |
|---|---|---|---|
| 1 | `p4.js` `mapTableShot` `opt.heads` | G3, D9 | Heads span y 888–1018 and shoulders 966–1068; captions occupy 908–1028. Solve the geometry so `G3` passes — raise the heads, or shorten `PLANE_MAPT.yNear` for the heads variant. Keep the spatial logic: heads must still read as being in front of the table, not floating on it. The guard tells you when it is right. |
| 2 | `check_captions.js` line 4 | — | Default filename is `waaf_voiceover_v1.txt`; the real file is `waaf_plotter_voiceover_v1.txt`. Fix the default. |
| 3 | `check_captions.js` lines 5–6 | — | Verify the two regexes against the working tree. If they are literally `/^##.$/gm` and `/[[^]]]/g`, section headers and `[directions]` survive into the diff and it cannot be empty. Correct forms: `/^##.*$/gm` and `/\[[^\]]*\]/g`. Run the diff and paste the output either way. |
| 4 | `make_sheets.js` font loop | G1 | Only 2 font paths, both Linux. `waaf.js` has 5. Widen to match, then `fontGuard()`. This is the empty-corner-box candidate. |
| 5 | remaining flat table shots | D5 | The map table is projected in 14 shots and an axis-aligned `fillRect` grid in the rest: `drawEmptyTableTop`, `drawGridClose`, `drawSc3` shots 4/5/6, `drawSc4` shots 2/5/6, `drawSc7` shots 3/5, `drawSc10` shot 0. Same object, two geometries, adjacent shots. Convert them, or log each as an accepted exception with a reason. |
| 6 | `depth.js` `drawPlaneImage` | D5 | Each of 30 strips is a rectangle sampled at `v0` only (`void w1w` discards the far width) → ~6 px stair-step per side on the map outline. Raise slices to 60, or clip each strip to its own trapezoid. |
| 7 | `p4.js` `shotCam` | motion | `x` and `zoom` are linear in `st.f` — constant velocity. The rig uses monotone Hermite for exactly this reason. Wrap with the existing `sm()`. |
| 8 | `places.json` | G5 | Does not exist. Write it (Part 6). |

**Verify before treating as a defect:** the "doubled caption at t=42.06" report.
`captions()` draws exactly one cue, so it cannot double from that function. Pull
a full-res still and check whether the sheet assembly overlapped tiles. Report
what you find; do not invent a cause.

---

## PART 6 — WRITE `places.json`

Transcribe the Place column of the 59-beat shot list in
`WAAF plotter — master builder brief (filled draft v1).txt`. One row per beat,
in order, using the brief's place IDs (A–L, or `graphic`).

```json
[
  { "shot": "sc0.0", "place": "E" },
  { "shot": "sc0.1", "place": "D" },
  { "shot": "sc0.2", "place": "E" },
  { "shot": "sc0.3", "place": "E" },
  { "shot": "sc1.0", "place": "I" }
]
```

The shot keys must match `SHOTF` enumeration exactly: for each section `s`,
shots `0 .. SHOT_CUES[s].length - 1`. Assert the count equals the beat count.
This makes the 3-in-a-row rule executable instead of a judgement call.

---

## PART 7 — ACCEPTANCE GATES

```bash
node --check filmkit/depth.js
node --check filmkit/guards.js
node assemble.js
node waaf.js check                                    # layout + TOUCH + depth + G1..G7
node check_captions.js waaf_plotter_voiceover_v1.txt   # 780/780, diff empty
node waaf.js audio
node waaf.js video deep
node waaf.js video flat
node make_sheets.js out/waaf_2_5d.mp4 deep "$(seq -s, 4 6 364)" 6x4
node make_sheets.js out/waaf_2d.mp4   flat "$(seq -s, 4 6 364)" 6x4
ffmpeg -i out/waaf_2_5d.mp4 -vf blackdetect=d=0.1:pix_th=0.10 -an -f null -
ffmpeg -i out/waaf_2d.mp4   -vf blackdetect=d=0.1:pix_th=0.10 -an -f null -
node waaf.js still 42.06,171.48,186.7,331.34,354.18
```

Hard thresholds — all must hold:

- `waaf.js check`: zero errors, including every G-guard
- Depth audit: NEAR travel ≥ 12 px, NEAR/FAR ≥ 3, every plane ≥ 15% convergence, ≥ 3 layers
- **G4 depth coverage ≥ 40% of runtime** — report the fraction and the per-shot seconds
- G2 figure height 270–378 px
- G3: nothing semantic in y 908–1028
- G5: no place more than 3 shots in a row
- G6: ≥ 61 sheet frames at 6 s spacing, timestamp burned on every frame
- Caption diff empty; text ≥ 30 px; no clipping
- Cards **C2** and **C4** remain `hold` and must not render. C1/C3/C5 are verified.
- blackdetect: only ≤ 0.2 s transition dips and the end tail

**GATE 3:** report all of the above before rendering the full film.

---

## PART 8 — DELIVERABLES

1. Runtime report: length, word count, wpm, speech-only time, total silence
2. Caption diff — empty, with the command output pasted
3. Contact sheets, both builds, ≥ 61 frames each, timestamp on every frame
4. blackdetect output, both builds, every span explained
5. `out/depth_report.json` — now including `coverage: {coveredSeconds, runtime, fraction, rows}`
6. `places.json` + the G5 result
7. Full-res stills at the five timestamps in Part 7
8. Card start-time list against the first word of each sentence
9. **Per-row response for fixes 1–8**: what changed, and the new timestamp or
   guard output proving it. If a row could not be fixed, say why — do not
   silently substitute.
10. Exception log

---

## PART 9 — COMMIT PROTOCOL

Commit and push after each part. Match this repo's message style:

```
waaf round-2: guards.js (G1-G7) wired into p1/p2/p4 + check; gallery heads clear
of the caption band, coverage 41.2% of runtime, places.json added, caption diff
780/780 empty, blackdetect clean both builds, depth audit zero errors
```

---

## PART 10 — NEVER

- Never edit `waaf.js`. It is generated. Edit `parts/pN.js` and run `assemble.js`.
- Never edit `rig.js`. The IK and no-slip gait are correct.
- Never weaken `TOUCH`, `RECTS`, `auditDepth` or any G-guard to make a build pass.
- Never swap `shotCam` for `camAt` — delta camera vs world-centre camera.
- Never change the narration, cue timing, or the 59-beat structure.
- Never render a `hold` card. Never invent a fact, source, or card text.
- Never add a dependency. No Three.js, Pixi, Konva, Rive, Lottie.
- Never maintain separate scene code for deep and flat. One path,
  `composite(..., DEEP)`.
- Never report "2.5D" without a passing depth audit and a `depth_report.json`
  written by `JSON.stringify` from instrumented `renderFrame`.
- Never treat a paste artifact as a code defect without `node --check`.
