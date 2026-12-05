# AGENT GUIDE — how to build videos in THIS exact style (read all of it before writing any code)

You are given a kit: `fog.js` (16:9 reference film), `lighthouse.js` (vertical reference film), `second.js` (older horror short), `rig.js` (stick-figure rig), `README.md` (technical reference), `reference/*.png` (the target look).
Your job is to produce new videos that look like the reference frames — not "similar", **the same**: same lighting, same detail, same camera, same character, same text.

---------------------------------------------------------------------------------------------------
## 0. READ THIS FIRST — why earlier attempts looked wrong

Earlier outputs from this kit came out pale, flat, empty and amateurish (outline-only buildings, a tiny bare figure, a paper-coloured background, flat grey ovals for fog, text boxes overlapping each other). The causes were:

1. **The kit was treated as inspiration instead of code to copy.** A new renderer was written from scratch with simple rectangles and circles. That always produces the pale look. **Do not write a new renderer. Copy `fog.js` (16:9) or `lighthouse.js` (vertical), delete the story-specific parts, keep every helper, and build your scenes with the helpers.**
2. **A research document with a conflicting "visual style" section was followed instead of this guide.** If any other document tells you to use a paper palette (`#F1E8D8` etc.), "flat 2D", "no gradients", "static paper grain", "5–6 px stroke lines", or a "Blender-style" look — **IGNORE that section. This guide wins on all visuals.** (Content, facts and script from the document are still used.)
3. **Nobody looked at the frames.** Render a still, look at it, compare it with `reference/`, fix it. Never render a video you have not looked at in still form.
4. **Text was placed without a layout rule**, so numbers, clocks and captions overlapped. The kit has a layout guard (`claim()` in `fog.js`) that throws an error on any overlap. Use it.

If you are about to do something that is not in the kit (a new object, a new pose), copy the closest existing function and modify it. Never start from a blank function with a single `fillRect`.


---------------------------------------------------------------------------------------------------
## 0b. A REAL FAILED ATTEMPT (contact sheets "LIGHTHOUSE KEEPER 20 shots" and "POLAR CREW 23 shots") — WHAT WAS WRONG, MEASURABLE

If your output looks like the following, it is WRONG and you must stop and rebuild using the kit's functions:

| what the failed sheets show | rule that forbids it | what the target does |
|---|---|---|
| Figure is a **bare beige stick** with no clothes, no face, about 5–10% of frame height | §7: figure 25–35% of frame height (never < 20% in action shots), always `drawPerson` (dressed + `drawHead`) | Yellow oilskin coat, navy cap, eyes/brows/mouth, 34% of frame height |
| Tower is a **thin pole with a spiral line**; ships are line-drawn rigging; ice is an empty white band | §5 detail rule: fill + gradient + highlight + texture + shadow + contents + motion | Stone/wood textured building, shingled roof, windows with glow, horns, flag, wheelbarrow of coal |
| **Pale, empty frames**: 60–70% of the picture is plain sky/ice gradient | §10 Q13: at least one third of the frame is scenery with detail; foreground + midground + background | Layered coast, sea rows, moon glitter, foreground grass, fog blobs in front of and behind the figure |
| **Captions are 40–55 words, 4–5 lines**, covering the action | §6: max ~12 words per caption, max 2 lines, 54 px, bottom zone only; split long sentences into several `LINES` cues | One short bold line at a time under the ground line |
| **Labels are tiny (≈10–14 px)** in the corner ("FIRST LIGHT — READ THE SKY…") | §6: number overlays 116–140 px orange, label 42–48 px, one at a time via `label()` | One big number + one label, top-left slot |
| **Caption drawn over bright snow in grey/translucent text** (unreadable) | §6: white, bold, 13 px black outline, always | Always white with a heavy outline |
| Figure is **behind or under the caption text** | §7 ground-line trick: ground at y≈860, caption zone below y 872 | Feet on the ground line, caption underneath |
| Fire is a flat orange polygon | §6 `drawFire` (3 nested teardrops, flicker, sparks, additive glow) | Layered flame with glow on the ground and person |
| Dark diagram box with tiny text | §5 chamber example: contents in every room | Crates, amphorae, loaves in every chamber |
| Stick figures drawn as outlines for the "final muster" | no outline-only drawing, ever | Clothed, shaded figures |

