#!/usr/bin/env python3
"""Render an animated explainer video: Database Normalization 1NF -> 2NF -> 3NF -> BCNF."""
import math, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import matplotlib

W, H, FPS = 1920, 1080, 24
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "normalization_1nf_2nf_3nf_bcnf.mp4")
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

def table(d, x, y, cols, rows, col_w, row_h=54, f_head=None, f_cell=None,
          pk=(), bad=(), header_fill=HEADER, cell_fill=PANEL, txt=TXT,
          border=(96, 108, 148), bad_color=RED, pk_color=AMBER):
    f_head = f_head or F(27, bold=True)
    f_cell = f_cell or F(26, mono=True)
    tw_total, th = sum(col_w), row_h * (len(rows) + 1)
    d.rounded_rectangle([x, y, x + tw_total, y + th], 12, fill=cell_fill, outline=border, width=2)
    d.rounded_rectangle([x, y, x + tw_total, y + row_h], 12, fill=header_fill, outline=border, width=2)
    d.rectangle([x, y + row_h - 12, x + tw_total, y + row_h], fill=header_fill)
    d.line([x, y + row_h, x + tw_total, y + row_h], fill=border, width=2)
    cx = x
    for ci, c in enumerate(cols):
        cw = col_w[ci]
        col = pk_color if ci in pk else txt
        ctext(d, cx + cw / 2, y + (row_h - 34) / 2, c, f_head, col)
        if ci in pk:
            d.line([cx + 14, y + row_h - 8, cx + cw - 14, y + row_h - 8], fill=pk_color, width=4)
        cx += cw
    for ri, row in enumerate(rows):
        ry = y + row_h * (ri + 1)
        if ri:
            d.line([x, ry, x + tw_total, ry], fill=(70, 80, 112), width=1)
        cx = x
        for ci, val in enumerate(row):
            cw = col_w[ci]
            col = bad_color if (ri, ci) in bad else txt
            ctext(d, cx + cw / 2, ry + (row_h - 30) / 2, str(val), f_cell, col)
            if (ri, ci) in bad:
                d.rectangle([cx + 2, ry + 2, cx + cw - 2, ry + row_h - 2], outline=bad_color, width=3)
            cx += cw
    return tw_total, th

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
    d.rectangle([0, 0, W, 6], fill=BLUE)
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

def slide_title(fn):
    def render(d, a):
        fn(d)
    return render

# ---------------------------------------------------------------- scenes
def sc_title(d, a):
    pass

def title_scene(t):
    base, d = make_base()
    def f1(dd, a):
        ctext(dd, W / 2, 250, "Database Normalization", F(88, bold=True), TXT)
        ctext(dd, W / 2, 370, "1NF  ·  2NF  ·  3NF  ·  BCNF", F(46), MUTED)
    def f2(dd, a):
        x0, y, s, gap = 250, 560, 300, 60
        labels = [("1NF", "Atomic values"), ("2NF", "No partial deps"),
                  ("3NF", "No transitive deps"), ("BCNF", "All determinants are keys")]
        cols = [BLUE, GREEN, AMBER, PURPLE]
        for i, (lab, sub) in enumerate(labels):
            x = x0 + i * (s + gap)
            dd.rounded_rectangle([x, y, x + s, y + 150], 18, fill=PANEL, outline=cols[i], width=4)
            ctext(dd, x + s / 2, y + 30, lab, F(52, bold=True), cols[i])
            for li, line in enumerate(sub.split("\n")):
                ctext(dd, x + s / 2, y + 96 + li * 26, line, F(23), MUTED)
            if i < 3:
                arrow(dd, x + s + 8, y + 75, x + s + gap - 8, y + 75, MUTED, 5)
    def f3(dd, a):
        ctext(dd, W / 2, 820, '"The key, the whole key, and nothing but the key — so help me Codd"',
              F(30, bold=False), AMBER)
    add(base, t, 0.2, 0.6, f1)
    add(base, t, 1.0, 0.6, f2)
    add(base, t, 1.8, 0.6, f3)
    return base

