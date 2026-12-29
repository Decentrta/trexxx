"""On Watch narrator: whole passages in one cloned voice, then cut exactly at the caption lines."""
import json, os, re, sys, difflib
import numpy as np
SR = 48000
REF_TEXT = "Your day is a rota. Each man kept a watch of six hours. At night, Phillips listened from eight until two, and Bride from two until eight. And listening was only half the job. Passengers paid to send private telegrams from the middle of the ocean, called Marconigrams."

# ---------- alignment: which moment belongs to which word ----------
def letters(text):
    """text -> per word, the letters wav2vec2 knows (A-Z and ')"""
    t = text.upper().replace("\u2019", "'").replace("-", " ").replace("\u2014", " ")
    return [w for w in (re.sub(r"[^A-Z']", "", w).strip("'") for w in t.split()) if w]

def viterbi(logp, ids, blank):
    """CTC forced alignment. logp [T,V], ids = token list. Returns first and last frame of every token."""
    T, N = len(logp), len(ids); S = 2 * N + 1
    lab = np.full(S, blank); lab[1::2] = ids
    if T < N: raise ValueError("audio too short for its text")
    can2 = np.zeros(S, bool); can2[3::2] = lab[3::2] != lab[1:-2:2]
    score = np.full(S, -np.inf); score[0] = logp[0, blank]; score[1] = logp[0, lab[1]]
    back = np.zeros((T, S), np.int8)
    for t in range(1, T):
        a = score; b = np.r_[-np.inf, score[:-1]]; c = np.where(can2, np.r_[-np.inf, -np.inf, score[:-2]], -np.inf)
        m = np.stack([a, b, c]); k = m.argmax(0); back[t] = k
        score = m[k, np.arange(S)] + logp[t, lab]
    s = S - 1 if score[S - 1] >= score[S - 2] else S - 2
    first, last = [0] * N, [0] * N
    seen = set()
    for t in range(T - 1, -1, -1):
        if s % 2:
            i = s // 2; first[i] = t
            if i not in seen: last[i] = t; seen.add(i)
        s -= int(back[t, s])
    return first, last

def word_times(x16, text, emit):
    """[(start, end)] in seconds for each written word group, using emit(x16) -> (logp, vocab, blank, sep)"""
    logp, vocab, blank, sep = emit(x16); ws = letters(text); ids, own = [], []
    for w, word in enumerate(ws):
        if w: ids.append(sep); own.append(-1)
        for ch in word: ids.append(vocab[ch]); own.append(w)
    f, l = viterbi(logp, ids, blank); hop = len(x16) / 16000 / len(logp)
    out = [[1e9, 0] for _ in ws]
    for i, w in enumerate(own):
        if w >= 0: out[w][0] = min(out[w][0], f[i] * hop); out[w][1] = max(out[w][1], (l[i] + 1) * hop)
    inv = {v: k for k, v in vocab.items()}; g = logp.argmax(1); heard = "".join(inv.get(int(c), "") for i, c in enumerate(g) if c != blank and (i == 0 or c != g[i - 1]))
    heard = re.sub(r"[^A-Z' ]", "", heard.replace("|", " "))
    return out, heard

def rms(x, n): 
    m = len(x) // n; return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12)

def cut_points(x, cues, times):
    """sample position of the quietest instant between the last word of a line and the first word of the next"""
    cuts, w = [], 0; n = SR // 200                                  # 5 ms steps
    e = rms(x, n); top = 20 * np.log10(np.percentile(e, 95))
    for c in cues[:-1]:
        w += len(letters(c)); a, b = times[w - 1][1], times[w][0]
        i, j = max(0, int((min(a, b) - 0.03) * 200)), min(len(e), int((max(a, b) + 0.03) * 200) + 1)
        r = 20 * np.log10(e[i:j]); quiet = r < min(top - 30, r.min() + 14); run, best = 0, None
        for k, v in enumerate(list(quiet) + [False]):               # the last real pause (60 ms or more) in the window
            if v: run += 1
            elif run: best = (k - run, k) if run >= 12 else best; run = 0
        cuts.append((i + (max(best[0] + 4, best[1] - 8) if best else int(r.argmin()))) * n)   # pause belongs to the line before it; cut 40 ms before the next word
    return cuts

