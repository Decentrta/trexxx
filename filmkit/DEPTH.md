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

- Trial coverage is ~55–65 s of 365.79 s (~16%), below the 40% engine target —
  trial scope only; approval needed before converting remaining shots.
- Diagram/board shots (chain, tote board, watch cards, nested maps, boundaries)
  stay flat per D12.
- Stair figures are perspective-scaled down the `PLANE_STAIR` plane (far figure
  ~209 px) — depth-accurate, below the 270 px hero rule by design.
- Gallery MID plotters at f 0.95 (>= 272 px) pass; their plane-projected
  positions differ from the flat v1 blocking by design.
- Old flat branches for converted shots remain in the scene functions but are
  unreachable (intercepted in `renderFrame`).
