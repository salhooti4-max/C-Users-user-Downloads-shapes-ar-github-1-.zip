"""Generate feature-rich AR target cards (1000x1000) for MindAR tracking."""
import math, random, sys
import cairocffi as cairo

OUT = sys.argv[1]
S = 1000

CARDS = {
    "circle":    dict(seed=11, bg=(1.0, 0.93, 0.80), fill=(1.0, 0.42, 0.42), edge=(0.75, 0.12, 0.20)),
    "square":    dict(seed=27, bg=(0.85, 0.95, 1.0), fill=(0.25, 0.60, 0.98), edge=(0.08, 0.28, 0.65)),
    "rectangle": dict(seed=53, bg=(0.88, 1.0, 0.86), fill=(0.30, 0.78, 0.38), edge=(0.08, 0.45, 0.16)),
}
PALETTE = [(0.98, 0.36, 0.36), (1.0, 0.72, 0.10), (0.20, 0.70, 0.95), (0.55, 0.35, 0.90),
           (0.20, 0.75, 0.45), (1.0, 0.50, 0.75), (0.10, 0.30, 0.55), (0.95, 0.55, 0.15)]


def star(cx, x, y, r, n=5, rot=0):
    for i in range(n * 2):
        rr = r if i % 2 == 0 else r * 0.45
        a = rot + i * math.pi / n
        (cx.move_to if i == 0 else cx.line_to)(x + rr * math.cos(a), y + rr * math.sin(a))
    cx.close_path()


def deco(cx, rnd, count, area=None):
    for _ in range(count):
        x, y = rnd.uniform(0, S), rnd.uniform(0, S)
        r = rnd.uniform(8, 34)
        cx.set_source_rgb(*rnd.choice(PALETTE))
        k = rnd.randint(0, 4)
        rot = rnd.uniform(0, math.tau)
        if k == 0:
            cx.arc(x, y, r * 0.7, 0, math.tau); cx.fill()
        elif k == 1:
            star(cx, x, y, r, 5, rot); cx.fill()
        elif k == 2:
            for i in range(3):
                a = rot + i * math.tau / 3
                (cx.move_to if i == 0 else cx.line_to)(x + r * math.cos(a), y + r * math.sin(a))
            cx.close_path(); cx.fill()
        elif k == 3:
            cx.save(); cx.translate(x, y); cx.rotate(rot)
            cx.rectangle(-r * 0.3, -r, r * 0.6, r * 2); cx.fill(); cx.restore()
        else:
            cx.set_line_width(rnd.uniform(4, 8))
            cx.arc(x, y, r * 0.8, rot, rot + rnd.uniform(2, 5)); cx.stroke()


def make(name, c):
    rnd = random.Random(c["seed"])
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, S, S)
    cx = cairo.Context(surf)
    cx.set_source_rgb(*c["bg"]); cx.paint()
    # big soft blobs for large-scale structure
    for _ in range(9):
        r = rnd.uniform(90, 200)
        col = rnd.choice(PALETTE)
        cx.set_source_rgba(*col, 0.28)
        cx.arc(rnd.uniform(0, S), rnd.uniform(0, S), r, 0, math.tau); cx.fill()
    deco(cx, rnd, 260)

    # main shape
    cx.set_line_join(cairo.LINE_JOIN_ROUND)
    if name == "circle":
        path = lambda: cx.arc(500, 500, 270, 0, math.tau)
        verts = []
    elif name == "square":
        path = lambda: cx.rectangle(230, 230, 540, 540)
        verts = [(230, 230), (770, 230), (770, 770), (230, 770)]
    else:
        path = lambda: cx.rectangle(130, 320, 740, 360)
        verts = [(130, 320), (870, 320), (870, 680), (130, 680)]
    path(); cx.set_source_rgb(*c["fill"]); cx.fill_preserve()
    cx.save(); cx.clip()
    # inner texture so the center also has trackable features
    for i in range(-20, 40):
        cx.set_source_rgba(1, 1, 1, 0.22)
        cx.set_line_width(14)
        cx.move_to(i * 45, 0); cx.line_to(i * 45 - 600, S); cx.stroke()
    deco(cx, random.Random(c["seed"] + 100), 70)
    cx.restore()
    path(); cx.set_source_rgb(*c["edge"]); cx.set_line_width(22); cx.stroke()
    for (x, y) in verts:
        cx.set_source_rgb(1, 0.85, 0.1); cx.arc(x, y, 26, 0, math.tau); cx.fill()
        cx.set_source_rgb(*c["edge"]); cx.set_line_width(7); cx.arc(x, y, 26, 0, math.tau); cx.stroke()

    # thick asymmetric frame (helps detection & orientation)
    cx.set_source_rgb(*c["edge"]); cx.set_line_width(36); cx.rectangle(18, 18, S - 36, S - 36); cx.stroke()
    for i in range(0, S, 70):
        cx.set_source_rgb(*PALETTE[(i // 70) % len(PALETTE)])
        cx.rectangle(i + 10, 0, 34, 36); cx.fill()
    surf.write_to_png(f"{OUT}/{name}.png")


for n, c in CARDS.items():
    make(n, c)
print("done")
