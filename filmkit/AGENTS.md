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

# SESSION HANDOFF — build LONG videos (12 min+) exactly like fog_2_5d.mp4

The proven architecture is the ONE-FILE SHORT: a single self-contained `<name>.js` plus one copy of `rig.js`. The shipped master template is **`filmkit/shorts/fog/fog.js`** (680 lines, 56 s, 1920×1080@30, "THE FOG SHIFT"). To make a 12-minute (or longer) film you do NOT need the old multi-file pipeline — you scale THIS file. Copy it, keep the engine, rewrite the story/world.

## 0. Repo & delivery
- Repo `Decentrta/trexxx`, local clone `/workspace/github__Decentrta__trexxx`. `gh` CLI is authenticated.
- Branches are STACKED: `git checkout -b vibe/<slug>-22684a` off the current episode branch HEAD (chain: … → polar-ep3 → fog, PRs #19–#24 open, all target `main`).
- Commit explicit paths only — NEVER `git add -A` (untracked junk: `.tmp/`, stray wav/mp4/logs). Commit code first, then the render.
- Draft PR: write title/body to files, `gh pr create --repo Decentrta/trexxx --draft --head <branch> --title "$(cat /tmp/pr-title.txt)" --body-file /tmp/pr-body.md` (never inline titles).
- MP4s are gitignored per short but committed on purpose: `git add -f out/<name>.mp4`. GitHub limit 100 MB/file → for long films split the CRF-20 master into lossless parts (`-c copy`) <100 MB each + post a rejoin command (`ffmpeg -f concat -safe 0 -i list.txt -c copy full.mp4`). Pattern: PR #23 / `filmkit/shorts/polar-ep3/mux4.sh`. A 12-min CRF-20 1080p master ≈ 1.5–2 GB → expect ~20 parts.

## 1. Environment (verified — nothing to install)
- Node v22. All deps at repo-root `node_modules/`: `skia-canvas`, `ffmpeg-static`, `dejavu-fonts-ttf`, `kokoro-js`+`onnxruntime-node` (only if you want TTS narration), `@ffprobe-installer/ffprobe`.
- NOT available: `@napi-rs/canvas`, `/opt/npm-tools`, `ffmpeg`/`ffprobe` on PATH.
- ffmpeg binary: `FF=$(node -e "console.log(require('ffmpeg-static'))")`. ffprobe: `require('@ffprobe-installer/ffprobe').path`.
- fog.js's bootstrap already contains the working 3-tier canvas shim (@napi-rs → /opt → skia-canvas). The skia branch is the one that runs here:
  ```js
  const skia = require('skia-canvas');
  createCanvas = (w, h) => new skia.Canvas(w, h);
  GlobalFonts = { registerFromPath: (p, alias) => skia.FontLibrary.use(alias, p) };
  PNG = cv => cv.toBufferSync('png');   // PNG buffer
  RAW = cv => cv.toBufferSync('raw');   // RGBA frame for ffmpeg stdin (verified W*H*4)
  ```
  Also verified: `getTransform`/`setTransform` exist on skia contexts (drawPerson needs them).
- Font: `node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf` → alias `CapFont`. From `filmkit/shorts/<name>/` the repo root is THREE levels up: `path.join(__dirname,'..','..','..','node_modules',...)`. The `Fontconfig error` on stderr is harmless.
- If `write_file` fails ("Failed to start command") on a big file: append via `bash` heredoc chunks (`cat >> fog.js <<'EOF'`, quoted delimiter), then `node --check fog.js`.

## 2. Anatomy of the master template (fog.js — keep every section, rewrite the content)
Read top to bottom; each section is marked by a `// ── ... ──` banner:
1. **bootstrap** — requires, canvas shim, `CapFont` probe, constants `W=1920 H=1080 FPS=30 DUR SR=44100`, `OUT=out/`, `MODE`/`DEEP` from argv[3], math helpers (`sm/ramp/lerp/bump/hash`).
2. **people** — `mix()` (hex shade), `BLINKS`/`blinkAmt`, `drawHead` (yaw `psi` 0=profile-right/1=frontal/2=profile-left, pitch, hood, cap, glowing-eyes mode, fear face), `drawSkirt`, `dressed(ctx,pal,s,F,o)` — a Proxy over the ctx that converts rig's generic stroke widths (8.5/7/6.5/6 × s) into outfit widths and re-strokes each limb in 3 passes (shadow/mid/highlight = the 2.5D look), intercepts head fills → `drawHead`, triggers `drawSkirt`; `drawPerson(ctx,L,P)` — translate/scale by camera layer, call `drawStick` through the proxy, re-draw hands/feet, optional rim-light via scratch canvas `off` + shadow compositing. Returns world-space `head/hip/neck/handL/handR`. COPY THIS SECTION VERBATIM (minus costume options).
3. **facts + world data** — `GY` ground y, `SX` anchor x, `T = {s2:7, s3:15, ...}` shot boundaries, `shotAt(t)`, `LINES` caption list `{t, max, txt}`, `BL` event schedule, `JAM_T` story beat, `wind(t)`, `fogD(t)` atmosphere curves. THIS IS WHERE YOUR STORY LIVES.
4. **camera** — `camAt(t)` returns `{z, x, y}` per shot (y = -(860-540)/z pins the ground line at screen y=860); `layer(cam,p)` → `{zl, sx, sy}` with parallax factor `p` (1 = main plane, <1 far, >1 near; FLAT mode forces p=1).
5. **character state** — path `kpos(t)`, velocity `kspeed(t)`, `GP` = precomputed gait-phase integral of |speed| (Float64Array, one entry per frame), pose keyframes `KF3` + `poseAt` (blend between rig poses), `keeperFace(t)` (psi/pitch/gaze/fear/blink), costume palette `KEEP` (skin/shirt/pants/hair/shoe widths + `torsoW/legW/armW`, `hood`, `skirt`, `cap`, `rim`).
6. **scenery** — `drawSky` (vertical gradient, stars, moon + halo, coast ridge, sea gradient + wave lines + sparkle), `drawGround` (grass tufts bending with `wind(t)`), `fogLayer` (rows of radial-gradient blobs; `FOGB` far / `FOGF` mid / `FOGX` near with parallax p 0.3/0.6/1.0/1.35), `windStreaks`, `drawTower`/`drawBeam` (additive 'lighter' cone), `drawFire` (3-layer teardrop + embers), `glow`/`hgrad`/`vgrad`/`Lline` helpers, prop/scene drawers, interior world.
7. **HUD, layout guard, captions** — `RECTS` + `claim(x,y,w,h,tag)` THROWS if overlays overlap each other or enter the caption zone (`y + h > 872`); `outlined()` stroke+fill text; `drawClock` style overlays; `wrap()` + `captions()` (bold 56px, centered, bottom, outlined).
8. **frame composer** — `renderFrame(ctx,t)`: fill base → shot switch → draw order: sky → far props → ground → FAR fog (FOGB) → station/props → character → smoke/FX → NEAR fog (FOGF) → wind streaks → NEAREST fog (FOGX) → vignette → overlays (`RECTS.length=0` first!) → captions → fade in/out. Copy this ORDER.
9. **sound** — `stepTimes()` from GP phase crossings; `synth()`: per-sample bed loop (one-pole filtered noise: wind `lp+= (n-lp)*k`, sea, boiler roar, crackle), `burst(t0,dur,fn)` one-shots (guard `i0+k>=0`), event tones via harmonic stacks with `ramp` envelopes, ducking under caption LINES (×0.3), `tanh(x*1.3)` soft clip, normalize to 0.9. `writeWav` (44-byte header, 16-bit PCM mono 44.1 kHz).
10. **assets + CLI** — `writeAssets()`: `<name>_captions.srt`, `<name>_voiceover_cues.txt` (windows + fact-status notes), `<name>_mix_voice.sh` (sidechain-duck ffmpeg one-liner). CLI async IIFE: `still` (PNGs), `check` (render every 3rd frame → "layout guard: no overlaps"), `audio`, `assets`, `video` (spawn ffmpeg-static, `-f rawvideo -pix_fmt rgba -s 1920x1080 -r 30 -i -` + wav input, libx264 CRF 20 veryfast yuv420p + AAC, write with drain handling `if (!ff.stdin.write(RAW(canvas))) await once('drain')`).

## 3. Scaling to 12+ minutes (what actually changes)
- `DUR = 720` (or more). `T` gains ~24–36 shot boundaries; `LINES` ~40–60 captions. Keep caption `max` windows honest (≈ 2.5–5.5 s each) and leave breathing gaps for the sound design.
- Structure: 6–8 acts, one `T.s*` boundary per act; hold each shot 15–45 s; use a time-lapse trick for repetitive labor (fog.js's `tau()` compresses keeper-time ×2.2 — reuse the pattern for any montage).
- `GP`/`synth` scale linearly: GP ≈ 21.6k frames, audio Float32Array ≈ 32M samples (~127 MB) — both fine. Render time ≈ 25–35 min for 12 min of 1080p (56 s took ~2 min).
- If the master >100 MB: split with `-c copy` parts (§0). Never re-encode parts.
- Long-film pacing rules from the shipped episodes: cold-open hook ≤ 20 s; numbers/facts on screen as overlays while narration captions run; one dramatic set-piece per act; end with a twist/resolution beat → slow fade → 1 s black.
- If the film is narrated, follow §4 (voice) BEFORE fixing `DUR`/`T` — the picture must fit the voice, never the reverse.

## 4. Voice — Kokoro TTS narration (local, no API key, no quota)
- fog_2_5d.mp4 itself is SFX-only (captions + a `<name>_mix_voice.sh` for a human take). The 12-minute episodes (PRs #19–#23) are NARRATED with **Kokoro 82M** via `kokoro-js` — already installed at repo-root `node_modules/` together with `onnxruntime-node`. It runs fully offline/locally; the FIRST run only downloads the ONNX model `onnx-community/Kokoro-82M-v1.0-ONNX` (dtype `q8`) from Hugging Face into the node cache (needs network once, ~100 MB). Voice: `bm_george` (British male, the series narrator), `speed 0.95`, native SR 24000 → converted to 44.1 kHz mp3 with ffmpeg-static.
- How to produce it (copy `filmkit/shorts/polar-ep3/gen-voice-kokoro.js` UNCHANGED into your short's folder):
  1. Write `<narration>.json` — a JSON array of section strings, one per act/beat (see `polar-ep3/narration.json`). Write full spoken prose, numbers spelled out ("nineteen fourteen"), no stage directions.
  2. `node gen-voice-kokoro.js` → emits `voice_1.mp3 … voice_N.mp3`. Regenerate single segments: `node gen-voice-kokoro.js 3 4`. Skip existing: `KOKORO_RESUME=1`. Override voice/speed with `KOKORO_VOICE` / `KOKORO_SPEED` env vars. Long text is auto-chunked into ≤600-char sentence groups with 0.4 s gaps.
- RE-TIME the film from the real audio (copy the `polar-ep3/gen-story.js` pattern): ffprobe each `voice_N.mp3` (`require('@ffprobe-installer/ffprobe').path`, `-show_entries format=duration`), section span = LEAD 0.6 + dur + TAIL 0.5, GAP 1.1 s between sections, OUTRO 6.0 → this defines `DUR` and every `T` boundary; captions split into ≤95-char lines distributed across each section window proportionally to line length. Before the voice files exist the script estimates from a measured pace (0.0588 s/char) so you can layout first, then re-run once the real mp3s land.
- MUX (copy `polar-ep3/mux4.sh`): background bed `volume=0.55`, each `voice_N.mp3` → `aformat=sample_rates=44100,adelay=<ms>|<ms>` at `(section.t0 + 0.6) * 1000` ms, then `amix=inputs=N+1:duration=first:normalize=0`, `-c:v copy -c:a aac -b:a 192k`. For a single continuous human voice take instead, use the `<name>_mix_voice.sh` that fog.js generates (sidechaincompress ducking, weights 1 : 1.6).
- Voice QA: every `voice_N.mp3` > 20 KB and ffprobe duration is a sane number (≈ chars × 0.059 s); the muxed final's audio duration ≈ video duration; spot-listen one segment.

## 5. Verification chain (in this order, all mandatory)
1. `node --check <name>.js`
2. `node <name>.js check` → must print "layout guard: no overlaps" (this runs claim() on every 3rd frame).
3. `node <name>.js still deep <one t per shot>` → inspect each PNG with the image-analysis tool (composition, glitches, caption readability). Spot-check `flat` too.
4. `node <name>.js audio` → open `<name>_voiceover_cues.txt`, sanity-check windows; listen-check via ffprobe duration = DUR.
5. `node <name>.js video deep` → ffprobe: exact duration, 1920×1080 30 fps h264 yuv420p, aac mono.
6. If narrated: `node gen-voice-kokoro.js` → re-time (`gen-story` pattern, §4) → re-check layout guard (timings changed!) → `node <name>.js video deep` → mux voices → ffprobe the muxed file.
7. Commit code + mp4 (split if needed), push, draft PR (§0).

## 6. Kit rules that outrank everything (bug history — do not regress)
**Never rewrite `rig.js`** (canonical copy: `filmkit/shorts/lighthouse-demo/rig.js`; copy per short, never edit). Feet plant via IK — seated poses need correct `hipDrop`. Gait derives from position speed (walk 40–90 px/s, run 120–260; never faster). Torso lean ≤ ~0.25 rad while walking. Arrive, then pose (never move x during lie/sit/kneel poses). Use `-L` mirrored poses to face left. One accent colour per film, reserved. Every scene needs a story-purpose light source that flickers/dies on a beat. Keep the dark grade, vignette, grain. World scale 1.6 px/cm, 175 cm person = 280 px. Full spec: `filmkit/README.md`.
