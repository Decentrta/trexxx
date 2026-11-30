# THE MORGUE SHIFT (DRAWER 0)

*a stickman thriller — 5:05, 1920×1080, 30fps, fully procedural (code-rendered visuals + synthesized audio)*

St. Aubin Memorial Morgue, night shift. Sam clips on his **BLUE badge** and
reads the desk rules: count the drawers — 12; never open **Drawer 0** (chained);
keep your blue badge on; leave by 5:55 AM, before the Collector arrives for
whoever wears **RED**. Then someone starts knocking — from inside Drawer 0.

The final master (merged edition): the **gurney key heist** + the **red/blue
badge betrayal** + the **ceiling engraving**. No clones, no chase — one room,
three characters, one unforgivable trade.

## The film (6 acts)

| Act | Time | Chapter | Beat |
|-----|------|---------|------|
| 1 | 0:00–1:10 | NIGHT 1 | Cold open: Drawer 0 booms under its chain. Sam counts the grid (01–12), finds the scratches, reads the logbook: *previous guard LEO — transferred.* The Collector ghosts the hallway at 5:55; Sam obeys Rule 4 and slips out. Knocking. |
| 2 | 1:10–2:10 | NIGHT 2 | A toe tag slides out: *I AM LEO (THE LAST GUARD). I AM ALIVE INSIDE DRAWER 0.* Tap-tap — BANG-BANG. CCTV playback zoom: the Collector parks the gurney, hangs a stamped notice — SPECIMEN #00, FINAL COLLECTION NIGHT 4, 6:00 AM. |
| 3 | 2:10–3:10 | NIGHT 3 | Sam brings a hammer. CLANG, CLANG — the padlock doesn't dent. Note back: *STOP! THE COLLECTOR KEEPS THE KEY ON HIS GURNEY.* CCTV zoom 400%: a brass key on a gurney hook. The monitor beeps — he's early. Sam promises: *tomorrow I stay past 5:55.* |
| 4 | 3:10–4:10 | NIGHT 4 | The heist in the dark. Lights off, Sam crouches behind the desk. The Collector parks the gurney **beside the desk** and walks to Drawer 0. Sam lifts the key — it brushes the rail: **TING.** The Collector stops dead… Leo pounds BANG×3 as a distraction, the Collector steps out to the hallway — and Sam sprints. CLICK. Chains down. Tray out. Leo, alive, RED badge. |
| 5 | 4:10–5:00 | 5:59 AM | The betrayal: the second Sam pulls him up, Leo rips the BLUE badge off Sam's chest, slams his RED badge (SPECIMEN #00) onto Sam, and shoves him onto the tray. *"He only takes whoever wears the red badge. I'm sorry. It was you or me."* |
| 6 | 5:00–5:05 | — | POV from inside Drawer 0: the tray slams, the chain wraps. Pitch black — Sam's penlight finds the ceiling, scratched by every guard before him: **RULE 5: THE ONLY WAY OUT OF DRAWER 0 IS TO TRICK THE NEXT GUARD INTO OPENING IT.** Through the slit: 6:00 AM, and the Collector wheels the gurney to a stop right outside. ERROR 0000: BADGE SWAPPED. |

## Cast (color-coded, readable on mute)

- **Sam** — white stickman, grey guard coat, cap, glowing **BLUE badge** (on-duty → safe).
- **Leo** — white stickman, longer hair, **RED badge** (SPECIMEN #00 → collect at 6:00 AM).
- **The Collector** — tall black silhouette, coat, gurney; pale pinprick eyes in the dark.

## Files

- `story.js` — the whole film as data: 50 shots, keyframed characters, rule
  cards, the paper-to-text note cards, CCTV playback beats, captions, chapters,
  FX and ~120 audio cues.
- `engine.js` — deterministic renderer (`renderFrame(ctx, t, S)`): three worlds
  (morgue floor / CCTV playback / POV from inside Drawer 0), pose-keyframe stick
  rig with coat/cap/hair/key/gurney accessories, blue/red badge system, rim-lit
  darkness, note-card overlay, film FX.
- `audio.js` — procedural soundtrack: morgue hum, knocks, the brass **ting**,
  chain clatter, gurney wheels, badge rip, glitch stings.
- `render.js` — render pipeline: `node render.js` (full MP4 + player),
  `node render.js --still 26,110` (review stills), `node render.js --player`.
- `short.js` — 35s 9:16 Short (`morgue-short.mp4`): count → knock → tag → heist
  → betrayal → ceiling engraving → 6:00 AM slit, time-warped into one vertical
  cut, 2× supersampled with an action-following crop window, massive on-mute
  captions, full-width paper cards, ERROR 0000: BADGE SWAPPED outro.
- `make-thumb.js` — thumbnails (`node make-thumb.js`): `thumb-long.png` 1280×720
  and `thumb-short.png` 1080×1920 — Sam kneeling with the stolen key, Drawer 0
  cracked open, white fingers + glowing red badge pushing out a HELP ME tag.
- `morgue.mp4` — the finished film.
- `morgue-short.mp4` — the vertical Short.
- `player.html` — offline player (open in a browser, ▶ PLAY WITH SOUND).

## The rules (as shown in the film)

1. COUNT THE DRAWERS AT START OF SHIFT: 12.
2. NEVER OPEN DRAWER 0 (CHAINED).
3. WEAR YOUR BLUE BADGE AT ALL TIMES.
4. LEAVE BY 5:55 AM — BEFORE THE COLLECTOR ARRIVES.

…and the one scratched into the ceiling of Drawer 0, in a hundred hands:

> **RULE 5: THE ONLY WAY OUT OF DRAWER 0 IS TO TRICK THE NEXT GUARD INTO OPENING IT.**

## Uploads

- **Long** — `The Morgue Had 12 Drawers. Then Someone Knocked Inside Drawer 0.`
- **Short** — `Never Open Drawer 0 in the Morgue 👁️ #horror #animation`
- **Pinned comment (Short)**: *How did Sam steal the key off the gurney—and why did Leo betray him at 5:59 AM? Watch the full 4-Night Morgue Shift on my channel!*
