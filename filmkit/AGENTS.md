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

---

# SESSION HANDOFF (verified facts — read before doing anything)

## Repo, delivery, git

- Repo: `Decentrta/trexxx`. Clone convention: `/workspace/github__Decentrta__trexxx` (never clone into `/workspace` itself). Work only inside this repo.
- Delivery = draft PR via `gh` (authenticated). Branch naming: `vibe/<short-slug>-22684a`. Episode branches are STACKED: create the new branch off the current episode branch HEAD (they chain: lighthouse-demo → second-passenger → uboat-ep2 → polar-ep3 → fog). PRs target `main`.
- Open PRs as of this handoff: #19 lighthouse-demo, #20 second-passenger, #21 lighthouse-ep1 (12-min kit), #22 uboat-ep2, #23 polar-ep3, #24 fog (THE FOG SHIFT).
- Commit style: one focused commit per meaningful unit; long descriptive messages like the existing log. NEVER `git add -A` (the worktree has unrelated untracked junk: `.tmp/`, stray wav/mp4/logs). Add explicit paths only.
- MP4s are gitignored by each short's `.gitignore` but ARE committed on purpose with `git add -f out/<film>.mp4` (established convention). GitHub limit is 100 MB/file: a CRF-20 1080p film ≈ 1.9–2 GB/10 min, so split the master into lossless parts <100 MB (`out_master_part_NN.mp4`, codec copy) and add a rejoin note (`ffmpeg -f concat`) — see PR #23 / `mux4.sh` for the pattern. Shorts (56 s ≈ 13 MB) fit in one file.
- PR body: write title and body to files, pass `--title "$(cat /tmp/pr-title.txt)" --body-file /tmp/pr-body.md` (never inline: backticks/`$()` in titles execute). End with `Closes #<n>` only if a tracked issue exists.

## Environment (verified this session — do not rediscover)

- Node v22. All deps already installed at repo ROOT `node_modules/` (do not npm install anything): `skia-canvas`, `@skia-canvas`, `ffmpeg-static`, `dejavu-fonts-ttf`, `kokoro-js`, `onnxruntime-node/-web/-common`, `@ffprobe-installer/ffprobe`.
- `@napi-rs/canvas` is NOT installed. `/opt/npm-tools` does NOT exist. `ffmpeg`/`ffprobe` are NOT on PATH.
- ffmpeg binary: `FF=$(node -e "console.log(require('ffmpeg-static'))")`. ffprobe: `require('@ffprobe-installer/ffprobe').path`.
- If a kit file was written for `@napi-rs/canvas`, use this shim (already in `shorts/fog/fog.js` — copy it):
  ```js
  let createCanvas, GlobalFonts, PNG, RAW;
  try { const c = require('@napi-rs/canvas'); createCanvas = c.createCanvas; GlobalFonts = c.GlobalFonts; PNG = cv => cv.toBuffer('image/png'); RAW = cv => cv.data(); }
  catch (e1) { try { const c = require('/opt/npm-tools/node_modules/@napi-rs/canvas'); ... same ... }
    catch (e2) { const skia = require('skia-canvas');
      createCanvas = (w, h) => new skia.Canvas(w, h);
      GlobalFonts = { registerFromPath: (p, alias) => skia.FontLibrary.use(alias, p) };
      PNG = cv => cv.toBufferSync('png'); RAW = cv => cv.toBufferSync('raw'); } }
  ```
  Verified: `toBufferSync('raw')` is RGBA (W×H×4), `toBufferSync('png')` works, `getTransform`/`setTransform` exist, `FontLibrary.use(alias, path)` is the register call.
- Caption font: `node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf`, registered as alias `CapFont` (shorts). Probe the REPO-ROOT path first: from `filmkit/shorts/<name>/` that is `path.join(__dirname,'..','..','..','node_modules',...)` (three levels up). `Fontconfig error: Cannot load default config file` on stderr is harmless — rendering works.
- Large file writes: the `write_file` tool once failed with "Error: Failed to start command" on a ~700-line file. If that happens, write via `bash` heredoc chunks (`cat >> file <<'EOF'`, quoted delimiter) — this worked flawlessly. Always `node --check file.js` after.

## Pipeline A — full-length episodes (6–14 min, the "What Did X Actually Do All Day?" series)

Template = `filmkit/shorts/polar-ep3/` (13.8 min, shipped) or `filmkit/shorts/lighthouse-ep1/` (12-min kit). Copy the folder, rename outputs, then:

