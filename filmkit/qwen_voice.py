#!/usr/bin/env python3
"""qwen_voice.py — the On Watch narrator, with Qwen3-TTS (Apache 2.0), on CPU or GPU.

  python qwen_voice.py test                     time one line (do this first: is CPU fast enough?)
  python qwen_voice.py design                   invent the narrator from VOICE_DESCRIPTION -> voice/narrator_ref.wav
  python qwen_voice.py episode <episode dir>    one clip per caption line -> <dir>/vc_raw/raw_{sec}_{k}.wav
  python qwen_voice.py redo <episode dir> 3 2   regenerate one line (section 3, line 2) after listening

The design step runs once for the channel. Every episode then CLONES that one reference clip,
so the voice is identical in every film. Episodes are resume-safe: stop any time (Ctrl+C) and
run the same command again; finished clips are kept.
"""
import json, os, sys, time

# ── settings ──────────────────────────────────────────────────────────────────────────────
VOICE_DESCRIPTION = ("An older male voice with a soft Scottish accent, gravelly but gentle, unhurried, "
                     "like a lighthouse keeper telling a true story by the fire.")   # the On Watch narrator
REF_TEXT = ("This is a Morse key. For one night in April nineteen twelve, it was the most important "
            "object on the ship, and the man beside it had no idea.")       # the reference line (~10 s)
LANGUAGE = "English"
HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "voice")                                     # filmkit/voice/: the channel's voice
REF_WAV = os.path.join(VOICE_DIR, "narrator_ref.wav")
THREADS = int(os.environ.get("QWEN_THREADS", os.cpu_count() or 4))        # CPU threads (6-core: try 6)

def load(kind):
    import torch
    from qwen_tts import Qwen3TTSModel
    name = {"design": "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", "clone": "Qwen/Qwen3-TTS-12Hz-1.7B-Base"}[kind]
    gpu = torch.cuda.is_available()
    torch.set_num_threads(THREADS)
    print(f"loading {name} on {'GPU' if gpu else f'CPU ({THREADS} threads)'} … (first time downloads ~4 GB)")
    t = time.time()
    kw = dict(device_map="cuda:0" if gpu else "cpu", dtype=torch.bfloat16 if gpu else torch.float32)
    m = Qwen3TTSModel.from_pretrained(name, **kw)
    print(f"loaded in {time.time() - t:.0f} s")
    return m

def write(path, wav, sr):
    import soundfile as sf
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sf.write(path + ".part.wav", wav, sr); os.replace(path + ".part.wav", path)  # never leave half a file

def clone_prompt(m):
    import soundfile as sf
    if not os.path.exists(REF_WAV):
        sys.exit("no voice/narrator_ref.wav yet — run:  python qwen_voice.py design")
    wav, sr = sf.read(REF_WAV)
    ref_text = open(REF_WAV + ".txt", encoding="utf-8").read().strip()
    return m.create_voice_clone_prompt(ref_audio=(wav, sr), ref_text=ref_text)

def say(m, prompt, text):
    wavs, sr = m.generate_voice_clone(text=text, language=LANGUAGE, voice_clone_prompt=prompt)
    return wavs[0], sr

def cmd_test():
    line = "Shut up, shut up, I am busy. That was the reply from the Titanic's wireless room."
    m = load("design")
    t = time.time()
    wavs, sr = m.generate_voice_design(text=line, language=LANGUAGE, instruct=VOICE_DESCRIPTION)
    took, audio = time.time() - t, len(wavs[0]) / sr
    write(os.path.join(VOICE_DIR, "test.wav"), wavs[0], sr)
    print(f"\n{audio:.1f} s of speech took {took:.0f} s  ({took / audio:.1f}x real time)")
    print(f"an 8-minute episode would take about {took / audio * 480 / 60:.0f} minutes on this machine")
    print("listen: voice/test.wav")

def cmd_design():
    m = load("design")
    wavs, sr = m.generate_voice_design(text=REF_TEXT, language=LANGUAGE, instruct=VOICE_DESCRIPTION)
    write(REF_WAV, wavs[0], sr)
    open(REF_WAV + ".txt", "w", encoding="utf-8").write(REF_TEXT)
    print("saved voice/narrator_ref.wav — listen to it. Not right? edit VOICE_DESCRIPTION and run design again.")
    print("Happy with it? Keep this file forever: it IS the channel's voice. Back it up.")

def cues_of(ep):
    f = os.path.join(ep, "cues.json")
    if not os.path.exists(f):
        sys.exit(f"no cues.json in {ep} — run first:  node ../../export-cues.js   (in the episode folder)")
    return json.load(open(f, encoding="utf-8"))

def cmd_episode(ep):
    cues = cues_of(ep)
    todo = [(i, k, t) for i, sec in enumerate(cues) for k, t in enumerate(sec)
            if not os.path.exists(os.path.join(ep, "vc_raw", f"raw_{i + 1}_{k + 1}.wav"))]
    total = sum(len(s) for s in cues)
    print(f"{total} lines, {total - len(todo)} already done, {len(todo)} to make")
    if not todo: return print("all clips exist → now: node ../../import-voice.js")
    m = load("clone"); p = clone_prompt(m); start = time.time()
    for n, (i, k, text) in enumerate(todo, 1):
        wav, sr = say(m, p, text)
        write(os.path.join(ep, "vc_raw", f"raw_{i + 1}_{k + 1}.wav"), wav, sr)
        el = time.time() - start
        print(f"[{n}/{len(todo)}] s{i + 1}c{k + 1}  {len(wav) / sr:4.1f}s  ~{el / n * (len(todo) - n) / 60:.0f} min left  {text[:50]}")
    print("done → now:  node ../../import-voice.js")

def cmd_redo(ep, s, k):
    text = cues_of(ep)[int(s) - 1][int(k) - 1]
    m = load("clone"); wav, sr = say(m, clone_prompt(m), text)
    write(os.path.join(ep, "vc_raw", f"raw_{s}_{k}.wav"), wav, sr)
    print(f"redid s{s}c{k}: {text}\nthen:  node ../../import-voice.js")

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["test"]: cmd_test()
    elif a[:1] == ["design"]: cmd_design()
    elif a[:1] == ["episode"] and len(a) == 2: cmd_episode(os.path.abspath(a[1]))
    elif a[:1] == ["redo"] and len(a) == 4: cmd_redo(os.path.abspath(a[1]), a[2], a[3])
    else: print(__doc__)
