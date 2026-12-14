# EPISODE_STANDARD.md — what a finished episode must look like

The picture side of the channel standard. `SCRIPT_TEMPLATE.md` is the word side. Built from the
four contact sheets of the previous builds (U-boat, Titanic, WAAF) and from what the kit now checks.

There are two kinds of rules:

* **A. Guaranteed by the kit.** `bash ladder.sh <ep>` fails if they are broken. You can rely on them
  once the ladder is green. Don't re-check them by eye; do not weaken them to get past them.
* **B. Checked by eye.** No code can judge these. The agent checks every still against this list in
  phase 7 and writes what it found in QA_REPORT.md. The human has the final say.

---

## A. What the kit now guarantees (aligned, checked on every build)

| Area | Guarantee | Check |
|---|---|---|
| Script | Hook in the first 16 words, loops open/close, every body section has a turn, no spoken "Wikipedia", no filler, one CTA, no reused wording, facts tagged | S1–S16 (`script_lint.js`, ladder step 0) |
| Timing | Every caption, card and shot starts on its own words; timing measured from the voice clips before the final video | G9, G11, ladder step 3, `video` refuses estimated timing |
| Pace | Film not slower than 125 words/min overall (no dead air between sections) | G15 |
| Shot length | No picture held longer than 10 s unless it declares what changes inside it (`hold: '…'`) | G14 |
| Variety | No place more than 3 shots running; depth shots ≥ 40% of runtime | G5, G4 |
| Captions | Font, 2 lines max, inside the caption band, nothing else drawn in the band, always full opacity (a shot's fade can't dim them) | G1, G3, text rules, caption test |
| Text | ≥ 30 px, no two labels overlapping | text rules |
| Figures | Height fits the framing; heads out of the caption band; hands meet what they hold | G2, M5/M8/M16, contacts |
| Real objects | Drawn from a sourced spec in metres; people beside them on the same scale; key features present (4 funnels…) | R1–R4 |
| Depth | Layers composite exactly (no ghosts, no see-through, no blend leaks), camera never shows the frame edge | depth tests, D9, edge audit |
| Render | No memory leak over a long render; flat and deep builds both pass | G13, `check both` |

**Rule of thumb:** if a frame is wrong in one of these ways, the kit has a bug. Report it with the
frame time; don't patch around it in the episode.

## B. What the agent must check by eye (every still, every build)

Make the stills (`ladder.sh` step 5) and a contact sheet (`node ../../make_sheets.js`, one frame
every 6 s plus every shot start, timestamps on). Go through this list for **each** frame.

### B1. Does every frame have a subject?
A viewer should be able to say in two words what they are looking at.
* ✗ Old builds: an empty rectangle with a dashed line (U-boat 0:10); an almost black frame with one
  dot under "How far could a set like that reach?" (Titanic 2:51); an empty pigeonhole shelf (1:54);
  a dark frame with a wavy line for "A voice" (WAAF 7:04); a grey blob for "The food varied" (5:58);
  a large empty dark panel over the table for 18 s (WAAF 0:16–0:34).
* ✓ Fix: every frame shows the hero, a real object from a spec, or a clear diagram with a label. A
  placeholder box is a bug, even in a draft.

### B2. Does the picture show what the sentence says?
* ✗ "The boat was boarded" over a desk and a brown panel (U-boat 4:13). "Each counter is a raid"
  over the wrong shot. Icebergs beside the Titanic at 6:06, although the brief banned bergs in any
  Titanic shot.
* ✓ Read the caption, then look: the verb should be visible (boarded → people climbing aboard; sent
  → the key going down; carried → a slip in a hand).

### B3. Is the hero big enough, and often enough?
* ✗ Operators 50–70 px tall in the corner of a room (U-boat 0:25, WAAF plotters at the table, Titanic
  3:37); a slip of paper bigger than the man holding it (Titanic 1:35).
* ✓ The hero is on screen at least every 60 s, and at least one in three of their shots is medium or
  close. Props are sized to the person through the same scale.

### B4. Do cards and labels leave the picture readable?
* ✗ Quote cards covering the people they quote (Titanic 2:18, 3:42, 3:54, 3:59; U-boat 1:35). A
  long top label running into the chip and the ILLUSTRATION tag (Titanic 0:54, 4:06). A slip drawn
  over its own title (Titanic 2:06). Labels clipped at the frame edge ("RADIO R", "ILENT ROOM").