1. `narration.json` — array of narration strings, one per section (7 sections ≈ 12–14 min). Documentary voice: cold-open hook, "what the job actually was" body with concrete numbers, one verified dramatic story, honest closing. Mark fact status in comments (verified vs illustrative) — the repo never presents invented numbers as fact.
2. `node gen-voice-kokoro.js` — LOCAL Kokoro TTS (`kokoro-js`, voice `bm_george`, speed 0.95, env `KOKORO_VOICE`/`KOKORO_SPEED`, `KOKORO_RESUME=1` to resume, args `3 4` = only those segments). Writes `voice_N.mp3` @44.1 kHz. First ever run downloads the ONNX model (~300 MB, needs network); later runs are offline.
3. `node gen-story.js` — rebuilds `story.js` section timings from real TTS durations via ffprobe (LEAD 0.6 / GAP 1.1 / TAIL 0.5 / OUTRO 6.0; fallback pace 0.0588 s/char). Captions auto-split ≤95 chars/line.
4. Write the world: `engine.js` (replace `drawRoom()` / scene drawing; keep the frame-composer contract: `renderFrame`, `S._dbg.hands`, exports), `scenes.js`/`story.js` scene data, `audio.js` beds/cues (keep `synth`/`writeWav` API).
5. QA gates (ALL mandatory, from `build.js`): `node build.js qa` = gen-story + `sweep.js` (0 errors) + `probe1.js` (all PASS — add a plant/hand probe per key beat) + `stills.js`; visually inspect `crop.js` frames from every act.
6. `bash post.sh` — render 1080p + light grade (eq/unsharp CRF 20) + voice mux (bed volume 0.55, voice +1.05, delays from `story.js` sections t0+0.6). ffprobe check: exact duration, 1920×1080 30 fps h264 yuv420p, aac audio.
7. If >100 MB: split into parts (`mux4.sh` pattern), commit parts + rejoin instructions.
8. Deliver per the git rules above; update root `README.md` + gallery `index.html` if the convention applies to the new episode.

## Pipeline B — one-file shorts (55–120 s, e.g. `shorts/fog/`)

Template = `filmkit/shorts/fog/fog.js` (shipped) or `shorts/second-passenger/`. Single `<name>.js` + a copy of `rig.js` (canonical copy lives in `shorts/lighthouse-demo/rig.js` — never edit it; copy per short). One file contains: bootstrap shim, people (drawHead/drawSkirt/dressed proxy/drawPerson), world drawing, camera, keeper/character state, overlays + layout guard, captions, procedural `synth()`, WAV writer, assets writer, CLI.

- CLI contract (header comment must document it): `node <name>.js still deep|flat 3,12,30` · `video deep|flat` · `audio` · `assets` · `check`. `MODE` = argv[3]; output `out/<name>_2_5d.mp4` (deep) or `_2d` (flat); srt/cues/mix-script assets named `<name>_*`.
- Layout guard: `claim(x,y,w,h,tag)` throws if overlays overlap each other or enter the caption zone (`y + h > 872` for 16:9 1080p). `check` renders every 3rd frame and must print "layout guard: no overlaps".
- Character: reuse rig exports `clamp, mulberry32, kfVal, kfValSmooth, poseAt, drawStick, gaitPhase, gaitPhAt`; poses from `rig.js` `P` table (walk/run/walkL/stand/sit/kneel/pick/strike/lever/...); gait phase from a precomputed `GP` integral of |speed| (see fog.js), `gaitPhAt(GP, t)`; pass `st = {h:280, speed, vx, gaitPh, acc:['hair'], noStep, tremble, sweat, seed}` into `drawStick` via the `drawPerson` wrapper (copy it verbatim, incl. the rim-light scratch-canvas branch when `o.rim`).
- Audio: procedural mono 44.1 kHz, beds as filtered-noise loops, events via `burst(t0,dur,fn)` with an `if (i0 + k >= 0)` guard, duck under caption LINES, `tanh` soft clip, normalize to 0.9. Footsteps derive from the same GP phase used by the legs.
- Verification chain (in order): `node <name>.js check` → `still` key times per shot + visually inspect (use the image-analysis tool) → `audio` → `video deep` (56 s ≈ 2 min render; 12 min ≈ 25–35 min) → ffprobe the MP4.
- `.gitignore` per short: `.env\nvoice_*.mp3\naudio.wav\nout/\nqa/\nqa_final/\n*.mp4\nthumbnail.jpg\nkokoro*.log`

## Kit rules that outrank everything (existing films' bug history)

Never rewrite `rig.js`. Feet plant via IK (keep `hipDrop` correct when seated). Gait derives from position speed (walk 40–90 px/s, run 120–260; 16:9 world scale in the shorts is 1.6 px/cm, 175 cm = 280 px). Lean ≤ ~0.25 rad while walking. Arrive, then pose (never move `xk` during lie/sit/kneel). Use `-L` mirrored poses to face left. One accent colour per film, reserved. Every world needs a story-purpose light source that can flicker/die. Keep the dark grade + vignette + grain in the composer.