How to avoid repeating this: **every shot is produced by calling kit functions** (`drawSky`, `fogLayer`, `drawGround`, `drawStation`/your copy of it, `drawPerson`, `drawFire`, `glow`, `label`, `captions`). If you find yourself writing `ctx.fillRect` / `ctx.arc` for a main object, copy an existing function instead. After each scene, **view the contact sheet and compare it side by side with `reference/`**. If your sheet is paler, emptier or has smaller figures than `reference/`, it fails — fix before continuing.

Also: a 12-minute film at the failed density (40-word captions) means the script is being **read at the viewer**, not shown. In the target style the picture carries the story: about 2.3–2.7 words per second spoken, captions chopped into 3–5 s cues of at most 12 words, and a new camera move or visual beat every 8–20 s.

---------------------------------------------------------------------------------------------------
## 1. INSTALL AND CHECK (5 minutes)

Requirements:
- **Node.js 18+** — check: `node -v`
- **ffmpeg + ffprobe on PATH** — check: `ffmpeg -version`
- **@napi-rs/canvas** (Skia) — `npm i @napi-rs/canvas` in the project folder (the code also tries `/opt/npm-tools/node_modules/@napi-rs/canvas`)
- **A bold TTF font**. Linux: `apt install fonts-dejavu-core` (DejaVu Sans Bold is auto-found). Windows: Arial Bold is auto-found. macOS: Arial Bold is auto-found. Without a font, text falls back to a default and looks different.
- Optional: **Python 3 + Pillow** (`pip install pillow`) for `sheet.py` contact sheets.
- Do NOT install or use any image/video generation model, Blender, After Effects, or stock footage. Everything is drawn by code, frame by frame.

Smoke test (must work before you change anything):

    node fog.js still deep 12,30,46        # writes out/fog_deep_12.png ... open them, they must match reference/
    node fog.js still flat 12,30,46
    node fog.js check                      # layout guard: prints "layout guard: no overlaps"
    node fog.js audio && node fog.js video deep   # ~1 min -> out/fog_2_5d.mp4 (56 s, 1920x1080)

If your stills do not look like `reference/fog_16x9_frames_from_final_mp4.png`, stop and fix the setup (usually fonts or a wrong file). Do not continue with a broken base.

Folder layout: `fog.js`, `rig.js` (same folder), `out/` is created automatically.

---------------------------------------------------------------------------------------------------
## 2. HOW THE ENGINE WORKS (the mental model)

- A film is **one function `renderFrame(ctx, t)`** that draws the whole picture for time `t` seconds. There is no timeline software: every frame is computed from `t`. Frames are piped as raw RGBA into ffmpeg together with a procedural WAV.
- Everything is **deterministic** (no `Math.random`; use `hash(n)` and `mulberry32(seed)`), so stills equal video frames.
- **World coordinates are pixels at 1.6 px per cm.** A 175 cm person = 280 px at zoom 1. Zoom `z` makes the person `280*z` px tall on screen. The ground is y = 0, up is negative y.
- **Camera** `cam = {x, y, z}`: x,y = world point at screen centre, z = zoom. `layer(cam, p)` converts world -> screen: `L.sx(wx)`, `L.sy(wy)`, `L.zl`. In `fog.js` layers use horizontal parallax only (`p < 1` = far layer, slower). In **flat mode `p` is forced to 1**.
- **Two versions from the same code:** `deep` (2.5D: gradients, glow, shading, parallax, sparks, dust) and `flat` (2D: flat colours, no glow). Switch is the constant `DEEP`. Always deliver both.
- **Characters**: the stickman rig in `rig.js` (profile skeleton, IK legs, pose table, gait) is **never edited**. It is wrapped by `dressed()` (a Proxy that recolours limbs by line width into clothes) and `drawHead()` (custom head with hair/cap, eyes, brows, nose, mouth, blinking, gaze, yaw). `drawPerson()` draws a person and returns world-space `head, hip, neck, handL, handR` points for attaching props.
- **Sound** is synthesised in JS (`synth()`): noise beds, harmonic stacks, bursts, filtered noise, ducking under narration, `tanh` soft-clip, normalise to 0.9.
- **No voice.** There is no TTS. The kit writes a cue sheet, SRT and a mix script; the human records or generates the voice.