# ---------- one passage ----------
def trim(x):
    e = 20 * np.log10(rms(x, SR // 100)); v = np.where(e > np.percentile(e, 95) - 38)[0]
    return x[max(0, v[0] * 480 - 1440):min(len(x), (v[-1] + 1) * 480 + 4800)]

def level(x, target=-20.0):
    e = rms(x, SR // 50); v = e[e > e.max() * 0.06]; g = 10 ** (target / 20) / np.sqrt((v ** 2).mean()); g = min(g, 0.89 / np.abs(x).max())
    return x * g

def judge(x, text, heard):
    d = len(x) / SR; pace = len(text.split()) / d * 60; want = " ".join(letters(text))
    sim = difflib.SequenceMatcher(None, want.replace(" ", ""), heard.replace(" ", ""), autojunk=False).ratio()
    e = 20 * np.log10(rms(x, SR // 50)); q = e < np.percentile(e, 95) - 34; run = best = 0
    for v in q: run = run + 1 if v else 0; best = max(best, run)
    bad = []
    if sim < 0.86: bad.append("words may be wrong")
    if pace > 195: bad.append("too fast")
    if pace < 120: bad.append("too slow")
    if best / 50 > 1.4: bad.append("long hole")
    return sim - 0.05 * len(bad), pace, bad, sim

def passages(script, version):
    v = script[version]
    for s, ps in enumerate(v["passages"]):
        for p, ks in enumerate(ps): yield s, p, ks, [v["cues"][s][k] for k in ks]

def assemble(script, version, store, out, pause=0.5, log=print):
    """store[text] = audio (48 kHz) and word times -> vc_raw/, narration.json, cues.json, one listening file per section"""
    import soundfile as sf
    os.makedirs(f"{out}/vc_raw", exist_ok=True); os.makedirs(f"{out}/listen", exist_ok=True)
    v = script[version]; q = SR // 100; whole = []; total = 0
    for s in range(len(v["cues"])):
        sec, ps = [], [r for r in passages(script, version) if r[0] == s]
        for _, p, ks, cues in ps:
            x, times = store[" ".join(cues)]
            if p < len(ps) - 1: x = np.r_[x, np.zeros(int(pause * SR))]
            c = [0] + [int(round(k / q)) * q for k in cut_points(x, cues, times)]; end = (len(x) // q) * q; c.append(end)
            for k, a, b in zip(ks, c, c[1:]):
                if b - a < SR * 0.15: raise ValueError(f"line {s+1}.{k+1} came out empty: redo passage {s+1}.{p+1}")
                y = x[a:b].copy(); f = SR // 250                    # fade only where the cut is in silence: a fade inside flowing speech is a click
                if np.abs(y[:f]).max() < 0.01: y[:f] *= np.linspace(0, 1, f)
                if np.abs(y[-f:]).max() < 0.01: y[-f:] *= np.linspace(1, 0, f)
                sf.write(f"{out}/vc_raw/raw_{s+1}_{k+1}.wav", y, SR, subtype="PCM_16"); sec.append(y); total += 1
        y = np.concatenate(sec); sf.write(f"{out}/listen/section_{s+1}.wav", y, SR); whole += [y, np.zeros(int(1.2 * SR))]
    y = np.concatenate(whole); sf.write(f"{out}/listen/whole_film.wav", y, SR)
    json.dump(v["narration"], open(f"{out}/narration.json", "w"), indent=1); json.dump(v["cues"], open(f"{out}/cues.json", "w"), indent=1)
    words = sum(len(t.split()) for t in v["narration"]); log(f"{version}: {total} lines, {len(y)/SR/60:.1f} minutes, {words/(len(y)/SR)*60:.0f} words a minute with pauses")
