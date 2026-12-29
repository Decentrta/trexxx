# BUILD_GUIDE.md — picture, movement, sound and video (kit 2.2)

For the agent that builds episodes and cannot see or hear them. The pattern to copy is
`shorts/titanic_open/titanic_open.js`: 40 seconds, 10 shots, every technique below.

This guide adds to the other guides and replaces none of them. Every gate, check and human approval in
`START_HERE.md`, `AGENT_GUIDE.md`, `EPISODE_STANDARD.md`, `AGENT_FIX_LOOP.md` and `REPO_GUIDE.md` stays in force.
If two guides disagree, stop and ask the human which one to follow.

## 0. The order inside one section (never the whole film at once)

1. Read the section's lines in `narration.json` and its rows in `SHOTPLAN.md`.
2. For each shot write one comment line: **what moves, what drives it, what it sounds like**. If you cannot fill all three, propose a better shot to the human.
3. Write the set (a function, one lamp), then the figure, then the hands, then the camera.
4. `node <ep>.js check deep` → fix the first error → repeat until clean.
5. `node ../../look.js` → fix every flag in this section.
6. Write the section's sounds. `node ../../listen.js` → fix every flag in this section.
7. `node <ep>.js video deep --draft --crf 23 --sec <n>` → a preview of the section, with voice and sound.
8. Make its contact sheet, push the preview, report, and stop for the human.

## 1. Pictures: one shot = one function

```js
function shName(db, st, t, X) {                    // st.lt = seconds in this shot, st.f = 0…1, st.t0 / st.t1
  const D = X.depth, lamp = LT.lamp(t, { x, y, r, flicker: 0.15, amb: 0.45 });
  D.fillBackground(db, '#20130c');
  const fc = D.layerCtx(db, D.FAR);   // wall, sky; then LT.glow(fc, lamp)
  const mc = D.layerCtx(db, D.MID);   // R.wallShadow, floor, far objects
  const nc = D.layerCtx(db, D.NEAR);  // chair, desk top, figure, desk front: in that order
  const vc = D.layerCtx(db, D.FRONT); // LT.dark(vc, lamp)
  return { planes: [] };
}
```

* A depth shot needs at least 3 layers; the check stops it otherwise.
* Things that touch go on the **same layer**. A hand on NEAR and a key on MID slide apart when the camera moves.
* A room is one function used by every shot in it (`marconiRoom`, `cabin(mode)`): same clock, same lamp, same side.
* Give each place its own colour and light: Titanic warm wood, Californian grey-green, sea dark blue.
* Two people who talk to each other face each other across the cut: draw one room mirrored (`mirrored(ctx, fn)`).
* Real objects come from `refs/` at real scale. A close-up drawn by hand uses the ref's proportions.
* Working figure: `k` 3.2–3.5 with `framing: 'mediumClose'`. Every section needs at least one insert (hands or an object filling the frame).
* Framing `medium` (270–378 px) is for walking and wide action only. Seated, talking and working people are `mediumClose` (480 px or more), also when two share the frame.
* Two people in one scene must be told apart at a glance: different hair, `face`, `build` and clothes. Set `look.face` (all optional): `{ w, jaw, chin, brow, nose, eyes }` as multipliers around 1 (0.72–1.4) and `hairline` (−0.1…0.1). Pattern: `shorts/titanic_wireless/cast.js`.
* Shot length 2.5–6.5 s. Past 6.5 s something new must happen in it.

## 2. Movement

**Rule 1: one function drives the hand, the object, the light and the sound.**

```js
const M = FX.morse('CAPE RACE', 0.062);            // real Morse; unit in seconds
const press = FX.keyDown(M, st.lt - 0.25);         // 0 = key up, 1 = key down
telegraphKey(nc, kx, ky, s, press);                // the lever
const kn = KNOB(kx, ky, s, press);                 // where the knob is now, so the hand goes there
// in R.motion:   reach: { N: [kn[0] - 50, kn[1] - 40] }
// in sound():    fx.morseKey(shot.t0 + 0.25, M)   the same marks, the same 0.25
```
For hammering, sawing or rowing use a `swing`-style function (`shorts/style_test`): slow lift, fast strike, a short stop at contact, rebound. Take the strike times from it for the sound.

**Rule 2: contact.** Compute where the object is, then send the hand there with `reach`. Bend the wrist with `hold.N.ang`.
Check the numbers at the start, middle and end of the shot: hand and object stay within a few pixels.

**Rule 3: nobody is a statue.** A calm person gets three slow noises of different speeds:
`lean: 9 + 1.6*noise(q*0.5,3)`, `neck: 6 + 3*noise(q*0.45,8)`, `headTilt: 7 + 2.5*noise(q*0.7,1)`. Amplitude 1–3 degrees; more looks drunk.
Eyes move before the head: make `lookAt` a function of time that switches between the work and something else.
Faces are a list, `[[0,'annoyed'],[1.5,'focus']]`, changing at most once in 1.5 s on a word that causes it.
Valid faces: neutral focus alert worried pleased amused tired sad surprised determined annoyed skeptical thinking speaking.

**Rule 4: an action has four parts.** Start (a look, or a small move the other way), the move with `U.ease.inOut`, contact, settle
(`Math.exp(-age*1.1)*Math.sin(age*5.2)` for things that hang; see `shHook('hang')`). Hands travel on an arc: add `- height*Math.sin(Math.PI*g)` to y.