def staircase_scene(t):
    base, d = make_base()
    steps = [
        ("RAW DATA", "repeating groups, non-atomic", MUTED, 0),
        ("1NF", "atomic cells + primary key", BLUE, 1.2),
        ("2NF", "remove partial dependencies", GREEN, 2.6),
        ("3NF", "remove transitive dependencies", AMBER, 4.0),
        ("BCNF", "every determinant is a superkey", PURPLE, 5.4),
    ]
    sw, sh, overlap = 470, 120, 78
    x0, ybase = 120, 880
    def f1(dd, a):
        ctext(dd, W / 2, 90, "The Normalization Staircase", F(60, bold=True), TXT)
        ctext(dd, W / 2, 170, "each level includes every rule below it", F(30), MUTED)
    add(base, t, 0.1, 0.5, f1)
    for i, (lab, sub, col, st) in enumerate(steps):
        x = x0 + i * (sw - overlap)
        y = ybase - i * 128
        def fstep(dd, a, x=x, y=y, lab=lab, sub=sub, col=col):
            dd.rounded_rectangle([x, y, x + sw, y + sh], 16, fill=PANEL, outline=col, width=4)
            ctext(dd, x + sw / 2, y + 22, lab, F(38, bold=True), col)
            ctext(dd, x + sw / 2, y + 72, sub, F(24), MUTED)
        add(base, t, st, 0.5, fstep)
    def f2(dd, a):
        arrow(dd, 1180, 330, 1300, 240, GREEN, 6)
        dd.text((1320, 300), "stricter at every step", font=F(28, bold=True), fill=GREEN)
    add(base, t, 6.8, 0.5, f2)
    return base

def header_rule(t, base, title, rule, col):
    def f(dd, a):
        dd.text((120, 70), title, font=F(56, bold=True), fill=col)
        dd.text((120, 150), rule, font=F(30), fill=MUTED)
    add(base, t, 0.1, 0.5, f)

def scene_1nf(t):
    base, d = make_base()
    header_rule(t, base, "1NF — First Normal Form",
                "Rule: every cell holds ONE atomic value — no repeating groups, no lists in a cell.", BLUE)
    bad_cols = ["StdID", "StdName", "Courses"]
    bad_rows = [[1, "Aisha", "Math, Physics"], [2, "Ben", "Chemistry"], [3, "Carla", "Math, Biology, Art"]]
    def f_bad(dd, a):
        table(dd, 330, 250, bad_cols, bad_rows, [170, 260, 560], row_h=64, bad={(0, 2), (2, 2)})
        chip(dd, 1180, 290, "✘ multi-valued cells", F(28, bold=True), (80, 30, 40), RED)
    def f_arrow(dd, a):
        arrow(dd, 960, 560, 960, 660, GREEN, 7)
        dd.text((1000, 585), "split multi-values into one row per value", font=F(27), fill=GREEN)
    good_cols = ["StdID", "StdName", "Course"]
    good_rows = [[1, "Aisha", "Math"], [1, "Aisha", "Physics"], [2, "Ben", "Chemistry"],
                 [3, "Carla", "Math"], [3, "Carla", "Biology"]]
    def f_good(dd, a):
        table(dd, 480, 690, good_cols, good_rows, [170, 260, 300], row_h=52, pk={0, 2})
        chip(dd, 1290, 710, "PK = (StdID, Course)", F(26, bold=True), (70, 55, 15), AMBER)
        chip(dd, 1290, 780, "✔ 1NF satisfied", F(26, bold=True), (20, 70, 40), GREEN)
    add(base, t, 0.9, 0.6, f_bad)
    add(base, t, 3.2, 0.5, f_arrow)
    add(base, t, 4.4, 0.6, f_good)
    return base

