#!/usr/bin/env python3
"""Render an animated explainer video: Binary Tree Traversals (Inorder, Preorder, Postorder)."""
import math, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import matplotlib

W, H, FPS = 1920, 1080, 24
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "binary_tree_traversals.mp4")
FONT_DIR = os.path.join(os.path.dirname(matplotlib.__file__), "mpl-data", "fonts", "ttf")

BG      = (13, 16, 30)
PANEL   = (26, 32, 54)
PANEL2  = (34, 42, 70)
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
    d.rectangle([0, 0, W, 6], fill=GREEN)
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
        dd.text((120, 60), title, font=F(54, bold=True), fill=col)
        dd.text((120, 136), rule, font=F(30), fill=MUTED)
    add(base, t, 0.1, 0.5, f)

# ---------------------------------------------------------------- example tree
POS = {1: (960, 330), 2: (640, 500), 3: (1280, 500),
       4: (480, 670), 5: (800, 670), 6: (1120, 670), 7: (1440, 670)}
EDGES = [(1, 2), (1, 3), (2, 4), (2, 5), (3, 6), (3, 7)]
R = 44

def draw_tree(dd, states, col, scale=1.0, ox=0, oy=0, show_edges=True):
    fnode = F(int(38 * scale), bold=True)
    if show_edges:
        for a, b in EDGES:
            (x1, y1), (x2, y2) = POS[a], POS[b]
            dd.line([x1 * scale + ox, y1 * scale + oy, x2 * scale + ox, y2 * scale + oy],
                    fill=(96, 108, 148), width=5)
    for node, (x, y) in POS.items():
        x, y = x * scale + ox, y * scale + oy
        st = states.get(node, "unvisited")
        if st == "current":
            fill, outline, wd = col, col, 5
        elif st == "visited":
            fill, outline, wd = (20, 70, 40), col, 4
        else:
            fill, outline, wd = PANEL2, (96, 108, 148), 3
        dd.ellipse([x - R * scale, y - R * scale, x + R * scale, y + R * scale],
                   fill=fill, outline=outline, width=wd)
        ctext(dd, x, y - int(20 * scale), str(node), fnode,
              TXT if st == "unvisited" else col)

def states_at(t, order, start, interval):
    states = {}
    for i, node in enumerate(order):
        st = start + i * interval
        if t >= st:
            states[node] = "current" if (i == len(order) - 1 or t < st + interval) else "visited"
    return states

def traversal_scene(t, name, order, rule, col, note):
    base, d = make_base()
    header(t, base, name, rule, col)
    interval, start = 1.15, 1.9
    states = states_at(t, order, start, interval)
    def ftree(dd, a):
        draw_tree(dd, states, col)
    add(base, t, 0.0, 0.3, ftree, dy=0)
    for i, node in enumerate(order):
        st = start + i * interval + 0.25
        def fout(dd, a, i=i, node=node):
            x = 260 + i * 150
            dd.rounded_rectangle([x, 850, x + 110, 950], 14, fill=(20, 70, 40), outline=col, width=3)
            ctext(dd, x + 55, 868, str(node), F(44, bold=True, mono=True), col)
            ctext(dd, x + 55, 956, f"#{i + 1}", F(22), MUTED)
        add(base, t, st, 0.3, fout, dy=14)
    if note:
        def fnote(dd, a):
            w, _ = chip(dd, 0, 0, note, F(27, bold=True), (40, 46, 76), col)
            chip(dd, W / 2 - w / 2, 1000, note, F(27, bold=True), (40, 46, 76), col)
        add(base, t, start + len(order) * interval, 0.5, fnote)
    return base

def title_scene(t):
    base, d = make_base()
    def f1(dd, a):
        ctext(dd, W / 2, 240, "Binary Tree Traversals", F(84, bold=True), TXT)
        ctext(dd, W / 2, 360, "Inorder  ·  Preorder  ·  Postorder  —  with a worked example", F(38), MUTED)
    def f2(dd, a):
        items = [("Preorder", "Root → Left → Right", BLUE),
                 ("Inorder", "Left → Root → Right", GREEN),
                 ("Postorder", "Left → Right → Root", PURPLE)]
        x0, y, s, gap = 200, 560, 460, 70
        for i, (lab, sub, col) in enumerate(items):
            x = x0 + i * (s + gap)
            dd.rounded_rectangle([x, y, x + s, y + 150], 18, fill=PANEL, outline=col, width=4)
            ctext(dd, x + s / 2, y + 30, lab, F(44, bold=True), col)
            ctext(dd, x + s / 2, y + 95, sub, F(26, mono=True), MUTED)
    def f3(dd, a):
        ctext(dd, W / 2, 830, "One example tree, three visiting orders — asked in almost every campus placement test.",
              F(28), MUTED)
    add(base, t, 0.2, 0.6, f1)
    add(base, t, 1.0, 0.6, f2)
    add(base, t, 1.8, 0.5, f3)
    return base

