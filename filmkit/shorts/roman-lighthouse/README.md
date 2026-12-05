# >>> START WITH `AGENT_GUIDE.md` (full step-by-step instructions). This README is the technical reference. <<<

# Roman Lighthouse Keeper — code-drawn short (full style kit)

This kit contains everything used to make the 58 s vertical short **"What did a Roman lighthouse keeper actually do all day?"**.
Goal of the kit: another agent can build a NEW video in **exactly this style, level of detail, camera movement and character movement**.

Everything is drawn by code, frame by frame. No AI image model, no video model, no stock footage.
Node + `@napi-rs/canvas` (Skia) -> raw RGBA piped into ffmpeg (H.264 + AAC). Sound is synthesised in JS (no samples).

## Files
| file | what it is |
|---|---|
| `lighthouse.js` | THE reference film: timeline, camera, scenery, tower, fire, keeper, diagram, captions, end card, sound, CLI. Start every new film by copying this file. |
| `rig.js` | The stickman rig (profile skeleton, IK legs, pose table, gait). **Do not rewrite or edit it.** Only call `poseAt`, `drawStick`, `gaitPhase`, `gaitPhAt`, `kfValSmooth`, `kfVal`, `clamp`, `mulberry32`. |
| `second.js` | Earlier film (car horror short) from the same engine. Use it only as a reference for interiors, mirrors, headlights, rain, a second character, shadow-figure rendering. |
| `sheet.py` | Contact-sheet helper (PIL): `cd out && python3 -I ../sheet.py sheet.png a.png b.png ...`. |
| `reference/` | The target look. **Open these first.** `target_2_5d_all_beats.png` (16 key frames), `target_2_5d_frames_from_final_mp4.png` (frames pulled from the finished video), `target_2d_flat_stills.png` (flat version). |

## Run
Requirements: Node 18+, `npm i @napi-rs/canvas`, ffmpeg on PATH, a bold TTF (DejaVu Sans Bold is auto-found; other paths are tried).

    node lighthouse.js still deep 3,12,30   # PNG stills (look at them BEFORE rendering)
    node lighthouse.js still flat 3,12,30
    node lighthouse.js audio                # sfx wav + SRT + cue sheet + voice-mix script  (also `assets`)
    node lighthouse.js video deep           # out/lighthouse_2_5d.mp4   (~1 min)
    node lighthouse.js video flat           # out/lighthouse_2d.mp4

Deliver BOTH versions every time: 2.5D (depth) and 2D (flat). They share all code; `DEEP` is the only switch.

---------------------------------------------------------------------------------------------------

# 1. THE STYLE IN ONE PARAGRAPH
Warm, bright, **daylight** storytelling (not dark, not pale, not a wireframe). A big gradient sky and sea that change colour with story time
(dawn -> blue day -> gold dusk -> night). The location is built to real proportions (a 57 m tower is really 9000 px tall next to a 280 px person), so the
camera can show scale honestly. The character is a **clothed, shaded person, 25–35% of frame height** in action shots (measured: 34% in the fog scene, about 22–26% in the vertical lighthouse short; never below 20%) (never a tiny bare stick),
with a real head (hair, eyes, brows, nose, mouth, blinking, gaze) and a tunic with trim and belt. Every object has fill + shading + an edge highlight +
surface texture + a contact shadow. Captions are large, bold, white with a thick black outline, bottom third, ~2 short lines.

