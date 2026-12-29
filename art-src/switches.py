"""Capítulo 06: o painel com uma chave por defesa. Uso: python art-src/switches.py <saída> [largura] [amostras]"""
import math
import sys
from pathlib import Path

import bpy

import kit
from kit import add, area, box, camera, empty, lathe, mat, rng, spot

OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
W = int(sys.argv[2]) if len(sys.argv) > 2 else 960
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32

PANEL = mat("panel", "#4a3344", .42, .3, bump=.35, scale=700, vary=.08)
GROOVE = mat("groove", "#0f0a12", .8)
CHROME = mat("chrome", "#d8cdd6", .16, 1, bump=.04, scale=300)
NUT = mat("nut", "#8d808a", .3, 1)
INK = mat("ink", "#efe2ea", .6)
ON, OFF = mat("on", "#ff4fae", .3, emit=16), mat("off", "#2b1525", .15, coat=.8)
RING = mat("ring", "#1a1218", .5)

box("panel", (9, 5, .1), (0, 0, -.05), PANEL, bev=.02)
for y in (-.86, 1.02):
    box("line", (9, .012, .004), (0, y, 0), GROOVE, bev=0)
NAMES = ["REGRA", "FILTRO", "DETECTOR", "LIMPEZA", "SEGREDO", "DONO", "APROVAR", "TEXTO"]
UP = {4, 5, 6}
for i, name in enumerate(NAMES):
    x = -2.25 + i * .72
    up = i in UP
    lathe("ring", [(0, .0), (.17, .0), (.17, .018), (.15, .03), (0, .03)], RING, (x, 0, 0), 48)
    lathe("nut", [(0, .03), (.125, .03), (.13, .04), (.13, .075), (.118, .09), (0, .09)], NUT, (x, 0, 0), 6)
    lathe("neck", [(0, .09), (.085, .09), (.082, .14), (.06, .165), (0, .165)], CHROME, (x, 0, 0))
    e = empty((x, 0, .13), rng.uniform(-.03, .03))
    e.rotation_euler[0] = math.radians(-31 if up else 31)
    lathe("lever", [(0, 0), (.032, 0), (.036, .12), (.05, .3), (.062, .42), (.06, .47), (.042, .505), (0, .515)], CHROME, (0, 0, 0), 48, e)
    lathe("bezel", [(.05, 0), (.075, 0), (.075, .02), (.06, .032), (.05, .02)], NUT, (x, .56, 0), 40)
    lathe("lamp", [(0, .05), (.02, .048), (.04, .036), (.05, .015), (.05, 0)][::-1], ON if up else OFF, (x, .56, .004), 40)
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.size, c.extrude, c.align_x = name, .1, .001, "CENTER"
    t = add(bpy.data.objects.new("t", c), INK)
    t.location = (x, -.52, .001)
    if up:
        area((x, .56, .22), (x, .5, 0), .1, .9, "#ff4fae")
for x in (-3.1, 3.55):
    lathe("screw", [(0, .02), (.06, .018), (.075, 0)], NUT, (x, .75, 0), 32)

spot((3.4, 2.6, 3.0), (.9, 0, 0), 520, "#ffd9e4", 52, 1, .12)
area((-3, 1.8, 2.2), (0, .2, 0), 1.6, 26, "#8f62ff")
area((.6, 2.6, 2.6), (.4, 0, .3), 2.6, 30, "#ffd0e6", .5)
area((1.6, -2.6, 1.6), (.6, 0, .3), 1.6, 14, "#f3c4ff", .4)
kit.world("#3a2744", .2)
camera((-.35, -2.15, 1.35), (.1, .42, .12), 34, 2.55, .32, W, SPP, .35)
kit.render(OUT / "switches.png")
