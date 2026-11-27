# THE 4:17 — a stickman film (10:52)

A no-dialogue stickman animated horror film. Built from research into what makes
stickman content go viral (the Alan Becker school: zero dialogue, personality through
motion, rules-based worlds) fused with the analog-horror stick-figure wave on TikTok.

## The film

You are the 4:17 commuter. The train stops in a tunnel. The intercom gives one rule:
**"The train leaves at 4:17. Do not be on it when it leaves."** The doors are locked.

Every gray passenger's watch is **frozen at 4:17**. Yours is the only one still
running. This is run #100. The fare is time.

- **Act I — THE DOOR**: the announcement, the locked doors, Rule 1.
- **Act II — THE PASSENGERS**: the tunnel changes when the lights go out; another
  train pulls alongside carrying *you*; the passengers do not blink.
- **Act III — THE BREAK**: a girl wakes — her watch ticks *backward*; run #100;
  sprint through the cars.
- **Act IV — THE CAB**: the Driver — faceless, keeping a wall of 99 frozen watches.
  "FARE." The girl reaches for you; the grays take her.
- **Act V — THE FARE**: the world freezes gray. Only your watch is still alive.
  You give it up. 4:17:00 — ding — the doors open, the dead wake, and on the
  Driver's palm your watch runs **backward**. *Welcome aboard the 4:18.*

## Files

- `the-417.mp4` — the full film, 1920×1080, 30fps, 652s
- `index.html` — self-contained browser player (▶ PLAY WITH SOUND runs the procedural score)
- `story.js` — the entire screenplay as data: shots/camera cuts, poses, watch
  keyframes, intercom lines, rules, captions, FX, audio cues
- `engine.js` — side-view subway world, articulated stickman rig (walk/run cycles,
  20+ poses), camera system, watch cutaways, analog FX (scanlines, grain, glitch,
  freeze-gray, lights-out with watch glow)
- `audio.js` — procedural score: train hum, rail clatter, watch ticks, intercom
  chime + garbled voice, brake, jolts, heartbeat windows, the silence hit, the ding
- `render.js` — native render (skia-canvas → x264), ~18k frames, no browser needed

## Commands

```bash
node build.js     # rebuild index.html player
node render.js    # full render (~25 min)
```

Edit `story.js` (timings, rules, captions, camera, poses) and re-render.
