# SCRIPT_REVIEW_2026-12-14.md — what the previous five scripts did well, and what held them back

Scripts read from github.com/Decentrta/trexxx, branch `vibe/waaf-depth-trial`,
`filmkit/shorts/<ep>/narration.json`: titanic, uboat, waaf, quintinshill, roman-lighthouse.
Numbers below are from `script_lint.js` (raw mode, 8-minute target, each script compared against
the other four) and from the briefs and contact sheets in the repo.

| Episode | Words | Cold open | Lint | Main problems found |
|---|---|---|---|---|
| Titanic (wireless) | 1,175 | 103 words, opens on a date, 26-word first sentence | 6 errors | 3 body sections with no turn; "Wikipedia" spoken twice; 7 spoken attributions; ship-name list read aloud |
| U-boat (radio) | 1,083 | 108 words | 5 errors | 2 sections with no turn; 40-word date-chain sentence; "We will not show the fighting"; a hedged statistic in the hook |
| WAAF (plotter) | 997 | 88 words | 7 errors | 5 sections with no turn; viewer never addressed ("you" 0×); the people (Fanshawe, Gregory) arrive at 60–70% |
| Quintinshill (signalman) | 1,150 | 92 words | 4 errors | 34-word rule sentence; "We will not show that."; one section with no turn |
| Lighthouse (keeper) | 1,254 | 71 words | 2 errors | two calls to action; an 8-comma list sentence |

## Keep these (they work)

1. **Object-first hooks.** "This is a lever." / "This weight is sinking." / "This is a Morse key."
   These are the channel's best openings: a thing, a job and a stake in under 15 seconds.
   Quintinshill's "Seven minutes later it hit a train they had both forgotten" is the strongest
   stake line in the set.
2. **Thesis endings.** "A telegram office with a lifeline attached." "A railway is a promise made by
   machinery and kept by memory." "Hidden by the sea, and given away by the air." Each is one line
   a viewer would repeat. Keep one per film.
3. **"Your day is a rota / a schedule."** Second person puts the viewer in the job. Use it more
   (WAAF never did).
4. **Honesty.** Hedges, named conflicts, and the WAAF brief's verification pass (§11), which caught
   four unsourced "facts" before they were voiced. This is the channel's real edge; the new tools
   make it mechanical (facts.json + S14).

## Fix these

1. **The same sentences in every film.** "Stay for one ___, and I'll show you…", "A ___'s job looks
   simple.", "So here are three questions.", "Let's start with…", "So, what did a ___ actually do all
   day?", "If you want more forgotten jobs rebuilt from real records, subscribe." The *format* is a
   brand; identical *wording* is a template. Returning viewers hear it, and YouTube's
   inauthentic-content rule names template-based, superficially different narration as
   non-monetisable. → New words every film (S12), same structure.
2. **"Three questions" that are abstract, answered as chapters.** "What was the wireless room for?"
   is a table of contents, not a question anyone is dying to have answered. And once asked, the
   three were answered in order, with nothing open in between, so the middle sagged. → Specific
   loops ("what was he so busy with that he told an ice warning to shut up?") that overlap (S2–S4).
3. **Sections that are lists of true facts.** 11 of the 38 body sections have no turn at all
   (S6). Examples: the Titanic machine section (spec, aerial, Evans's set, letter); the WAAF filter
   room; the U-505 paper folder. → Beat card: setup → detail → *but* → *so* → rehook.
4. **Cold opens too long, and two open on a date.** 88–108 words is 40–45 s before the promise.
   "On the evening of the fourteenth of April, nineteen twelve…" spends the first 5 seconds on a
   date. → ≤ 95 words; first line ≤ 16 words; a thing, a line or an action first (S1).
5. **Sourcing spoken instead of shown.** "Wikipedia says…" (twice), "One summary of the
   installation puts…", "One estimate says…" (in the U-boat hook). Honest, but every one is a speed
   bump. → Show sources on cards; voice a ≤ 3-word hedge only where it's single-source (S7).
6. **Lists read aloud.** Six ship names; Evans's timetable as seven fragments; Lemp, Shark, U-559,
   U-505 and four dates in one paragraph. → Voice the one item that matters; the rest on a card (S8).
7. **Meta lines.** "We will not show the fighting. We will only show the numbers." It breaks the
   spell and tells the viewer what they're missing. → The pictures obey the rule; the end card states it.
8. **Pace.** The builds ran ~110 words a minute overall (Titanic: 8:20–8:30 for 920–950 words). The
   timeline put ~5 s of silence after every section, and the voice ran at Kokoro speed 0.8. → The
   kit's defaults are now 1.8 s between sections; G15 fails a film under 125 wpm; start the voice
   at speed 1.0 and measure.
9. **People arrive late.** WAAF explains the whole chain (radar → observers → filter room → clock)
   before the viewer meets a plotter by name at ~60%. → The hero is named in PROMISE; the system is
   explained through what it does to her.
10. **Two calls to action** (Lighthouse: "subscribe" + "follow"). → One, in ANSWER, ≤ 20 words (S13).

## The worked example: the Titanic film rewritten

`examples/titanic_wireless/script.txt` (1,096 words, ~7.5 min) uses the same verified record as the
old Titanic script, plus three facts checked on 2026-12-14 (Cape Race's role, the passenger-telegram
backlog after the repair, and the July 1912 law requiring two operators and a continuous watch).
What changed:

| Old | New | Why |
|---|---|---|
| Opens on the date, 26 words, then the warning | Opens on the reply: "Shut up, shut up, I am busy." | The line *is* the hook; the date comes second |
| "Stay for one day… I'll show you what the busy man was busy with" | Loop B opens on the reply; loop C on "He never heard it." | Two questions open in the first 25 s |
| "So here are three questions. What was the wireless room for?…" | Three concrete promises, the last one a new mystery (the man on the third ship) | Promises you can picture |
| Rota, traffic, machine as three fact sections | Rota → *but* accounts? → *because* passengers → *but* why so many → *because* the set broke → backlog | Each section causes the next |
| "Wikipedia says the American Radio Act…" | "That summer, an American law required passenger ships to carry two operators and keep a continuous watch." | Source on screen; and the law now pays off the film's own contrast (Evans was alone) |
| Six ship names spoken | "six of them, the Californian among them" + a card with the names | The voice keeps the thread |
| CTA reused across films | A new CTA tied to the last image | S12/S13 |

Lint: old script 6 errors / 13 warnings; new script 0 errors / 5 warnings (all judged acceptable:
four 23–26-word sentences that read naturally, one name-dense sentence).