---------------------------------------------------------------------------------------------------
## 3. WHAT TO THINK THROUGH BEFORE WRITING ANY CODE (write this down first)

Produce a short written plan and keep it in the project (`PLAN.md`). It must contain:

1. **Format.** 16:9 (1920x1080) long-form scene or 9:16 (1080x1920) short. Start from `fog.js` for 16:9, `lighthouse.js` for 9:16.
2. **Script as a `LINES` table**: `{t: start seconds, max: window seconds, txt}`. Rules: 3–5 s per caption, at most about 12 words per caption line, first caption within 0.5 s, the hook in the first 2 s. Split long sentences into two cues. Narration speed is about 2.3–2.7 words per second.
3. **Facts.** Every number or claim shown on screen needs a source you opened. Mark unverified ones. If a source contradicts the script, follow the source and say so (example: the NPS keeper's log says the south siren "got bunged up" (jammed), not "broken cog"). Hedge reconstructions on screen ("likely", "maybe") and add a sources line at the end.
4. **Shot list.** A table: shot number, start–end time, **ONE idea**, location, camera move, character action, on-screen text, sound. **One idea per shot** — never show several numbers/labels together. A 90 s section is typically 5–7 shots of 8–20 s each.
5. **Time of day / colour script.** Choose sky, fog and light colours per shot (see §6). Night = navy + warm window light + cool moon. Day = blue sky + gold sun.
6. **Camera vocabulary per shot** (see §8). Never cut without a move; never move without a reason.
7. **Set pieces and props.** For each location list: structure, materials, openings, light sources, what moves. Every object must satisfy the detail rule (§5).
8. **Character plan.** Path x(t), pose keyframes, props attached to hands, face (yaw/pitch/blink/gaze), clothing palette. If the rig cannot do a pose (crawling, lying), plan a custom drawn figure (see `drawCrawler`).
9. **Layout plan.** Reserve zones: top-left slot for numbers/labels, bottom caption zone (16:9: y > 872; 9:16: below y ≈ 1500), centre for action. Plan which text appears when so that two texts never overlap in time.
10. **Sound plan.** Bed (sea/wind/room/drone), spot effects tied to events (steps from gait, lever clunk, blast, throw, jam), ducking under captions.

---------------------------------------------------------------------------------------------------
## 4. STEP-BY-STEP BUILD PROCEDURE

1. `cp fog.js myscene.js` (or `lighthouse.js` for 9:16). Change `OUT` file name prefixes (`fog_` -> `myscene_`) and `DUR`.
2. **Split for long-form** (recommended for anything over ~60 s): move helpers into `common.js` (utilities, people block, fog, glow, text/claim, captions, audio helpers) and keep one file per scene (`scene01.js`…) that exports `{DUR, LINES, camAt, render(ctx,t), audio(buf,t0)}`. A small `render.js` calls scenes at `t - sceneStart` and mixes audio at the same offsets. Do this by cutting `fog.js` into pieces; do not rewrite the pieces.
3. Replace `LINES`, `T` (shot boundaries), `shotAt`, and `camAt(t)` with your plan.
4. Build scenery with the recipes in §6, **copying existing functions**: `drawSky`, `fogLayer`, `drawGround`, `drawStation` (building), `drawInterior` (room), `drawTower`, `drawBeam`, `drawFire`, `drawSmoke`, `glow`, `windStreaks`. Rename and modify.
5. Character: define `kpos(t)` (path), `keeperPose(t)` (pose keyframes with `poseAt`), `keeperFace(t)`, palette object (`KEEP`), props drawn from `drawPerson`'s returned hand points. Gait comes from the path speed (`kspeed` + `GP`), never from a canned loop.
6. Text: only through `label()`, which calls `claim()`. Numbers appear in the top-left slot, captions at the bottom.
7. **Still loop (mandatory):**
   - render stills for every shot at start, middle and end: `node myscene.js still deep t1,t2,...` and `... flat ...`;
   - make a contact sheet (`python3 sheet.py sheet.png a.png b.png ...` from inside `out/`) and **look at it**;
   - compare with `reference/`; answer the 14 questions in §10 for each frame; fix and repeat until all are YES.
8. `node myscene.js check` — the layout guard must pass over the whole timeline.
9. `node myscene.js audio` — writes `*_sfx.wav`, `*.srt`, `*_voiceover_cues.txt`, `*_mix_voice.sh`. Check levels: `ffmpeg -i x.wav -af volumedetect -f null -` should give mean about -22 dB, max about -1 dB.
10. Render both versions in the background and poll: `node myscene.js video deep &` and `node myscene.js video flat &` (about 1 minute per 56 s of video each).
11. **Verify from the finished mp4, not only from stills:** `ffmpeg -ss 10 -i out/x_2_5d.mp4 -frames:v 1 f.png` for several times; check duration/codec with `ffprobe`; check audio with `volumedetect`.
12. Deliver: both mp4s, SRT, cue sheet, SFX wav, mix script, and a short note listing (a) no voice was generated, (b) which facts are unverified or reconstructed.

---------------------------------------------------------------------------------------------------
## 5. THE DETAIL RULE (this is the heart of the style)

**No object is ever an outline or an empty box.** Every object must have ALL of:
1. a **base fill** in a believable colour (never white, never paper, never transparent);
2. a **light-to-shadow gradient** across it in 2.5D (flat mode: one tone, different from neighbours);
3. an **edge highlight** on the lit edge (a 2–4 px lighter line);
4. **surface texture** (brick courses, plank seams, rivets, shingle lines, pebbles, wave rows);
5. a **contact or cast shadow** where it meets another object or the ground;
6. **contents** (containers are never empty: a bin has coal, a chamber has crates/pots/loaves, a basin has logs, a wheelbarrow has coal);
7. **something that moves** (smoke, steam, flame flicker, fog drift, waves, cloth sway, flag, dust motes, ship bob);
8. **light interaction** (windows glow and cast an additive pool; a furnace lights the floor).

Examples already in the code you must imitate:
- **Building** (`drawStation`): stone foundation with joints, wood cladding with plank seams and a highlight line under each seam, corner boards, open doorway with a warm gradient interior and two door leaves, stone steps, lit windows with mullions, sill and glow, eaves shadow, shingled roof with ridge highlight and gutter, brick chimney with smoke, brass horns with riveted housings and sound rings, flag on a pole that streams with the wind, a lever on the wall, a wheelbarrow of coal with a wheel and a shadow.
- **Boiler room** (`drawInterior`): planked wall with seams, ceiling beam, a window showing drifting fog, hanging lantern with glow, coal bunker with a heap of individual lumps and a spill on the floor, riveted steel boiler with highlight band, brick firebox with an open door and three flames over an ember gradient, pressure gauge with a shaking needle, valve with steam, floor planks and spilled coal.
- **Chamber diagram** (`lighthouse.js`, `drawDiagram`): stone frame, dark interior, dividers with doorways, and in every chamber a crate (planks + diagonal), an amphora (body, neck, rim) or a loaf (ellipse + score line). Never draw empty rectangles.

---------------------------------------------------------------------------------------------------
## 6. LOOK RECIPES (colours and numbers to copy)

### Overall grade
- Never a white or cream background. Every frame has a **gradient sky or wall**, a **ground/floor plane**, a **hero structure**, and **at least one light source**.
- Add a cool tint over night shots (`rgba(8,14,34,0.2)`), a vignette (`rgba(4,6,14,0.5)` deep / 0.28 flat) and a short cool flash on every hard cut (`rgba(210,225,245,0.38)` fading over 0.12 s). 2.5D only: 20 drifting additive dust motes and camera sway (`x += 3 sin(0.7t)`, `y += 2.5 sin(1.1t+1)`).

### Sky, sea, ground (night/fog set; see `drawSky`, `drawGround`)
- Sky: `#060b1b` -> `#17233d` -> `#2d4466` (towards the horizon, lerped toward `#4a5d7a` with fog density). 70 stars that fade with fog. Moon: disc r 54 `#e8eefc`, three faint craters, radial glow.
- Far coast: dark ridge `#1a2538`, from two summed sines. Sea: `#26405e` -> `#09111f`, 14 wave rows `rgba(190,210,240,0.10)` with spacing growing toward the viewer, moon glitter bars (additive).
- Ground: `#46553d` -> `#2c3a2c` -> `#0e130f`; grass lip `#5c6f4a`; a pale dirt path strip; 90 grass tufts that bend with the wind; dark pebble ellipses.
- Day set (see `lighthouse.js` `SKYK`): dawn `[43,47,94]->[244,165,106]`, day `[60,132,216]->[207,231,248]`, dusk `[47,60,120]->[242,139,76]`, night `[11,17,48]->[61,44,92]`. Clouds are 3 overlapping ellipses each, drifting at slightly different speeds.

### Fog (`fogLayer`) — the most copied failure
Fog is **rows of large radial-gradient blobs** (alpha 0 at edge, 0.5x in the middle, full at centre), each an ellipse with squash 0.18–0.24, drifting horizontally at different speeds, at 3 depths: far (alpha .8), mid (.85), foreground low fog around the feet (.6), and a thin very-near layer (.36). Density follows `fogD(t)`; wind adds speed. **Never flat grey ovals** (flat mode uses translucent ovals only because it has no gradients). The lighthouse tower fades into fog with `globalAlpha = 1 - 0.78*fogD`.

### Light
- `glow(ctx,x,y,r,rgb,a)`: additive radial gradient. Windows: `255,200,110` radius ~230, alpha .34. Doorway: `255,150,70` radius 330. Furnace: `255,140,60` radius 480+240*I. Flames: three nested teardrops (red-orange, orange, pale yellow) drawn additively with independent sine flicker, 14 rising sparks.
- Smoke: 14 puffs per chimney, each a growing radial blob, drifting with the wind.
- Wind: 46 long thin streaks crossing the frame at 1700–3600 px/s, flag length grows with wind, grass bends, fog speed rises, the person leans and the coat hem shears (`KEEP.windSh`).

### Text (never plain, never small)
- **Narration captions**: bold DejaVu/Arial, **16:9: 54 px, 13 px black outline, 2 lines max, wrap at 1500 px, centred at y≈968**. **9:16: 66 px, 15 px outline, wrap 900, y≈1700**. White. Fade in 0.12 s, out 0.18 s. A "hot" line may be orange `#ffb86a`.
- **Number overlays** (top-left slot x=80): number **116–140 px bold, `#ff8a4c`, outline 0.16×size**; label under it 42–48 px `#dfe8f5`. Only one number block at a time. Use `label()` so `claim()` guards it.
- **Clock/dial**: dark navy disc with radial gradient, 24 ticks (big every 6), orange progress arc, white hand, "24 HOURS" label under it. Place it in its own slot (left) with the number to its right.
- End card: near-black, a glowing flame, call to action in white + orange, sources line (32 px) and a "reconstruction" disclaimer (30 px).

---------------------------------------------------------------------------------------------------
## 7. CHARACTER AND MOVEMENT (exact)

- **Size**: person height on screen = `280 × z` px. Targets (measured in the references): **fog scene 34% of frame height (z=1.3)**, vertical lighthouse short about 22–26%. In action shots use **25–35%**; wide establishing shots may go smaller (a tiny figure beside a huge tower is intentional); **never below 20% in an action shot**. Never a bare stick with no clothes.
- **Ground-line trick for 16:9:** put the ground at screen y ≈ 860 so the caption zone sits on the floor below the feet: `cam.y = -(860 - 540)/z`.
- **Clothes**: `KEEP` palette (skin, skinD, shirt, shirtD, pants, pantsD, hair, shoe, torsoW, legW, armW, `skirt:1` for a coat/tunic hem, `trim`, `belt`, `cap`). The yellow oilskin `#d7b244` + navy cap `#2d4678` pops against dark fog; the pale tunic `#dccca4` works in daylight. Pick a colour that contrasts with the background.
- **Walking is driven by the path.** Define `kpos(t)` (x, y), compute speed `kspeed`, build the gait phase `GP` once (`gaitPhAt(GP,t)`), pass `speed`, `vx` (signed), `gaitPh` to `drawPerson`. Feet never slide; footstep sounds are taken from the same phase (`stepTimes`).
- **Poses** = rig pose name + overrides, interpolated by `poseAt(KFS, t)` with keyframes `[time, 'poseName', {lean, Ls, Le, Rs, Re}]` (degrees; lean in radians). Poses used: `stand`, `walk`, `walkL` (walk facing left — the facing direction comes from the pose name and head yaw `psi`), `pick`, `strike`, `lever`, `kneel`, `sitFloor`, `reachR`, `run`. Others exist in `rig.js`.
- **Cycles** (shovelling): define one cycle of length `CP` with keyframes `[phase,pose]` and a path `XK3`; use `phase = tau(t) % CP`; speed-ups are made by changing `tau(t)` (time-lapse x2.2) and drawing 2 ghost copies at `t-0.12`, `t-0.24` with alpha .22/.12.
- **Props come from the returned hand points** (`handL`, `handR`): shovel = shaft through both hands + blade at the front + coal lumps while loaded (not on ghost copies). Thrown objects follow a parabola from the blade to the target with a spark spray and a flame flare.
- **Face**: `keeperFace(t)` returns `{psi, pitch, gx, gy, blink, fear, smile}`: yaw (0 profile right, 1 frontal, 2 profile left), pitch (+ up), gaze, blink (scheduled list `BLINKS`, 0.17 s each), fear (wide eyes), smile. The head sits on the neck; heads never float.
- **Poses the rig cannot do** (the gait switches off above ~0.5 rad of lean, so a crawl or lying figure is impossible with a bigger lean): write a dedicated function like `drawCrawler` that draws limbs with the same 3-pass shading (`limb()`), the same head (`drawHead`) and the same palette, with the gait phase driving the limbs. Hide the swap with a gust/flash.
- **Wind on a person**: lean +0.2–0.4 rad, coat hem shear (`windSh`), the custom figure's coat tail streams back.

---------------------------------------------------------------------------------------------------
## 8. CAMERA (vocabulary — one per shot)

| move | how |
|---|---|
| **Establishing wide** | z 0.6–0.8, tower/building fills a third of frame, slow push z +0.18 over 7 s |
| **Follow shot** | camera x = person.x + 220–300 (leads), ground at y 860, z 1.15–1.3 |
| **Reveal pull-back + crane** | zoom interpolated geometrically `z0 * (z1/z0)^u` with smoothstep `u`, y rises; add a dimension line and a tiny human for scale |
| **Close follow up a slope** | camera leads x by 170 and sits 110 px above the person, z 1.45 |
| **Time-lapse** | camera locked wide, person repeats the action, ghost trails, one whoosh per pass |
| **Cutaway** | full-screen interior or diagram, new set, camera x fixed, slow z 1.0 -> 1.3 |
| **Push-in on emotion** | z 1.2 -> 1.4 over 15 s |
| **Pull-away ending** | z 1.4 -> 0.2 and crane down, fade out the last 1 s |
Rules: hard cuts get the cool flash; shots start/end on a move, not a freeze; keep the ground line stable between shots (y≈860 in 16:9); 2.5D adds the handheld sway.

---------------------------------------------------------------------------------------------------
## 9. SOUND (procedural)
- Beds: sea swell (low-passed noise with slow LFOs), wind (double-filtered noise × gust LFO, gain grows with wind², plus a thin whistle), a low drone chord (55/82/110/165 Hz), room tone/furnace roar inside.
- Spot effects tied to events: footsteps from gait (dirt: noise lp .3; boards: noise + 110 Hz thump), levers (iron clunk: sine 150 Hz + inharmonic partials + noise tick), steam hiss, coal scrape/clatter, furnace "whump" 62 Hz + crackle, hourly clock ticks (1900 Hz click), horn blasts (harmonic stack with vibrato + two echoes; muffled when inside), jam (grinding sawtooth sweep + low clank + hiss), gust whoomph.
- Duck all of it 30% under each narration line; fade out the last 1.5 s; `tanh(1.4x)` then normalise to 0.9. Mean about -22 dB.

---------------------------------------------------------------------------------------------------
## 10. THE 14-QUESTION CHECK FOR EVERY STILL (all must be YES)
1. Is the background a gradient or a lit room — never white, cream, or flat?
2. Is there a ground/floor plane and a hero structure?
3. Does every object have fill, shading, highlight edge, texture and a shadow?
4. Is every container filled with believable contents?
5. Is there at least one visible light source with a glow?
6. Is something moving (smoke, flame, fog, waves, flag, cloth)?
7. Is the person clothed, shaded, with a real head (hair/cap, eyes, brows, mouth) sitting on the neck?
8. Is the person at 25–35% of frame height in action shots (≥20% minimum) and fully inside the frame?
9. Is a prop in the hands when the story says so, and is the hand holding it?
10. Is only ONE idea/number on screen, and do texts not overlap (and does `check` pass)?
11. Is the caption bold, white, outlined, in the caption zone, and not over a bright area without outline?
12. Does the fog look soft (gradient blobs), not like hard ovals (2.5D)?
13. Is at least a third of the frame occupied by scenery, never empty background?
14. Does the frame look like it belongs next to `reference/` (same colours, same detail level)?
If any answer is NO, fix it before rendering video.

---------------------------------------------------------------------------------------------------
## 11. COMMON FAILURES AND FIXES (all of these happened)
- **Pale/flat/empty frames** -> you wrote your own drawing code or followed a paper palette. Use the kit's functions and §6 colours.
- **Outline-only building** -> use `drawStation` structure (§5).
- **Text on top of text** -> use `label()` + `claim()`; run `check`.
- **Tiny figure** -> raise zoom; ground at y≈860; z so that 280·z is 25–35% of frame height.
- **Head floating off the neck** -> never draw heads separately; always `drawPerson` (it places the head).
- **Character cut off by the frame edge** -> move the path or camera; test the leftmost/rightmost moment.
- **Fire covers the face** -> move the person away from the flame at that beat.
- **A character vanishes during a time-lapse** -> draw a faint ghost while hidden.
- **Tool digs into the floor, not the pile** -> add a visible pile where the tool dips.
- **Crawling looks like a table** -> shorten the torso, thicken limbs, tuck the coat tail; drive limbs from the gait phase.
- **Ghost copies carry props** -> draw props only when `alpha == 1`.
- **A wrong fact on screen** -> verify against the source page and follow the source (NPS log: south siren jammed, switched to the other siren).
- **Hard-coded rectangles with no blend** -> in 2.5D use gradients; in flat mode keep only flat fills.
- **Rendering videos without stills** -> never. Always still -> contact sheet -> fix -> render.
- **Rewriting `rig.js`** -> never. Add poses only by copying the numbers of a similar pose in the pose table.

---------------------------------------------------------------------------------------------------
## 12. BUDGET/TIME HINTS FOR LONG VIDEOS
- Build **one scene (60–120 s) at a time**; finish stills for that scene before starting the next; keep each scene in its own file.
- View contact sheets (many frames per image), not individual large frames.
- Reuse the same sky, fog, glow, people, caption and sound helpers across scenes; only the set pieces and the path/pose/camera tables change.
- Rendering is cheap (about 1 minute per minute of video per version); the cost is in iterating, so get the stills right.
- A 12-minute film is about 8–10 scenes. Plan the colour script so the film ramps: day work -> dusk -> night -> fog -> dawn.

---------------------------------------------------------------------------------------------------
## 13. DELIVERABLES CHECKLIST
- [ ] `PLAN.md` (script table, shot list, sources, unverified items)
- [ ] stills contact sheets for deep and flat, compared against `reference/`
- [ ] `check` passed
- [ ] `*_2_5d.mp4` and `*_2d.mp4` (1920x1080 or 1080x1920, 30 fps, H.264 + AAC), frames verified from the mp4
- [ ] `*.srt`, `*_voiceover_cues.txt`, `*_sfx.wav`, `*_mix_voice.sh`
- [ ] a note stating: no spoken voice generated; which facts are unverified/reconstructed

---------------------------------------------------------------------------------------------------
## 14. PASTE THIS AS YOUR FIRST MESSAGE TO THE AGENT (short form)
"Read AGENT_GUIDE.md completely, then README.md, then open every image in reference/. You must produce video in EXACTLY that style: copy fog.js (16:9) or lighthouse.js (9:16) and build from its functions — do NOT write a new renderer and do NOT use any paper/flat palette from other documents; AGENT_GUIDE.md overrides any visual instructions elsewhere. Start by running the smoke test in section 1 and showing me the stills. Then write PLAN.md (script table, shot list with ONE idea per shot, camera move per shot, set pieces, character plan, sources). Wait for my OK. Then build one scene at a time: stills in deep and flat -> contact sheet -> answer the 14 questions in section 10 -> fix -> `check` -> audio -> render both versions -> verify frames from the mp4 -> deliver the files listed in section 13. Never render video before the stills pass."
