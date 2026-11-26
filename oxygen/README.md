# OXYGEN — a stickman deep-sea thriller (6:00)

A stickman animated short rendered entirely in code — no footage, no images, no AI video.
Every frame is drawn deterministically by `engine.js` from the story data in `story.js`.

**Watch it:** open `player.html` in any browser and hit **PLAY WITH SOUND**.
Full film: `oxygen.mp4` (1920×1080, 30 fps, 6:00).

---

## The Story

You wake up on the floor of a sinking submarine, 3,400 meters down. You are the only one
awake. The wall timer reads **30:00** and starts counting down. A note pinned to the
bulkhead in shaky handwriting:

> *"The sub is sinking. I'm going to check the hull. If I don't come back, follow the rules."*

Then the banging starts.

## The Rules

1. **DO NOT OPEN THE AIRLOCK.**
2. **THE SONAR IS LYING TO YOU.**
3. **TRUST THE CAPTAIN'S VOICE.**

## The Six Acts

| Act | Time | What happens |
|-----|------|--------------|
| 1 — THE AWAKENING | 0:00–1:00 | Wake on the floor. The 30:00 timer. The captain's note. The radio log: **DAY 1 — DIVERS WILL REACH YOU.** The first violent BANG on the hull. |
| 2 — THE RULES | 1:00–2:00 | Rules burn onto the screen in red. A static whisper on the intercom: *"Don't let them in."* A massive shapeless shadow drifts past the porthole. |
| 3 — THE SONAR | 2:00–3:00 | Sonar shows a huge creature circling the sub — but the banging comes from a small, distinct shape near the airlock. The sonar is lying. The creature is a decoy. |
| 4 — THE CAPTAIN'S VOICE | 3:00–4:00 | A calm voice over the intercom: *"It's me. I'm in the control room. The hull is breached. Flood the lower decks… Trust me."* The red FLOOD lever waits. |
| 5 — THE DISCOVERY | 4:00–5:00 | The lever drops. Water roars in — the banging turns frantic, then stops dead. In the control room: the captain, dead for days, a tape recorder looping in his cold hand. Out the viewport: dead scuba divers, masks, tanks, fins, lifelines — their helmet lamps going out one by one. He shines his suit lamp on the radio log: *DIVERS WILL REACH YOU.* |
| 6 — THE FINALE | 5:00–6:00 | The sub floods to the ceiling. He reaches up into the last pocket of air — the heavy suit pins him below it. A fading heartbeat. At 00:00 the lights die. *YOU SURVIVED. BUT AT WHAT COST?* The submarine rests on the seafloor — a tomb. |

**RULE 4: HUMANITY IS THE REAL MONSTER.**

---

## The Craft

- **The survivor** wears a heavy rusted diving suit — round helmet, glowing visor dots, neck ring.
- **The captain** is only ever a photograph figure slumped in his chair and a voice on the tape.
- **The rescue team** is never seen alive — only heard, then as drifting bodies past the control-room viewport, helmet lamps dying one by one.
- **The radio log** — planted in Act 1, read by helmet-lamp light in Act 5 — is what turns the shapes into the rescue team he killed.
- Pressure gauge, captain's note, wall countdown, red FLOOD lever, porthole with marine snow,
  sonar with the lying sweep, emergency lamps — all real, working set pieces in the corridor.
- **Audio is synthesized**, not sampled: hull groans, drips, sonar pings synced to the banging,
  the intercom whisper, hyperventilating breath, the flood roar, the power-down whine.

## Files

- `oxygen.mp4` — the film (6:00, 1080p)
- `player.html` — browser player (canvas + synthesized sound), self-contained
- `engine.js` — deterministic frame renderer
- `story.js` — every keyframe, camera shot, caption, rule card and audio cue as data
- `audio.js` — procedural soundtrack synthesizer
- `thumbnail.jpg` — YouTube thumbnail frame

## Rebuild from source

```bash
node render.js     # → oxygen.mp4 (needs skia-canvas + ffmpeg-static)
node build.js      # → player.html
```
