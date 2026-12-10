# DEPTH.md — trial depth-engine contract (filmkit/depth.js)

Status: **TRIAL.** Lives on branch `vibe/waaf-depth-trial` only. The delivered
v1_scriptrev1 builds and PR #28 (`vibe/signalman-c3b4b6`) are untouched and
revertible — nothing on the trial branch overwrites them; trial outputs are
versioned `*_v2_depthtrial*`. If the trial is rejected, delete the branch.

## Contract (D1–D12)

- **D1 Layers.** Four semantic layers drawn back-to-front: FAR (walls, sky, room
  shell), MID (tables, floors, mid props/figures), NEAR (hero figures, contact
  props), FRONT (occluders crossing the camera — rails, table lips). A shot must
  use at least 3.
- **D2 One code path.** A scene draws into the depth buffer and calls
  `composite(db, ctx, cam, deep)`. Flat mode passes `deep=false`: par 1, dim 1 —
  same draw calls, no parallax. No scene-level `if (DEEP)` branching.
- **D3 Real camera travel.** Each converted shot defines `shotCam(t, st)`. The
  NEAR layer must move >= 12 px per shot (travel + zoom projected at 1080p).
- **D4 Parallax ratio.** NEAR/FAR on-screen movement ratio >= 3 (LAYERS par
  0.15 / 0.50 / 1.00 / 1.30).
- **D5 Projected surfaces.** Tables, floors, stairs and map boards are
  trapezoid planes (`planeProj`/`drawPlane`/`drawPlaneImage`) with >= 15%
  far-to-near convergence. Props standing on a plane are placed through
  `planeProj` and scaled by `planeScale`; counters/desks use `block3D`.
- **D6 Convergence.** All planes report their convergence to
  `out/depth_report.json`.
- **D7 FAR-only full-frame fills.** `fillRect(0, 0, W, H)` is allowed only on
  the FAR layer; MID/NEAR/FRONT paint regionally.
- **D8 Contact.** Every grounded figure/prop in a depth shot gets a
  `contactShadow` on its own layer, under its feet.
- **D9 Captions and overlays are never layer content** — they are drawn after
  `composite`, unchanged, and still match the voiceover word for word.
- **D10 Contact guard.** Rakes/hands that must touch a projected prop aim at the
  `planeProj` position of that prop and register a `TOUCH` entry, so the
  existing `check` guard (<= 5 px) enforces the contact.
- **D11 Layout guard still applies.** `label()`/`claim()` RECTS and TOUCH are
  shared with the flat path; `node waaf.js check` runs the depth audit for every
  converted shot and throws on violation.
- **D12 Exception log.** Shots that stay flat (diagrams, boards, close-ups) are
  deliberate; see the trial exception list below.

## Audit

`node waaf.js check` throws unless every converted shot reports:
layers >= 3, NEAR travel >= 12 px, NEAR/FAR ratio >= 3, plane convergence >= 15%.
`out/depth_report.json` (written on process exit) records per shot: layers used,
camera travel, zoom travel, plane convergences, contact-shadow count.

## Trial scope — converted shots (14)

sc0.2, sc1.6, sc4.3, sc10.3, sc10.5 (ops table + rake, `PLANE_TABLE` conv 0.244);
sc5.0, sc5.1, sc5.2, sc5.5 (map table, `PLANE_MAPT` 0.185 + `PLANE_MAPIN` 0.218);
sc6.0, sc9.1 (gallery, `PLANE_HALL` 0.400 + `PLANE_HALLT` 0.364, FRONT rail);
sc8.0 (stair, `PLANE_STAIR` 0.547); sc8.5 (filter room, `PLANE_FILTER` 0.277).
Camera: NEAR 30 px travel + 0.07 zoom (= 67 px at 1080p) per shot, ratio 6.7.

## Trial exception log (deliberate, pending approval)

- Round 3 (cue-remap) coverage is **155.19 s of 365.79 s (42.4%)**, 31 depth
  shots, after re-keying the registry to the 75-cue enumeration: added
  sc0.4 (gallery), sc2.5 (filter room), sc9.5 (map-table pull-back),
  sc10.6 (map + visitors' heads); removed sc3.6 (now the clock slow zoom),
  sc8.5 (now the kettle), sc10.5 (now the bunker exterior).
- Diagram/board shots (chain, tote board, watch cards, nested maps, boundaries)
  stay flat per D12.
- **Stair persp exemption (G2):** three figures share `PLANE_STAIR`
  (wFar/wNear ratio 1.437); the 270–378 px band cannot hold for all three
  (needs ratio <= 1.4). Stair figures pass `extra.persp` and `plotterAt` skips
  `figureGuard` for them — depth-accurate scaling wins on this one plane.
- **G2 wiring point:** the spec's `parts/p2.js figure()` hook does not exist —
  `figure()` is keeper code. G2 is wired inside `plotterAt` (p4) instead;
  direct `figure()` calls (RAF/CIV extras in galleryShot) are unguarded.
- **Accepted exceptions (too short to convert):** sc4.0 (1.8 s) and sc10.1
  (1.4 s) remain flat tabletop shots.
- **places.json is RECONSTRUCTED, not transcribed:** the brief with the Place
  column (`WAAF plotter — master builder brief (filled draft v1).txt`) is not
  in the repo. Mapping was derived from scene semantics (A gallery, B map
  table, C filter room, D close-up insert, E ops table, F clock, G tote board,
  H stair/corridor, I bunker exterior, J training, K passage/radar, L quiet
  corner, graphic diagram). Rewritten to the 75-cue enumeration in round 3
  (sc3.6 reclassed F — it is now the clock slow zoom; sc6.1 is classed A — a
  cut between gallery and table, credited to the gallery). sc3.5 stays D.
  Supply the brief to finalize.
- **Round-3 SHOT_CUES remap:** cue indices now match the authored caption
  cues exactly (75 shots, was 74), fixing the one-cue-off picture defects at
  3:52, 3:58, 4:28, 5:16 and 5:22. Scene bodies were moved to match cue text
  (sc7.2/7.3 swap, sc8.4–8.6 shift, sc9.3–9.5 shift, sc10.5/10.6). G8
  (`intentTable`) asserts every one of the 75 shot keys against its opening
  cue text in `check`.
- **CapFont fallback (G1):** on machines where keeper's five font paths all
  miss, p1 registers `dejavu-fonts-ttf` from `NODE_PATH` before `fontGuard`
  asserts. Sandbox renders previously used the canvas fallback font silently.
- Old flat branches for converted shots remain in the scene functions but are
  unreachable (intercepted in `renderFrame`).
- G7 rake reach: sc1.6 counter pulled to cu 0.42, sc4.3 to cu 0.28+0.16*ramp —
  both within the 430 px arm-plus-rake bound (sc0.3 now uses the default
  counter position after the cue remap and passes).