* ✓ A quote card sits where it covers nothing that matters (or the shot reframes to make room). At
  most 2 text elements plus the caption on screen. Labels fully inside the frame with a 40 px margin.
  The kit's overlap rule catches text-on-text; text-on-subject is yours to see.

### B5. Is anything cut off, duplicated or floating?
* ✗ The U-boat cross-section drawn twice, offset, during a pan (0:16–0:19). Evans cut by the left
  edge and the clock by the right (Titanic 4:32). Ships "floating" with no waterline.
* ✓ Everything that matters is fully in frame; nothing is drawn twice; every object sits on its
  ground or waterline (R3 checks people; you check the rest).

### B6. Does the picture change often enough, in the right way?
* ✗ The same ship-among-bergs composition for 18 s (Titanic 0:01–0:18); the sector clock in 6 of
  12 frames between 2:28 and 3:04 and again at 6:04; the same desk in every third frame of the U-boat.
* ✓ G14 limits a single shot to 10 s; you also check that *consecutive* shots aren't the same
  picture under a new name. Vary framing (wide → medium → close), angle and place. A recurring
  motif (the clock, the key) earns its returns: show it at the start, once in the middle, and at
  the end, not every minute.

### B7. Do the first 5 seconds deliver the thumbnail?
* ✗ WAAF opens on a title card ("THE WOMEN WHO MOVED THE COUNTERS") and then an empty table.
* ✓ Frame 1 shows the hook object or moment from the cold open: the same object as the thumbnail.
  The title card, if any, comes after the promise (~0:40), or not at all.

### B8. Are captions always readable?
* ✗ Captions faded almost to nothing during transitions (WAAF 1:04, 4:10, 5:34; U-boat 4:23, 6:35).
* ✓ The kit now draws captions at full opacity whatever a shot leaves behind (tested). You still
  check that they read against the picture: no bright area or text behind them, no caption over
  the end card.

### B9. Is it honest on screen?
* Staged details (a lamp, a coat on a hook, what a room looked like) are tagged ILLUSTRATION.
* On-screen numbers and quotes are copied exactly from facts.json.
* Do-not-show rules from the brief (no casualties, no sinking…) are obeyed in every frame. The end
  card states them and lists the sources.

### B10. Does it look like the channel?
* One palette per chapter (named in SHOTPLAN.md); dark navy base; warm lamp light as the accent.
* Chips top-right, cards top-left, captions bottom: always in the same places.
* Real objects look like their reference photographs: silhouette, features in the right places,
  sitting right in the water or on the ground (phase 7 compares each with its model sheet).

## C. Shot grammar (planning rules for SHOTPLAN.md)

* **Cadence:** a new picture every 4–8 s on average (G14 hard limit 10 s). A section of 40–60 s is
  6–10 shots.
* **Every section has**: one establishing shot (where are we), the hero doing the section's task,
  one close detail (hands, the key, the slip), and one beat of motion that matches a verb in the line.
* **Graphics** (maps, bars, diagrams) are ≤ 1 in 4 shots and always have a moving element that
  follows the sentence (a bar fills as the hours are counted).
* **Depth** for places (rooms, decks, quays): ≥ 40% of runtime. Flat for graphics.
* **Peak**: the tightest framing of the film and the slowest cutting (let it breathe; no cards over it).
* **Answer**: return to the opening object or place, changed (the lamp now off, the headphones on the
  desk): the picture closes the loop the cold open opened.
* **End card** ≤ 6 s: CTA line, sources, do-not-show note. Nothing else spoken over it.

## D. The phase 7 review table (write it into QA_REPORT.md)

| time | shot | B1 subject | B2 matches line | B3 hero | B4 text | B5 clipped/dup | B6 change | B8 captions | note |
|---|---|---|---|---|---|---|---|---|---|
| 0:00.3 | sc0.0 | ✓ key | ✓ | — | ✓ | ✓ | — | ✓ | |

Every ✗ is a fix (then re-run the ladder and re-look at that frame), or a "Needs human eyes" item
with a reason.
