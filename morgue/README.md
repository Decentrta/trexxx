# THE MORGUE SHIFT (DRAWER 0)

*a stickman thriller — 5:06, 1920×1080, 30fps, fully procedural (code-rendered visuals + synthesized audio)*

St. Aubin Memorial Morgue, night shift. Sam clips on his **BLUE badge** and
reads the desk rules: count the drawers — 12; never open **Drawer 0** (chained);
always wear your blue badge; leave before **6:00 AM**, when the Collector comes
for whoever wears **RED**. Then someone starts knocking — from inside Drawer 0.

## The film (6 acts)

| Act | Time | Chapter | Beat |
|-----|------|---------|------|
| 1 | 0:00–1:08 | NIGHT 1 | Sam counts 12 drawers, finds chained Drawer 0 with fresh scratches. Knocking. The clock crawls toward 5:58 — he leaves before 6:00. |
| 2 | 1:08–2:06 | NIGHT 2 | A toe-tag note slides out from under Drawer 0: *LEO — I'M ALIVE INSIDE DRAWER 0.* CCTV playback: at 6:00 AM the Collector taps the chain and stamps a notice — SPECIMEN #00, FINAL COLLECTION NIGHT 4. |
| 3 | 2:06–3:07 | NIGHT 3 | Notes under the door: the padlock key is in the red fire box. Sam reaches for the hammer — the monitor beeps: the Collector is early. He runs. |
| 4 | 3:07–4:17 | NIGHT 4 | 5:50 AM. Sam smashes the glass, grabs the brass key, breaks the chain, and rolls the tray out. Leo — pale, shivering, RED badge — is alive. |
| 5 | 4:17–5:00 | 5:59 AM | The betrayal: Leo rips the BLUE badge off Sam's chest, clips his own RED badge (SPECIMEN #00) onto Sam, and shoves Sam into Drawer 0. *"He only takes red."* |
| 6 | 5:00–5:06 | — | POV from inside: the tray slams shut, the chain wraps, the clock flips to 6:00 AM — and the tall black Collector wheels his gurney up to Drawer 0. ERROR 0000: BADGE TRANSFERRED. |

## Files

- `story.js` — the whole film as data: shots, keyframed characters, rule cards,
  notes, CCTV playback beats, captions, chapters, FX and audio cues.
- `engine.js` — deterministic renderer (`renderFrame(ctx, t, S)`): three worlds
  (morgue floor / CCTV playback / POV from inside Drawer 0), pose-keyframe
  stick rig, blue/red badge system, rule-card overlay, film FX.
- `audio.js` — procedural soundtrack: morgue hum, knocks, glass smash, gurney
  wheels, badge rip, glitch stings.
- `render.js` — render pipeline: `node render.js` (full MP4 + player),
  `node render.js --still 26,110` (review stills), `node render.js --player`.
- `short.js` — 35s 9:16 Short (`morgue-short.mp4`): the film's hottest beats
  time-warped into one vertical cut, 2× supersampled with an action-following
  crop window, massive on-mute captions, ERROR 0000 outro.
- `morgue.mp4` — the finished film.
- `morgue-short.mp4` — the vertical Short.
- `player.html` — offline player (open in a browser, ▶ PLAY WITH SOUND).

## Watch

Play `morgue.mp4` directly, or open `player.html`.
For the vertical cut: `morgue-short.mp4` (1080×1920, 35s).

## The rules

```
1.  COUNT THE DRAWERS: 12.
2.  NEVER OPEN DRAWER 0 (CHAINED).
3.  ALWAYS WEAR YOUR BLUE BADGE.
4.  LEAVE BEFORE 6:00 AM.
```

Every rule is shown once and tested once. Rule 2 is the one that saves a life —
and costs one.