def scene_2nf(t):
    base, d = make_base()
    header_rule(t, base, "2NF — Second Normal Form",
                "Rule: 1NF + no PARTIAL dependency — non-key columns must depend on the WHOLE composite key.", GREEN)
    cols = ["StdID", "CourseID", "CourseName", "Grade", "StdName"]
    rows = [[1, "C01", "Database", "A", "Aisha"], [1, "C02", "Networks", "B", "Aisha"], [2, "C01", "Database", "C", "Ben"]]
    def f_bad(dd, a):
        table(dd, 360, 240, cols, rows, [160, 200, 300, 160, 240], row_h=58, pk={0, 1}, bad={(0, 4), (0, 2)})
        chip(dd, 1530, 250, "PK = (StdID, CourseID)", F(24, bold=True), (70, 55, 15), AMBER)
    add(base, t, 0.9, 0.6, f_bad)
    fds = [
        ("(StdID, CourseID)", "Grade", GREEN, "FULL dependency  ✔"),
        ("StdID", "StdName", RED, "PARTIAL  ✘  key part alone"),
        ("CourseID", "CourseName", RED, "PARTIAL  ✘  key part alone"),
    ]
    def f_fds(dd, a):
        y0 = 500
        for i, (lhs, rhs, col, note) in enumerate(fds):
            y = y0 + i * 110
            w1 = tw(dd, lhs, F(30, mono=True)) + 36
            dd.rounded_rectangle([300, y, 300 + w1, y + 62], 12, fill=PANEL2, outline=col, width=3)
            ctext(dd, 300 + w1 / 2, y + 14, lhs, F(30, mono=True), TXT)
            arrow(dd, 300 + w1 + 22, y + 31, 300 + w1 + 150, y + 31, col, 5)
            w2 = tw(dd, rhs, F(30, mono=True)) + 36
            dd.rounded_rectangle([300 + w1 + 170, y, 300 + w1 + 170 + w2, y + 62], 12,
                                 fill=PANEL2, outline=col, width=3)
            ctext(dd, 300 + w1 + 170 + w2 / 2, y + 14, rhs, F(30, mono=True), TXT)
            dd.text((300 + w1 + 220 + w2, y + 14), note, font=F(27, bold=True), fill=col)
    add(base, t, 2.4, 0.5, f_fds)
    def f_fix(dd, a):
        arrow(dd, 960, 560, 960, 620, GREEN, 7)
        dd.text((1000, 570), "move each partial dependency to its own table", font=F(27), fill=GREEN)
    add(base, t, 6.6, 0.5, f_fix)
    def f_t1(dd, a):
        table(dd, 200, 680, ["StdID", "CourseID", "Grade"], [[1, "C01", "A"], [1, "C02", "B"], [2, "C01", "C"]],
              [150, 170, 130], row_h=48, pk={0, 1})
        dd.text((200, 660), "ENROLLMENT", font=F(25, bold=True), fill=GREEN)
    def f_t2(dd, a):
        table(dd, 830, 680, ["StdID", "StdName"], [[1, "Aisha"], [2, "Ben"]],
              [140, 170], row_h=48, pk={0})
        dd.text((830, 660), "STUDENT", font=F(25, bold=True), fill=GREEN)
    def f_t3(dd, a):
        table(dd, 1330, 680, ["CourseID", "CourseName"], [["C01", "Database"], ["C02", "Networks"]],
              [150, 180], row_h=48, pk={0})
        dd.text((1330, 660), "COURSE", font=F(25, bold=True), fill=GREEN)
    def f_ok(dd, a):
        chip(dd, 760, 950, "✔ 2NF satisfied", F(26, bold=True), (20, 70, 40), GREEN)
    add(base, t, 7.8, 0.5, f_t1)
    add(base, t, 8.3, 0.5, f_t2)
    add(base, t, 8.8, 0.5, f_t3)
    add(base, t, 9.6, 0.5, f_ok)
    return base

