#!/usr/bin/env python3
"""Render an animated explainer video: Ratio & Proportion for Competitive Exams."""
import math, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import matplotlib

W, H, FPS = 1920, 1080, 24
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ratio_proportion_exams.mp4")
FONT_DIR = os.path.join(os.path.dirname(matplotlib.__file__), "mpl-data", "fonts", "ttf")

BG      = (13, 16, 30)
PANEL   = (26, 32, 54)
PANEL2  = (34, 42, 70)
HEADER  = (48, 58, 96)
TXT     = (232, 236, 247)
MUTED   = (150, 160, 190)
GREEN   = (74, 222, 128)
RED     = (248, 113, 113)
AMBER   = (251, 191, 36)
BLUE    = (96, 165, 250)
PURPLE  = (192, 132, 252)

_fc = {}
def F(size, bold=False, mono=False):
    name = ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf") if not mono else "DejaVuSansMono.ttf"
    key = (name, size)
    if key not in _fc:
        _fc[key] = ImageFont.truetype(os.path.join(FONT_DIR, name), size)
    return _fc[key]

def ez(t, dur=0.45):
    t = max(0.0, min(1.0, t / dur if dur else 1.0))
    return t * t * (3 - 2 * t)

def tw(d, s, f):
    b = d.textbbox((0, 0), s, font=f)
    return b[2] - b[0]

def ctext(d, cx, y, s, f, fill):
    d.text((cx - tw(d, s, f) / 2, y), s, font=f, fill=fill)

def arrow(d, x1, y1, x2, y2, color, w=5, head=14):
    d.line([x1, y1, x2, y2], fill=color, width=w)
    ang = math.atan2(y2 - y1, x2 - x1)
    a1, a2 = ang + math.radians(153), ang - math.radians(153)
    d.polygon([(x2, y2),
               (x2 + head * math.cos(a1), y2 + head * math.sin(a1)),
               (x2 + head * math.cos(a2), y2 + head * math.sin(a2))], fill=color)

def chip(d, x, y, s, f, fill, fg, pad=14):
    w = tw(d, s, f) + pad * 2
    h = f.size + 18
    d.rounded_rectangle([x, y, x + w, y + h], h / 2, fill=fill)
    ctext(d, x + w / 2, y + 7, s, f, fg)
    return w, h

class Scene:
    def __init__(self, dur, render):
        self.dur, self.render = dur, render

def make_base():
    img = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 6], fill=AMBER)
    return img, d

def add(base, t, start, dur, fn, dy=24):
    if t < start:
        return
    a = ez(t - start, dur)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fn(ImageDraw.Draw(layer), a)
    if a < 1:
        arr = np.array(layer)
        arr[..., 3] = (arr[..., 3].astype(np.float32) * a).astype(np.uint8)
        layer = Image.fromarray(arr)
    base.alpha_composite(layer, (0, int((1 - a) * dy)))

def header(t, base, title, rule, col):
    def f(dd, a):
        dd.text((120, 70), title, font=F(56, bold=True), fill=col)
        dd.text((120, 150), rule, font=F(30), fill=MUTED)
    add(base, t, 0.1, 0.5, f)

def prob_panel(t, base, text, y=240):
    def f(dd, a):
        d_rounded = dd.rounded_rectangle([160, y, 1760, y + 90], 16, fill=PANEL2, outline=BLUE, width=3)
        dd.text((200, y + 24), text, font=F(32, bold=True), fill=TXT)
    add(base, t, 0.7, 0.5, f)

def steps(t, base, lines, y0=380, lh=78, col=GREEN, fsize=32, mono=True):
    for i, line in enumerate(lines):
        def fl(dd, a, line=line, y=y0 + i * lh):
            col_i = col
            dd.text((220, y), line, font=F(fsize, mono=mono), fill=col_i)
        add(base, t + i * 0.9, 0.0, 0.4, fl)

def result_chip(t, base, text, y=960, col=GREEN):
    def f(dd, a):
        w, h = chip(dd, 0, 0, text, F(30, bold=True), (20, 70, 40), col)
        dd.rounded_rectangle([W / 2 - w / 2, y, W / 2 + w / 2, y + h], h / 2, fill=(20, 70, 40))
        ctext(dd, W / 2, y + 9, text, F(30, bold=True), col)
    add(base, t, 0.0, 0.5, f)