**Rule 5: the camera has a reason.** `reframe: push(z0, z1, x, y)` moves toward the thing the sentence is about: at most 1.25× normally,
up to 2.5× once or twice in a film. When `reframe` does the moving, set `cam: () => ({ zoom: 1, x: 0, y: 0 })`.
About a third of the shots have no camera move. Cut on a word (`at: /^By half past/`), never on a typed time.

**Rule 6: something in the background lives too**, slowly: dust (`LT.motes`), flicker, sea, smoke, a clock hand. One or two, not five.

**Time passing:** one shot, one clock running with `U.ease.inOut`, daylight in the window that follows the same hour (`cabin('lapse')`).
**Something invisible** (radio, an order travelling): draw the real signal as light along a path, one mark per real mark (`shSea`), and label both ends.

## 3. Sound

Write it in `sound(AU, T)` with `sfx.js`. Everything is synthesised: no downloads, no samples.

```js
function sound(AU, T) {
  const sy = AU.synth(T, { seed: 14 }), fx = FX.kit(sy, { room: 'cabin' });   // none | cabin | stone | open
  const sh = Object.fromEntries(S.flat().map(q => [q.key, q])), a = sh['sc0.0'], b = sh['sc0.1'];
  // … the sounds …
  return fx.finish({ duck: 0.18, fadeOut: 0.9 });                             // last call; never sy.finish() as well
}
EN.episode({ name, T, S, createCanvas, sound, overlays, sfxGain: 0.5, minWpm: 100 });
```

1. **Beds.** `fx.loop(kind, t0, t1, level)`: sea wind hum engine rumble air static fire crowd. Each place has its own pair. A bed starts
   0.3–0.5 s before its shot and ends 0.4–0.6 s after it, so sound crosses every cut.
2. **Contacts.** Everything that touches something makes a sound at that instant: `keyClick morseKey chisel scratch writing paper cloth clink tap button step door clock`.
   The time is a shot's `t0` plus the constant the picture uses (`HANG`, `ON`), a word (`T.cueAt(/^late on/)`), or the rhythm function. Never a typed film time.
3. **Life.** `breath`, a chair's `creak`, a slow `clockRun`: quiet (0.3–0.7) and irregular.
4. **Story.** `sub` at most once per section, on a turn. `whoosh` and `riser` only for time passing. `phrase` (soft piano) at the promise, one or two turns and the end; never under a quote.
5. **One silence per film.** `fx.hush(t0, t1, 0.34, 0.35)` after the strongest line.

A Morse message heard in headphones is `morseTone`; the key in the room is `morseKey`; the ship's transmitter is `spark`.
`amp` 1 is a sound's natural level; stay in 0.3–1.5. `sfxGain` 0.5–0.7 sets the whole track. The kit lowers it under the voice and brings the film to −16 LUFS.
In `listen.js` aim for 14–24 dB under the voice.

| flag | meaning | fix |
|---|---|---|
| HOLE | no sound for 0.7 s | a bed ends too early: run it past the cut |
| FAINT | too quiet for a phone | raise the contacts first, then the bed |
| THIN | a pause that sounds empty | raise the bed, or put a contact in the pause |
| LOUD | covers the voice | lower the bed, keep the contacts |
| DULL | no event for 3 s | the shot has no action: fix the picture, then its sound |

## 4. Voice

The human records and imports it (`VOICE_GUIDE.md`). `video` then places every clip in `vcp/` at its caption by itself.
When the episode has a `voice.json`, the narration was read in whole passages and the clips carry the narrator's own pauses. Pass it on:
`TL.build({ narration, cdur, voice: require('./voice.json'), … })`. Without it the kit adds extra gaps between the lines.
Never edit or stretch a clip. If a line of `narration.json` must change, it needs a new clip: stop and ask.

## 5. Text

Nothing important below y 900. Labels in capitals, 38–46 px, 90 px from the edges, at most two on screen.
Dates and names appear when the voice says them: `U.bump(t, a, a + 2.7, 0.3)`. Invented papers carry ILLUSTRATION.

## 6. Commands

```bash
cd filmkit/shorts/<ep>
node <ep>.js check deep
node <ep>.js still deep 12.5,14
node ../../look.js
node ../../listen.js
node <ep>.js video deep --draft --crf 23 --sec 3           # preview of one section
node <ep>.js video deep --draft --crf 23 --from 40 --to 62 # preview of a stretch
node <ep>.js video deep                                    # the final film; needs verified references
ffmpeg -y -i out/<file>.mp4 -vf "fps=1/2,scale=480:-1,tile=4x6" -frames:v 1 qa/sec3.jpg
```

`--draft` is for previews. If the final render stops because a reference is not verified, stop too, list the references and ask the human.
A full film takes roughly 10–20 minutes on 2 cores; if the sandbox stops long commands, start it with `nohup` and read the log.

## 7. Before a section goes to the human

* `check`, `look.js` and `listen.js` are clean and the kit tests show 0 failed.
* The comment line from §0 is true for every shot.
* Every hand that holds or presses something gets its position from that object.
* Every contact in the picture has its sound, from the same number.
* No date, hour, light or weather contradicts the facts.
* Machines and rooms not in the refs are marked `est.` in the code and listed in the report.

**Report:** section, preview file, contact sheet, both tables, the `est.` list, and what you doubt. Say "the checks pass".
Whether it looks and sounds good is the human's decision.

## 8. Never

* Weaken a check, a limit or a test to get past it. Report it.
* Two shots in a row with the same picture, framing and movement.
* Constant shaking or zooming, bouncing text, a whoosh on every cut.
* `Math.random()`, downloaded sounds, other people's music, traced pictures.
* Change the script, facts, narration or card text without the human.
