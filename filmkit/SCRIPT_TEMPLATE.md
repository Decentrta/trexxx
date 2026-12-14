# SCRIPT_TEMPLATE.md — the universal script for "What did a ___ actually do all day?"

For the human and for any AI agent writing or reviewing a script for this channel. Read it with
`SCRIPT_REVIEW_2026-12-14.md` (what went wrong before) and the worked example
`examples/titanic_wireless/script.txt` + `facts.json` (a full script that passes every check).

`node script_lint.js script.txt --minutes 8 --facts facts.json --against ../*/script.txt` checks the
mechanical rules below (codes S1–S16). It cannot judge whether the script is *good*: that is the
read-aloud test at the end, and the human.

---

## 1. The format in one paragraph

One forgotten job. One real person (or two). One day, told from the inside. Every claim from a
record you can point to. The title asks a plain question ("What did a Titanic wireless operator
actually do all day?"); the cold open shows the one moment when that ordinary job suddenly
mattered; the body is the ordinary day, told so that each part *causes* the next; the peak is that
moment again, now understood; the answer gives the job back to the viewer in one memorable line.

## 2. Why the structure looks like this (what the research says)

* **The first 30 seconds decide.** YouTube's own "Intro" figure is the share of viewers still
  watching after 30 s, and a high value usually means the opening matched the title and thumbnail.
  So the cold open must deliver the thumbnail's promise at once, and the promise section
  must start before ~45 s.
* **One hook is not enough.** Strong videos repeat a hook → payoff → new hook cycle all the way
  through. Here, each one is an **open loop**: a specific question the viewer wants closed,
  opened before the previous one closes.
* **Cause, not sequence.** Parker and Stone's rule from South Park: if the beats join with "and
  then", it's boring; join them with "but" or "therefore". A list of true facts is not a story.
* **Pace.** Narration usually sits around 130–160 words a minute. Below about 120 it starts to
  feel slow. Our old builds ran at about 110 overall: that was dead air, not calm.
* **Story beats an encyclopedia.** History scripts fail when they read like a run of names and
  dates with nothing at stake. One open question kept alive to the end fixes most of that.
* **Don't make the words a template.** YouTube does not monetise *inauthentic* content: generic,
  repetitive or template-based videos. Narrated videos that differ only superficially are named
  as an example. Keep the **format**; write **new words** every time. S12 checks this.

## 3. The skeleton (8-minute film ≈ 1,050–1,250 spoken words)

| # | Section (`## NAME`) | Time | Words | Job | Must contain |
|---|---|---|---|---|---|
| 1 | `COLD OPEN` | 0:00–0:35 | 60–95 | The moment the job mattered, as a mystery | First sentence ≤ 16 words (ideally ≤ 10): a thing, a line of dialogue or an action. Not a date. Stakes in plain words. Loops B and C open. |
| 2 | `PROMISE` | 0:35–1:15 | 80–120 | The title question + what they'll get | `[LOOP A: the title question]`. Who/where in ≤ 2 sentences. 2–3 *specific* promises (things they'll see, not abstract questions). The viewer put in the job ("Put on his headphones…"). |
| 3–4 | ACT 1: the routine (2 sections) | 1:15–3:15 | 150–190 each | The ordinary day, made strange | Each section: a concrete task → a surprising detail → **but** → a new question at the end. |
| 5 | ACT 2: the tool / the system | 3:15–4:15 | 150–200 | How the thing worked, and its limit | One mechanism explained through what it *does to the person*. A contrast (another desk, another place). |
| 6 | `TURN` (any name) | ~4:15–5:15 | 150–200 | The complication | A conflict in the record, a rule, a second person, a choice. The film changes direction here. |
| 7 | ACT 3: pressure | 5:15–6:15 | 150–200 | The same job, under strain | Pays off the cold open's mystery (loop C or B). |
| 8 | `PEAK` (any name) | 6:15–7:10 | 130–170 | The moment, now understood | The emotional high point. Keep it concrete: hands, words, minutes. |
| 9 | `ANSWER` | last 60–80 s | 90–130 | Answer the title, leave one line | Title question repeated → plain answer (3–5 verbs) → one-line thesis → consequence → final image that echoes the first → **one** call to action ≤ 20 words, with a reason. No new facts. `[PAYOFF A]`. |

Shorter film: drop one ACT 1 section and merge TURN into ACT 2; keep everything else. Shorts
(≤ 60 s): COLD OPEN (1 line) → 3 beats joined by *but/so* → ANSWER line. No CTA sentence.

## 4. The loops (the thing that keeps people watching)

Write the loops **before** the prose. A loop is a question the viewer now wants answered.

