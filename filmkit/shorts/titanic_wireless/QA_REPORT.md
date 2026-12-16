# QA_REPORT — On Watch ep. 1 (titanic_wireless)

Status: ALL CHECKS PASS — one kit gate waived by the human: the 12 reference specs remain
`est.` (no photographs available in this sandbox); the final render was made with `--draft`
clearing only that gate, with the specs exactly as approved on every sheet in earlier rounds.

## Ladder

- Steps 1–5: PASSED, 0 fix iterations. Re-run green after the loudness-matched re-import.
- Final: 74 shots, 1103 words, 391.5 s runtime, speech 341.5 s (124 cues) → 50 s designed
  inter-cue silence; 193 wpm of speech. `kitCheck: shots, cues, intents, places all consistent`.
- Voice: 124 clips, cues.json verified equal to narration.json via buildCues (0 mismatches).

## Audio loudness (fixed after the first final render)

- Clip-level spread before: **16.6 dB** (mean volumes −33.5 dB vc_3_9 … −16.9 dB vc_7_3);
  after: **0.10 dB** (−17.6 … −17.5 dB), every clip within the ±1.5 dB check of the −17.5 dB
  target. 78 of 124 clips touch the −1.5 dBFS true-peak limiter (transients only; crest ≈ 16 dB).
- Final MP4 before: max_volume **0.0 dB** (hard clipping), integrated **−6.0 LUFS**;
  after: max_volume **−1.5 dB** (check requires ≤ −1.0), integrated **−15.7 LUFS**
  (target ≈ −16), true peak −1.5 dBFS, level uniform across the runtime
  (−18.0 … −20.2 dB mean per sampled segment).

## Fixes (exception log, this round)

- `import-voice.js`: loudness matching added — silence-trim to a float temp, measure
  (volumedetect), apply gain inside one float graph with `alimiter` −1.5 dBFS safety,
  iterative correction (max 4 passes) because the limiter shaves the mean on hot clips,
  single mp3 encode, then verify: import FAILS if any clip's mean is > 1.5 dB off target,
  and prints the spread. Env: VOICE_TARGET_DB (default −17.5), VOICE_TOLERANCE_DB (1.5).
  −17.5 is the highest target the limiter floor permits for this voice (a −15 target
  failed the check on 15 clips, worst floor −18.2 dB mean).
- `render.js` audio chain rebuilt: voice gain (was volume=2.0) removed — levels are set by
  import; no gain via 16-bit temp files (the duck pre-pass writes a FLOAT temp; on a modern
  ffmpeg everything runs in one float graph); `amix` replaced by `amerge=inputs=2` + `pan`
  fixed sum with `apad` on both inputs (amix's normalize/dropout changed the voice level
  when streams started/ended — this was the source of the clipping); chain ends with
  `alimiter` −1.5 dBFS (AAC overshoots ~0.3 dB, so the final max lands ≤ −1.0).
- `render.js` now checks the final mp4: volumedetect max must be ≤ −1.0 dB (throws
  otherwise) and prints mean + integrated loudness (ebur128, last summary line).
- Voiceover staging rebuilt without any amix: each loudness-matched clip front-padded to its
  cue slot, exact-length float pieces, concat (the previous amix staging was the source of
  the 0 dB peaks in the voice track itself).
- Voiceover staging sync fix (voice ran ~1 s ahead of the captions): the piecewise builder
  started its concat clock at the first cue instead of 0, shifting every clip 1.0 s early
  (old first speech onset 0.01 s vs cue 1.00 s). Piece 0 now spans [0, d1) and each clip is
  delayed by dᵢ − sᵢ within its own piece. Verified against the srt: first speech onset
  1.01 s (cue 1.00), and spot checks cue 31: 88.30 vs 88.09, cue 65: 204.09 vs 203.88,
  cue 101: 309.40 vs 309.19, cue 121: 367.61 vs 367.15 — speech lands on or just after its
  caption everywhere (max +0.46 s). The mp4 re-render matches (cue 65/121 identical to the
  voiceover measurements); caption diff still DIFF EMPTY.
- `make_description.js`: chapter formatting printed `3:60` when rounding hit 60 s; now
  rounds total seconds first (4:00).
- ffprobe shim rebuilt for this sandbox (`/tmp/ffprobe.sh`, not in repo).

## Deliverables

1. Caption diff: `DIFF EMPTY — captions match the voice-over word for word` (1104 words).
   Command: `node ../../check_captions.js script.txt out/titanic_wireless_captions.srt`.
2. Contact sheets: 8 sheets, 66 frames at ≤6 s spacing to the end:
   `qa/sheet_qa_1.png … qa/sheet_qa_8.png`.
3. blackdetect: `out/blackdetect.txt` — 0 black spans ≥0.1 s at pix_th 0.10. Nothing to explain.
4. Runtime report: length 391.54 s (6:31.54); 1103 spoken words; 193 wpm of speech; speech
   341.5 s (124 clips) → 50 s of inter-cue silence by design (tails: 3 s, last tail 5 s);
   audio AAC 160 kb/s stereo, video H.264 1920×1080, 32.3 MB, max −1.5 dB, −15.7 LUFS.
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
