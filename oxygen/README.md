# OXYGEN — a stickman deep-sea horror film

A ~6:40 no-dialogue animated film. Fully procedural: every frame is drawn by
`engine.js` (deterministic, seeded), the score is synthesized by `audio.js`,
and the screenplay is pure data in `story.js`. Watch `oxygen.mp4`, or open
`player.html` in any browser for the live rendered version with sound.

## Logline

The last awake crewman on a sinking submarine must keep a hidden 11-year-old
stowaway alive on 30 minutes of air — while following a captain's voice that
has been a tape recording the whole time, and knocking on the hull that turns
out to be the rescue team he's been sealing out.

## The four story rules

- **Stakes** — Marek, the engineer nobody thanks, and ILA (11), who was never
  on the crew list. Her lungs are smaller than his: every minute he burns, she
  runs out first. Two HUDs: his gauge and hers.
- **Big question** — who is banging on the hull, and why does it answer him?
  He taps three times. It taps back. Then it taps *before he finishes*.
- **Head fake** — the film trains you to fear the banging and Rule 1
  (DO NOT OPEN THE AIRLOCK). The reveal: the banging is the rescue team's hand
  tools, the captain's voice is a tape keeping him calm, and the flooding is
  his own fault — he opened the rusted blow valve trying to surface.
- **Rehook** — the drill breaks through at the last second, a diver's glove
  reaches through the water, the O2 gauge reads an impossible number, and the
  end card opens **DAY 2: THE AIR WAS NEVER THE PROBLEM.**

## Structure (timestamps)

| t | Beat |
|---|------|
| 0:00 | Cold open. Black. Hull groan. Red strobes. O2: 30:00. Marek wakes. |
| 0:10 | Three knocks on the hull. |
| 0:26 | The torpedo bay: ILA. She was never on the crew list — six days hidden. |
| 0:44 | He taps three times. It taps back. |
| 0:58 | He opens the blow valve to surface. It was rusted open. Leaks begin. |
| 1:10 | The three rules appear: DO NOT OPEN THE AIRLOCK / THE SONAR IS LYING TO YOU / TRUST THE CAPTAIN'S VOICE. |
| 1:34 | The crawl to the control room. Leaks jet from pipe seams. The sonar blip teleports — the sonar is lying. |
| 2:20 | The knocking becomes rhythmic. Intercom: "DO NOT RESPOND TO IT." The voice knows. |
| 2:45 | Her lungs: nine minutes. His gauge: twenty-two. |
| 3:15 | The loudest barrage. He sprints to the airlock and hammers the wheel shut himself. |
| 3:48 | "STAY HERE." He leaves her on the bench. |
| 4:00 | The intercom calls his name: "MAREK. COME TO THE CONTROL ROOM." |
| 4:22 | The captain — dead for hours, tape recorder still turning. He presses STOP. The voice keeps talking. Twice. The third time, silence. |
| 4:56 | The sonar printout: the banging signature is HAND TOOLS. The rescue team. The valve he opened. The water was him. |
| 5:30 | The run back through chest-high water. Her lungs: sixty seconds. |
| 5:52 | He hammers the welds off, spins the wheel. |
| 6:08 | The rescue drill bites through. White light. A glove reaches through the water. |
| 6:20 | The O2 gauge reads an impossible number. Black. DAY 2. |

## Cast

- **MAREK** — the engineer. Heavyset, glowing cyan O2 band on his wrist.
- **ILA** — 11, pigtails, clutching a crayon drawing of the sub surfacing.
- **THE CAPTAIN** — found dead at the console, tape recorder in hand.
- **THE DIVER** — a dark silhouette and a helmet lamp, at the very end.
- **THE BANGING** — never a character. The scariest thing in the film is a knock.

## The set (every object is real submarine hardware)

Airlock hatch with spoke wheel + hazard ring + weld blobs, torpedo tubes with
cross-handles, blow-valve with turning wheel + pressure gauge, ceiling pipe
runs with brackets and catenary conduit cables, floor grating, pipe bench,
repeater sonar screen + control-room console (three live screens, big scope,
captain's chair), red emergency strobes with light cones, leak jets, flood
water with surface wobble, floating debris and bubbles, knock ripples on the
hull, welding sparks, the drill beam, and three always-on HUDs: O2 REMAINING,
ILA, and DEPTH.

## Movement rules

- Any character that translates faster than walking speed automatically gets a
  full stepping gait (alternating legs, knee fold, body bob, arm swing) driven
  by cumulative distance — no floating, no sliding.
- Wading through deep water visually slows everyone down; the water tints
  their legs.

## Files

- `oxygen.mp4` — the film (6:40, 1080p30, h264 + AAC)
- `player.html` — self-contained browser player
- `engine.js` / `story.js` / `audio.js` — deterministic renderer, screenplay-as-data, procedural score
- `build.js` / `render.js` — rebuild the player / re-render the film
- `thumbnail.jpg` — poster frame

## Rebuild

```bash
npm install            # skia-canvas, ffmpeg-static, dejavu-fonts-ttf
node render.js         # ~10 min, writes oxygen.mp4
node build.js          # writes player.html
node preview.js '[2,64,130,381]'   # QA frames into preview/
```
