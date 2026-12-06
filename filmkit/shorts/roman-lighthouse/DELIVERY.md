# DELIVERY — Episode 1: What Did a Lighthouse Keeper Actually Do All Day?
## THE LIGHTHOUSE KEEPER — a day (and night) in the life · Point Reyes, c. 1888

**Film:** `out/keeper_2_5d.mp4` (2.5D master, split lossless as `keeper_2_5d_part0.mp4` + `keeper_2_5d_part1.mp4`, rejoin: `out/rejoin.sh`) · `out/keeper_2d.mp4` (flat)
**Spec:** 1920x1080, 30 fps, H.264 yuv420p + AAC mono, 704.59 s (11:45), revision 4 per-cue voice sync. One-file architecture: `keeper.js` (engine copied from the kit's fog.js; story rebuilt; `rig.js` untouched).

**Revision 3 (script v2 rebuild):** narration replaced wholesale with "Fixed Script v2" (10 segments, 1,254 words verbatim, re-voiced with Kokoro `bm_george` @ 0.62 and re-timed: LEAD 8→1 so the first spoken word lands at ~1 s). Cold open at second 0 (black + amber flash sweep, no title card, no full-screen disclaimer — the full-screen disclaimer box is now a 3 s lower-third inside the Map chapter, and the title is a 1.5 s overlay inside the hook). Chapters reordered by rising stakes: hook → map → morning → fuel → repairs → sunset/night → fog → earthquake → Kate Walker → ending (sunset/night and fog swapped). The "thirteen minutes" loop opens in the hook and is paid off in Chapter 6 with a corner timer running 00:00→13:00. New card sets per chapter: log-fragment cards + 4 KEEPERS × 6-HOUR WATCHES + three question cards in the Map; APPROVED items stamping in one at a time in Ch1; 216 STEPS / 2 × 5-GALLON CANS / rotated MAY HAVE stamp / 1,000+ GLASS PRISMS / Light-House Board oil-ledger quote in Ch2; three dated repair quotes (20 Jul, 1 Sep, 6 Sep 1888) + 226 SACKS OF COAL in Ch3; 1 REVOLUTION EVERY 2 MINUTES / ONE FLASH EVERY 5 SECONDS / 170-POUND WEIGHT LIFTED 9 FEET / ABOUT 5 TIMES ON A 12-HOUR NIGHT in Ch4; four dated fog quotes (1, 2, 5, 14 Jun 1888) + 60 MPH / 133 MPH + RECONSTRUCTION tag in Ch5; ABOUT 24 FEET — NPS / ONLY DAMAGE / HOW IS NOT RECORDED / PROBABLY / ONLY 13 MINUTES OFFLINE in Ch6; 35 YEARS / WOUND EVERY 3 HOURS (RATED FOR 5) / "so as to take no chances" quote / ≈ 50 RESCUES in Ch7; ONE FLASH EVERY 5 SECONDS in the ending with the 24-hour clock spinning. Hook card carries a draining 2:20:00 countdown bar. One card at a time (temporally scheduled; layout guard enforces). End card now: next-job tease + "Follow for more forgotten jobs." + NPS/LHB sources + "Some scenes are reconstructions."

**Revision 2 (user fix list):** log-quote cards now use only verbatim 1888 log entries (June 2 siren/Hussey, June 5 "four cogs broke", Sept 1 "worked till 12 mid"); "226 sacks of coal" relabelled as one entry (16 Mar 1888); lens/brightwork card dated 21 Oct 1888; "TYPICAL PRACTICE" tags removed from keepers/wicks card (kept only for hoist "may have"); sources line lists NPS pages + Light-House Board instructions (Coast Guard removed); hedges added for salt spray ("keepers wrote"), the two keepers relifting the drum ("by one account"), and the wake time ("after midnight"); caption crossfade removed; Fresnel lens redrawn as a brass-framed prism-ring drum with a sweeping bright panel; stair cutaway gained handrail, window slits and a lantern room; desk scene dressed (window glow, shelf, oil cans); S6/S7 flame scaled to the lantern room; S9 figure moved onto the ground line at ~27% frame height; flat rim now single-draw (no doubled eyes).

## Voice — no spoken voice in the mp4s
Per AGENT_GUIDE.md §2, the delivered mp4s carry **SFX only**. Narration audio is
**Kokoro TTS, voice `bm_george`, speed 0.62, fully local, no API key, no ElevenLabs**.
Regenerate: `KOKORO_SPEED=0.62 node gen-voice-kokoro.js` (reads `narration.json`,
writes `voice_1..10.mp3`), then mux with `out/keeper_mix_voice.sh` against
`out/keeper_sfx.wav`. Caption timing: `out/keeper_captions.srt`. Full cue sheet
with per-line fact status: `out/keeper_voiceover_cues.txt`.

**Runtime note:** 11:29 delivered vs the 12-minute target. Timing is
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
- [x] Contact sheets deep + flat (`out/sheet_{deep,flat}_0..6.png`), compared against `reference/`
- [x] `node keeper.js check` → "layout guard: no overlaps"
- [x] `keeper_2_5d.mp4` + `keeper_2d.mp4`, frames verified from the encoded mp4s (26 frames, deep + flat)
- [x] `keeper_captions.srt`, `keeper_voiceover_cues.txt`, `keeper_sfx.wav`, `keeper_mix_voice.sh`
- [x] This note: no spoken voice in the default mp4s (guide §2); fact status above

## Voiced delivery (revision 4 — per-cue sync)
Revision 3's voiced track used one block clip per section with captions placed
by word-proportion; viewers reported drift (captions ahead/behind the voice),
truncation, and a sluggish read (speed 0.62). Revision 4 fixes all three:
- Voice regenerated with Kokoro bm_george at **speed 0.8**, **one clip per
  caption cue** (161 clips, `vcp/vc_*.mp3`, silence-trimmed) —
  `gen-voice-cues.js`, durations in `vcdur.json`.
- keeper.js bakes the measured cue durations (`CDUR`) and places every caption
  at exactly its clip's start; section lengths derive from the clips, so
  captions can no longer drift. Title card is anchored to the hook payoff
  line ("…I'll show you the thirteen minutes…").
- `out/keeper_voice_build.sh` assembles `keeper_voiceover.wav` (704.59 s) from
  the per-cue clips at caption times; `out/keeper_mix_voice.sh` ducks it into
  the SFX bed (threshold 0.03, ratio 6, release 350 ms, voice weight 1.6).
- Masters re-rendered at the new timing: **704.59 s = 11:45** (was 684.64).
  Verified: speech −22.9 dB at cue starts vs −59.2 dB in gaps; encoded frames
  re-checked (title card, end card, quake clock) in 2.5D and flat.
- The SFX-only mp4s remain the guide §2 default delivery; the voiced set is
  the review-friendly variant.
