"""Abertura do capítulo 02: o interior da máquina. Uso: python art-src/board.py <saída> [largura] [amostras]"""
import math
import sys
from pathlib import Path

import kit
from kit import area, box, camera, lathe, mat, rng, spot, tube

OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
W = int(sys.argv[2]) if len(sys.argv) > 2 else 960
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32

PCB = mat("pcb", "#1c1222", .42, bump=.12, scale=60, vary=.25, coat=.3)
CHIP = mat("chip", "#0e0b11", .5, bump=.3, scale=300)
PIN = mat("pin", "#b9aab8", .3, .95)
CAP = mat("cap", "#2b2230", .35, .3)
TOP = mat("top", "#a897a8", .35, .8)
HOT = mat("hot", "#f0479f", emit=4)
DIM = mat("dim", "#6b2a5c", .35, .6)

box("pcb", (9, 12, .04), (0, 4, -.02), PCB, bev=0)
taken = []


def free(x, y, w, d):
    if any(abs(x - a) < (w + c) / 2 + .05 and abs(y - b) < (d + e) / 2 + .05 for a, b, c, e in taken):
        return False
    taken.append((x, y, w, d))
    return True


def chip(x, y, w, d, h=.07):
    box("chip", (w, d, h), (x, y, h / 2 + .015), CHIP, bev=.008)
    lathe("dot", [(0, 0), (.012, 0)], DIM, (x - w / 2 + .05, y - d / 2 + .05, h + .0155), 16)
    for i in range(int(w / .05)):
        for s in (-1, 1):
            box("pin", (.018, .05, .01), (x - w / 2 + .03 + i * .05, y + s * (d / 2 + .018), .012), PIN, bev=.002)
    for i in range(int(d / .05)):
        for s in (-1, 1):
            box("pin", (.05, .018, .01), (x + s * (w / 2 + .018), y - d / 2 + .03 + i * .05, .012), PIN, bev=.002)


# o processador para onde tudo converge
taken.append((.55, 2.1, 1.1, 1.1))
chip(.55, 2.1, .86, .86, .1)
box("lid", (.52, .52, .02), (.55, 2.1, .125), TOP, bev=.01)

# trilhas acesas: saem da câmera, dobram em 45 graus e entram no processador
for i in range(7):
    x0, x1 = -.95 + i * .13, .28 + i * .09
    y1 = .9 - i * .02
    pts = [(x0, -1.2, .004), (x0, .1 + i * .02, .004), (x1, y1, .004), (x1, 1.62, .004)]
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b) + .008
        box("trace", (.011 if i % 3 else .017, L, .008), [(p + q) / 2 for p, q in zip(a, b)], HOT if i in (1, 3, 4) else DIM,
            rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0]) - math.pi / 2), bev=0)
    taken.append((x0, -.5, .1, 1.4))
taken.append((.1, .55, 1.5, .9))

for _ in range(420):
    x, y = rng.uniform(-2.8, 3), rng.uniform(-.7, 7)
    k = rng.random()
    if k < .16:
        w, d = rng.choice([(.5, .3), (.36, .36), (.7, .26)])
        if free(x, y, w + .1, d + .1):
            chip(x, y, w, d)
    elif k < .5:
        r = rng.uniform(.045, .085)
        if free(x, y, r * 2, r * 2):
            h = r * rng.uniform(2.4, 3.6)
            lathe("cap", [(r * .95, .0), (r, .01), (r, h - .012), (r * .94, h)], CAP, (x, y, .005), 40)
            lathe("capt", [(0, h - .004), (r * .9, h - .004), (r * .95, h)], TOP, (x, y, .005), 40)
    elif free(x, y, .09, .05):
        a = rng.choice([0, math.pi / 2])
        box("res", (.055, .035, .022), (x, y, .012), CHIP, rot=(0, 0, a), bev=.003)
        for s in (-1, 1):
            box("ends", (.014, .037, .024), (x + s * .03 * math.cos(a), y + s * .03 * math.sin(a), .012), PIN, rot=(0, 0, a), bev=.002)
for i in range(60):
    x, y = rng.uniform(-2.8, 3), rng.uniform(.2, 7)
    box("line", (.007, rng.uniform(.4, 1.6), .003), (x, y, .001), DIM, rot=(0, 0, rng.choice([0, math.pi / 2, math.pi / 4])), bev=0)

spot((-3.5, 3.5, 3), (0, 2, 0), 420, "#b98cff", 70, .8, .3)
for lamp in (area((2.6, 3.6, 1.6), (.5, 1.8, 0), 1.2, 38, "#ff7fc0"), area((.2, -1.6, 1.6), (.2, .8, 0), 1.4, 7, "#e6c9ff")):
    lamp.visible_glossy = False     # ilumina sem aparecer refletida na placa
kit.world("#1c1226", .15)
camera((-.55, -1.35, .62), (.18, 1.15, .02), 32, 3.0, 1.4, W, SPP, .3)
kit.render(OUT / "board.png")
