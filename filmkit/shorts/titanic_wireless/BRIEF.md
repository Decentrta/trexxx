# BRIEF.md — Titanic rebuild: "What did a Titanic wireless operator actually do all day?"

**Script and shot plan approved by the human, 14 Dec 2026** (script changes 1–4 as proposed by the
agent, "six of them" → "five of them" with the British Report's five ships, SH40/SH46/SH64/SH65
re-anchored to the approved lines; F20/F23/F30 claims updated to match).

On Watch, episode 1 (rebuild from scratch). About 7.6 minutes, 1,103 spoken words, 9 sections.
Read `filmkit/START_HERE.md` first; this page is only what is specific to this episode.

## What's in this folder

| File | What | State |
|---|---|---|
| `script.txt` | the narration with loops, payoffs, fact ids and [VIS] notes | passes `script_lint.js` (0 errors); approved by the human 14 Dec 2026 |
| `narration.json` | built from script.txt by `build_narration.js` | rebuild after any script change |
| `facts.json` | 32 claims with status and sources | see "to verify" below |
| `CAST.md` | every person: age, uniform, props, rig settings, poses; the scale table | costumes partly estimated, see the marks |
| `SHOTPLAN.md` | 74 shots anchored to their opening words, with framing, depth and motion | approved by the human 14 Dec 2026 |

Real objects (in `filmkit/refs/`, all **draft**): `titanic`, `carpathia`, `californian`,
`morse_key`, `magnetic_detector`, `multiple_tuner`. Look at each model sheet
(`node ../../refsheet.js <id>`) next to a photograph before building shots with it.

## To verify before the final video

1. **F30**: who wrote the position slip, and the exact words "a little slip of paper". Re-open
   the Bride and Cottam testimony.
2. **Ages not sourced yet**: Evans (~20), Captain Smith (62), Captain Rostron (42).
3. **Costume estimates** in CAST.md: compare the uniform with the Phillips portrait and Fr.
   Browne's photograph of the Marconi room.
4. **Reference parts marked est.** (funnel and mast positions on Carpathia/Californian, the parts of
   the key, Maggie and tuner): fix against photographs, then set status "verified".
5. Every inquiry quote in facts.json against titanicinquiry.org.

## Voice

* Drafts: Kokoro (`gen-voice-cues.js`, KOKORO_SPEED=1.0).
* Final: the On Watch narrator (Scottish voice) with `qwen_voice.py` on the RDP server, about
  2 h 20 min for this episode on its CPU. Steps: `VOICE_GUIDE.md` §6–7.

## Order

script approved → facts verified → refs checked → SHOTPLAN approved → build `titanic_wireless.js`
from `shorts/_template` → `bash ../../ladder.sh titanic_wireless` until green → stills checked
against `EPISODE_STANDARD.md` §B → voice → final video → QA files.

## Do not show

The sinking, people in the water, bodies, injuries, panic. No icebergs beside or touching the
Titanic; ice appears only on charts or far off. End card: "No sinking or casualties are shown."
