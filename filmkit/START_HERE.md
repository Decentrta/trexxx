# START_HERE.md — one-page brief for an AI agent building an episode

**The channel:** **On Watch** (@OnWatchHistory) — faceless history explainers titled "What did a ___ actually do all day?". One
forgotten job, one real person, one day, every claim from a real record. Every frame is drawn by
code (Node + @napi-rs/canvas + ffmpeg, voice by Kokoro), in a dark navy look with warm lamp light,
real objects at real scale, 2.5D depth for places. 1920×1080, about 7–9 minutes.

**What "good" means:** a viewer who clicked on the title is still there at 0:30 (the cold open
delivered the thumbnail's promise). They stay because there is always an open question. They leave
knowing one thing about the job they will repeat to a friend. And nothing on screen or in the voice
is invented.

**Before anything:** `bash setup.sh` (installs and checks), and `REPO_GUIDE.md` (branches, folder map,
file names, commits, pushing, what never goes into git).

## The order of work (details in AGENT_GUIDE.md)

| # | Do | Read / use | Gate |
|---|---|---|---|
| 0 | Set up, copy `shorts/_template` | KIT_README.md | kit tests 0 failed; template passes `check` |
| 1 | Research → `facts.json` (every claim, status, source) | AGENT_GUIDE phase 1 | human has seen conflicts / not-found |
| 2 | Script → `script.txt` with `[LOOP]` `[PAYOFF]` `[Fxx]` tags | **SCRIPT_TEMPLATE.md**, SCRIPT_REVIEW_2026-12-14.md, `examples/titanic_wireless/` | `script_lint.js` 0 errors + human approval |
| 3 | Reference specs for every real object (metres, sourced) | AGENT_GUIDE phase 3, `props.js`, `refsheet.js` | R1/R2 pass; model sheets looked at |
| 4 | Shot plan | **EPISODE_STANDARD.md §C** | human approves SHOTPLAN.md |
| 5 | Build the shot table | KIT_README.md, the template's code | `node <ep>.js check` passes |
| 6 | Check → fix → re-check | AGENT_FIX_LOOP.md, `bash ladder.sh <ep>` | ladder green |
| 7 | Look at every still | **EPISODE_STANDARD.md §B + §D table** | no ✗ left, doubts listed |
| 8 | Voice (KOKORO_SPEED 1.0) | AGENT_GUIDE phase 8 | ladder green with measured timing |
| 9 | Final video + QA files | AGENT_FIX_LOOP.md §5 | caption diff empty |
| 10 | Report | AGENT_FIX_LOOP.md §7 | human has QA_REPORT.md |

## Three kinds of checks: know which is which

1. **The kit guarantees it** (ladder green = true): timing on the words, caption band and size,
   caption opacity, text overlap, figure size, real-object scale and features, depth compositing,
   no long holds (G14), no dead air (G15), no repeated places, memory. **Don't re-judge these by
   eye, and never weaken a check to pass it.** If one looks wrong, report it.
2. **You judge it** (EPISODE_STANDARD §B): does every frame have a subject, show the line's verb,
   keep the hero big enough, keep cards off the people, avoid clipped or duplicated drawings, and
   change often enough? Do the first 5 s show the thumbnail object? Also the script read-aloud test
   (SCRIPT_TEMPLATE §13).
3. **The human decides**: script wording, facts and their hedges, card text, taste, anything you're
   unsure of. You propose; they approve.

**The look:** new episodes use the lamp look. Read `LOOK_GUIDE.md` and copy from `shorts/style_test/`. After every render run
`node ../../look.js`: it measures what a viewer would complain about, for agents that cannot see images.

## The ten mistakes the last builds made (don't repeat them)

1. Opening on a date or a title card instead of the hook object or line.
2. The same sentences in every film ("So here are three questions…", the same subscribe line).
3. Sections that are lists of true facts with no *but* / *so* between them.
4. Speaking the sourcing ("Wikipedia says…") instead of showing it on a card.
5. Reading lists aloud (six ship names, a timetable in fragments).
6. ~110 words a minute: long silences between sections and a slowed voice.
7. Empty or placeholder frames: boxes, a single dot, an empty shelf, a dark panel for 18 s.
8. Quote cards covering the person being quoted; labels clipped at the frame edge.
9. The same picture for 18–25 s, and the same motif every few shots.
10. Drawing real things from imagination ("the Titanic looked like a floating house"): now every
    real object comes from a sourced spec at real scale.

## Done means

Ladder green with measured timing and verified references; the EPISODE_STANDARD §D table has no ✗;
the six QA files exist; QA_REPORT.md lists what still needs human eyes. Say "all checks pass",
never "perfect".
