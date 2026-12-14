# VOICE_GUIDE.md — the On Watch narrator with Qwen3-TTS, on your own computer (CPU)

Free, unlimited, allowed on a monetized channel (Apache 2.0). Runs without a graphics card, but
slowly. **Step 4 (the test) tells you how slowly on your machine before you commit.**

You need: Windows 10/11, macOS or Linux · about 12 GB RAM (close other programs while it runs) ·
about 10 GB free disk (Python + the two models, ~4 GB each) · internet for the first run only.

How it fits the kit:

```
narration.json ─► export-cues.js ─► cues.json ─► qwen_voice.py ─► vc_raw/*.wav ─► import-voice.js ─► vcp/*.mp3 + vcdur.json ─► video
                  (node)                          (python)                          (node)
```

The video is always timed from the measured clips, so the voice and captions line up whatever the
voice speed (see section 8).

---

## 1. Install Python 3.12

* **Windows:** python.org → Downloads → Python 3.12.x → run the installer and **tick "Add python.exe
  to PATH"**. Then open **PowerShell** and check: `python --version` → `Python 3.12.x`
* **macOS:** `brew install python@3.12` (or the python.org installer); use `python3.12` below.
* **Linux:** `sudo apt install python3.12 python3.12-venv` (Ubuntu/Debian).

## 2. Make a separate environment (once)

In the `filmkit` folder:

```
python -m venv qwen-env
```

Turn it on, **every time you open a new terminal**:

* Windows (PowerShell): `qwen-env\Scripts\Activate.ps1`
  (if it's blocked, run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`)
* macOS/Linux: `source qwen-env/bin/activate`

The prompt now starts with `(qwen-env)`.

## 3. Install the packages (once)

Install the **CPU** version of PyTorch first, so pip doesn't download the much larger GPU version:

```
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -U qwen-tts soundfile
```

Don't install `flash-attn`: it's for NVIDIA GPUs only.

The node side needs the kit's normal packages (already there if you render with the kit):
`npm i ffmpeg-static ffprobe-static`

## 4. The speed test (do this first)

```
python qwen_voice.py test
```

The first run downloads the voice-design model (~4 GB, a few minutes). Then it speaks one line and
prints, for example:

```
5.2 s of speech took 95 s  (18.3x real time)
an 8-minute episode would take about 146 minutes on this machine
```

(Those numbers are only an example; yours will differ.) Listen to `voice/test.wav`.

* Up to ~3 hours an episode: fine. Start it before bed or before work; it can resume (section 6).
* Much more than that: use your computer for `design` and `redo` only, and run whole episodes in
  free Google Colab (section 9).
* If it crashes with "out of memory": close the browser and other programs, and try again.
* Too slow on all 6 cores? `QWEN_THREADS=6 python qwen_voice.py test` (Windows PowerShell:
  `$env:QWEN_THREADS=6; python qwen_voice.py test`). Try 4, 6 and 12 and keep the fastest.

## 5. Design the channel's narrator (once, ever)

Open `qwen_voice.py` and edit `VOICE_DESCRIPTION` at the top if you like. The default:

> An older male voice with a soft Scottish accent, gravelly but gentle, unhurried, like a
> lighthouse keeper telling a true story by the fire.  (the On Watch narrator, chosen 14 Dec 2026)

```
python qwen_voice.py design
```

It writes `voice/narrator_ref.wav` (about 10 seconds). Listen. Not right? Change the description
(age, accent, pitch, pace, warmth) and run `design` again; each run invents a new voice.

**When you like it, stop.** That file *is* the channel's voice. Every episode copies it, so every
film sounds the same. Back it up (Google Drive, email it to yourself). Never delete it.

## 6. Voice an episode

In the episode folder (e.g. `shorts/titanic_wireless`), after the script is approved and the video
passes `check`:

```
node ../../export-cues.js                      # writes cues.json: the exact caption lines
python ../../qwen_voice.py episode .           # one clip per line → vc_raw/   (long on CPU)
```

It prints progress and time left:
`[12/96] s2c4  3.8s  ~140 min left  Two young men shared it.`

**You can stop any time** (Ctrl+C, shut the laptop) and run the same command again: finished clips
are kept, and it continues from the first missing line. The second model (~4 GB) downloads on the
first episode.

## 7. Listen, fix single lines, import

Listen to the clips in `vc_raw/` (or to the whole film after step 7). Lines with names, numbers or
quotes are where voices most often slip. A bad line, e.g. section 3, line 2:

```
python ../../qwen_voice.py redo . 3 2
```

Then hand everything to the kit:

```
node ../../import-voice.js
```

It trims the silence, writes `vcp/*.mp3` and the measured timing `vcdur.json`, and checks that
there's exactly one clip per caption line. It also warns about clips that are suspiciously fast or
slow for their word count; listen to those, since a word was probably skipped or repeated.

Then, as usual: `bash ../../ladder.sh <ep>` and `node <ep>.js video deep`.

**If the narration changes after voicing:** run `export-cues.js` again, delete the clips of the
changed lines from `vc_raw/` (or the whole folder), run `episode` again, then `import-voice.js`.
`import-voice.js` refuses to run if clips and lines don't match, so a stale clip can't slip through.

## 8. Will the voice line up with the captions?

Yes, at the line level, by design. Each caption line has its own clip, the kit measures every
clip, and the captions, cards and shots are placed from those measurements. A slower voice just
keeps that caption on screen longer. The final render refuses to run on estimated timing.

What no tool checks for you is whether the voice said the right **words**. Listen once (section 7).

## 9. If CPU is too slow: the same thing in free Google Colab

1. colab.research.google.com → New notebook → Runtime → Change runtime type → **T4 GPU**.
2. Upload `qwen_voice.py`, `voice/narrator_ref.wav`, `voice/narrator_ref.wav.txt` and the episode's
   `cues.json` (Files panel, left). Put the two voice files in a folder named `voice`, next to `qwen_voice.py`.
3. Run in a cell: `!pip install -U qwen-tts soundfile` then `!python qwen_voice.py episode .`
4. Zip and download `vc_raw`: `!zip -r vc_raw.zip vc_raw`. Unzip it into the episode folder and go
   on from step 7 (`import-voice.js`).

The same `narrator_ref.wav` gives the same voice on Colab and on your computer.

## 10. Rules

* Only the designed voice. Never clone a real narrator, an actor or ElevenLabs output: it's their
  voice, and it can get the channel taken down.
* One voice for the whole channel. Don't redesign between episodes.
* Kokoro stays for drafts (fast on CPU); this voice is for the final video.

Not yet tested: Qwen3-TTS has not been run on CPU in the kit's own tests (the model card only
shows GPU examples). The import path (`export-cues.js` → `import-voice.js` → `check`) is tested.
Step 4 is the real test on your machine.
