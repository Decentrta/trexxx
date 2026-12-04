"""Night-drive 2.5D demo, rendered entirely with numpy + Pillow, encoded with ffmpeg."""
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1280, 720
SS = 2
FW, FH = W * SS, H * SS
FPS = 24
DUR = 5.0
N = int(FPS * DUR)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames")
os.makedirs(OUT, exist_ok=True)

S0 = FW / 7.2
CX = FW * 0.46
GROUND = FH * 0.80


def C(x, y):
    return (CX + x * S0, GROUND - y * S0)


def unit(v):
    return v * S0


def smooth_poly(pts, cx, cy, k=6):
    if len(pts) < 3:
        return pts
    out = []
    n = len(pts)
    for i in range(n):
        p0 = pts[(i - 1) % n]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        v1 = (p1[0] - p0[0], p1[1] - p0[1])
        v2 = (p2[0] - p1[0], p2[1] - p1[1])
        l1 = math.hypot(*v1) or 1.0
        l2 = math.hypot(*v2) or 1.0
        r = min(k, l1 * 0.4, l2 * 0.4)
        a = (p1[0] - v1[0] / l1 * r, p1[1] - v1[1] / l1 * r)
        b = (p1[0] + v2[0] / l2 * r, p1[1] + v2[1] / l2 * r)
        out.append(a)
        for s in range(1, 8):
            t = s / 8
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        out.append(b)
    return out


def cpoly(pts):
    return [C(x, y) for x, y in pts]


def draw_round_poly(draw, pts, fill, outline=None, ow=0.0):
    sp = smooth_poly(pts, 0, 0)
    spc = cpoly(sp)
    if fill is not None:
        draw.polygon(spc, fill=fill)
    if outline is not None:
        draw.line(spc + [spc[0]], fill=outline, width=max(1, int(unit(ow))), joint="curve")


def blob(draw, cx_u, cy_u, rx, ry, fill, steps=40):
    pts = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        pts.append((cx_u + rx * math.cos(a), cy_u + ry * math.sin(a)))
    draw.polygon(cpoly(pts), fill=fill)


# ---------------- static background ----------------
rng = np.random.default_rng(7)

sky = np.zeros((FH, FW, 3), dtype=np.float32)
top = np.array([8, 11, 26], dtype=np.float32)
bot = np.array([26, 32, 58], dtype=np.float32)
for yy in range(FH):
    sky[yy, :, :] = top + (bot - top) * (yy / FH) ** 1.25

n_stars = 130
stars = np.stack(
    [
        rng.uniform(0, FW, n_stars),
        rng.uniform(0, GROUND * 0.75, n_stars),
        rng.uniform(0, 2 * math.pi, n_stars),
        rng.uniform(0.6, 1.6, n_stars),
    ],
    axis=1,
)

MOON = (FW * 0.80, FH * 0.18)

hill_seed = rng.uniform(0.25, 1.0, 900)
hill_x = np.linspace(0, FW * 3, 900)


def hills_profile(offset):
    pts = []
    for i in range(0, 300):
        x = i * (FW * 3 / 300)
        h = (
            hill_seed[i * 3] * 0.35
            + hill_seed[(i * 3 + 1) % 900] * 0.15 * math.sin(x / (FW * 0.13))
            + hill_seed[(i * 3 + 2) % 900] * 0.10 * math.sin(x / (FW * 0.045) + 1.7)
        )
        sx = (x - offset) % (FW * 3) - FW
        if -FW * 0.05 <= sx <= FW * 1.05:
            pts.append((sx, GROUND - unit(0.30 + h)))
    return pts


trees = [(rng.uniform(0, FW * 3), rng.uniform(0.35, 0.85), rng.uniform(0.10, 0.22)) for _ in range(26)]


# ---------------- car geometry (side view, facing right) ----------------
BODY = (35, 40, 60)
BODY_DARK = (26, 30, 46)
GLASS_TINT = (140, 170, 210, 42)
INTERIOR = (24, 26, 34)
SEAT = (58, 63, 80)
CHAR = (242, 242, 238)
CHAR_SHADE = (214, 216, 214)
INK = (22, 22, 26)

