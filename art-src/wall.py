"""Capítulo 05: o quadro de investigação. Uso: python art-src/wall.py <saída> [largura] [amostras] [wall|felt]"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

import kit
from kit import area, box, camera, lathe, mat, rng, sheet, spot, tube

OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
W = int(sys.argv[2]) if len(sys.argv) > 2 else 960
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32
WHAT = sys.argv[4] if len(sys.argv) > 4 else "wall"

LINEN = mat("linen", "#8d7686", .95, bump=.5, scale=60, vary=.12)
n, l = LINEN.node_tree.nodes, LINEN.node_tree.links          # trama: duas ondas cruzadas no relevo
co = n.new("ShaderNodeTexCoord")
mix = n.new("ShaderNodeMath")
mix.operation = "MULTIPLY"
for i, axis in enumerate("XY"):
    wv = n.new("ShaderNodeTexWave")
    wv.bands_direction = axis
    wv.inputs["Scale"].default_value, wv.inputs["Distortion"].default_value = 170, 1.6
    wv.inputs["Detail"].default_value, wv.inputs["Detail Scale"].default_value = 3, 2
    l.new(co.outputs["Object"], wv.inputs["Vector"])
    l.new(wv.outputs["Fac"], mix.inputs[i])
bp = n.new("ShaderNodeBump")
bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = .8, .0012
l.new(mix.outputs["Value"], bp.inputs["Height"])
l.new(bp.outputs["Normal"], n["Principled BSDF"].inputs["Normal"])
box("board", (4, 4, .02), (0, 0, -.01), LINEN, bev=0)

if WHAT == "felt":                                             # fundo do quadro interativo, visto de frente
    spot((.25, .75, 1.5), (0, .02, 0), 120, "#ffdcd8", 66, 1, .1)
    area((-1.6, -.8, 1.4), (0, 0, 0), 1.6, 5, "#a982ff")
    kit.world("#3a2740", .25)
    cam = camera((0, 0, 2), (0, 0, 0), 50, 2, 16, W, SPP, .3)
    cam.data.type, cam.data.ortho_scale = "ORTHO", 1.5
    cam.rotation_euler = (0, 0, 0)
    kit.render(OUT / "felt.png")
    sys.exit()

RED, WHITE, STEEL = mat("pin", "#e0308f", .2, coat=.6), mat("pinw", "#efe4ea", .25, coat=.5), mat("steel", "#c9bfca", .25, 1)
THREAD = mat("thread", "#f0459f", .75, bump=.3, scale=900)
PAPERS = {k: mat(k, "#ffffff", .8, tex=k) for k in ("policy", "receipt", "chat", "logs", "note")}


def pin(x, y, m=RED, lean=.12):
    e = kit.empty((x, y, .0), rng.uniform(0, 6))
    e.rotation_euler[0] = lean
    lathe("needle", [(0, 0), (.0006, .001), (.0006, .012), (0, .012)], STEEL, (0, 0, 0), 12, e)
    lathe("pin", [(0, .009), (.0052, .009), (.0056, .0102), (.005, .0115), (.0032, .013), (.0029, .020), (.0036, .0225), (.0058, .0235), (.0062, .025), (.0056, .0264), (0, .0268)], m, (0, 0, 0), 48, e)
    return Vector((x, y, .0118))


def thread(a, b, sag=.0):
    """Três fios torcidos, com uma volta em cada alfinete."""
    d = b - a
    side = Vector((-d.y, d.x, 0)).normalized()
    N = max(24, int(d.length * 420))
    for k in range(3):
        pts = []
        for i in range(N + 1):
            t = i / N
            c = a + d * t + Vector((0, 0, -sag * 4 * t * (1 - t)))
            w = t * d.length * 430 + k * 2.094
            pts.append(tuple(c + side * math.cos(w) * .00075 + Vector((0, 0, 1)) * math.sin(w) * .00075))
        tube("thread", pts, .00082, THREAD)
    for p in (a, b):
        tube("loop", [(p.x + math.cos(q) * .0044, p.y + math.sin(q) * .0044, p.z + .0009 * math.sin(q * 2)) for q in (i * math.pi / 6 for i in range(12))], .0012, THREAD, cyclic=True)


def page(name, w, h, x, y, rot, lift=.012, corner=1):
    def curl(u, v):       # preso em cima, solto embaixo
        return .0012 + lift * (1 - v) ** 2.4 + lift * .8 * max(0, (u if corner > 0 else 1 - u) - .55) ** 2 * (1 - v)
    return sheet(name, w, h, PAPERS[name], (x, y, 0), (0, 0, math.radians(rot)), curl, 28)


page("receipt", .082, .19, .155, .005, -5, .016)
page("logs", .215, .138, .345, .135, 5, .01, -1)
page("policy", .21, .297, .24, .34, 5, .014)
page("chat", .19, .247, .335, -.075, -6, .02, -1)
page("note", .076, .076, .035, -.135, 8, .012)
page("chat", .19, .247, .6, .4, -7, .012)
P = [pin(.158, .09), pin(.335, .19), pin(.235, .475), pin(.33, .035), pin(.037, -.105, WHITE), pin(.6, .51), pin(-.42, -.17)]
for a, b in ((0, 1), (0, 2), (0, 3), (1, 5), (0, 6)):
    thread(P[a], P[b], .001)

spot((.62, .3, .62), (.24, .07, 0), 46, "#ffe2d6", 66, 1, .03)
area((-.7, .9, .7), (0, .3, 0), .8, 1.6, "#b06cff")
kit.world("#2a1c33", .15)
camera((.03, -.36, .22), (.055, .12, .02), 34, (P[0] - Vector((.03, -.36, .22))).length, 2.2, W, SPP, .5)
kit.render(OUT / "wall.png")