# ---------------------------------------------------------------- scenes
def title_scene(t):
    base, d = make_base()
    def f1(dd, a):
        ctext(dd, W / 2, 260, "Ratio & Proportion", F(88, bold=True), TXT)
        ctext(dd, W / 2, 390, "Competitive Exam Maths — concepts, types & tricks", F(38), MUTED)
    def f2(dd, a):
        labels = [("a : b", "comparing two quantities", BLUE),
                  ("a : b :: c : d", "proportion", GREEN),
                  ("ad = bc", "extremes × means", AMBER),
                  ("5 types", "must-know exam problems", PURPLE)]
        x0, y, s, gap = 160, 560, 380, 40
        for i, (lab, sub, col) in enumerate(labels):
            x = x0 + i * (s + gap)
            dd.rounded_rectangle([x, y, x + s, y + 150], 18, fill=PANEL, outline=col, width=4)
            ctext(dd, x + s / 2, y + 34, lab, F(42, bold=True, mono=True), col)
            ctext(dd, x + s / 2, y + 96, sub, F(23), MUTED)
    def f3(dd, a):
        ctext(dd, W / 2, 830, "Ratio questions appear in SSC, banking, CAT, GRE, aptitude tests — usually 2-4 marks each.",
              F(28), MUTED)
    add(base, t, 0.2, 0.6, f1)
    add(base, t, 1.0, 0.6, f2)
    add(base, t, 1.8, 0.5, f3)
    return base

def basics_scene(t):
    base, d = make_base()
    header(t, base, "Ratio — The Basics",
           "A ratio compares two quantities of the same kind and same unit.  a : b  means  a / b   (b ≠ 0).", BLUE)
    def f1(dd, a):
        dd.text((240, 300), "12 : 18", font=F(72, bold=True, mono=True), fill=TXT)
        arrow(dd, 620, 345, 820, 345, GREEN, 6)
        dd.text((870, 300), "2 : 3", font=F(72, bold=True, mono=True), fill=GREEN)
        chip(dd, 1150, 315, "divide both by HCF = 6", F(28, bold=True), (40, 46, 76), MUTED)
    def f2(dd, a):
        dd.rounded_rectangle([160, 500, 1760, 780], 18, fill=PANEL, outline=BLUE, width=3)
        dd.text((220, 530), "Key properties", font=F(34, bold=True), fill=BLUE)
        dd.text((220, 600), "1.  Order matters:   12 : 18  ≠  18 : 12", font=F(30, mono=True), fill=TXT)
        dd.text((220, 660), "2.  Same units first:   50 cm : 2 m  =  50 : 200  =  1 : 4", font=F(30, mono=True), fill=TXT)
        dd.text((220, 720), "3.  Multiply/divide both terms by the same number → ratio unchanged", font=F(30, mono=True), fill=TXT)
    def f3(dd, a):
        chip(dd, 160, 850, "a : b = a / b", F(30, bold=True, mono=True), (40, 46, 76), BLUE)
        chip(dd, 560, 850, "a : b = ak : bk  (k ≠ 0)", F(30, bold=True, mono=True), (40, 46, 76), BLUE)
        chip(dd, 1120, 850, "12 : 18 = 2 : 3 = 6 : 9", F(30, bold=True, mono=True), (40, 46, 76), BLUE)
    add(base, t, 0.9, 0.6, f1)
    add(base, t, 2.2, 0.6, f2)
    add(base, t, 4.2, 0.6, f3)
    return base

