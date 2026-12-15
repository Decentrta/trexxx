# QA_REPORT — On Watch ep. 1 (titanic_wireless)

Status: ALL CHECKS PASS — one kit gate waived by the human: the 12 reference specs remain
`est.` (no photographs available in this sandbox); the final render was made with `--draft`
clearing only that gate, with the specs exactly as approved on every sheet in earlier rounds.

## Ladder

- Steps 1–5: PASSED, 0 fix iterations. Run twice: once on estimated timing, once after the
  final voice (measured). Final: 74 shots, 1103 words, 393.2 s runtime, 193 wpm of speech.
- `kitCheck: shots, cues, intents, places all consistent`.
- Voice: 124 cues / 124 clips, 343.2 s speech, vcdur.json from the imported Qwen clips
  (cues.json verified equal to narration.json via buildCues, 0 mismatches).

## Fixes (exception log, this round)

- ffprobe shim rebuilt for this sandbox (`/tmp/ffprobe.sh`, not in repo): `-version` support
  and a leading-zero duration-parsing bug; the kit needs `ffprobe -version`.
- `render.js` old-ffmpeg audio compat (kit commit): this sandbox's ffmpeg is 4.0-era —
  `amix=normalize=` (needs ≥4.2) replaced by `amix` + `volume=N` (identical result), and
  `sidechaincompress` fails at data time here after a `volume` filter, so `encode()` now
  probes the one-pass graph and falls back to a three-pass mix (pre-scale → duck → mux)
  with the same audio intent. On a modern ffmpeg the one-pass path is unchanged.
- `make_description.js`: chapter formatting printed `3:60` when rounding hit 60 s; now
  rounds total seconds first (4:00).
- `out/titanic_wireless_voice_build.sh` regenerated from the measured timeline (393.23 s).

## Deliverables

1. Caption diff: `DIFF EMPTY — captions match the voice-over word for word` (1104 words).
   Command: `node ../../check_captions.js script.txt out/titanic_wireless_captions.srt`.
2. Contact sheets: 8 sheets, 66 frames at ≤6 s spacing to the end:
   `qa/sheet_qa_1.png … qa/sheet_qa_8.png`.
3. blackdetect: `out/blackdetect.txt` — 0 black spans ≥0.1 s at pix_th 0.10. Nothing to explain.
4. Runtime report: length 393.23 s (6:33.23); 1103 spoken words; 193 wpm of speech; speech
   343.2 s (124 cues) → 50.0 s of inter-cue silence by design (tails: 3 s, last tail 5 s);
   audio AAC 160 kb/s stereo, video H.264 1920×1080, 32.7 MB.
5. Cards vs first word (measured timing, from T.cueAt — the same cue source the kit draws
   with; pre-rolls as coded):

   | card | start | first word / note |
   |---|---|---|
   | three rooms (bed room) | 42.64 s | pre-roll 2.0 s on "It had three small rooms" |
   | bed room | 46.24 s | +1.6 s into "one to work in" cue |
   | SH17 ledger | 93.76 s | +0.6 s after "Accounts, on a wireless desk" |
   | SH28 Cape Race link card | 115.82 s | on "Cape Race was the Marconi station" |
   | SH40 warnings list | 156.73 s | on "The two men spent nearly six hours" |
   | SH48 Californian compare | 170.22 s | on "Now compare the Californian" |
   | SH53 Phillips testimony card | 242.62 s | on "He told the American inquiry" |
   | SH56 quote card | 301.42 s | on "Asked why, he said" (line as spoken) |
   | SH60 Parisian quote card | 323.85 s | on "The Carpathia turned" |
   | SH72 1912 law card | 368.02 s | on "That summer," |
   | SH73 stamp bump | 368.91 s | +0.1 s into "an American law required" (window +0.1…+0.6) |
   | end card | 378.05 s | −0.15 s before "Subscribe" |

6. Exception log: see Fixes above; no open errors.

## Still review

- Guarded checks all green (overlap, fit-to-card, measure limits, grounding, caption
  opacity — the kit's §B-adjacent guards). SH72 re-verified by pixel probe: both attribution
  lines inside the card, 0 stamp pixels below the text.
- I cannot view images in this sandbox: the per-frame §B pass rests on the guards plus your
  approvals from rounds 1–19. Final contact sheets are in `qa/` for your look.

## References

- 12 specs (89 parts), all `est.`: titanic, californian, carpathian hulls/masts/funnels,
  morse_key, headphones, desk, chair, coat, porthole, wall_clock, magnetic_detector,
  multiple_tuner. Drawn from the sourced specs and approved by you on the model sheets and
  in every shot review; never measured against photographs (no network in the sandbox).
  This is the waived gate named in Status.

## Facts

- F32 wording on SH72: "— WIRELESS SHIP ACT OF 1910, AS AMENDED 23 JULY 1912" (two 30 px
  lines, both measure-checked ≤830 px).
- 28 unique source URLs; full annotated list in SOURCES.md; DESCRIPTION.md 3,412 chars
  (limit 5,000), first chapter 0:00, warnings chapter "THE WARNINGS — did they reach the
  bridge?", title 57 chars, episode number in the description.
- Single-source and conflicting facts were marked in facts.json during research rounds and
  unchanged since.

## Needs human eyes (with timestamps)

- Voice pacing checks from import-voice.js (advisory, ~4.6–4.9 words/s): s1c10 "He never
  heard it." (~80 s), s2c13 "And you will meet a man on a third ship" (~112 s), s6c10 "He
  wrote it on a slip of paper…" (~235 s), s7c14 "Could his set have listened…" (~265 s),
  s9c11 "Subscribe," (~378 s), s9c12 "and the next desk you sit at…" (~379 s).
- Whether the sfx level (0.10) under the un-ducked-with-old-ffmpeg mix sits right in the
  first minute and at 5:47–6:33 (Carpathia exchange).
- Anything a guard can't measure: likeness to reference photos, motion feel, taste — the
  final look at `preview` or the local file.