def tree_intro_scene(t):
    base, d = make_base()
    header(t, base, "Our Example Tree", "7 nodes, height 2.  Every node: Left child, Right child, and itself (Root).", GREEN)
    states = {}
    for i, node in enumerate([1, 2, 3, 4, 5, 6, 7]):
        if t >= 0.9 + i * 0.35:
            states[node] = "current" if t < 0.9 + i * 0.35 + 0.35 else "visited"
    def ftree(dd, a):
        draw_tree(dd, states, GREEN)
    add(base, t, 0.0, 0.3, ftree, dy=0)
    def f1(dd, a):
        dd.text((1030, 270), "← ROOT", font=F(30, bold=True), fill=AMBER)
        dd.text((350, 500), "LEFT subtree", font=F(28, bold=True), fill=BLUE)
        dd.text((1370, 500), "RIGHT subtree", font=F(28, bold=True), fill=PURPLE)
    add(base, t, 4.0, 0.6, f1)
    def f2(dd, a):
        chip(dd, 560, 880, "all traversals visit EVERY node exactly once", F(28, bold=True), (40, 46, 76), MUTED)
    add(base, t, 5.2, 0.6, f2)
    return base

def preorder_scene(t):
    return traversal_scene(t, "Preorder  (Root → Left → Right)",
                           [1, 2, 4, 5, 3, 6, 7],
                           "Visit the ROOT first, then the entire LEFT subtree, then the entire RIGHT subtree.",
                           BLUE, "use: copying a tree  ·  prefix expression")

def inorder_scene(t):
    return traversal_scene(t, "Inorder  (Left → Root → Right)",
                           [4, 2, 5, 1, 6, 3, 7],
                           "Finish the LEFT subtree, visit the ROOT, then the RIGHT subtree.",
                           GREEN, "use: inorder of a BST gives SORTED order  ·  infix")

def postorder_scene(t):
    return traversal_scene(t, "Postorder  (Left → Right → Root)",
                           [4, 5, 2, 6, 7, 3, 1],
                           "Finish the LEFT subtree, then the RIGHT subtree, visit the ROOT last.",
                           PURPLE, "use: deleting a tree  ·  postfix expression")

def summary_scene(t):
    base, d = make_base()
    def f1(dd, a):
        ctext(dd, W / 2, 60, "Summary — Where is the ROOT?", F(54, bold=True), TXT)
        ctext(dd, W / 2, 140, "the name tells you the position of the root in the visiting order", F(28), MUTED)
    add(base, t, 0.1, 0.5, f1)
    rows = [
        ("Preorder", "ROOT first",  "Root → L → R", "1 2 4 5 3 6 7", "copy tree, prefix", BLUE),
        ("Inorder",  "ROOT middle", "L → Root → R", "4 2 5 1 6 3 7", "BST → sorted, infix", GREEN),
        ("Postorder", "ROOT last",  "L → R → Root", "4 5 2 6 7 3 1", "delete tree, postfix", PURPLE),
    ]
    for i, (name, pos, order_, out, use, col) in enumerate(rows):
        y = 230 + i * 190
        def frow(dd, a, y=y, name=name, pos=pos, order_=order_, out=out, use=use, col=col):
            dd.rounded_rectangle([160, y, 1760, y + 160], 18, fill=PANEL, outline=col, width=3)
            dd.text((210, y + 22), name, font=F(40, bold=True), fill=col)
            dd.text((500, y + 30), pos, font=F(30, bold=True), fill=AMBER)
            dd.text((820, y + 30), order_, font=F(30, mono=True), fill=TXT)
            dd.text((210, y + 95), "output: " + out, font=F(30, mono=True, bold=True), fill=col)
            dd.text((820, y + 95), "use: " + use, font=F(26), fill=MUTED)
        add(base, t, 0.6 + i * 0.6, 0.5, frow)
    def f2(dd, a):
        ctext(dd, W / 2, 880, 'MEMORY TRICK:  Pre = root FIRST  ·  In = root IN-side (middle)  ·  Post = root at the END',
              F(30, bold=True), GREEN)
        ctext(dd, W / 2, 950, "left always comes before right in all three.", F(28), MUTED)
    add(base, t, 2.6, 0.6, f2)
    return base

SCENES = [
    Scene(4.5, title_scene),
    Scene(7.0, tree_intro_scene),
    Scene(11.5, preorder_scene),
    Scene(11.5, inorder_scene),
    Scene(11.5, postorder_scene),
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