def proportion_scene(t):
    base, d = make_base()
    header(t, base, "Proportion",
           "Four quantities are in proportion when two ratios are equal:   a : b :: c : d   ⇔   a / b = c / d.", GREEN)
    def f1(dd, a):
        dd.text((540, 280), "a  :  b  ::  c  :  d", font=F(64, bold=True, mono=True), fill=TXT)
        for x, lab, col in [(560, "extreme", GREEN), (730, "mean", AMBER),
                            (1050, "mean", AMBER), (1260, "extreme", GREEN)]:
            dd.text((x, 370), lab, font=F(26, bold=True), fill=col)
    def f2(dd, a):
        dd.rounded_rectangle([460, 460, 1460, 560], 16, fill=PANEL2, outline=GREEN, width=3)
        ctext(dd, 960, 482, "product of extremes  =  product of means    a × d  =  b × c",
              F(36, bold=True), GREEN)
    def f3(dd, a):
        dd.text((240, 630), "Example 1:   3 : 4 :: 9 : 12", font=F(34, mono=True), fill=TXT)
        dd.text((900, 630), "3 × 12 = 4 × 9 = 36  ✔", font=F(34, mono=True, bold=True), fill=GREEN)
        dd.text((240, 710), "Example 2:   4 : x :: 12 : 21", font=F(34, mono=True), fill=TXT)
        dd.text((900, 710), "x × 12 = 4 × 21  →  x = 84/12 = 7", font=F(34, mono=True, bold=True), fill=AMBER)
    def f4(dd, a):
        chip(dd, 240, 850, "mean proportional between a and b  =  √(a·b)", F(28, bold=True, mono=True), (40, 46, 76), PURPLE)
        chip(dd, 1030, 850, "third proportional to a, b  =  b²/a", F(28, bold=True, mono=True), (40, 46, 76), PURPLE)
    add(base, t, 0.9, 0.6, f1)
    add(base, t, 2.0, 0.6, f2)
    add(base, t, 3.4, 0.6, f3)
    add(base, t, 5.4, 0.6, f4)
    return base

def divide_scene(t):
    base, d = make_base()
    header(t, base, "Type 1 — Dividing an Amount in a Given Ratio",
           "The most common exam pattern: split a total amount according to a ratio.", BLUE)
    prob_panel(t, base, "Q:  Divide Rs. 1200 among A, B and C in the ratio  2 : 3 : 5")
    steps(t, base, [
        "Step 1:  total parts  =  2 + 3 + 5  =  10",
        "Step 2:  one part  =  1200 / 10  =  120",
        "Step 3:  A = 2 × 120 = 240      B = 3 × 120 = 360      C = 5 × 120 = 600",
        "Check:   240 + 360 + 600  =  1200  ✔",
    ], y0=400, lh=90, fsize=34)
    result_chip(t, base, "A : B : C  =  Rs. 240 : Rs. 360 : Rs. 600", y=810)
    def trick(dd, a):
        dd.rounded_rectangle([160, 900, 1760, 990], 16, fill=(70, 55, 15), outline=AMBER, width=3)
        dd.text((220, 918), "TRICK:   share of X  =  (X's parts / total parts) × amount      →   A = (2/10) × 1200 = 240",
                font=F(30, bold=True, mono=True), fill=AMBER)
    add(base, t, 6.0, 0.6, trick)
    return base

def combine_scene(t):
    base, d = make_base()
    header(t, base, "Type 2 — Combining Two Ratios (find A : B : C)",
           "When two ratios share a common term, make that term equal using the LCM.", PURPLE)
    prob_panel(t, base, "Q:  If  A : B = 2 : 3   and   B : C = 4 : 5,   find  A : B : C")
    steps(t, base, [
        "Common term B:  3 in A:B,  4 in B:C   →   LCM(3, 4) = 12",
        "A : B = 2 : 3   =   ( × 4 )   8 : 12",
        "B : C = 4 : 5   =   ( × 3 )   12 : 15",
        "B is now 12 in both  →   join them:",
    ], y0=400, lh=90, fsize=34)
    def f_ans(dd, a):
        dd.text((760, 780), "A : B : C  =  8 : 12 : 15", font=F(52, bold=True, mono=True), fill=GREEN)
    add(base, t, 4.2, 0.6, f_ans)
    def trick(dd, a):
        dd.rounded_rectangle([160, 900, 1760, 990], 16, fill=(70, 55, 15), outline=AMBER, width=3)
        dd.text((220, 918), "TRICK:   A:B = m:n and B:C = p:q   →   A:B:C = mp : np : nq      →   (2×4) : (3×4) : (3×5)",
                font=F(30, bold=True, mono=True), fill=AMBER)
    add(base, t, 5.6, 0.6, trick)
    return base

