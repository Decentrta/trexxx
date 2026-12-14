# REPO_GUIDE.md — where everything goes, what to install, and the order of work

For the AI agent (in the Mistral sandbox) and the human (on the RDP server). Repository:
`github.com/Decentrta/trexxx`. Read `START_HERE.md` first; this page is the practical side:
git, folders, file names, installs and the exact sequence.

---

## 1. The branch: a clean start called `onwatch`

The old work (branch `vibe/waaf-depth-trial` and others) stays as it is. Don't edit it, don't
delete it. Its `filmkit/` folder is 2.7 GB because renders were committed. The rebuild goes on a
**new branch with no old history**, so it starts small and stays small.

| Branch | What | Who writes |
|---|---|---|
| `onwatch` | the kit + finished, approved episodes | merged by the **human** only |
| `ep/<slug>` (e.g. `ep/titanic_wireless`) | one episode while it's being built | the agent |
| `kit/<topic>` (e.g. `kit/cap-badge`) | a change to the kit itself | the agent, only with kit tests green |
| `vibe/*`, `main` | old work: read-only reference | nobody |

## 2. One-time setup of the branch (the agent does this once)

Needs: `git` 2.23+, `unzip`, `bash`, Node 20+. The kit zip (`filmkit_kit.zip`) uploaded to the sandbox.

```bash
git clone --depth 1 https://github.com/Decentrta/trexxx.git trexxx
cd trexxx
git switch --orphan onwatch                 # a new branch with an empty tree and no history
unzip -q ../filmkit_kit.zip                 # creates filmkit/
cp filmkit/repo-root/README.md README.md
cp filmkit/repo-root/.gitignore .gitignore
cd filmkit && bash setup.sh && cd ..        # must end with: SETUP OK
git add -A
git commit -m "kit: On Watch filmkit v3 (clean start)"
git push -u origin onwatch                  # see §7 for the token
```

Then check that `git count-objects -vH` reports well under 50 MB. If it's bigger, something
in `.gitignore` is missing: stop and report it.

## 3. The folder map (every path, every file name)

```
trexxx/                                  (branch onwatch)
├── README.md                            from filmkit/repo-root/
├── .gitignore                           from filmkit/repo-root/ — renders, wavs, node_modules never committed
└── filmkit/
    ├── package.json  setup.sh           install + checks (§4)
    ├── START_HERE.md                    read first (one page)
    ├── REPO_GUIDE.md                    this file
    ├── AGENT_GUIDE.md  AGENT_FIX_LOOP.md  KIT_README.md
    ├── SCRIPT_TEMPLATE.md  SCRIPT_REVIEW_2026-12-14.md  EPISODE_STANDARD.md
    ├── VOICE_GUIDE.md  TOPICS.md  HANDOVER_2026-12-14.md
    ├── *.js                             the kit: rig2, people, depth, props, text, timeline, engine, render, audio…
    ├── qwen_voice.py                    final narrator (runs on the RDP server, not in the sandbox)
    ├── brand.js                         ON WATCH · @OnWatchHistory · tagline (end card)
    ├── refs/<object>.json               real objects in metres, with sources (shared by all episodes)
    ├── voice/narrator_ref.wav (+ .txt)  THE channel voice — committed, never regenerated
    ├── examples/titanic_wireless/       worked script example (read-only)
    ├── repo-root/                       README + .gitignore templates for the repo root
    └── shorts/
        ├── _template/                   working episode to copy — never edit it for an episode
        ├── titanic15/                   16 s real-scale demo
        └── <slug>/                      ONE FOLDER PER EPISODE (e.g. titanic_wireless)
            ├── BRIEF.md                 what's special about this episode, what to verify
            ├── script.txt               the script (## sections, [LOOP]/[PAYOFF]/[Fxx]/[VIS] tags)
            ├── facts.json               every claim: id, claim, status, sources
            ├── CAST.md                  people: age, clothes, props, rig look, scale table
            ├── SHOTPLAN.md              every shot on its opening words
            ├── <slug>.js                the episode code (copied from _template/template.js)
            ├── narration.json           BUILT from script.txt (build_narration.js) — don't hand-edit
            ├── cues.json                BUILT (export-cues.js) — caption lines for the voice
            ├── vcp/vc_<sec>_<k>.mp3     the FINAL voice clips (committed: small, needed to re-render)
            ├── vcdur.json               measured clip lengths (committed)
            ├── refs/<object>.json       only objects unique to this episode (else use filmkit/refs/)
            ├── qa/                      contact sheets, cast sheet, caption diff, blackdetect, runtime
            ├── QA_REPORT.md             the final report (AGENT_FIX_LOOP §7)
            ├── out/                     renders, stills, mp4 — IGNORED by git
            └── vc_raw/                  raw voice wavs — IGNORED by git
```

### Naming rules
* Episode slug: lowercase, words joined by `_`, the job not the event: `titanic_wireless`,
  `halifax_dispatcher`, `deir_el_medina`. The folder name = the `.js` name = the branch name after `ep/`.
* Reference ids: lowercase with `_`, the object's name: `morse_key`, `carpathia`.
* Facts `F01…`, shots `SH01…`, loops `A…F`: never renumber after approval (other files point at them).
* Final video file: `out/<slug>_2_5d.mp4` (made by the kit). Upload name: the YouTube title.

## 4. What to install, and where