body_profile = [
    (-2.20, 0.38), (-2.26, 0.80), (-1.95, 1.00), (-1.52, 1.06),
    (-1.30, 1.70), (-0.20, 1.76), (0.66, 1.70), (0.98, 1.02),
    (1.75, 0.90), (2.16, 0.72), (2.24, 0.40), (2.06, 0.30),
    (-2.06, 0.30),
]
window_band = [(-1.34, 1.08), (-1.20, 1.60), (0.58, 1.60), (0.74, 1.08)]
b_pillar = [(-0.60, 1.06), (-0.50, 1.06), (-0.48, 1.62), (-0.60, 1.62)]
windshield = [(0.18, 1.66), (0.58, 1.60), (0.74, 1.08), (0.34, 1.04)]

WHEEL_R = 0.34
WHEELS = [(-1.38, WHEEL_R), (1.42, WHEEL_R)]

CHARS = [
    {"x": -0.98, "phase": 0.0, "driver": True},
    {"x": -0.10, "phase": 1.9, "driver": False},
]


def draw_character(draw, ch, t):
    x = ch["x"]
    hb = 0.013 * math.sin(2 * math.pi * 0.9 * t + ch["phase"])
    blink = min(abs(t - 1.2), abs(t - 3.5)) < 0.07
    # body
    blob(draw, x, 1.02 + hb * 0.4, 0.26, 0.32, CHAR)
    # shading on lower body
    blob(draw, x, 0.88 + hb * 0.3, 0.22, 0.14, CHAR_SHADE)
    # head
    hx, hy = x + 0.02, 1.38 + hb
    blob(draw, hx, hy, 0.205, 0.205, CHAR)
    blob(draw, hx + 0.055, hy - 0.065, 0.11, 0.10, CHAR)
    if ch["driver"]:
        # arm toward wheel
        draw.line(cpoly([(x + 0.16, 1.14 + hb * 0.5), (-0.40, 1.16 + hb * 0.4)]),
                  fill=CHAR, width=max(2, int(unit(0.09))))
        blob(draw, -0.40, 1.16 + hb * 0.4, 0.055, 0.055, CHAR)
    # face
    ex1, ex2 = hx - 0.075, hx + 0.085
    ey = hy + 0.02
    if blink:
        draw.line(cpoly([(ex1 - 0.045, ey), (ex1 + 0.045, ey)]), fill=INK, width=max(3, int(unit(0.032))))
        draw.line(cpoly([(ex2 - 0.045, ey), (ex2 + 0.045, ey)]), fill=INK, width=max(3, int(unit(0.032))))
    else:
        for ex in (ex1, ex2):
            blob(draw, ex, ey, 0.036, 0.046, INK)
    my = hy + 0.125
    draw.line(cpoly([(hx - 0.035, my), (hx + 0.045, my)]), fill=INK, width=max(3, int(unit(0.026))))


