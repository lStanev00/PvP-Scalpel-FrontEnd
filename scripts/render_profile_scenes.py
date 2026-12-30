"""Bake the static profile panoramas. Requires numpy and Pillow, not part of npm build.

Run python scripts/render_profile_scenes.py [hunter-marksmanship ...] from the repo.
scenes.json rows: terrain, sky, three palette stops, horizontal and vertical
drift, signature effect. Motion is rendered independently by the browser.
"""
import json
import random
import sys
import zlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BANNER = Path(__file__).resolve().parents[1] / "src/components/checkDetails/banner"
SCENES = json.loads((BANNER / "scenes.json").read_text())
W, H = 2080, 360
Y, X = np.indices((H, W), dtype="f")
X -= W // 2
R = np.hypot(X, Y - 129)


def noise(rng, w, h, levels=6):
    result = np.zeros((H, W), "f")
    for step in range(levels):
        grid = rng.standard_normal((h, w), dtype="f")
        result += np.asarray(Image.fromarray(grid).resize((W, H), Image.Resampling.BICUBIC)) * .56 ** step
        w, h = 2 * w, 2 * h
    return result


def sky(rng, body, mist, detail):
    turbulence = noise(rng, 20, 10)
    warp = 32 * mist + 8 * detail
    clouds = turbulence[(Y + warp * .46).astype(int) % H, (X + warp + W / 2).astype(int) % W]
    clouds = .16 * clouds + .08 * mist + .04 * detail
    d = R - (80 if body == "eclipse" else 68)
    halo = np.exp(-abs(d) / 80)
    horizon = np.exp(-((Y - 211) / 119) ** 2)
    light = .12 + .45 * horizon + .19 * np.exp(-R / 285) + clouds * .48
    light += halo * (.38 + clouds * 1.65) + .22 * np.exp(-abs(d) / 13)
    if body == "eclipse":
        light = np.where(d < 0, .13 + .045 * detail + .27 * np.exp(-abs(d) / 19), light)
        light += .67 * np.exp(-abs(d) / 4)
    elif body == "crescent":
        light += np.where(d < 0, np.where(np.hypot(X - 23, Y - 108) < 70, -.52, .87), 0)
    else:
        lunar = .13 * detail + .08 * mist if body == "moon" else 0
        light = np.where(d < 0, 1.36 + lunar + clouds * .29 + .22 * np.exp(-abs(d) / 6), light)
    if body == "orbit":
        for radius in (85, 90, 111):
            light += .35 * np.exp(-abs(R - radius) * .85)
        light += .52 * np.exp(-abs(np.hypot(X, (Y + X * .34 - 129) * 5) - 162) / 3)
    # Threads of low cloud crossing the disc.
    bands = noise(rng, 13, 30, 4)
    light -= .18 * np.maximum(bands + mist * .33 - .79, 0) * np.clip((Y - 100) / 85, 0, 1)
    return light


def ridge(rand, layer):
    col = np.arange(W)
    line = 184 + 20 * layer - np.minimum(1, abs(X[0] / 610)) * (118 - layer * 9)
    for step, amp in ((240, 66), (81, 31), (35, 18), (13, 7), (5, 5), (1, 2)):
        knots = np.arange(0, W + step, step)
        line += np.interp(col, knots, [rand.uniform(-amp, amp) for _ in knots])
    return np.minimum(276, line + 42 * np.exp(-(X[0] / 180) ** 2)).astype(int)


