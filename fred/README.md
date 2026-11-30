# THE FRED PROBLEM

A 6:00 procedural stickman thriller rendered 100% in code — no footage, no
images, no AI video. Every frame is drawn deterministically by a Canvas 2D
renderer (`renderFrame(ctx, t, S)`); the soundtrack is synthesized offline.

Built on the parent repo's `filmkit` starter (`rig.js` reused as-is). The
hook is the job everyone has had: the training manual with one rule that
makes no sense — here, *"if a caller asks for 'Fred,' convince them Fred is
not here. Do not transfer the call."*

## The story

A new hire's first night shift. The first call asks for Fred; he lies, and
the manual's rule one is already broken. 212 names in the directory, search
"FRED" — 0 results. But 34 Fred calls come in tonight. The supervisor slides
him a cassette found behind desk 14; the voice on it says *someone is still
on hold.* Then the calls stop coming from outside: caller ID reads
**INT — DESK 14**. The wall clock has said 03:33 for 40 minutes. The doors
lock until shift end. Every phone on the floor lights up at once, one line
stays live, and the last caller is crying in the rookie's own voice:
*"I don't want to be on hold anymore."* He presses TRANSFER. The lights go
out. The voice says *"thank you for letting me in"* — not from the headset,
from inside the room. The screen greets him: **WELCOME BACK, FRED.** The log
flips itself — TRANSFERRED: 1. Morning comes, the day shift files in, he
doesn't respond to his name, a new hire gets the same manual — and her
hand drifts toward the green button, framed exactly like his was.

## Act table

| Time | Act | Beat |
|---|---|---|
| 0:00–1:00 | ONE — the rule | Cold hook: the green TRANSFER button, trembling hand. "8 HOURS EARLIER." First Fred call, first lie, search returns 0, 34 Fred calls queued. |
| 1:00–2:00 | TWO — the cassette | Call 9 is the same voice: "he told me to call this line." The supervisor walks over with a cassette found behind desk 14. On the tape: "after this call, someone's still on hold." A voice that isn't Fred: "…is he there?" |
| 2:00–3:00 | THREE — inside the building | The calls stop coming from outside. Caller ID: INT — DESK 14. Desiree answers her own phone. The clock is stuck at 03:33. Doors lock until shift end. The supervisor's desk is empty. |
| 3:00–4:00 | FOUR — the queue lights up | Every phone on the floor rings at once. One line stays live. "He's standing behind you." HOLDING: 34 YRS. The last caller is crying in his voice. He presses TRANSFER. |
| 4:00–5:00 | FIVE — the guest | Dark rows, emergency lighting. "Thank you for letting me in." Not from the headset. WELCOME BACK, FRED. The door unlocks — he can leave. The log flips itself: TRANSFERRED: 1. He tears the headset off. The voice continues. He sits back down. |
| 5:00–6:00 | SIX — the new hire | Morning. The day shift files in. He doesn't respond to his name. A new hire, the same manual, the insert: *IF A CALLER ASKS FOR YOU BY NAME… HANG UP — added in hand.* Her call asks for Fred; she says there's no Fred here — and reaches for the button, framed like frame one. Final card: the transfer log lists 34 names before his. |

## Craft rules honored (from the filmkit post-mortems)

- **True scale / never floating** — desk 1 and desk 14 seat heights, the
  floor line in the dark rows, and the badge-reader door are all real
  surfaces; verified by pixel probes, not by eye.
- **Gait, not slides** — the rig's no-slip cycloid gait drives every walk
  and run; mirrored `walkL`/`runL` poses for leftward movement.
- **Props glue to hands** — the cassette is drawn from the carrying hand's
  debug point across the whole carry → handoff → desk arc (`d 39.3 px`
  between the two hands at the t=109 exchange).
- **Characters face each other** — supervisor hands off across the desk,
  desks face each other in rows, nobody stares down the lens.
- **Distinct silhouettes** — the supervisor is taller with a pale palette,
  Desiree and the new hire have hair accessories and different builds;
  the day-shift extras vary in height.
- **Diegetic middle ground** — no narrator: the radio bed, the found
  cassette tape, the phone rings and the police-scanner-style line noises
  carry the story between captions (rule: sound inside the world).
- **Emissive after darkness** — the UI glow, red clock, emergency strips,
  green WELCOME display and the transfer button all draw after the
  darkness/grade pass (`drawEmissives`) so they burn through.
- **Deterministic** — every random pass seeds from
  `mulberry32(floor(t*30)*131 + 17)`. Same `t` → same frame, always.

## QA gates (all green)

```bash
node sweep.js     # 206 frames, 0 errors
node probe1.js    # 20/20 PASS: feet planted (desk 1/desk 14/dark rows/
                  # day shift), phone at ear, press on the button, badge
                  # reach, handoff pair, cassette pixels, inserts, UI glow
node crop.js 3 20 30 74 97 113 148 155 171 190 214 241 256 284 305 329 335 346
node thumb.js     # thumb probe: brightness + red accent — PASS
```

## Rebuild

```bash
npm i skia-canvas ffmpeg-static dejavu-fonts-ttf   # once (or use parent repo's node_modules)
node render.js        # → fred.mp4 (6:00.00, 1920×1080, h264+aac)
node build.js         # → player.html (self-contained: rig+engine+story+audio inlined)
```

## Deliverables

| File | What |
|---|---|
| `fred.mp4` | the film — verified: `Duration 00:06:00.00`, `1920x1080 yuv420p 30fps` + `aac 44100 Hz stereo`; 56 cues + 7 beds, continuous sound end to end |
| `player.html` | the browser player — ▶ PLAY WITH SOUND, renders live via `renderFrame`, audio via `window.__FREDaudio` |
| `thumbnail.jpg` | poster frame (t=214.5, the transfer press) + title/tagline, brightness-lifted |
| `audio.wav` | synthesized soundtrack (exactly 6:00.000, length-checked against `S.duration` before muxing) |