```
[LOOP A: what did they actually do all day?]          opens in PROMISE, pays off in ANSWER (the title)
[LOOP B: what was he so busy with?]                    opens in COLD OPEN, pays off ~25–40%
[LOOP C: why did the ship next door hear nothing?]     opens in COLD OPEN, pays off ~70–80% (the stake)
[LOOP D: why did a third man still have his headphones on?]   PROMISE → PEAK
[LOOP E/F…: one per act, opened before the previous one closes]
```

Rules (S2–S4): loop A exists; the first loop opens within 60 words; every loop pays off; there are
at least 4; from PROMISE to ANSWER there is never more than ~40 words with no question open; a new
loop or payoff at least every ~260 words (~105 s). **Never cheat a loop**: a payoff must actually
answer the question that was asked. If the record can't answer it, the payoff says so plainly,
which is itself satisfying.

## 5. Inside a section: the beat card

```
SETUP     one concrete thing the person does, sees or holds          "Your day is a rota."
DETAIL    the surprising specific (a number, a quote, a rule)        "Bride took over at midnight, two hours early."
BUT       what complicates it                                         "But listening was only half the job."
THEREFORE what that causes                                           "So most of what went through this room had nothing to do with the ship."
REHOOK    the question that pulls into the next section              "But why was the pile so big that night?"
```

S6 fails a body section with no turn word in it (but / so / because / until / instead / though…).
The word isn't the point; the *causation* is. Read the section's first and last line: if the last
couldn't happen without the first, it's a story.

## 6. Hook formulas that fit this channel

Pick one per film and don't reuse its wording from the last film. Each needs a real, sourced fact.

| Formula | Shape | Example from our films |
|---|---|---|
| **The object** | This is a ___. It has one job. One day, nobody used it. | "This is a lever. Over it hangs a small metal collar." (Quintinshill) |
| **The line** | A real quote, then who said it, then why it shouldn't have been said | "Shut up, shut up, I am busy." (Titanic, worked example) |
| **The clock** | A number of seconds/minutes + what happens when it runs out | "This weight is sinking… It takes two hours and twenty minutes to fall." (Lighthouse) |
| **The gap** | Two numbers that don't fit, and a man in between | "Twenty seconds to send. A minute to find it. That gap was the plan. It did not hold." (U-boat) |
| **The wrong picture** | What you'd assume the job was → the one detail that breaks it | "The map she stood over was not a map. It was the whole fight." (WAAF) |
| **The two desks** | Same job, two people, one night, opposite outcomes | the Titanic peak, used as a hook |

Then, within the cold open: stakes in one plain sentence ("He never heard it."), and stop. Don't
explain. The explanation is the film.

## 7. Sentences for the ear (TTS and captions)

* Average 9–16 words; nothing over 30 (S5). Captions are ≤ 2 lines: long sentences fail `check` later.
* One name per sentence. Lists of 4+ names go on a **card**; the voice says the one that matters (S8).
* Numbers written as they are spoken ("two hundred and fifty"), so captions match the voice (S10).
* Quotes ≤ 25 words; cut to the line that carries the point (S16).
* Put the viewer in the job: "you", "your day", "put on the headphones" at least 3× (S15).
* No filler or meta: no "in this video", "today we", "let's dive in", "we will not show…" (S9).
  The do-not-show rule is followed by the *pictures* and stated on the end card, not in the voice.
* Respell hard names for the voice in a `[say: …]` direction and check the clip.

## 8. Honesty (non-negotiable)

* Every sentence that states a fact carries `[Fxx]` pointing into `facts.json` (S14 warns when a
  number or quote has none). `not-found` facts are an error.
* Single-source claims are hedged **once**, in ≤ 3 words ("by one account", "he said"). Conflicts
  are named as conflicts ("The accounts differ."); never quietly pick one.
* Sources are **shown** (cards, end card) and **not spoken**: "Wikipedia says…" is an S7 error;
  more than ~6 spoken attributions per 1,000 words is a warning.
* Staging is fine, inventing is not: what the picture adds (a lamp, a coat on a hook) is labelled
  ILLUSTRATION on screen. What the voice claims must be in the record.
* Interpretation is allowed when it is marked as interpretation and follows from sourced facts
  ("Nobody wrote down how big the pile got. But six hours is a long time for an office to be shut.").

## 9. The call to action

One sentence, in ANSWER only, ≤ 20 words, with a reason and **new wording each film** (S13, S12).
Not "If you want more forgotten jobs rebuilt from real records, subscribe." every time. Name the
channel now and then ("Subscribe to On Watch, and…"); the end card always shows the wordmark and
@OnWatchHistory (from `brand.js`), so the voice doesn't have to. Tie it to
the film's last image: "Subscribe, and the next desk you sit at will be one you have never heard of."

