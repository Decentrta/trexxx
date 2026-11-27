# THE NIGHT SHIFT — a stickman liminal horror film (6:30)

A stickman animated short rendered entirely in code — no footage, no images, no AI video.
Every frame is drawn deterministically by `engine.js` from the story data in `story.js`.

**Watch it:** open `player.html` in any browser and hit **PLAY WITH SOUND**.
Full film: `night-shift.mp4` (1920×1080, 30 fps, 6:30).

---

## The Story

11:47 PM. Station 14, an underground subway stop that isn't on any map. A new guard in
a cheap uniform sits down for his first shift. A binder thuds onto the desk:
**NIGHT SHIFT PROTOCOLS: STATION 14**. A dusty CRT plays a training video hosted by a
perfectly cheerful manager, and the pay is $500 a night because — and the video laughs
when it says this — Station 14 is "in a high-risk zone."

Three rules. Memorize them.

## The Six Acts

| Act | Time | What happens |
|-----|------|--------------|
| 1 — THE BRIEFING | 0:00–1:00 | The booth. The binder. The cheerful CRT manager. The three rules: *don't look at the 2:00 AM train. If the phone rings four times, hide under the desk. If the Janitor asks for a cigarette, tell him you quit.* The clock flips to 1:59. |
| 2 — THE 2:00 AM TRAIN | 1:00–2:00 | The empty platform. The tunnel goes black. The train screeches in — and the guard stares at his boots like his life depends on it, because it does. Wet drags on the tiles. Breathing beside his ear. Something touches his shoulder. Doors close, train leaves — wet black footprints walk INTO the tunnel. Nobody walked out. |
| 3 — THE PHONE | 2:00–3:00 | Back in the booth. The desk phone rings. One. Two. Three. His hand hovers over the receiver — four. He hits the floor and rolls under the desk. The booth door creaks open. Wet steps circle the desk, and a voice exactly like his mother's whispers: *"Where are you? I brought you dinner."* |
| 4 — THE JANITOR | 3:00–4:00 | The maintenance hallway. Mop sloshing somewhere in the dark. His flashlight finds a figure mopping the same tile over and over. The head turns 180°. A featureless void asks: *"Got a cigarette?"* The guard swallows and answers: *"No. I quit."* Five long seconds. A nod. He runs. |
| 5 — THE MISTAKE | 4:00–5:00 | He's done. The elevator — ground floor, please. The elevator goes down. B1. B2. B3. A basement that isn't on any blueprint: a cavern of old track, and hundreds of guards in his exact uniform, standing perfectly still, facing a wall. All dead. The door slams behind him. |
| 6 — THE NEW MANAGER | 5:00–6:18 | A cheerful DING. The manager from the training video steps out, still smiling: *"Congratulations! You broke the most important rule. Never go to the basement."* He hands over a job application. $1,000 a night. Behind the guard, all those former employees. His hand shakes as he signs. |
| 7 — THE LAST TRAIN | 6:18–6:30 | A train comes BACK down the old track, headlights first. The manager glitch-vanishes mid-smile — leaving only his tie on the floor. The guard picks it up, puts it on, and smiles for the first time all night. The crowd of dead guards moves — every one of them glides to the train door and boards. He follows, smiling in the doorway as the doors close. The train pulls into the dark. |

**YOU DIDN'T SURVIVE THE NIGHT SHIFT. YOU JUST GOT PROMOTED.**

**RULE 4: NEVER QUIT.**

---

## The Craft

- **Liminal by design** — tile platform with a yellow safety line, one buzzing
  fluorescent, an analog clock that only moves when it hurts to look at, and a
  tunnel throat that stays black no matter how good your flashlight is.
- **Rule-based horror** — each act is one rule, tested. The film never explains the
  rules; it just proves they're real, one survivor at a time.
- **One continuous station** — booth, platform, track bed, stairs, maintenance
  hallway (M3), elevator, and a basement cavern. The camera travels through it in
  25 shots; every corridor connects.
- **Real-time props** — the wall clock ticks 1:59 → 2:00 mid-shift; the CRT manager
  loops his smile; footprints appear one by one; the flashlight is an actual cone
  that dies in the cavern air; the elevator floor indicator counts DOWN.
- **The crowd is diegetic** — the dead guards in the cavern aren't a jump scare,
  they're the answer: nobody ever quit Station 14. They just got promoted.

---

## Files

- `player.html` — self-contained browser player (story + audio + engine inlined). **Start here.**
- `night-shift.mp4` — the rendered film.
- `thumbnail.jpg` — poster frame.
- `engine.js` — deterministic renderer (rig, poses, props, world, camera).
- `story.js` — every beat as data: keyframes, captions, chapters, fx, cues.
- `audio.js` — procedural sound: mains hum, rumble, drips, heartbeat, phones, voices, the DING.

## Rebuild

```bash
node render.js     # night-shift.mp4 (11,700 frames, ~10 min)
node build.js      # player.html
node preview.js '[30, 95, 224]'   # frame checks
```
