"""Capítulo 07: o relógio de placas às 08:00, com o dia entrando pela persiana. Uso: python art-src/clock.py <saída> [largura] [amostras]"""
import math
import sys
from pathlib import Path

import kit
from kit import area, box, camera, empty, lathe, mat, sheet, spot, tube

OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
W = int(sys.argv[2]) if len(sys.argv) > 2 else 960
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32

CASE = mat("case", "#d93691", .3, coat=.5, bump=.08, scale=300)
INNER = mat("inner", "#120d16", .7)
STEEL = mat("steel", "#b8aab4", .28, 1)
FLAP = {k: mat(k, "#ffffff", .45, tex=k) for k in ("h08", "h00")}
DESK = mat("desk", "#4a2f33", .32, bump=.18, scale=9, vary=.45, stretch=(1.2, 16, 1))
WALL = mat("wall", "#8b7484", .9, bump=.25, scale=40)
SLAT = mat("slat", "#e9d9dd", .6)
SKY = mat("sky", "#ffb9a6", emit=5)

box("desk", (12, 5, .1), (0, .6, -.05), DESK, bev=0)
box("wall", (12, .1, 6), (0, 3.2, 2.5), WALL, bev=0)
box("sky", (3.4, .02, 3), (-2.1, 3.12, 2.2), SKY, bev=0)              # janela ao fundo, com a persiana
for i in range(26):
    box("slat", (3.5, .09, .006), (-2.1, 3.0, .75 + i * .115), SLAT, rot=(math.radians(38), 0, 0), bev=0)

e = empty((.78, 0, 0), math.radians(-14))
CW, CH, CD = 1.95, .98, .62
box("shell", (CW, CD, CH), (0, 0, CH / 2 + .05), CASE, e, bev=.13, seg=8)
box("mouth", (CW - .22, .03, CH - .24), (0, -CD / 2 + .002, CH / 2 + .05), INNER, e, bev=.05, seg=5)
for x in (-.72, .72):
    lathe("foot", [(0, 0), (.06, 0), (.07, .02), (.05, .06), (0, .06)], INNER, (x, 0, 0), parent=e)
fz = CH / 2 + .05
for k, x in (("h08", -.41), ("h00", .41)):                            # cada número tem duas placas, com a emenda no meio
    for top in (True, False):
        ob = sheet("flap", .74, .315, FLAP[k], (x, -CD / 2 - (.03 if top else .036), fz + (.161 if top else -.161)), (math.radians(90 if top else 86), 0, 0), n=2, parent=e)
        uv = ob.data.uv_layers[0].data
        for u in uv:
            u.uv[1] = u.uv[1] * .5 + (.5 if top else 0)
    for s in (-1, 1):
        box("hinge", (.018, .03, .07), (x + s * .385, -CD / 2 - .03, fz), STEEL, e, bev=.003)
lathe("knob", [(0, 0), (.075, 0), (.08, .015), (.08, .07), (.07, .085), (0, .085)], STEEL, (0, 0, 0), 48, e).location = (0, 0, CH + .045)
tube("cord", [(1.6, .3, .02), (2.1, .5, .02), (2.5, .2, .02), (3.4, .5, .02)], .018, INNER)

spot((-4.2, -1.4, 2.7), (.9, 0, .4), 900, "#ffb59a", 30, .5, .03)      # sol baixo, cortado em faixas
for i in range(24):
    s = box("cut", (1.6, .05, .004), (-2.6, -.95, 1.0 + i * .062), SLAT, rot=(0, 0, math.radians(-62)), bev=0)
    s.visible_camera = False
area((2.6, -2.4, 2.4), (.8, 0, .5), 1.8, 34, "#c9a2ff")
area((-1.6, -2.4, 1.2), (.7, -.2, .5), 1.2, 16, "#ffd8dc")
kit.world("#4a3148", .35)
camera((-.18, -3.9, 1.02), (.12, 0, .74), 35, 3.7, .5, W, SPP, .2)
kit.render(OUT / "clock.png")
