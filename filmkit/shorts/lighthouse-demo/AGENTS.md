# AGENTS.md — instructions for any agent building a film from this kit

Read `README.md` in this folder first — it is the complete spec. The short version:

1. **Never rewrite `rig.js`.** It contains all the movement fixes (IK foot
   planting, stance-gated gait, lean limits, mirrored poses). Add new poses to
   its `P` table by copying the reference poses' numbers.
2. Copy this folder to `<lowercase-film-name>/`, then write:
   - `story.js` — the full 360 s timeline (schema documented inside the file)
   - `engine.js` — replace `drawRoom()` with your world(s), keep the frame
     composer contract (`renderFrame`, `S._dbg.hands` debug points, exports)
   - `audio.js` — your beds and cue kinds, keep the `synth`/`writeWav` API
3. Rename outputs: `render.js` → `<film>.mp4`, `index.html` player, `thumb.js`
   title.
4. QA gates before delivery (all mandatory): `sweep.js` 0 errors · `probe1.js`
   all PASS (add a plant/hand probe for every key beat) · visual review of
   `crop.js` frames from every act · ffprobe check of the final MP4.
5. Delivery: update root `README.md` + root gallery `index.html`, commit code +
   mp4 + thumbnail on a `vibe/<slug>-82c2f1` branch, comment on the PR.

Movement rules that were fixed from user feedback — do not regress:
feet plant on the floor automatically (keep `hipDrop` correct for seated
poses), gait comes from position speed (walk 40–90 px/s, run 120–260),
torso lean ≤ ~0.25 rad while walking/running, arrive-then-pose (never move
`xk` during lie/sit poses), use `-L` mirrored pose variants to face left.