def silhouettes(rand, terrain, layer, line):
    """Build silhouettes at three depths. Grayscale stores light, not opacity."""
    mask = Image.new("L", (W, H))
    pen = ImageDraw.Draw(mask)
    pick = rand.randint
    pen.polygon([(0, H), *enumerate(line.tolist()), (W, H)], 255)

    def peak(x, y, w, h):
        pen.polygon([(x - w, y), (x, y - h), (x + w, y)], 255)

    def pine(x, y, h):
        pen.line((x, y, x, y - h), 255, max(1, h // 42))
        for j in range(1, 15):
            b = y - h + j * h / 16
            w = h * (.02 + j / 104) * rand.uniform(.61, 1.14)
            peak(x, b, w, .195 * h)
            for s in (-1, 1):
                pen.line((x, b - h * .068, x + w * s * 1.18, b + pick(0, 3)), 255, 1)

    def tower(x, y, w, h):
        top = y - h
        pen.polygon([(x - w * 1.5, y), (x - w, top), (x + w, top), (x + w * 1.5, y)], 255)
        pen.line((x, top, x, top - w * 4.7), 255, 2)
        if terrain == "temple":
            for j in range(4):
                a, b = w * (1.25 + .36 * j), top + j * w * 1.46
                pen.polygon([(x - a, b), (x - a * .71, b + w * .27), (x, b - w * .85),
                             (x + a * .71, b + w * .27), (x + a, b), (x + a * .75, b + w * .56),
                             (x - a * .75, b + w * .56)], 255)
        else:
            peak(x, top + 2, w * 1.17, w * (3.8 if terrain == "spires" else 2.4))
            pen.rectangle((x - w - 2, top, x + w + 2, top + 3), 255)
            for s in (-1, 1):
                peak(x + w * s, top, w / 4, w)
        if terrain == "fort" and w > 7:
            pen.polygon([(x, top - w * 4.6), (x - 3 * w, top - w * 4.1),
                         (x - 2 * w, top - w * 3.9), (x - 3 * w, top - w * 3.4),
                         (x, top - w * 3.65)], 255)
        for v in range(top + 6, y, 9):
            for a in range(x - w + 2, x + w - 1, 5):
                if pick(0, 6) == 1:
                    pen.line((a, v, a, v + pick(1, 4)), 60, 1)

    if layer == 0:
        return mask.filter(ImageFilter.GaussianBlur(1.3))
    if layer == 1 and terrain in ("fort", "spires", "temple", "spiretown"):
        side = rand.choice([-1, 1])
        for sign in (-1, 1):
            cx = W // 2 + sign * pick(210, 302)
            ground = max(192, int(line[cx]))
            if terrain == "temple":
                peak(cx, 276, 76, 255 - ground)
            scale = 1 if sign == side else .57
            if terrain == "spiretown":
                for x in range(cx - 165, cx + 166, 9):
                    tower(x, int(line[x]) + 13, pick(4, 9), pick(24, 55))
            for _ in range(41 if terrain != "temple" else 5):
                dx = pick(-94, 94)
                tower(cx + dx, 276, pick(3, 10), int(293 - ground + scale * (85 - abs(dx)) + pick(-16, 25)))
            tower(cx, 276, 12, int(312 - ground + scale * 65))
    if terrain in ("rifts", "ice"):
        for _ in range(75):
            a = pick(135, 713)
            x = W // 2 + rand.choice([-a, a])
            y, w = int(line[x]) + 22, pick(10, 52)
            h = pick(39, 157) if layer == 1 else pick(30, 78)
            tilt = rand.choice([-1, 1]) * h * .32
            pen.polygon([(x - w, y), (x - w / 2, y - h * .68), (x + tilt, y - h),
                         (x + w * .6, y - h * .42), (x + w, y)], 255)
            pen.polygon([(x + tilt, y - h), (x + w * .6, y - h * .42), (x, y)], 198)
    else:
        for x in range(85, W - 85, 4):
            h = pick(5, 24)
            if terrain in ("pines", "grove", "peaks"):
                h += int(rand.random() ** 3 * min(abs(x - W / 2) * .16, 55) * layer)
            if terrain == "grove":
                pen.line((x, int(line[x]) + 3, x, int(line[x]) - h), 255, max(2, h // 18))
                for _ in range(9):
                    a, b, w = x + pick(-9, 9), line[x] - h + pick(-8, 8), pick(4, 17)
                    pen.line((x, int(line[x]) - .7 * h, a, b), 255, 2)
                    pen.ellipse((a - w, b - w, a + w, b + w), 255)
            else:
                pine(x, int(line[x]) + 8, h)
    return mask.filter(ImageFilter.GaussianBlur(.52 if layer == 1 else .27))


def render(key):
    terrain, body, shade, main, glow, *_ = SCENES[key]
    seed = zlib.crc32(key.encode())
    rand = random.Random(seed)
    rng = np.random.default_rng(seed)
    mist, detail = noise(rng, 12, 4), noise(rng, 57, 14)
    light = sky(rng, body, mist, detail)
    stars = rng.random((H, W)) ** 1500
    light += stars * np.clip(1 - Y / 185, 0, 1) * .87
    for layer in range(3):
        line = ridge(rand, layer)
        line = np.maximum(line, 240 - np.abs(X[0] * .53)).astype(int)
        if layer == 2 and terrain in ("fort", "spires", "temple", "spiretown"):
            line = np.maximum(line, 249 - np.maximum(0, abs(X[0]) - 275) * .6).astype(int)
        mask = np.asarray(silhouettes(rand, terrain, layer, line)) / 255.
        haze = np.clip((Y - 157) / 123 + mist * .12, 0, 1)
        slope = detail * .022 + mist * .025
        base = .38 - layer * .167 + slope + (.4 - layer * .097) * haze
        light = light * (1 - mask) + base * mask
    # The lake reflects the actual ridgeline at the water's edge.
    depth = np.maximum(0, Y - 273)
    ripples = noise(rng, 87, 190, 2) * (.8 + depth * .06)
    reflected = light[(273 - 1.72 * depth + ripples).astype(int),
                      np.clip((X + W / 2 + 2 * ripples).astype(int), 0, W - 1)]
    glints = np.exp(-abs(X) / 92) * np.maximum(0, .31 + ripples * .22)
    light = np.where(Y > 273, reflected * .61 + glints + .075 + .03 * ripples, light)
    shore = ridge(rand, 3) + 99
    light = np.where(Y > shore, .03 + detail * .016, light)
    light *= np.clip(1.13 - (X / 948) ** 2, .03, 1)
    colors = ["060917", "121932", shade, main, glow, "fffae5"]
    palette = np.array([list(bytes.fromhex(c)) for c in colors])
    lut = np.stack([np.interp(np.linspace(0, 1.6, 1024), [0, .18, .46, .74, 1.1, 1.52], ch)
                    for ch in palette.T], axis=1).astype("uint8")
    image = Image.fromarray(lut[(light * 639).clip(0, 1023).astype(int)])
    image.save(BANNER / "art" / f"{key}.webp", quality=86, method=5)


if __name__ == "__main__":
    (BANNER / "art").mkdir(exist_ok=True)
    for name in sys.argv[1:] or SCENES:
        render(name)