## 10. Packaging (write these with the script, not after)

* **Title**: keep the series question: "What did a ___ actually do all day?" (searchable, a
  promise). Optional tail with the hook: "… (and why he said 'shut up')".
* **Thumbnail**: the cold open's object or moment, drawn by the kit, + 2–4 words that are *not*
  the title ("SHUT UP, I AM BUSY"). The first 5 seconds of the film must show the same thing.
* **Chapters** (description): one per section, named by the question it answers.

## 11. Script file format (what the tools read)

```
## COLD OPEN
[VIS: what the picture does here — not spoken]
"Shut up, shut up, I am busy." [F02]
That was the reply from the Titanic's wireless room, late on the fourteenth of April, nineteen twelve. [F01]
[LOOP B: what was he so busy with?]
…
## PROMISE
So what does a wireless operator actually do all day?
[LOOP A: what did they actually do all day?]
…
## ANSWER
…
[PAYOFF A]
Subscribe, and …
```

One spoken sentence per line. `## NAME` sections (first COLD OPEN, second PROMISE, last ANSWER).
Everything in `[brackets]` is dropped by `build_narration.js` and never spoken.

## 12. Fill-in skeleton (copy into `shorts/<ep>/script.txt`)

```
## COLD OPEN
[VIS: the hook object/moment — the same as the thumbnail]
<≤ 10-word line: a thing, a quote, or an action> [F..]
<who / where / when in one sentence> [F..]
<the stake: what was about to go wrong, in plain words> [F..]
[LOOP B: <the mystery in the opening>]
<one consequence line, ≤ 8 words>
[LOOP C: <the deeper question the peak will answer>]

## PROMISE
So what does a <job> actually do all day?
[LOOP A: what did a <job> actually do all day?]
<put the viewer in the job: "Put on…/Pick up…/Stand at…">
<where the job happened, one sentence> [F..]
<who did it: names, roles, one sentence each> [F..]
<promise 1 — something they'll see>
<promise 2>
<promise 3 → opens a loop>
[LOOP D: …]

## <ACT 1 NAME>
Your day is <the shape of the day>. [F..]
<concrete task> [F..]
But <complication>. [F..]
<detail that surprises> [F..]
So <consequence>.
<rehook question>
[LOOP E: …]

## <ACT 1b / ACT 2 / TURN / ACT 3 / PEAK — same beat card each>
…
[PAYOFF B] … [PAYOFF C] … [PAYOFF D] …

## ANSWER
So what did a <job> actually do all day?
<He/She ___, ___, ___ and ___.>   (3–5 verbs, all shown in the film)
<one-line thesis: the job in a metaphor you'd repeat to a friend>
<consequence / what changed after> [F..]
<final image line, echoing the cold open>
[PAYOFF A]
<one CTA sentence ≤ 20 words, new wording, with a reason>
```

## 13. Before the script is locked

1. `node ../../script_lint.js script.txt --minutes <m> --facts facts.json --against ../*/script.txt`
   → no errors; every warning either fixed or accepted by the human with a reason.
2. **Read the cold open aloud with a timer.** At 0:30, could a stranger say what the film is about,
   and what they're waiting to find out? If not, rewrite it.
3. **Read only the first and last line of every section.** Do they form a chain of *but/so*?
4. **Loop map**: write each loop and the line that pays it off side by side. Any unfair payoff → fix.
5. **Read the whole script aloud once** at speaking pace. Mark every place you stumbled or got
   bored; those are the places viewers leave.
6. The human approves. After that, nobody changes a word without the human.

## Sources for section 2

* YouTube Help, "Measure key moments for audience retention" — https://support.google.com/youtube/answer/9314415
* vidIQ, "3 Secrets to Improve YouTube Audience Retention" (hook-deliver cycle) — https://vidiq.com/blog/post/audience-retention-secrets-youtube/
* Parker & Stone, NYU "Stand In" class (but/therefore) — summarised at https://perell.com/note/but-therefore-rule/
* Narration pace: typecast.ai explainer timing (130–150 wpm) — https://typecast.ai/learn/explainer-video-script-template-voiceover-timing/ ; syllaby.io on < 120 wpm — https://syllaby.io/blog/voiceover-pacing-silence-trimming-retention-editing/
* "Encyclopedia voice" failure mode in history scripts — https://async.com/blog/faceless-history-youtube-channe/
* YouTube inauthentic-content policy (July 2025; clarified July 2026) — https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/ , https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/
