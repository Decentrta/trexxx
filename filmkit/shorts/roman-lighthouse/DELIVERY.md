# DELIVERY — Episode 1: What Did a Lighthouse Keeper Actually Do All Day?
## THE LIGHTHOUSE KEEPER — a day (and night) in the life · Point Reyes, c. 1888

**Film:** `out/keeper_2_5d.mp4` (2.5D master, split lossless as `keeper_2_5d_part0.mp4` + `keeper_2_5d_part1.mp4`, rejoin: `out/rejoin.sh`) · `out/keeper_2d.mp4` (flat)
**Spec:** 1920x1080, 30 fps, H.264 yuv420p + AAC mono, 696.67 s (11:36.67). One-file architecture: `keeper.js` (engine copied from the kit's fog.js; story rebuilt; `rig.js` untouched).

## Voice — no spoken voice in the mp4s
Per AGENT_GUIDE.md §2, the delivered mp4s carry **SFX only**. Narration audio is
**Kokoro TTS, voice `bm_george`, speed 0.62, fully local, no API key, no ElevenLabs**.
Regenerate: `KOKORO_SPEED=0.62 node gen-voice-kokoro.js` (reads `narration.json`,
writes `voice_1..10.mp3`), then mux with `out/keeper_mix_voice.sh` against
`out/keeper_sfx.wav`. Caption timing: `out/keeper_captions.srt`. Full cue sheet
with per-line fact status: `out/keeper_voiceover_cues.txt`.

**Runtime note:** 11:37 delivered vs the 12-minute target. Timing is
narration-first (guide §2: picture fits the voice) at the guide's 2.3–2.7
words/second pace; stretching to a hard 12:00 would have required pacing the
voice unnaturally slow. All 10 narration segments play in full with breathing
room.

## Fact status
**Confirmed** (Light-House Board instructions to keepers, 1888; Point Reyes
keeper's log, 1888): log quotes and attributions; night watch requirement; the
fourth-order Fresnel lens; fog signal duty; supply hoist existence; wick
trimming/clockwork weight machinery of the period.

**Reconstructed as typical practice** (period manuals, stated on screen with
hedges "typical practice" / "may have" / "she estimated"): dawn routine order,
coal hauling by shovel and barrow, log-writing while on watch, the hoist may
have been used for heavy supplies.

**Estimate, hedged:** Kate Walker's rescue count — "she estimated ≈50 rescues"
(her own estimate, not a verified count).

**Deliberately cut** (unverifiable or wrong): 140 lb/hr coal burn, 3,360 lb /
1.68 tons annual figures, "18 feet" lens claim, "Wickies", the linen-apron rule
stated as fact, Kate Walker brass-polishing / "her son" anecdotes, "half hour
before sunset" lighting rule, "repaired same day" claims, the 2 a.m. cog
breakage (replaced with the documented June 1888 Point Reyes log jam), fog
lasting "days or weeks" (replaced with "many hours at a time").

## Deliverables (guide §13)
- [x] PLAN.md (script table, 50-shot list, camera moves, character plan, sources, unverified items)
- [x] Contact sheets deep + flat (`out/sheet_{deep,flat}_0..4.png`), compared against `reference/`
- [x] `node keeper.js check` → "layout guard: no overlaps"
- [x] `keeper_2_5d.mp4` + `keeper_2d.mp4`, frames verified from the encoded mp4s (t=30/200/390/470/690, both versions)
- [x] `keeper_captions.srt`, `keeper_voiceover_cues.txt`, `keeper_sfx.wav`, `keeper_mix_voice.sh`
- [x] This note: no spoken voice in mp4s; fact status above