def ages_scene(t):
    base, d = make_base()
    header(t, base, "Type 3 — Ratio of Ages",
           "Present ratio + a future ratio → take a multiplier x and form one equation.", GREEN)
    prob_panel(t, base, "Q:  Ages of A and B are in the ratio 4 : 5.  After 8 years the ratio becomes 6 : 7.  Find present ages.")
    steps(t, base, [
        "Let present ages be  4x  and  5x",
        "After 8 years:   (4x + 8) / (5x + 8)  =  6 / 7",
        "Cross-multiply:   7(4x + 8)  =  6(5x + 8)",
        "28x + 56  =  30x + 48     →     2x = 8     →     x = 4",
        "Present ages:   A = 4 × 4 = 16 years      B = 5 × 4 = 20 years",
    ], y0=400, lh=88, fsize=33)
    result_chip(t, base, "A = 16 yrs,  B = 20 yrs   (verify: 24/28 = 6/7 ✔)", y=880)
    return base

def mixture_scene(t):
    base, d = make_base()
    header(t, base, "Type 4 — Mixtures",
           "Total quantity is fixed for existing items; only the changed item gets the +x.", AMBER)
    prob_panel(t, base, "Q:  A 24 L mixture has milk : water = 5 : 1.  How much water must be added to make it 5 : 3 ?")
    steps(t, base, [
        "Milk  =  (5/6) × 24  =  20 L          Water  =  24 - 20  =  4 L",
        "After adding x L water:      20 / (4 + x)  =  5 / 3",
        "Cross-multiply:   20 × 3  =  5 × (4 + x)     →     60 = 20 + 5x",
        "5x = 40     →     x = 8",
    ], y0=400, lh=92, fsize=34)
    result_chip(t, base, "Add 8 litres of water   (new: milk 20 : water 12 = 5 : 3 ✔)", y=820)
    def note(dd, a):
        chip(dd, 480, 940, "milk stays 20 L — only water changes", F(28, bold=True), (40, 46, 76), MUTED)
        chip(dd, 1080, 940, "adding water never changes milk", F(28, bold=True), (40, 46, 76), MUTED)
    add(base, t, 6.6, 0.6, note)
    return base

def coins_scene(t):
    base, d = make_base()
    header(t, base, "Type 5 — Coins / Income Ratio",
           "Same idea: value = (count × denomination), then total parts.", RED)
    prob_panel(t, base, "Q:  A bag has 50-paise, 25-paise and 10-paise coins in ratio 5 : 9 : 12, totalling Rs. 59.50.  Find each count.")
    steps(t, base, [
        "Let the counts be  5k,  9k,  12k",
        "Total value:  5k(0.50) + 9k(0.25) + 12k(0.10)  =  2.5k + 2.25k + 1.2k",
        "=  5.95k  =  59.50     →     k = 10",
        "Counts:  50 fifty-paise,  90 twenty-five-paise,  120 ten-paise coins",
    ], y0=400, lh=92, fsize=33)
    result_chip(t, base, "Check:  25 + 22.50 + 12  =  Rs. 59.50  ✔", y=830)
    def trick(dd, a):
        dd.rounded_rectangle([160, 930, 1760, 1020], 16, fill=(70, 55, 15), outline=AMBER, width=3)
        dd.text((220, 948), "TRICK:   convert coin counts to money first, then treat it as a plain ratio problem",
                font=F(30, bold=True, mono=True), fill=AMBER)
    add(base, t, 6.2, 0.6, trick)
    return base