## The detail rule (this is what the previous pale demo got wrong)
**No object is ever just an outline or an empty box.** Before an object ships it must have all of these:
1. **Base fill** in a believable colour (never white / paper / transparent).
2. **Light-to-shadow gradient** across it (2.5D) — lit side, mid, shadow side. In 2D: one flat tone, but still a different tone from its neighbours.
3. **Edge highlight** on the lit/top edge (ramp top lip #e6dab8, floor slab lip #e4d8b6, cornice highlight rgba(255,255,255,.10)).
4. **Surface texture marks** (brick courses, mortar joints, pebbles, wave rows, grain).
5. **A contact/cast shadow** where it meets another object (dark band under the ramp, dark ellipses on the ground).
6. **Contents / props** — containers are never empty (see chambers, basin, hands).
7. **One thing that moves** (clouds drift, waves sine, ship bobs, flame flickers, sparks rise, dust motes, subtle camera sway).
8. **The 30–50% rule**: at least a third of the frame is occupied by scenery, never empty background.

---------------------------------------------------------------------------------------------------

# 2. WORLD, SCALE, LAYERS
- Canvas 1080x1920, 30 fps. World units are pixels at **1.6 px per cm** (175 cm person = 280 px). `GY=1000` is ground; platform `PLAT = GY - 9000` (=56 m).
- `layer(cam, p)` converts world -> screen. `p = 1` is the action plane; `p < 1` is a far layer with slower parallax (2.5D). In flat mode `p` is forced to 1 (that and gradients/glow/shading are the only difference between 2D and 2.5D).
- `cam = {x, y, z}`: x,y = world point at screen centre, z = zoom. Always draw in this order:
  `drawBackdrop` (sky, stars, sun, clouds, far coast, sea, ships) -> `drawLand` -> `drawTower` -> `drawRamp` -> `drawSummitBack` -> `drawKeeper` -> `tint` -> fire + fire light -> `dust` -> overlays -> cut flash -> vignette -> captions -> end card.
- Horizon follows altitude: `eyeY(t)`. As the camera climbs the horizon drops/rises so the sea feels far below.

# 3. CAMERA MOVEMENT (exact — copy this vocabulary)
`camAt(t)` returns one move per beat. The move names are what to reuse in other stories:
| time | move | numbers |
|---|---|---|
| 0–3.4 | **Follow shot, tracking right**, camera 220 px ahead of the walker | z 1.15, y = GY-339 |
| 3.4–9.4 | **Big reveal pull-back + crane up** (smoothstep, zoom interpolated geometrically so it feels even) | z 1.15 -> 0.2; y GY-339 -> GY-4400; x -> 0. Text "TOWER OF HERCULES" appears; a **dimension line "≈ 57 m"** and a tiny **"you: 1.75 m"** figure for scale |
| 9.4–10.6 | Hold on the full tower | z 0.2 |
| 10.6–19.3 | **Close follow up the ramp**, camera leads the walker by 170 px and sits 110 px above him | z 1.45; x = keeper.x+170, y = keeper.y-110 |
| 19.3–24.0 | **Time-lapse climb**: camera locked wide, keeper "orbits" the tower 5 times, ghost trails, a whoosh each time he crosses the front | z 0.5 fixed, y rises 450 px per face |
| 24.0–28.2 | **Cutaway diagram** (full-screen, not a world shot) | see §7 |
| 28.2–45.6 | **Slow push-in at the summit** | z 1.22 -> 1.4, x 40 -> 120, y = PLAT-390/z (keeps the platform at the same screen height) |
| 45.6–49.0 | **Pull-back to wide** (geometric zoom + crane down) | z 1.4 -> 0.2 |
| 49.0–58 | Slow drift | z 0.2 -> 0.235 |
Plus, 2.5D only: **handheld sway** `cam.x += 3 sin(0.7t)`, `cam.y += 2.5 sin(1.1t+1)`. Plus a **cream flash** (50% -> 0 over 0.1 s) at each hard cut (10.6, 19.3, 24.0, 28.2). Plus a radial **vignette** (darker in 2.5D).
Rules: never cut without a move; never move without a reason (follow, reveal scale, push toward emotion, pull away to end). A hold is allowed only when something still moves (flame, waves, clouds).

# 4. CHARACTER MOVEMENT (exact)
- Figures are drawn by `drawPerson(ctx, L, {x, y, pose, face, o, t, speed, vx, gaitPh, ...})` where (x,y) is the baseline **in world px**. The rig is a profile skeleton with a flat floor line; sloped ground is faked by moving `y` along the slope while the figure walks (ramp slope = 450 px per 1800 px).
- **Walking is driven by the path, never by a canned loop**: `kgait` samples the path `[t, x]` and `[t, y]`; `gaitPhase()` integrates distance into a gait phase; `keeperMove(t)` returns `{speed, vx, gaitPh}`. Foot plant, leg IK and **footstep sounds all come from the same gait phase**, so feet never slide and steps are in sync with audio (`stepTimes()`).
- **Pose = base pose name + overrides, interpolated by smoothstep keyframes** (`SUM_KFS` -> `poseAt(KFS, t)`). Override keys are degrees: `Ls/Le` left shoulder/elbow, `Rs/Re` right shoulder/elbow, `lean` radians. Example: `CARRY = {Ls:40, Le:48, Rs:42, Re:48}` holds both arms forward to carry logs.
- Poses used from the rig table: `walk`, `walkL` (walk facing left), `run` (used in the time-lapse), `stand`, `pick` (bend to put wood down), `sitFloor`, `reachR` (arm up to light the fire). Other poses exist in `rig.js` (idle, kneel, press, lever, strike, pound, write, shock, cower, hands…).
- **Keeper timeline**: 0–4.2 walks with logs along the shore; 4.2–10.6 stands still while the camera reveals the tower; 10.6–19.3 walks up the first ramp (lean 0.1, carrying); 19.3–24 time-lapse (`run`, ghost copies at -80/-160 px with alpha .32/.18); 24–28.2 hidden by diagram; 28.2–29.2 walks to the basin carrying logs; 29.7–30.7 `pick` (logs leave his hands at 29.9, appear stacked in the basin from 30.0); 31.7–33.4 `walkL` away; 34.4–37.0 `sitFloor`, head pitched, gaze up at the horizon; 37.7–38.4 stands, walks back; 38.2–40.4 holds a **torch prop** (stick + small flame) and reaches (`reachR`) to light the fire; 41–45 stands in the firelight, small smile (`smile` 0.35), then stays further left so the flame never covers his head.
- **Object props are drawn from the hand points that `drawPerson` returns** (`handL`, `handR`, `head`, `hip`): logs = 5 rods with pale cut-end discs between the hands; torch = line from `handR`.
- **Face** (`keeperFace(t)`): `psi` head yaw (0 = profile right, 1 = frontal, 2 = profile left), `pitch`, `gx/gy` gaze, `blink` (scheduled in `BLINKS`, 0.17 s each), `smile`, `fear`. Head is drawn by `drawHead` (skin disc with radial gradient, hair dome + fringe, eyes with white + pupil + brow, nose profile, mouth curve). **Heads are never floating — they sit on the neck.**
- **Clothing** = `dressed()` Proxy over the rig. It recolours limbs by line width (torso 8.5s, legs 7s, back arm 6.5s, front arm 6s, s = h/300), draws 3-pass shading in 2.5D (dark edge, body, light core), and adds `drawSkirt()` — a tunic trapezoid with hem trim (#8a3b2c) and belt (#5a2f22). Palette `KEEP` = skin #d8b08a, tunic #dccca4, pants #cfa57d, hair #3a2a20, shoes #5b3d27.

# 5. SCENERY DETAIL — EXACT RECIPES (what "detailed" means here)
**Sky** — keyframed gradient `SKYK` (top colour, bottom colour per time: dawn peach -> blue day -> gold dusk -> navy -> near-black). 90 stars fade in at night and twinkle. **Sun** travels an arc (x 14% -> 86% of width over 43 s), radius 58, colour warms as it lowers, radial glow (2.5D). **Clouds** 7 of them, each 3 overlapping ellipses, drift at slightly different speeds, tinted from the sky colour, fade at night.
**Far coast** — one ridge polyline from two summed sines, colour = sky mixed with blue-grey (atmospheric perspective), tiny parallax with camera.
**Sea** — vertical gradient; **18 wave rows** whose spacing grows toward the viewer (`y = hy + 8 + r²·3.1 + r·6`), each a sine polyline animated over time, white at 13% alpha; **sun glitter columns** (26 additive bars widening toward the viewer) while the sun is up.
**Ships** — hull (dark brown with a rim), mast, curved sail (cream), red stripe, bobbing with a sine; one distant ship by day, a closer lit ship after dusk.
**Ground** — gradient earth with a green grass lip and 40 dark pebble ellipses (2.5D).
**Tower** — three tiers (half-widths 900/750/600, 3200 px tall each), horizontal gradient (#dccda4 -> #bfae86 -> #8c7c5e), **brick courses every 60 px with staggered 100 px bricks** (only when zoomed in enough, so it is never a mush), **cornice band** (#7a6a4c) with a highlight line at each tier break, **arched windows** (86x170, near-black #17120d) in a rhythm per tier, a big **arched door** at the base, a **plinth**.
**Ramp** — each face: a sloped top ribbon (#a89870) with a bright **top lip** (#e6dab8, 7 px), a darker side face, a **soft shadow band** cast on the wall below it (rgba(40,30,18,.28)), a thin dark underline. It fades out 49–51.4 s to show "the ramp is gone".
**Summit platform** — floor slab (#c2b28b) with highlight lip, rear wall with **merlons** (battlements) and brick lines, **fire basin on a pedestal** (pedestal rect, flared bowl trapezoid, rim bar), logs in the basin = 4 rods with pale cut-end discs.
**Fire** — three nested teardrop flames (red-orange / orange / pale yellow) drawn additively with independent flicker (sin at 11, 23 and 9 rad/s), two side tongues, **18 rising sparks** with sway and fade, plus a **light pool** around it that lights the wall and sky (`fireLight`) and a warm **tint** on the whole frame at dusk. In 2D: three flat teardrops, no sparks, a flat disc of light.
**Colour grading** — `tint()`: warm dawn wash 0–9 s, orange dusk wash 34–46 s, blue-black night wash up to 50% after 40 s. 18 floating dust motes (2.5D only). Vignette.

# 6. WHAT A DETAILED CONTAINER LOOKS LIKE (the chamber diagram, 24.0–28.2 s)
This is the case where a weaker build "just draws empty lines". Do NOT do that. Each floor is a labelled cross-section:
- 3 floors stacked like a pyramid, widths 880 / 740 / 600 px, each 300 px tall, centred, 60 px rise-in, staggered fade (floor k fades in at 0.3+0.8k s, 0.6 s long). Title "3 LEVELS · 4 CHAMBERS EACH" in outlined bold 58 px.
- Frame = 14 px stone border (#c3b38c) around an interior fill (#262b42). Four chambers per floor separated by 14 px wall segments **with doorways cut in them** (wall only the top 30% and bottom 34%).
- **Every chamber has a prop** (pattern `(floor + chamber) % 3`):
  - **crate**: 72x56 rectangle #7b5a3a, 4 px dark outline #4a3622, diagonal plank line;
  - **amphora (pot)**: ellipse body 26x38 #b4623a, neck rectangle 16x26, rim ellipse 14x6;
  - **bread/grain loaf**: ellipse 54x22 #9a8559 with a centre score line #6d5b38.
- Soft glow of the lamp room behind (2.5D radial gradient).
- IMPORTANT honesty rule: the real chamber contents are unknown (sources say supplies or keepers' quarters "may" have been there). The picture is a **generic schematic**, and the captions say "Supplies, maybe. Or the keepers."

# 7. TEXT, CAPTIONS, SOURCES
- Narration captions (`LINES` table: start, max duration, text): bold 66 px, white, 15 px black outline, wrapped to 900 px, vertically anchored around y = 1700, fade 0.12 in / 0.18 out. A line may have `hot:1` (orange #ffb86a) or `card:1` (shown on the end card).
- Overlays: title 50 px + sub 34 px at top; dimension line with end ticks; tiny human figure for scale.
- End card (54.6+): near-black, glowing flame, "Follow for more / forgotten jobs." (white + orange), then the **sources line** and the **"routine is a reconstruction" disclaimer** in 32/30 px.
- **Never state a guess as a fact on screen.** Use "likely", "maybe", "No one recorded…" and add a sources line.

# 8. SOUND (procedural, in `synth()`)
Mono 44.1 kHz. Sea swell (low-passed noise with slow LFOs) + hiss, wind that rises, a soft chord pad, gull calls (pitched sine glides), footsteps from `stepTimes()` (noise thump + 95 Hz body), cloth/whoosh at cuts, one whoosh per time-lapse pass + a rising whistle, small bell/ring tones at diagram reveals, log clonks, an **ignition whoosh + fire crackle bed** that follows the same flame intensity `FI(t)`, ship creaks, final chord. Master = `tanh` soft-clip, peak normalise to 0.9, **30% duck under each narration line**. Mean level about -22 dB, peak about -1 dB.

# 9. VOICE
There is no TTS. `node lighthouse.js audio` writes the cue sheet, an SRT and `lighthouse_mix_voice.sh`.
Record the lines (or use ElevenLabs etc.), then: `sh out/lighthouse_mix_voice.sh out/lighthouse_2d.mp4 my_voice.wav out/final.mp4`. If the narration length differs, change `LINES`/`T`, not the voice.

---------------------------------------------------------------------------------------------------

# 10. HOW TO BUILD A NEW VIDEO IN THIS STYLE (checklist for the agent)
1. Write the script as a `LINES` table with exact start times and max durations (3–4 s per caption, ≤ 12 words per line). Hook in the first 2 s.
2. Define a timeline table `T` of beats. Choose ONE camera move per beat from §3 and write them in a `camAt(t)` function.
3. Decide the location in real units. Build a scenery set with the §5 recipes (backdrop, ground, main structure, one hero prop). Reuse `drawBackdrop`, `drawLand`, `layer`, `skyAt`, `tint`, `dust`, `drawFire`.
4. Write the character path (`x(t)`, `y(t)`), then derive gait with `kgait`/`gaitPhase`. Add pose keyframes (`poseAt`) and face (`keeperFace`). Make props follow `handL/handR/head`.
5. Run `still` for each beat in BOTH modes, contact-sheet them (`sheet.py`) and check the detail rule in §1 and these failure modes: figure cut off by the frame edge, head floating off the neck, flame covering a face, caption over a bright area with no outline, an empty container, a hidden character (use a faint ghost), a claim on screen that sources do not support.
6. `audio`, then `video deep` and `video flat` (run them in parallel in the background and poll). Pull frames out of the finished mp4 (not just stills) and check audio levels with `ffmpeg -af volumedetect`.
7. Deliver: both mp4s, SRT, cue sheet, SFX wav, mix script.

## Adapting to other formats
- **16:9 long-form** (e.g. a 9–14 min documentary): change `W,H` to 1920x1080, scale caption sizes ~0.6, keep world scale 1.6 px/cm. Each scene is a copy of `renderFrame` with its own `camAt`. Keep the same sky/sea/lighting functions; for interiors copy `drawInterior/drawShell` from `second.js`.
- **Different character**: new palette object (`KEEP`-style: skin, shirt, pants, hair, shoe, trim, belt; `skirt:1` for a tunic, `cap:'#hex'` for a hat, `hood` for a hoodie). Everything else is shared.
- **Different place**: new `drawTower`-style function. Keep: gradient fill, texture marks, highlight edge, contact shadow, dark openings, one moving element.

## Rules
- `rig.js` stays untouched. No video/image generation models for figures. Add poses only by copying the numbers of a similar pose in `rig.js`'s pose table.
- If you swap to skia-canvas, frame buffer access differs (`canvas.data()` is napi-rs only).
- Verify historical or technical facts before putting them on screen, and hedge what is a reconstruction.

## Paste-ready brief for another agent
"Using the kit in this folder, build a new <N> s <vertical|16:9> short called <TITLE> in exactly the style of `lighthouse.js` (see `reference/*.png` for the target look). Keep `rig.js` untouched. Write the script as a LINES table with exact times; define a T timeline and a camAt(t) built from the camera vocabulary in README §3 (follow, reveal pull-back with scale line, close follow, time-lapse, cutaway, slow push-in, pull-back, drift). Follow the detail rule in README §1 and the recipes in §5–6: nothing may be an empty outline — every object needs fill, shading, edge highlight, texture, contact shadow, contents and one moving element. Character: clothed, shaded, 25–35% of frame height, path-driven gait, keyframed poses, props attached to hand points, real head with blink and gaze. Give me a 2.5D render and a flat 2D render, SFX synthesised in JS, burned-in captions, SRT, cue sheet and a voice-mix script. Check stills at every beat in both modes, then check frames from the finished mp4 and the audio level before delivering. Hedge uncertain facts on screen and add a sources line."

---------------------------------------------------------------------------------------------------

# 11. EXAMPLE: 16:9 long-form scene in this style — `fog.js` (56 s, 1920x1080)
`node fog.js still deep|flat 3,12,30` · `node fog.js check` (runs the layout guard over the whole timeline) · `node fog.js audio` · `node fog.js video deep|flat`.
Reference frames: `reference/fog_16x9_frames_from_final_mp4.png`. It is the Point Reyes fog-signal sequence in six shots, ONE idea per shot:
1. fog swallows the lighthouse beam (tower fades with `globalAlpha = 1 - 0.78*fogDensity`; beam alpha follows visibility)
2. keeper walks in and pulls the lever; the steam horn blasts (concentric sound rings)
3. boiler-room cutaway: shovel cycle (pick -> carry -> strike -> walkL back) driven by one path + keyframed pose table; coal thrown into firebox with sparks; time-lapse x2.2 with ghost copies, a 24-hour dial and a counting total
4. wind: streaks, flag, grass bending, fog flowing, keeper leans, a gust whiteout, then a hands-and-knees crawl
5. 2:00 A.M.: south siren sputters and jams (steam, shudder, silence)
6. keeper pulls the lever; the other siren blasts
Things worth copying: `fogLayer()` (rows of soft radial-gradient blobs at different parallax/speed), `drawStation()` (a building with cladding, stone foundation, lit windows with glow, open door with furnace light, roof, chimney with smoke, flag, lever, wheelbarrow), `drawInterior()` (planked wall, hanging lantern, riveted boiler, brick firebox, gauge, valve with steam, coal bunker + spilled coal), `drawCrawler()` (a custom figure for a pose the rig cannot do — the rig's gait switches off at large lean).
## Layout guard (use it in every film)
`claim(name,x,y,w,h,t)` records each text/clock rectangle per frame and THROWS if two overlap or if a label enters the caption zone (y > 872). `node fog.js check` renders the whole timeline and fails on the first collision. This is what stops "text on top of text".
## Pitfalls this build hit (so the next agent doesn't)
- Gait is switched off for lean > ~0.5 rad, so crawling needs a custom drawing (or a new pose), not a bigger lean.
- Facing changes through the pose name (`walk` vs `walkL`) and head yaw `psi`; a loop that walks back must use `walkL`.
- Props that depend on hands (shovel) must be drawn from the returned `handL/handR` and NOT on ghost copies.
- Put a visible pile where a tool dips, or the tool digs into the floor.
- Check facts before animating them: the NPS log says the south siren "got bunged up" (jammed) and the keeper changed off to the other one — not a broken cog, and not "north to south".
