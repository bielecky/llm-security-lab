"""Abertura do capítulo 04: o teclado da mesa, de perto, com o Enter aceso. Uso: python art-src/keys.py <saída> [largura] [amostras]"""
import math
import sys
from pathlib import Path

import bpy

import kit
from kit import add, area, bevel, box, camera, mat, mesh, rng, spot

OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
W = int(sys.argv[2]) if len(sys.argv) > 2 else 960
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32

CASE = mat("case", "#6f6066", .5, bump=.2, scale=420)
WELL = mat("well", "#120d16", .6)
KEY = mat("key", "#c9bcb6", .5, bump=.12, scale=500, vary=.05)
KEY2 = mat("key2", "#7b6c73", .5, bump=.12, scale=500)
INK = mat("ink", "#2a1f2b", .6)
HOT = mat("hot", "#e23a96", .35, emit=1.5)
GLYPH = mat("glyph", "#fff2fa", .4, emit=2.2)
DESK = mat("desk", "#2c1b22", .34, bump=.18, scale=9, vary=.5, stretch=(1.2, 16, 1))

U = 1.0     # uma tecla
LIFT = {0: .10, 1: .03, 2: 0, 3: .03, 4: .10}


def cap(x, y, w, m, text=None, z=0, tilt=0.0, h=.62):
    """Tecla esculpida: base larga, topo menor e recuado."""
    a, b, t = w / 2 - .035, .465, .13
    v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0),
         (-a + t, -b + .15, h), (a - t, -b + .15, h), (a - t, b - .07, h + .05), (-a + t, b - .07, h + .05)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = bevel(mesh("cap", v, f, m), .05, 5)
    ob.location, ob.rotation_euler = (x, y, z), (tilt, 0, 0)
    if text:
        c = bpy.data.curves.new("t", "FONT")
        c.body, c.size, c.extrude, c.align_x, c.align_y = text, .3 if len(text) == 1 else .17, .003, "LEFT", "TOP"
        t = add(bpy.data.objects.new("t", c), INK, ob)
        t.location, t.rotation_euler = (-a + .2, b - .14, h + .051), (math.atan2(.05, .71), 0, 0)
    return ob


ROWS = [  # (deslocamento, [(texto, largura)])
    (0, [("shift", 2.25)] + [(c, 1) for c in "ZXCVBNM,.;"] + [("shift", 2.0)]),
    (0, [("caps", 1.75)] + [(c, 1) for c in "ASDFGHJKL"] + [("Ç", 1), ("~", 1)] + [("ENTER", 2.25)]),
    (0, [("tab", 1.5)] + [(c, 1) for c in "QWERTYUIOP"] + [("´", 1), ("[", 1), ("]", 1.5)]),
    (0, [("'", 1)] + [(c, 1) for c in "1234567890-="] + [("apaga", 2.0)]),
    (0, [("esc", 1)] + [("F%d" % i, 1) for i in range(1, 13)] + [("", 1)]),
]
enter = None
for r, (off, keys) in enumerate(ROWS):
    x, y = -7.5 + off, r * U + (.35 if r == 4 else 0)
    for text, w in keys:
        cx = x + w / 2
        if text == "ENTER":
            enter = cap(cx, y, w, HOT, None, LIFT[r])
            for size, loc, rot in (((.62, .06, .012), (.1, .02, .665), 0), ((.06, .26, .012), (.4, .13, .672), 0),
                                   ((.24, .06, .012), (-.13, .09, .67), .75), ((.24, .06, .012), (-.13, -.05, .66), -.75)):
                box("glyph", size, loc, GLYPH, enter, rot=(math.atan2(.05, .71), 0, rot), bev=0)
        else:
            cap(cx, y, w, KEY2 if w > 1 or r == 4 else KEY, text, LIFT[r] + rng.uniform(-.006, .006), rng.uniform(-.006, .006))
        x += w
for x, w, t in ((-6.8, 1.4, "ctrl"), (-5.2, 1.4, "alt"), (-1, 6.6, None), (3.2, 1.4, "alt"), (5.2, 1.4, "ctrl")):
    cap(x, -1, w, KEY if w > 2 else KEY2, t, .08)
box("well", (15.5, 6.9, .1), (0, 1.55, -.06), WELL, bev=0)
for size, loc in (((16.6, .55, .8), (0, -1.86, .02)), ((16.6, .7, .8), (0, 5.3, .02)), ((.55, 7.7, .8), (-8, 1.7, .02)), ((.55, 7.7, .8), (8, 1.7, .02))):
    box("case", size, loc, CASE, bev=.12, seg=5)
box("desk", (60, 60, .1), (0, 0, -.5), DESK, bev=0)

area((6.4, .9, 1.7), (6.2, 1, 0), .9, 34, "#ff4fae")                       # a luz da própria tecla
area((-9, 9, 6), (0, 1, 0), 4, 420, "#9a6cff", 2)
spot((12, 10, 7), (5, 1, 0), 1900, "#ff9ad0", 40, .8, .5)
area((2, -7, 5), (3, 1, 0), 5, 60, "#e6c9ff")
kit.world("#1c1226", .12)
camera((3.35, -4.6, 3.5), (4.35, 2.05, .75), 38, 7.0, .24, W, SPP, .12)
kit.render(OUT / "keys.png")