def scene_3nf(t):
    base, d = make_base()
    header_rule(t, base, "3NF — Third Normal Form",
                "Rule: 2NF + no TRANSITIVE dependency — non-key columns must not depend on other non-key columns.", AMBER)
    cols = ["EmpID", "EmpName", "DeptID", "DeptName"]
    rows = [["E1", "Alice", "D10", "Engineering"], ["E2", "Bob", "D10", "Engineering"], ["E3", "Chen", "D20", "Marketing"]]
    def f_bad(dd, a):
        table(dd, 430, 240, cols, rows, [170, 250, 170, 290], row_h=58, pk={0}, bad={(0, 3), (1, 3)})
        chip(dd, 1490, 250, "PK = EmpID", F(24, bold=True), (70, 55, 15), AMBER)
    add(base, t, 0.9, 0.6, f_bad)
    def f_chain(dd, a):
        y = 520
        labels = [("EmpID", "key", AMBER), ("DeptID", "non-key", RED), ("DeptName", "non-key", RED)]
        xs = [260, 800, 1340]
        for i, (lab, note, col) in enumerate(labels):
            x = xs[i]
            dd.rounded_rectangle([x, y, x + 280, y + 70], 12, fill=PANEL2, outline=col, width=3)
            ctext(dd, x + 140, y + 8, lab, F(32, mono=True, bold=True), TXT)
            ctext(dd, x + 140, y + 46, note, F(22), col)
            if i < 2:
                arrow(dd, x + 295, y + 35, xs[i + 1] - 15, y + 35, col, 5)
        dd.text((620, 610), "transitive: key → non-key → non-key   ✘", font=F(30, bold=True), fill=RED)
        dd.text((620, 656), "'Engineering' stored again and again → update anomalies", font=F(25), fill=MUTED)
    add(base, t, 2.4, 0.5, f_chain)
    def f_fix(dd, a):
        arrow(dd, 960, 700, 960, 750, GREEN, 7)
        dd.text((1000, 702), "extract the department data", font=F(27), fill=GREEN)
    add(base, t, 5.6, 0.5, f_fix)
    def f_t1(dd, a):
        table(dd, 300, 800, ["EmpID", "EmpName", "DeptID"],
              [["E1", "Alice", "D10"], ["E2", "Bob", "D10"], ["E3", "Chen", "D20"]],
              [140, 200, 140], row_h=48, pk={0})
        dd.text((300, 780), "EMPLOYEE", font=F(25, bold=True), fill=GREEN)
    def f_t2(dd, a):
        table(dd, 1150, 800, ["DeptID", "DeptName"], [["D10", "Engineering"], ["D20", "Marketing"]],
              [150, 220], row_h=48, pk={0})
        dd.text((1150, 780), "DEPARTMENT", font=F(25, bold=True), fill=GREEN)
    def f_ok(dd, a):
        chip(dd, 790, 990, "✔ 3NF satisfied", F(26, bold=True), (20, 70, 40), GREEN)
    add(base, t, 6.8, 0.5, f_t1)
    add(base, t, 7.3, 0.5, f_t2)
    add(base, t, 8.1, 0.5, f_ok)
    return base

def scene_bcnf(t):
    base, d = make_base()
    header_rule(t, base, "BCNF — Boyce-Codd Normal Form  (3.5NF)",
                "Rule: for EVERY dependency X → Y, X must be a superkey — no exceptions, even in 3NF tables.", PURPLE)
    cols = ["Student", "Subject", "Teacher"]
    rows = [["S1", "Biology", "Mr. Green"], ["S2", "Biology", "Mr. Green"], ["S1", "Chemistry", "Ms. Blue"]]
    def f_bad(dd, a):
        table(dd, 430, 240, cols, rows, [240, 280, 300], row_h=58, pk={0, 1})
        chip(dd, 1420, 250, "candidate keys:", F(24, bold=True), (70, 55, 15), AMBER)
        dd.text((1420, 300), "(Student, Subject)", font=F(26, mono=True), fill=AMBER)
        dd.text((1420, 340), "(Student, Teacher)", font=F(26, mono=True), fill=AMBER)
    add(base, t, 0.9, 0.6, f_bad)
    def f_fds(dd, a):
        y = 500
        dd.rounded_rectangle([300, y, 1080, y + 62], 12, fill=PANEL2, outline=GREEN, width=3)
        dd.text((330, y + 13), "(Student, Subject) → Teacher", font=F(30, mono=True), fill=TXT)
        dd.text((1110, y + 15), "✔ determinant is a key", font=F(27, bold=True), fill=GREEN)
        y2 = 590
        dd.rounded_rectangle([300, y2, 1080, y2 + 62], 12, fill=PANEL2, outline=RED, width=3)
        dd.text((330, y2 + 13), "Teacher → Subject", font=F(30, mono=True), fill=TXT)
        dd.text((1110, y2 + 15), "✘ Teacher is NOT a superkey", font=F(27, bold=True), fill=RED)
        dd.text((300, 680), "3NF tolerates this (Subject is part of a key) — BCNF forbids it.",
                font=F(27), fill=MUTED)
        dd.text((300, 724), "Also: can't record 'Ms. Blue teaches Physics' without a student.",
                font=F(27), fill=MUTED)
    add(base, t, 2.4, 0.5, f_fds)
    def f_fix(dd, a):
        arrow(dd, 960, 790, 960, 840, GREEN, 7)
        dd.text((1000, 792), "decompose so every determinant becomes a key", font=F(27), fill=GREEN)
    add(base, t, 6.4, 0.5, f_fix)
    def f_t1(dd, a):
        table(dd, 200, 880, ["Student", "Teacher"],
              [["S1", "Mr. Green"], ["S2", "Mr. Green"], ["S1", "Ms. Blue"]],
              [220, 240], row_h=48, pk={0, 1})
        dd.text((200, 860), "STUDENT_TEACHER", font=F(25, bold=True), fill=GREEN)
    def f_t2(dd, a):
        table(dd, 1050, 880, ["Teacher", "Subject"],
              [["Mr. Green", "Biology"], ["Ms. Blue", "Chemistry"]],
              [240, 240], row_h=48, pk={0})
        dd.text((1050, 860), "TEACHER_SUBJECT", font=F(25, bold=True), fill=GREEN)
    def f_ok(dd, a):
        chip(dd, 790, 1010, "✔ BCNF satisfied", F(26, bold=True), (20, 70, 40), GREEN)
    add(base, t, 7.6, 0.5, f_t1)
    add(base, t, 8.1, 0.5, f_t2)
    add(base, t, 8.9, 0.5, f_ok)
    return base

