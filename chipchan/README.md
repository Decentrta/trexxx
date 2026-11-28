# THE CHIP-CHAN LIVESTREAM

A ~6:48 (408 s) stickman thriller rendered entirely in code — no video editor, no
sprites, no footage. Third film built in the repo's **4:17-film grammar**
(the engine family behind `night-shift/` and `hexham/` on the film branches),
after the `demo-film/` (12 AM) pilot.

A man watches a 24/7 sleep stream of a frail woman on a dirty mattress, ankle
tagged with a blinking metal device. He reads the clues nobody else does — a
late train, a cracked mirror, the angle of the light — doxes her address, and
breaks in to save her. The mattress is empty. The door locks itself. The stream
title changes to **DAY 1 — NEW SUBJECT**, and in the corner, healthy and holding
a tablet, stands Chip-Chan. The device was never a prison. It was a lure.

## Files

| file | what it is |
|---|---|
| `engine.js` | The film engine: two continuous worlds (the viewer's dark bedroom, the stream room), a shot list with eased camera moves, the stick rig (poses incl. `type`, `lean`, `bang`, `lie`, `cower`), the monitor-in-monitor livestream feed, the chat wall, captions/chapter cards, FX (shake/flash/glitch/flicker/iris), the hand-anchored torch beam, the ankle device, and the finale smile. Pure and deterministic: `renderFrame(ctx, t, S)`. |
| `story.js` | The whole film as data: 6 acts, 18 shots, ~60 chat lines, captions, chapters, keyframed world state (clock, monitors, door, spotlight, phone, viewers, stream title, day counter) and the cue sheet. |
| `audio.js` | Fully procedural soundtrack: fan hum + drone + stream static + heartbeat beds, and one-shot cues — typing keys, the distant train, her sleep-whisper, the cold voice, the slam, the magnetic lock, the lens whir. Node (WAV) and browser (AudioBuffer) from one synth. |
| `render.js` | Pipeline: `node render.js` renders 12,240 skia-canvas frames @30 fps, muxes with ffmpeg-static → `chipchan.mp4` and writes `player.html`. `--still t,t,...` dumps review stills. `--player` rebuilds the self-contained HTML player. |
| `chipchan.mp4` | The film — 1920×1080, 30 fps, 6:48, AAC audio. |
| `player.html` | Self-contained player (story + audio + engine inlined) — open in any browser, press PLAY WITH SOUND. |

## The six acts

1. **THE STREAM** (0:00) — the dark bedroom, the monitor feed, the chat, the ankle-device zoom.
2. **THE CLUES** (1:02) — notes, her eyes flutter toward the corner, the whisper, heart-spam chat.
3. **THE DOX** (2:11) — the train, the mirror, the street view, the dismissed police case; he arms up.
4. **THE APARTMENT** (3:26) — the real room behind the feed; the empty mattress; his phone lights up: *the stream is showing him.*
5. **THE PRISON** (4:26) — the slam, the lock, the lens whir, the cold voice. Day 412 becomes Day 1.
6. **THE FINALE** (5:31) — the mattress timelapse, then the corner: healthy, smiling, tablet in hand.

## Grammar notes (what was learned from night-shift / hexham)

- One `renderFrame(ctx, t, S)` per frame, deterministic via seeded `mulberry32` — any frame re-renders identically.
- Continuous worlds + a `shots` list (`{t0,t1,cx,z,cx2,z2,world}`) with eased interpolation; character speed read from the keyframe derivative, gait phase from accumulated distance. Acts 1–3 hold static, realistic desk framings (monitors standing on the desk under the same camera transform as the characters) and cut to fullscreen theater-mode stream shots with a big word-wrapped LIVE CHAT column — usernames, trolls, mods, a $5 donation — so every comment is readable.
- Poses are 14-key tables lerped per key with per-keyframe overrides; special branches (`lie`) swap the whole rig.
- Light is anchored to the rig: the torch beam starts at the exact on-screen torch tip (lean rotation + step bob applied), and dark scenes re-pass lit characters at low alpha so strokes never drown in the background.
- Everything ships as a browser-playable single file: the same engine/story/audio modules run in Node (render) and in the page (player).