def render_frame(fi):
    t = fi / FPS
    v = 5.5  # world speed, car-units/s
    scroll = v * t

    sky_rgba = np.ones((FH, FW, 4), dtype=np.float32) * 255
    sky_rgba[..., :3] = sky
    img = Image.fromarray(sky_rgba.astype(np.uint8), "RGBA").copy()
    arr = np.asarray(img).astype(np.float32)

    # stars
    tw = 0.55 + 0.45 * np.sin(stars[:, 2] + t * 2.0)
    sx = stars[:, 0].astype(int) % FW
    sy = stars[:, 1].astype(int)
    b = (200 + 55 * tw).astype(np.uint8)
    arr[sy, sx, :3] = np.stack([b, b, np.minimum(255, b + 25)], axis=1)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")

    draw = ImageDraw.Draw(img)

    # moon + halo
    halo = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hd.ellipse([MOON[0] - unit(0.9), MOON[1] - unit(0.9), MOON[0] + unit(0.9), MOON[1] + unit(0.9)],
               fill=(210, 220, 240, 40))
    halo = halo.filter(ImageFilter.GaussianBlur(unit(0.25)))
    img = Image.alpha_composite(img, halo)
    draw = ImageDraw.Draw(img)
    draw.ellipse([MOON[0] - unit(0.22), MOON[1] - unit(0.22), MOON[0] + unit(0.22), MOON[1] + unit(0.22)],
                 fill=(232, 236, 246, 255))

    # distant hills (parallax 0.35)
    hp = hills_profile(scroll * 0.35 * S0)
    if len(hp) > 2:
        poly = hp + [(hp[-1][0], GROUND), (hp[0][0], GROUND)]
        draw.polygon(poly, fill=(14, 17, 32, 255))

    # tree silhouettes (parallax 0.55)
    for tx, sc, rr in trees:
        sx = ((tx - scroll * 0.55 * S0) % (FW * 3)) - FW * 0.05
        if -100 < sx < FW + 100:
            base_y = GROUND - unit(0.02)
            th = unit(0.55 * sc)
            draw.rounded_rectangle([sx - unit(rr) / 2, base_y - th, sx + unit(rr) / 2, base_y],
                                   radius=unit(rr) / 2, fill=(13, 16, 30, 255))

    # road
    draw.rectangle([0, GROUND, FW, FH], fill=(24, 25, 31, 255))
    draw.line([(0, GROUND), (FW, GROUND)], fill=(38, 40, 50, 255), width=max(2, int(unit(0.015))))

    # lamp (parallax 0.8): crosses the screen once
    lamp_x = FW * (1.30 - 0.42 * t)
    lamp_near = math.exp(-((lamp_x - CX) / (FW * 0.28)) ** 2)
    if -150 < lamp_x < FW + 150:
        pole_top = GROUND - unit(1.85)
        draw.line([(lamp_x, GROUND - unit(0.05)), (lamp_x, pole_top)], fill=(52, 56, 70, 255),
                  width=max(3, int(unit(0.045))))
        draw.line([(lamp_x, pole_top), (lamp_x - unit(0.35), pole_top + unit(0.06))], fill=(52, 56, 70, 255),
                  width=max(3, int(unit(0.045))))
        lx, ly = lamp_x - unit(0.38), pole_top + unit(0.10)
        glow = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        for rr, aa in [(0.55, 70), (0.32, 110), (0.16, 180)]:
            gd.ellipse([lx - unit(rr), ly - unit(rr), lx + unit(rr), ly + unit(rr)],
                       fill=(255, 232, 170, aa))
        glow = glow.filter(ImageFilter.GaussianBlur(unit(0.10)))
        img = Image.alpha_composite(img, glow)
        draw = ImageDraw.Draw(img)
        # light pool on road
        pool = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pool)
        pd.ellipse([lx - unit(1.6), GROUND - unit(0.10), lx + unit(1.6), GROUND + unit(0.55)],
                   fill=(255, 230, 165, 34))
        pool = pool.filter(ImageFilter.GaussianBlur(unit(0.18)))
        img = Image.alpha_composite(img, pool)
        draw = ImageDraw.Draw(img)

    # center dashes (under car, so drawn before it)
    off = (scroll % 1.6) * -1
    for i in range(-2, 8):
        x0 = CX + (off + i * 1.6 - 0.45) * S0
        x1 = CX + (off + i * 1.6 + 0.45) * S0
        draw.rounded_rectangle([x0, GROUND + unit(0.05), x1, GROUND + unit(0.11)],
                               radius=unit(0.03), fill=(196, 178, 116, 255))

    # foreground dashes (nearer, faster, blurred)
    fg = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    off2 = ((scroll * 1.7) % 3.2) * -1
    for i in range(-2, 7):
        x0 = CX + (off2 + i * 3.2 - 0.75) * S0
        x1 = CX + (off2 + i * 3.2 + 0.75) * S0
        fd.rounded_rectangle([x0, FH - unit(0.28), x1, FH - unit(0.05)],
                             radius=unit(0.05), fill=(150, 136, 92, 90))
    fg = fg.filter(ImageFilter.GaussianBlur(unit(0.07)))
    img = Image.alpha_composite(img, fg)
    draw = ImageDraw.Draw(img)

    # ---------------- interior layer ----------------
    interior = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    dI = ImageDraw.Draw(interior)
    band = cpoly(window_band)
    dI.polygon(band, fill=INTERIOR + (255,))
    for ch in CHARS:
        seat_x = ch["x"] - (0.30 if ch["driver"] else 0.22)
        p1, p2 = C(seat_x - 0.14, 1.52), C(seat_x + 0.14, 0.82)
        dI.rounded_rectangle([p1[0], p1[1], p2[0], p2[1]], radius=int(unit(0.10)), fill=SEAT + (255,))
        draw_character(dI, ch, t)
    # steering wheel
    wc = C(-0.28, 1.16)
    dC_w = dI
    dC_w.ellipse([wc[0] - unit(0.16), wc[1] - unit(0.16), wc[0] + unit(0.16), wc[1] + unit(0.16)],
                 outline=(110, 116, 132, 255), width=max(4, int(unit(0.038))))
    img = Image.alpha_composite(img, interior)
    draw = ImageDraw.Draw(img)

    # ---------------- car layer (body with window holes) ----------------
    car = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    dC = ImageDraw.Draw(car)

    shade_mult = 1.0 + 0.16 * lamp_near
    body_col = tuple(min(255, int(c * shade_mult)) for c in BODY)

    # wheels behind body bottom
    for wx, _ in WHEELS:
        wpt = C(wx, WHEEL_R)
        dC.ellipse([wpt[0] - unit(WHEEL_R), wpt[1] - unit(WHEEL_R),
                    wpt[0] + unit(WHEEL_R), wpt[1] + unit(WHEEL_R)], fill=(16, 17, 22, 255))
        ang = -(v * t) / WHEEL_R
        hub = C(wx, WHEEL_R)
        for k in range(3):
            a = ang + k * 2 * math.pi / 3
            px = hub[0] + unit(WHEEL_R * 0.45) * math.cos(a)
            py = hub[1] + unit(WHEEL_R * 0.45) * math.sin(a)
            dC.ellipse([px - unit(0.035), py - unit(0.035), px + unit(0.035), py + unit(0.035)],
                       fill=(60, 62, 72, 255))
        dC.ellipse([hub[0] - unit(0.09), hub[1] - unit(0.09), hub[0] + unit(0.09), hub[1] + unit(0.09)],
                   fill=(52, 54, 64, 255))

    draw_round_poly(dC, body_profile, body_col + (255,), outline=(16, 19, 30, 255), ow=0.018)
    # body crease
    pts = cpoly([(-2.05, 0.62), (-1.0, 0.68), (0.9, 0.66), (2.10, 0.55)])
    dC.line(pts, fill=tuple(min(255, int(c * shade_mult * 1.35)) for c in BODY), width=max(2, int(unit(0.014))))

    # punch window holes
    hole = Image.new("L", (FW, FH), 0)
    hd = ImageDraw.Draw(hole)
    hd.polygon(cpoly(window_band), fill=255)
    hd.polygon(cpoly(windshield), fill=255)
    alpha = np.asarray(car.getchannel("A")).copy()
    alpha[np.asarray(hole) > 0] = 0
    car.putalpha(Image.fromarray(alpha))

    img = Image.alpha_composite(img, car)
    draw = ImageDraw.Draw(img)

    # glass tint + highlight
    glass = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glass)
    gd.polygon(cpoly(window_band), fill=GLASS_TINT)
    gd.polygon(cpoly(windshield), fill=GLASS_TINT)
    gd.line(cpoly([(-1.25, 1.33), (0.55, 1.33)]), fill=(200, 220, 245, 60), width=max(2, int(unit(0.016))))
    gd.line(cpoly([(0.30, 1.05), (0.50, 1.34)]), fill=(200, 220, 245, 70), width=max(2, int(unit(0.014))))
    img = Image.alpha_composite(img, glass)
    draw = ImageDraw.Draw(img)

    # headlight beam + glow
    beam = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    bd = ImageDraw.Draw(beam)
    nose = C(2.22, 0.62)
    far1, far2 = C(7.0, 0.05), C(7.0, 1.15)
    bd.polygon([nose, far1, far2], fill=(255, 236, 170, 44))
    far1b, far2b = C(4.6, 0.20), C(4.6, 1.05)
    bd.polygon([nose, far1b, far2b], fill=(255, 238, 180, 40))
    for rr, aa in [(0.14, 235), (0.28, 120), (0.5, 60)]:
        bd.ellipse([nose[0] - unit(rr), nose[1] - unit(rr), nose[0] + unit(rr), nose[1] + unit(rr)],
                   fill=(255, 244, 200, aa))
    # taillight
    tail = C(-2.24, 0.62)
    bd.ellipse([tail[0] - unit(0.10), tail[1] - unit(0.10), tail[0] + unit(0.10), tail[1] + unit(0.10)],
               fill=(255, 70, 60, 220))
    beam = beam.filter(ImageFilter.GaussianBlur(unit(0.06)))
    img = Image.alpha_composite(img, beam)

    # lamp sweep highlight on roof
    if lamp_near > 0.05:
        sweep = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sweep)
        a = int(60 * lamp_near)
        sd.line(cpoly([(-2.0, 1.44), (-1.2, 1.46), (0.6, 1.44)]), fill=(255, 232, 170, a),
                width=max(3, int(unit(0.05))))
        sweep = sweep.filter(ImageFilter.GaussianBlur(unit(0.08)))
        img = Image.alpha_composite(img, sweep)

    # ---------------- post ----------------
    arr = np.asarray(img.convert("RGB")).astype(np.float32)

    # camera push-in + bob
    scale = 1.0 + 0.055 * (t / DUR)
    bob = 2.5 * SS * math.sin(2 * math.pi * 1.1 * t)
    cw, chh = FW / scale, FH / scale
    x0 = (FW - cw) / 2
    y0 = (FH - chh) / 2 + bob
    yi, xi = np.mgrid[0:FH, 0:FW]
    sx = np.clip(xi * (cw / FW) + x0, 0, FW - 2).astype(np.int32)
    sy = np.clip(yi * (chh / FH) + y0, 0, FH - 2).astype(np.int32)
    warped = arr[sy, sx]
    im2 = Image.fromarray(np.clip(warped, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)

    # bloom
    a2 = np.asarray(im2).astype(np.float32)
    lum = a2.mean(axis=2)
    mask = np.clip((lum - 190) / 65, 0, 1)
    mask_img = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
    glow = np.asarray(mask_img).astype(np.float32)[..., None] / 255.0
    a2 = 255 - (255 - a2) * (1 - glow * 0.45)

    # grade: cool shadows, gentle lift
    a2[..., 0] *= 0.985
    a2[..., 2] *= 1.045
    a2 = a2 + 2.0

    # vignette
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    vig = 1 - 0.32 * np.clip(r - 0.55, 0, 1) ** 1.6
    a2 *= vig[..., None]

    # grain
    a2 += np.random.default_rng(fi).normal(0, 2.6, (H, W, 1)).astype(np.float32)

    return np.clip(a2, 0, 255).astype(np.uint8)


def main():
    from imageio_ffmpeg import get_ffmpeg_exe
    ffmpeg = get_ffmpeg_exe()

    # quick single-frame preview first
    prev = render_frame(int(2.0 * FPS))
    Image.fromarray(prev).save(os.path.join(OUT, "preview.png"))
    print("preview written")

    for fi in range(N):
        fr = render_frame(fi)
        Image.fromarray(fr).save(os.path.join(OUT, f"f_{fi:03d}.png"))
        if fi % 24 == 0:
            print(f"frame {fi}/{N}")

    out_mp4 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "demo.mp4")
    subprocess.run(
        [ffmpeg, "-y", "-framerate", str(FPS), "-i", os.path.join(OUT, "f_%03d.png"),
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "medium", out_mp4],
        check=True, capture_output=True,
    )
    print("wrote", out_mp4)


if __name__ == "__main__":
    main()