def scene_summary(t):
    base, d = make_base()
    def f1(dd, a):
        ctext(dd, W / 2, 70, "Cheat Sheet", F(56, bold=True), TXT)
    add(base, t, 0.1, 0.5, f1)
    rows = [
        ("1NF", "Atomic cells, no repeating groups, PK defined", "multi-value cells", BLUE),
        ("2NF", "1NF + no partial dependency on a composite key", "redundancy from key parts", GREEN),
        ("3NF", "2NF + no transitive (non-key → non-key) dependency", "update/insert/delete anomalies", AMBER),
        ("BCNF", "3NF + every determinant X → Y is a superkey", "non-key determines a prime attribute", PURPLE),
    ]
    for i, (form, rule, kills, col) in enumerate(rows):
        y = 180 + i * 130
        def frow(dd, a, y=y, form=form, rule=rule, kills=kills, col=col):
            dd.rounded_rectangle([160, y, 1760, y + 108], 16, fill=PANEL, outline=col, width=3)
            dd.rounded_rectangle([160, y, 340, y + 108], 16, fill=PANEL2)
            ctext(dd, 250, y + 30, form, F(40, bold=True), col)
            dd.text((380, y + 16), rule, font=F(29), fill=TXT)
            dd.text((380, y + 62), "kills: " + kills, font=F(25), fill=MUTED)
        add(base, t, 0.6 + i * 0.55, 0.5, frow)
    def f2(dd, a):
        ctext(dd, W / 2, 760, '"The key, the whole key, and nothing but the key, so help me Codd"',
              F(34, bold=True), AMBER)
        keys = ["atomic", "whole key", "nothing but the key"]
        cols = [BLUE, GREEN, AMBER]
        x = 560
        for i in range(3):
            w, h = chip(dd, x, 850, keys[i], F(28, bold=True), (40, 46, 76), cols[i])
            x += w + 30
            if i < 2:
                ctext(dd, x + 15, 852, "→", F(34, bold=True), MUTED)
                x += 70
    add(base, t, 3.2, 0.6, f2)
    def f3(dd, a):
        ctext(dd, W / 2, 960, "BCNF = 3NF taken to its strictest form: every determinant must be a key.",
              F(28), MUTED)
    add(base, t, 4.2, 0.6, f3)
    return base

SCENES = [
    Scene(5.0, title_scene),
    Scene(9.0, staircase_scene),
    Scene(8.5, scene_1nf),
    Scene(11.5, scene_2nf),
    Scene(9.5, scene_3nf),
    Scene(10.5, scene_bcnf),
    Scene(7.0, scene_summary),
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