def tricks_scene(t):
    base, d = make_base()
    header(t, base, "Shortcut Tricks to Remember",
           "Four tools that solve most ratio questions in under 30 seconds.", BLUE)
    cards = [
        ("Fraction of total", "share = (own parts / total parts) × amount", BLUE, 0.9),
        ("Componendo & Dividendo", "a/b = c/d  ⇒  (a+b)/(a-b) = (c+d)/(c-d)", GREEN, 1.7),
        ("Derived ratios", "duplicate a²:b²   ·   sub-duplicate √a:√b", AMBER, 2.5),
        ("Mean proportional", "between a and b   =   √(a × b)", PURPLE, 3.3),
    ]
    pos = [(160, 260), (980, 260), (160, 620), (980, 620)]
    for (title, formula, col, st), (x, y) in zip(cards, pos):
        def fcard(dd, a, x=x, y=y, title=title, formula=formula, col=col):
            dd.rounded_rectangle([x, y, x + 780, y + 300], 18, fill=PANEL, outline=col, width=4)
            dd.text((x + 40, y + 40), title, font=F(36, bold=True), fill=col)
            dd.text((x + 40, y + 130), formula, font=F(30, mono=True), fill=TXT)
        add(base, t, st, 0.5, fcard)
    def f5(dd, a):
        ctext(dd, W / 2, 980, "spot the type → pick the tool → one equation → answer", F(32, bold=True), GREEN)
    add(base, t, 4.2, 0.6, f5)
    return base

def summary_scene(t):
    base, d = make_base()
    def f1(dd, a):
        ctext(dd, W / 2, 70, "Exam Cheat Sheet", F(56, bold=True), TXT)
    add(base, t, 0.1, 0.5, f1)
    rows = [
        ("Basics", "a:b  =  a/b   ·   ak : bk unchanged   ·   simplify by HCF", BLUE),
        ("Proportion", "a : b :: c : d   ⇔   a·d = b·c   (extremes × means)", GREEN),
        ("Divide amount", "share = (parts owned / total parts) × amount", AMBER),
        ("Combine ratios", "equalize the common term by LCM, then join", PURPLE),
        ("Ages / mixtures", "multiplier x → one equation from the changed state", RED),
    ]
    for i, (name, rule, col) in enumerate(rows):
        y = 180 + i * 130
        def frow(dd, a, y=y, name=name, rule=rule, col=col):
            dd.rounded_rectangle([160, y, 1760, y + 108], 16, fill=PANEL, outline=col, width=3)
            dd.rounded_rectangle([160, y, 470, y + 108], 16, fill=PANEL2)
            ctext(dd, 315, y + 32, name, F(34, bold=True), col)
            dd.text((510, y + 34), rule, font=F(30, mono=True), fill=TXT)
        add(base, t, 0.6 + i * 0.55, 0.5, frow)
    def f2(dd, a):
        ctext(dd, W / 2, 940, "Practice daily: 10 ratio questions a day = free marks in every aptitude paper.",
              F(30, bold=True), GREEN)
    add(base, t, 3.6, 0.6, f2)
    return base

SCENES = [
    Scene(4.5, title_scene),
    Scene(7.5, basics_scene),
    Scene(7.5, proportion_scene),
    Scene(8.5, divide_scene),
    Scene(8.5, combine_scene),
    Scene(9.5, ages_scene),
    Scene(9.0, mixture_scene),
    Scene(5.5, coins_scene),
    Scene(6.5, tricks_scene),
    Scene(6.0, summary_scene),
]

def render_frame(gtime):
    acc = 0.0
    for sc in SCENES:
        if gtime < acc + sc.dur or sc is SCENES[-1]:
            img = sc.render(gtime - acc)
            break
        acc += sc.dur
    total = sum(s.dur for s in SCENES)
    fade = 0.5
    if gtime < fade:
        k = gtime / fade
    elif gtime > total - fade:
        k = (total - gtime) / fade
    else:
        k = 1.0
    if k < 1:
        k = max(0.0, k)
        arr = (np.array(img).astype(np.float32) * k).astype(np.uint8)
        img = Image.fromarray(arr)
    return img

def main():
    ffmpeg = "/home/appuser/.local/lib/python3.12/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2"
    total = sum(s.dur for s in SCENES)
    nframes = int(total * FPS)
    cmd = [ffmpeg, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium",
           "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
    for i in range(nframes):
        img = render_frame(i / FPS)
        proc.stdin.write(img.convert("RGB").tobytes())
        if i % 240 == 0:
            print(f"frame {i}/{nframes}", flush=True)
    proc.stdin.close()
    proc.wait()
    print("done:", OUT, os.path.getsize(OUT), "bytes,", round(total, 1), "s")

if __name__ == "__main__":
    main()