| Where | Install | How | Why |
|---|---|---|---|
| Mistral sandbox (agent) | Node 20+, git, bash, unzip | usually already there | everything |
| Mistral sandbox | npm packages: `@napi-rs/canvas` 0.1.100, `ffmpeg-static`, `ffprobe-static`, `dejavu-fonts-ttf`, `kokoro-js` | `cd filmkit && bash setup.sh` | drawing, video, font, draft voice |
| RDP server (human) | Python 3.12 + `torch` (CPU) + `qwen-tts` + `soundfile` | VOICE_GUIDE.md §1–3 | the final narrator voice |
| RDP server | Node 20+ and git (for the voice import) | nodejs.org installer, git-scm.com | `export-cues.js`, `import-voice.js`, push the clips |

Nothing else. No Python in the sandbox, no GPU anywhere, no paid service. If `setup.sh` reports a
package it can't install, the agent says so and stops; it never swaps in a different library.

## 5. The order of work, with a commit after each step

The agent works on `ep/<slug>`. Each row ends with a commit and a push, so the human can follow
on GitHub and nothing is lost if the sandbox resets.

| # | Step | Who | Done when | Commit message |
|---|---|---|---|---|
| 0 | `git switch -c ep/<slug> origin/onwatch` · copy `shorts/_template` → `shorts/<slug>`, rename `template.js` → `<slug>.js` | agent | `bash setup.sh` OK | `ep(<slug>): start from template` |
| 1 | Research → `facts.json` | agent | every claim has a status and a source | `ep(<slug>): facts` |
| 2 | Script → `script.txt`, `build_narration.js` → `narration.json` | agent writes, **human approves** | lint 0 errors + approval written in BRIEF.md | `ep(<slug>): script approved` |
| 3 | Reference specs → `filmkit/refs/` (shared) or `shorts/<slug>/refs/` | agent | R1/R2 pass; model sheets looked at | `refs: <ids>` |
| 4 | `CAST.md` + `qa/cast_sheet.png` | agent | the human has seen the sheet | `ep(<slug>): cast` |
| 5 | `SHOTPLAN.md` | agent writes, **human approves** | approval in BRIEF.md | `ep(<slug>): shot plan approved` |
| 6 | Build `<slug>.js` section by section | agent | `node <slug>.js check` passes after each section | `ep(<slug>): section <n> builds` |
| 7 | `bash ../../ladder.sh <slug>` until green; stills checked (EPISODE_STANDARD §B) | agent | ladder green, §D table no ✗ | `ep(<slug>): ladder green (draft voice)` |
| 8 | Final voice on RDP: `export-cues.js` → `qwen_voice.py episode .` → listen → `import-voice.js` | **human** | `vcp/` + `vcdur.json` exist | `ep(<slug>): final voice` (pushed from RDP) |
| 9 | `git pull` · ladder again with measured timing · `node <slug>.js video deep` · QA files | agent | caption diff empty, QA_REPORT.md written | `ep(<slug>): final render + QA` |
| 10 | Pull request `ep/<slug>` → `onwatch` | agent opens, **human merges** | the human watched the video | (merge) |

The agent never skips a gate, never merges into `onwatch`, never changes `script.txt`,
`facts.json` claims or card text after approval without the human (AGENT_FIX_LOOP §6).

### Step 8 in detail (RDP server)
```bash
git clone -b ep/<slug> https://github.com/Decentrta/trexxx.git && cd trexxx/filmkit
cd shorts/<slug>
node ../../export-cues.js
python ../../qwen_voice.py episode .          # ~2 h 20 min for 8 minutes on that CPU; resumable
python ../../qwen_voice.py redo . <sec> <k>   # any bad line, after listening
node ../../import-voice.js                    # needs: npm install ffmpeg-static ffprobe-static (in filmkit/)
git add vcp vcdur.json cues.json && git commit -m "ep(<slug>): final voice" && git push
```

## 6. What is committed, and where the big files go

| Kind | In git? | Where instead |
|---|---|---|
| kit code, docs, refs, scripts, facts, cast, shot plans | yes | — |
| final voice clips `vcp/*.mp3` + `vcdur.json` | yes (a few MB) | — |
| `voice/narrator_ref.wav` | yes (the channel's voice) | also a copy in Google Drive |
| contact sheets, cast sheet (`qa/*.png`) | yes, if each is under 2 MB | — |
| renders, stills, `*.mp4`, raw `*.wav`, `node_modules` | **never** | final MP4 → YouTube upload + Google Drive (or a GitHub Release asset) |

Hard rule: no single file over 10 MB in git (GitHub warns at 50 MB and refuses 100 MB). Before each
commit: `git status --short` and check that no `out/`, `.mp4` or `.wav` file is listed.

## 7. Pushing: the token

The sandbox needs permission to push. The human creates a **fine-grained personal access token**
on GitHub (Settings → Developer settings → Fine-grained tokens): repository access **only
`Decentrta/trexxx`**, permission **Contents: Read and write** (plus **Pull requests: Read and write**
for step 10), expiry 30–90 days. Give it to the sandbox as a secret or environment variable named
`GITHUB_TOKEN`. Then push with:

```bash
git push https://x-access-token:${GITHUB_TOKEN}@github.com/Decentrta/trexxx.git <branch>
```

Never write the token into a file, a commit, a script, a log or a chat message. If it leaks,
the human deletes it on GitHub and makes a new one. Never `git push --force` to `onwatch`.

## 8. Quick checklist for each new episode

1. `git switch -c ep/<slug> origin/onwatch`
2. `cp -r filmkit/shorts/_template filmkit/shorts/<slug>` → rename the `.js` → write `BRIEF.md`
3. facts → script (lint 0) → **approval** → refs → cast → shot plan → **approval**
4. build → `ladder.sh <slug>` green → stills reviewed
5. RDP: final voice → push → sandbox: pull → final render → QA files → PR → **human merges**
