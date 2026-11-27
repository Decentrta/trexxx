# THE HEXHAM HEADS — a stickman folk-horror film (6:00)

A stickman animated short rendered entirely in code — no footage, no images, no AI video.
Every frame is drawn deterministically by `engine.js` from the story data in `story.js`.

**Watch it:** open `player.html` in any browser and hit **PLAY WITH SOUND**.
Full film: `hexham.mp4` (1920×1080, 30 fps, 6:00).

---

## The Story

A foggy backyard in Hexham. A brother digging a hole to plant a tree. Two
fist-sized stone heads come up with the mud — hollowed eyes, older than the
house, older than the street. His sister takes one look and shudders:
*"Put them back. They feel wrong."*

He laughs. Cleans them up. Puts them on the mantelpiece.

At 3:00 AM the heads are facing the other way. And a note slides under the
front door: **"You found them. Do not let the lights go out. If the lights go
out, do not look at the window."**

## The Six Acts

| Act | Time | What happens |
|-----|------|--------------|
| 1 — THE DISCOVERY | 0:00–1:00 | The dig. The shovel strikes something hard. Two stone heads, fist-sized, come out of the mud. The sister warns him; he carries them inside anyway. |
| 2 — THE FIRST NIGHT | 1:00–2:00 | 3:00 AM. She goes down for water. The scratching stops. The heads have turned to face her. A note slides under the door with two rules and one mercy: *don't look at the window.* |
| 3 — THE WOLF-MAN | 2:00–3:00 | The brother comes down with a bat. The lights die. BANGS on the front door. She screams *"Don't look at the window!"* — the flashlight beam finds a massive black silhouette pressed against the glass, two red eyes already looking at him. He drops the flashlight. |
| 4 — THE RESEARCH | 3:00–4:00 | The kitchen, dim. The legend: the heads were buried 100 years ago to seal a curse. They are a beacon — digging them up invited the Wolf-Man inside. Breaking them transfers the curse... and takes the breaker's soul. |
| 5 — THE CHASE | 4:00–5:00 | The front door splinters. The Wolf-Man folds itself through the frame, crouching under the lintel. It sniffs the air. The brother grabs the heads and runs upstairs; the stairs groan under 500 pounds; claws scrape the bedroom door. |
| 6 — THE FINALE | 5:00–6:00 | The door comes down. *"I'm sorry!"* — the head shatters on the floor. The Wolf-Man freezes, screams, and dissolves into black smoke. The siblings hug. Then the brother's eyes go red, and a voice that is no longer his says: *"You didn't break the curse. You just gave it a new body."* |

**SOME SECRETS ARE BURIED FOR A REASON.**

**IN 1970, TWO CHILDREN DUG UP THE HEXHAM HEADS. Days later, they saw the Wolf-Man.**

---

## The Craft

- **Based on the real 1970 Hexham Heads case** — two children, a Newcastle
  garden, two carved stone heads, and a reported "wolf-man" sighting days
  later. The film treats the legend as true.
- **Rule-based folk horror** — the note under the door gives exactly two
  rules, and Act 3 cashes both of them in one flashlight beam.
- **One continuous house** — backyard, front hall, living room (mantel,
  window, fireplace, clock), staircase (14 real steps), kitchen, landing,
  bedroom. The camera travels it in 17 shots; every room connects.
- **Scale that obeys reality** — the brother is 1.8 m (300 px), the sister
  1.7 m, the Wolf-Man 3.1 m standing but crouches to ~1.8 m to fit through
  2 m doorways; heads are 12 cm; the shovel is 1.2 m; stairs rise 18 cm a
  step. Nothing floats, nothing clips, nothing scales wrong.
- **Movement with weight** — every walk is gait-driven at real speed
  (leftward walks use a mirrored pose so nobody moonwalks), stair climbs
  plant each foot on a real step, carried props glue to the hands, and
  face-to-face conversations stage on opposite sides of the table.
- **Emissive by design** — the Wolf-Man's red eyes and the brother's final
  red eyes are drawn after the darkness pass, so they burn through the
  black instead of drowning in it.

---

## Files

- `player.html` — self-contained browser player (story + audio + engine inlined). **Start here.**
- `hexham.mp4` — the rendered film.
- `thumbnail.jpg` — poster frame (the Wolf-Man at the window).
- `engine.js` — deterministic renderer (rig, poses, props, world, camera).
- `story.js` — every beat as data: keyframes, captions, chapters, fx, cues.
- `audio.js` — procedural sound: wind, rain, shovel hits, the growl, the roar, the shatter, the deep voice.

## Rebuild

```bash
node render.js     # hexham.mp4 (10,800 frames, ~10 min)
node build.js      # player.html
node thumb.js      # thumbnail.jpg
node preview.js '[30, 163, 280]'   # frame checks
```
