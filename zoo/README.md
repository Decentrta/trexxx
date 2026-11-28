# THE ZOO PROTOCOL

*a stickman thriller — 6:48, 1920×1080, 30fps, fully procedural (code-rendered visuals + synthesized audio)*

Wexley Zoological Gardens. A new keeper's first night shift. Fifteen rules are
taped to the breakroom door. Rule #1: **there are no rabbits in this zoo.**
Rule #6: **there is no aquarium.** By morning the keeper knows what the zoo is
actually for — and what a broken rule costs.

## The film (6 acts)

| Act | Time | Chapter | Beat |
|-----|------|---------|------|
| 1 | 0:00–1:08 | THE LIST | The keeper arrives, reads the 15 rules. Rule #1 slams in. |
| 2 | 1:08–2:16 | FIRST SIGHTING | Yard count: every enclosure empty. Then something moves in Hutch 7. Its eyes turn red. |
| 3 | 2:16–3:24 | THE TICKET | A smiling staff member appears from nowhere and offers a ticket to the aquarium. Rule #6: refuse. |
| 4 | 3:24–4:32 | BROKEN RULE | Power dies, the roster shows a keeper who "died 2019", rabbits are loose in the open — and Hutch 7 is empty. |
| 5 | 4:32–5:40 | THE PROTOCOL | Behind the lockers: a flooded containment wing. Six tanks, six hanging silhouettes that turn to look. The specimen count ticks up by one. |
| 6 | 5:40–6:48 | THE NEW KEEPER | The keeper rewrites Rule #1 — *"THERE IS NO ZOO."* Dawn. The 6 AM shift walks in, smiling. A rabbit follows him to the gate. |

## Files

- `story.js` — the whole film as data: shots, keyframed characters, rabbits,
  rule cards, radio dispatch lines, captions, chapters, FX and audio cues.
- `engine.js` — deterministic renderer (`renderFrame(ctx, t, S)`): four worlds
  (gate / yard / breakroom / aquarium), pose-keyframe stick rig, rule-card
  overlay, dispatch radio panel, tanks, film FX.
- `audio.js` — procedural soundtrack: night beds, radio beeps, PA chimes, tank
  bubbles, stings.
- `render.js` — render pipeline: `node render.js` (full MP4 + player), 
  `node render.js --still 26,110` (review stills), `node render.js --player`.
- `zoo.mp4` — the finished film.
- `player.html` — offline player (open in a browser, ▶ PLAY WITH SOUND).

## Watch

Play `zoo.mp4` directly, or open `player.html`.
